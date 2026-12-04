import { describe, expect, it } from 'vitest';
import { dissolveGroups, freshGroups, groupByOutline, makeGroup, withGroupMates } from '../src/renderer/src/core/group';
import { buildNestPlan } from '../src/renderer/src/core/nestPlan';
import { DEFAULT_NEST } from '../src/renderer/src/core/nestPlan';
import { cloneItems } from '../src/renderer/src/ui/designOps';
import type { Item, Polyline } from '../src/renderer/src/core/types';

const copies = { cols: 1, rows: 1, gapX: 0, gapY: 0 };
const rect = (x: number, y: number, w: number, h: number): Polyline => [
  { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y },
];
/** An object from paths given in bed coordinates */
const obj = (id: string, layerId: string, paths: Polyline[], extra: Partial<Item> = {}): Item => {
  const xs = paths.flat().map((p) => p.x);
  const ys = paths.flat().map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  return {
    id, name: id, kind: 'vector', layerId, copies, x, y, w, h, srcW: w, srcH: h,
    paths: paths.map((pl) => pl.map((p) => ({ x: p.x - x, y: p.y - y }))),
    ...extra,
  };
};

describe('groups', () => {
  const a = obj('a', 'fill', [rect(10, 10, 5, 5)]);
  const b = obj('b', 'cut', [rect(5, 5, 20, 20)]);
  const c = obj('c', 'cut', [rect(50, 5, 20, 20)]);

  it('groups objects of different layers and dissolves the group again', () => {
    const g = makeGroup([a, b, c], new Set(['a', 'b']))!;
    expect(g[0].groupId).toBeTruthy();
    expect(g[0].groupId).toBe(g[1].groupId);
    expect(g[0].layerId).toBe('fill');
    expect(g[1].layerId).toBe('cut');
    expect(g[2].groupId).toBeUndefined();
    expect(makeGroup([a, b], new Set(['a']))).toBeNull();
    const d = dissolveGroups(g, new Set(['b']))!;
    expect(d.every((i) => !i.groupId)).toBe(true);
    expect(dissolveGroups([a, b], new Set(['a']))).toBeNull();
  });

  it('a click on one member selects the whole group, except inside the open group', () => {
    const g = makeGroup([a, b, c], new Set(['a', 'b']))!;
    expect(withGroupMates(g, ['a']).sort()).toEqual(['a', 'b']);
    expect(withGroupMates(g, ['c'])).toEqual(['c']);
    expect(withGroupMates(g, ['a'], g[0].groupId)).toEqual(['a']);
  });

  it('copies get a group of their own', () => {
    const g = makeGroup([a, b, c], new Set(['a', 'b']))!;
    const cp = cloneItems(g.slice(0, 2), 5, 0);
    expect(cp[0].groupId).toBeTruthy();
    expect(cp[0].groupId).toBe(cp[1].groupId);
    expect(cp[0].groupId).not.toBe(g[0].groupId);
    // One member copied alone is no longer in a group
    expect(freshGroups([{ ...g[0], id: 'x' }])[0].groupId).toBeUndefined();
  });

  it('nesting moves a group as one part', () => {
    const g = makeGroup([a, b, c, obj('d', 'fill', [rect(100, 100, 5, 5)])], new Set(['c', 'd']))!;
    const plan = buildNestPlan(g, new Set(g.map((i) => i.id)), { ...DEFAULT_NEST, split: false }, { w: 400, h: 400 });
    if ('error' in plan) throw new Error(plan.error);
    // a lies inside b; c and d are one group: two parts
    expect(plan.clusters.length).toBe(2);
    expect(plan.clusters.map((cl) => cl.items.map((i) => i.id).sort().join(','))).toEqual(expect.arrayContaining(['a,b', 'c,d']));
  });
});

describe('import: one group per outline', () => {
  it('splits a sheet into parts, each its cut outline with the engraving inside', () => {
    // Two holders side by side: outline with a hole, engraving inside; plus a loose mark outside both
    const cut = obj('cut', 'cut', [rect(0, 0, 40, 60), rect(15, 40, 10, 10), rect(50, 0, 40, 60), rect(65, 40, 10, 10)]);
    const fill = obj('fill', 'fill', [rect(5, 5, 10, 5), rect(20, 5, 10, 5), rect(55, 5, 10, 5), rect(200, 200, 3, 3)]);
    const r = groupByOutline([fill, cut]);
    expect(r.groups).toBe(2);
    const gids = [...new Set(r.items.filter((i) => i.groupId).map((i) => i.groupId))];
    expect(gids.length).toBe(2);
    for (const gid of gids) {
      const ms = r.items.filter((i) => i.groupId === gid);
      expect(ms.map((i) => i.layerId).sort()).toEqual(['cut', 'fill']);
    }
    // The first group (left holder) has both engraving marks; the loose mark is not in a group
    const left = r.items.filter((i) => i.groupId === gids[0]);
    expect(left.find((i) => i.layerId === 'fill')!.paths!.length).toBe(2);
    expect(left.find((i) => i.layerId === 'cut')!.paths!.length).toBe(2);
    const loose = r.items.filter((i) => !i.groupId);
    expect(loose).toHaveLength(1);
    expect(loose[0].x).toBeCloseTo(200);
    // Nothing moved: all paths are where they were
    const total = (its: Item[]) => its.reduce((s, i) => s + (i.paths?.length ?? 0), 0);
    expect(total(r.items)).toBe(total([fill, cut]));
  });

  it('leaves a design of one layer as it was', () => {
    const cut = obj('cut', 'cut', [rect(0, 0, 40, 60), rect(50, 0, 40, 60)]);
    const r = groupByOutline([cut]);
    expect(r.groups).toBe(0);
    expect(r.items).toEqual([cut]);
  });
});
