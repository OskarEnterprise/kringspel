// Every illustration in the game, drawn with iso.js. Each one is about 5 units wide around (0, 0).
import { Scene, C, curve, circle } from './iso.js';
const { K, W, P, T, R, Y, M } = C;

/* ---------- building blocks ---------- */
const UPPER = curve([[0.2, 0.5], [0, 1.1, 0.05, 1.8, 0.2, 2.6], [0.7, 2.15, 1.25, 2.15, 1.75, 2.7], [2.2, 2.4, 2.5, 1.8, 3.2, 1.55], [4.3, 1.45, 5, 1.25, 5, 0.5]]);
const SOLE = curve([[0.15, 0], [0, 0.1, 0, 0.45, 0.05, 0.6], [5.1, 0.6], [5.25, 0.4, 5.2, 0.1, 5, 0]]);
const HIGH = curve([[0.2, 0.5], [0, 1.5, 0.05, 3, 0.1, 4.1], [1.9, 4.3], [1.9, 3, 2.2, 1.9, 3, 1.6], [4.3, 1.5, 4.9, 1.3, 4.9, 0.5]]);

// The style of the team whose workshop is being drawn: { schoen, dak, vorm, vlag }, or null.
let LOOK = null;
export function withLook(look, make) { const old = LOOK; LOOK = look ?? null; try { return make(); } finally { LOOK = old; } }

function shoe(s, x, y, z, { up = R, side = P, sole = W, high = false, lift = 0 } = {}) {
  if (LOOK) { up = LOOK.schoen; side = up === P ? T : P; high = LOOK.vorm === 'hoog'; }
  const D = 1.8;
  s.slab(SOLE, [x, y, z], D, [sole, sole], { sideTex: null });
  s.line([[x + 0.05, y + D, z + 0.3], [x + 5.1, y + D, z + 0.3]]);
  s.slab(high ? HIGH : UPPER, [x, y + 0.1, z + 0.05 + lift], D - 0.2, [up, side]);
  const f = y + D - 0.1, Z = z + 0.05 + lift;
  if (high) s.face([[x + 0.3, y + 0.35, Z + 4.12], [x + 1.7, y + 0.35, Z + 4.27], [x + 1.7, f - 0.25, Z + 4.27], [x + 0.3, f - 0.25, Z + 4.12]], K);
  else { const rim = curve([[0.35, 2.48], [0.75, 2.15, 1.2, 2.15, 1.6, 2.57]], 6); s.face([...rim.map(([u, v]) => [x + u, y + 0.4, Z + v]), ...[...rim].reverse().map(([u, v]) => [x + u, f - 0.3, Z + v])], K); }
  // stripe, toe cap and laces
  s.face([[1.2, 0.55], [1.75, 0.55], [2.5, 1.75], [2.1, 1.95]].map(([u, v]) => [x + u, f, Z + v]), Y);
  s.line(curve([[3.75, 0.5], [3.7, 1, 3.8, 1.3, 4, 1.45]]).map(([u, v]) => [x + u, f, Z + v]));
  const lace = high ? [[2.02, 2.75], [2.2, 2.25], [2.5, 1.85]] : [[2.1, 2.38], [2.45, 1.98], [2.85, 1.68]];
  for (const [u, v] of lace) s.line([[x + u, y + 0.45, Z + v], [x + u, f - 0.35, Z + v]], 3.4, W);
  return s;
}
function tree(s, x, y, h = 2.4, fill = P, tex = 'bits') { s.pole([x, y, 0], [x, y, 0.8], 3); return s.ball(x, y, 0.6 + h / 2, h * 0.3, h / 2, fill, tex); }
function coin(s, x, y, z, r = 0.8, axis = 'y') { s.slab(circle(r, r, r), [x, y, z], 0.28, [Y, Y], { axis }); const q = circle(r * 0.62, r, r); return s.line([...q, q[0]].map(([u, v]) => (axis === 'y' ? [x + u, y + 0.28, z + v] : [x + 0.28, y - u, z + v]))); }
function coins(s, x, y, z, count, r = 0.75) { for (let i = 0; i < count; i++) s.tube(x, y, z + i * 0.26, r, 0.26, [Y, Y]); return s; }
function person(s, x, y, top = R, k = 1) {
  s.pole([x - 0.12, y + 0.12, 0], [x - 0.12, y + 0.12, 0.7 * k], 2.6); s.pole([x + 0.12, y - 0.12, 0], [x + 0.12, y - 0.12, 0.7 * k], 2.6);
  s.tube(x, y, 0.6 * k, 0.34 * k, 1.05 * k, [top, top], null, 0.2 * k);
  return s.ball(x, y, 1.98 * k, 0.32 * k, 0.36 * k, W);
}
const LEAF = curve([[0, 0], [-1.1, 0.7, -1, 2, 0.35, 2.7], [1.2, 1.7, 1, 0.6, 0, 0]]);
const BOLT = [[0.9, 0], [1.25, 1.7], [0.2, 1.7], [1.4, 4.2], [2.6, 4.2], [1.85, 2.6], [2.9, 2.6]];
function arrowRing(r, w) { // three quarters of a circle with an arrow head
  const a = (t, q) => [Math.cos(t) * q, Math.sin(t) * q], out = [], inn = [];
  const from = 4.3, to = -0.1; // clockwise, head on the right
  for (let i = 0; i <= 26; i++) { const t = from + (i / 26) * (to - from); out.push(a(t, r + w)); inn.push(a(t, r - w)); }
  return [...out, a(to, r + 2.4 * w), a(to - 0.5, r), a(to, r - 2.4 * w), ...inn.reverse()];
}

