// Flux 3D V1, modelled from Harshal's KiCad renders. 1 unit = 10 mm (board about 71 x 87 mm, estimated).
// Board faces: the KiCad renders with the parts painted out. Every part is a 3D model at the spot measured
// from the renders (tex/parts.json), so nothing is drawn twice.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const root = document.documentElement;
const canvas = document.getElementById('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERO = canvas.dataset.mode === 'hero';
// Phones keep every detail. The savings are work nobody sees: merged parts, a 30 fps rate while nothing moves on screen,
// and, only while the page is scrolling and frames run slow, a slightly lower resolution that returns to full sharpness
// the moment scrolling stops. ?legacy runs the old setup, ?perf shows a frame-time readout, ?phone forces the phone path.
const QS = new URLSearchParams(location.search);
const LEGACY = QS.has('legacy'), PERF = QS.has('perf');
const PHONE = !LEGACY && (QS.has('phone') || matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) <= 820);
const DPR_MAX = Math.min(window.devicePixelRatio || 1, 1.75), DPR_MIN = Math.min(DPR_MAX, 1.25);
let dpr = DPR_MAX;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.add('noscene');
  throw e;
}
renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the KiCad colours true
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// On phones the shadow map is redrawn on every other frame. The board moves slowly, so the shadows look the same,
// and the phone skips half of the second full pass over every part.
if (PHONE) renderer.shadowMap.autoUpdate = false;
let frameNo = 0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = HERO ? 0.8 : 0.55;
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

