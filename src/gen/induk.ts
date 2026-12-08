/**
 * Dokazi matematičkom indukcijom i dokazi djeljivosti, raspisani korak po korak.
 * Svaki red svakog dokaza se provjerava uvrštavanjem više vrijednosti (k = n0, n0+1, …).
 */
import { N, P, Q, bin, ev, num, subst, tex } from '../math/expr';
import { ptex, toPoly } from '../math/poly';
import { must } from './types';

export type Dokaz = { naslov: string; tvrdnja: string; linije: string[] };
const V = (s: string) => P(s);
const at = (e: string | N, env: Record<string, number>) => ev(V(e as string), env);
const eqv = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(a) + Math.abs(b));
/** f(n) sa n zamijenjenim izrazom (npr. k+1), u LaTeX-u. */
const sub = (f: string, by: string) => tex(subst(V(f), 'n', V(by)));
/** Brojčana vrijednost f(n0) korak po korak: uvrštavanje, pa rezultat. */
const uvrsti = (f: string, n0: number) => `${sub(f, String(n0))}=${fmt(at(f, { n: n0 }))}`;
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(new Q(Math.round(v * 720720), 720720).tex));

// ---------------------------------------------------------------- sume
export type SumaOpis = {
  /** zbir zapisan za dati gornji indeks, npr. (N) => `1+2+\\dots+${N}` */
  lhs: (N: string) => string;
  /** opšti član a(n), npr. 'n' ili '2n-1' */
  a: string;
  /** formula F(n) */
  F: string;
  /** sređivanje: od F(k)+a(k+1) do F(k+1) – [objašnjenje, izraz u k] */
  lanac: [string, string][];
  n0?: number;
};
export function suma(o: SumaOpis): Dokaz {
  const n0 = o.n0 ?? 1, Fk = sub(o.F, 'k'), Fk1 = sub(o.F, 'k+1'), ak1 = sub(o.a, 'k+1');
  // provjera da je formula uopšte tačna
  let s = 0;
  for (let n = n0; n <= n0 + 10; n++) { s += at(o.a, { n }); must(eqv(s, at(o.F, { n })), `formula za sumu ne važi za n=${n}`); }
  const start = `(${o.F.replace(/n/g, '(k)')})+(${o.a.replace(/n/g, '(k+1)')})`;
  const L: string[] = [];
  L.push('## 1. Baza indukcije', `Provjeravamo tvrdnju za najmanji prirodan broj, $n=${n0}$. Lijeva strana ima samo jedan sabirak (prvi član): $${sub(o.a, String(n0))}=${fmt(at(o.a, { n: n0 }))}$. Desna strana: $${uvrsti(o.F, n0)}$.`, `Obje strane su jednake, pa tvrdnja **važi za $n=${n0}$**.`);
  L.push('## 2. Induktivna pretpostavka', `Pretpostavimo da tvrdnja važi za neki prirodan broj $n=k$ (gdje je $k\\ge${n0}$):`, `$$${o.lhs('k')}=${Fk}$$`, 'Ovo ne dokazujemo – ovo je pretpostavka koju ćemo **koristiti** u sljedećem koraku.');
  L.push('## 3. Induktivni korak', `Treba dokazati da tvrdnja onda važi i za $n=k+1$, tj. da je`, `$$${o.lhs('k+1')}=${Fk1}$$`, 'Polazimo od lijeve strane. Zbir do $k+1$ je zbir do $k$ **plus posljednji član**:', `$$${o.lhs('k+1')}=\\underbrace{${o.lhs('k')}}_{=\\,${Fk}\\ \\text{(pretpostavka)}}+${ak1}$$`, `Zbir do $k$ zamijenimo pomoću induktivne pretpostavke:`, `$$=${Fk}+${ak1}$$`);
  let prev = start;
  o.lanac.forEach(([why, e]) => {
    for (let k = n0; k <= n0 + 12; k++) must(eqv(at(e, { k }), at(prev, { k })), `suma: korak „${why}“ nije jednak prethodnom za k=${k}: ${e}`);
    L.push(`${why} $$=${tex(e)}$$`);
    prev = e;
  });
  for (let k = n0; k <= n0 + 12; k++) must(eqv(at(prev, { k }), at(o.F, { n: k + 1 })), 'suma: kraj lanca nije F(k+1)');
  L.push(`Dobili smo tačno desnu stranu formule za $n=k+1$: $${Fk1}$. Dakle, ako tvrdnja važi za $k$, važi i za $k+1$.`);
  L.push('## 4. Zaključak', `Tvrdnja važi za $n=${n0}$ (baza), a iz važenja za $k$ slijedi važenje za $k+1$ (korak). Po principu matematičke indukcije tvrdnja važi **za svaki prirodan broj** $n\\ge${n0}$. $\\blacksquare$`);
  return { naslov: `$${o.lhs('n')}=${tex(o.F)}$`, tvrdnja: `Dokaži da za svaki prirodan broj $n${n0 === 1 ? '' : `\\ge ${n0}`}$ važi $$${o.lhs('n')}=${tex(o.F)}$$`, linije: L };
}

