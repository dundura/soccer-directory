"use client";

// Podcast page in the Anytime Soccer Training /podcast style: hero with the latest episode
// player (seek + speed), a searchable episode library with tabs (Episodes, Top picks, Videos,
// Saved), and a sticky player dock. Uses this podcast's own RSS feed and listing data.
// Saved episodes stay in this browser (localStorage).
import { ReadMore } from "@/components/read-more";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type PodEpisode = { title: string; url: string; date: string; duration: number; audio?: string; image?: string; summary?: string };
export type PodPick = { title: string; url: string; description?: string };

const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.75];

const P = {
  play: <path fill="currentColor" stroke="none" d="M6.6 4.8a1.2 1.2 0 0 1 1.8-1L21 11a1.16 1.16 0 0 1 0 2L8.4 20.2a1.2 1.2 0 0 1-1.8-1Z" />,
  pause: <path strokeWidth="5" strokeLinecap="round" d="M8 6v12M16 6v12" />,
  heart: <path d="M6 3.5h12v17L12 17l-6 3.5Z" />,
  video: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="m10 9 5 3-5 3Z" fill="currentColor" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  top: <path d="m12 3 2.85 5.92L21.5 10l-4.8 4.6 1.15 6.4L12 18l-5.85 3 1.15-6.4L2.5 10l6.65-1.08Z" />,
  audio: <path d="M2 10v4m4-7v10m4-14v18m4-15v12m4-10v8m4-6v4" />,
  down: <path d="m5 9 7 7 7-7" />,
  out: <path d="M6 18 18 6m-11 0h11v11" />,
  close: <path d="M5 5l14 14M5 19 19 5" />,
  search: <><circle cx="10.6" cy="10.6" r="7.3" /><path d="m16 16 5 5" /></>,
};
function Svg({ k, n = 20 }: { k: keyof typeof P; n?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width={n} height={n} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{P[k]}</svg>
  );
}

const clock = (n: number) =>
  [...(n >= 3600 ? [Math.floor(n / 3600)] : []), Math.floor((n % 3600) / 60), Math.floor(n % 60)]
    .map((v, i) => (i ? String(v).padStart(2, "0") : String(v))).join(":");
const mins = (n: number) =>
  !n ? "" : n >= 3600 ? `${Math.floor(n / 3600)} hr ${Math.floor((n % 3600) / 60) || ""}${n % 3600 >= 60 ? " min" : ""}` : `${Math.max(1, Math.round(n / 60))} min`;
