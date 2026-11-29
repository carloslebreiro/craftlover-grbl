/**
 * Variable text: text objects whose words change per piece (serial numbers, today's date,
 * names from a CSV file). The object keeps its template, e.g. "No. {serial}" or "{csv:Name}",
 * and is redrawn whenever the values change.
 */

export interface CsvData {
  name: string;
  headers: string[];
  rows: string[][];
}

export interface VarState {
  /** Current serial number */
  serial: number;
  /** Added after each finished job */
  step: number;
  /** Zero-padded to this many digits (0 = no padding) */
  digits: number;
  csv?: CsvData;
  /** Current CSV row (0-based, data rows only) */
  row: number;
  /** After every finished job: next serial number and next CSV row */
  advance: boolean;
}

export const DEFAULT_VARS: VarState = { serial: 1, step: 1, digits: 3, row: 0, advance: true };

export function normalizeVars(v: unknown): VarState {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<VarState>;
  const int = (x: unknown, d: number, min: number) => (Number.isFinite(Number(x)) ? Math.max(min, Math.round(Number(x))) : d);
  const csv = o.csv && Array.isArray(o.csv.headers) && Array.isArray(o.csv.rows) ? (o.csv as CsvData) : undefined;
  return {
    serial: int(o.serial, 1, -1e9),
    step: int(o.step, 1, -1e6),
    digits: Math.min(12, int(o.digits, 3, 0)),
    csv,
    row: Math.min(Math.max(0, (csv?.rows.length ?? 1) - 1), int(o.row, 0, 0)),
    advance: o.advance !== false,
  };
}

const TOKEN = /\{(serial|date|time|csv:[^{}]+)\}/gi;

export const hasVars = (s: string) => new RegExp(TOKEN.source, 'i').test(s);

/** Fill in the tokens: {serial}, {date}, {time}, {csv:Column} (column by name or number, 1 = first). */
export function expandVars(template: string, v: VarState, now = new Date(), locale?: string): string {
  return template.replace(TOKEN, (_, tok: string) => {
    const k = tok.toLowerCase();
    if (k === 'serial') {
      const n = Math.abs(v.serial);
      return (v.serial < 0 ? '-' : '') + String(n).padStart(v.digits, '0');
    }
    if (k === 'date') return now.toLocaleDateString(locale);
    if (k === 'time') return now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    const col = tok.slice(4).trim();
    const csv = v.csv;
    if (!csv) return '';
    let i = csv.headers.findIndex((h) => h.trim().toLowerCase() === col.toLowerCase());
    if (i < 0 && /^\d+$/.test(col)) i = Number(col) - 1;
    return csv.rows[v.row]?.[i] ?? '';
  });
}

/** Next piece: serial + step, next CSV row (stays on the last row). */
export function advanceVars(v: VarState): VarState {
  const last = Math.max(0, (v.csv?.rows.length ?? 1) - 1);
  return { ...v, serial: v.serial + v.step, row: Math.min(last, v.row + 1) };
}

/**
 * Parse CSV text: comma, semicolon or tab separated (whichever the first line uses most),
 * quoted fields with "" escapes, first row = column names. Empty lines are skipped.
 */
export function parseCsv(text: string, name = ''): CsvData {
  const src = text.replace(/^﻿/, '');
  const first = src.split(/\r?\n/)[0] ?? '';
  const sep = [',', ';', '\t'].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let f = '';
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
      continue;
    }
    if (c === '"' && f === '') q = true;
    else if (c === sep) {
      row.push(f);
      f = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(f);
      f = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else f += c;
  }
  row.push(f);
  if (row.some((x) => x.trim())) rows.push(row);
  const headers = (rows.shift() ?? []).map((h) => h.trim());
  return { name, headers, rows };
}
