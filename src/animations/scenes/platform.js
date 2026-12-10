// Pricing, integrations, compare, partners, trust and compliance (globe).
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, NAVY, SKY, WHITE, gloss, glass, metal, box, ball, cyl, torus, group, extrude, poly, UP, V, clamp01, ease, easeBack, spring, pulseRing, plinth, chip } from './kit.js';

// ---------- private helpers ----------
const M = (geo, mat) => new THREE.Mesh(geo, mat);
// 0..1 progress of t through the window [a, b]
const seg = (t, a, b) => clamp01((t - a) / (b - a));
// a single smooth bump: 0 at the ends, 1 in the middle of 0..1
const hump = x => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
// local time inside a loop of `per` seconds, shifted by `offs`
const loop = (t, per, offs = 0) => (((t + offs) % per) + per) % per;
const cWhite = new THREE.Color(WHITE), cBlue = new THREE.Color(BLUE), cSky = new THREE.Color(SKY), cNavy = new THREE.Color(NAVY);
const CHECK = poly([[-0.45, 0], [-0.12, -0.33], [0.46, 0.25], [0.34, 0.37], [-0.12, -0.09], [-0.33, 0.12]]);
const checkMark = (s, c = WHITE) => {
  const m = extrude(CHECK, 0.08, c, 0.025);
  m.scale.setScalar(s);
  m.userData.s = s;
  return m;
};
// a person: capsule body and round head, feet at y = 0
const avatar = (body = NAVY, head = WHITE) => {
  const b = M(new THREE.CapsuleGeometry(0.11, 0.12, 6, 18), gloss(body));
  b.position.y = 0.17;
  b.scale.z = 0.8;
  const h = ball(0.095, head);
  h.position.y = 0.45;
  return group(b, h);
};
// a round white badge with a blue check, facing the camera
const badge = (r = 0.12) => {
  const d = cyl(r, r, 0.05, WHITE, 40);
  d.rotation.x = Math.PI / 2;
  const c = checkMark(r * 1.4, BLUE);
  c.position.z = 0.04;
  return group(d, c);
};
// keep a child facing the camera inside a parent tilted by (tiltX, turnY)
const face = (obj, tiltX, turnY, z = 0) => {
  obj.rotation.order = 'YXZ';
  obj.rotation.set(-tiltX, -turnY, z);
};

// The platform as three stacked layers that lift apart and light up their module tiles.
function stack() {
  const root = group(plinth(1.35));
  root.position.y = 0.6;
  const slabs = [NAVY, SKY, WHITE].map((c, i) => {
    const s = box(2.0, 0.16, 1.4, c, 0.08);
    if (i === 1) s.material = glass(SKY, { opacity: 0.6 });
    s.position.y = -0.95 + i * 0.2;
    root.add(s);
    return s;
  });
  const tileGeo = box(0.5, 0.08, 0.42, WHITE, 0.04).geometry;
  const tiles = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const m = M(tileGeo, gloss(WHITE));
      m.position.set((c - 1) * 0.6, 0.12, (r - 0.5) * 0.52);
      slabs[2].add(m);
      tiles.push(m);
    }
  return {
    object: root,
    tick(t) {
      const tl = loop(t, 8, 2);
      slabs.forEach((s, i) => {
        const k = ease(seg(tl, 0.4 + i * 0.15, 1.6 + i * 0.15)) * (1 - ease(seg(tl, 6.2 - i * 0.1, 7.4 - i * 0.1)));
        s.position.y = -0.95 + i * (0.2 + 0.3 * k);
      });
      tiles.forEach((m, j) => {
        const f = easeBack(seg(tl, 1.8 + j * 0.28, 2.3 + j * 0.28)) * (1 - ease(seg(tl, 5.8, 6.4)));
        m.position.y = 0.12 + 0.05 * f;
        m.material.color.copy(cWhite).lerp(cBlue, clamp01(f));
      });
      root.rotation.set(0.38, -0.5 + Math.sin(t * 0.3) * 0.25, 0);
    },
  };
}

