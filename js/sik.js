import { el } from './dom.js';
import { SIKLAR } from './sabitler.js';

export function sikSecici({ secili = null, secildi, etiket = 'Şıklar' }) {
  const kok = el('div', { sinif: 'siklar', role: 'radiogroup', 'aria-label': etiket });
  const dugmeler = SIKLAR.map(s => el('button', { type: 'button', sinif: 'sik', role: 'radio', 'aria-label': `${s} şıkkı`, onclick: () => sec(s) }, s));
  function goster(s) {
    secili = s;
    dugmeler.forEach((d, i) => {
      d.setAttribute('aria-checked', String(SIKLAR[i] === s));
      d.tabIndex = SIKLAR[i] === (s ?? 'A') ? 0 : -1;
    });
  }
  function sec(s) { goster(s); secildi(s); }
  kok.addEventListener('keydown', e => {
    const yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!yon) return;
    e.preventDefault();
    const i = (dugmeler.indexOf(document.activeElement) + yon + 5) % 5;
    sec(SIKLAR[i]);
    dugmeler[i].focus();
  });
  kok.append(...dugmeler);
  goster(secili);
  return { kok, sec, goster };
}

export function sonucSiklari(dogru, secilen) {
  return el('div', { sinif: 'siklar', role: 'group', 'aria-label': 'Şıklar' }, SIKLAR.map(s => {
    const senin = s === secilen && s !== dogru;
    return el('div', { sinif: `sonuc-sik${s === dogru ? ' dogru' : senin ? ' yanlis' : ''}` },
      el('span', { sinif: 'sik', role: 'img', 'aria-label': `${s} şıkkı${s === dogru ? ', doğru cevap' : senin ? ', senin cevabın, yanlış' : ''}` }, s),
      el('small', { 'aria-hidden': 'true' }, s === dogru ? '✓ doğru' : senin ? '✕ senin' : ''));
  }));
}
