// Service pages and the services overview.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, NAVY, SKY, WHITE, gloss, glass, metal, box, ball, cyl, torus, group, extrude, poly, V, link, clamp01, ease, easeBack, spring, pulseRing, starShape, plinth, chip, bob } from './kit.js';

// ---------- private helpers ----------
const PI = Math.PI, TAU = PI * 2;
const DECK = -1.05; // plinth top used by most scenes
// progress of s through the window [a, b], 0..1
const seg = (s, a, b) => clamp01((s - a) / (b - a));
// uniform scale that never reaches exactly zero
const pop = (o, k) => o.scale.setScalar(Math.max(0.001, k));
// slow turntable sway, well inside the +-0.3 rad budget
const sway = (t, amp = 0.12, speed = 0.3) => Math.sin(t * speed) * amp;
const cNavy = new THREE.Color(NAVY), cBlue = new THREE.Color(BLUE), cWhite = new THREE.Color(WHITE);
// rounded bar whose origin is its left edge, so scale.x grows it rightwards
const bar = (w, h, d, c, r) => {
  const m = box(w, h, d, c, r);
  m.geometry.translate(w / 2, 0, 0);
  return m;
};
// rounded frosted-glass slab
const glassBox = (w, h, d, r) => {
  const m = box(w, h, d, SKY, r);
  m.material.dispose();
  m.material = glass();
  return m;
};
// an avatar: rounded body and head, feet at y = 0; userData.torso is the body mesh
function person(body = NAVY, head = WHITE, s = 1) {
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.14, 6, 20), gloss(body));
  torso.position.y = 0.17;
  const h = ball(0.095, head);
  h.position.y = 0.45;
  const g = group(torso, h);
  g.scale.setScalar(s);
  g.userData.torso = torso;
  return g;
}
// round check badge facing +z
const TICK = poly([[-0.42, 0.02], [-0.16, -0.26], [0.44, 0.34], [0.32, 0.46], [-0.16, -0.02], [-0.3, 0.14]]);
function badge(r = 0.12, bg = BLUE, ink = WHITE) {
  const disc = cyl(r, r, 0.05, bg, 40);
  disc.rotation.x = PI / 2;
  const mark = extrude(TICK, 0.02, ink, 0.01);
  mark.scale.setScalar(r * 1.15);
  mark.position.z = 0.035;
  return group(disc, mark);
}
// flat ring whose visible arc is set with setArc (draw range, no per-frame allocation)
function arcRing(r1, r2, color, segs = 96) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, segs, 1), gloss(color, { side: THREE.DoubleSide }));
  m.userData.segs = segs;
  return m;
}
const setArc = (m, k) => {
  const n = Math.round(clamp01(k) * m.userData.segs);
  m.visible = n > 0;
  m.geometry.setDrawRange(0, n * 6);
};
// swap a mesh's material (keeps kit geometry helpers usable with glass/metal)
const withMat = (m, mat) => {
  m.material.dispose();
  m.material = mat;
  return m;
};

