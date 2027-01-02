// Aaj Tech reel3d — scene library. Every scene is deterministic: update(lt, dur) poses everything at local time lt.
// buildScene(type, opts, kit) -> { scene, camera, update(lt, dur), illustration:boolean }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

export let INK = 0x0a0a14, SAF = 0xff8a1f, YEL = 0xffd60a, BLUE = 0x4c7dff;
export const WHITE = 0xffffff;
import { THEMES } from './themes.js';
export let TH = THEMES['saffron-night'];
// setTheme(name): every scene built afterwards uses the theme's colours, floor, particles and background decor.
export function setTheme(name) { TH = THEMES[name] || THEMES['saffron-night']; INK = TH.bg; SAF = TH.c1; YEL = TH.c2; BLUE = TH.c3; return TH; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const lerp = (a, b, x) => a + (b - a) * x;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- shared helpers ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { c, x }; return t;
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
const FONT = (w, s) => `${w} ${s}px Inter, 'NS Tamil', 'NS Telugu', 'NS Kannada', 'NS Deva', 'NS Arabic', 'Noto Color Emoji', sans-serif`; // Indic + Urdu web fonts from ./fonts (OFL)

// Billboard label (canvas sprite). opts: {bg, fg, size, pad, accent}
export function label(text, opts = {}) {
  const size = opts.size || 54, pad = opts.pad || 30;
  const meas = document.createElement('canvas').getContext('2d'); meas.font = FONT(800, size);
  const w = Math.ceil(meas.measureText(text).width + pad * 2 + (opts.dot ? size * 0.9 : 0)), h = Math.ceil(size * 1.9);
  const tex = canvasTex(w, h, (x) => {
    x.fillStyle = opts.bg || 'rgba(10,10,20,0.82)'; rr(x, 2, 2, w - 4, h - 4, h / 2); x.fill();
    x.lineWidth = 4; x.strokeStyle = opts.border || `rgba(${TH.r1},0.95)`; rr(x, 2, 2, w - 4, h - 4, h / 2); x.stroke();
    let tx = pad;
    if (opts.dot) { x.fillStyle = opts.dot; x.beginPath(); x.arc(pad + size * 0.3, h / 2, size * 0.26, 0, 7); x.fill(); tx += size * 0.9; }
    x.fillStyle = opts.fg || '#fff'; x.font = FONT(800, size); x.textBaseline = 'middle'; x.fillText(text, tx, h / 2 + 2);
  });
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false, color: new THREE.Color(0.76, 0.76, 0.76) });
  const s = new THREE.Sprite(m); const k = (opts.scale || 0.0032);
  s.scale.set(w * k, h * k, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  return s;
}

function softDot(color) { // round soft sprite texture for bokeh / stars
  return canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
}
// Themed world around every scene: background, fog, lights, floor, particles and moving decor (see themes.js).
function environment(scene, kit, o = {}) {
  const th = TH;
  scene.background = new THREE.Color(INK);
  scene.fog = new THREE.FogExp2(INK, o.fog ?? th.fog ?? 0.055);
  scene.environment = kit.envMap;
  scene.environmentIntensity = o.envI ?? 0.2;
  scene.add(new THREE.HemisphereLight(th.hemi?.[0] ?? 0x8090ff, th.hemi?.[1] ?? 0x100808, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, o.key ?? 2.2); key.position.set(4, 7, 6); scene.add(key);
  const rim = new THREE.PointLight(SAF, o.rim ?? 90, 30, 1.6); rim.position.set(-3.5, 2.6, -3.5); scene.add(rim);
  const rim2 = new THREE.PointLight(BLUE, o.blue ?? 35, 25, 1.8); rim2.position.set(4, 1.5, -4); scene.add(rim2);
  const floorY = o.floorY ?? 0, floor = o.floor === false ? 'none' : (o.floorType || th.floor || 'mirror');
  const ticks = [];
  if (floor === 'mirror' || floor === 'grid') {
    const geo = new THREE.CircleGeometry(40, 64);
    const refl = new Reflector(geo, { textureWidth: kit.reflW, textureHeight: kit.reflH, color: 0x666677 });
    refl.rotation.x = -Math.PI / 2; refl.position.y = floorY; scene.add(refl);
    const gloss = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(INK).multiplyScalar(0.7), roughness: 0.35, metalness: 0.2, transparent: true, opacity: floor === 'grid' ? 0.88 : 0.78 }));
    gloss.rotation.x = -Math.PI / 2; gloss.position.y = floorY + 0.002; scene.add(gloss);
  }
  if (floor === 'grid') { // glowing lines that scroll towards the camera
    const lines = [], L = 30, step = 1.0;
    for (let i = -L; i <= L; i += step) lines.push(i, 0, -L, i, 0, L);
    for (let i = -L; i <= L; i += step) lines.push(-L, 0, i, L, 0, i);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(1.6), transparent: true, opacity: 0.55, toneMapped: false }));
    grid.position.y = floorY + 0.006; scene.add(grid);
    ticks.push((t) => { grid.position.z = (t * 0.6) % step; });
  } else if (floor === 'none') { // soft glowing pad under the hero instead of a floor
    const pad = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.MeshBasicMaterial({ map: softDot(), color: new THREE.Color(SAF).multiplyScalar(0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = floorY + 0.01; scene.add(pad);
  }
  // particles
  const kind = o.particles || th.particles || 'dust', r = rng(7);
  const N = o.dust ?? ({ dust: 260, stars: 900, bokeh: 70, streaks: 140 }[kind] || 260);
  const pos = new Float32Array(N * 3), base = [];
  if (kind === 'streaks') {
    const sp = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) base.push([(r() - 0.5) * 16, r() * 9, (r() - 0.5) * 16 - 3, 0.6 + r() * 2.2, 0.15 + r() * 0.5]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(th.pcolor ?? YEL).multiplyScalar(1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    ticks.push((t) => { for (let i = 0; i < N; i++) { const b = base[i], y = (b[1] + t * b[3]) % 9; sp.set([b[0], y, b[2], b[0], y - b[4], b[2]], i * 6); } g.attributes.position.needsUpdate = true; });
  } else {
    const spread = kind === 'stars' ? 60 : 16, hgt = kind === 'stars' ? 40 : 7;
    for (let i = 0; i < N; i++) base.push([(r() - 0.5) * spread, kind === 'stars' ? (r() - 0.3) * hgt : r() * hgt, (r() - 0.5) * spread - (kind === 'stars' ? 15 : 0), r() * 6.28, 0.2 + r() * 0.5]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const size = { dust: 0.035, stars: 0.12, bokeh: 0.38 }[kind] ?? 0.035;
    const mat = new THREE.PointsMaterial({ color: th.pcolor ?? 0xffc07a, size, map: kind === 'dust' ? null : softDot(), transparent: true, opacity: kind === 'bokeh' ? 0.35 : 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
    scene.add(new THREE.Points(g, mat));
    ticks.push((t) => {
      for (let i = 0; i < N; i++) {
        const b = base[i];
        if (kind === 'stars') { pos[i * 3] = b[0]; pos[i * 3 + 1] = b[1]; pos[i * 3 + 2] = b[2] + ((t * 0.8 + b[3] * 4) % 20) - 10; }
        else { const sp = kind === 'bokeh' ? 0.5 : 1; pos[i * 3] = b[0] + Math.sin(t * b[4] * sp + b[3]) * 0.3; pos[i * 3 + 1] = (b[1] + t * b[4] * 0.15 * sp) % 7; pos[i * 3 + 2] = b[2] + Math.cos(t * b[4] * 0.8 * sp + b[3]) * 0.3; }
      }
      g.attributes.position.needsUpdate = true;
      if (kind === 'stars') mat.opacity = 0.7 + Math.sin(t * 3) * 0.1;
    });
  }
  // background decor (always moving, far behind the hero)
  const decor = o.decor || th.decor || 'none';
  if (decor === 'rings') {
    const grp = new THREE.Group(); grp.position.set(0, 3, -9); scene.add(grp);
    [5, 6.6, 8.2].forEach((R, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 8, 160), glow(i % 2 ? YEL : SAF, 1.6)); m.rotation.x = 0.3 * i; grp.add(m); });
    ticks.push((t) => grp.children.forEach((m, i) => { m.rotation.y = t * (0.15 + i * 0.07) * (i % 2 ? -1 : 1); m.rotation.x = 0.25 * i + Math.sin(t * 0.4 + i) * 0.2; }));
  } else if (decor === 'rays') {
    const grp = new THREE.Group(); grp.position.set(0, 9, -7); scene.add(grp);
    for (let i = 0; i < 7; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? YEL : SAF).multiplyScalar(0.3), transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
      cone.position.y = -8; const pivot = new THREE.Group(); pivot.add(cone); pivot.userData.a = (i - 3) * 0.22; grp.add(pivot);
    }
    ticks.push((t) => grp.children.forEach((p, i) => { p.rotation.z = p.userData.a + Math.sin(t * 0.5 + i) * 0.12; }));
  } else if (decor === 'aurora') {
    const grp = new THREE.Group(); grp.position.set(0, 4.5, -10); scene.add(grp);
    [SAF, YEL, BLUE].forEach((c, k) => {
      const geo = new THREE.PlaneGeometry(26, 3.2, 80, 1), base0 = geo.attributes.position.array.slice();
      const tex = canvasTex(8, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(c).multiplyScalar(0.9), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
      m.position.set(0, k * 1.1, -k * 1.5); grp.add(m);
      ticks.push((t) => { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const xx = base0[i]; a[i + 1] = base0[i + 1] + Math.sin(xx * 0.35 + t * (0.8 + k * 0.3) + k) * 0.9; a[i + 2] = Math.cos(xx * 0.25 + t * 0.6 + k) * 0.8; } geo.attributes.position.needsUpdate = true; });
    });
  } else if (decor === 'planet') {
    const planet = new THREE.Mesh(new THREE.SphereGeometry(7, 64, 48), new THREE.MeshStandardMaterial({ color: new THREE.Color(SAF).multiplyScalar(0.08), roughness: 1, metalness: 0, emissive: new THREE.Color(SAF).multiplyScalar(0.02) }));
    planet.position.set(6, 2, -30); scene.add(planet);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF).multiplyScalar(0.7), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    halo.scale.set(18, 18, 1); halo.position.copy(planet.position).add(new THREE.Vector3(0, 0, -1)); scene.add(halo);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 0.08, 8, 160), glow(YEL, 0.9)); ring.position.copy(planet.position); ring.rotation.x = 1.25; scene.add(ring);
    ticks.push((t) => { planet.rotation.y = t * 0.05; ring.rotation.z = t * 0.08; });
  } else if (decor === 'skyline') {
    const grp = new THREE.Group(); grp.position.set(0, 0, -16); scene.add(grp); const rr2 = rng(11);
    const winTex = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#05060c'; x.fillRect(0, 0, w, h); for (let yy = 6; yy < h; yy += 12) for (let xx = 6; xx < w; xx += 12) if (rr2() < 0.45) { x.fillStyle = rr2() < 0.2 ? TH.a1 : '#fff1b0'; x.fillRect(xx, yy, 6, 7); } });
    for (let i = 0; i < 26; i++) { const hgt = 2 + rr2() * 9, b = new THREE.Mesh(new THREE.BoxGeometry(1 + rr2() * 1.6, hgt, 1.2), new THREE.MeshBasicMaterial({ map: winTex, color: 0x9a9ab0 })); b.position.set((i - 13) * 1.7 + rr2(), hgt / 2, -rr2() * 6); grp.add(b); }
    ticks.push((t) => { grp.position.x = Math.sin(t * 0.1) * 1.5; });
  }
  return { key, rim, rim2, tick(t) { ticks.forEach((f) => f(t)); } };
}

function cam(fov = 38) { const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 200); return c; }
const glossy = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: o.metal ?? 0.6, roughness: o.rough ?? 0.22, clearcoat: 1, clearcoatRoughness: 0.08, ...o.extra });
const glow = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

// 3D numbers / text: lit, softly self-lit faces instead of over-bright glow (Ashima, 22 Dec 2026: the numbers sparkled too much).
// matte faces, k scales the self-light (0.12 default); keep it below ~0.3 so numbers read cleanly without a bloom halo.
const numMats = (k = 0.12) => [new THREE.MeshStandardMaterial({ color: new THREE.Color(YEL).multiplyScalar(0.85), emissive: new THREE.Color(YEL).multiplyScalar(k), roughness: 0.55, metalness: 0.05, envMapIntensity: 0.5 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(SAF).multiplyScalar(0.7), roughness: 0.6, metalness: 0.2, envMapIntensity: 0.4 })];
// ---------- generic phone (no logos) ----------
function makePhone(screenDraw) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 3.1, 0.16, 6, 0.2), glossy(0x1b1b26, { metal: 0.85, rough: 0.25 }));
  g.add(body);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.42, 3.02, 0.02, 4, 0.17), new THREE.MeshStandardMaterial({ color: 0x050508, roughness: 0.1 }));
  bezel.position.z = 0.075; g.add(bezel);
  const tex = canvasTex(540, 1140, (x, w, h) => screenDraw(x, w, h, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 2.83), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.74, 0.74, 0.74) }));
  scr.position.z = 0.087; g.add(scr);
  const camBump = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.06, 4, 0.1), glossy(0x2a2a36, { metal: 0.9 }));
  camBump.position.set(-0.4, 1.1, -0.1); g.add(camBump);
  for (const [dx, dy] of [[-0.52, 1.22], [-0.28, 0.98]]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: 0x050510, metalness: 1, roughness: 0.05, clearcoat: 1 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(dx, dy, -0.14); g.add(lens);
  }
  g.userData.redraw = (t) => { const { x, c } = tex.userData; x.clearRect(0, 0, c.width, c.height); screenDraw(x, c.width, c.height, t); tex.needsUpdate = true; };
  return g;
}