// ---------------------------------------------------------------- djeljivost indukcijom
export type DjelOpis = {
  f: string; d: number; n0?: number;
  /** šta pretpostavka daje, npr. ['7^k', '6m+1'] znači 7^k = 6m+1 */
  izrazi: [string, string];
  /** lanac od f(k+1) do d·(...) – [objašnjenje, izraz u k, m (i pomoćnim slovima)] */
  lanac: [string, string][];
  /** pomoćne oznake, npr. { t: 'k*(k+1)/2' } */
  pom?: Record<string, string>;
  napomena?: string;
};
export function djeljivost(o: DjelOpis): Dokaz {
  const n0 = o.n0 ?? 1, d = o.d, fk = sub(o.f, 'k'), fk1 = sub(o.f, 'k+1');
  const env = (k: number) => { const e: Record<string, number> = { k, m: at(o.f, { n: k }) / d }; for (const [s, x] of Object.entries(o.pom ?? {})) e[s] = at(x, { k }); return e; };
  for (let n = n0; n <= n0 + 5; n++) must(Number.isInteger(at(o.f, { n }) / d), `${d} ne dijeli f(${n})`);
  const ks = Array.from({ length: 5 }, (_, i) => n0 + i);
  ks.forEach((k) => must(eqv(at(o.izrazi[0], env(k)), at(o.izrazi[1], env(k))), 'pretpostavka nije tačno izražena'));
  const v0 = at(o.f, { n: n0 });
  const L: string[] = [];
  L.push('## 1. Baza indukcije', `Za $n=${n0}$: $$${uvrsti(o.f, n0)}=${d}\\cdot ${v0 / d}$$`, `Broj $${v0}$ je djeljiv sa $${d}$, pa tvrdnja **važi za $n=${n0}$**.`);
  L.push('## 2. Induktivna pretpostavka', `Pretpostavimo da za neko $k\\ge ${n0}$ važi $${d}\\mid ${fk}$. „Djeljivo sa ${d}“ znači „jednako ${d} puta neki cijeli broj“, pa pišemo:`, `$$${fk}=${d}m,\\qquad m\\in\\mathbb Z$$`, `Iz ovoga izrazimo ono što će nam trebati: $$${tex(o.izrazi[0])}=${tex(o.izrazi[1])}$$`);
  L.push('## 3. Induktivni korak', `Treba dokazati da je $${d}\\mid ${fk1}$, tj. da se izraz za $n=k+1$ može zapisati kao $${d}\\cdot(\\text{cijeli broj})$.`, `Polazimo od izraza za $n=k+1$: $$${fk1}$$`);
  let prev = `(${o.f.replace(/n/g, '(k+1)')})`;
  o.lanac.forEach(([why, e]) => {
    ks.forEach((k) => must(eqv(at(e, env(k)), at(o.f, { n: k + 1 })), `djeljivost ${o.f}: korak „${why}“ nije tačan za k=${k}: ${e}`));
    L.push(`${why} $$=${tex(e)}$$`);
    prev = e;
  });
  const last = V(prev);
  must(last.t === 'bin' && last.op === '*' && last.a.t === 'num' && last.a.v === d, 'kraj lanca nije oblika d·(…)');
  ks.forEach((k) => must(Number.isInteger(Math.round(at(prev, env(k)) / d * 1e6) / 1e6), 'zagrada nije cijeli broj'));
  L.push(`Izraz je oblika $${d}\\cdot(\\dots)$, a u zagradi je cijeli broj (zbir i proizvod cijelih brojeva). Dakle $${d}\\mid ${fk1}$.`);
  if (o.napomena) L.push(o.napomena);
  L.push('## 4. Zaključak', `Tvrdnja važi za $n=${n0}$, a iz važenja za $k$ slijedi važenje za $k+1$. Po principu matematičke indukcije $${d}\\mid ${tex(o.f)}$ za svaki $n\\ge ${n0}$. $\\blacksquare$`);
  return { naslov: `$${d}\\mid ${tex(o.f)}$`, tvrdnja: `Dokaži matematičkom indukcijom da je $${tex(o.f)}$ djeljivo sa $${d}$ za svaki ${n0 === 0 ? 'cijeli broj $n\\ge0$' : 'prirodan broj $n'}${n0 > 1 ? `\\ge${n0}$` : n0 === 1 ? '$' : ''}.`, linije: L };
}

