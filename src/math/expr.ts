/** Mali simbolički motor: parsiranje, računanje, LaTeX zapis, uprošćavanje i deriviranje. */
export type Op = '+' | '-' | '*' | '/' | '^';
export type N =
  | { t: 'num'; v: number }
  | { t: 'var'; n: string }
  | { t: 'con'; n: 'pi' | 'e' | 'oo' }
  | { t: 'neg'; a: N }
  | { t: 'bin'; op: Op; a: N; b: N }
  | { t: 'fn'; n: string; args: N[] }
  | { t: 'app'; n: string; args: N[] };

const FNS = ['arctg', 'arcsin', 'arccos', 'sqrt', 'cbrt', 'root', 'ctg', 'abs', 'sin', 'cos', 'log', 'exp', 'ln', 'lg', 'tg'];
export const num = (v: number): N => ({ t: 'num', v });
export const X: N = { t: 'var', n: 'x' };
export const bin = (op: Op, a: N, b: N): N => ({ t: 'bin', op, a, b });
export const neg = (a: N): N => ({ t: 'neg', a });
export const fn = (n: string, ...args: N[]): N => ({ t: 'fn', n, args });

// ---------- parser ----------
type Tok = { k: 'n' | 'id' | 'fn' | 'app' | 'op'; s: string };
function lex(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m) { out.push({ k: 'n', s: m[0] }); i += m[0].length; continue; }
    if (/[a-zA-Z]/.test(c)) {
      const f = FNS.find((w) => s.startsWith(w, i) && /^\s*\(/.test(s.slice(i + w.length)));
      if (f) { out.push({ k: 'fn', s: f }); i += f.length; continue; }
      if (s.startsWith('pi', i) || s.startsWith('oo', i)) { out.push({ k: 'id', s: s.slice(i, i + 2) }); i += 2; continue; }
      const id = /^[a-zA-Z](_\w)?'*/.exec(s.slice(i))![0];
      i += id.length;
      out.push({ k: /^[fghFGD]/.test(id) && s[i] === '(' ? 'app' : 'id', s: id });
      continue;
    }
    if ('+-*/^(),'.includes(c)) { out.push({ k: 'op', s: c }); i++; continue; }
    throw new Error(`Neočekivan znak „${c}“ u izrazu: ${s}`);
  }
  return out;
}
/** flat=true namjerno zanemaruje redoslijed operacija (za pravljenje tipično pogrešnih odgovora). */
export function parse(src: string, flat = false): N {
  const ts = lex(src);
  let p = 0;
  const peek = () => ts[p];
  const is = (s: string) => peek()?.k === 'op' && peek().s === s;
  const eat = (s: string) => { if (!is(s)) throw new Error(`Očekivano „${s}“ u izrazu: ${src}`); p++; };
  function args(): N[] { eat('('); const a = [sum()]; while (is(',')) { p++; a.push(sum()); } eat(')'); return a; }
  function atom(): N {
    const t = ts[p++];
    if (!t) throw new Error('Nepotpun izraz: ' + src);
    if (t.k === 'n') return num(+t.s);
    if (t.k === 'fn') return { t: 'fn', n: t.s, args: args() };
    if (t.k === 'app') return { t: 'app', n: t.s, args: args() };
    if (t.k === 'id') return t.s === 'pi' || t.s === 'e' || t.s === 'oo' ? { t: 'con', n: t.s } : { t: 'var', n: t.s };
    if (t.s === '(') { const e = sum(); eat(')'); return e; }
    throw new Error(`Neočekivano „${t.s}“ u izrazu: ${src}`);
  }
  const mkNeg = (a: N): N => (a.t === 'num' ? num(-a.v) : neg(a));
  function pow(): N {
    const b = atom();
    if (!is('^')) return b;
    p++;
    const e = is('-') ? (p++, mkNeg(pow())) : pow();
    return bin('^', b, e);
  }
  function unary(): N {
    if (is('-')) { p++; return mkNeg(unary()); }
    if (is('+')) { p++; return unary(); }
    return pow();
  }
  const startsAtom = () => { const t = peek(); return !!t && (t.k !== 'op' || t.s === '('); };
  function prod(): N {
    let negFirst = false;
    if (is('-')) { p++; negFirst = true; }
    let a = unary();
    if (negFirst && a.t === 'num') { a = num(-a.v); negFirst = false; }
    for (;;) {
      if (is('*')) { p++; a = bin('*', a, unary()); }
      else if (is('/')) { p++; a = bin('/', a, unary()); }
      else if (startsAtom()) a = bin('*', a, pow());
      else break;
    }
    return negFirst ? neg(a) : a;
  }
  function sum(): N {
    if (flat) {
      let a = unary();
      for (;;) {
        const t = peek();
        if (t?.k === 'op' && '+-*/'.includes(t.s)) { p++; a = bin(t.s as Op, a, unary()); }
        else if (startsAtom()) a = bin('*', a, pow());
        else return a;
      }
    }
    let a = prod();
    while (is('+') || is('-')) { const op = ts[p++].s as Op; a = bin(op, a, prod()); }
    return a;
  }
  const r = sum();
  if (p < ts.length) throw new Error(`Višak u izrazu „${src}“ kod „${ts[p].s}“`);
  return r;
}

