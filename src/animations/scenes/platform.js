// Pricing, integrations, compare, partners, trust and compliance (globe).
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

// product hub: the platform as stacked layers with module tiles
function stack() {
  const g = group();
  const slabs = [NAVY, WHITE, BLUE].map((c, i) => {
    const s = box(2.3, 0.2, 1.6, c, 0.1);
    s.position.y = (i - 1) * 0.62;
    g.add(s);
    return s;
  });
  const tiles = [[-0.6, -0.3, WHITE], [0.05, -0.3, SKY], [0.7, -0.3, WHITE], [-0.6, 0.35, SKY], [0.05, 0.35, WHITE], [0.7, 0.35, NAVY]].map(([x, z, c]) => {
    const tl = box(0.5, 0.12, 0.5, c, 0.05);
    tl.position.set(x, 0, z);
    g.add(tl);
    return tl;
  });
  g.rotation.set(0.55, -0.7, 0.05);
  return {
    object: g,
    tick(t) {
      slabs.forEach((s, i) => (s.position.y = (i - 1) * (0.62 + 0.07 * Math.sin(t * 1.1 + i))));
      tiles.forEach((tl, i) => (tl.position.y = slabs[2].position.y + 0.16 + 0.07 * Math.max(0, Math.sin(t * 1.5 + i * 1.3))));
      g.rotation.y = -0.7 + Math.sin(t * 0.35) * 0.25;
    },
  };
}

// pricing: pick modules on a board; chosen tiles rise and turn blue while the price meter grows
function picker() {
  const board = box(2.6, 0.12, 2.6, WHITE, 0.08);
  board.position.y = -0.3;
  const tiles = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const tl = box(0.7, 0.18, 0.7, 0xe3edf7, 0.08);
      tl.position.set((c - 1) * 0.82, -0.15, (r - 1) * 0.82);
      tiles.push(tl);
    }
  const meter = box(0.18, 1, 0.18, BLUE, 0.06);
  meter.position.x = 1.7;
  const g = group(board, ...tiles, meter);
  g.rotation.set(0.6, -0.6, 0);
  const on = new THREE.Color(BLUE), off = new THREE.Color(0xe3edf7), order = [4, 0, 2, 6, 8, 1, 7];
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 7, 0.5, 0.35) * order.length;
      let n = 0;
      tiles.forEach((tl, i) => {
        const j = order.indexOf(i), f = j < 0 ? 0 : clamp01(k - j);
        n += f;
        tl.material.color.copy(off).lerp(on, f);
        tl.position.y = -0.15 + ease(f) * 0.25;
      });
      const h = 0.3 + n * 0.28;
      meter.scale.y = h;
      meter.position.y = -0.24 + h / 2;
    },
  };
}

// integrations: tools linked to the ActyvateHR hub; data pulses both ways
function hub() {
  const core = ball(0.5, BLUE);
  const sats = [...Array(6)].map((_, i) => {
    const a = (i / 6) * Math.PI * 2;
    const m = box(0.5, 0.5, 0.5, [WHITE, NAVY, SKY, WHITE, NAVY, SKY][i], 0.12);
    m.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.0, Math.sin(a) * 0.4);
    return m;
  });
  const rods = sats.map(s => link(V(0, 0, 0), s.position, 0xb6c6d8, 0.014));
  const pulses = sats.map(() => ball(0.06, BLUE));
  const g = group(core, ...sats, ...rods, ...pulses);
  g.rotation.set(0.2, -0.2, 0);
  const O = V(0, 0, 0);
  return {
    object: g,
    tick(t) {
      pulses.forEach((p, i) => {
        const f = (t * 0.5 + i * 0.37) % 1;
        p.position.lerpVectors(O, sats[i].position, i % 2 ? 1 - f : f);
      });
      sats.forEach((s, i) => s.rotation.set(t * 0.4 + i, t * 0.3, 0));
      g.rotation.z = Math.sin(t * 0.3) * 0.1;
    },
  };
}

// compare: a balance tipping toward one clean record over a pile of spreadsheets
function scale() {
  const post = cyl(0.06, 0.08, 2, NAVY, 24);
  post.position.y = -0.3;
  const foot = cyl(0.6, 0.7, 0.12, NAVY, 48);
  foot.position.y = -1.3;
  const pan = load => group(cyl(0.55, 0.45, 0.08, WHITE, 48), link(V(0, 0, 0), V(-0.4, 0.8, 0), 0x9db0c8, 0.01), link(V(0, 0, 0), V(0.4, 0.8, 0), 0x9db0c8, 0.01), load);
  const sheets = group(
    ...[0, 1, 2, 3].map(i => {
      const s = box(0.6, 0.08, 0.45, i % 2 ? 0xdfe8f2 : WHITE, 0.02);
      s.position.set(Math.sin(i) * 0.06, 0.09 + i * 0.09, 0);
      s.rotation.y = i * 0.35;
      return s;
    }),
  );
  const record = box(0.5, 0.5, 0.5, BLUE, 0.12);
  record.position.y = 0.3;
  const L = pan(sheets), R = pan(record);
  L.position.set(-1.3, -0.8, 0);
  R.position.set(1.3, -0.8, 0);
  const beam = group(box(2.8, 0.09, 0.09, NAVY, 0.04), L, R);
  beam.position.y = 0.7;
  const g = group(post, foot, beam);
  g.rotation.set(0.15, -0.3, 0);
  return {
    object: g,
    tick(t) {
      beam.rotation.z = -0.16 + Math.sin(t * 1.1) * 0.05;
      L.rotation.z = R.rotation.z = -beam.rotation.z;
      record.rotation.y = t * 0.6;
    },
  };
}

