import { SvgImportService } from "./svg-import.service";
import {
  ImportStatus,
  SvgErrorCode,
  SvgLibraryError,
} from "../models/svg-library.enums";
import { ImportEntry } from "../models/svg-library.models";

describe("FR-06 import commits per file", () => {
  it("keeps duplicate names separate, continues after quota failure and stops starting files after destroy", async () => {
    const controller = new AbortController();
    const ids: string[] = [];
    const saved = vi.fn();
    const validate = vi.fn(async (file: File) => ({
      blob: file,
      policyVersion: 1 as const,
    }));
    const create = vi.fn(async (_svg: unknown, id: string) => ({
      itemId: id,
      blob: new Blob(["png"], { type: "image/png" }),
      mimeType: "image/png" as const,
      width: 128 as const,
      height: 128 as const,
      version: 1 as const,
    }));
    const commitItem = vi.fn(
      async (item: import("../models/svg-library.models").PreparedSvgItem) => {
        ids.push(item.metadata.id);
        if (ids.length === 1) throw new SvgLibraryError(SvgErrorCode.Quota);
        controller.abort();
        return item.metadata;
      },
    );
    const entries: ImportEntry[] = [];
    await new SvgImportService({ validate }, { create }, { commitItem }).run(
      [
        new File(["a"], "arrow.svg"),
        new File(["b"], "arrow.svg"),
        new File(["c"], "later.svg"),
      ],
      "batch",
      { entry: (entry) => entries.push(entry), saved },
      controller.signal,
    );
    expect(new Set(ids).size).toBe(2);
    expect(validate).toHaveBeenCalledTimes(2);
    expect(entries).toContainEqual(
      expect.objectContaining({
        status: ImportStatus.Failed,
        errorCode: SvgErrorCode.Quota,
      }),
    );
    expect(saved).not.toHaveBeenCalled();
  });
  it("does not announce saved before commit completes and continues after a file fails", async () => {
    let finish!: () => void;
    const committed = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const validate = vi.fn(async (file: File) => {
      if (file.name === "broken.svg")
        throw new SvgLibraryError(SvgErrorCode.Invalid);
      return { blob: file, policyVersion: 1 as const };
    });
    const create = vi.fn(async (_svg: unknown, id: string) => ({
      itemId: id,
      blob: new Blob(["png"], { type: "image/png" }),
      mimeType: "image/png" as const,
      width: 128 as const,
      height: 128 as const,
      version: 1 as const,
    }));
    const commitItem = vi.fn(
      async (item: import("../models/svg-library.models").PreparedSvgItem) => {
        await committed;
        return item.metadata;
      },
    );
    const importer = new SvgImportService(
      { validate },
      { create },
      { commitItem },
    );
    const entries: ImportEntry[] = [];
    const saved = vi.fn();
    const run = importer.run(
      [new File(["good"], "arrow.svg"), new File(["bad"], "broken.svg")],
      "batch",
      { entry: (entry) => entries.push(entry), saved },
      new AbortController().signal,
    );
    await vi.waitFor(() => expect(commitItem).toHaveBeenCalledOnce());
    expect(entries.some((entry) => entry.status === ImportStatus.Saved)).toBe(
      false,
    );
    finish();
    await run;
    expect(saved).toHaveBeenCalledOnce();
    expect(entries.at(-1)).toMatchObject({
      fileName: "broken.svg",
      status: ImportStatus.Failed,
      errorCode: SvgErrorCode.Invalid,
    });
  });
});
