/** Računanje brojnih izraza korak po korak, onako kako se piše na papiru. */
import { N, Op, P, Q, asQ, bin, num, fn, tex, gcd, ev } from './expr';
import { surd } from './poly';
const isInt = (n: N) => n.t === 'num' && Number.isInteger(n.v);
export function norm(n: N): N {
  if (n.t === 'neg') { const a = norm(n.a); return a.t === 'num' ? num(-a.v) : { t: 'neg', a }; }
  if (n.t === 'bin') return bin(n.op, norm(n.a), norm(n.b));
  if (n.t === 'fn') return { ...n, args: n.args.map(norm) };
  return n;
}
function atomQ(n: N): Q | null {
  if (n.t === 'num') return asQ(n);
  if (n.t === 'neg') { const q = atomQ(n.a); return q && n.a.t === 'bin' ? q.mul(new Q(-1)) : null; }
  if (n.t === 'bin' && n.op === '/' && isInt(n.a) && isInt(n.b)) {
    const a = ev(n.a), b = ev(n.b);
    if (b > 1 && a > 0 && gcd(a, b) === 1) return new Q(a, b);
  }
  return null;
}
const PR: Record<Op, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
type Cand = { n: N; d: number; p: number; i: number };
function ready(n: N, d: number, out: Cand[]): void {
  if (atomQ(n)) return;
  if (n.t === 'bin') {
    if (atomQ(n.a) && atomQ(n.b) && compute(n)) { out.push({ n, d, p: PR[n.op], i: out.length }); return; }
    const need = (c: N, right: boolean) => d + (n.op === '/' || (n.op === '^' && right) ? 1 : c.t === 'bin' && (PR[c.op] < PR[n.op] || (right && PR[c.op] === PR[n.op])) ? 1 : 0);
    ready(n.a, need(n.a, false), out);
    ready(n.b, need(n.b, true), out);
  } else if (n.t === 'neg') ready(n.a, n.a.t === 'bin' && PR[n.a.op] === 1 ? d + 1 : d, out);
  else if (n.t === 'fn') {
    if (n.args.every(atomQ) && compute(n)) out.push({ n, d, p: 4, i: out.length });
    else n.args.forEach((a) => ready(a, d + 1, out));
  }
}
const repl = (n: N, o: N, r: N): N =>
  n === o ? r : n.t === 'bin' ? bin(n.op, repl(n.a, o, r), repl(n.b, o, r)) : n.t === 'neg' ? { t: 'neg', a: repl(n.a, o, r) } : n.t === 'fn' ? { ...n, args: n.args.map((a) => repl(a, o, r)) } : n;