// Pricing: a cursor picks modules on a board; each pick adds a block to the price column and lifts the total chip.
function picker() {
  const TILT = 0.38, TOP = -0.92, PER = 8, OFFS = 1.8;
  const root = group(plinth(1.5));
  root.position.y = 0.55;
  const board = box(1.8, 0.1, 1.3, WHITE, 0.06);
  board.position.set(-0.32, -0.97, 0.08);
  root.add(board);

  const tileGeo = box(0.46, 0.1, 0.46, WHITE, 0.07).geometry;
  const barGeo = box(0.22, 0.03, 0.07, NAVY, 0.015).geometry, barMat = gloss(NAVY);
  const tiles = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const plate = M(tileGeo, gloss(WHITE));
      const bar = M(barGeo, barMat);
      bar.position.y = 0.065;
      const ok = checkMark(0.24, WHITE);
      ok.rotation.x = -Math.PI / 2;
      ok.position.y = 0.075;
      ok.scale.setScalar(0.001);
      const g = group(plate, bar, ok);
      g.position.set(-0.32 + (c - 1) * 0.55, TOP + 0.05, 0.08 + (r - 0.5) * 0.55);
      root.add(g);
      tiles.push({ g, plate, bar, ok });
    }

  // cursor: tip of the arrow sits at the group origin
  const arrow = extrude(poly([[0, 0], [0, -0.42], [0.1, -0.32], [0.18, -0.5], [0.25, -0.47], [0.17, -0.3], [0.3, -0.3]]), 0.04, NAVY, 0.015);
  arrow.position.set(0.15, -0.25, 0);
  const cursor = group(arrow);
  cursor.scale.setScalar(0.75);
  root.add(cursor);

  // price column: blocks grow upward on a metal base in front of a frosted panel
  const tower = group();
  tower.position.set(1.0, -1.05, -0.2);
  const base = M(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 48), metal(WHITE));
  base.position.y = 0.03;
  const panel = M(box(0.72, 1.45, 0.04, SKY, 0.03).geometry, glass(SKY, { opacity: 0.35 }));
  panel.position.set(0, 0.76, -0.3);
  tower.add(base, panel);
  const blockGeo = box(0.36, 0.22, 0.36, BLUE, 0.05).geometry.translate(0, 0.11, 0), blockMat = gloss(BLUE);
  const blocks = [0, 1, 2, 3].map(i => {
    const b = M(blockGeo, blockMat);
    b.position.y = 0.06 + i * 0.25;
    b.scale.y = 0.001;
    tower.add(b);
    return b;
  });
  const total = chip(0.66, BLUE);
  tower.add(total);
  root.add(tower);

  const order = [1, 3, 5, 2], T0 = 0.8, DT = 0.95, HOVER = 0.18;
  const above = i => V(tiles[i].g.position.x, TOP + 0.1 + HOVER, tiles[i].g.position.z);
  const REST = V(0.45, -0.5, 0.75);
  const stops = [REST, ...order.map(above), REST];
  const arrive = [0, ...order.map((_, j) => T0 + j * DT), T0 + order.length * DT + 0.3];
  const picks = order.map((_, j) => T0 + j * DT);

  return {
    object: root,
    tick(t) {
      const tl = loop(t, PER, OFFS);
      const turn = -0.35 + Math.sin(t * 0.28) * 0.2;
      root.rotation.set(TILT, turn, 0);
      const reset = ease(seg(tl, 6.5, 7.4));

      // cursor glides stop to stop with a small arc, dips to tap each tile
      const p = cursor.position.copy(stops[0]);
      for (let s = 1; s < stops.length; s++) {
        const a = arrive[s] - 0.55, b = arrive[s] - 0.05;
        if (tl < a) break;
        const k = ease(seg(tl, a, b));
        p.lerpVectors(stops[s - 1], stops[s], k);
        p.y += 0.18 * hump(k);
        if (tl < b) break;
      }
      let dip = 0;
      picks.forEach(tj => (dip += hump(seg(tl, tj - 0.05, tj + 0.25))));
      p.y -= 0.14 * dip;
      face(cursor, TILT, turn, 0.25);

      let n = 0;
      tiles.forEach((tile, i) => {
        const j = order.indexOf(i);
        const f = j < 0 ? 0 : easeBack(seg(tl, picks[j] + 0.15, picks[j] + 0.6)) * (1 - reset);
        tile.g.position.y = TOP + 0.05 + 0.05 * f;
        tile.plate.material.color.copy(cWhite).lerp(cBlue, clamp01(f));
        tile.bar.scale.setScalar(Math.max(0.001, 1 - clamp01(f)));
        tile.ok.scale.setScalar(Math.max(0.001, tile.ok.userData.s * f));
      });
      blocks.forEach((b, j) => {
        const f = easeBack(seg(tl, picks[j] + 0.2, picks[j] + 0.65)) * (1 - reset);
        b.scale.y = Math.max(0.001, f);
        n += clamp01(f);
      });
      total.position.set(0, 0.06 + n * 0.25 + 0.3 + Math.sin(t * 1.3) * 0.02, 0.08);
      face(total, TILT, turn);
    },
  };
}

