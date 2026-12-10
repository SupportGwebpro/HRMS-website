// Resources, help, changelog and blog posts.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

// the hub: three floating documents
function pages() {
  const g = group();
  const cards = [[-0.8, 0.2, -0.5, 0.22, SKY], [0.8, -0.1, -0.3, -0.2, NAVY], [0, 0, 0.2, 0.03, WHITE]].map(([x, y, z, rz, c], i) => {
    const ink = c === NAVY ? 0x3b5f8f : c === WHITE ? 0xcfe0f0 : 0xffffff;
    const card = lineCard(1.5, 1.95, c, [[0.31, 0.55, BLUE], [0.18, 1], [0.08, 0.7], [-0.02, 1], [-0.12, 0.7], [-0.22, 1]], ink);
    card.position.set(x, y, z);
    card.rotation.z = rz;
    card.userData = { y, i };
    g.add(card);
    return card;
  });
  g.rotation.set(-0.1, -0.35, 0);
  return {
    object: g,
    tick(t) {
      cards.forEach(c => {
        c.position.y = c.userData.y + Math.sin(t * 1.1 + c.userData.i * 1.7) * 0.09;
        c.rotation.y = Math.sin(t * 0.6 + c.userData.i) * 0.14;
      });
    },
  };
}

// help center: a magnifier glides over answer cards, each lifting as it passes
function lens() {
  const cards = [-1, 0, 1].map(i => {
    const c = lineCard(1, 1.3, i ? WHITE : SKY, [[0.3, 0.6, NAVY], [0.12, 1], [-0.02, 0.8], [-0.16, 1], [-0.3, 0.6]], 0xcfe0f0);
    c.position.set(i * 1.1, -0.2, -0.3);
    c.rotation.z = i * -0.08;
    return c;
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 48), gloss(SKY, { transparent: true, opacity: 0.35, roughness: 0.05 }));
  glass.rotation.x = Math.PI / 2;
  const handle = box(0.16, 0.8, 0.16, NAVY, 0.07);
  handle.position.set(0.55, -0.62, 0);
  handle.rotation.z = 0.75;
  const mag = group(glass, torus(0.52, 0.07, NAVY), handle);
  const g = group(...cards, mag);
  g.rotation.set(0.05, -0.25, 0);
  return {
    object: g,
    tick(t) {
      mag.position.set(Math.sin(t * 0.6) * 1.1, Math.sin(t * 1.2) * 0.3 + 0.05, 0.35);
      cards.forEach(c => (c.position.z = -0.3 + Math.max(0, 0.25 - Math.abs(mag.position.x - c.position.x) * 0.3)));
    },
  };
}

// product updates: releases pop onto a timeline, newest at the top
function timeline() {
  const rail = cyl(0.03, 0.03, 3, 0x9db0c8, 12);
  rail.position.x = -0.6;
  const nodes = [...Array(5)].map((_, i) => {
    const n = ball(0.14, i === 4 ? BLUE : NAVY);
    n.position.set(-0.6, -1.2 + i * 0.6, 0);
    const w = i % 2 ? 1.1 : 1.5;
    const tag = box(w, 0.3, 0.08, i === 4 ? BLUE : WHITE, 0.1);
    tag.position.y = n.position.y;
    return { n, tag, w };
  });
  const halo = pulseRing(0.18, 0.22);
  const g = group(rail, halo, ...nodes.flatMap(x => [x.n, x.tag]));
  g.rotation.set(0.05, -0.35, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 7, 0.55, 0.3) * 5;
      nodes.forEach(({ n, tag, w }, i) => {
        const f = Math.max(0.001, ease(k - i));
        n.scale.setScalar(f);
        tag.scale.x = f;
        tag.position.x = -0.3 + (w * f) / 2;
      });
      halo.position.copy(nodes[Math.min(4, Math.floor(k))].n.position);
      const p = (t * 1.2) % 1;
      halo.scale.setScalar(1 + p * 1.5);
      halo.material.opacity = 1 - p;
    },
  };
}

