/** Polinomi s racionalnim koeficijentima: p[0] + p[1]x + p[2]x² + … */
import { N, P, Q, asQ, bin, num, fn, tex, neg, X, gcd, ev } from './expr';
export type Poly = Q[];
/** Tačka: brojna vrijednost i tačan zapis. */
export type Pt = { v: number; tex: string; e: N };
const z = () => new Q(0);
export const trim = (p: Poly): Poly => { const r = [...p]; while (r.length > 1 && r[r.length - 1].zero) r.pop(); return r; };
export const deg = (p: Poly) => (p.length === 1 && p[0].zero ? -1 : p.length - 1);
export const lead = (p: Poly) => p[p.length - 1];
export const padd = (a: Poly, b: Poly, s = 1): Poly => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? z()).add((b[i] ?? z()).mul(new Q(s)))));
export const pmul = (a: Poly, b: Poly): Poly => {
  const r: Poly = Array.from({ length: a.length + b.length - 1 }, z);
  a.forEach((p, i) => b.forEach((q, j) => (r[i + j] = r[i + j].add(p.mul(q)))));
  return trim(r);
};
export function pdiv(a: Poly, b: Poly): [Poly, Poly] {
  let r = trim(a);
  const q: Poly = Array.from({ length: Math.max(1, a.length - b.length + 1) }, z);
  while (deg(r) >= deg(b) && deg(r) >= 0) {
    const k = deg(r) - deg(b), c = lead(r).div(lead(b));
    q[k] = c;
    r = trim(padd(r, Array.from({ length: k }, z).concat(b.map((y) => y.mul(c))), -1));
  }
  return [trim(q), r];
}
export const peval = (p: Poly, x: Q): Q => p.reduceRight((s, c) => s.mul(x).add(c), z());
export function toPoly(e: N | string): Poly | null {
  const n = P(e), q = asQ(n);
  if (q) return [q];
  if (n.t === 'var') return n.n === 'x' ? [z(), new Q(1)] : null;
  if (n.t === 'neg') { const a = toPoly(n.a); return a && a.map((c) => c.mul(new Q(-1))); }
  if (n.t !== 'bin') return null;
  const a = toPoly(n.a);
  if (!a) return null;
  if (n.op === '^') {
    const k = asQ(n.b);
    if (!k || k.d !== 1 || k.n < 0 || k.n > 12) return null;
    let r: Poly = [new Q(1)];
    for (let i = 0; i < k.n; i++) r = pmul(r, a);
    return r;
  }
  const b = toPoly(n.b);
  if (!b) return null;
  if (n.op === '+') return padd(a, b);
  if (n.op === '-') return padd(a, b, -1);
  if (n.op === '*') return pmul(a, b);
  return deg(b) === 0 ? a.map((c) => c.div(b[0])) : null;
}
export function pnode(p: Poly): N {
  let out: N | null = null;
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (c.zero) continue;
    const a = new Q(Math.abs(c.n), c.d), xp: N | null = i === 0 ? null : i === 1 ? X : bin('^', X, num(i));
    const body = !xp ? a.node : a.n === 1 && a.d === 1 ? xp : bin('*', a.node, xp);
    out = !out ? (c.n < 0 ? (body.t === 'num' ? num(-body.v) : neg(body)) : body) : bin(c.n < 0 ? '-' : '+', out, body);
  }
  return out ?? num(0);
}
export const ptex = (p: Poly) => tex(pnode(p));
export const pt = (e: N | string): Pt => { const n = P(e); return { v: ev(n), tex: tex(n), e: n }; };
export const qpt = (q: Q): Pt => ({ v: q.v, tex: q.tex, e: q.node });
const divs = (n: number) => { n = Math.abs(n); const r: number[] = []; for (let i = 1; i <= n && i <= 5000; i++) if (n % i === 0) r.push(i); return r; };
export const lcmD = (p: Poly) => p.reduce((l, c) => (l * c.d) / gcd(l, c.d), 1);
export function rationalRoots(p: Poly): { r: Q; m: number }[] {
  let a = trim(p);
  const out: { r: Q; m: number }[] = [];
  const push = (r: Q) => { const o = out.find((k) => k.r.eq(r)); if (o) o.m++; else out.push({ r, m: 1 }); };
  while (deg(a) > 0 && a[0].zero) { push(z()); a = a.slice(1); }
  while (deg(a) >= 1) {
    const L = lcmD(a), I = a.map((c) => c.n * (L / c.d));
    const cand = divs(I[0]).flatMap((s) => divs(I[I.length - 1]).flatMap((t) => [new Q(s, t), new Q(-s, t)]));
    const f = cand.find((c) => peval(a, c).zero);
    if (!f) break;
    push(f);
    a = pdiv(a, [f.mul(new Q(-1)), new Q(1)])[0];
  }
  return out;
}
/** Izvlačenje najvećeg kvadrata: n = k²·m → [k, m]. */
export function surd(n: number): [number, number] { let k = 1; for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; k *= i; } return [k, n]; }
export function quadRoots(p: Poly): Pt[] {
  const L = lcmD(p);
  let [c, b, a] = p.map((k) => k.n * (L / k.d));
  if (a < 0) { a = -a; b = -b; c = -c; }
  const D = b * b - 4 * a * c;
  if (D < 0) return [];
  const [k, m] = surd(D);
  if (D === 0) return [qpt(new Q(-b, 2 * a))];
  if (m === 1) return [qpt(new Q(-b - k, 2 * a)), qpt(new Q(-b + k, 2 * a))];
  const g = gcd(gcd(b, k), 2 * a), B = -b / g || 0, K = k / g, A = (2 * a) / g;
  const rad: N = K === 1 ? fn('sqrt', num(m)) : bin('*', num(K), fn('sqrt', num(m)));
  return [-1, 1].map((s) => {
    let u: N;
    if (B === 0) { const w = A === 1 ? rad : bin('/', rad, num(A)); u = s < 0 ? neg(w) : w; }
    else { u = bin(s < 0 ? '-' : '+', num(B), rad); if (A !== 1) u = bin('/', u, num(A)); }
    return { v: ev(u), tex: tex(u), e: u };
  });
}
/** Sve realne nule u tačnom obliku; null ako se ne mogu tačno zapisati. */
export function roots(p0: Poly): Pt[] | null {
  const rr = rationalRoots(p0);
  let a = trim(p0);
  rr.forEach(({ r, m }) => { for (let i = 0; i < m; i++) a = pdiv(a, [r.mul(new Q(-1)), new Q(1)])[0]; });
  const out = rr.map((k) => qpt(k.r));
  if (deg(a) === 2) out.push(...quadRoots(a));
  else if (deg(a) === 4 && a[1].zero && a[3].zero) {
    for (const t of quadRoots([a[0], a[2], a[4]])) {
      const q = t.e.t === 'num' ? t.e.v : NaN;
      if (t.v < 0) continue;
      if (t.v === 0) { out.push(pt('0')); continue; }
      if (!Number.isInteger(q)) {
        // t nije cijeli broj: x = ±√t ostaje u obliku ugniježđenog korijena
        const r = fn('sqrt', t.e);
        out.push({ v: -Math.sqrt(t.v), tex: '-' + tex(r), e: neg(r) }, { v: Math.sqrt(t.v), tex: tex(r), e: r });
        continue;
      }
      const [k, m] = surd(q), u = k === 1 ? `sqrt(${m})` : `${k}sqrt(${m})`;
      out.push(pt('-' + u), pt(u));
    }
  } else if (deg(a) >= 3) {
    let prev = NaN;
    for (let x = -200; x <= 200; x += 0.05) { const v = a.reduceRight((s, c) => s * x + c.v, 0); if (prev * v <= 0) return null; prev = v; }
  }
  return out.sort((m, n) => m.v - n.v);
}
/** Rastav na faktore nad racionalnim brojevima. */
export function factorNode(p0: Poly): N {
  if (deg(p0) < 1) return pnode(p0);
  let a = trim(p0);
  const fs: N[] = [];
  rationalRoots(p0).sort((m, n) => (m.r.zero ? -1 : n.r.zero ? 1 : m.r.v - n.r.v)).forEach(({ r, m }) => {
    const d: Poly = r.d === 1 ? [r.mul(new Q(-1)), new Q(1)] : [new Q(-r.n), new Q(r.d)];
    for (let i = 0; i < m; i++) a = pdiv(a, d)[0];
    fs.push(m === 1 ? pnode(d) : bin('^', pnode(d), num(m)));
  });
  let c = a[0];
  if (deg(a) > 0) {
    const l = lcmD(a), g = a.reduce((x, k) => gcd(x, k.n * (l / k.d)), 0);
    c = new Q(lead(a).n < 0 ? -g : g, l);
    fs.push(pnode(a.map((k) => k.div(c))));
  }
  const abs = new Q(Math.abs(c.n), c.d);
  const list = abs.eq(new Q(1)) ? fs : [abs.node, ...fs];
  const r = list.reduce((x, y) => bin('*', x, y));
  return c.n < 0 ? neg(r) : r;
}
