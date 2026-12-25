// Builds everything you can see for one location.
import * as THREE from 'three';
import { buildNetwork } from './roads.js';
import { Terrain } from './terrain.js';
import { builders as egyptBuilders } from './landmarks.js';
import { indiaBuilders } from './landmarks-india.js';
import { dress } from './props.js';
import { makeRng } from './util.js';

function sky(location) {
  const g = new THREE.Group();
  const c = Object.fromEntries(Object.entries(location.sky).map(([k, v]) => [k, { value: new THREE.Color(v) }]));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: c,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,horizon,fog;void main(){float h=normalize(d).y;
      vec3 c=mix(fog,horizon,smoothstep(-.02,.07,h));c=mix(c,mid,smoothstep(.05,.26,h));c=mix(c,top,smoothstep(.22,.75,h));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  }));
  dome.renderOrder = -10;
  g.add(dome);
  // Heaped summer clouds, painted once on canvases.
  const rng = makeRng(location.seed + 5);
  const textures = [0, 1, 2].map(() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const x = cv.getContext('2d'), puffs = [];
    for (let i = 0; i < 34; i++) { const u = rng() * 2 - 1, r = 26 + rng() * 34 * (1.2 - Math.abs(u)); puffs.push([256 + u * 185, 205 - rng() * 120 * (1 - u * u) - r * 0.2, r]); }
    puffs.sort((a, b) => a[1] - b[1]);
    for (const [px, py, r] of puffs) {
      const gr = x.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.1, px, py, r);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.72, 'rgba(250,250,252,.96)'); gr.addColorStop(0.9, 'rgba(226,236,246,.75)'); gr.addColorStop(1, 'rgba(226,236,246,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    x.globalCompositeOperation = 'destination-out';
    const f = x.createLinearGradient(0, 165, 0, 240); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
    x.fillStyle = f; x.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ map: textures[i % 3], transparent: true, depthWrite: false, fog: false }));
    const a = (i / 15) * 6.283 + rng() * 0.25, s = 210 + rng() * 230;
    m.position.set(Math.sin(a) * 1300, 150 + rng() * 250, -Math.cos(a) * 1300);
    m.scale.set(s * (i % 2 ? 1 : -1), s, 1); m.material.side = THREE.DoubleSide;
    m.lookAt(0, 60, 0); m.renderOrder = -9;
    g.add(m);
  }
  return g;
}

const builders = { ...egyptBuilders, ...indiaBuilders };

export class World {
  constructor(location) {
    this.location = location;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(location.sky.fog, 150, 980);
    this.network = buildNetwork(location);
    this.terrain = new Terrain(location, this.network);
    this.scene.add(this.terrain.group);
    this.sky = sky(location);
    this.scene.add(this.sky);

    this.updaters = [];
    this.landmarks = location.landmarks.map((l) => {
      const o = l.build ? l.build() : builders[l.type](l.options ?? {}), x = l.at[0], z = -l.at[1];
      o.position.set(x, l.island ? 1.2 : l.onRoad ? this.terrain.base(x, z) : this.terrain.at(x, z), z);
      o.rotation.y = Math.atan2(l.face[0] - x, -l.face[1] - z);
      if (l.scale) o.scale.setScalar(l.scale);
      if (l.afloat) o.position.y = 0;
      if (l.sink) o.position.y = Math.min(o.position.y, this.terrain.base(x, z) + 1);
      if (o.userData.update) this.updaters.push(o.userData.update);
      this.scene.add(o);
      return o;
    });
    this.dressing = dress(location, this.network, this.terrain);
    this.scene.add(this.dressing.group);
    this.#birds();

    this.scene.add(new THREE.HemisphereLight('#d9efff', '#e8a864', 1.75));
    const sun = (this.sun = new THREE.DirectionalLight(location.sun.color, 2.5));
    this.sunDir = new THREE.Vector3(...location.sun.from).normalize();
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 20, far: 330 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12;
    this.scene.add(sun, sun.target);
    // Nothing static ever moves, so skip recomputing its matrices.
    for (const g of [this.terrain.group]) g.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  }
  /** The model that belongs to a sight: the nearest one that is not just decoration. */
  landmarkFor(sight) {
    const plain = ['gate', 'toran', 'village', 'bazaar', 'obelisk', 'sphinxAvenue', 'decor'];
    let best = null, reach = Infinity;
    this.location.landmarks.forEach((l, i) => {
      const d = Math.hypot(l.at[0] - sight.look[0], l.at[1] - sight.look[1]);
      if (!plain.includes(l.type) && d < reach) { reach = d; best = this.landmarks[i]; }
    });
    return best;
  }
  #birds() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.9, 0, 0, 0.8, 2.6, 0, 0.5, 0, 0, -0.9, -2.6, 0, 0.5, 0, 0, 0.8], 3));
    const mat = new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.DoubleSide });
    this.birds = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(g.clone(), mat); this.scene.add(m); return m; });
  }
  /** Frees graphics memory before another location is loaded. */
  dispose() {
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material ?? []].flat()) { m.map?.dispose(); m.dispose(); }
      if (o.isInstancedMesh) o.dispose();
    });
    this.sun.shadow.dispose();
  }
  update(t, focus, camera) {
    this.terrain.time.value = t;
    this.dressing.update(t, focus);
    for (const f of this.updaters) f(t);
    this.birds.forEach((b, i) => {
      const a = t * 0.16 + i * 0.09 * (i % 2 ? 1 : -1), r = 75 + (i % 3) * 6;
      b.position.set(focus.x + Math.sin(a) * r, focus.y + 34 + i * 1.6 + Math.sin(t + i) * 2, focus.z - 95 + Math.cos(a) * r);
      b.rotation.y = a - Math.PI / 2;
      const p = b.geometry.attributes.position, f = Math.sin(t * 7 + i) * 1.1;
      p.setY(2, f); p.setY(4, f); p.needsUpdate = true;
    });
    this.sky.position.copy(camera.position);
    // The shadow box snaps to a grid so shadows do not shimmer.
    const S = 4, x = Math.round(focus.x / S) * S, z = Math.round((focus.z - 30) / S) * S;
    this.sun.target.position.set(x, focus.y, z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 160);
  }
}
