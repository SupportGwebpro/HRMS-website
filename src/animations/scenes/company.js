// Customers, careers and contact.
// Scene contract and shared helpers: ./kit.js
// Every story loop is phase-shifted so that t = 1.2 (the reduced-motion still) lands on its payoff frame.
import * as THREE from 'three';
import { BLUE, NAVY, SKY, WHITE, MID, gloss, glass, metal, box, ball, cyl, torus, group, extrude, poly, V, UP, link, clamp01, ease, easeBack, spring, pulseRing, starShape, plinth, chip, bob } from './kit.js';

// ---------- private helpers ----------
// looping 0..1 progress through a story of `period` seconds, shifted by `off` seconds
const phase = (t, period, off) => ((((t + off) % period) + period) % period) / period;
// 0..1 progress of p across [a, b]
const seg = (p, a, b) => clamp01((p - a) / (b - a));
// overshooting pop that is exactly hidden at 0 (a tiny scale keeps matrices invertible)
const pop = x => (x > 0 ? easeBack(x) : 0);
const vis = s => Math.max(0.001, s);
const checkShape = () => poly([[-0.1, 0.01], [-0.04, -0.06], [0.11, 0.09], [0.07, 0.12], [-0.04, 0.01], [-0.07, 0.04]]);
// a round status badge with a white check mark
const checkBadge = (r, c = BLUE) => {
  const disc = ball(r, c);
  disc.scale.z = 0.45;
  const ck = extrude(checkShape(), 0.02, WHITE, 0.006);
  ck.scale.setScalar(r / 0.13);
  ck.position.z = r * 0.48;
  return group(disc, ck);
};
// a person: head + rounded shoulders
const person = (r, head = NAVY, body = NAVY) => {
  const h = ball(r, head);
  h.position.y = r * 0.6;
  const b = ball(r * 1.6, body);
  b.scale.set(1, 0.6, 0.35);
  b.position.y = -r;
  return group(h, b);
};
const flat = m => ((m.rotation.x = -Math.PI / 2), m);
const cSky = new THREE.Color(SKY), cBlue = new THREE.Color(BLUE), cNavy = new THREE.Color(NAVY);