/* ---------- places on the map ---------- */
const place = {
  finite(s) { // oil derrick
    s.block(-2.1, -2.1, 0, 4.2, 4.2, 0.3, [W, W, W]);
    const legs = [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]], top = (q, t) => [q[0] * (1 - 0.8 * t), q[1] * (1 - 0.8 * t), 0.3 + 5 * t];
    for (const t of [0.33, 0.66]) { const [a, b, c, d] = legs.map((q) => top(q, t)); s.line([a, b, d, c, a]); }
    s.line([top(legs[2], 0), top(legs[3], 0.33), top(legs[2], 0.66)]).line([top(legs[3], 0), top(legs[1], 0.33), top(legs[3], 0.66)]);
    for (const q of legs) s.pole(top(q, 0), top(q, 1), 3);
    s.block(-0.5, -0.5, 5.3, 1, 1, 0.45, [K, R, R]);
    return s.tube(2.9, 0.9, 0, 0.6, 1.3, [W, K]).tube(2.4, 2.3, 0, 0.6, 1.3, [W, R]);
  },
  factory(s, star) { // workshop with a sawtooth roof
    s.block(-2.6, -2, 0, 5.2, 4, 2.3, [W, W, Y], { r: 'dots' });
    s.slab([[0, 0], [1.73, 0], [3.46, 0], [5.2, 0], [5.2, 0.1], [5.2, 1.3], [3.46, 0.15], [3.46, 1.3], [1.73, 0.15], [1.73, 1.3], [0, 0.15]], [-2.6, -2, 2.3], 4, LOOK ? [LOOK.dak === P ? R : W, LOOK.dak] : [R, P]);
    if (LOOK) flag(s, 2, -1.4, 3.2);
    s.onL(-2.1, 2, 0.8, 1, 0.9, T).onL(-0.8, 2, 0.8, 1, 0.9, T).onL(0.8, 2, 0, 1.3, 1.7, K);
    s.onR(2.6, -1.3, 0.7, 1, 1, W).onR(2.6, 0.3, 0.7, 1, 1, W);
    if (star) { s.slab(curve([[0, 0], [0.45, 0], [0.45, 3], [0.22, 3.6], [0, 3]]), [-2.2, 1.2, 3.4], 0.45, [Y, Y]); s.face([[-2.2, 1.65, 6.4], [-1.75, 1.65, 6.4], [-1.98, 1.65, 7]], W); }
    return s;
  },
  shop(s) {
    s.block(-2.2, -1.9, 0, 4.4, 3.4, 3, [T, W, W], { t: 'dots' });
    s.onL(-1.9, 1.5, 0.5, 2.2, 1.4, M).onL(0.6, 1.5, 0, 1.2, 1.9, K);
    s.onR(2.2, -1.4, 0.6, 2.3, 1.3, M);
    s.shadow([[-2.3, 2.5, 2], [2.3, 2.5, 2], [2.3, 1.5, 2], [-2.3, 1.5, 2]]);
    for (let i = 0; i < 6; i++) { const a = -2.3 + (i * 4.6) / 6, b = a + 4.6 / 6; s.face([[a, 1.5, 2.6], [b, 1.5, 2.6], [b, 2.5, 2], [a, 2.5, 2]], i % 2 ? W : R); }
    return shoe(s.at(...shift(s, -0.95, -0.9, 3, 0.42)), 0, 0, 0, { up: Y, side: P });
  },
  user(s) {
    s.block(-1.9, -2.1, 0, 3.2, 2.9, 2, [W, W, T]);
    s.roof(-1.9, -2.1, 2, 3.2, 2.9, 1.7, [P, T], 'lines');
    s.onL(-1.4, 0.8, 0, 0.9, 1.4, K).onL(0, 0.8, 0.6, 0.9, 0.8, Y).onR(1.3, -1.2, 0.7, 1, 0.9, Y);
    return person(person(s, 1.2, 2, R), -0.6, 2.3, Y);
  },
  waste(s) {
    s.tube(0, 0, 0, 2.7, 2.5, [W, W], 'bits', 0.45);
    s.ball(-1.5, 1.5, 0.6, 0.75, 0.75, K).ball(1.6, 1.1, 0.5, 0.65, 0.65, P);
    s.block(0.3, 1.5, 0, 0.9, 0.9, 0.9, [R, W, R]);
    return shoe(s.at(...shift(s, -0.9, -0.4, 2.3, 0.4)), 0, 0, 0, { up: W, side: T });
  },
};
const FLAG = {
  ster: Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.26 : 0.6; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  hart: curve([[0, -0.55], [-0.9, 0.1, -0.6, 0.75, 0, 0.3], [0.6, 0.75, 0.9, 0.1, 0, -0.55]]),
  blad: curve([[-0.45, -0.5], [-0.7, 0.3, 0, 0.6, 0.55, 0.55], [0.6, -0.1, 0.2, -0.7, -0.45, -0.5]]),
  ring: circle(0.5),
};
function flag(s, x, y, z) { // the team's own flag on the roof
  s.pole([x, y, z], [x, y, z + 4], 3);
  s.face([[x, y, z + 2.2], [x + 2.4, y, z + 2.2], [x + 2.4, y, z + 4], [x, y, z + 4]], LOOK.schoen);
  const dark = LOOK.schoen === P;
  s.face(FLAG[LOOK.vlag].map(([u, v]) => [x + 1.2 + u, y, z + 3.1 + v]), dark ? Y : K);
  if (LOOK.vlag === 'ring') s.face(circle(0.24).map(([u, v]) => [x + 1.2 + u, y, z + 3.1 + v]), LOOK.schoen);
  return s;
}
const shift = (s, x, y, z, k) => { const [ox, oy, oz, sk] = s.o; return [ox + x * sk, oy + y * sk, sk * k, oz + z * sk]; };

