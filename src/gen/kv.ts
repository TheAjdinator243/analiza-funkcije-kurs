/** Pomoćne funkcije: kvadratna jednačina korak po korak i zapis izraza za parser. */
import { N, Q } from '../math/expr';
import { Poly, quadRoots, surd } from '../math/poly';

const pr = (q: Q) => (q.n < 0 ? `(${q.tex})` : q.tex);

/** Koraci rješavanja kvadratne jednačine ax²+bx+c=0. */
export function kvSteps(p: Poly): string[] {
  const [c, b, a] = p, s: string[] = [];
  const Dd = b.mul(b).sub(a.mul(c).mul(new Q(4)));
  s.push(`Očitamo koeficijente: $a=${a.tex},\\ b=${b.tex},\\ c=${c.tex}$.`);
  s.push(`Diskriminanta: $D=b^2-4ac=${b.n < 0 || b.d > 1 ? `\\left(${b.tex}\\right)` : b.tex}^2-4\\cdot ${pr(a)}\\cdot ${pr(c)}=${Dd.tex}$.`);
  if (Dd.n < 0) { s.push('$D<0$, pa jednačina nema realnih rješenja (ne postoji realan broj čiji je kvadrat negativan).'); return s; }
  const r = quadRoots(p);
  if (Dd.zero) { s.push(`$D=0$, pa postoji jedno (dvostruko) rješenje: $x=\\frac{-b}{2a}=\\frac{${b.mul(new Q(-1)).tex}}{2\\cdot ${pr(a)}}=${r[0].tex}$.`); return s; }
  const [k, m] = Dd.d === 1 ? surd(Dd.n) : [0, 0];
  const root = m === 1 ? `${k}` : k > 1 ? `${k}\\sqrt{${m}}` : `\\sqrt{${Dd.tex}}`;
  s.push(`$D>0$, pa postoje dva različita rješenja: $$x_{1,2}=\\frac{-b\\pm\\sqrt D}{2a}=\\frac{${b.mul(new Q(-1)).tex}\\pm\\sqrt{${Dd.tex}}}{2\\cdot ${pr(a)}}=\\frac{${b.mul(new Q(-1)).tex}\\pm ${root}}{${a.mul(new Q(2)).tex}}$$`);
  s.push(`Dakle $x_1=${r[0].tex},\\quad x_2=${r[1].tex}$.`);
  return s;
}
/** Izraz nazad u tekst koji parser razumije. */
export function tex2(n: N): string {
  switch (n.t) {
    case 'num': return n.v < 0 ? `(${n.v})` : String(n.v);
    case 'var': case 'con': return n.n;
    case 'neg': return `(-${tex2(n.a)})`;
    case 'bin': return `(${tex2(n.a)}${n.op}${tex2(n.b)})`;
    default: return `${n.n}(${n.args.map(tex2).join(',')})`;
  }
}
