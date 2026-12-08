import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-ext-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-ext-600.css';
import '@fontsource/ibm-plex-serif/latin-600.css';
import '@fontsource/ibm-plex-serif/latin-ext-600.css';
import './styles.css';
import { FUNKCIJE, KORACI, TABELE, UVOD, fnTex } from './kurs';
import { lnData } from './gen/lnfrac';
import { TEME, UVOD2 } from './kurs2';
import { Blocks, Rich, Step, TeX } from './ui/Rich';

/** Koraci rješenja jedne funkcije za dati korak (1–7) ili sve korake (0). */
function dijelovi(i: number, korak: number): string[] {
  const d = lnData(FUNKCIJE[i][0], FUNKCIJE[i][1]);
  const s = [d.s1, d.s2, d.s3, d.s4, d.s5, d.s6, d.summary];
  return korak ? s[korak - 1].slice(1) : s.flat();
}
function Rjesenje({ lines }: { lines: string[] }) {
  return <ol className="steps">{lines.map((s, k) => <li key={k} className={s.startsWith('## ') ? 'head' : s.startsWith('%') ? 'wide' : s.startsWith('↳') ? 'subli' : undefined}><Step s={s} /></li>)}</ol>;
}
const Naslov = ({ i }: { i: number }) => <><TeX t={`f(x)=${fnTex(i)}`} /> <span className="mut">– {FUNKCIJE[i][2]}</span></>;

/** Tekst stranice o tabelama s ubačenim pravim tabelama za primjer s ispita. */
export function tabeleTekst(): string {
  const d = lnData('1-2x', 'x+3'), tab = (s: string[]) => s.filter((l) => l.startsWith('%%')).pop()!;
  return TABELE.replace('{{T1}}', tab(d.s1)).replace('{{T2}}', tab(d.s3)).replace('{{T3}}', tab(d.s5)).replace('{{T4}}', tab(d.s6));
}
function TabeleStr() {
  const t = useMemo(tabeleTekst, []);
  return (
    <main className="page">
      <p className="over">Prije koraka</p>
      <h1>Kako crtati tabele znaka</h1>
      <section className="card explain"><Blocks t={t} /></section>
      <Dalje prev={['#/', 'Početna']} next={['#/korak/1', `1° ${KORACI[0].naslov}`]} />
    </main>
  );
}
function Pocetna() {
  return (
    <main className="page">
      <p className="over">Matematika I · ispitni zadatak</p>
      <h1>Analiza funkcije oblika <TeX t="\ln\frac{P(x)}{Q(x)}" /></h1>
      <Blocks t={UVOD} />
      <a className="card cta" href="#/tabele"><div><h3>Prije koraka: kako crtati tabele znaka</h3><p>Okvir, redovi za svaki faktor, brojanje minusa i šrafiranje – na primjeru s ispita.</p></div><span className="btn">Otvori</span></a>
      <h2>Koraci</h2>
      <ol className="lessons">{KORACI.map((k) => <li key={k.n}><a href={'#/korak/' + k.n}><span className="tick on">{k.n}</span><span className="lt">{k.naslov}<small>{k.kratko}</small></span></a></li>)}</ol>
      <h2>Kompletni primjeri</h2>
      <ol className="lessons">{FUNKCIJE.map((_, i) => <li key={i}><a href={'#/primjer/' + (i + 1)}><span className="tick">{i + 1}</span><span className="lt"><Naslov i={i} /></span></a></li>)}</ol>
    </main>
  );
}
function KorakStr({ n }: { n: number }) {
  const k = KORACI[n - 1];
  if (!k) return <Nema />;
  return (
    <main className="page">
      <p className="over">Korak {n} od 7</p>
      <h1>{n}° {k.naslov}</h1>
      <section className="card explain"><Blocks t={k.objasnjenje} /></section>
      <h2>Primjeri – korak {n} na različitim funkcijama</h2>
      {k.primjeri.map((i) => <Primjer key={i} i={i} korak={n} />)}
      <Dalje prev={n > 1 ? [`#/korak/${n - 1}`, `${n - 1}° ${KORACI[n - 2].naslov}`] : ['#/', 'Početna']} next={n < 7 ? [`#/korak/${n + 1}`, `${n + 1}° ${KORACI[n].naslov}`] : ['#/primjer/1', 'Kompletni primjeri']} />
    </main>
  );
}
function Primjer({ i, korak }: { i: number; korak: number }) {
  const lines = useMemo(() => dijelovi(i, korak), [i, korak]);
  return <article className="card task"><h3><Naslov i={i} /></h3><Rjesenje lines={lines} />{korak > 0 && <p><a href={'#/primjer/' + (i + 1)}>Ova funkcija urađena kroz svih 7 koraka →</a></p>}</article>;
}
function PrimjerStr({ n }: { n: number }) {
  const i = n - 1;
  if (!FUNKCIJE[i]) return <Nema />;
  return (
    <main className="page">
      <p className="over">Kompletni primjer {n} od {FUNKCIJE.length}</p>
      <h1>Ispitaj tok i nacrtaj grafik</h1>
      <p className="lead"><Naslov i={i} /></p>
      <article className="card task"><Rjesenje lines={dijelovi(i, 0)} /></article>
      <Dalje prev={n > 1 ? [`#/primjer/${n - 1}`, `Primjer ${n - 1}`] : ['#/korak/7', '7° Crtanje grafa']} next={n < FUNKCIJE.length ? [`#/primjer/${n + 1}`, `Primjer ${n + 1}`] : ['#/', 'Početna']} />
    </main>
  );
}
const Dalje = ({ prev, next }: { prev: [string, string]; next: [string, string] }) => <div className="row between foot"><a className="btn ghost" href={prev[0]}>← {prev[1]}</a><a className="btn" href={next[0]}>{next[1]} →</a></div>;
const Nema = () => <main className="page"><h1>Stranica ne postoji</h1><a className="btn" href="#/">Na početnu</a></main>;

