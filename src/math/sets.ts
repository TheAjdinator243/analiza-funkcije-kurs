import { Pt } from './poly';
/** Skup kao unija intervala s tačno zapisanim krajevima. */
export type Piece = { lo: Pt | null; hi: Pt | null; lc: boolean; hc: boolean };
export const sortPts = (p: Pt[]) => [...p].sort((a, b) => a.v - b.v).filter((q, i, l) => !i || Math.abs(q.v - l[i - 1].v) > 1e-9);
export const mids = (ps: Pt[]) => (ps.length ? [ps[0].v - 1.2345, ...ps.slice(1).map((p, i) => (p.v + ps[i].v) / 2), ps[ps.length - 1].v + 1.2345] : [0.318]);
export function mkSet(points: Pt[], test: (x: number) => boolean): Piece[] {
  const ps = sortPts(points), ms = mids(ps), out: Piece[] = [];
  let cur: Piece | null = null;
  for (let i = 0; i <= ps.length; i++) {
    const L = ps[i - 1], R = ps[i];
    if (test(ms[i])) { if (cur) { cur.hi = R ?? null; cur.hc = false; } else cur = { lo: L ?? null, lc: false, hi: R ?? null, hc: false }; }
    else if (cur) { out.push(cur); cur = null; }
    if (R) {
      if (test(R.v)) { if (cur) cur.hc = true; else cur = { lo: R, hi: R, lc: true, hc: true }; }
      else if (cur) { out.push(cur); cur = null; }
    }
  }
  if (cur) out.push(cur);
  return out;
}
export const unionTex = (s: Piece[]) =>
  s.length
    ? s.map((p) => (p.lo && p.lo === p.hi ? `\\left\\{${p.lo.tex}\\right\\}` : `\\left${p.lc ? '[' : '('}${p.lo ? p.lo.tex : '-\\infty'},\\ ${p.hi ? p.hi.tex : '+\\infty'}\\right${p.hc ? ']' : ')'}`)).join('\\cup ')
    : '\\varnothing';
export function setTex(s: Piece[]): string {
  if (s.length === 1 && !s[0].lo && !s[0].hi) return '\\mathbb{R}';
  if (s.length > 1 && !s[0].lo && !s[s.length - 1].hi && s.every((p, i) => !i || (p.lo!.v === s[i - 1].hi!.v && p.lo !== p.hi)))
    return `\\mathbb{R}\\setminus\\left\\{${s.slice(1).map((p) => p.lo!.tex).join(';\\ ')}\\right\\}`;
  return unionTex(s);
}

/** Tabela predznaka – prikazuje je komponenta SignTable.
 *  Ćelije: + - 0 x(nedefinisano) n(izvan domena) u(raste) d(opada) U(konveksna) A(konkavna). */
export type Table = { pts: string[]; rows: { l: string; c: string[] }[] };
export function mkTable(points: Pt[], rows: { l: string; f: (x: number) => number; k?: 'arrow' | 'conv' }[]): Table {
  const ps = sortPts(points), ms = mids(ps);
  return {
    pts: ps.map((p) => p.tex),
    rows: rows.map((r) => {
      const c: string[] = [];
      ms.forEach((m, i) => {
        const v = r.f(m);
        c.push(!isFinite(v) ? 'n' : r.k === 'arrow' ? (v > 0 ? 'u' : 'd') : r.k === 'conv' ? (v > 0 ? 'U' : 'A') : v > 0 ? '+' : '-');
        if (i < ps.length) {
          const w = r.f(ps[i].v), bad = !isFinite(w) || Math.abs(w) > 1e11;
          c.push(r.k ? (bad ? 'x' : '') : bad ? 'x' : Math.abs(w) < 1e-9 ? '0' : w > 0 ? '+' : '-');
        }
      });
      return { l: r.l, c };
    }),
  };
}
export const tabStr = (t: Table) => '%%' + JSON.stringify(t);
