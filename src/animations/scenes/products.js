// Product pages and the products overview.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

// hiring: candidates drop into a funnel; one in three comes out as a hire onto the offer card
function funnel() {
  const prof = [[0.1, -0.55], [0.12, -0.1], [0.5, 0.35], [1.05, 0.85], [1.12, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const f = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), gloss(SKY, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.1 }));
  f.position.y = 0.35;
  const rim = torus(1.12, 0.03, NAVY);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.25;
  const card = box(1.3, 0.1, 0.85, NAVY);
  card.position.y = -1.2;
  const dots = [...Array(9)].map((_, i) => ball(0.11, i % 3 === 0 ? BLUE : WHITE));
  const g = group(f, rim, card, ...dots);
  g.rotation.set(0.35, 0, 0);
  return {
    object: g,
    tick(t) {
      dots.forEach((d, i) => {
        const p = (t * 0.28 + i / dots.length) % 1, hire = i % 3 === 0;
        let y = 1.7 - p * 3;
        const rad = 0.95 * (1 - clamp01((1.55 - y) / 1.3)) + 0.04;
        if (hire) y = Math.max(y, -1.05);
        const a = i * 2.4 + t * 1.5;
        d.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
        d.scale.setScalar(Math.max(0.001, !hire && y < -0.2 ? 1 - (-0.2 - y) * 4 : p > 0.94 ? (1 - p) / 0.06 : 1));
      });
      g.rotation.y = t * 0.15;
    },
  };
}

// assessments: a scorecard whose skill bars fill, then a pass badge pops
function scorecard() {
  const card = lineCard(2, 2.5, WHITE, [[0.38, 0.45, NAVY]], 0xcfe0f0);
  const targets = [0.9, 0.65, 0.8, 0.5];
  const bars = targets.map((_, i) => {
    const track = box(1.5, 0.14, 0.03, 0xe3edf7, 0.05);
    track.position.set(0, 0.35 - i * 0.42, 0.04);
    const bar = box(1, 0.14, 0.05, i === 0 ? BLUE : MID, 0.05);
    bar.position.set(0, 0.35 - i * 0.42, 0.06);
    card.add(track, bar);
    return bar;
  });
  const tick = extrude(poly([[-0.14, 0], [-0.05, -0.1], [0.15, 0.1], [0.11, 0.14], [-0.05, -0.02], [-0.1, 0.04]]), 0.04, WHITE, 0.01);
  tick.position.z = 0.3;
  const badge = group(ball(0.3, BLUE), torus(0.4, 0.03, NAVY), tick);
  badge.position.set(0.95, 1.15, 0.3);
  const g = group(card, badge);
  g.rotation.set(-0.08, -0.35, 0.06);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 6, 0.3, 0.55);
      bars.forEach((b, i) => {
        const w = Math.max(0.001, 1.5 * targets[i] * clamp01(k * 1.4 - i * 0.12));
        b.scale.x = w;
        b.position.x = -0.75 + w / 2;
      });
      badge.scale.setScalar(Math.max(0.001, clamp01((k - 0.7) / 0.3)));
      badge.rotation.y = Math.sin(t * 1.2) * 0.5;
      g.position.y = Math.sin(t * 1.1) * 0.06;
    },
  };
}

// attendance: a wall clock ticking, with clock-in tiles floating below it
function clock() {
  const face = cyl(1.15, 1.15, 0.16, WHITE, 64);
  face.rotation.x = Math.PI / 2;
  const rim = torus(1.17, 0.07, NAVY);
  const ticks = [...Array(12)].map((_, i) => {
    const m = box(0.05, i % 3 ? 0.12 : 0.22, 0.03, i % 3 ? 0x9db0c8 : NAVY, 0.01);
    const a = (i / 12) * Math.PI * 2;
    m.position.set(Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0.1);
    m.rotation.z = -a;
    return m;
  });
  const hand = (len, w, c) => {
    const h = box(w, len, 0.04, c, w / 2);
    h.position.y = len / 2 - 0.08;
    const p = group(h);
    p.position.z = 0.13;
    return p;
  };
  const hr = hand(0.55, 0.09, NAVY), mn = hand(0.85, 0.06, NAVY), sec = hand(0.95, 0.025, BLUE);
  const hub = ball(0.07, BLUE);
  hub.position.z = 0.18;
  const tiles = [0, 1, 2].map(i => {
    const m = box(0.6, 0.6, 0.12, i === 1 ? BLUE : SKY, 0.1);
    m.position.set(-1.1 + i * 1.1, -1.2, -0.6);
    return m;
  });
  const g = group(face, rim, ...ticks, hr, mn, sec, hub, ...tiles);
  g.rotation.set(0.05, -0.3, 0);
  const step = (Math.PI * 2) / 60;
  return {
    object: g,
    tick(t) {
      sec.rotation.z = -(Math.floor(t) + ease((t % 1) * 4)) * step;
      mn.rotation.z = -t * 0.05 - 1.1;
      hr.rotation.z = -t * 0.004 - 2.4;
      tiles.forEach((m, i) => (m.position.y = -1.2 + Math.sin(t * 1.3 + i) * 0.08));
      g.rotation.y = -0.3 + Math.sin(t * 0.4) * 0.2;
    },
  };
}

