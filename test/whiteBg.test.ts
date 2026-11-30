import { describe, expect, it } from 'vitest';
import { grayToPower } from '../src/renderer/src/core/raster';
import { isWhite } from '../src/renderer/src/io/pdfVector';
import { inkBox } from '../src/renderer/src/io/image';
import type { Layer } from '../src/renderer/src/core/types';

const L: Layer = { id: 'i', name: 'I', color: '#000', mode: 'image', speed: 3000, power: 30, minPower: 0, passes: 1, lineInterval: 0.1, dither: 'jarvis', threshold: 128, overscan: 2.5, bidirectional: true, enabled: true };

describe('white background', () => {
  it('off-white background gets no dots, darker gray still does', () => {
    const n = 10000;
    const bg = new Float32Array(n).fill(250 / 255);
    expect(grayToPower(bg, 100, 100, L).some((v) => v > 0)).toBe(false);
    // Switched off (255): the same background is sprinkled with dots
    expect(grayToPower(new Float32Array(n).fill(250 / 255), 100, 100, { ...L, whiteCut: 255 }).some((v) => v > 0)).toBe(true);
    // A light gray below the cut is still engraved as a light tone
    expect(grayToPower(new Float32Array(n).fill(200 / 255), 100, 100, L).some((v) => v > 0)).toBe(true);
  });
  it('PDF white colours', () => {
    expect(isWhite('#ffffff')).toBe(true);
    expect(isWhite('#fafafa')).toBe(true);
    expect(isWhite('#ff0000')).toBe(false);
    expect(isWhite([255, 255, 255])).toBe(true);
    expect(isWhite(undefined)).toBe(false);
  });
  it('ink box around non-white pixels', () => {
    const W = 10;
    const H = 8;
    const data = new Uint8ClampedArray(W * H * 4).fill(255);
    const dot = (x: number, y: number) => data.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 3);
    expect(inkBox({ width: W, height: H, data })).toBeNull();
    dot(4, 3);
    dot(6, 5);
    expect(inkBox({ width: W, height: H, data })).toEqual({ x: 2, y: 1, w: 7, h: 7 });
  });
});
