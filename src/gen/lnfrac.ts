/**
 * Ispitni tip: potpuna analiza funkcije f(x) = ln(P(x)/Q(x)), P i Q polinomi.
 * Redoslijed koraka prati predavanja: 1° domen, 2° parnost, 3° nule i znak,
 * 4° asimptote, 5° monotonost i ekstremi, 6° konveksnost, 7° grafik.
 * Sav račun je tačan (racionalni koeficijenti) i dodatno se provjerava numerički.
 */
import { N, P as parseE, Q, asQ, at, diff, ev, gcd } from '../math/expr';
import { Poly, Pt, deg, factorNode, lcmD, lead, padd, pdiv, peval, pmul, pnode, ptex, rationalRoots, roots, trim } from '../math/poly';
import { Piece, mkSet, mkTable, mids, setTex, sortPts, tabStr, unionTex } from '../math/sets';
import { tex } from '../math/expr';
import { kvSteps, tex2 } from './kv';
import { D, Item, must, uniq } from './types';

const pd = (p: Poly): Poly => (p.length < 2 ? [new Q(0)] : trim(p.slice(1).map((c, i) => c.mul(new Q(i + 1)))));
const evp = (p: Poly) => (x: number) => p.reduceRight((s, c) => s * x + c.v, 0);
const pp = (t: string) => (/[+-]/.test(t.slice(1)) ? `(${t})` : t);
/** Faktor u proizvodu: zagrada i za negativan broj. */
const pf = (t: string) => (/[+-]/.test(t.slice(1)) || t.startsWith('-') ? `(${t})` : t);
const neg1 = (p: Poly) => p.map((c) => c.mul(new Q(-1)));
const eqP = (a: Poly, b: Poly) => { const d = trim(padd(a, b, -1)); return d.length === 1 && d[0].zero; };
const fmt = (v: number) => (Math.round(v * 1000) / 1000).toString().replace('.', '{,}').replace(/^-/, '-');
const list = (p: Piece[]) => (p.length ? p.map((k) => unionTex([k])).join('\\ \\text{ i }\\ ') : '\\text{nigdje}');
/** ln racionalnog broja q>0, u najljepšem obliku. */
export function lnQ(q: Q): string {
  must(q.n > 0, 'ln negativnog broja');
  if (q.n === 1 && q.d === 1) return '0';
  if (q.d === 1) return `\\ln ${q.n}`;
  if (q.n === 1) return `-\\ln ${q.d}`;
  return `\\ln\\frac{${q.n}}{${q.d}}`;
}
/** Tekst o nulama polinoma (brojnik, nazivnik…). */
function zeroLines(gen: string, p: Poly, shown?: string): string[] {
  const t = shown ?? ptex(p), nom = gen === 'brojnika' ? 'Brojnik' : 'Nazivnik';
  if (deg(p) < 1) return [`${nom} $${t}$ je konstanta – nema nula.`];
  if (deg(p) === 1) {
    const r = p[0].mul(new Q(-1)).div(p[1]);
    const mid = p[0].zero || p[1].eq(new Q(1)) ? '' : `\\ \\Rightarrow\\ ${ptex([new Q(0), p[1]])}=${p[0].mul(new Q(-1)).tex}`;
    return [`Nula ${gen}: $${t}=0${mid}\\ \\Rightarrow\\ x=${r.tex}$.`];
  }
  if (deg(p) === 2 && !p[1].zero && !p[0].zero) return [`Nule ${gen} $${t}$ (kvadratna jednačina):`, ...kvSteps(p).map((s) => '↳ ' + s)];
  const rs = roots(p)!;
  if (!rs.length) return [`${nom} $${t}$ nema realnih nula (za svako $x$ je ${lead(p).n > 0 ? 'pozitivan' : 'negativan'}), pa ne mijenja znak.`];
  const ft = tex(factorNode(p));
  return [`Nule ${gen}: $${t}${ft !== t ? '=' + ft : ''}=0$ daje $x\\in\\left\\{${rs.map((r) => r.tex).join(';\\ ')}\\right\\}$.`];
}

/** Redovi tabele za svaki faktor polinoma posebno: konstanta, linearni faktori, ostatak (kao u bilježnici). */
function factorRows(p: Poly): { l: string; f: (x: number) => number }[] {
  let a = trim(p);
  const lins: [Poly, number][] = [];
  rationalRoots(p).sort((m, n) => m.r.v - n.r.v).forEach(({ r, m }) => {
    const d: Poly = r.d === 1 ? [r.mul(new Q(-1)), new Q(1)] : [new Q(-r.n), new Q(r.d)];
    for (let i = 0; i < m; i++) a = pdiv(a, d)[0];
    lins.push([d, m]);
  });
  let c = a[0], rest: Poly | null = null;
  if (deg(a) > 0) {
    const l = lcmD(a), g = a.reduce((x, k) => gcd(x, k.n * (l / k.d)), 0);
    c = new Q(lead(a).n < 0 ? -g : g, l);
    rest = a.map((k) => k.div(c));
  }
  const rows: { l: string; f: (x: number) => number }[] = [];
  if (!c.eq(new Q(1))) rows.push({ l: c.tex, f: () => c.v });
  lins.forEach(([d, m]) => rows.push({ l: m === 1 ? ptex(d) : `(${ptex(d)})^{${m}}`, f: (x) => evp(d)(x) ** m }));
  if (rest) rows.push({ l: ptex(rest), f: evp(rest) });
  return rows;
}
/** Lijep broj unutar intervala (lo, hi) – za probnu vrijednost u tabeli. */
function niceIn(lo: number | null, hi: number | null): Q {
  if (lo === null && hi === null) return new Q(0);
  if (lo === null) return new Q(Math.floor(hi! - 1e-9) - (Number.isInteger(hi!) ? 0 : 0) - (hi! - Math.floor(hi! - 1e-9) < 0.5 ? 1 : 0));
  if (hi === null) return new Q(Math.floor(lo + 1e-9) + 1);
  if (lo < 0 && hi > 0) return new Q(0);
  for (const den of [1, 2, 4, 10]) {
    const a = Math.floor(lo * den + 1e-9) + 1, b = Math.ceil(hi * den - 1e-9) - 1, m = ((lo + hi) / 2) * den;
    if (a <= b) return new Q(Math.min(b, Math.max(a, Math.round(m))), den);
  }
  return new Q(Math.round(((lo + hi) / 2) * 100), 100);
}
type ProbeRow = { name: string; p: Poly };
/** Za svaki interval: probna vrijednost, vrijednosti izraza i zaključak – da se vidi odakle dolaze znakovi u tabeli. */
function probes(points: Pt[], rows: ProbeRow[], verdict: (signs: number[]) => string, inD?: (x: number) => boolean): string[] {
  const ps = sortPts(points), out: string[] = [];
  for (let i = 0; i <= ps.length; i++) {
    const t = niceIn(ps[i - 1]?.v ?? null, ps[i]?.v ?? null);
    if (inD && !inD(t.v)) continue;
    const vals = rows.map((r) => peval(r.p, t)), signs = vals.map((v) => Math.sign(v.v));
    const iv = `${ps[i - 1] ? ps[i - 1].tex : '-\\infty'},\\ ${ps[i] ? ps[i].tex : '+\\infty'}`;
    out.push(`↳ Interval $\\left(${iv}\\right)$, probna vrijednost $x=${t.tex}$: ${rows.map((r, k) => `$${r.name}=${vals[k].tex}$ $(${signs[k] > 0 ? '+' : '-'})$`).join(', ')} $\\Rightarrow$ ${verdict(signs)}`);
  }
  return out;
}
/** „raste na (a,b)“ ili „raste: nigdje“ */
const na = (w: string, p: Piece[]) => (p.length ? `${w} na $${list(p)}$` : `${w}: nigdje`);
const prod = (s: number[]) => s.reduce((a, b) => a * b, 1);

