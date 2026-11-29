import type { Polyline, Pt } from './types';
import sans from '../assets/hershey/HersheySans1.svg?raw';
import script from '../assets/hershey/HersheyScript1.svg?raw';
import serif from '../assets/hershey/HersheySerifMed.svg?raw';

/**
 * Single-line (engraving) fonts: the Hershey fonts, drawn as open strokes instead of outlines,
 * so a letter is burnt with one pass of the beam. The glyphs cover Latin-1; Vietnamese and other
 * accented letters are built from the base letter plus drawn marks.
 */
export const HERSHEY_FONTS = [
  { id: 'hershey:sans', name: 'Hershey Sans', svg: sans },
  { id: 'hershey:serif', name: 'Hershey Serif', svg: serif },
  { id: 'hershey:script', name: 'Hershey Script', svg: script },
] as const;

export const isHershey = (font: string) => font.startsWith('hershey:');

interface Glyph {
  adv: number;
  strokes: Polyline[];
}
interface HFont {
  em: number;
  glyphs: Map<string, Glyph>;
  missingAdv: number;
}

const cache = new Map<string, HFont>();

function decode(s: string) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e as 'amp']);
}

function parseStrokes(d: string): Polyline[] {
  const out: Polyline[] = [];
  let cur: Polyline = [];
  const tok = d.match(/[ML]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  for (let i = 0; i < tok.length; ) {
    const c = tok[i++];
    const x = parseFloat(tok[i++]);
    const y = parseFloat(tok[i++]);
    if (c === 'M') {
      if (cur.length > 1) out.push(cur);
      cur = [{ x, y }];
    } else cur.push({ x, y });
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

export function loadHershey(id: string): HFont {
  const hit = cache.get(id);
  if (hit) return hit;
  const src = HERSHEY_FONTS.find((f) => f.id === id)?.svg ?? sans;
  const em = Number(src.match(/units-per-em="([\d.]+)"/)?.[1] ?? 1000);
  const missingAdv = Number(src.match(/<missing-glyph[^>]*horiz-adv-x="([\d.]+)"/)?.[1] ?? 378);
  const glyphs = new Map<string, Glyph>();
  for (const m of src.matchAll(/<glyph\b([^>]*?)\/>/g)) {
    const attrs = m[1];
    const u = attrs.match(/unicode="([^"]*)"/)?.[1];
    if (u === undefined) continue;
    const adv = Number(attrs.match(/horiz-adv-x="([\d.]+)"/)?.[1] ?? missingAdv);
    const d = attrs.match(/\sd="([^"]*)"/)?.[1] ?? '';
    // The converted glyphs do not sit consistently inside their advance: centre each glyph's
    // drawing in its advance (with a little room), which spaces letters evenly
    let strokes = parseStrokes(d);
    let w = adv;
    if (strokes.length) {
      const bb = box(strokes);
      w = Math.max(adv, bb.maxX - bb.minX + 0.12 * em);
      const dx = w / 2 - (bb.minX + bb.maxX) / 2;
      strokes = strokes.map((pl) => pl.map((p) => ({ x: p.x + dx, y: p.y })));
    }
    glyphs.set(decode(u), { adv: w, strokes });
  }
  const f = { em, glyphs, missingAdv };
  cache.set(id, f);
  return f;
}

const box = (pls: Polyline[]) => {
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pl of pls)
    for (const p of pl) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  return { minX, maxX, maxY };
};