const rootQ = (q: Q, k: number): Q | null => {
  if (q.n < 0 && k % 2 === 0) return null;
  const s = q.n < 0 ? -1 : 1, a = Math.round(Math.pow(Math.abs(q.n), 1 / k)), b = Math.round(Math.pow(q.d, 1 / k));
  return a ** k === Math.abs(q.n) && b ** k === q.d ? new Q(s * a, b) : null;
};
const neP = (q: Q) => (q.n < 0 ? `(${q.tex})` : q.tex);
const base = (q: Q) => (q.n < 0 || q.d > 1 ? `\\left(${q.tex}\\right)` : q.tex);
function compute(n: N): { r: N; t: string } | null {
  if (n.t === 'fn') {
    const q = atomQ(n.args[n.args.length - 1])!;
    if (n.n === 'sqrt' || n.n === 'cbrt' || n.n === 'root') {
      const k = n.n === 'sqrt' ? 2 : n.n === 'cbrt' ? 3 : ev(n.args[0]), r = rootQ(q, k);
      return r && { r: r.node, t: `Računamo korijen: $${tex(n)}=${r.tex}$, jer je $${base(r)}^{${k}}=${q.tex}$.` };
    }
    if (n.n === 'abs') { const r = new Q(Math.abs(q.n), q.d); return { r: r.node, t: `Apsolutna vrijednost je udaljenost od nule: $\\left|${q.tex}\\right|=${r.tex}$.` }; }
    if (n.n === 'ln' && q.v === 1) return { r: num(0), t: '$\\ln 1=0$, jer je $e^0=1$.' };
    if (n.n === 'exp' && q.zero) return { r: num(1), t: '$e^0=1$.' };
    if (n.n === 'log' || n.n === 'lg') {
      const b = n.n === 'lg' ? 10 : ev(n.args[0]), k = Math.round(Math.log(q.v) / Math.log(b));
      return q.v <= 0 || Math.abs(b ** k - q.v) > 1e-9 ? null : { r: num(k), t: `$${tex(n)}=${k}$, jer je $${b}^{${k}}=${q.tex}$.` };
    }
    if ((n.n === 'sin' || n.n === 'tg') && q.zero) return { r: num(0), t: `$${tex(n)}=0$.` };
    if (n.n === 'cos' && q.zero) return { r: num(1), t: '$\\cos 0=1$.' };
    return null;
  }
  if (n.t !== 'bin') return null;
  const a = atomQ(n.a)!, b = atomQ(n.b)!, whole = a.d === 1 && b.d === 1, e = tex(n);
  const done = (r: Q, t: string) => ({ r: r.node, t });
  switch (n.op) {
    case '+': case '-': {
      const s = n.op === '-' ? -1 : 1, r = a.add(b.mul(new Q(s)));
      if (whole) {
        if (b.n < 0) return done(r, n.op === '+' ? `Dodati negativan broj isto je što i oduzeti pozitivan: $${e}=${a.tex}-${-b.n}=${r.tex}$.` : `Minus ispred negativnog broja daje plus: $${e}=${a.tex}+${-b.n}=${r.tex}$.`);
        return done(r, `${n.op === '+' ? 'Saberemo' : 'Oduzmemo'}: $${e}=${r.tex}$.`);
      }
      const k = (a.d * b.d) / gcd(a.d, b.d), p = a.n * (k / a.d), q = b.n * (k / b.d);
      const pre = a.d === b.d ? `Nazivnici su isti ($${k}$), pa ${s > 0 ? 'sabiramo' : 'oduzimamo'} samo brojnike` : `Najmanji zajednički nazivnik za ${a.d} i ${b.d} je ${k}. Proširimo: $${a.tex}=\\frac{${p}}{${k}}$, $${b.tex}=\\frac{${q}}{${k}}$, pa ${s > 0 ? 'saberemo' : 'oduzmemo'} brojnike`;
      return done(r, `${pre}: $${e}=\\frac{${p}${s > 0 ? '+' : '-'}${q < 0 ? `(${q})` : q}}{${k}}=\\frac{${p + s * q}}{${k}}${r.d !== k ? `=${r.tex}` : ''}$.`);
    }
    case '*': {
      const r = a.mul(b);
      if (whole) return done(r, `Pomnožimo: $${e}=${r.tex}$${a.n < 0 || b.n < 0 ? (a.n * b.n > 0 ? ' (minus puta minus je plus)' : a.n * b.n < 0 ? ' (faktori suprotnog znaka daju minus)' : '') : ''}.`);
      const t = `\\frac{${neP(new Q(a.n))}\\cdot${neP(new Q(b.n))}}{${a.d}\\cdot${b.d}}`;
      return done(r, `Brojnik množimo brojnikom, a nazivnik nazivnikom: $${e}=${t}=\\frac{${a.n * b.n}}{${a.d * b.d}}${r.d !== a.d * b.d ? `=${r.tex}` : ''}$.`);
    }
    case '/': {
      if (b.zero) return null;
      const r = a.div(b);
      if (whole) return done(r, r.d === 1 ? `Podijelimo: $${e}=${r.tex}$.` : `${gcd(a.n, b.n) > 1 ? `Skratimo razlomak sa ${gcd(a.n, b.n)}` : 'Sredimo znak razlomka'}${a.n * b.n < 0 ? ' (minus pišemo ispred)' : ''}: $${e}=${r.tex}$.`);
      const rec = new Q(b.d, b.n);
      return done(r, `Dijeljenje pretvaramo u množenje recipročnom vrijednošću: $${e}=${a.tex}\\cdot ${neP(rec)}=${r.tex}$.`);
    }
    default: {
      if (b.d === 1) {
        if (a.zero && b.n <= 0) return null;
        const r = asQ(bin('^', a.node, b.node));
        if (!r) return null;
        if (b.n === 0) return done(r, `Svaki broj različit od nule na nulti stepen je 1: $${e}=1$.`);
        if (b.n < 0) return done(r, `Negativan eksponent znači recipročnu vrijednost: $${e}=\\frac{1}{${base(a)}^{${-b.n}}}=${r.tex}$.`);
        return done(r, `Stepen je ponovljeno množenje: $${e}=${b.n > 1 && b.n <= 5 ? Array(b.n).fill(base(a)).join('\\cdot ') + '=' : ''}${r.tex}$.`);
      }
      const k = rootQ(a, b.d);
      const r = k && asQ(bin('^', k.node, num(b.n)));
      return r && done(r, `Nazivnik eksponenta je korijen, a brojnik stepen: $${e}=\\left(\\sqrt${b.d > 2 ? `[${b.d}]` : ''}{${a.tex}}\\right)^{${b.n}}=${base(k!)}^{${b.n}}=${r.tex}$.`);
    }
  }
}
export function calcSteps(e: N | string): { steps: string[]; r: N } {
  let n = norm(P(e));
  const steps: string[] = [];
  for (let g = 0; g < 40 && !atomQ(n); g++) {
    const c: Cand[] = [];
    ready(n, 0, c);
    if (!c.length) {
      const q = n.t === 'fn' && n.n === 'sqrt' ? asQ(n.args[0]) : null;
      if (q && q.d === 1 && q.n > 0) {
        const [k, m] = surd(q.n);
        if (k > 1) { const r = bin('*', num(k), fn('sqrt', num(m))); steps.push(`Djelimično korjenujemo: $${tex(n)}=\\sqrt{${k * k}\\cdot ${m}}=${tex(r)}$.`); n = r; }
      }
      break;
    }
    c.sort((a, b) => b.d - a.d || b.p - a.p || a.i - b.i);
    const o = c[0].n, k = compute(o)!, was = n === o;
    n = norm(repl(n, o, k.r));
    steps.push(k.t + (was ? '' : `\n$$=${tex(n)}$$`));
  }
  return { steps, r: n };
}