// a tool tile glyph for the integrations hub (no text, just a recognisable shape)
const toolGlyphs = [
  // job board: briefcase
  () => {
    const b = box(0.24, 0.16, 0.04, NAVY, 0.03);
    b.position.y = -0.03;
    const h = torus(0.055, 0.014, NAVY, Math.PI);
    h.position.y = 0.05;
    const s = box(0.24, 0.022, 0.05, BLUE, 0.008);
    s.position.y = -0.01;
    return group(b, h, s);
  },
  // calendar: page with a header and one highlighted day
  () => {
    const body = box(0.24, 0.22, 0.04, SKY, 0.03);
    const head = box(0.24, 0.06, 0.05, NAVY, 0.02);
    head.position.y = 0.08;
    const day = box(0.06, 0.06, 0.05, BLUE, 0.015);
    day.position.set(0.04, -0.04, 0.01);
    return group(body, head, day);
  },
  // chat: speech bubble with three dots
  () => {
    const b = box(0.26, 0.17, 0.04, BLUE, 0.07);
    b.position.y = 0.02;
    const tail = box(0.07, 0.07, 0.04, BLUE, 0.01);
    tail.rotation.z = Math.PI / 4;
    tail.position.set(-0.07, -0.05, 0);
    const dotGeo = new THREE.SphereGeometry(0.018, 12, 12), dotMat = gloss(WHITE);
    const dots = [-0.06, 0, 0.06].map(x => {
      const d = M(dotGeo, dotMat);
      d.position.set(x, 0.02, 0.03);
      return d;
    });
    return group(b, tail, ...dots);
  },
  // payroll: a stack of coins
  () => group(...[NAVY, NAVY, BLUE].map((c, i) => {
    const coin = cyl(0.09, 0.09, 0.035, c, 32);
    coin.position.y = -0.06 + i * 0.045;
    return coin;
  })),
  // accounting: bar chart
  () => group(...[0.08, 0.14, 0.2].map((h, i) => {
    const bar = box(0.055, h, 0.04, i === 2 ? BLUE : NAVY, 0.015);
    bar.position.set((i - 1) * 0.075, -0.09 + h / 2, 0);
    return bar;
  })),
  // documents: page with lines and a seal
  () => {
    const doc = box(0.18, 0.23, 0.03, SKY, 0.02);
    const lines = [0.05, 0.0].map(y => {
      const l = box(0.11, 0.02, 0.02, NAVY, 0.008);
      l.position.set(0, y, 0.02);
      return l;
    });
    const seal = ball(0.03, BLUE);
    seal.position.set(0.04, -0.07, 0.02);
    return group(doc, ...lines, seal);
  },
];

