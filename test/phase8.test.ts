import { describe, expect, it } from 'vitest';
import { generateJob, orderedWork } from '../src/renderer/src/core/gcode';
import { grayToPower, type Raster } from '../src/renderer/src/core/raster';
import { exportDxf, exportSvg, maskFromShapes } from '../src/renderer/src/io/exportVec';
import { normalizePresets } from '../src/renderer/src/core/materials';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import type { Item, Layer, MachineProfile, Polyline } from '../src/renderer/src/core/types';

const sq = (x: number, y: number, s: number): Polyline => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
  { x, y },
];
const item = (paths: Polyline[], layerId = 'a', extra: Partial<Item> = {}): Item => {
  const b = pathsBounds(paths);
  return {
    id: Math.random().toString(36).slice(2),
    name: 'i',
    kind: 'vector',
    paths: paths.map((pl) => pl.map((p) => ({ x: p.x - b.minX, y: p.y - b.minY }))),
    srcW: b.maxX - b.minX,
    srcH: b.maxY - b.minY,
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
    x: b.minX,
    y: b.minY,
    layerId,
    copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
    ...extra,
  };
};
const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const OPT = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
const layer = (p: Partial<Layer> = {}): Layer => ({
  id: 'a',
  name: 'A',
  color: '#f00',
  mode: 'fill',
  speed: 6000,
  power: 40,
  minPower: 0,
  passes: 1,
  lineInterval: 0.5,
  dither: 'floyd',
  threshold: 128,
  overscan: 0,
  bidirectional: true,
  enabled: true,
  ...p,
});
/** Fake rasterizer: a solid block the size of the object, and a record of what was rasterized */
const fake = () => {
  const seen: Item[] = [];
  const rasterize = (it: Item, l: Layer): Raster => {
    seen.push(it);
    const cols = Math.max(1, Math.round(it.w / l.lineInterval));
    const rows = Math.max(1, Math.round(it.h / l.lineInterval));
    return { cols, rows, data: new Float32Array(cols * rows).fill(1), px: it.w / cols, py: it.h / rows };
  };
  return { seen, rasterize };
};

describe('sub-layers', () => {
  it('run after the layer on the same objects', () => {
    const it1 = item([sq(10, 10, 10)]);
    const l = layer({ subs: [{ id: 's', mode: 'line', speed: 500, power: 90, passes: 2, enabled: true }, { id: 'off', mode: 'line', speed: 1, power: 1, passes: 1, enabled: false }] });
    const work = orderedWork([it1], [l]);
    expect(work.length).toBe(2);
    expect(work[1].layer).toMatchObject({ mode: 'line', speed: 500, power: 90, passes: 2 });
    expect(work[1].items).toEqual([it1]);
    const f = fake();
    const job = generateJob([it1], [l], M, OPT, { rasterize: f.rasterize });
    // The outline sub-layer burns at 90 % (S900), twice
    expect(job.lines.filter((x) => /^G1 .*S900/.test(x)).length).toBe(2);
  });
  it('images get no vector sub-layers', () => {
    const img: Item = { ...item([sq(0, 0, 5)]), kind: 'bitmap', paths: undefined, bitmap: { width: 1, height: 1, gray: new Uint8Array([0]), url: '' } };
    expect(orderedWork([img], [layer({ mode: 'image', subs: [{ id: 's', mode: 'line', speed: 1, power: 1, passes: 1, enabled: true }] })]).length).toBe(1);
  });
});

describe('fill all at once', () => {
  it('scans side-by-side objects as one', () => {
    const its = [item([sq(10, 10, 10)]), item([sq(30, 10, 10)])];
    const a = fake();
    const one = generateJob(its, [layer()], M, OPT, { rasterize: a.rasterize });
    expect(a.seen.length).toBe(2);
    const b = fake();
    const all = generateJob(its, [layer({ fillAll: true })], M, OPT, { rasterize: b.rasterize });
    expect(b.seen.length).toBe(1);
    expect(b.seen[0].w).toBeCloseTo(30);
    expect(b.seen[0].paths!.length).toBe(2);
    // Same rows, half as many separate scan passes
    expect(all.lines.filter((x) => x.startsWith('G0')).length).toBeLessThan(one.lines.filter((x) => x.startsWith('G0')).length);
  });
});

