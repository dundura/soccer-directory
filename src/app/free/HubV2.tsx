'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FAQS, PICKS, RESOURCES, TILES, TYPES, type Group } from './hubData';

// MyGuestPlayers /free, copied from anytime-soccer.com/free-resource-hub (HubV2). Audience tiles, search, type filter, saved bookmarks,
// Grid / List / Table views, four picks + "See more". Every resource is in the server HTML (extra ones are hidden).
const STORAGE_KEY = 'mgp.resourceBookmarks.v1';
const VIEW_KEY = 'mgp.resourceView.v1';
const VIEWS = ['grid', 'list', 'table'] as const;
type View = typeof VIEWS[number];
const STEP = 4;
const cap = (g: string) => g[0].toUpperCase() + g.slice(1);
const norm = (v: string) => v.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();
const SEARCH_TEXT = RESOURCES.map(r => norm([r.name, r.tags, r.groups.join(' '), TYPES[r.type]].join(' ')));
const IMG = (name: string, w: number) => `https://www.anytime-soccer.com/hub/v2/${name}-${w}.webp`;

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const SEARCH = 'M10.6 3.3a7.3 7.3 0 1 0 0 14.6 7.3 7.3 0 0 0 0-14.6ZM16 16l5 5';
const MARK = 'M6.5 3.5h11v17L12 16.6l-5.5 3.9Z';
const ARROW = 'M5 12h14M13 6l6 6-6 6';
const X = 'm6 6 12 12M6 18 18 6';
const VIEW_ICON: Record<View, string> = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 4h5v5H3zM3 15h5v5H3zM12 6h9M12 17h9',
  table: 'M2 4h20v16H2zM2 10h20M2 15h20M10 10v10',
};

