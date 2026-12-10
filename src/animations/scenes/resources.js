// Resources, help, changelog and blog posts.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BLUE, NAVY, SKY, WHITE, gloss, glass, metal, cyl, group, extrude, poly, clamp01, ease, easeBack, spring, pulseRing, plinth, chip, bob } from './kit.js';

// ---------- private helpers ----------
// rounded boxes that share geometry inside one scene
const boxes = () => {
  const cache = new Map();
  return (w, h, d, mat, r = 0.04) => {
    const k = `${w}|${h}|${d}|${r}`;
    if (!cache.has(k)) cache.set(k, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)));
    return new THREE.Mesh(cache.get(k), mat);
  };
};
// soft contact shadow: three stacked translucent discs
const shadow = (r = 1.1, y = -1.4) => {
  const mat = new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.06, depthWrite: false });
  const g = group();
  [1, 0.74, 0.5].forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r * s, 48), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y + i * 0.002;
    g.add(m);
  });
  return g;
};
// a check mark, extruded and scaled to about `s` wide
const checkMark = (c = WHITE, s = 0.16) => {
  const m = extrude(poly([[-0.5, 0.02], [-0.18, -0.32], [0.52, 0.4], [0.38, 0.54], [-0.18, -0.04], [-0.36, 0.16]]), 0.18, c, 0.04);
  m.scale.setScalar(s);
  return m;
};
// round status badge with a check, facing the camera
const badge = (r = 0.14, disc = BLUE, ink = WHITE) => {
  const d = cyl(r, r, 0.05, disc, 40);
  d.rotation.x = Math.PI / 2;
  const c = checkMark(ink, r * 1.05);
  c.position.z = 0.04;
  return group(d, c);
};
// person: head + shoulders
const avatar = (r = 0.07, c = WHITE) => {
  const mat = gloss(c);
  const head = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 24), mat);
  head.position.y = r * 1.25;
  const body = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  body.position.y = -r * 0.9;
  body.scale.set(1, 0.85, 0.6);
  return group(head, body);
};
// a bar that grows from its left edge
const grow = (m, left, w, s) => {
  m.scale.x = Math.max(0.001, s);
  m.position.x = left + (w * Math.max(0.001, s)) / 2;
};
// eased keyframe track: keys are [time, ...values]
const track = (u, keys) => {
  if (u <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (u < keys[i][0]) {
      const a = keys[i - 1], b = keys[i], f = ease((u - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * f);
    }
  }
  return keys[keys.length - 1].slice(1);
};
const loop = (t, period, offset = 0) => (((t + offset) % period) + period) % period;
const tiny = s => Math.max(0.001, s);

// leave policy builder / blog fallback: a policy document drafts itself line by line, each rule is ticked, then it is sealed as approved
function pages() {
  const rb = boxes();
  const mPaper = gloss(WHITE), mInk = gloss(SKY), mNavy = gloss(NAVY), mBlue = gloss(BLUE), mGlass = glass(SKY, { opacity: 0.32 });
  const W = 1.5, H = 1.95, L = -W / 2 + 0.18, Z = 0.045;
  const doc = group(rb(W, H, 0.06, mPaper, 0.06));
  // writing order: title, three paragraph lines, three rules (box + line), signature
  const spec = [
    [0.74, 0.62, 0.1, mNavy, L],
    [0.52, 1.08, 0.06, mInk, L],
    [0.4, 0.92, 0.06, mInk, L],
    [0.28, 1.02, 0.06, mInk, L],
    [0.04, 0.8, 0.06, mInk, L + 0.24],
    [-0.18, 0.66, 0.06, mInk, L + 0.24],
    [-0.4, 0.74, 0.06, mInk, L + 0.24],
    [-0.74, 0.5, 0.035, mNavy, L],
  ];
  const bars = spec.map(([y, w, h, mat, left]) => {
    const m = rb(w, h, 0.02, mat, h / 2);
    m.position.set(left + w / 2, y, Z);
    doc.add(m);
    return { m, y, w, left };
  });
  const ticks = [0.04, -0.18, -0.4].map(y => {
    const b = rb(0.14, 0.14, 0.03, mInk, 0.03);
    b.position.set(L + 0.07, y, Z);
    const c = checkMark(BLUE, 0.13);
    c.position.set(L + 0.075, y + 0.005, Z + 0.035);
    doc.add(b, c);
    return c;
  });
  const caret = rb(0.03, 0.13, 0.03, mBlue, 0.012);
  const seal = badge(0.17);
  seal.position.set(W / 2 - 0.3, -0.66, 0.07);
  const ring = pulseRing(0.19, 0.215);
  ring.position.set(W / 2 - 0.3, -0.66, 0.06);
  doc.add(caret, seal, ring);
  const backA = rb(W, H, 0.03, mGlass, 0.06);
  backA.position.set(-0.34, 0.14, -0.34);
  backA.rotation.z = 0.07;
  const backB = rb(W, H, 0.03, mGlass, 0.06);
  backB.position.set(0.3, -0.08, -0.62);
  backB.rotation.z = -0.05;
  const saved = chip(0.78, SKY);
  saved.position.set(0.98, 1.0, 0.28);
  const dot = saved.children[1].material;
  const cSky = new THREE.Color(SKY), cBlue = new THREE.Color(BLUE);
  const g = group(shadow(1.0, -1.35), backB, backA, doc, saved);
  const P = 8, WRITE = 0.32;
  return {
    object: g,
    tick(t) {
      const u = loop(t, P, 3.3);
      const back = 1 - ease((u - 7.0) / 0.6); // everything retracts at the end of the loop
      let active = null;
      bars.forEach((b, i) => {
        const s0 = 0.3 + i * 0.34, s = ease((u - s0) / WRITE);
        grow(b.m, b.left, b.w, s * back);
        if (u > s0 && u < s0 + WRITE) active = { b, s };
      });
      caret.visible = !!active;
      if (active) caret.position.set(active.b.left + active.b.w * active.s + 0.035, active.b.y, Z + 0.01);
      ticks.forEach((c, j) => c.scale.setScalar(tiny(0.13 * easeBack((u - (0.3 + (4 + j) * 0.34 + WRITE)) / 0.35) * back)));
      const st = (u - 3.2) / 0.6;
      seal.scale.setScalar(tiny(spring(st) * back));
      seal.rotation.z = -0.5 * (1 - ease(st));
      const p = clamp01((u - 3.3) / 0.9);
      ring.visible = p > 0 && p < 1;
      ring.scale.setScalar(1 + p * 1.8);
      ring.material.opacity = (1 - p) * 0.8;
      dot.color.copy(cSky).lerp(cBlue, ease((u - 3.4) / 0.3) * back);
      bob(doc, t, 0.035, 1.0);
      bob(saved, t, 0.05, 1.3, 1.2);
      g.rotation.set(-0.06, -0.3 + Math.sin(t * 0.3) * 0.1, 0);
    },
  };
}

// help centre and tools hub: a query is typed, the magnifier scans the answer cards and lands on the right one, which lifts out with a check
function lens() {
  const rb = boxes();
  const mCard = gloss(WHITE), mLine = gloss(SKY), mNavy = gloss(NAVY), mHead = gloss(NAVY);
  const board = rb(2.9, 1.9, 0.04, glass(SKY, { opacity: 0.3 }), 0.12);
  board.position.set(0, -0.15, -0.12);
  const ANS = 1;
  const cards = [];
  [0.3, -0.6].forEach(y =>
    [-0.92, 0, 0.92].forEach(x => {
      const i = cards.length;
      const c = group(rb(0.8, 0.72, 0.06, mCard, 0.07));
      const head = rb(0.34, 0.08, 0.02, i === ANS ? mHead : mNavy, 0.04);
      head.position.set(-0.13, 0.22, 0.04);
      const l1 = rb(0.58, 0.05, 0.02, mLine, 0.025);
      l1.position.set(-0.01, 0.06, 0.04);
      const l2 = rb(0.58, 0.05, 0.02, mLine, 0.025);
      l2.position.set(-0.01, -0.06, 0.04);
      const l3 = rb(0.4, 0.05, 0.02, mLine, 0.025);
      l3.position.set(-0.1, -0.18, 0.04);
      c.add(head, l1, l2, l3);
      c.position.set(x, y, 0);
      cards.push(c);
    }),
  );
  const found = badge(0.1);
  found.position.set(0.34, 0.3, 0.07);
  cards[ANS].add(found);
  // search bar with a typed query
  const bar = rb(2.3, 0.32, 0.1, mCard, 0.16);
  bar.position.set(0, 1.08, 0);
  const icon = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 12, 40), mNavy);
  icon.position.set(-0.98, 1.09, 0.06);
  const query = rb(1.5, 0.07, 0.02, mLine, 0.035);
  query.position.set(0, 1.08, 0.06);
  // magnifier
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 24, 80), metal(NAVY));
  const pane = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 48), glass(SKY, { opacity: 0.22 }));
  pane.rotation.x = Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 24), metal(WHITE));
  collar.position.set(0.22, -0.22, 0);
  collar.rotation.z = Math.PI / 4;
  const handle = rb(0.09, 0.5, 0.09, mNavy, 0.045);
  handle.position.set(0.39, -0.39, 0);
  handle.rotation.z = Math.PI / 4;
  const mag = group(pane, rim, collar, handle);
  const cNavy = new THREE.Color(NAVY), cBlue = new THREE.Color(BLUE);
  const g = group(shadow(1.2, -1.45), board, ...cards, bar, icon, query, mag);
  const S0 = [0.92, -0.6], A = [-0.92, -0.6], B = [-0.92, 0.3], C = [0, 0.3];
  const keys = [[0, ...S0], [1.3, ...S0], [2.0, ...A], [2.4, ...A], [3.0, ...B], [3.4, ...B], [4.1, ...C], [7.0, ...C], [7.9, ...S0]];
  const P = 8.5;
  return {
    object: g,
    tick(t) {
      const u = loop(t, P, 4.3);
      grow(query, -0.85, 1.5, ease((u - 0.2) / 1.0) * (1 - ease((u - 7.0) / 0.6)));
      const [mx, my] = track(u, keys);
      mag.position.set(mx, my, 0.5);
      mag.rotation.z = Math.sin(t * 0.8) * 0.05;
      const lift = easeBack((u - 4.1) / 0.5) * (1 - ease((u - 7.0) / 0.6));
      cards.forEach((c, i) => {
        const f = ease(1 - Math.hypot(mx - c.position.x, my - c.position.y) / 0.45);
        const a = i === ANS ? lift : -0.25 * clamp01(lift);
        c.position.z = f * 0.08 + a * 0.22;
        c.scale.setScalar(1 + f * 0.04 + Math.max(0, a) * 0.08);
      });
      mHead.color.copy(cNavy).lerp(cBlue, clamp01(lift));
      found.scale.setScalar(tiny(spring((u - 4.5) / 0.5) * (1 - ease((u - 6.9) / 0.4))));
      g.position.y = Math.sin(t * 0.9) * 0.03;
      g.rotation.set(0.06, -0.22 + Math.sin(t * 0.3) * 0.1, 0);
    },
  };
}

