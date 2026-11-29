import { describe, expect, it } from 'vitest';
import { buildSnapIndex, findSnap } from '../src/renderer/src/core/snap';
import { filletPaths } from '../src/renderer/src/core/designTools';
import { hersheyLine, loadHershey } from '../src/renderer/src/core/hershey';
import { qrMatrix, qrPaths } from '../src/renderer/src/core/qr';
import { advanceVars, DEFAULT_VARS, expandVars, hasVars, normalizeVars, parseCsv } from '../src/renderer/src/core/varText';
import { placeOnPath } from '../src/renderer/src/io/text';
import { breakApart, containedIds, openShapeIds, smallerIds } from '../src/renderer/src/core/group';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import type { Item, Polyline } from '../src/renderer/src/core/types';

const sq = (x: number, y: number, s: number): Polyline => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
  { x, y },
];
const item = (paths: Polyline[], id = Math.random().toString(36).slice(2)): Item => {
  const b = pathsBounds(paths);
  return {
    id,
    name: 'i',
    kind: 'vector',
    paths: paths.map((pl) => pl.map((p) => ({ x: p.x - b.minX, y: p.y - b.minY }))),
    srcW: b.maxX - b.minX,
    srcH: b.maxY - b.minY,
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
    x: b.minX,
    y: b.minY,
    layerId: 'cut',
    copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
  };
};

describe('snapping', () => {
  const a = sq(0, 0, 10);
  const line = [{ x: 5, y: -5 }, { x: 5, y: 15 }];
  const ix = buildSnapIndex([
    { id: 'a', paths: [a], b: pathsBounds([a]) },
    { id: 'l', paths: [line], b: pathsBounds([line]) },
  ]);
  it('finds vertices, midpoints and centres', () => {
    expect(findSnap(ix, { x: 10.3, y: 9.8 }, 1)).toMatchObject({ kind: 'vertex', p: { x: 10, y: 10 } });
    expect(findSnap(ix, { x: 0.2, y: 4.6 }, 1)).toMatchObject({ kind: 'mid', p: { x: 0, y: 5 } });
    expect(findSnap(ix, { x: 4.6, y: 4.8 }, 1)).toMatchObject({ kind: 'center' });
  });
  it('finds crossings of two objects', () => {
    expect(findSnap(ix, { x: 5.3, y: 10.2 }, 1)).toMatchObject({ kind: 'cross', p: { x: 5, y: 10 } });
  });
  it('skips the objects being moved and far points', () => {
    expect(findSnap(ix, { x: 10.3, y: 9.8 }, 1, new Set(['a']))).toBeNull();
    expect(findSnap(ix, { x: 30, y: 30 }, 1)).toBeNull();
  });
});

describe('fillet', () => {
  it('rounds the corners of a square', () => {
    const [r] = filletPaths([sq(0, 0, 10)], 2);
    expect(r.length).toBeGreaterThan(20);
    // The corner itself is cut off; the tangent points stay on the sides
    expect(r.some((p) => Math.hypot(p.x, p.y) < 0.5)).toBe(false);
    expect(r.some((p) => Math.abs(p.x - 2) < 1e-6 && Math.abs(p.y) < 1e-6)).toBe(true);
    const b = pathsBounds([r]);
    expect(b.maxX - b.minX).toBeCloseTo(10);
    expect(r[0]).toEqual(r[r.length - 1]);
  });
  it('limits the radius on short sides and leaves curves', () => {
    const [r] = filletPaths([sq(0, 0, 2)], 5);
    expect(pathsBounds([r]).maxX).toBeCloseTo(2);
    const circle: Polyline = Array.from({ length: 73 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 36) * 10, y: Math.sin((i * Math.PI) / 36) * 10 }));
    expect(filletPaths([circle], 2)[0].length).toBe(circle.length);
  });
  it('keeps the ends of open lines', () => {
    const [r] = filletPaths([[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]], 2);
    expect(r[0]).toEqual({ x: 0, y: 0 });
    expect(r[r.length - 1]).toEqual({ x: 10, y: 10 });
  });
});

describe('single-line fonts', () => {
  it('loads the Hershey glyphs', () => {
    const f = loadHershey('hershey:sans');
    expect(f.glyphs.size).toBeGreaterThan(150);
    const [A] = hersheyLine('A', 'hershey:sans', 10);
    expect(A.paths.length).toBe(3);
    expect(A.adv).toBeGreaterThan(4);
  });
  it('builds Vietnamese letters from the base letter and marks', () => {
    const plain = hersheyLine('o', 'hershey:sans', 10)[0];
    const top = (g: { paths: Polyline[] }) => pathsBounds(g.paths).maxY;
    const bottom = (g: { paths: Polyline[] }) => pathsBounds(g.paths).minY;
    const o2 = hersheyLine('ộ', 'hershey:sans', 10)[0];
    expect(top(o2)).toBeGreaterThan(top(plain)); // circumflex
    expect(bottom(o2)).toBeLessThan(bottom(plain)); // dot below
    const u = hersheyLine('ữ', 'hershey:sans', 10)[0];
    expect(u.paths.length).toBeGreaterThan(hersheyLine('u', 'hershey:sans', 10)[0].paths.length + 1);
    const d = hersheyLine('đ', 'hershey:sans', 10)[0];
    expect(d.paths.length).toBe(hersheyLine('d', 'hershey:sans', 10)[0].paths.length + 1);
    // Every letter of a Vietnamese sentence draws something
    for (const g of hersheyLine('Đường Phố Hà Nội ỹ ở ặ', 'hershey:sans', 10)) expect(g.adv).toBeGreaterThan(0);
    expect(hersheyLine('Ữ', 'hershey:script', 10)[0].paths.length).toBeGreaterThan(1);
  });
});

