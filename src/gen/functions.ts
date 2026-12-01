/** Generatori za domen, osobine, limese, neprekidnost i asimptote (moduli 2–6). */
import { N, P, Q, T, at, asQ, bin, ev, fn, hasX, neg, num, same, simp, subst, tex, par } from '../math/expr';
import { calcSteps, norm } from '../math/calc';
import { Poly, Pt, deg, factorNode, lead, padd, pdiv, peval, pmul, pnode, pt, ptex, qpt, roots, rationalRoots, toPoly } from '../math/poly';
import { Piece, mkSet, mkTable, setTex, sortPts, tabStr, unionTex } from '../math/sets';
import { kvSteps, pr, tex2 } from './algebra';
import { D, Item, must, uniq } from './types';

// ---------- domen ----------
type Cond = { k: 'ne' | 'ge' | 'gt'; e: N; why: string };
export function conds(n: N, out: Cond[] = []): Cond[] {
  if (n.t === 'neg') conds(n.a, out);
  else if (n.t === 'bin') {
    if (n.op === '/' && hasX(n.b)) {
      if (n.b.t === 'fn' && n.b.n === 'sqrt') { out.push({ k: 'gt', e: n.b.args[0], why: 'korijen je u nazivniku: izraz pod korijenom ne smije biti negativan (korijen), a ni nula (nazivnik)' }); conds(n.a, out); conds(n.b.args[0], out); return out; }
      conds(n.a, out); conds(n.b, out);
      out.push({ k: 'ne', e: n.b, why: 'nazivnik ne smije biti nula, jer dijeljenje nulom nije definisano' });
      return out;
    }
    conds(n.a, out); conds(n.b, out);
  } else if (n.t === 'fn') {
    const u = n.args[n.args.length - 1];
    conds(u, out);
    if (n.n === 'sqrt' && hasX(u)) out.push({ k: 'ge', e: u, why: 'izraz pod kvadratnim korijenom mora biti nenegativan, jer kvadrat realnog broja nije negativan' });
    if (n.n === 'root' && hasX(u) && ev(n.args[0]) % 2 === 0) out.push({ k: 'ge', e: u, why: `korijen parnog stepena (${ev(n.args[0])}) postoji samo za nenegativan izraz` });
    if (['ln', 'lg', 'log'].includes(n.n) && hasX(u)) out.push({ k: 'gt', e: u, why: 'argument logaritma mora biti pozitivan, jer je stepen pozitivne baze uvijek pozitivan' });
  }
  return out;
}
const SG = { ne: '\\ne', ge: '\\ge', gt: '>' } as const;
const holds = (c: Cond) => (x: number) => { const v = at(c.e, x); return isFinite(v) && (c.k === 'ne' ? Math.abs(v) > 1e-9 : c.k === 'gt' ? v > 1e-9 : v >= -1e-9); };
export function fracOf(e: N): [Poly, Poly] | null { if (e.t === 'bin' && e.op === '/') { const a = toPoly(e.a), b = toPoly(e.b); return a && b ? [a, b] : null; } return null; }
function solveCond(c: Cond, hints: any[]): { pts: Pt[]; set: Piece[]; steps: string[] } {
  const s: string[] = [], e = c.e, sg = SG[c.k], h = hints.find((k) => tex(k[0]) === tex(e));
  let pts: Pt[] = [];
  const p = toPoly(e), fr = fracOf(e);
  s.push(`Uslov: $${tex(e)}${sg} 0$ – ${c.why}.`);
  if (h) { pts = h[1].map(pt); if (h[2]) s.push(h[2]); if (c.k !== 'ne' && pts.length) s.push(tabStr(mkTable(pts, [{ l: tex(e), f: (x) => at(e, x) }]))); }
  else if (p && deg(p) === 1) {
    const r = p[0].mul(new Q(-1)).div(p[1]); pts = [qpt(r)];
    const flip = p[1].n < 0 && c.k !== 'ne';
    const one = p[1].n === 1 && p[1].d === 1, rhs = p[0].mul(new Q(-1));
    s.push(`${p[0].zero ? '' : `Prebacimo slobodni član: $${ptex([new Q(0), p[1]])}${sg} ${rhs.tex}$. `}${one ? (p[0].zero ? `Dakle $x${sg} ${r.tex}$.` : 'To je rješenje uslova.') : `Podijelimo sa $${p[1].tex}$${flip ? ' – broj je negativan, pa se znak nejednakosti okreće' : ''}: $x${flip ? (c.k === 'ge' ? '\\le' : '<') : sg} ${r.tex}$.`}`);
  } else if (p) {
    const rs = roots(p); must(rs, 'nule ' + tex(e)); pts = rs;
    if (deg(p) === 2) s.push(`Tražimo nule izraza $${tex(e)}$.`, ...kvSteps(p)); else s.push(`Rastavimo na faktore: $${tex(e)}=${tex(factorNode(p))}$${rs.length ? `, nule su $${rs.map((r) => r.tex).join(',\\ ')}$` : ' – nema realnih nula'}.`);
    if (!rs.length) s.push(`Izraz nema realnih nula, pa ne mijenja znak. Za $x=0$ vrijednost je $${p[0].tex}$, dakle izraz je uvijek ${p[0].n > 0 ? 'pozitivan i uslov važi za svako $x$' : 'negativan'}.`);
    else if (c.k !== 'ne') s.push(tabStr(mkTable(pts, [{ l: tex(e), f: (x) => at(e, x) }])));
  } else if (fr) {
    const a = roots(fr[0]), b = roots(fr[1]); must(a && b, 'nule razlomka'); pts = [...a, ...b];
    s.push(`Razlomak mijenja znak u nulama brojnika ($${a.map((r) => r.tex).join(',\\ ') || '\\text{nema}'}$) i nazivnika ($${b.map((r) => r.tex).join(',\\ ') || '\\text{nema}'}$). Nule nazivnika se uvijek isključuju.`);
    s.push(tabStr(mkTable(pts, [{ l: tex(fr[0].length ? pnode(fr[0]) : e), f: (x) => at(pnode(fr[0]), x) }, { l: ptex(fr[1]), f: (x) => at(pnode(fr[1]), x) }, { l: tex(e), f: (x) => at(e, x) }])));
  } else must(false, 'nema postupka za uslov ' + tex(e));
  const set = mkSet(pts, holds(c));
  if (!(p && deg(p) === 1)) s.push(`Rješenje uslova: $x\\in ${setTex(set)}$.`);
  return { pts, set, steps: s };
}
export function domainOf(f: string, hints: any[] = []) {
  const cs = conds(P(f)).filter((c, i, l) => l.findIndex((d) => tex(d.e) === tex(c.e) && d.k === c.k) === i);
  const sol = cs.map((c) => solveCond(c, hints)), pts = sol.flatMap((k) => k.pts);
  const set = mkSet(pts, (x) => cs.every((c) => holds(c)(x)));
  // provjera: skup se mora poklapati s tačkama u kojima se funkcija zaista može izračunati
  for (let x = -12.03; x < 12; x += 0.171) { const inD = cs.every((c) => holds(c)(x)); must(inD === isFinite(at(f, x)), `domen ${f} u x=${x}`); }
  return { cs, sol, pts, set };
}
const flipEnds = (s: Piece[]) => s.map((p) => ({ ...p, lc: p.lo ? !p.lc : false, hc: p.hi ? !p.hc : false }));

