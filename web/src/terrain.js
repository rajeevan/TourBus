import * as THREE from 'three';
import { HALF_WIDTH } from './roads.js';
import { sand } from './kit.js';
import { clamp, fbm, lerp, noise, smooth } from './util.js';

const CELL = 6;
const REACH = 70; // how far from a road we track the distance to it

/** Ground heights, ground meshes, road ribbons and water for one location. */
export class Terrain {
  constructor(location, network) {
    this.loc = location;
    const [x0, y0, x1, y1] = location.bounds;
    this.x0 = x0; this.z0 = -y1;
    this.nx = Math.ceil((x1 - x0) / CELL) + 1;
    this.nz = Math.ceil((y1 - y0) / CELL) + 1;
    this.road = this.#roadDistances(network);
    this.height = new Float32Array(this.nx * this.nz);
    this.pads = location.landmarks.filter((l) => l.pad).map((l) => ({
      x: l.at[0], z: -l.at[1], r: l.pad, out: l.slope ? l.pad + l.slope : l.pad * 1.35, island: l.island,
      h: l.island ? 1.2 : this.base(l.at[0], -l.at[1]) + (l.rise ?? 0),
    }));
    // Extra spots to keep level, for a clear view: [x, y, radius]
    for (const [x, y, r] of location.flats ?? []) this.pads.push({ x, z: -y, r, out: r * 1.35, h: this.base(x, -y) });
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      this.height[j * this.nx + i] = this.#shape(x0 + i * CELL, this.z0 + j * CELL, this.road[j * this.nx + i]);
    }
    this.group = new THREE.Group();
    this.#ground();
    network.segments.forEach((s) => this.#ribbon(s));
    this.#water();
  }