// Integrations: ActyvateHR at the centre of an orbit of tools; packets arc out to tools and back into the hub.
function hub() {
  const TILT = 0.42, RAD = 1.4, TILE_Y = 0.24;
  const root = group();
  root.rotation.x = TILT;
  root.position.y = -0.04;
  const orbit = group();
  root.add(orbit);

  const floor = M(new THREE.CircleGeometry(1.7, 96), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.05, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.14;
  const track = torus(RAD, 0.008, SKY);
  track.rotation.x = Math.PI / 2;
  orbit.add(floor, track);

  const base = cyl(0.52, 0.58, 0.12, NAVY, 64);
  base.position.y = -0.06;
  const core = cyl(0.4, 0.42, 0.2, BLUE, 64);
  core.position.y = 0.1;
  const ring = torus(0.2, 0.035, WHITE);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.205;
  const dot = ball(0.06, WHITE);
  dot.position.y = 0.21;
  const coreG = group(base, core, ring, dot);
  const corePulse = pulseRing(0.44, 0.48);
  corePulse.rotation.x = -Math.PI / 2;
  corePulse.position.y = 0.01;
  orbit.add(coreG, corePulse);

  const tileGeo = box(0.44, 0.44, 0.12, WHITE, 0.1).geometry, tileMat = gloss(WHITE);
  const packetGeo = new THREE.SphereGeometry(0.045, 20, 20), packetMat = gloss(BLUE);
  const tools = toolGlyphs.map((mk, i) => {
    const a = (i / 6) * Math.PI * 2;
    const P = V(Math.cos(a) * RAD, TILE_Y, Math.sin(a) * RAD);
    const glyph = mk();
    glyph.position.z = 0.07;
    const tile = group(M(tileGeo, tileMat), glyph);
    tile.position.copy(P);
    const curve = new THREE.QuadraticBezierCurve3(V(0, 0.2, 0), V(P.x * 0.5, 0.75, P.z * 0.5), V(P.x * 0.9, TILE_Y, P.z * 0.9));
    const tube = M(new THREE.TubeGeometry(curve, 48, 0.008, 6), new THREE.MeshBasicMaterial({ color: SKY }));
    const packet = M(packetGeo, packetMat);
    orbit.add(tile, tube, packet);
    return { tile, curve, tube, packet, out: i % 2 === 0 };
  });

  return {
    object: root,
    tick(t) {
      const o = Math.sin(t * 0.22) * 0.28;
      orbit.rotation.y = o;
      let coreBump = 0, lastIn = 9;
      tools.forEach((s, i) => {
        const u = loop(t, 6, i + 0.4) / 6;
        const f = ease(seg(u, 0, 0.3));
        s.curve.getPoint(s.out ? f : 1 - f, s.packet.position);
        const vis = u < 0.3 ? Math.min(1, u / 0.03, (0.3 - u) / 0.03) : 0;
        s.packet.scale.setScalar(Math.max(0.001, vis));
        s.tube.material.color.copy(cSky).lerp(cBlue, hump(u / 0.3));
        const arrive = hump(seg(u, 0.28, 0.42));
        let bump = 0;
        if (s.out) bump = arrive;
        else {
          bump = 0.5 * hump(seg(u, 0, 0.1));
          coreBump = Math.max(coreBump, arrive);
          if (u >= 0.3) lastIn = Math.min(lastIn, (u - 0.3) * 6);
        }
        s.tile.scale.setScalar(1 + 0.14 * bump);
        s.tile.position.y = TILE_Y + Math.sin(t * 1.1 + i) * 0.025;
        face(s.tile, TILT, o);
      });
      coreG.scale.setScalar(1 + 0.05 * coreBump);
      corePulse.scale.setScalar(1 + lastIn * 1.2);
      corePulse.material.opacity = 0.6 * (1 - clamp01(lastIn / 1.2));
    },
  };
}

// Compare: a pile of spreadsheets weighs the balance down until one clean record lands and tips it the other way.
function scale() {
  const PER = 8, OFFS = 2.3, LEFT_DOWN = 0.14, RIGHT_DOWN = -0.15, END = 1.1;
  const root = group(plinth(1.5));
  root.position.y = 0.32;
  const post = cyl(0.07, 0.1, 0.72, NAVY, 32);
  post.position.y = -0.69;
  const pivot = M(new THREE.SphereGeometry(0.1, 32, 32), metal(WHITE));
  pivot.position.set(0, -0.3, 0.02);
  root.add(post, pivot);

  const beam = group(box(2.3, 0.08, 0.12, NAVY, 0.04));
  beam.position.y = -0.3;
  root.add(beam);
  const capGeo = new THREE.SphereGeometry(0.05, 24, 24), capMat = metal(WHITE);
  const end = x => {
    const cap = M(capGeo, capMat);
    cap.position.x = x;
    const g = group();
    g.position.x = x;
    const stem = cyl(0.025, 0.025, 0.36, NAVY, 16);
    stem.position.y = 0.18;
    const pan = cyl(0.45, 0.36, 0.06, WHITE, 64);
    pan.position.y = 0.39;
    const rim = torus(0.45, 0.014, BLUE);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.42;
    g.add(stem, pan, rim);
    beam.add(cap, g);
    return g;
  };
  const L = end(-END), R = end(END);

  // a messy pile of spreadsheets
  const sheetGeo = box(0.56, 0.045, 0.42, WHITE, 0.02).geometry, sheetMat = gloss(WHITE);
  const stripeGeo = box(0.44, 0.012, 0.05, SKY, 0.006).geometry, stripeMat = gloss(SKY);
  for (let i = 0; i < 7; i++) {
    const stripeA = M(stripeGeo, stripeMat), stripeB = M(stripeGeo, stripeMat);
    stripeA.position.set(0, 0.026, -0.08);
    stripeB.position.set(0, 0.026, 0.06);
    const sheet = group(M(sheetGeo, sheetMat), stripeA, stripeB);
    sheet.position.set(Math.sin(i * 2.1) * 0.05, 0.445 + i * 0.06, Math.cos(i * 1.7) * 0.03);
    sheet.rotation.y = Math.sin(i * 1.3) * 0.45;
    L.add(sheet);
  }

  // the clean record: a blue card with an avatar and two lines; origin at its base
  const card = box(0.46, 0.58, 0.18, BLUE, 0.08);
  card.position.y = 0.29;
  const head = ball(0.07, WHITE);
  head.position.set(0, 0.42, 0.1);
  const shoulders = box(0.2, 0.08, 0.03, WHITE, 0.04);
  shoulders.position.set(0, 0.3, 0.095);
  const line1 = box(0.28, 0.035, 0.02, WHITE, 0.015);
  line1.position.set(0, 0.17, 0.095);
  const line2 = box(0.18, 0.035, 0.02, SKY, 0.015);
  line2.position.set(-0.05, 0.1, 0.095);
  const record = group(card, head, shoulders, line1, line2);
  R.add(record);
  const ok = badge(0.12);
  ok.position.y = 1.32;
  R.add(ok);

  return {
    object: root,
    tick(t) {
      const tl = loop(t, PER, OFFS);
      // record appears above the pan, falls, lands with a squash; leaves at the end of the loop
      const fall = seg(tl, 0.3, 0.95), leave = ease(seg(tl, 6.2, 7.0));
      record.position.y = 0.42 + 1.1 * (1 - fall * fall) + 0.4 * leave;
      const appear = easeBack(seg(tl, 0, 0.3)) * (1 - leave);
      const squash = hump(seg(tl, 0.95, 1.25));
      record.scale.set(appear * (1 + 0.06 * squash), Math.max(0.001, appear * (1 - 0.08 * squash)), appear || 0.001);
      // beam tips toward the record, then back once it has gone
      let a = LEFT_DOWN + (RIGHT_DOWN - LEFT_DOWN) * spring(seg(tl, 0.95, 2.6));
      a += (LEFT_DOWN - RIGHT_DOWN) * spring(seg(tl, 6.6, 8.0)) * (tl >= 6.6 ? 1 : 0);
      beam.rotation.z = a;
      L.rotation.z = R.rotation.z = -a;
      ok.scale.setScalar(Math.max(0.001, easeBack(seg(tl, 1.7, 2.2)) * (1 - ease(seg(tl, 6.0, 6.4)))));
      ok.position.y = 1.32 + Math.sin(t * 1.4) * 0.03;
      root.rotation.set(0.22, -0.25 + Math.sin(t * 0.25) * 0.2, 0);
    },
  };
}

// Partners: a consultant and a payroll firm linked by two interlocked rings; each referral docks, the rings turn, and it lands on the other side.
function rings() {
  const H = 4.5, OFFS = 2.4, PY = 0.25;
  const root = group(plinth(1.5));
  root.position.y = 0.35;
  const pair = group();
  pair.position.y = PY;
  const ringGeo = new THREE.TorusGeometry(0.6, 0.1, 32, 128);
  const A = M(ringGeo, gloss(BLUE));
  A.position.x = -0.34;
  const B = M(ringGeo, metal(WHITE));
  B.position.x = 0.34;
  B.rotation.x = Math.PI / 2;
  pair.add(A, B);
  root.add(pair);

  // partners on small metal pedestals
  const padGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.05, 48), padMat = metal(WHITE);
  const padL = M(padGeo, padMat), padR = M(padGeo, padMat);
  padL.position.set(-1.1, -1.025, 0.25);
  padR.position.set(1.1, -1.025, 0.25);
  const consultant = avatar(NAVY, WHITE);
  consultant.position.set(-1.1, -1.0, 0.25);
  const firm = group(box(0.34, 0.5, 0.3, WHITE, 0.04));
  firm.children[0].position.y = 0.25;
  const roof = box(0.38, 0.05, 0.34, BLUE, 0.02);
  roof.position.y = 0.52;
  firm.add(roof);
  const winGeo = box(0.08, 0.07, 0.02, SKY, 0.01).geometry, winMat = gloss(SKY);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 2; c++) {
      const w = M(winGeo, winMat);
      w.position.set((c - 0.5) * 0.14, 0.12 + r * 0.12, 0.155);
      firm.add(w);
    }
  firm.position.set(1.1, -1.0, 0.25);
  root.add(padL, padR, consultant, firm);
  const badges = [badge(0.11), badge(0.11)];
  badges[0].position.set(-1.1, -0.22, 0.25);
  badges[1].position.set(1.1, -0.2, 0.25);
  root.add(...badges);

  // referral spark and its paths
  const spark = ball(0.06, BLUE);
  const glow = M(new THREE.SphereGeometry(0.11, 24, 24), glass(BLUE, { opacity: 0.25 }));
  spark.add(glow);
  root.add(spark);
  const LA = V(-1.08, PY, 0), RA = V(1.08, PY, 0);
  const toL = new THREE.QuadraticBezierCurve3(V(-1.1, -0.52, 0.25), V(-1.45, -0.1, 0.15), LA);
  const over = new THREE.QuadraticBezierCurve3(LA, V(0, 2.1, 0), RA);
  const toR = new THREE.QuadraticBezierCurve3(V(1.1, -0.48, 0.25), V(1.45, -0.1, 0.15), RA);

  return {
    object: root,
    tick(t) {
      const n = Math.floor((t + OFFS) / H), h = loop(t, H, OFFS), dir = n % 2;
      const turn = easeBack(seg(h, 1.0, 1.9));
      pair.rotation.x = (n + turn) * (Math.PI / 2);
      pair.scale.setScalar(1 + 0.03 * hump(seg(h, 1.0, 1.9)));
      // spark: source -> dock, wait while rings turn, over the top -> far dock, down to destination
      const [first, last] = dir === 0 ? [toL, toR] : [toR, toL];
      const p = spark.position;
      if (h < 1.0) first.getPoint(ease(seg(h, 0.2, 1.0)), p);
      else if (h < 1.9) first.getPoint(1, p);
      else if (h < 2.8) {
        const k = ease(seg(h, 1.9, 2.8));
        over.getPoint(dir === 0 ? k : 1 - k, p);
      } else last.getPoint(1 - ease(seg(h, 2.8, 3.5)), p);
      const vis = Math.min(easeBack(seg(h, 0.15, 0.4)), 1 - seg(h, 3.35, 3.5));
      spark.scale.setScalar(Math.max(0.001, vis * (1 + 0.25 * hump(seg(h, 0.95, 1.3)))));
      badges.forEach((b, i) => {
        const on = i === 1 - dir ? easeBack(seg(h, 3.45, 3.9)) * (1 - ease(seg(h, 4.0, 4.4))) : 0;
        b.scale.setScalar(Math.max(0.001, on));
      });
      root.rotation.set(0.3, Math.sin(t * 0.25) * 0.2, 0);
    },
  };
}

