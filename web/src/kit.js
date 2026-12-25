// A tiny modelling kit: stack coloured primitives, get one merged mesh back.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tmpColor = new THREE.Color();

export class Kit {
  constructor() {
    this.pos = []; this.nor = []; this.col = [];
    this.stack = [new THREE.Matrix4()];
  }
  /** Run fn with every added part moved/rotated/scaled by the given transform. */
  group({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }, fn) {
    const m = matrix(p, r, s);
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    fn(this);
    this.stack.pop();
    return this;
  }
  /** Colour fades from `low` at the bottom of the part to `color` at the top. */
  add(geometry, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, low, flat = false } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (flat) g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const hi = new THREE.Color(color);
    const lo = low ? new THREE.Color(low) : hi.clone().multiplyScalar(0.78);
    const P = g.attributes.position, h = max.y - min.y || 1;
    for (let i = 0; i < P.count; i++) {
      tmpColor.copy(lo).lerp(hi, Math.min(1, ((P.getY(i) - min.y) / h) * 1.25));
      this.col.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    g.applyMatrix4(this.stack[this.stack.length - 1].clone().multiply(matrix(p, r, s)));
    push(this.pos, g.attributes.position.array);
    push(this.nor, g.attributes.normal.array);
    return this;
  }
  box(w, h, d, color, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.taper !== undefined) {
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * o.taper); P.setZ(i, P.getZ(i) * (o.taperZ ?? o.taper)); }
      g.computeVertexNormals();
    }
    // Boxes sit on their base unless told otherwise.
    if (!o.centered) g.translate(0, h / 2, 0);
    return this.add(g, color, o);
  }
  round(w, h, d, radius, color, o = {}) {
    return this.add(new RoundedBoxGeometry(w, h, d, 2, radius), color, o);
  }
  cyl(top, bottom, h, color, o = {}) {
    const g = new THREE.CylinderGeometry(top, bottom, h, o.seg ?? 12, o.rows ?? 1);
    if (!o.centered) g.translate(0, h / 2, 0);
    return this.add(g, color, o);
  }
  ball(radius, color, o = {}) {
    return this.add(new THREE.SphereGeometry(radius, o.seg ?? 12, o.rows ?? 9), color, o);
  }
  tris(points, color, o = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    g.computeVertexNormals();
    return this.add(g, color, o);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
  mesh(material, shadow = true) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = shadow;
    return m;
  }
}
function push(to, from) { for (let i = 0; i < from.length; i++) to.push(from[i]); }
function matrix(p, r, s) {
  const scale = Array.isArray(s) ? s : [s, s, s];
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...scale));
}

export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
export const paintTwoSided = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
/** Polished marble and gold: a little brighter than daylight alone would make them. */
export const bright = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.27, 1.24) });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

function patched(options, key, vertex, fragment) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN2;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN2;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${fragment}`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** Stone blocks drawn by the shader. `cap` adds a smooth pale casing above that height. */
export function stone(course = 1.6, strength = 0.16, cap = 0) {
  const f = (n) => n.toFixed(3);
  return patched({}, `stone${course}/${strength}/${cap}`, 'vP=position;vN2=normal;', `
    float along=abs(vN2.x)>abs(vN2.z)?vP.z:vP.x;
    float row=floor(vP.y/${f(course)}), fy=fract(vP.y/${f(course)});
    float col=along/${f(course * 2)}+mod(row,2.)*.5;
    float fw=max(fwidth(vP.y/${f(course)}),.001), fx=max(fwidth(col),.001);
    float line=1.-smoothstep(.05,.05+fw*1.5,min(fy,1.-fy));
    line=max(line,1.-smoothstep(.03,.03+fx*1.5,min(fract(col),1.-fract(col))));
    float detail=clamp(1.4-fw*2.2,0.,1.);
    float tone=h21(vec2(row,floor(col)))-.5;
    float cased=${cap ? `smoothstep(-.4,.4,vP.y-${f(cap)}+(vn(vec2(along*.14,3.))-.5)*14.)` : '0.'};
    diffuseColor.rgb*=1.-(line*${f(strength)}-tone*${f(strength * 0.7)})*detail*(1.-cased);
    diffuseColor.rgb*=.94+.12*vn(vec2(along,vP.y)*.12);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.28,1.24,1.2),cased);`);
}

/** Sand with soft mottling and wind ripples, in world space so pieces match up. */
export const sand = (key, ripple, options = {}) => patched(options, `sand${key}`, 'vP=(modelMatrix*vec4(position,1.)).xyz;', `
    float d=length(vP-cameraPosition);
    float near=1.-smoothstep(30.,110.,d);
    float m=vn(vP.xz*.09)*.6+vn(vP.xz*.31)*.4;
    float rip=sin(vP.x*1.3+vP.z*2.1+vn(vP.xz*.25)*9.);
    diffuseColor.rgb*=.93+.13*m+rip*${ripple.toFixed(3)}*near+(vn(vP.xz*3.)-.5)*.06*near;`);
