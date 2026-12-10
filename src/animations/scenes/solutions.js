// Solution pages (role, size, industry) and the solutions overview.
// Scene contract and shared helpers: ./kit.js
import * as THREE from 'three';
import { BLUE, gloss, box, ball, cyl, torus, group, extrude, poly, UP, V, link, clamp01, ease, cycle, pulseRing, starShape, lineCard, NAVY, SKY, WHITE, MID } from './kit.js';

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

export { chart, orbit, tree, teamGrid, blocks, towers, gears, rack, bag, cross, compass };
