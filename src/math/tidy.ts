/** Sređivanje izraza u malim koracima: skraćivanje zajedničkog faktora i množenje zagrada. */
import { N, Prod, Q, bin, build, factors, isQ, simp, tex } from './expr';

/** Rastavlja zbir na sabirke s predznakom. */
function terms(n: N, s = 1, out: [N, number][] = []): [N, number][] {
  if (n.t === 'bin' && (n.op === '+' || n.op === '-')) {
    terms(n.a, s, out);
    terms(n.b, n.op === '-' ? -s : s, out);
  } else if (n.t === 'neg') terms(n.a, -s, out);
  else out.push([n, s]);
  return out;
}
const newProd = (c = 1): Prod => ({ c: new Q(c), f: [] });

/** Skraćuje faktor zajednički svim sabircima brojnika s nazivnikom, npr. (x²+1). */
export function cancelCommon(n: N): N {
  if (n.t !== 'bin' || n.op !== '/') return n;
  const ts = terms(n.a).map(([t, s]) => { const st = newProd(s); factors(t, new Q(1), st); return st; });
  const dn = newProd();
  factors(n.b, new Q(1), dn);
  let hit = false;
  for (const f of dn.f) {
    if (!isQ(f.e) || f.e.n <= 0) continue;
    const k = tex(f.b);
    const es = ts.map((t) => { const o = t.f.find((g) => tex(g.b) === k); return o && isQ(o.e) ? o.e.v : 0; });
    const m = Math.min(...es, f.e.v);
    if (m < 1 || !Number.isInteger(m)) continue;
    hit = true;
    f.e = f.e.sub(new Q(m));
    ts.forEach((t) => { const o = t.f.find((g) => tex(g.b) === k)!; o.e = (o.e as Q).sub(new Q(m)); });
  }
  if (!hit) return n;
  return simp(bin('/', ts.map(build).reduce((a, b) => bin('+', a, b)), build(dn)));
}
/** Množi zagrade i sabira slične članove (u razlomku samo brojnik). */
export function expand(n: N): N {
  if (n.t === 'neg') return simp({ t: 'neg', a: expand(n.a) });
  if (n.t !== 'bin') return simp(n);
  if (n.op === '+' || n.op === '-') return simp(bin(n.op, expand(n.a), expand(n.b)));
  if (n.op === '/') return bin('/', expand(n.a), n.b);
  if (n.op === '*') {
    const A = terms(expand(n.a)), B = terms(expand(n.b));
    if (A.length === 1 && B.length === 1) return simp(n);
    const all = A.flatMap(([a, s]) => B.map(([b, t]): N => { const p = bin('*', a, b); return s * t === -1 ? { t: 'neg', a: p } : p; }));
    return simp(all.reduce((x, y) => bin('+', x, y)));
  }
  if (n.b.t === 'num' && [2, 3, 4].includes(n.b.v) && n.a.t === 'bin' && (n.a.op === '+' || n.a.op === '-')) {
    let r: N = n.a;
    for (let i = 1; i !== n.b.v; i++) r = expand(bin('*', r, n.a));
    return r;
  }
  return simp(n);
}
