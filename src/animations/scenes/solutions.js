// Solution pages (role, size, industry) and the solutions overview.
// Scene contract and shared helpers: ./kit.js
// On /solutions/[id]/ a stat card covers the lower left, so the focal action sits upper / right.
// Each loop is offset so the reduced-motion still frame (t = 1.2) shows the finished state.
import * as THREE from 'three';
import { BLUE, NAVY, SKY, WHITE, gloss, glass, metal, box, ball, cyl, torus, group, extrude, poly, V, link, clamp01, ease, easeBack, spring, plinth, chip, bob, pulseRing } from './kit.js';

// ---------- private helpers ----------
const TAU = Math.PI * 2;
// seconds into a loop of `period`, shifted by `off`
const phase = (t, period, off = 0) => (((t + off) % period) + period) % period;
const easeOut = x => 1 - (1 - clamp01(x)) ** 3;
// a scale that never collapses to zero
const S = x => Math.max(0.001, x);
// 0..1 ramp over [a, a + d]
const win = (u, a, d) => clamp01((u - a) / d);
// 0..1..0 bump over [a, a + d]
const bump = (u, a, d) => (u > a && u < a + d ? Math.sin(((u - a) / d) * Math.PI) : 0);
// swap a mesh's material (dropping the one the kit helper made)
const recolor = (m, mat) => {
  m.material.dispose();
  m.material = mat;
  return m;
};
const glassBox = (w, h, d, r = 0.08, o) => recolor(box(w, h, d, SKY, r), glass(SKY, o));
// move a mesh's geometry so its min edge on `ax` sits at the origin (scale grows from there)
const anchor = (m, ax = 'y') => {
  m.geometry.computeBoundingBox();
  const v = [0, 0, 0];
  v['xyz'.indexOf(ax)] = -m.geometry.boundingBox.min[ax];
  m.geometry.translate(...v);
  return m;
};
// avatar: rounded body + head sharing one material; origin at the feet, about 0.48 tall
const person = (c = NAVY) => {
  const body = box(0.3, 0.26, 0.2, c, 0.1);
  body.position.y = 0.13;
  const head = recolor(ball(0.1, c), body.material);
  head.position.y = 0.38;
  return group(body, head);
};
const paint = (p, mat) => p.children.forEach(k => (k.material = mat));
const CHECK = poly([[-0.45, 0.05], [-0.15, -0.28], [0.45, 0.32], [0.33, 0.44], [-0.15, -0.04], [-0.33, 0.17]]);
// round status badge with a check, facing the camera
const badge = (r = 0.12, c = BLUE) => {
  const disc = cyl(r, r, 0.05, c, 40);
  disc.rotation.x = Math.PI / 2;
  const tick = extrude(CHECK, 0.06, WHITE, 0.02);
  tick.scale.setScalar(r * 1.25);
  tick.position.z = 0.035;
  return group(disc, tick);
};
// walk a polyline by fraction of its length
const polyline = pts => {
  const segs = pts.slice(1).map((p, k) => p.distanceTo(pts[k]));
  const L = segs.reduce((a, b) => a + b, 0);
  return (f, out) => {
    let s = clamp01(f) * L;
    for (let k = 0; k < segs.length; k++) {
      if (s <= segs[k] || k === segs.length - 1) return out.lerpVectors(pts[k], pts[k + 1], segs[k] ? Math.min(1, s / segs[k]) : 1);
      s -= segs[k];
    }
    return out;
  };
};
// a flat ring that expands and fades over w = 0..1
const ripple = (ring, w, grow = 1.2, alpha = 0.55) => {
  ring.scale.setScalar(1 + w * grow);
  ring.material.opacity = w > 0 && w < 1 ? (1 - w) * alpha : 0;
};

// business owners: KPI bars climb past a target line, then an approval chip pops with a check
function chart() {
  const P = 7.5, OFF = 1.2, H = [0.6, 0.9, 0.75, 1.3], X = [-0.78, -0.26, 0.26, 0.78];
  const board = glassBox(2.3, 1.55, 0.04, 0.12);
  board.position.set(0, -0.27, -0.45);
  const grid = [0.4, 0.8].map(y => {
    const l = box(2.0, 0.018, 0.012, WHITE, 0.006);
    l.position.set(0, -1.05 + y, -0.42);
    return l;
  });
  const target = box(2.06, 0.024, 0.02, BLUE, 0.01);
  target.position.set(0, -1.05 + 1.1, -0.41);
  const bars = H.map((h, i) => {
    const m = anchor(box(0.34, h, 0.34, i === 3 ? BLUE : NAVY, 0.07));
    m.position.set(X[i], -1.05, 0.05);
    return m;
  });
  const marker = ball(0.08, WHITE);
  marker.position.set(X[3], 0, 0.05);
  const g = group(plinth(1.45), board, ...grid, target, ...bars, marker);
  g.rotation.x = 0.3;
  const pill = chip(0.9);
  pill.position.set(0.62, 1.12, 0.4);
  const ok = badge(0.13);
  ok.position.set(1.25, 1.12, 0.45);
  return {
    object: group(g, pill, ok),
    tick(t) {
      const u = phase(t, P, OFF), out = 1 - ease(win(u, 6.5, 0.7));
      bars.forEach((b, i) => (b.scale.y = S(easeBack(win(u, 0.15 + i * 0.18, 0.8)) * out * (1 + Math.sin(t * 1.6 + i) * 0.025))));
      marker.position.y = -1.05 + H[3] * bars[3].scale.y + 0.08 + (1 - easeOut(win(u, 1.2, 0.5))) * 0.4;
      marker.scale.setScalar(S(easeBack(win(u, 1.2, 0.4)) * out));
      pill.scale.setScalar(S(easeBack(win(u, 1.5, 0.5)) * out));
      ok.scale.setScalar(S(spring(win(u, 1.85, 0.8)) * out));
      bob(pill, t, 0.035, 1.3);
      bob(ok, t, 0.035, 1.3, 0.4);
      g.rotation.y = -0.35 + Math.sin(t * 0.35) * 0.2;
    },
  };
}

