import { TestBed } from "@angular/core/testing";
import { Injector, runInInjectionContext, signal } from "@angular/core";
import { ApiError } from "../../../core/api/api-client.service";
import { AuthManagement, AuthState } from "../../../core/auth/auth.management";
import { COLLECTION_ID, SvgItemMetadata } from "../models/svg-library.models";
import { SvgSyncManagement, linkKey } from "./svg-sync.management";
import { SvgSyncService, sha256Hex } from "./svg-sync.service";

const meta = (id: string): SvgItemMetadata => ({
  id,
  collectionId: COLLECTION_ID,
  originalName: id + ".svg",
  normalizedName: id + ".svg",
  sizeBytes: 10,
  createdAt: 1,
  policyVersion: 1,
  thumbnailVersion: 1,
});
const bytes = (id: string) =>
  new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg"><title>${id}</title></svg>`,
  );

describe("FR-06-S02–S04/S07 save to account", () => {
  let api: { [K in keyof SvgSyncService]: ReturnType<typeof vi.fn> };
  let sync: SvgSyncManagement;
  const reader = {
    readOriginal: vi.fn(async (id: string) => ({
      itemId: id,
      blob: { arrayBuffer: async () => bytes(id).buffer } as Blob,
    })),
  }; // jsdom Blob lacks arrayBuffer()

  beforeEach(() => {
    localStorage.clear();
    api = {
      list: vi.fn().mockResolvedValue([]),
      get: vi.fn(),
      putCollection: vi.fn().mockResolvedValue({}),
      items: vi.fn().mockResolvedValue([]),
      putItem: vi.fn().mockResolvedValue({}),
      content: vi.fn(),
      commit: vi.fn().mockResolvedValue({}),
    };
    const state = signal<AuthState>({
      status: "authenticated",
      user: { userId: "u1", username: "an", expiresAt: "" },
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: SvgSyncService, useValue: api },
        {
          provide: AuthManagement,
          useValue: { state, user: () => state().user },
        },
      ],
    });
    sync = runInInjectionContext(
      TestBed.inject(Injector),
      () => new SvgSyncManagement(reader),
    );
  });

  it("uploads only items the server lacks, then commits the exact set under a stable per-account ID", async () => {
    api.items.mockResolvedValueOnce([
      { id: "a", sha256: await sha256Hex(bytes("a")), committed: true },
    ]);
    expect(await sync.save(COLLECTION_ID, "Icon", [meta("a"), meta("b")])).toBe(
      true,
    );
    const remoteId = JSON.parse(localStorage.getItem(linkKey("u1"))!)[
      COLLECTION_ID
    ];
    expect(api.putCollection).toHaveBeenCalledWith(remoteId, "Icon");
    expect(api.putItem).toHaveBeenCalledTimes(1);
    expect(api.putItem.mock.calls[0][1]).toBe("b");
    expect(atob(api.putItem.mock.calls[0][2].contentBase64)).toBe(
      new TextDecoder().decode(bytes("b")),
    );
    expect(api.commit).toHaveBeenCalledWith(remoteId, "Icon", ["a", "b"]);
    expect(sync.status()).toBe("saved");
    expect(sync.uploaded()).toBe(2);
    await sync.save(COLLECTION_ID, "Icon", [meta("a")]);
    expect(api.commit).toHaveBeenLastCalledWith(remoteId, "Icon", ["a"]);
  });

  it("a network failure stops without commit; retry resumes and skips what the server already has", async () => {
    api.putItem
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(
        new ApiError("network", 0, "NETWORK", "Không kết nối được máy chủ."),
      );
    expect(await sync.save(COLLECTION_ID, "Icon", [meta("a"), meta("b")])).toBe(
      false,
    );
    expect(sync.status()).toBe("error");
    expect(api.commit).not.toHaveBeenCalled();
    api.items.mockResolvedValueOnce([
      { id: "a", sha256: await sha256Hex(bytes("a")), committed: false },
    ]);
    expect(await sync.save(COLLECTION_ID, "Icon", [meta("a"), meta("b")])).toBe(
      true,
    );
    expect(api.putItem.mock.calls.map((c) => c[1])).toEqual(["a", "b", "b"]);
  });

  it("quota errors list the items not saved and never report success", async () => {
    api.putItem
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(
        new ApiError(
          "quota",
          422,
          "QUOTA_EXCEEDED",
          "Vượt hạn mức 2.000 mục / 50 MiB cho bộ SVG.",
        ),
      );
    expect(await sync.save(COLLECTION_ID, "Icon", [meta("a"), meta("b")])).toBe(
      false,
    );
    expect(sync.status()).toBe("quota");
    expect(sync.failed()).toEqual([
      { name: "b.svg", message: "Vượt hạn mức 2.000 mục / 50 MiB cho bộ SVG." },
    ]);
    expect(api.commit).not.toHaveBeenCalled();
  });
});
