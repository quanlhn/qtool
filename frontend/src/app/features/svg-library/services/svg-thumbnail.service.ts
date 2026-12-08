import { AcceptedSvg, SvgThumbnail } from '../models/svg-library.models';
import { SvgErrorCode, SvgLibraryError } from '../models/svg-library.enums';

export class SvgThumbnailService {
  async create(svg: AcceptedSvg, itemId: string, signal?: AbortSignal): Promise<SvgThumbnail> {
    const url = URL.createObjectURL(new Blob([svg.blob], { type: 'image/svg+xml' }));
    const image = new Image();
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        const fail = () => { clean(); reject(new SvgLibraryError(SvgErrorCode.Preview)); };
        const timer = setTimeout(fail, 10000);
        const clean = () => { clearTimeout(timer); signal?.removeEventListener('abort', fail); };
        signal?.addEventListener('abort', fail, { once: true });
        image.onerror = () => { clean(); fail(); };
        image.onload = () => {
          try {
            if (signal?.aborted || !image.naturalWidth || !image.naturalHeight) { clean(); fail(); return; }
            const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
            const context = canvas.getContext('2d');
            if (!context) { clean(); fail(); return; }
            const scale = Math.min(128 / image.naturalWidth, 128 / image.naturalHeight);
            const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
            context.drawImage(image, (128 - width) / 2, (128 - height) / 2, width, height);
            canvas.toBlob(value => { clean(); if (value && !signal?.aborted) resolve(value); else fail(); }, 'image/png');
          } catch { clean(); fail(); }
        };
        if (signal?.aborted) { clean(); fail(); } else image.src = url;
      });
      return { itemId, blob, mimeType: 'image/png', width: 128, height: 128, version: 1 };
    } catch { throw new SvgLibraryError(SvgErrorCode.Preview); }
    finally { image.onload = null; image.onerror = null; image.src = ''; URL.revokeObjectURL(url); }
  }
}