/** Drawn accent marks (font units, y up): stroke points relative to the mark's centre x and the top it sits on */
const MARKS: Record<string, { pts: [number, number][][]; h: number; below?: boolean; right?: boolean }> = {
  '́': { pts: [[[-25, 60], [55, 150]]], h: 120 }, // acute (sắc)
  '̀': { pts: [[[25, 60], [-55, 150]]], h: 120 }, // grave (huyền)
  '̉': { pts: [[[-40, 125], [-15, 160], [25, 162], [45, 138], [30, 112], [0, 100], [0, 68]]], h: 125 }, // hook above (hỏi)
  '̃': { pts: [[[-75, 80], [-45, 120], [-10, 112], [20, 90], [50, 84], [75, 122]]], h: 110 }, // tilde (ngã)
  '̣': { pts: [[[0, -60], [-25, -85], [0, -110], [25, -85], [0, -60]]], h: 0, below: true }, // dot below (nặng)
  '̂': { pts: [[[-85, 60], [0, 145], [85, 60]]], h: 110 }, // circumflex (â ê ô)
  '̆': { pts: [[[-80, 135], [-55, 85], [0, 68], [55, 85], [80, 135]]], h: 110 }, // breve (ă)
  '̛': { pts: [[[-25, -40], [25, 0], [40, 60]]], h: 0, right: true }, // horn (ơ ư)
  '̈': { pts: [[[-60, 95], [-40, 115], [-60, 135], [-80, 115], [-60, 95]], [[60, 95], [80, 115], [60, 135], [40, 115], [60, 95]]], h: 70 }, // diaeresis
  '̊': { pts: [[[0, 70], [-35, 100], [0, 130], [35, 100], [0, 70]]], h: 90 }, // ring
};

/** Strokes and advance of one character, accents composed when the font lacks the letter. */
function glyphFor(f: HFont, ch: string): Glyph {
  const g = f.glyphs.get(ch);
  if (g) return g;
  if (ch === 'đ' || ch === 'Đ') {
    // đ / Đ: d / D with a bar through the stem
    const base = f.glyphs.get(ch === 'đ' ? 'd' : 'D');
    if (!base) return { adv: f.missingAdv, strokes: [] };
    const b = box(base.strokes);
    const bar: Polyline = ch === 'đ' ? [{ x: b.maxX - 130, y: 560 }, { x: b.maxX + 50, y: 560 }] : [{ x: b.minX - 60, y: 331 }, { x: b.minX + 140, y: 331 }];
    return { adv: base.adv, strokes: [...base.strokes, bar] };
  }
  const parts = [...ch.normalize('NFD')];
  if (parts.length < 2) return { adv: f.missingAdv, strokes: [] };
  // Use the most complete precomposed letter the font has, draw the remaining marks
  let k = parts.length - 1;
  let base: Glyph | undefined;
  for (; k >= 1; k--) {
    base = f.glyphs.get(parts.slice(0, k).join('').normalize('NFC'));
    if (base) break;
  }
  if (!base) return { adv: f.missingAdv, strokes: [] };
  const strokes = [...base.strokes];
  const b = box(base.strokes);
  const cx = (b.minX + b.maxX) / 2;
  let top = b.maxY;
  // Horn first (it changes the letter's shape), then marks above, stacked
  const rest = parts.slice(k).sort((a, c) => (a === '̛' ? -1 : c === '̛' ? 1 : 0));
  for (const mk of rest) {
    const spec = MARKS[mk];
    if (!spec) continue;
    const ox = spec.right ? b.maxX : cx;
    const oy = spec.below ? 0 : spec.right ? b.maxY : top;
    for (const s of spec.pts) strokes.push(s.map(([x, y]) => ({ x: ox + x, y: oy + y })));
    if (!spec.below && !spec.right) top += spec.h;
  }
  return { adv: base.adv, strokes };
}

/** One glyph placed on a line: strokes in mm (baseline y = 0, y up), and its advance */
export interface GlyphRun {
  paths: Polyline[];
  adv: number;
}

/** Glyphs of one line of single-line text, `size` mm per em */
export function hersheyLine(line: string, fontId: string, size: number): GlyphRun[] {
  const f = loadHershey(fontId);
  const k = size / f.em;
  return [...line.normalize('NFC')].map((ch) => {
    const g = glyphFor(f, ch);
    return { adv: g.adv * k, paths: g.strokes.map((pl) => pl.map((p: Pt) => ({ x: p.x * k, y: p.y * k }))) };
  });
}
