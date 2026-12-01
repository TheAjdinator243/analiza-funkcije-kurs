/** Generatori za izvode, monotonost, ekstreme, konveksnost i kompletnu analizu (moduli 7–12). */
import { N, P, Q, T, at, asQ, bin, diff, ev, fn, hasX, num, par, raw, same, simp, subst, tex } from '../math/expr';
import { dsteps } from '../math/steps';
import { cancelCommon, expand } from '../math/tidy';
import { calcSteps, norm } from '../math/calc';
import { Poly, Pt, deg, factorNode, padd, pnode, pt, ptex, qpt, roots, toPoly } from '../math/poly';
import { Piece, mids, mkTable, setTex, sortPts, tabStr, unionTex } from '../math/sets';
import { kvSteps, tex2 } from './algebra';
import { asymptotes, conds, domainOf, fracOf, scan } from './functions';
import { D, Item, must, uniq } from './types';

type Fp = string | string[];
const last = (f: Fp) => (Array.isArray(f) ? f[f.length - 1] : f);
/** Sređivanje izvoda bez preskakanja: skraćivanje, množenje brojnika, faktorisanje – svaka jednakost se provjerava. */
function tidy(head: string, start: N, forms: Fp): string[] {
  const l = Array.isArray(forms) ? forms : [forms];
  l.forEach((e) => must(same(start, e), `lanac ${tex(start)} = ${e}`));
  const seen = [tex(start)], out = [`$$${head}=${seen[0]}$$`], fin = l.length ? tex(l[l.length - 1]) : seen[0];
  const push = (n: N, why: string) => {
    const t = tex(n);
    if (seen.includes(t)) return;
    must(same(start, n), 'sređivanje ' + t);
    seen.push(t);
    out.push(`${why} $$=${t}$$`);
  };
  const later = (n: N) => l.some((e) => tex(e) === tex(n));
  if (fin !== seen[0]) {
    const c = cancelCommon(start), x = expand(c);
    if (!later(c)) push(c, 'Svi sabirci brojnika i nazivnik imaju zajednički faktor; skratimo ga (u domenu nije nula):');
    if (!later(x)) push(x, 'Izmnožimo zagrade i saberemo slične članove:');
  }
  l.forEach((e, k) => push(P(e), k === l.length - 1 ? start.t === 'bin' && '+-'.includes(start.op) && P(e).t === 'bin' && (P(e) as any).op === '/' ? 'Svedemo na zajednički nazivnik i sredimo:' : 'Zapišemo u najpogodnijem (faktorisanom) obliku:' : 'Sredimo:'));
  return out;
}
/** Nalazi nule izraza u faktorisanom obliku: polinom, racionalni ili uz eksplicitno date tačke. */
function zerosOf(e: N, given?: string[]): Pt[] {
  const p = toPoly(e), fr = fracOf(e);
  if (!given) { const z = p ? (deg(p) < 1 ? [] : roots(p)) : fr ? roots(fr[0]) : null; must(z, 'nule treba navesti: ' + tex(e)); return z; }
  const z = given.map(pt);
  z.forEach((q) => must(Math.abs(at(e, q.v)) < 1e-8, `${q.tex} nije nula od ${tex(e)}`));
  return z;
}
/** Otvoreni intervali na kojima je test ispunjen, spojeni preko tačaka u kojima funkcija postoji i znak se ne mijenja. */
function ivs(pts: Pt[], test: (x: number) => boolean, inDom: (x: number) => boolean): Piece[] {
  const ps = sortPts(pts), ms = mids(ps), out: Piece[] = [];
  let cur: Piece | null = null;
  ms.forEach((m, i) => {
    const L = ps[i - 1] ?? null, R = ps[i] ?? null;
    if (test(m)) { if (cur && L && inDom(L.v)) cur.hi = R; else { cur = { lo: L, hi: R, lc: false, hc: false }; out.push(cur); } } else cur = null;
  });
  return out;
}
const list = (p: Piece[]) => (p.length ? p.map((k) => unionTex([k])).join('\\ \\text{i}\\ ') : '\\text{nema}');
const ok = (f: N) => (x: number) => isFinite(at(f, x)) && Math.abs(at(f, x)) < 1e11;
const EX = (xs?: string[]) => (xs ?? []).map(pt);
function zeroText(name: string, e: N, z: Pt[]): string[] {
  const p = toPoly(e), fr = fracOf(e), s: string[] = [];
  const core = fr ? fr[0] : p;
  if (fr) s.push(`Razlomak je nula kada je brojnik nula: $${ptex(fr[0])}=0$.`);
  if (core && deg(core) === 2 && factorNode(core) && z.length !== 1) s.push(...kvSteps(core));
  else if (core && deg(core) >= 2) s.push(`Rastavimo: $${ptex(core)}=${tex(factorNode(core))}=0$.`);
  s.push(z.length ? `$${name}=0$ za $x\\in\\left\\{${z.map((k) => k.tex).join(';\\ ')}\\right\\}$.` : `Jednačina $${name}=0$ nema realnih rješenja u domenu.`);
  return s;
}
const valAt = (f: N, p: Pt, given?: Record<string, string>): N => {
  const g = given?.[tex2(p.e)] ?? given?.[p.tex];
  const r = g ? P(g) : calcSteps(norm(subst(f, 'x', p.e))).r, s = asQ(r) ? r : simp(r);
  must(Math.abs(ev(s) - at(f, p.v)) < 1e-8, `vrijednost u ${p.tex}`);
  return s;
};
/** Tipične studentske greške pri deriviranju. */
function wrongD(n: N): [N, string][] {
  const w: [N, string][] = [];
  if (n.t === 'bin') {
    const { a, b } = n;
    if (n.op === '*' && hasX(a) && hasX(b)) w.push([bin('*', diff(a), diff(b)), "Izvod proizvoda **nije** proizvod izvoda. Pravilo je $u'v+uv'$."], [bin('-', bin('*', diff(a), b), bin('*', a, diff(b))), 'U pravilu proizvoda stoji plus, a ne minus.'], [bin('*', diff(a), b), "Zaboravljen je drugi sabirak $uv'$."]);
    if (n.op === '/' && hasX(b)) w.push([bin('/', diff(a), diff(b)), 'Izvod količnika **nije** količnik izvoda.'], [bin('/', bin('-', bin('*', a, diff(b)), bin('*', diff(a), b)), bin('^', b, num(2))), "Redoslijed u brojniku je $u'v-uv'$ – ovdje je obrnut."], [bin('/', bin('+', bin('*', diff(a), b), bin('*', a, diff(b))), bin('^', b, num(2))), 'U pravilu količnika u brojniku stoji minus.']);
    if (n.op === '^' && !hasX(b)) w.push([bin('*', b, bin('^', a, simp(bin('-', b, num(1))))), 'Zaboravljen je izvod unutrašnje funkcije (lančano pravilo).'], [bin('*', bin('*', b, n), diff(a)), 'Eksponent se mora umanjiti za 1.'], [bin('*', bin('^', a, simp(bin('-', b, num(1)))), diff(a)), 'Eksponent se mora spustiti ispred kao faktor.']);
    if (n.op === '^' && !hasX(a)) w.push([n, 'Zaboravljen je izvod eksponenta (lančano pravilo).'], [bin('*', b, bin('^', a, bin('-', b, num(1)))), 'Pravilo potencije važi kada je $x$ u bazi, a ovdje je u eksponentu.'], [diff(b), 'Eksponencijalna funkcija ostaje kao faktor u izvodu.']);
    if (n.op === '+' || n.op === '-') { w.push([bin(n.op === '+' ? '-' : '+', diff(a), diff(b)), 'Pogrešan predznak jednog člana.'], [bin('+', n, diff(n)), 'Originalna funkcija ne ulazi u izvod.']); wrongD(b).slice(0, 2).forEach(([k, y]) => w.push([bin(n.op as any, diff(a), k), y])); wrongD(a).slice(0, 1).forEach(([k, y]) => w.push([bin(n.op as any, k, diff(b)), y])); }
    if (n.op === '*' && !hasX(a)) wrongD(b).forEach(([k, y]) => w.push([bin('*', a, k), y]));
  }
  if (n.t === 'neg') wrongD(n.a).forEach(([k, y]) => w.push([{ t: 'neg', a: k }, y]));
  if (n.t === 'fn') {
    const u = n.args[n.args.length - 1], o = diff({ ...n, args: [...n.args.slice(0, -1), P('x')] });
    if (u.t !== 'var') w.push([subst(o, 'x', u), 'Zaboravljen je izvod unutrašnje funkcije (lančano pravilo).'], [subst(o, 'x', diff(u)), 'Unutrašnja funkcija ostaje nepromijenjena unutar vanjskog izvoda; množi se njenim izvodom.']);
    w.push([{ t: 'neg', a: diff(n) }, 'Pogrešan predznak.'], [bin('/', num(1), n), 'Izvod nije recipročna vrijednost funkcije.']);
  }
  w.push([{ t: 'neg', a: diff(n) }, 'Pogrešan predznak.'], [bin('+', diff(n), num(1)), 'Izvod konstante je nula – pojavio se višak.'], [bin('*', num(2), diff(n)), 'Pojavio se suvišan faktor 2.']);
  return w;
}

