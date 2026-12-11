// Fixed WebGL stage behind the page. Ported from the design file.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const root = document.documentElement;
const fail = () => { root.classList.add('no-gl'); root.classList.remove('gl-ready'); document.querySelectorAll('.ochips').forEach(c => c.remove()); };

function start(build) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('gl');
  // phones: no MSAA and a lower pixel ratio, the main GPU costs on a small screen
  const coarse = matchMedia('(pointer:coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: coarse ? 'default' : 'high-performance' }); } catch (e) { return fail(); }
  if (!renderer.getContext()) return fail();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(); });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa9ddfb, 1.2); rim.position.set(-4, -1, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); camera.position.set(0, 0, 12);
  const VIS_H = 2 * 12 * Math.tan(THREE.MathUtils.degToRad(15));

  // the 3D object (rings or the ActyvateHR mark)
  const group = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
  const model = build(THREE);
  spin.add(model.object); tilt.add(spin); group.add(tilt); scene.add(group);

  const stages = [...document.querySelectorAll('[data-stage]')].map(el => ({ el, name: el.dataset.stage, anchor: el.querySelector('[data-anchor]'), fill: parseFloat(el.dataset.fill) || .88 }));
  const heroStage = stages.find(s => s.name === 'hero');
  const chipsFront = document.getElementById('chips-front'), chipsBack = document.getElementById('chips-back');
  const chips = [...document.querySelectorAll('[data-chip]')];
  const v3 = new THREE.Vector3();

  let W = 1, H = 1, visW = 1;
  // chip sizes are read once per resize, not every frame (reading them after style writes forced a reflow per frame)
  let chipSize = [];
  const sizeChips = () => { chipSize = chips.map(c => [c.offsetWidth, c.offsetHeight]); };
  function resize() { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.25 : 1.75)); sizeChips(); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); visW = VIS_H * camera.aspect; }
  resize(); addEventListener('resize', resize);

  let px = 0, py = 0, tx = 0, ty = 0;
  if (matchMedia('(hover:hover)').matches && !reduce) addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const cur = { x: 0, y: 0, s: 0.0001, sep: 0 };
  let first = true, last = performance.now(), t0 = performance.now(), spinY = 0;
  const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function target() {
    let best = null, bestV = 0, near = null, nearD = Infinity;
    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      const v = Math.min(H, r.bottom) - Math.max(0, r.top);
      if (v > bestV) { bestV = v; best = s; }
      const d = r.top > H ? r.top - H : (r.bottom < 0 ? -r.bottom : 0);
      if (d < nearD) { nearD = d; near = s; }
    }
    const s = best || near;
    const a = s.anchor.getBoundingClientRect();
    const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
    const isRec = s.name === 'record';
    const pxPerUnit = s.fill * Math.min(a.width / (isRec ? 3.4 : 3.05), a.height / 2.55);
    let sep = 0;
    if (isRec) sep = 1 - smooth(0.08, 0.72, window.__rec || 0);
    return { s, visible: bestV > 0, x: (sx / W - .5) * visW, y: -(sy / H - .5) * VIS_H, scale: pxPerUnit * VIS_H / H, sep, halfWpx: a.width / 2 / pxPerUnit };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const tg = target();
    if (!tg.visible && !first) return;            // covered by a sheet: skip the GPU work
    const k = reduce || first ? 1 : 1 - Math.exp(-dt * 7);
    cur.x += (tg.x - cur.x) * k; cur.y += (tg.y - cur.y) * k; cur.s += (tg.scale - cur.s) * k;
    cur.sep += (tg.sep - cur.sep) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
    first = false;

    const intro = reduce ? 1 : easeOutExpo(Math.min(1, (now - t0) / 1800));
    group.position.set(cur.x, cur.y, 0);
    group.scale.setScalar(cur.s * (0.82 + 0.18 * intro));

    const spread = Math.min(1.55, Math.max(0.9, tg.halfWpx - 1.05)), e = cur.sep;
    model.update(e, spread);

    if (!reduce) { spinY += dt * (0.22 - 0.12 * e); tx += (px - tx) * (1 - Math.exp(-dt * 3)); ty += (py - ty) * (1 - Math.exp(-dt * 3)); }
    // the mark sways so it stays readable; rings spin all the way round
    spin.rotation.y = (model.sway ? Math.sin(spinY * 1.6) * 0.5 : spinY) + (1 - intro) * -1.4;
    tilt.rotation.set(0.42 + ty * 0.16, tx * 0.22, -0.18);

    renderer.render(scene, camera);
    if (!root.classList.contains('gl-ready')) root.classList.add('gl-ready');

    // lifecycle chips orbit the 3D mark in the hero only
    const hero = heroStage.el.getBoundingClientRect();
    const heroVis = Math.max(0, Math.min(1, (hero.bottom - H * 0.35) / (H * 0.4)));
    const chipIn = reduce ? 1 : smooth(0.55, 1, (now - t0) / 1800 - 0.1);
    const op = (heroVis * chipIn).toFixed(3);
    chipsFront.style.opacity = op; chipsBack.style.opacity = op;
    if (heroVis > 0.01) {
      const narrow = W < 640, rx = narrow ? 1.5 : 1.7, rz = narrow ? 1.1 : 1.3;
      const base = reduce ? 0 : now / 1000 * 0.12;
      chips.forEach((c, i) => {
        const th = base + i * (Math.PI * 2 / chips.length) + 0.4;
        v3.set(Math.cos(th) * rx, Math.sin(th) * 0.22 + (i % 2 ? 0.55 : -0.55) * 0.55, Math.sin(th) * rz);
        v3.multiplyScalar(cur.s * (0.82 + 0.18 * intro)).add(group.position);
        const z = v3.z; v3.project(camera);
        const sx = (v3.x * .5 + .5) * W, sy = (-v3.y * .5 + .5) * H;
        const want = z > 0 ? chipsFront : chipsBack;
        if (c.parentNode !== want) want.appendChild(c);
        const zn = z / (cur.s * rz), depth = Math.max(0, Math.min(1, (zn + 1) / 2));
        const [cw, chh] = chipSize[i], cx = Math.min(W - cw - 12, Math.max(12, sx - cw / 2));
        c.style.transform = `translate3d(${cx.toFixed(1)}px,${(sy - chh / 2).toFixed(1)}px,0) scale(${(0.88 + 0.12 * depth).toFixed(3)})`;
        c.style.opacity = smooth(-0.55, 0.15, zn).toFixed(3);
      });
    }
  }
  requestAnimationFrame(frame);
}

export function initStage(build) {
  try { start(build); } catch (e) { console.error(e); fail(); }
}
