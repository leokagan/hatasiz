import { el, dugme, kucukResim, simge, menu, sayfa } from '../dom.js';
import { sorulariOku } from '../veri.js';
import { ayar } from '../ayar.js';
import { adres, git, liste } from '../gezinme.js';
import { bugun, eksikKonular, oturumSirasi, sayac, sinavi } from '../kurallar.js';
import { alanSecici, dersAdi, gorunenDersler, kisaltma } from '../secim.js';
import { ALAN_ADI, IMZA } from '../sabitler.js';
import { altSerit, kabuk, kalanSayisi } from './kabuk.js';
import { eksikPaneli } from './eksik.js';
import { anaMenu, evAnlat, evdeDegil, yedekGerek } from './menu.js';

const SERIT = 8;

function serit(sinav, ders, sorular) {
  const ac = s => { liste.ids = sorular.map(x => x.id); git('soru', s.id); };
  return el('section', { sinif: 'serit' },
    el('a', { sinif: 'serit-baslik', href: adres('ders', sinav, ders) }, kisaltma(ders), el('h2', {}, dersAdi(sinav, ders)), el('span', { sinif: 'ikincil' }, `Kalan ${sorular.length}`)),
    el('div', { sinif: 'serit-ic' },
      sorular.slice(0, SERIT).map(s => el('button', { type: 'button', sinif: 'hucre', onclick: () => ac(s), 'aria-label': `${ders} sorusu, ${s.konu ?? 'Konu yok'}` },
        kucukResim(s), el('small', {}, s.konu ?? 'Konu yok'))),
      sorular.length > SERIT && el('a', { sinif: 'hepsi', href: adres('ders', sinav, ders) }, 'Hepsi')));
}

function dersSor(sorular) {
  const kap = el('div', { sinif: 'secim-listesi' });
  const ciz = alan => kap.replaceChildren(...gorunenDersler(alan, sorular).map(d => {
    const sinav = sinavi(alan), n = kalanSayisi(sorular, sinav, d);
    return el('button', { type: 'button', disabled: !n, onclick: () => { s.close(); git('coz', sinav, d); } },
      el('span', {}, dersAdi(sinav, d)), el('span', { sinif: 'ikincil' }, n ? `Kalan ${n}` : 'Soru yok'));
  }));
  ciz(ayar.alan);
  const s = sayfa('Hangi ders?', [alanSecici(ayar.alan, ciz), kap], { sinif: 'dar' });
}

export async function anaEkran(kap) {
  const hepsi = await sorulariOku();
  const sinav = sinavi(ayar.alan), dersler = gorunenDersler(ayar.alan, hepsi);
  const gun = bugun();
  const buSinav = oturumSirasi(hepsi.filter(s => s.sinav === sinav), gun);
  const kalan = oturumSirasi(hepsi, gun).length;
  const eksik = eksikKonular(hepsi);
  const eksikSayisi = eksik.reduce((t, g) => t + g.konular.length, 0);
  const dolu = dersler.filter(d => buSinav.some(s => s.ders === d));
  const yedekle = yedekGerek(hepsi);

  const daha = el('button', { type: 'button', sinif: 'yuvarlak', 'aria-label': yedekle ? 'Diğer, yedek almanın zamanı geldi' : 'Diğer', onclick: () => menu(daha, anaMenu(hepsi)) },
    simge('nokta'), yedekle && el('i', { sinif: 'isaret' }));

  const icerik = [
    el('div', { sinif: 'baslik' }, el('h1', {}, ALAN_ADI[ayar.alan]), el('span', { sinif: 'ikincil' }, sayac())),
    !hepsi.length && el('div', { sinif: 'bosluk' }, el('p', {}, 'Yanlış yaptığın soruyu çek, doğru şıkkını gir. Sonra burada yeniden çözersin.'),
      evdeDegil() && el('p', { sinif: 'ikincil' }, 'Soru eklemeden önce uygulamayı ana ekrana ekle. Safari\'deki sorular oraya kendiliğinden geçmez.'),
      evdeDegil() && dugme('Nasıl eklenir?', evAnlat, { sinif: 'duz' })),
    hepsi.length > 0 && !dolu.length && el('div', { sinif: 'bosluk' }, el('p', {}, `${ALAN_ADI[ayar.alan]} için kalan soru yok.`)),
    dolu.map(d => serit(sinav, d, buSinav.filter(s => s.ders === d))),
  ];

  if (hepsi.length && !ayar.evAnlatildi && evdeDegil()) kap.addEventListener('goster', evAnlat, { once: true });
  return kabuk(kap, {
    sorular: hepsi, secili: 'ana', icerik,
    sag: el('div', { sinif: 'cam kapsul' }, eksikSayisi > 0 && el('button', { type: 'button', sinif: 'eksik', id: 'eksik', onclick: () => eksikPaneli(eksik) }, 'Eksik konular', el('b', {}, eksikSayisi)), daha),
    alt: altSerit({ kalan, coz: () => dersSor(hepsi), ekleBaglami: {}, imza: el('p', { sinif: 'imza' }, IMZA) }),
  });
}
