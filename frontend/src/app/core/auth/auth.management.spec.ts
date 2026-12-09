import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { Router, UrlTree, provideRouter } from "@angular/router";
import { ApiClient } from "../api/api-client.service";
import { AuthManagement, PUSH_TOKEN_KEY } from "./auth.management";
import { authGuard } from "./auth.guard";
import { safeReturnUrl } from "./return-url";

const user = {
  userId: "u1",
  username: "an",
  expiresAt: "2027-01-08T00:00:00Z",
};
const unauthorized = { status: 401, statusText: "Unauthorized" };
const err = { code: "UNAUTHENTICATED", message: "x", fieldErrors: [] };

describe("FR-01-A04/A05/A07 session state", () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it("accepts only internal return paths", () => {
    expect(safeReturnUrl("/tools/notes?x=1")).toBe("/tools/notes?x=1");
    for (const bad of [
      "//evil.example",
      "https://evil.example",
      "/\\evil",
      "",
      null,
      "/login?returnUrl=/x",
    ])
      expect(safeReturnUrl(bad)).toBe("/");
  });

  it("restores the session from /me, falls back to guest on 401 and to error with retry on network failure", async () => {
    const auth = TestBed.inject(AuthManagement);
    expect(auth.state().status).toBe("unknown");
    http.expectOne("/api/auth/me").flush(user);
    await auth.ready();
    expect(auth.state()).toEqual({ status: "authenticated", user });
    void auth.retry();
    http
      .expectOne("/api/auth/me")
      .error(new ProgressEvent("error"), { status: 0 });
    await auth.ready();
    expect(auth.state().status).toBe("error");
    void auth.retry();
    http.expectOne("/api/auth/me").flush(err, unauthorized);
    await auth.ready();
    expect(auth.state().status).toBe("guest");
  });

  it("logout and a 401 from a private API clear the user", async () => {
    const auth = TestBed.inject(AuthManagement);
    http.expectOne("/api/auth/me").flush(user);
    await auth.ready();
    const pending = TestBed.inject(ApiClient)
      .get("/api/notes")
      .catch(() => undefined);
    http.expectOne("/api/notes").flush(err, unauthorized);
    await pending;
    expect(auth.state()).toEqual({ status: "guest" });
    const login = auth.login({ username: "an", password: "mat-khau-dai" });
    http.expectOne("/api/auth/login").flush(user);
    await login;
    const logout = auth.logout();
    http
      .expectOne("/api/auth/logout")
      .flush(null, { status: 204, statusText: "No Content" });
    await logout;
    expect(auth.user()).toBeUndefined();
  });

  it("FR-COM-13 (constitution III): logout unlinks this browser push before ending the session", async () => {
    const auth = TestBed.inject(AuthManagement);
    http.expectOne("/api/auth/me").flush(user);
    await auth.ready();
    localStorage.setItem(PUSH_TOKEN_KEY, "fcm-token");
    const logout = auth.logout();
    const unregister = http.expectOne("/api/push/devices/unregister");
    expect(unregister.request.body).toEqual({ token: "fcm-token" });
    http.expectNone("/api/auth/logout");
    unregister.flush(null, { status: 204, statusText: "No Content" });
    await Promise.resolve();
    await Promise.resolve();
    http
      .expectOne("/api/auth/logout")
      .flush(null, { status: 204, statusText: "No Content" });
    await logout;
    expect(localStorage.getItem(PUSH_TOKEN_KEY)).toBeNull();
    expect(auth.state()).toEqual({ status: "guest" });
  });

  it("guard waits for the check and sends guests to login with the target", async () => {
    const auth = TestBed.inject(AuthManagement);
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: "/tools/notes/abc" } as never),
    ) as Promise<boolean | UrlTree>;
    http.expectOne("/api/auth/me").flush(err, unauthorized);
    const tree = await result;
    expect(TestBed.inject(Router).serializeUrl(tree as UrlTree)).toBe(
      "/login?returnUrl=%2Ftools%2Fnotes%2Fabc",
    );
    expect(auth.state().status).toBe("guest");
  });
});
