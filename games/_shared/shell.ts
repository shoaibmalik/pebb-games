// The shared game shell: loading, camera start and its errors, audio unlock, captions,
// the session limit, the end screen, messages to and from the portal, and test hooks.
import './engine.css';
import { AudioQueue } from './audio';
import { Tracker, CameraError, type Hand, type Body, type Landmark } from './tracking';
import { PointerInput } from './input';
import handSvg from './art/hand.svg?url';

export type Mode = 'camera' | 'pointer';

export interface ShellApi {
  mode: Mode;
  test: boolean;
  audio: AudioQueue;
  tracker: Tracker;
  input: PointerInput;
  /** the one hand (camera) or the pointer (mouse/touch), whichever is in control */
  hand(): Hand | null;
  body(): Body | null;
  /** call when the game is won; the shell says "All done" and shows the end screen */
  finish(): void;
  praise(): string;
  /** short side of the window in CSS px; size everything from this */
  readonly U: number;
  handIcon: string;
}

export interface GameInstance {
  start(): void;
  /** called when the session limit stops the game early */
  stop?(): void;
}

export interface GameDef {
  title: string;
  /** clip name → url */
  clips: Record<string, string>;
  /** CSS background behind everything (and behind the camera picture) */
  backdrop: string;
  /** opacity of the mirrored full-screen camera picture; 0 = none */
  videoBackground?: number;
  /** small mirrored camera preview in the corner */
  preview?: boolean;
  /** one line shown on the choose/start screens */
  intro: string;
  roundSeconds?: number;
  /** build the game; resolve once its art is loaded */
  mount(api: ShellApi, stage: HTMLElement): Promise<GameInstance>;
}

