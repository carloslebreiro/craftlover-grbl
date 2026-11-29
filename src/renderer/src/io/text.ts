import opentype from 'opentype.js';
import type { Polyline, Pt } from '../core/types';
import { cubic, quad } from './svgPath';
import { pathsBounds, isEmpty } from '../core/geometry';
import { hersheyLine, isHershey, type GlyphRun } from '../core/hershey';
import { booleanPaths } from '../core/boolean';
import { t } from '../i18n';

export type { GlyphRun } from '../core/hershey';

const fontCache = new Map<string, opentype.Font>();

async function loadFont(file: string) {
  let f = fontCache.get(file);
  if (!f) {
    const data = await window.laser.readFont(file);
    f = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
    fontCache.set(file, f);
  }
  return f;
}

export type TextAlign = 'left' | 'center' | 'right';

/** opentype path commands → polylines (font Y down flipped to Y up) */
function commandsToPolylines(commands: any[]): Polyline[] {
  const out: Polyline[] = [];
  let cur: Polyline = [];
  let p: Pt = { x: 0, y: 0 };
  let start: Pt = p;
  const flush = () => {
    if (cur.length > 1) out.push(cur);
    cur = [];
  };
  const P = (x: number, y: number): Pt => ({ x, y: -y });
  for (const c of commands) {
    switch (c.type) {
      case 'M':
        flush();
        p = start = P(c.x, c.y);
        cur = [p];
        break;
      case 'L':
        p = P(c.x, c.y);
        cur.push(p);
        break;
      case 'C': {
        const e = P(c.x, c.y);
        cur.push(...cubic(p, P(c.x1, c.y1), P(c.x2, c.y2), e, 0.02));
        p = e;
        break;
      }
      case 'Q': {
        const e = P(c.x, c.y);
        cur.push(...quad(p, P(c.x1, c.y1), e, 0.02));
        p = e;
        break;
      }
      case 'Z':
        if (cur.length) cur.push({ ...start });
        flush();
        p = start;
        break;
    }
  }
  flush();
  return out;
}

/** The glyphs of one line, each with its own paths (baseline y = 0, y up) and advance (mm). */
export async function layoutLine(line: string, fontFile: string, size: number): Promise<GlyphRun[]> {
  if (isHershey(fontFile)) return hersheyLine(line, fontFile, size);
  const font = await loadFont(fontFile);
  const k = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(line);
  return glyphs.map((g, i) => {
    const kern = i + 1 < glyphs.length ? font.getKerningValue(g, glyphs[i + 1]) : 0;
    return { paths: commandsToPolylines(g.getPath(0, 0, size).commands), adv: ((g.advanceWidth ?? 0) + kern) * k };
  });
}

export interface TextOptions {
  /** Merge overlapping letters into one outline (script fonts, tight spacing) */
  weld?: boolean;
}

/**
 * Convert text to vector paths using an installed font, or a single-line (Hershey) font.
 * size = font size (mm, em height); lineHeight is a multiple of size.
 */
export async function textToPaths(text: string, fontFile: string, size: number, align: TextAlign = 'left', lineHeight = 1.2, opt: TextOptions = {}) {
  const lines = text.split(/\r?\n/);
  let out: Polyline[];
  if (isHershey(fontFile) || opt.weld) {
    // Glyph by glyph (single-line fonts have no outlines; welding needs every letter on its own)
    const runs = await Promise.all(lines.map((l) => layoutLine(l, fontFile, size)));
    const widths = runs.map((r) => r.reduce((s, g) => s + g.adv, 0));
    const maxW = Math.max(...widths, 0);
    const glyphs: Polyline[][] = [];
    runs.forEach((run, li) => {
      let x = align === 'center' ? (maxW - widths[li]) / 2 : align === 'right' ? maxW - widths[li] : 0;
      const y = -li * size * lineHeight;
      for (const g of run) {
        if (g.paths.length) glyphs.push(g.paths.map((pl) => pl.map((p) => ({ x: p.x + x, y: p.y + y }))));
        x += g.adv;
      }
    });
    out = opt.weld && !isHershey(fontFile) ? booleanPaths('union', glyphs).paths : glyphs.flat();
  } else {
    const font = await loadFont(fontFile);
    const widths = lines.map((l) => font.getAdvanceWidth(l, size));
    const maxW = Math.max(...widths, 0);
    out = [];
    lines.forEach((line, li) => {
      const x0 = align === 'center' ? (maxW - widths[li]) / 2 : align === 'right' ? maxW - widths[li] : 0;
      out.push(...commandsToPolylines(font.getPath(line, x0, li * size * lineHeight, size).commands as any[]));
    });
  }
  const b = pathsBounds(out);
  if (isEmpty(b)) throw new Error(t('err.fontNoGlyphs'));
  return {
    paths: out.map((pl) => pl.map((q) => ({ x: q.x - b.minX, y: q.y - b.minY }))),
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
  };
}

export interface TextOnPathOptions {
  /** Where the middle of the text sits along the path, 0..100 % of its length */
  at: number;
  /** Distance of the baseline from the path (mm); negative moves the text to the other side */
  shift: number;
  /** Run along the path the other way (text on the other side, reading the other direction) */
  reverse: boolean;
}

/**
 * Put glyphs along a path (world coordinates): each glyph is turned to the path's direction at its
 * centre. Closed paths wrap around; on open paths text past an end continues straight on.
 */
export function placeOnPath(glyphs: GlyphRun[], path: Polyline, o: TextOnPathOptions): Polyline[] {
  const pl = o.reverse ? [...path].reverse() : path;
  const cum = [0];
  for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
  const L = cum[cum.length - 1];
  if (!(L > 0)) return [];
  const closed = pl.length > 3 && Math.hypot(pl[0].x - pl[pl.length - 1].x, pl[0].y - pl[pl.length - 1].y) < 1e-6;
  const at = (d: number): { p: Pt; a: number } => {
    if (closed) d = ((d % L) + L) % L;
    let i = 1;
    if (d <= 0) i = 1;
    else if (d >= L) i = pl.length - 1;
    else while (i < cum.length - 1 && cum[i] < d) i++;
    const a = pl[i - 1];
    const b = pl[i];
    const seg = cum[i] - cum[i - 1] || 1;
    const k = (d - cum[i - 1]) / seg;
    return { p: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, a: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  const total = glyphs.reduce((s, g) => s + g.adv, 0);
  let x = (Math.max(0, Math.min(100, o.at)) / 100) * L - total / 2;
  const out: Polyline[] = [];
  for (const g of glyphs) {
    const { p, a } = at(x + g.adv / 2);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    for (const gp of g.paths)
      out.push(
        gp.map((q) => {
          const lx = q.x - g.adv / 2;
          const ly = q.y + o.shift;
          return { x: p.x + lx * cos - ly * sin, y: p.y + lx * sin + ly * cos };
        }),
      );
    x += g.adv;
  }
  return out;
}
