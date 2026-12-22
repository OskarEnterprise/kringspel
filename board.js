// The business model as an isometric town. A black road runs from raw material to waste;
// each investment puts its own illustration on the map and opens a pink loop road.
import { Scene, C } from './iso.js';
import { draw, tree } from './art.js';

const G = 1.22; // spacing of the map grid
const U = 20 * G, at = ([x, y]) => [(x - y) * 0.866 * U, ((x + y) / 2) * U];
const NODES = [
  { id: 'finite', at: [0, 0], naam: 'Eindige grondstoffen', base: true },
  { id: 'factory', at: [12, 0], naam: 'Jouw atelier', base: true },
  { id: 'shop', at: [12, -12], naam: 'Winkel', base: true },
  { id: 'user', at: [24, -12], naam: 'Klant', base: true },
  { id: 'waste', at: [24, -24], naam: 'Afvalberg', base: true },
  { id: 'n-energy', at: [6, 6], naam: 'Energie', art: { solar: [0, 0, 0.75], green: [-3.6, 2.2, 0.75] } },
  { id: 'n-renew', at: [12, 12], naam: 'Hernieuwbaar', art: { renewable: [0, 0, 0.85], bio: [-3.4, 2.6, 0.6] } },
  { id: 'n-extra', at: [6.2, -7.6], naam: 'Tweede product', art: { extra: [0, 0, 0.7] } },
  { id: 'n-sell', at: [18, 6], naam: 'Afval verkopen', art: { waste: [0, 0, 0.75] } },
  { id: 'n-take', at: [18, -6], naam: 'Terugname', art: { takeback: [0, 0, 0.72] } },
  { id: 'n-serve', at: [24, 0], naam: 'Dienst en lokaal', art: { service: [0, 0, 0.62], local: [3.8, -3, 0.72] } },
  { id: 'n-reuse', at: [36, -12], naam: 'Tweedehands', art: { reuse: [0, 0, 0.8] } },
  { id: 'n-repair', at: [30, -18], naam: 'Herstel', art: { repair: [0, 0, 0.75], parts: [3.6, -3.6, 0.68] } },
  { id: 'n-recycle', at: [12, -24], naam: 'Reststromen', art: { residual: [0, 0, 0.8] } },
  { id: 'n-support', at: [18, -18], naam: 'Subsidie', art: { subsidy: [0, 0, 0.75] }, quiet: true },
];
const LOOPS = [
  [['renewable'], [[12, 12], [12, 0]]],
  [['extra'], [[12, -7.6], [6.2, -7.6]]],
  [['waste'], [[12, 0], [18, 0], [18, 6]]],
  [['service', 'local'], [[12, 0], [24, 0], [24, -12]]],
  [['takeback'], [[18, -12], [18, 0], [12, 0]]],
  [['reuse'], [[24, -12], [36, -12]]],
  [['repair', 'parts'], [[24, -12], [30, -12], [30, -18]]],
  [['residual'], [[24, -24], [3, -24], [3, 0]]],
];
const MAIN = [[0, 0], [12, 0], [12, -12], [24, -12], [24, -24]];
const TREES = [[-3, -7], [-1, -10], [7, -13], [6, -16], [15, -29], [30, -5], [31, -3], [15, 10], [27, -26], [21, -31], [2, 13], [18, 10]];

const path = (pts) => `M${pts.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`;
function chevrons(pts, fill) { // one arrow per stretch, so direction is clear without animation
  return pts.slice(1).map((b, i) => {
    const a = pts[i], [x1, y1] = at(a), [x2, y2] = at(b), l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, q = (f, s) => `${(mx + ux * f - uy * s).toFixed(1)} ${(my + uy * f + ux * s).toFixed(1)}`;
    return l < 90 ? '' : `<path d="M${q(9, 0)}L${q(-6, 8)}L${q(-2, 0)}L${q(-6, -8)}Z" fill="${fill}"/>`;
  }).join('');
}
const road = (pts, fill, dash, arrow) => { const d = path(pts); return `<path d="${d}" class="r1"/><path d="${d}" class="r2" stroke="${fill}"/><path d="${d}" class="r3" stroke="${dash}"/>${chevrons(pts, arrow)}`; };

