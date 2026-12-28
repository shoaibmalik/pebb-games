// Airplane Ride (3D trial, Three.js). Rules and steering from the prototype:
// arms out like wings; lean or step left/right to steer; dipping one arm also turns the plane.
// One star at a time, a generous catch area, 10 stars, then "Great flying!".
// All models are low-poly and built in code (original). Replace with a glTF later if wanted.
import * as THREE from 'three';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import { byName } from '../_shared/assets';
import './hud.css';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const GOAL = 10;

type Quality = 'high' | 'low';
const QKEY = 'pebblish:quality';
const flat = (color: number, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function buildPlane() {
  const g = new THREE.Group();
  const red = flat(0xff5a5f), dark = flat(0xe0394a), white = flat(0xffffff), glass = flat(0xbfe9ff, { emissive: 0x335566 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 3, 8), red);
  body.rotation.x = Math.PI / 2; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 8), white);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -1.85; g.add(nose);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  cockpit.position.set(0, 0.28, -0.5); cockpit.scale.set(1, 0.9, 1.6); g.add(cockpit);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.9), dark);
  wing.position.set(0, -0.05, -0.2); g.add(wing);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.13, 0.2), white);
  stripe.position.set(0, -0.05, 0.05); g.add(stripe);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.5), dark);
  tailWing.position.set(0, 0.05, 1.3); g.add(tailWing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.6), dark);
  fin.position.set(0, 0.45, 1.3); fin.rotation.x = -0.25; g.add(fin);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.05), flat(0x2a2233));
  prop.position.z = -2.22; g.add(prop);
  g.userData.prop = prop;
  return g;
}

function buildStar() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.42 : 0.95, a = -Math.PI / 2 + (i * Math.PI) / 5;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x6b4a00, flatShading: true }));
}

function buildCloud() {
  const g = new THREE.Group();
  const m = flat(0xffffff, { emissive: 0x9aa7b8 });
  const n = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + Math.random() * 0.7, 0), m);
    p.position.set((i - n / 2) * 0.9, Math.random() * 0.4, Math.random() * 0.6);
    g.add(p);
  }
  return g;
}

class Flight {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  plane = buildPlane();
  star: THREE.Mesh | null = null;
  starTemplate = buildStar();
  clouds: THREE.Group[] = [];
  ground: THREE.Object3D[] = [];
  bits: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
  bitGeo = new THREE.OctahedronGeometry(0.12, 0);
  running = false;
  quality: Quality;
  // steering state, in screen px like the prototype
  x = innerWidth / 2;
  tilt = 0;
  got = 0;
  nextStar = 4;
  ended = false;
  roll = 0;
  private last = performance.now();
  private fpsWindow: number[] = [];
  private hud: HTMLElement;
  private qBtn: HTMLButtonElement;

