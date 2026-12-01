import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import katex from 'katex';
import { parseModule, Lesson } from '../src/content/parse';
import { checkTex } from './checkTex';

const files = readdirSync('src/content').filter((f) => /^m\d+\.txt$/.test(f)).sort((a, b) => +a.slice(1, -4) - +b.slice(1, -4));
for (const f of files) {
  describe(f, () => {
    let lessons: Lesson[] = [], err: Error | null = null;
    try { lessons = parseModule(+f.slice(1, -4), readFileSync('src/content/' + f, 'utf8')).lessons; } catch (e) { err = e as Error; }
    it('parsira se i svi računi prolaze provjeru', () => {
      if (err) throw new Error(err.message);
      expect(lessons.length).toBeGreaterThan(0);
    });
    it('potpunost lekcija i ispravan LaTeX', () => {
      const errs: string[] = [];
      for (const l of lessons) {
        const w = `${l.id} ${l.title}`;
        for (const k of ['A', 'B', 'C', 'D'] as const) {
          if (l[k].length < 60) errs.push(`${w}: sekcija ${k} prekratka`);
          l[k].split('\n').forEach((x) => checkTex(x, `${w} ${k}`, errs));
        }
        for (const lv of ['L', 'S', 'T']) if (l.E.filter((e) => e.level === lv).length < 3) errs.push(`${w}: premalo primjera ${lv} (${l.E.filter((e) => e.level === lv).length})`);
        if (l.F.length < 2) errs.push(`${w}: premalo čestih grešaka`);
        if (l.G.length < 10) errs.push(`${w}: samo ${l.G.length} zadataka`);
        if (l.H.length < 5 || l.H.length > 10) errs.push(`${w}: test ima ${l.H.length} pitanja`);
        if (!l.V.length) errs.push(`${w}: nema vizualizacije`);
        l.V.forEach((v) => v.cap && checkTex(v.cap, w, errs));
        l.F.forEach((m) => [m.bad, m.good, m.why].forEach((x) => { if (!x) errs.push(`${w}: nepotpuna greška`); checkTex(x, w + ' F', errs); }));
        [...l.E, ...l.G, ...l.H].forEach((it) => {
          [it.q, it.a, it.why ?? '', ...it.steps, ...(it.wrong ?? []).flat()].forEach((x) => checkTex(x, `${w} [${it.q.slice(0, 60)}]`, errs));
          if (!it.a) errs.push(`${w}: nema odgovora: ${it.q}`);
          if (!it.steps.length && !it.why) errs.push(`${w}: nema rješenja: ${it.q}`);
        });
        l.H.forEach((it) => {
          const n = it.wrong?.length ?? 0, s = new Set((it.wrong ?? []).map((x) => x[0]));
          if (n < 2 && !it.ans) errs.push(`${w}: premalo ponuđenih odgovora (${n}): ${it.q}`);
          if (s.has(it.a) || s.size !== n) errs.push(`${w}: ponovljen odgovor: ${it.q}`);
        });
      }
      expect(errs.slice(0, 40)).toEqual([]);
    });
  });
}
export { katex };
