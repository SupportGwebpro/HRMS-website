// Product pages and the products overview.
// Scene contract and shared helpers: ./kit.js
// Each scene runs a short cause-and-effect loop. Loops are phase-shifted (OFF) so the still frame
// at t = 1.2 (reduced motion) lands on the payoff. On /product/[id]/ pages a card covers the lower
// left, so every scene keeps its focal action in the upper / right part of the composition.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BLUE, NAVY, SKY, WHITE, gloss, glass, metal, group, extrude, poly, starShape, pulseRing, plinth, clamp01, ease, easeBack, spring, UP, V, link } from './kit.js';

// ---------- private helpers: cached geometry, shared materials ----------
const PI = Math.PI, TAU = Math.PI * 2;
const GEO = new Map();
const geo = (key, make) => {
  if (!GEO.has(key)) GEO.set(key, make());
  return GEO.get(key);
};
const rbox = (w, h, d, mat, r = 0.05) => new THREE.Mesh(geo(`rb${w}/${h}/${d}/${r}`, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2))), mat);
const sphere = (r, mat) => new THREE.Mesh(geo(`sp${r}`, () => new THREE.SphereGeometry(r, 32, 24)), mat);
const disc = (rt, rb, h, mat, seg = 64) => new THREE.Mesh(geo(`cy${rt}/${rb}/${h}/${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
const ring = (R, r, mat, arc = TAU) => new THREE.Mesh(geo(`to${R}/${r}/${arc}`, () => new THREE.TorusGeometry(R, r, 16, 96, arc)), mat);
// a disc facing the camera (cylinders stand along y by default)
const face = (r, h, mat) => {
  const m = disc(r, r, h, mat);
  m.rotation.x = PI / 2;
  return m;
};
// swap the material a kit helper made for a shared one
const recolor = (m, mat) => {
  m.material.dispose();
  m.material = mat;
  return m;
};
const seg = (u, a, b) => clamp01((u - a) / (b - a));
const outQ = x => 1 - (1 - clamp01(x)) ** 2;
const S = x => Math.max(0.001, x); // never scale to exactly zero
const col = c => new THREE.Color(c);
const C = { blue: col(BLUE), navy: col(NAVY), sky: col(SKY), white: col(WHITE) };
// a person: rounded body + head, feet at the origin, about 0.52 * s tall
const avatar = (mat, s = 1) => {
  const body = new THREE.Mesh(geo('capsule', () => new THREE.CapsuleGeometry(0.11, 0.08, 6, 16)), mat);
  body.position.y = 0.15;
  const head = sphere(0.095, mat);
  head.position.y = 0.42;
  const inner = group(body, head);
  inner.scale.setScalar(s);
  return group(inner);
};
// a white check mark, about 0.3 wide
const TICK = poly([[-0.14, 0], [-0.05, -0.1], [0.15, 0.1], [0.11, 0.14], [-0.05, -0.02], [-0.1, 0.04]]);
const check = mat => recolor(extrude(TICK, 0.04, WHITE, 0.01), mat);
// an expanding ring that fades out as k goes 0..1
const pulse = (r1 = 0.9, r2 = 1) => {
  const m = pulseRing(r1, r2);
  m.visible = false;
  return m;
};
const firePulse = (m, k, grow = 1, peak = 0.55) => {
  m.visible = k > 0 && k < 1;
  m.scale.setScalar(S(0.35 + ease(k) * grow));
  m.material.opacity = peak * (1 - k);
};
const flat = m => ((m.rotation.x = -PI / 2), m);

// hiring: candidates drop into a glass funnel and most are filtered out at the stage rims; one comes out of the spout and flies up onto the offer card
function funnel() {
  const P = 9, OFF = 6.2;
  const mGlass = glass(SKY, { opacity: 0.36 }), mNavy = gloss(NAVY), mPerson = gloss(WHITE), mHero = gloss(WHITE);
  const mCard = gloss(WHITE), mLine = gloss(SKY), mBlue = gloss(BLUE), mHead = gloss(SKY), mSlot = gloss(SKY);
  // funnel profile (radius, height), wide at the top
  const prof = [[0.13, -0.55], [0.15, -0.2], [0.42, 0.2], [0.95, 0.75], [1.0, 0.8]];
  const rf = y => {
    for (let i = 1; i < prof.length; i++) {
      const [r0, y0] = prof[i - 1], [r1, y1] = prof[i];
      if (y <= y1) return r0 + (r1 - r0) * clamp01((y - y0) / (y1 - y0));
    }
    return prof[prof.length - 1][0];
  };
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 72), mGlass);
  // stage rims: applied, screened, interviewed, hired
  const levels = [0.8, 0.45, 0.12, -0.55];
  const rims = levels.map((y, i) => {
    const m = gloss(NAVY), r = ring(Math.round(rf(y) * 1000) / 1000, i ? 0.016 : 0.03, m);
    r.rotation.x = PI / 2;
    r.position.y = y;
    shell.add(r);
    return m;
  });
  const fun = group(shell);
  fun.position.set(-0.45, 0.3, 0);
  const FX = -0.45, FY = 0.3;

  // candidates in the stream: drop time, angle, the rim where they are filtered out
  const stream = [[0.2, 0.0, 0.45], [1.0, 1.3, 0.12], [1.8, 2.6, 0.45], [2.4, 3.9, 0.12], [4.2, 5.2, 0.45], [5.2, 0.7, 0.12]].map(([d, a, lv]) => ({ d, a, lv, m: avatar(mPerson, 0.45) }));
  const hero = avatar(mHero, 0.45);
  // a spiral position inside the funnel, in scene space
  const inFunnel = (obj, y, a) => {
    // above the rim they drop in near the middle, then widen onto the funnel wall
    const r = y > 0.8 ? 0.66 - 0.36 * clamp01((y - 0.8) / 0.45) : Math.max(0, rf(y) - 0.12) * 0.75;
    obj.position.set(FX + Math.sin(a) * r, FY + y - 0.02, Math.cos(a) * r);
  };
  // y while falling in (accelerating) then spiralling down, for a candidate that started at d
  const fall = (u, d, toY, dur) => {
    const k = seg(u, d, d + 0.5);
    return k < 1 ? 1.25 - 0.45 * k * k : 0.8 - (0.8 - toY) * ease(seg(u, d + 0.5, d + 0.5 + dur));
  };

  // offer card: blue header band, avatar slot, lines, check badge
  const card = group(rbox(0.95, 0.65, 0.06, mCard, 0.06));
  const band = rbox(0.95, 0.15, 0.065, mHead, 0.06);
  band.position.y = 0.25;
  const slot = face(0.13, 0.02, mSlot);
  slot.position.set(-0.27, -0.06, 0.035);
  const l1 = rbox(0.38, 0.055, 0.02, mNavy, 0.027), l2 = rbox(0.3, 0.055, 0.02, mLine, 0.027), l3 = rbox(0.22, 0.055, 0.02, mLine, 0.027);
  l1.position.set(0.15, 0.04, 0.04);
  l2.position.set(0.11, -0.07, 0.04);
  l3.position.set(0.07, -0.18, 0.04);
  const tick = check(mCard);
  tick.scale.setScalar(0.65);
  tick.position.z = 0.03;
  const badge = group(face(0.12, 0.05, mBlue), tick);
  badge.position.set(0.44, 0.3, 0.07);
  card.add(band, slot, l1, l2, l3, badge);
  card.position.set(0.85, 0.5, 0.35);
  card.rotation.y = -0.25;
  card.updateMatrixWorld(true);
  const slotWorld = new THREE.Vector3(-0.27, -0.06 - 0.12, 0.08).applyMatrix4(card.matrixWorld);
  const spout = new THREE.Vector3(FX, FY - 0.82, 0);
  const ctrl = new THREE.Vector3(0.55, -0.75, 0.4);

  // a compact base right under the spout, so the funnel stands on it instead of floating
  const base = plinth(0.95, -0.74);
  base.position.x = FX;
  const g = group(base, fun, ...stream.map(s => s.m), hero, card);
  g.rotation.x = 0.16;
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, reset = ease(seg(u, 8.2, 8.8));
      stream.forEach(({ d, a, lv, m }) => {
        const dur = ((0.8 - lv) / 1.35) * 1.6, y = fall(u, d, lv, dur);
        inFunnel(m, y, a + u * 1.8);
        m.scale.setScalar(S(easeBack(seg(u, d, d + 0.3)) * (1 - ease(seg(u, d + 0.5 + dur, d + 0.8 + dur)))));
      });
      // the hire
      const hs = seg(u, 4.8, 5.2), fly = seg(u, 5.2, 6.3);
      if (fly > 0) {
        const k = ease(fly);
        hero.position.set(0, 0, 0).addScaledVector(spout, (1 - k) ** 2).addScaledVector(ctrl, 2 * (1 - k) * k).addScaledVector(slotWorld, k * k);
      } else if (hs > 0) {
        hero.position.set(FX, FY - 0.57 - 0.25 * ease(hs), 0);
      } else {
        inFunnel(hero, fall(u, 3.0, -0.55, 1.3), 2.0 + u * 1.8);
      }
      hero.scale.setScalar(S(easeBack(seg(u, 3.0, 3.3)) * (1 - 0.1 * ease(fly)) * (1 - reset)));
      mHero.color.lerpColors(C.white, C.blue, ease(seg(u, 4.8, 5.3)));
      // rims flash as the hire passes each stage
      const pass = [3.5, 4.0, 4.4, 4.8];
      rims.forEach((m, i) => m.color.lerpColors(C.navy, C.blue, Math.sin(PI * seg(u, pass[i] - 0.1, pass[i] + 0.5))));
      // the card lights up when the hire lands
      mHead.color.lerpColors(C.sky, C.blue, ease(seg(u, 6.2, 6.6)) * (1 - reset));
      badge.scale.setScalar(S(easeBack(seg(u, 6.4, 6.9)) * (1 - reset)));
      badge.rotation.y = (1 - ease(seg(u, 6.4, 6.9))) * 1.4;
      g.rotation.y = Math.sin(t * 0.35) * 0.12;
    },
  };
}

// assessments: the same rubric for every candidate; skill bars fill row by row, the score dial lights and a pass badge pops
function scorecard() {
  const P = 7.5, OFF = 4.0;
  const mCard = gloss(WHITE), mTrack = gloss(SKY, { roughness: 0.4 }), mFill = gloss(BLUE), mNavy = gloss(NAVY), mGhost = glass(SKY), mDial = glass(SKY);
  const mScan = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0, depthWrite: false });
  // two more candidates' cards behind: same rubric, waiting their turn
  const ghosts = [1, 2].map(i => {
    const m = rbox(1.5, 1.9, 0.04, mGhost, 0.08);
    m.position.set(-0.2 + 0.2 * i, -0.1 + 0.15 * i, -0.3 * i);
    return m;
  });
  const card = group(rbox(1.5, 1.9, 0.07, mCard, 0.08));
  card.position.set(-0.2, -0.1, 0);
  const who = avatar(mNavy, 0.55);
  who.position.set(-0.5, 0.52, 0.05);
  const h1 = rbox(0.55, 0.07, 0.02, mNavy, 0.035), h2 = rbox(0.38, 0.06, 0.02, mTrack, 0.03);
  h1.position.set(0.05, 0.74, 0.045);
  h2.position.set(-0.035, 0.6, 0.045);
  card.add(who, h1, h2);
  const targets = [0.88, 0.62, 0.78, 0.52];
  const rows = targets.map((_, i) => {
    const y = 0.25 - i * 0.3;
    const track = rbox(1.0, 0.1, 0.02, mTrack, 0.05);
    track.position.set(-0.1, y, 0.045);
    const fill = rbox(1.0, 0.1, 0.03, mFill, 0.05);
    fill.position.set(-0.6, y, 0.055);
    const dot = sphere(0.045, gloss(SKY));
    dot.position.set(0.56, y, 0.06);
    card.add(track, fill, dot);
    return { fill, dot };
  });
  const scan = rbox(1.42, 0.025, 0.02, mScan, 0.01);
  scan.position.z = 0.08;
  card.add(scan);

  // score dial: 12 segments, 9 light for this candidate, then the pass badge
  const dial = group(face(0.46, 0.04, mDial));
  const segs = [...Array(12)].map((_, j) => {
    const a = (j / 12) * TAU, m = rbox(0.07, 0.15, 0.04, gloss(SKY), 0.02);
    m.position.set(Math.sin(a) * 0.34, Math.cos(a) * 0.34, 0.04);
    m.rotation.z = -a;
    dial.add(m);
    return m;
  });
  const tick = check(mCard);
  tick.position.z = 0.05;
  const badge = group(face(0.2, 0.06, mFill), tick);
  badge.position.z = 0.06;
  dial.add(badge);
  dial.position.set(0.9, 0.9, 0.35);

  const g = group(...ghosts, card, dial);
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, out = 1 - ease(seg(u, 6.4, 7.2));
      rows.forEach(({ fill, dot }, i) => {
        const a = 0.6 + i * 0.7, w = S(targets[i] * ease(seg(u, a, a + 0.7)) * out);
        fill.scale.x = w;
        fill.position.x = -0.6 + 0.5 * w;
        dot.material.color.lerpColors(C.sky, C.blue, ease(seg(u, a + 0.7, a + 0.9)) * out);
        dot.scale.setScalar(1 + 0.45 * Math.sin(PI * seg(u, a + 0.7, a + 1.0)));
      });
      const sp = seg(u, 0.6, 3.4);
      scan.position.y = 0.25 - 0.9 * ease(sp);
      mScan.opacity = 0.75 * seg(u, 0.5, 0.8) * (1 - seg(u, 3.3, 3.6));
      const p = ease(seg(u, 0.8, 3.8)) * out;
      segs.forEach((m, j) => m.material.color.lerpColors(C.sky, C.blue, j < 9 ? clamp01(p * 9 - j) : 0));
      const b = seg(u, 3.9, 4.5);
      badge.scale.setScalar(S(easeBack(b) * (1 - ease(seg(u, 6.2, 6.8)))));
      badge.rotation.y = (1 - ease(b)) * 1.4;
      g.rotation.set(0.04, -0.25 + Math.sin(t * 0.4) * 0.1, 0);
      g.position.y = Math.sin(t * 1.1) * 0.04;
    },
  };
}

// attendance: a phone check-in starts the shift, the clock sweeps 9 to 5 lighting the worked hours, and today's cell fills on the timesheet
function clock() {
  const P = 8, OFF = 4.8;
  const mFace = gloss(WHITE), mNavy = gloss(NAVY), mSky = gloss(SKY), mBlue = gloss(BLUE), mHub = metal(WHITE);

  // the clock (focal, upper right)
  const cg = group(face(0.95, 0.14, mFace), ring(0.97, 0.06, mNavy), ring(0.86, 0.008, mHub));
  const shiftTicks = [];
  for (let hr = 0; hr < 12; hr++) {
    const a = (hr / 12) * TAU, j = (hr - 9 + 12) % 12; // j: hours into a 9:00 shift
    const mat = j <= 8 ? gloss(NAVY) : mNavy;
    const m = rbox(0.06, hr % 3 ? 0.11 : 0.18, 0.03, mat, 0.015);
    m.position.set(Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.085);
    m.rotation.z = -a;
    cg.add(m);
    if (j <= 8) shiftTicks[j] = mat;
  }
  const hand = (len, w, z) => {
    const h = rbox(w, len, 0.03, mNavy, w / 2);
    h.position.y = len / 2 - 0.08;
    const p = group(h);
    p.position.z = z;
    return p;
  };
  const hourHand = hand(0.48, 0.08, 0.1), minHand = hand(0.7, 0.05, 0.13);
  const hub = sphere(0.06, mBlue);
  hub.position.z = 0.16;
  cg.add(hourHand, minHand, hub);
  cg.position.set(0.2, 0.4, 0);
  cg.rotation.y = -0.2;

  // the phone (foreground, lower right): location pin and a check-in button
  const pg = group(rbox(0.56, 1.0, 0.08, mNavy, 0.09));
  const screen = rbox(0.48, 0.9, 0.02, mFace, 0.06);
  screen.position.z = 0.045;
  const pin = sphere(0.07, mBlue), pinTip = new THREE.Mesh(geo('pinTip', () => new THREE.ConeGeometry(0.062, 0.12, 24)), mBlue);
  pin.position.set(0, 0.27, 0.07);
  pinTip.rotation.x = PI;
  pinTip.position.set(0, 0.19, 0.07);
  const r1 = rbox(0.3, 0.04, 0.01, mSky, 0.02), r2 = rbox(0.2, 0.04, 0.01, mSky, 0.02);
  r1.position.set(0, 0.04, 0.06);
  r2.position.set(0, -0.03, 0.06);
  const button = face(0.12, 0.04, mBlue);
  button.position.set(0, -0.24, 0.06);
  const ok = check(mFace);
  ok.scale.setScalar(0.55);
  ok.position.set(0, -0.24, 0.09);
  const tap = pulse(0.13, 0.16);
  tap.position.set(0, -0.24, 0.08);
  pg.add(screen, pin, pinTip, r1, r2, button, ok, tap);
  pg.position.set(1.05, -0.55, 0.5);
  pg.rotation.set(-0.12, -0.35, 0.06);

  // the timesheet (background, upper left): past days filled, today waiting
  const cal = group(rbox(1.0, 0.86, 0.04, glass(SKY), 0.06));
  const head = rbox(0.9, 0.12, 0.03, mNavy, 0.04);
  head.position.set(0, 0.3, 0.03);
  cal.add(head);
  const mToday = gloss(WHITE);
  let today;
  for (let i = 0; i < 12; i++) {
    const m = rbox(0.16, 0.13, 0.03, i < 6 ? mSky : i === 6 ? mToday : mFace, 0.03);
    m.position.set(-0.33 + (i % 4) * 0.22, 0.1 - Math.floor(i / 4) * 0.18, 0.03);
    cal.add(m);
    if (i === 6) today = m;
  }
  cal.position.set(-0.9, 0.65, -0.6);
  cal.rotation.y = 0.25;

  const g = group(cal, cg, pg);
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, n = Math.floor((t + OFF) / P);
      const shift = ease(seg(u, 1.2, 5.0)), night = ease(seg(u, 7.0, 8.0));
      hourHand.rotation.z = (-(9 + 8 * shift + 4 * night + 12 * n) / 12) * TAU;
      minHand.rotation.z = -(2 * shift + night + 3 * n) * TAU;
      const lit = seg(u, 1.0, 1.3) * (1 - ease(seg(u, 7.0, 7.5)));
      shiftTicks.forEach((m, j) => m.color.lerpColors(C.navy, C.blue, seg(8 * shift, j - 0.3, j) * lit));
      // check-in tap
      const press = Math.sin(PI * seg(u, 0.3, 0.7));
      button.position.z = 0.06 - 0.02 * press;
      button.scale.setScalar(1 - 0.1 * press);
      firePulse(tap, seg(u, 0.5, 1.5), 2.4);
      ok.scale.setScalar(S(0.55 * easeBack(seg(u, 0.6, 1.1)) * (1 - ease(seg(u, 7.0, 7.5)))));
      // today's cell lands
      mToday.color.lerpColors(C.white, C.blue, ease(seg(u, 5.0, 5.4)) * (1 - ease(seg(u, 7.2, 7.7))));
      today.scale.setScalar(1 + 0.3 * Math.sin(PI * seg(u, 5.0, 5.5)));
      pg.position.y = -0.55 + Math.sin(t * 1.2) * 0.04;
      cal.position.y = 0.65 + Math.sin(t * 1.0 + 1.3) * 0.03;
      g.rotation.y = Math.sin(t * 0.35) * 0.15;
    },
  };
}

// reviews: five peers around one employee (a 360 review) each pass a note to the centre; every note lights one star on the review card above the employee
function stars() {
  const P = 9, OFF = 5.4;
  const mPeer = gloss(WHITE), mNote = gloss(BLUE), mNoteLine = gloss(WHITE), mMe = gloss(WHITE), mPath = gloss(SKY), mNavy = gloss(NAVY);
  const deck = -0.85;
  const path = flat(ring(1.1, 0.01, mPath));
  path.position.y = deck + 0.005;
  const circle = group(path);
  const me = avatar(mMe, 1.6);
  me.position.y = deck;
  const done = flat(pulse(0.3, 0.34));
  done.position.y = deck + 0.01;
  const peers = [...Array(5)].map((_, i) => {
    const a = (i / 5) * TAU + 0.3, p = avatar(mPeer, 1.1);
    p.position.set(Math.sin(a) * 1.1, deck, Math.cos(a) * 1.1);
    circle.add(p);
    return p;
  });
  circle.add(me, done);

  // the review card just above the employee's head: a name line and five stars
  const SY = 0.48;
  const back = group(rbox(2.0, 0.66, 0.05, glass(WHITE, { opacity: 0.55 }), 0.1));
  const nameLine = rbox(0.5, 0.05, 0.02, mNavy, 0.025);
  nameLine.position.set(-0.6, 0.22, 0.035);
  back.add(nameLine);
  back.position.set(0, SY, -0.12);
  const shape = starShape();
  const list = [...Array(5)].map((_, i) => {
    const s = recolor(extrude(shape, 0.16, WHITE, 0.04), gloss(SKY));
    s.position.set((i - 2) * 0.38, SY - 0.05, 0);
    s.scale.setScalar(0.32);
    return s;
  });
  // note cards: a blue card with a white line
  const notes = peers.map(() => {
    const line = rbox(0.16, 0.035, 0.015, mNoteLine, 0.017);
    line.position.z = 0.025;
    const n = group(rbox(0.26, 0.18, 0.035, mNote, 0.035), line);
    n.visible = false;
    return n;
  });
  const g = group(plinth(1.5, deck), circle, back, ...list, ...notes);
  g.position.y = -0.05;
  const s0 = new THREE.Vector3(), c0 = new THREE.Vector3();
  const e0 = new THREE.Vector3(0, deck + 0.48, 0.32); // in front of the employee's chest
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, out = 1 - ease(seg(u, 8.0, 8.6));
      circle.rotation.y = Math.sin(t * 0.3) * 0.3;
      notes.forEach((n, i) => {
        const L = 0.5 + i * 0.95, f = seg(u, L, L + 0.9), k = ease(f);
        n.visible = f > 0 && f < 1;
        if (n.visible) {
          s0.copy(peers[i].position).setY(deck + 0.4).applyAxisAngle(UP, circle.rotation.y);
          s0.z += 0.12;
          // curve around the side of the employee, never through them
          const side = s0.x >= 0 ? 1 : -1;
          c0.set(side * Math.max(0.75, Math.abs(s0.x)), deck + 0.75, Math.max(s0.z, 0.35));
          n.position.set(0, 0, 0).addScaledVector(s0, (1 - k) ** 2).addScaledVector(c0, 2 * (1 - k) * k).addScaledVector(e0, k * k);
          n.scale.setScalar(S(easeBack(seg(f, 0, 0.25)) * (1 - ease(seg(f, 0.82, 1)))));
          n.rotation.set(0, (1 - k) * side * 0.6, (1 - k) * side * 0.3);
        }
        const A = L + 0.9, s = list[i];
        s.material.color.lerpColors(C.sky, C.blue, ease(seg(u, A - 0.05, A + 0.25)) * out);
        s.scale.setScalar(0.32 * (1 + 0.25 * Math.sin(PI * seg(u, A - 0.05, A + 0.4))));
        s.rotation.y = TAU * ease(seg(u, A - 0.05, A + 0.6));
      });
      mMe.color.lerpColors(C.white, C.blue, ease(seg(u, 5.3, 5.8)) * out);
      firePulse(done, seg(u, 5.3, 6.4), 2.8, 0.5);
    },
  };
}

// growth: a career path of rising steps; each skill gap fills with a tile before the employee steps up, and at the top they take the open (succession) role
function stairs() {
  const P = 8, OFF = 4.3;
  const mStep = gloss(NAVY), mTile = gloss(BLUE), mMe = gloss(WHITE), mFlag = gloss(BLUE), mPole = metal(WHITE);
  const mGhost = glass(SKY, { opacity: 0.5 });
  const base = -1.0;
  const steps = [0, 1, 2, 3].map(i => {
    const h = 0.3 + i * 0.38;
    const m = rbox(0.6, h, 0.85, mStep, 0.05);
    m.position.set(-0.95 + i * 0.63, base + h / 2, 0);
    return { x: -0.95 + i * 0.63, top: base + h, m };
  });
  // skill-gap slots on the two middle steps, and the tiles that close them
  const tiles = [1, 2].map(i => {
    const slot = rbox(0.36, 0.02, 0.36, gloss(SKY), 0.01);
    slot.position.set(steps[i].x, steps[i].top + 0.005, 0);
    const tile = rbox(0.32, 0.06, 0.32, mTile, 0.02);
    return { slot, tile, i };
  });
  const me = avatar(mMe, 0.8);
  const ghost = avatar(mGhost, 0.8);
  ghost.position.set(steps[3].x, steps[3].top, 0);
  const pennant = rbox(0.26, 0.16, 0.02, mFlag, 0.02);
  pennant.position.x = 0.13;
  const flagPivot = group(pennant);
  flagPivot.position.y = 0.24;
  const pole = disc(0.012, 0.012, 0.56, mPole, 12);
  const flag = group(pole, flagPivot);
  flag.position.set(steps[3].x + 0.2, steps[3].top + 0.28, -0.3);
  const glow = flat(pulse(0.22, 0.26));
  glow.position.set(steps[3].x, steps[3].top + 0.01, 0);
  const g = group(plinth(1.45, base), ...steps.map(s => s.m), ...tiles.flatMap(s => [s.slot, s.tile]), me, ghost, flag, glow);
  g.position.x = 0.05;
  const hops = [[1.2, 1.8], [2.6, 3.2], [3.5, 4.1]];
  const drops = [0.6, 2.0];
  const standY = k => steps[k].top + (k === 1 || k === 2 ? 0.06 : 0); // tiles add 0.06
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, reset = ease(seg(u, 7.0, 7.6));
      tiles.forEach(({ tile, i }, k) => {
        const d = drops[k], land = spring(seg(u, d, d + 0.55));
        tile.position.set(steps[i].x, steps[i].top + 0.03 + (1 - land) * 0.7 + reset * 0.3, 0);
        tile.scale.setScalar(S(seg(u, d, d + 0.15) * (1 - reset)));
      });
      // hop from step to step: forward is eased, height overshoots so the riser is cleared
      let x = steps[0].x, y = standY(0);
      for (let i = 0; i < 3; i++) {
        const f = seg(u, hops[i][0], hops[i][1]);
        if (f <= 0) break;
        const A = steps[i], B = steps[i + 1];
        const yA = standY(i), yB = standY(i + 1);
        x = A.x + (B.x - A.x) * ease(f);
        y = yA + (yB - yA) * outQ(f) + Math.sin(PI * f) * 0.35;
      }
      me.position.set(x, y, 0);
      me.scale.setScalar(S(easeBack(seg(u, 0, 0.5)) * (1 - reset)));
      mMe.color.lerpColors(C.white, C.blue, ease(seg(u, 4.1, 4.5)) * (1 - reset));
      mGhost.opacity = 0.5 * (1 - ease(seg(u, 3.4, 3.9))) + 0.5 * ease(seg(u, 7.2, 7.9));
      ghost.visible = mGhost.opacity > 0.01;
      flagPivot.scale.set(S(easeBack(seg(u, 4.1, 4.7)) * (1 - reset)), 1, 1);
      flagPivot.rotation.y = Math.sin(t * 2.2) * 0.25;
      firePulse(glow, seg(u, 4.1, 5.1), 2.2);
      g.rotation.set(0.28, -0.45 + Math.sin(t * 0.35) * 0.15, 0);
    },
  };
}

// assistant: inside one chat window, a plain-words question gets an AI-drafted action card, and the person beside it approves with one tap
function chat() {
  const P = 9, OFF = 5.2;
  const mWhite = gloss(WHITE), mNavy = gloss(NAVY), mSky = gloss(SKY), mBlue = gloss(BLUE);
  // the window: glass panel with a navy header; the AI lives in the header
  const win = group(rbox(1.7, 2.1, 0.06, glass(SKY, { opacity: 0.5 }), 0.12));
  const header = rbox(1.7, 0.26, 0.07, mNavy, 0.12);
  header.position.set(0, 0.92, 0.01);
  const hl = rbox(0.5, 0.05, 0.02, mSky, 0.025);
  hl.position.set(-0.15, 0.92, 0.055);
  const ai = new THREE.Mesh(geo('octa', () => new THREE.OctahedronGeometry(0.1, 0)), gloss(BLUE, { emissive: BLUE, emissiveIntensity: 0.3 }));
  ai.position.set(-0.62, 0.92, 0.12);
  win.add(header, hl, ai);

  // question bubble, right aligned
  const q = group(rbox(1.05, 0.36, 0.06, mWhite, 0.14));
  const q1 = rbox(0.7, 0.05, 0.02, mNavy, 0.025), q2 = rbox(0.45, 0.05, 0.02, mSky, 0.025);
  q1.position.set(-0.05, 0.06, 0.04);
  q2.position.set(-0.175, -0.06, 0.04);
  q.add(q1, q2);
  q.position.set(0.22, 0.52, 0.06);

  // typing bubble, left aligned
  const typing = group(rbox(0.46, 0.24, 0.06, mWhite, 0.12));
  const dots = [0, 1, 2].map(j => {
    const d = sphere(0.04, mNavy);
    d.position.set(-0.11 + j * 0.11, 0, 0.05);
    typing.add(d);
    return d;
  });
  typing.position.set(-0.42, 0.08, 0.06);

  // the drafted action: lines, an Approve pill, and a check badge once approved
  const draft = group(rbox(1.3, 0.86, 0.06, mWhite, 0.08));
  const lens = [0.85, 0.7, 0.5];
  const lines = lens.map((_, j) => {
    const l = rbox(1, 0.06, 0.02, j ? mSky : mNavy, 0.03);
    l.position.set(-0.52, 0.27 - j * 0.15, 0.04);
    draft.add(l);
    return l;
  });
  const button = group(rbox(0.5, 0.18, 0.08, mBlue, 0.09), check(mWhite));
  button.children[1].scale.setScalar(0.5);
  button.children[1].position.z = 0.05;
  button.position.set(0.27, -0.26, 0.05);
  const tap = pulse(0.24, 0.27);
  tap.position.set(0.27, -0.26, 0.1);
  const badge = group(face(0.14, 0.05, mBlue), check(mWhite));
  badge.children[1].scale.setScalar(0.7);
  badge.children[1].position.z = 0.03;
  badge.position.set(0.62, 0.41, 0.08);
  draft.add(button, tap, badge);
  draft.position.set(-0.12, -0.38, 0.06);
  win.add(q, typing, draft);
  win.position.set(-0.15, 0.05, 0);

  // the person who approves, standing beside the window
  const person = avatar(mNavy, 1.4);
  person.position.set(1.15, -1.02, 0.25);
  const shadow = new THREE.Mesh(geo('chatShadow', () => new THREE.CircleGeometry(1, 48)), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.08, depthWrite: false }));
  flat(shadow).position.set(0.15, -1.12, 0);
  shadow.scale.set(1.5, 0.6, 1);

  const g = group(shadow, win, person);
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P, out = 1 - ease(seg(u, 8.0, 8.7));
      q.scale.setScalar(S(easeBack(seg(u, 0, 0.6)) * out));
      const typ = easeBack(seg(u, 0.8, 1.2)) * (1 - ease(seg(u, 2.2, 2.5)));
      typing.scale.setScalar(S(typ));
      dots.forEach((d, j) => (d.position.y = Math.max(0, Math.sin(u * 7 - j * 0.8)) * 0.05));
      draft.scale.setScalar(S(easeBack(seg(u, 2.4, 2.9)) * out));
      lines.forEach((l, j) => {
        const w = S(lens[j] * 1.2 * ease(seg(u, 2.8 + j * 0.3, 3.3 + j * 0.3)));
        l.scale.x = w;
        l.position.x = -0.52 + w / 2;
      });
      const press = Math.sin(PI * seg(u, 4.8, 5.2));
      button.scale.setScalar(S(easeBack(seg(u, 3.8, 4.3)) * (1 - 0.08 * press)));
      button.position.z = 0.05 - 0.03 * press;
      person.rotation.z = 0.16 * press;
      firePulse(tap, seg(u, 5.0, 6.0), 1.6);
      badge.scale.setScalar(S(easeBack(seg(u, 5.1, 5.6))));
      badge.rotation.y = (1 - ease(seg(u, 5.1, 5.6))) * 1.4;
      ai.rotation.set(0.4, t * 0.6, 0);
      ai.scale.setScalar(1 + 0.25 * Math.sin(PI * clamp01(typ)) + 0.05 * Math.sin(t * 2));
      win.position.y = 0.05 + Math.sin(t * 1.1) * 0.03;
      g.rotation.set(0.04, -0.2 + Math.sin(t * 0.4) * 0.1, 0);
    },
  };
}

// products overview: six modules feed one employee record; each tile lights in turn and sends data down its spoke, then all six glow together
function modules() {
  const P = 10.5, OFF = 8.6;
  const mPuck = gloss(NAVY), mTop = gloss(WHITE), mIcon = gloss(SKY), mBead = metal(BLUE), mFace = gloss(NAVY), mLine = gloss(SKY);
  // the record: a puck with an upright glass card (person + three lines)
  const puck = disc(0.5, 0.52, 0.18, mPuck);
  const top = disc(0.46, 0.46, 0.04, mTop);
  top.position.y = 0.1;
  const card = group(rbox(0.62, 0.8, 0.04, glass(SKY), 0.06));
  const who = avatar(mFace, 0.5);
  who.position.set(0, 0.02, 0.03);
  card.add(who);
  [0.6, 0.45, 0.3].forEach((w, j) => {
    const l = rbox(w * 0.7, 0.045, 0.02, mLine, 0.02);
    l.position.set(0, -0.12 - j * 0.08, 0.03);
    card.add(l);
  });
  card.position.y = 0.4;
  const stand = group(card);
  stand.position.y = 0.12;
  stand.rotation.x = -0.42; // keep the card facing the viewer
  const hubPulse = flat(pulse(0.5, 0.55));
  hubPulse.position.y = 0.13;

  // six module tiles, each with its own small icon, wired to the record
  const icons = [
    () => sphere(0.07, mIcon),
    () => disc(0.075, 0.075, 0.07, mIcon, 32),
    () => rbox(0.13, 0.08, 0.13, mIcon, 0.02),
    () => flat(ring(0.06, 0.022, mIcon)),
    () => new THREE.Mesh(geo('octaS', () => new THREE.OctahedronGeometry(0.085, 0)), mIcon),
    () => new THREE.Mesh(geo('cone', () => new THREE.ConeGeometry(0.075, 0.13, 32)), mIcon),
  ];
  const ringG = group();
  const mods = icons.map((icon, i) => {
    const a = (i / 6) * TAU + PI / 6, dx = Math.cos(a), dz = Math.sin(a);
    const tile = group(rbox(0.5, 0.14, 0.5, gloss(WHITE), 0.07));
    const ic = icon();
    ic.position.y = 0.14;
    tile.add(ic);
    tile.position.set(dx * 1.3, 0, dz * 1.3);
    tile.rotation.y = -a;
    const spoke = link(V(dx * 0.52, 0, dz * 0.52), V(dx * 1.04, 0, dz * 1.04), NAVY, 0.014);
    ringG.add(tile, spoke);
    return { tile, spoke, dx, dz };
  });
  const bead = sphere(0.045, mBead);
  ringG.add(bead);
  const shadow = new THREE.Mesh(geo('shadow', () => new THREE.CircleGeometry(1.75, 64)), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.07, depthWrite: false }));
  flat(shadow).position.y = -0.2;
  const g = group(shadow, puck, top, stand, hubPulse, ringG);
  g.rotation.x = 0.42;
  g.position.y = -0.1;
  return {
    object: g,
    tick(t) {
      const u = (t + OFF) % P;
      ringG.rotation.y = Math.sin(t * 0.25) * 0.3;
      const all = ease(seg(u, 9.0, 9.4)) * (1 - ease(seg(u, 10.0, 10.5)));
      const cur = Math.min(5, Math.floor(u / 1.5));
      mods.forEach(({ tile, spoke }, i) => {
        const w0 = i * 1.5;
        const on = Math.max(ease(seg(u, w0, w0 + 0.35)) * (1 - ease(seg(u, w0 + 1.1, w0 + 1.5))), all * 0.85);
        tile.children[0].material.color.lerpColors(C.white, C.blue, on);
        spoke.material.color.lerpColors(C.navy, C.blue, on);
        tile.position.y = 0.05 * on;
        tile.scale.setScalar(1 + 0.08 * Math.sin(PI * seg(u, w0, w0 + 0.5)));
      });
      // a data bead runs from the active tile into the record
      const f = u < 9 ? ease(seg(u, cur * 1.5 + 0.3, cur * 1.5 + 1.0)) : 0;
      const m = mods[cur], r = 1.04 - 0.52 * f;
      bead.visible = f > 0 && f < 1;
      bead.position.set(m.dx * r, 0, m.dz * r);
      firePulse(hubPulse, u < 9 ? seg(u, cur * 1.5 + 0.95, cur * 1.5 + 1.5) : seg(u, 9.1, 10.3), u < 9 ? 1.2 : 2.4);
      mFace.color.lerpColors(C.navy, C.blue, all);
      stand.position.y = 0.12 + Math.sin(t * 1.2) * 0.02;
    },
  };
}

export { funnel, scorecard, clock, stars, stairs, chat, modules };