// changelog: releases ship onto a timeline one after another; the newest lands in blue and older ones step down the rail
function timeline() {
  const rb = boxes();
  const mCard = gloss(WHITE), mLine = gloss(SKY), mRail = metal(NAVY);
  const RX = -1.0, N = 5, P = 1.8, GAP = 0.6, TOP = 0.95;
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.6, 16), mRail);
  rail.position.set(RX, 0.03, -0.02);
  const capGeo = new THREE.SphereGeometry(0.045, 20, 20);
  const caps = [1.33, -1.27].map(y => {
    const m = new THREE.Mesh(capGeo, mRail);
    m.position.set(RX, y, -0.02);
    return m;
  });
  const nodeGeo = new THREE.SphereGeometry(0.085, 28, 28);
  const cards = [...Array(N)].map(() => {
    const mat = gloss(NAVY);
    const node = new THREE.Mesh(nodeGeo, mat);
    const stem = rb(0.2, 0.04, 0.04, mLine, 0.02);
    stem.position.x = 0.18;
    const body = rb(1.7, 0.44, 0.08, mCard, 0.1);
    body.position.x = 1.13;
    const tag = rb(0.36, 0.2, 0.03, mat, 0.1);
    tag.position.set(0.58, 0, 0.05);
    const l1 = rb(0.9, 0.06, 0.02, mLine, 0.03);
    l1.position.set(1.35, 0.06, 0.05);
    const l2 = rb(0.6, 0.06, 0.02, mLine, 0.03);
    l2.position.set(1.2, -0.07, 0.05);
    return { g: group(node, stem, body, tag, l1, l2), mat };
  });
  const halo = pulseRing(0.1, 0.12);
  const panel = rb(2.5, 2.7, 0.03, glass(SKY, { opacity: 0.28 }), 0.12);
  panel.position.set(0.05, 0.03, -0.42);
  const cBlue = new THREE.Color(BLUE), cNavy = new THREE.Color(NAVY);
  const g = group(shadow(1.15, -1.55), panel, rail, ...caps, halo, ...cards.map(c => c.g));
  return {
    object: g,
    tick(t) {
      const n = Math.floor(t / P), local = t - n * P, u = ease(local / 0.8);
      cards.forEach((c, j) => {
        const slot = (j + n) % N; // 0 is the release that just shipped
        let d, s = 1, y;
        if (slot === 0) {
          d = 0;
          s = easeBack(local / 0.5);
          y = TOP + (1 - spring(local / 1.0)) * 0.45;
        } else {
          d = slot - 1 + u;
          y = TOP - d * GAP;
          if (slot === N - 1) s = 1 - ease(local / 0.6);
        }
        c.g.position.set(RX, y, 0.15 * (1 - clamp01(d)) - d * 0.1);
        c.g.scale.setScalar(tiny(s));
        c.mat.color.copy(cBlue).lerp(cNavy, clamp01(d));
      });
      const p = clamp01((local - 0.35) / 0.9);
      halo.visible = p > 0 && p < 1;
      halo.position.set(RX, TOP, 0.2);
      halo.scale.setScalar(1 + p * 2.2);
      halo.material.opacity = (1 - p) * 0.7;
      g.rotation.set(0.05, -0.32 + Math.sin(t * 0.3) * 0.1, 0);
    },
  };
}