// Implementation: a four-week tracker fills week by week, then the rocket lifts off beside its named specialist.
function rocket() {
  const P = 8.5, OFF = 4.7; // OFF puts the still frame (t = 1.2) just after lift-off
  const SX = 0.4, SZ = 0.05, SY = DECK + 0.14;
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48), mat);
  const body = lathe([[0.001, 0], [0.19, 0], [0.25, 0.1], [0.28, 0.4], [0.27, 0.72], [0.235, 0.96]], gloss(WHITE));
  const nose = lathe([[0.235, 0.96], [0.2, 1.08], [0.13, 1.2], [0.06, 1.28], [0.001, 1.31]], gloss(BLUE));
  const port = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 12, 40), metal());
  port.position.set(0, 0.62, 0.268);
  const pane = ball(0.075, NAVY);
  pane.scale.z = 0.5;
  pane.position.set(0, 0.62, 0.262);
  const fins = [0, 1, 2].map(i => {
    const f = extrude(poly([[0, 0.34], [0, 0], [0.22, -0.1], [0.2, 0.06]]), 0.035, NAVY, 0.012);
    f.position.set(0.35, 0.18, 0);
    const p = group(f);
    p.rotation.y = PI / 2 + (i / 3) * TAU;
    return p;
  });
  const nozzle = withMat(cyl(0.13, 0.17, 0.1, WHITE, 32), metal());
  nozzle.position.y = -0.03;
  const coneGeo = (r, h) => new THREE.ConeGeometry(r, h, 32).rotateX(PI).translate(0, -h / 2, 0);
  const outer = new THREE.Mesh(coneGeo(0.13, 0.5), gloss(SKY, { emissive: BLUE, emissiveIntensity: 0.7, transparent: true, opacity: 0.8, depthWrite: false }));
  const core = new THREE.Mesh(coneGeo(0.07, 0.34), gloss(WHITE, { emissive: WHITE, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, depthWrite: false }));
  const flame = group(outer, core);
  flame.position.y = -0.08;
  const ship = group(body, nose, port, pane, ...fins, nozzle, flame);
  ship.position.set(SX, SY, SZ);

  const pad = withMat(cyl(0.4, 0.44, 0.06, WHITE, 64), metal());
  pad.position.set(SX, DECK + 0.03, SZ);
  const blast = pulseRing(0.36, 0.42);
  blast.rotation.x = -PI / 2;
  blast.position.set(SX, DECK + 0.07, SZ);

  // weekly tracker on a glass panel behind
  const panel = glassBox(1.2, 0.62, 0.04, 0.06);
  const head = box(0.34, 0.06, 0.02, NAVY, 0.03);
  head.position.set(-0.37, 0.18, 0.035);
  const fills = [];
  const tracker = group(panel, head);
  for (let i = 0; i < 4; i++) {
    const x = -0.42 + i * 0.28;
    const track = box(0.24, 0.12, 0.03, WHITE, 0.05);
    track.position.set(x, -0.06, 0.03);
    const fill = bar(0.24, 0.12, 0.05, BLUE, 0.05);
    fill.position.set(x - 0.12, -0.06, 0.035);
    fills.push(fill);
    tracker.add(track, fill);
  }
  const done = badge(0.085);
  done.position.set(0.47, 0.18, 0.05);
  tracker.add(done);
  tracker.position.set(-0.62, 0.42, -0.5);
  tracker.rotation.y = 0.25;

  // the named specialist, watching the launch
  const guide = person(NAVY, WHITE, 1.15);
  const tag = ball(0.035, BLUE);
  tag.position.set(0.04, 0.24, 0.095);
  guide.add(tag);
  guide.position.set(-0.6, DECK, 0.55);
  guide.rotation.y = 0.5;

  const live = chip(0.62, BLUE);
  live.position.set(1.12, 0.3, 0.25);
  live.rotation.y = -0.3;

  const g = group(plinth(1.4), pad, blast, ship, tracker, guide, live);
  g.rotation.x = 0.3;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      const clear = 1 - ease(seg(s, 7.3, 8.1));
      fills.forEach((f, i) => (f.scale.x = Math.max(0.001, ease(seg(s, 0.3 + i * 0.8, 1.0 + i * 0.8)) * clear)));
      pop(done, easeBack(seg(s, 3.4, 3.8)) * (1 - ease(seg(s, 7.3, 7.7))));
      bob(tracker, t, 0.03, 1.1);
      const lift = ease(seg(s, 3.9, 5.5)) * (1 - ease(seg(s, 7.0, 8.3)));
      ship.position.y = SY + lift * 0.6 + Math.sin(t * 1.6) * 0.035 * lift;
      ship.rotation.y = Math.sin(t * 0.5) * 0.25;
      const fl = 1 + 0.05 * Math.sin(t * 14) + 0.03 * Math.sin(t * 23);
      flame.scale.set(fl, (0.1 + 0.9 * lift) * fl, fl);
      const k = seg(s, 3.9, 5.1);
      blast.visible = k > 0 && k < 1;
      blast.scale.setScalar(1 + k * 1.6);
      blast.material.opacity = (1 - k) * 0.6;
      guide.position.y = DECK + 0.1 * Math.sin(PI * seg(s, 4.1, 4.5));
      pop(live, easeBack(seg(s, 4.9, 5.4)) * (1 - ease(seg(s, 7.0, 7.4))));
      bob(live, t, 0.03, 1.3, 1);
      g.rotation.y = -0.2 + sway(t);
    },
  };
}