/* ---------- investments ---------- */
const cards = {
  redesign(s) { // exploded shoe with a pencil
    shoe(s, -2.6, -0.8, 0, { lift: 1.7 });
    for (const [x, y] of [[-2.3, 1], [2.3, 1]]) s.ink.push(`<path d="${s.d([[x, y, 0.6], [x, y, 2.2]].map((q) => s.p(q)), false)}" fill="none" stroke-dasharray="3 4"/>`);
    s.slab([[0, 0], [0.6, 0], [0.6, 3.6], [0, 3.6]], [2.9, 1.7, 0.9], 0.6, [Y, Y]).face([[2.9, 2.3, 0.9], [3.5, 2.3, 0.9], [3.2, 2.3, 0]], W).face([[3.1, 2.3, 0.3], [3.3, 2.3, 0.3], [3.2, 2.3, 0]], K);
    return s.block(2.9, 1.7, 4.5, 0.6, 0.6, 0.5, [R, R, R]);
  },
  extra(s) { // two products on plinths
    s.block(-3.4, -1.4, 0, 3, 2.6, 0.9, [W, W, P]); shoe(s.at(...shift(s, -3.2, -0.7, 0.9, 0.55)), 0, 0, 0, { up: T, side: P }); s.at(...un(s, -3.2, -0.7, 0.9, 0.55));
    s.block(0.2, -1.2, 0, 3, 2.6, 2, [Y, Y, W], { l: 'dots' }); shoe(s.at(...shift(s, 0.4, -0.5, 2, 0.55)), 0, 0, 0, { up: R, side: P, high: true }); s.at(...un(s, 0.4, -0.5, 2, 0.55));
    return s;
  },
  renewable(s) { // planted fields
    for (const [i, x] of [-2.6, -0.5, 1.6].entries()) {
      s.block(x, -2.2, 0, 1.6, 4.4, 0.5, [M, [Y, W, R][i], P]);
      for (let y = -1.7; y < 2.2; y += 1.05) { s.line([[x + 0.8, y, 0.5], [x + 0.8, y, 1.9]], 2.6); s.ball(x + 0.45, y, 1.3, 0.42, 0.26, P).ball(x + 1.2, y, 1.65, 0.42, 0.26, P).ball(x + 0.8, y, 2.2, 0.36, 0.36, [Y, W, R][i]); }
    }
    return s;
  },
  bio(s) { // rosette with a leaf
    s.tube(0, 0, 0, 1.6, 0.6, [W, W]);
    s.slab([[-0.9, 0], [-0.1, 0.35], [0.1, 0.35], [0.9, 0], [0.6, 2], [-0.6, 2]], [0, -0.35, 0.6], 0.3, [R, P]);
    s.slab(Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 1.55 : 1.85; return [Math.cos(a) * r, Math.sin(a) * r]; }), [0, -0.1, 3.6], 0.5, [Y, Y]);
    const q = LEAF.map(([u, v]) => [u * 0.8, 0.4, 2.55 + v * 0.8]);
    return s.face(q, P).line([[0, 0.4, 2.3], [0.1, 0.4, 3.9]], 1.6, W);
  },
  residual(s) { // bales of leftover textile
    const bale = (x, y, z, c, tex) => { s.block(x, y, z, 2, 1.7, 1.4, [c, c, W], { l: tex, r: 'bits' }); for (const f of [0.55, 1.4]) s.line([[x + f, y, z + 1.4], [x + f, y + 1.7, z + 1.4], [x + f, y + 1.7, z]], 2.4); };
    s.block(-2.9, -2, 0, 5.6, 4, 0.3, [Y, Y, Y], { l: 'lines' });
    bale(-2.5, -1.8, 0.3, R, 'dots'); bale(0, -1.8, 0.3, T); bale(-2.5, 0.1, 0.3, W, 'bits'); bale(0, 0.1, 0.3, R, 'dots');
    bale(-1.3, -1, 1.7, Y, 'lines');
    return s;
  },
  waste(s) { // skip full of scraps, sold for coins
    const L = [[-2.7, 1.3, 0], [1.5, 1.3, 0], [2.1, 1.3, 2.1], [-3.3, 1.3, 2.1]], b = L.map(([x, , z]) => [x, -1.5, z]);
    s.shadow([...L, ...b]); s.face([b[2], L[2], L[3], b[3]], K);
    for (const [x, y, h, c] of [[-2, -0.8, 0.9, R], [-0.4, -0.7, 1.3, T], [1, -0.5, 0.8, Y], [-1.3, 0.2, 0.9, W], [0.4, 0.3, 0.7, R]]) s.block(x, y, 1.7, 1, 0.9, h, [c, c, W], { l: c === W ? 'bits' : null });
    s.face(L, P); s.face([L[1], b[1], b[2], L[2]], T, 'dots');
    for (const x of [-1.9, -0.6, 0.7]) s.line([[x, 1.3, 0.1], [x, 1.3, 2]]);
    return coins(coins(s, 2.9, 2.5, 0, 5), 1.2, 3, 0, 2);
  },
  takeback(s) { // return box inside a circular arrow
    s.slab(arrowRing(2.6, 0.34), [-0.2, -1.9, 3], 0.5, [Y, Y]);
    s.block(-1.7, -1.1, 0, 3.4, 2.5, 2.3, [W, W, T], { r: 'dots' }); s.onT(-1.2, -0.7, 2.3, 2.4, 1.7, K);
    s.onL(-1.1, 1.4, 0.6, 2.2, 1, R); s.line([[-0.7, 1.4, 1.1], [0.7, 1.4, 1.1]], 2);
    shoe(s.at(...shift(s, -1.05, -0.35, 2.35, 0.42)), 0, 0, 0, { up: R, side: P }); return s.at(...un(s, -1.05, -0.35, 2.35, 0.42));
  },
  green(s) { // wind turbines
    const mill = (x, y, h, r, turn) => { s.tube(x, y, 0, 0.5, 0.25, [W, W]); s.tube(x, y, 0.2, 0.2, h, [W, W], null, 0.1); for (let i = 0; i < 3; i++) { const a = turn + (i * Math.PI * 2) / 3, f = ([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + 0.25, h + 0.2 + u * Math.sin(a) + v * Math.cos(a)]; const q = [[0, 0], [0.5, 0.22], [r, 0.03], [r, -0.03]].map(f); s.face(q, W); } s.ball(x, y + 0.25, h + 0.2, 0.17, 0.17, R); };
    mill(-1.6, -1.6, 4.6, 2, 0.5); tree(s, -2.5, 0.2, 2, P); mill(1.6, -0.4, 5.2, 2.3, 1.2); tree(s, 0, 1.4, 2.5, P); return tree(s, 1.3, 1.8, 1.7, T, 'dots');
  },
  solar(s, onMap) { // tilted panels and a sun
    if (!onMap) {
    const [cx, cy] = s.p([-1.6, -2.4, 4.7]), k = s.o[3]; s.grow([[cx - 26 * k, cy - 26 * k]]);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; s.ink.push(`<path d="M${(cx + Math.cos(a) * 21 * k).toFixed(1)} ${(cy + Math.sin(a) * 21 * k).toFixed(1)}L${(cx + Math.cos(a) * 28 * k).toFixed(1)} ${(cy + Math.sin(a) * 28 * k).toFixed(1)}"/>`); }
    s.ink.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${16 * k}" fill="${R}"/>`);
    }
    for (const y of [-1.6, 1]) {
      const a = [-2.6, y + 1.6, 0.4], b = [2.6, y + 1.6, 0.4], c = [2.6, y, 2.3], d = [-2.6, y, 2.3];
      s.pole([-2.2, y + 0.1, 0], [-2.2, y + 0.1, 2.2], 3).pole([2.3, y + 0.1, 0], [2.3, y + 0.1, 2.2], 3);
      s.shadow([a, b, c, d]); s.face([a, b, c, d], P);
      for (const f of [0.25, 0.5, 0.75]) s.line([[a[0] + 5.2 * f, a[1], a[2]], [d[0] + 5.2 * f, d[1], d[2]]], 1.4, T);
      s.line([[a[0], y + 0.8, 1.35], [b[0], y + 0.8, 1.35]], 1.4, T);
    }
    return s;
  },
  service(s) { // subscription: a phone with a shoe on it
    s.slab(curve([[0.3, 0], [3.1, 0], [3.4, 0, 3.4, 0, 3.4, 0.3], [3.4, 5.7], [3.4, 6, 3.4, 6, 3.1, 6], [0.3, 6], [0, 6, 0, 6, 0, 5.7], [0, 0.3], [0, 0, 0, 0, 0.3, 0]], 3), [-1.9, -1.4, 0], 0.5, [K, P]);
    s.onL(-1.65, -0.9, 0.5, 2.9, 5, T); s.onL(-1.35, -0.9, 0.8, 2.3, 0.65, Y); s.onL(-1.35, -0.9, 4.5, 1.4, 0.3, W).onL(-1.35, -0.9, 4, 2, 0.2, W);
    s.block(-1.6, -0.9, 1.75, 2.8, 1.5, 0.2, [W, W, W]);
    shoe(s.at(...shift(s, -1.5, -0.8, 1.95, 0.52)), 0, 0, 0, { up: R, side: P }); s.at(...un(s, -1.5, -0.8, 1.95, 0.52));
    return coins(s, 2.7, 0.9, 0, 4);
  },
  reuse(s) { // market stall
    s.block(-2.4, -1.1, 0, 4.8, 2.2, 1.4, [W, R, W], { l: 'dots' });
    for (const [x, y] of [[-2.3, -1], [2.3, -1]]) s.pole([x, y, 1.4], [x, y, 4], 3);
    for (const [x, o] of [[-2.1, { up: T, side: P }], [0.2, { up: W, side: P }]]) { shoe(s.at(...shift(s, x, -0.4, 1.4, 0.4)), 0, 0, 0, o); s.at(...un(s, x, -0.4, 1.4, 0.4)); }
    for (const [x, y] of [[-2.3, 1], [2.3, 1]]) s.pole([x, y, 0], [x, y, 3.5], 3);
    s.shadow([[-2.7, -1.4, 4.2], [2.7, -1.4, 4.2], [2.7, 1.6, 3.4], [-2.7, 1.6, 3.4]]);
    for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.9; s.face([[a, -1.4, 4.4], [a + 0.9, -1.4, 4.4], [a + 0.9, 1.6, 3.5], [a, 1.6, 3.5]], i % 2 ? W : Y); s.face([[a, 1.6, 3.5], [a + 0.9, 1.6, 3.5], [a + 0.45, 1.6, 3]], i % 2 ? W : Y); }
    return s;
  },
  local(s) { // workshop with a map pin
    s.block(-2.6, -1.7, 0, 3.9, 3.2, 2.1, [W, W, R], { r: 'dots' }); s.block(-2, -1.4, 2.4, 0.7, 0.7, 2.2, [K, Y, Y]);
    s.roof(-2.6, -1.7, 2.1, 3.9, 3.2, 1.5, [T, R], 'lines');
    s.onL(-2.1, 1.5, 0, 1.2, 1.5, K).onL(-0.4, 1.5, 0.7, 1.2, 0.8, Y);
    s.slab(curve([[0, 0], [-0.3, 0.9, -1.15, 1.5, -1.15, 2.4], [-1.15, 3.9, 1.15, 3.9, 1.15, 2.4], [1.15, 1.5, 0.3, 0.9, 0, 0]]), [2.7, 0.9, 0.2], 0.5, [Y, P]);
    return s.face(circle(0.5, 2.7, 2.6).map(([u, v]) => [u, 1.4, v]), W);
  },
  repair(s) { // workbench
    for (const [x, y] of [[-2.4, -1.2], [2.4, -1.2], [-2.4, 1.2], [2.4, 1.2]]) s.pole([x, y, 0], [x, y, 1.7], 4);
    s.block(-2.7, -1.5, 1.7, 5.4, 3, 0.4, [Y, Y, Y], { l: 'lines', r: 'lines' });
    shoe(s.at(...shift(s, -2.5, -1.2, 2.1, 0.6)), 0, 0, 0, { up: R, side: P }); s.at(...un(s, -2.5, -1.2, 2.1, 0.6));
    s.block(1.75, 0.45, 2.1, 0.35, 0.35, 2.1, [R, R, R]).block(1.2, 0.3, 4.1, 1.5, 0.65, 0.7, [W, W, P]);
    return s.tube(-1.6, 1, 2.1, 0.35, 0.5, [K, R]);
  },
  parts(s) { // stacked soles, thread and a lace
    for (const [i, c] of [P, Y, R].entries()) s.slab(SOLE.map(([u, v]) => [u * 0.86, v]), [-3, -1.5, i * 0.62], 1.7, [c, c]);
    s.tube(2.5, -0.5, 0, 0.95, 0.3, [W, W]).tube(2.5, -0.5, 0.3, 0.65, 1.7, [T, T], 'lines').tube(2.5, -0.5, 2, 0.95, 0.3, [W, W]);
    s.disc(2.5, -0.5, 2.31, 0.25, K);
    s.line([[2.9, 0.1, 0.8], ...curve([[2.9, 0.1], [2.8, 3, 1, 1, 0.6, 2.4], [0.3, 3.8, -1.4, 3, -2.2, 1.7]]).map(([x, y]) => [x, y, 0])], 3.4);
    return s;
  },
  subsidy(s) { // town hall with columns
    s.block(-2.8, -2, 0, 5.6, 4, 0.35, [W, W, W]).block(-2.5, -1.7, 0.35, 5, 3.4, 0.35, [W, W, W]);
    s.block(-2, -1.3, 0.7, 4, 2, 2.3, [W, K, P]);
    for (const x of [-2, -0.7, 0.7, 2]) s.tube(x, 1.2, 0.7, 0.3, 2.3, [W, W]);
    s.block(-2.5, -1.7, 3, 5, 3.4, 0.4, [W, W, W]);
    s.slab([[0, 0], [5, 0], [2.5, 1.5]], [-2.5, -1.7, 3.4], 3.4, [Y, R]);
    return s.face(circle(0.36, 0, 3.98).map(([u, v]) => [u, 1.7, v]), W);
  },
};
/* ---------- shortcuts ---------- */
const shortcuts = {
  dump(s) { // leaking barrels and a warning sign
    s.disc(0.4, 1.3, 0.01, 2.3, K).disc(-1.7, 2.2, 0.01, 0.8, K);
    s.tube(-1.4, -1.5, 0, 0.95, 2.3, [W, Y]).tube(0.8, -1.7, 0, 0.95, 2.3, [W, R]); s.disc(0.8, -1.7, 2.32, 0.4, K).disc(-1.4, -1.5, 2.32, 0.4, K);
    s.tube(-0.5, 0.5, 0, 0.95, 2.3, [K, Y], 'dots'); s.block(1.5, 0.2, 0, 1.4, 1.4, 1.1, [W, W, T], { l: 'bits' });
    s.pole([2.4, 2.3, 0], [2.4, 2.3, 2.6], 4); s.slab([[-1.1, 0], [1.1, 0], [0, 1.9]], [2.4, 2.2, 2.4], 0.2, [Y, K]);
    return s.face([[2.28, 2.41, 3], [2.52, 2.41, 3], [2.6, 2.41, 3.7], [2.2, 2.41, 3.7]], K).face([[2.28, 2.41, 2.6], [2.52, 2.41, 2.6], [2.52, 2.41, 2.82], [2.28, 2.41, 2.82]], K);
  },
  fast(s) { // a shoe that comes apart, with a price tag
    s.block(-3, -1.6, 0, 6, 3.4, 0.7, [M, K, K]); for (let i = 0; i < 6; i++) s.line([[-2.5 + i, -1.6, 0.7], [-2.5 + i, 1.8, 0.7]], 1.4);
    const k = s.o; shoe(s.at(...shift(s, -2.4, -0.7, 0.7, 0.85)), 0, 0, 0, { up: W, side: T, sole: Y, lift: 0.9 }); s.o = k;
    s.line([[1.45, 1, 3], [1.45, 2, 3.15]], 2);
    s.slab([[0, 0], [1.9, 0], [1.9, 1.3], [0.6, 1.3], [0, 0.65]], [1, 1.9, 2.5], 0.12, [R, P]);
    return s.face(circle(0.16, 1.45, 3.15).map(([u, v]) => [u, 2.04, v]), W).line([[1.9, 2.04, 3.15], [2.6, 2.04, 3.15]], 3).line([[1.9, 2.04, 2.85], [2.4, 2.04, 2.85]], 3);
  },
  greenwash(s) { // a plain box with a big eco sticker, and the paint pot next to it
    s.block(-2.6, -1.8, 0, 4, 3.2, 2.4, [W, W, M], { r: 'bits' }).block(-2.8, -2, 2.4, 4.4, 3.6, 0.8, [W, K, K]);
    s.slab(Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 1.3 : 1.6; return [Math.cos(a) * r, Math.sin(a) * r]; }), [-0.7, 1.6, 2], 0.2, [T, P]);
    s.face(LEAF.map(([u, v]) => [-0.7 + u * 0.7, 1.82, 1.1 + v * 0.7]), P).line([[-0.7, 1.82, 0.9], [-0.6, 1.82, 2.3]], 1.6, W);
    s.tube(2.7, 1.5, 0, 0.75, 1.3, [P, W]); s.disc(3.2, 3, 0.01, 0.6, P); s.pole([2.7, 1.5, 1.3], [3.2, 0.9, 3], 5, Y);
    return s;
  },
};
const un = (s, x, y, z, k) => { const [ox, oy, oz, sk] = s.o, K0 = sk / k; return [ox - x * K0, oy - y * K0, K0, oz - z * K0]; };

