// Customers, careers and contact.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

// stories overview: a trophy with stars circling it
function trophy() {
  const metal = { metalness: 0.35, roughness: 0.18 };
  const prof = [[0.08, 0], [0.13, 0.06], [0.13, 0.22], [0.42, 0.42], [0.6, 0.9], [0.64, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), gloss(SKY, { ...metal, side: THREE.DoubleSide }));
  cup.position.y = -0.05;
  const handles = [-1, 1].map(s => {
    const h = torus(0.24, 0.05, BLUE, Math.PI);
    h.rotation.z = (s * Math.PI) / 2;
    h.position.set(s * 0.55, 0.55, 0);
    return h;
  });
  const stem = cyl(0.09, 0.14, 0.4, BLUE);
  stem.position.y = -0.25;
  const base = box(0.9, 0.22, 0.6, NAVY, 0.06);
  base.position.y = -0.55;
  const plate = box(0.5, 0.1, 0.02, WHITE, 0.02);
  plate.position.set(0, -0.55, 0.31);
  const cupG = group(cup, ...handles, stem, base, plate);
  const stars = [...Array(4)].map((_, i) => extrude(starShape(0.15, 0.065), 0.05, i % 2 ? BLUE : WHITE, 0.02));
  const g = group(cupG, ...stars);
  g.rotation.x = 0.15;
  return {
    object: g,
    tick(t) {
      cupG.rotation.y = t * 0.45;
      stars.forEach((s, i) => {
        const a = t * 0.7 + (i * Math.PI) / 2;
        s.position.set(Math.cos(a) * 1.35, 0.35 + Math.sin(a * 2) * 0.35, Math.sin(a) * 0.7);
        s.rotation.set(0, 0, t * 2 + i);
      });
    },
  };
}

// logistics story: a delivery truck on a moving road
function truck() {
  const body = group();
  const box1 = box(1.5, 0.82, 0.8, WHITE, 0.06);
  box1.position.set(-0.35, 0.58, 0);
  const stripe = box(1.52, 0.1, 0.82, BLUE, 0.03);
  stripe.position.set(-0.35, 0.45, 0);
  const cab = box(0.62, 0.64, 0.78, BLUE, 0.1);
  cab.position.set(0.76, 0.49, 0);
  const glass = box(0.05, 0.24, 0.62, NAVY, 0.02);
  glass.position.set(1.07, 0.62, 0);
  const chassis = box(2.25, 0.12, 0.62, NAVY, 0.04);
  chassis.position.y = 0.14;
  body.add(box1, stripe, cab, glass, chassis);
  const wheels = [[-0.75, 0.38], [-0.75, -0.38], [0.72, 0.38], [0.72, -0.38]].map(([x, z]) => {
    const w = group(cyl(0.2, 0.2, 0.16, NAVY), cyl(0.09, 0.09, 0.17, SKY));
    const spoke = box(0.3, 0.03, 0.06, WHITE, 0.01);
    spoke.position.y = 0;
    w.add(spoke);
    w.position.set(x, 0, z);
    return w;
  });
  const road = box(4.2, 0.04, 1.3, SKY, 0.02);
  road.position.y = -0.22;
  const dashes = [...Array(7)].map(() => box(0.36, 0.02, 0.07, WHITE, 0.01));
  const g = group(road, ...dashes, body, ...wheels);
  g.rotation.set(0.35, -0.55, 0);
  return {
    object: g,
    tick(t) {
      body.position.y = Math.abs(Math.sin(t * 9)) * 0.02;
      wheels.forEach(w => w.rotation.set(Math.PI / 2, -t * 7, 0));
      dashes.forEach((d, i) => d.position.set(2 - (((t * 1.4 + i * 0.6) % 4.2)), -0.19, 0));
    },
  };
}

// hospitality story: a front-desk bell, tapped, ringing out
function bell() {
  const base = cyl(1.0, 1.1, 0.18, NAVY);
  base.position.y = -0.55;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), gloss(WHITE, { metalness: 0.45, roughness: 0.14 }));
  dome.position.y = -0.46;
  const stem = cyl(0.05, 0.05, 0.25, NAVY, 12);
  const knob = ball(0.12, BLUE);
  const btn = group(stem, knob);
  stem.position.y = 0.0;
  knob.position.y = 0.14;
  const rings = [0, 1].map(() => {
    const r = pulseRing(0.98, 1.04);
    r.rotation.x = -Math.PI / 2;
    r.position.y = -0.2;
    return r;
  });
  const g = group(base, dome, btn, ...rings);
  g.rotation.x = 0.35;
  return {
    object: g,
    tick(t) {
      const p = (t % 2.4) / 2.4;
      const press = p < 0.06 ? ease(p / 0.06) : p < 0.16 ? 1 - ease((p - 0.06) / 0.1) : 0;
      btn.position.y = 0.5 - press * 0.12;
      dome.scale.set(1 + press * 0.02, 1 - press * 0.03, 1 + press * 0.02);
      rings.forEach((r, i) => {
        const q = clamp01((p - 0.08 - i * 0.12) / 0.6);
        r.scale.setScalar(1 + q * 0.8);
        r.material.opacity = q > 0 ? (1 - q) * 0.7 : 0;
      });
      g.rotation.y = Math.sin(t * 0.5) * 0.3;
    },
  };
}