// blog "five logins": five separate tool apps, each with its own password, fly into the module slots of one dashboard window with a single sign-in
function merge() {
  const rb = boxes();
  const mWhite = gloss(WHITE), mSky = gloss(SKY), mNavy = gloss(NAVY), mBlue = gloss(BLUE);
  const tileMat = [mWhite, mSky, mNavy, mSky, mWhite];
  const dotGeo = new THREE.SphereGeometry(0.026, 16, 16);
  // five separate tools, each with its own icon: people, leave calendar, payroll coin, attendance clock, reviews chart
  const icons = [
    () => {
      const p = avatar(0.045, NAVY);
      p.position.y = -0.02;
      return [p];
    },
    () => {
      const top = rb(0.2, 0.05, 0.02, mBlue, 0.02);
      top.position.y = 0.08;
      const cells = [[-0.05, 0.0], [0.05, 0.0], [-0.05, -0.08], [0.05, -0.08]].map(([x, y]) => {
        const c = rb(0.07, 0.06, 0.02, mNavy, 0.015);
        c.position.set(x, y, 0);
        return c;
      });
      return [top, ...cells];
    },
    () => {
      const coin = cyl(0.085, 0.085, 0.03, BLUE, 36);
      coin.rotation.x = Math.PI / 2;
      const mark = rb(0.035, 0.09, 0.02, mWhite, 0.015);
      mark.position.z = 0.02;
      return [coin, mark];
    },
    () => {
      const face = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 12, 40), mNavy);
      const h1 = rb(0.016, 0.06, 0.02, mNavy, 0.008);
      h1.position.y = 0.026;
      const h2 = rb(0.045, 0.016, 0.02, mBlue, 0.008);
      h2.position.x = 0.02;
      return [face, h1, h2];
    },
    () =>
      [0.06, 0.1, 0.15].map((h, k) => {
        const b = rb(0.045, h, 0.02, mBlue, 0.015);
        b.position.set(-0.06 + k * 0.06, -0.08 + h / 2, 0);
        return b;
      }),
  ];
  const HOMES = [[-1.24, -0.12, 0.35], [-0.92, 0.74, 0.3], [0, 1.08, 0.3], [0.92, 0.74, 0.3], [1.24, -0.12, 0.35]];
  // the one platform: a dashboard window with a profile, five module slots and a sign-in check
  const WY = -0.2, SLOT = 0.22, LAND = SLOT / 0.42;
  const win = group(rb(1.4, 1.0, 0.08, mWhite, 0.07));
  const mHead = gloss(SKY);
  const head = rb(1.4, 0.2, 0.09, mHead, 0.07);
  head.position.y = 0.4;
  win.add(head);
  [-0.6, -0.53, -0.46].forEach(x => {
    const d = new THREE.Mesh(dotGeo, mWhite);
    d.position.set(x, 0.4, 0.05);
    win.add(d);
  });
  const who = avatar(0.065, BLUE);
  who.position.set(-0.5, 0.1, 0.05);
  const name = rb(0.4, 0.06, 0.02, mNavy, 0.03);
  name.position.set(-0.17, 0.15, 0.045);
  const role = rb(0.28, 0.05, 0.02, mSky, 0.025);
  role.position.set(-0.23, 0.04, 0.045);
  const toggle = rb(0.3, 0.12, 0.02, mSky, 0.06);
  toggle.position.set(0.42, 0.1, 0.045);
  const strip = rb(1.04, 0.05, 0.02, mSky, 0.025);
  strip.position.set(0, -0.4, 0.045);
  const slotMat = glass(SKY, { opacity: 0.5 });
  const slots = [...Array(5)].map((_, i) => {
    const s = rb(SLOT, SLOT, 0.015, slotMat, 0.05);
    s.position.set(-0.52 + i * 0.26, -0.17, 0.045);
    return s;
  });
  win.add(name, role, toggle, strip, ...slots, who);
  const ok = badge(0.13, WHITE, BLUE);
  ok.position.set(0.66, 0.46, 0.1);
  win.add(ok);
  win.position.y = WY;
  const neck = rb(0.14, 0.32, 0.06, metal(NAVY), 0.03);
  neck.position.set(0, -0.86, -0.03);
  const foot = rb(0.62, 0.05, 0.3, metal(NAVY), 0.025);
  foot.position.set(0, -1.025, -0.03);
  const tiles = HOMES.map(([x, y, z], i) => {
    const g = group(rb(0.42, 0.42, 0.1, tileMat[i], 0.09));
    const ink = i === 2 ? mWhite : mNavy;
    icons[i]().forEach(m => {
      m.position.y += 0.05;
      m.position.z += 0.06;
      g.add(m);
    });
    [-0.07, 0, 0.07].forEach(dx => {
      const d = new THREE.Mesh(dotGeo, ink);
      d.position.set(dx, -0.13, 0.06);
      g.add(d);
    });
    return { g, home: new THREE.Vector3(x, y, z), slot: new THREE.Vector3(-0.52 + i * 0.26, WY - 0.17, 0.085), i };
  });
  const cSky = new THREE.Color(SKY), cBlue = new THREE.Color(BLUE);
  const g = group(plinth(1.5, -1.05), foot, neck, win, ...tiles.map(x => x.g));
  const P = 8, pos = new THREE.Vector3();
  return {
    object: g,
    tick(t) {
      const u = loop(t, P, 3.4);
      let landed = 0;
      tiles.forEach(({ g: m, home, slot, i }) => {
        const s0 = 1.0 + i * 0.3;
        const f = u < 6.5 ? ease((u - s0) / 0.8) : 1 - ease((u - 6.6 - (4 - i) * 0.1) / 0.8);
        landed += u < 6.5 ? clamp01((u - s0 - 0.6) / 0.2) : f;
        pos.lerpVectors(home, slot, f);
        // arc up and toward the viewer so the tile drops into its slot from the front
        pos.y += Math.sin(Math.PI * f) * 0.18 + Math.sin(t * 1.3 + i) * 0.04 * (1 - f);
        pos.z += Math.sin(Math.PI * f) * 0.3;
        m.position.copy(pos);
        m.scale.setScalar(1 + (LAND - 1) * f);
        m.rotation.set(0, Math.sin(t * 0.9 + i) * 0.18 * (1 - f), Math.sin(Math.PI * f) * 0.25);
      });
      mHead.color.copy(cSky).lerp(cBlue, landed / 5);
      const shown = u < 6.4 ? 1 : 1 - ease((u - 6.4) / 0.3);
      who.scale.setScalar(tiny(easeBack((u - 3.1) / 0.45) * shown));
      ok.scale.setScalar(tiny(spring((u - 3.5) / 0.6) * shown));
      g.rotation.set(0.1, -0.22 + Math.sin(t * 0.3) * 0.12, 0);
    },
  };
}

