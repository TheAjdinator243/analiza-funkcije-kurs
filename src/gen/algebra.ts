/** Generatori zadataka za module 0 i 1 (osnove i vrste funkcija). */
import { N, P, Q, T, asQ, bin, ev, fn, gcd, hasX, neg, num, parse, same, simp, subst, tex, val, at } from '../math/expr';
import { calcSteps, norm } from '../math/calc';
import { Poly, deg, factorNode, lead, peval, pdiv, pnode, ptex, quadRoots, surd, toPoly } from '../math/poly';
import { D, Item, must, uniq } from './types';

export const qn = (x: number | string): Q => (typeof x === 'number' ? new Q(x) : asQ(P(x))!);
const numAns = (r: N) => tex(r);
/** Predznak-svjestan zapis "+ 3" / "- 3". */
const pm = (q: Q) => (q.n < 0 ? `-${new Q(-q.n, q.d).tex}` : `+${q.tex}`);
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

const A: Record<string, (...a: any[]) => Item> = {
  calc(e: string) {
    const { steps, r } = calcSteps(e);
    must(same(r, e), 'calc ' + e);
    const q = asQ(r), w: [string, string][] = [];
    try { const f = calcSteps(parse(e, true)).r; w.push([D(tex(f)), 'Ovdje je računato redom slijeva nadesno. Množenje, dijeljenje i stepenovanje imaju prednost nad sabiranjem i oduzimanjem.']); } catch { /* izraz bez ravnog čitanja */ }
    if (q) {
      w.push([D(q.mul(new Q(-1)).tex), 'Iznos je dobar, ali je predznak pogrešan. Provjeri svako „minus puta minus“ i „minus ispred zagrade“.']);
      if (q.d > 1) w.push([D(new Q(q.d, q.n || 1).tex), 'Zamijenjeni su brojnik i nazivnik.']);
      w.push([D(q.add(new Q(1)).tex), 'Računska greška za 1 – prođi ponovo kroz međurezultate.'], [D(q.add(new Q(-2)).tex), 'Jedan od međurezultata je pogrešan; uporedi svoj račun s koracima rješenja.'], [D(q.mul(new Q(2)).tex), 'Jedan faktor je uračunat dvaput.']);
    }
    return { q: `Izračunaj: $$${tex(norm(P(e)))}$$`, steps, a: D(numAns(r)), ans: e, src: e, wrong: uniq(D(numAns(r)), w).slice(0, 3) };
  },
  korijen(n: number) {
    const [k, m] = surd(n), t = m === 1 ? `${k}` : `${k === 1 ? '' : k}\\sqrt{${m}}`;
    const steps = m === 1 ? [`Tražimo nenegativan broj čiji je kvadrat ${n}: $${k}^2=${n}$.`, `Zato je $\\sqrt{${n}}=${k}$ (samo pozitivno rješenje, jer je korijen po dogovoru nenegativan).`]
      : [`Tražimo najveći potpuni kvadrat koji dijeli ${n}: to je $${k * k}=${k}^2$, jer je $${n}=${k * k}\\cdot ${m}$.`, `Koristimo $\\sqrt{ab}=\\sqrt a\\cdot\\sqrt b$: $\\sqrt{${n}}=\\sqrt{${k * k}\\cdot ${m}}=\\sqrt{${k * k}}\\cdot\\sqrt{${m}}$.`, `Kako je $\\sqrt{${k * k}}=${k}$, dobijamo $${t}$.`];
    return { q: `Uprosti $\\sqrt{${n}}$.`, steps, a: D(t), ans: `sqrt(${n})`, src: `sqrt(${n})`, wrong: uniq(D(t), m === 1 ? [[D(`${n / 2}`), 'Korijen nije polovina broja.'], [D(`\\pm ${k}`), 'Simbol $\\sqrt{\\ }$ označava samo nenegativnu vrijednost.'], [D(`${k * k}`), 'To je kvadrat, a ne korijen.']] : [[D(`${k * k}\\sqrt{${m}}`), 'Ispred korijena izlazi korijen kvadrata, a ne sam kvadrat.'], [D(`${m}\\sqrt{${k}}`), 'Zamijenjeni su faktor koji izlazi i faktor koji ostaje pod korijenom.'], [D(`${k}+\\sqrt{${m}}`), 'Korijen proizvoda je proizvod, a ne zbir korijena.']]) };
  },
  rac1(a: number, b: number) {
    const r = simp(bin('/', bin('*', num(a), fn('sqrt', num(b))), num(b))), src = `${a}/sqrt(${b})`;
    const q = new Q(a, b), t = q.d === 1 ? `${q.n === 1 ? '' : q.n}\\sqrt{${b}}` : `\\frac{${q.n === 1 ? '' : q.n}\\sqrt{${b}}}{${q.d}}`;
    must(same(r, src), src);
    return { q: `Racionalizuj nazivnik: $\\frac{${a}}{\\sqrt{${b}}}$.`, steps: [`U nazivniku je $\\sqrt{${b}}$. Proširimo razlomak sa $\\frac{\\sqrt{${b}}}{\\sqrt{${b}}}=1$ – množenje jedinicom ne mijenja vrijednost.`, `$$\\frac{${a}}{\\sqrt{${b}}}\\cdot\\frac{\\sqrt{${b}}}{\\sqrt{${b}}}=\\frac{${a}\\sqrt{${b}}}{\\left(\\sqrt{${b}}\\right)^2}=\\frac{${a}\\sqrt{${b}}}{${b}}$$`, ...(q.d !== b ? [`Skratimo brojeve ${a} i ${b} sa ${gcd(a, b)}: $${t}$.`] : [`Brojevi ${a} i ${b} se ne mogu skratiti, pa je ovo konačan oblik.`])], a: D(t), ans: src, src, wrong: uniq(D(t), [[D(`${a}\\sqrt{${b}}`), 'Zaboravljen je nazivnik koji ostaje nakon množenja.'], [D(`\\frac{\\sqrt{${a}}}{${b}}`), 'Brojnik se množi sa $\\sqrt b$, ne korjenuje se.'], [D(`\\frac{${a}}{${b}}`), 'Pomnožen je samo nazivnik, a moraju oba.']]) };
  },
  rac2(a: number, b: number, c: number, s: '+' | '-' = '-') {
    const o = s === '+' ? '-' : '+', sq = (n: number) => { const [k, m] = surd(n); return m === 1 ? `${k}` : `\\sqrt{${n}}`; };
    const u = sq(b), v = sq(c), d = b - c, q = new Q(a, d), src = `${a}/(sqrt(${b})${s}sqrt(${c}))`;
    const c1 = q.n === q.d ? '' : q.n === -q.d ? '-' : q.d === 1 ? `${q.n}` : q.tex;
    const t = c1 === '' ? `${u}${o}${v}` : `${c1}\\left(${u}${o}${v}\\right)`;
    must(same(`${q.str}*(sqrt(${b})${o}sqrt(${c}))`, src), src);
    return { q: `Racionalizuj nazivnik: $\\frac{${a}}{${u}${s}${v}}$.`, steps: [`Nazivnik je binom, pa razlomak proširujemo konjugovanim izrazom $${u}${o}${v}$ (isti članovi, suprotan znak između njih).`, `Razlog: $(m-n)(m+n)=m^2-n^2$, pa korijeni nestaju: $(${u}${s}${v})(${u}${o}${v})=${b}-${c}=${d}$.`, `$$\\frac{${a}}{${u}${s}${v}}\\cdot\\frac{${u}${o}${v}}{${u}${o}${v}}=\\frac{${a}(${u}${o}${v})}{${d}}=${t}$$`], a: D(t), ans: src, src, wrong: uniq(D(t), [[D(`\\frac{${a}(${u}${s}${v})}{${d}}`), 'Prošireno je istim izrazom umjesto konjugovanim.'], [D(`\\frac{${a}(${u}${o}${v})}{${b + c}}`), 'U nazivniku je razlika kvadrata $m^2-n^2$, a ne zbir.'], [D(`\\frac{${a}}{${d}}`), 'Brojnik se također mora pomnožiti konjugovanim izrazom.']]) };
  },
  razkv(a: number, b: number) {
    const f = (n: number) => (n === 1 ? 'x' : `${n}x`), src = `${a * a === 1 ? '' : a * a}x^2-${b * b}`, t = `(${f(a)}-${b})(${f(a)}+${b})`;
    must(same(src, t), src);
    return { q: `Rastavi na faktore: $${tex(src)}$.`, steps: [`Oba člana su potpuni kvadrati: $${tex(src.split('-')[0])}=(${f(a)})^2$ i $${b * b}=${b}^2$.`, 'Koristimo razliku kvadrata $m^2-n^2=(m-n)(m+n)$.', `Za $m=${f(a)},\\ n=${b}$: $${tex(src)}=${t}$.`, `Provjera množenjem: $${t}=${tex(src)}$, jer se srednji članovi $+${a * b}x$ i $-${a * b}x$ ponište.`], a: D(t), ans: src, src, wrong: uniq(D(t), [[D(`(${f(a)}-${b})^2`), `$(m-n)^2=m^2-2mn+n^2$ ima i srednji član.`], [D(`(${f(a)}+${b})^2`), 'To je kvadrat zbira, a ne razlika kvadrata.'], [D(`(${f(a * a)}-${b})(x+${b})`), 'Treba uzeti korijen iz koeficijenta uz $x^2$ u oba faktora.']]) };
  },
  trinom(p: number, q: number) {
    const src = tex(pnode([new Q(q), new Q(p), new Q(1)])), P2 = [new Q(q), new Q(p), new Q(1)], f = factorNode(P2), r = quadRoots(P2);
    const m = -r[0].v, n = -r[r.length - 1].v, z = (k: number) => (k < 0 ? `(${k})` : k);
    const W = (a: number, b: number) => D(`(x${a < 0 ? a : '+' + a})(x${b < 0 ? b : '+' + b})`);
    return { q: `Rastavi na faktore: $${src}$.`, steps: [`Tražimo dva broja $m$ i $n$ za koje je $m+n=${p}$ i $m\\cdot n=${q}$.`, `To su $m=${m}$ i $n=${n}$: $${m}+${z(n)}=${p}$, a $${z(m)}\\cdot ${z(n)}=${q}$.`, `Zašto baš to? Jer je $(x+m)(x+n)=x^2+(m+n)x+mn$.`, `Dakle $${src}=${tex(f)}$.`], a: T(f), ans: src.replace(/[{}]/g, ''), src: src.replace(/[{}]/g, ''), wrong: uniq(T(f), [[W(-m, -n), 'Predznaci su obrnuti: srednji član bi imao suprotan znak.'], [W(m, -n), 'Proizvod bi imao suprotan predznak.'], [W(p, q), 'Koeficijenti se ne prepisuju direktno – traži se zbir i proizvod.']]) };
  },
  kvadratna(a: number, b: number, c: number) {
    const p = [new Q(c), new Q(b), new Q(a)], r = quadRoots(p), t = r.length ? r.map((x, i) => `x${r.length > 1 ? `_${i + 1}` : ''}=${x.tex}`).join(',\\ ') : '\\text{nema realnih rješenja}';
    const op = r.map((x) => `x${r.length > 1 ? '_' + (r.indexOf(x) + 1) : ''}=${tex(simp(neg(x.e)))}`).join(',\\ ');
    const w: [string, string][] = r.length ? [[D(op), 'U formuli stoji $-b$; ovdje je predznak od $b$ zaboravljen.'], [D('\\text{nema realnih rješenja}'), 'Diskriminanta nije negativna, pa rješenja postoje.'], [D(r.map((x, i) => `x${r.length > 1 ? `_${i + 1}` : ''}=${tex(simp(bin('*', num(2), x.e)))}`).join(',\\ ')), 'Dijeli se sa $2a$, a ne samo sa $a$.']] : [[D(`x=${new Q(-b, 2 * a).tex}`), 'Formula $x=-\\frac{b}{2a}$ daje rješenje samo kada je $D=0$.'], [D(`x_{1,2}=\\pm ${b || 1}`), 'Negativna diskriminanta znači da realnih rješenja nema.'], ['$x=0$', 'Uvrštavanjem $x=0$ lijeva strana je $c\\ne0$.']];
    return { q: `Riješi jednačinu $${ptex(p)}=0$.`, steps: kvSteps(p), a: D(t), ans: r.length ? r.map((x) => tex2(x.e)).join(';') : undefined, wrong: uniq(D(t), w) };
  },
  absjed(a: number, b: number, c: number) {
    const L = tex(pnode([new Q(b), new Q(a)])), x1 = new Q(c - b, a), x2 = new Q(-c - b, a);
    if (c < 0) return { q: `Riješi $|${L}|=${c}$.`, steps: ['Apsolutna vrijednost je udaljenost, a udaljenost nikada nije negativna.', `Zato $|${L}|$ ne može biti $${c}$.`], a: '$\\varnothing$ (nema rješenja)' };
    return { q: `Riješi jednačinu $|${L}|=${c}$.`, steps: [`$|u|=${c}$ znači da je $u$ na udaljenosti ${c} od nule, dakle $u=${c}$ ili $u=-${c}$. Ovdje je $u=${L}$.`, `Prvi slučaj: $${L}=${c}\\Rightarrow ${a === 1 ? '' : a}x=${c - b}\\Rightarrow x=${x1.tex}$.`, `Drugi slučaj: $${L}=-${c}\\Rightarrow ${a === 1 ? '' : a}x=${-c - b}\\Rightarrow x=${x2.tex}$.`, `Provjera: $|${a}\\cdot ${pr(x1)}${pm(new Q(b))}|=|${c}|=${c}$ i $|${a}\\cdot ${pr(x2)}${pm(new Q(b))}|=|-${c}|=${c}$.`], a: D(`x=${x1.tex}\\ \\text{ili}\\ x=${x2.tex}`), ans: `${x1.str};${x2.str}`, wrong: uniq(D(`x=${x1.tex}\\ \\text{ili}\\ x=${x2.tex}`), [[D(`x=${x1.tex}`), 'Zaboravljen je drugi slučaj $u=-c$.'], [D(`x=${x1.tex}\\ \\text{ili}\\ x=${x1.mul(new Q(-1)).tex}`), 'Minus se stavlja ispred desne strane jednačine, a ne ispred gotovog rješenja.'], ['$\\varnothing$', 'Desna strana nije negativna, pa rješenja postoje.']]) };
  },
  absnej(a: number, b: number, c: number, z: '<' | '<=' | '>' | '>=') {
    const L = tex(pnode([new Q(b), new Q(a)])), lo = new Q(-c - b, a), hi = new Q(c - b, a), in_ = z[0] === '<', cl = z.length > 1, Z = z.replace('<=', '\\le').replace('>=', '\\ge');
    const I = `${cl ? '[' : '('}${lo.tex},\\ ${hi.tex}${cl ? ']' : ')'}`, O = `(-\\infty,\\ ${lo.tex}${cl ? ']' : ')'}\\cup${cl ? '[' : '('}${hi.tex},\\ +\\infty)`, r = in_ ? I : O;
    return { q: `Riješi nejednačinu $|${L}|${Z} ${c}$.`, steps: in_ ? [`$|u|${Z} ${c}$ znači da je $u$ od nule udaljeno ${cl ? 'najviše' : 'manje od'} ${c}, tj. $-${c}${Z} u${Z} ${c}$.`, `Uvrstimo $u=${L}$: $-${c}${Z} ${L}${Z} ${c}$.`, `Oduzmemo $${b < 0 ? `(${b})` : b}$ od sva tri dijela: $${-c - b}${Z} ${a === 1 ? '' : a}x${Z} ${c - b}$.`, `${a === 1 ? 'Dobili smo' : `Podijelimo sa ${a} (pozitivno, znak nejednakosti ostaje)`}: $${lo.tex}${Z} x${Z} ${hi.tex}$.`] : [`$|u|${Z} ${c}$ znači da je $u$ od nule udaljeno ${cl ? 'barem' : 'više od'} ${c}: $u${cl ? '\\le' : '<'} -${c}$ ili $u${Z} ${c}$.`, `$${L}${cl ? '\\le' : '<'} -${c}\\Rightarrow x${cl ? '\\le' : '<'} ${lo.tex}$.`, `$${L}${Z} ${c}\\Rightarrow x${Z} ${hi.tex}$.`, 'Uslovi su povezani sa „ili“, pa uzimamo uniju.'], a: D('x\\in ' + r), wrong: uniq(D('x\\in ' + r), [[D('x\\in ' + (in_ ? O : I)), in_ ? 'Znak „manje“ daje tačke unutar, a ne izvan razmaka.' : 'Znak „veće“ daje tačke izvan razmaka.'], [D(`x\\in(-\\infty,\\ ${hi.tex}${cl ? ']' : ')'}`), 'Posmatran je samo slučaj bez negativnog dijela apsolutne vrijednosti.'], [D('x\\in ' + (cl ? r.replace('[', '(').replace(']', ')') : r.replace(`(${lo.tex}`, `[${lo.tex}`).replace(`${hi.tex})`, `${hi.tex}]`).replace(`${lo.tex})`, `${lo.tex}]`).replace(`(${hi.tex}`, `[${hi.tex}`))), 'Provjeri da li krajevi pripadaju skupu: to zavisi od znaka jednakosti.']]) };
  },
  /** a^(px+q) = c, gdje je c = a^n */
  expjed(a: number, p: number, q: number, n: number) {
    const c = new Q(1).mul(asQ(bin('^', num(a), num(n)))!), L = ptex([new Q(q), new Q(p)]), x = new Q(n - q, p);
    return { q: `Riješi jednačinu $${a}^{${L}}=${c.tex}$.`, steps: [`Desnu stranu zapišemo kao stepen iste baze: $${c.tex}=${a}^{${n}}$.`, `Jednačina glasi $${a}^{${L}}=${a}^{${n}}$. Funkcija $${a}^t$ različitim eksponentima daje različite vrijednosti, pa eksponenti moraju biti jednaki.`, `$${L}=${n}\\Rightarrow ${p === 1 ? '' : p === -1 ? '-' : p}x=${n - q}\\Rightarrow x=${x.tex}$.`], a: D(`x=${x.tex}`), ans: x.str, wrong: uniq(D(`x=${x.tex}`), [[D(`x=${n}`), 'Izjednačen je cijeli eksponent, ali jednačina po $x$ nije riješena do kraja.'], [D(`x=${x.mul(new Q(-1)).tex}`), 'Greška u predznaku pri prebacivanju.'], [D(`x=${new Q(n + q, p).tex}`), 'Pri prebacivanju na drugu stranu član mijenja predznak.']]) };
  },
  logv(b: number, e: string) {
    const c = asQ(P(e))!, n = Math.round(Math.log(c.v) / Math.log(b) * 60) / 60, r = new Q(Math.round(n * 60), 60);
    must(Math.abs(b ** r.v - c.v) < 1e-9, 'logv');
    return { q: `Izračunaj $\\log_{${b}}${c.d > 1 ? c.tex : c.tex}$.`, steps: [`Pitanje „$\\log_{${b}}${c.tex}=?$“ znači: na koji stepen treba dići ${b} da se dobije $${c.tex}$?`, `Kako je $${b}^{${r.str}}=${c.tex}$, traženi eksponent je $${r.tex}$.`], a: D(r.tex), ans: r.str, wrong: uniq(D(r.tex), [[D(new Q(c.n, c.d * b).tex), 'Logaritam nije dijeljenje argumenta bazom.'], [D(r.mul(new Q(-1)).tex), 'Predznak: argument manji od 1 (uz bazu veću od 1) daje negativan logaritam, a veći od 1 pozitivan.'], [D(r.add(new Q(1)).tex), 'Provjeri stepenovanjem: baza na taj broj ne daje argument.']]) };
  },
  /** log_b(px+q)=n */
  logjed(b: number, p: number, q: number, n: number) {
    const L = ptex([new Q(q), new Q(p)]), r = asQ(bin('^', num(b), num(n)))!, x = r.sub(new Q(q)).div(new Q(p));
    return { q: `Riješi jednačinu $\\log_{${b}}(${L})=${n}$.`, steps: [`Uslov (argument logaritma mora biti pozitivan): $${L}>0$.`, `Po definiciji logaritma $\\log_b u=n\\iff u=b^n$, pa je $${L}=${b}^{${n}}=${r.tex}$.`, `$${p === 1 ? '' : p === -1 ? '-' : p}x=${r.sub(new Q(q)).tex}\\Rightarrow x=${x.tex}$.`, `Provjera uslova: za $x=${x.tex}$ argument je $${r.tex}>0$, pa je rješenje ispravno.`], a: D(`x=${x.tex}`), ans: x.str, wrong: uniq(D(`x=${x.tex}`), [[D(`x=${new Q(b * n - q, p).tex}`), 'Računato je $b\\cdot n$ umjesto $b^n$.'], [D(`x=${new Q(n - q, p).tex}`), 'Logaritam je zanemaren – argument nije jednak vrijednosti logaritma.'], [D(`x=${r.add(new Q(q)).div(new Q(p)).tex}`), 'Greška u predznaku pri prebacivanju člana.']]) };
  },
  /** vrijednost trigonometrijske funkcije za ugao k·pi/d */
  trig(f: 'sin' | 'cos' | 'tg', k: number, d: number) {
    const ang = (Math.PI * k) / d, g = gcd(k, d), kk = k / g, dd = d / g;
    const A = kk === 0 ? '0' : dd === 1 ? `${kk === 1 ? '' : kk === -1 ? '-' : kk}\\pi` : `${kk < 0 ? '-' : ''}\\frac{${Math.abs(kk) === 1 ? '' : Math.abs(kk)}\\pi}{${dd}}`;
    const V: [number, string, string][] = [[0, '0', '0'], [0.5, '\\frac12', '1/2'], [Math.SQRT1_2, '\\frac{\\sqrt2}{2}', 'sqrt(2)/2'], [Math.sqrt(3) / 2, '\\frac{\\sqrt3}{2}', 'sqrt(3)/2'], [1, '1', '1'], [1 / Math.sqrt(3), '\\frac{\\sqrt3}{3}', 'sqrt(3)/3'], [Math.sqrt(3), '\\sqrt3', 'sqrt(3)']];
    const v = f === 'sin' ? Math.sin(ang) : f === 'cos' ? Math.cos(ang) : Math.tan(ang), h = V.find((x) => Math.abs(x[0] - Math.abs(v)) < 1e-9)!;
    const neg_ = v < -1e-9, t = (neg_ ? '-' : '') + h[1], F = f === 'tg' ? '\\operatorname{tg}' : '\\' + f;
    const full = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), deg_ = Math.round((full * 180) / Math.PI), quad = Math.floor(deg_ / 90) + 1, ref = deg_ % 180 > 90 ? 180 - (deg_ % 180) : deg_ % 180;
    const axis = deg_ % 90 === 0;
    const steps = [`Pretvorimo u stepene: $${A}=${(k / d) * 180}^\\circ$${deg_ !== (k / d) * 180 ? `. Dodavanjem ili oduzimanjem punih krugova ($360^\\circ$) dobijamo isti položaj na kružnici: $${deg_}^\\circ$` : ''}.`];
    if (axis) steps.push(`Ugao $${deg_}^\\circ$ leži na osi: tačka na jediničnoj kružnici je $(${Math.round(Math.cos(full))},\\ ${Math.round(Math.sin(full))})$. Prva koordinata je kosinus, a druga sinus${f === 'tg' ? ', a tangens je njihov količnik (sinus kroz kosinus)' : ''}.`);
    else steps.push(`Ugao je u ${quad}. kvadrantu, a oštri ugao prema x-osi je $${ref}^\\circ$. Tablica za $${ref}^\\circ$ daje iznos $${h[1]}$.`, `U ${quad}. kvadrantu je ${f === 'tg' ? 'tangens' : f === 'sin' ? 'sinus (y-koordinata)' : 'kosinus (x-koordinata)'} ${neg_ ? 'negativan' : 'pozitivan'}.`);
    steps.push(`Dakle $${F}${k === 0 ? ' 0' : A.startsWith('-') ? `\\left(${A}\\right)` : A.startsWith('\\frac') ? A : ' ' + A}=${t}$.`);
    const others = V.filter((x) => x !== h && x[0] <= 1.01).slice(0, 2);
    return { q: `Izračunaj $${F}\\left(${A}\\right)$.`, steps, a: D(t), ans: (neg_ ? '-' : '') + h[2], wrong: uniq(D(t), [...(h[0] ? [[D((neg_ ? '' : '-') + h[1]), 'Iznos je dobar, ali je pogrešan predznak u tom kvadrantu.'] as [string, string]] : []), ...others.map((x) => [D(x[1]), 'To je vrijednost za drugi tablični ugao.'] as [string, string]), [D((neg_ ? '-' : '') + '\\frac{\\sqrt3}{2}'), 'Pogrešno očitana tablica.']]).slice(0, 3) };
  },
  /** f(x0) */
  vr(f: string, x0: string) {
    const a = P(x0), sub = subst(P(f), 'x', norm(a)), { steps, r } = calcSteps(sub);
    must(Math.abs(at(f, ev(a)) - ev(r)) < 1e-9, `vr ${f} ${x0}`);
    const q = asQ(r);
    const w: [string, string][] = q ? [[D(q.mul(new Q(-1)).tex), 'Predznak: negativan broj se uvrštava u zagradi, npr. $(-2)^2=4$.'], [D(q.add(new Q(2)).tex), 'Greška u jednom međurezultatu.'], [D(q.add(new Q(-1)).tex), 'Greška u sabiranju/oduzimanju.'], [T(x0), 'To je $x$, a traži se $f(x)$.']] : [];
    return { q: `Za $f(x)=${tex(f)}$ izračunaj $f(${tex(x0)})$.`, steps: [`Svako $x$ zamijenimo sa $${tex(x0)}$ (negativan broj u zagradi): $$f(${tex(x0)})=${tex(norm(sub))}$$`, ...steps, ...(steps.length ? [] : [`Vrijednost je $${tex(r)}$.`])], a: D(`f(${tex(x0)})=${tex(r)}`), ans: tex2(r), wrong: uniq(D(`f(${tex(x0)})=${tex(r)}`), w.map(([t, y]) => [D(`f(${tex(x0)})=${t.slice(1, -1)}`), y] as [string, string])).slice(0, 3) };
  },
  /** linearna funkcija kroz dvije tačke */
  lin2(x1: number, y1: number, x2: number, y2: number) {
    const k = new Q(y2 - y1, x2 - x1), n = new Q(y1).sub(k.mul(new Q(x1))), t = tex(pnode([n, k]));
    const z = (a: number) => (a < 0 ? `(${a})` : a);
    return { q: `Odredi linearnu funkciju čiji graf prolazi kroz $A(${x1},${y1})$ i $B(${x2},${y2})$.`, steps: [`Nagib je promjena y kroz promjenu x: $k=\\frac{y_2-y_1}{x_2-x_1}=\\frac{${y2}-${z(y1)}}{${x2}-${z(x1)}}=${k.tex}$.`, `Odsječak: tačka $A$ zadovoljava $y=kx+n$, pa je $${y1}=${k.tex}\\cdot ${z(x1)}+n$, odakle $n=${n.tex}$.`, `Dakle $f(x)=${t}$.`, `Provjera tačkom $B$: $f(${x2})=${k.mul(new Q(x2)).add(n).tex}$.`], a: D(`f(x)=${t}`), ans: tex2(pnode([n, k])), wrong: uniq(D(`f(x)=${t}`), k.zero ? [] : [[D(`f(x)=${tex(pnode([n, new Q(1).div(k)]))}`), 'Nagib je $\\Delta y/\\Delta x$, a ne obrnuto.'], [D(`f(x)=${tex(pnode([n, k.mul(new Q(-1))]))}`), 'Greška u predznaku nagiba.'], [D(`f(x)=${tex(pnode([new Q(y1), k]))}`), '$n$ je vrijednost u $x=0$, a ne $y$-koordinata tačke $A$.']]) };
  },
  /** tjeme parabole */
  tjeme(a: number, b: number, c: number) {
    const p = [new Q(c), new Q(b), new Q(a)], x = new Q(-b, 2 * a), y = peval(p, x), t = `T\\left(${x.tex},\\ ${y.tex}\\right)`;
    return { q: `Odredi tjeme parabole $f(x)=${ptex(p)}$.`, steps: [`$a=${a},\\ b=${b},\\ c=${c}$. Zbog $a${a > 0 ? '>' : '<'}0$ parabola je otvorena prema ${a > 0 ? 'gore, pa je tjeme najniža' : 'dolje, pa je tjeme najviša'} tačka.`, `Osa simetrije: $x_T=-\\frac{b}{2a}=-\\frac{${b}}{2\\cdot ${pr(new Q(a))}}=${x.tex}$.`, `Visina tjemena: $y_T=f(${x.tex})=${y.tex}$.`], a: D(t), wrong: uniq(D(t), [[D(`T\\left(${x.mul(new Q(-1)).tex},\\ ${peval(p, x.mul(new Q(-1))).tex}\\right)`), 'Zaboravljen je minus u $-\\frac{b}{2a}$.'], [D(`T\\left(${x.tex},\\ ${c}\\right)`), 'Druga koordinata je $f(x_T)$, a ne $c$.'], [D(`T\\left(${x.mul(new Q(2)).tex},\\ ${peval(p, x.mul(new Q(2))).tex}\\right)`), 'Dijeli se sa $2a$, a ne sa $a$.'], [D(`T\\left(${y.tex},\\ ${x.tex}\\right)`), 'Zamijenjene su koordinate.']]).slice(0, 3) };
  },
  /** kompozicija f(g(x)) */
  komp(f: string, g: string, fin: string) {
    const c = subst(P(f), 'x', P(g)), wrongC = subst(P(g), 'x', P(f));
    must(same(c, fin), `komp ${f} ${g} ${fin}`);
    const same_ = tex(c) === tex(fin);
    return { q: `Za $f(x)=${tex(f)}$ i $g(x)=${tex(g)}$ odredi $(f\\circ g)(x)=f(g(x))$.`, steps: ['Prvo djeluje unutrašnja funkcija $g$, a njen rezultat ulazi u $f$.', `U formuli $f(x)=${tex(f)}$ svako $x$ zamijenimo cijelim izrazom $g(x)=${tex(g)}$ (u zagradi).`, `$$f(g(x))=${tex(c)}$$`, ...(same_ ? [] : [`Sredimo: $${tex(fin)}$.`])], a: T(fin), ans: fin, wrong: uniq(T(fin), ([[wrongC, 'Zamijenjen je redoslijed: ovo je $g(f(x))$.'], [bin('*', P(f), P(g)), 'Kompozicija nije proizvod funkcija.'], [bin('+', P(f), P(g)), 'Kompozicija nije zbir funkcija.'], [P(g), 'To je samo unutrašnja funkcija.']] as [N, string][]).filter(([k]) => !same(k, fin)).map(([k, y]) => [T(simp(k)), y] as [string, string])).slice(0, 3) };
  },
  /** inverzna od (ax+b)/(cx+d) */
  inv(a: number, b: number, c: number, d: number) {
    const nu = ptex([new Q(b), new Q(a)]), de = ptex([new Q(d), new Q(c)]);
    must(a * d - b * c !== 0, 'inv');
    if (c === 0) {
      const A2 = new Q(a, d), B = new Q(b, d), r = tex(pnode([B.mul(new Q(-1)).div(A2), new Q(1).div(A2)])), f = d === 1 ? nu : `\\frac{${nu}}{${d}}`;
      return { q: `Odredi inverznu funkciju od $f(x)=${f}$.`, steps: [`Zapišemo $y=${f}$ i izrazimo $x$.`, ...(d !== 1 ? [`Pomnožimo sa ${d}: $${d}y=${nu}$.`] : []), `Prebacimo slobodni član: $${a === 1 ? '' : a}x=${d === 1 ? '' : d}y${pm(new Q(-b))}$.`, ...(a !== 1 ? [`Podijelimo sa ${a}: $x=\\frac{${d === 1 ? '' : d}y${pm(new Q(-b))}}{${a}}$.`] : []), `Zamijenimo imena varijabli: $f^{-1}(x)=${r}$.`], a: D(`f^{-1}(x)=${r}`), ans: tex2(pnode([B.mul(new Q(-1)).div(A2), new Q(1).div(A2)])), wrong: uniq(D(`f^{-1}(x)=${r}`), [[D(`f^{-1}(x)=\\frac{1}{${nu}}`), '$f^{-1}$ nije recipročna vrijednost $\\frac1f$.'], [D(`f^{-1}(x)=${tex(pnode([B, new Q(1).div(A2)]))}`), 'Slobodni član pri prebacivanju mijenja predznak i također se dijeli.'], [D(`f^{-1}(x)=${tex(pnode([B.mul(new Q(-1)), A2.mul(new Q(-1))]))}`), 'Promjena predznaka svih članova ne daje inverznu funkciju.']]) };
    }
    const sg = c > 0 ? -1 : 1, r = `\\frac{${ptex([new Q(-b * sg), new Q(d * sg)])}}{${ptex([new Q(a * sg), new Q(-c * sg)])}}`, rs = `(${d}x+(${-b}))/((${-c})x+(${a}))`;
    must(same(subst(P(`(${a}x+(${b}))/(${c}x+(${d}))`), 'x', P(rs)), 'x'), 'inv komp');
    return { q: `Odredi inverznu funkciju od $f(x)=\\frac{${nu}}{${de}}$.`, steps: [`Zapišemo $y=\\frac{${nu}}{${de}}$, $x\\ne ${new Q(-d, c).tex}$.`, `Pomnožimo nazivnikom: $y(${de})=${nu}$, tj. $${c === 1 ? '' : c}xy${d ? pm(new Q(d)) + 'y' : ''}=${nu}$.`.replace('+1y', '+y').replace('-1y', '-y'), `Sve članove s $x$ prebacimo lijevo, ostale desno: $x(${c === 1 ? '' : c}y${a ? pm(new Q(-a)) : ''})=${[b ? `${b}` : '', d ? `${-d < 0 ? '-' : b ? '+' : ''}${Math.abs(d) === 1 ? '' : Math.abs(d)}y` : ''].join('') || 0}$.`, `Podijelimo sa izrazom u zagradi, zamijenimo imena i (radi ljepšeg zapisa) brojnik i nazivnik pomnožimo istim brojem ako treba: $f^{-1}(x)=${r}$.`, 'Provjera: uvrštavanjem dobijamo $f(f^{-1}(x))=x$.'], a: D(`f^{-1}(x)=${r}`), ans: rs, wrong: uniq(D(`f^{-1}(x)=${r}`), [[D(`f^{-1}(x)=\\frac{${de}}{${nu}}`), 'To je recipročna, a ne inverzna funkcija.'], [D(`f^{-1}(x)=\\frac{${ptex([new Q(b), new Q(d)])}}{${ptex([new Q(a), new Q(c)])}}`), 'Predznaci pri prebacivanju članova nisu promijenjeni.'], [D(`f^{-1}(x)=-\\frac{${nu}}{${de}}`), 'Promjena predznaka ne daje inverznu funkciju.']]) };
  },
};
/** Pretvara AST nazad u tekst koji parser razumije. */
export function tex2(n: N): string {
  switch (n.t) {
    case 'num': return n.v < 0 ? `(${n.v})` : String(n.v);
    case 'var': case 'con': return n.n;
    case 'neg': return `(-${tex2(n.a)})`;
    case 'bin': return `(${tex2(n.a)}${n.op}${tex2(n.b)})`;
    default: return `${n.n}(${n.args.map(tex2).join(',')})`;
  }
}
export { pm, pr, hasX, deg, lead, pdiv, toPoly, val };
export default A;