// partners: two linked rings turning together
function rings() {
  const a = torus(0.85, 0.16, BLUE), b = torus(0.85, 0.16, NAVY);
  a.position.x = -0.45;
  b.position.x = 0.45;
  b.rotation.x = Math.PI / 2;
  const g = group(a, b);
  return {
    object: g,
    tick(t) {
      g.rotation.set(Math.sin(t * 0.5) * 0.3, t * 0.35, Math.sin(t * 0.4) * 0.15);
    },
  };
}

// trust: a shield with a check mark inside an orbit ring
function shield() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.1);
  s.bezierCurveTo(0.45, 0.95, 0.8, 0.9, 0.95, 0.85);
  s.lineTo(0.95, 0.1);
  s.bezierCurveTo(0.95, -0.55, 0.45, -0.95, 0, -1.15);
  s.bezierCurveTo(-0.45, -0.95, -0.95, -0.55, -0.95, 0.1);
  s.lineTo(-0.95, 0.85);
  s.bezierCurveTo(-0.8, 0.9, -0.45, 0.95, 0, 1.1);
  const check = extrude(poly([[-0.45, 0], [-0.12, -0.33], [0.46, 0.25], [0.34, 0.37], [-0.12, -0.09], [-0.33, 0.12]]), 0.1, WHITE, 0.03);
  check.position.z = 0.24;
  const inner = group(extrude(s, 0.3, BLUE, 0.06), check);
  const ring = torus(1.55, 0.03, NAVY);
  ring.rotation.set(1.25, 0.25, 0);
  return {
    object: group(inner, ring),
    tick(t) {
      inner.rotation.y = Math.sin(t * 0.7) * 0.45;
      inner.position.y = Math.sin(t * 1.2) * 0.06;
      ring.rotation.z = t * 0.3;
    },
  };
}

// regions: a dotted globe. With a focus it turns to face that country and pulses its pin.
const PINS = { india: [21, 78], 'united-states': [39, -98], canada: [56, -106] };

function globe(focus) {
  const R = 1.2, N = 1500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spin = group(new THREE.Points(pg, new THREE.PointsMaterial({ color: NAVY, size: 0.042, transparent: true, opacity: 0.85 })), ball(R * 0.97, 0xcfe6fa));
  const at = ([lat, lon]) => {
    const p = THREE.MathUtils.degToRad(90 - lat), l = THREE.MathUtils.degToRad(lon + 180);
    return V(-Math.sin(p) * Math.cos(l), Math.cos(p), Math.sin(p) * Math.sin(l)).multiplyScalar(R);
  };
  const halos = [];
  Object.entries(PINS).forEach(([k, ll]) => {
    const p = at(ll), main = !focus || k === focus;
    const pin = ball(main ? 0.08 : 0.05, main ? BLUE : MID);
    pin.position.copy(p);
    spin.add(pin);
    if (main) {
      const h = pulseRing(0.1, 0.135);
      h.position.copy(p.clone().multiplyScalar(1.01));
      h.lookAt(p.clone().multiplyScalar(2));
      spin.add(h);
      halos.push(h);
    }
  });
  // angles that bring the focus country to face the camera (Euler XYZ applies Y before X)
  let ry = 2.2, rx = 0.35;
  if (focus) {
    const p = at(PINS[focus]);
    ry = Math.atan2(-p.x, p.z);
    rx = Math.atan2(p.y, Math.hypot(p.x, p.z)) * 0.75;
  }
  const g = group(spin);
  g.rotation.z = 0.08;
  return {
    object: g,
    tick(t) {
      spin.rotation.set(rx, focus ? ry + Math.sin(t * 0.35) * 0.35 : ry + t * 0.16, 0);
      halos.forEach((h, i) => {
        const k = (t * 0.6 + i / 3) % 1;
        h.scale.setScalar(1 + k * 2.4);
        h.material.opacity = 1 - k;
      });
    },
  };
}

export { stack, picker, hub, scale, rings, shield, globe };
