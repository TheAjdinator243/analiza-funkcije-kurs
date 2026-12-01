/** Provjera unesenog odgovora: prihvata svaki matematički jednak zapis. */
import { ev, parse, same, vars } from '../math/expr';
import type { Item } from '../gen/types';

export type Verdict = { ok: boolean; msg: string };
/** Prilagođava uobičajeni zapis (−, ·, √, decimalni zarez, "x=") parseru. */
export function clean(s: string): string {
  const dec = /root\(|log\(/.test(s) ? (t: string) => t : (t: string) => t.replace(/(\d),(\d)/g, '$1.$2');
  return dec(s).trim().replace(/^(x(_?\d)?|y|f'*\(x\)|k|n)\s*=\s*/i, '').replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/:/g, '/').replace(/√\s*\(/g, 'sqrt(').replace(/√\s*(\d+|x)/g, 'sqrt($1)').replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\btan\(/g, 'tg(');
}
const strip = (s: string) => s.replace(/[\s*()]/g, '');
export function check(it: Item, raw: string): Verdict {
  if (!raw.trim()) return { ok: false, msg: 'Upiši odgovor.' };
  const want = it.ans!.split(';'), multi = want.length > 1;
  const parts = (multi ? raw.split(/;|\bi\b|\bili\b/) : [raw]).map(clean).filter(Boolean);
  try {
    const got = parts.map((p) => parse(p));
    if (it.src && strip(parts[0]) === strip(it.src)) return { ok: false, msg: 'To je početni izraz. Potrebno ga je izračunati, odnosno urediti.' };
    if (!vars(parse(want[0])).size) {
      const w = want.map((x) => ev(parse(x))), g = got.map((n) => ev(n));
      if (g.some((x) => !isFinite(x))) return { ok: false, msg: 'Odgovor treba biti broj (npr. 3/4, −2, sqrt(5)).' };
      const eq = (a: number, b: number) => Math.abs(a - b) < 1e-7 * (1 + Math.abs(a));
      if (w.length === g.length && w.every((x) => g.some((y) => eq(x, y)))) return { ok: true, msg: 'Tačno!' };
      if (multi && g.length < w.length && g.every((y) => w.some((x) => eq(x, y)))) return { ok: false, msg: `Dobar početak, ali ima više rješenja (ukupno ${w.length}). Odvoji ih znakom ;` };
      return { ok: false, msg: hint(it, (b) => w.length === 1 && eq(ev(parse(b)), g[0])) ?? (g.some((y) => w.some((x) => eq(x, -y) && x !== 0)) ? 'Iznos je dobar, ali predznak nije. Provjeri svaki minus u postupku.' : 'Nije tačno. Otvori korake i uporedi gdje se tvoj račun razlikuje.') };
    }
    if (same(it.ans!, got[0])) return { ok: true, msg: 'Tačno!' };
    if (same(it.ans!, { t: 'neg', a: got[0] })) return { ok: false, msg: 'Razlikuje se samo predznak cijelog izraza. Provjeri minuse.' };
    return { ok: false, msg: hint(it, (b) => same(b, got[0])) ?? 'Izraz nije jednak tačnom rješenju. Pogledaj korake i nađi prvo mjesto razlike.' };
  } catch (e) {
    return { ok: false, msg: 'Ne mogu pročitati zapis: ' + (e as Error).message + ' Primjeri: 3/4, 2x^2-1, sqrt(x+1), e^(2x), ln(x).' };
  }
}
/** Ako se odgovor poklapa s poznatom tipičnom greškom, vraća njeno objašnjenje. */
function hint(it: Item, eq: (b: string) => boolean): string | null {
  for (const [t, why] of it.wrong ?? []) {
    const b = t.replace(/^\$|\$$/g, '').replace(/^[a-zA-Z']+(\([^)]*\))?=/, '');
    const s = untex(b);
    try { if (s && eq(s)) return why; } catch { /* nije jednostavan izraz */ }
  }
  return null;
}
/** Jednostavan LaTeX → izraz (razlomci, korijeni, stepeni). */
export function untex(t: string): string | null {
  let s = t;
  for (let k = 0; k !== 6; k++) s = s.replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))');
  s = s.replace(/\\left|\\right/g, '').replace(/\\cdot/g, '*').replace(/\\(ln|sin|cos) ([a-z0-9]+)/g, '$1($2)').replace(/\\(ln|sin|cos)\(/g, '$1(');
  return /\\|\|/.test(s) ? null : s;
}