type AOpt = { f: string; ex?: string[]; z?: string[]; zt?: string; sign?: string; hints?: any[]; par?: string; lim?: string[]; as?: string; fp: Fp; cz?: string[]; ce?: string[]; fpp: Fp; iz?: string[]; ie?: string[]; vals?: Record<string, string>; note?: string };
const C: Record<string, (...a: any[]) => Item> = {
  izv(f: string, ...forms: string[]) {
    const n = P(f), d0 = diff(n), fin = forms.length ? P(forms[forms.length - 1]) : d0;
    const s = dsteps(n), got = [tex(d0), ...forms.map((e) => tex(e))];
    forms.forEach((e) => must(same(d0, e), `izvod ${f} = ${e}`));
    // nezavisna numerička provjera izvoda
    let c = 0;
    for (const x of [-2.31, -0.73, 0.41, 0.87, 1.63, 2.9, 5.2]) { const h = 1e-5, m = (at(n, x + h) - at(n, x - h)) / (2 * h), e = ev(d0, { x }); if (isFinite(m) && isFinite(e)) { must(Math.abs(m - e) < 1e-3 * (1 + Math.abs(e)), 'numerički izvod ' + f); c++; } }
    must(c > 0, 'izvod bez tačaka ' + f);
    const lst = got.filter((x, i) => got.indexOf(x) === i);
    if (lst.length > 1) s.push('Sređivanje rezultata:', ...tidy("f'(x)", d0, forms)); else s.push(`Rezultat: $f'(x)=${lst[0]}$.`);
    const w = uniq(T(fin), wrongD(n).filter(([k]) => !same(k, d0)).map(([k, y]) => [T(simp(k)), y] as [string, string]));
    const good = w.filter(([, ], i) => w.findIndex((q) => q[0] === w[i][0]) === i).slice(0, 3);
    return { q: `Izračunaj izvod funkcije $f(x)=${tex(f)}$.`, steps: s, a: D(`f'(x)=${tex(fin)}`), ans: tex2(fin), wrong: good.map(([t, y]) => [D(`f'(x)=${t.slice(1, -1)}`), y] as [string, string]) };
  },
  /** izvod polinoma po definiciji */
  defizv(f: string) {
    const p = toPoly(f)!, h = (k: number) => (k === 0 ? '' : k === 1 ? 'h' : `h^{${k}}`);
    const ds: Poly[] = [p]; for (let k = 1; k <= deg(p); k++) { const q = ds[k - 1]; ds.push(q.slice(1).map((c, i) => c.mul(new Q(i + 1)).div(new Q(k)))); }
    const term = (q: Poly, k: number, first: boolean) => { const n = q.filter((c) => !c.zero).length, t = ptex(q); const b = k === 0 ? t : n > 1 ? `(${t})${h(k)}` : t === '1' ? h(k) : t === '-1' ? `-${h(k)}` : t + h(k); return first || b.startsWith('-') ? b : '+' + b; };
    const full = ds.map((q, k) => term(q, k, k === 0)).join(''), df = ds.slice(1).map((q, i) => term(q, i + 1, i === 0)).join(''), dv = ds.slice(1).map((q, i) => term(q, i, i === 0)).join('');
    const sub = tex(subst(P(f), 'x', P('x+h')));
    return { q: `Izračunaj izvod funkcije $f(x)=${tex(f)}$ po definiciji.`, steps: ["Definicija: $f'(x)=\\lim_{h\\to0}\\frac{f(x+h)-f(x)}{h}$.", `Korak 1 – u funkciju umjesto $x$ uvrstimo $x+h$: $$f(x+h)=${sub}$$`, `Oslobodimo se zagrada i grupišemo po stepenima od $h$: $$f(x+h)=${full}$$`, `Korak 2 – oduzmemo $f(x)=${ptex(p)}$. Svi članovi bez $h$ se ponište: $$f(x+h)-f(x)=${df}$$`, `Korak 3 – podijelimo sa $h$ (smijemo, jer $h\\ne0$; $h$ samo teži nuli): $$\\frac{f(x+h)-f(x)}{h}=${dv}$$`, `Korak 4 – pustimo $h\\to0$; nestaju svi članovi koji sadrže $h$: $$f'(x)=${ptex(ds[1])}$$`], a: D(`f'(x)=${ptex(ds[1])}`), ans: tex2(pnode(ds[1])), wrong: uniq(D(`f'(x)=${ptex(ds[1])}`), [[D(`f'(x)=${ptex(padd(ds[1], [new Q(1)]))}`), 'Slobodni član nestaje pri oduzimanju, a ovdje je nešto ostalo.'], [D(`f'(x)=${ptex(p)}`), 'To je sama funkcija.'], [D(`f'(x)=${ptex(ds[1].map((c) => c.mul(new Q(-1))))}`), 'Pogrešan redoslijed oduzimanja: $f(x+h)-f(x)$.'], [D("f'(x)=0"), 'Brojnik teži nuli, ali i nazivnik – prvo se dijeli sa $h$.']]).slice(0, 3) };
  },
  tang(f: string, a: string, given?: string) {
    const n = P(f), d0 = diff(n), A = pt(a), y = valAt(n, A, given ? { [a]: given } : undefined), k = valAt(d0, A), b = simp(bin('-', y, bin('*', k, A.e)));
    const line = simp(bin('+', bin('*', k, P('x')), b)), t = `y=${tex(line)}`;
    return { q: `Odredi jednačinu tangente na graf $f(x)=${tex(f)}$ u tački $x_0=${A.tex}$.`, steps: [`Tačka dodira: $f(${A.tex})=${tex(y)}$, dakle $T_0(${A.tex},\\ ${tex(y)})$.`, `Nagib tangente je izvod u toj tački. Prvo izvod:`, ...dsteps(n), `$f'(x)=${tex(d0)}$, pa je $k=f'(${A.tex})=${tex(k)}$.`, `Jednačina tangente: $y-f(x_0)=f'(x_0)(x-x_0)$, tj. $$y-${par(tex(y))}=${tex(k)}\\cdot(x-${A.v < 0 ? par(A.tex) : A.tex})$$`, `Sređeno: $${t}$.`], a: D(t), ans: tex2(line), wrong: uniq(D(t), [[D(`y=${tex(simp(bin('+', bin('*', k, P('x')), y)))}`), 'Treba oduzeti $x_0$: $y=f(x_0)+k(x-x_0)$.'], [D(`y=${tex(simp(bin('+', bin('*', y, P('x')), k)))}`), 'Zamijenjeni su nagib i vrijednost funkcije.'], [D(`y=${tex(simp(bin('-', b, bin('*', k, P('x')))))}`), 'Pogrešan predznak nagiba.'], [D(`y=${tex(simp(bin('-', bin('*', k, P('x')), bin('+', b, num(1)))))}`), 'Greška pri sređivanju slobodnog člana.']]).slice(0, 3) };
  },
  /** n-ti izvod */
  visi(f: string, n: number, fin?: string) {
    let g = P(f); const s: string[] = [], nm = ["f'", "f''", "f'''", 'f^{(4)}', 'f^{(5)}'];
    for (let i = 0; i < n; i++) { const st = dsteps(g), d1 = simp(diff(g)); s.push(`**${i + 1}. izvod.** ${st[0]}`, ...st.slice(1), `$$${nm[i]}(x)=${tex(d1)}$$`); g = d1; }
    if (fin) { must(same(g, fin), `visi ${f}`); if (tex(fin) !== tex(g)) s.push(`Sređeno: $${nm[n - 1]}(x)=${tex(fin)}$.`); }
    const r = fin ? P(fin) : g, h = `${nm[n - 1]}(x)=`;
    return { q: `Izračunaj $${nm[n - 1]}(x)$ za $f(x)=${tex(f)}$.`, steps: s, a: D(h + tex(r)), ans: tex2(r), wrong: uniq(D(h + tex(r)), [[D(h + tex(diff(f))), 'To je tek prvi izvod.'], ...(same(g, '0') ? [] : [[D(h + tex(simp(bin('*', num(-1), r)))), 'Pogrešan predznak.'] as [string, string], [D(h + '0'), 'Još nije nula – deriviraj ponovo pažljivo.'] as [string, string]]), [D(h + tex(simp(bin('+', r, P('x'))))), 'Pojavio se višak – provjeri svaki član.'], [D(h + tex(simp(bin('+', r, num(1))))), 'Izvod konstante je nula.']]).filter(([k]) => k !== D(h + tex(r))).slice(0, 3) };
  },
  /** monotonost: f, f' (oblici), nule f', prekidi */
  mono(f: string, fp: Fp, cz?: string[], ex?: string[]) {
    const m = monoCore(f, fp, cz, ex);
    const t = `$f$ raste na $${list(m.up)}$; opada na $${list(m.dn)}$`;
    return { q: `Odredi intervale monotonosti funkcije $f(x)=${tex(f)}$.`, steps: m.steps, a: t, wrong: uniq(t, [[`$f$ raste na $${list(m.dn)}$; opada na $${list(m.up)}$`, "Obrnuto: $f'>0$ znači rast, $f'<0$ znači opadanje."], ['$f$ raste na $\\mathbb{R}$', "Izvod nije svuda pozitivan – pogledaj tabelu."], ['$f$ opada na $\\mathbb{R}$', "Izvod nije svuda negativan – pogledaj tabelu."], [`$f$ raste na $(0,\\ +\\infty)$; opada na $(-\\infty,\\ 0)$`, 'Intervali se određuju nulama izvoda i prekidima, a ne znakom od $x$.']]).slice(0, 3) };
  },
  ekst(f: string, fp: Fp, cz?: string[], ex?: string[], vals?: Record<string, string>) {
    const m = monoCore(f, fp, cz, ex), e = extCore(m, vals);
    return { q: `Odredi lokalne ekstreme funkcije $f(x)=${tex(f)}$.`, steps: [...m.steps, ...e.steps], a: e.ans, wrong: extWrong(e) };
  },
  /** drugi kriterij */
  ekst2(f: string, fp: Fp, fpp: Fp, cz?: string[], vals?: Record<string, string>) {
    const n = P(f), d1 = P(last(fp)), d2 = P(last(fpp)), z = zerosOf(d1, cz), m = monoCore(f, fp, cz), e = extCore(m, vals);
    const s = ['Prvi izvod:', ...tidy("f'(x)", diff(n), fp), ...zeroText("f'(x)", d1, z), 'Drugi izvod:', ...tidy("f''(x)", diff(d1), fpp)];
    z.forEach((p) => { const v = at(d2, p.v), ex = simp(subst(d2, 'x', p.e)); must(Math.abs(v) > 1e-9, 'drugi kriterij ne odlučuje'); s.push(`$f''(${p.tex})=${tex(ex)}${v > 0 ? '>0' : '<0'}$, pa je u $x=${p.tex}$ lokalni ${v > 0 ? 'minimum (graf je tu „šolja“)' : 'maksimum (graf je tu „kapa“)'}, vrijednost $f(${p.tex})=${tex(valAt(n, p, vals))}$.`); });
    return { q: `Pomoću drugog izvoda odredi ekstreme funkcije $f(x)=${tex(f)}$.`, steps: s, a: e.ans, wrong: extWrong(e) };
  },
  /** globalni ekstremi na [a,b] */
  glob(f: string, a: string, b: string, fp: Fp, cz?: string[], vals?: Record<string, string>) {
    const n = P(f), d1 = P(last(fp)), A = pt(a), B = pt(b), all = zerosOf(d1, cz), z = all.filter((p) => p.v > A.v && p.v < B.v);
    const c = [A, ...z, B].map((p) => ({ p, y: valAt(n, p, vals) })), vs = c.map((k) => ev(k.y)), M = Math.max(...vs), m = Math.min(...vs);
    for (let i = 0; i <= 2000; i++) { const y = at(n, A.v + ((B.v - A.v) * i) / 2000); must(y <= M + 1e-9 && y >= m - 1e-9, 'glob ' + f); }
    const at_ = (v: number) => c.filter((k) => Math.abs(ev(k.y) - v) < 1e-9).map((k) => `x=${k.p.tex}`).join('\\ \\text{i}\\ '), Y = (v: number) => tex(c.find((k) => Math.abs(ev(k.y) - v) < 1e-9)!.y);
    const t = `$\\max f=${Y(M)}$ (za $${at_(M)}$), $\\min f=${Y(m)}$ (za $${at_(m)}$)`;
    return { q: `Odredi globalni maksimum i minimum funkcije $f(x)=${tex(f)}$ na $[${A.tex},\\ ${B.tex}]$.`, steps: ['Neprekidna funkcija na zatvorenom intervalu dostiže i najveću i najmanju vrijednost. Kandidati su stacionarne tačke unutar intervala i krajevi intervala.', 'Izvod:', ...dsteps(n), ...tidy("f'(x)", diff(n), fp), ...zeroText("f'(x)", d1, all), z.length < all.length ? `U intervalu $(${A.tex},\\ ${B.tex})$ leži: ${z.length ? `$${z.map((p) => p.tex).join(',\\ ')}$` : 'nijedna stacionarna tačka'}.` : 'Sve stacionarne tačke leže unutar intervala.', ...c.map((k) => `$f(${k.p.tex})=${tex(k.y)}${asQ(k.y) ? '' : `\\approx ${ev(k.y).toFixed(3).replace('.', '{,}')}`}$`), 'Uporedimo sve vrijednosti: najveća je globalni maksimum, najmanja globalni minimum.'], a: t, wrong: uniq(t, [[`$\\max f=${Y(m)}$, $\\min f=${Y(M)}$`, 'Zamijenjeni su maksimum i minimum.'], [`$\\max f=${tex(c[c.length - 1].y)}$, $\\min f=${tex(c[0].y)}$`, 'Gledani su samo krajevi intervala, ali treba uporediti i stacionarne tačke.'], ['globalni ekstremi ne postoje', 'Neprekidna funkcija na segmentu ih uvijek ima.'], [`$\\max f=${A.tex}$, $\\min f=${B.tex}$`, 'To su krajevi intervala, a ne vrijednosti funkcije.']]).filter((k) => k[0] !== t && !(k[0] === `$\\max f=${Y(M)}$, $\\min f=${Y(m)}$`)).slice(0, 3) };
  },
  /** konveksnost i infleksija: f, f', f'' */
  konv(f: string, fp: Fp, fpp: Fp, iz?: string[], ex?: string[], vals?: Record<string, string>) {
    const k = konvCore(f, fp, fpp, iz, ex, vals);
    return { q: `Odredi intervale konveksnosti i konkavnosti te tačke infleksije: $f(x)=${tex(f)}$.`, steps: k.steps, a: k.ans, wrong: uniq(k.ans, [[`konveksna na $${list(k.A)}$; konkavna na $${list(k.U)}$; ${k.inf}`, "Obrnuto: $f''>0$ je konveksno ($\\cup$), a $f''<0$ konkavno ($\\cap$)."], ['konveksna na $\\mathbb{R}$; nema infleksije', "Provjeri znak drugog izvoda na svakom intervalu."], ['konkavna na $\\mathbb{R}$; nema infleksije', "Provjeri znak drugog izvoda na svakom intervalu."], [`konveksna na $(0,\\ +\\infty)$; konkavna na $(-\\infty,\\ 0)$; infleksija za $x=0$`, "Intervali se određuju nulama drugog izvoda."]]).slice(0, 3) };
  },
  /** kompletna analiza u 8 koraka */
  analiza(o: AOpt) {
    const n = P(o.f), s: string[] = [], dom = domainOf(o.f, o.hints ?? []), D0 = setTex(dom.set), fr = fracOf(n), p = toPoly(n);
    const ex = o.ex?.map(pt) ?? sortPts(dom.pts.filter((q) => !ok(n)(q.v) || (!ok(n)(q.v - 1e-4) || !ok(n)(q.v + 1e-4))));
    // 1
    s.push('## 1. Domen', dom.cs.length ? 'Tražimo sve $x$ za koje se izraz može izračunati.' : 'Nema nazivnika s $x$, parnih korijena ni logaritama.', ...dom.sol.flatMap((k) => k.steps), `$D_f=${D0}$.`);
    // 2
    const z = p ? roots(p)! : fr ? roots(fr[0])!.filter((q) => ok(n)(q.v)) : (o.z ?? []).map(pt);
    z.forEach((q) => must(Math.abs(at(n, q.v)) < 1e-8, 'nula')); scan(n, [...z, ...ex]);
    s.push('## 2. Nule i presjeci s osama', o.zt ?? (fr ? `Brojnik $${ptex(fr[0])}=0$, uz $x\\in D_f$.` : p ? `Rješavamo $${tex(n)}=0$, tj. $${tex(factorNode(p))}=0$.` : 'Rješavamo $f(x)=0$.'), z.length ? `Nule: $x\\in\\left\\{${z.map((k) => k.tex).join(';\\ ')}\\right\\}$, presjeci s x-osom: $${z.map((k) => `(${k.tex},\\ 0)`).join(',\\ ')}$.` : 'Funkcija nema nula, graf ne siječe x-osu.', ok(n)(0) ? `Presjek s y-osom: $f(0)=${tex(valAt(n, qpt(new Q(0)), o.vals))}$.` : '$0\\notin D_f$, pa nema presjeka s y-osom.');
    // 3
    s.push('## 3. Znak funkcije', 'Znak se može promijeniti samo u nulama i prekidima domena.', tabStr(mkTable([...z, ...ex], [{ l: 'f(x)', f: (x) => at(n, x) }])));
    // 4
    const m1 = simp(subst(n, 'x', { t: 'neg', a: P('x') })), xs = [...Array(60)].map((_, i) => 0.13 + i * 0.17), sym = xs.every((x) => isFinite(at(n, x)) === isFinite(at(n, -x)));
    const even = sym && same(m1, n), odd = sym && same(m1, { t: 'neg', a: n });
    s.push('## 4. Parnost', !sym ? 'Domen nije simetričan u odnosu na nulu, pa funkcija nije ni parna ni neparna.' : `$f(-x)=${tex(o.par ?? m1)}$. ${even ? 'To je $f(x)$: funkcija je **parna**, graf je simetričan prema y-osi.' : odd ? 'To je $-f(x)$: funkcija je **neparna**, graf je simetričan prema ishodištu.' : 'To nije ni $f(x)$ ni $-f(x)$: funkcija nije ni parna ni neparna.'}`);
    if (o.par) must(same(o.par, m1), 'par');
    // 5
    s.push('## 5. Limesi i asimptote');
    if (fr) s.push(...asymptotes(fr[0], fr[1]).steps);
    (o.lim ?? []).forEach((l) => s.push(l));
    if (p) { const d = deg(p), c = p[d].v, R = c > 0 ? '+' : '-', Lf = c * (d % 2 ? -1 : 1) > 0 ? '+' : '-'; s.push(`Polinom je neprekidan, pa nema vertikalnih asimptota. U beskonačnosti odlučuje vodeći član $${ptex(p.map((k, i) => (i === d ? k : new Q(0))))}$: $\\lim_{x\\to-\\infty}f(x)=${Lf}\\infty$, $\\lim_{x\\to+\\infty}f(x)=${R}\\infty$. Nema ni horizontalnih ni kosih asimptota.`); }
    if (o.as) s.push(o.as);
    // 6
    const m = monoCore(o.f, o.fp, o.cz, undefined, [...ex, ...EX(o.ce)]), e = extCore(m, o.vals);
    s.push('## 6. Prvi izvod, monotonost i ekstremi', ...m.steps.slice(1), ...e.steps, `**Zaključak:** ${e.ans}.`);
    // 7
    const k = konvCore(o.f, o.fp, o.fpp, o.iz, undefined, o.vals, [...ex, ...EX(o.ie)]);
    s.push('## 7. Drugi izvod, konveksnost i infleksije', ...k.steps.slice(1), `**Zaključak:** ${k.ans}.`);
    s.push('## 8. Skica grafa', (o.note ?? 'Ucrtamo osi, asimptote (isprekidano), nule, ekstreme i infleksije, pa tačke spojimo prateći strelice rasta/opadanja i zakrivljenost.'));
    const marks = [...z.map((q) => [q.v, 0, 'N']), ...e.ext.map((q) => [q.p.v, ev(q.y), q.k]), ...k.pts.map((q) => [q.v, at(n, q.v), 'I'])];
    const va = fr ? asymptotes(fr[0], fr[1]) : null;
    s.push('%g' + JSON.stringify({ t: 'plain', f: o.f, marks, va: va ? va.v.map((q) => q.v) : ((o as any).va ?? []), ha: va && /^y=[^x]*$/.test(va.other) && va.other ? [ev(P(tex2(lineOf(va.other))))] : ((o as any).ha ?? []), la: va && /x/.test(va.other) ? [tex2(lineOf(va.other))] : ((o as any).la ?? []), v: (o as any).v }));
    return { q: `Kompletno analiziraj funkciju $f(x)=${tex(o.f)}$ i skiciraj njen graf.`, steps: s, a: `Domen $${D0}$; ${e.ans}; ${k.ans}` };
  },
};
/** Pretvara LaTeX zapis kose/horizontalne asimptote u izraz. */
function lineOf(t: string): N {
  const s = t.replace('y=', '').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/[{}]/g, '');
  return P(s);
}
type M = { n: N; steps: string[]; up: Piece[]; dn: Piece[]; z: Pt[]; d1: N; all: Pt[] };
function monoCore(f: string, fp: Fp, cz?: string[], ex?: string[], exP?: Pt[]): M {
  const n = P(f), d1 = P(last(fp)), z = zerosOf(d1, cz).filter((q) => ok(n)(q.v));
  let E = exP ?? EX(ex);
  if (!exP && !ex) { const fr = fracOf(n); if (fr) E = roots(fr[1])!; else if (conds(n).length) E = sortPts(domainOf(f).pts); }
  const all = [...z, ...E];
  scan(d1, all, ok(n));
  const inD = ok(n), up = ivs(all, (x) => inD(x) && at(d1, x) > 0, inD), dn = ivs(all, (x) => inD(x) && at(d1, x) < 0, inD);
  const g = (x: number) => (inD(x) ? at(d1, x) : NaN);
  const steps = [E.length ? `Domen dijele tačke: $${sortPts(E).map((q) => q.tex).join(',\\ ')}$.` : 'Funkcija je definisana za sve realne brojeve.', 'Računamo prvi izvod.', ...dsteps(n), 'Sređivanje:', ...tidy("f'(x)", diff(n), fp), ...zeroText("f'(x)", d1, z), 'Tabela predznaka prvog izvoda (u svakom intervalu provjerimo jednu tačku):', tabStr(mkTable(all, [{ l: "f'(x)", f: g }, { l: 'f(x)', f: g, k: 'arrow' }])), `$f$ raste na: $${list(up)}$.`, `$f$ opada na: $${list(dn)}$.`];
  return { n, steps, up, dn, z, d1, all };
}
type E = { steps: string[]; ans: string; ext: { p: Pt; y: N; k: string }[] };
function extCore(m: M, vals?: Record<string, string>): E {
  const s: string[] = [], ext: E['ext'] = [], ps = sortPts(m.all), ms = mids(ps);
  ps.forEach((p, i) => {
    if (!ok(m.n)(p.v)) return;
    const l = at(m.d1, ms[i]), r = at(m.d1, ms[i + 1]), lD = ok(m.n)(ms[i]), rD = ok(m.n)(ms[i + 1]);
    if (!lD || !rD) return;
    const y = l * r < 0 ? valAt(m.n, p, vals) : null;
    if (l > 0 && r < 0) { ext.push({ p, y: y!, k: 'max' }); s.push(`U $x=${p.tex}$ izvod mijenja znak iz $+$ u $-$ (rast pa opadanje): lokalni **maksimum** $f(${p.tex})=${tex(y!)}$.`); }
    else if (l < 0 && r > 0) { ext.push({ p, y: y!, k: 'min' }); s.push(`U $x=${p.tex}$ izvod mijenja znak iz $-$ u $+$ (opadanje pa rast): lokalni **minimum** $f(${p.tex})=${tex(y!)}$.`); }
    else s.push(`U $x=${p.tex}$ izvod ne mijenja znak, pa tu nema ekstrema.`);
  });
  if (!ext.length) s.push('Funkcija nema lokalnih ekstrema.');
  const f = (k: string, w: string) => { const l = ext.filter((q) => q.k === k); return l.length ? `${w} $${l.map((q) => `\\left(${q.p.tex},\\ ${tex(q.y)}\\right)`).join(',\\ ')}$` : ''; };
  return { steps: s, ext, ans: [f('max', 'lokalni maksimum'), f('min', 'lokalni minimum')].filter(Boolean).join('; ') || 'nema lokalnih ekstrema' };
}
function extWrong(e: E): [string, string][] {
  const sw = e.ans.replace(/maksimum|minimum/g, (k) => (k === 'maksimum' ? 'minimum' : 'maksimum'));
  const norm_ = (t: string) => t.split('; ').sort().reverse().join('; ');
  return uniq(e.ans, [[norm_(sw), 'Zamijenjeni su maksimum i minimum: $+\\to-$ je maksimum, $-\\to+$ je minimum.'], ...(e.ext.length ? [['nema lokalnih ekstrema', 'Izvod mijenja znak, pa ekstrem postoji.'] as [string, string], [e.ext.length > 1 ? `samo lokalni ${e.ext[0].k === 'max' ? 'maksimum' : 'minimum'} $\\left(${e.ext[0].p.tex},\\ ${tex(e.ext[0].y)}\\right)$` : `lokalni maksimum i minimum za $x=${e.ext[0].p.tex}$`, 'Provjeri promjenu znaka u svakoj stacionarnoj tački.'] as [string, string], [e.ext.map((q) => `lokalni ${q.k === 'max' ? 'maksimum' : 'minimum'} $\\left(${q.p.tex},\\ 0\\right)$`).join('; '), "Nula je vrijednost izvoda; ekstremna vrijednost je $f(x_0)$."] as [string, string]] : [['lokalni maksimum $(0,\\ 0)$', 'Izvod ne mijenja znak u toj tački.'] as [string, string], ['lokalni minimum $(0,\\ 0)$', 'Izvod ne mijenja znak u toj tački.'] as [string, string], ['lokalni minimum $(1,\\ 0)$', 'To nije tačka promjene znaka izvoda.'] as [string, string]])]).slice(0, 3);
}
function konvCore(f: string, fp: Fp, fpp: Fp, iz?: string[], ex?: string[], vals?: Record<string, string>, exP?: Pt[]) {
  const n = P(f), d1 = P(last(fp)), d2 = P(last(fpp)), z = zerosOf(d2, iz).filter((q) => ok(n)(q.v));
  must(same(diff(n), d1), `f' za ${f}`);
  let E = exP ?? EX(ex);
  if (!exP && !ex) { const fr = fracOf(n); if (fr) E = roots(fr[1])!; else if (conds(n).length) E = sortPts(domainOf(f).pts); }
  const all = [...z, ...E], inD = ok(n);
  scan(d2, all, inD);
  const U = ivs(all, (x) => inD(x) && at(d2, x) > 0, inD), A = ivs(all, (x) => inD(x) && at(d2, x) < 0, inD), g = (x: number) => (inD(x) ? at(d2, x) : NaN);
  const ps = sortPts(all), ms = mids(ps), pts: Pt[] = [];
  ps.forEach((p, i) => { if (inD(p.v) && inD(ms[i]) && inD(ms[i + 1]) && at(d2, ms[i]) * at(d2, ms[i + 1]) < 0) pts.push(p); });
  const inf = pts.length ? `infleksija $${pts.map((p) => `\\left(${p.tex},\\ ${tex(valAt(n, p, vals))}\\right)`).join(',\\ ')}$` : 'nema infleksije';
  const join = (l: Piece[], a: Piece[]) => { let c = list(l); if (!a.length && l.length === 1 && !l[0].lo && !l[0].hi) c = '\\mathbb{R}'; return c; };
  const parts = [U.length ? `konveksna na $${join(U, A)}$` : '', A.length ? `konkavna na $${join(A, U)}$` : '', inf].filter(Boolean);
  const steps = [E.length ? `Domen dijele tačke $${sortPts(E).map((q) => q.tex).join(',\\ ')}$.` : 'Funkcija je definisana za sve realne brojeve.', `Prvi izvod: $f'(x)=${tex(d1)}$.`, 'Drugi izvod je izvod prvog izvoda:', ...dsteps(d1), 'Sređivanje:', ...tidy("f''(x)", diff(d1), fpp), ...zeroText("f''(x)", d2, z), 'Tabela predznaka drugog izvoda:', tabStr(mkTable(all, [{ l: "f''(x)", f: g }, { l: 'f(x)', f: g, k: 'conv' }])), "Konvencija: $f''>0$ – konveksna ($\\cup$), $f''<0$ – konkavna ($\\cap$).", pts.length ? `Drugi izvod mijenja znak u $x=${pts.map((p) => p.tex).join(',\\ ')}$ – tu je ${inf}.` : 'Drugi izvod ne mijenja znak ni u jednoj tački domena, pa nema tačaka infleksije.'];
  return { steps, U, A, inf, ans: parts.join('; '), pts };
}
export { raw, fn };
export default C;
