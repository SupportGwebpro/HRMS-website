// Small WebGL scene on the right of inner-page heroes. InnerPage.astro loads it lazily, one per page.
// data-art names a scene in hero-scenes.js (or "mark", the logo). The page reads fine without it:
// no WebGL adds .art--flat (CSS orb); reduced motion renders one still frame.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBubble } from './models.js';
import { SCENES, SKY } from './hero-scenes.js';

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

const BUILD = { ...SCENES, mark };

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
  // Measure the scene across its loop once, then fit it to the free part of the canvas
  // (the upper right when a card covers the lower left), so nothing is cut off at the edges.
  const box = new THREE.Box3(), part = new THREE.Box3();
  for (let t = 0; t <= 12; t += 0.4) {
    m.tick(t);
    m.object.updateMatrixWorld(true);
    part.setFromObject(m.object);
    if (!part.isEmpty()) box.union(part);
  }
  const bc = box.getCenter(new THREE.Vector3()), bs = box.getSize(new THREE.Vector3());
  let fit = 1;
  const place = () => {
    const hh = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z, hw = hh * cam.aspect;
    const side = lifted && innerWidth > 900;
    // free region in world units: [x0, x1] x [y0, y1]
    const [x0, x1, y0, y1] = side ? [-0.22 * hw, 0.84 * hw, 0.02 * hh, 0.86 * hh] : [-0.86 * hw, 0.86 * hw, -0.82 * hh, 0.82 * hh];
    fit = Math.min(side ? 0.9 : 1, (x1 - x0) / Math.max(bs.x, 0.01), (y1 - y0) / Math.max(bs.y, 0.01));
    tilt.position.set((x0 + x1) / 2 - bc.x * fit, (y0 + y1) / 2 - bc.y * fit, 0);
  };
  place();

  let px = 0, py = 0, tx = 0, ty = 0, intro = reduce ? 1 : 0;
  const draw = t => {
    m.tick(t);
    tilt.rotation.set(ty * 0.18, tx * 0.3, 0);
    tilt.scale.setScalar(fit * (0.72 + 0.28 * intro));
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
    const t = Math.max(0, (now - t0) / 1000); // a frame timestamp can predate t0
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
