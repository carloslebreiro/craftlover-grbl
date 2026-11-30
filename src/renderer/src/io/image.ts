import type { Bitmap } from '../core/types';
import { pdfPageVectors, type PdfPageVector } from './pdfVector';
import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

/** Convert a canvas to grayscale (transparent pixels count as white). */
export function canvasToBitmap(canvas: HTMLCanvasElement): Bitmap {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const gray = new Uint8Array(width * height);
  for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
    const a = data[i + 3] / 255;
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[j] = Math.round(l * a + 255 * (1 - a));
  }
  return { width, height, gray, url: grayToUrl(gray, width, height) };
}

export function grayToUrl(gray: Uint8Array, width: number, height: number): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  for (let j = 0, i = 0; j < gray.length; j++, i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = gray[j];
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/** Pixel cap so very large images do not freeze the app. */
const MAX_PIXELS = 4000 * 4000;

export async function importRaster(data: Uint8Array, mime: string): Promise<{ bitmap: Bitmap; w: number; h: number; trimmed?: boolean }> {
  const blob = new Blob([data as BlobPart], { type: mime });
  const img = await createImageBitmap(blob);
  let { width, height } = img;
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
  width = Math.round(width * k);
  height = Math.round(height * k);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  img.close();
  // Trim the white (or transparent) margin around the picture, so the object, the frame and
  // the engraving cover only what is really there
  let src = c;
  const box = inkBox(ctx.getImageData(0, 0, width, height));
  if (box && (box.w < width || box.h < height)) {
    src = document.createElement('canvas');
    src.width = box.w;
    src.height = box.h;
    src.getContext('2d')!.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  }
  // Default 254 DPI (10 dots/mm); scale down if larger than 150 mm (the full picture decides the scale)
  const s = Math.min(1, 150 / Math.max(width / 10, height / 10));
  return { bitmap: canvasToBitmap(src), w: (src.width / 10) * s, h: (src.height / 10) * s, trimmed: src !== c };
}

export interface PdfPage {
  /** Vector paths for cutting/scoring (may be empty) */
  vector: PdfPageVector;
  /** 300 DPI render of the page — only created when it has text/images or no vector paths */
  raster: { bitmap: Bitmap; w: number; h: number } | null;
}

/** Pixel box around everything that is not (almost) white, with a 2-pixel margin; null when blank */
export function inkBox(img: { width: number; height: number; data: ArrayLike<number> }, white = 245) {
  const { width: W, height: H, data: d } = img;
  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i] < white || d[i + 1] < white || d[i + 2] < white) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 2);
  y0 = Math.max(0, y0 - 2);
  x1 = Math.min(W - 1, x1 + 2);
  y1 = Math.min(H - 1, y1 + 2);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Read PDF/AI: extract vector paths, plus a rendered image when the page has text or images. */
export async function importPdf(data: Uint8Array): Promise<PdfPage[]> {
  const task = pdfjs.getDocument({ data: data.slice() });
  const doc = await task.promise;
  const out: PdfPage[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const vector = await pdfPageVectors(page);
      let raster: PdfPage['raster'] = null;
      if (vector.paths.length === 0 || vector.hasText || vector.hasImage) {
        const base = page.getViewport({ scale: 1 }); // units: pt
        let scale = 300 / 72;
        if (base.width * base.height * scale * scale > MAX_PIXELS) scale = Math.sqrt(MAX_PIXELS / (base.width * base.height));
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = Math.ceil(vp.width);
        c.height = Math.ceil(vp.height);
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas: c } as any).promise;
        // Trim the white page around what is printed on it (a blank page gives no image at all)
        const box = inkBox(ctx.getImageData(0, 0, c.width, c.height));
        if (box) {
          const t = document.createElement('canvas');
          t.width = box.w;
          t.height = box.h;
          t.getContext('2d')!.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
          const mmPerPx = 25.4 / 72 / scale;
          raster = { bitmap: canvasToBitmap(t), w: box.w * mmPerPx, h: box.h * mmPerPx };
        }
      }
      out.push({ vector, raster });
    }
  } finally {
    await task.destroy();
  }
  return out;
}