/* ---------- events and scenes ---------- */
const events = {
  energy(s) { s.tube(0.2, 0, 0, 1.9, 0.5, [W, W]); return s.slab(BOLT, [-1.4, -0.4, 0.5], 0.9, [Y, R]); },
  tax(s) {
    s.block(-2.6, -1.6, 0, 5, 3.2, 1.7, [W, R, W], { l: 'dots' });
    for (const x of [-1.7, 0.1]) { s.tube(x, -0.4, 1.7, 0.55, 2.4, [K, W], null, 0.42); s.ball(x + 0.5, -0.9, 4.9, 0.8, 0.6, P).ball(x + 1.3, -1.6, 5.7, 1.1, 0.8, P, 'dots'); }
    return s.onL(0.6, 1.6, 0, 1, 1.1, K).onL(-2, 1.6, 0.6, 1.9, 0.6, Y);
  },
  trade(s) {
    const box = (x, y, z, c) => { s.block(x, y, z, 4, 1.6, 1.5, [c, c, W]); for (let i = 0.5; i < 4; i += 0.5) s.line([[x + i, y + 1.6, z + 0.15], [x + i, y + 1.6, z + 1.35]]); s.line([[x + 4, y + 0.8, z], [x + 4, y + 0.8, z + 1.5]]); };
    box(-2.8, -2, 0, T); box(-2.8, -2, 1.5, R); box(-2.8, -0.2, 0, Y); s.pole([-2.9, 2.9, 0], [-2.9, 2.9, 1.6], 5);
    s.block(-3.1, 2.7, 1.4, 6, 0.3, 0.45, [W, W, W]); for (let i = 0; i < 5; i++) s.onL(-2.9 + i * 1.2, 3, 1.4, 0.6, 0.45, R); return s.pole([2.7, 2.9, 0], [2.7, 2.9, 1.4], 5);
  },
  shoe(s) { s.tube(0, 0, 0, 3.1, 0.5, [W, W]); s.at(...shift(s, -2.4, -0.9, 0.5, 0.95)); return shoe(s, 0, 0, 0); },
  support(s) {
    s.block(-1.9, -1.9, 0, 3.8, 3.8, 2.4, [R, R, P], { l: 'dots' }).block(-2.1, -2.1, 2.4, 4.2, 4.2, 0.7, [R, R, P]);
    s.onL(-0.4, 2.1, 2.4, 0.8, 0.7, Y).onL(-0.4, 1.9, 0, 0.8, 2.4, Y).onR(2.1, -0.4, 2.4, 0.8, 0.7, Y).onR(1.9, -0.4, 0, 0.8, 2.4, Y).onT(-0.4, -2.1, 3.1, 0.8, 4.2, Y).onT(-2.1, -0.4, 3.1, 4.2, 0.8, Y);
    return s.ball(-0.7, 0.3, 3.7, 0.75, 0.5, Y).ball(0.7, -0.3, 3.7, 0.75, 0.5, Y).ball(0, 0, 3.6, 0.32, 0.32, W);
  },
};

