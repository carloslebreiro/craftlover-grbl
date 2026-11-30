import type { Item, Layer } from './types';

export interface Raster {
  cols: number;
  rows: number;
  /** Power level 0..1 (fraction of the layer power); row 0 is the TOP row */
  data: Float32Array;
  /** Size of one dot in X/Y (mm) */
  px: number;
  py: number;
}

/** Layer/size parameters that change the sampled result (geometry is handled by identity). */
function paramKey(item: Item, layer: Layer) {
  return [
    item.w,
    item.h,
    item.srcW,
    item.srcH,
    layer.lineInterval,
    layer.dither,
    layer.threshold,
    layer.minPower,
    layer.power,
    layer.mode,
    layer.negative,
    layer.brightness,
    layer.contrast,
    layer.gamma,
    layer.halftoneCell,
    layer.halftoneAngle,
    layer.whiteCut,
    item.mask?.id,
  ].join('|');
}

/**
 * Cache sampled rasters per geometry object. Items are immutable: any edit to the shape
 * (rotate, flip, reshape, trace, project load …) produces a new `paths` array or `bitmap`
 * object, so a WeakMap keyed by that object can never return a stale raster — even when
 * the size and path count stay the same (e.g. a 180° rotation).
 */
export function createRasterCache(sample: (item: Item, layer: Layer) => Raster) {
  const cache = new WeakMap<object, Map<string, Raster>>();
  return (item: Item, layer: Layer): Raster => {
    const geom: object | undefined = item.kind === 'bitmap' ? item.bitmap : item.paths;
    if (!geom) return sample(item, layer);
    let byParams = cache.get(geom);
    if (!byParams) cache.set(geom, (byParams = new Map()));
    const k = paramKey(item, layer);
    let r = byParams.get(k);
    if (!r) {
      r = sample(item, layer);
      if (byParams.size > 8) byParams.clear();
      byParams.set(k, r);
    }
    return r;
  };
}

