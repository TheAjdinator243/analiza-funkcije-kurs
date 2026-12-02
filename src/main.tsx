import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-ext-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-ext-600.css';
import '@fontsource/ibm-plex-serif/latin-600.css';
import '@fontsource/ibm-plex-serif/latin-ext-600.css';
import './styles.css';
import { MODULES } from './content';
import { set, useStore } from './store';
import { Bar, BankPage, ExamHome, FinalExam, Home, LabPage, LessonPage, ModulePage, ModuleTest, NotFound, ProgressPage, SimPage, modProg } from './ui/Pages';

function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => { setH(location.hash); if (!location.hash.startsWith('#/l/')) window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h.replace(/^#\/?/, '').split('/');
}
function Route({ r }: { r: string[] }) {
  switch (r[0]) {
    case '': return <Home />;
    case 'm': return <ModulePage n={+r[1]} />;
    case 'l': return <LessonPage key={r[1]} id={r[1]} sec={r[2] !== undefined && +r[2] >= 0 && +r[2] <= 8 ? +r[2] : undefined} />;
    case 'test': return <ModuleTest key={r[1]} n={+r[1]} />;
    case 'ispit': return <ExamHome />;
    case 'zbirka': return <BankPage key={r[1]} i={+r[1]} />;
    case 'sim': return <SimPage key={r[1]} id={r[1]} />;
    case 'zavrsni': return <FinalExam />;
    case 'napredak': return <ProgressPage />;
    case 'lab': return <LabPage />;
    default: return <NotFound />;
  }
}
function App() {
  const r = useHash(), s = useStore(), [open, setOpen] = useState(false), [q, setQ] = useState('');
  const cur = r[0] === 'l' ? +r[1].slice(1).split('-')[0] : r[0] === 'm' || r[0] === 'test' ? +r[1] : -1;
  const [exp, setExp] = useState<number>(cur);
  useEffect(() => { if (cur >= 0) setExp(cur); setOpen(false); }, [r.join('/')]); // eslint-disable-line
  useEffect(() => { if (s.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = s.theme; }, [s.theme]);
  const N = { auto: 'light', light: 'dark', dark: 'auto' } as const, L = { auto: 'sistemska', light: 'svijetla', dark: 'tamna' };
  const fold = (t: string) => t.toLowerCase().replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'd');
  const hits = q.trim().length > 1 ? MODULES.flatMap((m) => m.lessons).filter((l) => fold(l.title).includes(fold(q.trim()))) : null;
  return (
    <>
      <a className="skip" href="#sadrzaj" onClick={(e) => { e.preventDefault(); document.getElementById('sadrzaj')?.focus(); }}>Preskoči na sadržaj</a>
      <header className="top"><button className="menu" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Meni">☰</button><a className="brand" href="#/">Analiza funkcije</a><nav><a href="#/lab" aria-current={r[0] === 'lab' ? 'page' : undefined}>Laboratorija</a><a href="#/ispit" aria-current={r[0] === 'ispit' ? 'page' : undefined}>Ispiti</a><a href="#/napredak" aria-current={r[0] === 'napredak' ? 'page' : undefined}>Napredak</a></nav><button className="theme" onClick={() => set((x) => ({ ...x, theme: N[x.theme] }))} title="Promijeni temu">Tema: {L[s.theme]}</button></header>
      <div className="shell">
        <aside className={open ? 'open' : ''}>
          <input className="search" type="search" placeholder="Traži lekciju" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Traži lekciju" />
          {hits ? <ul className="sub hits">{hits.length ? hits.map((l) => <li key={l.id}><a href={'#/l/' + l.id}>{l.id.slice(1).replace('-', '.')} {l.title}</a></li>) : <li className="mut">Nema lekcije s tim nazivom.</li>}</ul>
            : <ul className="tree">{[...MODULES].sort((a, b) => +(b.n === 13) - +(a.n === 13)).map((m) => <li key={m.n} className={m.n === 13 ? 'feat' : undefined}><button className={cur === m.n ? 'cur' : ''} aria-expanded={exp === m.n} onClick={() => setExp(exp === m.n ? -1 : m.n)}><span className="n">{m.n}</span><span>{m.title}<Bar v={modProg(m.n)} /></span></button>
              {exp === m.n && <ul className="sub">{m.lessons.map((l) => <li key={l.id}><a href={'#/l/' + l.id} aria-current={r[1] === l.id ? 'page' : undefined} className={s.lessons[l.id]?.done ? 'done' : ''}>{l.title}</a></li>)}<li><a href={'#/test/' + m.n} aria-current={r[0] === 'test' ? 'page' : undefined}>Završni test modula</a></li></ul>}</li>)}
              <li><a className="mod12" href="#/ispit"><span className="n">12</span><span>Priprema za ispit</span></a></li></ul>}
        </aside>
        <div id="sadrzaj" tabIndex={-1}><Route r={r} /></div>
      </div>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