// Generic app screens (no real UI, no logos)
export const SCREENS = {
  agent(o) {
    return (x, w, h, t) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#141428'); gr.addColorStop(1, '#0a0a14'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.font = FONT(800, 46); x.fillText(o.title || 'Agent', 40, 120);
      x.fillStyle = '#9a9ab0'; x.font = FONT(500, 26); x.fillText(o.sub || 'One thread. It keeps working.', 40, 166);
      const tasks = o.tasks || [];
      tasks.forEach((tk, i) => {
        const appear = clamp((t - 0.5 - i * (o.gap || 1.1)) / 0.4); if (appear <= 0) return;
        const done = tk[3] !== 'wait' && t > 1.2 + i * (o.gap || 1.1) + 0.6; // tk[3]==='wait' → grey "pending" card, no tick
        const y = 230 + i * 170 + (1 - easeOut(appear)) * 40;
        x.globalAlpha = appear; x.fillStyle = done ? `rgba(${TH.r1},0.16)` : 'rgba(255,255,255,0.08)'; rr(x, 30, y, w - 60, 140, 28); x.fill();
        x.strokeStyle = done ? TH.a1 : 'rgba(255,255,255,0.2)'; x.lineWidth = 3; rr(x, 30, y, w - 60, 140, 28); x.stroke();
        x.fillStyle = '#fff'; x.font = FONT(700, 32); x.fillText(tk[0], 130, y + 62);
        x.fillStyle = '#9a9ab0'; x.font = FONT(500, 24); x.fillText(tk[1] || '', 130, y + 102);
        x.font = FONT(400, 52); x.fillText(tk[2] || '•', 52, y + 88);
        if (done) { x.fillStyle = TH.a1; x.beginPath(); x.arc(w - 80, y + 70, 26, 0, 7); x.fill(); x.strokeStyle = '#0a0a14'; x.lineWidth = 7; x.beginPath(); x.moveTo(w - 92, y + 70); x.lineTo(w - 82, y + 81); x.lineTo(w - 66, y + 58); x.stroke(); }
        x.globalAlpha = 1;
      });
      // input bar
      x.fillStyle = 'rgba(255,255,255,0.1)'; rr(x, 30, h - 140, w - 60, 90, 45); x.fill();
      x.fillStyle = '#c8c8d8'; x.font = FONT(500, 28); const msg = o.ask || ''; const n = Math.floor(clamp(t / 1.2) * msg.length);
      x.fillText(msg.slice(0, n) + ((t * 2) % 1 < 0.5 && n < msg.length ? '|' : ''), 64, h - 84);
    };
  },
  // generic messenger chat with an AI agent (no real app UI or logos).
  // o: {title, sub, msgs:[{me:true|false, text, at}]}; agent replies show typing dots for 0.6 s before 'at'.
  chat(o) {
    const wrap = (x, s, maxW) => { const out = []; let line = ''; for (const wd of s.split(' ')) { const tt = line ? line + ' ' + wd : wd; if (x.measureText(tt).width > maxW && line) { out.push(line); line = wd; } else line = tt; } if (line) out.push(line); return out; };
    return (x, w, h, t) => {
      x.fillStyle = '#0d0d18'; x.fillRect(0, 0, w, h);
      // subtle pattern
      x.fillStyle = 'rgba(255,255,255,0.025)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 137) % w, (i * 251) % h, 18, 0, 7); x.fill(); }
      x.fillStyle = '#16162a'; x.fillRect(0, 0, w, 170);
      x.fillStyle = TH.a1; x.beginPath(); x.arc(84, 100, 42, 0, 7); x.fill();
      x.fillStyle = '#0a0a14'; x.font = FONT(900, 44); x.textAlign = 'center'; x.fillText('✦', 84, 116); x.textAlign = 'left';
      x.fillStyle = '#fff'; x.font = FONT(800, 36); x.fillText(o.title || 'AI agent', 146, 92);
      x.fillStyle = '#7ee0a0'; x.font = FONT(500, 24); x.fillText(o.sub || 'online', 146, 130);
      let y = 210;
      for (const m of o.msgs || []) {
        const at = m.at ?? 0; x.font = FONT(600, 30);
        if (!m.me && t > at - 0.6 && t < at) { // typing dots
          x.fillStyle = '#23233a'; rr(x, 30, y, 130, 70, 30); x.fill();
          for (let k = 0; k < 3; k++) { x.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.max(0, Math.sin(t * 8 - k))})`; x.beginPath(); x.arc(68 + k * 28, y + 35, 9, 0, 7); x.fill(); }
          break;
        }
        if (t < at) break;
        const a = clamp((t - at) / 0.3), lines = wrap(x, m.text, w * 0.62), bw = Math.max(...lines.map((l) => x.measureText(l).width)) + 56, bh = lines.length * 40 + 36;
        const bx = m.me ? w - 30 - bw : 30;
        x.globalAlpha = a; x.save(); x.translate(0, (1 - easeOut(a)) * 30);
        x.fillStyle = m.me ? TH.a1 : '#23233a'; rr(x, bx, y, bw, bh, 30); x.fill();
        x.fillStyle = m.me ? '#0a0a14' : '#fff'; lines.forEach((l, k) => x.fillText(l, bx + 28, y + 50 + k * 40));
        x.restore(); x.globalAlpha = 1; y += bh + 22;
      }
      x.fillStyle = 'rgba(255,255,255,0.1)'; rr(x, 30, h - 120, w - 60, 80, 40); x.fill();
      x.fillStyle = '#7a7a90'; x.font = FONT(500, 26); x.fillText('Message', 70, h - 70);
    };
  },
  // widgets: generic phone home screen (no real apps/logos); a prompt types out, then AI-built widgets assemble.
  // o: {ask, askDur, widgets:[{kind:'meeting'|'countdown'|'score', at, ...text}], time}
  widgets(o) {
    const icons = ['#3b3b5c', '#5a3b2a', '#2a4a5a', '#4a2a4a', '#2a5a3b', '#5a5a2a', '#2a2a5a', '#5a2a2a'];
    const build = (x, a, bx, by, bw, bh, drawInner) => {
      if (a <= 0) return;
      // outline traces first, then fill + content fade in
      const tr = clamp(a / 0.45), fill = clamp((a - 0.35) / 0.65);
      x.save(); x.globalAlpha = fill; x.fillStyle = 'rgba(28,28,48,0.92)'; rr(x, bx, by, bw, bh, 34); x.fill(); x.restore();
      x.save(); x.strokeStyle = TH.a1; x.lineWidth = 5; x.setLineDash([(bw + bh) * 2 * tr, 9999]); rr(x, bx, by, bw, bh, 34); x.stroke(); x.restore();
      if (fill > 0) { x.save(); x.globalAlpha = fill; drawInner(bx, by, bw, bh); x.restore(); }
      if (a < 1) { // scan line while building
        const sy = by + bh * clamp(a); x.fillStyle = `rgba(${TH.r2},0.55)`; x.fillRect(bx + 10, sy - 2, bw - 20, 4);
      }
    };
    const W = {
      meeting(x, b, bx, by, bw, bh) {
        x.fillStyle = TH.a1; x.font = FONT(800, 24); x.fillText(b.top || 'NEXT MEETING', bx + 32, by + 56);
        x.fillStyle = '#fff'; x.font = FONT(800, 44); x.fillText(b.title || 'Design review', bx + 32, by + 116);
        x.fillStyle = '#b8b8cc'; x.font = FONT(500, 28); x.fillText(b.sub || '3:30 PM · in 25 min', bx + 32, by + 162);
        x.fillStyle = TH.a1; rr(x, bx + bw - 190, by + bh - 96, 160, 66, 33); x.fill();
        x.fillStyle = '#0a0a14'; x.font = FONT(800, 30); x.textAlign = 'center'; x.fillText(b.btn || 'Join', bx + bw - 110, by + bh - 52); x.textAlign = 'left';
        x.fillStyle = '#9a9ab0'; x.font = FONT(500, 24); x.fillText(b.note || '📝 Notes ready', bx + 32, by + bh - 52);
      },
      countdown(x, b, bx, by, bw, bh) {
        x.fillStyle = '#9a9ab0'; x.font = FONT(800, 22); x.fillText(b.top || 'LAUNCH IN', bx + 26, by + 50);
        x.fillStyle = TH.a2; x.font = FONT(900, 58); x.fillText(b.big || '4d 06h', bx + 26, by + 118);
        (b.items || ['✓ Slides', '○ Demo video']).forEach((s, i) => { x.fillStyle = i ? '#9a9ab0' : '#fff'; x.font = FONT(600, 24); x.fillText(s, bx + 26, by + 168 + i * 36); });
      },
      score(x, b, bx, by, bw, bh) {
        x.fillStyle = '#9a9ab0'; x.font = FONT(800, 22); x.fillText(b.top || 'PICKLEBALL', bx + 26, by + 50);
        x.fillStyle = '#fff'; x.font = FONT(900, 72); x.fillText(b.big || '11–9', bx + 26, by + 136);
        x.fillStyle = TH.a1; x.font = FONT(700, 24); x.fillText(b.sub || 'You lead 🏓', bx + 26, by + 186);
      },
    };
    return (x, w, h, t) => {
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d1538'); gr.addColorStop(0.55, '#0e0e1c'); gr.addColorStop(1, '#2a160a'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = `rgba(${TH.r1},0.10)`; x.beginPath(); x.arc(w * 0.85, h * 0.8, 260, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = FONT(700, 26); x.fillText(o.time || '9:41', 44, 60);
      // prompt bubble
      const ask = o.ask || '', ad = o.askDur || 1.6, n = Math.floor(clamp(t / ad) * ask.length);
      const pa = 1 - clamp((t - ad - 1.2) / 0.5);
      if (ask && pa > 0) {
        x.globalAlpha = pa; x.font = FONT(600, 27);
        x.fillStyle = 'rgba(255,255,255,0.12)'; rr(x, 30, 90, w - 60, 112, 30); x.fill();
        x.fillStyle = TH.a1; x.beginPath(); x.arc(78, 146, 22, 0, 7); x.fill(); x.fillStyle = '#0a0a14'; x.font = FONT(900, 24); x.textAlign = 'center'; x.fillText('✦', 78, 155); x.textAlign = 'left';
        x.fillStyle = '#fff'; x.font = FONT(600, 26);
        const s = ask.slice(0, n), mid = s.length > 30 ? s.lastIndexOf(' ', 30) : -1;
        if (mid > 0) { x.fillText(s.slice(0, mid), 116, 138); x.fillText(s.slice(mid + 1), 116, 174); } else x.fillText(s, 116, 156);
        x.globalAlpha = 1;
      }
      const ws = o.widgets || [{ kind: 'meeting', at: 1.8 }, { kind: 'countdown', at: 3.0 }, { kind: 'score', at: 3.8 }];
      const slots = [[30, 230, w - 60, 270], [30, 524, (w - 76) / 2, 260], [46 + (w - 76) / 2, 524, (w - 76) / 2, 260]];
      ws.forEach((b, i) => { const s = slots[i]; if (!s) return; build(x, (t - (b.at ?? 1.8 + i)) / 0.9, ...s, (bx, by, bw, bh) => W[b.kind || 'meeting'](x, b, bx, by, bw, bh)); });
      // generic app icons + dock
      for (let i = 0; i < 8; i++) { const cx = 54 + (i % 4) * 116, cy = 820 + Math.floor(i / 4) * 120; x.fillStyle = icons[i]; rr(x, cx, cy, 84, 84, 22); x.fill(); x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(cx + 42, cy + 42, 18, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,0.10)'; rr(x, 24, h - 140, w - 48, 112, 40); x.fill();
      for (let i = 0; i < 4; i++) { x.fillStyle = icons[7 - i]; rr(x, 56 + i * 116, h - 126, 84, 84, 22); x.fill(); }
    };
  },
  // voice: generic AI voice-mode screen (no real app UI or logos): glowing orb with live bars, language pill, transcript bubbles.
  // o: {title, lang, lines:[{me, text, at}], speak:[[t0,t1],...] (AI talking → orb pulses), status:{listen,speak}}
  voice(o) {
    const wrap = (x, s, maxW) => { const out = []; let line = ''; for (const wd of s.split(' ')) { const tt = line ? line + ' ' + wd : wd; if (x.measureText(tt).width > maxW && line) { out.push(line); line = wd; } else line = tt; } if (line) out.push(line); return out; };
    return (x, w, h, t) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d1233'); gr.addColorStop(0.55, '#100c1e'); gr.addColorStop(1, '#0a0a14'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.font = FONT(800, 38); x.fillText(o.title || 'Voice mode', 40, 110);
      if (o.lang) { x.font = FONT(800, 34); const lw = x.measureText(o.lang).width + 56; x.fillStyle = TH.a1; rr(x, w - 40 - lw, 64, lw, 64, 32); x.fill(); x.fillStyle = '#0a0a14'; x.fillText(o.lang, w - 40 - lw + 28, 108); }
      const talking = (o.speak || []).some(([a, b]) => t >= a && t <= b), amp = talking ? 1 : 0.3;
      const cx = w / 2, cy = 330, R0 = 105 + Math.sin(t * 3) * 6 * amp;
      const rg = x.createRadialGradient(cx, cy, 10, cx, cy, R0 * 1.9); rg.addColorStop(0, `rgba(${TH.r2},0.95)`); rg.addColorStop(0.35, `rgba(${TH.r1},0.85)`); rg.addColorStop(0.62, `rgba(${TH.r1},0.18)`); rg.addColorStop(1, `rgba(${TH.r1},0)`);
      x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, R0 * 1.9, 0, 7); x.fill();
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * Math.PI * 2, L = 14 + amp * 70 * Math.abs(Math.sin(t * 9 + i * 0.7) * Math.sin(t * 5.3 + i * 1.3));
        x.strokeStyle = i % 2 ? `rgba(${TH.r2},0.9)` : `rgba(${TH.r1},0.9)`; x.lineWidth = 7; x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx + Math.cos(a) * (R0 + 34), cy + Math.sin(a) * (R0 + 34)); x.lineTo(cx + Math.cos(a) * (R0 + 34 + L), cy + Math.sin(a) * (R0 + 34 + L)); x.stroke();
      }
      x.fillStyle = '#c8c8d8'; x.font = FONT(600, 28); x.textAlign = 'center'; x.fillText(talking ? (o.status?.speak || 'Speaking…') : (o.status?.listen || 'Listening…'), cx, 540); x.textAlign = 'left';
      let y = 590;
      for (const m of o.lines || []) {
        if (t < (m.at ?? 0)) break; x.font = FONT(700, 34);
        const a = clamp((t - m.at) / 0.3), lines = wrap(x, m.text, w * 0.66), bw = Math.max(...lines.map((l) => x.measureText(l).width)) + 56, bh = lines.length * 46 + 36;
        const bx = m.me ? w - 30 - bw : 30;
        x.globalAlpha = a; x.save(); x.translate(0, (1 - easeOut(a)) * 30);
        x.fillStyle = m.me ? TH.a1 : 'rgba(255,255,255,0.12)'; rr(x, bx, y, bw, bh, 30); x.fill();
        x.fillStyle = m.me ? '#0a0a14' : '#fff'; lines.forEach((l, k) => x.fillText(l, bx + 28, y + 54 + k * 46));
        x.restore(); x.globalAlpha = 1; y += bh + 22;
      }
      // mic button
      const mb = 1 + (talking ? 0 : Math.sin(t * 4) * 0.05);
      x.fillStyle = `rgba(${TH.r1},0.25)`; x.beginPath(); x.arc(cx, h - 120, 70 * mb, 0, 7); x.fill();
      x.fillStyle = TH.a1; x.beginPath(); x.arc(cx, h - 120, 52, 0, 7); x.fill();
      x.fillStyle = '#0a0a14'; rr(x, cx - 12, h - 152, 24, 44, 12); x.fill(); x.strokeStyle = '#0a0a14'; x.lineWidth = 5; x.beginPath(); x.arc(cx, h - 122, 20, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); x.beginPath(); x.moveTo(cx, h - 102); x.lineTo(cx, h - 92); x.stroke();
    };
  },
  // translate: one shared phone, two people. Top half is upside-down for the person opposite.
  // o: {langs:['English','தமிழ்'], turns:[{side:'me'|'them', said, heard, at}]}
  translate(o) {
    return (x, w, h, t) => {
      x.fillStyle = '#0d0d18'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#16162a'; x.fillRect(0, h / 2, w, h / 2);
      const pill = (txt, y) => { x.font = FONT(800, 28); const lw = x.measureText(txt).width + 48; x.fillStyle = 'rgba(255,255,255,0.12)'; rr(x, (w - lw) / 2, y, lw, 54, 27); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(txt, w / 2, y + 37); x.textAlign = 'left'; };
      // middle bar
      x.fillStyle = TH.a1; rr(x, 40, h / 2 - 40, w - 80, 80, 40); x.fill();
      x.fillStyle = '#0a0a14'; x.font = FONT(800, 30); x.textAlign = 'center'; x.fillText('⇅  ' + (o.title || 'Live translation'), w / 2, h / 2 + 11); x.textAlign = 'left';
      const half = (top, cb) => { x.save(); if (top && o.flipTop) { x.translate(w, h / 2); x.rotate(Math.PI); } else x.translate(0, top ? 0 : h / 2); cb(); x.restore(); }; // flipTop: top half upside-down for the person opposite
      const bubble = (txt, y, mine, a, sub) => {
        x.font = FONT(800, 40); const bw = Math.min(w - 80, x.measureText(txt).width + 64), bh = sub ? 128 : 92;
        x.globalAlpha = a; x.fillStyle = mine ? TH.a1 : 'rgba(255,255,255,0.14)'; rr(x, (w - bw) / 2, y, bw, bh, 28); x.fill();
        x.fillStyle = mine ? '#0a0a14' : '#fff'; x.textAlign = 'center'; x.fillText(txt, w / 2, y + 60);
        if (sub) { x.font = FONT(600, 22); x.fillStyle = mine ? 'rgba(10,10,20,0.7)' : '#9a9ab0'; x.fillText(sub, w / 2, y + 102); }
        x.textAlign = 'left'; x.globalAlpha = 1;
      };
      half(true, () => pill(o.langs?.[1] || '', 70));
      half(false, () => pill(o.langs?.[0] || '', 70));
      (o.turns || []).forEach((tn, i) => {
        const a1 = clamp((t - tn.at) / 0.3), a2 = clamp((t - tn.at - 1.0) / 0.3); if (a1 <= 0) return;
        const y = 170 + Math.floor(i / 1) * 0; // one turn per half
        const meSide = tn.side === 'me';
        half(!meSide, () => bubble(tn.said, 160 + (i > 1 ? 150 : 0), true, a1, 'you said'));
        if (a2 > 0) half(meSide, () => bubble(tn.heard, 160 + (i > 1 ? 150 : 0), false, a2, '🔊 translated'));
      });
    };
  },
  // generic sign-in page asking for a one-time code; an AI assistant finds it in email, waits for the user's OK, fills it.
  // o: {top, title, sub, code:'482916', findAt, okAt, fillAt, doneAt, find:'Code found in your email', done:'Signed in'}
  otp(o) {
    return (x, w, h, t) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#15152a'); gr.addColorStop(1, '#0a0a14'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9a9ab0'; x.font = FONT(600, 26); x.fillText(o.top || 'Sign in', 40, 100);
      x.fillStyle = '#fff'; x.font = FONT(800, 44); x.fillText(o.title || 'Enter the code', 40, 175);
      x.fillStyle = '#9a9ab0'; x.font = FONT(500, 25); x.fillText(o.sub || 'We sent a 6-digit code to your email', 40, 222);
      const code = o.code || '482916', fillAt = o.fillAt ?? 2.2, bw = 66, gap = (w - 80 - bw * 6) / 5;
      for (let i = 0; i < 6; i++) {
        const bx = 40 + i * (bw + gap), by = 270, on = t > fillAt + i * 0.13;
        x.fillStyle = on ? `rgba(${TH.r1},0.18)` : 'rgba(255,255,255,0.07)'; rr(x, bx, by, bw, 92, 16); x.fill();
        x.strokeStyle = on ? TH.a1 : 'rgba(255,255,255,0.25)'; x.lineWidth = 3; rr(x, bx, by, bw, 92, 16); x.stroke();
        if (on) { x.fillStyle = '#fff'; x.font = FONT(800, 50); x.textAlign = 'center'; x.fillText(code[i], bx + bw / 2, by + 64); x.textAlign = 'left'; }
      }
      // assistant card
      const a = clamp((t - (o.findAt ?? 0.6)) / 0.4);
      if (a > 0) {
        const y = 420 + (1 - easeOut(a)) * 30; x.globalAlpha = a;
        x.fillStyle = 'rgba(255,255,255,0.08)'; rr(x, 30, y, w - 60, 250, 28); x.fill();
        x.strokeStyle = `rgba(${TH.r2},0.7)`; x.lineWidth = 3; rr(x, 30, y, w - 60, 250, 28); x.stroke();
        x.font = FONT(400, 46); x.fillStyle = '#fff'; x.fillText('✉️', 54, y + 72);
        x.font = FONT(700, 29); x.fillText(o.find || 'Code found in your email', 125, y + 58);
        x.fillStyle = '#9a9ab0'; x.font = FONT(500, 23); x.fillText(o.findSub || 'AI assistant · browser task', 125, y + 96);
        const ok = t > (o.okAt ?? 1.6);
        x.fillStyle = ok ? TH.a1 : 'rgba(255,255,255,0.12)'; rr(x, 54, y + 140, w - 108, 76, 38); x.fill();
        x.fillStyle = ok ? '#0a0a14' : '#fff'; x.font = FONT(800, 30); x.textAlign = 'center';
        x.fillText(ok ? 'Approved ✓' : 'Allow it to fill the code?', w / 2, y + 189); x.textAlign = 'left';
        x.globalAlpha = 1;
      }
      const d = clamp((t - (o.doneAt ?? 3.2)) / 0.4);
      if (d > 0) {
        x.globalAlpha = d; const y = 720;
        x.fillStyle = `rgba(${TH.r1},0.16)`; rr(x, 30, y, w - 60, 130, 28); x.fill();
        x.fillStyle = TH.a1; x.beginPath(); x.arc(100, y + 65, 30, 0, 7); x.fill();
        x.strokeStyle = '#0a0a14'; x.lineWidth = 8; x.beginPath(); x.moveTo(86, y + 65); x.lineTo(97, y + 77); x.lineTo(116, y + 52); x.stroke();
        x.fillStyle = '#fff'; x.font = FONT(800, 34); x.fillText(o.done || 'Signed in', 155, y + 78);
        x.globalAlpha = 1;
      }
    };
  },
  update(o) {
    return (x, w, h, t) => {
      x.fillStyle = '#0e0e18'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9a9ab0'; x.font = FONT(600, 26); x.fillText(o.top || 'Software update', 40, 110);
      const p = clamp(t / 2.2);
      x.fillStyle = '#fff'; x.font = FONT(900, 92); x.fillText(o.version || '', 40, 230);
      x.fillStyle = 'rgba(255,255,255,0.12)'; rr(x, 40, 270, w - 80, 16, 8); x.fill();
      x.fillStyle = TH.a1; rr(x, 40, 270, (w - 80) * easeOut(p), 16, 8); x.fill();
      x.fillStyle = '#9a9ab0'; x.font = FONT(600, 24); x.fillText(o.status != null ? o.status : (p < 1 ? 'Installing…' : 'Up to date'), 40, 330); // o.status overrides the install text
      (o.items || []).forEach((it, i) => {
        const a = clamp((t - 1.6 - i * 0.7) / 0.4); if (a <= 0) return;
        const y = 400 + i * 150; x.globalAlpha = a;
        x.fillStyle = 'rgba(255,255,255,0.08)'; rr(x, 30, y, w - 60, 124, 26); x.fill();
        x.font = FONT(400, 46); x.fillStyle = '#fff'; x.fillText(it[0], 54, y + 78);
        x.font = FONT(700, 29); x.fillText(it[1], 130, y + 58); x.fillStyle = '#9a9ab0'; x.font = FONT(500, 23); x.fillText(it[2] || '', 130, y + 96);
        x.globalAlpha = 1;
      });
    };
  },
};

// ---------- story props (22 Dec 2026) ----------
// AI shown as a glowing orb with orbiting rings (no logo, no robot face)
function makeOrb(r = 0.4) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), glow(SAF, 2.2)); g.add(core);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false })));
  const rings = [0, 1].map((k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r * 1.8 + k * 0.18, 0.012, 8, 120), glow(k ? YEL : SAF, 2)); g.add(m); return m; });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF).multiplyScalar(0.8), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(r * 6); g.add(halo);
  g.userData.tick = (t) => { rings[0].rotation.set(1.2 + Math.sin(t) * 0.2, t * 0.9, 0); rings[1].rotation.set(0.4, -t * 0.7, t * 0.5); core.scale.setScalar(1 + Math.sin(t * 5) * 0.04); };
  return g;
}
function makeKey() {
  const g = new THREE.Group(), gold = glossy(YEL, { metal: 1, rough: 0.18 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 16, 40), gold); bow.position.x = -0.42; g.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 16), gold); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.13; g.add(shaft);
  for (const [x, h] of [[0.36, 0.2], [0.22, 0.14]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.06), gold); t.position.set(x, -h / 2, 0); g.add(t); }
  return g;
}
function makeEnvelope() {
  const g = new THREE.Group(), paper = new THREE.MeshStandardMaterial({ color: 0xf0f0f6, roughness: 0.55 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.04), paper));
  const tri = new THREE.Shape(); tri.moveTo(-0.45, 0); tri.lineTo(0.45, 0); tri.lineTo(0, -0.34); tri.lineTo(-0.45, 0);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.3, 0.025); g.add(hinge);
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: 0xdcdce6, roughness: 0.6, side: THREE.DoubleSide })); hinge.add(flap);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), glow(SAF, 1.4)); seal.position.set(0, -0.3, 0.002); hinge.add(seal);
  g.userData.flap = hinge; return g;
}

// ---------- AirDrop props (27 Dec 2026) ----------
// small generic laptop (no logo); screen glows and pulses. userData.tick(t)
function makeMiniLaptop() {
  const g = new THREE.Group(), alu = glossy(0x8e8e9c, { metal: 0.95, rough: 0.3 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.07, 1.1, 3, 0.03), alu); base.position.y = 0.035; g.add(base);
  const lid = new THREE.Group(); lid.position.set(0, 0.07, -0.53); lid.rotation.x = -0.28; g.add(lid);
  const lb = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.05, 0.05, 3, 0.03), alu); lb.position.y = 0.52; lid.add(lb);
  const scrM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3344).multiplyScalar(0.6), toneMapped: false });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.93), scrM); scr.position.set(0, 0.52, 0.027); lid.add(scr);
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3 + (i * 37 % 50) / 100, 0.04), new THREE.MeshBasicMaterial({ color: 0xffd0d0, toneMapped: false, transparent: true, opacity: 0.6 })); l.position.set(-0.45 + (0.3 + (i * 37 % 50) / 100) / 2, 0.82 - i * 0.12, 0.028); lid.add(l); }
  g.userData.tick = (t) => { scrM.color.set(0xff3344).multiplyScalar(0.45 + 0.15 * Math.sin(t * 5)); };
  return g;
}
// generic phone standing up with a padlock above it; userData.set(broken 0..1, t) turns the screen red and springs the shackle
function makeLockPhone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.95, 1.95, 0.11, 5, 0.13), glossy(0x1d1d28, { metal: 0.85, rough: 0.25 })));
  const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x1a2a60), toneMapped: false }); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.83), sm); s.position.z = 0.058; g.add(s);
  const lock = new THREE.Group(); lock.position.set(0, 1.35, 0.1); g.add(lock);
  const gold = glossy(YEL, { metal: 1, rough: 0.2 });
  lock.add(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.16, 3, 0.05), gold));
  const sh = new THREE.Group(); sh.position.set(0.12, 0.17, 0); lock.add(sh);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 10, 32, Math.PI), glossy(0xd8d8e8, { metal: 1, rough: 0.15 })); arc.position.set(-0.12, 0.04, 0); sh.add(arc);
  for (const dx of [-0.24, 0]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 10), glossy(0xd8d8e8, { metal: 1 })); leg.position.set(dx, 0.0, 0); sh.add(leg); }
  g.userData.set = (b, t) => { sm.color.set(0x1a2a60).lerp(new THREE.Color(0xff2233), b).multiplyScalar(b > 0 ? 0.8 + 0.35 * Math.sin(t * 8) * b : 1); sh.position.y = 0.17 + easeOut(b) * 0.16; sh.rotation.y = easeOut(b) * 1.2; lock.rotation.z = Math.sin(t * 18) * 0.06 * b * (1 - clamp((b - 0.9) * 10)); };
  return g;
}
// folding Christmas card: red cover with a gold star; open(a, t) swings the cover and lights a red warning glow inside
function makeXmasCard() {
  const g = new THREE.Group();
  const coverTex = canvasTex(256, 352, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d8263a'); gr.addColorStop(1, '#8a0f22'); x.fillStyle = gr; rr(x, 0, 0, w, h, 18); x.fill();
    x.strokeStyle = '#ffd36b'; x.lineWidth = 8; rr(x, 12, 12, w - 24, h - 24, 12); x.stroke();
    x.fillStyle = '#ffd36b'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 62, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(w / 2 + Math.cos(a) * r, 120 + Math.sin(a) * r); } x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.font = FONT(900, 34); x.textAlign = 'center'; x.fillText('Merry', w / 2, 235); x.fillText('Christmas', w / 2, 278);
    x.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc((i * 71) % w, (i * 113) % h, 3, 0, 7); x.fill(); } });
  const insideTex = canvasTex(256, 352, (x, w, h) => { x.fillStyle = '#14060a'; rr(x, 0, 0, w, h, 18); x.fill(); x.strokeStyle = '#ff3344'; x.lineWidth = 8; rr(x, 12, 12, w - 24, h - 24, 12); x.stroke();
    x.fillStyle = '#ff4455'; x.font = FONT(900, 120); x.textAlign = 'center'; x.fillText('⚠', w / 2, 190); x.fillStyle = '#ffd0d0'; x.font = FONT(800, 30); x.fillText('hidden code', w / 2, 260); x.fillText('inside', w / 2, 298); });
  const W = 0.62, H = 0.85;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: insideTex, side: THREE.DoubleSide, toneMapped: false })); back.position.x = W / 2; g.add(back);
  const hinge = new THREE.Group(); g.add(hinge);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: coverTex, side: THREE.FrontSide, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) })); cover.position.set(W / 2, 0, 0.004); hinge.add(cover);
  const coverBack = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8a0f22), side: THREE.FrontSide, toneMapped: false })); coverBack.rotation.y = Math.PI; coverBack.position.set(W / 2, 0, 0.002); hinge.add(coverBack);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(0xff3344), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(1.6); halo.position.set(W / 2, 0, -0.05); g.add(halo);
  g.children.forEach((c) => (c.position.x -= W / 2)); hinge.position.x = -W / 2;
  g.userData.open = (a, t) => { hinge.rotation.y = -a * 2.6; halo.material.opacity = a * (0.55 + 0.15 * Math.sin(t * 7)); };
  return g;
}
// sparkle trail that follows a moving point. tick(t, pos|null)
function sparkTrail(scene, N) {
  const pts = new Float32Array(N * 3).fill(-99), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color(YEL).multiplyScalar(1.6), size: 0.07, map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  scene.add(new THREE.Points(g, m)); const hist = [];
  return { tick(t, pos) { if (pos) hist.unshift([pos.x, pos.y, pos.z, t]); while (hist.length > N) hist.pop(); for (let i = 0; i < N; i++) { const h = hist[i]; if (!h || t - h[3] > 0.6) { pts.set([0, -99, 0], i * 3); continue; } const j = (i * 37 % 11) / 11 - 0.5; pts.set([h[0] + j * 0.12, h[1] - (t - h[3]) * 0.4 + j * 0.08, h[2]], i * 3); } g.attributes.position.needsUpdate = true; m.opacity = 0.9; } };
}

// ---------- TV / set-top box / router props (22 Dec 2026, Airtel virtual-IPTV reel). Generic, no logos. ----------
// Smart-TV home screen: "LIVE" row of channel tiles + an apps row; a focus ring hops across the tiles.
function tvScreen(o = {}) {
  const live = o.live || ['News', 'Sports', 'Movies', 'Music', 'Kids', 'Cricket'], apps = o.apps || ['Series', 'Films', 'Shows', 'Docs', 'Anime', 'Comedy'];
  const hues = [[255, 94, 91], [59, 130, 246], [182, 244, 0], [255, 138, 31], [168, 85, 247], [34, 211, 238]];
  return (x, w, h, t) => {
    const on = clamp((t - (o.onAt ?? 0)) / 0.5);
    x.fillStyle = '#05060c'; x.fillRect(0, 0, w, h); if (on <= 0) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(0, 0, w, h * 0.5); return; }
    x.globalAlpha = on;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#101a3a'); g.addColorStop(1, '#0a0a14'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ff3b3b'; rr(x, 40, 34, 120, 46, 23); x.fill(); x.fillStyle = '#fff'; x.font = FONT(900, 28); x.textBaseline = 'middle'; x.fillText('● LIVE', 56, 58);
    x.fillStyle = '#ffffff'; x.font = FONT(800, 40); x.fillText(o.title || 'Live TV', 184, 58);
    x.fillStyle = '#9a9ab0'; x.font = FONT(700, 26); x.fillText(o.right || '700+ channels', w - 250, 58);
    const tw = (w - 80 - 5 * 18) / 6, th = 150, focus = Math.floor(t * 1.6) % 12;
    const row = (items, y0, k0, sub) => items.forEach((name, i) => {
      const xx = 40 + i * (tw + 18), slide = easeOut((t - (o.onAt ?? 0) - 0.15 - (k0 + i) * 0.06) / 0.4), yy = y0 + (1 - slide) * 40, [r, gg, b] = hues[(i + k0) % 6];
      x.globalAlpha = on * slide;
      const gr = x.createLinearGradient(xx, yy, xx + tw, yy + th); gr.addColorStop(0, `rgba(${r},${gg},${b},0.95)`); gr.addColorStop(1, `rgba(${r * 0.35 | 0},${gg * 0.35 | 0},${b * 0.35 | 0},0.95)`);
      x.fillStyle = gr; rr(x, xx, yy, tw, th, 18); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(xx + tw - 34, yy + 38, 20, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = FONT(800, 28); x.fillText(name, xx + 16, yy + th - 30);
      if (k0 + i === focus) { x.strokeStyle = '#ffffff'; x.lineWidth = 6; rr(x, xx - 4, yy - 4, tw + 8, th + 8, 22); x.stroke(); }
    });
    row(live, 110, 0); x.globalAlpha = on; x.fillStyle = '#ffffff'; x.font = FONT(800, 34); x.fillText(o.appsTitle || 'Apps', 40, 312); row(apps, 342, 6);
    x.globalAlpha = 1;
  };
}
function makeTV(o = {}) {
  const g = new THREE.Group(), W = o.w || 2.3, H = W * 0.5625;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, H + 0.08, 0.07, 4, 0.03), glossy(0x15151e, { metal: 0.8, rough: 0.3 })); g.add(body);
  const tex = canvasTex(1024, 576, (x, w, h) => tvScreen(o)(x, w, h, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) })); scr.position.z = 0.037; g.add(scr);
  const glowP = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, H * 1.6), new THREE.MeshBasicMaterial({ map: softDot(), color: new THREE.Color(BLUE).multiplyScalar(0.5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glowP.position.z = -0.2; g.add(glowP);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.05), glossy(0x22222c)); neck.position.set(0, -H / 2 - 0.15, -0.02); g.add(neck);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.04, 0.32, 3, 0.015), glossy(0x22222c)); foot.position.set(0, -H / 2 - 0.3, 0); g.add(foot);
  const draw = tvScreen(o);
  g.userData.H = H; g.userData.W = W;
  g.userData.redraw = (t) => { const { x, c } = tex.userData; draw(x, c.width, c.height, t); tex.needsUpdate = true; glowP.material.opacity = 0.55 * clamp((t - (o.onAt ?? 0)) / 0.5); };
  return g;
}
function makeSTB() { // generic set-top box with LED dots
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.17, 0.62, 3, 0.04), glossy(0x101016, { metal: 0.5, rough: 0.35 })));
  const led = [0x22ff88, 0xff3b3b].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), glow(c, 2)); m.position.set(0.3 + i * 0.06, 0.0, 0.315); g.add(m); return m; });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.07), glow(0x22ff88, 0.7)); disp.position.set(-0.2, 0, 0.312); g.add(disp);
  return g;
}
function makeRouter() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.16, 0.55, 4, 0.06), glossy(0xe8e8f0, { metal: 0.2, rough: 0.3 })));
  [-0.32, 0, 0.32].forEach((x, i) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.62, 12), glossy(0xe8e8f0, { metal: 0.2, rough: 0.3 })); a.position.set(x, 0.38, -0.22); a.rotation.z = (i - 1) * 0.25; g.add(a); });
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), glow(SAF, 2)); l.position.set(-0.24 + i * 0.16, 0.0, 0.28); g.add(l); }
  g.userData.tick = () => {}; return g;
}
// dissolve helper: points spread over an object's bounding box that drift up and fade (for "it disappears" moments)
function dissolver(obj, color, n = 500, seed = 3) {
  const box = new THREE.Box3().setFromObject(obj), sz = box.getSize(new THREE.Vector3()), r = rng(seed);
  const base = Array.from({ length: n }, () => [box.min.x + r() * sz.x, box.min.y + r() * sz.y, box.min.z + r() * sz.z, (r() - 0.5) * 1.2, 0.6 + r() * 1.6, (r() - 0.5) * 1.2]);
  const pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), size: 0.035, map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.userData.set = (k) => { // k: 0 = not started, 1 = fully gone
    pts.visible = k > 0 && k < 1; const e = easeOut(k);
    for (let i = 0; i < n; i++) { const b = base[i]; pos.set([b[0] + b[3] * e, b[1] + b[4] * e, b[2] + b[5] * e], i * 3); }
    g.attributes.position.needsUpdate = true; pts.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.3)) * 0.95;
  };
  return pts;
}

// ---------- scene types ----------
// ---------- offline translator props (2 Jan 2027). Generic, no logos. ----------
// landscape 8-inch-style slab on a kickstand; the screen shows two waveforms and a swap arrow (no text). userData.tick(t)
function makeTranslator() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.3, 0.12, 6, 0.1), glossy(0xe9e6ef, { metal: 0.3, rough: 0.3 })); g.add(body);
  const tex = canvasTex(760, 500, () => {}); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.13), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.062; g.add(scr);
  const stand = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.9, 0.05, 3, 0.03), glossy(0xbcb8c6, { metal: 0.6 })); stand.position.set(0, -0.35, -0.3); stand.rotation.x = -0.55; g.add(stand);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), glow(SAF, 1.5)); mic.position.set(0, 0.6, 0.065); g.add(mic);
  g.rotation.x = -0.12;
  const draw = (t) => { const { x, c } = tex.userData, w = c.width, h = c.height;
    x.fillStyle = '#0c0a14'; x.fillRect(0, 0, w, h);
    [[h * 0.3, TH.a1, 0], [h * 0.72, TH.a2, 2]].forEach(([cy, col, ph]) => { x.strokeStyle = col; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath();
      for (let k = 0; k < 34; k++) { const xx = 70 + k * 18.5, amp = (0.25 + 0.75 * Math.abs(Math.sin(k * 0.7 + t * 5 + ph))) * 70 * (0.6 + 0.4 * Math.sin(t * 2 + k)); x.moveTo(xx, cy - amp / 2); x.lineTo(xx, cy + amp / 2); } x.stroke(); });
    x.fillStyle = '#ffffff'; x.font = FONT(900, 70); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⇅', w - 60, h / 2); tex.needsUpdate = true; };
  g.userData.tick = (t) => draw(t); draw(0);
  return g;
}
// speech bubble sprite with a tail; base scale in userData.baseScale
function speechBubble(text, col) {
  const meas = document.createElement('canvas').getContext('2d'); meas.font = FONT(800, 70);
  const w = Math.ceil(meas.measureText(text).width + 90), h = 170;
  const tex = canvasTex(w, h, (x) => { x.fillStyle = 'rgba(250,248,252,0.96)'; rr(x, 4, 4, w - 8, h - 50, 40); x.fill(); x.beginPath(); x.moveTo(50, h - 50); x.lineTo(40, h - 6); x.lineTo(95, h - 50); x.fill();
    x.lineWidth = 6; x.strokeStyle = col; rr(x, 4, 4, w - 8, h - 50, 40); x.stroke(); x.fillStyle = '#1a0f16'; x.font = FONT(800, 70); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, (h - 50) / 2 + 4); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }));
  s.scale.set(w * 0.0022, h * 0.0022, 1); s.userData.baseScale = s.scale.clone(); s.renderOrder = 10; return s;
}
function makeWifi() { const g = new THREE.Group(), m = glossy(0xf2f0f6, { metal: 0.2, rough: 0.3 });
  [0.18, 0.34, 0.5].forEach((r) => { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 10, 40, Math.PI / 2), m); a.rotation.z = Math.PI / 4; a.position.y = -0.25; g.add(a); });
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), m); d.position.y = -0.25; g.add(d); return g; }
function makeSim() { const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-0.28, -0.38); s.lineTo(0.28, -0.38); s.lineTo(0.28, 0.24); s.lineTo(0.14, 0.38); s.lineTo(-0.28, 0.38); s.lineTo(-0.28, -0.38);
  const card = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), glossy(0xf2f0f6, { metal: 0.2, rough: 0.35 })); g.add(card);
  const chip = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.24, 0.03, 2, 0.03), glossy(0xd4a648, { metal: 1, rough: 0.2 })); chip.position.set(0, -0.05, 0.05); g.add(chip); return g; }
function makeBluetooth() { const g = new THREE.Group(), m = glossy(0xf2f0f6, { metal: 0.2, rough: 0.3 });
  const P = [[-0.2, 0.2], [0.2, -0.18], [0, -0.38], [0, 0.38], [0.2, 0.18], [-0.2, -0.2]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], len = a.distanceTo(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 12), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(c);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), m); j.position.copy(b); g.add(j); } return g; }
function makeCloud() { const g = new THREE.Group(), m = glossy(0xf2f0f6, { metal: 0.1, rough: 0.5 });
  [[-0.22, 0, 0.2], [0.02, 0.1, 0.26], [0.25, -0.01, 0.19], [0, -0.08, 0.2]].forEach(([x, y, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); s.position.set(x, y, 0); s.scale.z = 0.6; g.add(s); }); return g; }

const BUILDERS = {
  // product: phone turntable with dolly-in
  phone(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(36);
    const draw = SCREENS[o.screen?.type || 'agent'](o.screen || {});
    const phone = makePhone(draw); phone.position.y = 1.75; scene.add(phone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.012, 8, 128), glow(SAF, 4)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    const ring2 = ring.clone(); ring2.scale.setScalar(1.35); ring2.material = glow(YEL, 1.5); scene.add(ring2);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1 }); scene.add(s); return s; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); phone.userData.redraw(lt);
        const p = lt / dur;
        phone.rotation.y = lerp(o.spinFrom ?? -0.65, o.spinTo ?? 0.35, ease(p)) + Math.sin(lt * 0.9) * 0.04;
        phone.position.y = 1.75 + Math.sin(lt * 1.3) * 0.05;
        const ang = lerp(0.45, -0.2, p), r = lerp(o.r0 ?? 8.4, o.r1 ?? 7.0, ease(p));
        camera.position.set(Math.sin(ang) * r, lerp(2.9, 2.3, p), Math.cos(ang) * r); camera.lookAt(0, 2.1, 0);
        ring.scale.setScalar(1 + Math.sin(lt * 2) * 0.03); ring2.material.color.setScalar(1).multiplyScalar(0); ring2.material.color.set(YEL).multiplyScalar(1 + Math.sin(lt * 3) * 0.6);
        tags.forEach((s, i) => { const a = easeOut((lt - (o.tagAt?.[i] ?? 1 + i)) / 0.5); s.visible = a > 0; const side = i % 2 ? 1 : -1; s.position.set(side * 0.62, (o.tagY ?? 2.75) - i * 0.55, 0.9); /* tagY moves tags off the screen title */ s.material.opacity = a; s.scale.copy(s.userData.baseScale).multiplyScalar(0.6 + 0.4 * a); });
      },
    };
  },

  // laptop: generic laptop (no logos); screen shows an AI agent filling a web form in a background window.
  // opts: {title, fields:[[label,value]], panel, steps:[...], tags:[...], tagAt:[...]}
  laptop(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const L = new THREE.Group(); L.position.y = 0.05; L.scale.setScalar(o.scale ?? 0.72); scene.add(L);
    const alu = glossy(0x9a9aa8, { metal: 0.95, rough: 0.28 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.1, 2.0, 4, 0.04), alu); base.position.y = 0.05; L.add(base);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshStandardMaterial({ color: 0x15151d, roughness: 0.5 })); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0.101, -0.25); L.add(deck);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { const k = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.02, 0.18, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x24242e, roughness: 0.6 })); k.position.set(-1.16 + c * 0.211, 0.11, -0.62 + r * 0.22); L.add(k); }
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), new THREE.MeshStandardMaterial({ color: 0x7c7c88, roughness: 0.35, metalness: 0.6 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.102, 0.62); L.add(pad);
    const lid = new THREE.Group(); lid.position.set(0, 0.1, -0.98); L.add(lid);
    const lidBody = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.95, 0.07, 4, 0.04), alu); lidBody.position.y = 0.975; lid.add(lidBody);
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.85), new THREE.MeshBasicMaterial({ color: 0x050508 })); bez.position.set(0, 0.975, 0.036); lid.add(bez);
    const fields = o.fields || [], steps = o.steps || [];
    const tex = canvasTex(1280, 800, () => {});
    const draw = (t) => {
      const { x } = tex.userData, w = 1280, h = 800;
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1c1c38'); g.addColorStop(1, '#2a1a10'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, w, 34);
      // browser window with a form
      x.fillStyle = '#f4f4f8'; rr(x, 50, 70, 760, 680, 18); x.fill();
      x.fillStyle = '#e2e2ea'; rr(x, 50, 70, 760, 56, 18); x.fill(); x.fillRect(50, 100, 760, 26);
      for (let k = 0; k < 3; k++) { x.fillStyle = ['#ff5f57', '#febc2e', '#28c840'][k]; x.beginPath(); x.arc(84 + k * 28, 98, 9, 0, 7); x.fill(); }
      x.fillStyle = '#0a0a14'; x.font = FONT(800, 38); x.fillText(o.title || 'Order form', 90, 190);
      let cur = null;
      fields.forEach((f, i) => {
        const y = 230 + i * 120, start = 0.6 + i * 1.1, n = Math.floor(clamp((t - start) / 0.8) * f[1].length);
        x.fillStyle = '#6a6a80'; x.font = FONT(600, 22); x.fillText(f[0], 90, y + 22);
        x.fillStyle = '#fff'; rr(x, 90, y + 34, 680, 58, 12); x.fill();
        x.strokeStyle = t > start && t < start + 1.0 ? TH.a1 : '#cfcfdc'; x.lineWidth = 3; rr(x, 90, y + 34, 680, 58, 12); x.stroke();
        x.fillStyle = '#0a0a14'; x.font = FONT(600, 28); x.fillText(f[1].slice(0, n), 110, y + 73);
        if (t > start && t < start + 1.0) cur = [110 + x.measureText(f[1].slice(0, n)).width + 6, y + 50];
      });
      if (cur) { x.fillStyle = TH.a1; x.fillRect(cur[0], cur[1], 4, 32); }
      // agent side panel
      x.fillStyle = 'rgba(14,14,26,0.92)'; rr(x, 850, 70, 380, 680, 18); x.fill();
      x.strokeStyle = TH.a1; x.lineWidth = 3; rr(x, 850, 70, 380, 680, 18); x.stroke();
      x.fillStyle = TH.a1; x.beginPath(); x.arc(900, 125, 22, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = FONT(800, 30); x.fillText(o.panel || 'AI agent', 936, 136);
      x.fillStyle = '#9a9ab0'; x.font = FONT(500, 21); x.fillText('Working in the background', 880, 190);
      steps.forEach((s, i) => {
        const at = 0.8 + i * 1.3, a = clamp((t - at) / 0.3); if (a <= 0) return; const done = t > at + 1.1;
        x.globalAlpha = a; const y = 230 + i * 110;
        x.fillStyle = done ? `rgba(${TH.r1},0.18)` : 'rgba(255,255,255,0.07)'; rr(x, 870, y, 340, 86, 16); x.fill();
        x.fillStyle = done ? TH.a1 : '#9a9ab0'; x.beginPath(); x.arc(905, y + 43, 14, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.font = FONT(700, 24); x.fillText(s, 932, y + 52); x.globalAlpha = 1;
      });
      tex.needsUpdate = true;
    };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.74), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) })); scr.position.set(0, 0.975, 0.038); lid.add(scr);
    const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(0.35), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); glowPlane.position.set(0, 0.975, -0.06); lid.add(glowPlane);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.012, 8, 160), glow(SAF, 4)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.0034 }); scene.add(s); return s; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); draw(lt); const p = ease(lt / dur);
        lid.rotation.x = lerp(-1.25, -0.22, easeOut(lt / 1.4));
        L.rotation.y = lerp(o.spinFrom ?? 0.45, o.spinTo ?? -0.15, p);
        const r = lerp(7.6, 6.0, p);
        camera.position.set(Math.sin(0.15) * r, lerp(3.2, 2.2, p), Math.cos(0.15) * r); camera.lookAt(0, 0.85, 0);
        tags.forEach((s, i) => { const a = easeOut((lt - (o.tagAt?.[i] ?? 1.5 + i)) / 0.5); s.visible = a > 0; s.material.opacity = a; s.position.set(0, (o.tagY ?? 2.0) - i * 0.5, 1.2); });
      },
    };
  },

  // signal: waves + particles flowing from a source object to targets with callout labels
  signal(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(50);
    const src = o.srcShape === 'router' ? makeRouter() : o.srcShape === 'orb' ? makeOrb(0.32) : makePhone(SCREENS.agent({ title: o.srcTitle || 'Agent', tasks: [], ask: o.ask || '' })); // srcShape:'orb' = AI orb instead of a phone
    if (!o.srcShape) src.scale.setScalar(0.55); src.position.set(0, 0.9, 0); src.rotation.y = 0.2; scene.add(src);
    const targets = (o.targets || []).map((t, i, arr) => {
      const g = new THREE.Group(); const a = (-0.72 + 1.44 * (i / Math.max(1, arr.length - 1))) + Math.PI;
      const R = 1.65; g.position.set(Math.sin(a) * R, 0.75, Math.cos(a) * R * 0.8 - 0.4);
      g.add(SHAPES[t.shape || 'box']()); scene.add(g);
      const lb = label(t.label, { size: 44, dot: TH.a1, scale: o.labelScale ?? 0.0034 }); lb.position.set(0, 0.95 + (o.stagger ? (arr.length - 1 - i) * o.stagger : 0), 0); scene.add(lb); lb.position.add(g.position); // stagger lifts labels so they don't overlap
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(g.position.x / 2, 2.6, g.position.z / 2), g.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.012, 6), glow(SAF, 1.2)); scene.add(tube);
      const N = 26, pg = new THREE.BufferGeometry(), pp = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
      const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: YEL, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(pts);
      return { g, lb, curve, tube, pg, pp, N, at: t.at ?? 0.8 + i * 1.2 };
    });
    const waves = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.015, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(3), transparent: true, toneMapped: false })); m.rotation.x = Math.PI / 2; m.position.y = 0.05; scene.add(m); return m; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); if (src.userData.redraw) src.userData.redraw(lt + 3); else src.userData.tick(lt);
        const p = lt / dur, ang = lerp(-0.35, 0.35, ease(p));
        camera.position.set(Math.sin(ang) * 6.4, lerp(4.4, 3.2, ease(p)), Math.cos(ang) * 6.4); camera.lookAt(0, 1.25, -0.6);
        waves.forEach((w, i) => { const k = ((lt * 0.6 + i / 3) % 1); w.scale.setScalar(0.4 + k * 3.6); w.material.opacity = (1 - k) * 0.9; });
        targets.forEach((T) => {
          const a = clamp((lt - T.at) / 0.6); T.g.visible = a > 0; T.g.scale.setScalar(easeOut(a)); T.g.rotation.y = lt * 0.5;
          T.tube.visible = a > 0; T.tube.material.color.set(SAF).multiplyScalar(0.6 + a * 1.2);
          for (let j = 0; j < T.N; j++) { const u = ((lt * 0.45 + j / T.N) % 1); const v = T.curve.getPoint(u); const on = a > 0 ? 1 : 0; T.pp[j * 3] = v.x; T.pp[j * 3 + 1] = v.y - (1 - on) * 50; T.pp[j * 3 + 2] = v.z; }
          T.pg.attributes.position.needsUpdate = true;
          T.lb.material.opacity = clamp((lt - T.at - 0.3) / 0.4); T.lb.visible = a > 0;
        });
      },
    };
  },

  // timeline: camera flies down a corridor past lit monoliths
  timeline(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, { ...o.env, fog: 0.07 }), camera = cam(52);
    const items = o.items || [];
    const monos = items.map((it, i) => {
      const g = new THREE.Group(); const side = i % 2 ? 1 : -1; g.position.set(side * 0.95, 0, -i * 5);
      const tex = canvasTex(512, 1024, (x, w, h) => {
        x.fillStyle = '#101020'; x.fillRect(0, 0, w, h);
        x.fillStyle = it.hl ? TH.a1 : '#9a9ab0'; x.font = FONT(900, 70); x.textAlign = 'center'; x.fillText(it.top || '', w / 2, 300);
        x.font = '200px "Noto Color Emoji"'; x.fillText(it.emoji || '', w / 2, 560);
        x.fillStyle = '#fff'; x.font = FONT(900, 64); (it.lines || []).forEach((l, k) => x.fillText(l, w / 2, 720 + k * 80));
      });
      const box = new THREE.Mesh(new RoundedBoxGeometry(1.5, 3.0, 0.35, 4, 0.06), [glossy(0x14141f), glossy(0x14141f), glossy(0x14141f), glossy(0x14141f), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), glossy(0x14141f)]);
      box.position.y = 1.55; box.rotation.y = -side * 0.5; g.add(box);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.04, 0.4), glow(it.hl ? SAF : 0x6a6a90, it.hl ? 5 : 1.5)); edge.position.y = 0.03; edge.rotation.y = box.rotation.y; g.add(edge);
      const top = edge.clone(); top.position.y = 3.07; g.add(top);
      scene.add(g); return g;
    });
    // floor guide lines
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, items.length * 5 + 10), glow(SAF, 2)); l.position.set(s * 0.45, 0.01, -items.length * 2.5 + 2); scene.add(l); }
    const zEnd = -(items.length - 1) * 5 + 5.2;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        const z = lerp(5.5, zEnd, p);
        camera.position.set(Math.sin(lt * 0.5) * 0.25, 1.7 + Math.sin(lt * 0.7) * 0.08, z); camera.lookAt(0, 1.5, z - 6);
        env.rim.position.set(0, 3, z - 4); env.rim2.position.set(0, 2, z - 9);
        monos.forEach((m, i) => { m.children[0].position.y = 1.55 + Math.sin(lt * 1.1 + i) * 0.04; });
      },
    };
  },

  // globe: point Earth, lit markers + arcs, dim "waiting" markers
  globe(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, { floor: false, fog: 0.02, dust: 0, ...o.env }), camera = cam(38);
    const G = new THREE.Group(); G.position.y = 0; scene.add(G);
    const R = 1.6, N = 2600, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7f8cff, size: 0.022, transparent: true, opacity: 0.85 })));
    G.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 48, 32), new THREE.MeshStandardMaterial({ color: 0x0b0b22, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.05 })));
    G.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.002, 24, 16), new THREE.MeshBasicMaterial({ color: 0x3344aa, wireframe: true, transparent: true, opacity: 0.12 })));
    const ll = (lat, lon, r = R) => { const la = lat * Math.PI / 180, lo = -lon * Math.PI / 180; return new THREE.Vector3(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(lo) * r); };
    const marks = [];
    (o.lit || []).forEach((m, i) => {
      const v = ll(m[0], m[1]); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), glow(SAF, 1.6)); dot.position.copy(v); G.add(dot);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.12, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(1.1), transparent: true, side: THREE.DoubleSide, toneMapped: false }));
      ring.position.copy(v.clone().multiplyScalar(1.01)); ring.lookAt(v.clone().multiplyScalar(2)); G.add(ring);
      const lb = label(m[2] || ' ', { size: 40, dot: TH.a1, scale: 0.0027 }); lb.position.copy(ll(m[0], m[1], R + (m[3] ?? 0.38))); if (!m[2]) lb.scale.set(0, 0, 0); G.add(lb); // empty label = dot only (for cities close together)
      marks.push({ dot, ring, lb, at: 0.4 + i * 0.45, kind: 'lit' });
    });
    for (let i = 0; i + 1 < (o.lit || []).length; i++) {
      const a = ll(o.lit[i][0], o.lit[i][1]), b = ll(o.lit[i + 1][0], o.lit[i + 1][1]);
      const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(R * 1.55);
      const c = new THREE.QuadraticBezierCurve3(a, mid, b);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 64, 0.008, 6), glow(SAF, 1.6)); tube.geometry.setDrawRange(0, 0); G.add(tube);
      marks.push({ tube, at: 0.6 + i * 0.45, kind: 'arc' });
    }
    (o.wait || []).forEach((m) => {
      const v = ll(m[0], m[1]); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9a9ab0 })); dot.position.copy(v); G.add(dot);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.125, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide })); ring.position.copy(v.clone().multiplyScalar(1.01)); ring.lookAt(v.clone().multiplyScalar(2)); G.add(ring);
      const lb = label(m[2] || ' ', { size: 40, bg: 'rgba(10,10,20,0.9)', border: 'rgba(255,255,255,0.7)', dot: '#9a9ab0', scale: 0.0027 }); lb.position.copy(ll(m[0], m[1], R + (m[3] ?? 0.38))); if (m[2]) G.add(lb); // m[3] = label lift; empty text = no label
      marks.push({ dot, ring, lb, at: o.waitAt ?? 3.0, kind: 'wait' });
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(R * 1.25, 0.01, 8, 160), glow(SAF, 2)); halo.rotation.x = Math.PI / 2.2; scene.add(halo);
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        G.rotation.y = lerp((o.rotFrom ?? -100) * Math.PI / 180, (o.rotTo ?? 60) * Math.PI / 180, p);
        G.rotation.x = 0.25;
        camera.position.set(0, lerp(1.4, 0.7, p), lerp(o.camFrom ?? 11.5, o.camTo ?? 10.2, p)); camera.lookAt(0, 0.15, 0); // camFrom/camTo: zoom in on a region
        halo.rotation.z = lt * 0.3;
        marks.forEach((m) => {
          const a = clamp((lt - m.at) / 0.5);
          if (m.kind === 'arc') { m.tube.geometry.setDrawRange(0, Math.floor(m.tube.geometry.index.count * a)); return; }
          m.dot.visible = a > 0; m.ring.visible = a > 0; m.lb.visible = a > 0; m.lb.material.opacity = a;
          const k = (lt * 0.9) % 1; m.ring.scale.setScalar(1 + k * (m.kind === 'wait' ? 1.2 : 2)); m.ring.material.opacity = (1 - k) * (m.kind === 'wait' ? 0.8 : 1);
        });
      },
    };
  },

  // chip: glowing processor with traces and pulses, optional floating labels
  chip(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(38);
    const chip = new THREE.Group(); scene.add(chip);
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.22, 2.4, 4, 0.06), glossy(0x16161f, { metal: 0.8 })); base.position.y = 0.6; chip.add(base);
    const die = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.12, 1.3, 4, 0.04), glossy(0x23233a, { metal: 1, rough: 0.12 })); die.position.y = 0.76; chip.add(die);
    const dieTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1a1a30'; x.fillRect(0, 0, w, h); x.strokeStyle = `rgba(${TH.r1},0.8)`; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.strokeRect(30 + i * 8, 30 + i * 8, w - 60 - i * 16, h - 60 - i * 16); } x.fillStyle = TH.a2; x.font = FONT(900, 120); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.dieText || 'AI', w / 2, h / 2); });
    const dieTop = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: dieTex, toneMapped: false, transparent: true, opacity: 0.95 })); dieTop.rotation.x = -Math.PI / 2; dieTop.position.y = 0.825; chip.add(dieTop);
    const r = rng(3), pulses = [];
    for (let i = 0; i < 28; i++) {
      const side = i % 4, off = (Math.floor(i / 4) - 3) * 0.3; const len = 1.4 + r() * 2.2;
      const start = new THREE.Vector3(...[[off, 0.02, 1.25], [off, 0.02, -1.25], [1.25, 0.02, off], [-1.25, 0.02, off]][side]);
      const dir = new THREE.Vector3(...[[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]][side]);
      const end = start.clone().add(dir.clone().multiplyScalar(len));
      const tr = new THREE.Mesh(new THREE.BoxGeometry(side < 2 ? 0.025 : len, 0.01, side < 2 ? len : 0.025), glow(SAF, 0.7)); tr.position.copy(start.clone().add(end).multiplyScalar(0.5)); scene.add(tr);
      const pin = new THREE.Mesh(new THREE.BoxGeometry(side < 2 ? 0.06 : 0.16, 0.05, side < 2 ? 0.16 : 0.06), glossy(0xc9a36a, { metal: 1, rough: 0.2 })); pin.position.copy(start).setY(0.55); chip.add(pin);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glow(YEL, 4)); scene.add(pu); pulses.push({ pu, start, end, ph: r() });
    }
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.0024 }); scene.add(s); return s; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        const ang = lerp(0.9, -0.2, p);
        camera.position.set(Math.sin(ang) * lerp(7.4, 6.2, p), lerp(5.8, 3.3, p), Math.cos(ang) * lerp(7.4, 6.2, p)); camera.lookAt(0, 0.9, 0);
        chip.position.y = Math.sin(lt * 1.2) * 0.04;
        pulses.forEach((q) => { const u = (lt * 0.5 + q.ph) % 1; q.pu.position.lerpVectors(q.start, q.end, u).setY(0.05); q.pu.scale.setScalar(1 - u * 0.6); });
        dieTop.material.opacity = 0.75 + 0.25 * Math.sin(lt * 3);
        tags.forEach((s, i) => { const a = easeOut((lt - (o.tagAt?.[i] ?? 0.8 + i * 0.9)) / 0.5); s.visible = a > 0; s.material.opacity = a; s.position.set(0, 1.75 - i * 0.36, -0.2); });
      },
    };
  },

  // counter: extruded 3D text/number that counts up with glow
  counter(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, { rim: 40, blue: 18, ...o.env }), camera = cam(40);
    const grp = new THREE.Group(); grp.position.y = 1.6; scene.add(grp);
    const mat = numMats();
    let mesh = null, last = '';
    const make = (txt) => { if (txt === last) return; last = txt; if (mesh) { grp.remove(mesh); mesh.geometry.dispose(); }
      const g = new TextGeometry(txt, { font: kit.font, size: o.size || 1.1, depth: 0.35, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.025, bevelSegments: 3 }); g.center(); mesh = new THREE.Mesh(g, mat); grp.add(mesh); };
    const sub = o.sub ? label(o.sub, { size: 50, dot: TH.a1, scale: o.subScale }) : null; /* subScale shrinks long subs */ if (sub) { sub.position.set(0, 0.45, 0.8); scene.add(sub); }
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        const v = o.to != null ? Math.round(lerp(o.from || 0, o.to, easeOut(lt / (o.countDur || 1.6)))) : null;
        make(v != null ? (o.prefix || '') + v.toLocaleString('en-IN') + (o.suffix || '') : o.text);
        grp.rotation.y = Math.sin(lt * 0.6) * 0.25; grp.position.y = 1.6 + Math.sin(lt) * 0.05;
        camera.position.set(lerp(-2, 2, p), lerp(1.4, 2.1, p), lerp(7.5, 6.2, p)); camera.lookAt(0, 1.4, 0);
        if (sub) sub.material.opacity = clamp((lt - 1) / 0.5);
      },
    };
  },

  // langs: a glowing studio mic with sound rings; language chips (native script) slide in one by one in a fanned column in front of it.
  // opts: {chips:[...], chipAt:[...], center:'…' (chip under the mic), centerAt}
  langs(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const mic = new THREE.Group(); mic.position.y = 0.05; scene.add(mic);
    const metal = glossy(0x2a2a38, { metal: 0.9, rough: 0.2 });
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 12, 32), glossy(0x1c1c28, { metal: 0.95, rough: 0.35 })); head.position.y = 2.25; mic.add(head);
    const grille = new THREE.Mesh(new THREE.CapsuleGeometry(0.435, 0.55, 10, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(1.4), wireframe: true, transparent: true, opacity: 0.55, toneMapped: false })); grille.position.y = 2.25; mic.add(grille);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 12, 64), glow(SAF, 3)); band.rotation.x = Math.PI / 2; band.position.y = 2.05; mic.add(band);
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 12, 48, Math.PI), metal); yoke.rotation.z = Math.PI; yoke.position.y = 2.05; mic.add(yoke);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 16), metal); stem.position.y = 0.78; mic.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 48), metal); base.position.y = 0.06; mic.add(base);
    const waves = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(2), transparent: true, toneMapped: false })); m.position.y = 2.25; scene.add(m); return m; });
    const chips = (o.chips || []).map((c, i) => { const sp = label(c, { size: 50, dot: i % 2 ? TH.a2 : TH.a1, scale: o.chipScale ?? 0.0036 }); sp.material.depthTest = false; sp.renderOrder = 20; scene.add(sp); return sp; });
    const center = o.center ? label(o.center, { size: 48, bg: `rgba(${TH.r1},0.95)`, fg: '#0A0A14', border: `rgba(${TH.r2},1)`, scale: 0.0036 }) : null; if (center) { center.position.set(0, o.centerY ?? 3.45, 0.4); scene.add(center); }
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        const ang = lerp(-0.2, 0.2, p), r = lerp(o.r0 ?? 9.6, o.r1 ?? 8.4, p);
        camera.position.set(Math.sin(ang) * r, lerp(3.6, 2.6, p), Math.cos(ang) * r); camera.lookAt(0, 1.9, 0);
        mic.rotation.y = Math.sin(lt * 0.5) * 0.2; band.material.color.set(SAF).multiplyScalar(2.5 + Math.sin(lt * 6) * 1.2);
        waves.forEach((w, i) => { const k = ((lt * 0.55 + i / 4) % 1); w.scale.setScalar(0.6 + k * 2.6); w.material.opacity = (1 - k) * 0.45; w.rotation.set(Math.PI / 2, 0, 0); });
        chips.forEach((sp, i) => { // fanned column in front of the mic, alternating sides, gentle drift
          const at = o.chipAt?.[i] ?? 0.5 + i * 0.9, a = easeOut((lt - at) / 0.45); sp.visible = a > 0;
          const side = i % 2 ? 1 : -1, y = 3.0 - i * 0.5;
          sp.position.set(side * (0.6 + Math.sin(lt * 0.7 + i) * 0.04) + side * (1 - a) * 0.8, y + Math.sin(lt * 1.2 + i) * 0.04, 1.3);
          sp.material.opacity = a; sp.scale.copy(sp.userData.baseScale).multiplyScalar(0.6 + 0.4 * a);
        });
        if (center) { const a = easeOut((lt - (o.centerAt ?? 4)) / 0.4); center.visible = a > 0; center.material.opacity = a; center.scale.copy(center.userData.baseScale).multiplyScalar(0.6 + 0.4 * a); }
      },
    };
  },

  // watch: generic smartwatch (no logos) with an AI agent screen; slow orbit + dolly.
  // opts: {title, msgs:[{me, text, at}], buttons:['Message','Call'], time:'7:00', tags, tagAt}
  watch(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(36);
    const W = new THREE.Group(); W.position.y = 1.85; scene.add(W);
    const caseM = glossy(0x2a2a34, { metal: 0.95, rough: 0.22 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.8, 0.42, 8, 0.32), caseM); W.add(body);
    const glass = new THREE.Mesh(new RoundedBoxGeometry(1.36, 1.66, 0.04, 6, 0.26), new THREE.MeshPhysicalMaterial({ color: 0x050508, roughness: 0.05, metalness: 0.2, clearcoat: 1 })); glass.position.z = 0.2; W.add(glass);
    const wrap = (x, s, maxW) => { const out = []; let line = ''; for (const wd of s.split(' ')) { const tt = line ? line + ' ' + wd : wd; if (x.measureText(tt).width > maxW && line) { out.push(line); line = wd; } else line = tt; } if (line) out.push(line); return out; };
    const tex = canvasTex(420, 520, () => {});
    const draw = (t) => {
      const { x } = tex.userData, w = 420, h = 520; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      x.fillStyle = TH.a1; x.beginPath(); x.arc(46, 46, 20, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = FONT(800, 28); x.fillText(o.title || 'AI agent', 78, 56);
      x.fillStyle = '#9a9ab0'; x.font = FONT(700, 24); x.textAlign = 'right'; x.fillText(o.time || '7:00', w - 24, 54); x.textAlign = 'left';
      let y = 92;
      for (const m of o.msgs || []) {
        if (t < m.at) break; const a = clamp((t - m.at) / 0.3); x.font = FONT(700, 25);
        const ls = wrap(x, m.text, w * 0.7), bw = Math.max(...ls.map((l) => x.measureText(l).width)) + 36, bh = ls.length * 32 + 24, bx = m.me ? w - 16 - bw : 16;
        x.globalAlpha = a; x.fillStyle = m.me ? TH.a1 : '#26263a'; rr(x, bx, y, bw, bh, 20); x.fill();
        x.fillStyle = m.me ? '#0a0a14' : '#fff'; ls.forEach((l, k) => x.fillText(l, bx + 18, y + 38 + k * 32)); x.globalAlpha = 1; y += bh + 12;
      }
      (o.buttons || ['Message', 'Call']).forEach((b, i) => {
        const bx = 16 + i * 200, by = h - 92, pulse = i === 1 && t > (o.callAt ?? 99) ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
        x.fillStyle = i ? `rgba(126,224,160,${0.85 + pulse * 0.15})` : 'rgba(255,255,255,0.16)'; rr(x, bx, by, 188, 72, 36); x.fill();
        x.fillStyle = i ? '#0a0a14' : '#fff'; x.font = FONT(800, 26); x.textAlign = 'center'; x.fillText((i ? '📞 ' : '💬 ') + b, bx + 94, by + 46); x.textAlign = 'left';
      });
      tex.needsUpdate = true;
    };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.56), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) })); scr.position.z = 0.225; W.add(scr);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 32), glossy(0x3a3a46, { metal: 1, rough: 0.3 })); crown.rotation.z = Math.PI / 2; crown.position.set(0.8, 0.35, 0); W.add(crown);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 32), glow(SAF, 3)); ring.rotation.y = Math.PI / 2; ring.position.set(0.885, 0.35, 0); W.add(ring);
    const btn = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.4, 0.14, 2, 0.03), caseM); btn.position.set(0.77, -0.2, 0); W.add(btn);
    const strapM = new THREE.MeshPhysicalMaterial({ color: 0x1d1d2a, roughness: 0.55, metalness: 0.05, sheen: 1, sheenColor: new THREE.Color(SAF).multiplyScalar(0.25) });
    for (const sgn of [1, -1]) for (let k = 0; k < 5; k++) {
      const seg = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.42, 0.12, 3, 0.05), strapM);
      const a = k * 0.32; seg.position.set(0, sgn * (0.95 + Math.sin(a) * 0.55 + k * 0.05), -Math.max(0, 1 - Math.cos(a)) * 0.75 - 0.08); seg.rotation.x = -sgn * a; W.add(seg);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.012, 8, 128), glow(SAF, 4)); halo.rotation.x = Math.PI / 2; halo.position.y = 0.02; scene.add(halo);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.0032 }); scene.add(s); return s; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); draw(lt); const p = ease(lt / dur);
        W.rotation.y = lerp(o.spinFrom ?? -0.6, o.spinTo ?? 0.25, p) + Math.sin(lt * 0.9) * 0.03; W.rotation.x = -0.08; W.position.y = 1.85 + Math.sin(lt * 1.2) * 0.05;
        const ang = lerp(0.35, -0.15, p), r = lerp(7.4, 5.6, p);
        camera.position.set(Math.sin(ang) * r, lerp(2.8, 2.15, p), Math.cos(ang) * r); camera.lookAt(0, 1.95, 0);
        tags.forEach((s, i) => { const a = easeOut((lt - (o.tagAt?.[i] ?? 1 + i)) / 0.5); s.visible = a > 0; s.material.opacity = a; s.position.set(i % 2 ? 0.7 : -0.7, 0.55 - i * 0.0, 1.3); });
      },
    };
  },

  // outro: 3D "aaj." logo turning, saffron dot glowing
  // ======== STORY SCENES (22 Dec 2026): show the idea with objects and action, not a phone screen ========
  // otpslots: an AI orb shoots the digits of a code into six glowing slots. opts {code, at, gap, tags, tagAt}
  otpslots(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const code = String(o.code || '482916'), t0 = o.at ?? 0.5, gap = o.gap ?? 0.3;
    const orb = makeOrb(0.34); orb.position.set(0, 3.05, -0.7); scene.add(orb);
    const slots = [], digits = [];
    for (let i = 0; i < 6; i++) {
      const x = -0.72 + (i % 3) * 0.72, y = i < 3 ? 1.95 : 0.98;
      const s = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.82, 0.16, 4, 0.07), glossy(0x1b1b28, { metal: 0.7 })); s.position.set(x, y, 0); scene.add(s);
      const tg = new TextGeometry(code[i] || '0', { font: kit.font, size: 0.42, depth: 0.12, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2 }); tg.center();
      const d = new THREE.Mesh(tg, numMats()); d.visible = false; scene.add(d);
      slots.push(s); digits.push({ m: d, to: new THREE.Vector3(x, y, 0.2) });
    }
    const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(2), toneMapped: false, transparent: true, opacity: 0.8 })); scene.add(beam);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); s.position.set(0, 0.25 - i * 0.42, 0.9); scene.add(s); return s; });
    const P = new THREE.Vector3(), M = new THREE.Vector3();
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt); orb.position.y = 3.05 + Math.sin(lt * 1.6) * 0.06;
        let flying = null;
        digits.forEach((d, i) => {
          const a = clamp((lt - t0 - i * gap) / 0.42); d.m.visible = a > 0; if (!d.m.visible) return;
          const p = easeOut(a); M.copy(orb.position).add(d.to).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.5, 0.9));
          P.copy(orb.position).multiplyScalar((1 - p) * (1 - p)).addScaledVector(M, 2 * p * (1 - p)).addScaledVector(d.to, p * p); d.m.position.copy(P);
          d.m.rotation.set(0, (1 - p) * Math.PI * 2, 0); d.m.scale.setScalar(0.3 + 0.7 * p);
          if (a < 1) flying = d.m.position;
          const land = clamp((lt - t0 - i * gap - 0.42) / 0.6); slots[i].material.emissive = new THREE.Color(SAF).multiplyScalar(a >= 1 ? 0.25 + 0.6 * (1 - land) : 0);
        });
        beam.visible = !!flying; if (flying) { const ar = beamGeo.attributes.position.array; ar.set([orb.position.x, orb.position.y, orb.position.z, flying.x, flying.y, flying.z]); beamGeo.attributes.position.needsUpdate = true; }
        tags.forEach((s, i) => { s.material.opacity = clamp((lt - (o.tagAt?.[i] ?? 2.6 + i * 0.6)) / 0.4); });
        const p = ease(lt / dur), ang = lerp(-0.35, 0.3, p), r = lerp(8.0, 6.6, p);
        camera.position.set(Math.sin(ang) * r, lerp(2.5, 2.1, p), Math.cos(ang) * r); camera.lookAt(0, 1.75, 0);
      },
    };
  },

  // vault: a safe whose dial spins, door swings open, light spills out and a golden key floats to camera. opts {openAt, item:'key'|'card', tags, tagAt}
  vault(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const grp = new THREE.Group(); grp.position.y = 1.75; scene.add(grp);
    grp.add(new THREE.Mesh(new RoundedBoxGeometry(2.1, 2.1, 1.3, 5, 0.12), glossy(0x22222e, { metal: 0.9, rough: 0.3 })));
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.04, 48), new THREE.MeshBasicMaterial({ color: 0x050508 })); hole.rotation.x = Math.PI / 2; hole.position.z = 0.64; grp.add(hole);
    const inner = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(YEL).multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); inner.scale.setScalar(2.4); inner.position.z = 0.7; grp.add(inner);
    const hinge = new THREE.Group(); hinge.position.set(-0.8, 0, 0.7); grp.add(hinge);
    const door = new THREE.Group(); door.position.x = 0.8; hinge.add(door);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.16, 64), glossy(0x3a3a4a, { metal: 0.95, rough: 0.2 })); disc.rotation.x = Math.PI / 2; door.add(disc);
    for (let k = 0; k < 24; k++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.02), glow(k % 6 ? 0x9a9ab0 : SAF, k % 6 ? 1 : 2)); const a = k / 24 * Math.PI * 2; tk.position.set(Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.09); tk.rotation.z = -a; door.add(tk); }
    const dial = new THREE.Group(); dial.position.z = 0.1; door.add(dial);
    dial.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 12, 64), glossy(SAF, { metal: 0.6 })));
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 12), glossy(0xd8d8e8, { metal: 1 })); sp.rotation.z = k * Math.PI / 3; dial.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 32), glossy(0xd8d8e8, { metal: 1 })); hub.rotation.x = Math.PI / 2; dial.add(hub);
    const item = makeKey(); item.position.set(0, 1.75, 0.6); item.visible = false; scene.add(item);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); s.position.set(i % 2 ? 0.45 : -0.45, 3.05 - i * 0.44, 1.4); scene.add(s); return s; });
    const openAt = o.openAt ?? 1.3;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt);
        dial.rotation.z = -ease(clamp(lt / openAt)) * Math.PI * 2.5;
        const op = easeOut(clamp((lt - openAt) / 0.9)); hinge.rotation.y = -op * 1.95;
        inner.material.opacity = op * (0.75 + Math.sin(lt * 6) * 0.08);
        const a = easeOut(clamp((lt - openAt - 0.35) / 1.0)); item.visible = a > 0;
        item.position.set(0, 1.75 + a * 0.35 + Math.sin(lt * 1.5) * 0.04 * a, lerp(0.4, 2.0, a)); item.rotation.set(0.25, lt * 1.3, 0.35); item.scale.setScalar(0.5 + 0.5 * a);
        tags.forEach((s, i) => { s.material.opacity = clamp((lt - (o.tagAt?.[i] ?? openAt + 1 + i * 0.7)) / 0.4); });
        const p = ease(lt / dur), ang = lerp(0.5, -0.25, p), r = lerp(8.6, 7.0, p);
        camera.position.set(Math.sin(ang) * r, lerp(2.6, 2.2, p), Math.cos(ang) * r); camera.lookAt(0, 1.85, 0);
      },
    };
  },

  // envelopes: a stream of emails slides past an AI orb's scanner; one stops, opens, and a code card rises to camera. opts {code, findAt, tags, tagAt}
  envelopes(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(42);
    const orb = makeOrb(0.3); orb.position.set(0, 3.0, -0.5); scene.add(orb);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.7, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(0.8), transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    cone.position.set(0, 2.15, -0.3); scene.add(cone);
    const N = 9, K = 5, sp = 1.15, speed = 1.5, findAt = o.findAt ?? 1.8, sStop = speed * findAt + speed * 0.6, c = sStop - K * sp;
    const envs = Array.from({ length: N }, () => { const e = makeEnvelope(); e.position.set(0, 1.3, 0); scene.add(e); return e; });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(460, 248, (x, w, h) => {
      x.fillStyle = '#ffffff'; rr(x, 0, 0, w, h, 26); x.fill(); x.strokeStyle = TH.a1; x.lineWidth = 10; rr(x, 5, 5, w - 10, h - 10, 22); x.stroke();
      x.fillStyle = '#55556a'; x.font = FONT(700, 28); x.fillText(o.cardTitle || 'Your verification code', 30, 60);
      x.fillStyle = '#0a0a14'; if (o.cardLines) { x.font = FONT(900, 50); o.cardLines.forEach((l, i) => x.fillText(l, 30, 128 + i * 64)); } else { x.font = FONT(900, 96); x.fillText(String(o.code || '482916').replace(/(\d{3})(\d{3})/, '$1 $2'), 30, 178); }
    }), transparent: true, toneMapped: false, side: THREE.DoubleSide })); card.visible = false; scene.add(card);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); s.position.set(0, 0.45 - i * 0.42, 1.0); scene.add(s); return s; });
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt);
        const s = speed * Math.min(lt, findAt) + (lt > findAt ? speed * 0.6 * (1 - Math.exp(-(lt - findAt) / 0.6)) : 0);
        envs.forEach((e, i) => { const x = i * sp - s + c; e.position.set(x, 1.3 + Math.sin(lt * 2 + i) * 0.03, -Math.abs(x) * 0.25); e.rotation.set(-0.15, -x * 0.12, 0); e.visible = Math.abs(x) < 4.5; });
        const op = easeOut(clamp((lt - findAt - 0.7) / 0.5)); envs[K].userData.flap.rotation.x = -op * Math.PI * 0.92;
        cone.material.opacity = 0.12 + (lt > findAt + 0.5 && lt < findAt + 0.9 ? 0.25 : 0) + Math.sin(lt * 8) * 0.02;
        const a = easeOut(clamp((lt - findAt - 1.0) / 0.9)); card.visible = a > 0;
        card.position.set(0, 1.35 + a * 1.0, 0.05 + a * 1.4); card.scale.setScalar(0.6 + 0.75 * a); card.rotation.set(-0.1 * (1 - a), (1 - a) * 0.8, 0);
        tags.forEach((s, i) => { s.material.opacity = clamp((lt - (o.tagAt?.[i] ?? 0.6 + i * 1.3)) / 0.4); });
        const p = ease(lt / dur); camera.position.set(lerp(1.2, -0.6, p), lerp(2.4, 2.2, p), lerp(7.4, 6.3, p)); camera.lookAt(0, 1.75, 0);
      },
    };
  },

  // approve: a big 3D toggle flips ON, a checkmark pops out with a shock ring. opts {onAt, text}
  approve(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const grp = new THREE.Group(); grp.position.y = 1.35; scene.add(grp);
    const trackMat = glossy(0x2a2a36, { metal: 0.5 }); const track = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.0, 0.45, 8, 0.22), trackMat); grp.add(track);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 32), glossy(0xf2f2f6, { metal: 0.2, rough: 0.15 })); knob.position.z = 0.28; grp.add(knob);
    const sh = new THREE.Shape(); [[-0.55, 0.05], [-0.15, -0.35], [0.6, 0.42], [0.47, 0.55], [-0.15, -0.08], [-0.42, 0.18]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    const check = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), numMats());
    check.position.set(0, 2.85, 0.2); scene.add(check);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 120), glow(YEL, 2)); ring.position.set(0, 1.35, 0.3); scene.add(ring);
    const txt = o.text ? label(o.text, { size: 52, dot: TH.a1, scale: 0.0034 }) : null; if (txt) { txt.position.set(0, 0.45, 1.0); scene.add(txt); }
    const onAt = o.onAt ?? 0.7;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt);
        const a = ease(clamp((lt - onAt) / 0.35)); knob.position.x = lerp(-0.58, 0.58, a);
        trackMat.color.set(0x2a2a36).lerp(new THREE.Color(SAF), a); trackMat.emissive = new THREE.Color(SAF).multiplyScalar(0.25 * a);
        const b = clamp((lt - onAt - 0.25) / 0.5), back = b <= 0 ? 0 : 1 + 2.7 * Math.pow(b - 1, 3) + 1.7 * Math.pow(b - 1, 2);
        check.scale.setScalar(Math.max(0.001, back)); check.rotation.y = Math.sin(lt * 1.2) * 0.25; check.position.y = 2.85 + Math.sin(lt * 1.8) * 0.05;
        const r = clamp((lt - onAt - 0.2) / 0.8); ring.scale.setScalar(0.5 + r * 2.2); ring.material.opacity = 1 - r; ring.material.transparent = true; ring.visible = r > 0 && r < 1;
        if (txt) txt.material.opacity = clamp((lt - onAt - 0.5) / 0.4);
        const p = ease(lt / dur), ang = lerp(-0.3, 0.25, p);
        camera.position.set(Math.sin(ang) * 7, lerp(2.2, 2.6, p), Math.cos(ang) * lerp(7.2, 6.4, p)); camera.lookAt(0, 1.9, 0);
      },
    };
  },

  // conveyor: paperwork rides a belt toward the camera; a press stamps each sheet and it comes out ticked. opts {speed, tag}
  conveyor(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(42);
    const beltTex = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#16161f'; x.fillRect(0, 0, w, h); x.fillStyle = '#26263a'; for (let y = 0; y < h; y += 32) x.fillRect(0, y, w, 10); });
    beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(1, 6);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 10), [0, 0, new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.6 }), 0, 0, 0].map((m) => m || glossy(0x1b1b26, { metal: 0.8 }))); belt.position.set(0, 0.8, -2.5); scene.add(belt);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 9.6), glossy(0x14141f, { metal: 0.8 })); legs.position.set(0, 0.35, -2.5); scene.add(legs);
    // press
    const press = new THREE.Group(); press.position.set(0, 0, -1.2); scene.add(press);
    for (const s of [-1, 1]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.3), glossy(0x30303e, { metal: 0.9 })); pl.position.set(s * 0.85, 1.3, 0); press.add(pl); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.25, 0.4), glossy(0x30303e, { metal: 0.9 })); top.position.y = 2.6; press.add(top);
    const head = new THREE.Group(); press.add(head);
    head.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.32, 0.8), glossy(SAF, { metal: 0.5 })));
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 16), glossy(0xd8d8e8, { metal: 1 })); piston.position.y = 0.7; head.add(piston);
    const sheetTex = (done) => canvasTex(200, 260, (x, w, h) => { x.fillStyle = '#f4f4f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4c4d0'; for (let i = 0; i < 8; i++) x.fillRect(22, 30 + i * 26, w - 44 - (i % 3) * 30, 9);
      if (done) { x.strokeStyle = TH.a1; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(60, 150); x.lineTo(95, 190); x.lineTo(160, 100); x.stroke(); } });
    const tPlain = sheetTex(false), tDone = sheetTex(true), L = 8.4, gap = 1.4, speed = o.speed ?? 1.1;
    const sheets = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.95), [0, 0, new THREE.MeshStandardMaterial({ map: tPlain, roughness: 0.7 }), 0, 0, 0].map((q) => q || new THREE.MeshStandardMaterial({ color: 0xe8e8f0 }))); scene.add(m); return m; });
    const tag = o.tag ? label(o.tag, { size: 48, dot: TH.a1, scale: 0.0032 }) : null; if (tag) { tag.position.set(0, 3.2, -1.2); scene.add(tag); }
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); beltTex.offset.y = -lt * speed * 0.6;
        sheets.forEach((m, i) => { const z = ((i * gap + lt * speed) % L) - L / 2 - 2.5 + 1.3; m.position.set(0, 0.91, z); m.material[2].map = z > -1.15 ? tDone : tPlain; });
        const u = ((lt * speed + 0.1) % gap) / gap, d = u < 0.5 ? u : u - 1;
        head.position.y = 2.25 - 1.2 * Math.exp(-Math.pow(d / 0.09, 2));
        if (tag) tag.material.opacity = clamp((lt - 0.6) / 0.4);
        const p = ease(lt / dur); camera.position.set(lerp(2.6, 1.6, p), lerp(3.4, 2.9, p), lerp(5.4, 4.6, p)); camera.lookAt(0, 1.3, -1.4);
      },
    };
  },

  // eye: a giant glossy eye follows floating code digits; a scan beam locks on. opts {code, text}
  eye(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const eyeG = new THREE.Group(); eyeG.position.set(0, 1.9, 0); scene.add(eyeG);
    eyeG.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0xf4f4f8, roughness: 0.15, clearcoat: 1, metalness: 0 })));
    const irisTex = canvasTex(256, 256, (x, w) => { const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, TH.a2); g.addColorStop(0.55, TH.a1); g.addColorStop(1, '#1a1020'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283; x.beginPath(); x.moveTo(128 + Math.cos(a) * 46, 128 + Math.sin(a) * 46); x.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); x.stroke(); } x.fillStyle = '#050508'; x.beginPath(); x.arc(128, 128, 44, 0, 7); x.fill(); });
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.955, 48, 32, 0, Math.PI * 2, 0, 0.62), new THREE.MeshBasicMaterial({ map: irisTex, toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }));
    iris.rotation.x = Math.PI / 2; eyeG.add(iris);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), glow(0xffffff, 2)); glint.position.set(0.22, 0.25, 0.92); eyeG.add(glint);
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 8, 120), glow(SAF, 2)); ringL.position.copy(eyeG.position); scene.add(ringL);
    const code = String(o.code || '482916');
    const digs = [...code].map((ch) => { const g = new TextGeometry(ch, { font: kit.font, size: 0.3, depth: 0.08, curveSegments: 5, bevelEnabled: false }); g.center(); const m = new THREE.Mesh(g, numMats()); scene.add(m); return m; });
    const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(2), toneMapped: false })); scene.add(beam);
    const txt = o.text ? label(o.text, { size: 50, dot: TH.a1, scale: 0.0032 }) : null; if (txt) { txt.position.set(0, 0.4, 1.0); scene.add(txt); }
    const tgt = new THREE.Vector3(), look = new THREE.Vector3();
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt);
        digs.forEach((m, i) => { const a = i / digs.length * 6.283 + lt * 0.5; m.position.set(Math.cos(a) * 1.75, 1.9 + Math.sin(a * 2 + lt) * 0.35 + Math.sin(a) * 0.9, Math.sin(a) * 0.6 + 0.6); m.rotation.y = -a * 0.3; });
        const k = Math.floor(lt / 0.8) % digs.length, f = clamp((lt % 0.8) / 0.3);
        tgt.copy(digs[(k + digs.length - 1) % digs.length].position).lerp(digs[k].position, ease(f));
        look.copy(tgt).sub(eyeG.position).multiplyScalar(0.35).add(eyeG.position).add(new THREE.Vector3(0, 0, 3)); eyeG.lookAt(look);
        const ar = beamGeo.attributes.position.array; const from = new THREE.Vector3(0, 0, 0.96).applyQuaternion(eyeG.quaternion).add(eyeG.position);
        ar.set([from.x, from.y, from.z, digs[k].position.x, digs[k].position.y, digs[k].position.z]); beamGeo.attributes.position.needsUpdate = true; beam.visible = f >= 1;
        digs.forEach((m, i) => m.scale.setScalar(i === k && f >= 1 ? 1.35 : 1));
        ringL.rotation.set(Math.sin(lt * 0.7) * 0.3, lt * 0.4, 0);
        if (txt) txt.material.opacity = clamp((lt - 0.8) / 0.4);
        const p = ease(lt / dur); camera.position.set(lerp(-0.8, 0.6, p), lerp(2.3, 2.0, p), lerp(7.6, 5.9, p)); camera.lookAt(0, 1.85, 0);
      },
    };
  },

  // bank: a columned bank building; a padlock tries to close and a red "no" sign stamps over it. opts {noAt, tags, tagAt}
  bank(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const stone = () => glossy(0xd6d6e2, { metal: 0.15, rough: 0.45 });
    const b = new THREE.Group(); b.position.set(0, 0, -1.0); scene.add(b);
    [[2.7, 0.1], [2.5, 0.22], [2.3, 0.34]].forEach(([w, y]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 1.4), stone()); s.position.y = y; b.add(s); });
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.5, 24), stone()); c.position.set(-0.84 + i * 0.42, 1.15, 0.45); b.add(c); }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 0.8), glossy(0x8a8a9c, { metal: 0.2, rough: 0.6 })); wall.position.set(0, 1.15, -0.1); b.add(wall);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 1.35), stone()); slab.position.y = 1.99; b.add(slab);
    const tri = new THREE.Shape(); tri.moveTo(-1.22, 0); tri.lineTo(1.22, 0); tri.lineTo(0, 0.55); tri.lineTo(-1.22, 0);
    const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false }), stone()); ped.position.set(0, 2.08, -0.6); b.add(ped);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), glossy(YEL, { metal: 1, rough: 0.2 })); coin.rotation.x = Math.PI / 2; coin.position.set(0, 2.3, 0.62); b.add(coin);
    const lock = new THREE.Group(); lock.position.set(0, 1.3, 1.2); scene.add(lock);
    lock.add(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.62, 0.3, 4, 0.08), glossy(YEL, { metal: 0.9, rough: 0.2 })));
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 12, 40, Math.PI), glossy(0xd8d8e8, { metal: 1 })); shackle.position.y = 0.31; lock.add(shackle);
    const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 16), new THREE.MeshBasicMaterial({ color: 0x0a0a14 })); kh.rotation.x = Math.PI / 2; kh.position.y = -0.04; lock.add(kh);
    const no = new THREE.Group(); no.position.set(0, 1.45, 1.55); scene.add(no);
    const red = glow(0xff3b3b, 1.6); no.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 12, 80), red));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.13, 0.1), red); bar.rotation.z = -Math.PI / 4; no.add(bar);
    const tags = (o.tags || []).map((t, i) => { const s = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); s.position.set(0, 0.2 - i * 0.42, 1.6); scene.add(s); return s; });
    const noAt = o.noAt ?? 1.0;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt);
        shackle.position.y = 0.31 + 0.18 * Math.abs(Math.sin(Math.min(lt, noAt) * 4));
        const a = clamp((lt - noAt) / 0.35), back = a <= 0 ? 0 : 1 + 2.7 * Math.pow(a - 1, 3) + 1.7 * Math.pow(a - 1, 2); no.scale.setScalar(Math.max(0.001, back * 1.0)); no.rotation.z = (1 - a) * 0.6;
        lock.rotation.z = lt > noAt ? Math.sin((lt - noAt) * 18) * 0.12 * Math.exp(-(lt - noAt) * 3) : 0;
        coin.rotation.y = lt * 2;
        tags.forEach((s, i) => { s.material.opacity = clamp((lt - (o.tagAt?.[i] ?? noAt + 0.4 + i * 0.6)) / 0.4); });
        const p = ease(lt / dur), ang = lerp(-0.45, 0.2, p);
        camera.position.set(Math.sin(ang) * 7.4, lerp(1.5, 2.1, p), Math.cos(ang) * lerp(7.6, 6.6, p)); camera.lookAt(0, 1.55, 0);
      },
    };
  },

  // searchcards: a stack of search results; a shield flies in and the top "AI summary" card shatters, the plain links slide up. opts {breakAt, aiTitle, tag}
  searchcards(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const cardTex = (kind) => canvasTex(512, kind === 'ai' ? 230 : 128, (x, w, h) => {
      x.fillStyle = kind === 'ai' ? '#1d1a33' : '#f4f4f8'; rr(x, 0, 0, w, h, 22); x.fill();
      if (kind === 'ai') { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, TH.a1); g.addColorStop(1, TH.a2); x.fillStyle = g; rr(x, 0, 0, w, 54, 22); x.fill(); x.fillStyle = '#0a0a14'; x.font = FONT(800, 30); x.fillText('✨ ' + (o.aiTitle || 'AI summary'), 24, 38); x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) x.fillRect(24, 80 + i * 28, w - 60 - (i % 2) * 90, 12); }
      else if (kind === 'bar') { x.fillStyle = '#9a9ab0'; x.font = FONT(600, 34); x.fillText('🔍  search…', 28, 76); }
      else { x.fillStyle = '#3b5bdb'; x.fillRect(24, 26, 300, 18); x.fillStyle = '#2f9e44'; x.fillRect(24, 56, 180, 10); x.fillStyle = '#b8b8c4'; x.fillRect(24, 80, w - 80, 10); x.fillRect(24, 100, w - 160, 10); }
    });
    const mk = (kind, hgt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, hgt), new THREE.MeshBasicMaterial({ map: cardTex(kind), transparent: true, toneMapped: false, color: new THREE.Color(0.86, 0.86, 0.86), side: THREE.DoubleSide })); scene.add(m); return m; };
    const bar = mk('bar', 0.46); bar.position.set(0, 2.72, 0);
    const links = [0, 1].map(() => mk('link', 0.44));
    // AI card as fragments so it can shatter
    const aiTex = cardTex('ai'), FX = 7, FY = 4, frags = [], W = 2.1, H = 0.94, r = rng(5);
    for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
      const g = new THREE.PlaneGeometry(W / FX, H / FY), uv = g.attributes.uv.array; for (let k = 0; k < uv.length; k += 2) { uv[k] = (i + uv[k]) / FX; uv[k + 1] = (FY - 1 - j + uv[k + 1]) / FY; }
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: aiTex, transparent: true, toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9), side: THREE.DoubleSide }));
      m.userData = { x: -W / 2 + (i + 0.5) * W / FX, y: H / 2 - (j + 0.5) * H / FY, v: new THREE.Vector3((r() - 0.5) * 4, (r() - 0.2) * 3, 1 + r() * 3), rot: new THREE.Vector3(r() * 8, r() * 8, r() * 4) }; scene.add(m); frags.push(m);
    }
    const ss = new THREE.Shape(); ss.moveTo(0, 0.5); ss.bezierCurveTo(0.25, 0.42, 0.42, 0.42, 0.42, 0.38); ss.lineTo(0.42, 0.05); ss.bezierCurveTo(0.42, -0.25, 0.2, -0.42, 0, -0.52); ss.bezierCurveTo(-0.2, -0.42, -0.42, -0.25, -0.42, 0.05); ss.lineTo(-0.42, 0.38); ss.bezierCurveTo(-0.42, 0.42, -0.25, 0.42, 0, 0.5);
    const shield = new THREE.Mesh(new THREE.ExtrudeGeometry(ss, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), [glow(SAF, 1.3), glossy(YEL, { metal: 0.6 })]); scene.add(shield);
    const tag = o.tag ? label(o.tag, { size: 48, dot: TH.a1, scale: 0.0032 }) : null; if (tag) { tag.position.set(0, 0.0, 1.0); scene.add(tag); }
    const breakAt = o.breakAt ?? 1.4;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt);
        const bt = lt - breakAt;
        frags.forEach((m) => { const u = m.userData; if (bt <= 0) { m.position.set(u.x, 1.98 + u.y + Math.sin(lt * 2) * 0.02, 0); m.rotation.set(0, 0, 0); m.material.opacity = 1; }
          else { m.position.set(u.x + u.v.x * bt, 1.98 + u.y + u.v.y * bt - 2.2 * bt * bt, u.v.z * bt); m.rotation.set(u.rot.x * bt, u.rot.y * bt, u.rot.z * bt); m.material.opacity = clamp(1 - bt / 1.2); } });
        const s = easeOut(clamp((lt - breakAt - 0.3) / 0.7));
        links.forEach((m, i) => { m.position.set(0, lerp(1.27 - i * 0.52, 1.98 - i * 0.52, s), 0); m.material.color.setScalar(0.86 + 0.1 * s); });
        const a = clamp(lt / breakAt); shield.position.set(lerp(2.6, 0, ease(a)), lerp(0.8, 1.98, ease(a)), lerp(2.5, 0.3, ease(a))); shield.rotation.set(0, lerp(2.5, 0, a) + (bt > 0 ? bt * 2 : 0), 0);
        if (bt > 0) shield.position.set(lerp(0, 0.95, easeOut(clamp(bt / 0.8))), lerp(1.98, 2.5, easeOut(clamp(bt / 0.8))), 0.6);
        if (tag) tag.material.opacity = clamp((lt - breakAt - 0.6) / 0.4);
        const p = ease(lt / dur); camera.position.set(lerp(1.0, -0.6, p), lerp(1.8, 2.3, p), lerp(6.9, 6.0, p)); camera.lookAt(0, 1.75, 0);
      },
    };
  },

  // battery: a glass battery fills with glowing charge, bubbles rise, the number counts up. opts {from,to,suffix,countDur,sub}
  battery(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const grp = new THREE.Group(); grp.position.y = 0.55; scene.add(grp);
    const Hh = 1.9;
    grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, Hh, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })));
    for (const [y, h, rr2] of [[Hh / 2, 0.12, 0.64], [-Hh / 2, 0.12, 0.64], [Hh / 2 + 0.12, 0.14, 0.22]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr2, rr2, h, 48), glossy(0xd8d8e8, { metal: 1, rough: 0.2 })); c.position.y = y; grp.add(c); }
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1, 48), new THREE.MeshStandardMaterial({ color: SAF, emissive: new THREE.Color(SAF).multiplyScalar(0.7), roughness: 0.3, transparent: true, opacity: 0.92 })); grp.add(fill);
    const NB = 40, bp = new Float32Array(NB * 3), rb = rng(9), bb = Array.from({ length: NB }, () => [(rb() - 0.5) * 0.8, rb(), (rb() - 0.5) * 0.8, 0.3 + rb() * 0.6]);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    grp.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: YEL, size: 0.06, map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    const bolt = new THREE.Shape(); [[0.05, 0.42], [-0.22, -0.02], [-0.02, -0.02], [-0.1, -0.42], [0.22, 0.06], [0.02, 0.06], [0.05, 0.42]].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
    const boltM = new THREE.Mesh(new THREE.ExtrudeGeometry(bolt, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), numMats(0.25)[0]); boltM.position.set(0, 0, 0.66); grp.add(boltM);
    const numG = new THREE.Group(); numG.position.set(0, 2.45, 0); scene.add(numG);
    let mesh = null, last = '';
    const make = (txt) => { if (txt === last) return; last = txt; if (mesh) { numG.remove(mesh); mesh.geometry.dispose(); } const g = new TextGeometry(txt, { font: kit.font, size: o.size || 0.3, depth: 0.12, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2 }); g.center(); mesh = new THREE.Mesh(g, numMats()); numG.add(mesh); };
    const sub = o.sub ? label(o.sub, { size: 48, dot: TH.a1, scale: 0.0028 }) : null; if (sub) { sub.position.set(0, 0.25, 1.1); scene.add(sub); }
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        const lv = easeOut(lt / (o.countDur || 1.8)); fill.scale.y = Math.max(0.001, lv * (Hh - 0.1)); fill.position.y = -Hh / 2 + 0.05 + fill.scale.y / 2;
        fill.material.emissive.set(SAF).multiplyScalar(0.55 + Math.sin(lt * 6) * 0.1);
        for (let i = 0; i < NB; i++) { const b = bb[i], top = fill.scale.y; bp.set([b[0] * 0.6, -Hh / 2 + ((b[1] + lt * b[3] * 0.4) % 1) * top, b[2] * 0.6], i * 3); } bg.attributes.position.needsUpdate = true;
        make((o.prefix || '') + Math.round(lerp(o.from || 0, o.to ?? 100, lv)).toLocaleString('en-IN') + (o.suffix || ''));
        boltM.scale.setScalar(lv >= 0.98 ? 1 + Math.sin(lt * 8) * 0.06 : 0.001 + lv * 0.6); numG.rotation.y = Math.sin(lt * 0.7) * 0.2;
        grp.rotation.y = lt * 0.35;
        if (sub) sub.material.opacity = clamp((lt - 1.2) / 0.4);
        const p = ease(lt / dur); camera.position.set(lerp(-1.2, 1.0, p), lerp(2.3, 2.0, p), lerp(7.2, 6.2, p)); camera.lookAt(0, 1.75, 0);
      },
    };
  },

  // settopbox: a TV on a low console; the set-top box under it (and its cables) glitches and dissolves into particles, then the TV lights up.
  // opts {dissolveAt, screenOnAt, pile:true (several old boxes + a cable tangle + remote, for an "e-waste" beat), tags:[...], screen:{...tvScreen opts}}
  settopbox(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const at = o.dissolveAt ?? 1.0, onAt = o.screenOnAt ?? at + 0.6;
    const consoleM = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.5, 0.8, 4, 0.04), glossy(0x2a2030, { metal: 0.2, rough: 0.5 })); consoleM.position.set(0, 0.25, 0); scene.add(consoleM);
    const tv = makeTV({ ...o.screen, onAt }); tv.position.set(0, 0.5 + 0.3 + tv.userData.H / 2 + 0.02, -0.1); scene.add(tv);
    const gone = new THREE.Group(); scene.add(gone);
    const n = o.pile ? 3 : 1;
    for (let i = 0; i < n; i++) { const b = makeSTB(); b.position.set(o.pile ? -0.55 + i * 0.1 : 0, 0.5 + 0.09 + i * 0.18, 0.12 + (o.pile ? (i % 2) * 0.06 : 0)); b.rotation.y = o.pile ? (i - 1) * 0.12 : 0; gone.add(b); }
    const rc = rng(5), cableMat = new THREE.MeshStandardMaterial({ color: 0x1c1c24, roughness: 0.6 });
    const cables = o.pile ? 5 : 2;
    for (let i = 0; i < cables; i++) {
      const pts = [new THREE.Vector3(-0.2 + rc() * 0.4, 0.6, 0.0)]; for (let k = 0; k < 4; k++) pts.push(new THREE.Vector3((rc() - 0.5) * (o.pile ? 1.8 : 0.8), 0.52 + rc() * 0.3, 0.1 + rc() * 0.4));
      pts.push(new THREE.Vector3((rc() - 0.5) * 0.5, tv.position.y - 0.2, -0.15));
      gone.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.018, 6), cableMat));
    }
    if (o.pile) { const remote = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.04, 0.6, 3, 0.02), glossy(0x111118)); remote.position.set(0.75, 0.53, 0.25); remote.rotation.y = 0.6; gone.add(remote); }
    const dust = dissolver(gone, SAF, o.pile ? 900 : 600); scene.add(dust);
    const noSign = new THREE.Group(); const red = glow(0xff3b3b, 1.6);
    noSign.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 80), red)); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.06), red); bar.rotation.z = -Math.PI / 4; noSign.add(bar);
    noSign.position.set(0, 0.75, 0.75); scene.add(noSign);
    const tags = (o.tags || []).map((t, i) => { const sp = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); sp.position.set(0, tv.position.y + tv.userData.H / 2 + 0.35 + i * 0.4, 0.2); scene.add(sp); return sp; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); tv.userData.redraw(lt);
        const k = clamp((lt - at) / 0.9);
        const jit = lt > at - 0.35 && lt < at + 0.2 ? Math.sin(lt * 90) * 0.02 : 0;
        gone.position.set(jit, 0, 0); gone.scale.setScalar(Math.max(0.001, 1 - easeOut(clamp((lt - at) / 0.5))));
        gone.visible = k < 0.6; dust.userData.set(k);
        const a = clamp((lt - (at - 0.5)) / 0.3), bk = a <= 0 ? 0 : 1 + 2.7 * Math.pow(a - 1, 3) + 1.7 * Math.pow(a - 1, 2);
        noSign.scale.setScalar(Math.max(0.001, bk * (1 - clamp((lt - at - 0.5) / 0.3)))); noSign.rotation.z = (1 - a) * 0.5;
        tags.forEach((sp, i) => { sp.material.opacity = clamp((lt - (o.tagAt?.[i] ?? onAt + 0.4 + i * 0.7)) / 0.4); });
        const p = ease(lt / dur), ang = lerp(o.pile ? 0.3 : -0.4, o.pile ? -0.05 : 0.25, p);
        camera.position.set(Math.sin(ang) * lerp(6.6, 5.6, p), lerp(1.6, 1.9, p), Math.cos(ang) * lerp(6.6, 5.6, p)); camera.lookAt(0, 1.05, 0);
      },
    };
  },

  // smarttv: the TV close up; channel / app tiles fly out of the screen and hang in the air around it. opts {tiles:[...], outAt, screen:{...}}
  smarttv(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const tv = makeTV({ w: 2.0, ...o.screen, onAt: 0 }); tv.position.set(0, 1.55, 0); scene.add(tv);
    const tiles = (o.tiles || ['LIVE TV', 'MOVIES', 'SPORTS', 'NEWS', 'SERIES', 'KIDS']).map((t, i, arr) => {
      const col = [SAF, YEL, BLUE][i % 3];
      const tex = canvasTex(300, 170, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#' + new THREE.Color(col).getHexString()); g.addColorStop(1, '#141420'); x.fillStyle = g; rr(x, 0, 0, w, h, 22); x.fill(); x.fillStyle = '#fff'; x.font = FONT(900, 34); x.textBaseline = 'bottom'; x.fillText(t, 18, h - 16); x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(w - 40, 40, 22, 0, 7); x.fill(); });
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.35, 0.04, 3, 0.03), [0, 0, 0, 0, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) }), glossy(0x1a1a24)].map((x) => x || glossy(0x1a1a24)));
      const a = (i / arr.length) * Math.PI * 2 + 0.4, tgt = new THREE.Vector3(Math.cos(a) * 0.72, 1.55 + Math.sin(a) * 1.15, 1.3 + (i % 2) * 0.3);
      scene.add(m); return { m, tgt, at: (o.outAt ?? 1.2) + i * 0.18, a };
    });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); tv.userData.redraw(lt + 0.6);
        tiles.forEach((T, i) => { const k = easeOut(clamp((lt - T.at) / 0.7)); T.m.visible = k > 0;
          T.m.position.set(lerp(0, T.tgt.x, k), lerp(1.55, T.tgt.y, k) + Math.sin(lt * 1.5 + i) * 0.04 * k, lerp(0.05, T.tgt.z, k)); T.m.scale.setScalar(0.3 + 0.7 * k); T.m.rotation.set(Math.sin(lt + i) * 0.1, -T.tgt.x * 0.35 + Math.sin(lt * 0.8 + i) * 0.1, 0); });
        const p = ease(lt / dur); camera.position.set(lerp(1.4, -1.0, p), lerp(1.9, 1.6, p), lerp(6.6, 5.4, p)); camera.lookAt(0, 1.55, 0);
      },
    };
  },

  // printer3d: a sketch card → glowing wireframe model → a 3D printer lays it down layer by layer (lathe profile). opts {sketchAt, printAt, printDur, profile:[[r,y],...], tags}
  printer3d(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const prof = (o.profile || [[0.0, 0], [0.42, 0], [0.48, 0.12], [0.36, 0.5], [0.28, 0.8], [0.34, 1.0], [0.4, 1.12]]).map(([r, y]) => new THREE.Vector2(r, y));
    const curve = new THREE.SplineCurve(prof), H = prof[prof.length - 1].y;
    const rAt = (y) => { let best = prof[0].x, bd = 9; for (let u = 0; u <= 1; u += 0.01) { const v = curve.getPoint(u); const d = Math.abs(v.y - y); if (d < bd) { bd = d; best = v.x; } } return Math.max(0.05, best); };
    const base = 0.42;
    // printer frame
    const metal = glossy(0xb8b8c8, { metal: 0.9, rough: 0.3 });
    const bed = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.08, 1.4, 3, 0.02), glossy(0x22222c, { metal: 0.5 })); bed.position.y = base - 0.04; scene.add(bed);
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.34, 1.6, 3, 0.04), glossy(0x16161e, { metal: 0.4 })); plinth.position.y = 0.17; scene.add(plinth);
    for (const x of [-0.95, 0.95]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08), metal); post.position.set(x, 1.4, -0.55); scene.add(post); }
    const gantry = new THREE.Group(); scene.add(gantry);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.08), metal); rail.position.z = -0.55; gantry.add(rail);
    const head = new THREE.Group(); gantry.add(head);
    head.add(new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.26, 0.28, 3, 0.04), glossy(SAF, { metal: 0.3 })));
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 16), metal); nozzle.rotation.x = Math.PI; nozzle.position.y = -0.2; head.add(nozzle);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), glow(YEL, 3)); tip.position.y = -0.29; head.add(tip);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.55), metal); arm.position.z = -0.28; head.add(arm);
    // ghost wireframe + printed layers
    const ghost = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(40), 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(BLUE).multiplyScalar(1.8), wireframe: true, transparent: true, opacity: 0, toneMapped: false })); ghost.position.y = base; scene.add(ghost);
    const L = 34, layers = [], lh = H / L;
    for (let i = 0; i < L; i++) { const y = (i + 0.5) * lh, r = rAt(y); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, rAt(Math.max(0, y - lh)), lh * 0.92, 48, 1, i > 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(SAF).lerp(new THREE.Color(YEL), i / L), roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide, emissive: new THREE.Color(SAF).multiplyScalar(0.05) })); m.position.y = base + y; m.visible = false; scene.add(m); layers.push(m); }
    // sketch card
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(360, 440, (x, w, h) => { x.fillStyle = '#f7f5ee'; rr(x, 0, 0, w, h, 20); x.fill(); x.strokeStyle = '#3a3a55'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(120, 380); x.bezierCurveTo(70, 300, 160, 200, 120, 90); x.moveTo(240, 380); x.bezierCurveTo(290, 300, 200, 200, 240, 90); x.moveTo(110, 380); x.lineTo(250, 380); x.moveTo(110, 90); x.lineTo(250, 90); x.stroke(); x.fillStyle = '#55556a'; x.font = FONT(700, 28); x.fillText(o.sketchText || 'my sketch', 24, 40); }), transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    scene.add(card);
    const sketchAt = o.sketchAt ?? 0.2, printAt = o.printAt ?? 1.8, printDur = o.printDur ?? 4.5;
    const tags = (o.tags || []).map((t, i) => { const sp = label(t, { size: 46, dot: i % 2 ? TH.a2 : TH.a1, scale: 0.003 }); sp.position.set(0, 2.9 + i * 0.42, 0.2); scene.add(sp); return sp; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        const ca = easeOut(clamp((lt - sketchAt) / 0.6)), cb = easeOut(clamp((lt - printAt + 0.6) / 0.8));
        card.visible = cb < 0.99; card.position.set(lerp(-0.75, -0.1, cb), lerp(2.15, 1.2, cb), lerp(1.0, 0.2, cb)); card.rotation.set(0, lerp(0.5, 0, ca), Math.sin(lt) * 0.05); card.scale.setScalar(Math.max(0.001, ca * (1 - cb)));
        ghost.material.opacity = 0.55 * clamp((lt - printAt + 0.5) / 0.5); ghost.rotation.y = lt * 0.4;
        const pk = clamp((lt - printAt) / printDur), nL = Math.floor(pk * L);
        layers.forEach((m, i) => { m.visible = i < nL; m.rotation.y = lt * 0.4; });
        const y = base + Math.min(H, (nL + 0.5) * lh) + 0.3, r = rAt(Math.min(H - 0.01, (nL + 0.5) * lh)), a = lt * 9;
        gantry.position.y = pk > 0 && pk < 1 ? y : lerp(2.2, y, 0); head.position.set(pk > 0 && pk < 1 ? Math.cos(a) * r : 0, 0, pk > 0 && pk < 1 ? Math.sin(a) * r * 0.9 + 0.55 : 0.55);
        if (!(pk > 0 && pk < 1)) gantry.position.y = pk >= 1 ? base + H + 0.45 : 2.2;
        tip.visible = pk > 0 && pk < 1; tip.scale.setScalar(1 + Math.sin(lt * 30) * 0.3);
        tags.forEach((sp, i) => { sp.material.opacity = clamp((lt - (o.tagAt?.[i] ?? printAt + 0.6 + i * 0.9)) / 0.4); });
        const p = ease(lt / dur), ang = lerp(-0.5, 0.35, p);
        camera.position.set(Math.sin(ang) * lerp(6.4, 5.4, p), lerp(2.3, 1.9, p), Math.cos(ang) * lerp(6.4, 5.4, p)); camera.lookAt(0, 1.2, 0);
      },
    };
  },

  // cloudforge (22 Dec 2026, Google Antigravity reel): a closed laptop sleeps (pulsing LED, rising Zs) while a glowing cloud with the
  // AI orb inside drops code blocks that stack into an app tower beside it. opts {dropAt, gap, cols, rows, codeText, cloudY}
  cloudforge(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(42);
    // closed laptop (generic, no logo)
    const lap = new THREE.Group(); lap.position.set(-0.72, 0, -0.05); lap.rotation.y = 0.5; lap.scale.setScalar(1.2); scene.add(lap);
    const shell = glossy(0x9a9aac, { metal: 0.85, rough: 0.28 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.07, 0.85, 3, 0.03), shell); base.position.y = 0.035; lap.add(base);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.05, 0.85, 3, 0.025), shell); lid.position.y = 0.095; lap.add(lid);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), glow(YEL, 2)); led.position.set(0, 0.04, 0.43); lap.add(led);
    const zTex = canvasTex(96, 96, (x, w, h) => { x.fillStyle = '#ffffff'; x.font = FONT(900, 80); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', w / 2, h / 2 + 4); });
    const zs = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, color: new THREE.Color(0.8, 0.85, 1), transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); return s; });
    // cloud with the AI orb inside
    const cloud = new THREE.Group(); cloud.position.set(0.15, o.cloudY ?? 3.25, -0.4); scene.add(cloud);
    const puffMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(SAF).lerp(new THREE.Color(0xffffff), 0.55), transparent: true, opacity: 0.28, roughness: 0.4, metalness: 0, clearcoat: 1, depthWrite: false, emissive: new THREE.Color(SAF).multiplyScalar(0.18) });
    [[0, 0, 0, 0.62], [-0.62, -0.12, 0.05, 0.45], [0.62, -0.1, 0, 0.48], [-0.3, 0.3, -0.1, 0.42], [0.32, 0.28, -0.05, 0.44], [0, -0.25, 0.25, 0.4]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), puffMat); m.position.set(x, y, z); cloud.add(m); });
    const orb = makeOrb(0.2); cloud.add(orb);
    const code = new TextGeometry(o.codeText || '</>', { font: kit.font, size: 0.34, depth: 0.1, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2 }); code.center();
    const codeM = new THREE.Mesh(code, numMats()); codeM.position.set(0, 0.95, 0); cloud.add(codeM);
    // code blocks fall from the cloud and stack into a tower
    const lineTex = (k) => canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#12122a'; x.fillRect(0, 0, w, h); const r = rng(k + 5); for (let i = 0; i < 6; i++) { x.fillStyle = r() < 0.35 ? TH.a1 : (r() < 0.5 ? TH.a2 : '#8a8aa8'); x.fillRect(14 + (i % 3) * 8, 16 + i * 17, 30 + r() * 60, 8); } });
    const texs = [0, 1, 2, 3].map(lineTex);
    const cols = o.cols ?? 3, rows = o.rows ?? 4, S = 0.34, gap = o.gap ?? 0.16, dropAt = o.dropAt ?? 0.5;
    const tower = new THREE.Group(); tower.position.set(0.55, 0, -0.15); tower.rotation.y = -0.35; scene.add(tower);
    const blocks = [];
    for (let rI = 0; rI < rows; rI++) for (let c = 0; c < cols; c++) {
      const i = blocks.length, tx = texs[i % 4];
      const mats = [0, 1, 2, 3, 4, 5].map((f) => (f === 4 || f === 0 ? new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4, metalness: 0.1, emissive: new THREE.Color(SAF).multiplyScalar(0.08) }) : glossy(0x1d1d38, { metal: 0.5 })));
      const b = new THREE.Mesh(new RoundedBoxGeometry(S, S, S, 3, 0.04), mats);
      const end = new THREE.Vector3((c - (cols - 1) / 2) * (S + 0.02), S / 2 + rI * (S + 0.02), 0);
      tower.add(b); blocks.push({ b, end, at: dropAt + i * gap, spin: (i % 2 ? 1 : -1) * 2.2 });
    }
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 8, 80), glow(YEL, 2.2)); top.rotation.x = Math.PI / 2; tower.add(top);
    const cloudLocal = new THREE.Vector3();
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt);
        cloud.position.y = (o.cloudY ?? 3.25) + Math.sin(lt * 1.1) * 0.06; cloud.rotation.y = Math.sin(lt * 0.5) * 0.15;
        codeM.rotation.y = Math.sin(lt * 1.4) * 0.5; codeM.position.y = 0.95 + Math.sin(lt * 2) * 0.04;
        led.scale.setScalar(0.6 + 0.6 * (0.5 + 0.5 * Math.sin(lt * 2.4)));
        zs.forEach((s, i) => { const k = (lt * 0.45 + i / 3) % 1; s.position.set(-0.6 + k * 0.35, 0.4 + k * 0.9, -0.05); s.scale.setScalar(0.12 + k * 0.14); s.material.opacity = Math.sin(k * Math.PI) * 0.9; });
        tower.worldToLocal(cloudLocal.copy(cloud.position));
        let landed = 0;
        blocks.forEach((B) => {
          const a = clamp((lt - B.at) / 0.55); B.b.visible = a > 0;
          const e = a < 1 ? a * a : 1; // fall with gravity
          B.b.position.lerpVectors(cloudLocal, B.end, e); if (a < 1) B.b.position.x += Math.sin(a * Math.PI) * 0.15 * Math.sign(B.spin);
          B.b.rotation.set(0, (1 - e) * B.spin, (1 - e) * B.spin * 0.5);
          const sq = a >= 1 ? 1 + 0.12 * Math.exp(-(lt - B.at - 0.55) * 10) * Math.sin((lt - B.at - 0.55) * 30) : 1; B.b.scale.set(1, sq, 1);
          if (a >= 1) landed++;
        });
        const hgt = Math.ceil(landed / cols) * (S + 0.02); top.position.y = hgt + 0.08; top.visible = landed > 0; top.scale.setScalar(1 + Math.sin(lt * 3) * 0.05);
        const p = ease(lt / dur), ang = lerp(-0.35, 0.25, p);
        camera.position.set(Math.sin(ang) * lerp(6.8, 5.9, p), lerp(1.2, 2.1, p), Math.cos(ang) * lerp(6.8, 5.9, p)); camera.lookAt(0, lerp(1.35, 1.6, p), 0);
      },
    };
  },

  // listcart (24 Dec 2026, Google Connected Apps reel): a handwritten grocery list (or a photo of one) floats on the left; a scan beam
  // reads it line by line, each line ticks and its grocery item flies in an arc into a glowing shopping cart on the right.
  // opts {items:[...list lines], scanAt, flyAt, gap, photo:true (white photo frame, tilted), cartLabel:'…', title:'…'}
  listcart(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const lines = o.items || ['Milk', 'Atta', 'Paneer', 'Chips', 'Cake'];
    const paperW = 1.08, paperH = 1.48, paper = new THREE.Group(); paper.position.set(-0.6, 1.75, 0.15); paper.rotation.set(0, 0.32, o.photo ? 0.07 : -0.04); scene.add(paper);
    let ticked = -1;
    const tex = canvasTex(512, 700, () => {});
    const draw = (n) => { const c = tex.image, x = c.getContext('2d'), w = c.width, h = c.height; x.clearRect(0, 0, w, h);
      if (o.photo) { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); }
      const m = o.photo ? 26 : 0; x.fillStyle = '#fffdf3'; x.fillRect(m, m, w - 2 * m, h - 2 * m);
      x.strokeStyle = 'rgba(80,120,200,0.35)'; x.lineWidth = 2; for (let yy = m + 175; yy < h - m; yy += 96) { x.beginPath(); x.moveTo(m + 10, yy + 18); x.lineTo(w - m - 10, yy + 18); x.stroke(); }
      x.strokeStyle = 'rgba(220,60,60,0.45)'; x.beginPath(); x.moveTo(m + 70, m); x.lineTo(m + 70, h - m); x.stroke();
      x.fillStyle = '#1d2a5a'; x.font = `italic 800 56px Inter, sans-serif`; x.textAlign = 'left'; x.fillText(o.title || 'To buy', m + 90, m + 90);
      lines.forEach((l, i) => { const yy = m + 175 + i * 96; x.fillStyle = '#1d2a5a'; x.font = 'italic 700 54px Inter, sans-serif'; x.fillText(l, m + 100, yy);
        if (i <= n) { x.strokeStyle = TH.a1; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(w - m - 110, yy - 18); x.lineTo(w - m - 85, yy + 6); x.lineTo(w - m - 40, yy - 44); x.stroke(); } });
      tex.needsUpdate = true; };
    draw(-1);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(paperW, paperH * (700 / 700)), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.78, 0.76, 0.72), side: THREE.DoubleSide })); paper.add(sheet);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(paperW * 1.1, 0.06), glow(YEL, 1.2)); beam.position.z = 0.02; paper.add(beam);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(paperW * 1.1, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(0.6), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.z = 0.015; paper.add(halo);
    // cart: open frustum basket with glowing edges, handle, wheels
    const cart = new THREE.Group(); cart.position.set(0.62, 0.0, 0.1); cart.rotation.y = -0.45; cart.scale.setScalar(0.82); scene.add(cart);
    const bGeo = new THREE.CylinderGeometry(0.78, 0.55, 0.62, 4, 1, true); bGeo.rotateY(Math.PI / 4);
    const basket = new THREE.Mesh(bGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); basket.scale.set(1, 1, 0.75); basket.position.y = 0.78; cart.add(basket);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(bGeo), new THREE.LineBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(2.2), toneMapped: false })); edges.scale.copy(basket.scale); edges.position.copy(basket.position); cart.add(edges);
    for (let k = 1; k < 4; k++) { const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.55 + 0.23 * k / 4, 0.55 + 0.23 * k / 4, 0.001, 4)), new THREE.LineBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(1.2), toneMapped: false, transparent: true, opacity: 0.6 })); ring.rotation.y = Math.PI / 4; ring.scale.set(1, 1, 0.75); ring.position.y = 0.47 + 0.62 * k / 4; cart.add(ring); }
    const metal = glossy(0xc9ccd8, { metal: 1, rough: 0.25 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 12), metal); handle.rotation.x = Math.PI / 2; handle.position.set(-0.95, 1.22, 0); cart.add(handle);
    for (const z of [-0.45, 0.45]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 10), metal); bar.position.set(-0.8, 1.0, z); bar.rotation.z = 0.6; cart.add(bar); }
    for (const [x, z] of [[-0.45, -0.32], [-0.45, 0.32], [0.45, -0.32], [0.45, 0.32]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.035, 8, 20), new THREE.MeshStandardMaterial({ color: 0x111116 })); w.position.set(x, 0.1, z); cart.add(w); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), metal); leg.position.set(x, 0.3, z); cart.add(leg); }
    const lbl = o.cartLabel ? label(o.cartLabel, { size: 46, dot: TH.a1, scale: 0.003 }) : null; if (lbl) { scene.add(lbl); }
    // grocery props
    const mk = [
      () => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.32, 0.22, 2, 0.02), glossy(0xf4f4f8, { metal: 0.05, rough: 0.4 })); g.add(b); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.16, 0.12, 4), glossy(0x4c7dff, { metal: 0.1 })); top.rotation.y = Math.PI / 4; top.position.y = 0.22; g.add(top); return g; }, // milk carton
      () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.42, 0.12, 3, 0.04), glossy(0xe8c27a, { metal: 0.05, rough: 0.55 }))); const band = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.1, 0.125), glossy(SAF, { metal: 0.1 })); g.add(band); return g; }, // atta bag
      () => new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.16, 0.24, 3, 0.04), glossy(0xfff6e0, { metal: 0.0, rough: 0.5 })), // paneer block
      () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), glossy(YEL, { metal: 0.3, rough: 0.2 })); p.scale.set(1, 1.25, 0.45); g.add(p); return g; }, // chips packet
      () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 32), glossy(0x8a4b2a, { metal: 0.05, rough: 0.5 })); g.add(c); const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 32), glossy(0xfff0f5, { metal: 0, rough: 0.3 })); icing.position.y = 0.1; g.add(icing); const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), glossy(0xff3344)); cherry.position.y = 0.15; g.add(cherry); return g; }, // cake
      () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 20), glossy(0x3fbf6f, { metal: 0.2, rough: 0.15, extra: { transparent: true, opacity: 0.9 } })); g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.1, 12), glossy(0x3fbf6f)); n.position.y = 0.22; g.add(n); return g; }, // bottle
    ];
    const scanAt = o.scanAt ?? 0.4, gap = o.gap ?? 0.42, flyAt = o.flyAt ?? scanAt + 0.3, FLY = 0.75;
    const slots = [[-0.18, 0.62, -0.1], [0.15, 0.6, 0.08], [0.0, 0.7, 0.12], [-0.2, 0.78, 0.12], [0.2, 0.84, -0.1], [0.0, 0.92, -0.05]];
    const flyers = lines.map((_, i) => { const g = mk[i % mk.length](); scene.add(g); return g; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        paper.position.y = 1.78 + Math.sin(lt * 1.1) * 0.04; paper.rotation.y = 0.32 + Math.sin(lt * 0.6) * 0.05;
        const top0 = paperH / 2 - (175 + (o.photo ? 26 : 0)) / 700 * paperH, step = 96 / 700 * paperH;
        const sp = (lt - scanAt) / gap, row = Math.floor(sp);
        const by = sp < 0 ? paperH / 2 : Math.max(-paperH / 2, top0 - sp * step + step * 0.3);
        beam.position.y = by; halo.position.y = by; beam.visible = halo.visible = sp > -0.3 && row < lines.length + 0.5;
        const n = Math.min(lines.length - 1, row); if (n !== ticked) { ticked = n; draw(n); }
        paper.updateMatrixWorld(); cart.updateMatrixWorld();
        flyers.forEach((g, i) => {
          const t0 = flyAt + i * gap, a = clamp((lt - t0) / FLY), e = ease(a);
          const from = new THREE.Vector3(0.1, top0 - i * step, 0.08).applyMatrix4(paper.matrixWorld);
          const s = slots[i % slots.length], to = new THREE.Vector3(s[0], s[1], s[2]).applyMatrix4(cart.matrixWorld);
          const mid = from.clone().lerp(to, 0.5); mid.y += 0.9;
          const p1 = from.clone().lerp(mid, e), p2 = mid.clone().lerp(to, e); g.position.copy(p1.lerp(p2, e));
          g.visible = lt >= t0; g.scale.setScalar(lerp(0.4, 1, easeOut(a)) * 0.9);
          g.rotation.set(Math.sin(i) * 0.3 * (1 - e), lt * (1 - e) * 3 + i, (1 - e) * 0.8);
        });
        const filled = flyers.filter((_, i) => lt > flyAt + i * gap + FLY).length;
        cart.position.y = Math.sin(lt * 2) * 0.01 - (filled ? 0.02 * Math.max(0, 1 - ((lt - flyAt) % gap) * 6) : 0);
        edges.material.color.set(SAF).multiplyScalar(1.6 + filled * 0.25);
        if (lbl) { lbl.position.set(0.72, 2.4, 0.5); lbl.material.opacity = clamp((lt - flyAt - lines.length * gap) / 0.4); lbl.visible = lbl.material.opacity > 0; }
        const p = ease(lt / dur), ang = lerp(-0.22, 0.18, p);
        camera.position.set(Math.sin(ang) * lerp(6.6, 5.8, p), lerp(2.0, 2.3, p), Math.cos(ang) * lerp(6.6, 5.8, p)); camera.lookAt(0, 1.2, 0);
      },
    };
  },

  // petcollar (26 Dec 2026, Maven Pet reel): a stylised 3D dog (primitives only, an illustration) turns on a plinth. A small sensor pod sits under
  // its collar and pulses; a heartbeat (ECG) trace scrolls in a glass panel above it, a heart beats in time, and breath rings rise from the pod.
  // opts {podAt (pod lights up), ecgAt (trace appears), alertAt (pod turns red and pings: "something's off"), panelTitle, bpm, camFrom/camTo (orbit angles in degrees)}
  petcollar(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const dog = new THREE.Group(); dog.position.y = 0.02; scene.add(dog);
    const fur = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.6 });
    const fur2 = new THREE.MeshStandardMaterial({ color: 0xf3e2c8, roughness: 0.65, envMapIntensity: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1414, roughness: 0.3, metalness: 0.1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.75, 12, 28), fur); body.rotation.z = Math.PI / 2; body.position.set(0, 0.86, 0); dog.add(body);
    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.55, 10, 24), fur2); belly.rotation.z = Math.PI / 2; belly.position.set(0.02, 0.74, 0); dog.add(belly);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.42, 24), fur); neck.position.set(0.52, 1.12, 0); neck.rotation.z = -0.55; dog.add(neck);
    const headG = new THREE.Group(); headG.position.set(0.7, 1.38, 0); dog.add(headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 32, 24), fur); head.scale.set(1.05, 0.95, 0.92); headG.add(head);
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.2, 8, 20), fur2); snout.rotation.z = Math.PI / 2; snout.position.set(0.27, -0.07, 0); headG.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), dark); nose.position.set(0.43, -0.03, 0); headG.add(nose);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), dark); eye.position.set(0.2, 0.07, s * 0.15); headG.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.235, 0.09, s * 0.155); headG.add(glint);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 6, 14), new THREE.MeshStandardMaterial({ color: 0xa8703f, roughness: 0.6 })); ear.scale.set(1, 1, 0.4); ear.position.set(-0.05, 0.05, s * 0.27); ear.rotation.set(s * 0.35, 0, 0.25); headG.add(ear);
    }
    const legs = [];
    for (const [x, z] of [[0.42, 0.17], [0.42, -0.17], [-0.42, 0.17], [-0.42, -0.17]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.5, 6, 14), fur); l.position.set(x, 0.38, z); dog.add(l); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), fur2); paw.scale.set(1.25, 0.6, 1); paw.position.set(x + 0.04, 0.07, z); dog.add(paw); legs.push(l); }
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.72, 0.98, 0), new THREE.Vector3(-0.92, 1.18, 0), new THREE.Vector3(-0.95, 1.42, 0)]);
    const tailG = new THREE.Group(); tailG.position.set(-0.72, 0.98, 0); dog.add(tailG);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.06, 10), fur); tail.position.set(0.72, -0.98, 0); tailG.add(tail);
    // collar + sensor pod
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.045, 12, 48), glossy(TH.c3 ?? BLUE, { metal: 0.3, rough: 0.35 })); collar.position.set(0.6, 1.22, 0); collar.rotation.set(0, Math.PI / 2, 0.98); dog.add(collar);
    const pod = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.12, 0.07, 3, 0.025), glossy(0x1d1d28, { metal: 0.7, rough: 0.2 })); pod.position.set(0.74, 1.04, 0); pod.rotation.set(0, Math.PI / 2, 0.6); dog.add(pod);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), glow(SAF, 3)); led.position.set(0.785, 1.07, 0); dog.add(led);
    const podHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); podHalo.scale.setScalar(0.6); podHalo.position.copy(led.position); dog.add(podHalo);
    const pings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(2.5), transparent: true, opacity: 0, toneMapped: false })); m.position.copy(led.position); m.rotation.y = Math.PI / 2; dog.add(m); return m; });
    // plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, 0.08, 64), glossy(0x1a1a26, { metal: 0.8, rough: 0.25 })); plinth.position.y = -0.03; scene.add(plinth);
    const plRing = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.012, 8, 128), glow(SAF, 2)); plRing.rotation.x = Math.PI / 2; plRing.position.y = 0.02; scene.add(plRing);
    // ECG glass panel
    const panel = new THREE.Group(); panel.position.set(0, 2.08, 0); scene.add(panel);
    const PW = 1.6, PH = 0.55;
    panel.add(new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.03, 3, 0.06), new THREE.MeshPhysicalMaterial({ color: 0x101020, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1, depthWrite: false })));
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(PW, PH, 0.03)), new THREE.LineBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.7 })); panel.add(frame);
    const NP = 220, ecgPos = new Float32Array(NP * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ecgPos, 3));
    const ecg = new THREE.Line(eg, new THREE.LineBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(2.2), toneMapped: false, transparent: true })); ecg.position.z = 0.03; panel.add(ecg);
    const head2 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), glow(YEL, 4)); head2.position.z = 0.035; panel.add(head2);
    const heartS = new THREE.Shape(); heartS.moveTo(0, -0.18); heartS.bezierCurveTo(-0.05, -0.12, -0.2, -0.04, -0.2, 0.06); heartS.bezierCurveTo(-0.2, 0.15, -0.12, 0.2, -0.06, 0.2); heartS.bezierCurveTo(-0.02, 0.2, 0, 0.17, 0, 0.14); heartS.bezierCurveTo(0, 0.17, 0.02, 0.2, 0.06, 0.2); heartS.bezierCurveTo(0.12, 0.2, 0.2, 0.15, 0.2, 0.06); heartS.bezierCurveTo(0.2, -0.04, 0.05, -0.12, 0, -0.18);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(heartS, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x80122a, roughness: 0.35, metalness: 0.1 }));
    heart.position.set(PW / 2 + 0.25, 0, 0); panel.add(heart);
    const ttl = o.panelTitle ? label(o.panelTitle, { size: 40, dot: TH.a1, scale: 0.0026 }) : null; if (ttl) { ttl.position.set(0, PH / 2 + 0.18, 0); panel.add(ttl); }
    const bpm = (o.bpm || 92) / 60, beatPh = (x) => { const u = x % 1; return Math.exp(-Math.pow((u - 0.1) / 0.03, 2)) * 1.0 - Math.exp(-Math.pow((u - 0.15) / 0.025, 2)) * 0.35 + Math.exp(-Math.pow((u - 0.38) / 0.06, 2)) * 0.22; };
    const podAt = o.podAt ?? 0.6, ecgAt = o.ecgAt ?? 1.0, alertAt = o.alertAt;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        dog.rotation.y = -0.25 + Math.sin(lt * 0.35) * 0.18;
        body.scale.set(1, 1 + Math.sin(lt * 2.2) * 0.025, 1 + Math.sin(lt * 2.2) * 0.03); // breathing
        headG.rotation.z = Math.sin(lt * 0.9) * 0.06; headG.rotation.y = Math.sin(lt * 0.6) * 0.15;
        tailG.rotation.x = Math.sin(lt * 9) * 0.5;
        const on = clamp((lt - podAt) / 0.4), alert = alertAt != null && lt > alertAt ? clamp((lt - alertAt) / 0.3) : 0;
        const col = new THREE.Color(SAF).lerp(new THREE.Color(0xff3344), alert);
        led.material.color.copy(col).multiplyScalar(0.5 + on * 3 * (0.75 + 0.25 * Math.sin(lt * 8)));
        podHalo.material.color.copy(col); podHalo.material.opacity = on * (0.45 + 0.2 * Math.sin(lt * 6)) + alert * 0.3;
        pings.forEach((m, i) => { const k = ((lt * (alert ? 1.3 : 0.7) + i / 3) % 1); m.scale.setScalar(1 + k * (alert ? 3.2 : 2.2)); m.material.color.copy(col).multiplyScalar(2.5); m.material.opacity = on * (1 - k) * (alert ? 0.95 : 0.6); });
        const e = clamp((lt - ecgAt) / 0.5); panel.visible = e > 0; panel.scale.setScalar(0.6 + 0.4 * easeOut(e)); panel.position.y = 2.08 + Math.sin(lt * 1.2) * 0.04;
        ecg.material.opacity = e;
        const sweep = ((lt - ecgAt) * 0.45) % 1; // the write head sweeps left→right
        const rate = alert ? bpm * 1.7 : bpm;
        for (let i = 0; i < NP; i++) { const u = i / (NP - 1), x = -PW / 2 + 0.08 + u * (PW - 0.16); const tt = lt - (sweep - u) / 0.45 * (u <= sweep ? 1 : 1); const y = beatPh(tt * rate) * (PH * 0.62) - PH * 0.18; ecgPos.set([x, y, 0], i * 3); }
        eg.attributes.position.needsUpdate = true;
        const hi = Math.min(NP - 1, Math.floor(sweep * (NP - 1))); head2.position.set(ecgPos[hi * 3], ecgPos[hi * 3 + 1], 0.035);
        const beat = beatPh(lt * rate); heart.scale.setScalar(1 + beat * 0.35); heart.rotation.y = Math.sin(lt * 0.8) * 0.4;
        heart.material.emissive.set(0x80122a).multiplyScalar(1 + beat * 1.5);
        if (ttl) ttl.material.opacity = e;
        const p = ease(lt / dur), a = lerp((o.camFrom ?? 35) * Math.PI / 180, (o.camTo ?? -10) * Math.PI / 180, p), r = lerp(o.rFrom ?? 7.4, o.rTo ?? 6.6, p);
        camera.position.set(Math.sin(a) * r + 0.1, lerp(2.3, 1.9, p), Math.cos(a) * r); camera.lookAt(0.1, 1.35, 0);
        panel.quaternion.copy(camera.quaternion);
      },
    };
  },

  // chatorb (26 Dec 2026, Maven Pet reel): a question bubble drifts in and is swallowed by the AI orb; the orb thinks, then an answer bubble
  // rises out of it, built from data bars. A prop (default: a water bowl) sits under the orb. opts {q, a, qAt, aAt, prop:'bowl'|'none'}
  chatorb(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const orb = makeOrb(0.36); orb.position.set(0, 1.55, 0); scene.add(orb);
    const bubble = (text, w, mine) => { const lines = text.split('\n'); const H = 120 + lines.length * 78;
      const tex = canvasTex(1024, H, (x, W, Hh) => { rr(x, 8, 8, W - 16, Hh - 16, 56); x.fillStyle = mine ? 'rgba(245,245,250,0.97)' : 'rgba(16,16,32,0.94)'; x.fill(); x.lineWidth = 6; x.strokeStyle = mine ? 'rgba(255,255,255,1)' : TH.a1; x.stroke();
        x.fillStyle = mine ? '#141420' : '#ffffff'; x.font = FONT(800, 62); x.textAlign = 'left'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, 60, 60 + 40 + i * 78)); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / 1024), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); scene.add(m); return m; };
    const BW = o.bubbleW ?? 2.0, qb = bubble(o.q || 'Is she drinking more\nwater than usual?', BW, true), ab = bubble(o.a || 'Yes: about 30% more\nthan her normal week.', BW, false);
    let prop = null; if (o.prop !== 'none') { prop = SHAPES.bowl(); prop.children[1].material = new THREE.MeshStandardMaterial({ color: 0x4cb8ff, roughness: 0.15, metalness: 0.1, emissive: 0x0b3050 }); prop.position.set(0, 0.0, 0.3); prop.scale.setScalar(0.9); scene.add(prop); }
    const N = 60, sp = new Float32Array(N * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: YEL, size: 0.06, map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    const rs = rng(5), seeds = Array.from({ length: N }, () => [rs() * 6.28, 0.5 + rs() * 0.9, rs()]);
    const qAt = o.qAt ?? 0.3, aAt = o.aAt ?? 2.6;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt * (lt > qAt + 1.1 && lt < aAt ? 2.2 : 1));
        const p = ease(lt / dur), ang = lerp(0.3, -0.25, p);
        camera.position.set(Math.sin(ang) * lerp(6.4, 5.6, p), lerp(2.2, 1.9, p) + (o.lookY ?? 1.6) - 1.6, Math.cos(ang) * lerp(6.4, 5.6, p)); camera.lookAt(0, o.lookY ?? 1.6, 0); // lookY (29 Dec): raise to keep the answer bubble below the header
        // question: slides in from the left, hangs, then shrinks into the orb
        const qi = easeOut((lt - qAt) / 0.6), qo = ease((lt - qAt - 1.6) / 0.7);
        qb.visible = lt > qAt && qo < 1; qb.position.set(lerp(lerp(-2.4, -0.25, qi), 0, qo), lerp(2.75, 1.55, qo), lerp(0.4, 0, qo)); qb.scale.setScalar(lerp(1, 0.05, qo) * (0.85 + 0.15 * qi)); qb.material.opacity = qi;
        // thinking particles swirl around the orb
        const think = clamp((lt - qAt - 1.9) / 0.3) * (1 - clamp((lt - aAt) / 0.5));
        for (let i = 0; i < N; i++) { const s = seeds[i], a = s[0] + lt * (1.5 + s[2]), r = s[1] * (0.7 + 0.3 * Math.sin(lt * 3 + i)); sp.set([Math.cos(a) * r, 1.55 + Math.sin(a * 1.3) * 0.35 - (think > 0 ? 0 : 50), Math.sin(a) * r * 0.6], i * 3); } sg.attributes.position.needsUpdate = true;
        // answer: grows out of the orb and rises above it
        const ai = easeOut((lt - aAt) / 0.7); ab.visible = lt > aAt; ab.position.set(lerp(0, 0.2, ai), lerp(1.55, 2.85, ai), lerp(0, 0.35, ai)); ab.scale.setScalar(lerp(0.05, 1, ai)); ab.material.opacity = ai;
        qb.quaternion.copy(camera.quaternion); ab.quaternion.copy(camera.quaternion);
        if (prop) { prop.rotation.y = lt * 0.3; prop.position.y = Math.sin(lt * 1.4) * 0.03; }
      },
    };
  },

  // ---------- AirDrop scenes (27 Dec 2026, Christmas-card AirDrop reel). Generic devices, no logos. ----------
  // airdropcard: a laptop fires a glowing Christmas card along an arc to a phone; the card lands, unfolds, the phone's padlock
  // springs open and the phone turns red with alarm rings. opts {flyAt, landAt, openAt, camFrom, camTo}
  airdropcard(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const lap = makeMiniLaptop(); lap.position.set(-0.85, 0.02, -0.7); lap.rotation.y = 0.5; scene.add(lap);
    const ph = makeLockPhone(); ph.position.set(0.75, 1.15, 0.1); ph.rotation.y = -0.35; scene.add(ph);
    const card = makeXmasCard(); scene.add(card);
    const trail = sparkTrail(scene, 70);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.015, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3344).multiplyScalar(2.2), transparent: true, opacity: 0, toneMapped: false })); m.position.copy(ph.position); m.rotation.y = -0.35; scene.add(m); return m; });
    const flyAt = o.flyAt ?? 0.8, landAt = o.landAt ?? 2.6, openAt = o.openAt ?? 3.2;
    const P0 = new THREE.Vector3(-0.85, 1.0, -0.4), P2 = new THREE.Vector3(0.65, 1.45, 0.55), P1 = new THREE.Vector3(-0.1, 3.0, 0.3);
    const curve = new THREE.QuadraticBezierCurve3(P0, P1, P2);
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); lap.userData.tick(lt);
        const f = ease(clamp((lt - flyAt) / (landAt - flyAt)));
        const pos = curve.getPoint(f); card.position.copy(pos); card.visible = lt > flyAt - 0.3;
        card.scale.setScalar(lt < flyAt ? easeOut((lt - flyAt + 0.3) / 0.3) * 0.7 : lerp(0.7, 0.85, f));
        card.rotation.set(Math.sin(lt * 2) * 0.15, lerp(0.6, -0.3, f) + (1 - f) * lt * 1.5 * (f < 1 ? 1 : 0), Math.sin(lt * 3) * 0.1 * (1 - f));
        if (lt > landAt) { const s = easeOut((lt - landAt) / 0.6); card.position.set(lerp(P2.x, -0.1, s), lerp(P2.y, 2.55, s), lerp(P2.z, 1.2, s)); card.scale.setScalar(lerp(0.85, 1.05, s)); card.rotation.set(0, lerp(-0.3, 0.05, s), 0); }
        card.userData.open(ease(clamp((lt - openAt) / 0.7)), lt);
        trail.tick(lt, f > 0 && f < 1 ? pos : null);
        const brk = clamp((lt - openAt - 0.3) / 0.4); ph.userData.set(brk, lt);
        rings.forEach((m, i) => { const k = ((lt * 0.9 + i / 3) % 1); m.scale.setScalar(0.6 + k * 1.6); m.material.opacity = brk * (1 - k) * 0.8; });
        const p = ease(lt / dur), a = lerp((o.camFrom ?? -25) * Math.PI / 180, (o.camTo ?? 18) * Math.PI / 180, p), r = lerp(8.4, 7.4, p);
        camera.position.set(Math.sin(a) * r, lerp(2.6, 2.2, p), Math.cos(a) * r); camera.lookAt(0, 1.6, 0);
      },
    };
  },

  // disguise: a holographic phone outline wraps around the laptop like a mask; a 'Contacts Only' gate scans it, turns green
  // and lets the card glide through to the phone. opts {maskAt, scanAt, passAt, gateText}
  disguise(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const lap = makeMiniLaptop(); lap.position.set(-1.2, 0.02, 0); lap.rotation.y = 0.35; lap.scale.setScalar(0.8); scene.add(lap);
    const holo = new THREE.Group(); holo.position.set(-1.2, 1.35, 0.35); scene.add(holo);
    const hm = new THREE.LineBasicMaterial({ color: new THREE.Color(TH.c3 ?? BLUE).multiplyScalar(2.2), transparent: true, opacity: 0, toneMapped: false });
    const hp = new THREE.LineSegments(new THREE.EdgesGeometry(new RoundedBoxGeometry(0.9, 1.85, 0.12, 3, 0.14)), hm); holo.add(hp);
    const hfill = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.85, 0.12, 3, 0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.c3 ?? BLUE).multiplyScalar(0.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); holo.add(hfill);
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.03), glow(TH.c3 ?? BLUE, 3)); scan.position.z = 0.08; holo.add(scan);
    const tag = label(o.maskText || 'Your iPhone?', { size: 46, dot: TH.a1, scale: 0.003 }); tag.position.set(-1.0, 2.6, 0.6); scene.add(tag);
    // gate
    const gate = new THREE.Group(); gate.position.set(0.15, 0, 0.2); scene.add(gate);
    const gMat = glossy(0x2a2a36, { metal: 0.8, rough: 0.3 });
    for (const s of [-1, 1]) { const pil = new THREE.Mesh(new RoundedBoxGeometry(0.08, 2.6, 0.08, 2, 0.03), gMat); pil.position.set(0, 1.3, s * 0.85); gate.add(pil); }
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.08, 1.78, 2, 0.03), gMat); top.position.set(0, 2.6, 0); gate.add(top);
    gate.rotation.y = -0.2;
    const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3344), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), beamMat); beam.position.set(0, 1.3, 0); beam.rotation.y = Math.PI / 2; gate.add(beam);
    const gtxt = label(o.gateText || 'Contacts Only', { size: 44, dot: '#ff4455', scale: 0.0028 }); gtxt.position.set(0.15, 3.05, 0.25); scene.add(gtxt);
    const okTxt = label('Trusted ✓', { size: 44, dot: '#33dd77', scale: 0.0028 }); okTxt.position.set(0.15, 3.05, 0.25); scene.add(okTxt);
    const ph = makeLockPhone(); ph.position.set(1.25, 1.1, -0.1); ph.rotation.y = -0.5; ph.scale.setScalar(0.8); scene.add(ph);
    const card = makeXmasCard(); card.scale.setScalar(0.55); scene.add(card);
    const maskAt = o.maskAt ?? 0.6, scanAt = o.scanAt ?? 2.4, passAt = o.passAt ?? 4.2;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); lap.userData.tick(lt);
        const m = easeOut(clamp((lt - maskAt) / 0.8));
        hm.opacity = m * (0.85 + 0.15 * Math.sin(lt * 9)); hfill.material.opacity = m * 0.18; holo.scale.setScalar(lerp(1.5, 1, m)); holo.rotation.y = 0.35 + (1 - m) * 1.5;
        scan.position.y = Math.sin(lt * 2.4) * 0.85; scan.visible = m > 0.1; tag.material.opacity = clamp((lt - maskAt - 0.5) / 0.4);
        const sc = clamp((lt - scanAt) / 0.8); beamMat.color.set(0xff3344).lerp(new THREE.Color(0x33dd77), sc); beamMat.opacity = 0.18 + 0.08 * Math.sin(lt * 7) + sc * 0.08;
        gtxt.material.opacity = 1 - clamp((lt - scanAt - 0.3) / 0.3); okTxt.material.opacity = clamp((lt - scanAt - 0.3) / 0.3);
        const f = ease(clamp((lt - passAt) / 1.6));
        card.visible = lt > passAt - 0.3; card.position.set(lerp(-1.1, 1.15, f), 1.45 + Math.sin(f * Math.PI) * 0.6, lerp(0.5, -0.05, f)); card.rotation.set(0, lerp(0.8, -0.5, f), Math.sin(lt * 3) * 0.1);
        card.userData.open(clamp((lt - passAt - 1.7) / 0.6), lt);
        ph.userData.set(clamp((lt - passAt - 2.0) / 0.4), lt);
        const p = ease(lt / dur), a = lerp(-0.12, 0.22, p), r = lerp(10.6, 9.6, p);
        camera.position.set(Math.sin(a) * r, lerp(2.9, 2.4, p), Math.cos(a) * r); camera.lookAt(0, 1.5, 0);
        tag.quaternion.copy(camera.quaternion);
      },
    };
  },

  // rearphone: a generic phone on a turntable turns round to show a small second screen on its back next to two big lenses;
  // the rear screen wakes and cycles a clock / selfie-countdown. opts {wakeAt, chipText}
  rearphone(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(38);
    const ph = new THREE.Group(); ph.position.y = 1.65; scene.add(ph);
    ph.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, 3.1, 0.18, 6, 0.2), glossy(0x23232e, { metal: 0.85, rough: 0.22 })));
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.9), new THREE.MeshBasicMaterial({ map: canvasTex(270, 580, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, TH.a1); g.addColorStop(1, '#101030'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), toneMapped: false, color: new THREE.Color(0.6, 0.6, 0.6) }));
    front.position.z = 0.095; ph.add(front);
    const island = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.95, 0.08, 4, 0.18), glossy(0x30303e, { metal: 0.95, rough: 0.18 })); island.position.set(0, 0.92, -0.12); ph.add(island);
    for (const [dx, dy, r] of [[-0.36, 1.08, 0.2], [-0.36, 0.7, 0.17]]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.06, 40), glossy(0xb8b8c8, { metal: 1, rough: 0.15 })); ring.rotation.x = Math.PI / 2; ring.position.set(dx, dy, -0.17); ph.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.07, 40), new THREE.MeshPhysicalMaterial({ color: 0x05050c, metalness: 1, roughness: 0.04, clearcoat: 1 })); lens.rotation.x = Math.PI / 2; lens.position.set(dx, dy, -0.185); ph.add(lens);
    }
    const rtex = canvasTex(360, 480, () => {});
    const rs = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshBasicMaterial({ map: rtex, toneMapped: false })); rs.rotation.y = Math.PI; rs.position.set(0.25, 0.92, -0.165); ph.add(rs);
    const drawRear = (t, on) => { const { x } = rtex.userData, w = 360, h = 480; x.fillStyle = '#050508'; x.fillRect(0, 0, w, h); if (on <= 0) return;
      x.globalAlpha = on; const mode = Math.floor(t / 2.2) % 2;
      if (mode === 0) { x.fillStyle = '#fff'; x.font = FONT(900, 120); x.textAlign = 'center'; x.fillText('7:07', w / 2, 210); x.fillStyle = TH.a1; x.font = FONT(800, 40); x.fillText('JAN 7', w / 2, 290); x.fillStyle = 'rgba(255,255,255,0.75)'; rr(x, 40, 350, w - 80, 80, 30); x.fill(); x.fillStyle = '#111'; x.font = FONT(800, 34); x.fillText('🔔 1 notification', w / 2, 402); }
      else { const n = 3 - Math.floor((t % 2.2) / 0.73); x.strokeStyle = TH.a1; x.lineWidth = 14; x.beginPath(); x.arc(w / 2, h / 2, 130, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.font = FONT(900, 170); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, n)), w / 2, h / 2 + 6); x.textBaseline = 'alphabetic'; x.font = FONT(800, 34); x.fillText('SELFIE', w / 2, 70); }
      x.globalAlpha = 1; rtex.needsUpdate = true; };
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glowS.scale.setScalar(1.6); glowS.position.set(0.25, 0.92, -0.3); ph.add(glowS);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 0.1, 64), glossy(0x1a1a26, { metal: 0.8, rough: 0.25 })); plinth.position.y = 0.0; scene.add(plinth);
    const plRing = new THREE.Mesh(new THREE.TorusGeometry(1.17, 0.012, 8, 128), glow(SAF, 2)); plRing.rotation.x = Math.PI / 2; plRing.position.y = 0.06; scene.add(plRing);
    const wakeAt = o.wakeAt ?? 1.6;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        const turn = ease(clamp(lt / (wakeAt + 0.2)));
        ph.rotation.y = lerp(0.5, Math.PI - 0.35, turn) + Math.sin(lt * 0.6) * 0.12; ph.position.y = 1.65 + Math.sin(lt * 1.3) * 0.04;
        const on = clamp((lt - wakeAt) / 0.4); drawRear(lt - wakeAt, on); glowS.material.opacity = on * (0.35 + 0.1 * Math.sin(lt * 4));
        plRing.rotation.z = lt * 0.5;
        const p = ease(lt / dur); camera.position.set(lerp(1.4, -0.9, p), lerp(2.3, 2.0, p), lerp(9.4, 8.4, p)); camera.lookAt(0, 1.55, 0);
      },
    };
  },

  // hotjet (28 Dec 2026, vivo Y32 5G reel): a generic phone (illustration, no logo) stands on a plinth while two nozzles blast it
  // with hot water jets; spray splashes off, steam rises, and the screen stays lit. mode:'drop' first drops the phone flat onto
  // the floor (it bounces twice, a shock ring spreads), then it stands up before the jets start.
  // opts {mode:'jet'|'drop', jetAt, dropAt, standAt, screenTop, screenBig, screenSub, camFrom, camTo}
  hotjet(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const ph = new THREE.Group(); scene.add(ph);
    const PW = 0.92, PH = 1.9;
    ph.add(new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.1, 4, 0.13), glossy(0x1b1b26, { metal: 0.85, rough: 0.18 })));
    const scr = canvasTex(512, 1060, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, TH.a2 || '#ffd60a'); g.addColorStop(1, TH.a1 || '#ff8a1f'); x.fillStyle = '#0b0b16'; x.fillRect(0, 0, w, h);
      x.globalAlpha = 0.35; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = FONT(800, 46); x.fillText(o.screenTop || '9:41', w / 2, 140);
      // battery icon
      rr(x, w / 2 - 110, 330, 220, 380, 34); x.lineWidth = 18; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.fillRect(w / 2 - 45, 300, 90, 30);
      rr(x, w / 2 - 82, 360, 164, 322, 18); x.fillStyle = TH.a1 || '#ff8a1f'; x.fill();
      x.fillStyle = '#fff'; x.font = FONT(900, 92); x.fillText(o.screenBig || '100%', w / 2, 850);
      x.font = FONT(700, 40); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillText(o.screenSub || '', w / 2, 920);
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.08, PH - 0.08), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); face.position.z = 0.051; ph.add(face);
    const cams = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.04, 3, 0.08), glossy(0x2a2a38, { metal: 0.9 })); cams.position.set(-0.2, 0.68, -0.07); ph.add(cams);
    // plinth + floor ring
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.18, 0.1, 64), glossy(0x1a1a26, { metal: 0.8, rough: 0.25 })); plinth.position.y = 0.05; scene.add(plinth);
    const plRing = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.012, 8, 128), glow(SAF, 2)); plRing.rotation.x = Math.PI / 2; plRing.position.y = 0.1; scene.add(plRing);
    const shock = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(2.4), transparent: true, opacity: 0, toneMapped: false })); shock.rotation.x = Math.PI / 2; shock.position.y = 0.12; scene.add(shock);
    // nozzles
    const nozzles = [-1, 1].map((s) => { const n = new THREE.Group(); n.position.set(s * 1.75, 2.15, 0.55); n.lookAt(0, 1.3, 0.05);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.55, 24), glossy(0xc9c9d8, { metal: 1, rough: 0.15 })); b.rotation.x = Math.PI / 2; n.add(b);
      const tip = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 24), glow(SAF, 2)); tip.position.z = 0.28; n.add(tip);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -0.27), new THREE.Vector3(0, 0.2, -0.8), new THREE.Vector3(0, -1.2, -1.3), new THREE.Vector3(0, -2.2, -1.2)]), 24, 0.045, 8), glossy(0x30303e, { metal: 0.4, rough: 0.5 })); n.add(hose);
      scene.add(n); return n; });
    // water jets + splash + steam as one particle cloud each
    const water = new THREE.Color(0xbfe6ff), N = 900, wp = new Float32Array(N * 3), r = rng(11);
    const wd = Array.from({ length: N }, () => [r(), r(), r(), r(), r()]);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    const wpts = new THREE.Points(wg, new THREE.PointsMaterial({ color: water.clone().multiplyScalar(1.8), size: 0.075, map: softDot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(wpts);
    const hitP = new THREE.Vector3(0, 1.3, 0.08);
    const cores = nozzles.map((n, i) => { const from = n.position.clone().multiplyScalar(0.9), dir = hitP.clone().sub(from), L = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.022, L, 16, 1, true), new THREE.MeshBasicMaterial({ color: water.clone().multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.position.copy(from).add(dir.clone().multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); scene.add(m); return m; });
    const SN = 70, sp = new Float32Array(SN * 3), sd = Array.from({ length: SN }, () => [r(), r(), r(), r()]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const steam = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, map: softDot(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); scene.add(steam);
    const drop = o.mode === 'drop', dropAt = o.dropAt ?? 0.3, standAt = o.standAt ?? 2.2, jetAt = o.jetAt ?? (drop ? 3.0 : 0.8);
    const bounce = (u) => { // height above floor after release, two bounces
      const g = 9.8, h0 = 2.6, t1 = Math.sqrt(2 * h0 / g); if (u < t1) return h0 - 0.5 * g * u * u;
      const v1 = g * t1 * 0.38, t2 = 2 * v1 / g; if (u < t1 + t2) { const q = u - t1; return v1 * q - 0.5 * g * q * q; }
      const v2 = v1 * 0.35, t3 = 2 * v2 / g; if (u < t1 + t2 + t3) { const q = u - t1 - t2; return v2 * q - 0.5 * g * q * q; } return 0; };
    const impactT = dropAt + Math.sqrt(2 * 2.6 / 9.8);
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt);
        if (drop) {
          const st = ease(clamp((lt - standAt) / 0.9));
          const yFlat = 0.16 + (lt < dropAt ? 2.6 : bounce(lt - dropAt));
          ph.position.set(0, lerp(yFlat, 1.12, st), 0);
          ph.rotation.set(lerp(-Math.PI / 2 + 0.05, 0, st), lerp(0.5, -0.25, st) + (lt < impactT ? (impactT - lt) * 1.2 : 0), lerp(0.15, 0, st));
          const k = clamp((lt - impactT) / 0.8); shock.material.opacity = lt > impactT ? (1 - k) * 0.9 : 0; shock.scale.setScalar(1 + k * 3);
        } else {
          ph.position.set(0, 1.12 + Math.sin(lt * 1.2) * 0.03, 0); ph.rotation.set(0, lerp(-0.45, 0.35, ease(lt / dur)), 0); shock.material.opacity = 0;
        }
        const on = clamp((lt - jetAt) / 0.35);
        nozzles.forEach((n, i) => { n.children[1].material.color.set(SAF).multiplyScalar(1 + on * 2.5 * (0.8 + 0.2 * Math.sin(lt * 20 + i))); });
        const hit = new THREE.Vector3(0, 1.3, 0.08);
        for (let i = 0; i < N; i++) { const d = wd[i], side = i % 2 ? 1 : -1, nz = nozzles[i % 2].position;
          if (i < N * 0.62) { const u = (d[0] + lt * (2.2 + d[1])) % 1; // jet: nozzle -> phone, slight spread
            wp.set([lerp(nz.x * 0.86, hit.x + side * 0.12, u) + (d[2] - 0.5) * 0.12 * u, lerp(nz.y - 0.05, hit.y, u) + (d[3] - 0.5) * 0.18 * u, lerp(nz.z * 0.9, hit.z, u) + (d[4] - 0.5) * 0.1 * u], i * 3);
          } else { const u = (d[0] + lt * (1.3 + d[1])) % 1; // splash: from phone outward and down
            const a = d[2] * Math.PI * 2; wp.set([hit.x + Math.cos(a) * (0.3 + u * 1.3) * (0.4 + d[3]), hit.y + (d[4] - 0.3) * 1.2 * u - 2.2 * u * u, hit.z + 0.15 + Math.abs(Math.sin(a)) * u * 0.9], i * 3); } }
        wg.attributes.position.needsUpdate = true; wpts.material.opacity = on * 0.95; cores.forEach((m, i) => { m.material.opacity = on * (0.45 + 0.15 * Math.sin(lt * 37 + i * 2)); });
        for (let i = 0; i < SN; i++) { const d = sd[i], u = (d[0] + lt * (0.18 + d[1] * 0.12)) % 1; sp.set([(d[2] - 0.5) * 1.6 + Math.sin(lt + i) * 0.15 * u, 1.0 + u * 2.4, (d[3] - 0.5) * 0.9 + 0.2], i * 3); }
        sg.attributes.position.needsUpdate = true; steam.material.opacity = clamp((lt - jetAt - 0.4) / 1.2) * 0.1;
        const p = ease(lt / dur), a = lerp((o.camFrom ?? -22) * Math.PI / 180, (o.camTo ?? 16) * Math.PI / 180, p), rr2 = lerp(o.r0 ?? 7.6, o.r1 ?? 6.4, p);
        camera.position.set(Math.sin(a) * rr2, lerp(drop ? 2.9 : 2.4, 2.1, p), Math.cos(a) * rr2); camera.lookAt(0, drop ? lerp(0.9, 1.25, p) : 1.3, 0);
      },
    };
  },

  // carvoice (28 Dec 2026, Tesla FSD 15.2 + Grok): a generic car (illustration, no logo) waits on a road; the AI orb above it
  // hears a spoken command (a speech bubble + sound rings), then the headlights flare and the car drives off down the road
  // (the road streams past, wheels spin, speed streaks). opts {say, sayAt, goAt, camFrom, camTo}
  carvoice(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const roadTex = canvasTex(128, 512, (x, w, h) => { x.fillStyle = '#121219'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f4f8'; for (let y = 0; y < h; y += 128) x.fillRect(w / 2 - 5, y, 10, 64); x.fillStyle = TH.a1 || '#ff8a1f'; x.fillRect(6, 0, 6, h); x.fillRect(w - 12, 0, 6, h); });
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 8);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 40), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55, metalness: 0.1 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.015, -12); scene.add(road);
    const car = new THREE.Group(); scene.add(car);
    const paint = glossy(TH.c3 ?? BLUE, { metal: 0.55, rough: 0.2 });
    const bodyS = new THREE.Shape(); [[-1.15, 0.18], [1.15, 0.18], [1.2, 0.42], [1.05, 0.58], [-1.1, 0.6], [-1.2, 0.4]].forEach(([a, b], i) => (i ? bodyS.lineTo(a, b) : bodyS.moveTo(a, b)));
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(bodyS, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4 }), paint); body.position.z = -0.5; car.add(body);
    const cabS = new THREE.Shape(); [[-0.75, 0.6], [0.55, 0.6], [0.2, 0.98], [-0.55, 0.98]].forEach(([a, b], i) => (i ? cabS.lineTo(a, b) : cabS.moveTo(a, b)));
    const cab = new THREE.Mesh(new THREE.ExtrudeGeometry(cabS, { depth: 0.82, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: 0x0c0c18, metalness: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 })); cab.position.z = -0.41; car.add(cab);
    const wheels = [[0.72, 0.6], [0.72, -0.6], [-0.72, 0.6], [-0.72, -0.6]].map(([x, z]) => { const w = new THREE.Group(); w.position.set(x, 0.22, z);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 32), new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: 0.8 })); tyre.rotation.x = Math.PI / 2; w.add(tyre);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.19, 6), glossy(0xc9c9d8, { metal: 1 })); hub.rotation.x = Math.PI / 2; w.add(hub); car.add(w); return w; });
    const lamps = [0.32, -0.32].map((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.26), glow(0xffffff, 1)); m.position.set(1.27, 0.44, z); car.add(m); return m; });
    const tails = [0.32, -0.32].map((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), glow(0xff2a3a, 2)); m.position.set(-1.27, 0.46, z); car.add(m); return m; });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4d6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); beam.rotation.z = Math.PI / 2; beam.position.set(2.85, 0.4, 0); car.add(beam);
    car.rotation.y = Math.PI / 2; // nose points down the road (-z)
    const orb = makeOrb(0.26); orb.position.set(0, 2.0, 0); scene.add(orb);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(2.4), transparent: true, opacity: 0, toneMapped: false })); m.position.copy(orb.position); scene.add(m); return m; });
    const say = o.say || '"Start self-driving"';
    const bTex = canvasTex(1024, 220, (x, W, Hh) => { rr(x, 8, 8, W - 16, Hh - 16, 60); x.fillStyle = 'rgba(245,245,250,0.97)'; x.fill(); x.lineWidth = 6; x.strokeStyle = TH.a1 || '#ff8a1f'; x.stroke(); x.fillStyle = '#141420'; x.font = FONT(900, 84); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(say, W / 2, Hh / 2 + 4); });
    const bubble = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9 * 220 / 1024), new THREE.MeshBasicMaterial({ map: bTex, transparent: true, toneMapped: false, depthWrite: false })); bubble.position.set(0, 2.78, 0.2); bubble.renderOrder = 10; bubble.material.depthTest = false; scene.add(bubble);
    const NS = 90, sp = new Float32Array(NS * 6), r = rng(21), sd = Array.from({ length: NS }, () => [(r() - 0.5) * 6, r() * 2.2, r(), 0.4 + r() * 1.2]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: new THREE.Color(YEL).multiplyScalar(1.6), transparent: true, opacity: 0, toneMapped: false })); scene.add(streaks);
    const sayAt = o.sayAt ?? 1.0, goAt = o.goAt ?? 3.4;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt * (lt > sayAt && lt < goAt ? 2 : 1)); orb.position.y = 2.0 + Math.sin(lt * 1.4) * 0.05;
        const b = clamp((lt - sayAt) / 0.4); bubble.visible = b > 0; bubble.material.opacity = b * (1 - clamp((lt - goAt - 1.2) / 0.5)); bubble.scale.setScalar(0.6 + 0.4 * easeOut(b)); 
        rings.forEach((m, i) => { const k = ((lt * 1.1 + i / 3) % 1), act = lt > sayAt && lt < goAt + 0.6 ? 1 : 0; m.scale.setScalar(1 + k * 1.3); m.material.opacity = act * (1 - k) * 0.6; m.quaternion.copy(camera.quaternion); });
        const go = clamp((lt - goAt) / 1.2), spd = easeOut(go) * 3.2; // road speed
        const dist = lt > goAt ? (lt - goAt) * spd : 0;
        roadTex.offset.y = dist * 0.2;
        wheels.forEach((w) => { w.rotation.z = -dist / 0.22; });
        car.position.set(0, 0.02 + (go > 0 && go < 1 ? Math.sin(lt * 30) * 0.004 : 0), -easeOut(go) * 0.6);
        const lampK = go > 0 ? 1 + easeOut(go) * 4 : 1; lamps.forEach((m) => m.material.color.setScalar(lampK)); beam.material.opacity = easeOut(go) * 0.16;
        for (let i = 0; i < NS; i++) { const d = sd[i], z = ((d[2] * 20 + lt * 10 * spd * 0.3) % 20) - 14; sp.set([d[0] < 0 ? d[0] - 1.8 : d[0] + 1.8, d[1] + 0.1, z, d[0] < 0 ? d[0] - 1.8 : d[0] + 1.8, d[1] + 0.1, z + d[3] * spd * 0.3], i * 6); }
        sg.attributes.position.needsUpdate = true; streaks.material.opacity = easeOut(go) * 0.7;
        const p = ease(lt / dur), a = lerp((o.camFrom ?? 35) * Math.PI / 180, (o.camTo ?? 160) * Math.PI / 180, p), rr2 = lerp(8.0, 7.2, p);
        camera.position.set(Math.sin(a) * rr2, lerp(2.9, 2.3, p), Math.cos(a) * rr2 - 0.3); camera.lookAt(0, 1.6, -0.3);
        bubble.quaternion.copy(camera.quaternion); bubble.position.copy(orb.position).add(camera.position.clone().sub(orb.position).normalize().multiplyScalar(1.6)).add(new THREE.Vector3(0, 0.42, 0)); rings.forEach((m) => m.quaternion.copy(camera.quaternion));
      },
    };
  },

  // ---------- fitness band scenes (29 Dec 2026, Gabit Band reel). Generic screenless band, no logos. ----------
  // fitband: a screenless fitness band stands on a glowing plinth and turns; the sensor windows under the pod pulse green with the
  // heartbeat and pulse rings spread from the pod. opts {spin, camFrom, camTo, rFrom, rTo, pulseAt, bpm}
  fitband(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const band = makeBand(); band.position.set(0, 1.25, 0); scene.add(band);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 0.1, 64), glossy(0x1a1a26, { metal: 0.8, rough: 0.25 })); plinth.position.y = 0.04; scene.add(plinth);
    const plRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.012, 8, 128), glow(SAF, 2)); plRing.rotation.x = Math.PI / 2; plRing.position.y = 0.1; scene.add(plRing);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 1.2, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(SAF).multiplyScalar(0.5), transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); beam.position.y = 0.7; scene.add(beam);
    const pings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3dff8a).multiplyScalar(2), transparent: true, opacity: 0, toneMapped: false })); m.position.copy(band.position); scene.add(m); return m; });
    const bpm = (o.bpm || 72) / 60, pulseAt = o.pulseAt ?? 0.6;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        band.rotation.y = (o.spin ?? 0.45) * lt - 0.6; band.position.y = 1.25 + Math.sin(lt * 1.1) * 0.05; band.rotation.z = Math.sin(lt * 0.7) * 0.05;
        const on = clamp((lt - pulseAt) / 0.4), beat = beatShape(lt * bpm);
        band.userData.tick(lt, on * (0.35 + beat));
        pings.forEach((m, i) => { const k = ((lt * 0.6 + i / 3) % 1); m.scale.setScalar(0.85 + k * 0.7); m.material.opacity = on * (1 - k) * 0.35; m.position.y = band.position.y; m.quaternion.copy(camera.quaternion); });
        beam.material.opacity = 0.08 + on * 0.05 + beat * 0.04;
        const a = lerp((o.camFrom ?? 30) * Math.PI / 180, (o.camTo ?? -20) * Math.PI / 180, p), r = lerp(o.rFrom ?? 6.4, o.rTo ?? 5.0, p);
        camera.position.set(Math.sin(a) * r, lerp(2.3, 1.75, p), Math.cos(a) * r); camera.lookAt(0, 1.25, 0);
      },
    };
  },

  // bandsensors: close-up under the band's pod: its green sensor windows light up and send beams out to 3D icons that pop in one by one
  // around the band (heart, sleep moon, stress wave, recovery ring). opts {icons:['heart','moon','wave','ring'], iconAt:[...]}
  bandsensors(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(42);
    const band = makeBand(); band.position.set(0, 1.5, 0); band.rotation.set(0, 0, 0); scene.add(band);
    const icons = (o.icons || ['heart', 'moon', 'wave', 'ring']).map((k, i, arr) => {
      const g = makeHealthIcon(k); const a = -Math.PI / 2 + (i - (arr.length - 1) / 2) * 0.95; g.userData.a = a; scene.add(g);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: new THREE.Color(0x3dff8a).multiplyScalar(1.8), transparent: true, opacity: 0, toneMapped: false })); scene.add(line); g.userData.line = line;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), glow(0x3dff8a, 3)); scene.add(dot); g.userData.dot = dot;
      return g;
    });
    const iconAt = o.iconAt || [0.8, 1.6, 2.4, 3.2];
    const src = new THREE.Vector3();
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        band.rotation.y = lerp(-0.5, 0.5, p); band.rotation.x = lerp(0.1, -0.05, p); band.position.y = 1.5 + Math.sin(lt * 1.2) * 0.04;
        const beat = beatShape(lt * 1.2); band.userData.tick(lt, 0.4 + beat);
        band.userData.sensor.getWorldPosition(src);
        icons.forEach((g, i) => {
          const s = easeOut(clamp((lt - iconAt[i]) / 0.5)), a = g.userData.a + Math.sin(lt * 0.5) * 0.06;
          const R = 1.45; g.position.set(Math.cos(a) * R * 0.9, 1.5 + 1.05 - Math.abs(i - (icons.length - 1) / 2) * 0.32 + Math.sin(lt * 1.5 + i) * 0.04, 0.25 + Math.sin(a) * 0.2);
          g.position.y = 1.5 + [0.8, 1.05, 1.05, 0.8, 0.95][i % 5] + Math.sin(lt * 1.5 + i) * 0.04;
          g.position.x = (i - (icons.length - 1) / 2) * 0.6;
          g.scale.setScalar(Math.max(0.001, s) * (1 + (g.userData.kind === 'heart' ? beat * 0.25 : 0)));
          g.rotation.y = Math.sin(lt * 0.9 + i) * 0.4; g.userData.tick?.(lt);
          const pos = g.userData.line.geometry.attributes.position; pos.setXYZ(0, src.x, src.y, src.z); pos.setXYZ(1, g.position.x, g.position.y - 0.25, g.position.z); pos.needsUpdate = true;
          g.userData.line.material.opacity = s * 0.7;
          const k = ((lt * 0.9 + i * 0.25) % 1); g.userData.dot.position.lerpVectors(src, new THREE.Vector3(g.position.x, g.position.y - 0.25, g.position.z), k); g.userData.dot.visible = s > 0.5;
        });
        const a = lerp(0.35, -0.3, p), r = lerp(6.0, 5.1, p);
        camera.position.set(Math.sin(a) * r, lerp(1.2, 1.5, p), Math.cos(a) * r); camera.lookAt(0, 1.85, 0);
      },
    };
  },

  // billshred: monthly membership bills drop one by one into a glowing shredder and come out as falling strips, while the band
  // turns on a small plinth beside it untouched. opts {billText, gap, firstAt, n}
  billshred(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(42);
    const SX = -0.5, shred = new THREE.Group(); shred.position.set(SX, 0, 0); scene.add(shred);
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.9, 0.7, 4, 0.08), glossy(0x1d1d2a, { metal: 0.75, rough: 0.3 })); body.position.y = 0.45; shred.add(body);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.08), glow(SAF, 3)); slot.position.set(0, 0.905, 0); shred.add(slot);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.05), glow(YEL, 1.5)); teeth.position.set(0, 0.02, 0.37); shred.add(teeth);
    const billTex = canvasTex(400, 480, (x, w, h) => { x.fillStyle = '#f4f4f8'; rr(x, 0, 0, w, h, 26); x.fill(); x.fillStyle = TH.a1; rr(x, 0, 0, w, 90, 26); x.fill(); x.fillRect(0, 50, w, 40);
      x.fillStyle = '#ffffff'; x.font = FONT(900, 44); x.textAlign = 'center'; x.fillText('MEMBERSHIP', w / 2, 62);
      x.fillStyle = '#0a0a14'; x.font = FONT(900, 74); x.fillText(o.billText || '₹ / month', w / 2, 230);
      x.fillStyle = '#8a8aa0'; for (let i = 0; i < 4; i++) x.fillRect(60, 300 + i * 38, w - 120 - (i % 2) * 80, 14); });
    const n = o.n ?? 5, gap = o.gap ?? 1.05, firstAt = o.firstAt ?? 0.3;
    const bills = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.9), new THREE.MeshBasicMaterial({ map: billTex, toneMapped: false, side: THREE.DoubleSide, transparent: true, color: new THREE.Color(0.8, 0.8, 0.8) })); scene.add(m); return m; });
    const NS = 10, strips = bills.map(() => Array.from({ length: NS }, (_, j) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.5), new THREE.MeshBasicMaterial({ color: j % 3 ? 0xe8e8f0 : new THREE.Color(TH.c1), side: THREE.DoubleSide, transparent: true, toneMapped: false })); scene.add(s); return s; }));
    const band = makeBand(); band.scale.setScalar(0.55); band.position.set(0.72, 1.05, 0.1); scene.add(band);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.5, 48), glossy(0x1a1a26, { metal: 0.8, rough: 0.25 })); ped.position.set(0.72, 0.25, 0.1); scene.add(ped);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, 96), glow(YEL, 2)); pedRing.rotation.x = Math.PI / 2; pedRing.position.set(0.72, 0.5, 0.1); scene.add(pedRing);
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        band.rotation.y = lt * 0.6; band.position.y = 1.05 + Math.sin(lt * 1.3) * 0.04; band.userData.tick(lt, 0.5 + beatShape(lt * 1.2));
        let grind = 0;
        bills.forEach((b, i) => {
          const t0 = firstAt + i * gap, f = (lt - t0) / 0.9; // falling 0..1, then feeding 1..1.6
          b.visible = f > 0 && f < 1.6;
          const y = f < 1 ? lerp(3.3, 1.35, ease(f)) : lerp(1.35, 0.75, (f - 1) / 0.6);
          b.position.set(SX + Math.sin(i * 2.1) * 0.05 * (1 - clamp(f)), y, 0); b.rotation.set(0, Math.sin(lt * 2 + i) * 0.25 * (1 - clamp(f)), Math.sin(i * 1.7) * 0.2 * (1 - clamp(f)));
          // clip the part that is inside the shredder: shrink from the bottom
          const inside = clamp((1.35 - y) / 0.9); b.scale.y = Math.max(0.001, 1 - inside); b.position.y = y + 0.45 * inside;
          if (f > 1 && f < 1.6) grind = 1;
          strips[i].forEach((s, j) => { const k = (lt - t0 - 0.9) / 1.2; s.visible = k > 0 && k < 1; const xx = SX - 0.33 + j * 0.073;
            s.position.set(xx + Math.sin(j * 3.1 + lt * 3) * 0.03 * k, lerp(0.02, -0.9, k * k) , 0.42 + k * 0.25); s.rotation.set(k * (j % 2 ? 1.5 : -1.2), 0, Math.sin(j) * 0.4 * k); s.material.opacity = 1 - k; });
        });
        slot.material.color.set(SAF).multiplyScalar(2 + grind * 3 * (0.7 + 0.3 * Math.sin(lt * 30)));
        body.position.x = grind ? Math.sin(lt * 60) * 0.008 : 0;
        const a = lerp(0.15, -0.12, p), r = lerp(5.8, 5.1, p);
        camera.position.set(Math.sin(a) * r + 0.1, lerp(2.3, 2.0, p), Math.cos(a) * r); camera.lookAt(0.1, 1.35, 0);
      },
    };
  },

  // ---------- 31 Dec 2026 (Andhra Pradesh AI Living Labs reel) ----------
  // gpucard: a generic data-centre GPU card (no logos) hovers and turns, its two fans spinning and an edge light pulsing; a price
  // tag hangs under it and flips from the buy price to the rent price. opts {front:['$40,000','to buy'], back:['₹100 / hr','to rent'],
  // flipAt, camFrom, camTo (deg)}
  gpucard(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const card = new THREE.Group(); card.position.set(0, 2.15, 0); scene.add(card);
    const shell = glossy(0x22232e, { metal: 0.85, rough: 0.25 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.5, 1.05, 4, 0.06), shell); card.add(body);
    // top shroud with two fan wells
    const shroudTex = canvasTex(1024, 432, (x, w, h) => { x.fillStyle = '#15151f'; x.fillRect(0, 0, w, h);
      x.strokeStyle = `rgba(${TH.r1},0.55)`; x.lineWidth = 6; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(470 + i * 10, 40); x.lineTo(430 + i * 10, h - 40); x.stroke(); }
      x.fillStyle = '#0b0b12'; [[250, h / 2], [774, h / 2]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 190, 0, 7); x.fill(); }); });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.0), new THREE.MeshStandardMaterial({ map: shroudTex, roughness: 0.35, metalness: 0.6 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.252; card.add(top);
    const fans = [-0.59, 0.59].map((fx) => {
      const f = new THREE.Group(); f.position.set(fx, 0.27, 0); card.add(f);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32), glossy(0x30313f, { metal: 0.9 })); f.add(hub);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), glow(SAF, 1.6)); cap.rotation.x = -Math.PI / 2; cap.position.y = 0.03; f.add(cap);
      for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.11), glossy(0x3a3b4c, { metal: 0.7, rough: 0.35 })); b.position.set(Math.cos(k / 9 * Math.PI * 2) * 0.24, 0, Math.sin(k / 9 * Math.PI * 2) * 0.24); b.rotation.set(0.45, -k / 9 * Math.PI * 2, 0); f.add(b); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.014, 8, 96), glow(SAF, 1.4)); ring.rotation.x = Math.PI / 2; f.add(ring);
      return f;
    });
    // glowing edge strip, side heatsink fins and gold connector fingers
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.04, 0.02), glow(SAF, 2.5)); strip.position.set(0, 0.12, 0.53); card.add(strip);
    for (let i = 0; i < 26; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.98), glossy(0x8d8fa3, { metal: 1, rough: 0.3 })); fin.position.set(-1.12 + i * 0.09, -0.05, 0); card.add(fin); }
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.9), glossy(0x0f2a1c, { metal: 0.2, rough: 0.5 })); pcb.position.y = -0.27; card.add(pcb);
    const gold = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.06), glossy(0xd4a648, { metal: 1, rough: 0.2 })); gold.position.set(-0.2, -0.3, 0.47); card.add(gold);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF).multiplyScalar(0.6), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.set(5, 2.4, 1); halo.position.set(0, 2.15, -0.8); scene.add(halo);
    // price tag: two single-sided faces back to back, hung on a string under the card
    const tagFace = (big, small, hl) => canvasTex(560, 400, (x, w, h) => { x.fillStyle = hl ? TH.a1 : '#f2f2f6'; rr(x, 6, 6, w - 12, h - 12, 46); x.fill();
      x.fillStyle = hl ? '#ffffff' : '#0a0a14'; x.beginPath(); x.arc(70, 70, 24, 0, 7); x.fill();
      x.textAlign = 'center'; x.font = FONT(900, big.length > 6 ? 96 : 116); x.fillText(big, w / 2 + 14, 230);
      x.font = FONT(800, 54); x.fillStyle = hl ? 'rgba(255,255,255,0.9)' : '#5a5a70'; x.fillText(small, w / 2 + 14, 320); });
    const F = o.front || ['$40,000', 'to buy'], B = o.back || ['₹100 / hr', 'to rent'];
    const tag = new THREE.Group(); tag.position.set(0.15, 1.0, 0.35); scene.add(tag); tag.scale.setScalar(0.85);
    const mk = (tex) => new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.92, 0.92, 0.92) }));
    const fr = mk(tagFace(F[0], F[1], false)); tag.add(fr); const bk = mk(tagFace(B[0], B[1], true)); bk.rotation.y = Math.PI; tag.add(bk);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.75, 6), glow(0xdddde8, 1)); scene.add(str);
    const flipAt = o.flipAt ?? 2.2;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        card.rotation.y = lerp(-0.55, 0.35, p) + Math.sin(lt * 0.8) * 0.05; card.rotation.x = 0.42 + Math.sin(lt * 0.6) * 0.04; card.position.y = 2.15 + Math.sin(lt * 1.1) * 0.05;
        fans.forEach((f, i) => { f.rotation.y = lt * (9 + i * 1.3); });
        strip.material.color.set(SAF).multiplyScalar(1.6 + 1.2 * (0.5 + 0.5 * Math.sin(lt * 3)));
        const fl = ease((lt - flipAt) / 0.7), pop = clamp((lt - flipAt - 0.55) / 0.3);
        tag.rotation.y = fl * Math.PI + Math.sin(lt * 1.6) * 0.12 * (1 - fl * 0.5); tag.rotation.z = Math.sin(lt * 1.3) * 0.05;
        tag.scale.setScalar(0.85 * (1 + Math.sin(pop * Math.PI) * 0.12));
        tag.position.y = 1.0 + Math.sin(lt * 1.1) * 0.04; str.position.set(tag.position.x, tag.position.y + 0.85, tag.position.z - 0.1);
        halo.material.opacity = 0.25 + 0.15 * fl;
        const a = lerp((o.camFrom ?? 25) * Math.PI / 180, (o.camTo ?? -15) * Math.PI / 180, p), r = lerp(6.6, 5.4, p);
        camera.position.set(Math.sin(a) * r, lerp(2.6, 2.1, p), Math.cos(a) * r); camera.lookAt(0, 1.45, 0);
      },
    };
  },

  // discoball: a party popper pops, confetti bursts out and falls, a mirror disco ball spins with light beams sweeping, and an
  // extruded year rises under it. opts {year:'2027', popAt, yearAt}
  discoball(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, { envI: 0.6, ...o.env }), camera = cam(42);
    const ballG = new THREE.Group(); ballG.position.set(0.25, 2.4, 0); scene.add(ballG);
    const ballGeo = new THREE.SphereGeometry(0.62, 28, 18).toNonIndexed(); const cols = []; const r0 = rng(9);
    for (let i = 0; i < ballGeo.attributes.position.count / 3; i++) { const k = 0.75 + r0() * 0.35; for (let j = 0; j < 3; j++) cols.push(k, k, Math.min(1, k * 1.04)); }
    ballGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const ball = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: 0xe8ecff, metalness: 1, roughness: 0.08, flatShading: true, vertexColors: true, envMapIntensity: 1.6 })); ballG.add(ball);
    const grid = new THREE.Mesh(new THREE.SphereGeometry(0.625, 28, 18), new THREE.MeshBasicMaterial({ color: 0x05050a, wireframe: true, transparent: true, opacity: 0.55 })); ballG.add(grid);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), glossy(0xb8bccc, { metal: 1 })); chain.position.set(0.25, 2.4 + 0.62 + 1.5, 0); scene.add(chain);
    const ballHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SAF), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ballHalo.scale.setScalar(3.2); ballG.add(ballHalo);
    // sweeping light beams
    const beams = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.16, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? YEL : SAF).multiplyScalar(0.6), transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.geometry.translate(0, -1.6, 0); m.rotation.order = 'YXZ'; ballG.add(m); return m; });
    // party popper (emoji sprite)
    const popTex = canvasTex(256, 256, (x, w, h) => { x.font = '200px "Noto Color Emoji"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🎉', w / 2, h / 2 + 10); });
    const popper = new THREE.Sprite(new THREE.SpriteMaterial({ map: popTex, transparent: true, depthWrite: false, toneMapped: false })); popper.position.set(-0.95, 1.35, 0.6); scene.add(popper);
    // confetti: deterministic burst from the popper, then flutter down
    const N = 240, r = rng(21), palette = [SAF, YEL, BLUE, 0xff4fa3, 0x3dff8a, 0xffffff];
    const conf = Array.from({ length: N }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshBasicMaterial({ color: new THREE.Color(palette[i % palette.length]).multiplyScalar(1.15), side: THREE.DoubleSide, toneMapped: false })); scene.add(m);
      const ang = 0.35 + r() * 1.25; return { m, vx: Math.cos(ang) * (1.2 + r() * 2.4), vy: 2.2 + r() * 3.0, vz: (r() - 0.5) * 1.6, ph: r() * 6.28, sp: 3 + r() * 5, delay: r() * 0.25, drift: (r() - 0.5) * 0.6 }; });
    // the year
    const yg = new TextGeometry(o.year || '2027', { font: kit.font, size: 0.42, depth: 0.16, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.018, bevelSegments: 3 }); yg.center();
    const year = new THREE.Mesh(yg, numMats()); scene.add(year);
    const popAt = o.popAt ?? 0.4, yearAt = o.yearAt ?? 1.0;
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        ball.rotation.y = lt * 0.9; grid.rotation.y = lt * 0.9; ballG.position.y = 2.4 + Math.sin(lt * 1.2) * 0.03;
        beams.forEach((b, i) => { b.rotation.y = lt * 0.8 + i * (Math.PI * 2 / beams.length); b.rotation.x = Math.PI * 0.62 + Math.sin(lt * 0.9 + i) * 0.25; b.material.opacity = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(lt * 4 + i * 1.7)); });
        const pk = clamp((lt - popAt + 0.3) / 0.3); popper.scale.setScalar(Math.max(0.001, 0.62 * easeOut(pk) * (1 + 0.25 * Math.exp(-Math.max(0, lt - popAt) * 6)))); popper.material.rotation = -0.3 + Math.sin(lt * 2) * 0.08;
        conf.forEach((c) => { const t = lt - popAt - c.delay; c.m.visible = t > 0; if (t <= 0) return;
          const tb = Math.min(t, 0.6), tf = Math.max(0, t - 0.6);
          const x = -0.95 + c.vx * tb * (1 - tb * 0.6) + c.drift * tf + Math.sin(c.ph + t * 2.2) * 0.12 * Math.min(1, tf);
          const y = 1.35 + c.vy * tb - 3.2 * tb * tb - 0.55 * tf; const z = 0.6 + c.vz * tb;
          c.m.position.set(x, Math.max(-0.5, y), z); c.m.rotation.set(c.ph + t * c.sp, c.ph * 2 + t * c.sp * 0.7, t * 2); });
        const ya = easeOut((lt - yearAt) / 0.8); year.visible = ya > 0; year.position.set(0.25, lerp(0.6, 1.3, ya), 0.25); year.scale.setScalar(Math.max(0.001, ya)); year.rotation.y = Math.sin(lt * 0.9) * 0.3;
        const a = lerp(0.35, -0.25, p), R = lerp(6.2, 5.3, p);
        camera.position.set(Math.sin(a) * R, lerp(1.0, 1.9, p), Math.cos(a) * R); camera.lookAt(0.1, lerp(1.55, 1.7, p), 0);
      },
    };
  },

  // ---------- offline translator (2 Jan 2027, Pocketalk Z reel). Generic device, no logos. ----------
  // translator: a generic 8-inch offline translator on a kickstand turns slowly; greeting bubbles in different scripts pop out of it
  // one by one and orbit it. opts {words:[...], at, gap, camFrom, camTo}
  translator(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const dev = makeTranslator(); dev.position.y = 1.0; scene.add(dev);
    const words = o.words || ['Hello', 'வணக்கம்', 'سلام', 'नमस्ते', 'Hola', 'Bonjour'];
    const bubbles = words.map((w, i) => { const b = speechBubble(w, i % 2 ? TH.a2 : TH.a1); b.scale.multiplyScalar(0.9); scene.add(b); return b; });
    const at = o.at ?? 0.6, gap = o.gap ?? 0.45;
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur); dev.userData.tick(lt);
        dev.rotation.y = lerp(-0.5, 0.35, p) + Math.sin(lt * 0.7) * 0.05; dev.position.y = 1.0 + Math.sin(lt * 1.2) * 0.04;
        bubbles.forEach((b, i) => { const a = easeOut((lt - at - i * gap) / 0.55), ang = i / bubbles.length * Math.PI * 2 + lt * 0.45;
          const r = lerp(0.1, o.radius ?? 1.25, a), y = 1.45 + Math.sin(ang * 1.7 + i) * 0.5 + (i % 2 ? 0.45 : -0.1);
          b.visible = a > 0; b.position.set(Math.cos(ang) * r, lerp(1.3, y, a), Math.sin(ang) * r * 0.75);
          b.scale.copy(b.userData.baseScale).multiplyScalar(Math.max(0.001, a * (1 + Math.sin(a * Math.PI) * 0.15))); b.material.opacity = a; });
        const a = lerp((o.camFrom ?? 30) * Math.PI / 180, (o.camTo ?? -12) * Math.PI / 180, p), R = lerp(8.4, 7.2, p);
        camera.position.set(Math.sin(a) * R, lerp(2.4, 1.9, p), Math.cos(a) * R); camera.lookAt(0, 1.35, 0);
      },
    };
  },

  // offgrid: the translator sits under a glass dome with the AI orb glowing above it; a Wi-Fi symbol, a SIM card and a cloud fly in,
  // hit the dome, get a red "no" sign and fall away. opts {hitAt:[t,t,t], names:[...]}
  offgrid(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, o.env), camera = cam(40);
    const dev = makeTranslator(); dev.scale.setScalar(0.72); dev.position.y = 0.55; scene.add(dev);
    const orb = makeOrb(0.17); orb.position.set(0, 1.45, 0); scene.add(orb);
    const domeM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.04, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), domeM); scene.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.025, 8, 120), glow(SAF, 1.8)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.01; scene.add(rim);
    const shock = new THREE.Mesh(new THREE.SphereGeometry(1.37, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(YEL), transparent: true, opacity: 0, wireframe: true, toneMapped: false, depthWrite: false })); scene.add(shock);
    const props = [makeWifi(), makeSim(), makeBluetooth()];
    const names = o.names || ['No Wi-Fi', 'No SIM', 'No Bluetooth'];
    const from = [new THREE.Vector3(-3.2, 2.6, 0.6), new THREE.Vector3(3.2, 2.2, 0.8), new THREE.Vector3(0.2, 4.2, 0.4)];
    const hitP = [new THREE.Vector3(-0.9, 1.15, 0.5), new THREE.Vector3(0.9, 1.0, 0.55), new THREE.Vector3(0.05, 1.6, 0.55)];
    const hitAt = o.hitAt || [0.9, 2.1, 3.3];
    const items = props.map((pr, i) => { scene.add(pr);
      const no = new THREE.Group(); const red = glow(0xff3b3b, 1.6); no.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 12, 64), red)); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.05), red); bar.rotation.z = -Math.PI / 4; no.add(bar); pr.add(no); no.position.z = 0.15;
      const lb = label(names[i], { size: 44, dot: '#ff3b3b', scale: 0.0026 }); scene.add(lb);
      return { pr, no, lb }; });
    return {
      scene, camera, illustration: true,
      update(lt, dur) {
        env.tick(lt); orb.userData.tick(lt); dev.userData.tick(lt); const p = ease(lt / dur);
        dev.rotation.y = Math.sin(lt * 0.5) * 0.3;
        let flash = 0;
        items.forEach((it, i) => { const h = hitAt[i], fly = easeOut((lt - h + 0.9) / 0.9), after = Math.max(0, lt - h);
          const pos = from[i].clone().lerp(hitP[i], fly);
          if (after > 0) { const out = hitP[i].clone().sub(new THREE.Vector3(0, 0.8, 0)).normalize(); pos.add(out.multiplyScalar(Math.min(after, 0.5) * 1.1)); pos.y -= after * after * 0.35; }
          it.pr.visible = lt > h - 0.9 && lt < h + 3.0; it.pr.position.copy(pos); it.pr.rotation.y = lt * 0.8 + i; it.pr.quaternion.slerp(camera.quaternion, 0.6);
          const nb = easeOut(after / 0.25); it.no.scale.setScalar(Math.max(0.001, nb * (1 + 0.3 * Math.exp(-after * 8)))); it.no.visible = after > 0;
          it.lb.visible = after > 0.1 && after < 3.0; it.lb.position.set(pos.x * 0.55, pos.y + 0.62, pos.z); it.lb.material.opacity = clamp((after - 0.1) / 0.3) * (1 - clamp((after - 2.5) / 0.5));
          if (after > 0) flash = Math.max(flash, Math.exp(-after * 5)); });
        shock.material.opacity = 0.35 * flash; domeM.opacity = 0.14 + 0.18 * flash; rim.material.color.set(flash > 0.2 ? YEL : SAF).multiplyScalar(1.6 + flash * 2);
        const a = lerp(0.45, -0.3, p), R = lerp(8.0, 6.9, p);
        camera.position.set(Math.sin(a) * R, lerp(2.9, 2.3, p), Math.cos(a) * R); camera.lookAt(0, 1.25, 0);
      },
    };
  },

  outro(o, kit) {
    const scene = new THREE.Scene(), env = environment(scene, kit, { key: 0.9, envI: 0.12, rim: 30, ...o.env }), camera = cam(38);
    const grp = new THREE.Group(); grp.position.y = 1.7; scene.add(grp);
    const g = new TextGeometry('aaj', { font: kit.font, size: 0.85, depth: 0.4, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 3 }); g.computeBoundingBox();
    const w = g.boundingBox.max.x; g.translate(-w / 2 - 0.25, -0.45, -0.2);
    grp.add(new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: 0x5c5c68, roughness: 0.6, metalness: 0.0 }), glossy(0xd8d8e8, { metal: 0.9 })]));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 24), glow(SAF, 2.2)); dot.position.set(w / 2 + 0.07, -0.31, 0); grp.add(dot);
    
    const tech = label('TECH', { size: 46, bg: 'rgba(0,0,0,0)', border: 'rgba(0,0,0,0)', fg: '#9a9ab0', scale: 0.005 }); tech.position.set(0, -0.72, 0.3); grp.add(tech);
    const handle = label(o.handle || '@aaj__tech', { size: 56, dot: TH.a1 }); handle.position.set(0, 0.62, 1.2); scene.add(handle);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.015, 8, 160), glow(SAF, 3)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    return {
      scene, camera, illustration: false,
      update(lt, dur) {
        env.tick(lt); const p = ease(lt / dur);
        grp.rotation.y = lerp(-0.7, 0.25, easeOut(lt / 1.6)) + Math.sin(lt * 0.8) * 0.05;
        dot.scale.setScalar(1 + Math.sin(lt * 4) * 0.12);
        camera.position.set(lerp(-1.2, 0.6, p), lerp(2.5, 2.1, p), lerp(9.6, 8.4, p)); camera.lookAt(0, 1.55, 0);
        handle.material.opacity = clamp((lt - 0.6) / 0.5);
        ring.scale.setScalar(1 + Math.sin(lt * 2) * 0.03);
      },
    };
  },
};


// ---------- fitness band (29 Dec 2026): generic screenless band, woven strap + plain pod, 9 green sensor windows underneath ----------
function beatShape(x) { const u = ((x % 1) + 1) % 1; return Math.exp(-Math.pow((u - 0.1) / 0.035, 2)) + 0.45 * Math.exp(-Math.pow((u - 0.3) / 0.04, 2)); }
function makeBand() {
  const g = new THREE.Group();
  const weave = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#2a2a36'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 10) { x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 3; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); } x.fillStyle = TH.a1; x.globalAlpha = 0.5; x.fillRect(0, h / 2 - 2, w, 4); });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(10, 1);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 16, 120), new THREE.MeshStandardMaterial({ map: weave, roughness: 0.85, metalness: 0.05, color: 0xb8b8c8 }));
  strap.scale.set(1, 0.82, 3.2); g.add(strap);
  const pod = new THREE.Group(); pod.position.set(0, 0.62 * 0.82 + 0.02, 0); g.add(pod);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.36, 5, 0.07), glossy(0x30303c, { metal: 0.9, rough: 0.35 })); pod.add(shell);
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.02, 0.3, 4, 0.01), new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: 0.75, metalness: 0.2 })); top.position.y = 0.08; pod.add(top); // matte top: no screen
  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.012, 0.37), glow(SAF, 1.4)); accent.position.y = -0.02; pod.add(accent);
  const leds = [];
  for (let i = 0; i < 9; i++) { const r = i === 4 ? 0 : 0.075, a = (i < 4 ? i : i - 1) * Math.PI / 4; const m = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), glow(0x3dff8a, 1)); m.rotation.x = Math.PI / 2; m.position.set(Math.cos(a) * r * 1.4, -0.082, Math.sin(a) * r); pod.add(m); leds.push(m); }
  const sensor = new THREE.Object3D(); sensor.position.set(0, -0.1, 0); pod.add(sensor);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0x3dff8a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(0.55); halo.position.set(0, -0.1, 0); pod.add(halo);
  g.userData.sensor = sensor;
  g.userData.tick = (t, k) => { leds.forEach((m, i) => m.material.color.set(0x3dff8a).multiplyScalar(0.3 + k * (2.2 + 0.4 * Math.sin(t * 5 + i)))); halo.material.opacity = clamp(k) * 0.55; };
  return g;
}
// small 3D health icons for bandsensors
function makeHealthIcon(kind) {
  const g = new THREE.Group(); g.userData.kind = kind;
  const ext = (shape, mat, d = 0.08) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 }), mat); m.geometry.center(); return m; };
  if (kind === 'heart') {
    const s = new THREE.Shape(); s.moveTo(0, -0.2); s.bezierCurveTo(-0.06, -0.13, -0.22, -0.04, -0.22, 0.07); s.bezierCurveTo(-0.22, 0.17, -0.13, 0.22, -0.07, 0.22); s.bezierCurveTo(-0.02, 0.22, 0, 0.19, 0, 0.15); s.bezierCurveTo(0, 0.19, 0.02, 0.22, 0.07, 0.22); s.bezierCurveTo(0.13, 0.22, 0.22, 0.17, 0.22, 0.07); s.bezierCurveTo(0.22, -0.04, 0.06, -0.13, 0, -0.2);
    g.add(ext(s, new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x6a0e22, roughness: 0.35 })));
  } else if (kind === 'moon') {
    const s = new THREE.Shape(); s.absarc(0, 0, 0.2, Math.PI * 0.35, Math.PI * 1.65, false); s.absarc(0.1, 0, 0.17, Math.PI * 1.55, Math.PI * 0.45, true);
    g.add(ext(s, new THREE.MeshStandardMaterial({ color: 0xbfc8ff, emissive: 0x2a3070, roughness: 0.4 })));
  } else if (kind === 'wave') {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(-0.25 + u * 0.5, Math.sin(u * Math.PI * 4) * 0.09 * (1 - Math.abs(u - 0.5)), 0)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.025, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color(YEL), emissive: new THREE.Color(YEL).multiplyScalar(0.25), roughness: 0.4 }));
    g.add(tube); g.userData.tick = (t) => { tube.rotation.x = Math.sin(t * 2) * 0.3; };
  } else { // ring: recovery gauge filling up
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 10, 64), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.6 })));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 10, 64, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0x3dff8a, emissive: 0x0f5a2c, roughness: 0.35 })); arc.rotation.z = Math.PI / 2; g.add(arc);
    g.userData.tick = (t) => { arc.scale.setScalar(1); arc.rotation.z = Math.PI / 2 + Math.sin(t) * 0.1; };
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), new THREE.MeshBasicMaterial({ map: softDot(), color: new THREE.Color(SAF).multiplyScalar(0.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disc.position.z = -0.08; g.add(disc);
  return g;
}

// small primitive props used by `signal`
const SHAPES = {
  tv() { const t = makeTV({ w: 1.1, onAt: -1 }); t.userData.redraw(2); t.position.y = 0.2; const g = new THREE.Group(); g.add(t); return g; },
  box: () => new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.8, 0.8, 4, 0.1), glossy(0x262636)),
  calendar() {
    const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.95, 0.2, 4, 0.08), glossy(0xf2f2f6, { metal: 0.1, rough: 0.3 })); g.add(b);
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.25, 0.22, 4, 0.06), glossy(SAF, { metal: 0.3 })); top.position.y = 0.36; g.add(top);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: i === 4 ? SAF : 0x9a9ab0 })); c.position.set(-0.24 + (i % 3) * 0.24, 0.07 - Math.floor(i / 3) * 0.18, 0.11); g.add(c); }
    return g;
  },
  mail() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.72, 0.12, 4, 0.06), glossy(0xe8e8f0, { metal: 0.1, rough: 0.35 })));
    const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 3), glossy(SAF, { metal: 0.3 })); flap.rotation.x = Math.PI / 2; flap.rotation.y = Math.PI / 2; flap.scale.set(1, 1, 0.55); flap.position.set(0, 0.12, 0.07); flap.rotation.z = Math.PI; g.add(flap);
    return g;
  },
  shop() {
    const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.7, 0.8, 4, 0.05), glossy(0x2b2b40)); b.position.y = -0.1; g.add(b);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : SAF, side: THREE.DoubleSide })); s.rotation.z = Math.PI / 2; s.rotation.y = Math.PI / 2; s.position.set(-0.4 + i * 0.2, 0.3, 0.38); s.rotation.x = Math.PI; g.add(s); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.42), glow(YEL, 0.85)); door.position.set(0, -0.24, 0.41); g.add(door);
    return g;
  },
  bowl() { // food
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glossy(0xf2f2f6, { metal: 0.1, rough: 0.3, extra: { side: THREE.DoubleSide } })); b.position.y = 0.2; g.add(b);
    const food = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshStandardMaterial({ color: SAF, roughness: 0.6 })); food.rotation.x = -Math.PI / 2; food.position.y = 0.17; g.add(food);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); s.position.set(-0.16 + i * 0.16, 0.42 + (i % 2) * 0.08, 0); g.add(s); }
    return g;
  },
  plane() { // travel
    const g = new THREE.Group(); const m = glossy(0xe8e8f0, { metal: 0.3, rough: 0.25 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.85, 8, 16), m); body.rotation.z = Math.PI / 2; g.add(body);
    const wing = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.03, 1.15, 2, 0.012), m); wing.position.x = 0.05; g.add(wing);
    const tail = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.3, 0.03, 2, 0.012), glossy(SAF, { metal: 0.3 })); tail.position.set(-0.46, 0.17, 0); g.add(tail);
    const stab = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.025, 0.4, 2, 0.01), m); stab.position.set(-0.46, 0.02, 0); g.add(stab);
    g.rotation.z = 0.25; return g;
  },
  ticket() { // movies / events
    const g = new THREE.Group();
    const t = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.55, 0.06, 3, 0.05), glossy(YEL, { metal: 0.2, rough: 0.3 })); g.add(t);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.07), new THREE.MeshBasicMaterial({ color: 0x0a0a14 })); d.position.set(0.22, -0.2 + i * 0.08, 0); g.add(d); }
    const star = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshBasicMaterial({ color: 0x0a0a14 })); star.position.set(-0.18, 0, 0.035); g.add(star);
    g.rotation.z = -0.2; return g;
  },
  phoneCall() {
    const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 12, 32, Math.PI), glossy(SAF, { metal: 0.3 })); h.rotation.z = Math.PI; g.add(h);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.16, 0.26, 3, 0.05), glossy(SAF, { metal: 0.3 })); e.position.set(s * 0.35, -0.05, 0); g.add(e); }
    return g;
  },
};

export function buildScene(type, opts, kit) {
  const b = BUILDERS[type]; if (!b) throw new Error('unknown scene type ' + type);
  return b(opts || {}, kit);
}
export const SCENE_TYPES = Object.keys(BUILDERS);
