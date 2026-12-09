import { Injectable, inject } from "@angular/core";
import { ApiClient } from "../../../core/api/api-client.service";

export interface AccountCollection {
  readonly id: string;
  readonly name: string;
  readonly itemCount: number;
  readonly totalBytes: number;
  readonly updatedAt: string;
}
export interface AccountItem {
  readonly id: string;
  readonly name: string;
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly committed: boolean;
}
export interface ItemUpload {
  readonly name: string;
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly contentBase64: string;
}

/** FR-06 account API (docs/openapi.yaml tag svg). */
@Injectable({ providedIn: "root" })
export class SvgSyncService {
  private readonly api = inject(ApiClient);
  private path(id: string): string {
    return `/api/svg-collections/${encodeURIComponent(id)}`;
  }
  list(): Promise<AccountCollection[]> {
    return this.api.get("/api/svg-collections");
  }
  get(id: string): Promise<AccountCollection> {
    return this.api.get(this.path(id));
  }
  putCollection(id: string, name: string): Promise<AccountCollection> {
    return this.api.put(this.path(id), { name });
  }
  items(id: string): Promise<AccountItem[]> {
    return this.api.get(this.path(id) + "/items");
  }
  putItem(
    id: string,
    itemId: string,
    upload: ItemUpload,
  ): Promise<AccountItem> {
    return this.api.put(
      `${this.path(id)}/items/${encodeURIComponent(itemId)}`,
      upload,
    );
  }
  content(id: string, itemId: string): Promise<Blob> {
    return this.api.getBlob(
      `${this.path(id)}/items/${encodeURIComponent(itemId)}/content`,
    );
  }
  commit(
    id: string,
    name: string,
    itemIds: readonly string[],
  ): Promise<AccountCollection> {
    return this.api.post(this.path(id) + "/commit", { name, itemIds });
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", bytes as BufferSource),
  );
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