// leave checklist and holiday calendar: a leave request lands on the month, its days light up beside the public holidays and get approved
function calendar() {
  const rb = boxes();
  const mCard = gloss(WHITE), mDay = gloss(0xe4eef8), mHol = gloss(SKY), mNavy = gloss(NAVY);
  const card = rb(2.5, 2.3, 0.1, mCard, 0.12);
  const head = rb(2.5, 0.46, 0.12, mNavy, 0.1);
  head.position.set(0, 0.92, 0.01);
  const title = rb(0.7, 0.08, 0.02, mCard, 0.04);
  title.position.set(-0.7, 0.92, 0.08);
  const arrows = [0.82, 0.98].map(x => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), mHol);
    m.position.set(x, 0.92, 0.08);
    return m;
  });
  const ringGeo = new THREE.TorusGeometry(0.11, 0.028, 16, 48, Math.PI), mRing = metal(WHITE);
  const rings = [-0.6, 0.6].map(x => {
    const m = new THREE.Mesh(ringGeo, mRing);
    m.position.set(x, 1.15, 0);
    return m;
  });
  const weekdays = [...Array(7)].map((_, c) => {
    const m = rb(0.16, 0.04, 0.02, mHol, 0.02);
    m.position.set(-0.96 + c * 0.32, 0.55, 0.06);
    return m;
  });
  const HOL = [2, 20, 31], LEAVE = [17, 18, 19];
  const dotGeo = new THREE.SphereGeometry(0.04, 16, 16);
  const extras = [];
  const leave = [];
  const days = [...Array(35)].map((_, i) => {
    const r = Math.floor(i / 7), c = i % 7, j = LEAVE.indexOf(i);
    const mat = j >= 0 ? gloss(0xe4eef8) : HOL.includes(i) ? mHol : mDay;
    const d = rb(0.26, 0.26, 0.05, mat, 0.05);
    d.position.set(-0.96 + c * 0.32, 0.3 - r * 0.31, 0.06);
    if (HOL.includes(i)) {
      const dot = new THREE.Mesh(dotGeo, mNavy);
      dot.position.set(d.position.x, d.position.y, 0.1);
      extras.push(dot);
    }
    if (j >= 0) leave.push({ d, mat });
    return d;
  });
  const span = rb(1.0, 0.34, 0.02, glass(BLUE, { opacity: 0.25 }), 0.12);
  const SX = -0.96 + 4 * 0.32, SY = 0.3 - 2 * 0.31;
  span.position.set(SX, SY, 0.075);
  // the request: avatar pill that gets a check when approved
  const who = avatar(0.055, BLUE);
  who.position.set(-0.36, -0.03, 0.05);
  const label = rb(0.42, 0.06, 0.02, mHol, 0.03);
  label.position.set(0.0, 0, 0.05);
  const ok = badge(0.1);
  ok.position.set(0.38, 0, 0.05);
  const req = group(rb(1.05, 0.32, 0.08, mCard, 0.16), who, label, ok);
  const g = group(shadow(1.2, -1.5), card, head, title, ...arrows, ...rings, ...weekdays, ...days, ...extras, span, req);
  const cOff = new THREE.Color(0xe4eef8), cOn = new THREE.Color(BLUE);
  const keys = [[0.4, 1.6, 1.1, 0.5], [1.2, SX, SY + 0.42, 0.5], [2.6, SX, SY + 0.42, 0.5], [3.2, 0.7, 1.24, 0.45], [6.0, 0.7, 1.24, 0.45], [6.6, 1.35, 1.05, 0.45]];
  const P = 7;
  return {
    object: g,
    tick(t) {
      const u = loop(t, P, 2.8);
      const back = 1 - ease((u - 5.9) / 0.5);
      leave.forEach(({ d, mat }, j) => {
        const s0 = 1.4 + j * 0.25;
        d.position.z = 0.06 + easeBack((u - s0) / 0.35) * 0.08 * back;
        mat.color.copy(cOff).lerp(cOn, clamp01((u - s0) / 0.25) * back);
      });
      span.scale.x = tiny(ease((u - 1.4) / 0.8) * back);
      const [x, y, z] = track(u, keys);
      req.position.set(x, y, z);
      req.scale.setScalar(tiny(easeBack((u - 0.4) / 0.5) * (1 - ease((u - 6.0) / 0.6))));
      req.rotation.z = Math.sin(t * 1.4) * 0.03;
      ok.scale.setScalar(tiny(spring((u - 3.2) / 0.6) * back));
      g.position.y = Math.sin(t * 0.9) * 0.04;
      g.rotation.set(-0.1, -0.3 + Math.sin(t * 0.3) * 0.1, 0.03);
    },
  };
}

