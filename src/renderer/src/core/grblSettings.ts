/** GRBL 1.1 settings ($$), live overrides and G-code file checks. */

/** Real-time override commands (single bytes, act at once, also during a job). */
export const OVR = {
  feedReset: 0x90,
  feedPlus10: 0x91,
  feedMinus10: 0x92,
  feedPlus1: 0x93,
  feedMinus1: 0x94,
  powerReset: 0x99,
  powerPlus10: 0x9a,
  powerMinus10: 0x9b,
  powerPlus1: 0x9c,
  powerMinus1: 0x9d,
} as const;
/** GRBL keeps overrides within these limits (%) */
export const OVR_RANGE = { feed: [10, 200], power: [10, 200] } as const;

/**
 * Known settings: id → name key (i18n "gs.<key>") and the axis for the per-axis groups.
 * Settings the controller reports but that are not listed here are still shown and editable.
 */
export const SETTING_INFO: Record<string, { key: string; axis?: 'X' | 'Y' | 'Z' }> = {
  $0: { key: 's0' },
  $1: { key: 's1' },
  $2: { key: 's2' },
  $3: { key: 's3' },
  $4: { key: 's4' },
  $5: { key: 's5' },
  $6: { key: 's6' },
  $10: { key: 's10' },
  $11: { key: 's11' },
  $12: { key: 's12' },
  $13: { key: 's13' },
  $20: { key: 's20' },
  $21: { key: 's21' },
  $22: { key: 's22' },
  $23: { key: 's23' },
  $24: { key: 's24' },
  $25: { key: 's25' },
  $26: { key: 's26' },
  $27: { key: 's27' },
  $30: { key: 's30' },
  $31: { key: 's31' },
  $32: { key: 's32' },
  $100: { key: 'steps', axis: 'X' },
  $101: { key: 'steps', axis: 'Y' },
  $102: { key: 'steps', axis: 'Z' },
  $110: { key: 'rate', axis: 'X' },
  $111: { key: 'rate', axis: 'Y' },
  $112: { key: 'rate', axis: 'Z' },
  $120: { key: 'accel', axis: 'X' },
  $121: { key: 'accel', axis: 'Y' },
  $122: { key: 'accel', axis: 'Z' },
  $130: { key: 'travel', axis: 'X' },
  $131: { key: 'travel', axis: 'Y' },
  $132: { key: 'travel', axis: 'Z' },
};

export const settingIds = (s: Record<string, string>) => Object.keys(s).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

export const validValue = (v: string) => /^-?\d+(\.\d+)?$/.test(v.trim());

/** Backup file: one "$n=value" per line, with a comment header. */
export function settingsText(s: Record<string, string>, header: string): string {
  return [`; ${header}`, ...settingIds(s).map((k) => `${k}=${s[k]}`)].join('\n') + '\n';
}

/** Read a backup file (or a pasted "$$" reply). Lines that are not "$n=value" are ignored. */
export function parseSettingsText(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of text.split(/\r?\n/)) {
    const m = l.trim().match(/^\$(\d+)\s*=\s*(-?\d+(?:\.\d+)?)/);
    if (m) out[`$${m[1]}`] = m[2];
  }
  return out;
}

/** The "$n=value" commands that turn `cur` into `edited` (only valid, changed values). */
export function changedLines(cur: Record<string, string>, edited: Record<string, string>): string[] {
  const out: string[] = [];
  for (const k of settingIds(edited)) {
    const v = edited[k].trim();
    if (!validValue(v) || !(k in cur)) continue;
    if (Number(v) !== Number(cur[k])) out.push(`${k}=${v}`);
  }
  return out;
}

/**
 * Steps/mm calibration: the head was told to move `commanded` mm but really moved `measured` mm.
 * New steps/mm = old × commanded / measured (rounded to 3 decimals).
 */
export function calibrateSteps(steps: number, commanded: number, measured: number): number {
  if (!(steps > 0) || !(commanded > 0) || !(measured > 0)) return NaN;
  return Math.round(((steps * commanded) / measured) * 1000) / 1000;
}

/** Problems that keep a G-code file from being run as a job. */
export interface GcodeFileCheck {
  lines: string[];
  /** Lines that would change controller settings or need a manual step ($…) */
  dollar: number[];
  /** The file switches to inches (G20) */
  inches: boolean;
  /** The file uses relative moves (G91), so its travel cannot be checked beforehand */
  relative: boolean;
}

export function checkGcodeFile(text: string): GcodeFileCheck {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l !== '%');
  const dollar: number[] = [];
  let inches = false;
  let relative = false;
  lines.forEach((raw, i) => {
    const l = raw.replace(/;.*$/, '').replace(/\(.*?\)/g, '').trim().toUpperCase();
    if (!l) return;
    if (l.startsWith('$')) dollar.push(i + 1);
    if (/\bG0*20(?!\d)/.test(l)) inches = true;
    if (/\bG0*91(?!\.|\d)/.test(l)) relative = true;
  });
  return { lines, dollar, inches, relative };
}
