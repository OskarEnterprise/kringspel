// Small isometric drawing kit: thin black outlines, flat brand colours, hard black shadows.
// World axes: x runs right-down, y runs left-down, z runs up. Draw from back to front.
export const C = { K: '#000', W: '#fff', P: '#19545E', T: '#77C4CD', R: '#F395C7', Y: '#FFF200', M: '#EAF6F7' };
const UNIT = 20, COS = 0.866;
const SUN = [0.42, -0.58]; // where the shadow of a point falls, per unit of height
const n = (v) => Math.round(v * 10) / 10;

function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}

/** Outline from points and cubic curves: [u, v] or [c1u, c1v, c2u, c2v, u, v]. */
export function curve(list, steps = 8) {
  const out = [];
  for (const s of list) {
    if (s.length === 2) { out.push(s); continue; }
    const [a, b] = out.at(-1);
    for (let i = 1; i <= steps; i++) { const t = i / steps, m = 1 - t; out.push([0, 1].map((k) => m ** 3 * [a, b][k] + 3 * m * m * t * s[k] + 3 * m * t * t * s[k + 2] + t ** 3 * s[k + 4])); }
  }
  return out;
}
export const circle = (r, u = 0, v = 0, steps = 28) => Array.from({ length: steps }, (_, i) => { const a = (i / steps) * Math.PI * 2; return [u + r * Math.cos(a), v + r * Math.sin(a)]; });

