import { effect, inject, signal } from "@angular/core";
import { ApiError } from "../../../core/api/api-client.service";
import { AuthManagement } from "../../../core/auth/auth.management";
import { SvgItemMetadata } from "../models/svg-library.models";
import { SvgOriginalReader } from "../storage/svg-storage.tokens";
import {
  AccountCollection,
  SvgSyncService,
  sha256Hex,
  toBase64,
} from "./svg-sync.service";

export type SyncStatus =
  | "idle"
  | "preparing"
  | "uploading"
  | "committing"
  | "saved"
  | "error"
  | "quota";
export interface FailedItem {
  readonly name: string;
  readonly message: string;
}
/** Only IDs live in localStorage, per account (research R9). */
export const linkKey = (userId: string) => "pt-svg-link:" + userId;

/**
 * "Lưu vào tài khoản" (FR-06-S01–S04, S07): reads local originals without changing them, uploads only items whose
 * bytes the server does not already have, then commits the exact item set. Retrying resumes where it stopped.
 */
/** Created by the library page factory (needs the page's repository). */
export class SvgSyncManagement {
  private readonly api = inject(SvgSyncService);
  private readonly auth = inject(AuthManagement);
  readonly status = signal<SyncStatus>("idle");
  readonly uploaded = signal(0);
  readonly total = signal(0);
  readonly failed = signal<readonly FailedItem[]>([]);
  readonly error = signal("");
  readonly collections = signal<readonly AccountCollection[]>([]);
  readonly collectionsError = signal("");

  constructor(private readonly reader: SvgOriginalReader) {
    effect(() => {
      if (this.auth.state().status === "authenticated")
        void this.loadCollections();
      else {
        this.collections.set([]);
        this.status.set("idle");
        this.failed.set([]);
        this.error.set("");
      }
    });
  }

  busy(): boolean {
    return ["preparing", "uploading", "committing"].includes(this.status());
  }

  async loadCollections(): Promise<void> {
    try {
      this.collections.set(await this.api.list());
      this.collectionsError.set("");
    } catch (error) {
      this.collectionsError.set((error as ApiError).message);
    }
  }

  async save(
    localCollectionId: string,
    name: string,
    items: readonly SvgItemMetadata[],
  ): Promise<boolean> {
    const user = this.auth.user();
    if (!user || this.busy()) return false;
    this.failed.set([]);
    this.error.set("");
    this.uploaded.set(0);
    this.total.set(items.length);
    if (!items.length) {
      this.error.set("Bộ SVG đang trống, chưa có gì để lưu.");
      this.status.set("error");
      return false;
    }
    this.status.set("preparing");
    const remoteId = this.remoteId(user.userId, localCollectionId);
    try {
      await this.api.putCollection(remoteId, name);
      const remote = new Map(
        (await this.api.items(remoteId)).map((item) => [item.id, item.sha256]),
      );
      this.status.set("uploading");
      const failed: FailedItem[] = [];
      let quota = false;
      // shortcut: one upload at a time; parallelize if 500-item saves prove slow on real networks.
      for (const item of items) {
        const bytes = new Uint8Array(
          await (await this.reader.readOriginal(item.id)).blob.arrayBuffer(),
        );
        const sha256 = await sha256Hex(bytes);
        if (remote.get(item.id) !== sha256) {
          try {
            await this.api.putItem(remoteId, item.id, {
              name: item.originalName,
              sizeBytes: bytes.length,
              sha256,
              contentBase64: toBase64(bytes),
            });
          } catch (raw) {
            const error = raw as ApiError;
            if (error.kind !== "quota" && error.kind !== "validation")
              throw error;
            quota ||= error.kind === "quota";
            failed.push({ name: item.originalName, message: error.message });
            continue;
          }
        }
        this.uploaded.update((n) => n + 1);
      }
      if (failed.length) {
        this.failed.set(failed);
        this.error.set(
          `Chưa lưu vào tài khoản: ${failed.length} mục không được máy chủ nhận. Bộ trong tài khoản chưa thay đổi.`,
        );
        this.status.set(quota ? "quota" : "error");
        return false;
      }
      this.status.set("committing");
      await this.api.commit(
        remoteId,
        name,
        items.map((item) => item.id),
      );
      this.status.set("saved");
      void this.loadCollections();
      return true;
    } catch (error) {
      this.error.set(
        (error as ApiError).message ?? "Không lưu được, hãy thử lại.",
      );
      this.status.set("error");
      return false;
    }
  }

  /** Same account collection for every save of this local collection by this account (FR-06-S03). */
  private remoteId(userId: string, localCollectionId: string): string {
    let links: Record<string, string> = {};
    try {
      links = JSON.parse(
        localStorage.getItem(linkKey(userId)) ?? "{}",
      ) as Record<string, string>;
    } catch {
      /* corrupt entry: start a new link */
    }
    if (!links[localCollectionId]) {
      links[localCollectionId] = crypto.randomUUID();
      try {
        localStorage.setItem(linkKey(userId), JSON.stringify(links));
      } catch {
        /* storage full: this save still works */
      }
    }
    return links[localCollectionId];
  }
}