  constructor(private api: ShellApi, stage: HTMLElement) {
    const stored = (() => { try { return localStorage.getItem(QKEY) as Quality | null; } catch { return null; } })();
    const weak = (navigator.hardwareConcurrency ?? 8) <= 4 || matchMedia('(pointer: coarse)').matches;
    this.quality = (new URLSearchParams(location.search).get('quality') as Quality | null) ?? stored ?? (weak ? 'low' : 'high');
    this.renderer = new THREE.WebGLRenderer({ antialias: this.quality === 'high', powerPreference: 'high-performance' });
    stage.append(this.renderer.domElement);

    // sky
    const c = document.createElement('canvas'); c.width = 2; c.height = 256;
    const g = c.getContext('2d')!, grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#47b7e6'); grad.addColorStop(0.7, '#cfefff'); grad.addColorStop(1, '#eaf8ff');
    g.fillStyle = grad; g.fillRect(0, 0, 2, 256);
    const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(0xdff4ff, 45, 150);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe6ff, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 10, 6); this.scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), flat(0x8fd16a));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -22; this.scene.add(ground);
    // fields and trees far below scroll past to show speed
    const fieldMats = [flat(0x7cc95c), flat(0xa6e07f), flat(0xffd970), flat(0x6cb84e)];
    const treeMat = flat(0x3f9a4a), trunkMat = flat(0x9b5b2c);
    for (let i = 0; i < 26; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(8 + Math.random() * 10, 0.2, 8 + Math.random() * 10), fieldMats[i % 4]);
      f.position.set((Math.random() - 0.5) * 90, -21.8, -140 + Math.random() * 160);
      this.scene.add(f); this.ground.push(f);
      if (i % 2 === 0) {
        const t = new THREE.Group();
        const top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 6), treeMat); top.position.y = 2.6;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 5), trunkMat); trunk.position.y = 0.6;
        t.add(top, trunk); t.position.set((Math.random() - 0.5) * 90, -22, -140 + Math.random() * 160);
        this.scene.add(t); this.ground.push(t);
      }
    }

    this.scene.add(this.plane);
    this.plane.position.set(0, 0.6, 0);
    this.camera.position.set(0, 3.8, 9);
    this.camera.lookAt(0, 0.6, -8);
    this.makeClouds();

    this.hud = document.createElement('div');
    this.hud.className = 'ar-hud';
    this.hud.setAttribute('aria-label', 'Stars collected');
    for (let i = 0; i < GOAL; i++) { const im = document.createElement('img'); im.src = art.star; im.alt = ''; this.hud.append(im); }
    stage.append(this.hud);

    this.qBtn = document.createElement('button');
    this.qBtn.type = 'button'; this.qBtn.className = 'ar-quality';
    this.qBtn.addEventListener('click', () => this.setQuality(this.quality === 'high' ? 'low' : 'high', true));
    stage.append(this.qBtn);

    this.setQuality(this.quality, false);
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private makeClouds() {
    this.clouds.forEach((c) => this.scene.remove(c));
    this.clouds = [];
    const n = this.quality === 'high' ? 16 : 7;
    for (let i = 0; i < n; i++) {
      const c = buildCloud();
      this.placeCloud(c, -100 + (i / n) * 110);
      this.scene.add(c); this.clouds.push(c);
    }
  }
  private placeCloud(c: THREE.Group, z: number) {
    const side = Math.random() < 0.5 ? -1 : 1;
    c.position.set(side * (7 + Math.random() * 16), -5 + Math.random() * 10, z);
    c.scale.setScalar(0.8 + Math.random() * 1.2);
  }

  setQuality(q: Quality, save: boolean) {
    this.quality = q;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(devicePixelRatio, 2) : 1);
    this.qBtn.textContent = q === 'high' ? 'Smooth mode: off' : 'Smooth mode: on';
    this.qBtn.setAttribute('aria-pressed', String(q === 'low'));
    if (save) { try { localStorage.setItem(QKEY, q); } catch {} }
    this.makeClouds();
    this.resize();
  }

  private resize() {
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  /** half the playable width (world units) at the plane's depth */
  private get xMax() {
    const dist = this.camera.position.z - this.plane.position.z;
    return Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * dist * this.camera.aspect * 0.78;
  }
  private toWorldX(px: number) { return (px / innerWidth - 0.5) * 2 * this.xMax; }
  private toScreenX(wx: number) { return (wx / (2 * this.xMax) + 0.5) * innerWidth; }

  begin() {
    this.running = true;
    this.api.audio.say(['plane_intro'], 'Arms out like wings!');
  }

  private frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.watchFps(dt);
    const W = innerWidth, U = Math.min(innerWidth, innerHeight);
    const size = U * 0.2;
    const clamp = (v: number) => Math.max(size * 0.6, Math.min(W - size * 0.6, v));

    // --- steering (ported) ---
    let goal = this.x, tilt = 0, wings = false;
    const b = this.api.body(), input = this.api.input;
    if (input.active) goal = clamp(input.x);
    else if (b) {
      const both = b.lw.v > 0.5 && b.rw.v > 0.5;
      const [l, r] = b.lw.x < b.rw.x ? [b.lw, b.rw] : [b.rw, b.lw];
      if (both) { tilt = Math.max(-1, Math.min(1, (r.y - l.y) / (b.shoulder * 1.5))); wings = r.x - l.x > b.shoulder * 2.2; }
      goal = clamp(W / 2 + ((b.nose.x + b.mid.x) / 2 - W / 2) * 2.2 + tilt * W * 0.3);
    }
    if (this.running) {
      const k = 1 - Math.pow(1 - 0.08, dt * 60);
      const step = (goal - this.x) * k;
      this.x += step;
      const kt = 1 - Math.pow(1 - 0.1, dt * 60);
      this.tilt += (Math.max(-0.5, Math.min(0.5, step / (U * 0.02) / (dt * 60 || 1) + tilt * 0.3)) - this.tilt) * kt;
    }

    // --- plane ---
    const t = now / 1000;
    this.plane.position.x = this.toWorldX(this.x);
    this.plane.position.y = 0.6 + Math.sin(t * 1.6) * 0.12;
    if (this.roll > 0) this.roll = Math.max(0, this.roll - dt * 1.6);
    this.plane.rotation.z = -this.tilt * 1.1 + this.roll * Math.PI * 2; // barrel roll at the end
    this.plane.rotation.y = -this.tilt * 0.25;
    (this.plane.userData.prop as THREE.Mesh).rotation.z += dt * 30;
    // gentle camera follow
    this.camera.position.x += (this.plane.position.x * 0.35 - this.camera.position.x) * Math.min(1, dt * 2);
    this.camera.lookAt(this.plane.position.x * 0.5, 0.6, -8);

    // --- world scroll ---
    const speed = 14;
    for (const c of this.clouds) {
      c.position.z += speed * dt * 0.8;
      if (c.position.z > 12) this.placeCloud(c, -100);
    }
    for (const o of this.ground) {
      o.position.z += speed * dt;
      if (o.position.z > 30) { o.position.z -= 170; o.position.x = (Math.random() - 0.5) * 90; }
    }

    // --- wingtip sparkles when arms are spread wide ---
    if (wings && this.quality === 'high' && Math.random() < 0.6) {
      for (const side of [-1, 1]) {
        const p = new THREE.Vector3(side * 2.1, 0, 0).applyEuler(this.plane.rotation).add(this.plane.position);
        this.spawnBit(p, new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 6), 0xffffff, 0.6);
      }
    }

    // --- stars: one at a time ---
    if (this.running) {
      this.nextStar -= dt;
      if (!this.star && this.got < GOAL && this.nextStar <= 0) {
        this.star = this.starTemplate.clone();
        this.star.position.set(this.toWorldX(W * (0.15 + Math.random() * 0.7)), 0.6, -70);
        this.scene.add(this.star);
        this.nextStar = 1.2;
      }
    }
    if (this.star) {
      const s = this.star;
      s.position.z += speed * dt;
      s.rotation.y += dt * 2.5;
      // a generous catch area: roughly in line with the plane is enough
      const dx = Math.abs(this.toScreenX(s.position.x) - this.x);
      if (this.running && Math.abs(s.position.z - this.plane.position.z) < 1.2 && dx < size * 0.95) this.collect(s);
      else if (s.position.z > 10) { this.scene.remove(s); this.star = null; }
    }

    // --- particles ---
    for (const p of [...this.bits]) {
      p.t -= dt;
      p.m.position.addScaledVector(p.v, dt);
      p.v.y -= dt * 2;
      p.m.rotation.x += dt * 4;
      (p.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.t);
      if (p.t <= 0) { this.scene.remove(p.m); (p.m.material as THREE.Material).dispose(); this.bits = this.bits.filter((o) => o !== p); }
    }

    // --- end ---
    if (this.running && this.got >= GOAL && !this.ended && !this.api.audio.busy) {
      this.ended = true;
      this.roll = 1;
      this.api.audio.say(['plane_done'], 'Great flying!');
      this.api.audio.idle().then(() => setTimeout(() => this.api.finish(), 1000 / (this.api.test ? 8 : 1)));
    }

    this.renderer.render(this.scene, this.camera);
  }

  private spawnBit(pos: THREE.Vector3, v: THREE.Vector3, color: number, life: number) {
    if (this.bits.length > (this.quality === 'high' ? 140 : 50)) return;
    const m = new THREE.Mesh(this.bitGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.copy(pos);
    this.scene.add(m);
    this.bits.push({ m, v, t: life });
  }

  private collect(s: THREE.Mesh) {
    this.scene.remove(s); this.star = null;
    this.got++;
    for (let i = 0; i < (this.quality === 'high' ? 28 : 12); i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(4 + Math.random() * 4);
      this.spawnBit(s.position.clone(), v, Math.random() < 0.7 ? 0xffd23f : 0xffffff, 0.9);
    }
    this.api.audio.sfx('pop');
    this.api.audio.say([`n${this.got}`], `${this.got}!`);
    const img = this.hud.children[this.got - 1] as HTMLElement;
    img.classList.add('got');
  }

  /** Drop to low quality if the frame rate stays under 45 fps for 3 s. */
  private watchFps(dt: number) {
    if (this.quality === 'low' || !this.running || dt <= 0) return;
    this.fpsWindow.push(dt);
    if (this.fpsWindow.length < 180) return;
    const avg = this.fpsWindow.reduce((a, b) => a + b, 0) / this.fpsWindow.length;
    this.fpsWindow = [];
    if (1 / avg < 45) this.setQuality('low', false);
  }

  stopGame() { this.running = false; }
  /** test hook: where the plane must be (CSS px) to catch the current star */
  target() { return this.star ? { x: this.toScreenX(this.star.position.x), z: this.star.position.z } : null; }
}

runGame({
  title: 'Airplane Ride',
  clips,
  backdrop: '#8fd3ff',
  videoBackground: 0,
  preview: true,
  intro: 'Arms out like wings. Lean left and right to collect the stars.',
  async mount(api, stage): Promise<GameInstance> {
    const flight = new Flight(api, stage);
    (window as unknown as { __game: unknown }).__game = { target: () => flight.target(), quality: () => flight.quality, got: () => flight.got };
    return { start: () => flight.begin(), stop: () => flight.stopGame() };
  },
});
