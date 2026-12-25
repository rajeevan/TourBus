import * as THREE from 'three';

const quad = (fragment, uniforms, extra = {}) => new THREE.ShaderMaterial({
  uniforms, depthTest: false, depthWrite: false, ...extra,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;${fragment}`,
});

/** A soft golden glow around one landmark, drawn over the finished picture. */
export class Highlight {
  constructor(renderer) {
    this.renderer = renderer;
    const target = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.a = target(); this.b = target(); this.shape = target();
    this.flat = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, depthTest: false });
    this.blur = quad(`uniform sampler2D t;uniform vec2 d;void main(){float s=0.;
      for(int i=-4;i<=4;i++)s+=texture2D(t,u+d*float(i)).r*exp(-float(i*i)/9.);gl_FragColor=vec4(s/5.05);}`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mix = quad(`uniform sampler2D soft,shape;uniform float power;void main(){
      float s=texture2D(soft,u).r,m=texture2D(shape,u).r;
      float a=clamp(s*1.7,0.,1.)*(1.-m*.8)*power;
      gl_FragColor=vec4(vec3(1.,.86,.32)*a,a*.35);}`, { soft: { value: null }, shape: { value: null }, power: { value: 0 } },
      { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blur);
    this.plane.frustumCulled = false;
    this.screen = new THREE.Scene(); this.screen.add(this.plane);
    this.eye = new THREE.Camera();
    this.scene = new THREE.Scene();
    this.level = 0; this.box = new THREE.Box3();
  }
  /** Pass a landmark to light up, or null to fade out. */
  set(object) {
    this.on = !!object;
    if (!object || object === this.object) return;
    this.object = object;
    this.scene.clear();
    object.updateWorldMatrix(true, true);
    object.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.Mesh(o.geometry, this.flat);
      m.matrixAutoUpdate = false; m.source = o; this.scene.add(m);
    });
    this.box.setFromObject(object);
  }
  clear() { this.object = null; this.on = false; this.level = 0; this.scene.clear(); }
  update(dt) { this.level = THREE.MathUtils.clamp(this.level + (this.on ? dt * 1.6 : -dt * 2.5), 0, 1); if (!this.level && !this.on) this.object = null; }
  resize(w, h) {
    const k = 260 / Math.max(w, h);
    for (const t of [this.a, this.b, this.shape]) t.setSize(Math.round(w * k), Math.round(h * k));
  }
  /** Is this point of the screen on, or close to, the glowing landmark? */
  hit(x, y, camera, w, h) {
    if (!this.on) return false;
    const v = new THREE.Vector3(), { min, max } = this.box;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(camera.matrixWorldInverse);
      v.z = Math.min(v.z, -1); // corners beside or behind the camera
      v.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const px = ((x / w) * 2 - 1), py = 1 - (y / h) * 2, m = 0.1;
    return px > x0 - m && px < x1 + m && py > y0 - m * 0.5 && py < y1 + m;
  }
  render(camera, time) {
    if (!this.level || !this.object) return;
    const r = this.renderer, auto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setClearColor(0x000000, 0);
    for (const m of this.scene.children) m.matrix.copy(m.source.matrixWorld);
    const pass = (target, scene, cam) => { r.setRenderTarget(target); r.clear(); r.render(scene, cam); };
    pass(this.shape, this.scene, camera);
    this.plane.material = this.blur;
    const { t, d } = this.blur.uniforms;
    t.value = this.shape.texture; d.value.set(1.5 / this.a.width, 0); pass(this.a, this.screen, this.eye);
    t.value = this.a.texture; d.value.set(0, 1.5 / this.a.height); pass(this.b, this.screen, this.eye);
    this.plane.material = this.mix;
    this.mix.uniforms.soft.value = this.b.texture; this.mix.uniforms.shape.value = this.shape.texture;
    this.mix.uniforms.power.value = this.level * (0.8 + 0.2 * Math.sin(time * 4.5));
    r.setRenderTarget(null);
    r.autoClear = false; r.render(this.screen, this.eye); r.autoClear = true;
    r.shadowMap.autoUpdate = auto;
  }
}
