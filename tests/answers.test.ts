import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { parseModule } from '../src/content/parse';
import { parseExam } from '../src/content/exam';
import { check, clean, untex } from '../src/ui/check';
import { ev, parse, same, vars } from '../src/math/expr';
import type { Item } from '../src/gen/types';

const items: [string, Item][] = readdirSync('src/content').filter((f) => /^m\d+\.txt$/.test(f)).flatMap((f) =>
  parseModule(+f.slice(1, -4), readFileSync('src/content/' + f, 'utf8')).lessons.flatMap((l) => [...l.E, ...l.G, ...l.H].map((i): [string, Item] => [l.id, i])));
const ex = parseExam(readFileSync('src/content/exam.txt', 'utf8'));
[...ex.banks.flatMap((b) => b.items), ...ex.sims.flatMap((s) => s.qs)].forEach((i) => items.push(['ispit', i]));
/** Jednostavna formula bez relacija → izraz. */
const plain = (t: string): string | null => {
  const m = /^\$([^$]+)\$$/.exec(t.trim());
  if (!m) return null;
  const b = m[1].replace(/^([a-zA-Z](_\d)?|f'*(\^\{-1\})?\(x\)|f\([^=]*\))=/, '');
  if (/[=<>,;]|\\(in|to|text|le|ge|ne|cup|pm|infty|mathbb|lim|begin|approx|Rightarrow)/.test(b)) return null;
  const u = untex(b);
  if (!u) return null;
  try { parse(clean(u)); return clean(u); } catch { return null; }
};
const lhs = (t: string) => /^\$([^=]*)=/.exec(t)?.[1] ?? '';
const eq = (a: string, b: string) => { try { return vars(parse(a)).size || vars(parse(b)).size ? same(a, b) : Math.abs(ev(parse(a)) - ev(parse(b))) < 1e-9; } catch { return false; } };

describe('odgovori', () => {
  it('automatska provjera prihvata svako zapisano rješenje', () => {
    const bad = items.filter(([, i]) => i.ans && !check({ ...i, src: undefined }, i.ans).ok).map(([l, i]) => `${l}: ${i.q} → ${i.ans}`);
    expect(bad).toEqual([]);
  });
  it('zapisani odgovor se slaže s prikazanim rezultatom', () => {
    let n = 0;
    const bad: string[] = [];
    items.forEach(([l, i]) => { const p = i.ans && !i.ans.includes(';') ? plain(i.a) : null; if (!p) return; n++; if (!eq(p, i.ans!)) bad.push(`${l}: ${i.q} a=${i.a} ans=${i.ans}`); });
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(300);
  });
  it('nijedan ponuđeni pogrešan odgovor nije matematički jednak tačnom', () => {
    const bad: string[] = [];
    let n = 0;
    items.forEach(([l, i]) => { const p = plain(i.a); if (!p) return; (i.wrong ?? []).forEach(([w]) => { const q = plain(w); if (!q || lhs(w) !== lhs(i.a)) return; n++; if (eq(p, q)) bad.push(`${l}: ${i.q} tačno=${i.a} pogrešno=${w}`); }); });
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(500);
  });
});