// customers: result bars climb one after another, then a star rises out of the trophy and a "goal hit" chip pops
function trophy() {
  const TOP = -1.05, P = 8;
  const stage = plinth(1.45, TOP);

  // trophy on a stepped pedestal
  const ped = box(0.74, 0.16, 0.74, NAVY, 0.05);
  ped.position.y = TOP + 0.08;
  const trim = box(0.56, 0.025, 0.56, BLUE, 0.01);
  trim.position.y = TOP + 0.165;
  const ped2 = box(0.52, 0.14, 0.52, NAVY, 0.05);
  ped2.position.y = TOP + 0.23;
  const plate = new THREE.Mesh(box(0.3, 0.07, 0.02, WHITE, 0.015).geometry, metal(WHITE));
  plate.position.set(0, TOP + 0.08, 0.375);
  const C0 = TOP + 0.3;
  const prof = [[0, 0], [0.17, 0], [0.17, 0.035], [0.06, 0.07], [0.05, 0.26], [0.09, 0.31], [0.28, 0.42], [0.37, 0.62], [0.4, 0.78]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), metal(WHITE, { side: THREE.DoubleSide }));
  const lip = torus(0.4, 0.022, BLUE);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.78;
  const handles = [-1, 1].map(s => {
    const h = torus(0.13, 0.03, BLUE, Math.PI);
    h.rotation.z = -s * Math.PI / 2;
    h.position.set(s * 0.32, 0.58, 0);
    return h;
  });
  const cupG = group(cup, lip, ...handles);
  cupG.position.y = C0;
  const star = extrude(starShape(0.17, 0.075), 0.06, BLUE, 0.02);
  const ring = flat(pulseRing(0.42, 0.45));
  ring.position.y = TOP + 0.006;
  const trophyG = group(ped, trim, ped2, plate, cupG, star, ring);
  trophyG.position.set(0.32, 0, 0.12);

  // results chart: a frosted card with three bars
  const card = new THREE.Mesh(box(0.92, 1.15, 0.03, SKY, 0.04).geometry, glass(SKY));
  card.position.set(-0.74, TOP + 0.6, -0.55);
  const grid = [0.35, 0.65, 0.95].map(y => {
    const l = box(0.78, 0.012, 0.01, WHITE, 0.005);
    l.position.set(-0.74, TOP + y, -0.53);
    return l;
  });
  const bars = [[-1.02, 0.4, SKY], [-0.74, 0.62, SKY], [-0.46, 0.88, BLUE]].map(([x, h, c]) => {
    const b = box(0.2, 1, 0.2, c, 0.05);
    b.position.set(x, TOP, -0.35);
    b.userData.h = h;
    return b;
  });

  // goal chip, upper right
  const goal = group(chip(0.74, BLUE));
  const ok = checkBadge(0.085);
  ok.position.set(0.43, 0, 0.03);
  goal.add(ok);
  goal.position.set(1.0, 0.62, 0.3);

  const g = group(stage, trophyG, card, ...grid, ...bars, goal);
  g.rotation.x = 0.22;
  g.position.y = 0.18;
  return {
    object: g,
    tick(t) {
      const p = phase(t, P, 4.08);
      const r = ease(seg(p, 0.84, 0.97));
      bars.forEach((b, i) => {
        const s = Math.max(0.03, pop(seg(p, 0.03 + i * 0.09, 0.17 + i * 0.09)) * (1 - r)) * b.userData.h;
        b.scale.y = s;
        b.position.y = TOP + s / 2;
      });
      const q = seg(p, 0.36, 0.52);
      const idle = ease(seg(p, 0.5, 0.62)) * (1 - r);
      star.position.y = C0 + 0.6 + ease(q) * (1 - r) * 0.52 + Math.sin(t * 1.6) * 0.025 * idle;
      star.scale.setScalar(vis(pop(q) * (1 - r)));
      star.rotation.y = (1 - ease(q)) * Math.PI * 3 + Math.sin(t * 0.9) * 0.3 * idle;
      const k = seg(p, 0.5, 0.7);
      ring.scale.setScalar(1 + ease(k) * 1.3);
      ring.material.opacity = k > 0 && k < 1 ? (1 - k) * 0.55 : 0;
      goal.scale.setScalar(vis(pop(seg(p, 0.54, 0.63)) * (1 - r)));
      bob(goal, t, 0.03, 1.3);
      cupG.rotation.y = Math.sin(t * 0.6) * 0.35;
      g.rotation.y = -0.15 + Math.sin(t * 0.35) * 0.12;
    },
  };
}

