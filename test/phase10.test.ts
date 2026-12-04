import { describe, expect, it } from 'vitest';
import { aciColor, importDxf } from '../src/renderer/src/io/dxf';
import { generateJob } from '../src/renderer/src/core/gcode';
import { isClosed } from '../src/renderer/src/core/designTools';
import type { Raster } from '../src/renderer/src/core/raster';
import type { Item, Layer, MachineProfile } from '../src/renderer/src/core/types';

/** Build an ASCII DXF from sections of [code, value] pairs */
const dxf = (opts: { header?: (string | number)[]; tables?: (string | number)[]; blocks?: (string | number)[]; entities: (string | number)[] }) => {
  const sec = (name: string, body: (string | number)[]) => ['0', 'SECTION', '2', name, ...body.map(String), '0', 'ENDSEC'];
  return [
    ...(opts.header ? sec('HEADER', opts.header) : []),
    ...(opts.tables ? sec('TABLES', opts.tables) : []),
    ...(opts.blocks ? sec('BLOCKS', opts.blocks) : []),
    ...sec('ENTITIES', opts.entities),
    '0',
    'EOF',
  ].join('\r\n');
};
const line = (x1: number, y1: number, x2: number, y2: number, color = 7) => [0, 'LINE', 8, '0', 62, color, 10, x1, 20, y1, 11, x2, 21, y2];