/** Sample an object into a dot grid at the layer's line interval (needs a browser canvas). */
function sampleRaster(item: Item, layer: Layer): Raster {
  const iv = Math.max(0.02, layer.lineInterval);
  const cols = Math.max(1, Math.round(item.w / iv));
  const rows = Math.max(1, Math.round(item.h / iv));
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cols, rows);

  if (item.kind === 'bitmap' && item.bitmap) {
    const src = document.createElement('canvas');
    src.width = item.bitmap.width;
    src.height = item.bitmap.height;
    const sctx = src.getContext('2d')!;
    const img = sctx.createImageData(src.width, src.height);
    const g = item.bitmap.gray;
    for (let j = 0, i = 0; j < g.length; j++, i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = g[j];
      img.data[i + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, cols, rows);
    // Mask: everything outside the mask shape turns white (not engraved)
    if (item.mask?.paths.length) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.rect(0, 0, cols, rows);
      for (const pl of item.mask.paths) {
        pl.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * cols, rows - p.y * rows) : ctx.lineTo(p.x * cols, rows - p.y * rows)));
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
  } else if (item.paths) {
    // Fill vectors with the even-odd rule (holes inside letters stay open)
    const sx = cols / item.srcW;
    const sy = rows / item.srcH;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    for (const pl of item.paths) {
      pl.forEach((p, i) => {
        const x = p.x * sx;
        const y = rows - p.y * sy;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }

  const rgba = ctx.getImageData(0, 0, cols, rows).data;
  const g = new Float32Array(cols * rows);
  for (let j = 0, i = 0; j < g.length; j++, i += 4) g[j] = rgba[i] / 255; // 0 = black, 1 = white
  return { cols, rows, data: grayToPower(g, cols, rows, layer), px: item.w / cols, py: item.h / rows };
}

export const DEFAULT_WHITE_CUT = 245;

/** Image adjustments of an image layer on gray levels (0 = black, 1 = white), in place. */
export function adjustGray(g: Float32Array, layer: Pick<Layer, 'negative' | 'brightness' | 'contrast' | 'gamma'>) {
  const b = (layer.brightness ?? 0) / 200;
  const c = Math.max(-100, Math.min(100, layer.contrast ?? 0)) / 100;
  const f = c >= 0 ? 1 / Math.max(0.01, 1 - c * 0.99) : 1 + c;
  const gm = Math.max(0.2, Math.min(5, layer.gamma ?? 1));
  if (!layer.negative && !b && !c && gm === 1) return g;
  for (let j = 0; j < g.length; j++) {
    let v = layer.negative ? 1 - g[j] : g[j];
    v = (v - 0.5) * f + 0.5 + b;
    v = Math.min(1, Math.max(0, v));
    if (gm !== 1) v = Math.pow(v, 1 / gm);
    g[j] = v;
  }
  return g;
}

/** Error-diffusion kernels: [dx, dy, weight] for a left-to-right row, and the divisor */
const KERNELS: Record<string, { k: [number, number, number][]; div: number }> = {
  floyd: { k: [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]], div: 16 },
  jarvis: {
    k: [[1, 0, 7], [2, 0, 5], [-2, 1, 3], [-1, 1, 5], [0, 1, 7], [1, 1, 5], [2, 1, 3], [-2, 2, 1], [-1, 2, 3], [0, 2, 5], [1, 2, 3], [2, 2, 1]],
    div: 48,
  },
  stucki: {
    k: [[1, 0, 8], [2, 0, 4], [-2, 1, 2], [-1, 1, 4], [0, 1, 8], [1, 1, 4], [2, 1, 2], [-2, 2, 1], [-1, 2, 2], [0, 2, 4], [1, 2, 2], [2, 2, 1]],
    div: 42,
  },
  burkes: { k: [[1, 0, 8], [2, 0, 4], [-2, 1, 2], [-1, 1, 4], [0, 1, 8], [1, 1, 4], [2, 1, 2]], div: 32 },
  sierra: { k: [[1, 0, 5], [2, 0, 3], [-2, 1, 2], [-1, 1, 4], [0, 1, 5], [1, 1, 4], [2, 1, 2], [-1, 2, 2], [0, 2, 3], [1, 2, 2]], div: 32 },
  sierraLite: { k: [[1, 0, 2], [-1, 1, 1], [0, 1, 1]], div: 4 },
  // Atkinson spreads only 3/4 of the error: crisper, with more contrast
  atkinson: { k: [[1, 0, 1], [2, 0, 1], [-1, 1, 1], [0, 1, 1], [1, 1, 1], [0, 2, 1]], div: 8 },
};

const BAYER8 = (() => {
  const m = [[0]];
  let n = 1;
  let cur = m;
  while (n < 8) {
    const next: number[][] = [];
    for (let y = 0; y < n * 2; y++) {
      next.push([]);
      for (let x = 0; x < n * 2; x++) {
        const q = [0, 2, 3, 1][(y >= n ? 2 : 0) + (x >= n ? 1 : 0)];
        next[y].push(4 * cur[y % n][x % n] + q);
      }
    }
    cur = next;
    n *= 2;
  }
  return cur;
})();

/**
 * Gray levels (0 = black, 1 = white, row 0 on top) → laser power per dot (0..1 of the layer
 * power), with the layer's image adjustments and dithering. Fill layers are plain black/white.
 */
export function grayToPower(g: Float32Array, cols: number, rows: number, layer: Layer): Float32Array {
  const data = new Float32Array(cols * rows);
  if (layer.mode === 'image') {
    adjustGray(g, layer);
    // Off-white background (paper, JPEG noise): pure white, so no stray dots are burnt there
    const cut = Math.min(255, Math.max(128, layer.whiteCut ?? DEFAULT_WHITE_CUT)) / 255;
    if (cut < 1) for (let j = 0; j < g.length; j++) if (g[j] >= cut) g[j] = 1;
  }
  const mode = layer.mode === 'fill' ? 'threshold' : layer.dither;
  const minF = Math.min(1, layer.minPower / Math.max(1, layer.power));

  if (mode === 'threshold') {
    const th = layer.mode === 'fill' ? 0.5 : layer.threshold / 255;
    for (let j = 0; j < g.length; j++) data[j] = g[j] < th ? 1 : 0;
  } else if (mode === 'ordered') {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const j = y * cols + x;
        data[j] = g[j] < (BAYER8[y % 8][x % 8] + 0.5) / 64 ? 1 : 0;
      }
  } else if (mode === 'halftone' || mode === 'newsprint') {
    screen(g, data, cols, rows, layer, mode);
  } else if (mode === 'sketch') {
    sketch(g, data, cols, rows, layer);
  } else if (KERNELS[mode]) {
    const { k, div } = KERNELS[mode];
    const buf = Float32Array.from(g);
    for (let y = 0; y < rows; y++) {
      // Serpentine scan to reduce directional artefacts
      const ltr = y % 2 === 0;
      for (let n = 0; n < cols; n++) {
        const x = ltr ? n : cols - 1 - n;
        const j = y * cols + x;
        const old = buf[j];
        const v = old < 0.5 ? 0 : 1;
        data[j] = v === 0 ? 1 : 0;
        const err = old - v;
        for (const [kx, ky, w] of k) {
          const xx = x + (ltr ? kx : -kx);
          const yy = y + ky;
          if (xx >= 0 && xx < cols && yy < rows) buf[yy * cols + xx] += (err * w) / div;
        }
      }
    }
  } else {
    // Grayscale: power follows darkness; near-white dots turn the laser off
    for (let j = 0; j < g.length; j++) {
      const dark = 1 - g[j];
      data[j] = dark < 0.02 ? 0 : minF + (1 - minF) * dark;
    }
  }
  return data;
}