// logistics: a van pulls up at the depot, the geofence clocks the driver in, then it heads out on its route
function truck() {
  const TOP = -1.05, R = 1.04, WR = 0.075, VS = 1.4, P = 7;
  const stage = plinth(1.45, TOP);

  // ring road with a dashed centre line
  const road = torus(R, 0.25, NAVY);
  road.rotation.x = Math.PI / 2;
  road.scale.z = 0.055;
  road.position.y = TOP + 0.004;
  const dashes = [...Array(14)].map((_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.11;
    const d = box(0.12, 0.01, 0.03, WHITE, 0.005);
    d.position.set(R * Math.sin(a), TOP + 0.02, R * Math.cos(a));
    d.rotation.y = a;
    return d;
  });

  // depot in the middle: hall, roof band, loading dock with a roller door, windows, roof unit, map pin, geofence
  const hall = box(1.0, 0.52, 0.62, WHITE, 0.05);
  hall.position.y = TOP + 0.26;
  const band = box(1.02, 0.03, 0.64, BLUE, 0.012);
  band.position.y = TOP + 0.52;
  const roof = box(1.1, 0.07, 0.72, NAVY, 0.035);
  roof.position.y = TOP + 0.565;
  const unit = new THREE.Mesh(box(0.2, 0.09, 0.16, WHITE, 0.025).geometry, metal(WHITE));
  unit.position.set(0.3, TOP + 0.645, -0.12);
  const dock = box(0.62, 0.1, 0.16, NAVY, 0.025);
  dock.position.set(0, TOP + 0.05, 0.38);
  const bumpMat = metal(WHITE);
  const bumpers = [-1, 1].map(s => {
    const b = new THREE.Mesh(box(0.06, 0.06, 0.03, WHITE, 0.012).geometry, bumpMat);
    b.position.set(s * 0.24, TOP + 0.06, 0.465);
    return b;
  });
  const bay = box(0.42, 0.34, 0.02, NAVY, 0.012);
  bay.position.set(0, TOP + 0.27, 0.312);
  const door = box(0.4, 0.32, 0.02, SKY, 0.012);
  door.position.z = 0.322;
  const wins = [-1, 1].map(s => {
    const w = box(0.16, 0.09, 0.02, SKY, 0.012);
    w.position.set(s * 0.36, TOP + 0.36, 0.312);
    return w;
  });
  const pinTip = cyl(0.075, 0.004, 0.16, BLUE, 32);
  pinTip.position.y = -0.1;
  const pinDot = ball(0.04, WHITE);
  pinDot.position.z = 0.085;
  const pin = group(ball(0.1, BLUE), pinTip, pinDot);
  pin.position.y = TOP + 0.95;
  const fence = flat(pulseRing(0.6, 0.625));
  fence.position.y = TOP + 0.006;

  // the van (scaled by VS): local +x is forward, wheels sit on y = 0
  const cargo = box(0.44, 0.3, 0.3, WHITE, 0.04);
  cargo.position.set(-0.1, 0.27, 0);
  const stripe = box(0.45, 0.045, 0.305, BLUE, 0.015);
  stripe.position.set(-0.1, 0.2, 0);
  const logo = cyl(0.055, 0.055, 0.304, BLUE, 32);
  logo.rotation.x = Math.PI / 2;
  logo.position.set(-0.12, 0.31, 0);
  const cab = box(0.22, 0.24, 0.29, BLUE, 0.06);
  cab.position.set(0.24, 0.24, 0);
  const shield = box(0.02, 0.1, 0.24, NAVY, 0.008);
  shield.position.set(0.35, 0.29, 0);
  const sideWin = box(0.1, 0.08, 0.295, NAVY, 0.01);
  sideWin.position.set(0.25, 0.3, 0);
  const lights = [-1, 1].map(s => {
    const l = ball(0.022, WHITE);
    l.position.set(0.352, 0.17, s * 0.1);
    return l;
  });
  const chassis = box(0.72, 0.06, 0.26, NAVY, 0.025);
  chassis.position.set(0.03, 0.105, 0);
  const bodyG = group(cargo, stripe, logo, cab, shield, sideWin, ...lights, chassis);
  const hubMat = metal(WHITE);
  const wheels = [[-0.2, 0.14], [-0.2, -0.14], [0.22, 0.14], [0.22, -0.14]].map(([x, z]) => {
    const tyre = cyl(WR, WR, 0.05, NAVY, 28);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.054, 20), hubMat);
    tyre.rotation.x = hub.rotation.x = Math.PI / 2;
    const spoke = box(0.11, 0.016, 0.056, WHITE, 0.006);
    const w = group(tyre, hub, spoke);
    w.position.set(x, WR, z);
    return w;
  });
  const van = group(bodyG, ...wheels);
  van.scale.setScalar(VS);

  // clock-in chip that pops over the van while it is parked
  const clock = group(chip(0.7, BLUE));
  const ok = checkBadge(0.1);
  ok.position.set(0.42, 0, 0.04);
  clock.add(ok);
  clock.position.set(0.1, TOP + 0.9, R);

  const g = group(stage, road, ...dashes, hall, band, roof, unit, dock, ...bumpers, bay, door, ...wins, pin, fence, van, clock);
  g.rotation.x = 0.36;
  g.scale.setScalar(1.1);
  g.position.y = 0.3;
  return {
    object: g,
    tick(t) {
      const u = t + P - 0.22, n = Math.floor(u / P), p = (u % P) / P;
      // parked at the front dock for the first quarter, then one eased lap
      const go = seg(p, 0.24, 1);
      const th = 2 * Math.PI * (n + ease(go));
      van.position.set(R * Math.sin(th), TOP + 0.017, R * Math.cos(th));
      van.rotation.y = th;
      wheels.forEach(w => (w.rotation.z = (-th * R) / (WR * VS)));
      const speed = Math.sin(Math.PI * go);
      bodyG.position.y = Math.sin(t * 13) * 0.004 * speed;
      // nose dips as it brakes, lifts a touch as it pulls away
      bodyG.rotation.z = p < 0.24 ? -0.03 * Math.exp(-p * 35) * Math.sin(p * 70) : 0.02 * Math.sin(Math.PI * seg(p, 0.24, 0.34));

      const open = ease(seg(p, 0.02, 0.1)) * (1 - ease(seg(p, 0.19, 0.26)));
      door.scale.y = 1 - 0.75 * open;
      door.position.y = TOP + 0.43 - 0.16 * door.scale.y;
      const k = seg(p, 0.0, 0.2);
      fence.scale.setScalar(1 + ease(k) * 0.25);
      fence.material.opacity = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.6 : 0;
      const away = ease(seg(p, 0.2, 0.27));
      clock.scale.setScalar(vis(pop(seg(p, 0.03, 0.1)) * (1 - away)));
      clock.position.y = TOP + 0.9 + away * 0.1;
      pin.scale.setScalar(1 + 0.15 * Math.sin(Math.PI * seg(p, 0.02, 0.1)));
      bob(pin, t, 0.03, 1.4);
      g.rotation.y = Math.sin(t * 0.3) * 0.2;
    },
  };
}

