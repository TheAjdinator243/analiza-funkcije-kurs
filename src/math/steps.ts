/** Objašnjeno deriviranje: za svaki dio izraza kaže koje pravilo se primjenjuje i zašto. */
import { N, P, asQ, bin, diff, hasX, num, raw, simp, tex, par, X, fn } from './expr';
const d = (n: N) => (n.t === 'var' ? `(${n.n})'` : `\\left(${tex(n)}\\right)'`);
const isPow = (n: N) => n.t === 'bin' && n.op === '^' && n.a.t === 'var' && !hasX(n.b);
/** Izrazi čiji izvod slijedi direktno iz tablice. */
const triv = (n: N): boolean => !hasX(n) || n.t === 'var' || isPow(n) || (n.t === 'bin' && n.op === '*' && !hasX(n.a) && triv(n.b)) || (n.t === 'bin' && n.op === '^' && n.a.t === 'con' && n.b.t === 'var') || (n.t === 'fn' && n.args[n.args.length - 1].t === 'var');
const OUT: Record<string, [string, string]> = {
  sqrt: ["\\left(\\sqrt{u}\\right)'=\\frac{u'}{2\\sqrt{u}}", 'korijena'], cbrt: ["\\left(\\sqrt[3]{u}\\right)'=\\frac{u'}{3\\sqrt[3]{u^2}}", 'trećeg korijena'], root: ["\\left(\\sqrt[n]{u}\\right)'=\\frac{u'}{n\\sqrt[n]{u^{n-1}}}", 'n-tog korijena'],
  ln: ["(\\ln u)'=\\frac{u'}{u}", 'prirodnog logaritma'], lg: ["(\\lg u)'=\\frac{u'}{u\\ln 10}", 'dekadskog logaritma'], log: ["(\\log_a u)'=\\frac{u'}{u\\ln a}", 'logaritma'], exp: ["(e^u)'=e^u\\cdot u'", 'eksponencijalne funkcije'],
  sin: ["(\\sin u)'=\\cos u\\cdot u'", 'sinusa'], cos: ["(\\cos u)'=-\\sin u\\cdot u'", 'kosinusa'], tg: ["(\\operatorname{tg}u)'=\\frac{u'}{\\cos^2u}", 'tangensa'], ctg: ["(\\operatorname{ctg}u)'=-\\frac{u'}{\\sin^2u}", 'kotangensa'],
  arctg: ["(\\operatorname{arctg}u)'=\\frac{u'}{1+u^2}", 'arkus tangensa'], arcsin: ["(\\arcsin u)'=\\frac{u'}{\\sqrt{1-u^2}}", 'arkus sinusa'], arccos: ["(\\arccos u)'=-\\frac{u'}{\\sqrt{1-u^2}}", 'arkus kosinusa'], abs: ["|u|'=\\frac{u}{|u|}\\cdot u'", 'apsolutne vrijednosti'],
};
export function dsteps(e: N | string): string[] { const o: string[] = []; go(P(e), o); return o; }
function go(n: N, o: string[]): void {
  if (!hasX(n)) { o.push(`$${d(n)}=0$ – izvod konstante je nula, jer se konstanta ne mijenja.`); return; }
  if (n.t === 'var') { o.push("$(x)'=1$ – pravac $y=x$ ima nagib 1."); return; }
  if (n.t === 'neg') { o.push(`Minus je faktor $-1$ i ostaje ispred: $${d(n)}=-${d(n.a)}$.`); go(n.a, o); return; }
  if (n.t === 'bin') {
    const { a, b } = n;
    if (n.op === '+' || n.op === '-') {
      const ts: [N, string][] = [];
      const fl = (m: N, s: string): void => { if (m.t === 'bin' && (m.op === '+' || m.op === '-')) { fl(m.a, s); fl(m.b, m.op === '-' ? (s === '+' ? '-' : '+') : s); } else if (m.t === 'neg') fl(m.a, s === '+' ? '-' : '+'); else ts.push([m, s]); };
      fl(n, '+');
      o.push(`Izvod zbira (razlike) računamo član po član, a predznaci ostaju: $${d(n)}=${ts.map(([t, s], i) => (i || s === '-' ? s : '') + d(t)).join('')}$.`);
      ts.forEach(([t]) => go(t, o));
      o.push(`Sastavimo članove: $${ts.map(([t, s], i) => { const w = diff(t), D = tex(w); return (i || s === '-' ? s : '') + (D.startsWith('-') && (i || s === '-') || (s === '-' && w.t === 'bin' && '+-'.includes(w.op)) ? par(D) : D); }).join('')}$.`);
      return;
    }
    if (n.op === '*') {
      if (!hasX(a) || !hasX(b)) {
        const c = hasX(a) ? b : a, u = hasX(a) ? a : b;
        if (isPow(u) && asQ((u as any).b)) {
          const e = (u as any).b as N, k1 = tex(simp(bin('-', e, num(1))));
          o.push(`Član $${tex(n)}$: konstanta $${tex(c)}$ ostaje, a po pravilu potencije je $${d(u)}=${tex(e)}x^{${k1}}$. Zato je $${d(n)}=${tex(c)}\\cdot ${par(`${tex(e)}x^{${k1}}`)}=${tex(diff(n))}$.`);
        } else if (triv(u)) o.push(`Član $${tex(n)}$: konstanta $${tex(c)}$ ostaje ispred, $${d(u)}=${tex(diff(u))}$, pa je $${d(n)}=${tex(diff(n))}$.`);
        else { o.push(`Konstanta $${tex(c)}$ ostaje ispred izvoda: $${d(n)}=${tex(c)}\\cdot ${d(u)}$.`); go(u, o); }
        return;
      }
      o.push(`Imamo proizvod dvije funkcije. Označimo $u=${tex(a)}$ i $v=${tex(b)}$. Pravilo: $(uv)'=u'v+uv'$.`);
      sub(a, 'u', o);
      sub(b, 'v', o);
      o.push(`Uvrstimo u pravilo proizvoda: $$${d(n)}=${tex(bin('+', bin('*', diff(a), b), bin('*', a, diff(b))))}$$`);
      return;
    }
    if (n.op === '/') {
      if (!hasX(b)) { o.push(`Dijeljenje konstantom $${tex(b)}$ je množenje sa $\\frac{1}{${tex(b)}}$, pa deriviramo samo brojnik.`); go(a, o); o.push(`Dakle $${d(n)}=${tex(diff(n))}$.`); return; }
      o.push(`Imamo količnik. Označimo $u=${tex(a)}$ (brojnik) i $v=${tex(b)}$ (nazivnik). Pravilo: $\\left(\\frac uv\\right)'=\\frac{u'v-uv'}{v^2}$.`);
      sub(a, 'u', o);
      sub(b, 'v', o);
      o.push(`Uvrstimo u pravilo količnika (pazimo na minus i redoslijed): $$${d(n)}=${tex(bin('/', bin('-', bin('*', diff(a), b), bin('*', a, diff(b))), bin('^', b, num(2))))}$$`);
      return;
    }
    if (!hasX(b)) {
      const k1 = tex(simp(bin('-', b, num(1))));
      if (a.t === 'var') { o.push(`Pravilo potencije: eksponent spustimo ispred i umanjimo ga za 1. $${d(n)}=${tex(b)}\\cdot x^{${k1}}=${tex(diff(n))}$.`); return; }
      o.push(`Vanjska funkcija je $u^{${tex(b)}}$, a unutrašnja $u=${tex(a)}$. Lančano pravilo: $\\left(u^{${tex(b)}}\\right)'=${tex(b)}u^{${k1}}\\cdot u'$.`);
      sub(a, 'u', o);
      o.push(`Uvrstimo: $$${d(n)}=${tex(bin('*', bin('*', b, simp(bin('^', a, simp(bin('-', b, num(1)))))), diff(a)))}$$`);
      return;
    }
    if (!hasX(a)) {
      const isE = a.t === 'con';
      if (b.t === 'var') { o.push(isE ? "$(e^x)'=e^x$ – eksponencijalna funkcija s bazom $e$ jednaka je svom izvodu." : `$${d(n)}=${tex(n)}\\ln ${tex(a)}$ po pravilu $(a^x)'=a^x\\ln a$.`); return; }
      o.push(`Eksponencijalna funkcija s eksponentom $u=${tex(b)}$: $${isE ? "(e^u)'=e^u\\cdot u'" : "(a^u)'=a^u\\ln a\\cdot u'"}$.`);
      sub(b, 'u', o);
      o.push(`Uvrstimo: $$${d(n)}=${tex(n)}${isE ? '' : `\\cdot\\ln ${tex(a)}`}\\cdot ${par(tex(diff(b)))}$$`);
      return;
    }
    const w = bin('*', b, fn('ln', a));
    o.push(`I baza i eksponent zavise od $x$, pa pišemo $${tex(n)}=e^{${tex(w)}}$ i deriviramo eksponent $${tex(w)}$.`);
    go(w, o);
    o.push(`Zato je $$${d(n)}=${tex(bin('*', n, diff(w)))}$$`);
    return;
  }
  if (n.t === 'fn') {
    const u = n.args[n.args.length - 1], [rule, name] = OUT[n.n];
    if (u.t === 'var') { o.push(`Tablični izvod ${name}: $${d(n)}=${tex(diff(n))}$.`); return; }
    o.push(`Primjenjujemo pravilo za izvod ${name} s unutrašnjom funkcijom $u=${tex(u)}$: $${rule}$.`);
    sub(u, 'u', o);
    o.push(`Uvrstimo: $$${d(n)}=${tex(inserted(n))}$$`);
  }
}
/** Oblik odmah nakon uvrštavanja u tablično pravilo. */
function inserted(n: N): N {
  if (n.t !== 'fn') return diff(n);
  const u = n.args[n.args.length - 1], du = diff(u);
  const r = raw({ ...n, args: [...n.args.slice(0, -1), X] });
  const put = (m: N): N => (m.t === 'var' ? u : m.t === 'neg' ? { t: 'neg', a: put(m.a) } : m.t === 'bin' ? bin(m.op, put(m.a), put(m.b)) : m.t === 'fn' ? { ...m, args: m.args.map(put) } : m);
  if (r.t === 'bin' && r.op === '/') return bin('/', du, put(r.b));
  const s = simp(r);
  return s.t === 'neg' ? { t: 'neg', a: s.a.t === 'bin' && s.a.op === '/' ? bin('/', du, put(s.a.b)) : bin('*', put(s.a), du) } : bin('*', put(s), du);
}
function sub(n: N, name: string, o: string[]): void {
  if (triv(n)) { o.push(`$${name}'=${d(n)}=${tex(diff(n))}$.`); return; }
  const inner: string[] = [];
  go(n, inner);
  o.push(`Računamo $${name}'$ za $${name}=${tex(n)}$:`, ...inner.map((s) => '↳ ' + s), `Dakle $${name}'=${tex(diff(n))}$.`);
}