// ---------- limesi ----------
/** Numerička provjera limesa. */
export function checkLim(f: (x: number) => number, a: string, want: number) {
  const A = a.replace(/[+-]$/, ''), side = /\+$/.test(a) ? [1] : /-$/.test(a) && a !== '-oo' ? [-1] : [1, -1];
  const inf = a === 'oo' || a === '-oo';
  const vals = inf ? [60, 300, 3000, 1e6, 1e8].map((x) => f(a === 'oo' ? x : -x)).filter(isFinite) : side.map((s) => f(ev(P(A)) + s * 2e-5));
  const v = inf ? [vals[vals.length - 1]] : vals;
  for (const w of v) must(isFinite(want) ? Math.abs(w - want) < 0.02 * (1 + Math.abs(want)) : Math.sign(w) === Math.sign(want) && Math.abs(w) > 3, `limes u ${a}: ${w} umjesto ${want}`);
}
const LIM = (a: string, body: string) => `\\lim_{x\\to ${a === 'oo' ? '+\\infty' : a === '-oo' ? '-\\infty' : a.replace(/^(.*)([+-])$/, (_, m, s) => `${tex(m)}^${s}`).replace(/^([^\\^]*)$/, (m) => tex(m))}} ${body}`;
const oneOf = (t: string, l: [string, string][]) => uniq(D(t), l.map(([a, b]) => [D(a), b] as [string, string])).slice(0, 3);