// ---------- računanje ----------
export function ev(n: N, env: Record<string, number> = {}): number {
  switch (n.t) {
    case 'num': return n.v;
    case 'con': return n.n === 'pi' ? Math.PI : n.n === 'e' ? Math.E : Infinity;
    case 'var': return n.n in env ? env[n.n] : NaN;
    case 'app': return NaN;
    case 'neg': return -ev(n.a, env);
    case 'bin': {
      const a = ev(n.a, env), b = ev(n.b, env);
      switch (n.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b;
        default:
          if (a < 0 && n.b.t === 'bin' && n.b.op === '/' && Math.abs(ev(n.b.b)) % 2 === 1) return Math.pow(-1, ev(n.b.a)) * Math.pow(-a, b);
          return a === 0 && b <= 0 ? NaN : Math.pow(a, b);
      }
    }
    case 'fn': {
      const u = ev(n.args[0], env);
      switch (n.n) {
        case 'sqrt': return u < 0 && u > -1e-13 ? 0 : Math.sqrt(u);
        case 'cbrt': return Math.cbrt(u);
        case 'root': { const w = ev(n.args[1], env); return u % 2 ? Math.sign(w) * Math.pow(Math.abs(w), 1 / u) : Math.pow(w, 1 / u); }
        case 'ln': return u > 0 ? Math.log(u) : NaN;
        case 'lg': return u > 0 ? Math.log10(u) : NaN;
        case 'log': { const w = ev(n.args[1], env); return w > 0 ? Math.log(w) / Math.log(u) : NaN; }
        case 'exp': return Math.exp(u);
        case 'sin': return Math.sin(u);
        case 'cos': return Math.cos(u);
        case 'tg': return Math.abs(Math.cos(u)) < 1e-12 ? NaN : Math.tan(u);
        case 'ctg': return Math.abs(Math.sin(u)) < 1e-12 ? NaN : 1 / Math.tan(u);
        case 'arctg': return Math.atan(u);
        case 'arcsin': return Math.asin(u);
        case 'arccos': return Math.acos(u);
        case 'abs': return Math.abs(u);
      }
      return NaN;
    }
  }
}
const cache = new Map<string, N>();
export function P(s: string | N): N {
  if (typeof s !== 'string') return s;
  let n = cache.get(s);
  if (!n) { n = parse(s); cache.set(s, n); }
  return n;
}
export const at = (e: string | N, x: number) => ev(P(e), { x });
export const val = (e: string | N) => ev(P(e));
export function vars(n: N, s = new Set<string>()): Set<string> {
  if (n.t === 'var') s.add(n.n);
  else if (n.t === 'neg') vars(n.a, s);
  else if (n.t === 'bin') { vars(n.a, s); vars(n.b, s); }
  else if (n.t === 'fn' || n.t === 'app') n.args.forEach((a) => vars(a, s));
  return s;
}
export const hasX = (n: N) => vars(n).has('x');

const SAMPLES = [-5.3, -3.71, -2.33, -1.31, -0.47, 0.39, 0.83, 1.27, 1.7, 2.9, 4.3, 7.1];
/** Numerička provjera jednakosti dva izraza na više tačaka. */
export function same(a: string | N, b: string | N, minPts = 2): boolean {
  const A = P(a), B = P(b);
  const vs = [...vars(A, vars(B))];
  let ok = 0;
  for (const s of SAMPLES) {
    const env: Record<string, number> = {};
    vs.forEach((v, i) => (env[v] = s * (1 + 0.137 * i) + 0.21 * i));
    const p = ev(A, env), q = ev(B, env);
    if (!isFinite(p) || !isFinite(q)) continue;
    if (Math.abs(p - q) > 1e-7 * (1 + Math.abs(p) + Math.abs(q))) return false;
    ok++;
    if (!vs.length) return true;
  }
  return ok >= (vs.length ? minPts : 1);
}

