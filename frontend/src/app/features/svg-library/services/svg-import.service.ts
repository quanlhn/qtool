import {
  ImportStatus,
  SvgErrorCode,
  errorCode,
} from "../models/svg-library.enums";
import {
  AcceptedSvg,
  COLLECTION_ID,
  ImportEntry,
  PreparedSvgItem,
  SvgItemMetadata,
  SvgThumbnail,
} from "../models/svg-library.models";

interface Validator {
  validate(file: File): Promise<AcceptedSvg>;
}
interface Thumbnailer {
  create(
    svg: AcceptedSvg,
    itemId: string,
    signal?: AbortSignal,
  ): Promise<SvgThumbnail>;
}
interface Writer {
  commitItem(item: PreparedSvgItem): Promise<SvgItemMetadata>;
}
interface ImportCallbacks {
  entry(entry: ImportEntry): void;
  saved(metadata: SvgItemMetadata): void;
}

export class SvgImportService {
  constructor(
    private readonly validator: Validator,
    private readonly thumbnails: Thumbnailer,
    private readonly repository: Writer,
  ) {}

  async run(
    files: readonly File[],
    batchId: string,
    callbacks: ImportCallbacks,
    signal: AbortSignal,
  ): Promise<void> {
    for (let index = 0; index < files.length && !signal.aborted; index++) {
      const file = files[index];
      const entry = { id: batchId + ":" + index, fileName: file.name };
      try {
        callbacks.entry({ ...entry, status: ImportStatus.Validating });
        const svg = await this.validator.validate(file);
        if (signal.aborted) break;
        const id = crypto.randomUUID();
        callbacks.entry({ ...entry, status: ImportStatus.Thumbnailing });
        const thumbnail = await this.thumbnails.create(svg, id, signal);
        if (signal.aborted) break;
        const metadata: SvgItemMetadata = {
          id,
          collectionId: COLLECTION_ID,
          originalName: file.name,
          normalizedName: file.name.toLowerCase(),
          sizeBytes: file.size,
          createdAt: Date.now(),
          policyVersion: 1,
          thumbnailVersion: 1,
        };
        callbacks.entry({ ...entry, status: ImportStatus.Persisting });
        const committed = await this.repository.commitItem({
          metadata,
          thumbnail,
          original: { itemId: id, blob: svg.blob },
        });
        if (!signal.aborted) {
          callbacks.saved(committed);
          callbacks.entry({ ...entry, status: ImportStatus.Saved, itemId: id });
        }
      } catch (error) {
        if (!signal.aborted)
          callbacks.entry({
            ...entry,
            status: ImportStatus.Failed,
            errorCode: errorCode(error, SvgErrorCode.FileRead),
          });
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }
}
