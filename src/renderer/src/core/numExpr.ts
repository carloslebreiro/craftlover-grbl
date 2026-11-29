/**
 * Numbers typed into a field: plain values, arithmetic and units, e.g.
 *   12.5   (10+2)*4   100/3   2cm   1.5in   3/4"   50%   +5   -2.5
 * - Units convert to mm: mm, cm, m, in or ", ft. Each number may carry its own unit.
 * - "50%" alone means 50 % of the current value; "+5" / "-5" alone adds to / subtracts from it.
 * - A comma works as the decimal point.
 * Returns null when the text is not a valid expression.
 */
export function evalNum(text: string, current = 0): number | null {
  const s = text.trim().replace(/,/g, '.').toLowerCase();
  if (!s) return null;
  // Percent of the current value
  const pct = s.match(/^([\d.]+)\s*%$/);
  if (pct) return Number.isFinite(+pct[1]) ? (current * +pct[1]) / 100 : null;
  // Relative change: "+5", "-2cm", "*2", "/4" applied to the current value
  const rel = s.match(/^([+*/])\s*(.+)$/);
  if (rel) {
    const v = parse(rel[2]);
    if (v === null) return null;
    return rel[1] === '+' ? current + v : rel[1] === '*' ? current * v : v === 0 ? null : current / v;
  }
  return parse(s);
}

const UNITS: Record<string, number> = { mm: 1, cm: 10, m: 1000, in: 25.4, '"': 25.4, ft: 304.8 };

function parse(s: string): number | null {
  let i = 0;
  const ws = () => {
    while (s[i] === ' ') i++;
  };
  const expr = (): number => {
    let v = term();
    for (;;) {
      ws();
      if (s[i] === '+') (i++, (v += term()));
      else if (s[i] === '-') (i++, (v -= term()));
      else return v;
    }
  };
  /** A unit belongs to its whole term: 3/4" = (3/4) inch, 2*3cm = 6 cm */
  let unit = 1;
  const term = (): number => {
    const outer = unit;
    unit = 1;
    let v = factor();
    for (;;) {
      ws();
      if (s[i] === '*') (i++, (v *= factor()));
      else if (s[i] === '/') {
        i++;
        const d = factor();
        if (d === 0) throw new Error('div0');
        v /= d;
      } else {
        v *= unit;
        unit = outer;
        return v;
      }
    }
  };
  const factor = (): number => {
    ws();
    if (s[i] === '-') return i++, -factor();
    if (s[i] === '+') return i++, factor();
    let v: number;
    if (s[i] === '(') {
      i++;
      v = expr();
      ws();
      if (s[i] !== ')') throw new Error('paren');
      i++;
    } else {
      const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/);
      if (!m) throw new Error('num');
      i += m[0].length;
      v = parseFloat(m[0]);
    }
    ws();
    const u = s.slice(i).match(/^(mm|cm|ft|in|m(?![a-z])|")/);
    if (u) {
      i += u[0].length;
      unit = UNITS[u[0]];
    }
    return v;
  };
  try {
    const v = expr();
    ws();
    return i === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
