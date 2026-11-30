import * as pdfjs from 'pdfjs-dist';
import type { Polyline, Pt } from '../core/types';
import { cubic, quad } from './svgPath';
import { pathsBounds, isEmpty } from '../core/geometry';

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const ap = (m: M, x: number, y: number): Pt => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

/** Path drawing opcodes inside pdf.js constructPath (DrawOPS) */
const D = { moveTo: 0, lineTo: 1, curveTo: 2, quadraticCurveTo: 3, closePath: 4 };
const PT_MM = 25.4 / 72;

export interface PdfPageVector {
  paths: Polyline[];
  w: number;
  h: number;
  /** The page has text or images (which cannot become cut paths) */
  hasText: boolean;
  hasImage: boolean;
  /** Shapes left out because they are only painted white (page backgrounds, white boxes) */
  skippedWhite: number;
}

/** A PDF colour (pdf.js gives "#rrggbb", sometimes RGB numbers) is white or almost white */
export function isWhite(c: unknown): boolean {
  if (typeof c === 'string') {
    const m = c.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    return !!m && [m[1], m[2], m[3]].every((h) => parseInt(h, 16) >= 245);
  }
  if (Array.isArray(c) || ArrayBuffer.isView(c)) {
    const a = Array.from(c as ArrayLike<number>);
    return a.length >= 3 && a.slice(0, 3).every((v) => v >= 245);
  }
  return false;
}

/** Extract vector paths from a PDF page (mm, Y up, normalized to the bottom-left corner). */
export async function pdfPageVectors(page: pdfjs.PDFPageProxy): Promise<PdfPageVector> {
  const ops = await page.getOperatorList();
  const O = pdfjs.OPS as Record<string, number>;
  let ctm: M = [1, 0, 0, 1, 0, 0];
  const stack: M[] = [];
  // Paint colours (part of the graphics state, saved and restored with it); PDF default is black
  let fillWhite = false;
  let strokeWhite = false;
  const colStack: [boolean, boolean][] = [];
  let skippedWhite = 0;
  const FILL = new Set([O.fill, O.eoFill]);
  const STROKE = new Set([O.stroke, O.closeStroke]);
  const out: Polyline[] = [];
  let hasText = false;
  let hasImage = false;
  const tol = 0.1; // pt

  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i] as any[];
    switch (fn) {
      case O.save:
        stack.push(ctm);
        colStack.push([fillWhite, strokeWhite]);
        break;
      case O.restore:
        ctm = stack.pop() ?? ctm;
        [fillWhite, strokeWhite] = colStack.pop() ?? [fillWhite, strokeWhite];
        break;
      case O.setFillRGBColor:
        fillWhite = isWhite(args.length === 1 ? args[0] : args);
        break;
      case O.setStrokeRGBColor:
        strokeWhite = isWhite(args.length === 1 ? args[0] : args);
        break;
      case O.transform:
        ctm = mul(ctm, args as unknown as M);
        break;
      case O.paintFormXObjectBegin:
        stack.push(ctm);
        if (Array.isArray(args[0]) || ArrayBuffer.isView(args[0])) ctm = mul(ctm, Array.from(args[0] as number[]) as M);
        break;
      case O.paintFormXObjectEnd:
        ctm = stack.pop() ?? ctm;
        break;
      case O.showText:
      case O.showSpacedText:
      case O.nextLineShowText:
      case O.nextLineSetSpacingShowText:
        hasText = true;
        break;
      case O.paintImageXObject:
      case O.paintInlineImageXObject:
      case O.paintImageXObjectRepeat:
      case O.paintImageMaskXObject:
        hasImage = true;
        break;
      case O.constructPath: {
        const paintOp = args[0];
        if (paintOp === O.endPath) break; // clipping path, not drawn
        // Painted only in white (a page background, a white box behind the design): nothing to cut
        const white = FILL.has(paintOp) ? fillWhite : STROKE.has(paintOp) ? strokeWhite : fillWhite && strokeWhite;
        if (white) {
          skippedWhite++;
          break;
        }
        const data = args[1]?.[0] as ArrayLike<number> | null;
        if (!data) break;
        let cur: Polyline = [];
        let p: Pt = { x: 0, y: 0 };
        let start: Pt = p;
        const flush = () => {
          if (cur.length > 1) out.push(cur);
          cur = [];
        };
        for (let k = 0; k < data.length; ) {
          switch (data[k++]) {
            case D.moveTo:
              flush();
              p = start = ap(ctm, data[k++], data[k++]);
              cur = [p];
              break;
            case D.lineTo:
              p = ap(ctm, data[k++], data[k++]);
              if (!cur.length) cur.push(start);
              cur.push(p);
              break;
            case D.curveTo: {
              const c1 = ap(ctm, data[k++], data[k++]);
              const c2 = ap(ctm, data[k++], data[k++]);
              const e = ap(ctm, data[k++], data[k++]);
              if (!cur.length) cur.push(p);
              cur.push(...cubic(p, c1, c2, e, tol));
              p = e;
              break;
            }
            case D.quadraticCurveTo: {
              const c = ap(ctm, data[k++], data[k++]);
              const e = ap(ctm, data[k++], data[k++]);
              if (!cur.length) cur.push(p);
              cur.push(...quad(p, c, e, tol));
              p = e;
              break;
            }
            case D.closePath:
              if (cur.length) cur.push({ ...start });
              flush();
              p = start;
              break;
            default:
              k = data.length; // unknown format → skip this path
          }
        }
        flush();
        break;
      }
    }
  }
  const b = pathsBounds(out);
  if (isEmpty(b)) return { paths: [], w: 0, h: 0, hasText, hasImage, skippedWhite };
  const paths = out.map((pl) => pl.map((q) => ({ x: (q.x - b.minX) * PT_MM, y: (q.y - b.minY) * PT_MM })));
  return { paths, w: (b.maxX - b.minX) * PT_MM, h: (b.maxY - b.minY) * PT_MM, hasText, hasImage, skippedWhite };
}