// careers: a team badge on a lanyard, swinging, with sparks of "you're hired"
function badge() {
  const card = lineCard(1.2, 1.5, WHITE, [[-0.12, 0.7], [-0.24, 0.9, SKY], [-0.34, 0.55, SKY]], NAVY);
  const head = box(1.2, 0.26, 0.08, BLUE, 0.04);
  head.position.y = 0.62;
  const face = ball(0.22, SKY);
  face.position.set(0, 0.22, 0.08);
  const body = ball(0.3, NAVY);
  body.scale.set(1, 0.5, 0.4);
  body.position.set(0, -0.02, 0.06);
  const clip = box(0.32, 0.14, 0.1, NAVY, 0.03);
  clip.position.y = 0.82;
  const cardG = group(card, head, face, body, clip);
  cardG.position.y = -1.15;
  const strap = [link(V(-0.32, 0, 0), V(0, -0.27, 0), BLUE, 0.03), link(V(0.32, 0, 0), V(0, -0.27, 0), BLUE, 0.03)];
  const pivot = group(cardG, ...strap);
  pivot.position.y = 1.1;
  const sparks = [...Array(3)].map(() => extrude(starShape(0.11, 0.045), 0.04, BLUE, 0.015));
  const g = group(pivot, ...sparks);
  return {
    object: g,
    tick(t) {
      pivot.rotation.z = Math.sin(t * 1.3) * 0.12;
      pivot.rotation.y = Math.sin(t * 0.6) * 0.45;
      sparks.forEach((s, i) => {
        const p = (t * 0.35 + i / 3) % 1;
        s.position.set((i - 1) * 0.9 + Math.sin(p * 6) * 0.1, -0.6 + p * 1.6, 0.5);
        s.scale.setScalar(Math.sin(p * Math.PI) + 0.01);
        s.rotation.z = t * 2 + i;
      });
    },
  };
}

// contact: an envelope opens, the letter rises and gets an "approved" stamp, a paper plane
// loops past trailing dots, and a notification badge pops when the reply lands
function mail() {
  const W = 1.9, H = 1.2;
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
  const check = extrude(poly([[-0.1, 0.01], [-0.04, -0.06], [0.11, 0.09], [0.07, 0.12], [-0.04, 0.01], [-0.07, 0.04]]), 0.02, BLUE, 0.008);
  const stamp = group(torus(0.17, 0.025, BLUE), check);
  stamp.position.set(0.52, -0.3, 0.04);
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

  // notification badge on the corner
  const badge = group(ball(0.15, NAVY), ball(0.055, WHITE));
  badge.children[1].position.z = 0.12;
  const ping = pulseRing(0.17, 0.21);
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
  const plane = group(planeBody);
  const trail = [...Array(9)].map((_, i) => {
    const d = ball(0.035 - i * 0.003, BLUE);
    d.material.transparent = true;
    d.material.opacity = 0.8 - i * 0.08;
    return d;
  });
  const sparks = [...Array(3)].map((_, i) => extrude(starShape(0.08, 0.035), 0.03, i === 1 ? BLUE : SKY, 0.01));

  const g = group(env, plane, ...trail, ...sparks);
  g.rotation.set(-0.1, 0, 0);
  g.scale.setScalar(1.15);
  const at = u => V(Math.cos(u) * 1.85, 0.75 + Math.sin(u * 2) * 0.28, Math.sin(u) * 0.9);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 7, 0.38, 0.4);
      // the flap swings over the top; past horizontal its hinge moves behind the body so the letter rises in front of it
      const a = Math.min(1, k / 0.5) * Math.PI;
      hinge.rotation.x = -a;
      hinge.position.z = 0.08 - 0.19 * clamp01((a - Math.PI / 2) / (Math.PI / 2));
      const rise = ease((k - 0.5) / 0.4);
      letter.position.set(0, -0.08 + rise * 0.86, 0);
      letter.rotation.z = Math.sin(rise * Math.PI) * 0.04;
      const s = ease((k - 0.9) / 0.1);
      stamp.scale.setScalar(s + Math.sin(s * Math.PI) * 0.3 + 0.001);
      const b = ease((k - 0.93) / 0.07);
      badge.scale.setScalar(b * (1 + Math.sin(t * 6) * 0.04 * b) + 0.001);
      const pq = (t % 1.4) / 1.4;
      ping.scale.setScalar(1 + pq * 1.2);
      ping.material.opacity = b * (1 - pq) * 0.6;
      env.position.y = Math.sin(t * 1.1) * 0.05;
      env.rotation.y = Math.sin(t * 0.45) * 0.28;

      const u = t * 0.75;
      plane.position.copy(at(u));
      plane.lookAt(g.localToWorld(at(u + 0.08)));
      plane.rotateZ(-Math.cos(u) * 0.5); // bank into the turn
      trail.forEach((d, i) => d.position.copy(at(u - 0.07 * (i + 1))));
      sparks.forEach((sp, i) => {
        const p = (t * 0.3 + i / 3) % 1;
        sp.position.set(-1.2 + i * 1.2, -0.7 + p * 1.9, 0.4 - i * 0.2);
        sp.scale.setScalar(Math.sin(p * Math.PI) + 0.001);
        sp.rotation.z = t * 1.5 + i;
      });
    },
  };
}

export { trophy, truck, bell, badge, mail };
