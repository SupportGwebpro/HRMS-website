// 3D object for the scroll stage. The builder returns { object, sway, update(e, spread) }.
// e = separation, 1 = apart (start of the "one record" stage), 0 = joined.

// The ActyvateHR mark: a chat-bubble C with a person inside.
// Geometry follows the logo SVG (viewBox centre 52,50, radius 52), scaled to radius 1.
export function buildBubble(THREE) {
  const deg = d => (d * Math.PI) / 180;
  const RI = 30 / 52; // inner hole radius
  const OPEN = 42; // half-angle of the C opening, degrees

  const c = new THREE.Shape();
  c.moveTo(Math.cos(deg(OPEN)), Math.sin(deg(OPEN)));
  c.absarc(0, 0, 1, deg(OPEN), deg(360 - OPEN), false);
  c.lineTo(RI * Math.cos(deg(360 - OPEN)), RI * Math.sin(deg(360 - OPEN)));
  c.absarc(0, 0, RI, deg(360 - OPEN), deg(245), true);
  c.lineTo(-0.635, -0.654); // speech-bubble tail
  c.lineTo(RI * Math.cos(deg(210)), RI * Math.sin(deg(210)));
  c.absarc(0, 0, RI, deg(210), deg(OPEN), true);

  const head = new THREE.Shape();
  head.absarc(0, 0, 8.5 / 52, 0, Math.PI * 2, false);
  const body = new THREE.Shape();
  body.moveTo(17 / 52, 0);
  body.absellipse(0, 0, 17 / 52, 15 / 52, 0, Math.PI, false);
  body.closePath();

  const ext = (shape, depth) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 6, curveSegments: 96 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x00a3f9, roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  const navy = new THREE.MeshPhysicalMaterial({ color: 0x12325b, roughness: 0.3, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.1 });

  const ring = new THREE.Mesh(ext(c, 0.34), blue);
  const person = new THREE.Group();
  const headM = new THREE.Mesh(ext(head, 0.24), navy);
  const bodyM = new THREE.Mesh(ext(body, 0.24), navy);
  headM.position.set(0, 11 / 52, 0); // SVG head centre (52,39)
  bodyM.position.set(0, -17 / 52, 0); // SVG shoulders base y=67
  person.add(headM, bodyM);

  const object = new THREE.Group();
  object.add(ring, person);
  object.scale.setScalar(1.18);
  object.rotation.set(-0.38, 0, 0.18); // cancel most of the stage tilt so the mark reads face-on

  const qR1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0.8, 0.2));
  const qP1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, -0.9, -0.2));
  const q0 = new THREE.Quaternion();

  return {
    object,
    sway: true,
    update(e, spread) {
      ring.position.set(-spread * 0.75 * e, 0.18 * e, 0);
      person.position.set(spread * 0.75 * e, -0.18 * e, 0.12 * (1 - e));
      ring.quaternion.slerpQuaternions(q0, qR1, e);
      person.quaternion.slerpQuaternions(q0, qP1, e);
    },
  };
}