// hospitality: the front-desk bell is rung three times and each ring fills the next shift on the roster
function bell() {
  const TOP = -1.05, P = 7.5, DINGS = [0.06, 0.22, 0.38];
  const stage = plinth(1.45, TOP);

  // service bell, front left
  const base = cyl(0.5, 0.54, 0.12, NAVY, 64);
  base.position.y = TOP + 0.06;
  const trim = torus(0.5, 0.012, BLUE);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = TOP + 0.12;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.43, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), metal(WHITE));
  dome.position.y = TOP + 0.12;
  const collar = cyl(0.045, 0.06, 0.04, NAVY, 24);
  collar.position.y = TOP + 0.56;
  const knob = ball(0.065, BLUE);
  knob.scale.y = 0.75;
  knob.position.y = 0.07;
  const btn = group(cyl(0.02, 0.02, 0.12, NAVY, 12), knob);
  const rings = DINGS.map(() => {
    const r = flat(pulseRing(0.44, 0.47));
    r.position.y = TOP + 0.13;
    return r;
  });
  const bellG = group(base, trim, dome, collar, btn, ...rings);
  bellG.position.set(-0.42, 0, 0.32);

  // shift roster: a frosted panel on a foot, three rows of person + shift bar + check
  const PH = 1.3;
  const panel = new THREE.Mesh(box(1.12, PH, 0.04, SKY, 0.06).geometry, glass(SKY));
  const header = box(0.92, 0.1, 0.03, NAVY, 0.03);
  header.position.set(0, PH / 2 - 0.15, 0.03);
  const roster = group(panel, header);
  const rows = [0, 1, 2].map(i => {
    const y = 0.22 - i * 0.3;
    const who = person(0.06, SKY, SKY);
    who.position.set(-0.38, y, 0.04);
    const track = box(0.56, 0.07, 0.02, WHITE, 0.03);
    track.position.set(0.06, y, 0.03);
    const fill = box(0.56, 0.072, 0.03, BLUE, 0.035);
    fill.position.set(0, y, 0.035);
    const ok = checkBadge(0.065);
    ok.position.set(0.44, y, 0.05);
    roster.add(who, track, fill, ok);
    return { fill, ok, head: who.children[0].material, body: who.children[1].material };
  });
  roster.position.set(0.5, TOP + 0.06 + PH / 2, -0.38);
  roster.rotation.y = -0.22;
  const foot = box(0.62, 0.08, 0.28, NAVY, 0.03);
  foot.position.set(0.5, TOP + 0.04, -0.38);
  foot.rotation.y = -0.22;

  const g = group(stage, bellG, roster, foot);
  g.rotation.x = 0.3;
  g.position.y = 0.25;
  return {
    object: g,
    tick(t) {
      const p = phase(t, P, 4.05);
      const r = ease(seg(p, 0.84, 0.97));
      let press = 0;
      DINGS.forEach((d, i) => {
        press += p < d ? 0 : p < d + 0.02 ? ease(seg(p, d, d + 0.02)) : 1 - spring(seg(p, d + 0.02, d + 0.11));
        const q = seg(p, d + 0.01, d + 0.3);
        rings[i].scale.setScalar(1 + ease(q));
        rings[i].material.opacity = q > 0 && q < 1 ? (1 - q) * 0.6 : 0;
        const row = rows[i];
        const f = Math.max(0.02, ease(seg(p, d + 0.04, d + 0.15)) * (1 - r));
        row.fill.scale.x = f;
        row.fill.position.x = -0.22 + 0.28 * f;
        row.fill.visible = f > 0.03;
        row.ok.scale.setScalar(vis(pop(seg(p, d + 0.13, d + 0.2)) * (1 - r)));
        const k = seg(p, d + 0.03, d + 0.1) * (1 - r);
        row.head.color.lerpColors(cSky, cBlue, k);
        row.body.color.lerpColors(cSky, cNavy, k);
      });
      btn.position.y = TOP + 0.62 - press * 0.05;
      dome.scale.set(1 + press * 0.015, 1 - press * 0.03, 1 + press * 0.015);
      g.rotation.y = 0.12 + Math.sin(t * 0.35) * 0.16;
    },
  };
}

