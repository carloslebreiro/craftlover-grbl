import { describe, expect, it } from 'vitest';
import { en } from '../src/renderer/src/i18n/en';

/** Every dictionary file in the i18n folder (index.ts excluded) */
const files = import.meta.glob('../src/renderer/src/i18n/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;
const dicts = Object.entries(files)
  .filter(([path]) => !path.endsWith('/index.ts') && !path.endsWith('/en.ts'))
  .map(([path, mod]) => {
    const code = path.split('/').pop()!.replace('.ts', '');
    return { code, dict: mod[code.replace('-', '')] as Record<string, string> };
  });

const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('translations', () => {
  it('has the dictionaries', () => {
    expect(dicts.length).toBeGreaterThan(0);
  });
  for (const { code, dict } of dicts)
    it(`${code}: same keys and placeholders as English, nothing left empty`, () => {
      expect(dict, `${code}.ts must export const ${code}`).toBeTruthy();
      const keys = Object.keys(en);
      expect(Object.keys(dict).filter((k) => !(k in en)), 'extra keys').toEqual([]);
      expect(keys.filter((k) => !(k in dict)), 'missing keys').toEqual([]);
      for (const k of keys) {
        const v = dict[k];
        expect(typeof v === 'string' && v.trim().length > 0, `${k} is empty`).toBe(true);
        expect(holes(v), `placeholders of ${k}`).toEqual(holes((en as Record<string, string>)[k]));
      }
    });
});