// Trust: a layered shield is scanned, earns its check mark, and security, privacy and compliance badges light up around it.
function shield() {
  const PER = 8, OFFS = 1.6;
  const shape = k => {
    const s = new THREE.Shape();
    const p = (x, y) => [x * k, y * k];
    s.moveTo(...p(0, 1.1));
    s.bezierCurveTo(...p(0.45, 0.95), ...p(0.8, 0.9), ...p(0.95, 0.85));
    s.lineTo(...p(0.95, 0.1));
    s.bezierCurveTo(...p(0.95, -0.55), ...p(0.45, -0.95), ...p(0, -1.15));
    s.bezierCurveTo(...p(-0.45, -0.95), ...p(-0.95, -0.55), ...p(-0.95, 0.1));
    s.lineTo(...p(-0.95, 0.85));
    s.bezierCurveTo(...p(-0.8, 0.9), ...p(-0.45, 0.95), ...p(0, 1.1));
    return s;
  };
  const outer = extrude(shape(1), 0.22, NAVY, 0.06);
  const inner = extrude(shape(0.8), 0.06, BLUE, 0.03);
  inner.position.z = 0.17;
  const ok = checkMark(0.85, WHITE);
  ok.position.z = 0.27;
  const body = group(outer, inner, ok);
  body.scale.setScalar(0.72);
  const sh = group(body);
  sh.position.y = 0.12;

  const root = group(plinth(1.45), sh);
  root.position.y = 0.24;
  const deckPulse = pulseRing(0.5, 0.56);
  deckPulse.rotation.x = -Math.PI / 2;
  deckPulse.position.y = -1.04;
  const scan = M(new THREE.TorusGeometry(0.98, 0.012, 12, 120), gloss(BLUE, { transparent: true, opacity: 0, depthWrite: false }));
  scan.rotation.x = Math.PI / 2;
  root.add(deckPulse, scan);

  // three orbiting badges: lock, privacy (eye), compliance (document)
  const tileGeo = box(0.36, 0.36, 0.1, WHITE, 0.09).geometry, tileMat = gloss(WHITE);
  const glyphs = [
    () => {
      const b = box(0.16, 0.12, 0.04, NAVY, 0.03);
      b.position.y = -0.03;
      const s = torus(0.05, 0.014, NAVY, Math.PI);
      s.position.y = 0.03;
      return group(b, s);
    },
    () => {
      const e = torus(0.08, 0.014, NAVY);
      e.scale.y = 0.55;
      const pupil = ball(0.032, BLUE);
      return group(e, pupil);
    },
    () => {
      const d = box(0.14, 0.18, 0.03, SKY, 0.02);
      const l1 = box(0.08, 0.018, 0.02, NAVY, 0.008), l2 = box(0.08, 0.018, 0.02, NAVY, 0.008);
      l1.position.set(0, 0.03, 0.02);
      l2.position.set(0, -0.02, 0.02);
      return group(d, l1, l2);
    },
  ];
  const badges = glyphs.map(mk => {
    const g = mk();
    g.position.z = 0.06;
    const lamp = ball(0.03, SKY);
    lamp.position.set(0.12, 0.12, 0.06);
    const b = group(M(tileGeo, tileMat), g, lamp);
    root.add(b);
    return { b, lamp };
  });

  return {
    object: root,
    tick(t) {
      const tl = loop(t, PER, OFFS), n = Math.floor((t + OFFS) / PER);
      // scan sweeps down the shield
      const s = seg(tl, 0.2, 1.5);
      scan.position.y = 0.95 - 1.7 * ease(s);
      scan.material.opacity = 0.85 * hump(s);
      scan.scale.setScalar(1 - 0.18 * Math.abs(ease(s) - 0.4));
      // check pops once the scan is through
      const c = easeBack(seg(tl, 1.5, 2.0)) * (1 - ease(seg(tl, 6.6, 7.2)));
      ok.scale.setScalar(Math.max(0.001, ok.userData.s * c));
      const pa = tl - 1.55;
      deckPulse.scale.setScalar(1 + clamp01(pa / 1.4) * 1.4);
      deckPulse.material.opacity = pa > 0 ? 0.7 * (1 - clamp01(pa / 1.4)) : 0;
      // badges step one slot round the carousel each loop and light up in turn
      const step = (n + ease(seg(tl, 6.4, 7.8))) * ((Math.PI * 2) / 3);
      badges.forEach(({ b, lamp }, i) => {
        const a = Math.PI / 2 + 0.6 + (i * Math.PI * 2) / 3 + step;
        b.position.set(Math.cos(a) * 1.3, -0.25 + Math.sin(t * 1.1 + i * 2) * 0.05, Math.sin(a) * 0.72);
        const on = clamp01(easeBack(seg(tl, 2.0 + i * 0.3, 2.4 + i * 0.3))) * (1 - ease(seg(tl, 6.2, 6.6)));
        lamp.material.color.copy(cSky).lerp(cBlue, on);
        lamp.scale.setScalar(1 + 0.4 * hump(seg(tl, 2.0 + i * 0.3, 2.6 + i * 0.3)));
      });
      sh.position.y = 0.12 + Math.sin(t * 1.2) * 0.04;
      sh.rotation.y = Math.sin(t * 0.45) * 0.28;
      root.rotation.set(0.2, Math.sin(t * 0.2) * 0.1, 0);
    },
  };
}

