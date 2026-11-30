/** "0.2.0" > "0.1.9"; pre-release tags count as older */
export function newer(a: string, b: string): boolean {
  const p = (v: string) => v.split('-')[0].split('.').map((n) => Number(n) || 0);
  const x = p(a);
  const y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}
