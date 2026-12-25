// Turns a location's list of road segments into sampled, drivable curves.
// Map coordinates are [x, y] with y pointing along the ride; world z = -y.
import { clamp, lerp, smooth } from './util.js';

const STEP = 2;
export const HALF_WIDTH = 8;
const FORK_EXTRA = 3;
const FORK_LENGTH = 45;

function sampleCurve(points) {
  // Hermite spline. Ends always head "north" so that segments join smoothly.
  const n = points.length;
  const tangents = points.map((p, i) => {
    if (i === 0 || i === n - 1) {
      const q = points[i === 0 ? 1 : n - 2];
      return [0, Math.hypot(p[0] - q[0], p[1] - q[1])];
    }
    return [(points[i + 1][0] - points[i - 1][0]) / 2, (points[i + 1][1] - points[i - 1][1]) / 2];
  });
  const fine = [];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, ta, tb] = [points[i], points[i + 1], tangents[i], tangents[i + 1]];
    for (let k = 0; k < 60; k++) {
      const t = k / 60, t2 = t * t, t3 = t2 * t;
      const h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2];
      fine.push([0, 1].map((c) => h[0] * a[c] + h[1] * ta[c] + h[2] * b[c] + h[3] * tb[c]));
    }
  }
  fine.push(points[n - 1]);
  // Re-sample at an even spacing.
  const lengths = [0];
  for (let i = 1; i < fine.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  const count = Math.round(total / STEP);
  const out = [];
  let j = 0;
  for (let i = 0; i <= count; i++) {
    const s = (i / count) * total;
    while (j < lengths.length - 2 && lengths[j + 1] < s) j++;
    const t = (s - lengths[j]) / (lengths[j + 1] - lengths[j] || 1);
    out.push({ x: lerp(fine[j][0], fine[j + 1][0], t), z: -lerp(fine[j][1], fine[j + 1][1], t) });
  }
  out.forEach((p, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(count, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    p.dx = (b.x - a.x) / l;
    p.dz = (b.z - a.z) / l;
  });
  return { samples: out, length: total };
}

export class Segment {
  constructor(def) {
    Object.assign(this, { id: def.id, name: def.name, nextIds: def.next || [], hearts: def.hearts !== false });
    const c = sampleCurve(def.points);
    this.samples = c.samples;
    this.length = c.length;
    this.points = def.points;
    this.next = [];
    this.siblings = [];
  }
  /** Centre line position and direction at distance s. */
  at(s) {
    const f = clamp(s / this.length, 0, 1) * (this.samples.length - 1);
    const i = Math.min(this.samples.length - 2, Math.floor(f)), t = f - i;
    const a = this.samples[i], b = this.samples[i + 1];
    const dx = lerp(a.dx, b.dx, t), dz = lerp(a.dz, b.dz, t), l = Math.hypot(dx, dz);
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), dx: dx / l, dz: dz / l };
  }
  /** World position for a distance and a sideways offset (positive = right). */
  offset(s, lat) {
    const p = this.at(s);
    return { x: p.x - p.dz * lat, z: p.z + p.dx * lat, dx: p.dx, dz: p.dz };
  }
  halfWidth(s) {
    let w = HALF_WIDTH;
    if (this.next.length > 1) w += FORK_EXTRA * smooth(this.length - FORK_LENGTH, this.length, s);
    if (this.siblings.length) w += FORK_EXTRA * (1 - smooth(0, FORK_LENGTH, s));
    return w;
  }
  /** Closest point on the centre line, searching around a guess. */
  project(x, z, guess, range = 24) {
    const step = this.length / (this.samples.length - 1);
    const i0 = Math.max(0, Math.floor((guess - range) / step));
    const i1 = Math.min(this.samples.length - 1, Math.ceil((guess + range) / step));
    let best = Infinity, bi = i0;
    for (let i = i0; i <= i1; i++) {
      const p = this.samples[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) { best = d; bi = i; }
    }
    const p = this.samples[bi], rx = x - p.x, rz = z - p.z;
    return { s: clamp(bi * step + rx * p.dx + rz * p.dz, 0, this.length), lat: -rx * p.dz + rz * p.dx };
  }
}

export function buildNetwork(location) {
  const byId = new Map(location.segments.map((d) => [d.id, new Segment(d)]));
  const segments = [...byId.values()];
  for (const seg of segments) {
    seg.next = seg.nextIds.map((id) => byId.get(id)); // listed left to right
    if (seg.next.length > 1) seg.next.forEach((n) => { n.siblings = seg.next.filter((o) => o !== n); });
  }
  // Longest remaining distance, used for the progress bar.
  const remaining = (seg) => (seg.remaining ??= Math.max(0, ...seg.next.map((n) => n.length + remaining(n))));
  segments.forEach(remaining);
  return { segments, byId, start: segments[0] };
}