function hero(s) { // giant shoe inside a ring road
  const ring = circle(7.2, 0, 0, 60).map((q) => s.p([...q, 0])), d = s.d(ring); s.grow([[-200, 0], [200, 0]]);
  s.road = `<path d="${d}" fill="none" stroke="#000" stroke-width="44"/><path d="${d}" fill="none" stroke="${R}" stroke-width="40"/><path d="${d}" class="dash" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="12 10"/>`;
  const put = (f, x, y, k, ...a) => { s.at(x, y, k); f(s, ...a); s.at(); };
  put(cards.green, -6.2, -6.2, 0.85); put(place.factory, 0.5, -8, 0.75, false); put(cards.solar, -8.6, -0.2, 0.6);
  tree(s, -4.4, -3.4, 2.6); tree(s, 3.4, -4.6, 2.2, T, 'dots');
  s.tube(0, 0, 0, 4.1, 0.6, [Y, Y], null); s.at(-3.6, -1.3, 1.45, 0.6); shoe(s, 0, 0, 0, { up: T, side: P }); s.at();
  tree(s, -3.4, 4.2, 2.4); put(place.user, 8.4, -0.4, 0.75); put(cards.takeback, 0, 8.6, 0.6); person(s, 4, 3.4, Y, 1.1); person(s, 3.2, 4.4, R, 1.1); tree(s, 6.4, 5.4, 2.2, P);
  return s;
}

