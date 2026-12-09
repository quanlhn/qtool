import { InjectionToken } from "@angular/core";
import {
  LibrarySnapshot,
  PreparedSvgItem,
  SvgCollection,
  SvgItemMetadata,
  SvgOriginal,
  SvgThumbnail,
} from "../models/svg-library.models";
import { SvgErrorCode } from "../models/svg-library.enums";

export interface SvgLibraryIndexRepository {
  onInvalidated?(listener: (code: SvgErrorCode) => void): () => void;
  loadSnapshot(): Promise<LibrarySnapshot>;
  ensureDefaultCollection(): Promise<SvgCollection>;
  commitItem(item: PreparedSvgItem): Promise<SvgItemMetadata>;
  getThumbnail(itemId: string): Promise<SvgThumbnail>;
  renameCollection(
    collectionId: string,
    draftName: string,
  ): Promise<SvgCollection>;
  removeItem(collectionId: string, itemId: string): Promise<void>;
}
export interface SvgOriginalReader {
  readOriginal(itemId: string): Promise<SvgOriginal>;
}
export type SourceReadResult =
  | { readonly status: "missing" }
  | {
      readonly status: "found";
      readonly source: {
        readonly itemId: string;
        readonly metadata: SvgItemMetadata;
        readonly original: SvgOriginal;
      };
    };
export interface SvgEditorSourceReader {
  readSource(itemId: string): Promise<SourceReadResult>;
}
export const SVG_EDITOR_SOURCE_READER =
  new InjectionToken<SvgEditorSourceReader>("SVG editor source reader");
export type SvgStoreName =
  "collections" | "itemMetadata" | "thumbnails" | "originals";
export interface StorageDiagnostics {
  read(store: SvgStoreName, count: number): void;
  committed(): void;
}
export interface StorageHooks {
  beforeRead?(): void;
  beforeWrite?(): void;
  afterAdd?(transaction: IDBTransaction): void;
  afterMutation?(transaction: IDBTransaction): void;
  invalidated?(code: SvgErrorCode): void;
}
export const SVG_INDEX_REPOSITORY =
  new InjectionToken<SvgLibraryIndexRepository>("SVG index repository");
export const SVG_DB_NAME = new InjectionToken<string>("SVG database name", {
  providedIn: "root",
  factory: () => "personal-toolbox-svg",
});
export const SVG_IDB_FACTORY = new InjectionToken<IDBFactory | undefined>(
  "IndexedDB factory",
  { providedIn: "root", factory: () => globalThis.indexedDB },
);
export const SVG_DIAGNOSTICS = new InjectionToken<StorageDiagnostics>(
  "SVG diagnostics",
  {
    providedIn: "root",
    factory: () => ({ read: () => undefined, committed: () => undefined }),
  },
);
export const SVG_STORAGE_HOOKS = new InjectionToken<StorageHooks>(
  "SVG storage hooks",
  { providedIn: "root", factory: () => ({}) },
);