// ---------------------------------------------------------------- nejednakosti
export type NejOpis = {
  L: string; R: string; rel: '>' | '>='; n0: number;
  /** lanac od L(k+1) do R(k+1): [objašnjenje, relacija prema prethodnom, izraz u k (i x)] */
  lanac: [string, '=' | '>' | '>=', string][];
  x?: number[]; uslov?: string;
};
const REL = { '=': '=', '>': '>', '>=': '\\ge ' } as const;
export function nejednakost(o: NejOpis): Dokaz {
  const xs = o.x ?? [0], R = REL[o.rel];
  const ok = (a: number, b: number, r: '=' | '>' | '>=') => (r === '=' ? eqv(a, b) : r === '>' ? a > b - 1e-9 * Math.abs(b) && !eqv(a, b) || a > b : a >= b - 1e-9 * (1 + Math.abs(b)));
  for (let n = o.n0; n <= o.n0 + 12; n++) xs.forEach((x) => must(ok(at(o.L, { n, x }), at(o.R, { n, x }), o.rel), `nejednakost ne važi za n=${n}`));
  const L: string[] = [];
  const b = (s: string) => sub(s, String(o.n0)).replace(/\b(x)\b/g, 'x');
  L.push('## 1. Baza indukcije', `Za $n=${o.n0}$: lijeva strana $${b(o.L)}${xs.length > 1 ? '' : '=' + fmt(at(o.L, { n: o.n0, x: 0 }))}$, desna strana $${b(o.R)}${xs.length > 1 ? '' : '=' + fmt(at(o.R, { n: o.n0, x: 0 }))}$.`, `Vrijedi $${b(o.L)}${R}${b(o.R)}$, pa tvrdnja **važi za $n=${o.n0}$**.`);
  L.push('## 2. Induktivna pretpostavka', `Pretpostavimo da za neko $k\\ge ${o.n0}$ važi $$${sub(o.L, 'k')}${R}${sub(o.R, 'k')}$$`);
  L.push('## 3. Induktivni korak', `Treba dokazati: $$${sub(o.L, 'k+1')}${R}${sub(o.R, 'k+1')}$$`, 'Krećemo od lijeve strane i korak po korak je poredimo s desnom. Znak $=$ znači da smo samo preuredili izraz, a $>$ ili $\\ge$ da smo nešto procijenili (uz razlog).', `$$${sub(o.L, 'k+1')}$$`);
  let prev = `(${o.L.replace(/n/g, '(k+1)')})`, strict = false;
  o.lanac.forEach(([why, r, e]) => {
    for (let k = o.n0; k <= o.n0 + 12; k++) xs.forEach((x) => must(ok(at(prev, { k, x }), at(e, { k, x }), r), `nejednakost: korak „${why}“ ne važi za k=${k}, x=${x}`));
    if (r === '>') strict = true;
    L.push(`${why} $$${REL[r]}${tex(e)}$$`);
    prev = e;
  });
  for (let k = o.n0; k <= o.n0 + 12; k++) xs.forEach((x) => must(eqv(at(prev, { k, x }), at(o.R, { n: k + 1, x })), 'kraj lanca nije desna strana za k+1'));
  must(o.rel === '>=' || strict, 'stroga nejednakost traži barem jedan korak >');
  L.push(`Lanac počinje lijevom, a završava desnom stranom tvrdnje za $n=k+1$. ${o.rel === '>' ? 'Barem jedan korak je strog ($>$), pa je i cijela nejednakost stroga.' : ''} Dakle tvrdnja važi i za $k+1$.`);
  L.push('## 4. Zaključak', `Po principu matematičke indukcije $${tex(o.L)}${R}${tex(o.R)}$ za svaki prirodan broj $n\\ge ${o.n0}$${o.uslov ? ` (${o.uslov})` : ''}. $\\blacksquare$`);
  return { naslov: `$${tex(o.L)}${R}${tex(o.R)}$, $n\\ge${o.n0}$`, tvrdnja: `Dokaži da za svaki prirodan broj $n\\ge ${o.n0}$${o.uslov ? ` i ${o.uslov}` : ''} važi $$${tex(o.L)}${R}${tex(o.R)}$$`, linije: L };
}

