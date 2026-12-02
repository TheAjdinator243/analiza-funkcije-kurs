/** Stranice aplikacije. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BANKS, LESSONS, MODULES, SIMS, getExam, getLesson, metaById } from '../content';
import { answer, importJson, lessonP, patchLesson, reset, score, useStore, get } from '../store';
import { P, diff, tex, vars } from '../math/expr';
import { dsteps } from '../math/steps';
import { Viz } from '../graph/Viz';
import { Blocks, Rich, Step, TeX } from './Rich';
import { Exercise, Quiz, QuizQ, Solution, hash, shuffle } from './Tasks';
import { clean } from './check';

const SECS = ['Uvod', 'Ideja', 'Definicija', 'Postupak', 'Vizualizacija', 'Primjeri', 'Česte greške', 'Vježba', 'Test'];
const LV = { L: 'Jednostavni primjeri', S: 'Srednje teški primjeri', T: 'Teški primjeri' } as const;
export const Bar = ({ v }: { v: number }) => <span className="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${v * 100}%` }} /></span>;
export const modProg = (n: number) => { const l = MODULES.find((m) => m.n === n)!.lessons, s = get(); return l.filter((x) => s.lessons[x.id]?.done).length / l.length; };
const lessonNo = (id: string) => id.slice(1).replace('-', '.');

export function Home() {
  const s = useStore(), done = LESSONS.filter((l) => s.lessons[l.id]?.done).length, last = metaById(s.last), next = last ?? LESSONS.find((l) => !s.lessons[l.id]?.done) ?? LESSONS[0];
  const t = Object.values(s.stats).reduce((a, x) => ({ ok: a.ok + x.ok, bad: a.bad + x.bad }), { ok: 0, bad: 0 });
  return (
    <main className="page home">
      <section className="hero">
        <div>
          <p className="over">FIT · Matematika I</p>
          <h1>Analiza funkcije, od nule do ispita</h1>
          <p className="lead">{LESSONS.length} lekcija u {MODULES.length + 1} modula. Svaki račun je raspisan korak po korak, a svaki graf možeš pomjerati.</p>
          <div className="row"><a className="btn big" href={'#/l/' + next.id}>{s.last ? 'Nastavi' : 'Započni'}: {lessonNo(next.id)} {next.title}</a></div>
        </div>
        <Viz c={{ t: 'tangent', f: 'x^3/3-x', x: -1.4, v: [-3.2, 3.2, -2.6, 2.6] }} />
      </section>
      <section className="facts"><div><b>{done}/{LESSONS.length}</b><span>završenih lekcija</span></div><div><b>{t.ok}</b><span>tačnih odgovora</span></div><div><b>{t.bad}</b><span>pogrešnih odgovora</span></div><div><b>{s.exams.final ? s.exams.final.best + ' %' : '–'}</b><span>završni ispit</span></div></section>
      <a className="card feature" href="#/m/13"><span className="over">Ispitni tip</span><h3><Rich t={'Analiza funkcije $f(x)=\\ln\\frac{P(x)}{Q(x)}$'} /></h3><p><Rich t={'Primjer s ispita $\\ln\\frac{1-2x}{x+3}$ riješen korak po korak, zatim parne, neparne i ostale funkcije ovog tipa – desetine potpuno riješenih analiza i izvodi tipa $\\operatorname{arctg}e^x-\\ln\\sqrt{\\dots}$.'} /></p><span className="btn">Otvori modul 13 →</span></a>
      <h2>Moduli</h2>
      <ol className="mods">{MODULES.map((m) => <li key={m.n}><a href={'#/m/' + m.n}><span className="num">{m.n}</span><div><h3>{m.title}</h3><p>{m.desc}</p><div className="meta"><Bar v={modProg(m.n)} /><span>{m.lessons.length} lekcija</span>{s.mods[m.n] && <span>test {s.mods[m.n].best} %</span>}</div></div></a></li>)}
        <li><a href="#/ispit"><span className="num">12</span><div><h3>Priprema za fakultetski ispit</h3><p>Zbirka zadataka u četiri nivoa, {SIMS.length} simulacija s bodovanjem i završni ispit iz cijelog kursa.</p></div></a></li></ol>
    </main>
  );
}
export function ModulePage({ n }: { n: number }) {
  const s = useStore(), m = MODULES.find((x) => x.n === n);
  if (!m) return <NotFound />;
  return (
    <main className="page"><p className="over">Modul {n}</p><h1>{m.title}</h1><p className="lead">{m.desc}</p>
      <ol className="lessons">{m.lessons.map((l) => { const p = lessonP(s, l.id); return <li key={l.id}><a href={'#/l/' + l.id}><span className={'tick' + (p.done ? ' on' : '')} aria-hidden>{p.done ? '✓' : ''}</span><span className="lt">{lessonNo(l.id)} {l.title}</span><span className="mut">{p.tries ? `test ${p.best} %` : p.seen.length ? 'započeto' : `${l.min} min`}</span></a></li>; })}</ol>
      <div className="card cta"><div><h3>Završni test modula</h3><p>15 pitanja iz svih lekcija. {s.mods[n] ? `Najbolji rezultat: ${s.mods[n].best} %, pokušaja: ${s.mods[n].tries}.` : 'Rezultat i objašnjenja dobijaš na kraju.'}</p></div><a className="btn" href={'#/test/' + n}>Pokreni test</a></div>
    </main>
  );
}
export function LessonPage({ id, sec }: { id: string; sec?: number }) {
  const s = useStore(), res = useMemo(() => { try { return { l: getLesson(id), e: '' }; } catch (e) { return { l: null, e: String(e) }; } }, [id]);
  const p = lessonP(s, id), k = sec ?? p.sec, [att, setAtt] = useState(1), head = useRef<HTMLHeadingElement>(null);
  const l = res.l;
  useEffect(() => { if (!l) return; patchLesson(id, (x) => ({ sec: k, seen: x.seen.includes(k) ? x.seen : [...x.seen, k] })); if (get().last !== id) import('../store').then((m) => m.set((q) => ({ ...q, last: id }))); window.scrollTo(0, 0); }, [id, k, l]);
  if (!l) return <main className="page"><h1>Lekcija nije pronađena</h1><p>{res.e}</p><a href="#/">Početna</a></main>;
  const idx = LESSONS.findIndex((x) => x.id === id), nxt = LESSONS[idx + 1], go = (i: number) => { location.hash = `#/l/${id}/${i}`; };
  const pick = (lv: 'L' | 'S' | 'T') => l.E.filter((e) => e.level === lv);
  return (
    <main className="page lesson">
      <p className="over"><a href={'#/m/' + l.mod}>Modul {l.mod}: {MODULES.find((m) => m.n === l.mod)!.title}</a></p>
      <h1 ref={head}>{lessonNo(id)} {l.title}</h1>
      <nav className="secs" aria-label="Dijelovi lekcije">{SECS.map((t, i) => <button key={i} aria-current={i === k ? 'step' : undefined} className={(i === k ? 'cur' : '') + (p.seen.includes(i) ? ' seen' : '')} onClick={() => go(i)}>{t}</button>)}</nav>
      <section className="body" key={id + k}>
        {k === 0 && <><h2>Šta ćemo naučiti i zašto</h2><Blocks t={l.A} /><div className="note"><p>Predviđeno trajanje: oko {l.min} minuta. Lekcija sadrži {l.E.length} riješenih primjera, {l.G.length} zadataka za vježbu i test od {l.H.length} pitanja.</p></div></>}
        {k === 1 && <><h2>Intuitivno objašnjenje</h2><Blocks t={l.B} /><Viz c={l.V[0]} /></>}
        {k === 2 && <><h2>Matematička definicija</h2><Blocks t={l.C} /></>}
        {k === 3 && <><h2>Postupak korak po korak</h2><Blocks t={l.D} /><h3>Postupak na primjeru</h3><div className="card task"><div className="q"><Rich t={l.E[0].q} /></div><Solution it={l.E[0]} open all /></div></>}
        {k === 4 && <><h2>Interaktivni grafovi</h2><p className="mut">Povuci klizač, klikni na graf ili ga pomjeri (Shift + povlačenje). Dugmad +, − i ⟲ mijenjaju prikaz.</p>{l.V.map((v, i) => <Viz key={i} c={v} />)}</>}
        {k === 5 && <><h2>Riješeni primjeri</h2>{(['L', 'S', 'T'] as const).map((lv) => <div key={lv}><h3>{LV[lv]}</h3>{pick(lv).map((e, i) => <article className="card task" key={i}><header><b>Primjer {i + 1}</b></header><div className="q"><Rich t={e.q} /></div><Solution it={e} /></article>)}</div>)}</>}
        {k === 6 && <><h2>Česte greške</h2>{l.F.map((f, i) => <article className="card mist" key={i}><div className="bad"><span>Pogrešno</span><Rich t={f.bad} /></div><div className="good"><span>Pravilno</span><Rich t={f.good} /></div><p><b>Zašto:</b> <Rich t={f.why} /></p></article>)}</>}
        {k === 7 && <><h2>Zadaci za vježbu</h2><p className="mut">Riješeno {p.ex.length} od {l.G.length}. Prihvata se svaki tačan zapis; više rješenja odvoji znakom ;.</p>{l.G.map((g, i) => <Exercise key={i} it={g} n={i + 1} done={p.ex.includes(i)} onDone={(ok) => { answer(id, ok); if (ok) patchLesson(id, (x) => ({ ex: x.ex.includes(i) ? x.ex : [...x.ex, i] })); }} />)}</>}
        {k === 8 && <><h2>Provjera znanja</h2><p className="mut">Za završetak lekcije potrebno je 55 %. {p.tries > 0 && `Najbolji rezultat: ${p.best} %, pokušaja: ${p.tries}.`}</p>
          <Quiz key={id + att} title={'Test: ' + l.title} qs={shuffle(l.H, hash(id) + att).map((q) => ({ ...q, lesson: undefined }))} learn seed={att * 97 + hash(id)} onAnswer={(_, ok) => answer(id, ok)} onFinish={(pct) => patchLesson(id, (x) => ({ best: Math.max(x.best, pct), tries: x.tries + 1, done: x.done || pct >= 55 }))} again={() => setAtt(att + 1)} /></>}
      </section>
      <div className="row between foot">{k > 0 ? <button className="btn ghost" onClick={() => go(k - 1)}>← {SECS[k - 1]}</button> : <span />}{k < 8 ? <button className="btn" onClick={() => go(k + 1)}>{SECS[k + 1]} →</button> : nxt ? <a className="btn" href={`#/l/${nxt.id}/0`}>Sljedeća lekcija: {nxt.title} →</a> : <a className="btn" href="#/ispit">Priprema za ispit →</a>}</div>
    </main>
  );
}
/** Teža priprema sadržaja nakon prvog iscrtavanja. */
function useReady<T>(make: () => T, key: string): T | null {
  const [v, setV] = useState<T | null>(null);
  useEffect(() => { setV(null); const t = setTimeout(() => setV(make()), 30); return () => clearTimeout(t); }, [key]); // eslint-disable-line
  return v;
}
const Wait = () => <p className="mut" role="status">Pripremam zadatke…</p>;
/** Bira pitanja ravnomjerno iz svih lekcija. */
function pool(ids: string[], count: number, seed: number): QuizQ[] {
  const per = ids.map((id) => shuffle(getLesson(id)!.H, seed + hash(id)).map((q) => ({ ...q, lesson: id }))), out: QuizQ[] = [];
  for (let r = 0; out.length < count; r++) { const layer = shuffle(per.map((x) => x[r]).filter(Boolean), seed + r); if (!layer.length) break; out.push(...layer.slice(0, count - out.length)); }
  return shuffle(out, seed + 5);
}
export function ModuleTest({ n }: { n: number }) {
  const m = MODULES.find((x) => x.n === n), [att, setAtt] = useState(() => Date.now() % 100000);
  const qs = useReady(() => (m ? pool(m.lessons.map((l) => l.id), 15, att) : []), n + '-' + att);
  if (!m) return <NotFound />;
  return <main className="page"><p className="over"><a href={'#/m/' + n}>Modul {n}: {m.title}</a></p><h1>Završni test modula</h1>{qs ? <Quiz key={att} title={'Test modula ' + n} qs={qs} seed={att} onAnswer={(q, ok) => q.lesson && answer(q.lesson, ok)} onFinish={(p) => score('mods', String(n), p)} again={() => setAtt(att + 1)} /> : <Wait />}</main>;
}
export function FinalExam() {
  const [att, setAtt] = useState(() => Date.now() % 100000), [on, setOn] = useState(false), s = useStore();
  const qs = useReady(() => (on ? pool(LESSONS.map((l) => l.id), 40, att) : null), att + '' + on);
  return <main className="page"><p className="over"><a href="#/ispit">Priprema za ispit</a></p><h1>Završni ispit</h1>
    {!on ? <><p className="lead">40 pitanja iz svih modula, 90 minuta, prolaz 55 %. Pitanja su u svakom pokušaju drugačija.</p>{s.exams.final && <p>Najbolji rezultat: {s.exams.final.best} %, pokušaja: {s.exams.final.tries}.</p>}<button className="btn big" onClick={() => setOn(true)}>Započni ispit</button></>
      : qs ? <Quiz key={att} title="Završni ispit" qs={qs} seed={att} minutes={90} onAnswer={(q, ok) => q.lesson && answer(q.lesson, ok)} onFinish={(p) => score('exams', 'final', p)} again={() => setAtt(att + 1)} /> : <Wait />}</main>;
}
export function ExamHome() {
  const s = useStore();
  return <main className="page"><p className="over">Modul 12</p><h1>Priprema za fakultetski ispit</h1><p className="lead">Prvo prođi zbirku po nivoima, zatim riješi simulacije na vrijeme.</p>
    <h2>Zbirka zadataka</h2><ol className="lessons">{BANKS.map((b, i) => <li key={i}><a href={'#/zbirka/' + i}><span className="tick" aria-hidden /><span className="lt">{b.title}<small>{b.desc}</small></span></a></li>)}</ol>
    <h2>Simulacije ispita</h2><ol className="lessons">{SIMS.map((x) => <li key={x.id}><a href={'#/sim/' + x.id}><span className={'tick' + ((s.exams[x.id]?.best ?? 0) >= 55 ? ' on' : '')} aria-hidden>{(s.exams[x.id]?.best ?? 0) >= 55 ? '✓' : ''}</span><span className="lt">{x.title}</span><span className="mut">{s.exams[x.id] ? `najbolje ${s.exams[x.id].best} %` : `${x.min} min`}</span></a></li>)}</ol>
    <div className="card cta"><div><h3>Završni ispit iz cijelog kursa</h3><p>40 pitanja iz modula 0–11.</p></div><a className="btn" href="#/zavrsni">Otvori</a></div></main>;
}
export function BankPage({ i }: { i: number }) {
  const b = useReady(() => getExam().banks[i], 'b' + i), s = useStore(), key = 'bank' + i, p = lessonP(s, key);
  if (!BANKS[i]) return <NotFound />;
  return <main className="page"><p className="over"><a href="#/ispit">Priprema za ispit</a></p><h1>{BANKS[i].title}</h1><p className="lead">{BANKS[i].desc}</p>{b ? <><p className="mut">Riješeno {p.ex.length} od {b.items.length}.</p>{b.items.map((g, k) => <Exercise key={k} it={g} n={k + 1} done={p.ex.includes(k)} onDone={(ok) => { if (ok) patchLesson(key, (x) => ({ ex: x.ex.includes(k) ? x.ex : [...x.ex, k] })); }} />)}</> : <Wait />}</main>;
}
export function SimPage({ id }: { id: string }) {
  const meta = SIMS.find((x) => x.id === id), [on, setOn] = useState(false), [att, setAtt] = useState(1), sim = useReady(() => getExam().sims.find((x) => x.id === id)!, id);
  if (!meta) return <NotFound />;
  return <main className="page"><p className="over"><a href="#/ispit">Simulacije ispita</a></p><h1>{meta.title}</h1>{!sim ? <Wait /> : !on ? <><p className="lead">{sim.qs.length} pitanja, {sim.qs.reduce((a, q) => a + q.pts, 0)} bodova, {meta.min} minuta. Dio A su pojedinačni zadaci, a dio B vodi kroz kompletnu analizu jedne funkcije.</p><p>Na kraju dobijaš bodove, objašnjenje svake greške i potpuno raspisanu analizu.</p><button className="btn big" onClick={() => setOn(true)}>Započni simulaciju</button></>
    : <Quiz key={att} title={meta.title} qs={sim.qs} seed={att * 31 + hash(id)} minutes={meta.min} onFinish={(p) => score('exams', id, p)} again={() => setAtt(att + 1)} extra={<><h3>Kompletno rješenje dijela B</h3>{sim.ref.map((r, k) => <article className="card task" key={k}><div className="q"><Rich t={r.q} /></div><Solution it={r} open all /></article>)}</>} />}</main>;
}
export function ProgressPage() {
  const s = useStore(), [msg, setMsg] = useState(''), file = useRef<HTMLInputElement>(null);
  const rows = Object.entries(s.stats).map(([id, t]) => ({ id, ...t, n: t.ok + t.bad, r: t.bad / (t.ok + t.bad) })).filter((x) => metaById(x.id) && x.bad > 0 && x.n >= 3).sort((a, b) => b.r - a.r || b.bad - a.bad).slice(0, 8);
  const tot = Object.values(s.stats).reduce((a, x) => ({ ok: a.ok + x.ok, bad: a.bad + x.bad }), { ok: 0, bad: 0 });
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' })); a.download = 'napredak-analiza-funkcije.json'; a.click(); };
  return <main className="page"><h1>Moj napredak</h1>
    <section className="facts"><div><b>{LESSONS.filter((l) => s.lessons[l.id]?.done).length}/{LESSONS.length}</b><span>završenih lekcija</span></div><div><b>{tot.ok}</b><span>tačnih odgovora</span></div><div><b>{tot.bad}</b><span>pogrešnih odgovora</span></div><div><b>{tot.ok + tot.bad ? Math.round((100 * tot.ok) / (tot.ok + tot.bad)) + ' %' : '–'}</b><span>uspješnost</span></div></section>
    <h2>Oblasti za ponavljanje</h2>{rows.length ? <ul className="weak">{rows.map((r) => <li key={r.id}><a href={`#/l/${r.id}/5`}>{lessonNo(r.id)} {metaById(r.id)!.title}</a><span>{r.bad} pogrešnih od {r.n}</span><Bar v={r.r} /></li>)}</ul> : <p className="mut">Ovdje će se pojaviti lekcije u kojima najviše griješiš, čim odgovoriš na barem tri pitanja iz neke oblasti.</p>}
    <h2>Po modulima</h2><div className="scroll"><table className="tbl"><thead><tr><th>Modul</th><th>Lekcije</th><th>Tačno / pogrešno</th><th>Test modula</th></tr></thead><tbody>{MODULES.map((m) => { const st = m.lessons.reduce((a, l) => ({ ok: a.ok + (s.stats[l.id]?.ok ?? 0), bad: a.bad + (s.stats[l.id]?.bad ?? 0) }), { ok: 0, bad: 0 }); return <tr key={m.n}><td><a href={'#/m/' + m.n}>{m.n}. {m.title}</a></td><td>{m.lessons.filter((l) => s.lessons[l.id]?.done).length}/{m.lessons.length}</td><td>{st.ok} / {st.bad}</td><td>{s.mods[m.n] ? `${s.mods[m.n].best} % (${s.mods[m.n].tries}×)` : '–'}</td></tr>; })}</tbody></table></div>
    <h2>Ispiti</h2><div className="scroll"><table className="tbl"><thead><tr><th>Ispit</th><th>Najbolje</th><th>Posljednje</th><th>Pokušaja</th></tr></thead><tbody>{[...SIMS, { id: 'final', title: 'Završni ispit' }].map((x) => { const e = s.exams[x.id]; return <tr key={x.id}><td>{x.title}</td><td>{e ? e.best + ' %' : '–'}</td><td>{e ? e.last + ' %' : '–'}</td><td>{e?.tries ?? 0}</td></tr>; })}</tbody></table></div>
    <h2>Podaci</h2><p className="mut">Napredak se čuva u ovom pregledniku. Za prenos na drugi računar izvezi datoteku i tamo je uvezi.</p><div className="row"><button className="btn ghost" onClick={save}>Izvezi napredak</button><button className="btn ghost" onClick={() => file.current?.click()}>Uvezi napredak</button><button className="btn ghost danger" onClick={() => { if (window.confirm('Obrisati sav napredak? Ovo se ne može poništiti.')) { reset(); setMsg('Napredak je obrisan.'); } }}>Obriši napredak</button><input ref={file} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setMsg(importJson(await f.text()) ? 'Napredak je uvezen.' : 'Datoteka nije ispravna.'); e.target.value = ''; }} /></div>{msg && <p role="status">{msg}</p>}</main>;
}
/** Slobodno istraživanje funkcija. */
export function LabPage() {
  const [src, setSrc] = useState('x^3/3-x'), [mode, setMode] = useState('tangent');
  const r = useMemo(() => { try { const f = clean(src), n = P(f); if ([...vars(n)].some((v) => v !== 'x')) throw new Error('Koristi samo varijablu x.'); const d = diff(n); return { f, d, d2: diff(d), st: dsteps(n), e: '' }; } catch (e) { return { e: (e as Error).message }; } }, [src]);
  const M: [string, string][] = [['trace', 'Vrijednost f(x)'], ['tangent', 'Tangenta i izvod'], ['secant', 'Sekanta'], ['mono', 'Rast i opadanje'], ['conv', 'Konveksnost']];
  return <main className="page"><h1>Laboratorija funkcija</h1><p className="lead">Upiši bilo koju funkciju i posmatraj njen graf, tangentu i izvode.</p>
    <div className="inp"><input value={src} onChange={(e) => setSrc(e.target.value)} aria-label="Funkcija" spellCheck={false} />{r.e ? <span className="pv err-t">{r.e}</span> : <span className="pv"><TeX t={'f(x)=' + tex(r.f!)} /></span>}</div>
    <div className="row">{['x^2*e^(-x)', 'x^2/(x-1)', 'ln(x)/x', 'x*sqrt(4-x^2)', 'sin(x)/x'].map((x) => <button key={x} className="btn ghost sm" onClick={() => setSrc(x)}><TeX t={tex(x)} /></button>)}</div>
    {!r.e && <><div className="secs">{M.map(([k, t]) => <button key={k} className={mode === k ? 'cur' : ''} onClick={() => setMode(k)}>{t}</button>)}</div><Viz key={mode + r.f} c={{ t: mode, f: r.f, v: [-6, 6, -5, 5], x: 1 }} />
      <div className="card"><p><TeX t={"f'(x)=" + tex(r.d!)} /></p><p><TeX t={"f''(x)=" + tex(r.d2!)} /></p><details><summary>Kako je izračunat prvi izvod</summary><ol className="steps">{r.st!.map((x, i) => <li key={i} className={x.startsWith('↳') ? 'subli' : undefined}><Step s={x} /></li>)}</ol></details></div></>}
    <p className="mut">Zapis: + − * / ^, sqrt(), cbrt(), ln(), e^(), sin(), cos(), tg(), abs(), pi.</p></main>;
}
export const NotFound = () => <main className="page"><h1>Stranica ne postoji</h1><p>Adresa je pogrešna ili je sadržaj premješten.</p><a className="btn" href="#/">Na početnu</a></main>;