const key = new THREE.DirectionalLight(0xfff6ec, 2.1);
key.position.set(5, 12, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 2, far: 30 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.015;
scene.add(key);
const fill = new THREE.DirectionalLight(0xbcd4ff, 0.55); fill.position.set(-8, 5, -4); scene.add(fill);
const under = new THREE.DirectionalLight(0xffffff, 0.35); under.position.set(2, -8, 3); scene.add(under);
scene.add(new THREE.HemisphereLight(0xffffff, 0x1d2620, 0.45));
// rim light from behind picks out the board edge and the silver HASL finish
const rimL = new THREE.DirectionalLight(0xdfeaff, HERO ? 1.4 : 0.7); rimL.position.set(-7, 7, -10); scene.add(rimL);
const kick = new THREE.DirectionalLight(0xfff1dc, HERO ? 0.8 : 0.3); kick.position.set(9, 3, -2); scene.add(kick);

// ---------- textures ----------
const X0 = -4.40, X1 = 3.65, Z0 = -4.45, Z1 = 4.45; // world rect each texture covers
const loader = new THREE.TextureLoader();
const aniso = Math.min(12, renderer.capabilities.getMaxAnisotropy());
const tex = (name, color = true) => {
  const t = loader.load(`../3d/${name}.jpg`);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};

// ---------- board outline, with the B+ / B- tab and four mounting holes ----------
function outline() {
  const pts = [[-3.55, -4.355, 0.3], [3.55, -4.355, 0.3], [3.55, 4.355, 0.3], [-3.55, 4.355, 0.3], [-3.55, 0.721, 0.05], [-4.30, 0.721, 0.15], [-4.30, -1.646, 0.15], [-3.55, -1.646, 0.05]];
  const s = new THREE.Shape();
  const n = pts.length;
  const P = (i) => pts[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [x, z, r] = P(i), [px, pz] = P(i - 1), [nx, nz] = P(i + 1);
    const a = new THREE.Vector2(px - x, pz - z).normalize().multiplyScalar(r);
    const b = new THREE.Vector2(nx - x, nz - z).normalize().multiplyScalar(r);
    const sx = x + a.x, sz = z + a.y, ex = x + b.x, ez = z + b.y;
    if (i === 0) s.moveTo(sx, -sz); else s.lineTo(sx, -sz);
    s.quadraticCurveTo(x, -z, ex, -ez);
  }
  s.closePath();
  [[-3.187, -3.99], [3.207, -4.012], [-3.187, 3.99], [3.207, 3.99]].forEach(([x, z]) => {
    const h = new THREE.Path(); h.absarc(x, -z, 0.145, 0, Math.PI * 2, true); s.holes.push(h);
  });
  return s;
}
const shape = outline();
function uvFromXZ(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - X0) / (X1 - X0); uv[i * 2 + 1] = 1 - (p.getZ(i) - Z0) / (Z1 - Z0); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const face = () => uvFromXZ(new THREE.ShapeGeometry(shape, 16).rotateX(-Math.PI / 2));

// ---------- materials, in the colours of the KiCad renders ----------
const phaseU = { uPh: { value: new THREE.Vector3() }, uT: { value: 0 } };
function boardMat(side) {
  const mr = tex(side + '_mr', false);
  const m = new THREE.MeshPhysicalMaterial({
    map: tex(side), roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1,
    clearcoat: 0.12, clearcoatRoughness: 0.7, envMapIntensity: 0.75, // matte green mask, silver HASL
    side: side === 'top' ? THREE.FrontSide : THREE.BackSide,
  });
  if (side === 'top') {
    // current flow: the three phase pours glow in six-step order
    m.emissiveMap = tex('phase', false);
    m.emissive = new THREE.Color(0xff8a3c);
    m.emissiveIntensity = 0;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, phaseU);
      sh.fragmentShader = 'uniform vec3 uPh;\nuniform float uT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
#ifdef USE_EMISSIVEMAP
  vec3 phs = texture2D( emissiveMap, vEmissiveMapUv ).rgb;
  float flow = 0.62 + 0.38 * sin( vEmissiveMapUv.y * 150.0 - uT * 7.0 );
  totalEmissiveRadiance *= dot( phs, uPh ) * flow;
#endif`);
    };
  }
  return m;
}
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const M = {
  edge: std(0x3d5a3a, 0.85),
  top: boardMat('top'),
  bot: boardMat('bottom'),
  fcu: new THREE.MeshBasicMaterial({ map: tex('fcu'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  bcu: new THREE.MeshBasicMaterial({ map: tex('bcu'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  epoxy: std(0x232427, 0.62),
  epoxyHi: std(0x2c2d31, 0.48),
  tin: std(0xdfe2e6, 0.24, 1),
  gold: std(0xd9b45f, 0.3, 1),
  alu: std(0xd3d6da, 0.3, 1),
  shield: std(0xc9ccd0, 0.34, 1),
  modpcb: std(0x22242a, 0.6),
  ferrite: std(0x3e3f43, 0.78),
  ceramic: std(0x9b765f, 0.58),
  resTop: std(0x1e1f21, 0.6),
  sleeve: std(0x16171a, 0.45),
  print: std(0x0e0f10, 0.5),
  band: std(0xb9bcc0, 0.55),
  white: std(0xf3f0e8, 0.5),
  nylon: std(0xeee4cc, 0.62),
  btnBody: std(0xa9adb3, 0.32, 0.8),
  glassR: new THREE.MeshPhysicalMaterial({ color: 0xc8302b, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 }),
  blueBand: std(0x2440a8, 0.4),
  slot: std(0x0b0b0c, 0.8),
  lensG: std(0xbff5cc, 0.2, 0, { emissive: 0x2ad66a, emissiveIntensity: 0 }),
  lensB: std(0xbfd6ff, 0.2, 0, { emissive: 0x3a7bff, emissiveIntensity: 0 }),
  lensR: std(0xffc4bf, 0.2, 0, { emissive: 0xff3b2e, emissiveIntensity: 0 }),
};
const LENS = { g: M.lensG, b: M.lensB, r: M.lensR };

// ---------- geometry helpers: each part is merged into one mesh per material ----------
const rb = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.max(0.002, Math.min(r, h * 0.45, w * 0.45, d * 0.45)));
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
class Part {
  constructor() { this.bins = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(g);
    return this;
  }
  build() {
    const grp = new THREE.Group();
    this.bins.forEach((list, mat) => {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      grp.add(mesh);
    });
    return grp;
  }
}
// a gull-wing lead leaving a body edge at z0 (or x0 when along = 'x'), heading outward in direction dir
function gull(p, mat, o, z0, len, w, h, dir = 1, along = 'z') {
  const t = 0.022, up = Math.min(h * 0.45, 0.07);
  const put = (geoZ, geoX, a, y) => (along === 'z' ? p.add(mat, geoZ, o, y, z0 + dir * a) : p.add(mat, geoX, z0 + dir * a, y, o));
  put(bx(w, t, len * 0.3), bx(len * 0.3, t, w), len * 0.15, up);
  put(bx(w, up, t * 1.2), bx(t * 1.2, up, w), len * 0.33, up / 2 + 0.005);
  put(bx(w, t, len * 0.62), bx(len * 0.62, t, w), len * 0.69, t / 2 + 0.002);
}
// canvas label for laser-marked part tops. Underside labels are drawn mirrored, like the bottom render.
function labelOn(grp, w, d, y, lines, mirror, color = 'rgba(205,208,212,.8)', x = 0, z = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  if (mirror) { g.translate(512, 0); g.scale(-1, 1); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((l, i) => { g.font = `${i === 0 ? 600 : 500} ${i === 0 ? 64 : 44}px "Geist Mono", ui-monospace, monospace`; g.fillText(l, 256, 128 + (i - (n - 1) / 2) * 76); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.003, z);
  grp.add(m);
  return m;
}

// ---------- part builders (built standing on y = 0, centred on 0,0; w along x, d along z) ----------
const B = {
  chip(q) { // MLCC (brown) or chip resistor / shunt (black) with tin end caps along q.ax
    const p = new Part(); const alongX = q.ax === 'x';
    const L = alongX ? q.w : q.d, W = alongX ? q.d : q.w, cap = Math.min(L * 0.2, 0.06);
    const body = q.col === 'brown' ? M.ceramic : M.resTop;
    if (alongX) p.add(body, rb(L - cap * 2 + 0.01, q.h, W * 0.98, 0.012), 0, q.h / 2, 0);
    else p.add(body, rb(W * 0.98, q.h, L - cap * 2 + 0.01, 0.012), 0, q.h / 2, 0);
    [-1, 1].forEach((s) => {
      const o = s * (L / 2 - cap / 2);
      if (alongX) p.add(M.tin, rb(cap, q.h * 1.04, W, 0.01), o, q.h * 0.52, 0);
      else p.add(M.tin, rb(W, q.h * 1.04, cap, 0.01), 0, q.h * 0.52, o);
    });
    return p.build();
  },
  dpak(q) { // D2PAK: tin tab toward -z, two gull-wing legs and a cut centre stub toward +z
    const p = new Part();
    p.add(M.tin, rb(q.w * 0.94, 0.05, 0.28, 0.01), 0, 0.025, -q.d / 2 - 0.1);
    p.add(M.epoxy, rb(q.w, q.h, q.d, 0.035), 0, q.h / 2, 0);
    p.add(M.epoxyHi, rb(q.w * 0.6, 0.006, q.d * 0.5, 0.003), 0, q.h + 0.003, 0.04);
    [-0.253, 0.253].forEach((x) => gull(p, M.tin, x, q.d / 2, 0.56, 0.085, q.h));
    p.add(M.tin, bx(0.085, 0.022, 0.09), 0, 0.07, q.d / 2 + 0.045);
    return p.build();
  },
  ic(q) { // SOIC / TSSOP. q.pins 'z' = pin rows on the -z / +z sides, 'x' = on the -x / +x sides
    const p = new Part(); const alongZ = q.pins === 'z';
    p.add(M.epoxy, rb(q.w, q.h, q.d, 0.02), 0, q.h / 2 + 0.03, 0);
    const span = alongZ ? q.w : q.d, pitch = span / q.n, edge = (alongZ ? q.d : q.w) / 2;
    for (let i = 0; i < q.n; i++) {
      const o = -span / 2 + pitch * (i + 0.5);
      [-1, 1].forEach((s) => gull(p, M.tin, o, edge * s, q.pl, pitch * 0.42, q.h + 0.03, s, alongZ ? 'z' : 'x'));
    }
    p.add(M.print, new THREE.CylinderGeometry(0.028, 0.028, 0.006, 16), -q.w / 2 + 0.08, q.h + 0.033, alongZ ? q.d / 2 - 0.08 : -q.d / 2 + 0.08);
    const g = p.build();
    if (q.label) labelOn(g, Math.min(q.w, 1) * 0.9, Math.min(q.d, 0.8) * 0.6, q.h + 0.03, q.label, q.s < 0);
    return g;
  },
  ind(q) { // moulded power inductor
    const p = new Part();
    p.add(M.ferrite, rb(q.w, q.h, q.d, 0.05), 0, q.h / 2, 0);
    [-1, 1].forEach((s) => p.add(M.tin, rb(0.16, 0.06, q.d * 0.7, 0.01), s * (q.w / 2 - 0.05), 0.03, 0));
    return p.build();
  },
  diode(q) { // SMA: black body, grey cathode band, J-lead tabs
    const p = new Part(); const bd = q.d * 0.72;
    p.add(M.epoxy, rb(q.w, q.h, bd, 0.025), 0, q.h / 2, 0);
    p.add(M.band, bx(q.w * 1.002, 0.01, bd * 0.16), 0, q.h + 0.002, q.band * bd * 0.36);
    [-1, 1].forEach((s) => p.add(M.tin, rb(q.w * 0.6, 0.04, q.d * 0.16, 0.01), 0, 0.02, s * (q.d / 2 - q.d * 0.08)));
    return p.build();
  },
  ecap(q) { // SMD aluminium electrolytic: black base, can, black printed half on the negative side
    const p = new Part(); const R = Math.min(q.w, q.d) * 0.46;
    const base = new THREE.Shape(); const hw = q.w / 2, hd = q.d / 2, c = 0.16;
    base.moveTo(-hw + c, -hd); base.lineTo(hw - c, -hd); base.lineTo(hw, -hd + c); base.lineTo(hw, hd - c);
    base.lineTo(hw - c, hd); base.lineTo(-hw + c, hd); base.lineTo(-hw, hd - c); base.lineTo(-hw, -hd + c); base.closePath();
    p.add(M.sleeve, new THREE.ExtrudeGeometry(base, { depth: 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2), 0, 0, 0);
    p.add(M.alu, new THREE.CylinderGeometry(R, R, q.h - 0.12, 48), 0, 0.12 + (q.h - 0.12) / 2, 0);
    p.add(M.alu, new THREE.CylinderGeometry(R * 0.96, R, 0.03, 48), 0, q.h + 0.012, 0);
    const rot = q.neg > 0 ? 0 : Math.PI;
    p.add(M.print, new THREE.CylinderGeometry(R + 0.003, R + 0.003, q.h - 0.22, 48, 1, true, 0, Math.PI), 0, 0.14 + (q.h - 0.22) / 2, 0, rot);
    p.add(M.print, new THREE.CircleGeometry(R * 0.965, 48, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 0, q.h + 0.029, 0, rot);
    [Math.PI / 4, -Math.PI / 4].forEach((r) => p.add(M.sleeve, bx(R * 1.3, 0.008, 0.02), 0, q.h + 0.032, 0, r));
    [-1, 1].forEach((s) => p.add(M.tin, rb(0.12, 0.04, 0.28, 0.01), s * (hw + 0.03), 0.02, 0));
    return p.build();
  },
  led(q) { // 0805 LED: white body, coloured lens that lights up
    const p = new Part(); const alongX = q.ax === 'x';
    const L = alongX ? q.w : q.d, W = alongX ? q.d : q.w;
    const dims = (l, h, w) => (alongX ? [l, h, w] : [w, h, l]);
    p.add(M.white, rb(...dims(L * 0.8, q.h * 0.6, W * 0.95), 0.01), 0, q.h * 0.3, 0);
    p.add(LENS[q.col], rb(...dims(L * 0.55, q.h * 0.4, W * 0.8), 0.01), 0, q.h * 0.8, 0);
    [-1, 1].forEach((s) => { const o = s * (L / 2 - L * 0.08); p.add(M.tin, rb(...dims(L * 0.16, q.h * 0.62, W), 0.008), alongX ? o : 0, q.h * 0.31, alongX ? 0 : o); });
    return p.build();
  },
  melf(q) { // MiniMELF: red glass body, blue band, tin end caps, along z
    const p = new Part(); const L = q.d, R = q.w * 0.42;
    p.add(M.glassR, new THREE.CylinderGeometry(R, R, L * 0.72, 24), 0, R + 0.01, 0, 0, Math.PI / 2);
    p.add(M.blueBand, new THREE.CylinderGeometry(R * 1.01, R * 1.01, L * 0.07, 24), 0, R + 0.01, -L * 0.22, 0, Math.PI / 2);
    [-1, 1].forEach((s) => p.add(M.tin, new THREE.CylinderGeometry(R * 1.03, R * 1.03, L * 0.14, 24), 0, R + 0.01, s * L * 0.43, 0, Math.PI / 2));
    return p.build();
  },
  esp32(q) { // module PCB with castellated gold pads, shielding can and printed antenna
    const p = new Part();
    const [sx0, sz0, sx1, sz1] = q.shield;
    const sw = sx1 - sx0, sd = sz1 - sz0, scx = (sx0 + sx1) / 2 - q.x, scz = (sz0 + sz1) / 2 - q.z;
    p.add(M.modpcb, rb(q.w, 0.08, q.d, 0.01), 0, 0.04, 0);
    p.add(M.shield, rb(sw, 0.24, sd, 0.015), scx, 0.2, scz);
    const px0 = -q.w / 2, pitch = 0.127;
    for (let i = 0; i < 14; i++) [-1, 1].forEach((s) => p.add(M.gold, bx(0.07, 0.083, 0.06), px0 + 0.15 + i * pitch, 0.041, s * (q.d / 2 - 0.02)));
    for (let i = 0; i < 10; i++) p.add(M.gold, bx(0.06, 0.083, 0.07), px0 + 0.02, 0.041, -q.d / 2 + 0.3 + i * pitch);
    const g = p.build();
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const a = c.getContext('2d');
    a.fillStyle = '#22242a'; a.fillRect(0, 0, 256, 512); a.strokeStyle = '#c9a65a'; a.lineWidth = 9; a.beginPath();
    let y = 40; a.moveTo(40, y);
    for (let k = 0; k < 7; k++) { a.lineTo(216, y); y += 30; a.lineTo(216, y); a.lineTo(40, y); y += 30; a.lineTo(40, y); }
    a.stroke();
    const at = new THREE.CanvasTexture(c); at.colorSpace = THREE.SRGBColorSpace;
    const aw = q.w / 2 - (sx1 - q.x) - 0.03;
    const ant = new THREE.Mesh(new THREE.PlaneGeometry(aw, q.d * 0.92), new THREE.MeshStandardMaterial({ map: at, roughness: 0.55, side: THREE.DoubleSide }));
    ant.rotation.x = -Math.PI / 2; ant.position.set(q.w / 2 - aw / 2 - 0.015, 0.0815, 0); g.add(ant);
    labelOn(g, sw * 0.86, sd * 0.5, 0.32, ['ESP32-WROOM-32E', 'WiFi · Bluetooth'], true, 'rgba(70,72,76,.85)', scx, scz);
    return g;
  },
  dip(q) { // 4-way DIP switch
    const p = new Part();
    p.add(M.epoxy, rb(q.w * 0.78, q.h, q.d, 0.02), 0, q.h / 2, 0);
    for (let i = 0; i < 4; i++) {
      const z = -q.d / 2 + q.d * (0.14 + i * 0.24);
      p.add(M.slot, bx(q.w * 0.5, 0.01, 0.12), 0, q.h + 0.002, z);
      p.add(M.white, rb(0.13, 0.06, 0.1, 0.012), q.w * 0.1, q.h + 0.02, z);
      [-1, 1].forEach((s) => gull(p, M.tin, z, s * q.w * 0.39, 0.2, 0.07, q.h, s, 'x'));
    }
    return p.build();
  },
  btn(q) { // SMD tactile switch: metal frame, black plunger
    const p = new Part();
    p.add(M.btnBody, rb(q.w * 0.78, q.h * 0.55, q.d, 0.015), 0, q.h * 0.275, 0);
    p.add(M.epoxy, new THREE.CylinderGeometry(q.d * 0.3, q.d * 0.32, q.h * 0.45, 24), 0, q.h * 0.77, 0);
    [-1, 1].forEach((s) => [-1, 1].forEach((t) => p.add(M.tin, bx(0.08, 0.02, 0.05), s * q.w * 0.45, 0.012, t * q.d * 0.3)));
    return p.build();
  },
  jst(q) { // JST PH side-entry SMD: nylon housing toward the board edge (-z), four contacts, two mount tabs
    const p = new Part(); const hd = 0.56, hz = -q.d / 2 + hd / 2;
    const pins = q.x < 0.5 ? [-0.32, -0.12, 0.08, 0.28] : [-0.33, -0.13, 0.07, 0.27];
    p.add(M.nylon, rb(q.w * 0.84, q.h, hd, 0.02), 0, q.h / 2, hz);
    p.add(M.slot, bx(q.w * 0.64, q.h * 0.55, 0.04), 0, q.h * 0.5, -q.d / 2 - 0.005);
    [-1, 1].forEach((s) => p.add(M.tin, bx(0.16, 0.3, 0.32), s * 0.52, 0.15, -q.d / 2 + 0.18));
    pins.forEach((x) => {
      p.add(M.tin, bx(0.06, 0.022, q.d - hd + 0.04), x, 0.012, hz + hd / 2 + (q.d - hd) / 2 - 0.02);
      p.add(M.tin, bx(0.06, q.h * 0.4, 0.03), x, q.h * 0.2, hz + hd / 2 + 0.01);
    });
    return p.build();
  },
};

// ---------- assemble the board ----------
const T = 0.16, HALF = T / 2;
const model = new THREE.Group();
scene.add(model);
{
  const body = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2).translate(0, -HALF, 0);
  const b = new THREE.Mesh(body, M.edge); b.castShadow = true; model.add(b);
  const top = new THREE.Mesh(face(), M.top); top.position.y = HALF + 0.001; top.receiveShadow = true; model.add(top);
  const bot = new THREE.Mesh(face(), M.bot); bot.position.y = -HALF - 0.001; bot.receiveShadow = true; model.add(bot);
}
const fcu = new THREE.Mesh(face(), M.fcu); model.add(fcu);
const bcu = new THREE.Mesh(face(), M.bcu); model.add(bcu);

const parts = [];
fetch('../3d/parts.json').then((r) => r.json()).then((list) => {
  list.forEach((q, i) => {
    if (q.t === 'ic' && q.s < 0) q.label = q.n === 8 ? ['IR2110S'] : q.n === 7 ? ['LMV324'] : ['INA240'];
    const build = B[q.t]; if (!build) return;
    const g = new THREE.Group(); g.add(build(q));
    if (q.s < 0) g.scale.y = -1; // mirror onto the underside, keeping x and z where KiCad put them
    const base = q.s * HALF;
    g.position.set(q.x, base, q.z);
    model.add(g);
    const big = q.w * q.d > 0.3;
    parts.push({ obj: g, base, lift: q.s * (big ? 1.5 + q.h * 1.6 : 0.9 + (i % 5) * 0.08), rot: Math.sin(q.x * 3 + q.z * 5) * 0.12, delay: (Math.abs(q.x) + Math.abs(q.z)) * 0.025 });
  });
  if (!LEGACY) buildStatic();
  root.classList.add('parts-ready');
  if (!intro.ready) { intro.t0 = clock.elapsedTime; intro.ready = true; }
}).catch((err) => console.warn('parts', err));

// While the board is in one piece, all the parts are drawn as one merged mesh per material (about 25 draw calls instead of
// about 300). The parts' own meshes come back only while the layers are pulled apart.
const merged = new THREE.Group(); merged.visible = false; model.add(merged);
const mergeable = [];
let exploded = true;
function buildStatic() {
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), m4 = new THREE.Matrix4(), bins = new Map();
  for (const q of parts) q.obj.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o.material.map) return; // labels and the antenna keep their own mesh
    m4.multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(m4);
    if (m4.determinant() < 0) { // mirrored onto the underside: flip the triangle order so the faces stay outward
      for (const name of ['position', 'normal', 'uv']) {
        const a = g.attributes[name]; if (!a) continue; const s = a.itemSize, arr = a.array;
        for (let i = 0; i < arr.length; i += 3 * s) for (let c = 0; c < s; c++) { const k = arr[i + s + c]; arr[i + s + c] = arr[i + 2 * s + c]; arr[i + 2 * s + c] = k; }
      }
    }
    if (!bins.has(o.material)) bins.set(o.material, []);
    bins.get(o.material).push(g);
    mergeable.push(o);
  });
  bins.forEach((list, mat) => { const mesh = new THREE.Mesh(mergeGeometries(list, false), mat); mesh.castShadow = mesh.receiveShadow = true; merged.add(mesh); });
  exploded = true; setExploded(false);
}
function setExploded(on) {
  if (on === exploded || !mergeable.length) return;
  exploded = on; merged.visible = !on;
  for (const o of mergeable) o.visible = on;
}

// soft floor shadow under the board
const shadow = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(0.6, 'rgba(0,0,0,.2)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(13, 14), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -1.4; scene.add(sh);
  return sh;
})();

// ---------- camera path ----------
// fl 0 = top side up, 1 = turned over to show the underside (turning mirrors x, so underside targets use -x).
// ox shifts the board sideways on screen (+ = to the left) so each text card sits on clear background.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const keys = HERO
  ? [{ p: V(12.3, 10.1, 14.9), t: V(0, -0.3, 0.2), e: 0, ry: -0.35, fl: 0, ox: -0.21, glow: 0 }]
  : [
    { p: V(13.8, 11.0, 16.8), t: V(0, -0.2, 0.2), e: 0, ry: -0.32, fl: 0, ox: -0.17, glow: 0 },     // title
    { p: V(8.5, 7.5, 10.5), t: V(0, 0, 0), e: 0, ry: -0.2, fl: 0, ox: 0.2, glow: 0 },               // A why we built it (card right)
    { p: V(-9.5, 4.8, 8.5), t: V(0, 0, 0.4), e: 0, ry: 0.15, fl: 0, ox: -0.2, glow: 0 },            // B the need (card left)
    { p: V(0.8, 11.5, 4.0), t: V(-0.2, 0, 0.6), e: 0, ry: 0, fl: 0, ox: 0.2, glow: 1 },             // C not a normal driver (card right)
    { p: V(-0.3, 5.6, 3.9), t: V(-1.7, 0.15, -2.0), e: 0, ry: -0.05, fl: 0, ox: -0.2, glow: 0 },    // 01 power in
    { p: V(2.6, 6.0, 7.8), t: V(-0.3, 0.2, 1.6), e: 0, ry: -0.06, fl: 0, ox: 0.2, glow: 1 },        // 02 inverter
    { p: V(3.0, 5.2, 6.4), t: V(0.3, 0.0, 1.2), e: 0, ry: 0.0, fl: 1, ox: -0.2, glow: 0 },          // 03 gate drivers, underside
    { p: V(-3.4, 5.0, 7.6), t: V(-0.7, 0.0, 2.8), e: 0, ry: 0.04, fl: 1, ox: 0.2, glow: 0 },        // 04 sensing, underside
    { p: V(-3.2, 5.4, 3.0), t: V(-2.0, 0.0, -1.8), e: 0, ry: 0.08, fl: 1, ox: -0.2, glow: 0 },      // 05 ESP32, underside
    { p: V(-10.5, 6.8, 13.5), t: V(0.4, 0.0, 0.0), e: 1, ry: -0.3, fl: 0.5, ox: 0.18, glow: 0 },    // 06 layers apart
    { p: V(-6.5, 14.5, 16.5), t: V(0.0, 0.0, 0.0), e: 1, ry: -0.6, fl: 0.5, ox: 0, glow: 0 },       // exit
  ];
const N = keys.length;
const curP = N > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => k.p), false, 'centripetal') : null;
const curT = N > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => k.t), false, 'centripetal') : null;
const ease = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const cur = { p: keys[0].p.clone(), t: keys[0].t.clone(), e: 0, ry: keys[0].ry, fl: keys[0].fl, ox: keys[0].ox, oy: 0, glow: keys[0].glow };
const tgt = { p: new THREE.Vector3(), t: new THREE.Vector3(), e: 0, ry: 0, fl: 0, ox: 0, oy: 0, glow: 0 };
// Project pages: the camera follows the flyover (js/flyover.js). While it is shut, the board holds the title shot behind the top section.
const FLY = window.FLY || { open: false, p: () => 0 };
// the vertical view offset that centres the board on .hero-board, above the Fly over button that sits at its bottom
const zoneEl = document.querySelector('.hero-board'), zoneBtn = zoneEl && zoneEl.querySelector('.fly-btn');
const zoneMQ = matchMedia('(max-width: 1100px) and (orientation: portrait)'); // the same rule as css/flyover.css
function boardZone() {
  if (!zoneEl || !zoneMQ.matches) return null;
  const r = zoneEl.getBoundingClientRect(), b = zoneBtn ? zoneBtn.offsetHeight + 8 : 0;
  return 0.5 - (r.top + (r.height - b) / 2) / H;
}
const progress = () => (HERO ? 0 : Math.min(N - 1, Math.max(0, FLY.p())));
function sample(pr) {
  if (N === 1) { const k = keys[0]; tgt.p.copy(k.p); tgt.t.copy(k.t); Object.assign(tgt, { e: k.e, ry: k.ry, fl: k.fl, ox: k.ox, glow: k.glow }); return; }
  const i = Math.min(N - 2, Math.floor(pr));
  const f = ease(clamp01((pr - i - 0.14) / 0.72)); // the camera rests at each stop while its card is read
  const u = (i + f) / (N - 1);
  curP.getPoint(u, tgt.p); curT.getPoint(u, tgt.t);
  const a = keys[i], b = keys[i + 1], m = (k) => a[k] + (b[k] - a[k]) * f;
  tgt.e = m('e'); tgt.ry = m('ry'); tgt.fl = m('fl'); tgt.ox = m('ox'); tgt.glow = m('glow');
}

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
// home page: drag to turn the board, with an opening fly-around once the parts are in
const drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, last: -10, used: false };
const intro = { t0: 0, ready: false, done: reduce || !HERO };
if (HERO) {
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => {
    drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.vy = drag.vp = 0;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
    if (!drag.used) { drag.used = true; root.classList.add('dragged'); }
    intro.done = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag.on) return;
    const dx = (e.clientX - drag.x) / innerWidth, dy = (e.clientY - drag.y) / innerHeight;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.yaw += dx * 5.5; drag.pitch += dy * 4.5;
    drag.vy = dx * 5.5; drag.vp = dy * 4.5; drag.last = clock.elapsedTime;
  });
  const up = (e) => { drag.on = false; canvas.style.cursor = 'grab'; drag.last = clock.elapsedTime; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
}
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eul = new THREE.Euler(), right = new THREE.Vector3();
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
let W = 1, H = 1, portrait = false, phoneHero = false, phoneFit = 1, phoneOy = 0;
// Projected extent of the board (parts included) from the home camera, as tan of the view angle, worked out over a full turn
// around the vertical axis with the bob, and no tilt or flip: half-width, lowest and highest point.
const PH_X = 0.2716, PH_Y0 = -0.1450, PH_Y1 = 0.1172, PH_M = 0.008;
function resize() {
  // home page on a phone held upright: the board gets its own box under the top bar, as wide as the screen and only as tall as it needs
  phoneHero = HERO && innerWidth <= 800 && innerWidth < innerHeight * 0.9;
  const nav = document.getElementById('nav'), top = phoneHero && nav ? Math.round(nav.getBoundingClientRect().height) : 0;
  W = innerWidth;
  const hT = PH_X / 0.96, vT = PH_Y1 + PH_M, vB = PH_Y0 - PH_M;
  H = phoneHero ? Math.round(W * (vT - vB) / (2 * hT)) : innerHeight;
  portrait = !phoneHero && W < H * 0.9;
  canvas.style.top = phoneHero ? top + 'px' : '';
  canvas.style.height = phoneHero ? H + 'px' : '';
  if (phoneHero) document.documentElement.style.setProperty('--boardh', (top + H) + 'px'); else document.documentElement.style.removeProperty('--boardh');
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = phoneHero ? THREE.MathUtils.radToDeg(2 * Math.atan((vT - vB) / 2)) : portrait ? 48 : 32;
  camera.updateProjectionMatrix();
  phoneFit = 1;
  phoneOy = phoneHero ? -((vT + vB) / 2) / (vT - vB) : 0; // centre the board's full range in the box
  if (phoneHero) cur.oy = phoneOy;
}
addEventListener('resize', resize);
resize();