// Data migration: rows leave the old spreadsheet one by one, pass a checking gate, and land ticked on ActyvateHR.
function migrate() {
  const P = 8.5, OFF = 1.6, N = 5; // still frame: three rows landed, one in the gate
  const PITCH = 0.19, Y0 = DECK + 0.24;
  const src = glassBox(0.95, 1.3, 0.04, 0.05);
  src.position.set(-1.0, DECK + 0.67, -0.17);
  const dst = box(0.95, 1.3, 0.05, WHITE, 0.05);
  dst.position.set(1.0, DECK + 0.67, -0.17);
  const srcHead = box(0.4, 0.07, 0.02, NAVY, 0.03);
  srcHead.position.set(-1.2, DECK + 1.17, -0.13);
  const dstHead = box(0.3, 0.07, 0.02, NAVY, 0.03);
  dstHead.position.set(0.75, DECK + 1.17, -0.13);
  const meterTrack = box(0.35, 0.06, 0.02, SKY, 0.03);
  meterTrack.position.set(1.195, DECK + 1.17, -0.135);
  const meter = bar(0.35, 0.06, 0.03, BLUE, 0.03);
  meter.position.set(1.02, DECK + 1.17, -0.13);

  const A = [], B = [], C = [];
  const G = V(0, 0.15, 0.15);
  for (let i = 0; i < N; i++) {
    A.push(V(-0.95, Y0 + i * PITCH, -0.09));
    B.push(V(0.92, Y0 + i * PITCH, -0.09));
  }
  const bullets = A.map(a => {
    const b = ball(0.03, NAVY);
    b.position.set(-1.38, a.y, -0.12);
    return b;
  });
  // row j leaves source slot N-1-j (top first) and lands in destination slot j (bottom first)
  const rows = [], ticks = [];
  for (let j = 0; j < N; j++) {
    const a = A[N - 1 - j], b = B[j];
    C.push(G.clone().multiplyScalar(2).sub(a.clone().add(b).multiplyScalar(0.5))); // curve passes G at u = 0.5
    const r = box(0.6, 0.1, 0.06, WHITE, 0.04);
    r.position.copy(a);
    rows.push(r);
    const tk = badge(0.055);
    tk.position.set(1.33, b.y, -0.1);
    ticks.push(tk);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 16, 80), metal());
  ring.rotation.y = PI / 2;
  ring.position.copy(G);
  const scanMat = glass(SKY, { emissive: BLUE, emissiveIntensity: 0, opacity: 0.35 });
  const scan = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), scanMat);
  scan.rotation.y = PI / 2;
  scan.position.copy(G);
  const post = link(V(0, DECK, G.z), V(0, G.y - 0.37, G.z), NAVY, 0.03);
  const foot = cyl(0.16, 0.18, 0.05, NAVY, 40);
  foot.position.set(0, DECK + 0.025, G.z);

  // built at the shared scale, then enlarged and lifted so the transfer fills the frame
  const inner = group(plinth(1.5), src, dst, srcHead, dstHead, meterTrack, meter, ...bullets, ...rows, ...ticks, ring, scan, post, foot);
  inner.scale.setScalar(1.28);
  inner.position.y = 0.62;
  const g = group(inner);
  g.rotation.x = 0.24;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      let flash = 0, landed = 0;
      rows.forEach((r, j) => {
        const st = 0.3 + j * 0.95, a = A[N - 1 - j], b = B[j], c = C[j];
        let k, sc = 1;
        if (s < 7) {
          const u = ease(seg(s, st, st + 1.4)), w = 1 - u;
          r.position.set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(c, 2 * u * w).addScaledVector(b, u * u);
          const dx = 2 * w * (c.x - a.x) + 2 * u * (b.x - c.x), dy = 2 * w * (c.y - a.y) + 2 * u * (b.y - c.y);
          r.rotation.z = Math.atan2(dy, dx) * 0.5 * Math.sin(PI * u);
          k = seg(u, 0.44, 0.56);
          flash = Math.max(flash, 1 - Math.abs(u - 0.5) / 0.08);
          landed += seg(s, st + 1.2, st + 1.5);
          pop(ticks[j], easeBack(seg(s, st + 1.4, st + 1.8)));
        } else {
          const q = s - 7 - j * 0.1;
          r.rotation.z = 0;
          if (q < 0.4) {
            r.position.copy(b);
            k = 1;
            sc = 1 - ease(seg(q, 0, 0.35));
          } else {
            r.position.copy(a);
            k = 0;
            sc = easeBack(seg(q, 0.45, 0.85));
          }
          pop(ticks[j], 1 - ease(seg(q, 0, 0.3)));
        }
        pop(r, sc);
        r.material.color.lerpColors(cWhite, cBlue, k);
      });
      const fill = s < 7 ? landed / N : 1 - ease(seg(s, 7, 7.6));
      meter.scale.x = Math.max(0.001, fill);
      scanMat.emissiveIntensity = 1.2 * flash;
      scanMat.opacity = 0.35 + 0.3 * flash;
      ring.scale.setScalar(1 + 0.05 * flash);
      g.rotation.y = -0.12 + sway(t);
    },
  };
}

