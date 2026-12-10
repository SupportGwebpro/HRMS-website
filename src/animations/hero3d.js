// Small WebGL scene on the right of inner-page heroes. InnerPage.astro loads it lazily, one per page.
// Variants (data-art): stack, orbit, globe, pages, shield, mark. The page reads fine without it:
// no WebGL adds .art--flat (CSS orb); reduced motion renders one still frame.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildBubble } from './models.js';

const BLUE = 0x00a3f9, NAVY = 0x12325b, SKY = 0xa9ddfb, WHITE = 0xf7fbff;
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.08, ...o });

// Three slabs with module tiles: the platform and its modules.
function stack() {
  const g = new THREE.Group();
  const geo = new RoundedBoxGeometry(2.3, 0.2, 1.6, 6, 0.1);
  const slabs = [gloss(NAVY), gloss(WHITE, { roughness: 0.15 }), gloss(BLUE)].map((m, i) => {
    const s = new THREE.Mesh(geo, m);
    s.position.y = (i - 1) * 0.62;
    g.add(s);
    return s;
  });
  const tileGeo = new RoundedBoxGeometry(0.5, 0.12, 0.5, 4, 0.05);
  const tiles = [[-0.6, -0.3, WHITE], [0.05, -0.3, SKY], [0.7, -0.3, WHITE], [-0.6, 0.35, SKY], [0.05, 0.35, WHITE], [0.7, 0.35, NAVY]].map(([x, z, c]) => {
    const t = new THREE.Mesh(tileGeo, gloss(c));
    t.position.set(x, 0, z);
    g.add(t);
    return t;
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

// A core with people orbiting on two rings: teams and roles.
function orbit() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 64), gloss(BLUE));
  g.add(core);
  const dots = [];
  [[1.25, 0.35, 0.2, 3, 0.5], [1.75, -0.5, -0.35, 4, -0.32]].forEach(([r, rx, rz, n, speed], k) => {
    const ring = new THREE.Group();
    ring.rotation.set(Math.PI / 2 + rx, 0, rz);
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 160), new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.22 })));
    for (let i = 0; i < n; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(k ? 0.16 : 0.2, 32, 32), gloss(i % 2 ? WHITE : NAVY));
      d.userData = { r, a: (i / n) * Math.PI * 2, speed };
      ring.add(d);
      dots.push(d);
    }
    g.add(ring);
  });
  g.rotation.set(0.1, 0, 0);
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

// Dotted globe with pulsing pins on India, the US and Canada.
function globe() {
  const g = new THREE.Group();
  const R = 1.2, N = 1500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: NAVY, size: 0.042, transparent: true, opacity: 0.85 })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.97, 64, 64), gloss(0xcfe6fa, { roughness: 0.3 })));
  const at = (lat, lon) => {
    const p = THREE.MathUtils.degToRad(90 - lat), l = THREE.MathUtils.degToRad(lon + 180);
    return new THREE.Vector3(-Math.sin(p) * Math.cos(l), Math.cos(p), Math.sin(p) * Math.sin(l)).multiplyScalar(R);
  };
  const halos = [[21, 78], [39, -98], [56, -106]].map(([lat, lon]) => {
    const p = at(lat, lon);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 24), gloss(BLUE, { emissive: BLUE, emissiveIntensity: 0.35 }));
    pin.position.copy(p);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.135, 48), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    halo.position.copy(p.clone().multiplyScalar(1.01));
    halo.lookAt(p.clone().multiplyScalar(2));
    g.add(pin, halo);
    return halo;
  });
  g.rotation.set(0.35, 0, 0.12);
  return {
    object: g,
    tick(t) {
      g.rotation.y = 2.2 + t * 0.16;
      halos.forEach((h, i) => {
        const k = (t * 0.6 + i / 3) % 1;
        h.scale.setScalar(1 + k * 2.4);
        h.material.opacity = 1 - k;
      });
    },
  };
}

