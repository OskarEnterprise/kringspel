// The business model as an isometric town. The black road is the linear chain; every circular road
// has the colour of its card type. All roads and buildings are always in the drawing, so a preview
// only has to switch on a class: .on = open, .off = not yet, .pv = preview, .new = just opened.
import { Scene, C } from './iso.js';
import { draw, tree, withLook } from './art.js';
import { WAYS, GROUPS } from './data.js';

const G = 1.22; // spacing of the map grid
const U = 20 * G, at = ([x, y]) => [(x - y) * 0.866 * U, ((x + y) / 2) * U];
const PLACES = [
  { id: 'finite', at: [0, 0], naam: 'Eindige grondstoffen' },
  { id: 'factory', at: [12, 0], naam: 'Atelier' },
  { id: 'shop', at: [12, -12], naam: 'Winkel' },
  { id: 'user', at: [24, -12], naam: 'Klant' },
  { id: 'waste', at: [24, -24], naam: 'Afvalberg' },
];
// at = the plot of a road, route = the road itself, art = [dx, dy, scale] for each card
const MAP = {
  energie: { at: [6, 6], route: [[6, 6], [6, 3.4], [10.9, 3.4], [10.9, 0.6]], art: { solar: [0, 0, 0.75], green: [-3.6, 2.2, 0.75] } },
  natuur: { at: [12, 12], route: [[13, 12], [13, 0.6]], art: { renewable: [0, 0, 0.85], bio: [-3.4, 2.6, 0.6] } },
  product: { at: [6.2, -7.6], route: [[12, -7.6], [6.2, -7.6]], art: { extra: [0, 0, 0.7] } },
  rest: { at: [12, -24], route: [[24, -24], [3, -24], [3, 0]], art: { residual: [0, 0, 0.8] } },
  terug: { at: [18, -6], route: [[18, -12], [18, 0], [12, 0]], art: { takeback: [0, 0, 0.72] } },
  dienst: { at: [24, 0], route: [[12, 0], [24, 0], [24, -12]], art: { service: [0, 0, 0.62] } },
  snij: { at: [18, 6], route: [[15.5, 0], [15.5, 6], [18, 6]], art: { waste: [0, 0, 0.75] } },
  tweede: { at: [36, -12], route: [[24, -12], [36, -12]], art: { reuse: [0, 0, 0.8] } },
  herstel: { at: [30, -18], route: [[24, -12], [30, -12], [30, -18], [24, -18], [24, -12]], art: { repair: [0, 0, 0.75], parts: [3.6, -3.6, 0.68] } },
  kort: { at: [30, -6], route: [[30, -6], [27, -6], [27, -12], [24, -12]], art: { local: [0, 0, 0.68] } },
};
const SUPPORT = { at: [18, -18], art: { subsidy: [0, 0, 0.75] } };
// Shortcuts have no road: they only show up on the map once a team takes them.
const SHORTCUTS = { dump: { at: [24.4, -31.6], k: 0.62, naam: 'Dumpplek' }, fast: { at: [7.6, -19.4], k: 0.62, naam: 'Wegwerplijn' }, greenwash: { at: [-1.7, -15.9], k: 0.62, naam: 'Vals etiket' } };
const MAIN = [[0, 0], [12, 0], [12, -12], [24, -12], [24, -24]];
const TREES = [[-3, -7], [-1, -10], [5, -16.5], [12.5, -28], [17.5, -30.5], [2, 13], [35, -7]];
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const path = (pts) => `M${pts.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`;
const length = (pts) => pts.slice(1).reduce((s, b, i) => { const [x1, y1] = at(pts[i]), [x2, y2] = at(b); return s + Math.hypot(x2 - x1, y2 - y1); }, 0);
function chevrons(pts, fill) { // one arrow per stretch, so direction is clear without animation
  return pts.slice(1).map((b, i) => {
    const a = pts[i], [x1, y1] = at(a), [x2, y2] = at(b), l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, q = (f, s) => `${(mx + ux * f - uy * s).toFixed(1)} ${(my + uy * f + ux * s).toFixed(1)}`;
    return l < 90 ? '' : `<path class="ar" d="M${q(9, 0)}L${q(-6, 8)}L${q(-2, 0)}L${q(-6, -8)}Z" fill="${fill}"/>`;
  }).join('');
}
const parcels = {};
function parcel(pts, color) { // a small box that travels along an open road
  if (calm) return '';
  parcels[color] ??= (() => { const s = new Scene(); s.at(0, 0, 0.62); s.block(-0.7, -0.7, 0, 1.4, 1.4, 1.2, [color, C.W, color]); return s.body(); })();
  return `<g class="parcel">${parcels[color]}<animateMotion dur="${(length(pts) / 62).toFixed(1)}s" repeatCount="indefinite" path="${path(pts)}"/></g>`;
}
const road = (pts, fill, dash, arrow) => { const d = path(pts); return `<path d="${d}" class="r1" pathLength="1"/><path d="${d}" class="r2" pathLength="1" stroke="${fill}"/><path d="${d}" class="r3" stroke="${dash}"/>${chevrons(pts, arrow)}`; };