// HR managers: each employee around the ring syncs into one shared record, which fills up
function orbit() {
  const P = 7.2, OFF = 2.8, N = 6, R = 1.4, FY = -0.64, SEG = P / N;
  const disc = recolor(cyl(1.62, 1.62, 0.04, SKY, 96), glass(SKY, { opacity: 0.3 }));
  disc.position.y = FY - 0.03;
  const ring = torus(R, 0.01, NAVY);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = FY + 0.002;
  // the record: a profile card with photo, fields, a slot on top and a completeness bar
  const halo = glassBox(1.3, 1.6, 0.03, 0.14);
  halo.position.z = -0.16;
  const card = box(1.0, 1.3, 0.08, WHITE, 0.08);
  const photo = cyl(0.17, 0.17, 0.04, BLUE);
  photo.rotation.x = Math.PI / 2;
  photo.position.set(0, 0.3, 0.05);
  const fields = [[0.04, 0.62], [-0.12, 0.46], [-0.26, 0.54]].map(([y, w]) => {
    const l = box(w, 0.06, 0.02, SKY, 0.03);
    l.position.set(-0.31 + w / 2, y, 0.05);
    return l;
  });
  const slot = box(0.34, 0.05, 0.06, NAVY, 0.025);
  slot.position.y = 0.67;
  const track = box(0.7, 0.07, 0.02, SKY, 0.035);
  track.position.set(0, -0.47, 0.05);
  const fill = anchor(box(0.7, 0.07, 0.03, BLUE, 0.035), 'x');
  fill.position.set(-0.35, -0.47, 0.055);
  const record = group(halo, card, photo, ...fields, slot, track, fill);
  record.position.set(0, 0.42, 0);
  const tpl = person(NAVY), navy = tpl.children[0].material, blue = gloss(BLUE);
  const ppl = [...Array(N)].map((_, i) => {
    const p = tpl.clone(), a = Math.PI / 6 + (i * TAU) / N;
    p.position.set(Math.sin(a) * R, FY, Math.cos(a) * R);
    return p;
  });
  const dot = ball(0.06, BLUE);
  const g = group(disc, ring, record, ...ppl, dot);
  const from = V(0, 0, 0), to = V(0, 0, 0);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), i = Math.min(N - 1, Math.floor(u / SEG)), lu = u - i * SEG;
      ppl.forEach((p, j) => {
        paint(p, j < i || (j === i && lu > 0.15) ? blue : navy);
        p.position.y = FY + (j === i ? 0.12 * bump(lu, 0, 0.5) : 0);
      });
      bob(record, t, 0.04, 1.1);
      const drain = 1 - ease(win(u, 0, 0.4));
      fill.scale.x = S(Math.max(drain, (i + ease(win(lu, 0.85, 0.3))) / N));
      record.scale.setScalar(1 + 0.05 * bump(lu, 0.85, 0.35));
      // the data drop arcs over the card and into the slot on top
      from.copy(ppl[i].position).y += 0.3;
      to.set(0, record.position.y + 0.74, 0);
      const f = ease(win(lu, 0.2, 0.65));
      dot.position.lerpVectors(from, to, f).y += Math.sin(f * Math.PI) * 0.45;
      dot.scale.setScalar(S(Math.min(1, f * 6, (1 - f) * 6)));
      g.rotation.set(0.22, -0.2 + Math.sin(t * 0.3) * 0.2, 0);
    },
  };
}

