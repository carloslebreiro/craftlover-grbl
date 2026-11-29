import qrcode from 'qrcode-generator';
import type { Polyline } from './types';

export type QrLevel = 'L' | 'M' | 'Q' | 'H';

/** QR code modules for `text` (UTF-8): dark[row][col], row 0 at the top. */
export function qrMatrix(text: string, level: QrLevel = 'M'): boolean[][] {
  const q = qrcode(0, level);
  // The library writes every char code as one byte: hand it the UTF-8 bytes as chars
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  q.addData(bin, 'Byte');
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

/**
 * QR code as closed squares, `size` mm wide (quiet zone not included), origin bottom-left.
 * Neighbouring dark modules of a row are merged into one rectangle, so a fill engraves fewer
 * separate shapes. `invert` engraves the light modules instead (for dark materials such as slate),
 * including a 1-module border so the code still has its light frame.
 */
export function qrPaths(text: string, size: number, level: QrLevel = 'M', invert = false): Polyline[] {
  const m = qrMatrix(text, level);
  const border = invert ? 1 : 0;
  const n = m.length + 2 * border;
  const cell = size / n;
  const dark = (r: number, c: number) => {
    const rr = r - border;
    const cc = c - border;
    const inside = rr >= 0 && cc >= 0 && rr < m.length && cc < m.length;
    const d = inside ? m[rr][cc] : false;
    return invert ? !d : d;
  };
  const out: Polyline[] = [];
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!dark(r, c)) {
        c++;
        continue;
      }
      const c0 = c;
      while (c < n && dark(r, c)) c++;
      const x0 = c0 * cell;
      const x1 = c * cell;
      const y1 = (n - r) * cell;
      const y0 = y1 - cell;
      out.push([
        { x: x0, y: y0 },
        { x: x1, y: y0 },
        { x: x1, y: y1 },
        { x: x0, y: y1 },
        { x: x0, y: y0 },
      ]);
    }
  }
  return out;
}
