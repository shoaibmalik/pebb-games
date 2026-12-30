// The Pebblish kit for the 12+ games. Each game keeps its own engine, menus and look; the kit makes
// the parts players expect to work the same way in every game actually work the same way:
//  - a light loading screen (put <!--kit:loader--> right after <body>; the games build fills it in
//    so it shows before any script downloads) that ready() removes
//  - how to play before the first mission (the steps in game.json), shown once and again from pause
//  - progress kept in this browser: missions completed, stars and best score, plus any game data
//  - music and sound-effect switches, shared by every game
//  - Esc or P pauses: resume, restart, how to play, music, sound effects, quit to the game's menu
//  - one results panel: score, rank and completion
//  - the portal: its mute button reaches the game, and Esc on the game's own menu closes the game
//  - ?fps shows a frame-rate meter
import './kit.css';

export interface Meta { slug: string; title: string; colour?: string; howToPlay?: string[] }
export interface Mission { id: string; name: string }
export interface MissionRecord { stars: number; best: number }
export interface Audio { music: boolean; sfx: boolean }

export interface KitOptions {
  /** the game's missions in order (an endless mode can be left out); used for completion */
  missions?: Mission[];
  /** true while a mission is being played: Esc and P pause, and leaving the tab pauses */
  isPlaying(): boolean;
  /** true on the game's own start menu, where Esc closes the game; defaults to "not playing" */
  canExit?(): boolean;
  onPause(paused: boolean): void;
  onRestart(): void;
  /** back to the game's own menu */
  onQuit(): void;
  /** called at once and whenever music, sound effects or mute change */
  onAudio(a: Audio): void;
  /** false hides the Music switch for a game with no music */
  hasMusic?: boolean;
  /** reads a save from before the kit, once, the first time the game runs with the kit */
  legacy?(): { missions?: Record<string, MissionRecord>; data?: Record<string, unknown> } | undefined;
  /** where the on-screen pause button sits, as CSS insets (default: bottom centre) */
  pauseButton?: Partial<Record<'top' | 'right' | 'bottom' | 'left', string>>;
}

export interface ResultsOptions {
  win: boolean;
  title: string;
  /** mission id: the result is saved and counts toward completion */
  mission?: string;
  score?: number;
  /** 0 to 3 */
  stars?: number;
  /** extra facts, such as "640 m" or "12 coins" */
  facts?: string[];
  again(): void;
  menu(): void;
  /** shown as "Next mission" when there is one */
  next?: () => void;
}

interface Save { missions: Record<string, MissionRecord>; data: Record<string, unknown>; seenHowTo: boolean }

const RANKS = ['Not yet', 'Bronze', 'Silver', 'Gold'];
const read = <T>(key: string, fallback: T): T => {
  try { const v = localStorage.getItem(key); return v ? { ...fallback, ...JSON.parse(v) } : fallback; } catch { return fallback; }
};
const write = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e;
};

