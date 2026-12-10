// Page-specific 3D scenes for inner-page heroes. hero3d.js picks one by the page's data-art id.
// Each builder returns { object, tick(t) }; t is seconds since start. Keep every scene about one idea
// from the page it sits on, sized to fit roughly a radius of 1.8 around the origin.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const BLUE = 0x00a3f9, NAVY = 0x12325b, SKY = 0xa9ddfb, WHITE = 0xf7fbff, MID = 0x3d7fc4;

// ---------- helpers ----------
export const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
const box = (w, h, d, c = WHITE, r = 0.06) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), gloss(c));
const ball = (r, c = WHITE) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), gloss(c));
const cyl = (rt, rb, h, c = WHITE, seg = 48) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), gloss(c));
const torus = (R, r, c = NAVY, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 24, 120, arc), gloss(c));
const group = (...kids) => {
  const g = new THREE.Group();
  if (kids.length) g.add(...kids);
  return g;
};
const extrude = (shape, depth, c, bevel = 0.03) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 32 });
  g.center();
  return new THREE.Mesh(g, gloss(c));
};
const poly = pts => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// a thin rod between two points
const link = (a, b, c = NAVY, r = 0.018) => {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = cyl(r, r, d.length(), c, 12);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
};
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
// a looping 0..1 value: rise for `up` of the period, hold, then fall back
const cycle = (t, period, up = 0.35, hold = 0.45) => {
  const p = (t % period) / period;
  return p < up ? ease(p / up) : p < up + hold ? 1 : 1 - ease((p - up - hold) / (1 - up - hold));
};
const pulseRing = (r1, r2) => new THREE.Mesh(new THREE.RingGeometry(r1, r2, 64), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
const starShape = (R = 0.5, r = 0.21) => poly([...Array(10)].map((_, i) => [Math.cos(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r : R), Math.sin(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r : R)]));
// a card with text lines: lines are [y as a fraction of height, length 0..1, colour?]
const lineCard = (w, h, c, lines, ink) => {
  const g = group(box(w, h, 0.06, c, 0.04));
  lines.forEach(([y, len, col]) => {
    const lw = w * 0.75 * len;
    const l = box(lw, 0.07, 0.02, col ?? ink, 0.02);
    l.position.set(-w * 0.375 + lw / 2, y * h, 0.04);
    g.add(l);
  });
  return g;
};

// ---------- products ----------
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

// ---------- solutions ----------
// business owners: a live dashboard of rising bars with a trend dot riding the tops
function chart() {
  const base = box(2.8, 0.12, 1.4, WHITE, 0.06);
  base.position.y = -1.1;
  const H = [0.6, 0.9, 0.75, 1.3, 1.7];
  const bars = H.map((_, i) => {
    const m = box(0.36, 1, 0.36, i === 4 ? BLUE : i % 2 ? MID : NAVY, 0.06);
    m.position.set(-1.05 + i * 0.52, 0, 0);
    return m;
  });
  const dot = ball(0.12, WHITE);
  const g = group(base, ...bars, dot);
  g.rotation.set(0.35, -0.6, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 7, 0.35, 0.5);
      bars.forEach((b, i) => {
        const h = Math.max(0.05, H[i] * clamp01(k * 1.5 - i * 0.1) * (1 + Math.sin(t * 1.4 + i) * 0.04));
        b.scale.y = h;
        b.position.y = -1.04 + h / 2;
      });
      const x = ((Math.max(0, t) * 0.25) % 1) * 4, i = Math.max(0, Math.min(3, Math.floor(x))), u = x - i;
      dot.position.set(-1.05 + (i + u) * 0.52, -1.04 + bars[i].scale.y + (bars[i + 1].scale.y - bars[i].scale.y) * u + 0.2, 0);
    },
  };
}

// HR managers: people orbit one shared record
function orbit() {
  const core = ball(0.62, BLUE);
  const dots = [];
  const g = group(core);
  [[1.25, 0.35, 0.2, 3, 0.5], [1.75, -0.5, -0.35, 4, -0.32]].forEach(([r, rx, rz, n, speed], k) => {
    const ring = group(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 160), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.22 })));
    ring.rotation.set(Math.PI / 2 + rx, 0, rz);
    for (let i = 0; i < n; i++) {
      const d = ball(k ? 0.16 : 0.2, i % 2 ? WHITE : NAVY);
      d.userData = { r, a: (i / n) * Math.PI * 2, speed };
      ring.add(d);
      dots.push(d);
    }
    g.add(ring);
  });
  return {
    object: g,
    tick(t) {
      dots.forEach(d => {
        const a = d.userData.a + t * d.userData.speed;
        d.position.set(Math.cos(a) * d.userData.r, Math.sin(a) * d.userData.r, 0);
      });
      core.scale.setScalar(1 + Math.sin(t * 1.4) * 0.025);
    },
  };
}

