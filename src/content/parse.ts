/** Čita tekstualni format lekcija (vidi README) i pretvara ga u strukturu podataka. */
import { T, diff, same, tex } from '../math/expr';
import { G } from '../gen';
import { Item, must } from '../gen/types';

export type Level = 'L' | 'S' | 'T';
export type Example = Item & { level: Level };
export type Mistake = { bad: string; good: string; why: string };
export type GraphCfg = { t: string; cap?: string; [k: string]: any };
export type Lesson = { id: string; mod: number; title: string; min: number; A: string; B: string; C: string; D: string; V: GraphCfg[]; E: Example[]; F: Mistake[]; G: Item[]; H: Item[] };
export type Module = { n: number; title: string; desc: string; lessons: Lesson[] };

const REL: Record<string, string> = { '<=>': '\\Leftrightarrow ', '=>': '\\Rightarrow ', '<=': '\\le ', '>=': '\\ge ', '!=': '\\ne ', '->': '\\to ', '~=': '\\approx ', '=': '=', '<': '<', '>': '>', ',': ',\\ ', ';': ';\\ ' };
/** ASCII matematika s relacijama → LaTeX. */
export function rel(s: string): string {
  let out = '', cur = '', d = 0;
  const flush = () => { if (cur.trim()) out += tex(cur.trim()); cur = ''; };
  for (let i = 0; i < s.length; ) {
    if (s[i] === '(') d++;
    if (s[i] === ')') d--;
    const k = d === 0 ? ['<=>', '=>', '<=', '>=', '!=', '->', '~=', '=', '<', '>', ',', ';'].find((r) => s.startsWith(r, i)) : undefined;
    if (k) { flush(); out += REL[k]; i += k.length; } else cur += s[i++];
  }
  flush();
  return out;
}
export const md = (s: string) => s.replace(/@([^@\n]+)@/g, (_, m) => `$${rel(m)}$`);

function parseCalls(line: string): Item[] {
  const m = /^(\w+)\s+(.*)$/s.exec(line.trim());
  must(m && G[m[1]], 'nepoznat generator: ' + line);
  let args: any[];
  try { args = JSON.parse('[' + m[2] + ']'); } catch { throw new Error('loši argumenti: ' + line); }
  return args.map((a) => { try { const it = G[m[1]](...(Array.isArray(a) ? a : [a])); it.steps = it.steps.flatMap((s) => s.split('\n').length > 1 && !s.startsWith('%') ? [s] : [s]); return it; } catch (e) { throw new Error(`${m[1]}(${JSON.stringify(a)}): ${(e as Error).message}`); } });
}
/** Parsira blok zadataka. */
export function parseItems(lines: string[]): (Item & { level?: Level })[] {
  const out: (Item & { level?: Level })[] = [];
  let cur: (Item & { level?: Level }) | null = null, prev = '';
  for (const ln of lines) {
    if (!ln.trim()) continue;
    let m: RegExpExecArray | null;
    if ((m = /^!([LST]?)\s+(.*)$/.exec(ln))) { const lv = m[1] as Level; parseCalls(m[2]).forEach((it) => out.push(lv ? { ...it, level: lv } : it)); cur = null; continue; }
    if ((m = /^([LSTQ]):\s*(.*)$/.exec(ln))) {
      const [q, st] = m[2].split('||');
      cur = { q: md(q.trim()) + (st ? ` $$${tex(st.trim())}$$` : ''), steps: [], a: '', level: m[1] === 'Q' ? undefined : (m[1] as Level) };
      prev = st ? st.trim() : '';
      if (st) cur.src = prev;
      out.push(cur);
      continue;
    }
    must(cur, 'red izvan zadatka: ' + ln);
    if ((m = /^~d\s+(.*?)\s*\|\s*([^|]+)$/.exec(ln))) {
      // korak deriviranja: novi izraz mora biti izvod prethodnog
      const e = m[2].trim();
      must(prev && same(diff(prev), e), `izvod: (${prev})' ≠ ${e}`);
      cur.steps.push(`${md(m[1])} $$y'=${tex(e)}$$`);
      prev = e; cur.a = `$y'=${tex(e)}$`; cur.ans = e; cur.src = undefined;
      continue;
    }
    if ((m = /^~\s*(.*?)\s*\|\s*([^|]+)$/.exec(ln))) {
      const e = m[2].trim();
      if (prev) must(same(prev, e), `lanac: ${prev} ≠ ${e}`);
      cur.steps.push(`${md(m[1])} $$=${tex(e)}$$`);
      prev = e; cur.a = T(e); cur.ans = e;
    } else if (ln.startsWith('+ ')) { const [a, w] = ln.slice(2).split(' | '); cur.a = md(a.trim()); cur.why = md(w ?? ''); cur.wrong ??= []; }
    else if (ln.startsWith('- ') && cur.wrong) { const [a, w] = ln.slice(2).split(' | '); must(w, 'nema objašnjenja: ' + ln); cur.wrong.push([md(a.trim()), md(w)]); }
    else if (ln.startsWith('- ')) cur.steps.push(md(ln.slice(2)));
    else if (ln.startsWith('= ')) { cur.a = md(ln.slice(2)); }
    else if (ln.startsWith('# ')) cur.ans = ln.slice(2).trim();
    else throw new Error('nerazumljiv red: ' + ln);
  }
  return out;
}
export function parseModule(n: number, src: string): Module {
  const lines = src.replace(/\r/g, '').split('\n');
  const mod: Module = { n, title: '', desc: '', lessons: [] };
  const errs: string[] = [];
  let L: Lesson | null = null, sec = '', buf: string[] = [];
  const flush = () => {
    if (L && sec) {
      const t = buf.join('\n').trim();
      try {
        if ('ABCD'.includes(sec)) (L as any)[sec] = md(t);
        else if (sec === 'V') L.V = t.split('\n').filter((l) => l.startsWith('{')).map((l) => { const c = JSON.parse(l); if (c.cap) c.cap = md(c.cap); return c; });
        else if (sec === 'F') {
          const F = L.F;
          buf.forEach((l) => { const m = /^([XYZ]):\s*(.*)$/.exec(l); if (!m) return; if (m[1] === 'X') F.push({ bad: md(m[2]), good: '', why: '' }); else F[F.length - 1][m[1] === 'Y' ? 'good' : 'why'] = md(m[2]); });
        } else (L as any)[sec] = parseItems(buf);
      } catch (e) { errs.push(`[${L.id} ${sec}] ${(e as Error).message}`); }
    }
    buf = [];
  };
  for (const l of lines) {
    let m: RegExpExecArray | null;
    if ((m = /^MODUL (.*?) \| (.*)$/.exec(l))) { mod.title = m[1]; mod.desc = m[2]; continue; }
    if ((m = /^=== (.*?) \| (\d+)$/.exec(l))) {
      flush(); sec = '';
      L = { id: `m${n}-${mod.lessons.length + 1}`, mod: n, title: m[1], min: +m[2], A: '', B: '', C: '', D: '', V: [], E: [], F: [], G: [], H: [] };
      mod.lessons.push(L);
      continue;
    }
    if ((m = /^--- ([A-HV])$/.exec(l))) { flush(); sec = m[1]; continue; }
    buf.push(l);
  }
  flush();
  must(!errs.length, errs.join(' ## '));
  return mod;
}