// ---------- LaTeX ----------
const FTEX: Record<string, string> = { sin: '\\sin', cos: '\\cos', tg: '\\operatorname{tg}', ctg: '\\operatorname{ctg}', ln: '\\ln', lg: '\\lg', arctg: '\\operatorname{arctg}', arcsin: '\\arcsin', arccos: '\\arccos' };
const NAMED = (n: N) => n.t === 'fn' && (n.n in FTEX || n.n === 'log');
export const par = (s: string) => (/\\frac|\\sqrt|\\left/.test(s) ? `\\left(${s}\\right)` : `(${s})`);
export const numTex = (v: number) => String(v).replace('.', '{,}');
const prec = (n: N): number => (n.t === 'bin' ? (n.op === '+' || n.op === '-' ? 1 : n.op === '*' ? 2 : n.op === '/' ? 5 : 4) : n.t === 'neg' ? 1 : 5);
function fnArg(s: string) {
  if (/^(\\frac\{[^{}]*\}\{[^{}]*\}|\d*(\\pi|[a-z])?)$/.test(s)) return (/^[a-z0-9]/.test(s) ? ' ' : '') + s;
  return /^\\left\|[^|]*\\right\|$/.test(s) ? s : par(s);
}
const lastF = (n: N): N => (n.t === 'bin' && n.op === '*' ? lastF(n.b) : n);
const firstF = (n: N): N => (n.t === 'bin' && n.op === '*' ? firstF(n.a) : n);
export function tex(e: N | string): string {
  const n = P(e);
  switch (n.t) {
    case 'num': return numTex(n.v);
    case 'var': return n.n;
    case 'con': return n.n === 'pi' ? '\\pi' : n.n === 'oo' ? '\\infty' : 'e';
    case 'app': return n.n + par(n.args.map(tex).join(', '));
    case 'neg': { const s = tex(n.a); return '-' + (prec(n.a) <= 1 || s.startsWith('-') ? par(s) : s); }
    case 'fn': {
      const a = n.args.map(tex);
      if (n.n === 'sqrt') return `\\sqrt{${a[0]}}`;
      if (n.n === 'cbrt') return `\\sqrt[3]{${a[0]}}`;
      if (n.n === 'root') return `\\sqrt[${a[0]}]{${a[1]}}`;
      if (n.n === 'abs') return `\\left|${a[0]}\\right|`;
      if (n.n === 'exp') return `e^{${a[0]}}`;
      if (n.n === 'log') return `\\log_{${a[0]}}${fnArg(a[1])}`;
      return FTEX[n.n] + fnArg(a[0]);
    }
    case 'bin': {
      const a = tex(n.a), b = tex(n.b);
      if (n.op === '/') return `\\frac{${a}}{${b}}`;
      if (n.op === '+') return a + '+' + (b.startsWith('-') ? par(b) : b);
      if (n.op === '-') return a + '-' + (prec(n.b) <= 1 || b.startsWith('-') ? par(b) : b);
      if (n.op === '^') {
        if (n.a.t === 'fn' && n.a.n in FTEX && n.b.t === 'num' && n.b.v > 0) return `${FTEX[n.a.n]}^{${b}}${fnArg(tex(n.a.args[0]))}`;
        const simple = (n.a.t === 'num' && n.a.v >= 0) || n.a.t === 'var' || n.a.t === 'con' || n.a.t === 'app' || (n.a.t === 'fn' && n.a.n === 'abs');
        return `${simple ? a : par(a)}^{${b}}`;
      }
      const L = prec(n.a) === 1 && n.a.t !== 'neg' ? par(a) : a;
      const R = prec(n.b) <= 1 || b.startsWith('-') ? par(b) : b;
      const l = lastF(n.a), r = firstF(n.b);
      const pw = (m: N) => (m.t === 'bin' && m.op === '^' ? m.a : m);
      const isFrac = (m: N) => m.t === 'bin' && m.op === '/';
      const dot =
        /^\d/.test(R) || b.startsWith('-') || isFrac(r) || isFrac(l) || NAMED(pw(l)) ||
        (pw(l).t === 'fn' && !R.startsWith('(') && !NAMED(pw(r))) ||
        (pw(l).t === 'var' && pw(r).t === 'var' && tex(pw(l)) === tex(pw(r))) ||
        (l.t === 'num' && (l.v === 0 || l.v === 1)) || (pw(l).t === 'con' && pw(r).t === 'con') || (l.t === 'bin' && l.op === '^' && pw(l).t === 'num') ||
        (l.t === 'bin' && l.op === '^' && pw(l).t === 'con' && pw(r).t === 'var');
      return L + (dot ? '\\cdot ' : /^\\[a-zA-Z]+$/.test(L.slice(L.lastIndexOf('\\'))) && /^[a-z]/i.test(R) ? ' ' : '') + R;
    }
  }
}
export const T = (e: N | string) => `$${tex(e)}$`;

