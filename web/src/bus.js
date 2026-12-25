import * as THREE from 'three';
import { Kit, glow, paint } from './kit.js';

export function heartShape(size = 1) {
  const s = new THREE.Shape(), k = size;
  s.moveTo(0, -0.95 * k);
  s.bezierCurveTo(-0.35 * k, -0.6 * k, -1.05 * k, -0.15 * k, -1.05 * k, 0.38 * k);
  s.bezierCurveTo(-1.05 * k, 0.98 * k, -0.28 * k, 1.12 * k, 0, 0.5 * k);
  s.bezierCurveTo(0.28 * k, 1.12 * k, 1.05 * k, 0.98 * k, 1.05 * k, 0.38 * k);
  s.bezierCurveTo(1.05 * k, -0.15 * k, 0.35 * k, -0.6 * k, 0, -0.95 * k);
  return s;
}

/** The orange sightseeing bus. Faces -z; its origin is on the ground. */
export function makeBus() {
  const bus = new THREE.Group(), body = new THREE.Group();
  const k = new Kit(), O = '#f0602a', D = '#c93d17', GLASS = '#a8e4f5', CREAM = '#fff0cf';
  k.round(3.1, 1.75, 7, 0.42, O, { p: [0, 1.35, 0], low: '#bb3413' });
  k.round(2.95, 1.7, 6.7, 0.45, '#f4743a', { p: [0, 2.6, 0.05], low: O });
  k.round(3.14, 0.22, 7.04, 0.1, CREAM, { p: [0, 1.75, 0] });
  k.round(3.2, 0.42, 7.25, 0.2, D, { p: [0, 0.75, 0] });
  k.round(2.8, 0.3, 6.3, 0.15, '#f98b4c', { p: [0, 3.48, 0.05], low: O });
  for (const x of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.round(0.1, 0.85, 1.15, 0.05, GLASS, { p: [x * 1.46, 2.55, -2.2 + i * 1.5], low: '#5fbfe0' });
    k.round(0.5, 0.16, 0.16, 0.06, D, { p: [x * 1.75, 2.45, -2.9] });
    k.round(0.14, 0.7, 0.45, 0.06, '#8fd7ea', { p: [x * 2, 2.35, -2.9] });
    k.round(0.55, 0.42, 0.12, 0.06, '#ff4b4b', { p: [x * 1.08, 1.32, 3.5] });
    k.round(0.55, 0.42, 0.12, 0.06, '#fff6c9', { p: [x * 1.08, 1.32, -3.5] });
    k.box(0.1, 0.1, 5.2, CREAM, { p: [x * 1.15, 3.95, 0.2] });
    for (const z of [-2.2, 0.2, 2.6]) k.box(0.1, 0.4, 0.1, CREAM, { p: [x * 1.15, 3.6, z] });
  }
  k.round(2.3, 0.95, 0.12, 0.06, GLASS, { p: [0, 2.6, 3.38], low: '#5fbfe0' });
  k.round(2.5, 1.05, 0.12, 0.06, GLASS, { p: [0, 2.6, -3.28], low: '#5fbfe0' });
  k.round(1.1, 0.36, 0.1, 0.04, CREAM, { p: [0, 0.95, 3.62], low: '#f3dca9' });
  // Luggage up front on the roof rack.
  k.round(1.1, 0.5, 0.8, 0.12, '#3fa7a0', { p: [-0.45, 3.95, -1.9] });
  k.round(0.8, 0.42, 1, 0.12, '#f6c244', { p: [0.62, 3.9, -1.7] });
  k.add(new THREE.CylinderGeometry(0.2, 0.2, 1.9, 10).rotateZ(Math.PI / 2), '#c0588f', { p: [0, 3.86, -0.85] });
  body.add(k.mesh(paint));
  const deco = new Kit();
  const heart = new THREE.ExtrudeGeometry(heartShape(0.85), { depth: 0.08, bevelEnabled: false, curveSegments: 10 });
  deco.add(heart.rotateX(-Math.PI / 2), '#ffe9ef', { p: [0, 3.66, 1.45], low: '#ffe9ef' });
  deco.add(new THREE.ExtrudeGeometry(heartShape(0.62), { depth: 0.1, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), '#f2385a', { p: [0, 3.69, 1.45], low: '#f2385a' });
  body.add(deco.mesh(paint, false));
  bus.add(body);

  const wheels = [];
  const wk = new Kit();
  wk.add(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 16).rotateZ(Math.PI / 2), '#33302f', { low: '#262322' });
  for (const x of [-0.27, 0.27]) {
    wk.add(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 8).rotateZ(Math.PI / 2), '#f3e6cc', { p: [x, 0, 0] });
    wk.box(0.08, 0.5, 0.12, '#b9a88a', { p: [x, 0, 0], centered: true });
  }
  const wheelMesh = wk.mesh(paint);
  for (const [x, z] of [[-1.35, -2.2], [1.35, -2.2], [-1.35, 2.2], [1.35, 2.2]]) {
    const pivot = new THREE.Group(), w = wheelMesh.clone();
    pivot.position.set(x, 0.62, z);
    pivot.add(w); bus.add(pivot);
    wheels.push({ pivot, w, front: z < 0 });
  }
  let bounce = 0;
  return {
    group: bus,
    hop() { bounce = 1; },
    update(dt, t, { speed, steer, pitch, roll }) {
      bounce = Math.max(0, bounce - dt * 3.5);
      const pop = Math.sin(bounce * Math.PI) * 0.06;
      body.position.y = Math.sin(t * 9) * 0.035 * Math.min(1, speed / 8) + pop;
      body.scale.set(1 + pop * 0.5, 1 - pop * 0.5 + pop, 1 + pop * 0.5);
      body.rotation.z = steer * 0.09;
      bus.rotation.x = pitch; bus.rotation.z = roll;
      for (const { pivot, w, front } of wheels) {
        w.rotation.x -= (speed * dt) / 0.62;
        if (front) pivot.rotation.y = -steer * 0.5;
      }
    },
  };
}
export { glow };