export default function HubV2() {
  const [group, setGroup] = useState<Group | ''>('');
  const [type, setType] = useState('');
  const [query, setQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [count, setCount] = useState(STEP);
  const [announce, setAnnounce] = useState('');
  const [view, setView] = useState<View>('grid');
  const [browsing, setBrowsing] = useState(false);
  const picksRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(ids)) setSaved(ids.filter((id: string) => RESOURCES.some(r => r.id === id)));
    } catch { /* bookmarks still work for this visit */ }
    try {
      const v = new URLSearchParams(location.search).get('view') || localStorage.getItem(VIEW_KEY);
      if (VIEWS.includes(v as View)) setView(v as View);
    } catch { /* grid */ }
  }, []);

  function pickView(v: View) {
    setView(v);
    setBrowsing(true);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* this visit only */ }
  }

  const order = useMemo(() => {
    const words = norm(query).split(' ').filter(Boolean);
    const picks = PICKS[group || 'all'];
    const rank = (i: number) => { const p = picks.indexOf(RESOURCES[i].id); return p >= 0 ? p : i + STEP; };
    const matches = RESOURCES.map((_, i) => i).filter(i => {
      const r = RESOURCES[i];
      return (!group || r.groups.includes(group)) && (!savedOnly || saved.includes(r.id)) &&
        (type === '' || r.type === +type) && words.every(w => SEARCH_TEXT[i].includes(w));
    });
    return matches.sort((a, b) => rank(a) - rank(b));
  }, [group, type, query, savedOnly, saved]);

  const all = browsing || view !== 'grid';
  const shown = new Set(all ? order : order.slice(0, count));
  // Matches first (in rank order), then the rest (hidden) so every resource stays in the HTML.
  const listed = [...order, ...RESOURCES.map((_, i) => i).filter(i => !order.includes(i))];

  function scrollToPicks() { picksRef.current?.scrollIntoView({ behavior: 'smooth' }); }
  function clearAll() { setQuery(''); setGroup(''); setSavedOnly(false); setType(''); setCount(STEP); }
  function pickGroup(g: Group) { clearAll(); setGroup(g); scrollToPicks(); }
  function toggleSaved(id: string, name: string) {
    const marked = saved.includes(id);
    const next = marked ? saved.filter(x => x !== id) : [...saved, id];
    setSaved(next);
    let msg = name + (marked ? ' removed from saved.' : ' saved on this device.');
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { if (!marked) msg = name + ' saved for this visit only.'; }
    setAnnounce(msg);
  }
  function seeMore() {
    const top = (moreRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
    setCount(c => c + STEP);
    requestAnimationFrame(() => window.scrollTo({ top: top - 10, behavior: 'smooth' }));
  }

  const ext = (url: string) => (url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
  const flag = (id: string, name: string) => {
    const marked = saved.includes(id);
    return (
      <button type="button" className={'h2-flag' + (marked ? ' on' : '')} aria-pressed={marked}
        aria-label={(marked ? 'Remove ' : 'Save ') + name} onClick={() => toggleSaved(id, name)}><Icon d={MARK} /></button>
    );
  };
  const cta = (r: typeof RESOURCES[number]) => (
    <a className="h2-cta" href={r.url} {...ext(r.url)}>
      {r.cta}<span className="sr"> · {r.name}{r.url.startsWith('http') ? ' (opens in a new tab)' : ''}</span>
    </a>
  );

  const title: [string, string] = savedOnly ? ['Saved', 'resources.'] : query.trim() ? ['Search', 'results.'] :
    group ? ['For', group + '.'] : type ? ['Free', 'resources.'] : browsing ? ['All', 'resources.'] : ['Top', 'picks.'];
  const filtered = !!(group || type || query.trim() || savedOnly);

  return (
    <div className="hub2">
      <header className="h2-hero">
        <img className="h2-banner" src={IMG('free-soccer-resources', 1774)}
          srcSet={`${IMG('free-soccer-resources', 900)} 900w, ${IMG('free-soccer-resources', 1774)} 1774w`}
          sizes="(max-width:900px) 60vw, 55vw" width={1774} height={887} alt="" fetchPriority="high" />
        <h1 className="h2-wrap">Free soccer <br /><em>resources.</em></h1>
      </header>

      <div className="h2-wrap">
        <div className="h2-toolbar">
          <form className="h2-search" role="search" onSubmit={e => { e.preventDefault(); scrollToPicks(); }}>
            <Icon d={SEARCH} />
            <input type="search" aria-label="Search resources" placeholder="Search resources" value={query} enterKeyHint="search"
              onChange={e => { setQuery(e.target.value); setCount(STEP); }} />
            {query && <button type="button" className="h2-clear" aria-label="Clear search" onClick={() => setQuery('')}><Icon d={X} /></button>}
          </form>
          <select className="h2-type" aria-label="Filter by type" value={type} onChange={e => { setType(e.target.value); setCount(STEP); scrollToPicks(); }}>
            <option value="">All types</option>
            {TYPES.map((t, i) => <option key={t} value={i}>{t}</option>)}
          </select>
          <div className="h2-modes" role="group" aria-label="Resource view">
            {VIEWS.map(v => (
              <button type="button" key={v} aria-pressed={view === v} aria-label={cap(v)} onClick={() => pickView(v)}><Icon d={VIEW_ICON[v]} /><span>{cap(v)}</span></button>
            ))}
          </div>
          {(browsing || view !== 'grid' || filtered) && <button type="button" className="h2-home" onClick={() => { clearAll(); pickView('grid'); setBrowsing(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Reset</button>}
          <button type="button" className={'h2-saved' + (savedOnly ? ' on' : '')} aria-pressed={savedOnly}
            onClick={() => { const was = savedOnly; clearAll(); setSavedOnly(!was); scrollToPicks(); }}>
            <Icon d={MARK} /><span>Saved{saved.length ? ' ' + saved.length : ''}</span>
          </button>
        </div>

        <div className="h2-tiles" hidden={browsing || view !== 'grid'}>
          {TILES.map(t => (
            <button type="button" key={t.group} className={'h2-tile ' + t.word} aria-pressed={group === t.group} onClick={() => pickGroup(t.group)}>
              <img className="h2-photo" src={IMG(t.word, 800)} srcSet={`${IMG(t.word, 480)} 480w, ${IMG(t.word, 800)} 800w`}
                sizes="(max-width:900px) 52vw, 31vw" width={800} height={800} alt="" />
              <span className="h2-tile-title">I’m a <em>{t.word}.</em></span>
              <span className="h2-tile-line">{t.line}</span>
              <span className="h2-go"><Icon d={ARROW} /></span>
            </button>
          ))}
        </div>
      </div>

      <section className="h2-band" id="picks" ref={picksRef} aria-labelledby="picks-title">
        <div className="h2-bar">
          <h2 id="picks-title">{title[0]} <em>{title[1]}</em></h2>
          {filtered && <button type="button" className="h2-reset" onClick={clearAll}>All resources</button>}
        </div>
        <div className="sr" role="status" aria-live="polite">{announce}</div>
        <div className={'h2-cards h2-' + view}>
          {view === 'table' ? (
            <table hidden={!order.length}>
              <thead><tr><th scope="col">Resource</th><th scope="col" className="h2-wide">Type</th><th scope="col" className="h2-wide">For</th><th scope="col">Save</th><th scope="col">Access</th></tr></thead>
              <tbody>
                {listed.map(i => {
                  const r = RESOURCES[i];
                  const who = r.groups.map(cap).join(', ');
                  return (
                    <tr key={r.id} hidden={!shown.has(i)}>
                      <th scope="row"><a href={r.url} {...ext(r.url)}>{r.name}</a><small>{TYPES[r.type]} · {who}</small></th>
                      <td className="h2-wide">{TYPES[r.type]}</td>
                      <td className="h2-wide">{who}</td>
                      <td>{flag(r.id, r.name)}</td>
                      <td>{cta(r)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : listed.map(i => {
            const r = RESOURCES[i];
            const art = (w: number, sizes: string) => (
              <a href={r.url} className="h2-art" tabIndex={-1} aria-hidden="true" {...ext(r.url)}>
                {r.image ? (
                  <img src={IMG(r.image, w)} srcSet={`${IMG(r.image, 400)} 400w, ${IMG(r.image, 800)} 800w`}
                    sizes={sizes} width={800} height={800} loading="lazy" decoding="async" alt="" />
                ) : (
                  <span className="h2-textart"><b>Free <em>{r.art?.big}</em></b><small>{r.art?.small}</small></span>
                )}
              </a>
            );
            return view === 'list' ? (
              <article key={r.id} className="h2-line" hidden={!shown.has(i)}>
                {art(400, '85px')}
                <div className="h2-name"><h3><a href={r.url} {...ext(r.url)}>{r.name}</a></h3><small>{TYPES[r.type]}</small></div>
                {flag(r.id, r.name)}
                {cta(r)}
              </article>
            ) : (
              <article key={r.id} className="h2-card" hidden={!shown.has(i)}>
                {art(800, '(max-width:950px) 46vw, 23vw')}
                <h3 className="sr">{r.name}</h3>
                <div className="h2-meta"><span>{TYPES[r.type]}</span>{flag(r.id, r.name)}</div>
                {cta(r)}
              </article>
            );
          })}
          {!order.length && (
            <p className="h2-empty">{savedOnly && !saved.length ? 'Tap the bookmark on any resource to save it here.' : 'No matches. Try another search or choose All resources.'}</p>
          )}
        </div>
        {!all && count < order.length && <button type="button" ref={moreRef} className="h2-more" onClick={seeMore}>See more ↓</button>}
      </section>

      <section className="h2-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">Where to <em>start.</em></h2>
        <div>
          {FAQS.map(f => (
            <details key={f.q}><summary>{f.q}</summary><p dangerouslySetInnerHTML={{ __html: f.a }} /></details>
          ))}
        </div>
      </section>
    </div>
  );
}