// department heads: a lead linked to their team; approvals travel down the lines
function tree() {
  const lead = ball(0.32, BLUE);
  lead.position.set(0, 1, 0);
  const team = [-1.35, -0.45, 0.45, 1.35].map(x => {
    const b = ball(0.2, NAVY);
    b.position.set(x, -0.1, 0);
    return b;
  });
  const leaves = team.flatMap(m =>
    [-0.22, 0.22].map(dx => {
      const b = ball(0.12, WHITE);
      b.position.set(m.position.x + dx, -1, 0.1);
      return b;
    }),
  );
  const rods = [...team.map(m => link(lead.position, m.position, 0x9db0c8)), ...leaves.map((l, i) => link(team[i >> 1].position, l.position, 0xc9d3df, 0.012))];
  const pulses = team.map(() => ball(0.06, BLUE));
  const g = group(lead, ...team, ...leaves, ...rods, ...pulses);
  g.rotation.set(0.15, -0.3, 0);
  return {
    object: g,
    tick(t) {
      pulses.forEach((p, i) => {
        const f = (t * 0.45 + i * 0.25) % 1;
        p.position.lerpVectors(lead.position, team[i].position, f);
        p.scale.setScalar(Math.sin(f * Math.PI) + 0.001);
      });
      team.forEach((m, i) => m.scale.setScalar(1 + Math.max(0, Math.sin(t * 1.8 - i * 1.57)) * 0.12));
      g.rotation.y = -0.3 + Math.sin(t * 0.4) * 0.25;
    },
  };
}

// small teams (20 to 100): the team fills in seat by seat
function teamGrid() {
  const cols = 6, rows = 4, seats = [];
  const plate = box(3.3, 2.3, 0.08, 0xe3edf7, 0.2);
  plate.position.z = -0.2;
  const g = group(plate);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const b = ball(0.15, (r * cols + c) % 5 === 0 ? BLUE : (r + c) % 2 ? WHITE : NAVY);
      b.position.set((c - (cols - 1) / 2) * 0.5, (r - (rows - 1) / 2) * 0.5, 0);
      g.add(b);
      seats.push(b);
    }
  g.rotation.set(-0.45, -0.35, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 7, 0.55, 0.3) * seats.length;
      seats.forEach((s, i) => s.scale.setScalar(Math.max(0.001, ease(k - i) * (1 + Math.sin(t * 2 + i) * 0.04))));
    },
  };
}

// mid-size (100 to 1,000): blocks drop in and build the company layer by layer
function blocks() {
  const slots = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) if (y < 2 || (x + z) % 2 === 0) slots.push([x - 1, y, z - 0.5]);
  const cubes = slots.map(([x, y, z], i) => {
    const m = box(0.5, 0.5, 0.5, y === 2 ? BLUE : (x + z + y) % 2 ? WHITE : SKY, 0.08);
    m.userData = { x: x * 0.56, y: -0.9 + y * 0.56, z: z * 0.56, i };
    return m;
  });
  const base = box(2.2, 0.1, 1.6, NAVY, 0.05);
  base.position.y = -1.22;
  const g = group(base, ...cubes);
  g.rotation.set(0.45, -0.7, 0);
  return {
    object: g,
    tick(t) {
      const k = cycle(t, 8, 0.6, 0.3) * cubes.length;
      cubes.forEach(c => {
        const f = clamp01(k - c.userData.i);
        c.position.set(c.userData.x, c.userData.y + (1 - ease(f)) * 2.2, c.userData.z);
        c.scale.setScalar(f > 0 ? 1 : 0.001);
      });
      g.rotation.y = -0.7 + Math.sin(t * 0.3) * 0.25;
    },
  };
}

