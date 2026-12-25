import { el, dugme, simge, simgeDugme } from '../dom.js';
import { ayar, ayarla } from '../ayar.js';
import { adres, git, yenile } from '../gezinme.js';
import { kalanlar, sinavi } from '../kurallar.js';
import { alanSecici, dersAdi, gorunenDersler, kisaltma } from '../secim.js';
import { soruEkleMenusu } from './ekle.js';

const konumlar = new Map();
let dersKonum = 0, odakSecicide = false;

export const kalanSayisi = (sorular, sinav, ders) => kalanlar(sorular).filter(s => s.sinav === sinav && s.ders === ders).length;
export const evDugmesi = () => simgeDugme('ev', 'Ana sayfa', () => git(), 'cam');

function panelKur(sorular, secili) {
  const sinav = sinavi(ayar.alan);
  const dersler = el('div', { sinif: 'yan-dersler' }, gorunenDersler(ayar.alan, sorular).map(d => {
    const n = kalanSayisi(sorular, sinav, d);
    return el('a', { sinif: 'yan-satir', href: adres('ders', sinav, d), 'aria-current': secili === `${sinav} ${d}` && 'page' },
      kisaltma(d), el('span', {}, dersAdi(sinav, d)), n > 0 && el('small', { 'aria-label': `kalan ${n} soru` }, n));
  }));
  const secici = alanSecici(ayar.alan, alan => {
    ayarla('alan', alan);
    dersKonum = 0;
    odakSecicide = true;
    if (secili === 'ana' || secili === 'arsiv') yenile();
    else git();
  });
  const logo = el('picture', {}, el('source', { srcset: 'simgeler/simge-koyu.svg', media: '(prefers-color-scheme: dark)' }),
    el('img', { src: 'simgeler/simge.svg', alt: '', width: 32, height: 32 }));
  const kok = el('nav', { sinif: 'yan cam', 'aria-label': 'Menü' },
    el('a', { sinif: 'yan-ad', href: adres(), 'aria-label': 'Hatasız, ana sayfa', 'aria-current': secili === 'ana' && 'page' }, logo, 'Hatasız'),
    secici, dersler,
    el('a', { sinif: 'yan-satir yan-arsiv', href: adres('arsiv'), 'aria-current': secili === 'arsiv' && 'page' }, el('span', { sinif: 'kisaltma' }, simge('arsiv')), el('span', {}, 'Arşiv')));
  return { kok, dersler, secici };
}

export function kabuk(kap, { sorular, secili, sag, icerik, alt }) {
  const kaydir = el('main', { sinif: 'kaydir' }, icerik);
  const { kok, dersler, secici } = panelKur(sorular, secili);
  kap.append(kok, el('div', { sinif: 'govde' }, el('header', { sinif: 'ust' }, el('span'), el('span'), el('div', { sinif: 'ust-sag' }, sag)),
    kaydir, el('div', { sinif: 'kenar-golge' }), alt));
  const ad = location.hash;
  kap.addEventListener('goster', () => {
    kaydir.scrollTop = konumlar.get(ad) ?? 0;
    dersler.scrollTop = dersler.scrollLeft = dersKonum;
    if (odakSecicide) secici.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    odakSecicide = false;
  });
  return () => { konumlar.set(ad, kaydir.scrollTop); dersKonum = dersler.scrollTop || dersler.scrollLeft; };
}

export function altSerit({ kalan, coz, ekleBaglami, not, imza }) {
  const ekle = dugme('Soru ekle', e => soruEkleMenusu(e.currentTarget, ekleBaglami), { sinif: kalan ? 'cam' : 'sari', ad: 'arti', id: 'soru-ekle' });
  return el('footer', { sinif: 'alt' }, not,
    el('div', { sinif: 'sira' }, ekle, kalan > 0 && dugme('Çözmeye başla', coz, { sinif: 'sari', id: 'coz' })), imza);
}
