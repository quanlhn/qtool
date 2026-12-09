import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { ApiClient, ApiError } from "./api-client.service";

describe("ApiClient (research R11, FR-COM-09)", () => {
  let api: ApiClient, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it("maps ApiError bodies to kinds with field errors", async () => {
    const pending = api.post("/api/notes", { title: "" });
    http
      .expectOne("/api/notes")
      .flush(
        {
          code: "VALIDATION_FAILED",
          message: "Dữ liệu chưa hợp lệ.",
          fieldErrors: [{ field: "title", message: "Nhập tiêu đề." }],
        },
        { status: 400, statusText: "Bad Request" },
      );
    const error = await pending.then(
      () => {
        throw new Error("expected failure");
      },
      (e: unknown) => e as ApiError,
    );
    expect(error).toMatchObject({
      kind: "validation",
      code: "VALIDATION_FAILED",
    });
    expect(error.fieldMessage("title")).toBe("Nhập tiêu đề.");
  });

  it("reports network and plain 5xx errors with a safe message", async () => {
    const offline = api.get("/api/notes");
    http
      .expectOne("/api/notes")
      .error(new ProgressEvent("error"), { status: 0 });
    await expect(offline).rejects.toMatchObject({ kind: "network" });
    const gateway = api.get("/api/notes");
    http
      .expectOne("/api/notes")
      .flush("<html>bad gateway</html>", {
        status: 502,
        statusText: "Bad Gateway",
      });
    await expect(gateway).rejects.toMatchObject({
      kind: "server",
      message: "Máy chủ đang gặp lỗi, hãy thử lại.",
    });
  });

  it("retries once after CSRF_REJECTED, and signals 401 only for private APIs", async () => {
    const onUnauthorized = vi.fn();
    api.onUnauthorized = onUnauthorized;
    const save = api.post("/api/notes", {});
    http
      .expectOne("/api/notes")
      .flush(
        { code: "CSRF_REJECTED", message: "x", fieldErrors: [] },
        { status: 403, statusText: "Forbidden" },
      );
    await Promise.resolve();
    http.expectOne("/api/notes").flush({ id: "1" });
    await expect(save).resolves.toEqual({ id: "1" });
    const me = api.get("/api/auth/me");
    http
      .expectOne("/api/auth/me")
      .flush(
        { code: "UNAUTHENTICATED", message: "x", fieldErrors: [] },
        { status: 401, statusText: "Unauthorized" },
      );
    await expect(me).rejects.toMatchObject({ kind: "unauthorized" });
    expect(onUnauthorized).not.toHaveBeenCalled();
    const notes = api.get("/api/notes");
    http
      .expectOne("/api/notes")
      .flush(
        { code: "UNAUTHENTICATED", message: "x", fieldErrors: [] },
        { status: 401, statusText: "Unauthorized" },
      );
    await expect(notes).rejects.toMatchObject({ kind: "unauthorized" });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