// reviews: five stars light up one after another
function stars() {
  const shape = starShape();
  const list = [...Array(5)].map((_, i) => {
    const s = extrude(shape, 0.16, WHITE, 0.04);
    const a = (i - 2) * 0.32;
    s.position.set(Math.sin(a) * 2.2, Math.cos(a) * 0.9 - 0.2, Math.cos(a) * 0.6 - 0.6);
    s.rotation.z = -a * 0.5;
    return s;
  });
  const lit = new THREE.Color(BLUE), off = new THREE.Color(0xb9d3ea);
  const g = group(...list);
  g.rotation.x = 0.1;
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 6, 0.45, 0.4) * 5.2;
      list.forEach((s, i) => {
        const on = clamp01(k - i);
        s.material.color.copy(off).lerp(lit, on);
        s.scale.setScalar(0.85 + 0.25 * on - 0.1 * clamp01(k - i - 1));
        s.rotation.y = (1 - on) * 0.6 + Math.sin(t + i) * 0.1;
      });
    },
  };
}

// growth: a ball climbs a staircase of rising steps to a flag
function stairs() {
  const steps = [...Array(5)].map((_, i) => {
    const h = 0.35 + i * 0.35;
    const c = new THREE.Color(NAVY).lerp(new THREE.Color(BLUE), i / 4);
    const m = box(0.62, h, 0.9, c.getHex(), 0.06);
    m.position.set(-1.3 + i * 0.65, -1.1 + h / 2, 0);
    return m;
  });
  const hop = ball(0.17, WHITE);
  const pennant = box(0.3, 0.2, 0.02, BLUE, 0.02);
  pennant.position.set(0.16, 0.18, 0);
  const flag = group(cyl(0.02, 0.02, 0.6, NAVY, 8), pennant);
  flag.position.set(1.3, 1.05, 0);
  const g = group(...steps, hop, flag);
  g.rotation.set(0.3, -0.55, 0);
  const top = k => -1.1 + 0.35 + k * 0.35 + 0.17;
  return {
    object: g,
    tick(t) {
      const p = (t * 0.5) % 5.6, i = Math.min(4, Math.floor(p)), f = p - Math.floor(p);
      if (p >= 5) {
        hop.position.set(1.3, top(4), 0);
        hop.scale.setScalar(Math.max(0.001, 1 - (p - 5) / 0.6));
      } else {
        const fromX = i === 0 ? -1.75 : -1.3 + (i - 1) * 0.65, fromY = i === 0 ? -0.93 : top(i - 1);
        hop.position.set(fromX + (-1.3 + i * 0.65 - fromX) * f, fromY + (top(i) - fromY) * f + Math.sin(f * Math.PI) * 0.45, 0);
        hop.scale.setScalar(i === 0 ? Math.max(0.001, clamp01(f * 3)) : 1);
      }
      flag.rotation.y = Math.sin(t * 2) * 0.3;
    },
  };
}

// assistant: a question bubble, the AI typing its answer, and a sparkle
function chat() {
  const bubble = (w, h, c, tailLeft) => {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), gloss(c));
    tail.position.set((tailLeft ? -1 : 1) * (w / 2 - 0.25), -h / 2 - 0.08, 0);
    tail.rotation.z = Math.PI + (tailLeft ? -0.4 : 0.4);
    return group(box(w, h, 0.22, c, 0.2), tail);
  };
  const q = bubble(1.7, 0.7, WHITE, false);
  q.position.set(0.45, 0.85, 0);
  [0.15, -0.12].forEach((y, i) => {
    const l = box(i ? 0.8 : 1.2, 0.07, 0.02, 0xcfe0f0, 0.02);
    l.position.set(i ? -0.2 : 0, y, 0.13);
    q.add(l);
  });
  const a = bubble(2, 0.8, BLUE, true);
  a.position.set(-0.3, -0.45, 0.2);
  const dots = [0, 1, 2].map(i => {
    const d = ball(0.09, WHITE);
    d.position.set((i - 1) * 0.28, 0, 0.15);
    a.add(d);
    return d;
  });
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gloss(SKY, { emissive: SKY, emissiveIntensity: 0.2 }));
  spark.position.set(1.3, -0.25, 0.4);
  const g = group(q, a, spark);
  g.rotation.set(0.05, -0.25, 0);
  return {
    object: g,
    tick(t) {
      dots.forEach((d, i) => (d.position.y = Math.max(0, Math.sin(t * 6 - i * 0.7)) * 0.12));
      spark.rotation.set(t * 0.8, t * 1.2, 0);
      spark.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
      q.position.y = 0.85 + Math.sin(t * 1.1) * 0.05;
      a.position.y = -0.45 + Math.sin(t * 1.1 + 1.5) * 0.05;
    },
  };
}

// products overview: six module tiles around one core; each lifts and lights in turn
function modules() {
  const core = cyl(0.55, 0.6, 0.3, NAVY);
  const cap = cyl(0.42, 0.42, 0.06, BLUE);
  cap.position.y = 0.18;
  const base = new THREE.Color(WHITE), lit = new THREE.Color(BLUE);
  const tiles = [...Array(6)].map(() => box(0.62, 0.2, 0.62, WHITE, 0.08));
  const ring = group(...tiles);
  const g = group(core, cap, ring);
  g.rotation.set(0.55, 0, 0);
  return {
    object: g,
    tick(t) {
      ring.rotation.y = t * 0.22;
      tiles.forEach((m, i) => {
        const a = (i / 6) * Math.PI * 2, k = cycle(t + 60 - i, 6, 0.12, 0.18);
        const R = 1.3 + 0.3 * k;
        m.position.set(Math.cos(a) * R, 0.35 * k + Math.sin(t * 1.4 + i) * 0.03, Math.sin(a) * R);
        m.rotation.y = -a;
        m.material.color.lerpColors(base, lit, k);
      });
    },
  };
}

export { funnel, scorecard, clock, stars, stairs, chat, modules };
