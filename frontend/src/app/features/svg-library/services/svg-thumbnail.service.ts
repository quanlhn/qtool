import { AcceptedSvg, SvgThumbnail } from "../models/svg-library.models";
import { SvgRasterService } from "./svg-raster.service";
export class SvgThumbnailService {
  async create(
    svg: AcceptedSvg,
    itemId: string,
    signal?: AbortSignal,
  ): Promise<SvgThumbnail> {
    const result = await new SvgRasterService().create(svg, 128, signal);
    return {
      itemId,
      blob: result.blob,
      mimeType: "image/png",
      width: 128,
      height: 128,
      version: 1,
    };
  }
}