export type LnData = ReturnType<typeof build>;
const cache = new Map<string, LnData>();
export function lnData(Ps: string, Qs: string): LnData {
  const k = Ps + '|' + Qs;
  if (!cache.has(k)) cache.set(k, build(Ps, Qs));
  return cache.get(k)!;
}

function build(Ps: string, Qs: string) {
  const P = trim(toPolyStrict(Ps)), Qp = trim(toPolyStrict(Qs));
  const fS = `ln((${Ps})/(${Qs}))`, f = parseE(fS), F = (x: number) => at(f, x);
  const Pt_ = tex(Ps), Qt = tex(Qs), gT = `\\frac{${Pt_}}{${Qt}}`, fT = `\\ln${gT}`;
  const Pf = evp(P), Qf = evp(Qp);
  const inD = (x: number) => Math.abs(Qf(x)) > 1e-9 && Math.abs(Pf(x)) > 1e-9 && Pf(x) * Qf(x) > 0;
  const rP = roots(P), rQ = roots(Qp);
  must(rP && rQ, 'nule brojnika/nazivnika ' + fS);
  must(rP.every((a) => !rQ.some((b) => Math.abs(a.v - b.v) < 1e-9)), 'brojnik i nazivnik imaju zajedničku nulu');
  const bnd = sortPts([...rP, ...rQ]);
  const dom = mkSet(bnd, inD);
  must(dom.length, 'prazan domen');
  for (let x = -15.013; x < 15; x += 0.0731) must(inD(x) === isFinite(F(x)), `domen ${fS} u ${x}`);
  const DT = setTex(dom), qx = (x: Q) => peval(P, x).div(peval(Qp, x));
  /** f(x0) tačno (racionalno x0) ili približno. */
  const fval = (p: Pt) => { const q = asQ(p.e); if (q) { const t = lnQ(qx(q)); return { tex: t, rel: '=', v: F(p.v) }; } return { tex: fmt(F(p.v)), rel: '\\approx', v: F(p.v) }; };

  // ---------- 1° domen ----------
  const s1 = [
    '## 1° Definiciono područje (domen)',
    `Funkcija je **složena**: $f(x)=\\ln g(x)$, gdje je unutrašnja funkcija razlomak $g(x)=${gT}$.`,
    'Logaritam je definisan samo za **strogo pozitivan** argument, jer je $\\ln u=y$ isto što i $e^y=u$, a $e^y$ je uvijek pozitivno (nikad nula ni negativno). Zato postavljamo uslov:',
    `$$${gT}>0$$`,
    'Razlomak je pozitivan tačno kada brojnik i nazivnik imaju **isti znak** (oba $+$ ili oba $-$). Znak se može promijeniti samo u nulama brojnika i nazivnika, pa njih prvo tražimo.',
    ...zeroLines('brojnika', P, Pt_),
    ...zeroLines('nazivnika', Qp, Qt),
    'Nule unosimo u tabelu i u svakom intervalu uvrstimo po jednu probnu vrijednost. Treći red je znak razlomka: isti znakovi daju $+$, različiti $-$.',
    'Kako dobijamo znakove: iz svakog intervala uzmemo jedan broj i uvrstimo ga u brojnik i nazivnik:',
    ...probes(bnd, [{ name: 'P', p: P }, { name: 'Q', p: Qp }], (s) => (prod(s) > 0 ? 'isti znakovi, razlomak je $+$' : 'različiti znakovi, razlomak je $-$')),
    `(Ovdje je $P=${Pt_}$ brojnik, a $Q=${Qt}$ nazivnik.) Isto zapisano u tabeli – u kolonama tačaka upisujemo $0$ (nula brojnika) ili $\\|$ (nula nazivnika, razlomak ne postoji):`,
    tabStr(mkTable(bnd, [{ l: Pt_, f: Pf }, { l: Qt, f: Qf }, { l: 'g(x)', f: (x) => Pf(x) / Qf(x) }])),
    'Uzimamo intervale u kojima je razlomak **pozitivan** ($+$). Svi krajevi su **otvoreni**: u nuli nazivnika razlomak ne postoji (dijeljenje nulom), a u nuli brojnika je $g=0$, a $\\ln0$ ne postoji.',
    `$$D_f=${DT}$$`,
  ];

  // ---------- 2° parnost ----------
  const s2 = ['## 2° Parnost, neparnost, periodičnost', 'Prvo provjerimo je li domen simetričan u odnosu na koordinatni početak: uz svako $x$ iz domena mora i $-x$ biti u domenu.'];
  let parity: 'parna' | 'neparna' | 'ni parna ni neparna' = 'ni parna ni neparna';
  const sym = [...Array(400)].every((_, i) => { const x = 0.0137 + i * 0.0613; return inD(x) === inD(-x); });
  if (!sym) {
    const a = [...Array(40)].map((_, i) => (i + 1) / 2).find((k) => inD(k) !== inD(-k))!;
    const yes = (x: number) => (inD(x) ? 'pripada' : 'ne pripada');
    s2.push(`Domen **nije simetričan**: npr. $x=${fmt(a)}$ ${yes(a)} domenu, a $x=${fmt(-a)}$ ${yes(-a)}. Zato $f(-x)$ ne postoji za svako $x$ iz domena, pa funkcija **nije ni parna ni neparna**. Ovo je i najčešći slučaj na ispitu – dovoljno je pokazati da domen nije simetričan.`);
  } else {
    const Pm = P.map((c, i) => (i % 2 ? c.mul(new Q(-1)) : c)), Qm = Qp.map((c, i) => (i % 2 ? c.mul(new Q(-1)) : c));
    const sub = (s: string) => tex(parseE(s.replace(/x/g, '(-x)')));
    s2.push('Domen je simetričan, pa računamo $f(-x)$: svako $x$ zamijenimo sa $(-x)$.', `$$f(-x)=\\ln\\frac{${sub(Ps)}}{${sub(Qs)}}=\\ln\\frac{${ptex(Pm)}}{${ptex(Qm)}}$$`);
    let A = Pm, B = Qm;
    if (lead(A).n < 0 && lead(B).n < 0) { A = neg1(A); B = neg1(B); s2.push(`I u brojniku i u nazivniku izvučemo $-1$ i skratimo ($\\frac{-a}{-b}=\\frac ab$): $$f(-x)=\\ln\\frac{${ptex(A)}}{${ptex(B)}}$$`); }
    if (eqP(pmul(A, Qp), pmul(P, B))) {
      parity = 'parna';
      s2.push(`Dobili smo **isti** razlomak kao u $f(x)$, dakle $f(-x)=f(x)$ za svako $x\\in D_f$. Funkcija je **parna**: graf je simetričan u odnosu na $y$-osu. Korist: dovoljno je ispitati $x\\ge0$, a lijevu stranu dobijemo ogledanjem.`);
    } else if (eqP(pmul(A, P), pmul(B, Qp))) {
      parity = 'neparna';
      s2.push(`Dobili smo **okrenut** razlomak: $${ptex(A) === Qt && ptex(B) === Pt_ ? '' : `\\frac{${ptex(A)}}{${ptex(B)}}=`}\\frac{${Qt}}{${Pt_}}=\\left(${gT}\\right)^{-1}$. Koristimo pravilo $\\ln u^{-1}=-\\ln u$ (eksponent izlazi ispred logaritma):`, `$$f(-x)=\\ln\\left(${gT}\\right)^{-1}=-\\ln${gT}=-f(x)$$`, 'Funkcija je **neparna**: graf je simetričan u odnosu na koordinatni početak. Ako je $(a,b)$ na grafu, onda je i $(-a,-b)$.');
    } else {
      const a = [1, 2, 3, 4, 5, 6, 0.5, 1.5, 2.5].find((k) => inD(k) && inD(-k) && Math.abs(F(k) - F(-k)) > 1e-6 && Math.abs(F(k) + F(-k)) > 1e-6)!;
      const qa = new Q(Math.round(a * 2), 2);
      s2.push(`Dobijeni razlomak nije ni $g(x)$ ni $\\frac{1}{g(x)}$. Potvrda brojevima: $f(${qa.tex})=${lnQ(qx(qa))}$, a $f(${qa.mul(new Q(-1)).tex})=${lnQ(qx(qa.mul(new Q(-1))))}$ – to nije ni $f(${qa.tex})$ ni $-f(${qa.tex})$. Funkcija **nije ni parna ni neparna**.`);
    }
  }
  s2.push('Funkcija **nije periodična**: argument logaritma je racionalna funkcija (nema sinusa ni kosinusa), pa se vrijednosti ne ponavljaju.');

  // ---------- 3° nule i znak ----------
  const D1 = trim(padd(P, Qp, -1)), z = (deg(D1) < 1 ? [] : roots(D1)!).filter((p) => inD(p.v)), zOut = (deg(D1) < 1 ? [] : roots(D1)!).filter((p) => !inD(p.v));
  z.forEach((p) => must(Math.abs(F(p.v)) < 1e-9, 'nula'));
  const s3 = ['## 3° Nule i znak funkcije',
    `**Nule.** Rješavamo $f(x)=0$, tj. $${fT}=0$. Logaritam je nula samo kada mu je argument $1$ (jer je $e^0=1$):`,
    `$$${gT}=1$$`,
    `Jedinicu prebacimo lijevo i svedemo na zajednički nazivnik $${Qt}$:`,
    `$$${gT}-1=0\\ \\Rightarrow\\ \\frac{${Pt_}-${pp(Qt)}}{${Qt}}=0\\ \\Rightarrow\\ \\frac{${ptex(D1)}}{${Qt}}=0$$`,
    'Razlomak je nula kada je **brojnik** nula (nazivnik nije nula u domenu):',
    ...(deg(D1) < 1 ? [`Brojnik $${ptex(D1)}$ je konstanta različita od nule, pa jednačina nema rješenja: funkcija **nema nula** (graf ne siječe $x$-osu).`] : zeroLines('brojnika', D1)),
    ...zOut.map((p) => `$x=${p.tex}$ **ne pripada** domenu, pa nije nula funkcije.`),
    ...z.map((p) => `$x=${p.tex}\\in D_f$ ✓ – nula funkcije, tačka $(${p.tex},\\ 0)$ na $x$-osi.`),
    inD(0) ? `**Presjek s $y$-osom:** $f(0)=\\ln\\frac{${peval(P, new Q(0)).tex}}{${peval(Qp, new Q(0)).tex}}=${lnQ(qx(new Q(0)))}$, tačka $\\left(0,\\ ${lnQ(qx(new Q(0)))}\\right)$.` : '**Presjek s $y$-osom:** $x=0$ ne pripada domenu, pa graf ne siječe $y$-osu.',
    `**Znak.** $\\ln u>0$ kada je $u>1$, a $\\ln u<0$ kada je $0<u<1$. Zato: $$f(x)>0\\iff ${gT}>1\\iff\\frac{${ptex(D1)}}{${Qt}}>0$$`,
    'Tabela znaka (šrafirano = izvan domena, tamo funkcija ne postoji):',
  ];
  const zAll = deg(D1) < 1 ? [] : roots(D1)!, zp = sortPts([...zAll, ...bnd]);
  const fIn = (x: number) => (inD(x) ? F(x) : NaN);
  s3.push('Probne vrijednosti (samo intervali koji su u domenu):', ...probes(zp, [{ name: 'P-Q', p: D1 }, { name: 'Q', p: Qp }], (s) => (prod(s) > 0 ? 'razlomak $\\frac{P-Q}{Q}>0$, pa je $f(x)>0$' : 'razlomak $\\frac{P-Q}{Q}<0$, pa je $f(x)<0$'), inD));
  s3.push(tabStr(mkTable(zp, [...(deg(D1) < 1 ? [] : [{ l: ptex(D1), f: evp(D1) }]), { l: Qt, f: Qf }, { l: 'f(x)', f: fIn }])));
  const pos = mkSet(zp, (x) => inD(x) && F(x) > 1e-12), negS = mkSet(zp, (x) => inD(x) && F(x) < -1e-12);
  s3.push(`$f(x)>0$ za $x\\in ${unionTex(pos)}$; $\\ f(x)<0$ za $x\\in ${unionTex(negS)}$.`);
  for (let x = -14.97; x < 15; x += 0.0119) { const a = fIn(x), b = fIn(x + 0.0119); if (isFinite(a) && isFinite(b) && a * b < 0) must(zp.some((p) => p.v > x - 1e-9 && p.v < x + 0.012), 'znak ' + fS); }

  // ---------- 4° asimptote ----------
  const s4 = ['## 4° Asimptotsko ponašanje funkcije', 'Posmatramo šta se dešava na **krajevima domena**: u tačkama gdje domen prestaje i (ako domen ide do beskonačnosti) za $x\\to\\pm\\infty$.'];
  const va: number[] = [], vaT: string[] = [];
  dom.forEach((pc) => {
    ([[pc.lo, '+'], [pc.hi, '-']] as [Pt | null, string][]).forEach(([b, s]) => {
      if (!b) return;
      const xs = b.v + (s === '+' ? 1e-7 : -1e-7), side = s === '+' ? 'zdesna (kroz veće vrijednosti, jer je domen desno od tačke)' : 'slijeva (kroz manje vrijednosti, jer je domen lijevo od tačke)';
      const isQ = rQ.some((r) => Math.abs(r.v - b.v) < 1e-9), q = asQ(b.e);
      const pv = q ? peval(P, q).tex : fmt(Pf(b.v)), qv = q ? peval(Qp, q).tex : fmt(Qf(b.v));
      const sgn = (v: number) => (v > 0 ? '+' : '-');
      if (isQ) {
        must(F(xs) > 10, 'VA +oo');
        s4.push(`$x\\to ${b.tex}^{${s}}$, prilazimo ${side}: brojnik $\\to ${pv}$, nazivnik $\\to 0^{${sgn(Qf(xs))}}$. Broj podijeljen sve manjim brojem raste bez granice, a razlomak je u domenu pozitivan: $g(x)\\to+\\infty$. Kako $\\ln u\\to+\\infty$ za $u\\to+\\infty$: $$\\lim_{x\\to ${b.tex}^{${s}}}${fT}=+\\infty$$ Prava $x=${b.tex}$ je **vertikalna asimptota**.`);
      } else {
        must(F(xs) < -10, 'VA -oo');
        s4.push(`$x\\to ${b.tex}^{${s}}$, prilazimo ${side}: brojnik $\\to 0^{${sgn(Pf(xs))}}$, nazivnik $\\to ${qv}$, pa razlomak $g(x)\\to0^+$ (pozitivan, jer smo u domenu). Kako $\\ln u\\to-\\infty$ za $u\\to0^+$: $$\\lim_{x\\to ${b.tex}^{${s}}}${fT}=-\\infty$$ Prava $x=${b.tex}$ je **vertikalna asimptota**.`);
      }
      if (!va.some((v) => Math.abs(v - b.v) < 1e-9)) { va.push(b.v); vaT.push(`x=${b.tex}`); }
    });
  });
  const dirs = [...(!dom[0].lo ? ['-'] : []), ...(!dom[dom.length - 1].hi ? ['+'] : [])];
  const ha: number[] = [];
  let haT = '';
  if (!dirs.length) s4.push('Domen je ograničen interval, pa $x$ ne može težiti $\\pm\\infty$: **nema horizontalnih ni kosih asimptota**.');
  else {
    const m = deg(P), n = deg(Qp), dT = dirs.map((d) => `${d}\\infty`).join('\\text{ i }x\\to ');
    if (m === n) {
      const L = lead(P).div(lead(Qp)), y = lnQ(L);
      dirs.forEach((d) => must(Math.abs(F(d === '+' ? 1e6 : -1e6) - Math.log(L.v)) < 1e-3, 'HA'));
      s4.push(`$x\\to ${dT}$: brojnik i nazivnik su istog stepena (${m}). Podijelimo ih sa $x${m > 1 ? `^${m}` : ''}$: svi članovi osim vodećih teže nuli, pa $g(x)\\to\\frac{${lead(P).tex}}{${lead(Qp).tex}}=${L.tex}$. Logaritam je neprekidan, pa limes „ulazi“ u logaritam: $$\\lim f(x)=\\ln${pp(L.tex)}${y === '0' ? '=0' : y.startsWith('-') || y !== `\\ln ${L.tex}` ? '=' + y : ''}$$ Prava $y=${y}$ je **horizontalna asimptota**${dirs.length === 2 ? ' (na obje strane)' : dirs[0] === '+' ? ' (desno)' : ' (lijevo)'}. Zbog nje kose asimptote nema.`);
      ha.push(Math.log(L.v)); haT = `y=${y}`;
    } else {
      const up = m > n;
      dirs.forEach((d) => { const v = F(d === '+' ? 1e8 : -1e8); must(up ? v > 10 : v < -10, 'lim inf'); });
      s4.push(`$x\\to ${dT}$: stepen brojnika (${m}) je ${up ? 'veći' : 'manji'} od stepena nazivnika (${n}), pa razlomak $g(x)\\to${up ? '+\\infty' : '0^+'}$ i $f(x)\\to${up ? '+\\infty' : '-\\infty'}$. Limes nije konačan – **nema horizontalne asimptote**.`,
        `Kosa asimptota $y=kx+n$: $k=\\lim\\frac{f(x)}{x}$. Logaritam raste sporije od svakog stepena (L'Hôpital: $\\lim\\frac{f(x)}{x}=\\lim\\frac{f'(x)}{1}=0$), pa je $k=0$, a $n=\\lim f(x)$ je beskonačan – **nema ni kose asimptote**.`);
    }
  }
  const asList = [...vaT, ...(haT ? [haT] : [])];
  s4.push(`**Asimptote:** ${asList.length ? `$${asList.join(',\\ ')}$` : 'nema ih'}.`);

  // ---------- 5° prvi izvod ----------
  const Pd = pd(P), Qd = pd(Qp), A1 = pmul(Pd, Qp), A2 = pmul(P, Qd), Nn = trim(padd(A1, A2, -1));
  must(!(Nn.length === 1 && Nn[0].zero), 'konstantna funkcija');
  let num_ = Nn, den = pmul(P, Qp);
  const cancelled: string[] = [];
  for (const r of roots(Nn) ?? []) {
    const q = asQ(r.e);
    while (q && peval(num_, q).zero && peval(den, q).zero) { const lin: Poly = [q.mul(new Q(-1)), new Q(1)]; num_ = pdiv(num_, lin)[0]; den = pdiv(den, lin)[0]; cancelled.push(ptex(lin)); }
  }
  const fpS = `(${tex2(pnode(num_))})/(${tex2(pnode(den))})`, fp = parseE(fpS), d1 = diff(f);
  for (let x = -9.31; x < 9.3; x += 0.37) if (inD(x)) must(Math.abs(ev(fp, { x }) - ev(d1, { x })) < 1e-7 * (1 + Math.abs(ev(fp, { x }))), "f' " + fS);
  const fpT = cancelled.length ? `\\frac{${tex(factorNode(num_))}}{${tex(factorNode(den))}}` : `\\frac{${tex(factorNode(Nn))}}{${pp(Pt_)}${pp(Qt)}}`;
  const sq = (t: string) => `${pp(t)}^2`;
  const s5a = ['## 5° Monotonost funkcije. Ekstremi',
    "Trebaju nam $f'(x)$, njegove nule i njegov znak. Funkcija je složena, pa koristimo **lančano pravilo za logaritam**: $$\\left(\\ln g(x)\\right)'=\\frac{1}{g(x)}\\cdot g'(x)$$ Izvod vanjske funkcije $\\ln u$ je $\\frac1u$, a to još množimo izvodom unutrašnje $g'(x)$.",
    `**Izvod unutrašnje funkcije** $g(x)=${gT}$ po pravilu količnika $\\left(\\frac uv\\right)'=\\frac{u'v-uv'}{v^2}$, uz $u=${Pt_}$, $u'=${ptex(Pd)}$, $v=${Qt}$, $v'=${ptex(Qd)}$:`,
    `$$g'(x)=\\frac{${pf(ptex(Pd))}\\cdot ${pf(Qt)}-${pf(Pt_)}\\cdot ${pf(ptex(Qd))}}{${sq(Qt)}}$$`,
    `Sredimo brojnik: prvi proizvod je $${ptex(A1)}$, drugi $${ptex(A2)}$. Minus ispred drugog proizvoda mijenja predznak **svakom** njegovom članu: $$${ptex(A1)}-${pp(ptex(A2))}=${ptex(Nn)}$$`,
    `Dakle $g'(x)=\\frac{${ptex(Nn)}}{${sq(Qt)}}$.`,
    `**Uvrstimo u lančano pravilo.** $\\frac{1}{g(x)}$ je okrenut razlomak: $\\frac{1}{g(x)}=\\frac{${Qt}}{${Pt_}}$. $$f'(x)=\\frac{${Qt}}{${Pt_}}\\cdot\\frac{${ptex(Nn)}}{${sq(Qt)}}$$`,
    `Jedan faktor $${pp(Qt)}$ iz brojnika skratimo s jednim iz kvadrata u nazivniku (u domenu nije nula): $$f'(x)=\\frac{${ptex(Nn)}}{${pp(Pt_)}${pp(Qt)}}${tex(factorNode(Nn)) !== ptex(Nn) && !cancelled.length ? `=\\frac{${tex(factorNode(Nn))}}{${pp(Pt_)}${pp(Qt)}}` : ''}$$`,
    ...(cancelled.length ? [`Brojnik i nazivnik imaju zajednički faktor $${cancelled.map(pp).join('\\cdot')}$; skratimo ga (on je u domenu različit od nule): $$f'(x)=${fpT}$$`] : ['**Korisno zapažanje:** u domenu je $\\frac PQ>0$, a to znači da brojnik i nazivnik od $g$ imaju isti znak, pa je njihov proizvod u nazivniku od $f\'$ **pozitivan**. Zato znak od $f\'$ u domenu zavisi samo od brojnika.']),
  ];
  const nr = deg(num_) < 1 ? [] : roots(num_)!;
  const crit = nr.filter((p) => inD(p.v));
  const s5 = [...s5a,
    `**Stacionarne tačke:** $f'(x)=0$ kada je brojnik nula.`,
    ...(deg(num_) < 1 ? [`Brojnik $${ptex(num_)}$ je konstanta, nikad nije nula: **nema stacionarnih tačaka**, pa ni ekstrema. Na svakom intervalu domena izvod ima stalan znak – funkcija je tamo ili samo rastuća ili samo opadajuća (vidi tabelu).`] : zeroLines('brojnika', num_)),
    ...nr.filter((p) => !inD(p.v)).map((p) => `$x=${p.tex}$ ne pripada domenu – odbacujemo je.`),
    'Tabela znaka prvog izvoda (tačke podjele: stacionarne tačke i krajevi domena):',
  ];
  const fpIn = (x: number) => (inD(x) ? ev(fp, { x }) : NaN), mp = sortPts([...nr, ...bnd]);
  s5.push('Probne vrijednosti u intervalima domena (brojnik i nazivnik izvoda):', ...probes(mp, [{ name: '\\text{brojnik}', p: num_ }, { name: '\\text{nazivnik}', p: den }], (s) => (prod(s) > 0 ? "$f'>0$, funkcija **raste** $\\nearrow$" : "$f'<0$, funkcija **opada** $\\searrow$"), inD));
  s5.push('U tabelu svaki faktor brojnika i nazivnika ide u **svoj red**; red $f\'$ je proizvod (količnik) znakova iznad njega, a posljednji red su strelice:');
  s5.push(tabStr(mkTable(mp, [...factorRows(num_), ...(cancelled.length ? factorRows(den) : [{ l: Pt_, f: Pf }, { l: Qt, f: Qf }]), { l: "f'(x)", f: fpIn }, { l: 'f(x)', f: fpIn, k: 'arrow' }])));
  const up = mkSet(mp, (x) => inD(x) && fpIn(x) > 0 && !crit.some((c) => Math.abs(c.v - x) < 1e-9)), dn = mkSet(mp, (x) => inD(x) && fpIn(x) < 0 && !crit.some((c) => Math.abs(c.v - x) < 1e-9));
  s5.push(`${na('$f$ **raste** ($\\nearrow$)', up)}. $\\quad$ ${na('$f$ **opada** ($\\searrow$)', dn)}.`, 'Pazi: intervale ne spajamo preko tačke koja nije u domenu – monotonost važi na svakom intervalu posebno.');
  const ms = mids(mp), ext: { p: Pt; k: 'max' | 'min'; y: ReturnType<typeof fval> }[] = [];
  mp.forEach((p, i) => {
    if (!crit.some((c) => c === p)) return;
    const l = fpIn(ms[i]), r = fpIn(ms[i + 1]);
    if (l > 0 && r < 0) ext.push({ p, k: 'max', y: fval(p) }); else if (l < 0 && r > 0) ext.push({ p, k: 'min', y: fval(p) });
    else s5.push(`U $x=${p.tex}$ izvod ne mijenja znak – tu nema ekstrema.`);
  });
  ext.forEach((e) => s5.push(`U $x=${e.p.tex}$ izvod mijenja znak iz $${e.k === 'max' ? '+' : '-'}$ u $${e.k === 'max' ? '-' : '+'}$: **lokalni ${e.k === 'max' ? 'maksimum' : 'minimum'}**. Vrijednost: $f(${e.p.tex})${e.y.rel}${e.y.tex}$, tačka $\\left(${e.p.tex},\\ ${e.y.tex}\\right)$.`));
  if (!ext.length && crit.length === 0 && deg(num_) >= 1) s5.push('Nijedna stacionarna tačka nije u domenu, pa funkcija **nema ekstrema**.');
  const extT = ext.length ? ext.map((e) => `lokalni ${e.k === 'max' ? 'maksimum' : 'minimum'} $\\left(${e.p.tex},\\ ${e.y.tex}\\right)$`).join('; ') : 'nema ekstrema';

  // ---------- 6° konveksnost ----------
  const denSq = cancelled.length ? `\\left(${tex(factorNode(den))}\\right)^2` : `${sq(Pt_)}${sq(Qt)}`;
  const Nd = pd(num_), Dd = pd(den), B1 = pmul(Nd, den), B2 = pmul(num_, Dd), M = trim(padd(B1, B2, -1));
  const fppS = `(${tex2(pnode(M))})/((${tex2(pnode(den))})^2)`, fpp = parseE(fppS), d2 = diff(d1);
  for (let x = -9.31; x < 9.3; x += 0.37) if (inD(x)) { const a = ev(fpp, { x }), b = ev(d2, { x }); must(Math.abs(a - b) < 1e-6 * (1 + Math.abs(a)), "f'' " + fS); }
  const Mr = deg(M) < 1 ? [] : roots(M);
  must(Mr, "nule od f'' " + fS);
  const s6 = ['## 6° Konveksnost funkcije',
    `Trebaju nam $f''(x)$, njegove nule i znak. Polazimo od sređenog prvog izvoda; nazivnik izmnožimo: $f'(x)=\\frac{${ptex(num_)}}{${ptex(den)}}$.`,
    `Pravilo količnika s $u=${ptex(num_)}$, $u'=${ptex(Nd)}$, $v=${ptex(den)}$, $v'=${ptex(Dd)}$:`,
    `$$f''(x)=\\frac{${pf(ptex(Nd))}\\cdot ${pf(ptex(den))}-${pf(ptex(num_))}\\cdot ${pf(ptex(Dd))}}{${sq(ptex(den))}}$$`,
    `Sredimo brojnik: $${ptex(B1)}-${pp(ptex(B2))}=${ptex(M)}${tex(factorNode(M)) !== ptex(M) ? '=' + tex(factorNode(M)) : ''}$.`,
    `Nazivnik zapišemo preko faktora: $${sq(ptex(den))}=${denSq}$, pa je $$f''(x)=\\frac{${tex(factorNode(M))}}{${denSq}}$$`,
    'Nazivnik je **kvadrat**, dakle pozitivan u cijelom domenu. Znak od $f\'\'$ zato zavisi samo od brojnika.',
    ...(deg(M) < 1 ? [`Brojnik je konstanta $${ptex(M)}$ – $f''$ nikad nije nula.`] : zeroLines('brojnika', M)),
    ...Mr.filter((p) => !inD(p.v)).map((p) => `$x=${p.tex}$ ne pripada domenu – odbacujemo je.`),
  ];
  const fppIn = (x: number) => (inD(x) ? ev(fpp, { x }) : NaN), kp = sortPts([...Mr, ...bnd]);
  s6.push('Probne vrijednosti u intervalima domena (brojnik drugog izvoda; nazivnik je kvadrat, uvijek $+$):', ...probes(kp, [{ name: '\\text{brojnik}', p: M }], (s) => (s[0] > 0 ? "$f''>0$, **konveksna** $\\cup$" : "$f''<0$, **konkavna** $\\cap$"), inD));
  s6.push('Tabela znaka drugog izvoda. Konvencija: $f\'\'>0$ – **konveksna** $\\cup$, $f\'\'<0$ – **konkavna** $\\cap$.', tabStr(mkTable(kp, [...factorRows(M), { l: denSq, f: (x) => evp(den)(x) ** 2 }, { l: "f''(x)", f: fppIn }, { l: 'f(x)', f: fppIn, k: 'conv' }])));
  const cU = mkSet(kp, (x) => inD(x) && fppIn(x) > 0 && !Mr.some((c) => Math.abs(c.v - x) < 1e-9)), cA = mkSet(kp, (x) => inD(x) && fppIn(x) < 0 && !Mr.some((c) => Math.abs(c.v - x) < 1e-9));
  const km = mids(kp), infl: { p: Pt; y: ReturnType<typeof fval> }[] = [];
  kp.forEach((p, i) => { if (Mr.includes(p) && inD(p.v) && fppIn(km[i]) * fppIn(km[i + 1]) < 0) infl.push({ p, y: fval(p) }); });
  s6.push(`${na('Konveksna $\\cup$', cU)}. $\\quad$ ${na('Konkavna $\\cap$', cA)}.`);
  s6.push(infl.length ? infl.map((t) => `U $x=${t.p.tex}$ drugi izvod mijenja znak, a tačka je u domenu: **prevojna tačka (infleksija)** $\\left(${t.p.tex},\\ ${t.y.tex}\\right)$${t.y.rel === '\\approx' ? ` (vrijednost $f(${t.p.tex})\\approx ${t.y.tex}$ je približna)` : ''}.`).join(' ') : 'Drugi izvod ne mijenja znak ni u jednoj tački domena – **nema prevojnih tačaka**.');
  const inflT = infl.length ? `infleksija ${infl.map((t) => `$\\left(${t.p.tex},\\ ${t.y.rel === '=' ? t.y.tex : '\\approx' + t.y.tex}\\right)$`).join(', ')}` : 'nema infleksije';

  // ---------- 7° grafik ----------
  const marks = [...z.map((p) => [p.v, 0, 'N']), ...ext.map((e) => [e.p.v, e.y.v, e.k]), ...infl.map((t) => [t.p.v, t.y.v, 'I'])];
  const xs = [...bnd.map((p) => p.v), ...marks.map((m) => m[0] as number)], lo = Math.min(...xs), hi = Math.max(...xs);
  const x0 = dom[0].lo ? dom[0].lo.v - 1 : lo - 5, x1 = dom[dom.length - 1].hi ? dom[dom.length - 1].hi!.v + 1 : hi + 5;
  const yr = Math.min(8, Math.max(3.5, ...marks.map((m) => Math.abs(m[1] as number) + 1.5), ...ha.map((h) => Math.abs(h) + 1.5)));
  const graf = '%g' + JSON.stringify({ t: 'plain', f: fS, va, ha, marks, v: [x0, x1, -yr, yr] });
  const parT = parity;
  const summary = [
    '## 7° Grafik',
    'Prvo ucrtamo asimptote (isprekidano), zatim nule, ekstreme i prevojne tačke. Krivu povlačimo prateći strelice iz tabele monotonosti i oblik ($\\cup$/$\\cap$) iz tabele konveksnosti; uz vertikalne asimptote graf ide u smjeru koji daju limesi.',
    graf,
    '**Sažetak analize:**',
    `Domen: $${DT}$ · Parnost: ${parT} · Nule: ${z.length ? `$x\\in\\left\\{${z.map((p) => p.tex).join(';\\ ')}\\right\\}$` : 'nema'} · Asimptote: ${asList.length ? `$${asList.join(',\\ ')}$` : 'nema'}`,
    `${na('Raste', up)}; ${na('opada', dn)} · Ekstremi: ${extT}`,
    `${na('Konveksna', cU)}; ${na('konkavna', cA)} ·${inflT[0].toUpperCase() + inflT.slice(1)}`,
  ];
  return { fS, fT, gT, P, Qp, Pt_, Qt, DT, dom, bnd, rP, rQ, inD, parity, z, D1, asList, vaT, haT, Nn, num_, den, fpT, fpS, up, dn, ext, extT, cU, cA, infl, inflT, pos, negS, s1, s2, s3, s4, s5, s6, summary, s5a };
}
function toPolyStrict(s: string): Poly {
  const p = toPolyAny(s);
  must(p, 'nije polinom: ' + s);
  return p;
}
import { toPoly as toPolyAny } from '../math/poly';