const cache = {};
const once = (key, make) => (cache[key] ??= make());
export const draw = { ...cards, ...shortcuts, ...Object.fromEntries(Object.entries(place).map(([k, f]) => [`place-${k}`, f])), ...Object.fromEntries(Object.entries(events).map(([k, f]) => [`event-${k}`, f])) };
export const art = (id, look) => once(id + JSON.stringify(look ?? ''), () => withLook(look, () => { const s = new Scene(); draw[id](s); return s.svg(); }));
export const heroArt = () => once('hero', () => { const s = new Scene(); hero(s); const [a, b, c, d] = s.box2, m = 10; return `<svg class="iso hero-art" viewBox="${a - m} ${b - m} ${c - a + 2 * m} ${d - b + 2 * m}" aria-hidden="true">${s.road}${s.body()}</svg>`; });
export { tree, person };

/** Winners' podium for up to three rows of { place }. Row 1 stands in the middle. */
export function podiumArt(rows) {
  const s = new Scene(), top = rows.slice(0, 3), H = [3.4, 2.3, 1.5], shirt = [T, Y, R], block = [[Y, Y, W], [R, R, W], [W, W, P]];
  const spots = [0, -2.6, 2.6];
  for (const i of [1, 0, 2]) {
    if (!top[i]) continue;
    const x = spots[i], p = top[i].place - 1, h = H[p];
    s.at(x, -x); s.block(-1.5, -1.5, 0, 3, 3, h, block[p], { r: 'dots' });
    const [a, b] = s.p([0, 1.5, h / 2]);
    s.ink.push(`<text transform="matrix(.866 .5 0 1 ${a.toFixed(1)} ${(b + 13).toFixed(1)})" text-anchor="middle" font-size="36" font-weight="800" fill="#000" stroke="none">${p + 1}</text>`);
    s.at(x, -x, 1.5, h); person(s, 0, 0, top[i].team?.stijl?.schoen ?? shirt[p]);
    if (!p) { s.at(x, -x, 1, h); s.slab([[-0.5, 0], [0.5, 0], [0.6, 0.7], [0.25, 0.35], [0, 0.8], [-0.25, 0.35], [-0.6, 0.7]], [0, 0, 3.35], 0.3, [Y, Y]); }
  }
  s.at(-5.4, 4); tree(s, 0, 0, 2.6); s.at(5.6, -4.6); tree(s, 0, 0, 2.2, T, 'dots');
  return s.svg('podium');
}
