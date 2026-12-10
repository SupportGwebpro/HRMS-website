// Shared kit for the inner-page hero scenes: palette, materials, geometry helpers, easing.
// Each scene builder returns { object, tick(t) }; t is seconds since start. Size scenes to
// roughly a radius of 1.8 around the origin.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const BLUE = 0x00a3f9, NAVY = 0x12325b, SKY = 0xa9ddfb, WHITE = 0xf7fbff, MID = 0x3d7fc4;

// ---------- helpers ----------
export const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
export const box = (w, h, d, c = WHITE, r = 0.06) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), gloss(c));
export const ball = (r, c = WHITE) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), gloss(c));
export const cyl = (rt, rb, h, c = WHITE, seg = 48) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), gloss(c));
export const torus = (R, r, c = NAVY, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 24, 120, arc), gloss(c));
export const group = (...kids) => {
  const g = new THREE.Group();
  if (kids.length) g.add(...kids);
  return g;
};
export const extrude = (shape, depth, c, bevel = 0.03) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 32 });
  g.center();
  return new THREE.Mesh(g, gloss(c));
};
export const poly = pts => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
export const UP = new THREE.Vector3(0, 1, 0);
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// a thin rod between two points
export const link = (a, b, c = NAVY, r = 0.018) => {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = cyl(r, r, d.length(), c, 12);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
};
export const clamp01 = x => Math.min(1, Math.max(0, x));
export const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
// a looping 0..1 value: rise for `up` of the period, hold, then fall back
export const cycle = (t, period, up = 0.35, hold = 0.45) => {
  const p = (t % period) / period;
  return p < up ? ease(p / up) : p < up + hold ? 1 : 1 - ease((p - up - hold) / (1 - up - hold));
};
export const pulseRing = (r1, r2) => new THREE.Mesh(new THREE.RingGeometry(r1, r2, 64), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
export const starShape = (R = 0.5, r = 0.21) => poly([...Array(10)].map((_, i) => [Math.cos(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r : R), Math.sin(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r : R)]));
// a card with text lines: lines are [y as a fraction of height, length 0..1, colour?]
export const lineCard = (w, h, c, lines, ink) => {
  const g = group(box(w, h, 0.06, c, 0.04));
  lines.forEach(([y, len, col]) => {
    const lw = w * 0.75 * len;
    const l = box(lw, 0.07, 0.02, col ?? ink, 0.02);
    l.position.set(-w * 0.375 + lw / 2, y * h, 0.04);
    g.add(l);
  });
  return g;
};

// ---------- shared look (use these so every scene reads as one family) ----------
// frosted glass panel material
export const glass = (color = SKY, o = {}) => gloss(color, { transparent: true, opacity: 0.42, roughness: 0.06, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, ...o });
// satin metal accent
export const metal = (color = WHITE, o = {}) => gloss(color, { metalness: 0.55, roughness: 0.2, ...o });
// overshooting ease for pops (0..1 -> 0..1 with a small bounce past 1)
export const easeBack = x => {
  const c = 1.70158, p = clamp01(x) - 1;
  return 1 + (c + 1) * p * p * p + c * p * p;
};
// critically damped settle from 0 to 1 with a light wobble
export const spring = x => 1 - Math.exp(-6 * clamp01(x)) * Math.cos(9 * clamp01(x));
// a display plinth: navy base, white top, thin blue rim; scenes stand on it at y = top
export const plinth = (r = 1.45, top = -1.05) => {
  const base = cyl(r, r * 1.04, 0.14, NAVY, 96);
  base.position.y = top - 0.11;
  const deck = cyl(r * 0.96, r * 0.96, 0.06, WHITE, 96);
  deck.position.y = top - 0.03;
  const rim = torus(r * 0.97, 0.012, BLUE);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = top;
  return group(base, deck, rim);
};
// a floating UI chip: rounded pill with a status dot and a text bar; `on` colours the dot
export const chip = (w = 0.9, dot = BLUE, bg = WHITE, bar = SKY) => {
  const h = 0.26;
  const g = group(box(w, h, 0.06, bg, h / 2));
  const d = ball(0.055, dot);
  d.position.set(-w / 2 + 0.15, 0, 0.05);
  const b = box(w - 0.42, 0.06, 0.02, bar, 0.03);
  b.position.set(0.08, 0, 0.04);
  g.add(d, b);
  return g;
};
// gentle idle bob for floating parts
export const bob = (obj, t, amp = 0.05, speed = 1.2, phase = 0) => {
  obj.position.y = (obj.userData.y0 ??= obj.position.y) + Math.sin(t * speed + phase) * amp;
};
