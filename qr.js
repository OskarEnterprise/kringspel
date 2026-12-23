// A small QR code generator (byte mode, error correction M, versions 3 to 6: up to 106 characters).
// Written here because the game loads no external scripts.
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const VERSIONS = { 3: [1, 44, 26], 4: [2, 32, 18], 5: [2, 43, 24], 6: [4, 27, 16] }; // blocks, data and error bytes in each

function errorBytes(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); }
  return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

/** Rows of true (dark) and false. */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = [3, 4, 5, 6].find((k) => bytes.length + 2 <= VERSIONS[k][0] * VERSIONS[k][1]);
  if (!v) throw new Error('Text too long for this QR code');
  const [blocks, size, ec] = VERSIONS[v], total = blocks * size, N = 17 + 4 * v;
  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}${bytes.map((b) => b.toString(2).padStart(8, '0')).join('')}`;
  bits += '0'.repeat(Math.min(4, total * 8 - bits.length)); bits += '0'.repeat((8 - (bits.length % 8)) % 8);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < total; i++) data.push(i % 2 ? 17 : 236);
  const D = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size)), X = D.map((d) => errorBytes(d, ec)), all = [];
  for (let i = 0; i < size; i++) for (const d of D) all.push(d[i]);
  for (let i = 0; i < ec; i++) for (const x of X) all.push(x[i]);
  const stream = all.map((b) => b.toString(2).padStart(8, '0')).join('');

  const m = Array.from({ length: N }, () => Array(N).fill(null)), put = (r, c, on) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = !!on; };
  for (const [R, C] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const q = Math.max(Math.abs(r - 3), Math.abs(c - 3)); put(R + r, C + c, q !== 2 && q !== 4); }
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(N - 7 + r, N - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
  const format = (mask) => { // both copies of the format bits
    let d = mask << 10; for (let i = 14; i >= 10; i--) if (d & (1 << i)) d ^= 0x537 << (i - 10); // level M = 00
    const f = ((mask << 10) | d) ^ 0x5412, bit = (i) => (f >> i) & 1;
    for (let i = 0; i < 6; i++) { m[i][8] = !!bit(i); m[8][5 - i] = !!bit(9 + i); }
    m[7][8] = !!bit(6); m[8][8] = !!bit(7); m[8][7] = !!bit(8);
    for (let i = 0; i < 8; i++) m[8][N - 1 - i] = !!bit(i);
    for (let i = 8; i < 15; i++) m[N - 15 + i][8] = !!bit(i);
    m[N - 8][8] = true;
  };
  format(0);
  const free = []; let up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const k of [c, c - 1]) if (m[r][k] === null) free.push([r, k]); } up = !up; }
  let best = null, low = Infinity;
  MASKS.forEach((f, k) => {
    free.forEach(([r, c], i) => { m[r][c] = (stream[i] === '1') !== (f(r, c) === 0); }); format(k);
    const p = penalty(m); if (p < low) { low = p; best = m.map((r) => [...r]); }
  });
  return best;
}
function penalty(m) {
  const N = m.length, lines = [...m, ...m.map((_, c) => m.map((r) => r[c]))].map((l) => l.map(Number).join('')); let p = 0, dark = 0;
  for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) ?? []) p += run.length - 2; for (const s of ['10111010000', '00001011101']) for (let i = l.indexOf(s); i >= 0; i = l.indexOf(s, i + 1)) p += 40; }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
  return p + Math.floor(Math.abs((dark / N / N) * 100 - 50) / 5) * 10;
}
export function qrSvg(text) {
  const m = qrMatrix(text), n = m.length + 8;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR-code om mee te doen"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${m.map((r, y) => r.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')).join('')}"/></svg>`;
}