export class Scene {
  constructor() { this.shade = []; this.ink = []; this.box2 = [Infinity, Infinity, -Infinity, -Infinity]; this.at(); }
  /** Place what follows at (x, y, z), scaled by k. */
  at(x = 0, y = 0, k = 1, z = 0) { this.o = [x, y, z, k]; return this; }
  p([x, y, z = 0]) {
    const [ox, oy, oz, k] = this.o, X = ox + x * k, Y = oy + y * k, Z = oz + z * k;
    return [(X - Y) * COS * UNIT, ((X + Y) / 2 - Z) * UNIT];
  }
  ground([x, y, z = 0]) { const [ox, oy, oz, k] = this.o, Z = oz + z * k; const X = ox + x * k + Z * SUN[0], Y = oy + y * k + Z * SUN[1]; return [(X - Y) * COS * UNIT, ((X + Y) / 2) * UNIT]; }
  grow(pts) { const b = this.box2; for (const [x, y] of pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return pts; }
  d(pts, close = true) { return `M${this.grow(pts).map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}${close ? 'Z' : ''}`; }
  shadow(pts3) { this.shade.push(`<path d="${this.d(hull(pts3.map((q) => this.ground(q))))}"/>`); return this; }
  /** Flat face. tex: dots | lines | bits */
  face(pts3, fill, tex, line = true) {
    const d = this.d(pts3.map((q) => this.p(q)));
    this.ink.push(`<path d="${d}" fill="${fill}"${line ? '' : ` stroke="${fill}"`}/>`);
    if (tex) this.ink.push(`<path d="${d}" fill="url(#tx-${tex})"/>`);
    return this;
  }
  line(pts3, width, color) { this.ink.push(`<path d="${this.d(pts3.map((q) => this.p(q)), false)}" fill="none"${width ? ` stroke-width="${width}"` : ''}${color ? ` stroke="${color}"` : ''}/>`); return this; }
  /** Pole or beam with its shadow. */
  pole(a, b, width = 3, color) { const g = [a, b].map((q) => this.ground(q)); this.shade.push(`<path d="${this.d(g, false)}" stroke="#000" stroke-width="${width}" fill="none"/>`); return this.line([a, b], width, color); }

  /** Block. col = [top, left, right] */
  block(x, y, z, w, d, h, [t, l, r], tex = {}) {
    const X = x + w, Y = y + d, Z = z + h;
    this.shadow([[x, y, z], [X, y, z], [X, Y, z], [x, Y, z], [x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]);
    this.face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], l, tex.l);
    this.face([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], r, tex.r);
    return this.face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], t, tex.t);
  }
  /** Rectangles on a left-facing (y), right-facing (x) or top (z) surface. */
  onL(x, y, z, w, h, fill, tex) { return this.face([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], fill, tex); }
  onR(x, y, z, d, h, fill, tex) { return this.face([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], fill, tex); }
  onT(x, y, z, w, d, fill, tex) { return this.face([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], fill, tex); }
  /** Saddle roof with the ridge along x. col = [slope, gable] */
  roof(x, y, z, w, d, h, [s, g], tex, over = 0.25) {
    x -= over; w += 2 * over; y -= over; d += 2 * over;
    const X = x + w, Y = y + d, m = y + d / 2, Z = z + h;
    this.shadow([[x, y, z], [X, y, z], [X, Y, z], [x, Y, z], [x, m, Z], [X, m, Z]]);
    this.face([[x, y, z], [X, y, z], [X, m, Z], [x, m, Z]], s);
    this.face([[X, y, z], [X, Y, z], [X, m, Z]], g);
    return this.face([[x, Y, z], [X, Y, z], [X, m, Z], [x, m, Z]], s, tex);
  }
  disc(x, y, z, r, fill, tex) { return this.face(circle(r, x, y).map(([a, b]) => [a, b, z]), fill, tex); }
  /** Standing cylinder, or a cone when r2 = 0. */
  tube(x, y, z, r, h, [t, s], tex, r2 = r) {
    const low = circle(r, x, y).map(([a, b]) => [a, b, z]), top = r2 ? circle(r2, x, y).map(([a, b]) => [a, b, z + h]) : [[x, y, z + h]];
    this.shadow([...low, ...top]);
    const d = this.d(hull([...low, ...top].map((q) => this.p(q))));
    this.ink.push(`<path d="${d}" fill="${s}"/>`); if (tex) this.ink.push(`<path d="${d}" fill="url(#tx-${tex})"/>`);
    return r2 ? this.face(top, t) : this;
  }
  /** Round or egg-shaped volume. */
  ball(x, y, z, rw, rh, fill, tex) {
    const [cx, cy] = this.p([x, y, z]), k = this.o[3] * UNIT, a = rw * k, b = rh * k;
    this.shadow([...circle(1).map(([u, v]) => [x + (u * rw) / 1.41, y - (u * rw) / 1.41, Math.max(0, z + v * rh)]), ...circle(rw * 0.8, x, y).map(([a, b]) => [a, b, z])]);
    this.grow([[cx - a, cy - b], [cx + a, cy + b]]);
    const e = `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(a)}" ry="${n(b)}" fill=`;
    this.ink.push(`${e}"${fill}"/>`); if (tex) this.ink.push(`${e}"url(#tx-${tex})"/>`);
    return this;
  }
  /** Any outline pushed out to a thick shape. axis 'y': front faces left; axis 'x': front faces right. */
  slab(shape, [x, y, z], depth, [front, side], { axis = 'y', tex, sideTex } = {}) {
    const to = axis === 'y' ? ([u, v], f) => [x + u, y + f * depth, z + v] : ([u, v], f) => [x + f * depth, y - u, z + v];
    let pts = shape; const area = pts.reduce((s, q, i) => { const r = pts[(i + 1) % pts.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
    if (area < 0) pts = [...pts].reverse();
    const N = pts.length, sgn = axis === 'y' ? 1 : -1;
    const edges = pts.map((a, i) => { const b = pts[(i + 1) % N], nu = b[1] - a[1], nv = a[0] - b[0]; return { a, b, i, nu, nv, seen: sgn * nu + nv > 1e-6, depth: sgn * (a[0] + b[0]) + a[1] + b[1] }; });
    for (const f of [0, 1]) this.shade.push(`<path d="${this.d(pts.map((q) => this.ground(to(q, f))))}"/>`);
    for (const e of edges) this.shade.push(`<path d="${this.d([to(e.a, 0), to(e.b, 0), to(e.b, 1), to(e.a, 1)].map((q) => this.ground(q)))}"/>`);
    for (const e of edges.filter((q) => q.seen).sort((a, b) => a.depth - b.depth)) {
      const q = [to(e.a, 0), to(e.b, 0), to(e.b, 1), to(e.a, 1)];
      this.face(q, side, sideTex, false).line([q[0], q[1]]);
      for (const [other, v] of [[edges[(e.i + N - 1) % N], e.a], [edges[(e.i + 1) % N], e.b]]) {
        const dot = (e.nu * other.nu + e.nv * other.nv) / (Math.hypot(e.nu, e.nv) * Math.hypot(other.nu, other.nv) || 1);
        if (!other.seen || dot < 0.8) this.line([to(v, 0), to(v, 1)]);
      }
    }
    return this.face(pts.map((q) => to(q, 1)), front, tex);
  }
  body() { return `<g class="shade">${this.shade.join('')}</g><g class="ink">${this.ink.join('')}</g>`; }
  svg(cls = 'art', pad = 8) { const [a, b, c, d] = this.box2; return `<svg class="iso ${cls}" viewBox="${n(a - pad)} ${n(b - pad)} ${n(c - a + 2 * pad)} ${n(d - b + 2 * pad)}" aria-hidden="true">${this.body()}</svg>`; }
}

/** Textures, shared by all drawings; app.js adds these to the page once. */
export const TEXTURES = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <pattern id="tx-dots" width="9" height="9" patternUnits="userSpaceOnUse"><g fill="#000"><circle cx="2" cy="2" r=".8"/><circle cx="6.6" cy="4" r=".8"/><circle cx="3.6" cy="7" r=".8"/></g></pattern>
  <pattern id="tx-lines" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 2.5H5" stroke="#000" stroke-width=".9"/></pattern>
  <pattern id="tx-bits" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M2 4l3-2M9 3l2 3M14 9l-3 1M4 11l3 2M10 14l3-1M1 8l1 3" stroke="#000" stroke-width="1.1" stroke-linecap="round"/></pattern>
</defs></svg>`;