// enterprise (1,000+): a skyline of towers with lit windows
function towers() {
  const ground = box(3, 0.08, 2, 0xe3edf7, 0.04);
  ground.position.y = -1.24;
  const g = group(ground);
  const lights = [];
  [[-0.9, 1.6, NAVY, 0], [0, 2.6, MID, 0], [0.9, 2, NAVY, 0], [0.45, 1.1, SKY, 0.6], [-0.45, 1.3, WHITE, 0.6]].forEach(([x, h, c, z]) => {
    const tw = box(0.62, h, 0.62, c, 0.06);
    tw.position.set(x, -1.2 + h / 2, z);
    g.add(tw);
    for (let j = 0; j < Math.floor(h / 0.3) - 1; j++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: SKY }));
      w.position.set(x, -1.05 + j * 0.3, z + 0.32);
      g.add(w);
      lights.push(w);
    }
  });
  g.rotation.set(0.25, -0.5, 0);
  const on = new THREE.Color(BLUE), dim = new THREE.Color(0xdbe9f6);
  return {
    object: g,
    tick(t) {
      lights.forEach((l, i) => l.material.color.copy(Math.sin(t * 1.3 + i * 2.1) > 0.2 ? on : dim));
      g.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.3;
    },
  };
}

// manufacturing: three meshing gears
function gears() {
  const gear = (R, teeth, c) => {
    const s = new THREE.Shape(), step = (Math.PI * 2) / teeth, d = 0.16;
    for (let k = 0; k < teeth; k++) {
      const a = k * step;
      [[R, a], [R + d, a + step * 0.18], [R + d, a + step * 0.45], [R, a + step * 0.63]].forEach(([r, b], j) => (k + j === 0 ? s.moveTo(Math.cos(b) * r, Math.sin(b) * r) : s.lineTo(Math.cos(b) * r, Math.sin(b) * r)));
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, R * 0.32, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return extrude(s, 0.22, c, 0.03);
  };
  const a = gear(0.85, 14, BLUE), b = gear(0.52, 9, NAVY), c = gear(0.38, 7, SKY);
  a.position.set(-0.45, 0.2, 0);
  b.position.set(0.95, -0.55, 0.05);
  c.position.set(0.85, 0.85, -0.1);
  const g = group(a, b, c);
  g.rotation.set(-0.15, -0.45, 0);
  return {
    object: g,
    tick(t) {
      a.rotation.z = t * 0.5;
      b.rotation.z = -t * 0.5 * (14 / 9) + 0.17;
      c.rotation.z = -t * 0.5 * (14 / 7) + 0.3;
    },
  };
}

// IT services: a server rack with blinking status lights
function rack() {
  const g = group();
  const leds = [];
  for (let i = 0; i < 4; i++) {
    const u = box(2.1, 0.42, 1.2, NAVY, 0.06);
    u.position.y = -0.75 + i * 0.5;
    const vent = box(1.1, 0.08, 0.02, MID, 0.02);
    vent.position.set(-0.3, u.position.y, 0.61);
    g.add(u, vent);
    for (let j = 0; j < 3; j++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: BLUE }));
      l.position.set(0.55 + j * 0.16, u.position.y, 0.62);
      g.add(l);
      leds.push(l);
    }
  }
  const top = box(2.3, 0.08, 1.35, SKY, 0.04);
  top.position.y = 1.25;
  g.add(top);
  g.rotation.set(0.25, -0.55, 0);
  const on = new THREE.Color(BLUE), off = new THREE.Color(0x1d4372), ok = new THREE.Color(0x7fe0b0);
  return {
    object: g,
    tick(t) {
      leds.forEach((l, i) => l.material.color.copy(i % 3 === 2 ? ok : Math.sin(t * (4 + (i % 5)) + i * 3) > 0 ? on : off));
      g.rotation.y = -0.55 + Math.sin(t * 0.35) * 0.25;
    },
  };
}

// retail: a shopping bag with a swinging price tag
function bag() {
  const body = box(1.5, 1.7, 0.7, BLUE, 0.08);
  const handle = torus(0.38, 0.05, NAVY, Math.PI);
  handle.position.y = 0.85;
  const band = box(1.52, 0.18, 0.72, NAVY, 0.04);
  band.position.y = 0.55;
  const hole = torus(0.04, 0.012, NAVY);
  hole.position.x = -0.18;
  const tag = group(box(0.5, 0.3, 0.04, WHITE, 0.06), hole);
  tag.position.set(-0.6, -0.55, 0);
  const swing = group(link(V(0, 0, 0), V(-0.42, -0.5, 0), NAVY, 0.008), tag);
  swing.position.set(0.3, 1.2, 0.4);
  const g = group(body, handle, band, swing);
  g.rotation.set(0.1, -0.45, 0);
  return {
    object: g,
    tick(t) {
      swing.rotation.z = Math.sin(t * 2) * 0.25;
      g.position.y = Math.sin(t * 1.2) * 0.06;
      g.rotation.y = -0.45 + Math.sin(t * 0.5) * 0.3;
    },
  };
}