// Payroll setup: coins stack into tall columns, one per salary component, while each payslip line fills to match.
function coins() {
  const P = 8, OFF = 4.2, D = -0.85; // still frame: chart built, total ticked
  const H = [8, 6, 5, 3], X = [-1.1, -0.52, 0.06, 0.64], Z = 0.32, PITCH = 0.11, TH = 0.1;
  const LEN = H.map(h => h / 8);
  const coinGeo = new THREE.CylinderGeometry(0.26, 0.26, TH, 48);
  const rimGeo = new THREE.TorusGeometry(0.205, 0.014, 8, 48);
  const coinMat = [metal(BLUE), metal(NAVY)], rimMat = metal(WHITE);
  const stack = [];
  const colEnd = [0, 0, 0, 0];
  let n = 0;
  // drop order is layer by layer, so the columns rise together like a chart
  for (let j = 0; j < 8; j++) {
    for (let c = 0; c < 4; c++) {
      if (j >= H[c]) continue;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = PI / 2;
      rim.position.y = TH / 2;
      const cg = group(new THREE.Mesh(coinGeo, coinMat[c === 3 ? 1 : 0]), rim);
      const land = D + TH / 2 + 0.005 + j * PITCH;
      cg.position.set(X[c], land, Z);
      const st = 0.2 + n * 0.14;
      stack.push({ cg, c, n, st, land });
      colEnd[c] = st + 0.42;
      n++;
    }
  }
  const last = n - 1;

  // upright payslip behind and to the right of the chart
  const card = group(box(1.25, 1.55, 0.07, WHITE, 0.07));
  const head = box(0.42, 0.08, 0.02, NAVY, 0.03);
  head.position.set(-0.22, 0.6, 0.045);
  const who = ball(0.07, BLUE);
  who.position.set(0.42, 0.6, 0.045);
  card.add(head, who);
  const lines = LEN.map((len, c) => {
    const y = 0.34 - c * 0.17, col = c === 3 ? NAVY : BLUE;
    const sw = box(0.08, 0.08, 0.02, col, 0.02);
    sw.position.set(-0.47, y, 0.045);
    const tr = box(0.8, 0.06, 0.02, SKY, 0.03);
    tr.position.set(0.05, y, 0.04);
    const f = bar(0.8 * len, 0.06, 0.03, col, 0.03);
    f.position.set(-0.35, y, 0.045);
    card.add(sw, tr, f);
    return f;
  });
  const rule = box(1.0, 0.015, 0.015, NAVY, 0.007);
  rule.position.set(0, -0.38, 0.04);
  const totTrack = box(0.62, 0.1, 0.02, SKY, 0.05);
  totTrack.position.set(-0.16, -0.54, 0.04);
  const total = bar(0.62, 0.1, 0.03, BLUE, 0.05);
  total.position.set(-0.47, -0.54, 0.045);
  const ok = badge(0.1);
  ok.position.set(0.38, -0.54, 0.055);
  card.add(rule, totTrack, total, ok);
  card.position.set(0.62, D + 0.8, -0.5);
  card.rotation.y = -0.32;

  const paid = chip(0.7, BLUE);
  paid.position.set(1.0, 1.0, -0.2);
  paid.rotation.y = -0.3;

  const g = group(plinth(1.55, D), card, paid, ...stack.map(o => o.cg));
  g.rotation.x = 0.28;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      const clear = 1 - ease(seg(s, 6.5, 7.2));
      const got = [0, 0, 0, 0];
      stack.forEach(({ cg, c, n, st, land }) => {
        const p = seg(s, st, st + 0.42);
        const back = 6.5 + (last - n) * 0.035;
        pop(cg, easeBack(seg(s, st, st + 0.16)) * (1 - ease(seg(s, back, back + 0.3))));
        cg.position.y = land + 0.7 * (1 - p * p) + 0.025 * Math.sin(PI * seg(s, st + 0.42, st + 0.6));
        cg.rotation.x = (1 - p) * 0.5;
        cg.rotation.z = (1 - p) * 0.25;
        got[c] += ease(seg(s, st + 0.32, st + 0.62));
      });
      lines.forEach((f, c) => (f.scale.x = Math.max(0.001, (got[c] / H[c]) * clear)));
      total.scale.x = Math.max(0.001, ease(seg(s, Math.max(...colEnd) + 0.15, 4.3)) * clear);
      pop(ok, easeBack(seg(s, 4.3, 4.7)) * (1 - ease(seg(s, 6.5, 6.8))));
      pop(paid, easeBack(seg(s, 4.5, 5.0)) * (1 - ease(seg(s, 6.5, 6.9))));
      bob(paid, t, 0.03, 1.3);
      g.rotation.y = -0.18 + sway(t);
    },
  };
}

