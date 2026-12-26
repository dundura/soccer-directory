'use client';
// "🔊 Listen" read-aloud button for blog posts (Neil 2026-12-25), copied from anytime-soccer.com's ListenButton.
// Free: uses the browser's own voice (window.speechSynthesis), no service or key.
// Reads the text inside `target` (a CSS selector), skipping nav, footer, forms,
// buttons and anything marked data-listen-skip. Renders nothing on the server
// and in browsers without speech, so SSR/SEO are untouched.
import { useEffect, useRef, useState } from 'react';

type State = 'idle' | 'playing' | 'paused';

const SKIP = 'nav,footer,form,button,input,select,textarea,script,style,noscript,svg,iframe,video,audio,[aria-hidden="true"],[data-listen-skip],.bl-cta,.bl-gear,.bl-earn,.mgp-fit';
const BLOCK = /^(P|LI|H[1-6]|TD|TH|TR|DIV|SECTION|ARTICLE|SUMMARY|DETAILS|BLOCKQUOTE|UL|OL|TABLE|HEADER|ASIDE|BR|DT|DD|FIGCAPTION)$/;
const MAX = 200;

/** The visible-ish text of `root`, one entry per block (paragraph, list item, cell...). */
function collect(root: Element): string[] {
  const out: string[] = [];
  let buf = '';
  const flush = () => { const t = buf.replace(/\s+/g, ' ').trim(); if (t) out.push(t); buf = ''; };
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) { buf += n.textContent ?? ''; return; }
    if (n.nodeType !== Node.ELEMENT_NODE) return;
    const el = n as Element;
    if (el.matches(SKIP)) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const block = BLOCK.test(el.tagName);
    if (block) flush();
    el.childNodes.forEach(walk);
    if (block) flush();
  };
  walk(root);
  flush();
  return out;
}

/** Split into sentence-sized chunks (Chrome stops long utterances after ~15 s). */
function chunk(blocks: string[]): string[] {
  const out: string[] = [];
  for (const raw of blocks) {
    const text = raw
      .replace(/[\u2190-\u21FF\u2500-\u27BF\u2B00-\u2BFF]|[\u{1F000}-\u{1FAFF}]|\/\//gu, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z0-9]/.test(text)) continue;
    const ended = /[.!?:;]$/.test(text) ? text : `${text}.`;
    for (let s of ended.split(/(?<=[.!?])\s+/)) {
      while (s.length > MAX) {
        let cut = s.lastIndexOf(', ', MAX);
        if (cut < 60) cut = s.lastIndexOf(' ', MAX);
        if (cut < 1) cut = MAX;
        out.push(s.slice(0, cut + 1).trim());
        s = s.slice(cut + 1).trim();
      }
      if (s) out.push(s);
    }
  }
  return out;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices();
  const en = all.filter((v) => /^en[-_]/i.test(v.lang) || v.lang === 'en');
  const pool = en.length ? en : all;
  // A man's voice where the device has one (Neil 2026-12-25), natural ones first; otherwise the best English voice.
  const male = /\b(guy|andrew|brian|christopher|eric|roger|steffan|davis|tony|jason|david|mark|george|ryan|thomas|daniel|alex|aaron|fred|male|man)\b/i;
  const natMale = pool.find((x) => /natural|online/i.test(x.name) && male.test(x.name));
  if (natMale) return natMale;
  const gMale = pool.find((x) => /google uk english male/i.test(x.name));
  if (gMale) return gMale;
  const anyMale = pool.find((x) => male.test(x.name));
  if (anyMale) return anyMale;
  const prefer = [/natural/i, /google us english/i, /samantha/i, /aria|jenny|guy/i, /google uk english/i, /en[-_]us/i];
  for (const re of prefer) {
    const v = pool.find((x) => re.test(x.name) || re.test(x.lang));
    if (v) return v;
  }
  return pool[0] ?? null;
}

/**
 * target: CSS selector(s); every match is read in page order.
 * variant "discreet": small gray text link for blog bylines (renders a <span>, safe inside a <p>).
 */
export default function ListenButton({ target = 'main', className = '', variant = 'pill' }: { target?: string; className?: string; variant?: 'pill' | 'discreet' }) {
  const [ok, setOk] = useState(false);
  const [state, setState] = useState<State>('idle');
  const chunks = useRef<string[]>([]);
  const idx = useRef(0);
  const run = useRef(0); // bumps on every stop/pause so stale onend callbacks do nothing

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    setOk(true);
    window.speechSynthesis.getVoices(); // Chrome loads voices lazily
    const stop = () => { run.current++; window.speechSynthesis.cancel(); };
    window.addEventListener('pagehide', stop);
    return () => { window.removeEventListener('pagehide', stop); stop(); };
  }, []);

  const speakFrom = (i: number) => {
    const synth = window.speechSynthesis;
    const my = ++run.current;
    synth.cancel();
    const voice = pickVoice();
    const next = (k: number) => {
      if (my !== run.current) return;
      if (k >= chunks.current.length) { idx.current = 0; setState('idle'); return; }
      idx.current = k;
      const u = new SpeechSynthesisUtterance(chunks.current[k]);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
      u.rate = 1;
      u.onend = () => next(k + 1);
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') next(k + 1); };
      synth.speak(u);
    };
    setState('playing');
    next(i);
  };

  const onMain = () => {
    if (state === 'playing') {
      // Pause = stop and remember the sentence (speechSynthesis.pause is unreliable on Android).
      run.current++;
      window.speechSynthesis.cancel();
      setState('paused');
      return;
    }
    if (state === 'paused') { speakFrom(idx.current); return; }
    const roots = Array.from(document.querySelectorAll(target));
    chunks.current = chunk(roots.flatMap((r) => collect(r)));
    if (chunks.current.length) speakFrom(0);
  };

  const onStop = () => {
    run.current++;
    window.speechSynthesis.cancel();
    idx.current = 0;
    setState('idle');
  };

  if (!ok) return null;
  if (variant === 'discreet') {
    // Easier to see (Neil 2026-12-25): a small light-blue pill with bold navy text, not gray text.
    const link = 'inline-flex items-center gap-1 rounded-full border border-[#0f3154] bg-[#dcebfa] hover:bg-[#c8def5] text-[#0f3154] font-bold text-[14px] leading-none px-3 py-1.5 m-0 cursor-pointer align-middle';
    return (
      <span className={className} data-listen-skip>
        <button type="button" onClick={onMain} aria-pressed={state === 'playing'} className={link}>
          {state === 'playing' ? '⏸ Pause' : state === 'paused' ? '▶ Resume' : '🔊 Listen'}
        </button>
        {state !== 'idle' && <><span aria-hidden="true"> </span><button type="button" onClick={onStop} className={link}>Stop</button></>}
      </span>
    );
  }
  const pill = 'inline-flex items-center gap-2 rounded-full font-bold text-[15px] leading-none px-5 py-2.5 transition-colors cursor-pointer';
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} data-listen-skip>
      <button type="button" onClick={onMain} aria-pressed={state === 'playing'}
        className={`${pill} bg-navy text-white hover:bg-red`}>
        {state === 'playing' ? '⏸ Pause' : state === 'paused' ? '▶ Resume' : '🔊 Listen'}
      </button>
      {state !== 'idle' && (
        <button type="button" onClick={onStop}
          className={`${pill} bg-white text-red border-2 border-red hover:bg-red hover:text-white`}>
          Stop
        </button>
      )}
    </div>
  );
}