// healthcare: a medical cross that beats over a heartbeat line drawing itself
function cross() {
  const c = extrude(poly([[-0.25, 0.75], [0.25, 0.75], [0.25, 0.25], [0.75, 0.25], [0.75, -0.25], [0.25, -0.25], [0.25, -0.75], [-0.25, -0.75], [-0.25, -0.25], [-0.75, -0.25], [-0.75, 0.25], [-0.25, 0.25]]), 0.3, BLUE, 0.08);
  c.position.y = 0.35;
  const path = new THREE.CatmullRomCurve3([[-1.8, -1], [-0.8, -1], [-0.55, -0.6], [-0.3, -1.45], [-0.05, -0.75], [0.15, -1], [1.8, -1]].map(([x, y]) => V(x, y, 0.3)), false, 'catmullrom', 0.1);
  const tubeGeo = new THREE.TubeGeometry(path, 200, 0.035, 8, false);
  const line = new THREE.Mesh(tubeGeo, gloss(NAVY));
  const ring = pulseRing(0.95, 1.0);
  ring.position.y = 0.35;
  const g = group(c, line, ring);
  const total = tubeGeo.index.count;
  return {
    object: g,
    tick(t) {
      const beat = (t * 0.8) % 1;
      c.scale.setScalar(1 + (beat < 0.12 ? Math.sin((beat / 0.12) * Math.PI) * 0.08 : 0));
      ring.scale.setScalar(1 + beat * 0.6);
      ring.material.opacity = (1 - beat) * 0.6;
      let n = Math.floor(total * clamp01((t * 0.4) % 1.25));
      n -= n % 3;
      tubeGeo.setDrawRange(0, n);
      c.rotation.y = Math.sin(t * 0.7) * 0.4;
    },
  };
}

// ---------- services ----------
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

// ---------- resources ----------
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

// ---------- other pages ----------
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

// ---------- hub pages ----------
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

// solutions overview: a compass needle settling on a new heading, one per kind of team
function compass() {
  const face = cyl(1.2, 1.2, 0.12, WHITE);
  face.rotation.x = Math.PI / 2;
  const rim = torus(1.22, 0.07, NAVY);
  const ticks = [...Array(8)].map((_, i) => {
    const a = (i * Math.PI) / 4, b = box(0.07, i % 2 ? 0.12 : 0.24, 0.04, i % 2 ? SKY : NAVY, 0.02);
    b.position.set(Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0.08);
    b.rotation.z = -a;
    return b;
  });
  const north = extrude(poly([[0, 0.85], [0.13, 0], [-0.13, 0]]), 0.05, BLUE, 0.02);
  north.position.y = 0.42;
  const south = extrude(poly([[0, -0.85], [0.13, 0], [-0.13, 0]]), 0.05, NAVY, 0.02);
  south.position.y = -0.42;
  const needle = group(north, south);
  needle.position.z = 0.12;
  const hub = ball(0.1, WHITE);
  hub.position.z = 0.18;
  const g = group(face, rim, ...ticks, needle, hub);
  const heads = [0.4, -1.3, 2.2, -2.5, 1.1];
  return {
    object: g,
    tick(t) {
      const n = Math.floor(t / 2.6), u = (t % 2.6) / 2.6;
      const a = heads[(n + heads.length - 1) % heads.length], b = heads[n % heads.length];
      needle.rotation.z = a + (b - a) * (1 - Math.exp(-7 * u) * Math.cos(11 * u));
      g.rotation.set(-0.25 + Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.4) * 0.25, 0);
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

// ---------- customers ----------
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

// ---------- company ----------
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

export const SCENES = {
  // hub pages
  modules, compass, roadmap, books,
  // customers and company
  trophy, truck, bell, badge, mail,
  // products
  funnel, scorecard, clock, stars, stairs, chat,
  // solutions
  chart, orbit, tree, teamGrid, blocks, towers, gears, rack, bag, cross,
  // services
  rocket, migrate, coins, cap, buoy,
  // resources
  pages, lens, timeline, merge, calendar,
  // other pages
  stack, picker, hub, scale, rings, shield,
  globe: () => globe(),
  'globe-india': () => globe('india'),
  'globe-united-states': () => globe('united-states'),
  'globe-canada': () => globe('canada'),
};
