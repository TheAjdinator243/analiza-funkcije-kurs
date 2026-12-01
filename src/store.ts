/** Napredak studenta: čuva se u localStorage, može se izvesti i uvesti kao JSON. */
import { useSyncExternalStore } from 'react';

export type LessonP = { sec: number; seen: number[]; done: boolean; best: number; tries: number; ex: number[] };
export type ScoreP = { best: number; tries: number; last: number; date: string };
export type State = {
  v: 1;
  theme: 'auto' | 'light' | 'dark';
  last: string;
  lessons: Record<string, LessonP>;
  /** tačni/pogrešni odgovori po lekciji */
  stats: Record<string, { ok: number; bad: number }>;
  mods: Record<string, ScoreP>;
  exams: Record<string, ScoreP>;
};
const KEY = 'analiza-funkcije-v1';
const empty = (): State => ({ v: 1, theme: 'auto', last: '', lessons: {}, stats: {}, mods: {}, exams: {} });
function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s?.v === 1 ? { ...empty(), ...s } : empty(); } catch { return empty(); }
}
let state = load();
const subs = new Set<() => void>();
export const get = () => state;
export function set(f: (s: State) => State) {
  state = f(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* privatni režim: napredak važi do zatvaranja */ }
  subs.forEach((s) => s());
}
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, get);
export const lessonP = (s: State, id: string): LessonP => s.lessons[id] ?? { sec: 0, seen: [], done: false, best: 0, tries: 0, ex: [] };
export const patchLesson = (id: string, f: (l: LessonP) => Partial<LessonP>) => set((s) => { const l = lessonP(s, id); return { ...s, lessons: { ...s.lessons, [id]: { ...l, ...f(l) } } }; });
export const answer = (id: string, ok: boolean) => set((s) => { const t = s.stats[id] ?? { ok: 0, bad: 0 }; return { ...s, stats: { ...s.stats, [id]: ok ? { ...t, ok: t.ok + 1 } : { ...t, bad: t.bad + 1 } } }; });
export const score = (k: 'mods' | 'exams', id: string, pct: number) => set((s) => { const o = s[k][id]; return { ...s, [k]: { ...s[k], [id]: { best: Math.max(pct, o?.best ?? 0), tries: (o?.tries ?? 0) + 1, last: pct, date: new Date().toISOString() } } }; });
export const reset = () => set((s) => ({ ...empty(), theme: s.theme }));
export function importJson(t: string): boolean {
  try { const s = JSON.parse(t); if (s?.v !== 1 || typeof s.lessons !== 'object') return false; set(() => ({ ...empty(), ...s })); return true; } catch { return false; }
}
