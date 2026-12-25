import { dosyaOku } from './veri.js';

const SVG = 'http://www.w3.org/2000/svg';
const YOLLAR = {
  ev: 'M3 10.500l8-7 8 7M5.500 9v9.500h11V9', arti: 'M11 4v14M4 11h14', nokta: 'M5 11h.01M11 11h.01M17 11h.01', kapat: 'M5 5l12 12M17 5L5 17',
  kalem: 'M11 3l5 9-3 7H9l-3-7zM11 3v7', kursun: 'M4 18l1-4L15 4l3 3L8 17z', fosfor: 'M7 13l7-9 4 3-6 9H8zM4 19h9',
  silgi: 'M4 13l8-8 6 6-7 7H8zM8 9l6 6', kement: 'M18.500 8.500c0 2.800-3.400 5-7.500 5s-7.500-2.200-7.500-5 3.400-5 7.500-5 7.500 2.200 7.500 5M6 13c-1 3 1 4 3 5',
  cetvel: 'M3 14L14 3l5 5L8 19zM7 10l2 2M10 7l2 2', geri: 'M8 5L4 9l4 4M4 9h9a4 4 0 010 8h-3', yinele: 'M14 5l4 4-4 4M18 9H9a4 4 0 000 8h3',
  dondur: 'M17 11a6 6 0 11-2-4.500M17 3v4h-4', kamera: 'M3 7h4l1.500-2h5L15 7h4v11H3zM11 15.500a3.200 3.200 0 100-6.400 3.200 3.200 0 000 6.400',
  galeri: 'M3 5h16v12H3zM3 14l4-4 4 4 3-3 5 5M14 8.500h.01', dosya: 'M3 6h5l2 2h9v10H3z', sol: 'M13 4l-7 7 7 7', sag: 'M9 4l7 7-7 7',
  liste: 'M4 6h14M4 11h14M4 16h14', suz: 'M3 6h16M6 11h10M9 16h4', tik: 'M5 11l4 4 8-8', arsiv: 'M3 5h16v4H3zM5 9v9h12V9M9 12h4',
  yazdir: 'M6 8V3h10v5M6 16H3V8h16v8h-3M6 13h10v6H6z', mikrofon: 'M11 3a2.500 2.500 0 00-2.500 2.500v5a2.500 2.500 0 005 0v-5A2.500 2.500 0 0011 3M5 10a6 6 0 0012 0M11 16v3',
  dogru: 'M11 2a9 9 0 100 18 9 9 0 000-18M7 11.500l3 3 5.500-6.500', yanlis: 'M11 2a9 9 0 100 18 9 9 0 000-18M8 8l6 6M14 8l-6 6', bos: 'M11 2a9 9 0 100 18 9 9 0 000-18',
};

export function simge(ad) {
  const s = document.createElementNS(SVG, 'svg');
  const y = document.createElementNS(SVG, 'path');
  s.setAttribute('viewBox', '0 0 22 22');
  s.setAttribute('class', `simge simge-${ad}`);
  s.setAttribute('aria-hidden', 'true');
  y.setAttribute('d', YOLLAR[ad]);
  s.append(y);
  return s;
}

export function el(ad, ozellik = {}, ...cocuk) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'sinif') e.className = v;
    else if (k in e && !k.includes('-') && k !== 'popover') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...cocuk.flat(Infinity).filter(c => c != null && c !== false));
  return e;
}

export const dugme = (metin, tikla, { sinif = 'cam', ad, ...kalan } = {}) =>
  el('button', { type: 'button', sinif: `dugme ${sinif}`, onclick: tikla, ...kalan }, ad && simge(ad), metin);

export const simgeDugme = (ad, etiket, tikla, sinif = '', ozellik = {}) =>
  el('button', { type: 'button', sinif: `yuvarlak ${sinif}`, 'aria-label': etiket, title: etiket, onclick: tikla, ...ozellik }, simge(ad));

export const hataNedeni = e => e?.name === 'QuotaExceededError' ? 'iPad\'de yer kalmamış.' : 'Uygulamayı kapatıp yeniden aç.';

