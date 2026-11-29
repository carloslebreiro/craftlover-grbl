import type { Item, Layer, Polyline } from '../core/types';
import { copyOffsets, placedPaths } from '../core/geometry';

const f = (n: number) => (Math.round(n * 1000) / 1000).toString();
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const closed = (pl: Polyline) => pl.length > 3 && Math.hypot(pl[0].x - pl[pl.length - 1].x, pl[0].y - pl[pl.length - 1].y) < 1e-6;

/** Objects to export, grouped by layer in the layer order (tool layers left out) */
function byLayer(items: Item[], layers: Layer[]) {
  return layers.filter((l) => !l.toolLayer).map((l) => ({ l, its: items.filter((i) => i.layerId === l.id) })).filter((g) => g.its.length);
}

/**
 * SVG in millimetres, the size of the bed, y pointing down as SVG expects. One group per layer,
 * stroked in the layer colour (fill layers also filled, even-odd). Images are embedded.
 */
export function exportSvg(items: Item[], layers: Layer[], bedW: number, bedH: number): string {
  const Y = (y: number) => f(bedH - y);
  const out = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${f(bedW)}mm" height="${f(bedH)}mm" viewBox="0 0 ${f(bedW)} ${f(bedH)}">`,
  ];
  for (const { l, its } of byLayer(items, layers)) {
    const fill = l.mode === 'fill' ? `fill="${l.color}" fill-opacity="0.35" fill-rule="evenodd"` : 'fill="none"';
    out.push(`  <g id="${esc(l.name)}" stroke="${l.color}" stroke-width="0.1" ${fill}>`);
    for (const it of its)
      for (const o of copyOffsets(it)) {
        if (it.kind === 'bitmap' && it.bitmap) {
          out.push(`    <image x="${f(o.x)}" y="${Y(o.y + it.h)}" width="${f(it.w)}" height="${f(it.h)}" preserveAspectRatio="none" xlink:href="${it.bitmap.url}"/>`);
          continue;
        }
        const d = placedPaths(it, o)
          .filter((pl) => pl.length > 1)
          .map((pl) => {
            const c = closed(pl);
            const pts = c ? pl.slice(0, -1) : pl;
            return `M${pts.map((p) => `${f(p.x)} ${Y(p.y)}`).join(' L')}${c ? ' Z' : ''}`;
          })
          .join(' ');
        if (d) out.push(`    <path d="${d}"/>`);
      }
    out.push('  </g>');
  }
  out.push('</svg>');
  return out.join('\n') + '\n';
}

/** DXF layer names: letters, digits, _ and - only */
const dxfName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 31) || 'LAYER';

/**
 * DXF (R12, millimetres): every path as a POLYLINE on a DXF layer named after its layer.
 * Images are not included (DXF is for vectors).
 */
export function exportDxf(items: Item[], layers: Layer[]): { text: string; images: number } {
  const out: string[] = [];
  const w = (code: number, v: string | number) => out.push(String(code), String(v));
  w(0, 'SECTION');
  w(2, 'HEADER');
  w(9, '$ACADVER');
  w(1, 'AC1009');
  w(9, '$INSUNITS');
  w(70, 4);
  w(0, 'ENDSEC');
  w(0, 'SECTION');
  w(2, 'ENTITIES');
  let images = 0;
  for (const { l, its } of byLayer(items, layers)) {
    const name = dxfName(l.name);
    for (const it of its)
      for (const o of copyOffsets(it)) {
        if (it.kind !== 'vector') {
          images++;
          continue;
        }
        for (const pl of placedPaths(it, o)) {
          if (pl.length < 2) continue;
          const c = closed(pl);
          const pts = c ? pl.slice(0, -1) : pl;
          w(0, 'POLYLINE');
          w(8, name);
          w(66, 1);
          w(70, c ? 1 : 0);
          w(10, 0);
          w(20, 0);
          w(30, 0);
          for (const p of pts) {
            w(0, 'VERTEX');
            w(8, name);
            w(10, f(p.x));
            w(20, f(p.y));
            w(30, 0);
          }
          w(0, 'SEQEND');
          w(8, name);
        }
      }
  }
  w(0, 'ENDSEC');
  w(0, 'EOF');
  return { text: out.join('\n') + '\n', images };
}

/**
 * An image mask from shapes (world coordinates): only their closed paths count, stored as
 * fractions of the image box. Null when there is no closed path.
 */
export function maskFromShapes(img: Item, shapes: Polyline[]): Polyline[] | null {
  const pl = shapes.filter(closed);
  if (!pl.length || !(img.w > 0) || !(img.h > 0)) return null;
  return pl.map((p) => p.map((q) => ({ x: (q.x - img.x) / img.w, y: (q.y - img.y) / img.h })));
}
