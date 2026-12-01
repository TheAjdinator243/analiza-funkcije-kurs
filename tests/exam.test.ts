import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { parseExam } from '../src/content/exam';
import { checkTex } from './checkTex';

describe('ispiti', () => {
  const { banks, sims } = parseExam(readFileSync('src/content/exam.txt', 'utf8'));
  it('zbirka ima 4 nivoa, a simulacija je najmanje 5', () => {
    expect(banks.length).toBe(4);
    expect(sims.length).toBeGreaterThanOrEqual(5);
    banks.forEach((b) => expect(b.items.length).toBeGreaterThanOrEqual(12));
  });
  it('svako ispitno pitanje se može ocijeniti i ima rješenje', () => {
    const errs: string[] = [];
    [...banks.flatMap((b) => b.items), ...sims.flatMap((s) => [...s.qs, ...s.ref])].forEach((it) => {
      [it.q, it.a, it.why ?? '', ...it.steps, ...(it.wrong ?? []).flat()].forEach((x) => checkTex(x, it.q.slice(0, 60), errs));
      if (!it.steps.length && !it.why) errs.push('nema rješenja: ' + it.q);
    });
    sims.forEach((s) => {
      s.qs.forEach((q) => { if ((q.wrong?.length ?? 0) < 2 && !q.ans) errs.push(`${s.title}: ne može se ocijeniti: ${q.q} (${q.wrong?.length})`); });
      if (!s.ref.length) errs.push(s.title + ': nema referentne analize');
    });
    expect(errs.slice(0, 30)).toEqual([]);
  });
});