// department heads: an org chart where an approval travels down from the lead to each team member
function tree() {
  const P = 7.5, OFF = 4.4, LY = 0.72, TY = -0.55, X = [-0.95, 0, 0.95], Z = -0.1, JY = 0.05;
  const board = glassBox(3.0, 2.45, 0.04, 0.18);
  board.position.set(0, 0.08, -0.22);
  const cardT = box(0.62, 0.66, 0.06, WHITE, 0.08);
  const node = (x, y, who) => {
    const p = who.clone();
    p.scale.setScalar(0.95);
    p.position.set(0, -0.27, 0.06);
    const n = group(cardT.clone(), p);
    n.position.set(x, y, 0);
    return n;
  };
  const lead = node(0, LY, person(BLUE));
  const navyP = person(NAVY);
  const team = X.map(x => node(x, TY, navyP));
  const rods = [link(V(0, LY - 0.33, Z), V(0, JY, Z)), link(V(X[0], JY, Z), V(X[2], JY, Z)), ...X.map(x => link(V(x, JY, Z), V(x, TY + 0.33, Z)))];
  const jt = ball(0.03, NAVY);
  const joints = X.map(x => {
    const j = jt.clone();
    j.position.set(x, JY, Z);
    return j;
  });
  const paths = X.map(x => polyline([V(0, LY - 0.33, Z), V(0, JY, Z), V(x, JY, Z), V(x, TY + 0.33, Z)]));
  const token = box(0.18, 0.12, 0.06, BLUE, 0.04);
  const bt = badge(0.11);
  const badges = X.map(x => {
    const b = bt.clone();
    b.position.set(x + 0.27, TY + 0.3, 0.08);
    return b;
  });
  const g = group(board, ...rods, ...joints, lead, ...team, token, ...badges);
  const ST = X.map((_, i) => 0.3 + i * 2.2);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), out = 1 - ease(win(u, 6.95, 0.45));
      let vis = 0, leadPulse = 0;
      ST.forEach((s, i) => {
        if (u > s && u < s + 1.45) {
          paths[i](ease(win(u, s, 1.3)), token.position);
          vis = Math.min(1, (u - s) / 0.15, (s + 1.45 - u) / 0.15);
        }
        leadPulse += bump(u, s, 0.4);
        team[i].scale.setScalar(1 + 0.06 * bump(u, s + 1.3, 0.4));
        badges[i].scale.setScalar(S(easeBack(win(u, s + 1.3, 0.45)) * out));
      });
      token.scale.setScalar(S(vis));
      lead.scale.setScalar(1 + 0.05 * leadPulse);
      g.rotation.set(0.1, -0.25 + Math.sin(t * 0.35) * 0.2, 0);
    },
  };
}

// small teams (20 to 100): spreadsheet rows lift out one by one and turn into profile cards on the team board
function teamGrid() {
  const P = 8, OFF = 2.8, N = 6, SR = 0.3, BR = -0.3;
  // left: the spreadsheet being retired, a glass sheet with a header row and 6 rows of cells
  const sheet = group(glassBox(1.3, 1.75, 0.04, 0.1));
  sheet.position.set(-0.82, 0.08, -0.3);
  sheet.rotation.y = SR;
  const idxT = box(0.14, 0.15, 0.03, SKY, 0.03), cellT = box(0.42, 0.15, 0.03, WHITE, 0.03), headT = box(0.42, 0.15, 0.03, NAVY, 0.03);
  const COLS = [[-0.47, idxT], [-0.15, cellT], [0.31, cellT]];
  COLS.forEach(([x], c) => {
    const h = (c ? headT : idxT).clone();
    h.position.set(x + (c ? 0.06 : 0), 0.7, 0.03);
    sheet.add(h);
  });
  const lineT = box(1.14, 0.008, 0.01, WHITE, 0.004);
  const rowY = k => 0.48 - k * 0.22;
  for (let k = 0; k <= N; k++) {
    const l = lineT.clone();
    l.position.set(0, rowY(k) + 0.11, 0.025);
    sheet.add(l);
  }
  sheet.updateMatrix();
  const idxOn = gloss(BLUE), idxOff = idxT.material;
  const rows = [...Array(N)].map((_, k) => {
    const cells = COLS.map(([x, m], c) => {
      const cl = m.clone();
      cl.position.x = x + (c ? 0.06 : 0);
      return cl;
    });
    const r = group(...cells);
    r.userData = { home: V(0, rowY(k), 0.05).applyMatrix4(sheet.matrix), idx: cells[0] };
    r.rotation.y = SR;
    return r;
  });
  // right: the team board, 2 x 3 profile cards (avatar on a navy disc, name and role lines)
  const board = group(glassBox(1.5, 1.75, 0.04, 0.1));
  board.position.set(0.85, 0.12, -0.3);
  board.rotation.y = BR;
  const top = box(1.3, 0.08, 0.03, NAVY, 0.04);
  top.position.set(0, 0.78, 0.03);
  board.add(top);
  board.updateMatrix();
  const cardT = box(0.62, 0.46, 0.05, WHITE, 0.06);
  const discT = cyl(0.16, 0.16, 0.02, NAVY, 40);
  discT.rotation.x = Math.PI / 2;
  const nameT = box(0.2, 0.05, 0.02, NAVY, 0.025), roleT = box(0.16, 0.04, 0.02, SKY, 0.02);
  const who = person(SKY), sky = who.children[0].material, blue = gloss(BLUE);
  const cards = [], ppl = [], spots = [];
  for (let k = 0; k < N; k++) {
    const x = (k % 2 ? 1 : -1) * 0.35, y = 0.42 - Math.floor(k / 2) * 0.55;
    const disc = discT.clone();
    disc.position.set(-0.14, 0, 0.035);
    const p = who.clone();
    p.scale.setScalar(0.55);
    p.position.set(-0.14, -0.14, 0.07);
    const name = nameT.clone();
    name.position.set(0.14, 0.05, 0.035);
    const role = roleT.clone();
    role.position.set(0.12, -0.05, 0.035);
    const card = group(cardT.clone(), disc, p, name, role);
    card.position.set(x, y, 0.06);
    board.add(card);
    cards.push(card);
    ppl.push(p);
    spots.push(V(x, y, 0.06).applyMatrix4(board.matrix));
  }
  const g = group(sheet, board, ...rows);
  const ST = rows.map((_, i) => 0.3 + i * 0.8);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF);
      let newest = -1;
      rows.forEach((r, i) => {
        const s = ST[i], { home, idx } = r.userData;
        const f = ease(win(u, s + 0.2, 0.85));
        const flying = u >= s && u < s + 1.05;
        if (flying) {
          // pop forward out of the sheet, arc across in front of both panels, then hand over to the card
          r.position.lerpVectors(home, spots[i], f);
          r.position.y += Math.sin(f * Math.PI) * 0.25;
          r.position.z += Math.sin(f * Math.PI) * 0.55 + 0.12 * easeOut(win(u, s, 0.2)) * (1 - f);
          r.rotation.y = SR + (BR - SR) * f;
          r.scale.setScalar(S((1 - 0.4 * f) * (1 - ease(win(u, s + 0.85, 0.2)))));
        } else {
          r.position.copy(home);
          r.rotation.y = SR;
          r.scale.setScalar(u < s ? 1 : S(ease(win(u, 7.1 + i * 0.05, 0.4))));
        }
        idx.material = flying ? idxOn : idxOff;
        if (u > s + 0.9) newest = i;
        const out = 1 - ease(win(u, 6.85 + (N - 1 - i) * 0.04, 0.35));
        cards[i].scale.setScalar(S(easeBack(win(u, s + 0.9, 0.45)) * out));
      });
      ppl.forEach((p, i) => paint(p, i === newest ? blue : sky));
      g.rotation.set(0.12, Math.sin(t * 0.3) * 0.15, 0);
    },
  };
}

