import * as THREE from 'three';
import { heartShape } from './bus.js';
import { Kit } from './kit.js';
import { makeRng } from './util.js';

const POOL = 70, SPARKS = 160;

/** Lays trails of hearts along every road, then shows only the nearby ones. */
export class Hearts {
  constructor(world) {
    this.world = world;
    const rng = makeRng(world.location.seed + 77);
    this.bySegment = new Map(world.network.segments.map((seg) => [seg, this.#trail(seg, rng)]));

    const shape = (color, low) => {
      const g = new THREE.ExtrudeGeometry(heartShape(0.82), { depth: 0.22, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 3, curveSegments: 7 });
      g.translate(0, 0, -0.11);
      return new Kit().add(g, color, { low }).geometry();
    };
    const mat = (e) => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#ffd5dd', emissive: e, emissiveIntensity: 0.55 });
    this.meshes = [new THREE.InstancedMesh(shape('#ff4a6e', '#dd1540'), mat('#a80f34'), POOL), new THREE.InstancedMesh(shape('#ffd84a', '#f2960f'), mat('#a86a00'), 16)];
    this.group = new THREE.Group();
    this.meshes.forEach((m) => { m.frustumCulled = false; m.castShadow = true; this.group.add(m); });

    // One point cloud covers the halo behind hearts, collection sparkles and dust.
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const n = POOL + 16 + SPARKS, geo = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['tint', 4], ['size', 1]]) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size), size));
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: new THREE.CanvasTexture(c) }, px: { value: 1000 } },
      vertexShader: 'attribute vec4 tint;attribute float size;varying vec4 c;uniform float px;void main(){c=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size*px/-m.z;}',
      fragmentShader: 'varying vec4 c;uniform sampler2D map;void main(){gl_FragColor=c*vec4(1.,1.,1.,texture2D(map,gl_PointCoord).a);}',
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    this.group.add(this.points);
    this.sparks = []; this.reset();
  }
  #trail(seg, rng) {
    const out = [], W = 5.6;
    let s = seg.id === this.world.network.start.id ? 48 : 16, lat = 0;
    while (s < seg.length - 20) {
      // Short trails with quiet stretches between them, so there is time to look around.
      const n = 4 + Math.floor(rng() * 2), kind = Math.floor(rng() * 3), to = (rng() * 2 - 1) * W, a = rng() * 6.28;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), d = s + i * 5.5;
        const l = kind === 0 ? to : kind === 1 ? lat + (to - lat) * u : Math.sin(a + u * 3.5) * W * 0.8;
        if (d < seg.length - 6) out.push(this.#place(seg, d, l, false));
        if (i === n - 1) lat = l;
      }
      s += n * 5.5 + 30;
      if (rng() < 0.25 && s < seg.length - 25) out.push(this.#place(seg, s, (rng() < 0.5 ? -1 : 1) * 6.3, true));
      s += 30 + rng() * 26;
    }
    return out;
  }
  #place(seg, s, lat, gold) {
    // Right after a fork, trails lead outwards so that following them never swaps roads.
    if (seg.siblings.length && s < 110) {
      const side = seg.siblings[0].at(60).x > seg.at(60).x ? -1 : 1;
      lat = side * (1.5 + Math.abs(lat) * 0.7);
    }
    const p = seg.offset(s, lat);
    return { x: p.x, y: this.world.terrain.base(p.x, p.z) + (gold ? 2.1 : 1.7), z: p.z, s, gold, taken: false };
  }
  reset() { for (const l of this.bySegment.values()) for (const h of l) h.taken = false; this.sparks.length = 0; }

  dispose() { this.points.material.uniforms.map.value.dispose(); this.points.material.dispose(); this.meshes.forEach((m) => m.material.dispose()); }
  collect(segs, bus, onHeart) {
    for (const seg of segs) for (const h of this.bySegment.get(seg)) {
      if (h.taken) continue;
      const dx = h.x - bus.x, dz = h.z - bus.z;
      // The bus is long, so measure from its nearest point along its heading.
      const f = Math.max(-3, Math.min(3, dx * bus.dx + dz * bus.dz));
      if ((dx - bus.dx * f) ** 2 + (dz - bus.dz * f) ** 2 < 2.5 ** 2) {
        h.taken = true; onHeart(h);
        for (let i = 0; i < (h.gold ? 22 : 11); i++) {
          const a = Math.random() * 6.28, v = 3 + Math.random() * 5;
          this.#spark(h.x, h.y, h.z, Math.sin(a) * v + bus.dx * 9, 3 + Math.random() * 6, Math.cos(a) * v + bus.dz * 9, 0.7, 1.1, h.gold ? [1, 0.8, 0.2] : [1, 0.45, 0.6]);
        }
      }
    }
  }
  #spark(x, y, z, vx, vy, vz, life, size, color, dust = false) {
    if (this.sparks.length >= SPARKS) this.sparks.shift();
    this.sparks.push({ x, y, z, vx, vy, vz, life, max: life, size, color, dust });
  }
  dust(x, y, z) { this.#spark(x, y + 0.3, z, (Math.random() - 0.5) * 1.5, 0.8 + Math.random(), (Math.random() - 0.5) * 1.5, 0.9, 2.6, [0.96, 0.84, 0.6], true); }

  update(dt, t, segs, focus, facing) {
    const near = [];
    for (const seg of segs) for (const h of this.bySegment.get(seg)) {
      if (h.taken) continue;
      const d = Math.hypot(h.x - focus.x, h.z - focus.z);
      const ahead = (h.x - focus.x) * facing.x + (h.z - focus.z) * facing.z;
      if (d < 210 && ahead > -9) near.push([d, h, Math.min(1, (ahead + 9) / 5)]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const { position, tint, size } = this.points.geometry.attributes, counts = [0, 0];
    const m = (this.m ??= new THREE.Object3D());
    let p = 0;
    for (const [d, h, shrink] of near) {
      const k = h.gold ? 1 : 0, mesh = this.meshes[k];
      if (counts[k] >= mesh.instanceMatrix.count) continue;
      const y = h.y + Math.sin(t * 2.6 + h.s * 0.35) * 0.18;
      m.position.set(h.x, y, h.z); m.rotation.y = Math.sin(t * 1.8 + h.s * 0.12) * 0.75;
      m.scale.setScalar((h.gold ? 1.35 : 1) * Math.min(1, (210 - d) / 30) * shrink);
      m.updateMatrix(); mesh.setMatrixAt(counts[k]++, m.matrix);
      position.setXYZ(p, h.x, y, h.z); tint.setXYZW(p, 1, h.gold ? 0.95 : 0.9, h.gold ? 0.6 : 0.92, 0.5 + 0.18 * Math.sin(t * 5 + h.s)); size.setX(p++, (h.gold ? 5 : 3.7) * shrink);
    }
    this.meshes.forEach((mesh, i) => { mesh.count = counts[i]; mesh.instanceMatrix.needsUpdate = true; });
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (!s.dust) s.vy -= 13 * dt;
      const f = s.life / s.max;
      position.setXYZ(p, s.x, s.y, s.z); tint.setXYZW(p, ...s.color, s.dust ? f * 0.4 : f); size.setX(p++, s.size * (s.dust ? 1.8 - f : 0.5 + f * 0.5));
    }
    this.points.geometry.setDrawRange(0, p);
    position.needsUpdate = tint.needsUpdate = size.needsUpdate = true;
  }
}