describe('QR code', () => {
  it('makes a square code with finder patterns', () => {
    const m = qrMatrix('https://example.com', 'M');
    expect(m.length).toBe(25); // version 2
    // Top-left finder pattern: 7×7 dark ring
    expect(m[0].slice(0, 7).every(Boolean)).toBe(true);
    expect(m[6].slice(0, 7).every(Boolean)).toBe(true);
    expect(m[1][1]).toBe(false);
    expect(m[3][3]).toBe(true);
  });
  it('vector squares fill the size, inverted adds a light border', () => {
    const p = qrPaths('Xin chào', 30);
    const b = pathsBounds(p);
    expect(b.minX).toBeGreaterThanOrEqual(0);
    expect(b.maxX).toBeLessThanOrEqual(30 + 1e-9);
    expect(b.maxY).toBeCloseTo(30);
    const inv = qrPaths('Xin chào', 30, 'M', true);
    expect(pathsBounds(inv).maxX).toBeCloseTo(30);
    expect(inv.length).toBeGreaterThan(0);
  });
});

describe('variable text', () => {
  const csv = parseCsv('﻿Name;City\n"Lan; Anh";"Hà ""Nội"""\nMinh;Huế\n\n', 'list.csv');
  it('parses CSV with ; and quotes', () => {
    expect(csv.headers).toEqual(['Name', 'City']);
    expect(csv.rows).toEqual([
      ['Lan; Anh', 'Hà "Nội"'],
      ['Minh', 'Huế'],
    ]);
  });
  it('fills in the tokens', () => {
    const v = { ...DEFAULT_VARS, serial: 7, digits: 4, csv, row: 1 };
    expect(expandVars('No. {serial} - {csv:name} ({csv:2}) {csv:x}', v)).toBe('No. 0007 - Minh (Huế) ');
    expect(hasVars('a {Serial}')).toBe(true);
    expect(hasVars('a {b}')).toBe(false);
    expect(expandVars('{date}', v, new Date(2026, 10, 29), 'en-US')).toBe('11/29/2026');
  });
  it('advances and stops at the last row', () => {
    const v = advanceVars(advanceVars({ ...DEFAULT_VARS, serial: 1, step: 5, csv, row: 0 }));
    expect(v.serial).toBe(11);
    expect(v.row).toBe(1);
    expect(normalizeVars({ serial: 'x', digits: 99, row: 50, csv })).toMatchObject({ serial: 1, digits: 12, row: 1 });
  });
});

describe('text on path', () => {
  it('turns glyphs to the path direction', () => {
    const g = [{ adv: 2, paths: [[{ x: 0, y: 0 }, { x: 2, y: 0 }]] }];
    // Vertical path going up: the glyph's baseline turns to point up
    const [pl] = placeOnPath(g, [{ x: 0, y: 0 }, { x: 0, y: 10 }], { at: 50, shift: 0, reverse: false });
    expect(pl[0].x).toBeCloseTo(0);
    expect(pl[0].y).toBeCloseTo(4);
    expect(pl[1].y).toBeCloseTo(6);
    const [up] = placeOnPath(g, [{ x: 0, y: 0 }, { x: 10, y: 0 }], { at: 50, shift: 1, reverse: false });
    expect(up[0].y).toBeCloseTo(1);
    const [rev] = placeOnPath(g, [{ x: 0, y: 0 }, { x: 10, y: 0 }], { at: 50, shift: 1, reverse: true });
    expect(rev[0].y).toBeCloseTo(-1);
  });
});

describe('selection tools and break apart', () => {
  const box = item([sq(0, 0, 50)], 'box');
  const small = item([sq(10, 10, 2)], 'small');
  const line = item([[{ x: 60, y: 0 }, { x: 70, y: 5 }]], 'line');
  const two = item([sq(100, 0, 10), sq(102, 2, 3)], 'two');
  it('selects open, contained and small shapes', () => {
    expect(openShapeIds([box, small, line, two])).toEqual(['line']);
    expect(containedIds([box, small, line, two], [box])).toEqual(['small']);
    expect(smallerIds([box, small, line, two], 5)).toEqual(['small']);
  });
  it('breaks an object into one object per path', () => {
    const parts = breakApart(two);
    expect(parts.length).toBe(2);
    expect(parts[1].x).toBeCloseTo(102);
    expect(breakApart(box)).toEqual([]);
  });
});