// Training: a mortarboard visits an admin, a manager and an employee; each one's ring fills and they light up confident.
function cap() {
  const P = 9, OFF = 4.6, D = -0.65; // still frame: two people trained, the third mid-lesson
  const SPOTS = [[-0.85, 0.22, 1.7, 0.35], [0, -0.28, 1.95, 0], [0.85, 0.22, 1.8, -0.35]]; // x, z, scale, facing
  const B = [0.4, 2.5, 4.6]; // when the cap sets off for each person
  const people = [], arcs = [], badges = [], hover = [], seat = [];
  const trackMat = gloss(SKY, { side: THREE.DoubleSide });
  const trackGeo = new THREE.RingGeometry(0.15, 0.18, 64, 1);
  const parts = [];
  SPOTS.forEach(([x, z, sc, ry]) => {
    const p = person(NAVY, WHITE, sc);
    p.position.set(x, D, z);
    p.rotation.y = ry;
    const tr = new THREE.Mesh(trackGeo, trackMat);
    tr.rotation.x = -PI / 2;
    tr.scale.setScalar(sc);
    tr.position.set(x, D + 0.004, z);
    const a = arcRing(0.15, 0.18, BLUE, 64);
    a.rotation.x = -PI / 2;
    a.scale.setScalar(sc);
    a.position.set(x, D + 0.009, z);
    const b = badge(0.11);
    b.position.set(x - 0.19 * sc, D + 0.5 * sc, z + 0.08 * sc);
    people.push(p);
    arcs.push(a);
    badges.push(b);
    hover.push(V(x, D + 0.545 * sc + 0.45, z));
    seat.push(V(x, D + 0.48 * sc, z));
    parts.push(p, tr, a, b);
  });
  const C = V(0, 1.1, 0.05);

  // mortarboard: skull cap, square navy board, blue button and tassel (built at unit size, then scaled)
  const crown = cyl(0.14, 0.15, 0.12, NAVY);
  crown.position.y = 0.06;
  const board = box(0.42, 0.03, 0.42, NAVY, 0.012);
  board.rotation.y = PI / 4;
  board.position.y = 0.135;
  const button = ball(0.03, BLUE);
  button.position.y = 0.155;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 20), gloss(BLUE));
  tip.position.set(0.28, -0.2, 0);
  const tassel = group(link(V(0, 0, 0), V(0.28, -0.01, 0), BLUE, 0.01), link(V(0.28, -0.01, 0), V(0.28, -0.17, 0), BLUE, 0.01), tip);
  tassel.position.y = 0.155;
  const hat = group(crown, board, button, tassel);
  hat.scale.setScalar(1.7);

  const g = group(plinth(1.35, D), hat, ...parts);
  g.rotation.x = 0.28;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      const reset = ease(seg(s, 8.0, 8.6));
      // cap path: centre -> each person (hover, settle, lift) -> centre, then a celebratory spin
      let seated = 0;
      if (s < B[0]) hat.position.copy(C);
      else if (s < 6.6) {
        const k = s >= B[2] ? 2 : s >= B[1] ? 1 : 0, b = B[k];
        const tk = ease(seg(s, b, b + 0.6));
        hat.position.lerpVectors(k ? hover[k - 1] : C, hover[k], tk);
        hat.position.y += Math.sin(PI * tk) * 0.15;
        seated = ease(seg(s, b + 0.6, b + 0.9)) - ease(seg(s, b + 1.7, b + 2.0));
        hat.position.y -= seated * (hover[k].y - seat[k].y);
      } else {
        const tk = ease(seg(s, 6.6, 7.2));
        hat.position.lerpVectors(hover[2], C, tk);
        hat.position.y += Math.sin(PI * tk) * 0.15;
      }
      hat.position.y += Math.sin(t * 1.4) * 0.03 * (1 - seated);
      hat.rotation.y = 0.3 + Math.sin(t * 0.7) * 0.15 + TAU * ease(seg(s, 7.2, 8.0));
      tassel.rotation.z = Math.sin(t * 2.4) * 0.1;
      people.forEach((p, k) => {
        const b = B[k];
        setArc(arcs[k], ease(seg(s, b + 0.9, b + 1.6)) * (1 - reset));
        p.userData.torso.material.color.lerpColors(cNavy, cBlue, ease(seg(s, b + 1.4, b + 1.7)) * (1 - reset));
        pop(badges[k], spring(seg(s, b + 1.8, b + 2.4)) * (1 - ease(seg(s, 8.0, 8.4))));
        p.position.y = D + 0.1 * Math.sin(PI * seg(s, b + 1.95, b + 2.3)) + 0.14 * Math.sin(PI * seg(s, 7.3 + k * 0.12, 7.75 + k * 0.12));
      });
      g.rotation.y = sway(t, 0.15);
    },
  };
}