// careers: an open-role card flies into the empty photo slot of a team badge, the new hire appears and gets a check
function badge() {
  const P = 7, CX = -0.45;
  const SLOT = [V(0.55, 1.0, 0.22), V(0.63, 0.62, 0.08), V(0.71, 0.24, -0.06)];

  // wall hook: frosted plate with a satin rail
  const plateM = new THREE.Mesh(box(0.9, 0.24, 0.03, SKY, 0.05).geometry, glass(SKY));
  plateM.position.set(CX, 1.45, -0.09);
  const satin = metal(WHITE);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 24), satin);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(CX, 1.45, -0.02);
  const caps = [-1, 1].map(s => {
    const c = ball(0.045, BLUE);
    c.position.set(CX + s * 0.31, 1.45, -0.02);
    return c;
  });

  // the badge: thick card, blue header with a logo, framed photo slot, name lines and a role tag
  const card = box(1.0, 1.25, 0.1, WHITE, 0.07);
  const head = box(1.0, 0.26, 0.105, BLUE, 0.06);
  head.position.y = 0.495;
  const mark = ball(0.04, WHITE);
  mark.scale.z = 0.4;
  mark.position.set(-0.36, 0.48, 0.055);
  const brand = box(0.3, 0.045, 0.02, WHITE, 0.02);
  brand.position.set(-0.12, 0.48, 0.055);
  const slot = box(0.2, 0.04, 0.11, NAVY, 0.02);
  slot.position.y = 0.56;
  const frame = torus(0.27, 0.018, BLUE);
  frame.position.set(0, 0.1, 0.055);
  const disc = cyl(0.26, 0.26, 0.02, SKY, 48);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 0.1, 0.055);
  const plus = group(box(0.14, 0.035, 0.02, WHITE, 0.015), box(0.035, 0.14, 0.02, WHITE, 0.015));
  plus.position.set(0, 0.1, 0.07);
  const hire = person(0.1);
  hire.position.set(0, 0.08, 0.08);
  const done = checkBadge(0.09);
  done.position.set(0.22, 0.3, 0.1);
  const halo = pulseRing(0.28, 0.31);
  halo.position.set(0, 0.1, 0.07);
  const lines = [[-0.3, 0.56, 0.065, NAVY, 0], [-0.41, 0.72, 0.05, SKY, 0], [-0.52, 0.3, 0.08, BLUE, -0.21], [-0.52, 0.3, 0.05, SKY, 0.17]].map(([y, w, h, c, x]) => {
    const l = box(w, h, 0.02, c, h / 2);
    l.position.set(x, y, 0.055);
    return l;
  });
  const clip = new THREE.Mesh(box(0.22, 0.12, 0.07, WHITE, 0.025).geometry, satin);
  clip.position.y = 0.68;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 12, 40), satin);
  loop.position.y = 0.76;
  const cardG = group(card, head, mark, brand, slot, frame, disc, plus, hire, done, halo, ...lines, clip, loop);
  cardG.position.y = -1.21;
  const straps = [-1, 1].map(s => link(V(s * 0.2, 0, 0), V(s * 0.05, -0.45, 0), NAVY, 0.03));
  const pivot = group(cardG, ...straps);
  pivot.position.set(CX, 1.45, 0);

  // open roles: small job cards (icon tile + two lines) stacked in depth on the right
  const roles = [0, 1, 2].map(() => {
    const body = box(0.74, 0.32, 0.07, WHITE, 0.07);
    const tile = box(0.2, 0.2, 0.05, SKY, 0.05);
    tile.position.set(-0.23, 0, 0.035);
    const bag = box(0.1, 0.07, 0.03, WHITE, 0.015);
    bag.position.set(-0.23, -0.01, 0.06);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 20, Math.PI), gloss(WHITE));
    handle.position.set(-0.23, 0.025, 0.06);
    const l1 = box(0.34, 0.05, 0.02, NAVY, 0.025);
    l1.position.set(0.1, 0.05, 0.045);
    const l2 = box(0.24, 0.04, 0.02, SKY, 0.02);
    l2.position.set(0.05, -0.05, 0.045);
    const c = group(body, tile, bag, handle, l1, l2);
    c.rotation.y = -0.22;
    c.userData.tile = tile.material.color;
    return c;
  });

  const g = group(plateM, rail, ...caps, pivot, ...roles);
  g.scale.setScalar(1.35);
  g.position.y = -0.74;
  const ctrl = V(0.1, 1.1, 0.85);
  return {
    object: g,
    tick(t) {
      const u = t + 3.35, n = Math.floor(u / P), p = (u % P) / P;
      const r = ease(seg(p, 0.84, 0.96));
      const swingT = seg(p, 0.38, 1);
      pivot.rotation.z = Math.sin(t * 1.1) * 0.035 + (swingT > 0 ? 0.06 * Math.exp(-swingT * 14) * Math.sin(swingT * 30) : 0);
      pivot.rotation.y = Math.sin(t * 0.5) * 0.18;

      const shift = ease(seg(p, 0.4, 0.55));
      roles.forEach((c, i) => {
        const role = (((i - n) % 3) + 3) % 3;
        const tile = c.userData.tile;
        const drift = Math.sin(t * 1.2 + i * 2.1) * 0.02;
        c.rotation.z = 0;
        if (role) {
          c.position.lerpVectors(SLOT[role], SLOT[role - 1], shift).y += drift;
          c.scale.setScalar(1);
          tile.copy(cSky);
          return;
        }
        tile.lerpColors(cSky, cBlue, p < 0.8 ? seg(p, 0.04, 0.12) : 0);
        if (p < 0.14) {
          c.position.copy(SLOT[0]).y += drift;
          c.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * seg(p, 0.04, 0.14)));
        } else if (p < 0.38) {
          // quadratic arc in front of the badge into the photo slot
          const q = ease(seg(p, 0.14, 0.38)), a = (1 - q) * (1 - q), b = 2 * q * (1 - q), d = q * q;
          const to = g.worldToLocal(hire.getWorldPosition(new THREE.Vector3())).add(V(0, 0, 0.05));
          const A = SLOT[0];
          c.position.set(A.x * a + ctrl.x * b + to.x * d, A.y * a + ctrl.y * b + to.y * d, A.z * a + ctrl.z * b + to.z * d);
          c.scale.setScalar(1 - 0.88 * q);
          c.rotation.z = Math.sin(q * Math.PI) * 0.25;
        } else {
          // gone into the badge; slides back in at the back of the stack for the next loop
          c.position.copy(SLOT[2]).y += drift;
          c.scale.setScalar(vis(pop(seg(p, 0.86, 0.98))));
        }
      });

      plus.scale.setScalar(vis(1 - ease(seg(p, 0.33, 0.39)) * (1 - r)));
      hire.scale.setScalar(vis(spring(seg(p, 0.37, 0.52)) * (1 - r)));
      done.scale.setScalar(vis(pop(seg(p, 0.48, 0.56)) * (1 - r)));
      const k = seg(p, 0.4, 0.62);
      halo.scale.setScalar(1 + ease(k) * 0.8);
      halo.material.opacity = k > 0 && k < 1 ? (1 - k) * 0.6 : 0;
      g.rotation.y = Math.sin(t * 0.3) * 0.12;
    },
  };
}

