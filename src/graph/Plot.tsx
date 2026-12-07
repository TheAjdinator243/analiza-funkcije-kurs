/** Interaktivni koordinatni sistem (SVG): pomjeranje, zumiranje, tačno crtanje prekida i intervala. */
import { ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

export type View = [number, number, number, number];
export type Curve = { f: (x: number) => number; color?: string; dash?: boolean; label?: string; from?: number; to?: number; width?: number; colorAt?: (x: number) => string; hide?: boolean };
export type Dot = { x: number; y: number; label?: string; color?: string; open?: boolean; r?: number };
export type Line = { x?: number; y?: number; seg?: [number, number, number, number]; color?: string; dash?: boolean; label?: string };
const W = 800, H = 480;
const niceStep = (span: number) => { const p = 10 ** Math.floor(Math.log10(span / 8)); return [1, 2, 5, 10].map((k) => k * p).find((s) => span / s <= 10)!; };
export const fmtN = (v: number, d = 3) => (Math.abs(v) < 5e-10 ? '0' : Number(v.toFixed(d)).toString().replace('.', ',').replace('-', '−'));

function path(c: Curve, v: View): { d: string; color: string }[] {
  const [x0, x1, y0, y1] = v, h = y1 - y0, n = 700, out: { d: string; color: string }[] = [];
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * W, sy = (y: number) => H - ((Math.max(y0 - 2 * h, Math.min(y1 + 2 * h, y)) - y0) / h) * H;
  const a = Math.max(x0, c.from ?? -Infinity), b = Math.min(x1, c.to ?? Infinity);
  if (a >= b) return out;
  let d = '', col = '', px = NaN, py = NaN;
  const end = () => { if (d) out.push({ d, color: col }); d = ''; };
  const eps = 1e-9 * (b - a);
  for (let i = 0; i <= n; i++) {
    const x = i === 0 ? a + (c.from !== undefined && a === c.from ? eps : 0) : i === n ? b - (c.to !== undefined && b === c.to ? eps : 0) : a + ((b - a) * i) / n;
    let y = c.f(x);
    if (!isFinite(y)) {
      // dovrši krivu do ruba domena
      if (isFinite(py) && d) { let l = px, r = x; for (let k = 0; k < 30; k++) { const m = (l + r) / 2; isFinite(c.f(m)) ? (l = m) : (r = m); } const yl = c.f(l); if (Math.abs(yl) < 1e6) d += `L${sx(l).toFixed(2)},${sy(yl).toFixed(2)}`; }
      end(); px = x; py = NaN; continue;
    }
    const nc = c.colorAt ? c.colorAt(x) : c.color ?? 'var(--c1)';
    let brk = false;
    if (isFinite(py)) {
      const m = c.f((px + x) / 2);
      if (!isFinite(m)) brk = true;
      else if (Math.abs(y - py) > h * 0.6) { const lo = Math.min(y, py), hi = Math.max(y, py); if (m < lo - h * 0.05 || m > hi + h * 0.05 || (Math.sign(y) !== Math.sign(py) && Math.abs(y - py) > 2 * h && (Math.abs(m) > Math.abs(y) || Math.abs(m) > Math.abs(py)))) brk = true; else { const s = (c.f(px + 1e-6) - py) / 1e-6, e = (y - c.f(x - 1e-6)) / 1e-6; if (Math.abs((y - py) / (x - px)) > 5 * Math.max(Math.abs(s), Math.abs(e)) + 1) brk = true; } }
    } else if (!d && i > 0 && isNaN(py)) {
      let l = px, r = x; for (let k = 0; k < 30; k++) { const m = (l + r) / 2; isFinite(c.f(m)) ? (r = m) : (l = m); }
      const yr = c.f(r); if (Math.abs(yr) < 1e6) { col = nc; d = `M${sx(r).toFixed(2)},${sy(yr).toFixed(2)}`; }
    }
    if (brk) end();
    if (nc !== col && d) { d += `L${sx(x).toFixed(2)},${sy(y).toFixed(2)}`; end(); }
    col = nc;
    d += (d ? 'L' : 'M') + `${sx(x).toFixed(2)},${sy(y).toFixed(2)}`;
    px = x; py = y;
  }
  end();
  return out;
}
export function Plot({ view, curves = [], dots = [], lines = [], children, fills = [], onPick, label }: { view: View; curves?: Curve[]; dots?: Dot[]; lines?: Line[]; fills?: { from: number; to: number; color: string }[]; children?: ReactNode; onPick?: (x: number) => void; label?: string }) {
  const [v, setV] = useState<View>(view);
  const key = view.join();
  useEffect(() => setV(view), [key]); // eslint-disable-line
  const svg = useRef<SVGSVGElement>(null), drag = useRef<{ x: number; y: number; v: View; pick: boolean } | null>(null), id = useId().replace(/:/g, '');
  const [x0, x1, y0, y1] = v;
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * W, sy = (y: number) => H - ((y - y0) / (y1 - y0)) * H;
  const zoom = useCallback((k: number, cx?: number, cy?: number) => setV(([a, b, c, d]) => { const mx = cx ?? (a + b) / 2, my = cy ?? (c + d) / 2; if ((b - a) * k > 1e4 || (b - a) * k < 1e-3) return [a, b, c, d]; return [mx + (a - mx) * k, mx + (b - mx) * k, my + (c - my) * k, my + (d - my) * k]; }), []);
  useEffect(() => {
    const el = svg.current!;
    const w = (e: WheelEvent) => { if (!e.ctrlKey && !e.shiftKey) return; e.preventDefault(); const r = el.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, x0 + ((e.clientX - r.left) / r.width) * (x1 - x0), y1 - ((e.clientY - r.top) / r.height) * (y1 - y0)); };
    el.addEventListener('wheel', w, { passive: false });
    return () => el.removeEventListener('wheel', w);
  }, [x0, x1, y0, y1, zoom]);
  const toX = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return x0 + ((e.clientX - r.left) / r.width) * (x1 - x0); };
  const gx = niceStep(x1 - x0), gy = niceStep(y1 - y0);
  const ticks = (a: number, b: number, s: number) => { const r: number[] = []; for (let k = Math.ceil(a / s); k * s <= b; k++) r.push(Number((k * s).toPrecision(12))); return r; };
  const ax = Math.max(0, Math.min(H, sy(0))), ay = Math.max(0, Math.min(W, sx(0)));
  const paths = useMemo(() => curves.map((c) => (c.hide ? [] : path(c, v))), [curves, v]);
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label ?? 'Graf funkcije'}
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); const pick = !!onPick && !e.shiftKey; drag.current = { x: e.clientX, y: e.clientY, v, pick }; if (pick) onPick!(toX(e)); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; if (d.pick) { onPick!(Math.max(x0, Math.min(x1, toX(e)))); return; } const r = svg.current!.getBoundingClientRect(); const dx = ((e.clientX - d.x) / r.width) * (d.v[1] - d.v[0]), dy = ((e.clientY - d.y) / r.height) * (d.v[3] - d.v[2]); setV([d.v[0] - dx, d.v[1] - dx, d.v[2] + dy, d.v[3] + dy]); }}
        onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        <defs><clipPath id={id}><rect width={W} height={H} /></clipPath></defs>
        <rect width={W} height={H} className="pl-bg" />
        <g clipPath={`url(#${id})`}>
          {fills.map((f, i) => <rect key={i} x={sx(Math.max(f.from, x0 - 1))} width={Math.max(0, sx(Math.min(f.to, x1 + 1)) - sx(Math.max(f.from, x0 - 1)))} y={0} height={H} fill={f.color} opacity={0.1} />)}
          {ticks(x0, x1, gx).map((t) => <line key={'x' + t} x1={sx(t)} x2={sx(t)} y1={0} y2={H} className="pl-grid" />)}
          {ticks(y0, y1, gy).map((t) => <line key={'y' + t} y1={sy(t)} y2={sy(t)} x1={0} x2={W} className="pl-grid" />)}
          <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="pl-axis" /><line y1={0} y2={H} x1={sx(0)} x2={sx(0)} className="pl-axis" />
          {lines.map((l, i) => l.seg ? <line key={i} x1={sx(l.seg[0])} y1={sy(l.seg[1])} x2={sx(l.seg[2])} y2={sy(l.seg[3])} stroke={l.color ?? 'var(--mut)'} strokeWidth={1.8} strokeDasharray={l.dash ? '6 5' : undefined} />
            : l.x !== undefined ? <line key={i} x1={sx(l.x)} x2={sx(l.x)} y1={0} y2={H} stroke={l.color ?? 'var(--asy)'} strokeWidth={2} strokeDasharray="9 6" />
              : <line key={i} y1={sy(l.y!)} y2={sy(l.y!)} x1={0} x2={W} stroke={l.color ?? 'var(--asy)'} strokeWidth={2} strokeDasharray="9 6" />)}
          {paths.map((ps, i) => ps.map((p, j) => <path key={`${i}-${j}`} d={p.d} fill="none" stroke={p.color} strokeWidth={curves[i].width ?? 2.8} strokeDasharray={curves[i].dash ? '8 6' : undefined} strokeLinejoin="round" strokeLinecap="round" />))}
          {dots.map((d, i) => isFinite(d.y) && <g key={i}><circle cx={sx(d.x)} cy={sy(d.y)} r={d.r ?? 6} fill={d.open ? 'var(--card)' : d.color ?? 'var(--ink)'} stroke={d.color ?? 'var(--ink)'} strokeWidth={2.5} />
            {d.label && <text x={sx(d.x) + (sx(d.x) > W - 150 ? -10 : 10)} textAnchor={sx(d.x) > W - 150 ? 'end' : 'start'} y={sy(d.y) + (sy(d.y) < 30 ? 22 : -12)} className="pl-lab">{d.label}</text>}</g>)}
        </g>
        {ticks(x0, x1, gx).map((t) => t !== 0 && sx(t) > 14 && sx(t) < W - 26 && <text key={'a' + t} x={sx(t)} y={Math.min(H - 6, Math.max(18, ax + 18))} textAnchor="middle" className="pl-tick">{fmtN(t, 6)}</text>)}
        {ticks(y0, y1, gy).map((t) => t !== 0 && sy(t) > 18 && sy(t) < H - 6 && <text key={'b' + t} x={Math.max(34, Math.min(W - 6, ay - 7))} y={sy(t) + 5} textAnchor="end" className="pl-tick">{fmtN(t, 6)}</text>)}
        <text x={W - 14} y={Math.max(20, Math.min(H - 8, ax - 8))} className="pl-ax">x</text><text x={Math.min(W - 20, ay + 9)} y={17} className="pl-ax">y</text>
        {lines.filter((l) => l.label).map((l, i) => l.x !== undefined ? <text key={i} x={Math.min(W - 60, sx(l.x) + 6)} y={H - 14 - i * 18} className="pl-lab asy">{l.label}</text> : l.y !== undefined ? <text key={i} x={W - 10} textAnchor="end" y={sy(l.y) - 7} className="pl-lab asy">{l.label}</text> : null)}
      </svg>
      <div className="plot-ctl"><button onClick={() => zoom(1 / 1.4)} aria-label="Uvećaj">+</button><button onClick={() => zoom(1.4)} aria-label="Umanji">−</button><button onClick={() => setV(view)} aria-label="Vrati početni prikaz">⟲</button></div>
      {curves.some((c) => c.label) && <div className="legend">{curves.filter((c) => c.label && !c.hide).map((c, i) => <span key={i}><i style={{ borderTopColor: c.color ?? 'var(--c1)', borderTopStyle: c.dash ? 'dashed' : 'solid' }} />{c.label}</span>)}</div>}
      {children}
    </div>
  );
}