// mid-size (100 to 1,000): modules stack into a stepped hierarchy, then the structure is signed off
function blocks() {
  const P = 8, OFF = 1.8, B = 0.44, SP = 0.5, LV = B + 0.01, Y0 = -1.05 + B / 2 + 0.005;
  const slots = [];
  for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) slots.push([x * SP, Y0, z * SP, (x + z) & 1 ? SKY : WHITE]);
  for (const z of [-0.5, 0.5]) for (const x of [-0.5, 0.5]) slots.push([x * SP, Y0 + LV, z * SP, NAVY]);
  slots.push([0, Y0 + 2 * LV, 0, BLUE]);
  const tpl = {};
  const cubes = slots.map(([x, y, z, c]) => {
    const m = (tpl[c] ??= box(B, B, B, c, 0.08)).clone();
    m.userData = { x, y, z };
    return m;
  });
  const ST = cubes.map((_, i) => (i < 9 ? 0.1 + i * 0.08 : i < 13 ? 1.0 + (i - 9) * 0.1 : 1.6));
  const ring = pulseRing(0.62, 0.66);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -1.035;
  const g = group(plinth(1.45), ...cubes, ring);
  const pill = chip(0.85);
  pill.position.set(0.75, 1.05, 0.3);
  const ok = badge(0.12);
  ok.position.set(1.32, 1.05, 0.35);
  return {
    object: group(g, pill, ok),
    tick(t) {
      const u = phase(t, P, OFF), out = 1 - ease(win(u, 6.6, 0.6));
      cubes.forEach((c, i) => {
        const f = win(u, ST[i], 0.5), gone = ease(win(u, 6.8 + (cubes.length - 1 - i) * 0.04, 0.3));
        c.position.set(c.userData.x, c.userData.y + (1 - easeOut(f)) * 0.7, c.userData.z);
        c.scale.setScalar(S(easeBack(f) * (1 - gone)));
      });
      ripple(ring, win(u, 2.1, 1.1), 0.9);
      pill.scale.setScalar(S(easeBack(win(u, 2.3, 0.5)) * out));
      ok.scale.setScalar(S(spring(win(u, 2.6, 0.8)) * out));
      bob(pill, t, 0.035, 1.3);
      bob(ok, t, 0.035, 1.3, 0.4);
      g.rotation.set(0.42, -0.62 + Math.sin(t * 0.3) * 0.2, 0);
    },
  };
}