function label(p, naam, cls, attrs = '', fill = '', color = '') {
  const [x, y] = at(p), w = naam.replace(/&[^;]+;/g, '.').length * 10.9 + 26, Y = y + 58;
  return `<g class="tag ${cls}" ${attrs}><rect x="${(x - w / 2).toFixed(1)}" y="${Y - 16}" width="${w.toFixed(1)}" height="32" rx="16"${fill && ` style="--f:${fill}"`}/><text x="${x.toFixed(1)}" y="${Y + 6.5}"${color && ` style="--t:${color}"`}>${naam}</text></g>`;
}

/** team: { owned, naam, stijl }; naam must already be escaped. fresh: ids bought just now: their road rolls out and the building drops in. */
export const boardSvg = (team, fresh) => withLook(team.stijl, () => drawBoard(team, fresh));
function drawBoard({ owned, naam }, fresh = []) {
  const phasedOut = owned.includes('renewable') && owned.includes('redesign');
  const shade = [], ink = [], tags = [], ways = [];
  const add = (id, x, y, k, cls = '', attrs = '', arg) => {
    const s = new Scene(); s.at(x * G, y * G, k); draw[id](s, arg);
    shade.push(`<g class="${cls}" ${attrs}>${s.shade.join('')}</g>`); ink.push([x + y, `<g class="${cls}" ${attrs}>${s.ink.join('')}</g>`]);
  };
  const cards = ({ at: [x, y], art }) => { for (const [id, [dx, dy, k]] of Object.entries(art)) { const on = owned.includes(id); add(id, x + dx / G, y + dy / G, k, `bld ${on ? 'on' : 'off'}${fresh.includes(id) ? ' drop' : ''}`, `data-card="${id}"`, true); } };

  for (const p of PLACES) {
    const off = p.id === 'finite' && phasedOut;
    add(`place-${p.id}`, ...p.at, 0.92, off ? 'faded' : '', `data-place="${p.id}"`, owned.includes('redesign'));
    tags.push(p.id === 'factory' && naam ? label(p.at, naam, 'base own') : label(p.at, p.naam, off ? 'gone' : 'base'));
  }
  for (const w of WAYS) {
    const m = MAP[w.id], [x, y] = m.at, g = GROUPS[w.group], on = w.cards.some((c) => owned.includes(c)), isNew = on && !w.cards.some((c) => owned.includes(c) && !fresh.includes(c));
    const pts = w.id === 'rest' && phasedOut ? [...m.route, [12, 0]] : m.route, dark = g.tekst === '#fff', q = 1.8;
    const state = `${on ? 'on' : 'off'}${isNew ? ' new' : ''}`, attrs = `data-way="${w.id}"`;
    ways.push(`<g class="way ${state}" ${attrs}><path d="${path(pts)}" class="r0" stroke="${g.kleur}"/><g class="real">${road(pts, g.kleur, dark ? '#fff' : '#000', dark ? '#fff' : '#000')}${on ? parcel(pts, g.kleur) : ''}</g></g>`);
    ways.unshift(`<path class="plot ${state}" ${attrs} fill="${g.kleur}" d="${path([[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]])}Z"/>`);
    cards(m);
    tags.push(label(m.at, w.naam, `way-tag ${state}`, attrs, g.kleur, g.tekst));
  }
  cards(SUPPORT);
  for (const [id, m] of Object.entries(SHORTCUTS)) {
    cards({ at: m.at, art: { [id]: [0, 0, m.k] } });
    tags.push(label(m.at, m.naam, `way-tag shortcut ${owned.includes(id) ? 'on' : 'off'}`, `data-card="${id}"`, '#000', '#fff'));
  }
  if (owned.includes('subsidy')) tags.push(label(SUPPORT.at, 'Subsidie', 'way-tag on', '', GROUPS.steun.kleur));
  for (const [x, y] of TREES) { const s = new Scene(); s.at(x * G, y * G, 0.9); tree(s, 0, 0, 2 + ((x * 7 + y * 3) & 3) * 0.3, (x + y) % 2 ? C.P : C.Y, (x + y) % 2 ? 'bits' : 'dots'); shade.push(s.shade.join('')); ink.push([x + y, s.ink.join('')]); }
  ink.sort((a, b) => a[0] - b[0]);
  const open = WAYS.filter((w) => w.cards.some((c) => owned.includes(c)));
  const main = phasedOut ? MAIN.slice(1) : MAIN;
  return `<svg class="iso board" viewBox="-140 -312 1400 690" role="img" aria-label="Kaart van het bedrijf. ${open.length} van ${WAYS.length} circulaire wegen open${open.length ? `: ${open.map((w) => w.naam).join(', ')}` : ''}.">
    <g class="roads">${ways.filter((q) => q.startsWith('<path')).join('')}<g class="main">${road(main, C.K, '#fff', '#fff')}${parcel(main, C.W)}</g>${ways.filter((q) => q.startsWith('<g')).join('')}</g>
    <g class="shade">${shade.join('')}</g><g class="ink">${ink.map((q) => q[1]).join('')}</g><g class="tags">${tags.join('')}</g></svg>`;
}

/** Shows on a drawn map what a card would do. Pass null to clear. */
export function preview(svg, cardIds, wayIds) {
  if (!svg) return;
  for (const e of svg.querySelectorAll('.pv')) e.classList.remove('pv');
  svg.classList.toggle('previewing', !!(cardIds || wayIds));
  for (const id of cardIds ?? []) for (const e of svg.querySelectorAll(`[data-card="${id}"]`)) e.classList.add('pv');
  for (const id of wayIds ?? []) for (const e of svg.querySelectorAll(`[data-way="${id}"]`)) e.classList.add('pv');
}
