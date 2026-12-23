// Pop-ups in the style of the game. They replace the browser's own confirm(): the page stays in charge.
import { calm } from './board.js';

const open = new Set();
/** Shows html in a dialog. locked: it cannot be dismissed with Escape or a click next to it. onClose(value) runs once. */
export function modal(id, html, { locked = false, wide = false, label = '', onClose } = {}) {
  document.getElementById(id)?.finish();
  const back = document.activeElement, d = Object.assign(document.createElement('dialog'), { id, className: `pop${wide ? ' wide' : ''}`, innerHTML: html });
  if (label) d.setAttribute('aria-label', label);
  // Cleans up at once: in a background tab the browser fires the close event much later.
  let done = false;
  d.finish = (v) => { if (done) return; done = true; open.delete(d); if (d.open) d.close(); d.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); onClose?.(v); };
  d.addEventListener('cancel', (e) => { if (locked) e.preventDefault(); });
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-answer]');
    if (b) d.finish(b.dataset.answer === 'yes');
    else if (e.target === d && !locked) d.finish();
    else if (e.target === d && !calm) d.animate([{ transform: 'none' }, { transform: 'scale(1.015)' }, { transform: 'none' }], { duration: 180 });
  });
  d.addEventListener('close', () => d.finish()); // Escape
  document.body.append(d); open.add(d); d.showModal();
  (d.querySelector('[autofocus]') ?? d.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
  return d;
}
/** Asks something; resolves true only when the player agrees. Texts must be safe html. Without `nee` there is one button. */
export const ask = ({ titel, tekst, ok = 'Ja', nee = 'Nee', beeld = '', kleur = 'turquoise', locked = false }) => new Promise((resolve) => modal('ask', `
  ${beeld ? `<div class="pic ${kleur}">${beeld}</div>` : ''}<div class="body"><h2>${titel}</h2>${tekst ? `<p>${tekst}</p>` : ''}
  <div class="row">${nee ? `<button class="ghost" data-answer="no">${nee}</button>` : ''}<button data-answer="yes" autofocus>${ok}</button></div></div>`, { label: titel.replace(/<[^>]+>/g, ''), locked, onClose: (v) => resolve(!!v) }));
export const closeAll = () => { for (const d of [...open]) d.finish(); };
