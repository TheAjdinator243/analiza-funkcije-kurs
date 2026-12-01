import katex from 'katex';
/** Provjerava da se svaka formula u redu može iscrtati i da u tekstu nema zaostalih oznaka. */
export function checkTex(s: string, where: string, errs: string[]): void {
  if (s.startsWith('%%')) {
    const t = JSON.parse(s.slice(2));
    [...t.pts, ...t.rows.map((r: { l: string }) => r.l)].forEach((x: string) => checkTex(`$${x}$`, where, errs));
    return;
  }
  if (s.startsWith('%g')) return;
  s.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g).forEach((p, i) => {
    if (i % 2) {
      const body = p.startsWith('$$') ? p.slice(2, -2) : p.slice(1, -1);
      try { katex.renderToString(body, { throwOnError: true, strict: false }); } catch (e) { errs.push(`${where}: ${p} – ${(e as Error).message.slice(0, 90)}`); }
    } else if (/[@$]|\\[a-z]+/.test(p)) errs.push(`${where}: sumnjiv tekst "${p.slice(0, 90)}"`);
  });
  if (/NaN|undefined|Infinity/.test(s)) errs.push(`${where}: NaN/undefined ${s.slice(0, 80)}`);
}