const params = new URLSearchParams(location.search);
const inPortal = window.parent !== window;
const post = (event: string, data: object = {}) => {
  if (inPortal) window.parent.postMessage({ type: 'pebblish', event, ...data }, location.origin);
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

const ERRORS: Record<CameraError['kind'], { title: string; body: string; retry: boolean }> = {
  unsupported: { title: 'This browser can’t use a camera here', body: 'You can still play with the mouse or touch.', retry: false },
  denied: { title: 'The camera wasn’t allowed', body: 'To play with the camera, allow it using the camera icon in the browser’s address bar, then try again.', retry: true },
  'no-camera': { title: 'We couldn’t find a camera', body: 'Plug in a camera and try again, or play with the mouse or touch.', retry: true },
  'in-use': { title: 'The camera is busy', body: 'Another app or tab is using it. Close that, then try again.', retry: true },
  download: { title: 'The body tracking files didn’t download', body: 'Check the internet connection and try again.', retry: true },
  model: { title: 'Body tracking couldn’t start', body: 'Try again, or play with the mouse or touch.', retry: true },
};

export async function runGame(def: GameDef) {
  const test = params.get('test') === '1';
  let mode = (params.get('mode') as Mode | null) ?? null;
  document.title = def.title;

  // Layers: backdrop → camera picture → game canvas → preview, caption, screens
  const root = el('div', 'pg-root');
  const backdrop = el('div', 'pg-backdrop');
  backdrop.style.background = def.backdrop;
  const stage = el('div', 'pg-stage');
  const caption = el('div', 'pg-caption');
  caption.setAttribute('aria-live', 'polite');
  const screen = el('div', 'pg-screen');
  root.append(backdrop, stage, caption, screen);
  document.body.append(root);

  const tracker = new Tracker({ test });
  const rate = test ? Number(params.get('rate') ?? 8) : 1;
  const audio = new AudioQueue(def.clips, rate);
  const input = new PointerInput(() => mode === 'camera' && tracker.on);
  audio.onCaption((t) => { caption.textContent = t ?? ''; caption.classList.toggle('on', !!t); });

  let state: 'choose' | 'loading' | 'error' | 'tap' | 'play' | 'done' = 'loading';
  let finished = false;
  let instance: GameInstance | null = null;
  const testApi = {
    get state() { return state; },
    setLandmarks: (lm: Landmark[] | null) => tracker.setScripted(lm),
    tap: () => screen.querySelector<HTMLButtonElement>('button')?.click(),
    errors: [] as string[],
  };
  (window as unknown as { __pebblish: typeof testApi }).__pebblish = testApi;

  const api: ShellApi = {
    get mode() { return mode ?? 'pointer'; },
    test, audio, tracker, input,
    hand() {
      if (input.active) return { x: input.x, y: input.y, id: 'pointer' };
      return mode === 'camera' ? tracker.hand : null;
    },
    body() { return mode === 'camera' ? tracker.body : null; },
    finish,
    praise: () => 'praise' + (1 + Math.floor(Math.random() * 3)),
    get U() { return Math.min(innerWidth, innerHeight); },
    handIcon: handSvg,
  };

  // ---- screens -------------------------------------------------------------
  const show = (content: HTMLElement | null) => {
    screen.replaceChildren(...(content ? [content] : []));
    screen.classList.toggle('on', !!content);
    content?.querySelector<HTMLButtonElement>('button')?.focus();
  };
  const card = (title: string, body: string, buttons: [string, () => void, boolean?][] = []) => {
    const c = el('div', 'pg-card');
    c.append(el('h1', '', title));
    if (body) c.append(el('p', '', body));
    if (buttons.length) {
      const row = el('div', 'pg-actions');
      for (const [label, fn, primary] of buttons) {
        const b = el('button', primary ? 'pg-btn primary' : 'pg-btn', label);
        b.type = 'button'; b.addEventListener('click', fn); row.append(b);
      }
      c.append(row);
    }
    return c;
  };

  function choose() {
    state = 'choose';
    show(card(def.title, def.intro, [
      ['Play with camera', () => { mode = 'camera'; boot(); }, true],
      ['Play with mouse or touch', () => { mode = 'pointer'; boot(); }],
    ]));
  }

  let progressBar: HTMLElement, progressText: HTMLElement;
  function loadingScreen() {
    const c = card('Getting ready…', '');
    const bar = el('div', 'pg-progress'); progressBar = el('span'); bar.append(progressBar);
    bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Loading');
    progressText = el('p', 'pg-small', mode === 'camera' ? 'Starting the camera…' : 'Loading sounds…');
    c.append(bar, progressText);
    show(c);
  }
  const setProgress = (f: number, text?: string) => {
    progressBar.style.inlineSize = `${Math.round(f * 100)}%`;
    progressBar.parentElement!.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    if (text) progressText.textContent = text;
  };

  // ---- boot ----------------------------------------------------------------
  let mounted: Promise<GameInstance> | null = null;
  let clipsLoaded: Promise<void> | null = null;

  async function boot() {
    state = 'loading';
    loadingScreen();
    mounted ??= def.mount(api, stage);
    let clipFrac = 0, camFrac = mode === 'camera' ? 0 : 1;
    const update = (text?: string) => setProgress(mode === 'camera' ? clipFrac * 0.15 + camFrac * 0.85 : clipFrac, text);
    clipsLoaded ??= audio.load((d, t) => { clipFrac = d / t; update(); });

    if (mode === 'camera' && !tracker.on) {
      try {
        await tracker.start((l, t) => {
          camFrac = l / t;
          update(camFrac < 1 ? `Downloading body tracking… ${Math.round(l / 1e6)} of ${Math.round(t / 1e6)} MB (only the first time)` : 'Almost ready…');
        });
        mountVideo();
      } catch (e) {
        const err = e instanceof CameraError ? e : new CameraError('model', String(e));
        tracker.stop();
        state = 'error';
        post('error', { kind: err.kind });
        const info = ERRORS[err.kind];
        const buttons: [string, () => void, boolean?][] = [];
        if (info.retry) buttons.push(['Try again', () => boot(), true]);
        buttons.push(['Play with mouse or touch', () => { mode = 'pointer'; boot(); }, !info.retry]);
        show(card(info.title, info.body, buttons));
        return;
      }
    }
    try {
      await clipsLoaded;
      instance = await mounted;
    } catch (e) {
      state = 'error';
      show(card('Something went wrong', 'Please reload the page and try again.', [['Reload', () => location.reload(), true]]));
      throw e;
    }
    if (await audio.unlock()) begin();
    else {
      state = 'tap';
      show(card('Ready!', 'Tap the button to start.', [['▶ Start', async () => { await audio.unlock(); begin(); }, true]]));
    }
  }

  function mountVideo() {
    const v = tracker.video;
    if (def.videoBackground) {
      v.className = 'pg-video-bg';
      v.style.opacity = String(def.videoBackground);
      backdrop.after(v);
    }
    if (def.preview) {
      const pip = el('video', 'pg-pip') as HTMLVideoElement;
      pip.muted = true; pip.playsInline = true; pip.srcObject = tracker.stream; pip.play().catch(() => {});
      pip.setAttribute('aria-hidden', 'true');
      root.append(pip);
    }
  }

  let limit = 0;
  function begin() {
    state = 'play';
    show(null);
    post('started', { mode });
    instance!.start();
    limit = window.setTimeout(() => { instance?.stop?.(); finish(); }, (def.roundSeconds ?? 300) * 1000);
  }

  async function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(limit);
    await audio.idle();
    audio.sfx('cheer');
    await new Promise((r) => setTimeout(r, 600 / rate));
    audio.say(['done'], 'All done! Time to rest your eyes.');
    await audio.idle();
    state = 'done';
    post('ended');
    const c = card('All done!', 'Great moving! Time to rest your eyes.', [
      ['Play again', () => { const u = new URL(location.href); u.searchParams.set('mode', mode ?? 'pointer'); location.replace(u); }, true],
    ]);
    c.prepend(el('div', 'pg-stars', '<span>★</span><span>★</span><span>★</span>'));
    show(c);
  }

  // ---- portal messages, keys, teardown -----------------------------------
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'pebblish') return;
    if (e.data.action === 'mute') audio.mute(true);
    if (e.data.action === 'unmute') audio.mute(false);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') post('exit'); });
  addEventListener('pagehide', () => { tracker.stop(); audio.close(); });
  addEventListener('error', (e) => testApi.errors.push(String(e.message)));

  if (mode) boot(); else choose();
}