// Premium support: a question arrives, the response timer runs only a few minutes, and the reply lands as the lifebuoy steadies.
function buoy() {
  const P = 7, OFF = 1.6; // still frame: reply just landed, ripple spreading
  const R = 0.6, r = 0.16;
  const segGeo = new THREE.TorusGeometry(R, r, 20, 24, PI / 4);
  const mW = gloss(WHITE), mB = gloss(BLUE);
  const ring = group();
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(segGeo, i % 2 ? mW : mB);
    m.rotation.z = (i * PI) / 4;
    ring.add(m);
  }
  const bandGeo = new THREE.TorusGeometry(r + 0.012, 0.018, 10, 32), bandMat = gloss(NAVY);
  for (let k = 0; k < 4; k++) {
    const b = new THREE.Mesh(bandGeo, bandMat);
    b.position.x = R;
    b.rotation.x = PI / 2;
    const piv = group(b);
    piv.rotation.z = PI / 8 + (k * PI) / 2;
    ring.add(piv);
  }
  ring.add(torus(R + r + 0.025, 0.012, NAVY));

  // stopwatch dial behind the buoy
  const DZ = -0.32;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.98, 64), glass(SKY, { opacity: 0.3 }));
  disc.position.z = DZ;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.018, 12, 96), metal());
  bezel.position.z = DZ;
  const tickGeo = new THREE.BoxGeometry(0.025, 0.08, 0.02), tickMat = gloss(NAVY);
  const marks = [...Array(12)].map((_, i) => {
    const m = new THREE.Mesh(tickGeo, tickMat);
    const a = (i / 12) * TAU;
    m.position.set(Math.sin(a) * 0.84, Math.cos(a) * 0.84, DZ + 0.01);
    m.rotation.z = -a;
    return m;
  });
  const arc = arcRing(0.9, 0.96, BLUE);
  arc.rotation.z = -PI / 2; // start at twelve o'clock...
  arc.scale.x = -1; // ...and run clockwise
  arc.position.z = DZ + 0.01;
  const hand = ball(0.045, BLUE);
  const dial = group(disc, bezel, ...marks, arc, hand);

  const ripples = [0, 1].map(() => {
    const m = pulseRing(0.55, 0.6);
    m.rotation.x = -PI / 2;
    m.position.y = DECK + 0.01;
    return m;
  });

  const ask = chip(0.8, NAVY, WHITE, SKY);
  ask.position.set(-0.98, 0.78, 0.3);
  ask.rotation.y = 0.25;
  const reply = chip(0.95, WHITE, BLUE, WHITE);
  reply.position.set(0.92, 0.42, 0.42);
  reply.rotation.y = -0.25;
  const dots = [-0.1, 0, 0.1].map(x => {
    const d = ball(0.032, NAVY);
    d.position.set(x, 0, 0.04);
    return d;
  });
  const typing = group(box(0.4, 0.22, 0.06, WHITE, 0.11), ...dots);
  typing.position.set(0.78, 0.42, 0.42);
  typing.rotation.y = -0.25;

  const g = group(plinth(1.35), dial, ring, ...ripples, ask, reply, typing);
  g.rotation.x = 0.22;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      pop(ask, easeBack(seg(s, 0.2, 0.6)) * (1 - ease(seg(s, 5.8, 6.2))));
      bob(ask, t, 0.025, 1.2);
      const sweep = 0.2 * ease(seg(s, 0.6, 2.2)) * (1 - ease(seg(s, 6.0, 6.8)));
      setArc(arc, sweep);
      const a = TAU * sweep;
      hand.position.set(Math.sin(a) * 0.93, Math.cos(a) * 0.93, DZ + 0.03);
      pop(hand, ease(seg(s, 0.45, 0.7)) * (1 - ease(seg(s, 6.5, 6.95))));
      pop(typing, easeBack(seg(s, 0.9, 1.2)) * (1 - ease(seg(s, 2.0, 2.2))));
      dots.forEach((d, i) => (d.position.y = 0.03 * (0.5 - 0.5 * Math.cos(s * 9 - i * 1.1))));
      pop(reply, easeBack(seg(s, 2.2, 2.6)) * (1 - ease(seg(s, 5.6, 6.1))));
      bob(reply, t, 0.025, 1.2, 1.5);
      ripples.forEach((m, i) => {
        const k = seg(s, 2.2 + i * 0.35, 3.8 + i * 0.35);
        m.visible = k > 0 && k < 1;
        m.scale.setScalar(1 + 1.2 * k);
        m.material.opacity = 0.5 * (1 - k);
      });
      ring.position.y = Math.sin(t * 1.3) * 0.04 + 0.09 * Math.sin(PI * seg(s, 2.2, 2.7));
      ring.rotation.z = Math.sin(t * 0.6) * 0.12;
      ring.rotation.y = Math.sin(t * 0.45) * 0.12;
      g.rotation.y = -0.15 + sway(t);
    },
  };
}

