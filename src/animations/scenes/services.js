// Service pages and the services overview.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

// implementation: lift-off. A rocket hovers with a flickering flame and speed lines
function rocket() {
  const body = cyl(0.36, 0.42, 1.5, WHITE);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.6, 48), gloss(BLUE));
  nose.position.y = 1.05;
  const win = ball(0.15, NAVY);
  win.position.set(0, 0.3, 0.36);
  const fins = [0, 1, 2].map(i => {
    const f = extrude(poly([[0, 0], [0.4, -0.35], [0.4, -0.55], [0, -0.35]]), 0.06, NAVY, 0.02);
    f.position.set(0.5, -0.55, 0);
    const p = group(f);
    p.rotation.y = (i / 3) * Math.PI * 2;
    return p;
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 32), gloss(SKY, { emissive: BLUE, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }));
  flame.rotation.x = Math.PI;
  flame.position.y = -1.1;
  const ship = group(body, nose, win, ...fins, flame);
  const streaks = [...Array(6)].map((_, i) => {
    const s = cyl(0.015, 0.015, 0.7, i % 2 ? SKY : 0x9db0c8, 8);
    s.userData = { x: Math.cos(i * 1.7) * 1.1, z: Math.sin(i * 1.7) * 0.6, o: i / 6 };
    return s;
  });
  const g = group(ship, ...streaks);
  g.rotation.set(0, 0, -0.35);
  return {
    object: g,
    tick(t) {
      ship.position.y = Math.sin(t * 1.6) * 0.1;
      ship.rotation.y = t * 0.4;
      flame.scale.set(1, 0.85 + Math.abs(Math.sin(t * 23)) * 0.3, 1);
      streaks.forEach(s => {
        const f = (t * 0.9 + s.userData.o) % 1;
        s.position.set(s.userData.x, 1.6 - f * 3.4, s.userData.z);
        s.scale.setScalar(Math.sin(f * Math.PI) + 0.001);
      });
    },
  };
}

// data migration: records hop from the old system onto ActyvateHR
function migrate() {
  const from = cyl(0.85, 0.85, 0.16, 0x9db0c8, 64), to = cyl(0.85, 0.85, 0.16, BLUE, 64);
  from.position.set(-1.25, -0.6, 0);
  to.position.set(1.25, -0.6, 0);
  const pile = [0, 1, 2].map(i => {
    const m = box(0.42, 0.18, 0.42, WHITE, 0.04);
    m.position.set(-1.25, -0.42 + i * 0.2, 0);
    return m;
  });
  const movers = [...Array(5)].map((_, i) => box(0.32, 0.32, 0.32, i % 2 ? WHITE : SKY, 0.06));
  const g = group(from, to, ...pile, ...movers);
  g.rotation.set(0.35, -0.2, 0);
  return {
    object: g,
    tick(t) {
      movers.forEach((m, i) => {
        const f = (t * 0.35 + i / movers.length) % 1;
        m.position.set(-1.25 + f * 2.5, -0.3 + Math.sin(f * Math.PI) * 1.4, 0);
        m.rotation.set(f * Math.PI, f * Math.PI * 1.5, 0);
        m.scale.setScalar(Math.min(1, Math.sin(f * Math.PI) * 3) + 0.001);
      });
      to.scale.setScalar(1 + Math.max(0, Math.sin(t * 2.2)) * 0.03);
    },
  };
}

// payroll setup: coins stack up next to a payslip
function coins() {
  const stack = [...Array(7)].map((_, i) => {
    const c = cyl(0.45, 0.45, 0.12, i % 2 ? BLUE : 0x29a9f5, 48);
    c.position.x = -0.6;
    c.userData = { y: -1 + i * 0.13, i };
    return c;
  });
  const slip = lineCard(1.4, 1.8, WHITE, [[0.35, 0.5, NAVY], [0.15, 0.9], [0, 0.7], [-0.15, 0.85], [-0.35, 0.4, BLUE]], 0xcfe0f0);
  slip.position.set(0.85, 0.15, -0.3);
  slip.rotation.y = -0.25;
  const g = group(...stack, slip);
  g.rotation.set(0.25, -0.35, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 6, 0.55, 0.3) * stack.length;
      stack.forEach(c => {
        const f = clamp01(k - c.userData.i);
        c.position.y = c.userData.y + (1 - ease(f)) * 2;
        c.scale.setScalar(f > 0 ? 1 : 0.001);
      });
      slip.position.y = 0.15 + Math.sin(t * 1.1) * 0.06;
    },
  };
}