// ---------- racionalni brojevi ----------
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export class Q {
  n: number; d: number;
  constructor(n: number, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d)) { const k = 1e6; n = Math.round(n * k); d = Math.round(d * k); }
    const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1;
    this.n = (s * n) / g; this.d = (s * d) / g;
    if (this.n === 0) this.n = 0;
  }
  add(o: Q) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Q) { return this.add(o.mul(new Q(-1))); }
  mul(o: Q) { return new Q(this.n * o.n, this.d * o.d); }
  div(o: Q) { return new Q(this.n * o.d, this.d * o.n); }
  get v() { return this.n / this.d; }
  get zero() { return this.n === 0; }
  get str() { return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`; }
  get tex() { return this.d === 1 ? `${this.n}` : `${this.n < 0 ? '-' : ''}\\frac{${Math.abs(this.n)}}{${this.d}}`; }
  get node(): N { return this.d === 1 ? num(this.n) : this.n < 0 ? neg(bin('/', num(-this.n), num(this.d))) : bin('/', num(this.n), num(this.d)); }
  eq(o: Q) { return this.n === o.n && this.d === o.d; }
}
export function asQ(n: N): Q | null {
  if (n.t === 'num') {
    if (Number.isInteger(n.v)) return new Q(n.v);
    const s = String(n.v).split('.')[1]?.length ?? 0;
    return new Q(Math.round(n.v * 10 ** s), 10 ** s);
  }
  if (n.t === 'neg') { const q = asQ(n.a); return q && q.mul(new Q(-1)); }
  if (n.t === 'bin') {
    const a = asQ(n.a), b = asQ(n.b);
    if (!a || !b) return null;
    if (n.op === '+') return a.add(b);
    if (n.op === '-') return a.sub(b);
    if (n.op === '*') return a.mul(b);
    if (n.op === '/') return b.zero ? null : a.div(b);
    if (b.d === 1 && Math.abs(b.n) <= 12) {
      if (a.zero && b.n <= 0) return null;
      let r = new Q(1);
      for (let i = 0; i < Math.abs(b.n); i++) r = r.mul(a);
      return b.n < 0 ? new Q(1).div(r) : r;
    }
  }
  return null;
}

// ---------- uprošćavanje ----------
type F = { b: N; e: Q | N };
export type Prod = { c: Q; f: F[] };
export const isQ = (e: Q | N): e is Q => e instanceof Q;
export function factors(n: N, e: Q, st: Prod): void {
  const q = asQ(n);
  if (q && e.d === 1 && !(q.zero && e.n < 0)) {
    let r = new Q(1);
    for (let i = 0; i < Math.abs(e.n); i++) r = r.mul(q);
    st.c = e.n < 0 ? st.c.div(r) : st.c.mul(r);
    return;
  }
  if (n.t === 'neg' && e.d === 1) { if (e.n % 2) st.c = st.c.mul(new Q(-1)); return factors(n.a, e, st); }
  if (n.t === 'bin' && n.op === '*' && e.d === 1) { factors(n.a, e, st); factors(n.b, e, st); return; }
  if (n.t === 'bin' && n.op === '/' && e.d === 1) { factors(n.a, e, st); factors(n.b, e.mul(new Q(-1)), st); return; }
  if (n.t === 'bin' && n.op === '^') {
    const k = asQ(n.b);
    if (k) return e.d === 1 && k.d === 1 ? factors(n.a, e.mul(k), st) : addF(st, n.a, k.mul(e));
    if (e.d === 1) return addF(st, n.a, e.n === 1 ? n.b : simp(bin('*', e.node, n.b)));
  }
  if (n.t === 'fn' && n.n === 'exp' && e.d === 1) return addF(st, { t: 'con', n: 'e' }, e.n === 1 ? n.args[0] : simp(bin('*', e.node, n.args[0])));
  if (n.t === 'fn' && n.n === 'sqrt' && e.d === 1 && Math.abs(e.n) >= 2) {
    const half = Math.trunc(e.n / 2);
    factors(n.args[0], new Q(half), st);
    return e.n % 2 ? addF(st, n, new Q(e.n % 2)) : undefined;
  }
  addF(st, n, e);
}
function addF(st: Prod, b: N, e: Q | N) {
  const k = tex(b), o = st.f.find((f) => tex(f.b) === k);
  if (!o) { st.f.push({ b, e }); return; }
  if (isQ(o.e) && isQ(e)) o.e = o.e.add(e);
  else { const s = simp(bin('+', isQ(o.e) ? o.e.node : o.e, isQ(e) ? e.node : e)); o.e = asQ(s) ?? s; }
}
const rank = (n: N) => (n.t === 'num' ? -1 : n.t === 'var' ? 0 : n.t === 'con' ? 3 : n.t === 'bin' ? 1 : n.t === 'fn' && n.n === 'sqrt' ? 2 : 4);
export function build(st: Prod): N {
  if (st.c.zero) return num(0);
  const up: N[] = [], dn: N[] = [];
  for (const f of [...st.f].sort((a, b) => rank(a.b) - rank(b.b))) {
    if (!isQ(f.e)) { up.push(bin('^', f.b, f.e)); continue; }
    if (f.e.zero) continue;
    const a = new Q(Math.abs(f.e.n), f.e.d);
    (f.e.n > 0 ? up : dn).push(a.n === 1 && a.d === 1 ? f.b : bin('^', f.b, a.node));
  }
  const A = Math.abs(st.c.n);
  if (A !== 1 || !up.length) up.unshift(num(A));
  if (st.c.d !== 1) dn.unshift(num(st.c.d));
  const m = (l: N[]) => l.reduce((x, y) => bin('*', x, y));
  let r = m(up);
  if (dn.length) r = bin('/', r, m(dn));
  return st.c.n < 0 ? (r.t === 'num' ? num(-r.v) : neg(r)) : r;
}
function coef(n: N): [Q, N | null] {
  const q = asQ(n);
  if (q) return [q, null];
  const st: Prod = { c: new Q(1), f: [] };
  factors(n, new Q(1), st);
  return [st.c, build({ c: new Q(1), f: st.f })];
}
function simpMul(n: N): N { const st: Prod = { c: new Q(1), f: [] }; factors(n, new Q(1), st); return build(st); }
export function simp(n: N): N {
  const q = asQ(n);
  if (q) return q.node;
  switch (n.t) {
    case 'neg': return simpMul(bin('*', num(-1), simp(n.a)));
    case 'fn': {
      const args = n.args.map(simp), k = asQ(args[0]);
      if (n.n === 'ln' && args[0].t === 'con' && args[0].n === 'e') return num(1);
      if (n.n === 'ln' && k?.eq(new Q(1))) return num(0);
      if (n.n === 'sqrt' && k && k.n >= 0 && Number.isInteger(Math.sqrt(k.n)) && Number.isInteger(Math.sqrt(k.d))) return new Q(Math.sqrt(k.n), Math.sqrt(k.d)).node;
      if (n.n === 'sqrt' && k && k.d === 1 && k.n > 3) {
        let r = 1, m = k.n;
        for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; r *= i; }
        if (r > 1) return bin('*', num(r), fn('sqrt', num(m)));
      }
      if (n.n === 'exp') return k?.zero ? num(1) : bin('^', { t: 'con', n: 'e' }, args[0]);
      return { ...n, args };
    }
    case 'bin': {
      if (n.op !== '+' && n.op !== '-') return simpMul(bin(n.op, simp(n.a), simp(n.b)));
      const ts: { c: Q; r: N | null; k: string }[] = [];
      const walk = (m: N, s: number): void => {
        if (m.t === 'bin' && (m.op === '+' || m.op === '-')) { walk(m.a, s); walk(m.b, m.op === '-' ? -s : s); return; }
        if (m.t === 'neg') return walk(m.a, -s);
        const z = simp(m);
        if (z.t === 'bin' && (z.op === '+' || z.op === '-')) return walk(z, s);
        const [c, r] = coef(z);
        const cc = c.mul(new Q(s)), k = r ? tex(r) : '', o = ts.find((t) => t.k === k);
        if (o) o.c = o.c.add(cc); else ts.push({ c: cc, r, k });
      };
      walk(n, 1);
      let out: N | null = null;
      for (const t of ts) {
        if (t.c.zero) continue;
        const abs = new Q(Math.abs(t.c.n), t.c.d);
        const body = t.r ? (t.r.t === 'num' && t.r.v === 1 ? abs.node : simpMul(bin('*', abs.node, t.r))) : abs.node;
        if (!out) out = t.c.n < 0 ? (body.t === 'num' ? num(-body.v) : neg(body)) : body;
        else out = bin(t.c.n < 0 ? '-' : '+', out, body);
      }
      return out ?? num(0);
    }
  }
  return n;
}

// ---------- deriviranje ----------
export function raw(n: N): N {
  if (!hasX(n)) return num(0);
  switch (n.t) {
    case 'var': return num(1);
    case 'neg': return neg(raw(n.a));
    case 'bin': {
      const a = n.a, b = n.b;
      if (n.op === '+' || n.op === '-') return bin(n.op, raw(a), raw(b));
      if (n.op === '*') return !hasX(a) ? bin('*', a, raw(b)) : !hasX(b) ? bin('*', b, raw(a)) : bin('+', bin('*', raw(a), b), bin('*', a, raw(b)));
      if (n.op === '/') return !hasX(b) ? bin('/', raw(a), b) : bin('/', bin('-', bin('*', raw(a), b), bin('*', a, raw(b))), bin('^', b, num(2)));
      if (!hasX(b)) return bin('*', bin('*', b, bin('^', a, simp(bin('-', b, num(1))))), raw(a));
      if (!hasX(a)) return a.t === 'con' && a.n === 'e' ? bin('*', n, raw(b)) : bin('*', bin('*', n, fn('ln', a)), raw(b));
      return bin('*', n, raw(bin('*', b, fn('ln', a))));
    }
    case 'fn': {
      const u = n.args[0], du = raw(n.n === 'root' || n.n === 'log' ? n.args[1] : u);
      const c = (d: N) => bin('*', d, du);
      switch (n.n) {
        case 'sqrt': return bin('/', du, bin('*', num(2), n));
        case 'cbrt': return bin('/', du, bin('*', num(3), fn('cbrt', bin('^', u, num(2)))));
        case 'root': return bin('/', du, bin('*', u, fn('root', u, bin('^', n.args[1], num(ev(u) - 1)))));
        case 'ln': return bin('/', du, u);
        case 'lg': return bin('/', du, bin('*', u, fn('ln', num(10))));
        case 'log': return bin('/', du, bin('*', n.args[1], fn('ln', u)));
        case 'exp': return c(n);
        case 'sin': return c(fn('cos', u));
        case 'cos': return neg(c(fn('sin', u)));
        case 'tg': return bin('/', du, bin('^', fn('cos', u), num(2)));
        case 'ctg': return neg(bin('/', du, bin('^', fn('sin', u), num(2))));
        case 'arctg': return bin('/', du, bin('+', num(1), bin('^', u, num(2))));
        case 'arcsin': return bin('/', du, fn('sqrt', bin('-', num(1), bin('^', u, num(2)))));
        case 'arccos': return neg(bin('/', du, fn('sqrt', bin('-', num(1), bin('^', u, num(2))))));
        case 'abs': return bin('*', bin('/', u, n), du);
      }
    }
  }
  throw new Error('Ne znam derivirati: ' + tex(n));
}
export const diff = (e: N | string): N => simp(raw(P(e)));
export function subst(n: N, v: string, r: N): N {
  if (n.t === 'var') return n.n === v ? r : n;
  if (n.t === 'neg') return neg(subst(n.a, v, r));
  if (n.t === 'bin') return bin(n.op, subst(n.a, v, r), subst(n.b, v, r));
  if (n.t === 'fn' || n.t === 'app') return { ...n, args: n.args.map((a) => subst(a, v, r)) };
  return n;
}