// Three floating documents: guides, posts, templates.
function pages() {
  const g = new THREE.Group();
  const cardGeo = new RoundedBoxGeometry(1.5, 1.95, 0.06, 4, 0.03);
  const lineGeo = new RoundedBoxGeometry(1, 0.08, 0.02, 2, 0.01);
  const cards = [[-0.8, 0.2, -0.5, 0.22, SKY], [0.8, -0.1, -0.3, -0.2, NAVY], [0, 0, 0.2, 0.03, WHITE]].map(([x, y, z, rz, c], i) => {
    const card = new THREE.Group();
    card.add(new THREE.Mesh(cardGeo, gloss(c)));
    const ink = c === NAVY ? 0x3b5f8f : c === WHITE ? 0xcfe0f0 : 0xffffff;
    [0.6, 0.36, 0.16, -0.04, -0.24, -0.44].forEach((ly, k) => {
      const l = new THREE.Mesh(lineGeo, gloss(k ? ink : BLUE));
      l.scale.x = k ? 1 - (k % 2) * 0.3 : 0.55;
      l.position.set(-0.5 + l.scale.x / 2, ly, 0.04);
      card.add(l);
    });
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

// A shield with a check mark and an orbit ring: trust and security.
function shield() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.1);
  s.bezierCurveTo(0.45, 0.95, 0.8, 0.9, 0.95, 0.85);
  s.lineTo(0.95, 0.1);
  s.bezierCurveTo(0.95, -0.55, 0.45, -0.95, 0, -1.15);
  s.bezierCurveTo(-0.45, -0.95, -0.95, -0.55, -0.95, 0.1);
  s.lineTo(-0.95, 0.85);
  s.bezierCurveTo(-0.8, 0.9, -0.45, 0.95, 0, 1.1);
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 6, curveSegments: 48 });
  body.center();
  const ck = new THREE.Shape();
  [[-0.45, 0], [-0.12, -0.33], [0.46, 0.25], [0.34, 0.37], [-0.12, -0.09], [-0.33, 0.12]].forEach(([x, y], i) => (i ? ck.lineTo(x, y) : ck.moveTo(x, y)));
  const check = new THREE.ExtrudeGeometry(ck, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 4 });
  check.center();
  const g = new THREE.Group(), inner = new THREE.Group();
  const cm = new THREE.Mesh(check, gloss(WHITE));
  cm.position.z = 0.24;
  inner.add(new THREE.Mesh(body, gloss(BLUE)), cm);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.03, 16, 160), gloss(NAVY));
  ring.rotation.set(1.25, 0.25, 0);
  g.add(inner, ring);
  return {
    object: g,
    tick(t) {
      inner.rotation.y = Math.sin(t * 0.7) * 0.45;
      inner.position.y = Math.sin(t * 1.2) * 0.06;
      ring.rotation.z = t * 0.3;
    },
  };
}

// The ActyvateHR mark.
function mark() {
  const m = buildBubble(THREE);
  m.update(0, 1);
  m.object.rotation.set(0, 0, 0);
  const g = new THREE.Group();
  g.add(m.object);
  g.scale.setScalar(1.15);
  return {
    object: g,
    tick(t) {
      m.object.rotation.y = Math.sin(t * 0.8) * 0.5;
      m.object.rotation.x = Math.sin(t * 0.55) * 0.1;
      m.object.position.y = Math.sin(t * 1.1) * 0.06;
    },
  };
}

const BUILD = { stack, orbit, globe, pages, shield, mark };

export function initArt(el) {
  const canvas = el.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = () => el.classList.add('art--flat');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return flat();
  }
  if (!renderer.getContext()) return flat();
  canvas.addEventListener('webglcontextlost', e => (e.preventDefault(), el.classList.remove('art--ready'), flat()));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(SKY, 1.1);
  rim.position.set(-4, -1, -3);
  scene.add(key, rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  const m = (BUILD[el.dataset.art] || mark)();
  const tilt = new THREE.Group();
  tilt.add(m.object);
  scene.add(tilt);
  // a card floats over the lower left: lift the object up and right so both read.
  // On narrow screens the card sits below the canvas instead, so the object stays centred.
  const lifted = el.querySelector('.art__float') !== null;
  const place = () => (lifted && innerWidth > 900 ? tilt.position.set(0.95, 0.95, 0) : tilt.position.set(0, 0, 0));
  place();

  let px = 0, py = 0, tx = 0, ty = 0, intro = reduce ? 1 : 0;
  const draw = t => {
    m.tick(t);
    tilt.rotation.set(ty * 0.18, tx * 0.3, 0);
    tilt.scale.setScalar((lifted && innerWidth > 900 ? 0.72 : 1) * (0.72 + 0.28 * intro));
    renderer.render(scene, cam);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.position.set(0, 0, cam.aspect < 1 ? 9 / Math.pow(cam.aspect, 0.7) : 9);
    cam.updateProjectionMatrix();
    place();
  };
  size();
  new ResizeObserver(() => (size(), reduce && draw(1.2))).observe(canvas);
  draw(reduce ? 1.2 : 0);
  el.classList.add('art--ready');
  if (reduce) return;

  if (matchMedia('(hover:hover)').matches) {
    addEventListener('pointermove', e => ((px = (e.clientX / innerWidth) * 2 - 1), (py = (e.clientY / innerHeight) * 2 - 1)), { passive: true });
  }
  const t0 = performance.now();
  let last = t0, raf = 0, on = true;
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 3);
    tx += (px - tx) * k;
    ty += (py - ty) * k;
    const t = (now - t0) / 1000;
    intro = 1 - Math.pow(2, -8 * Math.min(1, t / 1.4));
    draw(t);
  };
  // stop rendering once the hero scrolls away
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) {
      on = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!e.isIntersecting && on) {
      on = false;
      cancelAnimationFrame(raf);
    }
  }).observe(el);
  raf = requestAnimationFrame(loop);
}
