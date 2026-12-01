/** Modul 12: zbirka ispitnih zadataka po nivoima i simulacije ispita. */
import { parseItems } from './parse';
import type { Item } from '../gen/types';

export type ExamQ = Item & { pts: number; part: string };
export type Sim = { id: string; title: string; min: number; qs: ExamQ[]; ref: Item[] };
export type Bank = { title: string; desc: string; items: Item[] };

export function parseExam(src: string): { banks: Bank[]; sims: Sim[] } {
  const banks: Bank[] = [], sims: Sim[] = [];
  for (const block of src.replace(/\r/g, '').split(/^=== /m).slice(1)) {
    const lines = block.split('\n'), [kind, title, extra] = lines[0].split(' | ');
    if (kind === 'bank') { banks.push({ title, desc: extra, items: parseItems(lines.slice(1)) }); continue; }
    const sim: Sim = { id: `sim${sims.length + 1}`, title, min: +extra, qs: [], ref: [] };
    let pts = 5, part = '', buf: string[] = [];
    const flush = () => { sim.qs.push(...parseItems(buf).map((q) => ({ ...q, pts, part }))); buf = []; };
    for (const l of lines.slice(1)) {
      if (l.startsWith('## ')) { flush(); part = l.slice(3); }
      else if (/^%\d+$/.test(l)) { flush(); pts = +l.slice(1); }
      else if (l.startsWith('!R ')) sim.ref.push(...parseItems(['! ' + l.slice(3)]));
      else buf.push(l);
    }
    flush();
    sims.push(sim);
  }
  return { banks, sims };
}