describe('halftone, newsprint, sketch', () => {
  const grad = (cols: number, rows: number) => {
    const g = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) g[y * cols + x] = x / (cols - 1);
    return g;
  };
  const cover = (d: Float32Array, cols: number, x0: number, x1: number) => {
    let n = 0;
    let on = 0;
    for (let j = 0; j < d.length; j++) {
      const x = j % cols;
      if (x >= x0 && x < x1) (n++, (on += d[j]));
    }
    return on / n;
  };
  for (const dither of ['halftone', 'newsprint'] as const)
    it(`${dither}: dark areas get more coverage`, () => {
      const out = grayToPower(grad(100, 60), 100, 60, layer({ mode: 'image', dither, lineInterval: 0.1, halftoneCell: 0.8 }));
      expect([...out].every((v) => v === 0 || v === 1)).toBe(true);
      const dark = cover(out, 100, 0, 20);
      const light = cover(out, 100, 80, 100);
      expect(dark).toBeGreaterThan(0.6);
      expect(light).toBeLessThan(0.25);
    });
  it('sketch keeps only the edges', () => {
    const cols = 40;
    const rows = 20;
    const g = new Float32Array(cols * rows).fill(1);
    for (let y = 0; y < rows; y++) for (let x = 0; x < 20; x++) g[y * cols + x] = 0;
    const out = grayToPower(g, cols, rows, layer({ mode: 'image', dither: 'sketch' }));
    expect(out[5 * cols + 5]).toBe(0); // inside the dark block: no edge
    expect(out[5 * cols + 19] + out[5 * cols + 20]).toBeGreaterThan(0); // the edge
  });
});

describe('export', () => {
  const layers = [layer({ id: 'a', name: 'Cắt ngoài', mode: 'line', color: '#e5243b' }), layer({ id: 't', name: 'T1', toolLayer: true })];
  const its = [item([sq(10, 10, 10), [{ x: 0, y: 0 }, { x: 5, y: 5 }]]), item([sq(50, 50, 5)], 't')];
  it('SVG: mm, y flipped, one group per layer, tool layers left out', () => {
    const svg = exportSvg(its, layers, 400, 300);
    expect(svg).toContain('width="400mm" height="300mm"');
    expect(svg).toContain('stroke="#e5243b"');
    expect(svg).toContain('M10 290 L20 290 L20 280 L10 280 Z');
    expect(svg).toContain('M0 300 L5 295');
    expect(svg).not.toContain('T1');
  });
  it('DXF: closed and open polylines on a named layer', () => {
    const r = exportDxf(its, layers);
    expect(r.text).toContain('AC1009');
    expect(r.text.match(/\nPOLYLINE\n/g)?.length).toBe(2);
    expect(r.text).toContain('\n8\nCat_ngoai\n');
    expect(r.text.match(/\nVERTEX\n/g)?.length).toBe(6);
    expect(r.text.trim().endsWith('EOF')).toBe(true);
  });
});

describe('image mask and library', () => {
  it('mask is stored as fractions of the image box', () => {
    const img = { ...item([sq(100, 100, 50)]), kind: 'bitmap' as const };
    const m = maskFromShapes(img, [sq(110, 120, 10), [{ x: 0, y: 0 }, { x: 1, y: 1 }]])!;
    expect(m.length).toBe(1);
    expect(m[0][0]).toEqual({ x: 0.2, y: 0.4 });
    expect(maskFromShapes(img, [[{ x: 0, y: 0 }, { x: 1, y: 1 }]])).toBeNull();
  });
  it('library keeps the new image and fill settings', () => {
    const [p] = normalizePresets([{ material: 'x', operation: 'Photo', mode: 'image', dither: 'halftone', halftoneCell: 1.5, halftoneAngle: 45, fillAll: true }]);
    expect(p).toMatchObject({ dither: 'halftone', halftoneCell: 1.5, halftoneAngle: 45, fillAll: true });
  });
});