export function createKit(meta: Meta, o: KitOptions) {
  const saveKey = `pebblish:save:${meta.slug}`, setKey = 'pebblish:settings';
  const settings = read<Audio>(setKey, { music: true, sfx: true });
  let save = read<Save>(saveKey, { missions: {}, data: {}, seenHowTo: false });
  const fresh = (() => { try { return !localStorage.getItem(saveKey); } catch { return false; } })();
  if (fresh) {
    const old = (() => { try { return o.legacy?.(); } catch { return undefined; } })();
    if (old) { save = { ...save, missions: old.missions ?? {}, data: old.data ?? {}, seenHowTo: true }; write(saveKey, save); }
  }
  let portalMuted = false, keyMuted = false;
  const audio = (): Audio => {
    const off = portalMuted || keyMuted;
    return { music: !off && settings.music && o.hasMusic !== false, sfx: !off && settings.sfx };
  };
  const sendAudio = () => o.onAudio(audio());
  const canExit = () => (o.canExit ? o.canExit() : !o.isPlaying());
  const inPortal = window.parent !== window;
  const skipHowTo = navigator.webdriver && !new URLSearchParams(location.search).has('howto');
  if (meta.colour) document.documentElement.style.setProperty('--kit-accent', meta.colour);

  /* ---------- the one dialog: pause, how to play, results ---------- */
  const dlg = el('dialog', { className: 'kit-dlg' });
  let mode: 'pause' | 'howto' | 'results' | null = null, after: (() => void) | null = null, escAction: (() => void) | null = null;
  const btn = (label: string, onClick: () => void, cls = '') => el('button', { type: 'button', className: cls, onclick: onClick }, label);
  function open(m: typeof mode, kids: Node[], esc: () => void) {
    mode = m; escAction = esc; dlg.dataset.mode = m!; dlg.replaceChildren(...kids);
    if (!dlg.open) dlg.showModal();
    (dlg.querySelector<HTMLElement>('[autofocus]') ?? dlg.querySelector('button'))?.focus();
  }
  function close() { mode = null; escAction = null; if (dlg.open) dlg.close(); }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); escAction?.(); });

  function howTo(then?: () => void) {
    const steps = meta.howToPlay ?? [];
    const resume = mode === 'pause';
    open('howto', [
      el('h2', {}, 'How to play'),
      el('ol', { className: 'kit-steps' }, ...steps.map((s) => el('li', {}, s))),
      el('div', { className: 'kit-row' }, btn(then ? "Let's go" : 'Back', () => {
        save.seenHowTo = true; write(saveKey, save);
        if (resume) return pause();
        close(); then?.();
      }, 'kit-primary')),
    ], () => (resume ? pause() : (close(), then?.())));
  }

  const switchBtn = (label: string, key: keyof Audio) => {
    const b = btn('', () => { settings[key] = !settings[key]; write(setKey, settings); paint(); sendAudio(); }, 'kit-switch');
    const paint = () => { b.textContent = `${label}: ${settings[key] ? 'On' : 'Off'}`; b.setAttribute('aria-pressed', String(settings[key])); };
    paint(); return b;
  };
  function pause() {
    if (mode !== 'pause') o.onPause(true);
    const resume = () => { close(); o.onPause(false); };
    const kids: Node[] = [
      el('h2', {}, 'Paused'),
      el('div', { className: 'kit-col' },
        Object.assign(btn('Resume', resume, 'kit-primary'), { autofocus: true }),
        btn('Restart', () => { close(); o.onPause(false); o.onRestart(); }),
        ...(meta.howToPlay?.length ? [btn('How to play', () => howTo())] : []),
        el('div', { className: 'kit-row' }, ...(o.hasMusic === false ? [] : [switchBtn('Music', 'music')]), switchBtn('Sound effects', 'sfx')),
        btn('Quit to menu', () => { close(); o.onPause(false); o.onQuit(); }, 'kit-quiet')),
      el('p', { className: 'kit-hint' }, 'Esc or P to resume'),
    ];
    open('pause', kids, resume);
  }

  /** saves one mission's result; returns true for a new best score */
  function record(id: string, win: boolean, stars: number, score = 0) {
    const prev = save.missions[id] ?? { stars: 0, best: 0 };
    save.missions[id] = { stars: Math.max(prev.stars, win ? stars : 0), best: Math.max(prev.best, score) };
    write(saveKey, save);
    return score > prev.best && score > 0;
  }

  function results(r: ResultsOptions) {
    const stars = Math.max(0, Math.min(3, Math.round(r.stars ?? (r.win ? 1 : 0))));
    const best = r.mission ? record(r.mission, r.win, stars, r.score) : false;
    const total = o.missions?.length ?? 0, done = o.missions?.filter((m) => save.missions[m.id]?.stars).length ?? 0;
    const kids: Node[] = [
      el('h2', {}, r.title),
      el('div', { className: 'kit-stars', role: 'img', ariaLabel: `${stars} of 3 stars` }, ...[0, 1, 2].map((i) => el('span', { className: i < stars ? 'on' : '' }, '★'))),
      el('dl', { className: 'kit-facts' },
        ...(r.score != null ? [el('div', {}, el('dt', {}, 'Score'), el('dd', {}, String(r.score), best ? el('em', {}, ' New best!') : ''))] : []),
        el('div', {}, el('dt', {}, 'Rank'), el('dd', {}, RANKS[r.win ? stars : 0])),
        ...(total ? [el('div', {}, el('dt', {}, 'Completion'), el('dd', {}, `${done} of ${total} missions`))] : [])),
      ...(r.facts?.length ? [el('p', { className: 'kit-hint' }, r.facts.join(' · '))] : []),
      el('div', { className: 'kit-row' },
        ...(r.next ? [btn('Next mission', () => { close(); r.next!(); }, 'kit-primary')] : []),
        btn(r.win ? 'Play again' : 'Try again', () => { close(); r.again(); }, r.next ? '' : 'kit-primary'),
        btn('Menu', () => { close(); r.menu(); }, 'kit-quiet')),
    ];
    open('results', kids, () => { close(); r.menu(); });
    return { best };
  }

  /* ---------- on-screen pause button and frame-rate meter ---------- */
  const pb = el('button', { type: 'button', className: 'kit-pause', ariaLabel: 'Pause', hidden: true, onclick: () => pause() }, el('span'), el('span'));
  Object.assign(pb.style, o.pauseButton ?? {});
  const fpsBox = new URLSearchParams(location.search).has('fps') ? el('output', { className: 'kit-fps' }) : null;
  let fps = 60, frames = 0, since = performance.now();
  (function tick(now: number) {
    pb.hidden = !o.isPlaying() || mode !== null;
    frames++;
    if (now - since >= 500) { fps = Math.round((frames * 1000) / (now - since)); frames = 0; since = now; if (fpsBox) fpsBox.textContent = `${fps} fps`; }
    requestAnimationFrame(tick);
  })(since);

  /* ---------- keys, focus and the portal ---------- */
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), typing = (e.target as HTMLElement)?.matches?.('input,textarea,select,[contenteditable]');
    if (typing) return;
    if (k === 'm' && !e.repeat) { keyMuted = !keyMuted; sendAudio(); e.stopImmediatePropagation(); return; }
    if (mode) { // a kit dialog is open: the game gets no keys
      if (k === 'escape' || (k === 'p' && mode === 'pause')) { e.preventDefault(); escAction?.(); }
      e.stopImmediatePropagation(); return;
    }
    if ((k === 'escape' || k === 'p') && o.isPlaying()) { e.preventDefault(); e.stopImmediatePropagation(); pause(); return; }
    if (k === 'escape' && inPortal && canExit()) { e.stopImmediatePropagation(); parent.postMessage({ type: 'pebblish', event: 'exit' }, location.origin); }
  }, true); // capture: decide before the game's own key handlers
  addEventListener('blur', () => { if (o.isPlaying() && !mode) pause(); });
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'pebblish') return;
    if (e.data.action === 'mute' || e.data.action === 'unmute') { portalMuted = e.data.action === 'mute'; sendAudio(); }
  });

  document.body.append(dlg, pb, ...(fpsBox ? [fpsBox] : []));
  sendAudio();

  const kit = {
    /** hide the loading screen once the game has drawn its menu */
    ready() { const l = document.getElementById('kit-load'); if (!l) return; l.classList.add('out'); setTimeout(() => l.remove(), 350); },
    /** start a mission, showing how to play first if the player has never seen it */
    play(start: () => void) { if (save.seenHowTo || skipHowTo || !meta.howToPlay?.length) start(); else howTo(start); },
    howTo, pause, results, record,
    get audio() { return audio(); },
    get paused() { return mode === 'pause'; },
    get open() { return mode; },
    get fps() { return fps; },
    mission: (id: string): MissionRecord | undefined => save.missions[id],
    done: (id: string) => (save.missions[id]?.stars ?? 0) > 0,
    /** the game's own extra data (coins, unlocks, choices), saved with its progress */
    data<T>(key: string, fallback: T): T { return (save.data[key] as T) ?? fallback; },
    setData(key: string, v: unknown) { save.data[key] = v; write(saveKey, save); },
    /** for tests and the thumbnail script */
    reset() { save = { missions: {}, data: {}, seenHowTo: false }; write(saveKey, save); },
  };
  (window as unknown as { __kit: typeof kit }).__kit = kit;
  return kit;
}