let zaman;
export function bildir(metin) {
  const b = document.getElementById('bildirim');
  b.textContent = metin;
  b.classList.add('acik');
  clearTimeout(zaman);
  zaman = setTimeout(() => b.classList.remove('acik'), 4000);
}

export function sayfa(baslik, icerik, { sinif = '', kapaninca, kapanabilir = () => true } = {}) {
  const kimlik = `b${crypto.randomUUID()}`;
  const d = el('dialog', { sinif: `sayfa ${sinif}`, 'aria-labelledby': kimlik });
  const kapat = simgeDugme('kapat', 'Kapat', () => kapanabilir() && d.close());
  d.append(el('header', {}, el('h2', { id: kimlik }, baslik), kapat), el('div', { sinif: 'sayfa-ic' }, icerik));
  d.addEventListener('cancel', e => { if (!kapanabilir()) e.preventDefault(); });
  d.addEventListener('click', e => { if (e.target === d && kapanabilir()) d.close(); });
  d.addEventListener('close', () => { d.remove(); kapaninca?.(d.returnValue); });
  document.body.append(d);
  d.showModal();
  return d;
}

export function sor(metin, secenekler = ['Tamam'], { tehlikeli = false } = {}) {
  return new Promise(tamam => {
    const d = el('dialog', { sinif: 'sayfa soru-kutusu', role: 'alertdialog', 'aria-label': metin }, el('p', {}, metin),
      el('div', { sinif: 'sira' }, secenekler.map((s, i) =>
        dugme(s, () => d.close(String(i)), { sinif: i ? 'duz' : tehlikeli ? 'duz tehlike' : 'sari' }))));
    d.addEventListener('close', () => { d.remove(); tamam(d.returnValue === '' ? -1 : Number(d.returnValue)); });
    document.body.append(d);
    d.showModal();
  });
}

export function menu(kaynak, maddeler) {
  const m = el('div', { sinif: 'menu', popover: 'auto' });
  for (const x of maddeler.filter(Boolean)) {
    if (x.baslik) { m.append(el('div', { sinif: 'menu-baslik' }, x.baslik)); continue; }
    m.append(el('button', {
      type: 'button', disabled: x.kapali, sinif: x.tehlike && 'tehlike', 'aria-pressed': 'secili' in x ? String(x.secili) : null,
      onclick: () => { m.hidePopover(); x.is(); },
    }, x.ad && simge(x.ad), el('span', {}, x.metin), x.secili && simge('tik'), x.isaret && el('i', { sinif: 'isaret' })));
  }
  popoverAc(kaynak, m);
}

export function popoverAc(kaynak, m) {
  document.body.append(m);
  m.addEventListener('toggle', e => { if (e.newState === 'closed') m.remove(); });
  m.showPopover();
  const k = kaynak.getBoundingClientRect();
  const { offsetWidth: en, offsetHeight: boy } = m;
  const alt = k.bottom + 8 + boy <= innerHeight - 8;
  m.style.left = `${Math.max(8, Math.min(innerWidth - en - 8, k.left + k.width / 2 < innerWidth / 2 ? k.left : k.right - en))}px`;
  m.style.top = `${Math.max(8, alt ? k.bottom + 8 : k.top - boy - 8)}px`;
  m.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

export function blobaBagla(resim, blob) {
  const url = URL.createObjectURL(blob);
  resim.onload = resim.onerror = () => URL.revokeObjectURL(url);
  resim.src = url;
}

const gozcu = new IntersectionObserver(girisler => {
  for (const { isIntersecting, target } of girisler) {
    if (!isIntersecting) continue;
    gozcu.unobserve(target);
    dosyaOku(target.dataset.soru, 'kucuk').then(blob => {
      if (blob) blobaBagla(target.firstChild, blob);
      else target.replaceChildren('Fotoğraf bulunamadı');
    });
  }
}, { rootMargin: '300px' });

export const izlemeyiBirak = () => gozcu.disconnect();

export function kucukResim(soru) {
  const k = el('div', { sinif: 'kucuk-resim' }, el('img', { alt: '', decoding: 'async' }));
  k.dataset.soru = soru.id;
  gozcu.observe(k);
  return k;
}