// blog, logins: five tool logins collapse into one
function merge() {
  const tiles = [...Array(5)].map((_, i) => {
    const m = box(0.55, 0.55, 0.16, [WHITE, SKY, NAVY, WHITE, SKY][i], 0.12);
    m.userData = { a: (i / 5) * Math.PI * 2 + Math.PI / 2 };
    return m;
  });
  const one = box(0.9, 0.9, 0.24, BLUE, 0.2);
  const g = group(...tiles, one);
  g.rotation.set(0.1, -0.3, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 5, 0.35, 0.35);
      tiles.forEach(m => {
        const r = 1.35 * (1 - k);
        m.position.set(Math.cos(m.userData.a + t * 0.2) * r, Math.sin(m.userData.a + t * 0.2) * r, 0);
        m.scale.setScalar(1 - k * 0.7 + 0.001);
        m.rotation.z = (1 - k) * Math.sin(t + m.userData.a) * 0.3;
      });
      one.scale.setScalar(ease((k - 0.6) / 0.4) + 0.001);
      one.rotation.y = Math.sin(t) * 0.3;
    },
  };
}

// blog, leave policy: a calendar where approved days light up
function calendar() {
  const card = box(2.4, 2.2, 0.1, WHITE, 0.12);
  const head = box(2.4, 0.45, 0.12, NAVY, 0.1);
  head.position.set(0, 0.88, 0.02);
  const rings = [-0.6, 0.6].map(x => {
    const r = torus(0.12, 0.03, BLUE, Math.PI);
    r.position.set(x, 1.12, 0.06);
    return r;
  });
  const days = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      const d = box(0.28, 0.28, 0.05, 0xe3edf7, 0.05);
      d.position.set(-0.9 + c * 0.36, 0.42 - r * 0.38, 0.08);
      days.push(d);
    }
  const g = group(card, head, ...rings, ...days);
  g.rotation.set(-0.05, -0.35, 0.04);
  const on = new THREE.Color(BLUE), off = new THREE.Color(0xe3edf7), pick = [7, 8, 9, 15, 20];
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 6, 0.4, 0.4) * pick.length;
      days.forEach((d, i) => {
        const j = pick.indexOf(i), f = j < 0 ? 0 : clamp01(k - j);
        d.material.color.copy(off).lerp(on, f);
        d.position.z = 0.08 + f * 0.1;
      });
      g.position.y = Math.sin(t * 1.1) * 0.05;
    },
  };
}

// resources overview: a shelf of guides; one at a time slides out to be read
function books() {
  const shelf = box(2.9, 0.12, 1.1, NAVY, 0.04);
  shelf.position.y = -0.8;
  const cols = [NAVY, BLUE, SKY, WHITE, MID, BLUE];
  const hs = [1.3, 1.55, 1.2, 1.45, 1.35, 1.5];
  const list = hs.map((h, i) => {
    const s = group(box(0.36, h, 0.9, cols[i], 0.04));
    [0.3, 0.2].forEach((y, j) => {
      const band = box(0.24, j ? 0.05 : 0.09, 0.02, i === 3 ? NAVY : WHITE, 0.01);
      band.position.set(0, y * h, 0.46);
      s.add(band);
    });
    s.userData.h = h;
    s.userData.x = -1.15 + i * 0.46;
    return s;
  });
  const g = group(shelf, ...list);
  g.rotation.set(0.2, -0.55, 0);
  return {
    object: g,
    tick(t) {
      list.forEach((s, i) => {
        const k = cycle(t + 90 - i * 2.2, 13.2, 0.12, 0.16);
        s.position.set(s.userData.x, -0.74 + s.userData.h / 2 + k * 0.35, k * 0.75);
        s.rotation.set(-k * 0.25, k * 0.5, 0);
      });
    },
  };
}

export { pages, lens, timeline, merge, calendar, books };
