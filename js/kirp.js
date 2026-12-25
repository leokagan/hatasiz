import { el, sayfa, dugme, sor } from './dom.js';
import { yakinlas } from './yakinlas.js';
import { resimAc, tuvaleCiz, tuvaliBirak, onizlemelik, TAM } from './gorsel.js';

const TUTAMACLAR = [
  ['Sol üst köşe', 1, 1, 0, 0], ['Üst kenar', 0, 1, 0, 0], ['Sağ üst köşe', 0, 1, 1, 0], ['Sağ kenar', 0, 0, 1, 0],
  ['Sağ alt köşe', 0, 0, 1, 1], ['Alt kenar', 0, 0, 0, 1], ['Sol alt köşe', 1, 0, 0, 1], ['Sol kenar', 1, 0, 0, 0],
];
const EN_AZ = 44;

export function dondurulmus({ x, y, w, h, donus }) {
  return { x: 1 - y - h, y: x, w: h, h: w, donus: (donus + 90) % 360 };
}

export function kenarOynat(k, [, sol, ust, sag, alt], dx, dy, enAzW, enAzH) {
  const y = { ...k };
  if (sol) { y.x = Math.max(0, Math.min(k.x + k.w - enAzW, k.x + dx)); y.w = k.x + k.w - y.x; }
  if (sag) y.w = Math.max(enAzW, Math.min(1 - k.x, k.w + dx));
  if (ust) { y.y = Math.max(0, Math.min(k.y + k.h - enAzH, k.y + dy)); y.h = k.y + k.h - y.y; }
  if (alt) y.h = Math.max(enAzH, Math.min(1 - k.y, k.h + dy));
  return y;
}

export async function kirpici(kap, onizleme, ilk, degisti, gecerli = () => true) {
  const resim = await resimAc(onizleme);
  if (!gecerli()) return null;
  let kirp = { ...ilk }, tuval, bakis, alan;
  const kutu = el('div', { sinif: 'kirp-kutu', role: 'group', 'aria-label': 'Fotoğrafı kırp' });
  const cerceve = el('div', { sinif: 'kirp-cerceve' });

  function yerlestir() {
    Object.assign(cerceve.style, {
      left: `${alan.x + kirp.x * alan.en}px`, top: `${alan.y + kirp.y * alan.boy}px`,
      width: `${kirp.w * alan.en}px`, height: `${kirp.h * alan.boy}px`,
    });
  }
  function yaz(yeni) { kirp = yeni; degisti(kirp); yerlestir(); }

  for (const t of TUTAMACLAR) {
    const [ad, sol, ust, sag, alt] = t;
    const d = el('button', { type: 'button', sinif: `tutamac${sol ? ' t-sol' : ''}${ust ? ' t-ust' : ''}${sag ? ' t-sag' : ''}${alt ? ' t-alt' : ''}`, 'aria-label': ad });
    const oynat = (k, dx, dy) => yaz(kenarOynat(k, t, dx / alan.en, dy / alan.boy, Math.min(1, EN_AZ / alan.en), Math.min(1, EN_AZ / alan.boy)));
    let bas = null;
    d.addEventListener('pointerdown', e => { d.setPointerCapture(e.pointerId); bas = { x: e.clientX, y: e.clientY, kirp }; });
    d.addEventListener('pointermove', e => { if (bas) oynat(bas.kirp, e.clientX - bas.x, e.clientY - bas.y); });
    d.addEventListener('lostpointercapture', () => { bas = null; });
    d.addEventListener('keydown', e => {
      const yon = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (!yon) return;
      e.preventDefault();
      oynat(kirp, ...yon);
    });
    cerceve.append(d);
  }

  function kur() {
    bakis?.kapat();
    if (tuval) tuvaliBirak(tuval);
    tuval = tuvaleCiz(resim, { ...TAM, donus: kirp.donus }, 1600);
    const sahne = el('div', { sinif: 'kirp-sahne' });
    kutu.replaceChildren(sahne, cerceve, el('div', { sinif: 'kirp-dugmeler' },
      dugme('Döndür', () => { yaz(dondurulmus(kirp)); kur(); }, { ad: 'dondur' }),
      dugme('Kırpmayı sıfırla', () => yaz({ ...TAM, donus: kirp.donus }))));
    bakis = yakinlas(sahne, tuval, {
      en: tuval.width, boy: tuval.height, sigdir: 'icine', pay: 22,
      degisti: a => { alan = a; yerlestir(); },
    });
  }

  kap.replaceChildren(kutu);
  kur();
  return () => { bakis.kapat(); tuvaliBirak(tuval); };
}

export async function kirpSayfasi(blob, baslik = 'Kırp') {
  let onizleme;
  try {
    ({ onizleme } = await onizlemelik(blob));
  } catch {
    await sor('Bu fotoğraf açılamadı.');
    return null;
  }
  return new Promise(tamam => {
    let kirp = TAM, birak;
    const kap = el('div', { sinif: 'kirp-kap' });
    const s = sayfa(baslik, [kap, el('div', { sinif: 'sira sagda' }, dugme('Tamam', () => s.close('tamam'), { sinif: 'sari' }))],
      { sinif: 'genis', kapaninca: r => { birak?.(); tamam(r === 'tamam' ? kirp : null); } });
    kirpici(kap, onizleme, kirp, k => { kirp = k; }).then(b => { birak = b; });
  });
}
