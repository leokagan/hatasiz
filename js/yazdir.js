import { el } from './dom.js';
import { dosyaOku } from './veri.js';
import { resimAc, yazdirmalik } from './gorsel.js';
import { SIKLAR } from './sabitler.js';

// Ölçüler milimetre: A4'ün içi 186 x 273, iki sütun.
const SUTUN = { en: 88, boy: 258 };
const EK = 20;

export function sayfala(oranlar) {
  const sayfalar = [];
  let kalan = 0, sutun = 1;
  oranlar.forEach((oran, i) => {
    const boy = Math.min(SUTUN.en * oran, SUTUN.boy - EK);
    if (boy + EK > kalan) {
      sutun = 1 - sutun;
      if (sutun === 0) sayfalar.push([[], []]);
      kalan = SUTUN.boy;
    }
    sayfalar.at(-1)[sutun].push({ i, boy });
    kalan -= boy + EK;
  });
  return sayfalar;
}

export async function yazdir(sorular, ilerleme) {
  const kok = document.getElementById('yazdir');
  const resimler = [], urller = [];
  for (const [n, s] of sorular.entries()) {
    ilerleme(n + 1, sorular.length);
    const foto = await dosyaOku(s.id, 'foto');
    if (!foto) continue;
    const kucuk = await yazdirmalik(foto);
    const { naturalWidth: en, naturalHeight: boy } = await resimAc(kucuk);
    const url = URL.createObjectURL(kucuk);
    urller.push(url);
    resimler.push({ s, oran: boy / en, img: el('img', { src: url, alt: '' }) });
  }
  const soru = ({ i, boy }) => {
    const { s, img } = resimler[i];
    img.style.maxHeight = `${boy}mm`;
    return el('div', { sinif: 'y-soru' }, el('p', {}, el('b', {}, `${i + 1}.`), ` ${s.sinav} ${s.ders}`), img, el('p', { sinif: 'y-siklar' }, SIKLAR.map(x => el('span', {}, x))));
  };
  kok.replaceChildren(...sayfala(resimler.map(r => r.oran)).map(sutunlar => el('div', { sinif: 'y-sayfa' }, sutunlar.map(s => el('div', { sinif: 'y-sutun' }, s.map(soru))))),
    el('div', { sinif: 'y-sayfa y-anahtar' }, el('h1', {}, 'Cevap anahtarı'), el('ol', {}, resimler.map(({ s }) => el('li', {}, s.sik)))));
  await Promise.all(resimler.map(r => r.img.decode()));
  addEventListener('afterprint', () => { kok.replaceChildren(); urller.forEach(u => URL.revokeObjectURL(u)); }, { once: true });
  window.print();
}