/**
 * Halftone: round dots on a screen turned by the screen angle, dot size following the darkness
 * (the classic newspaper-photo look). Newsprint: parallel lines whose width follows the darkness.
 * One screen cell is `halftoneCell` mm (default 1 mm), made of several engraving dots.
 */
function screen(g: Float32Array, data: Float32Array, cols: number, rows: number, layer: Layer, mode: 'halftone' | 'newsprint') {
  const iv = Math.max(0.02, layer.lineInterval);
  const cell = Math.max(2, (layer.halftoneCell ?? 1) / iv);
  const a = (((layer.halftoneAngle ?? (mode === 'halftone' ? 45 : 0)) % 180) * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const j = y * cols + x;
      const dark = 1 - g[j];
      if (dark < 0.02) continue;
      const u = (x * cos + y * sin) / cell;
      const v = (-x * sin + y * cos) / cell;
      // Spot function: 1 at the cell centre, 0 at its edge; a dot burns where dark > 1 − spot
      const spot = mode === 'halftone' ? (Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v)) / 4 + 0.5 : (Math.cos(2 * Math.PI * v) + 1) / 2;
      data[j] = dark >= 1 - spot ? 1 : 0;
    }
}

/**
 * Sketch: only the edges of the picture (Sobel gradient), like a pencil drawing. The threshold
 * slider sets how strong an edge must be (lower = more lines).
 */
function sketch(g: Float32Array, data: Float32Array, cols: number, rows: number, layer: Layer) {
  const at = (x: number, y: number) => g[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];
  const mag = new Float32Array(cols * rows);
  let max = 0;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      const m = Math.hypot(gx, gy);
      mag[y * cols + x] = m;
      if (m > max) max = m;
    }
  if (!(max > 0)) return;
  const th = (layer.threshold / 255) * 0.6;
  for (let j = 0; j < mag.length; j++) data[j] = mag[j] / max > th ? 1 : 0;
}

export const rasterize = createRasterCache(sampleRaster);
