import { dugme, el, kucukResim } from '../dom.js';
import { git, liste } from '../gezinme.js';
import { oturumOzeti } from '../kurallar.js';

export function oturumSonu({ ad, bitti, cevaplar, atlanan }) {
  const kacan = cevaplar.filter(c => c.sonuc !== 'dogru');
  return el('div', { sinif: 'oturum-sonu' },
    el('h1', { tabindex: -1 }, bitti ? `${ad} bitti` : ad),
    cevaplar.length > 0 && el('p', {}, oturumOzeti(cevaplar)),
    atlanan > 0 && el('p', { sinif: 'ikincil' }, `${atlanan} soru atlandı, fotoğrafı açılamadı.`),
    kacan.length > 0 && el('h2', {}, 'Yanlış ve boşlar'),
    kacan.map(c => el('button', { type: 'button', sinif: 'kacan', onclick: () => { liste.ids = kacan.map(x => x.soru); git('soru', c.soru); } },
      kucukResim({ id: c.soru }), el('span', {}, el('b', {}, c.konu ?? 'Konu yok'),
        el('span', { sinif: 'ikincil' }, c.sonuc === 'bos' ? `Boş, doğru cevap ${c.sik}` : `Sen ${c.secilen} dedin, doğru cevap ${c.sik}`)))),
    el('div', { sinif: 'sira sagda' }, dugme('Bitti', () => git(), { sinif: 'sari' })));
}
