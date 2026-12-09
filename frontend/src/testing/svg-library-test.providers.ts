import { Provider } from "@angular/core";
import {
  SVG_DB_NAME,
  SVG_DIAGNOSTICS,
  SVG_STORAGE_HOOKS,
  StorageDiagnostics,
  StorageHooks,
  SvgStoreName,
} from "../app/features/svg-library/storage/svg-storage.tokens";
import {
  SvgErrorCode,
  SvgLibraryError,
} from "../app/features/svg-library/models/svg-library.enums";

/** Only reachable from main.browser-test.ts; never imported by the production entry. */
export function svgLibraryTestProviders(): Provider[] {
  const name = "personal-toolbox-svg-browser-test";
  const reads: Record<SvgStoreName, number> = {
    collections: 0,
    itemMetadata: 0,
    thumbnails: 0,
    originals: 0,
  };
  let commits = 0;
  let nextFault = sessionStorage.getItem("svg-test-next-read") ?? "";
  sessionStorage.removeItem("svg-test-next-read");
  const diagnostics: StorageDiagnostics = {
    read: (store, count) => {
      reads[store] += count;
    },
    committed: () => {
      commits++;
    },
  };
  const hooks: StorageHooks = {
    beforeRead: () => {
      if (nextFault === "read" || nextFault === "unavailable") {
        const error =
          nextFault === "read" ? SvgErrorCode.Read : SvgErrorCode.Unavailable;
        nextFault = "";
        throw new SvgLibraryError(error);
      }
    },
    beforeWrite: () => {
      if (nextFault === "quota") {
        nextFault = "";
        throw new SvgLibraryError(SvgErrorCode.Quota);
      }
    },
    afterAdd: (tx) => {
      if (nextFault === "abort") {
        nextFault = "";
        tx.abort();
      }
    },
    afterMutation: (tx) => {
      if (nextFault === "abort") {
        nextFault = "";
        tx.abort();
      }
    },
  };
  const readStore = async (store: SvgStoreName): Promise<unknown[]> => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("Test database open failed"));
    });
    try {
      return await new Promise<unknown[]>((resolve, reject) => {
        const tx = db.transaction(store, "readonly");
        const request = tx.objectStore(store).getAll();
        tx.oncomplete = () => resolve(request.result as unknown[]);
        tx.onabort = () => reject(new Error("Test oracle read failed"));
      });
    } finally {
      db.close();
    }
  };
  const bridge = {
    thumbnailHashes: async () => {
      const rows = (await readStore("thumbnails")) as {
        itemId: string;
        blob: Blob;
      }[];
      return Promise.all(
        rows.map(async (row) => ({
          id: row.itemId,
          hash: Array.from(
            new Uint8Array(
              await crypto.subtle.digest(
                "SHA-256",
                await row.blob.arrayBuffer(),
              ),
            ),
          )
            .map((value) => value.toString(16).padStart(2, "0"))
            .join(""),
        })),
      );
    },
    counters: () => ({ reads: { ...reads }, commits }),
    reset: () => {
      for (const store of Object.keys(reads) as SvgStoreName[])
        reads[store] = 0;
      commits = 0;
    },
    fault: (mode: "read" | "quota" | "abort" | "unavailable") => {
      nextFault = mode;
    },
    failReadOnReload: () =>
      sessionStorage.setItem("svg-test-next-read", "read"),
    counts: async () => {
      const counts: Record<string, number> = {};
      for (const store of [
        "collections",
        "itemMetadata",
        "thumbnails",
        "originals",
      ] as const)
        counts[store] = (await readStore(store)).length;
      return counts;
    },
    originalHashes: async () => {
      const rows = (await readStore("originals")) as {
        itemId: string;
        blob: Blob;
      }[];
      return Promise.all(
        rows.map(async (row) => ({
          id: row.itemId,
          hash: Array.from(
            new Uint8Array(
              await crypto.subtle.digest(
                "SHA-256",
                await row.blob.arrayBuffer(),
              ),
            ),
          )
            .map((value) => value.toString(16).padStart(2, "0"))
            .join(""),
        })),
      );
    },
  };
  Object.defineProperty(window, "__svgTest", {
    value: bridge,
    configurable: true,
  });
  return [
    { provide: SVG_DB_NAME, useValue: name },
    { provide: SVG_DIAGNOSTICS, useValue: diagnostics },
    { provide: SVG_STORAGE_HOOKS, useValue: hooks },
  ];
}