// ---------------------------------------------------------------- djeljivost po ostacima (bez indukcije)
/** Dokaz da d | f(n) razmatranjem svih ostataka pri dijeljenju sa d. Sve proširivanje računa program. */
export function ostaci(f: string, d: number): Dokaz {
  const L: string[] = ['## Ideja', `Svaki cijeli broj $n$ pri dijeljenju sa $${d}$ daje jedan od ostataka $${Array.from({ length: d }, (_, i) => i).join(',\\ ')}$, pa ga možemo zapisati kao $n=${d}q+r$. Provjerimo svaki slučaj posebno – ako je izraz djeljiv sa $${d}$ u **svakom** slučaju, djeljiv je uvijek.`];
  for (let r = 0; r < d; r++) {
    const e = subst(V(f), 'n', r ? bin('+', bin('*', num(d), V('x')), num(r)) : bin('*', num(d), V('x')));
    const p = toPoly(e);
    must(p, 'nije polinom');
    must(p!.every((c) => c.d === 1 && c.n % d === 0), `${f}: ostatak ${r} nije djeljiv sa ${d}`);
    const ex = ptex(p!).replace(/x/g, 'q'), dv = ptex(p!.map((c) => c.div(new Q(d)))).replace(/x/g, 'q');
    const nT = r ? `${d}q+${r}` : `${d}q`;
    L.push(`## Slučaj $n=${nT}$ (ostatak ${r})`, `Uvrstimo $n=${nT}$: $$${tex(e).replace(/x/g, 'q')}$$`, `Izmnožimo i saberemo slične članove: $$=${ex}$$`, `Svi koeficijenti su djeljivi sa $${d}$, pa izvučemo $${d}$: $$=${d}\\left(${dv}\\right)$$ – djeljivo sa $${d}$ ✓`);
  }
  L.push('## Zaključak', `U svih ${d} slučajeva izraz je djeljiv sa $${d}$, pa je $${d}\\mid ${tex(f)}$ za svaki cijeli broj $n$. $\\blacksquare$`);
  return { naslov: `$${d}\\mid ${tex(f)}$ (po ostacima)`, tvrdnja: `Dokaži da je $${tex(f)}$ djeljivo sa $${d}$ za svaki cijeli broj $n$.`, linije: L };
}
/** Dokaz preko rastava na proizvod uzastopnih brojeva (provjerava se da je rastav tačan). */
export function rastav(f: string, d: number, faktori: string, tekst: string[]): Dokaz {
  for (let n = -6; n <= 9; n++) { must(eqv(at(f, { n }), at(faktori, { n })), 'rastav nije tačan'); must(at(f, { n }) % d === 0, `${d} ne dijeli f(${n})`); }
  return { naslov: `$${d}\\mid ${tex(f)}$ (rastavom)`, tvrdnja: `Dokaži da je $${tex(f)}$ djeljivo sa $${d}$ za svaki cijeli broj $n$.`, linije: ['## Rastav na faktore', `$$${tex(f)}=${tex(faktori)}$$`, ...tekst] };
}
