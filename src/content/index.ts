/** Katalog kursa. Naslovi se čitaju odmah, a sadržaj lekcije tek kad zatreba. */
import { parseModule, Lesson } from './parse';
import { parseExam } from './exam';
import examSrc from './exam.txt?raw';

export type LessonMeta = { id: string; mod: number; title: string; min: number; src: string };
export type ModuleMeta = { n: number; title: string; desc: string; lessons: LessonMeta[] };

const files = import.meta.glob('./m*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const MODULES: ModuleMeta[] = Object.entries(files)
  .map(([k, v]) => [+/m(\d+)\.txt/.exec(k)![1], v.replace(/\r/g, '')] as const)
  .sort((a, b) => a[0] - b[0])
  .map(([n, v]) => {
    const [head, ...blocks] = v.split(/^=== /m);
    const [, title, desc] = /^MODUL (.*?) \| (.*)$/m.exec(head)!;
    const lessons = blocks.map((b, i) => {
      const [, t, min] = /^(.*?) \| (\d+)$/m.exec(b)!;
      return { id: `m${n}-${i + 1}`, mod: n, title: t, min: +min, src: '=== ' + b };
    });
    return { n, title, desc, lessons };
  });
export const LESSONS = MODULES.flatMap((m) => m.lessons);
export const metaById = (id: string) => LESSONS.find((l) => l.id === id);

const cache = new Map<string, Lesson>();
export function getLesson(id: string): Lesson | null {
  const m = metaById(id);
  if (!m) return null;
  let l = cache.get(id);
  if (!l) { l = { ...parseModule(m.mod, m.src).lessons[0], id }; cache.set(id, l); }
  return l;
}
let ex: ReturnType<typeof parseExam> | null = null;
export const getExam = () => (ex ??= parseExam(examSrc));
/** Naslovi simulacija bez generisanja zadataka. */
export const SIMS = [...examSrc.replace(/\r/g, '').matchAll(/^=== sim \| (.*?) \| (\d+)$/gm)].map((m, i) => ({ id: `sim${i + 1}`, title: m[1], min: +m[2] }));
export const BANKS = [...examSrc.replace(/\r/g, '').matchAll(/^=== bank \| (.*?) \| (.*)$/gm)].map((m) => ({ title: m[1], desc: m[2] }));