  /** Rolling height that roads follow exactly: gentle waves plus the climbs of the map. Flattens out at the water. */
  base(x, z) {
    const waves = 5 + 4.5 * Math.sin(x * 0.011 + 1) * Math.cos(z * 0.0085) + 2.6 * Math.sin(z * 0.02 + x * 0.006);
    const shore = this.loc.shore(x, -z);
    return waves * smooth(25, 170, shore) + this.#climb(x, -z) * smooth(14, 130, shore) + 0.4;
  }
  /** Height of the hills the road crosses, from the map's `climbs`: [y, height] pairs joined by smooth slopes. */
  #climb(x, y) {
    const c = this.loc.climbs;
    // Ridges run a little askew, so side roads do not mirror each other.
    const at = y + 22 * Math.sin(x * 0.006);
    const i = c.findIndex(([end]) => end > at);
    if (i <= 0) return c.at(i)[1];
    return lerp(c[i - 1][1], c[i][1], smooth(c[i - 1][0], c[i][0], at));
  }
  #shape(x, z, d) {
    const shore = this.loc.shore(x, -z);
    const base = this.base(x, z);
    const away = smooth(9, 60, d);
    let h = base + away * (fbm(x * 0.016, z * 0.016) * 17 - 4) * smooth(5, 70, shore);
    h += smooth(12, 34, d) * this.loc.relief(x, -z) * (0.75 + 0.5 * noise(x * 0.05, z * 0.05));
    for (const p of this.pads) {
      const w = smooth(p.out, p.r, Math.hypot(x - p.x, z - p.z)) * (p.island ? 1 : smooth(4, 20, d));
      if (!p.island) h = lerp(h, p.h, w);
    }
    h = lerp(-6, h, smooth(-12, 10, shore));
    for (const p of this.pads) if (p.island) h = lerp(h, p.h, smooth(p.r * 1.4, p.r, Math.hypot(x - p.x, z - p.z)));
    return h;
  }
  #roadDistances(network) {
    const out = new Float32Array(this.nx * this.nz).fill(REACH);
    const R = Math.ceil((REACH + HALF_WIDTH) / CELL);
    for (const seg of network.segments) seg.samples.forEach((p, k) => {
      if (k % 2) return;
      const w = seg.halfWidth((k / (seg.samples.length - 1)) * seg.length);
      const ci = Math.round((p.x - this.x0) / CELL), cj = Math.round((p.z - this.z0) / CELL);
      for (let j = Math.max(0, cj - R); j <= Math.min(this.nz - 1, cj + R); j++) {
        for (let i = Math.max(0, ci - R); i <= Math.min(this.nx - 1, ci + R); i++) {
          const d = Math.hypot(this.x0 + i * CELL - p.x, this.z0 + j * CELL - p.z) - w;
          if (d < out[j * this.nx + i]) out[j * this.nx + i] = d;
        }
      }
    });
    return out;
  }
  #sample(grid, x, z) {
    const fx = clamp((x - this.x0) / CELL, 0, this.nx - 1.001), fz = clamp((z - this.z0) / CELL, 0, this.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = this.nx;
    return lerp(lerp(grid[j * n + i], grid[j * n + i + 1], u), lerp(grid[(j + 1) * n + i], grid[(j + 1) * n + i + 1], u), v);
  }
  /** Height of the ground (not the road ribbon). */
  at(x, z) { return this.#sample(this.height, x, z); }
  /** Distance to the nearest road edge; negative on the road. */
  roadEdge(x, z) { return this.#sample(this.road, x, z); }

  #ground() {
    const { nx, nz, height } = this;
    const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
    const n = new THREE.Vector3(), c = new THREE.Color();
    const pal = Object.fromEntries(Object.entries(this.loc.ground).map(([k, v]) => [k, new THREE.Color(v)]));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = this.x0 + i * CELL, z = this.z0 + j * CELL;
      const l = height[k - (i > 0 ? 1 : 0)], r = height[k + (i < nx - 1 ? 1 : 0)];
      const u = height[k - (j > 0 ? nx : 0)], d = height[k + (j < nz - 1 ? nx : 0)];
      n.set(l - r, 2 * CELL, u - d).normalize();
      pos.set([x, height[k], z], k * 3);
      nor.set([n.x, n.y, n.z], k * 3);
      c.copy(pal.low).lerp(pal.high, clamp(noise(x * 0.02, z * 0.02) * 0.9 + (height[k] - 6) * 0.03, 0, 1));
      c.lerp(pal.steep, smooth(0.93, 0.72, n.y));
      if (this.loc.dry) c.lerp(pal.dry, clamp(this.loc.dry(x, -z), 0, 1));
      const g = this.loc.green(x, -z);
      if (g > 0) c.lerp(pal.green, clamp(g * (0.55 + noise(x * 0.09, z * 0.09) * 0.7), 0, 1) * smooth(-2, 9, this.road[k]));
      col.set([c.r, c.g, c.b], k * 3);
    }
    const A = (a) => new THREE.BufferAttribute(a, 3);
    const [P, N, C] = [A(pos), A(nor), A(col)];
    const material = sand('ground', 0.03);
    const CX = 58, CZ = 50;
    for (let j0 = 0; j0 < nz - 1; j0 += CZ) for (let i0 = 0; i0 < nx - 1; i0 += CX) {
      const idx = [], box = new THREE.Box3(), v = new THREE.Vector3();
      for (let j = j0; j < Math.min(nz - 1, j0 + CZ); j++) for (let i = i0; i < Math.min(nx - 1, i0 + CX); i++) {
        const a = j * nx + i;
        idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
        box.expandByPoint(v.fromArray(pos, a * 3)).expandByPoint(v.fromArray(pos, (a + nx + 1) * 3));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('color', C);
      g.setIndex(idx);
      g.boundingBox = box;
      g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  #ribbon(seg) {
    this.vergeMat ??= sand('verge', 0.02, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    this.roadMat ??= sand('road', 0.012, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 });
    const layer = (extra, wave, lift, color, material, order) => {
      const rows = Math.ceil(seg.length / 2.5), cols = 8;
      const pos = [], nor = [], col = [], idx = [];
      const c = new THREE.Color(color), n = new THREE.Vector3();
      for (let r = 0; r <= rows; r++) {
        const s = (r / rows) * seg.length, p = seg.at(s), w = seg.halfWidth(s) + extra;
        // Wavy edges depend on world position, so joined segments line up.
        const left = w + (noise(p.x * 0.11 + 40, p.z * 0.11) * 0.75 + noise(p.x * 0.4, p.z * 0.4) * 0.25) * wave;
        const right = w + (noise(p.x * 0.11, p.z * 0.11 + 80) * 0.75 + noise(p.x * 0.4 + 9, p.z * 0.4) * 0.25) * wave;
        for (let q = 0; q <= cols; q++) {
          const lat = lerp(-left, right, q / cols), x = p.x - p.dz * lat, z = p.z + p.dx * lat;
          pos.push(x, this.base(x, z) + lift, z);
          n.set(this.base(x - 1, z) - this.base(x + 1, z), 2, this.base(x, z - 1) - this.base(x, z + 1)).normalize();
          nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
          if (r < rows && q < cols) {
            const a = r * (cols + 1) + q, b = a + cols + 1;
            idx.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, material);
      m.receiveShadow = true; m.renderOrder = order;
      this.group.add(m);
    };
    layer(2.2, 3.5, 0.1, this.loc.ground.verge, this.vergeMat, 1);
    layer(0, 2.2, 0.16, this.loc.ground.road, this.roadMat, 2);
  }

  #water() {
    const [x0, y0, x1, y1] = this.loc.bounds;
    this.time = { value: 0 };
    const time = this.time;
    const m = new THREE.MeshLambertMaterial({ color: this.loc.ground.water });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uT;')
        .replace('#include <color_fragment>', `
          float w=sin(vP.x*.35+uT*.8+sin(vP.z*.22+uT*.5)*2.)*sin(vP.z*.5-uT*.7+sin(vP.x*.17)*2.);
          float far=1.-smoothstep(120.,420.,length(vP-cameraPosition));
          diffuseColor.rgb+=vec3(.75,.9,.9)*smoothstep(.8,.86,w)*.45*far;
          diffuseColor.rgb*=1.+.06*w;`);
    };
    const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 1600, y1 - y0 + 1600).rotateX(-Math.PI / 2), m);
    w.position.set((x0 + x1) / 2, -1.6, -(y0 + y1) / 2);
    this.group.add(w);
  }
}