// enterprise (1,000+): sites across the campus report in to HQ in turn, and HQ lights up floor by floor
function towers() {
  const P = 7.2, OFF = 1.0, BASE = -1.05, SEG = 1.8;
  // [x, z, height, width, colour]; the first is HQ
  const T = [[0.05, -0.25, 1.9, 0.52, NAVY], [-0.85, 0.1, 1.05, 0.42, WHITE], [0.95, -0.45, 1.25, 0.42, SKY], [-0.3, 0.7, 0.62, 0.42, SKY], [0.72, 0.55, 0.85, 0.42, WHITE]];
  const winGeo = new THREE.BoxGeometry(1, 0.05, 0.012);
  const winLight = gloss(SKY), winDark = gloss(NAVY), winLit = gloss(BLUE, { emissive: BLUE, emissiveIntensity: 0.35 });
  const g = group(plinth(1.5));
  const hqWins = [];
  const tops = T.map(([x, z, h, w, c], k) => {
    const tw = anchor(box(w, h, w, c, 0.05));
    tw.position.set(x, BASE, z);
    g.add(tw);
    for (let y = 0.2; y < h - 0.12; y += 0.22) {
      const front = new THREE.Mesh(winGeo, k ? winDark : winLight);
      front.scale.x = w * 0.68;
      front.position.set(x, BASE + y, z + w / 2 + 0.006);
      const side = front.clone();
      side.rotation.y = Math.PI / 2;
      side.position.set(x + w / 2 + 0.006, BASE + y, z);
      g.add(front, side);
      if (!k) hqWins.push([front, side]);
    }
    return V(x, BASE + h, z);
  });
  const cap = box(0.56, 0.08, 0.56, BLUE, 0.03);
  cap.position.copy(tops[0]).y += 0.04;
  const mast = recolor(cyl(0.012, 0.012, 0.28, WHITE, 12), metal());
  mast.position.copy(tops[0]).y += 0.22;
  const beacon = ball(0.045, BLUE);
  beacon.position.copy(tops[0]).y += 0.38;
  const hub = V(tops[0].x, tops[0].y + 0.08, tops[0].z);
  const dotT = ball(0.045, BLUE);
  const lineMat = gloss(NAVY, { transparent: true, opacity: 0.35 });
  const sats = tops.slice(1).map(p => {
    const from = V(p.x, p.y + 0.05, p.z);
    const curve = new THREE.QuadraticBezierCurve3(from, V((from.x + hub.x) / 2, Math.max(from.y, hub.y) + 0.5, (from.z + hub.z) / 2), hub);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.009, 6, false), lineMat);
    const roof = dotT.clone();
    roof.position.copy(from);
    g.add(tube, roof);
    return { curve, roof };
  });
  const pulse = ball(0.055, BLUE);
  const ring = pulseRing(0.12, 0.15);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(hub).y += 0.01;
  g.add(cap, mast, beacon, pulse, ring);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), i = Math.min(sats.length - 1, Math.floor(u / SEG)), lu = u - i * SEG;
      sats.forEach((s, k) => s.roof.scale.setScalar(0.7 + 0.6 * (k === i ? bump(lu, 0, 0.45) : 0)));
      const f = ease(win(lu, 0.15, 0.95));
      sats[i].curve.getPoint(f, pulse.position);
      pulse.scale.setScalar(S(lu > 0.15 && lu < 1.1 ? Math.min(1, f * 8, (1 - f) * 8) : 0));
      const since = lu - 1.1;
      ripple(ring, win(since, 0, 0.8), 3, 0.7);
      beacon.scale.setScalar(1 + 0.5 * bump(since, 0, 0.4));
      hqWins.forEach((pair, j) => {
        const lit = since > j * 0.05 && since < j * 0.05 + 0.55;
        pair[0].material = pair[1].material = lit ? winLit : winLight;
      });
      g.rotation.set(0.3, -0.5 + Math.sin(t * 0.3) * 0.22, 0);
    },
  };
}

// manufacturing: meshing gears index forward one shift at a time; each completed shift is safety-checked
function gears() {
  const P = 7.5, OFF = 0.5, NA = 14, NB = 9, RA = 0.6, RB = 0.36, D = 0.14, PHI = 0.55;
  const gearMesh = (R, n, c, lighten) => {
    const s = new THREE.Shape(), step = TAU / n;
    for (let k = 0; k < n; k++) {
      const a = k * step;
      [[R, a], [R + D, a + step * 0.18], [R + D, a + step * 0.45], [R, a + step * 0.63]].forEach(([r, b], j) => (k + j === 0 ? s.moveTo(Math.cos(b) * r, Math.sin(b) * r) : s.lineTo(Math.cos(b) * r, Math.sin(b) * r)));
    }
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, R * 0.3, 0, TAU, true);
    s.holes.push(hole);
    if (lighten)
      for (let k = 0; k < 5; k++) {
        const h = new THREE.Path(), a = (k * TAU) / 5;
        h.absarc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.14, 0, TAU, true);
        s.holes.push(h);
      }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 24 });
    geo.translate(0, 0, -0.09); // centre on z only, so the gear turns about its true axis
    return new THREE.Mesh(geo, gloss(c));
  };
  const A = gearMesh(RA, NA, BLUE, true), B = gearMesh(RB, NB, NAVY, false);
  A.position.set(-0.5, -0.1, 0);
  B.position.set(-0.5 + Math.cos(PHI) * (RA + RB + D), -0.1 + Math.sin(PHI) * (RA + RB + D), 0);
  // phase the gears so a tooth of A sits in a gap of B along the line between centres
  const stepA = TAU / NA, stepB = TAU / NB, ratio = NA / NB;
  const rA0 = PHI - 0.315 * stepA, rB0 = PHI + Math.PI - 0.815 * stepB;
  const axleMat = metal();
  const hubs = [[A, 0.2], [B, 0.14]].flatMap(([gm, r]) => {
    const axle = recolor(cyl(0.09, 0.09, 0.42, WHITE, 24), axleMat);
    const capM = recolor(cyl(r, r, 0.05, WHITE, 40), axleMat);
    axle.rotation.x = capM.rotation.x = Math.PI / 2;
    axle.position.set(gm.position.x, gm.position.y, -0.08);
    capM.position.set(gm.position.x, gm.position.y, 0.15);
    return [axle, capM];
  });
  const housing = glassBox(2.9, 2.3, 0.04, 0.18);
  housing.position.set(0.05, 0, -0.3);
  // shift rota: day, swing, night; the puck marks the running shift
  const SX = [-0.1, 0.38, 0.86], SY = -1.2;
  const shifts = [WHITE, SKY, NAVY].map((c, k) => {
    const m = box(0.44, 0.14, 0.08, c, 0.05);
    m.position.set(SX[k], SY, 0.05);
    return m;
  });
  const puck = ball(0.08, BLUE);
  puck.position.z = 0.2;
  // safety shield with a check
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.5);
  sh.quadraticCurveTo(0.2, 0.42, 0.4, 0.4);
  sh.lineTo(0.4, 0.05);
  sh.quadraticCurveTo(0.38, -0.32, 0, -0.52);
  sh.quadraticCurveTo(-0.38, -0.32, -0.4, 0.05);
  sh.lineTo(-0.4, 0.4);
  sh.quadraticCurveTo(-0.2, 0.42, 0, 0.5);
  const shield = extrude(sh, 0.08, WHITE, 0.03);
  shield.scale.setScalar(0.6);
  const tick = extrude(CHECK, 0.06, BLUE, 0.02);
  tick.scale.setScalar(0.32);
  tick.position.z = 0.05;
  const guard = group(shield, tick);
  guard.position.set(1.25, -0.35, 0.15);
  const ring = pulseRing(0.32, 0.35);
  ring.position.set(1.25, -0.35, 0.05);
  const g = group(housing, A, B, ...hubs, ...shifts, puck, guard, ring);
  const ST = [0.4, 2.9, 5.4], DUR = 1.1;
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), cyc = Math.floor((t + OFF) / P);
      let steps = 0, frac = 0;
      ST.forEach(s => {
        const f = win(u, s, DUR);
        if (f >= 1) steps++;
        else if (f > 0) frac = ease(f);
      });
      const adv = (cyc * 3 + steps + frac) * 3 * stepA;
      A.rotation.z = rA0 - adv;
      B.rotation.z = rB0 + adv * ratio;
      const a = steps % 3, b = (steps + 1) % 3;
      puck.position.x = SX[a] + (SX[b] - SX[a]) * frac;
      puck.position.y = SY + 0.18 + Math.sin(frac * Math.PI) * (b < a ? 0.35 : 0.15);
      let pulse = 0, w = 0;
      ST.forEach(s => {
        pulse += bump(u, s + DUR, 0.45);
        if (u > s + DUR && u < s + DUR + 1) w = u - s - DUR;
      });
      tick.scale.setScalar(0.32 * (1 + 0.3 * pulse));
      ripple(ring, w, 1.2, 0.5);
      bob(guard, t, 0.04, 1.1);
      g.rotation.set(0.12, -0.3 + Math.sin(t * 0.3) * 0.18, 0);
    },
  };
}

