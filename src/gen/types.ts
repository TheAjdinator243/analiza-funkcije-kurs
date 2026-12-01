/** Jedan zadatak: pitanje, koraci rješenja, odgovor i (po potrebi) tipični pogrešni odgovori s objašnjenjem. */
export type Item = {
  q: string;
  steps: string[];
  a: string;
  /** Izraz za automatsku provjeru unesenog odgovora (npr. "3/4", "2x+1"). Više rješenja odvajamo znakom ;. */
  ans?: string;
  /** Početni izraz – sprječava da se kao rješenje prihvati prepisan zadatak. */
  src?: string;
  /** U vježbama se odgovor unosi, a pogrešni odgovori služe samo za povratnu informaciju. */
  input?: boolean;
  wrong?: [string, string][];
  /** Zašto je tačan odgovor tačan (za ručno pisana pitanja). */
  why?: string;
};
export function must(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new Error('Matematička provjera nije prošla: ' + msg);
}
/** Uklanja pogrešne odgovore koji se slučajno poklapaju s tačnim ili međusobno. */
export function uniq(a: string, w: [string, string][]): [string, string][] {
  const seen = new Set([a.replace(/\s/g, '')]);
  return w.filter(([t]) => { const k = t.replace(/\s/g, ''); if (seen.has(k)) return false; seen.add(k); return true; });
}
export const D = (t: string) => `$${t}$`;