// regions: a dotted globe. With a focus it turns to face that country and pulses its pin.
const PINS = { india: [21, 78], 'united-states': [39, -98], canada: [56, -106] };
// rough continents as lat/lon ellipses: [lat, lon, lat radius, lon radius]
const LAND = [
  [48, -100, 20, 34], [63, -150, 8, 16], [72, -40, 9, 18], [62, -85, 10, 22], [18, -96, 9, 10], [9, -82, 5, 6],
  [-14, -60, 20, 15], [-38, -66, 14, 7],
  [52, 15, 11, 22], [63, 20, 7, 12], [40, -4, 5, 6],
  [24, 12, 11, 27], [5, 20, 14, 20], [-20, 26, 14, 12], [-19, 47, 6, 3],
  [55, 95, 16, 55], [33, 105, 11, 20], [27, 46, 9, 12], [40, 65, 8, 14], [20, 78, 11, 9], [12, 103, 9, 8], [0, 112, 6, 15], [36, 138, 6, 4],
  [-25, 134, 10, 17], [-42, 172, 4, 3],
];
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const isLand = (lat, lon) => LAND.some(([a, b, ra, rb]) => ((lat - a) / ra) ** 2 + (wrap(lon - b) / rb) ** 2 < 1);
const regionOf = (lat, lon) => {
  if (lat > 7 && lat < 31 && lon < 90 && Math.abs(lon - 78) < 3 + (lat - 7) * 0.55) return 'india';
  if (lat >= 25 && lat < 49 && lon > -125 && lon < -67) return 'united-states';
  if (lat >= 49 && lat < 72 && lon > -141 && lon < -55) return 'canada';
  return null;
};
// where each region's data travels to
const ROUTES = {
  india: [[51, 0], [1, 104], [25, 55]],
  'united-states': [[51, 0], [19, -99], [-23, -46]],
  canada: [[51, 0], [39, -98], [64, -22]],
};
const LABEL_SIDE = { india: [0.62, 0.36], 'united-states': [-0.66, -0.12], canada: [-0.5, 0.42] };