// IT services: remote team members dock onto project servers and each server's utilisation fills
function rack() {
  const P = 7.5, OFF = 3.2, Y = [0, 1, 2].map(i => -1.05 + 0.27 + i * 0.56), L = [0.62, 0.86, 0.74], RX = -0.15;
  const unitT = box(1.6, 0.5, 1.0, NAVY, 0.07);
  const trackT = box(0.72, 0.07, 0.02, SKY, 0.035);
  const fillT = anchor(box(0.72, 0.07, 0.03, BLUE, 0.035), 'x');
  const slotT = cyl(0.12, 0.12, 0.02, SKY, 32);
  slotT.rotation.x = Math.PI / 2;
  const ledOff = gloss(SKY), ledOn = new THREE.MeshBasicMaterial({ color: BLUE });
  const ledT = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), ledOff);
  const g = group(plinth(1.4));
  const fills = [], leds = [];
  Y.forEach(y => {
    const unit = unitT.clone();
    unit.position.set(RX, y, 0);
    const track = trackT.clone();
    track.position.set(RX + 0.35, y, 0.515);
    const fill = fillT.clone();
    fill.position.set(RX - 0.01, y, 0.52);
    const slot = slotT.clone();
    slot.position.set(RX - 0.4, y, 0.505);
    const led = ledT.clone();
    led.position.set(RX - 0.67, y, 0.51);
    g.add(unit, track, fill, slot, led);
    fills.push(fill);
    leds.push(led);
  });
  const top = recolor(box(1.66, 0.05, 1.06, WHITE, 0.025), metal());
  top.position.set(RX, Y[2] + 0.28, 0);
  g.add(top);
  const tpl = person(NAVY), blueMat = gloss(BLUE);
  paint(tpl, blueMat);
  const ppl = Y.map(() => tpl.clone());
  g.add(...ppl);
  const ST = Y.map((_, i) => 0.8 + i * 1.8);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), out = 1 - ease(win(u, 6.8, 0.5));
      ppl.forEach((p, i) => {
        const f = ease(win(u, ST[i], 1.0));
        // from the queue on the right, arcing in front of the rack to the dock on the left
        p.position.set(1.35 + (RX - 0.4 - 1.35) * f, Y[i] - 0.12, 0.35 + 0.25 * f + Math.sin(f * Math.PI) * 0.25);
        if (f === 0) p.position.y += Math.sin(t * 1.4 + i) * 0.04;
        p.scale.setScalar(S(0.5 * easeBack(win(u, 0.2 + i * 0.15, 0.4)) * out));
        const docked = u > ST[i] + 0.95;
        leds[i].material = docked && out > 0.5 ? ledOn : ledOff;
        fills[i].scale.x = S(L[i] * ease(win(u, ST[i] + 0.95, 0.8)) * out * (1 + Math.sin(t * 1.7 + i) * 0.02));
      });
      g.rotation.set(0.28, -0.42 + Math.sin(t * 0.3) * 0.18, 0);
    },
  };
}