// ---------------- kurs 2: djeljivost i indukcija ----------------
function Pocetna2() {
  return (
    <main className="page">
      <p className="over">Matematika I · ispitni zadaci</p>
      <h1>Djeljivost i matematička indukcija</h1>
      <Blocks t={UVOD2} />
      <h2>Teme</h2>
      <ol className="lessons">{TEME.map((t) => <li key={t.n}><a href={'#/ind/' + t.n}><span className="tick on">{t.n}</span><span className="lt">{t.naslov}<small>{t.kratko}</small></span></a></li>)}</ol>
    </main>
  );
}
function TemaStr({ n }: { n: number }) {
  const t = TEME[n - 1], dokazi = useMemo(() => t.primjeri(), [t]);
  return (
    <main className="page">
      <p className="over">Tema {n} od {TEME.length}</p>
      <h1>{n}. {t.naslov}</h1>
      <section className="card explain"><Blocks t={t.objasnjenje} /></section>
      <h2>Riješeni zadaci</h2>
      {dokazi.map((d, i) => <article className="card task" key={i}><h3>Zadatak {i + 1}</h3><p className="q"><Rich t={d.tvrdnja} /></p><Rjesenje lines={d.linije} /></article>)}
      <Dalje prev={n > 1 ? [`#/ind/${n - 1}`, `${n - 1}. ${TEME[n - 2].naslov}`] : ['#/ind', 'Uvod']} next={n < TEME.length ? [`#/ind/${n + 1}`, `${n + 1}. ${TEME[n].naslov}`] : ['#/ind', 'Uvod']} />
    </main>
  );
}
function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => { setH(location.hash); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h.replace(/^#\/?/, '').split('/');
}
function App() {
  const r = useHash(), [open, setOpen] = useState(false), [tema, setTema] = useState<'auto' | 'light' | 'dark'>(() => { try { return (localStorage.getItem('tema') as 'light' | 'dark') ?? 'auto'; } catch { return 'auto'; } });
  useEffect(() => setOpen(false), [r.join('/')]); // eslint-disable-line
  useEffect(() => { if (tema === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = tema; try { localStorage.setItem('tema', tema); } catch { /* bez spremanja */ } }, [tema]);
  const nx = { auto: 'light', light: 'dark', dark: 'auto' } as const, L = { auto: 'sistemska', light: 'svijetla', dark: 'tamna' };
  const cur = (h: string) => (`#/${r.join('/')}` === h ? 'page' : undefined);
  // Stari linkovi (npr. #/l/m13-1, #/m/13) i nepostojeći koraci vode na početnu stranicu.
  const ind = r[0] === 'ind';
  const ok = !!((r[0] === 'korak' && KORACI[+r[1] - 1]) || (r[0] === 'primjer' && FUNKCIJE[+r[1] - 1]) || r[0] === '' || r[0] === 'tabele' || (ind && (!r[1] || TEME[+r[1] - 1])));
  useEffect(() => { if (!ok) location.replace(ind ? '#/ind' : '#/'); }, [ok, ind]);
  const page = !ok ? <Pocetna /> : ind ? (r[1] ? <TemaStr key={r[1]} n={+r[1]} /> : <Pocetna2 />) : r[0] === 'tabele' ? <TabeleStr /> : r[0] === 'korak' ? <KorakStr key={r[1]} n={+r[1]} /> : r[0] === 'primjer' ? <PrimjerStr key={r[1]} n={+r[1]} /> : <Pocetna />;
  return (
    <>
      <header className="top"><button className="menu" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Meni">☰</button>
        <nav className="kursevi" aria-label="Kursevi"><a href="#/" aria-current={!ind ? 'page' : undefined}>Analiza funkcije ln(P/Q)</a><a href="#/ind" aria-current={ind ? 'page' : undefined}>Djeljivost i indukcija</a></nav>
        <button className="theme" onClick={() => setTema(nx[tema])} title="Promijeni temu">Tema: {L[tema]}</button></header>
      <div className="shell">
        <aside className={open ? 'open' : ''}>
          {ind ? <ul className="sub nav">
            <li><a href="#/ind" aria-current={cur('#/ind')}>Uvod</a></li>
            <li className="grp">Teme</li>
            {TEME.map((t) => <li key={t.n}><a href={'#/ind/' + t.n} aria-current={cur('#/ind/' + t.n)}>{t.n}. {t.naslov}</a></li>)}
          </ul> : <ul className="sub nav">
            <li><a href="#/" aria-current={cur('#/')}>Postupak u 7 koraka</a></li>
            <li><a href="#/tabele" aria-current={cur('#/tabele')}>Kako crtati tabele znaka</a></li>
            <li className="grp">Koraci</li>
            {KORACI.map((k) => <li key={k.n}><a href={'#/korak/' + k.n} aria-current={cur('#/korak/' + k.n)}>{k.n}° {k.naslov}</a></li>)}
            <li className="grp">Kompletni primjeri</li>
            {FUNKCIJE.map((_, i) => <li key={i}><a href={'#/primjer/' + (i + 1)} aria-current={cur('#/primjer/' + (i + 1))}><Rich t={`$${fnTex(i)}$`} /></a></li>)}
          </ul>}
        </aside>
        <div id="sadrzaj">{page}</div>
      </div>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