function label({ at: p, naam }, on, base) {
  const [x, y] = at(p), w = naam.length * 7.6 + 20, Y = y + 52;
  return `<g class="tag ${on ? (base ? 'base' : 'loop') : base ? 'gone' : 'off'}"><rect x="${(x - w / 2).toFixed(1)}" y="${Y - 12}" width="${w.toFixed(1)}" height="24" rx="12"/><text x="${x.toFixed(1)}" y="${Y + 4.5}">${naam}</text></g>`;
}

/** owned: card ids on the map. fresh: ids bought just now, which drop in with a small bounce. */
export function boardSvg(owned, fresh = []) {
  const has = (ids) => ids.some((i) => owned.includes(i));
  const phasedOut = owned.includes('renewable') && owned.includes('redesign');
  const ghosts = LOOPS.filter(([ids]) => !has(ids)).map(([, pts]) => `<path d="${path(pts)}" class="r0"/>`).join('');
  const main = phasedOut ? MAIN.slice(1) : MAIN;
  const loops = LOOPS.filter(([ids]) => has(ids)).map(([ids, pts]) => road(ids[0] === 'residual' && phasedOut ? [...pts, [12, 0]] : pts, C.R, '#fff', '#000')).join('');
  const shade = [], ink = [], tags = [];
  const add = (id, x, y, k, cls = '', arg) => { const s = new Scene(); s.at(x * G, y * G, k); draw[id](s, arg); shade.push(`<g class="${cls}">${s.shade.join('')}</g>`); ink.push([x + y, `<g class="${cls}">${s.ink.join('')}</g>`]); };
  for (const nd of NODES) {
    const [x, y] = nd.at;
    if (nd.base) { const off = nd.id === 'finite' && phasedOut; add(`place-${nd.id}`, x, y, 0.92, off ? 'faded' : '', owned.includes('redesign')); tags.push(label(nd, !off, true)); continue; }
    const mine = Object.keys(nd.art).filter((i) => owned.includes(i));
    if (!mine.length && !nd.quiet) { const q = 1.8, d = [[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]]; ink.push([-99, `<path class="plot" d="${path(d)}Z"/>`]); }
    for (const i of mine) { const [dx, dy, k] = nd.art[i]; add(i, x + dx / G, y + dy / G, k, fresh.includes(i) ? 'drop' : '', true); }
    if (mine.length || !nd.quiet) tags.push(label(nd, mine.length > 0));
  }
  for (const [x, y] of TREES) { const s = new Scene(); s.at(x * G, y * G, 0.9); tree(s, 0, 0, 2 + ((x * 7 + y * 3) & 3) * 0.3, (x + y) % 2 ? C.P : C.Y, (x + y) % 2 ? 'bits' : 'dots'); shade.push(s.shade.join('')); ink.push([x + y, s.ink.join('')]); }
  let cable = '';
  if (has(['solar', 'green'])) { const s = new Scene(); s.at(0, 0, G); s.pole([9.4, 3.4, 0], [9.4, 3.4, 3], 3); s.line([[6.5, 5, 1.4], [9.4, 3.4, 3], [11, 1.6, 3.2]], 2); shade.push(s.shade.join('')); cable = s.ink.join(''); }
  ink.sort((a, b) => a[0] - b[0]);
  const active = NODES.filter((q) => q.art && !q.quiet && has(Object.keys(q.art))).length;
  return `<svg class="iso board" viewBox="-140 -312 1400 680" role="img" aria-label="Kaart van je bedrijf: ${active} van 9 kringen actief">
    <g class="roads">${ghosts}${road(main, C.K, '#fff', '#fff')}${loops}</g>
    <g class="tags">${tags.filter((q) => q.includes('tag off')).join('')}</g>
    <g class="shade">${shade.join('')}</g><g class="ink">${ink.map((q) => q[1]).join('')}${cable}</g><g class="tags">${tags.filter((q) => !q.includes('tag off')).join('')}</g></svg>`;
}
