import type { MachineProfile } from './types';

/**
 * Common GRBL diode lasers, as a starting point for a new machine profile.
 * Work areas are the makers' published sizes; boards differ between batches, so the setup
 * wizard and the machine dialog read the real values ($130/$131, $30) from the controller.
 */
export interface MachinePreset {
  brand: string;
  model: string;
  /** Laser module options; the first is the default */
  lasers: string[];
  bedW: number;
  bedH: number;
  sMax?: number;
}

export const MACHINE_PRESETS: MachinePreset[] = [
  { brand: 'Sculpfun', model: 'S9', lasers: ['5.5W diode'], bedW: 410, bedH: 400 },
  { brand: 'Sculpfun', model: 'S10', lasers: ['10W diode'], bedW: 410, bedH: 400 },
  { brand: 'Sculpfun', model: 'S30', lasers: ['10W diode', '5W diode'], bedW: 410, bedH: 400 },
  { brand: 'Sculpfun', model: 'S30 Pro', lasers: ['10W diode'], bedW: 410, bedH: 400 },
  { brand: 'Sculpfun', model: 'S30 Pro Max', lasers: ['20W diode'], bedW: 410, bedH: 400 },
  { brand: 'Sculpfun', model: 'S30 Ultra', lasers: ['33W diode', '22W diode', '11W diode'], bedW: 600, bedH: 600 },
  { brand: 'Ortur', model: 'Laser Master 2 Pro', lasers: ['10W diode', '5.5W diode'], bedW: 400, bedH: 430 },
  { brand: 'Ortur', model: 'Laser Master 3', lasers: ['10W diode'], bedW: 400, bedH: 380 },
  { brand: 'Ortur', model: 'Aufero Laser 2', lasers: ['10W diode', '5W diode'], bedW: 390, bedH: 390 },
  { brand: 'Atomstack', model: 'A5 Pro', lasers: ['5W diode'], bedW: 410, bedH: 400 },
  { brand: 'Atomstack', model: 'A10 Pro', lasers: ['10W diode'], bedW: 410, bedH: 400 },
  { brand: 'Atomstack', model: 'A20 Pro', lasers: ['20W diode'], bedW: 400, bedH: 400 },
  { brand: 'Atomstack', model: 'S20 Pro', lasers: ['20W diode'], bedW: 400, bedH: 400 },
  { brand: 'Atomstack', model: 'X20 Pro', lasers: ['20W diode'], bedW: 400, bedH: 400 },
  { brand: 'Creality', model: 'Falcon (CR-Laser)', lasers: ['5W diode', '10W diode'], bedW: 400, bedH: 415 },
  { brand: 'Creality', model: 'Falcon2', lasers: ['22W diode', '12W diode'], bedW: 400, bedH: 415 },
  { brand: 'Longer', model: 'Ray5', lasers: ['10W diode', '5W diode', '20W diode'], bedW: 400, bedH: 400 },
  { brand: 'Two Trees', model: 'TTS-55', lasers: ['5.5W diode'], bedW: 300, bedH: 300 },
  { brand: 'Two Trees', model: 'TTS-10 Pro', lasers: ['10W diode'], bedW: 300, bedH: 300 },
  { brand: 'Comgrow', model: 'Z1', lasers: ['10W diode', '5W diode'], bedW: 410, bedH: 400 },
  { brand: 'xTool', model: 'D1 Pro', lasers: ['10W diode', '20W diode', '5W diode'], bedW: 430, bedH: 390 },
  { brand: 'CNC', model: '3018 + laser', lasers: ['5.5W diode'], bedW: 300, bedH: 180 },
];

export const BRANDS = [...new Set(MACHINE_PRESETS.map((p) => p.brand))];

/** Default settings every new profile starts from */
export const BASE_MACHINE: Omit<MachineProfile, 'name' | 'laser' | 'bedW' | 'bedH'> = {
  sMax: 1000,
  baud: 115200,
  frameSpeed: 3000,
  framePower: 1,
  frameBeam: true,
  firePower: 3,
  airAssist: true,
  fireMaxS: 60,
  travelSpeed: 6000,
};

export function presetProfile(p: MachinePreset, laser = p.lasers[0]): MachineProfile {
  return { ...BASE_MACHINE, name: `${p.brand} ${p.model}`, laser, bedW: p.bedW, bedH: p.bedH, sMax: p.sMax ?? BASE_MACHINE.sMax };
}

export const newMachineId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** What the controller says about itself, read from "$$" */
export interface GrblFacts {
  /** Changes for the profile (only values the controller reported sensibly) */
  patch: Partial<MachineProfile>;
  /** $32 is not 1: GRBL is not in laser mode */
  laserModeOff: boolean;
  /** $22 = 1: homing switches are enabled */
  homing: boolean;
  /** Nothing usable came back */
  empty: boolean;
}

export function grblFacts(st: Record<string, string>): GrblFacts {
  const num = (k: string) => Number(st[k]);
  const patch: Partial<MachineProfile> = {};
  const w = num('$130');
  const h = num('$131');
  if (Number.isFinite(w) && w >= 10 && w <= 5000) patch.bedW = Math.round(w * 10) / 10;
  if (Number.isFinite(h) && h >= 10 && h <= 5000) patch.bedH = Math.round(h * 10) / 10;
  const s = num('$30');
  if (Number.isFinite(s) && s >= 1) patch.sMax = Math.round(s);
  const travel = Math.min(num('$110'), num('$111'));
  if (Number.isFinite(travel) && travel >= 100) patch.travelSpeed = Math.round(travel);
  return { patch, laserModeOff: st['$32'] !== undefined && st['$32'] !== '1', homing: st['$22'] === '1', empty: Object.keys(st).length === 0 };
}

/** Saved machine list: every entry has a unique id; the current machine is always in it */
export function normalizeMachines(list: unknown, current: MachineProfile): MachineProfile[] {
  const out: MachineProfile[] = [];
  const seen = new Set<string>();
  for (const m of Array.isArray(list) ? list : []) {
    if (!m || typeof m !== 'object' || typeof m.name !== 'string' || !(m.bedW > 0) || !(m.bedH > 0)) continue;
    const id = typeof m.id === 'string' && m.id && !seen.has(m.id) ? m.id : newMachineId();
    seen.add(id);
    out.push({ ...BASE_MACHINE, ...m, id });
  }
  const i = out.findIndex((m) => m.id === current.id);
  if (i < 0) out.unshift(current);
  else out[i] = current;
  return out;
}