// resources hub: a guide, blog posts, a webinar and a template stand on a plinth; each in turn steps forward to be picked
function books() {
  const rb = boxes();
  const mWhite = gloss(WHITE), mSky = gloss(SKY), mNavy = gloss(NAVY), mBlue = gloss(BLUE), mMetal = metal(WHITE);
  // guide book
  const cover = rb(0.5, 0.72, 0.14, mNavy, 0.03);
  cover.position.y = 0.36;
  const leaves = rb(0.46, 0.68, 0.12, mWhite, 0.02);
  leaves.position.set(0.04, 0.36, 0);
  const band = rb(0.36, 0.06, 0.02, mBlue, 0.03);
  band.position.set(0, 0.5, 0.075);
  const band2 = rb(0.24, 0.04, 0.02, mWhite, 0.02);
  band2.position.set(0, 0.4, 0.075);
  const guide = group(leaves, cover, band, band2);
  // blog posts: a fanned stack
  const blog = group();
  [[-0.08, -0.06, mSky], [0.05, -0.02, mWhite], [0, 0.02, mWhite]].forEach(([rz, z, m]) => {
    const s = rb(0.5, 0.66, 0.03, m, 0.04);
    s.position.set(0, 0.36, z);
    s.rotation.z = rz;
    blog.add(s);
  });
  [[0.3, 0.06, mNavy, 0.56, -0.05], [0.36, 0.04, mSky, 0.44, -0.02], [0.36, 0.04, mSky, 0.37, -0.02], [0.36, 0.16, mSky, 0.2, -0.02]].forEach(([w, h, m, y, x]) => {
    const l = rb(w, h, 0.02, m, Math.min(0.02, h / 2));
    l.position.set(x, y, 0.045);
    blog.add(l);
  });
  // webinar: a screen with a play button
  const screen = rb(0.6, 0.44, 0.06, mNavy, 0.04);
  screen.position.y = 0.6;
  const panel = rb(0.52, 0.36, 0.02, glass(SKY, { opacity: 0.55 }), 0.03);
  panel.position.set(0, 0.6, 0.035);
  const play = extrude(poly([[-0.4, -0.5], [0.6, 0], [-0.4, 0.5]]), 0.2, BLUE, 0.05);
  play.scale.setScalar(0.16);
  play.position.set(0.01, 0.6, 0.06);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 16), mMetal);
  neck.position.y = 0.2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.04, 40), mMetal);
  foot.position.y = 0.02;
  const webinar = group(neck, foot, screen, panel, play);
  // template: a page laid out in blocks
  const sheet = rb(0.5, 0.7, 0.04, mWhite, 0.04);
  sheet.position.y = 0.37;
  const top = rb(0.38, 0.08, 0.02, mNavy, 0.03);
  top.position.set(0, 0.6, 0.03);
  const template = group(sheet, top);
  [[-0.1, 0.42, mSky], [0.1, 0.42, mBlue], [-0.1, 0.21, mSky], [0.1, 0.21, mSky]].forEach(([x, y, m]) => {
    const b = rb(0.17, 0.17, 0.02, m, 0.03);
    b.position.set(x, y, 0.03);
    template.add(b);
  });
  // staggered on a shallow arc: outer pieces forward and turned inward, inner pieces set back
  const TOPY = -1.05, S = 1.35, X = [-1.1, -0.4, 0.4, 1.1], Zb = [0.25, -0.2, -0.2, 0.25], PZ = 0.42;
  const items = [guide, blog, webinar, template].map((it, i) => {
    it.position.set(X[i], TOPY, Zb[i]);
    it.rotation.y = -X[i] * 0.3;
    it.scale.setScalar(S);
    return it;
  });
  const pick = rb(0.66, 0.03, 0.2, mBlue, 0.015);
  pick.position.set(X[0], TOPY + 0.015, Zb[0] + PZ);
  const ring = pulseRing(0.3, 0.335);
  ring.rotation.x = -Math.PI / 2;
  const g = group(plinth(1.55, TOPY), pick, ring, ...items);
  const P = 8, SLOT = 2;
  return {
    object: g,
    tick(t) {
      const u = loop(t, P), cur = Math.floor(u / SLOT), l = u - cur * SLOT, nxt = (cur + 1) % 4;
      items.forEach((it, i) => {
        const a = i === cur ? Math.min(easeBack(l / 0.55), 1 - ease((l - 1.55) / 0.45)) : 0;
        // forward step stays short of the front row so neighbours never intersect
        it.position.set(X[i], TOPY + a * 0.28, Zb[i] + a * 0.2);
        it.rotation.set(0, -X[i] * 0.3 * (1 - clamp01(a)) + Math.sin(t * 0.8) * 0.06 * a, 0);
        it.scale.setScalar(S * (1 + a * 0.06));
      });
      const m = ease((l - 1.5) / 0.5);
      pick.position.x = X[cur] + (X[nxt] - X[cur]) * m;
      pick.position.z = Zb[cur] + (Zb[nxt] - Zb[cur]) * m + PZ;
      const p = clamp01((l - 0.1) / 0.9);
      ring.visible = p > 0 && p < 1;
      ring.position.set(X[cur], TOPY + 0.02, Zb[cur] + PZ);
      ring.scale.setScalar(1 + p * 1.2);
      ring.material.opacity = (1 - p) * 0.6;
      g.position.y = 0.3;
      g.rotation.set(0.18, -0.2 + Math.sin(t * 0.3) * 0.12, 0);
    },
  };
}

export { pages, lens, timeline, merge, calendar, books };
