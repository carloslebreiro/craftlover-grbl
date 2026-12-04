import type { Item, Polyline, Pt } from './types';
import { pathsBounds, uid } from './geometry';
import { isClosedPath, itemWithPaths, worldPaths } from './nodes';

const COPIES_1 = { cols: 1, rows: 1, gapX: 5, gapY: 5 };

function inside(p: Pt, poly: Polyline) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/**
 * Split paths into separate parts the way they look on the canvas (even-odd fill):
 * every outline becomes its own part together with the holes directly inside it, so a
 * letter "O" or a frame with a window stays one part. An island inside a hole is a part
 * of its own again. Every open path (a line) is a part of its own.
 */
export function splitParts(paths: Polyline[]): Polyline[][] {
  const closed = paths.map((pl, i) => ({ pl, i, b: pathsBounds([pl]), closed: isClosedPath(pl) && pl.length > 3 }));
  const parts = new Map<number, Polyline[]>();
  const order: number[] = [];
  const container = (k: number) => {
    // All closed paths that contain path k, smallest first
    const me = closed[k];
    const hits = closed.filter(
      (o) =>
        o.i !== k &&
        o.closed &&
        o.b.minX <= me.b.minX &&
        o.b.maxX >= me.b.maxX &&
        o.b.minY <= me.b.minY &&
        o.b.maxY >= me.b.maxY &&
        (o.b.maxX - o.b.minX) * (o.b.maxY - o.b.minY) > (me.b.maxX - me.b.minX) * (me.b.maxY - me.b.minY) &&
        inside(me.pl[0], o.pl),
    );
    hits.sort((a, c) => (a.b.maxX - a.b.minX) * (a.b.maxY - a.b.minY) - (c.b.maxX - c.b.minX) * (c.b.maxY - c.b.minY));
    return hits;
  };
  const owner = new Map<number, number>();
  // Outlines (even depth) own themselves; holes (odd depth) belong to their direct container
  for (const c of closed) {
    if (!c.closed) {
      owner.set(c.i, c.i);
      continue;
    }
    const hits = container(c.i);
    owner.set(c.i, hits.length % 2 === 1 ? hits[0].i : c.i);
  }
  for (const c of closed) {
    const o = owner.get(c.i)!;
    if (!parts.has(o)) {
      parts.set(o, []);
      order.push(o);
    }
  }
  // Keep the original path order inside each part (outline first when it came first)
  for (const c of closed) parts.get(owner.get(c.i)!)!.push(c.pl);
  return order.map((o) => parts.get(o)!).filter((p) => p.length);
}

/** Ungroup: one object per part, on the same layer and at the same place. Returns [] when there is nothing to split. */
export function ungroupItem(it: Item): Item[] {
  if (it.kind !== 'vector' || !it.paths?.length) return [];
  const parts = splitParts(worldPaths(it));
  if (parts.length < 2) return [];
  return parts.map((pp, k) =>
    itemWithPaths({ ...it, id: uid(), name: `${it.name} · ${k + 1}`, copies: COPIES_1 }, pp),
  );
}

/** Group vector objects of ONE layer into a single object (paths kept as they are placed). */
export function groupItems(items: Item[], name: string): Item | null {
  const vec = items.filter((i) => i.kind === 'vector' && i.paths?.length);
  if (vec.length < 2 || new Set(vec.map((i) => i.layerId)).size > 1) return null;
  return itemWithPaths({ ...vec[0], id: uid(), name, copies: COPIES_1, override: undefined }, vec.flatMap(worldPaths));
}

/** Break apart: every path of the object becomes an object of its own (holes too). [] when there is one path. */
export function breakApart(it: Item): Item[] {
  if (it.kind !== 'vector' || !it.paths || it.paths.length < 2) return [];
  return worldPaths(it).map((pl, k) => itemWithPaths({ ...it, id: uid(), name: `${it.name} · ${k + 1}`, copies: COPIES_1, text: undefined, shape: undefined }, [pl]));
}

/** Objects with at least one open path (a line that does not come back to its start) */
export function openShapeIds(items: Item[]): string[] {
  return items.filter((i) => i.kind === 'vector' && i.paths?.some((pl) => pl.length > 1 && !(pl.length > 3 && isClosedPath(pl)))).map((i) => i.id);
}

/** Objects lying completely inside the box of one of the `outer` objects (the outer objects themselves excluded) */
export function containedIds(items: Item[], outer: Item[]): string[] {
  const ob = outer.map((o) => ({ id: o.id, b: pathsBounds(o.kind === 'vector' && o.paths ? worldPaths(o) : [[{ x: o.x, y: o.y }, { x: o.x + o.w, y: o.y + o.h }]]) }));
  const outerIds = new Set(outer.map((o) => o.id));
  return items
    .filter((i) => !outerIds.has(i.id))
    .filter((i) => {
      const b = { minX: i.x, minY: i.y, maxX: i.x + i.w, maxY: i.y + i.h };
      return ob.some((o) => b.minX >= o.b.minX && b.maxX <= o.b.maxX && b.minY >= o.b.minY && b.maxY <= o.b.maxY);
    })
    .map((i) => i.id);
}

/** Objects whose width and height are both under `size` mm */
export function smallerIds(items: Item[], size: number): string[] {
  return items.filter((i) => i.w < size && i.h < size).map((i) => i.id);
}

// ---------- Groups (objects selected and moved together, each on its own layer) ----------

/** Put the objects into one new group (they leave any group they were in). Null when fewer than 2. */
export function makeGroup(items: Item[], ids: Set<string>): Item[] | null {
  if ([...ids].filter((id) => items.some((i) => i.id === id)).length < 2) return null;
  const gid = uid();
  return items.map((i) => (ids.has(i.id) ? { ...i, groupId: gid } : i));
}