function globe(focus) {
  const R = 1.12;
  const D2R = THREE.MathUtils.degToRad;
  const at = ([lat, lon], r = R) => {
    const p = D2R(90 - lat), l = D2R(lon + 180);
    return V(-Math.sin(p) * Math.cos(l), Math.cos(p), Math.sin(p) * Math.sin(l)).multiplyScalar(r);
  };
  const isMain = k => !focus || k === focus;
  const spin = group();

  // body and soft atmosphere
  const bodyCol = new THREE.Color(WHITE).lerp(cSky, 0.45);
  const body = M(new THREE.SphereGeometry(R * 0.985, 64, 64), gloss(bodyCol, { roughness: 0.4, clearcoat: 0.6 }));
  spin.add(body);
  const halo = [1.07, 1.14].map((s, i) => M(new THREE.SphereGeometry(R * s, 48, 48), new THREE.MeshBasicMaterial({ color: SKY, transparent: true, opacity: i ? 0.08 : 0.16, side: THREE.BackSide, depthWrite: false })));

  // graticule: a few latitude lines and meridians
  const lineMat = new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.1, depthWrite: false });
  [-30, 0, 30].forEach(lat => {
    const r = R * Math.cos(D2R(lat)) * 1.002;
    const m = M(new THREE.TorusGeometry(r, 0.0035, 6, 120), lineMat);
    m.rotation.x = Math.PI / 2;
    m.position.y = R * Math.sin(D2R(lat));
    spin.add(m);
  });
  const merGeo = new THREE.TorusGeometry(R * 1.002, 0.0035, 6, 120);
  [0, 1, 2, 3].forEach(k => {
    const m = M(merGeo, lineMat);
    m.rotation.y = (k * Math.PI) / 4;
    spin.add(m);
  });

  // land dots: one instanced mesh, focus country in blue
  const N = 4200, pts = [];
  for (let i = 0; i < N; i++) {
    const lat = THREE.MathUtils.radToDeg(Math.asin(1 - (2 * (i + 0.5)) / N));
    const lon = wrap(THREE.MathUtils.radToDeg(i * 2.399963));
    if (isLand(lat, lon)) pts.push([lat, lon]);
  }
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0165, 10), gloss(WHITE, { side: THREE.DoubleSide, clearcoat: 0 }), pts.length);
  const dummy = new THREE.Object3D(), out = new THREE.Vector3();
  pts.forEach(([lat, lon], i) => {
    dummy.position.copy(at([lat, lon], R * 1.003));
    dummy.lookAt(out.copy(dummy.position).multiplyScalar(2));
    dummy.updateMatrix();
    dots.setMatrixAt(i, dummy.matrix);
    const reg = regionOf(lat, lon);
    dots.setColorAt(i, reg && isMain(reg) ? cBlue : cNavy);
  });
  spin.add(dots);

  // pins: highlighted ones get a stem, glowing head, two pulse rings and a label chip
  const stemGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 8), stemMat = gloss(NAVY);
  const pins = Object.entries(PINS).map(([k, ll]) => {
    const n = at(ll, 1);
    const main = isMain(k);
    const len = main ? 0.17 : 0.06;
    const stem = M(stemGeo, stemMat);
    stem.scale.y = len;
    stem.position.copy(n).multiplyScalar(R + len / 2);
    stem.quaternion.setFromUnitVectors(UP, n);
    const head = ball(main ? 0.045 : 0.026, main ? BLUE : NAVY);
    head.position.copy(n).multiplyScalar(R + len);
    spin.add(stem, head);
    const pin = { k, n, head, main, len, rings: [] };
    if (main) {
      head.add(M(new THREE.SphereGeometry(0.085, 24, 24), glass(BLUE, { opacity: 0.25 })));
      pin.rings = [0, 1].map(() => {
        const r = pulseRing(0.05, 0.065);
        r.position.copy(n).multiplyScalar(R * 1.006);
        r.lookAt(out.copy(n).multiplyScalar(3));
        spin.add(r);
        return r;
      });
      pin.chip = chip(0.6, BLUE);
      pin.leader = M(stemGeo, gloss(NAVY, { transparent: true, opacity: 0.5 }));
      pin.side = LABEL_SIDE[k];
    }
    return pin;
  });

  // data arcs out of the focus region (or between the pins and London with no focus)
  const from = focus ? [PINS[focus], PINS[focus], PINS[focus]] : Object.values(PINS);
  const to = focus ? ROUTES[focus] : [[51, 0], [51, 0], [51, 0]];
  const TUB = 60, RAD_SEG = 5, PER_SEG = RAD_SEG * 6;
  const packetGeo = new THREE.SphereGeometry(0.024, 16, 16), packetMat = gloss(WHITE);
  const endGeo = new THREE.SphereGeometry(0.026, 16, 16);
  const arcs = from.map((f, i) => {
    const a = at(f, 1), b = at(to[i], 1);
    const w = a.angleTo(b), h = 0.1 + 0.28 * (w / Math.PI);
    const list = [];
    for (let s = 0; s <= 32; s++) {
      const u = s / 32;
      const d = new THREE.Vector3().copy(a).multiplyScalar(Math.sin((1 - u) * w)).addScaledVector(b, Math.sin(u * w)).divideScalar(Math.sin(w) || 1);
      list.push(d.normalize().multiplyScalar(R * (1.01 + h * Math.sin(Math.PI * u))));
    }
    const curve = new THREE.CatmullRomCurve3(list);
    const tube = M(new THREE.TubeGeometry(curve, TUB, 0.006, RAD_SEG, false), new THREE.MeshBasicMaterial({ color: BLUE }));
    const packet = M(packetGeo, packetMat);
    const end = M(endGeo, gloss(NAVY));
    end.position.copy(b).multiplyScalar(R * 1.01);
    spin.add(tube, packet, end);
    return { curve, tube, packet, end };
  });

  // angles that bring the focus country to face the camera (Euler XYZ applies Y before X)
  let ry = 2.2, rx = 0.35;
  if (focus) {
    const p = at(PINS[focus]);
    ry = Math.atan2(-p.x, p.z);
    rx = Math.atan2(p.y, Math.hypot(p.x, p.z)) * 0.75;
  }
  const orbitRing = M(new THREE.TorusGeometry(R * 1.36, 0.004, 8, 160), glass(SKY, { opacity: 0.5 }));
  orbitRing.rotation.set(1.25, 0.35, 0);
  const shadow = M(new THREE.CircleGeometry(1.0, 64), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.07, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.55;
  shadow.scale.set(1.1, 1, 0.35);
  const g = group(...halo, spin, orbitRing, shadow);
  pins.forEach(p => p.main && g.add(p.chip, p.leader));
  g.rotation.z = 0.08;

  const hp = new THREE.Vector3(), cp = new THREE.Vector3(), dv = new THREE.Vector3();
  return {
    object: g,
    tick(t) {
      spin.rotation.set(rx, focus ? ry + Math.sin(t * 0.3) * 0.25 : ry + t * 0.16, 0);
      pins.forEach((p, i) => {
        if (!p.main) return;
        p.head.position.copy(p.n).multiplyScalar(R + p.len + Math.sin(t * 2 + i) * 0.012);
        p.rings.forEach((r, j) => {
          const k = loop(t * 0.55 + j * 0.5 + i * 0.2, 1);
          r.scale.setScalar(1 + k * 2.6);
          r.material.opacity = 0.8 * (1 - k);
        });
        // label chip follows the pin in screen space and hides when the pin turns away
        hp.copy(p.head.position).applyEuler(spin.rotation);
        const vis = ease(clamp01((hp.z / R - 0.2) * 4)) * easeBack(seg(t, 0.5, 1.0));
        const [sx, sy] = p.side;
        cp.set(hp.x + sx, hp.y + sy + Math.sin(t * 1.2 + i) * 0.02, hp.z + 0.25);
        p.chip.position.copy(cp);
        p.chip.scale.setScalar(Math.max(0.001, vis));
        cp.x -= Math.sign(sx) * 0.3;
        dv.subVectors(cp, hp);
        const len = dv.length();
        p.leader.position.copy(hp).addScaledVector(dv, 0.5);
        p.leader.quaternion.setFromUnitVectors(UP, dv.normalize());
        p.leader.scale.set(Math.max(0.001, vis), len, Math.max(0.001, vis));
      });
      arcs.forEach((a, i) => {
        const u = loop(t, 6, i * 2 + 0.6) / 6;
        const g1 = ease(seg(u, 0, 0.35)), g0 = ease(seg(u, 0.55, 0.9));
        const s0 = Math.floor(g0 * TUB), s1 = Math.floor(g1 * TUB);
        a.tube.geometry.setDrawRange(s0 * PER_SEG, Math.max(0, s1 - s0) * PER_SEG);
        a.curve.getPoint(g1, a.packet.position);
        a.packet.scale.setScalar(u > 0 && u < 0.4 ? Math.min(1, u / 0.03, (0.4 - u) / 0.05) : 0.001);
        const hit = hump(seg(u, 0.33, 0.55));
        a.end.scale.setScalar(1 + 0.8 * hit);
        a.end.material.color.copy(cNavy).lerp(cBlue, hit);
      });
    },
  };
}

export { stack, picker, hub, scale, rings, shield, globe };