describe('DXF import', () => {
  it('loose lines are joined into one closed square', () => {
    const r = importDxf(dxf({ entities: [...line(0, 0, 10, 0), ...line(10, 10, 10, 0), ...line(10, 10, 0, 10), ...line(0, 10, 0, 0)] }));
    expect(r.groups.length).toBe(1);
    expect(r.groups[0].paths.length).toBe(1);
    expect(isClosed(r.groups[0].paths[0])).toBe(true);
    expect(r.w).toBeCloseTo(10);
    expect(r.h).toBeCloseTo(10);
  });
  it('colors: one group per color, BYLAYER from the layer table', () => {
    const r = importDxf(
      dxf({
        tables: [0, 'TABLE', 2, 'LAYER', 0, 'LAYER', 2, 'CUT', 62, 1, 0, 'ENDTAB'],
        entities: [0, 'LINE', 8, 'CUT', 10, 0, 20, 0, 11, 5, 21, 0, ...line(0, 5, 5, 5, 5)],
      }),
    );
    expect(r.groups.map((g) => g.color).sort()).toEqual(['#0000ff', '#ff0000']);
  });
  it('circle, arc and bulge polyline', () => {
    const c = importDxf(dxf({ entities: [0, 'CIRCLE', 8, '0', 10, 50, 20, 50, 40, 10] }));
    expect(c.w).toBeCloseTo(20, 1);
    expect(isClosed(c.groups[0].paths[0])).toBe(true);
    // Upper half circle from an ARC 0°→180°
    const a = importDxf(dxf({ entities: [0, 'ARC', 8, '0', 10, 0, 20, 0, 40, 10, 50, 0, 51, 180] }));
    expect(a.w).toBeCloseTo(20, 1);
    expect(a.h).toBeCloseTo(10, 1);
    // LWPOLYLINE (0,0)→(20,0) with bulge 1 = half circle below the chord (counter-clockwise)
    const p = importDxf(dxf({ entities: [0, 'LWPOLYLINE', 8, '0', 90, 2, 70, 0, 10, 0, 20, 0, 42, 1, 10, 20, 20, 0] }));
    expect(p.w).toBeCloseTo(20, 1);
    expect(p.h).toBeCloseTo(10, 1);
    const ys = p.groups[0].paths[0].map((q) => q.y);
    // The chord is the top edge (y = 10 after moving to the bottom-left corner), the arc goes down
    expect(Math.max(...ys)).toBeCloseTo(10, 1);
  });
  it('units ($INSUNITS inches) and block inserts with scale and rotation', () => {
    const inch = importDxf(dxf({ header: [9, '$INSUNITS', 70, 1], entities: line(0, 0, 1, 0) }));
    expect(inch.unit).toBe(25.4);
    expect(inch.w).toBeCloseTo(25.4);
    const b = importDxf(
      dxf({
        blocks: [0, 'BLOCK', 2, 'B', 10, 0, 20, 0, ...line(0, 0, 10, 0), 0, 'ENDBLK'],
        entities: [0, 'INSERT', 8, '0', 2, 'B', 10, 100, 20, 100, 41, 2, 42, 2, 50, 90],
      }),
    );
    // 10 mm line, doubled and turned 90° → vertical, 20 mm
    expect(b.w).toBeCloseTo(0, 3);
    expect(b.h).toBeCloseTo(20, 3);
  });
  it('spline through its control points, text is reported as skipped', () => {
    const r = importDxf(
      dxf({
        entities: [
          0, 'SPLINE', 8, '0', 70, 8, 71, 1, 72, 4, 73, 2, 40, 0, 40, 0, 40, 1, 40, 1, 10, 0, 20, 0, 10, 30, 20, 40,
          0, 'TEXT', 8, '0', 10, 0, 20, 0, 1, 'hello',
        ],
      }),
    );
    // Degree 1: a straight line
    expect(r.w).toBeCloseTo(30);
    expect(r.h).toBeCloseTo(40);
    expect(r.skipped.TEXT).toBe(1);
  });
  it('rejects files that are not DXF or have nothing to cut', () => {
    expect(() => importDxf('hello\nworld\nfoo')).toThrow();
    expect(() => importDxf(dxf({ entities: [0, 'TEXT', 8, '0', 1, 'x'] }))).toThrow();
  });
  it('ACI colors', () => {
    expect(aciColor(1)).toBe('#ff0000');
    expect(aciColor(7)).toBe('#000000');
    expect(aciColor(250)).toMatch(/^#([0-9a-f]{2})\1\1$/);
    expect(aciColor(30)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const OPT = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
const L: Layer = { id: 'f', name: 'F', color: '#f00', mode: 'fill', speed: 3000, power: 50, minPower: 0, passes: 1, lineInterval: 1, dither: 'floyd', threshold: 128, overscan: 2, bidirectional: false, enabled: true };
const sq: Item = {
  id: 'a',
  name: 'a',
  kind: 'vector',
  paths: [[{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 0 }]],
  srcW: 100,
  srcH: 1,
  w: 100,
  h: 1,
  x: 10,
  y: 10,
  layerId: 'f',
  copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
};
/** One row: 5 mm burnt, 90 mm blank, 5 mm burnt */
const fake = (): Raster => {
  const data = new Float32Array(100);
  for (let i = 0; i < 5; i++) data[i] = data[95 + i] = 1;
  return { cols: 100, rows: 1, data, px: 1, py: 1 };
};

describe('engraving options', () => {
  it('constant power uses M3 instead of M4', () => {
    expect(generateJob([sq], [L], M, OPT, { rasterize: fake }).lines).toContain('M4 S0');
    const j = generateJob([sq], [{ ...L, constantPower: true }], M, OPT, { rasterize: fake }).lines;
    expect(j).toContain('M3 S0');
    expect(j).not.toContain('M4 S0');
  });
  it('fast whitespace crosses the blank stretch with G0', () => {
    // Smart scan off: it would scan the two blocks as separate cells
    const slow = generateJob([sq], [{ ...L, smartScan: false }], M, OPT, { rasterize: fake });
    const fast = generateJob([sq], [{ ...L, smartScan: false, fastWhitespace: true }], M, OPT, { rasterize: fake });
    const g0 = (ls: string[]) => ls.filter((l) => l.startsWith('G0'));
    expect(g0(fast.lines).length).toBe(g0(slow.lines).length + 1);
    // Rapid from just past the first block (15 + overscan) to just before the second (105 − overscan)
    const i = fast.lines.indexOf('G1 X17 S0');
    expect(fast.lines.slice(i, i + 3)).toEqual(['G1 X17 S0', 'G0 X103 Y10.5', 'G1 X105 S0']);
    expect(fast.seconds).toBeLessThan(slow.seconds);
    // Same burnt dots
    const burns = (ls: string[]) => ls.filter((l) => / S500$/.test(l));
    expect(burns(fast.lines)).toEqual(burns(slow.lines));
  });
  it('short gaps stay engraving moves', () => {
    const r = (): Raster => {
      const data = new Float32Array(100).fill(1);
      for (let i = 40; i < 43; i++) data[i] = 0;
      return { cols: 100, rows: 1, data, px: 1, py: 1 };
    };
    const a = generateJob([sq], [L], M, OPT, { rasterize: r }).lines;
    const b = generateJob([sq], [{ ...L, fastWhitespace: true }], M, OPT, { rasterize: r }).lines;
    expect(b).toEqual(a.map((l, i) => (i === 1 ? b[1] : l)));
  });
});