// retail: the weekly roster fills, seasonal hires stack onto peak days, and the bag's tag swings with each
function bag() {
  const P = 8, OFF = 1.8, BX = 0.42, STAFF = [2, 2, 3, 3, 4], SEASON = [0, 1, 1, 2, 2];
  const board = glassBox(1.75, 1.4, 0.04, 0.12);
  board.position.set(BX, 0.42, -0.35);
  const header = box(1.5, 0.1, 0.03, WHITE, 0.04);
  header.position.set(BX, 1.0, -0.32);
  const navyB = box(0.22, 0.13, 0.05, NAVY, 0.04), blueB = box(0.22, 0.13, 0.05, BLUE, 0.04);
  const base = [], extra = [];
  STAFF.forEach((n, c) => {
    for (let k = 0; k < n + SEASON[c]; k++) {
      const m = (k < n ? navyB : blueB).clone();
      m.position.set(BX + (c - 2) * 0.3, -0.12 + k * 0.16, -0.3);
      (k < n ? base : extra).push(m);
    }
  });
  // the bag on the plinth, with a tag hanging from the front handle
  const body = box(0.9, 1.0, 0.48, BLUE, 0.08);
  body.position.y = 0.5;
  const band = box(0.92, 0.1, 0.5, NAVY, 0.03);
  band.position.y = 0.8;
  const handleT = torus(0.2, 0.03, NAVY, Math.PI);
  const handles = [-0.12, 0.12].map(z => {
    const h = handleT.clone();
    h.position.set(0, 1.0, z);
    return h;
  });
  const hole = torus(0.025, 0.008, NAVY);
  hole.position.set(-0.08, 0, 0.02);
  const tag = group(box(0.26, 0.16, 0.03, WHITE, 0.05), hole);
  tag.position.set(0.03, -0.42, 0.18);
  const swing = group(link(V(0, 0, 0), V(0.03, -0.34, 0.18), NAVY, 0.007), tag);
  swing.position.set(0.14, 1.14, 0.12);
  const bagG = group(body, band, ...handles, swing);
  bagG.position.set(-0.68, -1.05, 0.35);
  const g = group(plinth(1.45), board, header, ...base, ...extra, bagG);
  const SB = base.map((_, k) => 0.15 + k * 0.06), SE = extra.map((_, j) => 1.4 + j * 0.2);
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF);
      base.forEach((m, k) => m.scale.setScalar(S(easeBack(win(u, SB[k], 0.35)) * (1 - ease(win(u, 7.0 + (base.length - 1 - k) * 0.02, 0.3))))));
      let last = -1, hop = 0;
      extra.forEach((m, j) => {
        m.scale.setScalar(S(easeBack(win(u, SE[j], 0.4)) * (1 - ease(win(u, 6.8, 0.3)))));
        if (u >= SE[j]) last = SE[j];
        hop += bump(u, SE[j], 0.3);
      });
      const dt = u - last;
      swing.rotation.z = Math.sin(t * 1.6) * 0.08 + (last >= 0 ? 0.35 * Math.exp(-2.5 * dt) * Math.sin(9 * dt) : 0);
      bagG.position.y = -1.05 + 0.03 * hop;
      g.rotation.set(0.2, -0.3 + Math.sin(t * 0.3) * 0.15, 0);
    },
  };
}

// healthcare: a care marker steps round the 24-hour shift ring while credentials re-verify at each handover
function cross() {
  const P = 7.5, OFF = 0.2, R = 1.22, GAP = 0.12, ARC = TAU / 3 - GAP, STEP = TAU / 3;
  const face = recolor(cyl(1.38, 1.38, 0.03, SKY, 96), glass(SKY, { opacity: 0.3 }));
  face.rotation.x = Math.PI / 2;
  face.position.z = -0.15;
  const segs = [WHITE, SKY, NAVY].map((c, k) => {
    const m = torus(R, 0.055, c, ARC);
    m.rotation.z = Math.PI / 2 - (k + 1) * STEP + GAP / 2;
    return m;
  });
  const dotT = ball(0.022, NAVY);
  const hours = [...Array(12)].map((_, k) => {
    const d = dotT.clone(), a = (k * TAU) / 12;
    d.position.set(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0);
    return d;
  });
  const plus = extrude(poly([[-0.25, 0.75], [0.25, 0.75], [0.25, 0.25], [0.75, 0.25], [0.75, -0.25], [0.25, -0.25], [0.25, -0.75], [-0.25, -0.75], [-0.25, -0.25], [-0.75, -0.25], [-0.75, 0.25], [-0.25, 0.25]]), 0.3, BLUE, 0.08);
  plus.scale.setScalar(0.62);
  const beat = pulseRing(0.62, 0.66);
  beat.position.z = -0.12;
  const marker = ball(0.1, BLUE);
  const halo = pulseRing(0.13, 0.16);
  // credential card: avatar, two fields, verified badge
  const avatar = cyl(0.1, 0.1, 0.03, NAVY, 32);
  avatar.rotation.x = Math.PI / 2;
  avatar.position.set(-0.18, 0.02, 0.035);
  const fields = [[0.06, 0.26], [-0.06, 0.2]].map(([y, w]) => {
    const l = box(w, 0.05, 0.02, SKY, 0.025);
    l.position.set(-0.03 + w / 2, y, 0.03);
    return l;
  });
  const ok = badge(0.1);
  ok.position.set(0.33, 0.21, 0.05);
  const card = group(box(0.7, 0.46, 0.05, WHITE, 0.06), avatar, ...fields, ok);
  card.position.set(1.0, 0.95, 0.5);
  card.rotation.y = -0.2;
  const g = group(face, ...segs, ...hours, beat, plus, marker, halo);
  return {
    object: group(g, card),
    tick(t) {
      const u = phase(t, P, OFF), cyc = Math.floor((t + OFF) / P), k = Math.min(2, Math.floor(u / 2.5)), lu = u - k * 2.5;
      const a = Math.PI / 2 - STEP / 2 - (cyc * 3 + k + ease(win(lu, 0, 1.0))) * STEP;
      marker.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      halo.position.copy(marker.position);
      ripple(halo, win(lu, 1.0, 0.8), 2, 0.7);
      ok.scale.setScalar(1 + 0.3 * bump(lu, 1.0, 0.45));
      const hb = phase(t, 1.25), w = hb / 1.25;
      plus.scale.setScalar(0.62 * (1 + 0.05 * (bump(hb, 0, 0.14) + 0.6 * bump(hb, 0.2, 0.14))));
      ripple(beat, w, 0.75, 0.45);
      plus.rotation.y = Math.sin(t * 0.6) * 0.3;
      bob(card, t, 0.04, 1.2);
      g.rotation.set(0.12, -0.15 + Math.sin(t * 0.3) * 0.18, 0);
    },
  };
}