// training: a graduation cap over a book, tassel swinging
function cap() {
  const book = box(2, 0.32, 1.4, BLUE, 0.05);
  book.position.y = -0.9;
  const leaves = box(1.9, 0.24, 1.3, WHITE, 0.03);
  leaves.position.set(0.04, -0.9, 0);
  const crown = cyl(0.55, 0.62, 0.45, NAVY);
  crown.position.y = -0.45;
  const board = box(1.9, 0.08, 1.9, NAVY, 0.03);
  board.rotation.y = Math.PI / 4;
  board.position.y = -0.18;
  const button = ball(0.07, BLUE);
  button.position.y = -0.12;
  const end = ball(0.08, BLUE);
  end.position.set(0.95, -0.65, 0);
  const tassel = group(link(V(0, 0, 0), V(0.95, -0.05, 0), BLUE, 0.015), link(V(0.95, -0.05, 0), V(0.95, -0.6, 0), BLUE, 0.015), end);
  tassel.position.y = -0.12;
  const hat = group(crown, board, button, tassel);
  const g = group(book, leaves, hat);
  g.rotation.set(0.35, -0.5, 0);
  return {
    object: g,
    tick(t) {
      hat.position.y = 0.25 + Math.sin(t * 1.4) * 0.1;
      hat.rotation.y = Math.sin(t * 0.6) * 0.4;
      tassel.rotation.z = Math.sin(t * 2.2) * 0.12;
    },
  };
}

// premium support: a lifebuoy turning, with ripples
function buoy() {
  const ring = group(torus(1.34, 0.02, NAVY));
  for (let i = 0; i < 8; i++) {
    const s = torus(1, 0.3, i % 2 ? WHITE : BLUE, Math.PI / 4);
    s.rotation.z = (i * Math.PI) / 4;
    ring.add(s);
  }
  const ripples = [0, 1, 2].map(() => {
    const r = pulseRing(1.3, 1.36);
    r.position.z = -0.3;
    return r;
  });
  const g = group(ring, ...ripples);
  g.rotation.set(0.35, -0.3, 0);
  return {
    object: g,
    tick(t) {
      ring.rotation.z = t * 0.35;
      ring.position.y = Math.sin(t * 1.3) * 0.07;
      ripples.forEach((r, i) => {
        const f = (t * 0.35 + i / 3) % 1;
        r.scale.setScalar(1 + f * 0.6);
        r.material.opacity = (1 - f) * 0.5;
      });
    },
  };
}

// services overview: a rollout road with milestone flags that light as the marker passes
function roadmap() {
  const curve = new THREE.CatmullRomCurve3([V(-1.7, 0, 0.6), V(-0.6, 0, -0.55), V(0.45, 0, 0.5), V(1.6, 0, -0.45)]);
  const road = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.08, 12, false), gloss(SKY));
  const off = new THREE.Color(WHITE), on = new THREE.Color(BLUE);
  const marks = [0.1, 0.4, 0.7, 0.97].map(u => {
    const p = curve.getPoint(u);
    const pole = cyl(0.02, 0.02, 0.62, NAVY, 10);
    pole.position.set(p.x, 0.31, p.z);
    const flag = box(0.3, 0.19, 0.03, WHITE, 0.02);
    flag.position.set(p.x + 0.16, 0.52, p.z);
    return { u, pole, flag };
  });
  const runner = ball(0.13, BLUE);
  const g = group(road, runner, ...marks.flatMap(m => [m.pole, m.flag]));
  g.rotation.set(0.5, -0.15, 0);
  return {
    object: g,
    tick(t) {
      const u = (t * 0.11) % 1, p = curve.getPoint(u);
      runner.position.set(p.x, 0.15 + Math.abs(Math.sin(t * 7)) * 0.07, p.z);
      marks.forEach(m => {
        m.flag.material.color.lerpColors(off, on, clamp01((u - m.u + 0.02) / 0.05));
        m.flag.rotation.y = Math.sin(t * 3 + m.u * 9) * 0.25;
      });
    },
  };
}

export { rocket, migrate, coins, cap, buoy, roadmap };