// Services overview: our specialist and your team walk the rollout path together, raising each milestone pennant until they reach the go-live gate.
function roadmap() {
  const P = 9, OFF = 5.2, D = -0.75; // still frame: every pennant up, star just landed over the gate
  const curve = new THREE.CatmullRomCurve3([V(-1.12, 0, 0.5), V(-0.55, 0, -0.2), V(0.15, 0, 0.45), V(0.85, 0, -0.25)]);
  const TS = 120, RS = 10, TR = 0.13;
  const path = new THREE.Mesh(new THREE.TubeGeometry(curve, TS, TR, RS, false), gloss(SKY));
  const prog = new THREE.Mesh(new THREE.TubeGeometry(curve, TS, TR + 0.008, RS, false), gloss(BLUE));
  [path, prog].forEach(m => {
    m.position.y = D + 0.03;
    m.scale.y = 0.35;
  });
  const p0 = curve.getPointAt(0), end = curve.getPointAt(1);
  const startCap = cyl(TR, TR, 0.09, SKY, 32);
  startCap.position.set(p0.x, D + 0.03, p0.z);

  // go-live destination: a round platform with an arch behind it and a star that lands on top
  const deck = cyl(0.45, 0.48, 0.09, WHITE, 64);
  deck.position.set(end.x, D + 0.045, end.z);
  const deckRim = torus(0.465, 0.014, BLUE);
  deckRim.rotation.x = PI / 2;
  deckRim.position.set(end.x, D + 0.09, end.z);
  const AZ = end.z - 0.32, AH = 0.72, AR = 0.36;
  const posts = [-1, 1].map(sd => {
    const m = cyl(0.03, 0.03, AH, NAVY, 16);
    m.position.set(end.x + sd * AR, D + 0.09 + AH / 2, AZ);
    return m;
  });
  const arch = torus(AR, 0.03, NAVY, PI);
  arch.position.set(end.x, D + 0.09 + AH, AZ);
  const star = extrude(starShape(0.17, 0.075), 0.05, BLUE, 0.018);
  star.position.set(end.x, D + 0.09 + AH + AR + 0.2, AZ);
  const halo = pulseRing(0.4, 0.45);
  halo.rotation.x = -PI / 2;
  halo.position.set(end.x, D + 0.1, end.z);
  const live = chip(0.62, BLUE);
  live.position.set(end.x + 0.62, D + 1.45, AZ + 0.1);
  live.rotation.y = -0.3;

  // milestone pennants, poles rising toward go-live
  const MU = [0.1, 0.4, 0.7];
  const U = [0, ...MU, 1];
  const LEG = [[0.3, 1.0], [1.3, 2.6], [2.9, 4.2], [4.5, 5.8]]; // walk U[k] -> U[k+1]
  const P_ = V(0, 0, 0), T_ = V(0, 0, 0);
  const parts = [];
  const flags = [];
  const pennant = poly([[0, 0], [0.38, -0.12], [0, -0.24]]);
  MU.forEach((u, k) => {
    curve.getPointAt(u, P_);
    curve.getTangentAt(u, T_);
    const n = V(T_.z, 0, -T_.x).normalize();
    if (n.z > 0) n.negate(); // poles stand behind the path
    const x = P_.x + n.x * 0.34, z = P_.z + n.z * 0.34, h = 0.75 + k * 0.12;
    const foot = cyl(0.07, 0.085, 0.05, NAVY, 24);
    foot.position.set(x, D + 0.025, z);
    const pole = cyl(0.018, 0.018, h, NAVY, 12);
    pole.position.set(x, D + h / 2, z);
    const knob = withMat(ball(0.035), metal());
    knob.position.set(x, D + h + 0.02, z);
    const f = extrude(pennant, 0.02, SKY, 0.01);
    f.geometry.translate(0.19, 0, 0); // hinge on the pole
    f.position.set(x + 0.015, D + 0.3, z);
    f.userData = { low: D + 0.3, high: D + h - 0.14 };
    flags.push(f);
    parts.push(foot, pole, knob, f);
  });
  const cSky = new THREE.Color(SKY);

  const duo = [person(NAVY, WHITE, 1.1), person(BLUE, WHITE, 1.1)];
  const uAt = s => {
    let u = 0;
    LEG.forEach(([a, b], k) => {
      if (s >= a) u = U[k] + (U[k + 1] - U[k]) * ease(seg(s, a, b));
    });
    return u;
  };

  const g = group(plinth(1.55, D), path, prog, startCap, deck, deckRim, ...posts, arch, star, halo, live, ...parts, ...duo);
  g.rotation.x = 0.35;
  return {
    object: g,
    tick(t) {
      const s = (t + OFF) % P;
      const u = uAt(s);
      const moving = LEG.reduce((m, [a, b]) => m + Math.sin(PI * seg(s, a, b)), 0);
      const n = Math.round(u * (1 - ease(seg(s, 7.9, 8.6))) * TS);
      prog.visible = n > 0;
      prog.geometry.setDrawRange(0, n * RS * 6);
      curve.getPointAt(u, P_);
      curve.getTangentAt(u, T_);
      const show = easeBack(seg(s, 0, 0.35)) * (1 - ease(seg(s, 7.4, 7.8)));
      const onDeck = ease(seg(u, 0.9, 0.96)) * 0.02;
      duo.forEach((p, i) => {
        const side = i ? 0.14 : -0.14;
        const hop = 0.12 * Math.sin(PI * seg(s, 5.95 + i * 0.1, 6.4 + i * 0.1));
        p.position.set(P_.x + T_.z * side, D + 0.075 + onDeck + 0.03 * moving * (0.5 - 0.5 * Math.cos(s * 16)) + hop, P_.z - T_.x * side);
        pop(p, 1.1 * show);
      });
      const lower = 1 - ease(seg(s, 7.5, 8.0));
      flags.forEach((f, k) => {
        const up = easeBack(seg(s, LEG[k][1] - 0.05, LEG[k][1] + 0.5)) * lower;
        f.position.y = f.userData.low + (f.userData.high - f.userData.low) * up;
        f.material.color.lerpColors(cSky, cBlue, clamp01(up));
        f.rotation.y = Math.sin(t * 2.5 + k) * 0.2;
      });
      const arrive = LEG[3][1];
      pop(star, easeBack(seg(s, arrive - 0.05, arrive + 0.4)) * (1 - ease(seg(s, 7.5, 7.9))));
      star.rotation.y = TAU * ease(seg(s, arrive, arrive + 1.2)) + Math.sin(t * 0.8) * 0.2;
      const k = seg(s, arrive, arrive + 1.2);
      halo.visible = k > 0 && k < 1;
      halo.scale.setScalar(1 + k * 1.2);
      halo.material.opacity = 0.6 * (1 - k);
      pop(live, easeBack(seg(s, arrive + 0.3, arrive + 0.8)) * (1 - ease(seg(s, 7.4, 7.8))));
      bob(live, t, 0.03, 1.3);
      g.rotation.y = -0.1 + sway(t);
    },
  };
}

export { rocket, migrate, coins, cap, buoy, roadmap };
