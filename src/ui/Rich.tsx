/** Prikaz teksta s formulama, tabelama predznaka i grafovima. */
import katex from 'katex';
import { Fragment, ReactNode, lazy, memo, Suspense } from 'react';
import type { Table } from '../math/sets';
const VizLazy = lazy(() => import('../graph/Viz').then((m) => ({ default: m.Viz })));

export const TeX = memo(function TeX({ t, d }: { t: string; d?: boolean }) {
  const html = katex.renderToString(t, { displayMode: !!d, throwOnError: false, strict: false });
  return d ? <span className="dsp" dangerouslySetInnerHTML={{ __html: html }} /> : <span className="inl" dangerouslySetInnerHTML={{ __html: html }} />;
});
function plain(s: string, k: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={k + i}>{p.slice(2, -2)}</strong> : <Fragment key={k + i}>{p}</Fragment>));
}
/** Jedan red: tekst, $inline$ i $$display$$. Podebljan tekst smije sadržavati formule. */
export function Rich({ t }: { t: string }) {
  if (/\*\*[^*]*\$[^*]*\*\*/.test(t)) {
    const ps = t.split(/\*\*/g);
    return <>{ps.map((p, i) => (i % 2 ? <strong key={i}><Rich t={p} /></strong> : <Rich key={i} t={p} />))}</>;
  }
  return <>{t.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g).map((p, i) => p.startsWith('$$') ? <TeX key={i} t={p.slice(2, -2)} d /> : p.startsWith('$') ? <TeX key={i} t={p.slice(1, -1)} /> : <Fragment key={i}>{plain(p, 'p' + i)}</Fragment>)}</>;
}
const CELL: Record<string, [string, string, string]> = { '+': ['+', 'pos', 'pozitivno'], '-': ['−', 'neg', 'negativno'], '0': ['0', 'zero', 'nula'], x: ['‖', 'und', 'nije definisano'], n: ['', 'out', 'izvan domena'], u: ['↗', 'pos', 'raste'], d: ['↘', 'neg', 'opada'], U: ['∪', 'pos', 'konveksna'], A: ['∩', 'neg', 'konkavna'], '': ['', '', ''] };
export function SignTable({ t }: { t: Table }) {
  const heads: ReactNode[] = [];
  for (let i = 0; i <= t.pts.length; i++) { heads.push(<th key={'i' + i} className="iv">{i === 0 ? <TeX t="-\infty" /> : null}{i === t.pts.length ? <span className="r"><TeX t="+\infty" /></span> : null}</th>); if (i < t.pts.length) heads.push(<th key={'p' + i} className="pt"><TeX t={t.pts[i]} /></th>); }
  // Kolone izvan domena šrafiramo u svim redovima (kao u bilježnici); tačka je izvan ako su joj oba susjedna intervala izvan.
  const n = t.rows[0]?.c.length ?? 0, outI = (j: number) => t.rows.some((r) => r.c[j] === 'n');
  const out = Array.from({ length: n }, (_, j) => (j % 2 ? (outI(j - 1) && outI(j + 1)) : outI(j)));
  return <div className="scroll"><table className="sign"><thead><tr><th><TeX t="x" /></th>{heads}</tr></thead><tbody>{t.rows.map((r, i) => <tr key={i}><th><TeX t={r.l} /></th>{r.c.map((c, j) => { const [s, k, ti] = CELL[c] ?? [c, '', '']; return <td key={j} className={k + (j % 2 ? ' pt' : '') + (out[j] ? ' out' : '')} title={out[j] ? 'izvan domena' : ti}>{s}<span className="sr">{out[j] ? 'izvan domena' : ti}</span></td>; })}</tr>)}</tbody></table></div>;
}
export function Step({ s }: { s: string }) {
  if (s.startsWith('%%')) return <SignTable t={JSON.parse(s.slice(2))} />;
  if (s.startsWith('%g')) return <Suspense fallback={null}><VizLazy c={JSON.parse(s.slice(2))} /></Suspense>;
  if (s.startsWith('## ')) return <h4><Rich t={s.slice(3)} /></h4>;
  return <div className={s.startsWith('↳') ? 'subst' : undefined}><Rich t={s.replace(/^↳ /, '')} /></div>;
}
/** Višeredni tekst: naslovi, liste, citati, tabele. */
export function Blocks({ t }: { t: string }) {
  const out: ReactNode[] = [], ls = t.split('\n');
  for (let i = 0; i < ls.length; ) {
    const l = ls[i];
    const take = (re: RegExp) => { const r: string[] = []; while (i < ls.length && re.test(ls[i])) r.push(ls[i++].replace(re, '')); return r; };
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('### ')) { out.push(<h3 key={i}><Rich t={l.slice(4)} /></h3>); i++; }
    else if (l.startsWith('- ')) { const k = i; out.push(<ul key={k}>{take(/^- /).map((x, j) => <li key={j}><Rich t={x} /></li>)}</ul>); }
    else if (/^\d+\. /.test(l)) { const k = i; out.push(<ol key={k}>{take(/^\d+\. /).map((x, j) => <li key={j}><Rich t={x} /></li>)}</ol>); }
    else if (l.startsWith('> ')) { const k = i; out.push(<div key={k} className="note">{take(/^> /).map((x, j) => <p key={j}><Rich t={x} /></p>)}</div>); }
    else if (l.startsWith('! ')) { const k = i; out.push(<div key={k} className="note warn">{take(/^! /).map((x, j) => <p key={j}><Rich t={x} /></p>)}</div>); }
    else if (l.startsWith('|')) { const k = i, rows = take(/^\|/).map((r) => r.replace(/\|\s*$/, '').split(' | ').map((c) => c.trim())); out.push(<div className="scroll" key={k}><table className="tbl"><thead><tr>{rows[0].map((c, j) => <th key={j}><Rich t={c} /></th>)}</tr></thead><tbody>{rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, m) => <td key={m}><Rich t={c} /></td>)}</tr>)}</tbody></table></div>); }
    else if (l.startsWith('%g') || l.startsWith('%%')) { out.push(<Step key={i} s={l} />); i++; }
    else { const k = i, p: string[] = []; while (i < ls.length && ls[i].trim() && !/^(### |- |\d+\. |> |! |\||%)/.test(ls[i])) p.push(ls[i++]); if (p.length) out.push(<p key={k}><Rich t={p.join(' ')} /></p>); else i++; }
  }
  return <>{out}</>;
}
