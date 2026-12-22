// Playful feedback: confetti, flying coins, counting numbers, messages and short sounds.
// With reduced motion only the messages and sounds remain.
import { calm } from './board.js';

const COLORS = ['#F395C7', '#FFF200', '#77C4CD', '#19545E', '#fff'];
const layer = () => document.getElementById('fx') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fx' }));
const rnd = (a, b) => a + Math.random() * (b - a);
function bit(css, frames, opts) { const e = document.createElement('i'); e.style.cssText = css; layer().append(e); e.animate(frames, { fill: 'both', ...opts }).finished.finally(() => e.remove()); }

export function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 60, colors = COLORS) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), d = rnd(60, 260), w = rnd(7, 13), dx = Math.cos(a) * d, dy = Math.sin(a) * d - 120;
    bit(`left:${x}px;top:${y}px;width:${w}px;height:${w * rnd(0.5, 1)}px;background:${colors[i % colors.length]};border:1.5px solid #000`,
      [{ transform: 'translate(-50%,-50%) rotate(0)' }, { transform: `translate(${dx}px,${dy}px) rotate(${rnd(-300, 300)}deg)`, offset: 0.4, easing: 'ease-in' }, { transform: `translate(${dx * 1.3}px,${dy + 420}px) rotate(${rnd(-700, 700)}deg)`, opacity: 0 }],
      { duration: rnd(1100, 1900), easing: 'cubic-bezier(.1,.8,.3,1)' });
  }
}
/** n tokens fly from one rectangle to another. */
export function fly(from, to, n, color) {
  if (calm || !from || !to) return;
  const c = (r) => [r.left + r.width / 2, r.top + r.height / 2], [x, y] = c(from), [X, Y] = c(to);
  for (let i = 0; i < Math.min(n, 9); i++) bit(`left:${x - 12}px;top:${y - 12}px;width:24px;height:24px;border-radius:50%;background:${color};border:2px solid #000`,
    [{ transform: 'scale(.4)' }, { transform: `translate(${(X - x) / 2 + rnd(-40, 40)}px,${(Y - y) / 2 - rnd(40, 110)}px) scale(1.15)`, offset: 0.5 }, { transform: `translate(${X - x}px,${Y - y}px) scale(.6)`, opacity: 0.9 }], { duration: 620, delay: i * 70, easing: 'ease-in-out' });
}
export function count(el, from, to, show = String) {
  if (!el || calm || from === to) return;
  const t0 = performance.now();
  el.textContent = show(from);
  const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0 - 250) / 500)); el.textContent = show(Math.round(from + (to - from) * k)); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  setTimeout(() => { el.textContent = show(to); }, 900); // background tabs get no animation frames
  el.parentElement.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16) rotate(-2deg)' }, { transform: 'scale(1)' }], { duration: 450, delay: 300 });
}
export const shake = (el) => { if (el && !calm) el.animate([0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380 }); };
export const hop = (els) => { if (!calm) for (const e of els) e.animate([{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 480 }); };

/** Message in the corner. html must be safe. */
export function toast(html, color = '#fff', ms = 5000) {
  const box = document.getElementById('toasts') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'toasts', role: 'status' }));
  const e = document.createElement('div'); e.className = 'toast'; e.style.setProperty('--g', color); e.innerHTML = html;
  e.onclick = () => e.remove();
  box.append(e); while (box.children.length > (innerWidth < 640 ? 1 : 3)) box.firstChild.remove();
  setTimeout(() => e.remove(), ms);
}

let ctx = null;
export const sound = { get on() { return localStorage.getItem('enterprise.kringspel.sound') !== 'off'; }, set on(v) { localStorage.setItem('enterprise.kringspel.sound', v ? 'on' : 'off'); } };
const TUNES = { coin: [[880, 0], [1320, 0.07]], road: [[392, 0], [523, 0.09], [659, 0.18], [784, 0.27]], good: [[660, 0], [880, 0.1]], bad: [[220, 0], [175, 0.13]], round: [[523, 0], [523, 0.14], [784, 0.28]], win: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.5], [1047, 0.62]], tap: [[600, 0]] };
export function play(name) {
  if (!sound.on) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    for (const [f, t] of TUNES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.09, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.24);
    }
  } catch { /* no audio on this device */ }
}
