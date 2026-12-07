import { describe, expect, it } from 'vitest';
import { FUNKCIJE, KORACI, TABELE, UVOD } from '../src/kurs';
import { lnData } from '../src/gen/lnfrac';
import { checkTex } from './checkTex';

describe('kurs ln(P/Q)', () => {
  it('svaka analiza se izračuna i prođe matematičke provjere', () => {
    // lnData baca grešku ako se domen, nule, znak, limesi, f' ili f'' ne slažu s numeričkom provjerom
    for (const [p, q] of FUNKCIJE) expect(() => lnData(p, q)).not.toThrow();
  });
  it('rezultati za primjer s ispita odgovaraju bilježnici', () => {
    const d = lnData('1-2x', 'x+3');
    expect(d.DT).toBe('\\left(-3,\\ \\frac{1}{2}\\right)');
    expect(d.parity).toBe('ni parna ni neparna');
    expect(d.z.map((p) => p.tex)).toEqual(['-\\frac{2}{3}']);
    expect(d.asList).toEqual(['x=-3', 'x=\\frac{1}{2}']);
    expect(d.ext).toHaveLength(0);
    expect(d.infl.map((t) => [t.p.tex, t.y.tex])).toEqual([['-\\frac{5}{4}', '\\ln 2']]);
  });
  it('ima parnih, neparnih i ostalih primjera', () => {
    const par = FUNKCIJE.map(([p, q]) => lnData(p, q).parity);
    expect(par).toContain('parna');
    expect(par).toContain('neparna');
    expect(par).toContain('ni parna ni neparna');
  });
  it('sav tekst ima ispravan LaTeX', () => {
    const errs: string[] = [];
    [UVOD, TABELE.replace(/\{\{T\d\}\}/g, ''), ...KORACI.map((k) => k.objasnjenje)].forEach((t, i) => t.split('\n').forEach((l) => checkTex(l, 'tekst ' + i, errs)));
    for (const [p, q] of FUNKCIJE) {
      const d = lnData(p, q);
      [...d.s1, ...d.s2, ...d.s3, ...d.s4, ...d.s5, ...d.s6, ...d.summary].forEach((l) => checkTex(l.replace(/^## |^↳ /, ''), `ln((${p})/(${q}))`, errs));
    }
    expect(errs.slice(0, 20)).toEqual([]);
  });
});
