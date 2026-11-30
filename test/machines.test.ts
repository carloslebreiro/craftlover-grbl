import { describe, expect, it } from 'vitest';
import { grblFacts, MACHINE_PRESETS, normalizeMachines, presetProfile } from '../src/renderer/src/core/machines';
import type { MachineProfile } from '../src/renderer/src/core/types';

describe('machine presets', () => {
  it('every preset gives a usable profile', () => {
    for (const p of MACHINE_PRESETS) {
      const m = presetProfile(p);
      expect(m.name).toBe(`${p.brand} ${p.model}`);
      expect(m.laser).toBe(p.lasers[0]);
      expect(m.bedW).toBeGreaterThan(50);
      expect(m.bedH).toBeGreaterThan(50);
      expect(m.sMax).toBe(1000);
    }
    expect(new Set(MACHINE_PRESETS.map((p) => p.brand + p.model)).size).toBe(MACHINE_PRESETS.length);
  });
});

describe('reading GRBL settings', () => {
  it('takes the work area, S max and G0 speed', () => {
    const f = grblFacts({ $130: '600.000', $131: '590.5', $30: '1000', $110: '8000', $111: '6000', $32: '1', $22: '1' });
    expect(f.patch).toEqual({ bedW: 600, bedH: 590.5, sMax: 1000, travelSpeed: 6000 });
    expect(f.laserModeOff).toBe(false);
    expect(f.homing).toBe(true);
  });
  it('ignores nonsense and spots laser mode off', () => {
    const f = grblFacts({ $130: '0', $131: 'x', $30: '0', $32: '0', $22: '0' });
    expect(f.patch).toEqual({});
    expect(f.laserModeOff).toBe(true);
    expect(f.homing).toBe(false);
    expect(grblFacts({}).empty).toBe(true);
  });
});

describe('machine list', () => {
  const cur: MachineProfile = { ...presetProfile(MACHINE_PRESETS[0]), id: 'a' };
  it('keeps the current machine in the list with its latest values', () => {
    const l = normalizeMachines([{ ...cur, bedW: 1 }, { ...presetProfile(MACHINE_PRESETS[1]), id: 'b' }], { ...cur, bedW: 333 });
    expect(l.map((m) => m.id)).toEqual(['a', 'b']);
    expect(l[0].bedW).toBe(333);
  });
  it('drops broken entries and repairs duplicate ids', () => {
    const b = { ...presetProfile(MACHINE_PRESETS[1]), id: 'b' };
    const l = normalizeMachines([null, { name: 'x' }, b, b], cur);
    expect(l.length).toBe(3);
    expect(new Set(l.map((m) => m.id)).size).toBe(3);
    expect(l[0].id).toBe('a');
    expect(normalizeMachines('junk', cur)).toEqual([cur]);
  });
});
