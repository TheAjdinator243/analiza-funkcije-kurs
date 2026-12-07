/** Vizualizacije koje se u lekcijama pozivaju preko konfiguracije {"t":"trace","f":"x^2",…}. */
import { useMemo, useState } from 'react';
import { P, at, diff, ev, tex } from '../math/expr';
export type GraphCfg = { t: string; cap?: string; [k: string]: any };
import { Curve, Dot, Line, Plot, View, fmtN } from './Plot';
import { Rich, TeX } from '../ui/Rich';

const V0: View = [-6, 6, -4, 5];
const Slider = ({ label, v, set, min, max, step }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number }) => (
  <label className="slider"><span><TeX t={`${label}=${fmtN(v).replace('−', '-').replace(',', '{,}')}`} /></span><input type="range" min={min} max={max} step={step ?? (max - min) / 400} value={v} onChange={(e) => set(+e.target.value)} aria-label={label} /></label>
);
const g = (e: string) => { const n = P(e); return (x: number) => ev(n, { x }); };
const UP = 'var(--up)', DN = 'var(--dn)';

export function Viz({ c }: { c: GraphCfg }) {
  const T = MAP[c.t] ?? Plain;
  return <figure className="viz"><T c={c} />{c.cap && <figcaption><Rich t={c.cap} /></figcaption>}</figure>;
}
type Pr = { c: GraphCfg };
const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
/** Više funkcija, asimptote i označene tačke. */
function Plain({ c }: Pr) {
  const fs: any[] = c.fs ?? (c.f ? [c.f] : []);
  const curves = useMemo<Curve[]>(() => [...fs.map((f, i) => typeof f === 'string' ? { f: g(f), color: COL[i % 4], label: fs.length > 1 ? `y = ${f}` : undefined } : { f: g(f.f), color: COL[(f.c ?? i) % 4], dash: f.dash, from: f.from, to: f.to, label: f.l }), ...(c.la ?? []).map((l: string) => ({ f: g(l), color: 'var(--asy)', dash: true, width: 2, label: `kosa asimptota y = ${pretty(l)}` }))], [c]); // eslint-disable-line
  const N: Record<string, string> = { N: 'nula', max: 'max', min: 'min', I: 'infleksija' };
  const dots: Dot[] = [...(c.dots ?? []).map((d: any) => ({ x: d[0], y: d[1], label: d[2], open: d[3] })), ...(c.marks ?? []).map((m: any) => ({ x: m[0], y: m[1], label: `${N[m[2]]} (${fmtN(m[0], 2)}; ${fmtN(m[1], 2)})`, color: m[2] === 'max' ? 'var(--dn)' : m[2] === 'min' ? 'var(--up)' : m[2] === 'I' ? 'var(--c4)' : 'var(--ink)' }))];
  const lines: Line[] = [...(c.va ?? []).map((x: number) => ({ x, label: `x = ${fmtN(x)}` })), ...(c.ha ?? []).map((y: number) => ({ y, label: `y = ${fmtN(y)}` })), ...(c.segs ?? []).map((s: any) => ({ seg: s, dash: true }))];
  return <Plot view={c.v ?? autoView(c)} curves={curves} dots={dots} lines={lines} fills={c.fills} />;
}
const pretty = (s: string) => s.replace(/[()]/g, '').replace(/\*/g, '').replace(/\+-/g, '−').replace(/\./g, ',');
function autoView(c: GraphCfg): View {
  const m: number[][] = c.marks ?? [], xs = [...m.map((k) => k[0]), ...(c.va ?? []), 0], ys = [...m.map((k) => k[1]), ...(c.ha ?? []), 0];
  const a = Math.min(...xs), b = Math.max(...xs), p = Math.min(...ys), q = Math.max(...ys), w = Math.max(4, (b - a) * 0.8), h = Math.max(3, (q - p) * 0.7);
  return [a - w, b + w, p - h, q + h];
}
/** Pomjeranje x i praćenje f(x). */
function Trace({ c }: Pr) {
  const v: View = c.v ?? V0, [x, setX] = useState<number>(c.x ?? 1), f = useMemo(() => g(c.f), [c.f]), y = f(x);
  const curves = useMemo<Curve[]>(() => [{ f, color: 'var(--c1)' }], [f]);
  return <><Plot view={v} curves={curves} onPick={(k) => setX(Math.round(k * 100) / 100)} dots={[{ x, y, color: 'var(--c2)' }]} lines={isFinite(y) ? [{ seg: [x, 0, x, y], dash: true }, { seg: [0, y, x, y], dash: true }] : []} /><div className="ctl"><Slider label="x" v={x} set={setX} min={v[0]} max={v[1]} step={0.05} /><output><TeX t={`f(${fmtN(x).replace('−', '-').replace(',', '{,}')})`} /> {isFinite(y) ? `= ${fmtN(y)}` : 'nije definisano'}</output></div></>;
}
/** Parametri: f sadrži a, b, c… */
function Param({ c }: Pr) {
  const ps: [string, number, number, number][] = c.p, [vs, setVs] = useState<Record<string, number>>(Object.fromEntries(ps.map((p) => [p[0], p[3]])));
  const n = P(c.f), curves = useMemo<Curve[]>(() => [{ f: (x) => ev(n, { x, ...vs }), color: 'var(--c1)' }, ...(c.ref ? [{ f: g(c.ref), color: 'var(--mut)', dash: true, label: 'polazna funkcija', width: 2 }] : [])], [vs, c]); // eslint-disable-line
  return <><Plot view={c.v ?? V0} curves={curves} /><div className="ctl"><output><TeX t={`f(x)=${tex(c.f)}`} /></output>{ps.map((p) => <Slider key={p[0]} label={p[0]} v={vs[p[0]]} set={(k) => setVs({ ...vs, [p[0]]: k })} min={p[1]} max={p[2]} step={0.1} />)}</div></>;
}
/** Približavanje tački s obje strane. */
function Limit({ c }: Pr) {
  const a: number = c.a, [k, setK] = useState(0), h = 2 * 10 ** (-k), f = useMemo(() => g(c.f), [c.f]), f2 = useMemo(() => (c.f2 ? g(c.f2) : f), [c.f2, f]);
  const curves = useMemo<Curve[]>(() => (c.f2 ? [{ f, color: 'var(--c1)', to: a }, { f: f2, color: 'var(--c1)', from: a }] : [{ f, color: 'var(--c1)' }]), [c]); // eslint-disable-line
  const l = f(a - h), r = f2(a + h), rows = [1, 0.1, 0.01, 0.001, 0.0001];
  const dots: Dot[] = [{ x: a - h, y: l, color: 'var(--c2)', label: 'slijeva' }, { x: a + h, y: r, color: 'var(--c4)', label: 'zdesna' }, ...(c.open ?? []).map((y: number) => ({ x: a, y, open: true, color: 'var(--c1)' })), ...(c.dot !== undefined ? [{ x: a, y: c.dot, color: 'var(--c1)' }] : [])];
  return <><Plot view={c.v ?? V0} curves={curves} dots={dots} lines={[{ seg: [a, -999, a, 999], dash: true }, { seg: [a - h, 0, a - h, l], dash: true, color: 'var(--c2)' }, { seg: [a + h, 0, a + h, r], dash: true, color: 'var(--c4)' }]} />
    <div className="ctl"><label className="slider"><span>Približi se tački x = {fmtN(a)}</span><input type="range" min={0} max={4} step={0.02} value={k} onChange={(e) => setK(+e.target.value)} aria-label="Približavanje" /></label><output>udaljenost h = {fmtN(h, 5)}</output></div>
    <div className="scroll"><table className="nums"><thead><tr><th>x slijeva</th><th>f(x)</th><th>x zdesna</th><th>f(x)</th></tr></thead><tbody>{rows.map((d) => <tr key={d}><td>{fmtN(a - d, 5)}</td><td>{show(f(a - d))}</td><td>{fmtN(a + d, 5)}</td><td>{show(f2(a + d))}</td></tr>)}</tbody></table></div></>;
}
const show = (y: number) => (isFinite(y) ? fmtN(y, 5) : '—');
/** Ponašanje u beskonačnosti. */
function Inf({ c }: Pr) {
  const [k, setK] = useState(1), x = 10 ** k, f = useMemo(() => g(c.f), [c.f]), curves = useMemo<Curve[]>(() => [{ f, color: 'var(--c1)' }], [f]);
  return <><Plot view={[c.two === false ? -1 : -x * 1.15, x * 1.15, ...(c.y as [number, number])]} curves={curves} dots={[{ x, y: f(x), color: 'var(--c4)' }, ...(c.two === false ? [] : [{ x: -x, y: f(-x), color: 'var(--c2)' }])]} lines={c.L !== undefined ? [{ y: c.L, label: `y = ${fmtN(c.L)}` }] : []} /><div className="ctl"><label className="slider"><span>Koliko daleko gledamo</span><input type="range" min={0.5} max={4} step={0.02} value={k} onChange={(e) => setK(+e.target.value)} aria-label="Udaljenost" /></label><output>f({fmtN(x, 0)}) = {show(f(x))}{c.two === false ? '' : `,  f(−${fmtN(x, 0)}) = ${show(f(-x))}`}</output></div></>;
}
/** Sekanta prelazi u tangentu. */
function Secant({ c }: Pr) {
  const v: View = c.v ?? V0, [x0, setX0] = useState<number>(c.x ?? 1), [h, setH] = useState(1.5), f = useMemo(() => g(c.f), [c.f]), d = useMemo(() => { const n = diff(c.f); return (x: number) => ev(n, { x }); }, [c.f]);
  const s = (f(x0 + h) - f(x0)) / h, curves = useMemo<Curve[]>(() => [{ f, color: 'var(--c1)', label: 'f' }, { f: (x) => f(x0) + s * (x - x0), color: 'var(--c2)', label: 'sekanta', width: 2.2 }, { f: (x) => f(x0) + d(x0) * (x - x0), color: 'var(--c3)', dash: true, label: 'tangenta', width: 2.2 }], [x0, h, c.f]); // eslint-disable-line
  return <><Plot view={v} curves={curves} dots={[{ x: x0, y: f(x0), label: 'A' }, { x: x0 + h, y: f(x0 + h), label: 'B', color: 'var(--c2)' }]} lines={[{ seg: [x0, f(x0), x0 + h, f(x0)], dash: true }, { seg: [x0 + h, f(x0), x0 + h, f(x0 + h)], dash: true }]} /><div className="ctl"><Slider label="x_0" v={x0} set={setX0} min={v[0] + 0.5} max={v[1] - 0.5} step={0.05} /><Slider label="h" v={h} set={(k) => setH(Math.max(0.01, k))} min={0.01} max={2.5} step={0.01} /><output>nagib sekante: {fmtN(s, 4)} · nagib tangente f′(x₀): {fmtN(d(x0), 4)}</output></div></>;
}
/** Tangenta klizi po grafu; po želji se crta i f′. */
function Tangent({ c }: Pr) {
  const v: View = c.v ?? V0, [x0, setX0] = useState<number>(c.x ?? 1), [dv, setDv] = useState(!!c.d), f = useMemo(() => g(c.f), [c.f]), d = useMemo(() => { const n = diff(c.f); return (x: number) => ev(n, { x }); }, [c.f]);
  const k = d(x0), curves = useMemo<Curve[]>(() => [{ f, color: 'var(--c1)', label: 'f' }, { f: (x) => f(x0) + k * (x - x0), color: k > 1e-3 ? UP : k < -1e-3 ? DN : 'var(--c3)', label: 'tangenta', width: 2.2, from: x0 - (v[1] - v[0]) / 5, to: x0 + (v[1] - v[0]) / 5 }, { f: d, color: 'var(--c4)', dash: true, label: "izvod f′", hide: !dv }], [x0, dv, c.f]); // eslint-disable-line
  return <><Plot view={v} curves={curves} onPick={(x) => setX0(Math.round(x * 100) / 100)} dots={[{ x: x0, y: f(x0) }, ...(dv ? [{ x: x0, y: k, color: 'var(--c4)', label: 'f′(x₀)' }] : [])]} /><div className="ctl"><Slider label="x_0" v={x0} set={setX0} min={v[0]} max={v[1]} step={0.02} /><output>f′(x₀) = {show(k)} → {k > 1e-3 ? 'funkcija raste ↗' : k < -1e-3 ? 'funkcija opada ↘' : 'tangenta je vodoravna'}</output><label className="chk"><input type="checkbox" checked={dv} onChange={(e) => setDv(e.target.checked)} /> prikaži graf izvoda</label></div></>;
}
/** Rast/opadanje (mod 1) ili konveksnost (mod 2) obojeni duž grafa. */
function Colored({ c }: Pr) {
  const conv = c.t === 'conv', v: View = c.v ?? V0, [x0, setX0] = useState<number>(c.x ?? v[0] + (v[1] - v[0]) * 0.3), f = useMemo(() => g(c.f), [c.f]);
  const [d1, d2] = useMemo(() => { const a = diff(c.f), b = diff(a); return [(x: number) => ev(a, { x }), (x: number) => ev(b, { x })]; }, [c.f]);
  const q = conv ? d2 : d1, k = q(x0), m = d1(x0);
  const curves = useMemo<Curve[]>(() => [{ f, colorAt: (x) => (q(x) >= 0 ? UP : DN) }, { f: (x) => f(x0) + m * (x - x0), color: 'var(--mut)', width: 2, from: x0 - (v[1] - v[0]) / 6, to: x0 + (v[1] - v[0]) / 6 }], [x0, c.f]); // eslint-disable-line
  const dots: Dot[] = [{ x: x0, y: f(x0) }, ...(c.marks ?? []).map((p: any) => ({ x: p[0], y: p[1], label: p[2], color: 'var(--c4)' }))];
  return <><Plot view={v} curves={curves} dots={dots} lines={[...(c.va ?? []).map((x: number) => ({ x, label: `x = ${fmtN(x)}` })), ...(c.ha ?? []).map((y: number) => ({ y, label: `y = ${fmtN(y)}` }))]} onPick={(x) => setX0(Math.round(x * 100) / 100)} /><div className="legend"><span><i style={{ borderTopColor: UP }} />{conv ? 'konveksna ∪ (f″ > 0)' : 'raste (f′ > 0)'}</span><span><i style={{ borderTopColor: DN }} />{conv ? 'konkavna ∩ (f″ < 0)' : 'opada (f′ < 0)'}</span></div><div className="ctl"><Slider label="x" v={x0} set={setX0} min={v[0]} max={v[1]} step={0.02} /><output>{conv ? 'f″' : 'f′'}(x) = {show(k)} → {Math.abs(k) < 0.02 ? (conv ? 'moguća infleksija' : 'stacionarna tačka') : k > 0 ? (conv ? 'konveksna ∪' : 'raste ↗') : conv ? 'konkavna ∩' : 'opada ↘'}</output></div></>;
}
/** Jedinična kružnica uz sinus i kosinus. */
function Circle() {
  const [a, setA] = useState(40), t = (a * Math.PI) / 180, R = 120, cx = 160, cy = 160, x = Math.cos(t), y = Math.sin(t);
  return <><svg viewBox="0 0 320 320" className="circle" role="img" aria-label="Jedinična kružnica"><circle cx={cx} cy={cy} r={R} className="uc" /><line x1={20} x2={300} y1={cy} y2={cy} className="pl-axis" /><line y1={20} y2={300} x1={cx} x2={cx} className="pl-axis" /><line x1={cx} y1={cy} x2={cx + R * x} y2={cy - R * y} stroke="var(--ink)" strokeWidth={2} /><line x1={cx} y1={cy} x2={cx + R * x} y2={cy} stroke="var(--c2)" strokeWidth={5} /><line x1={cx + R * x} y1={cy} x2={cx + R * x} y2={cy - R * y} stroke="var(--c1)" strokeWidth={5} /><circle cx={cx + R * x} cy={cy - R * y} r={6} fill="var(--ink)" /></svg><div className="legend"><span><i style={{ borderTopColor: 'var(--c2)' }} />kosinus (vodoravno)</span><span><i style={{ borderTopColor: 'var(--c1)' }} />sinus (uspravno)</span></div><div className="ctl"><label className="slider"><span>ugao {a}°</span><input type="range" min={0} max={360} value={a} onChange={(e) => setA(+e.target.value)} aria-label="Ugao u stepenima" /></label><output>cos = {fmtN(x)} · sin = {fmtN(y)} · tg = {Math.abs(x) < 1e-9 ? 'nije definisan' : fmtN(y / x)}</output></div></>;
}
/** Brojevna prava s udaljenostima (apsolutna vrijednost). */
function NumberLine({ c }: Pr) {
  const [x, setX] = useState(-3), m: number = c.m ?? 0, sx = (k: number) => 400 + k * 38;
  return <><svg viewBox="0 0 800 130" role="img" aria-label="Brojevna prava"><line x1={10} x2={790} y1={80} y2={80} className="pl-axis" />{Array.from({ length: 19 }, (_, i) => i - 9).map((k) => <g key={k}><line x1={sx(k)} x2={sx(k)} y1={74} y2={86} className="pl-axis" /><text x={sx(k)} y={106} textAnchor="middle" className="pl-tick">{k}</text></g>)}<line x1={sx(m)} x2={sx(x)} y1={52} y2={52} stroke="var(--c2)" strokeWidth={4} /><text x={(sx(m) + sx(x)) / 2} y={40} textAnchor="middle" className="pl-lab">{fmtN(Math.abs(x - m))}</text><circle cx={sx(m)} cy={80} r={6} fill="var(--ink)" /><circle cx={sx(x)} cy={80} r={8} fill="var(--c1)" /></svg><div className="ctl"><Slider label="x" v={x} set={setX} min={-9} max={9} step={0.5} /><output><TeX t={m ? `|x-${m}|` : '|x|'} /> = {fmtN(Math.abs(x - m))}</output></div></>;
}
const MAP: Record<string, (p: Pr) => any> = { plain: Plain, trace: Trace, param: Param, limit: Limit, inf: Inf, secant: Secant, tangent: Tangent, mono: Colored, conv: Colored, circle: Circle, line: NumberLine };
export const VIZ_TYPES = Object.keys(MAP);
export { at };