/** Dissolve every group that one of `ids` belongs to. Null when none of them is in a group. */
export function dissolveGroups(items: Item[], ids: Set<string>): Item[] | null {
  const gids = new Set(items.filter((i) => ids.has(i.id) && i.groupId).map((i) => i.groupId!));
  if (!gids.size) return null;
  return items.map((i) => (i.groupId && gids.has(i.groupId) ? { ...i, groupId: undefined } : i));
}

/**
 * The ids plus every other member of their groups. Members of `open` (the group the user
 * double-clicked into) are taken one by one.
 */
export function withGroupMates(items: Item[], ids: string[], open?: string | null): string[] {
  const gids = new Set<string>();
  for (const id of ids) {
    const g = items.find((i) => i.id === id)?.groupId;
    if (g && g !== open) gids.add(g);
  }
  if (!gids.size) return ids;
  const out = new Set(ids);
  for (const i of items) if (i.groupId && gids.has(i.groupId)) out.add(i.id);
  return [...out];
}

/**
 * Copies get groups of their own: members copied together share a new group, and a copy
 * whose group mates were not copied with it is no longer in a group.
 */
export function freshGroups(copies: Item[]): Item[] {
  const count = new Map<string, number>();
  for (const i of copies) if (i.groupId) count.set(i.groupId, (count.get(i.groupId) ?? 0) + 1);
  const map = new Map<string, string>();
  return copies.map((i) => {
    if (!i.groupId) return i;
    if ((count.get(i.groupId) ?? 0) < 2) return { ...i, groupId: undefined };
    let g = map.get(i.groupId);
    if (!g) map.set(i.groupId, (g = uid()));
    return { ...i, groupId: g };
  });
}

/**
 * Imported design: every outline with what lies inside it becomes a group, e.g. each
 * lollipop holder of a sheet = its cut outline + its engraving. Objects come in one per
 * colour (layer); they are split into their shapes, each shape goes to the outer outline
 * around it, and each group gets one object per layer again. Shapes outside every outline,
 * and outlines with nothing of another layer inside, stay together per layer as before.
 * Returns the objects unchanged when no group with two layers is found.
 */
export function groupByOutline(items: Item[]): { items: Item[]; groups: number } {
  const vec = items.filter((i) => i.kind === 'vector' && i.paths?.length);
  if (vec.length < 2) return { items, groups: 0 };
  type Part = { src: Item; paths: Polyline[]; outer: Polyline | null; b: ReturnType<typeof pathsBounds>; area: number };
  const parts: Part[] = [];
  for (const it of vec)
    for (const pp of splitParts(worldPaths(it))) {
      const b = pathsBounds(pp);
      const closedOnes = pp.filter((pl) => isClosedPath(pl) && pl.length > 3);
      const outer = closedOnes.length ? closedOnes.reduce((a, c) => (bArea(pathsBounds([c])) > bArea(pathsBounds([a])) ? c : a)) : null;
      parts.push({ src: it, paths: pp, outer, b, area: bArea(b) });
    }
  if (parts.length > 20000) return { items, groups: 0 };
  const within = (p: Part, o: Part) =>
    o !== p &&
    !!o.outer &&
    o.area > p.area &&
    p.b.minX >= o.b.minX - 1e-6 &&
    p.b.maxX <= o.b.maxX + 1e-6 &&
    p.b.minY >= o.b.minY - 1e-6 &&
    p.b.maxY <= o.b.maxY + 1e-6 &&
    inside({ x: (p.b.minX + p.b.maxX) / 2, y: (p.b.minY + p.b.maxY) / 2 }, o.outer);
  // Outer outlines: closed parts not inside another one (biggest first, so the search is short)
  const byArea = [...parts].sort((a, b) => b.area - a.area);
  const roots: Part[] = [];
  const owner = new Map<Part, Part>();
  for (const p of byArea) {
    const r = roots.find((o) => within(p, o));
    if (r) owner.set(p, r);
    else if (p.outer) {
      roots.push(p);
      owner.set(p, p);
    }
  }
  // A group needs shapes of at least two layers
  const members = new Map<Part, Part[]>();
  for (const p of parts) {
    const r = owner.get(p);
    if (!r) continue;
    if (!members.has(r)) members.set(r, []);
    members.get(r)!.push(p);
  }
  const grouped = [...members.entries()].filter(([, ms]) => new Set(ms.map((m) => m.src.id)).size > 1);
  if (!grouped.length) return { items, groups: 0 };
  const taken = new Set<Part>();
  const out: Item[] = [];
  // In the order of the sheet: top row first, left to right
  grouped.sort(([a], [b]) => (Math.abs(b.b.maxY - a.b.maxY) > 5 ? b.b.maxY - a.b.maxY : a.b.minX - b.b.minX));
  grouped.forEach(([, ms], k) => {
    const gid = uid();
    for (const src of vec) {
      const mine = ms.filter((m) => m.src === src);
      if (!mine.length) continue;
      mine.forEach((m) => taken.add(m));
      out.push(itemWithPaths({ ...src, id: uid(), name: `${src.name} · ${k + 1}`, copies: COPIES_1, groupId: gid }, mine.flatMap((m) => m.paths)));
    }
  });
  // Everything else stays together per layer
  for (const src of vec) {
    const rest = parts.filter((p) => p.src === src && !taken.has(p));
    if (rest.length) out.push(itemWithPaths({ ...src, id: uid(), copies: COPIES_1 }, rest.flatMap((p) => p.paths)));
  }
  return { items: [...items.filter((i) => !vec.includes(i)), ...out], groups: grouped.length };
}

const bArea = (b: ReturnType<typeof pathsBounds>) => (b.maxX - b.minX) * (b.maxY - b.minY);
