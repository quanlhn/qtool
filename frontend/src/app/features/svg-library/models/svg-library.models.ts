import { ImportStatus, LoadStatus, MutationStatus } from "./svg-library.enums";

export const COLLECTION_ID = "local-default" as const;
export interface SvgCollection {
  readonly id: typeof COLLECTION_ID;
  readonly name: string;
  readonly updatedAt: number;
}
export interface SvgItemMetadata {
  readonly id: string;
  readonly collectionId: typeof COLLECTION_ID;
  readonly originalName: string;
  readonly normalizedName: string;
  readonly sizeBytes: number;
  readonly createdAt: number;
  readonly policyVersion: 1;
  readonly thumbnailVersion: 1;
}
export interface SvgThumbnail {
  readonly itemId: string;
  readonly blob: Blob;
  readonly mimeType: "image/png";
  readonly width: 128;
  readonly height: 128;
  readonly version: 1;
}
export interface SvgOriginal {
  readonly itemId: string;
  readonly blob: Blob;
}
export interface AcceptedSvg {
  readonly blob: Blob;
  readonly policyVersion: 1;
}
export interface PreparedSvgItem {
  readonly metadata: SvgItemMetadata;
  readonly thumbnail: SvgThumbnail;
  readonly original: SvgOriginal;
}
export interface LibrarySnapshot {
  readonly collection: SvgCollection | null;
  readonly metadata: readonly SvgItemMetadata[];
}
interface EntryBase {
  readonly id: string;
  readonly fileName: string;
}
export type ImportEntry =
  | (EntryBase & {
      readonly status: ImportStatus.Saved;
      readonly itemId: string;
    })
  | (EntryBase & {
      readonly status: ImportStatus.Failed;
      readonly errorCode: import("./svg-library.enums").SvgErrorCode;
    })
  | (EntryBase & {
      readonly status:
        | ImportStatus.Queued
        | ImportStatus.Validating
        | ImportStatus.Thumbnailing
        | ImportStatus.Persisting;
    });
export interface ImportBatch {
  readonly id: string;
  readonly entries: readonly ImportEntry[];
  readonly total: number;
  readonly processed: number;
  readonly succeeded: number;
  readonly failed: number;
}
/** Runtime state shape; mutation controls are implemented in Phase 6. */
export interface SvgLibraryState {
  readonly loadStatus: LoadStatus;
  readonly metadata: readonly SvgItemMetadata[];
  readonly query: string;
  readonly visibleItems: readonly SvgItemMetadata[];
  readonly collectionNameDraft: string;
  readonly mutationStatus: MutationStatus;
  readonly viewportItemIds: readonly string[];
}
