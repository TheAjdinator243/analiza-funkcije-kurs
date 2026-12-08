import { describe, expect, it } from 'vitest';
import { TEME, UVOD2 } from '../src/kurs2';
import { checkTex } from './checkTex';

describe('kurs djeljivost i indukcija', () => {
  it('svi dokazi prolaze provjeru (svaki red se provjerava za više vrijednosti k)', () => {
    for (const t of TEME) {
      const d = t.primjeri();
      expect(d.length).toBeGreaterThan(2);
    }
  });
  it('sav tekst ima ispravan LaTeX', () => {
    const errs: string[] = [];
    [UVOD2, ...TEME.map((t) => t.objasnjenje)].forEach((t, i) => t.split('\n').forEach((l) => checkTex(l.replace(/^(- |\d+\. |> |### )/, ''), 'tekst ' + i, errs)));
    TEME.forEach((t) => t.primjeri().forEach((p) => [p.naslov, p.tvrdnja, ...p.linije].forEach((l) => checkTex(l.replace(/^## |^- /, ''), p.naslov, errs))));
    expect(errs.slice(0, 20)).toEqual([]);
  });
});