// contact: the envelope opens, the letter rises and is stamped approved, a reply badge pings, and a paper
// plane loops the scene on an easy figure-of-eight
function mail() {
  const W = 1.9, H = 1.2, P = 7.5;
  // back panel with a tinted lining
  const back = box(W, H, 0.04, NAVY, 0.05);
  back.position.z = -0.06;
  const lining = box(W - 0.12, H - 0.12, 0.02, SKY, 0.03);
  lining.position.z = -0.035;

  // the letter: header band, logo dot, text lines, a signature and a stamp
  const letter = group(box(1.62, 1.08, 0.025, WHITE, 0.03));
  const band = box(1.62, 0.17, 0.03, BLUE, 0.03);
  band.position.y = 0.455;
  const logo = ball(0.05, WHITE);
  logo.position.set(-0.68, 0.455, 0.03);
  letter.add(band, logo);
  [[0.25, 0.85], [0.13, 1], [0.01, 0.92], [-0.11, 0.6]].forEach(([y, len]) => {
    const lw = 1.3 * len, l = box(lw, 0.05, 0.02, y > 0.2 ? NAVY : SKY, 0.02);
    l.position.set(-0.65 + lw / 2, y, 0.02);
    letter.add(l);
  });
  const sigCurve = new THREE.CatmullRomCurve3([V(-0.66, -0.36, 0.02), V(-0.55, -0.28, 0.02), V(-0.48, -0.4, 0.02), V(-0.38, -0.3, 0.02), V(-0.26, -0.38, 0.02), V(-0.14, -0.32, 0.02)]);
  letter.add(new THREE.Mesh(new THREE.TubeGeometry(sigCurve, 40, 0.012, 6, false), gloss(NAVY)));
  const check = extrude(checkShape(), 0.02, BLUE, 0.008);
  const stamp = group(torus(0.17, 0.025, BLUE), check);
  stamp.rotation.z = -0.25;
  letter.add(stamp);

  // front pocket: a V-cut panel with fold creases
  const pocket = extrude(poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2 - 0.06], [0, -0.06], [-W / 2, H / 2 - 0.06]]), 0.03, WHITE, 0.012);
  pocket.position.set(0, -0.03, 0.05);
  const creases = [
    link(V(-W / 2 + 0.06, -H / 2 + 0.06, 0.075), V(-0.12, -0.16, 0.075), SKY, 0.009),
    link(V(W / 2 - 0.06, -H / 2 + 0.06, 0.075), V(0.12, -0.16, 0.075), SKY, 0.009),
  ];

  // top flap with a wax seal near its tip (the flap mesh is centred)
  const flap = extrude(poly([[-W / 2, 0], [W / 2, 0], [0, -0.68]]), 0.025, BLUE, 0.012);
  flap.position.set(0, -0.34, 0.02);
  const seal = group(cyl(0.085, 0.085, 0.03, NAVY, 32), ball(0.05, MID));
  seal.children[0].rotation.x = Math.PI / 2;
  seal.children[1].scale.z = 0.4;
  seal.position.set(0, -0.24, 0.045);
  flap.add(seal);
  const hinge = group(flap);
  hinge.position.set(0, H / 2, 0.08);

  // reply badge on the corner
  const badge = checkBadge(0.15, NAVY);
  const ping = pulseRing(0.17, 0.205);
  const corner = group(badge, ping);
  corner.position.set(W / 2 - 0.05, H / 2 - 0.02, 0.14);

  const env = group(back, lining, letter, pocket, ...creases, hinge, corner);

  // paper plane: two wings at a dihedral plus a keel, nose along +z once wrapped
  const wing = s => {
    const m = extrude(poly([[0, 0.34], [0, -0.2], [s * 0.24, -0.2]]), 0.008, s < 0 ? BLUE : SKY, 0.004);
    m.position.set(s * 0.08, 0.06, 0);
    const p = group(m);
    p.rotation.y = s * 0.35;
    return p;
  };
  const keel = extrude(poly([[0, 0.3], [0, -0.2], [-0.09, -0.2]]), 0.008, NAVY, 0.004);
  keel.position.set(-0.03, 0.05, 0);
  const keelP = group(keel);
  keelP.rotation.y = Math.PI / 2;
  const planeBody = group(wing(-1), wing(1), keelP);
  planeBody.rotation.x = Math.PI / 2;
  planeBody.scale.setScalar(0.85);
  const plane = group(planeBody);
  const dotGeo = new THREE.SphereGeometry(1, 16, 12);
  const trail = [...Array(6)].map((_, i) => {
    const d = new THREE.Mesh(dotGeo, gloss(BLUE, { transparent: true, opacity: 0.75 - i * 0.11 }));
    d.scale.setScalar(0.03 - i * 0.004);
    return d;
  });

  const g = group(env, plane, ...trail);
  g.rotation.set(-0.1, 0, 0);
  g.scale.setScalar(1.05);
  const at = u => V(Math.cos(u) * 1.5, 0.62 + Math.sin(u * 2) * 0.22, Math.sin(u) * 0.8);
  const m4 = new THREE.Matrix4();
  return {
    object: g,
    tick(t) {
      const p = phase(t, P, 3.45);
      // flap opens, letter rises (only once the flap is behind), stamp lands, badge pings; then it all folds back
      const a = Math.PI * ease(seg(p, 0, 0.16)) * (1 - ease(seg(p, 0.9, 1)));
      hinge.rotation.x = -a;
      // past horizontal the hinge moves behind the body so the rising letter stays in front of the flap
      hinge.position.z = 0.08 - 0.19 * clamp01((a - Math.PI / 2) / (Math.PI / 2));
      const rise = easeBack(seg(p, 0.16, 0.36)) * (1 - ease(seg(p, 0.8, 0.9)));
      const thud = Math.sin(Math.PI * seg(p, 0.43, 0.48)) * 0.025;
      letter.position.set(0, -0.08 + rise * 0.86 - thud, 0);
      letter.rotation.z = Math.sin(clamp01(rise) * Math.PI) * 0.04;
      const fade = 1 - ease(seg(p, 0.8, 0.86));
      const sq = seg(p, 0.38, 0.44);
      stamp.position.set(0.52, -0.3, 0.04 + (1 - ease(sq)) * 0.5);
      stamp.scale.setScalar(vis(sq > 0 ? (1 + (1 - ease(sq)) * 0.6) * ease(sq * 4) * fade : 0));
      const b = pop(seg(p, 0.46, 0.53)) * fade;
      badge.scale.setScalar(vis(b * (1 + Math.sin(t * 5) * 0.03)));
      const pq = (t % 1.6) / 1.6;
      ping.scale.setScalar(1 + ease(pq) * 1.1);
      ping.material.opacity = clamp01(b) * (1 - pq) * 0.6;
      env.position.y = Math.sin(t * 1.1) * 0.05;
      env.rotation.y = Math.sin(t * 0.45) * 0.26;

      // speed eases along the loop instead of a constant crawl
      const u = t * 0.7 + Math.sin(t * 0.7) * 0.25;
      const pos = at(u);
      plane.position.copy(pos);
      m4.lookAt(at(u + 0.06), pos, UP);
      plane.quaternion.setFromRotationMatrix(m4);
      plane.rotateZ(-Math.cos(u) * 0.5); // bank into the turn
      trail.forEach((d, i) => d.position.copy(at(u - 0.075 * (i + 1))));
    },
  };
}

export { trophy, truck, bell, badge, mail };
