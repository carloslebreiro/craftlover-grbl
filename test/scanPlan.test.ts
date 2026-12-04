import { describe, expect, it } from 'vitest';
import { generateJob } from '../src/renderer/src/core/gcode';
import type { Raster } from '../src/renderer/src/core/raster';
import { planScan } from '../src/renderer/src/core/scanPlan';
import type { Item, JobOptions, Layer, MachineProfile } from '../src/renderer/src/core/types';
import { rectPath } from '../src/renderer/src/core/shapes';

const machine: MachineProfile = { name: 'S30', laser: '10W', bedW: 410, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const abs: JobOptions = { originMode: 'absolute', anchor: 'bl', currentPos: { x: 0, y: 0 } };
const IV = 0.5;
const fill: Layer = {
  id: 'fill', name: 'Fill', color: '#000', mode: 'fill', speed: 3000, power: 50, minPower: 0, passes: 1,
  lineInterval: IV, dither: 'floyd', threshold: 128, overscan: 2.5, bidirectional: false, enabled: true,
};

/** Raster of `cols`×`rows` dots (row 0 = top) from a predicate */
const rasterOf = (cols: number, rows: number, on: (c: number, r: number) => boolean): Raster => {
  const data = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data[r * cols + c] = on(c, r) ? 1 : 0;
  return { cols, rows, data, px: IV, py: IV };
};
/** Hollow frame: 2 mm bars around a 200 × 120 mm box (border b dots) */
const frame = (cols = 400, rows = 240, b = 4) => rasterOf(cols, rows, (c, r) => c < b || r < b || c >= cols - b || r >= rows - b);

const itemFor = (r: Raster, x = 20, y = 30): Item => ({
  id: 'it', name: 'it', kind: 'vector', paths: [rectPath(r.cols * IV, r.rows * IV)], srcW: r.cols * IV, srcH: r.rows * IV,
  w: r.cols * IV, h: r.rows * IV, x, y, layerId: 'fill', copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
});

/** Replay the G-code and mark every dot a burning move passes over (dot centres, raster coordinates) */
function burnt(lines: string[], r: Raster, ox: number, oy: number): Uint8Array {
  const hit = new Uint8Array(r.cols * r.rows);
  let x = 0;
  let y = 0;
  let s = 0;
  for (const l of lines) {
    const m = /^G([01])\b/.exec(l);
    if (!m) continue;
    const nx = /X(-?[\d.]+)/.exec(l);
    const ny = /Y(-?[\d.]+)/.exec(l);
    const ns = /S(\d+)/.exec(l);
    const tx = nx ? +nx[1] : x;
    const ty = ny ? +ny[1] : y;
    if (ns) s = +ns[1];
    if (m[1] === '1' && s > 0) {
      const len = Math.hypot(tx - x, ty - y);
      const n = Math.max(1, Math.round(len / (IV / 4)));
      for (let k = 0; k < n; k++) {
        const px = x + ((tx - x) * (k + 0.5)) / n;
        const py = y + ((ty - y) * (k + 0.5)) / n;
        const c = Math.floor((px - ox) / IV);
        const row = r.rows - 1 - Math.floor((py - oy) / IV);
        if (c >= 0 && c < r.cols && row >= 0 && row < r.rows) hit[row * r.cols + c] = 1;
      }
    }
    x = tx;
    y = ty;
  }
  return hit;
}

describe('smart scan direction', () => {
  it('splits a hollow frame into bars along X and sides along Y', () => {
    const plan = planScan(frame(), (v) => v > 0, 2.5)!;
    expect(plan).not.toBeNull();
    expect(plan.filter((c) => !c.vertical).length).toBe(2);
    expect(plan.filter((c) => c.vertical).length).toBe(2);
  });

  it('keeps the plain scan for a solid rectangle wider than tall', () => {
    expect(planScan(rasterOf(200, 50, () => true), (v) => v > 0, 2.5)).toBeNull();
  });

  it('scans a tall narrow bar along Y', () => {
    const plan = planScan(rasterOf(10, 400, () => true), (v) => v > 0, 2.5)!;
    expect(plan).toHaveLength(1);
    expect(plan[0].vertical).toBe(true);
  });

  it('burns exactly the same dots as the plain scan, much faster', () => {
    for (const r of [frame(), rasterOf(10, 400, () => true), rasterOf(300, 300, (c, q) => Math.abs(c - 150) + Math.abs(q - 150) < 140 && Math.abs(c - 150) + Math.abs(q - 150) > 132)]) {
      const it = itemFor(r);
      const smart = generateJob([it], [fill], machine, abs, { rasterize: () => r });
      const plain = generateJob([it], [{ ...fill, smartScan: false }], machine, abs, { rasterize: () => r });
      const want = r.data;
      for (const j of [smart, plain]) {
        const got = burnt(j.lines, r, it.x, it.y);
        let diff = 0;
        for (let i = 0; i < want.length; i++) if ((want[i] > 0 ? 1 : 0) !== got[i]) diff++;
        expect(diff).toBe(0);
      }
      expect(smart.seconds).toBeLessThan(plain.seconds * 0.6);
    }
  });

  it('never runs past the bed edge with its overscan', () => {
    const r = frame();
    const it = itemFor(r, 0, 0);
    const j = generateJob([it], [fill], machine, abs, { rasterize: () => r });
    expect(j.motion.minX).toBeGreaterThanOrEqual(0);
    expect(j.motion.minY).toBeGreaterThanOrEqual(0);
  });
});