// six-step order: the two conducting phases glow, the floating one stays dim (A+B-, A+C-, B+C-, B+A-, C+A-, C+B-)
const SIX = [[1, 1, 0.08], [1, 0.08, 1], [0.08, 1, 1], [1, 1, 0.08], [1, 0.08, 1], [0.08, 1, 1]];
const clock = new THREE.Clock();
let lastScroll = -1e9, lastFrame = 0, slow = 0;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true, capture: true }); // capture: the flyover scrolls in its own box
// closing the flyover far down the page: put the board straight back on the title shot, ready for when the top comes back into view
document.addEventListener('fly', (e) => {
  lastScroll = performance.now();
  if (!e.detail.open && window.scrollY > innerHeight * 0.8) { sample(0); cur.p.copy(tgt.p); cur.t.copy(tgt.t); for (const n of ['e', 'ry', 'fl', 'ox', 'glow']) cur[n] = tgt[n]; }
});
const hud = PERF ? Object.assign(document.createElement('div'), { style: 'position:fixed;left:8px;bottom:8px;z-index:9999;font:12px/1.35 ui-monospace,monospace;background:rgba(0,0,0,.75);color:#9f9;padding:6px 8px;border-radius:6px;white-space:pre;pointer-events:none' }) : null;
if (hud) document.body.appendChild(hud);
const ft = [];
let hudT = 0;
setTimeout(() => { if (!intro.ready) { intro.ready = true; intro.t0 = clock.elapsedTime; } }, 2500);
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  now = now || performance.now();
  // on a phone, when nobody is scrolling or dragging, 30 frames a second is enough for the slow sway and the blinking LEDs
  const busy = now - lastScroll < 700 || drag.on || !intro.done || (cur.e > 0.002 && cur.e < 0.998);
  if (PHONE && !busy && now - lastFrame < 31) return;
  const gap = now - lastFrame; lastFrame = now;
  if (PHONE) {
    const scrolling = now - lastScroll < 300;
    if (!scrolling) { slow = 0; if (dpr !== DPR_MAX) { dpr = DPR_MAX; resize(); } } // at rest: always full sharpness
    else if (gap < 200) { // while scrolling only: step down if frames run slow
      if (gap > 24) slow += gap; else slow = Math.max(0, slow - gap);
      if (slow > 250 && dpr > DPR_MIN) { dpr = Math.max(DPR_MIN, dpr - 0.25); slow = 0; resize(); }
    }
  }
  if (hud && gap < 500) {
    ft.push(gap); if (ft.length > 120) ft.shift();
    if (now - hudT > 500) {
      hudT = now; const s = [...ft].sort((a, b) => a - b), med = s[s.length >> 1] || 0, p90 = s[Math.floor(s.length * 0.9)] || 0;
      hud.textContent = `${LEGACY ? 'legacy' : PHONE ? 'phone' : 'desktop'}  ${W}x${H} @${dpr.toFixed(2)}\nframe ${med.toFixed(1)} ms (p90 ${p90.toFixed(1)})  ${(1000 / (med || 1)).toFixed(0)} fps\ncalls ${renderer.info.render.calls}  tris ${(renderer.info.render.triangles / 1000).toFixed(0)}k`;
    }
  }
  const dt = Math.min(clock.getDelta(), 0.05);
  const pr = progress();
  // the board fades as the top section scrolls away and is not drawn at all once it is gone, unless the flyover is open
  const op = !HERO && FLY.open ? 1 : Math.max(0, 1 - window.scrollY / (innerHeight * 0.8));
  canvas.style.opacity = op.toFixed(3);
  if (op <= 0) return;
  sample(pr);
  // on a tall phone screen the card sits low, so the board moves up instead of sideways
  // phone held upright, flyover shut: the board sits in its own zone in the top section (.hero-board) and scrolls with it
  const zone = portrait && !HERO && !FLY.open ? boardZone() : null;
  if (phoneHero) { tgt.ox = 0; tgt.oy = phoneOy; cur.ox = 0; }
  else if (zone) { tgt.ox = 0; tgt.oy = zone; }
  else if (portrait) { tgt.oy = Math.abs(tgt.ox) > 0.05 ? 0.16 : 0.06; tgt.ox = 0; } else tgt.oy = 0;
  const k = reduce ? 1 : 1 - Math.exp(-dt * 3.4);
  cur.p.lerp(tgt.p, k); cur.t.lerp(tgt.t, k);
  for (const n of ['e', 'ry', 'fl', 'ox', 'oy', 'glow']) cur[n] += (tgt[n] - cur[n]) * k;
  if (zone) { cur.oy = tgt.oy; cur.ox = 0; } // follow the zone exactly while the page scrolls
  const km = reduce ? 1 : 1 - Math.exp(-dt * 2.6);
  mouse.sx += (mouse.x - mouse.sx) * km; mouse.sy += (mouse.y - mouse.sy) * km;

  const t = clock.elapsedTime;
  const sway = reduce ? 0 : Math.sin(t * 0.32) * 0.035;
  if (!HERO) {
    model.rotation.set(mouse.sy * 0.06, cur.ry + mouse.sx * 0.16 + sway, ease(clamp01(cur.fl)) * Math.PI, 'YXZ');
  } else {
    // opening fly-around: zoom in while turning, flip to show the underside, flip back and settle
    let iy = 0, ifl = 0, iz = 1;
    if (!intro.done) {
      const p = intro.ready ? clamp01((t - intro.t0) / 5.2) : 0;
      const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      iy = -(1 - inOut(p)) * Math.PI * 1.6;
      ifl = phoneHero ? 0 : Math.sin(Math.PI * clamp01((p - 0.28) / 0.5));
      iz = 1 + 0.85 * Math.pow(1 - clamp01(p / 0.4), 3);
      if (p >= 1) intro.done = true;
    }
    intro.zoom = iz;
    // drag inertia; after a few idle seconds the tilt eases back and the slow turn resumes
    const idle = t - drag.last;
    if (!drag.on) {
      drag.yaw += drag.vy; drag.pitch += drag.vp;
      drag.vy *= Math.exp(-dt * 4); drag.vp *= Math.exp(-dt * 4);
      if (idle > 3.5) drag.pitch += (0 - drag.pitch) * (1 - Math.exp(-dt * 1.2));
    }
    drag.spin = (drag.spin || 0) + (reduce || drag.on || idle < 2.5 || !intro.done ? 0 : dt * 0.085);
    eul.set(0, cur.ry + drag.spin + drag.yaw + iy + sway + mouse.sx * 0.12, ease(clamp01(ifl)) * Math.PI, 'YXZ');
    qA.setFromEuler(eul);
    camera.updateMatrixWorld(); right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    qB.setFromAxisAngle(right, phoneHero ? 0 : drag.pitch + mouse.sy * 0.06);
    model.quaternion.copy(qB.multiply(qA));
  }
  model.position.y = reduce ? 0 : Math.sin(t * 0.55) * 0.045;

  const e = cur.e;
  for (const q of parts) {
    const s = ease(clamp01(e * 1.3 - q.delay));
    q.obj.position.y = q.base + s * q.lift;
    q.obj.rotation.z = s * q.rot * 0.25;
  }
  setExploded(e > 0.002);
  const se = ease(clamp01(e));
  fcu.visible = bcu.visible = se > 0.004;
  fcu.position.y = HALF + se * 0.78; M.fcu.opacity = se * 0.92;
  bcu.position.y = -HALF - se * 0.78; M.bcu.opacity = se * 0.92;
  shadow.material.opacity = 1 - se;

  // current flowing through the inverter in six-step order, and the status LEDs
  const st = reduce ? 0 : Math.floor(t / 0.42) % 6, w = SIX[st];
  phaseU.uPh.value.set(w[0], w[1], w[2]); phaseU.uT.value = t;
  M.top.emissiveIntensity = cur.glow * 1.1;
  const blink = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * 2.2);
  if (HERO) { M.lensG.emissiveIntensity = 1.1; M.lensB.emissiveIntensity = 0; M.lensR.emissiveIntensity = 0; } // home page: overview only, no switching
  else { M.lensG.emissiveIntensity = 1.3; M.lensB.emissiveIntensity = 0.9 * blink; M.lensR.emissiveIntensity = 0.7 * (st % 2); }

  // keep the board on the side away from the text
  if (Math.abs(cur.ox) > 0.002 || Math.abs(cur.oy) > 0.002) camera.setViewOffset(W, H, cur.ox * W, cur.oy * H, W, H); else camera.clearViewOffset();

  camera.position.copy(cur.p);
  if (!reduce && !HERO) { camera.position.x += Math.sin(t * 0.21) * 0.16; camera.position.y += Math.cos(t * 0.17) * 0.1; }
  if (HERO) { camera.position.sub(cur.t).multiplyScalar((intro.zoom || 1) * phoneFit).add(cur.t); if (!phoneHero) camera.position.y += (window.scrollY / innerHeight) * 3; }
  camera.lookAt(cur.t);
  if (PHONE) renderer.shadowMap.needsUpdate = frameNo++ % 2 === 0 || drag.on || (cur.e > 0.002 && cur.e < 0.998);
  renderer.render(scene, camera);
}
frame();
root.classList.add('scene-ready');
