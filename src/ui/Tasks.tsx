/** Zadaci: korak-po-korak rješenja, vježbe, testovi i ispiti. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { parse, tex } from '../math/expr';
import type { Item } from '../gen/types';
import { Rich, Step, TeX } from './Rich';
import { check, clean, Verdict } from './check';

/** Deterministično miješanje prema sjemenu. */
export function shuffle<T>(a: T[], seed: number): T[] {
  const r = [...a];
  let s = seed >>> 0 || 1;
  for (let i = r.length - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Rješenje koje se otkriva korak po korak. */
export function Solution({ it, open, all }: { it: Item; open?: boolean; all?: boolean }) {
  const n = it.steps.length, [k, setK] = useState(all ? n : 0), [on, setOn] = useState(!!open);
  useEffect(() => { if (open) setOn(true); }, [open]);
  if (!n) return it.why ? <p className="why"><Rich t={it.why} /></p> : null;
  if (!on) return <div className="row"><button className="btn ghost" onClick={() => { setOn(true); setK(Math.max(1, k)); }}>Riješi korak po korak</button><button className="btn ghost" onClick={() => { setOn(true); setK(n); }}>Prikaži cijelo rješenje</button></div>;
  const shown = Math.max(k, 1);
  return (
    <div className="sol">
      <ol className="steps">{it.steps.slice(0, shown).map((s, i) => <li key={i} className={s.startsWith('## ') ? 'head' : s.startsWith('%') ? 'wide' : s.startsWith('↳') ? 'subli' : undefined}><Step s={s} /></li>)}</ol>
      {shown < n ? <div className="row"><button className="btn" onClick={() => setK(shown + 1)}>Sljedeći korak</button><button className="btn ghost" onClick={() => setK(n)}>Sve korake ({n})</button></div>
        : <p className="result"><span>Rezultat</span> <Rich t={it.a} /></p>}
    </div>
  );
}
function Preview({ v }: { v: string }) {
  if (!v.trim()) return <span className="pv mut">Pregled zapisa će se pojaviti ovdje.</span>;
  try { return <span className="pv"><TeX t={v.split(';').filter((x) => x.trim()).map((x) => tex(parse(clean(x)))).join(';\\ ')} /></span>; } catch { return <span className="pv mut">Nepotpun zapis…</span>; }
}
export type Reply = { choice?: string; text?: string };
/** Polje za odgovor: ponuđeni odgovori ili unos. */
function AnswerField({ it, seed, v, set, locked, onEnter }: { it: Item; seed: number; v: Reply; set: (r: Reply) => void; locked: boolean; onEnter?: () => void }) {
  const opts = useMemo(() => shuffle([it.a, ...(it.wrong ?? []).map((w) => w[0])], seed + hash(it.q)), [it, seed]);
  if (isMcq(it)) return (
    <div className="opts" role="radiogroup">{opts.map((o) => {
      const st = locked ? (o === it.a ? ' good' : o === v.choice ? ' bad' : '') : v.choice === o ? ' sel' : '';
      return <button key={o} role="radio" aria-checked={v.choice === o} className={'opt' + st} disabled={locked} onClick={() => set({ choice: o })}><Rich t={o} />{locked && o === it.a && <em>tačno</em>}{locked && o === v.choice && o !== it.a && <em>tvoj odgovor</em>}</button>;
    })}</div>
  );
  return <div className="inp"><input value={v.text ?? ''} disabled={locked} spellCheck={false} autoComplete="off" aria-label="Odgovor" placeholder={it.ans!.includes(';') ? 'npr. 2; -3' : 'npr. 3/4, 2x-1, sqrt(5)'} onChange={(e) => set({ text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} /><Preview v={v.text ?? ''} /></div>;
}
export const isMcq = (it: Item) => !it.input && (it.wrong?.length ?? 0) >= 2;
export function grade(it: Item, r: Reply | undefined): Verdict {
  if (!r || (!r.choice && !r.text?.trim())) return { ok: false, msg: 'Pitanje nije odgovoreno.' };
  if (isMcq(it)) return r.choice === it.a ? { ok: true, msg: it.why || 'Tačno!' } : { ok: false, msg: it.wrong!.find((w) => w[0] === r.choice)?.[1] ?? 'Nije tačno.' };
  return check(it, r.text!);
}
/** Vježba s trenutnom povratnom informacijom. */
export function Exercise({ it: raw, n, done, onDone, tag }: { it: Item; n: number; done?: boolean; onDone?: (ok: boolean) => void; tag?: string }) {
  const it = useMemo<Item>(() => (raw.ans ? { ...raw, input: true } : raw), [raw]);
  const [r, setR] = useState<Reply>({}), [v, setV] = useState<Verdict | null>(null), [first, setFirst] = useState(true);
  const can = isMcq(it) || !!it.ans;
  const submit = () => { const g = grade(it, r); setV(g); if (!isMcq(it) && !r.text?.trim()) return; if (first) { setFirst(false); onDone?.(g.ok); } else if (g.ok) onDone?.(true); };
  return (
    <article className="card task">
      <header><b>{n}.</b>{tag && <span className="tag">{tag}</span>}{done && <span className="tag ok">riješeno</span>}</header>
      <div className="q"><Rich t={it.q} /></div>
      {can && <AnswerField it={it} seed={n} v={r} set={(x) => { setR(x); if (!v?.ok) setV(null); }} locked={!!v?.ok} onEnter={submit} />}
      {can && !v?.ok && <div className="row"><button className="btn" onClick={submit} disabled={!r.choice && !r.text?.trim()}>Provjeri</button></div>}
      {v && <div className={'fb ' + (v.ok ? 'good' : 'bad')} role="status"><b>{v.ok ? 'Tačno.' : 'Još nije tačno.'}</b> {v.msg !== 'Tačno!' && <Rich t={v.msg} />}</div>}
      <Solution it={it} />
      {!can && !done && <div className="row"><span className="mut">Riješi na papiru, uporedi s rješenjem:</span><button className="btn ghost" onClick={() => onDone?.(true)}>Moje rješenje je isto</button></div>}
    </article>
  );
}
export type QuizQ = Item & { lesson?: string; pts?: number; part?: string };
/** Test/ispit. learn=true daje objašnjenje odmah, inače na kraju. */
export function Quiz({ qs, learn, seed, minutes, onAnswer, onFinish, extra, again, title }: { qs: QuizQ[]; learn?: boolean; seed: number; minutes?: number; onAnswer?: (q: QuizQ, ok: boolean) => void; onFinish: (pct: number) => void; extra?: React.ReactNode; again: () => void; title: string }) {
  const [i, setI] = useState(0), [rs, setRs] = useState<Record<number, Reply>>({}), [lock, setLock] = useState<Record<number, Verdict>>({}), [end, setEnd] = useState(false);
  const [left, setLeft] = useState((minutes ?? 0) * 60), top = useRef<HTMLDivElement>(null), fin = useRef(false);
  const finish = (cur = rs) => {
    if (fin.current) return;
    fin.current = true;
    const g: Record<number, Verdict> = {};
    qs.forEach((q, k) => { g[k] = lock[k] ?? grade(q, cur[k]); if (!lock[k]) onAnswer?.(q, g[k].ok); });
    setLock(g); setEnd(true);
    const tot = qs.reduce((s, q) => s + (q.pts ?? 1), 0), got = qs.reduce((s, q, k) => s + (g[k].ok ? q.pts ?? 1 : 0), 0);
    onFinish(Math.round((100 * got) / tot));
    setTimeout(() => top.current?.scrollIntoView({ block: 'start' }), 0);
  };
  const finRef = useRef(finish); finRef.current = finish;
  useEffect(() => { if (!minutes || end) return; const t = setInterval(() => setLeft((x) => { if (x <= 1) { finRef.current(); return 0; } return x - 1; }), 1000); return () => clearInterval(t); }, [minutes, end]);
  const tot = qs.reduce((s, q) => s + (q.pts ?? 1), 0), got = qs.reduce((s, q, k) => s + (lock[k]?.ok ? q.pts ?? 1 : 0), 0);
  if (end) {
    const pct = Math.round((100 * got) / tot), bad = qs.filter((_, k) => !lock[k].ok).length;
    return (
      <div ref={top} className="quiz-end">
        <div className={'card score ' + (pct >= 55 ? 'good' : 'bad')}><strong>{pct} %</strong><div><h3>{title}</h3><p>{got} od {tot} {qs[0].pts ? 'bodova' : 'tačnih odgovora'}. {pct >= 90 ? 'Odlično, gradivo je savladano.' : pct >= 55 ? 'Položeno. Pregledaj greške ispod prije nego nastaviš.' : 'Još nije dovoljno (prolaz je 55 %). Pogledaj objašnjenja grešaka i ponovi.'}{bad > 0 && ` Broj grešaka: ${bad}.`}</p><button className="btn" onClick={again}>Pokušaj ponovo</button></div></div>
        <h3>Pregled odgovora i detaljna rješenja</h3>
        {qs.map((q, k) => <article className="card task" key={k}><header><b>{k + 1}.</b><span className={'tag ' + (lock[k].ok ? 'ok' : 'err')}>{lock[k].ok ? 'tačno' : 'netačno'}</span>{q.pts && <span className="mut">{lock[k].ok ? q.pts : 0}/{q.pts} bodova</span>}{q.lesson && !lock[k].ok && <a href={'#/l/' + q.lesson}>ponovi lekciju</a>}</header><div className="q"><Rich t={q.q} /></div>
          {isMcq(q) ? <AnswerField it={q} seed={seed} v={rs[k] ?? {}} set={() => {}} locked /> : <p>Tvoj odgovor: <b>{rs[k]?.text || '—'}</b> · tačno: <Rich t={q.a} /></p>}
          {!lock[k].ok && <div className="fb bad"><b>Zašto nije tačno:</b> <Rich t={lock[k].msg} /></div>}
          {q.why && <div className="fb good"><b>Objašnjenje:</b> <Rich t={q.why} /></div>}
          {q.steps.length > 0 && <Solution it={q} />}</article>)}
        {extra}
      </div>
    );
  }
  const q = qs[i], L = lock[i], r = rs[i] ?? {}, has = !!r.choice || !!r.text?.trim(), answered = qs.filter((_, k) => rs[k]?.choice || rs[k]?.text?.trim()).length;
  const confirm_ = () => { if (!has || L) return; const g = grade(q, r); setLock({ ...lock, [i]: g }); onAnswer?.(q, g.ok); };
  return (
    <div className="quiz" ref={top}>
      <div className="quiz-top"><span>Pitanje {i + 1} / {qs.length}{q.pts ? ` · ${q.pts} bodova` : ''}</span>{minutes ? <span className={left < 300 ? 'err-t' : ''}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span> : null}</div>
      <div className="dots">{qs.map((_, k) => <button key={k} aria-label={`Pitanje ${k + 1}`} aria-current={k === i} disabled={learn && k > i && !lock[k - 1] && !lock[k]} className={(k === i ? 'cur ' : '') + (learn ? (lock[k] ? (lock[k].ok ? 'ok' : 'err') : '') : rs[k]?.choice || rs[k]?.text ? 'has' : '')} onClick={() => setI(k)}>{k + 1}</button>)}</div>
      {q.part && <p className="part">{q.part}</p>}
      <article className="card task"><div className="q"><Rich t={q.q} /></div><AnswerField key={i} it={q} seed={seed} v={r} set={(x) => !L && setRs({ ...rs, [i]: x })} locked={!!L} onEnter={learn ? confirm_ : undefined} />
        {L && <div className={'fb ' + (L.ok ? 'good' : 'bad')} role="status"><b>{L.ok ? 'Tačno.' : 'Netačno.'}</b> {L.msg !== 'Tačno!' && <Rich t={L.msg} />}{!L.ok && q.why && <> Tačan odgovor: <Rich t={q.a} /> – <Rich t={q.why} /></>}</div>}
        {L && q.steps.length > 0 && <Solution key={'s' + i} it={q} />}</article>
      <div className="row between"><button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Prethodno</button>
        {learn && !L ? <button className="btn" disabled={!has} onClick={confirm_}>Potvrdi odgovor</button> : i < qs.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Sljedeće →</button> : learn ? <button className="btn" onClick={() => finish()}>Prikaži rezultat</button> : null}
        {!learn && <button className={'btn ' + (i < qs.length - 1 ? 'ghost' : '')} onClick={() => { if (answered === qs.length || window.confirm(`Odgovoreno je ${answered} od ${qs.length} pitanja. Predati test?`)) finish(); }}>Predaj ({answered}/{qs.length})</button>}</div>
    </div>
  );
}