const F: Record<string, (...a: any[]) => Item> = {
  domen(f: string, hints: any[] = []) {
    const { cs, sol, set, pts } = domainOf(f, hints), t = setTex(set);
    const steps = cs.length ? [`Pregledamo „opasna mjesta“: ${cs.length === 1 ? 'postoji jedan uslov' : `postoje ${cs.length} uslova`}.`, ...sol.flatMap((s, i) => s.steps.map((k, j) => (cs.length > 1 && j === 0 ? `**${i + 1}.** ` : '') + k)), ...(cs.length > 1 ? [`Svi uslovi moraju važiti istovremeno, pa uzimamo presjek: $D_f=${t}$.`] : [])] : ['Nema nazivnika s $x$, parnih korijena ni logaritama, pa nema ograničenja.'];
    const w: [string, string][] = [];
    const add = (s: Piece[], y: string) => w.push([D(setTex(s)), y]);
    if (cs.length > 1) cs.forEach((c, i) => add(mkSet(pts, (x) => cs.every((d, j) => j === i || holds(d)(x))), `Zaboravljen je uslov $${tex(c.e)}${SG[c.k]}0$.`));
    if (cs.length) {
      add(flipEnds(set), 'Pogrešno su određene zagrade: provjeri da li krajevi pripadaju domenu.');
      add(mkSet(pts, (x) => !cs.every((c) => holds(c)(x))), 'Ovo je skup na kojem funkcija NIJE definisana.');
      add(mkSet([], () => true), 'Postoji ograničenje – pogledaj nazivnike, parne korijene i logaritme.');
      add(mkSet(pts.map((p) => ({ v: -p.v, tex: tex(simp(neg(p.e))), e: neg(p.e) })), (x) => cs.every((c) => holds(c)(-x))), 'Greška u predznaku pri rješavanju uslova.');
    } else w.push(['$[0,\\ +\\infty)$', 'Nema korijena parnog stepena.'], ['$\\mathbb{R}\\setminus\\{0\\}$', 'Nema nazivnika s $x$.'], ['$(0,\\ +\\infty)$', 'Nema logaritma.']);
    return { q: `Odredi domen funkcije $f(x)=${tex(f)}$.`, steps, a: D('D_f=' + t), wrong: uniq(D('D_f=' + t), w.map(([a, b]) => [D('D_f=' + a.slice(1, -1)), b] as [string, string])).slice(0, 3) };
  },
  nule(f: string, zeros: string[] = [], txt = '') {
    const n = P(f), p = toPoly(n), fr = fracOf(n), s: string[] = ['Nule su rješenja jednačine $f(x)=0$ koja pripadaju domenu.'];
    let zs: Pt[];
    if (p) { zs = roots(p)!; if (deg(p) === 2) s.push(...kvSteps(p)); else s.push(`Rastavimo na faktore: $${tex(n)}=${tex(factorNode(p))}$.`, 'Proizvod je nula kada je barem jedan faktor nula.'); }
    else if (fr) {
      const a = roots(fr[0])!, b = roots(fr[1])!;
      s.push('Razlomak je nula kada je brojnik nula, a nazivnik različit od nule.', `Brojnik: $${ptex(fr[0])}=0$ ${a.length ? `za $x\\in\\{${a.map((r) => r.tex).join(';\\ ')}\\}$` : 'nema realnih rješenja'}.`, `Nazivnik je nula za ${b.length ? `$x\\in\\{${b.map((r) => r.tex).join(';\\ ')}\\}$ – te vrijednosti nisu u domenu` : 'nijedno realno $x$'}.`);
      zs = a.filter((r) => !b.some((q) => Math.abs(q.v - r.v) < 1e-9));
      if (zs.length < a.length) s.push('Jedna nula brojnika je isključena domenom, pa nije nula funkcije.');
    } else { zs = zeros.map(pt); zs.forEach((z) => must(Math.abs(at(n, z.v)) < 1e-8, 'nula ' + f)); s.push(...(Array.isArray(txt) ? txt : [txt])); scan(n, zs); }
    const y0 = simp(subst(n, 'x', num(0))), yv = at(n, 0), t = zs.length ? `x\\in\\left\\{${zs.map((z) => z.tex).join(';\\ ')}\\right\\}` : '\\text{nema nula}';
    s.push(isFinite(yv) ? `Presjek s y-osom: $f(0)=${tex(y0)}$, tačka $(0,\\ ${tex(y0)})$.` : 'Broj $0$ nije u domenu, pa graf ne siječe y-osu.', zs.length ? `Presjeci s x-osom: $${zs.map((z) => `(${z.tex},\\ 0)`).join(',\\ ')}$.` : 'Graf ne siječe x-osu.');
    const all = fr ? [...roots(fr[0])!, ...roots(fr[1])!] : zs;
    return { q: `Odredi nule i presjeke s osama funkcije $f(x)=${tex(f)}$.`, steps: s, a: D(t), ans: zs.length ? zs.map((z) => tex2(z.e)).join(';') : undefined, wrong: uniq(D(t), [[D(`x\\in\\left\\{${sortPts(all.map((z) => ({ ...z, v: -z.v, tex: tex(simp(neg(z.e))) }))).map((z) => z.tex).join(';\\ ')}\\right\\}`), 'Predznaci su obrnuti: iz $x-a=0$ slijedi $x=a$.'], [D(`x\\in\\left\\{${sortPts(all).map((z) => z.tex).join(';\\ ')}\\right\\}`), 'Uključene su i vrijednosti koje nisu u domenu.'], [zs.length ? '$\\text{nema nula}$' : '$x=0$', zs.length ? 'Jednačina $f(x)=0$ ima rješenja u domenu.' : 'Provjeri uvrštavanjem: $f(0)$ nije nula ili nije definisano.'], ...(isFinite(yv) && Math.abs(yv) > 1e-9 ? [[D(`x=${tex(y0)}`), 'To je presjek s y-osom, a ne nula.'] as [string, string]] : []), [D(`x\\in\\{0;\\ 1\\}`), 'Uvrštavanjem se vidi da to nisu nule.']]).slice(0, 3) };
  },
  /** znak funkcije; za racionalne/polinome automatski */
  znak(f: string, points?: string[], txt = '') {
    const n = P(f), p = toPoly(n), fr = fracOf(n), s: string[] = [];
    const z = p ? roots(p)! : fr ? [...roots(fr[0])!, ...roots(fr[1])!] : points!.map(pt);
    if (p) s.push(`Rastavimo na faktore: $f(x)=${tex(factorNode(p))}$.`); else if (fr) s.push(`Rastavimo brojnik i nazivnik: $f(x)=${tex(bin('/', factorNode(fr[0]), factorNode(fr[1])))}$.`); else if (txt) s.push(txt);
    s.push(z.length ? `Znak se može promijeniti samo u nulama ili u prekidima: $${sortPts(z).map((k) => k.tex).join(',\\ ')}$. Te tačke dijele osu na intervale; u svakom uvrstimo jednu probnu vrijednost.` : 'Nema nula ni prekida, pa funkcija ima stalan znak. Dovoljno je provjeriti jednu vrijednost, npr. $x=0$.', tabStr(mkTable(z, [{ l: 'f(x)', f: (x) => at(n, x) }])));
    scan(n, z);
    const pos = setTex(mkSet(z, (x) => at(n, x) > 1e-9)), ng = setTex(mkSet(z, (x) => at(n, x) < -1e-9));
    const ans = (a: string, b: string) => `$f(x)>0$ za $x\\in ${a}$; $f(x)<0$ za $x\\in ${b}$`, t = ans(pos, ng);
    return { q: `Odredi znak funkcije $f(x)=${tex(f)}$.`, steps: s, a: t, wrong: uniq(t, [[ans(ng, pos), 'Zamijenjeni su pozitivni i negativni intervali – provjeri probnom vrijednošću.'], [ans('\\mathbb{R}', '\\varnothing'), 'Funkcija nije svuda pozitivna; pogledaj tabelu.'], [ans('(0,\\ +\\infty)', '(-\\infty,\\ 0)'), 'Znak funkcije nije isto što i znak od $x$.'], [ans('\\varnothing', '\\mathbb{R}'), 'Funkcija nije svuda negativna.']]).slice(0, 3) };
  },
  par(f: string, sred?: string) {
    const n = P(f), m = simp(subst(n, 'x', neg(P('x')))), sub = subst(n, 'x', neg(P('x')));
    const isPar = same(m, n), isNep = same(m, neg(n));
    const dom = [...Array(60)].map((_, i) => 0.13 + i * 0.17), sym = dom.every((x) => isFinite(at(n, x)) === isFinite(at(n, -x)));
    const r = !sym ? 'ni parna ni neparna' : isPar ? 'parna' : isNep ? 'neparna' : 'ni parna ni neparna';
    const s = ['Parnost ispitujemo računanjem $f(-x)$. Prvo mora biti simetričan domen: uz svako $x$ mora pripadati i $-x$.'];
    if (!sym) s.push('Domen ove funkcije nije simetričan u odnosu na nulu, pa funkcija ne može biti ni parna ni neparna.');
    else {
      s.push(`Domen je simetričan. Svako $x$ zamijenimo sa $-x$: $$f(-x)=${tex(sub)}$$`);
      if (sred) { must(same(sred, m), 'par ' + f); s.push(`Sredimo: $f(-x)=${tex(sred)}$.`); } else if (tex(m) !== tex(sub)) s.push(`Sredimo (paran stepen „pojede“ minus, neparan ga propusti): $f(-x)=${tex(m)}$.`);
      s.push(isPar ? 'Dobili smo $f(-x)=f(x)$, pa je funkcija parna – graf je simetričan u odnosu na y-osu.' : isNep ? 'Dobili smo $f(-x)=-f(x)$, pa je funkcija neparna – graf je simetričan u odnosu na koordinatni početak.' : 'Rezultat nije jednak ni $f(x)$ ni $-f(x)$, pa funkcija nije ni parna ni neparna.');
    }
    const why: Record<string, string> = { parna: 'Za parnu bi moralo biti $f(-x)=f(x)$ za svako $x$ iz domena.', neparna: 'Za neparnu bi moralo biti $f(-x)=-f(x)$ za svako $x$ iz domena.', 'ni parna ni neparna': 'Računanjem $f(-x)$ dobija se tačno jedan od traženih odnosa.', 'i parna i neparna': 'To je moguće samo za funkciju $f(x)=0$.' };
    return { q: `Ispitaj parnost funkcije $f(x)=${tex(f)}$.`, steps: s, a: r, wrong: Object.entries(why).filter(([k]) => k !== r) as [string, string][] };
  },
  limdir(f: string, a: string) {
    const sub = norm(subst(P(f), 'x', P(a))), { steps, r } = calcSteps(sub);
    checkLim((x) => at(f, x), a, ev(r));
    const q = asQ(r), t = tex(r);
    return { q: `Izračunaj $${LIM(a, par0(f))}$.`, steps: [`Funkcija je u tački $x=${tex(a)}$ definisana i neprekidna (elementarna funkcija), pa limes dobijamo direktnim uvrštavanjem: $$${tex(sub)}$$`, ...steps, `Limes je $${t}$.`], a: D(t), ans: tex2(r), wrong: oneOf(t, q ? [[q.mul(new Q(-1)).tex, 'Greška u predznaku pri uvrštavanju.'], ['\\text{ne postoji}', 'Funkcija je neprekidna u toj tački, pa limes postoji.'], [q.add(new Q(1)).tex, 'Računska greška pri uvrštavanju.'], ['0', 'Uvrštavanje ne daje nulu.']] : [['\\text{ne postoji}', 'Funkcija je neprekidna u toj tački, pa limes postoji.'], ['0', 'Uvrštavanje ne daje nulu.'], ['+\\infty', 'Nazivnik ne teži nuli.']]) };
  },
  /** 0/0 za polinome: rastavljanje i skraćivanje */
  limfak(a: string, b: string, x0: number | string) {
    let A = toPoly(a)!, B = toPoly(b)!;
    const r = asQ(P(String(x0)))!, lin: Poly = [r.mul(new Q(-1)), new Q(1)], L = LIM(r.str, '');
    must(peval(A, r).zero && peval(B, r).zero, 'limfak nije 0/0');
    const s = [`Uvrštavanje: brojnik $${peval(A, r).tex}$, nazivnik $${peval(B, r).tex}$. Dobili smo neodređeni oblik $\\frac00$ – to nije rezultat, nego znak da treba preurediti izraz.`, `Pošto se oba polinoma anuliraju za $x=${r.tex}$, oba imaju faktor $(${ptex(lin)})$.`];
    s.push(`Rastavimo brojnik: $${tex(a)}=${tex(factorNode(A))}$.`, `Rastavimo nazivnik: $${tex(b)}=${tex(factorNode(B))}$.`);
    let k = 0;
    while (peval(A, r).zero && peval(B, r).zero) { A = pdiv(A, lin)[0]; B = pdiv(B, lin)[0]; k++; }
    must(!peval(B, r).zero, 'limfak beskonačan');
    const A1 = factorNode(A), B1 = factorNode(B), v = peval(A, r).div(peval(B, r)), red = deg(B) === 0 && B[0].eq(new Q(1)) ? A1 : bin('/', A1, B1);
    s.push(`Kod limesa $x$ teži ka $${r.tex}$, ali **nije jednako** $${r.tex}$. Zato je $${ptex(lin)}\\ne0$ i smijemo skratiti zajednički faktor ($${ptex(lin)}$${k > 1 ? ` na stepen ${k}` : ''}): $$${L}${tex(bin('/', P(a), P(b)))}=${L}${par0(red)}$$`, `Sada uvrstimo $x=${r.tex}$: brojnik $${peval(A, r).tex}$, nazivnik $${peval(B, r).tex}$, pa je limes $${v.tex}$.`);
    checkLim((x) => at(a, x) / at(b, x), r.str, v.v);
    return { q: `Izračunaj $${LIM(r.str, tex(bin('/', P(a), P(b))))}$.`, steps: s, a: D(v.tex), ans: v.str, wrong: oneOf(v.tex, [['0', 'Brojnik teži nuli, ali i nazivnik teži nuli – oblik $\\frac00$ nije nula.'], ['\\text{ne postoji}', 'Oblik $\\frac00$ ne znači da limes ne postoji, nego da izraz treba preurediti.'], [v.mul(new Q(-1)).tex, 'Provjeri predznake u rastavu na faktore.'], ['1', '$\\frac00$ nije $1$.'], [v.zero ? '2' : new Q(1).div(v).tex, 'Zamijenjeni su brojnik i nazivnik.']]) };
  },
  /** (sqrt(px+q)-c)/(x-a) */
  limkor(p: number, q: number, c: number, a: number) {
    must(p * a + q === c * c, 'limkor');
    const R = tex(`sqrt(${ptexA([new Q(q), new Q(p)])})`), xa = ptex([new Q(-a), new Q(1)]), v = new Q(p, 2 * c), L = LIM(String(a), ''), pf = p === 1 ? '' : p === -1 ? '-' : `${p}`;
    checkLim((x) => (Math.sqrt(p * x + q) - c) / (x - a), String(a), v.v);
    return { q: `Izračunaj $${LIM(String(a), `\\frac{${R}-${c}}{${xa}}`)}$.`, steps: [`Uvrštavanje $x=${a}$: $\\frac{\\sqrt{${c * c}}-${c}}{0}=\\frac00$ – neodređeni oblik.`, `Brojnik sadrži korijen, pa proširujemo konjugovanim izrazom $${R}+${c}$: $$${L}\\frac{${R}-${c}}{${xa}}\\cdot\\frac{${R}+${c}}{${R}+${c}}$$`, `U brojniku je razlika kvadrata: $\\left(${R}\\right)^2-${c}^2=${ptex([new Q(q), new Q(p)])}-${c * c}=${ptex([new Q(q - c * c), new Q(p)])}=${pf ? `${pf}(${xa})`.replace('-(', '-(') : xa}$.`, `Kako je $x\\ne ${a}$, skratimo faktor $${xa}$: $$${L}\\frac{${p}}{${R}+${c}}$$`, `Uvrstimo $x=${a}$: $\\frac{${p}}{${c}+${c}}=${v.tex}$.`], a: D(v.tex), ans: v.str, wrong: oneOf(v.tex, [['0', 'Oblik $\\frac00$ nije nula.'], [new Q(p, c).tex, 'U nazivniku ostaje zbir $c+c=2c$, a ne samo $c$.'], ['\\text{ne postoji}', '$\\frac00$ treba preurediti racionalizacijom.'], [new Q(2 * c, p).tex, 'Rezultat je obrnut.']]) };
  },
  /** P/Q kad x -> ±oo */
  limbes(a: string, b: string, dir: 'oo' | '-oo' = 'oo') {
    const A = toPoly(a)!, B = toPoly(b)!, m = deg(A), n = deg(B), k = Math.max(m, n), xk = k === 1 ? 'x' : `x^{${k}}`, sgn = dir === 'oo' ? 1 : -1, c = lead(A).div(lead(B));
    const terms = (p: Poly, d: number) => p.map((q, i) => [q, i] as const).filter(([q]) => !q.zero).reverse().map(([q, i], j) => { const e = d - i, ab = new Q(Math.abs(q.n), q.d).tex, z = q.n < 0 ? '-' : j ? '+' : ''; return z + (e === 0 ? ab : e > 0 ? `\\frac{${ab}}{x${e > 1 ? `^{${e}}` : ''}}` : `${ab === '1' ? '' : ab}x${e < -1 ? `^{${-e}}` : ''}`); }).join('');
    const s = [`Vodeći član brojnika ima stepen ${m}, a nazivnika stepen ${n}. Oba izraza po iznosu rastu neograničeno, pa je oblik $\\frac{\\infty}{\\infty}$.`];
    let t: string, v: number, ans: string | undefined;
    s.push(`Podijelimo brojnik i nazivnik najvećim stepenom nazivnika $${n === 1 ? 'x' : `x^{${n}}`}$: $$${LIM(dir, `\\frac{${terms(A, n)}}{${terms(B, n)}}`)}$$`, `Svaki razlomak oblika $\\frac{c}{x^r}$ ($r>0$) teži nuli, jer konstantu dijelimo sve većim brojem.`);
    if (m === n) { t = c.tex; v = c.v; ans = c.str; s.push(`Ostaje količnik vodećih koeficijenata: $\\frac{${lead(A).tex}}{${lead(B).tex}}=${t}$.`); }
    else if (m < n) { t = '0'; v = 0; ans = '0'; s.push('Brojnik teži nuli, a nazivnik konstanti različitoj od nule, pa je limes $0$.'); }
    else { const up = c.v * (sgn < 0 && (m - n) % 2 ? -1 : 1) > 0; t = up ? '+\\infty' : '-\\infty'; v = up ? Infinity : -Infinity; s.push(`Nazivnik teži ka $${lead(B).tex}$, a brojnik se ponaša kao $${ptex(Array.from({ length: m - n + 1 }, (_, i) => (i === m - n ? lead(A) : new Q(0))))}$. Za $x\\to${dir === 'oo' ? '+' : '-'}\\infty$ količnik teži ka $${t}$.`); }
    checkLim((x) => at(a, x) / at(b, x), dir, v);
    return { q: `Izračunaj $${LIM(dir, tex(bin('/', P(a), P(b))))}$.`, steps: s, a: D(t), ans, wrong: oneOf(t, [['0', 'Nula se dobija samo ako je stepen brojnika manji od stepena nazivnika.'], ['+\\infty', 'Beskonačno se dobija samo ako je stepen brojnika veći; predznak zavisi od vodećih koeficijenata.'], ['-\\infty', 'Provjeri predznak vodećih članova i smjer $x$.'], [c.tex, 'Količnik vodećih koeficijenata je limes samo kad su stepeni jednaki.'], ['1', '$\\frac{\\infty}{\\infty}$ nije $1$.']]) };
  },
  /** jednostrani limes c/0 */
  limjed(f: string, a: string, side: '+' | '-') {
    const n = P(f) as any, A = ev(P(a)), h = side === '+' ? 1e-6 : -1e-6, nv = at(n.a, A), dv = at(n.b, A + h), up = nv / dv > 0, t = up ? '+\\infty' : '-\\infty';
    must(Math.abs(at(n.b, A)) < 1e-9 && Math.abs(nv) > 1e-9, 'limjed');
    const nt = tex(calcSteps(norm(subst(n.a, 'x', P(a)))).r), ex = simp(bin(side, P(a), P('1/10')));
    return { q: `Izračunaj $${LIM(a + side, tex(f))}$.`, steps: [`Brojnik teži ka $${nt}$ – broj različit od nule i ${nv > 0 ? 'pozitivan' : 'negativan'}.`, `Nazivnik teži nuli. Kojeg je znaka? Uzmemo $x$ malo ${side === '+' ? 'veće' : 'manje'} od $${tex(a)}$, npr. $x=${tex(ex)}$: nazivnik je ${dv > 0 ? 'pozitivan' : 'negativan'} ($0^${dv > 0 ? '+' : '-'}$).`, `${nv > 0 ? 'Pozitivan' : 'Negativan'} broj podijeljen sve manjim ${dv > 0 ? 'pozitivnim' : 'negativnim'} brojem po iznosu raste bez granice, a znak je ${up ? 'plus' : 'minus'}: $\\frac{${nt}}{0^${dv > 0 ? '+' : '-'}}=${t}$.`], a: D(t), wrong: oneOf(t, [[up ? '-\\infty' : '+\\infty', 'Pogrešan znak nazivnika blizu tačke.'], ['0', 'Broj podijeljen malim brojem je velik, a ne mali.'], [nt, 'Nazivnik koji teži nuli se ne može zanemariti.']]) };
  },
  /** oblik: s: sin(kx)/(mx), ss: sin(kx)/sin(mx), t: tg(kx)/(mx), c: (1-cos kx)/x^2 */
  limtrig(ty: 's' | 'ss' | 't' | 'c', k: number, m = 1) {
    const K = k === 1 ? 'x' : `${k}x`, M = m === 1 ? 'x' : `${m}x`, q = new Q(k, m);
    const L = '\\lim_{x\\to 0}';
    if (ty === 'c') {
      const r = new Q(k * k, 2);
      checkLim((x) => (1 - Math.cos(k * x)) / (x * x), '0', r.v);
      return { q: `Izračunaj $${L}\\frac{1-\\cos ${K}}{x^2}$.`, steps: ['Uvrštavanje: $\\frac{1-1}{0}=\\frac00$.', `Proširimo sa $1+\\cos ${K}$: brojnik postaje $1-\\cos^2 ${K}=\\sin^2 ${K}$ (osnovni identitet $\\sin^2t+\\cos^2t=1$).`, `$$${L}\\frac{\\sin^2 ${K}}{x^2(1+\\cos ${K})}=${L}\\left(\\frac{\\sin ${K}}{x}\\right)^2\\cdot\\frac{1}{1+\\cos ${K}}$$`, `$${L}\\frac{\\sin ${K}}{x}=${k}$ (specijalni limes), a $1+\\cos ${K}\\to 2$.`, `Limes je $${k}^2\\cdot\\frac12=${r.tex}$.`], a: D(r.tex), ans: r.str, wrong: oneOf(r.tex, [['0', '$\\frac00$ nije nula.'], [String(k * k), 'Zaboravljen je faktor $\\frac{1}{1+\\cos}\\to\\frac12$.'], [new Q(k, 2).tex, 'Količnik $\\frac{\\sin kx}{x}$ je kvadriran, pa se pojavljuje $k^2$.'], ['1', 'Ovo nije osnovni limes sinusa.']]) };
    }
    const b = ty === 't' ? `\\frac{\\operatorname{tg} ${K}}{${M}}` : ty === 's' ? `\\frac{\\sin ${K}}{${M}}` : `\\frac{\\sin ${K}}{\\sin ${M}}`;
    const f = (x: number) => (ty === 't' ? Math.tan(k * x) / (m * x) : ty === 's' ? Math.sin(k * x) / (m * x) : Math.sin(k * x) / Math.sin(m * x));
    checkLim(f, '0', q.v);
    const s = ['Uvrštavanje daje $\\frac00$. Koristimo specijalni limes $\\lim_{t\\to0}\\frac{\\sin t}{t}=1$.'];
    if (ty === 's') s.push(`U nazivniku nam treba isti izraz kao pod sinusom, tj. $${K}$. Zato napišemo $$\\frac{\\sin ${K}}{${M}}=\\frac{\\sin ${K}}{${K}}\\cdot\\frac{${K}}{${M}}$$`, `Prvi faktor teži ka $1$ (za $t=${K}\\to0$), a drugi je $\\frac{${K}}{${M}}=${q.tex}$.`);
    if (ty === 'ss') s.push(`Brojnik i nazivnik „podmetnemo“: $$\\frac{\\sin ${K}}{\\sin ${M}}=\\frac{\\sin ${K}}{${K}}\\cdot\\frac{${M}}{\\sin ${M}}\\cdot\\frac{${K}}{${M}}$$`, `Prva dva faktora teže ka $1$, a treći je $${q.tex}$.`);
    if (ty === 't') s.push(`Tangens je $\\frac{\\sin}{\\cos}$: $$\\frac{\\operatorname{tg} ${K}}{${M}}=\\frac{\\sin ${K}}{${K}}\\cdot\\frac{1}{\\cos ${K}}\\cdot\\frac{${K}}{${M}}$$`, `$\\frac{\\sin ${K}}{${K}}\\to1$, $\\cos ${K}\\to\\cos0=1$, a zadnji faktor je $${q.tex}$.`);
    s.push(`Limes je $${q.tex}$.`);
    return { q: `Izračunaj $${L}${b}$.`, steps: s, a: D(q.tex), ans: q.str, wrong: oneOf(q.tex, [['1', 'Limes je $1$ samo ako je izraz pod sinusom isti kao u nazivniku.'], ['0', '$\\frac00$ nije nula.'], [new Q(m, k).tex, 'Količnik koeficijenata je obrnut.'], ['\\text{ne postoji}', 'Limes postoji – primijeni specijalni limes.']]) };
  },
  /** (1+a/x)^(bx) */
  lime(a: number, b: number) {
    const e = a * b, t = e === 1 ? 'e' : `e^{${e}}`, A = a < 0 ? `1-\\frac{${-a}}{x}` : `1+\\frac{${a}}{x}`, B = b === 1 ? 'x' : `${b}x`;
    checkLim((x) => (1 + a / (x * 1e4)) ** (b * x * 1e4), 'oo', Math.exp(e));
    return { q: `Izračunaj $\\lim_{x\\to+\\infty}\\left(${A}\\right)^{${B}}$.`, steps: ['Baza teži ka $1$, a eksponent ka $\\infty$: neodređeni oblik $1^\\infty$ (nije $1$!).', 'Koristimo $\\lim_{t\\to\\infty}\\left(1+\\frac1t\\right)^t=e$.', `Da dobijemo $\\frac1t$, uzmemo $t=${a === 1 ? 'x' : a === -1 ? '-x' : `\\frac{x}{${a}}`}$, tj. $x=${a === 1 ? '' : a === -1 ? '-' : a}t$. Eksponent je tada $${B}=${e === 1 ? '' : e === -1 ? '-' : e}t$.`, `$$\\lim\\left(1+\\frac1t\\right)^{${e === 1 ? '' : e === -1 ? '-' : e}t}=\\left[\\lim\\left(1+\\frac1t\\right)^t\\right]^{${e}}=${t}$$`, ...(a < 0 ? ['Napomena: isti osnovni limes važi i za $t\\to-\\infty$.'] : [])], a: D(t), ans: `e^(${e})`, wrong: oneOf(t, [['1', 'Oblik $1^\\infty$ je neodređen.'], ['+\\infty', 'Baza teži ka $1$, pa rast nije neograničen.'], [`e^{${a + b}}`, 'Koeficijenti se množe, ne sabiraju.'], [`e^{${-e}}`, 'Pogrešan predznak eksponenta.']]) };
  },
  /** L'Hôpital: num/den, tačka, broj primjena, vrijednost */
  limlh(a: string, b: string, x0: string, k: number, v: string, oblik = '\\frac00') {
    let A = P(a), B = P(b);
    const s = [`Provjera uslova: brojnik i nazivnik daju neodređeni oblik $${oblik}$, pa smijemo primijeniti L'Hôpitalovo pravilo: $\\lim\\frac fg=\\lim\\frac{f'}{g'}$ (posebno deriviramo brojnik, posebno nazivnik – **nije** pravilo količnika!).`];
    for (let i = 0; i < k; i++) {
      const A1 = D1(A), B1 = D1(B);
      if (oblik === '\\frac00' && x0 !== 'oo' && x0 !== '-oo') { const z = ev(P(x0.replace(/[+-]$/, ''))); must(Math.abs(at(A, z)) < 1e-9 && Math.abs(at(B, z)) < 1e-9, `LH oblik nije 0/0 (${a})/(${b}) korak ${i}`); }
      s.push(`${k > 1 ? `**${i + 1}. primjena.** ` : ''}Izvod brojnika: $\\left(${tex(A)}\\right)'=${tex(A1)}$. Izvod nazivnika: $\\left(${tex(B)}\\right)'=${tex(B1)}$.`, `$$${LIM(x0, tex(bin('/', A1, B1)))}$$`);
      A = A1; B = B1;
      if (i < k - 1) s.push(`Opet je neodređeni oblik $${oblik}$, pa pravilo primjenjujemo još jednom.`);
    }
    const r = simp(bin('/', A, B));
    if (tex(r) !== tex(bin('/', A, B))) s.push(`Uprostimo: $${LIM(x0, par0(r))}$.`);
    s.push(v.includes('oo') ? `Vrijednost više nije neodređena: limes je $${tex(v)}$.` : `Sada limes nije neodređen: vrijednost je $${tex(v)}$.`);
    checkLim((x) => ev(A, { x }) / ev(B, { x }), x0, ev(P(v)));
    const q = asQ(P(v));
    return { q: `Izračunaj $${LIM(x0, tex(bin('/', P(a), P(b))))}$.`, steps: s, a: T(v), ans: v.includes('oo') ? undefined : v, wrong: oneOf(tex(v), [['0', 'Neodređeni oblik nije nula – treba derivirati brojnik i nazivnik.'], ['1', `$${oblik}$ nije $1$.`], ['\\text{ne postoji}', 'L\'Hôpitalovo pravilo daje određenu vrijednost.'], [q && !q.zero ? q.mul(new Q(2)).tex : '+\\infty', 'Provjeri izvode brojnika i nazivnika.']]) };
  },
  /** komadno zadana: f1 za x<a, vrijednost fa, f2 za x>a */
  nepr(f1: string, f2: string, a: string, fa: string) {
    const l = calcSteps(norm(subst(P(f1), 'x', P(a)))), d = calcSteps(norm(subst(P(f2), 'x', P(a)))), w = calcSteps(fa), A = tex(a);
    const L = ev(l.r), R = ev(d.r), V = ev(w.r), eq = Math.abs(L - R) < 1e-9, all = eq && Math.abs(L - V) < 1e-9;
    const r = all ? 'neprekidna' : eq ? 'uklonjivi prekid' : 'skokoviti prekid';
    const inl = Math.abs(at(f1, ev(P(a))) - V) < 1e-9 ? '\\le' : '<', inr = inl === '<' && Math.abs(R - V) < 1e-9 ? '\\ge' : '>';
    const rows = inl === '\\le' ? `${tex(f1)},& x\\le ${A}\\\\ ${tex(f2)},& x>${A}` : inr === '\\ge' ? `${tex(f1)},& x<${A}\\\\ ${tex(f2)},& x\\ge ${A}` : `${tex(f1)},& x<${A}\\\\ ${tex(fa)},& x=${A}\\\\ ${tex(f2)},& x>${A}`;
    return { q: `Ispitaj neprekidnost u $x=${A}$: $$f(x)=\\begin{cases}${rows}\\end{cases}$$`, steps: [`**Limes slijeva** (vrijednosti $x<${A}$, prva formula): $\\lim_{x\\to ${A}^-}f(x)=${tex(norm(subst(P(f1), 'x', P(a))))}=${tex(l.r)}$.`, `**Limes zdesna** (vrijednosti $x>${A}$, druga formula): $\\lim_{x\\to ${A}^+}f(x)=${tex(norm(subst(P(f2), 'x', P(a))))}=${tex(d.r)}$.`, `**Vrijednost u tački:** $f(${A})=${tex(w.r)}$.`, all ? 'Sva tri broja su jednaka, pa je funkcija neprekidna u toj tački.' : eq ? `Lijevi i desni limes su jednaki ($${tex(l.r)}$), ali je $f(${A})=${tex(w.r)}$ različito. Prekid je uklonjiv: dovoljno je promijeniti jednu vrijednost.` : `Lijevi i desni limes su konačni, ali različiti ($${tex(l.r)}\\ne${tex(d.r)}$). To je skokoviti prekid, veličina skoka je $${tex(simp(fn('abs', bin('-', d.r, l.r)))).replace(/\\left\||\\right\|/g, '|')}$.`], a: r, wrong: ([['neprekidna', 'Za neprekidnost moraju biti jednaki lijevi limes, desni limes i vrijednost u tački.'], ['uklonjivi prekid', 'Uklonjivi prekid ima jednake jednostrane limese koji se razlikuju od vrijednosti.'], ['skokoviti prekid', 'Skok postoji samo ako su jednostrani limesi konačni i različiti.'], ['beskonačni prekid', 'Oba jednostrana limesa su konačna.']] as [string, string][]).filter((k) => k[0] !== r) };
  },
  /** parametar k iz neprekidnosti u tački a (f1 i f2 linearni po k) */
  nparam(f1: string, f2: string, a: string) {
    const A = ev(P(a)), g = (f: string, k: number) => ev(P(f), { x: A, k }), c = (k: number) => g(f1, k) - g(f2, k), k0 = -c(0) / (c(1) - c(0));
    must(Math.abs(c(k0)) < 1e-9 && Math.abs(c(2) - (c(0) + 2 * (c(1) - c(0)))) < 1e-9, 'nparam');
    const q = new Q(Math.round(k0 * 60), 60), s1 = simp(subst(P(f1), 'x', P(a))), s2 = simp(subst(P(f2), 'x', P(a)));
    return { q: `Odredi $k$ tako da funkcija bude neprekidna: $$f(x)=\\begin{cases}${tex(f1)},& x\\le ${tex(a)}\\\\ ${tex(f2)},& x>${tex(a)}\\end{cases}$$`, steps: [`Obje formule su neprekidne na svojim intervalima, pa je jedina sumnjiva tačka spoj $x=${tex(a)}$.`, `Lijeva strana (i vrijednost u tački): $${tex(norm(subst(P(f1), 'x', P(a))))}=${tex(s1)}$.`, `Desni limes: $${tex(norm(subst(P(f2), 'x', P(a))))}=${tex(s2)}$.`, `Za neprekidnost moraju biti jednaki: $${tex(s1)}=${tex(s2)}$.`, `Rješavanjem po $k$: $k=${q.tex}$.`], a: D(`k=${q.tex}`), ans: q.str, wrong: oneOf(`k=${q.tex}`, [[`k=${q.mul(new Q(-1)).tex}`, 'Greška u predznaku pri rješavanju po $k$.'], [`k=${q.add(new Q(1)).tex}`, 'Računska greška pri izjednačavanju.'], [`k=${q.zero ? '2' : '0'}`, 'Za tu vrijednost lijevi i desni limes nisu jednaki.']]) };
  },
  /** vrste prekida racionalne funkcije */
  prekid(a: string, b: string) {
    const A = toPoly(a)!, B = toPoly(b)!, rs = rationalRoots(B), s = [`Rastavimo: $f(x)=${tex(bin('/', factorNode(A), factorNode(B)))}$. Prekidi su mogući samo u nulama nazivnika: $${rs.map((r) => r.r.tex).join(',\\ ')}$.`], out: string[] = [], sw: string[] = [];
    must(deg(B) === rs.reduce((k, r) => k + r.m, 0) || roots(B)!.length === rs.length, 'prekid');
    rs.sort((p, q) => p.r.v - q.r.v).forEach(({ r }) => {
      let A1 = A, B1 = B; const lin: Poly = [r.mul(new Q(-1)), new Q(1)];
      while (peval(A1, r).zero && peval(B1, r).zero) { A1 = pdiv(A1, lin)[0]; B1 = pdiv(B1, lin)[0]; }
      if (!peval(B1, r).zero) { const v = peval(A1, r).div(peval(B1, r)); s.push(`Za $x=${r.tex}$: faktor $(${ptex(lin)})$ se skraćuje, pa je limes konačan: $${v.tex}$. Funkcija u tački nije definisana, a limes postoji – **uklonjivi prekid** („rupa“ u tački $(${r.tex},\\ ${v.tex})$).`); out.push(`$x=${r.tex}$ uklonjiv`); sw.push(`$x=${r.tex}$ beskonačan`); }
      else { s.push(`Za $x=${r.tex}$: ${A1 === A ? 'brojnik nije nula' : 'nakon skraćivanja brojnik nije nula'}, a nazivnik teži nuli, pa je limes po iznosu beskonačan – **beskonačni prekid**.`); out.push(`$x=${r.tex}$ beskonačan`); sw.push(`$x=${r.tex}$ uklonjiv`); }
    });
    return { q: `Odredi tačke prekida i njihovu vrstu za $f(x)=${tex(bin('/', P(a), P(b)))}$.`, steps: s, a: out.join('; '), wrong: uniq(out.join('; '), [[sw.join('; '), 'Vrste su zamijenjene: uklonjiv je prekid kod kojeg se faktor skrati.'], [rs.map((r) => `$x=${r.r.tex}$ skokovit`).join('; '), 'Skok zahtijeva dva različita konačna jednostrana limesa.'], ['funkcija je neprekidna na $\\mathbb{R}$', 'U nulama nazivnika funkcija nije definisana.'], [rs.map((r) => `$x=${r.r.mul(new Q(-1)).tex}$ beskonačan`).join('; '), 'Pogrešno su određene nule nazivnika.']]).slice(0, 3) };
  },
  asim(a: string, b: string) {
    const A = toPoly(a)!, B = toPoly(b)!, r = asymptotes(A, B), t = r.ans;
    const f = bin('/', P(a), P(b));
    const w: [string, string][] = [];
    const neg1 = r.v.map((p) => `x=${p.mul(new Q(-1)).tex}`).join(',\\ ');
    if (r.v.length) w.push([`$${neg1 || ''}${r.other ? ',\\ ' + r.other : ''}$`, 'Pogrešan predznak: nazivnik $x-a$ je nula za $x=a$.']);
    w.push([`$${r.v.map((p) => `x=${p.tex}`).join(',\\ ')}${r.v.length ? ',\\ ' : ''}${r.other === 'y=0' ? 'y=1' : 'y=0'}$`, 'Pogrešno upoređeni stepeni brojnika i nazivnika.'], ['nema asimptota', 'Provjeri nule nazivnika i ponašanje za $x\\to\\pm\\infty$.']);
    if (r.other) w.push([`$${r.v.map((p) => `x=${p.tex}`).join(',\\ ') || 'x=0'}$`, 'Zaboravljena je asimptota u beskonačnosti.']);
    w.push([`$${r.v.map((p) => `y=${p.tex}`).join(',\\ ') || 'y=1'}$`, 'Vertikalna asimptota je pravac oblika $x=a$, a horizontalna $y=b$.']);
    return { q: `Odredi sve asimptote funkcije $f(x)=${tex(f)}$.`, steps: r.steps, a: t, wrong: uniq(t, w).slice(0, 3) };
  },
};
/** Asimptote racionalne funkcije s potpunim obrazloženjem. */
export function asymptotes(A: Poly, B: Poly): { steps: string[]; v: Q[]; other: string; ans: string } {
  const s: string[] = [], v: Q[] = [], rb = roots(B)!, vt: string[] = [];
  s.push(`**Vertikalne.** Nule nazivnika $${ptex(B)}$: ${rb.length ? `$x\\in\\{${rb.map((r) => r.tex).join(';\\ ')}\\}$` : 'nema realnih, pa nema vertikalnih asimptota'}.`);
  rb.forEach((p) => {
    const q = asQ(p.e);
    if (!q) { vt.push(`x=${p.tex}`); s.push(`U $x=${p.tex}$ brojnik nije nula, pa je $x=${p.tex}$ vertikalna asimptota.`); return; }
    let A1 = A, B1 = B; const lin: Poly = [q.mul(new Q(-1)), new Q(1)];
    while (peval(A1, q).zero && peval(B1, q).zero) { A1 = pdiv(A1, lin)[0]; B1 = pdiv(B1, lin)[0]; }
    if (!peval(B1, q).zero) { s.push(`Za $x=${q.tex}$ i brojnik je nula. Nakon skraćivanja limes je konačan ($${peval(A1, q).div(peval(B1, q)).tex}$), pa je tu „rupa“, a **nije** asimptota.`); return; }
    v.push(q); vt.push(`x=${q.tex}`);
    const g = (x: number) => A.reduceRight((m, c) => m * x + c.v, 0) / B.reduceRight((m, c) => m * x + c.v, 0), L = g(q.v - 1e-6) > 0 ? '+' : '-', R = g(q.v + 1e-6) > 0 ? '+' : '-';
    s.push(`Za $x=${q.tex}$: $\\lim_{x\\to ${q.tex}^-}f(x)=${L}\\infty$, $\\lim_{x\\to ${q.tex}^+}f(x)=${R}\\infty$, pa je $x=${q.tex}$ vertikalna asimptota.`);
  });
  const m = deg(A), n = deg(B); let other = '';
  if (m < n) { other = 'y=0'; s.push(`**Horizontalna.** Stepen brojnika (${m}) manji je od stepena nazivnika (${n}), pa je $\\lim_{x\\to\\pm\\infty}f(x)=0$: asimptota $y=0$ (x-osa).`); }
  else if (m === n) { other = `y=${lead(A).div(lead(B)).tex}`; s.push(`**Horizontalna.** Stepeni su jednaki (${m}), pa je limes količnik vodećih koeficijenata: $\\lim_{x\\to\\pm\\infty}f(x)=\\frac{${lead(A).tex}}{${lead(B).tex}}=${lead(A).div(lead(B)).tex}$, asimptota $${other}$.`); }
  else if (m === n + 1) {
    const [q, r] = pdiv(A, B); other = `y=${ptex(q)}`;
    must(padd(pmul(q, B), r).every((c, i) => c.eq(A[i] ?? new Q(0))), 'dijeljenje');
    const K = q[1], kx = Array.from({ length: 2 }, (_, i) => (i ? K : new Q(0)));
    const dif = padd(A, pmul(kx, B), -1);
    s.push(`**Horizontalne nema**, jer je stepen brojnika (${m}) veći od stepena nazivnika (${n}). Pošto je veći tačno za 1, postoji **kosa** asimptota $y=kx+n$.`, `$$k=\\lim_{x\\to\\pm\\infty}\\frac{f(x)}{x}=\\lim\\frac{${ptex(A)}}{${ptex(pmul(B, [new Q(0), new Q(1)]))}}=${K.tex}$$`, `$$n=\\lim_{x\\to\\pm\\infty}\\left[f(x)-kx\\right]=\\lim\\frac{${ptex(A)}-${par(tex(pnode(kx)))}\\cdot${par(ptex(B))}}{${ptex(B)}}=\\lim\\frac{${ptex(dif)}}{${ptex(B)}}=${q[0].tex}$$`, `Kosa asimptota: $${other}$. Provjera dijeljenjem polinoma: $f(x)=${ptex(q)}${deg(r) >= 0 ? `+\\frac{${ptex(r)}}{${ptex(B)}}` : ''}$, a ostatak teži nuli.`);
  } else s.push(`**Horizontalne i kose nema**: stepen brojnika (${m}) je za više od 1 veći od stepena nazivnika (${n}), pa je $\\lim_{x\\to\\pm\\infty}\\frac{f(x)}{x}$ beskonačan.`);
  const list = [...vt, ...(other ? [other] : [])];
  return { steps: s, v, other, ans: list.length ? `$${list.join(',\\ ')}$` : 'nema asimptota' };
}
/** Provjerava da izraz ne mijenja znak nigdje osim u navedenim tačkama. */
export function scan(e: N, pts: Pt[], inD: (x: number) => boolean = () => true) {
  let px = NaN, pv = NaN;
  for (let x = -25.0031; x < 25; x += 0.0137) {
    const v = inD(x) ? at(e, x) : NaN;
    if (isFinite(v) && isFinite(pv) && v * pv < 0) must(pts.some((p) => p.v > px - 1e-9 && p.v < x + 1e-9), `neprijavljena promjena znaka ${tex(e)} kod ${x.toFixed(3)}`);
    px = x; pv = v;
  }
}
import { diff } from '../math/expr';
const D1 = (n: N) => diff(n);
const par0 = (e: N | string) => { const n = P(e), t = tex(n); return n.t === 'bin' && (n.op === '+' || n.op === '-') ? par(t) : n.t === 'neg' ? par(t) : t; };
const ptexA = (p: Poly) => tex2(pnode(p));
export { unionTex };
export default F;