// solutions overview: the compass needle swings to role, size, then industry, lifting each tile in turn
function compass() {
  const P = 7.8, OFF = 0.7, SEG = P / 3, DIR = [0.62, 2.5, -1.57], RT = 1.52;
  const face = cyl(1.0, 1.0, 0.1, WHITE, 96);
  face.rotation.x = Math.PI / 2;
  const rim = torus(1.0, 0.06, NAVY);
  const inner = torus(0.82, 0.01, SKY);
  inner.position.z = 0.06;
  const ticks = [...Array(8)].map((_, i) => {
    const a = (i * Math.PI) / 4, b = box(0.06, i % 2 ? 0.1 : 0.2, 0.03, i % 2 ? SKY : NAVY, 0.015);
    b.position.set(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.07);
    b.rotation.z = -a;
    return b;
  });
  const north = extrude(poly([[0, 0.72], [0.11, 0], [-0.11, 0]]), 0.04, BLUE, 0.02);
  north.position.y = 0.36;
  const south = extrude(poly([[0, -0.72], [0.11, 0], [-0.11, 0]]), 0.04, NAVY, 0.02);
  south.position.y = -0.36;
  const needle = group(north, south);
  needle.position.z = 0.11;
  const hub = recolor(ball(0.08, WHITE), metal());
  hub.position.z = 0.16;
  const lens = recolor(cyl(0.96, 0.96, 0.015, SKY, 96), glass(SKY, { opacity: 0.18 }));
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.23;
  // three tiles: role (a person), size (rising bars), industry (buildings)
  const tileWhite = gloss(WHITE), tileBlue = gloss(BLUE), inkNavy = gloss(NAVY), inkWhite = gloss(WHITE);
  const icons = [
    () => {
      const p = person(NAVY);
      p.scale.setScalar(0.6);
      p.position.y = -0.15;
      return p;
    },
    () =>
      group(
        ...[0.12, 0.2, 0.28].map((h, i) => {
          const b = anchor(box(0.08, h, 0.04, NAVY, 0.02));
          b.position.set((i - 1) * 0.11, -0.14, 0);
          return b;
        }),
      ),
    () => {
      const a = box(0.14, 0.28, 0.04, NAVY, 0.02), b = box(0.12, 0.16, 0.04, NAVY, 0.02);
      a.position.set(-0.05, 0, 0);
      b.position.set(0.09, -0.06, 0);
      return group(a, b);
    },
  ];
  const tiles = DIR.map((d, k) => {
    const body = recolor(box(0.54, 0.54, 0.1, WHITE, 0.1), tileWhite);
    const icon = icons[k]();
    icon.position.z += 0.07;
    const ink = [];
    icon.traverse(o => o.isMesh && ink.push(recolor(o, inkNavy)));
    const tile = group(body, icon);
    tile.position.set(Math.cos(d) * RT, Math.sin(d) * RT, 0.05);
    tile.userData = { body, ink };
    return tile;
  });
  const g = group(face, rim, inner, ...ticks, needle, hub, lens, ...tiles);
  const turn = (a, b) => ((((b - a) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
  return {
    object: g,
    tick(t) {
      const u = phase(t, P, OFF), k = Math.min(2, Math.floor(u / SEG)), lu = u - k * SEG, prev = (k + 2) % 3;
      needle.rotation.z = DIR[prev] - Math.PI / 2 + turn(DIR[prev], DIR[k]) * spring(win(lu, 0, 1.4));
      tiles.forEach((tile, j) => {
        const on = j === k && lu > 0.45, fading = j === prev && lu < 0.35;
        const lift = j === k ? easeBack(win(lu, 0.45, 0.5)) : j === prev ? 1 - ease(win(lu, 0, 0.35)) : 0;
        tile.position.z = 0.05 + 0.18 * lift;
        tile.scale.setScalar(1 + 0.12 * lift);
        tile.userData.body.material = on || fading ? tileBlue : tileWhite;
        tile.userData.ink.forEach(m => (m.material = on || fading ? inkWhite : inkNavy));
      });
      g.rotation.set(-0.12 + Math.sin(t * 0.5) * 0.04, Math.sin(t * 0.35) * 0.2, 0);
    },
  };
}

export { chart, orbit, tree, teamGrid, blocks, towers, gears, rack, bag, cross, compass };