const fmt = (d: string) => {
  const t = new Date(d);
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
};
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ'’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function PodcastExperience({
  storageKey, crumbs, owner, art, artAlt, title, meta, about, platforms, episodes, picks, videos, videoCount, side, moreUrl,
}: {
  storageKey: string;
  crumbs: ReactNode;
  owner?: ReactNode;
  art?: string | null;
  artAlt: string;
  title: ReactNode;
  meta?: string;
  about?: ReactNode;
  platforms: { label: string; href: string }[];
  episodes: PodEpisode[];
  picks: PodPick[];
  videos?: ReactNode;
  videoCount: number;
  side: ReactNode;
  moreUrl?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const heroPlayer = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const tabs = [
    { k: "recent", n: "Episodes", g: "audio" as const, show: episodes.length > 1 },
    { k: "picks", n: "Top picks", g: "top" as const, show: picks.length > 0 },
    { k: "videos", n: "Videos", g: "video" as const, show: videoCount > 0 },
    { k: "saved", n: "Saved", g: "heart" as const, show: episodes.length > 0 },
  ].filter((t) => t.show);
  const [view, setView] = useState(tabs[0]?.k || "recent");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(6);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(v)) setSaved(v.filter((x) => typeof x === "string"));
    } catch { /* in memory only */ }
  }, [storageKey]);
  function toggleSave(url: string) {
    setSaved((old) => {
      const next = old.includes(url) ? old.filter((x) => x !== url) : [url, ...old];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  useEffect(() => {
    const node = heroPlayer.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting), { threshold: 0.4 });
    io.observe(node);
    return () => io.disconnect();
  }, []);

  function play(i: number) {
    const a = audioRef.current, ep = episodes[i];
    if (!a || !ep?.audio) { if (ep) window.open(ep.url, "_blank", "noopener"); return; }
    if (i === current && !a.paused && !error) { a.pause(); return; }
    if (i !== current || error) {
      a.src = ep.audio; setCurrent(i); setError(false); setTime(0); setLength(ep.duration);
    }
    a.playbackRate = rate;
    setDockOpen(true); setLoading(true);
    a.play().catch((err) => { if (err?.name !== "AbortError") { setError(true); setLoading(false); } });
  }
  function seek(i: number, v: number) {
    const a = audioRef.current;
    if (!a) return;
    if (i !== current) { play(i); }
    const apply = () => { a.currentTime = v; setTime(v); };
    if (a.readyState >= 1) apply(); else a.addEventListener("loadedmetadata", apply, { once: true });
  }
  function cycleRate() {
    const next = SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length];
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  const library = useMemo(() => episodes.map((e) => norm(`${e.title} ${e.summary || ""} ${e.date}`)), [episodes]);
  const words = norm(query).split(" ").filter(Boolean);
  const ids = (view === "saved" ? episodes.map((_, i) => i).filter((i) => saved.includes(episodes[i].url))
    : words.length ? episodes.map((_, i) => i) : episodes.map((_, i) => i).slice(1))
    .filter((i) => words.every((w) => library[i].includes(w)));
  const pickList = picks.filter((p) => words.every((w) => norm(`${p.title} ${p.description || ""}`).includes(w)));
  const latest = episodes[0];
  const running = playing && !error;
  const dur = current >= 0 ? (length || episodes[current]?.duration || 0) : 0;
  const latestPlayed = current === 0 ? time : 0;
  const latestDur = current === 0 ? dur : latest?.duration || 0;

  const PlayGlyph = ({ i, n }: { i: number; n: number }) => <Svg k={current === i && running ? "pause" : "play"} n={n} />;

  return (
    <div className="sn-pod">
      <section className="pod-hero" aria-labelledby="pod-title">
        <div className="wrap">
          <nav className="pod-crumb" aria-label="Breadcrumb">{crumbs}</nav>
          {owner && <div className="pod-owner">{owner}</div>}
        </div>
        <div className="wrap pod-hero-inner">
          <div className="pod-art">{art ? <img src={art} alt={artAlt} fetchPriority="high" /> : <img src="/logo.png" alt="" />}</div>
          <div className="pod-latest">
            <div className="pod-eyebrow"><Svg k="audio" n={23} /> Podcast</div>
            <div id="pod-title">{title}</div>
            {meta && <p className="pod-meta">{meta}</p>}
            {latest ? (
              <div className="pod-latest-box">
                <div className="pod-eyebrow">
                  Latest episode {latest.date && <><span /><time dateTime={latest.date}>{fmt(latest.date)}</time></>}
                  <button type="button" className="ep-save latest-save" aria-pressed={saved.includes(latest.url)} aria-label={saved.includes(latest.url) ? "Unsave latest episode" : "Save latest episode"} onClick={() => toggleSave(latest.url)}><Svg k="heart" n={23} /></button>
                </div>
                <h2>{latest.title}</h2>
                {latest.summary && <p>{latest.summary}</p>}
                {latest.audio ? (
                  <div className="head-player" ref={heroPlayer}>
                    <a className={`pod-play ${loading && current === 0 ? "buff" : ""}`} href={latest.url} onClick={(e) => { e.preventDefault(); play(0); }} aria-label={current === 0 && running ? "Pause latest episode" : "Play latest episode"}><PlayGlyph i={0} n={32} /></a>
                    <div className="wave-block">
                      <div className="wave-box" style={{ ["--played" as string]: `${latestDur ? Math.min(100, (latestPlayed / latestDur) * 100) : 0}%` }}>
                        <div className="wave-base"><span className="pod-line" /></div>
                        <div className="wave-color"><span className="pod-line" /></div>
                        <input type="range" min={0} max={latestDur || 1} step={1} value={latestPlayed} aria-label="Seek in latest episode" aria-valuetext={`${clock(latestPlayed)} of ${clock(latestDur)}`} onChange={(e) => seek(0, Number(e.target.value))} />
                      </div>
                    </div>
                    <span id="featured-duration">{clock(Math.max(0, latestDur - latestPlayed))}</span>
                    <button type="button" data-rate onClick={cycleRate} aria-label={`Playback speed, ${rate} times`}>{rate}×</button>
                  </div>
                ) : (
                  <div className="head-player" ref={heroPlayer}><a className="join" href={latest.url} target="_blank" rel="noopener noreferrer">Listen to the latest episode ↗</a></div>
                )}
                {error && current === 0 && <p className="pod-alert" role="status">Audio unavailable here. <a href={latest.url} target="_blank" rel="noopener noreferrer">Listen on the show’s site ↗</a></p>}
              </div>
            ) : about}
            {platforms.length > 0 && (
              <div className="pod-platforms">
                {platforms.map((p) => <a key={p.href + p.label} href={p.href} target={p.href.startsWith("#") ? undefined : "_blank"} rel="noopener noreferrer"><Svg k={p.href.startsWith("#") ? "audio" : "out"} n={20} />{p.label}</a>)}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="wrap pod-grid" id="listen">
        <section className="pod-library" aria-label="Episode library">
          {tabs.length > 0 && (
            <div className="pod-bar">
              <div className="pod-tabs" role="group" aria-label="Browse episodes">
                {tabs.map((t) => (
                  <button key={t.k} type="button" aria-pressed={view === t.k} onClick={() => { setView(t.k); setQuery(""); setLimit(6); }}><Svg k={t.g} />{t.n}</button>
                ))}
              </div>
              {view !== "videos" && (
                <div role="search" className="pod-find">
                  <span className="search"><Svg k="search" n={19} /></span>
                  <input aria-label="Search episodes by guest or topic" placeholder={view === "saved" ? "Search saved" : view === "picks" ? "Search top picks" : "Search episodes"} type="search" maxLength={140} value={query} onChange={(e) => { setQuery(e.target.value); setLimit(6); }} />
                  {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><Svg k="close" n={18} /></button>}
                </div>
              )}
            </div>
          )}

          {view === "videos" ? (
            <div className="pod-films-grid">{videos}</div>
          ) : view === "picks" ? (
            <div>
              {pickList.map((p, i) => (
                <article className="ep" key={p.url + i}>
                  <a className="ep-target" href={p.url} target="_blank" rel="noopener noreferrer">
                    <span className="pick-n">{i + 1}</span>
                    <div className="ep-info"><h3>{p.title}</h3>{p.description && <ReadMore lines={3}><p className="text-[#50657a] mt-1">{p.description}</p></ReadMore>}</div>
                    <span className="ep-play"><Svg k="out" n={18} /></span>
                  </a>
                </article>
              ))}
              {!pickList.length && <div id="pod-empty"><p>No matches here. Try another name or topic.</p></div>}
            </div>
          ) : (
            <div>
              {words.length > 0 && ids.length > 0 && <div id="match-count" role="status">{ids.length} episode{ids.length === 1 ? "" : "s"} found</div>}
              {ids.slice(0, limit).map((i) => {
                const e = episodes[i];
                const on = saved.includes(e.url);
                return (
                  <article className={`ep ${current === i && running ? "is-playing" : ""}`} key={e.url + i}>
                    <a className="ep-target" href={e.url} onClick={(ev) => { if (e.audio) { ev.preventDefault(); play(i); } }} target={e.audio ? undefined : "_blank"} rel="noopener noreferrer" aria-label={`${current === i && running ? "Pause" : "Play"} ${e.title}`}>
                      {(e.image || art) && <img className="ep-image" src={e.image || art || ""} loading="lazy" alt="" width={104} height={104} />}
                      <div className="ep-info">
                        <div className="ep-date">{e.date && <time dateTime={e.date}>{fmt(e.date)}</time>}{e.duration > 0 && <><i /><Svg k="clock" n={15} /> {mins(e.duration)}</>}</div>
                        <h3>{e.title}</h3>
                      </div>
                      <span className="ep-play"><PlayGlyph i={i} n={22} /></span>
                    </a>
                    <button type="button" className="ep-save" aria-pressed={on} aria-label={`${on ? "Unsave" : "Save"} ${e.title}`} title={on ? "Remove from saved" : "Save episode"} onClick={() => toggleSave(e.url)}><Svg k="heart" n={24} /></button>
                  </article>
                );
              })}
              {!ids.length && (
                <div id="pod-empty">
                  <p>{words.length ? "No matches here. Try another name or topic." : view === "saved" ? "Use the bookmark beside an episode to save it on this device." : "No episodes yet."}</p>
                  {view === "saved" && <button type="button" onClick={() => setView("recent")}>Browse episodes</button>}
                </div>
              )}
              {limit < ids.length ? (
                <a id="pod-more" href="#listen" onClick={(e) => { e.preventDefault(); setLimit(limit + 10); }}>Show more episodes <Svg k="down" n={17} /></a>
              ) : moreUrl && view === "recent" && !words.length ? (
                <a id="pod-more" href={moreUrl} target="_blank" rel="noopener noreferrer">All episodes <Svg k="out" n={17} /></a>
              ) : null}
            </div>
          )}
        </section>
        <aside className="pod-side">{side}</aside>
      </div>

      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => { setPlaying(true); setLoading(false); }}
        onPause={() => setPlaying(false)}
        onWaiting={() => setLoading(true)}
        onEnded={() => { setPlaying(false); setTime(0); }}
        onTimeUpdate={(e) => setTime(Math.floor(e.currentTarget.currentTime))}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0) setLength(Math.floor(d)); }}
        onError={() => { if (current >= 0) { setError(true); setLoading(false); } }}
      />
      {dockOpen && current >= 0 && !(current === 0 && heroVisible) && (
        <div id="pod-dock" role="region" aria-label="Episode player">
          <div className="wrap dock-content">
            <a className={`pod-play ${loading ? "buff" : ""}`} href={episodes[current].url} onClick={(e) => { e.preventDefault(); play(current); }} aria-label={running ? "Pause" : "Play"}><PlayGlyph i={current} n={25} /></a>
            <div className="dock-meta"><strong>{episodes[current].title}</strong><a target="_blank" rel="noopener noreferrer" href={episodes[current].url}>Open episode <Svg k="out" n={14} /></a></div>
            <div className="dock-range">
              <span>{clock(time)}</span>
              <input type="range" min={0} max={dur || 1} step={1} value={time} aria-label="Seek in episode" onChange={(e) => seek(current, Number(e.target.value))} />
              <span>{clock(dur)}</span>
            </div>
            <button type="button" data-rate onClick={cycleRate} aria-label={`Playback speed, ${rate} times`}>{rate}×</button>
            <button type="button" id="close-dock" aria-label="Close player" onClick={() => { audioRef.current?.pause(); setDockOpen(false); }}><Svg k="close" n={24} /></button>
          </div>
          {error && <div className="wrap" id="media-alert" role="status">Audio unavailable here. <a href={episodes[current].url} target="_blank" rel="noopener noreferrer">Open the episode ↗</a></div>}
        </div>
      )}
    </div>
  );
}