const swapConv = (t: string) => t.replace(/maksimum|minimum/g, (k) => (k === 'maksimum' ? 'minimum' : 'maksimum'));
const LN: Record<string, (...a: any[]) => Item> = {
  /** kompletna analiza */
  lnr(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs);
    return { q: `Ispitaj tok i nacrtaj grafik funkcije $$f(x)=${d.fT}$$`, steps: [...d.s1, ...d.s2, ...d.s3, ...d.s4, ...d.s5, ...d.s6, ...d.summary], a: `Domen $${d.DT}$; ${d.parity}; ${d.extT}; ${d.inflT}` };
  },
  lnd(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), Pf = evp(d.P), Qf = evp(d.Qp), a = `$D_f=${d.DT}$`;
    const W = (s: Piece[], y: string): [string, string] => [`$D_f=${setTex(s)}$`, y];
    return { q: `Odredi definiciono područje funkcije $f(x)=${d.fT}$.`, steps: d.s1.slice(1), a, wrong: uniq(a, [
      W(mkSet(d.bnd, (x) => Math.abs(Qf(x)) > 1e-9 && Pf(x) / Qf(x) < -1e-12), 'Uzeti su intervali u kojima je razlomak **negativan**, a logaritmu treba pozitivan argument.'),
      W(mkSet(d.bnd, (x) => Math.abs(Qf(x)) > 1e-9 && Pf(x) / Qf(x) >= -1e-12), 'Nula brojnika ne smije ući u domen: tu je argument $0$, a $\\ln 0$ ne postoji. Krajevi su otvoreni.'),
      W(mkSet(d.rQ, (x) => Math.abs(Qf(x)) > 1e-9), 'Isključene su samo nule nazivnika, a zaboravljen je glavni uslov: argument logaritma mora biti pozitivan.'),
      W(mkSet(d.bnd, (x) => Pf(x) > 1e-12 && Qf(x) > 1e-12), 'Razlomak je pozitivan i kada su brojnik i nazivnik **oba negativni**; taj slučaj je izostavljen.'),
    ]).slice(0, 3) };
  },
  lnp(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs);
    const why: Record<string, string> = { parna: 'Za parnu bi moralo biti $f(-x)=f(x)$, tj. isti razlomak nakon zamjene $x\\to-x$.', neparna: 'Za neparnu bi razlomak nakon zamjene $x\\to-x$ morao postati okrenut naopako ($\\ln\\frac1u=-\\ln u$).', 'ni parna ni neparna': 'Provjeri domen i izračunaj $f(-x)$: dobija se jedan od dva tražena odnosa.' };
    return { q: `Ispitaj parnost funkcije $f(x)=${d.fT}$.`, steps: d.s2.slice(1), a: d.parity, wrong: Object.entries(why).filter(([k]) => k !== d.parity) as [string, string][] };
  },
  lnn(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), set = (l: Pt[]) => (l.length ? `$x\\in\\left\\{${sortPts(l).map((p) => p.tex).join(';\\ ')}\\right\\}$` : 'nema nula');
    const a = set(d.z), allD1 = deg(d.D1) < 1 ? [] : roots(d.D1)!;
    return { q: `Odredi nule funkcije $f(x)=${d.fT}$.`, steps: d.s3.slice(1, d.s3.findIndex((s) => s.startsWith('**Znak'))), a, ans: d.z.length ? d.z.map((p) => tex2(p.e)).join(';') : undefined, wrong: uniq(a, [
      [set(d.rP), 'Nula logaritma nije tamo gdje je argument $0$, nego gdje je argument $1$: $\\ln u=0\\iff u=1$. U nuli brojnika funkcija nije ni definisana.'],
      [set(d.rQ), 'U nuli nazivnika funkcija nije definisana (tu je vertikalna asimptota), pa to ne može biti nula.'],
      ...(d.z.length ? [['nema nula', 'Jednačina $\\frac PQ=1$ ima rješenje u domenu.'] as [string, string]] : [['$x=0$', 'Uvrsti: $f(0)$ nije nula (ili 0 nije u domenu).'] as [string, string]]),
      ...(allD1.length > d.z.length ? [[set(allD1), 'Uključeno je i rješenje koje ne pripada domenu.'] as [string, string]] : []),
      [set(d.z.map((p) => ({ ...p, v: -p.v, tex: p.tex.startsWith('-') ? p.tex.slice(1) : '-' + p.tex }))), 'Greška u predznaku pri rješavanju $P-Q=0$.'],
    ]).slice(0, 3) };
  },
  lnz(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), t = (a: Piece[], b: Piece[]) => `$f>0$ za $x\\in ${unionTex(a)}$; $f<0$ za $x\\in ${unionTex(b)}$`, a = t(d.pos, d.negS);
    return { q: `Odredi znak funkcije $f(x)=${d.fT}$.`, steps: d.s3.slice(d.s3.findIndex((s) => s.startsWith('**Znak'))), a, wrong: uniq(a, [[t(d.negS, d.pos), 'Obrnuto: $\\ln u>0$ kada je $u>1$.'], [t(d.dom, []), 'Logaritam nije pozitivan na cijelom domenu: $\\ln u<0$ za $0<u<1$.'], [t(d.dom.slice(-1), d.dom.slice(0, -1).length ? d.dom.slice(0, -1) : d.dom), 'Znak logaritma nije isti kao znak razlomka – razlomak je u domenu uvijek pozitivan; poredi se s 1.']]).slice(0, 3) };
  },
  lna(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), a = d.asList.length ? `$${d.asList.join(',\\ ')}$` : 'nema asimptota', w: [string, string][] = [];
    const L = lead(d.P).div(lead(d.Qp));
    if (d.haT && !L.eq(new Q(1))) w.push([`$${[...d.vaT, `y=${L.tex}`].join(',\\ ')}$`, `Horizontalna asimptota je $y=\\ln${pp(L.tex)}$, a ne $y=${L.tex}$: limes računamo za cijelu funkciju, a razlomak teži ka $${L.tex}$.`]);
    const onlyQ = d.vaT.filter((t) => d.rQ.some((r) => t === `x=${r.tex}`));
    if (onlyQ.length < d.vaT.length) w.push([`$${[...onlyQ, ...(d.haT ? [d.haT] : [])].join(',\\ ') || '\\text{samo } ' + d.haT}$`, 'I nula brojnika na rubu domena daje vertikalnu asimptotu: argument teži $0^+$, a $\\ln u\\to-\\infty$.']);
    if (d.haT && !d.vaT.length) w.push(['$x=0$', 'Nazivnik nema realnih nula i domen je $\\mathbb R$, pa vertikalnih asimptota nema.'], [`$y=${L.tex}$`, `Horizontalna asimptota je $y=\\ln${pp(L.tex)}$: limes se računa za cijelu funkciju, a razlomak teži ka $${L.tex}$.`]);
    if (d.haT && d.vaT.length) w.push([`$${d.vaT.join(',\\ ')}$`, 'Zaboravljena je horizontalna asimptota: za $x\\to\\pm\\infty$ razlomak teži konačnom pozitivnom broju.']);
    else w.push([`$${[...d.vaT, 'y=0'].join(',\\ ')}$`, 'Za $x\\to\\pm\\infty$ funkcija ne teži konačnoj vrijednosti (ili domen nije neograničen), pa horizontalne asimptote nema.']);
    w.push(['nema asimptota', 'Na rubovima domena logaritam teži $\\pm\\infty$ – tu su vertikalne asimptote.']);
    return { q: `Odredi asimptote funkcije $f(x)=${d.fT}$.`, steps: d.s4.slice(1), a, wrong: uniq(a, w).slice(0, 3) };
  },
  lni(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), a = `$f'(x)=${d.fpT}$`;
    const QoverP = `\\frac{${d.Qt}}{${d.Pt_}}`;
    return { q: `Izračunaj prvi izvod funkcije $f(x)=${d.fT}$ i sredi ga.`, steps: d.s5a.slice(1), a, ans: d.fpS, wrong: uniq(a, [
      [`$f'(x)=\\frac{${tex(factorNode(d.Nn))}}{${sq2(d.Qt)}}$`, "To je samo $g'(x)$. Zaboravljen je faktor $\\frac{1}{g(x)}$ iz lančanog pravila: $(\\ln g)'=\\frac{g'}{g}$."],
      [`$f'(x)=${QoverP}$`, "To je samo $\\frac{1}{g(x)}$. Zaboravljen je izvod unutrašnje funkcije $g'(x)$."],
      [`$f'(x)=${d.fpT.startsWith('-') ? d.fpT.slice(1) : '-' + d.fpT}$`, "Obrnut redoslijed u pravilu količnika: brojnik je $u'v-uv'$, ne $uv'-u'v$."],
    ]) };
  },
  lnm(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), t = (u: Piece[], v: Piece[], e: string) => `raste na $${list(u)}$; opada na $${list(v)}$; ${e}`, a = t(d.up, d.dn, d.extT);
    return { q: `Odredi intervale monotonosti i ekstreme funkcije $f(x)=${d.fT}$.`, steps: d.s5.slice(1), a, wrong: uniq(a, [[t(d.dn, d.up, swapConv(d.extT)), "Obrnuto: $f'>0$ znači rast, $f'<0$ opadanje."], [t(d.dom, [], 'nema ekstrema'), "Izvod nije pozitivan na cijelom domenu – pogledaj tabelu znaka."], [t([], d.dom, 'nema ekstrema'), "Izvod nije negativan na cijelom domenu – pogledaj tabelu znaka."], [t(d.up, d.dn, d.ext.length ? 'nema ekstrema' : 'lokalni minimum u $x=0$'), d.ext.length ? 'Izvod mijenja znak u stacionarnoj tački, pa ekstrem postoji.' : 'Stacionarna tačka mora biti u domenu i izvod mora promijeniti znak.']]).slice(0, 3) };
  },
  lnk(Ps: string, Qs: string) {
    const d = lnData(Ps, Qs), t = (u: Piece[], v: Piece[], e: string) => `konveksna $\\cup$ na $${list(u)}$; konkavna $\\cap$ na $${list(v)}$; ${e}`, a = t(d.cU, d.cA, d.inflT);
    return { q: `Ispitaj konveksnost i prevojne tačke funkcije $f(x)=${d.fT}$.`, steps: d.s6.slice(1), a, wrong: uniq(a, [[t(d.cA, d.cU, d.inflT), "Obrnuto: $f''>0$ je konveksno $\\cup$, $f''<0$ konkavno $\\cap$."], [t(d.dom, [], 'nema infleksije'), "Drugi izvod nije pozitivan na cijelom domenu."], [t([], d.dom, 'nema infleksije'), "Drugi izvod nije negativan na cijelom domenu."], [t(d.cU, d.cA, d.infl.length ? 'nema infleksije' : 'infleksija u nuli brojnika od $f\'\'$ izvan domena'), d.infl.length ? 'Drugi izvod mijenja znak u tački domena – to je prevojna tačka.' : 'Prevojna tačka mora pripadati domenu.']]).slice(0, 3) };
  },
};
const sq2 = (t: string) => `${pp(t)}^2`;
export { D };
export default LN;
