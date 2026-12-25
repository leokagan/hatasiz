import { el } from '../dom.js';
import { sorulariOku } from '../veri.js';
import { ayar } from '../ayar.js';
import { sinavi } from '../kurallar.js';
import { ALAN_ADI } from '../sabitler.js';
import { dersAdi, gorunenDersler } from '../secim.js';
import { kabuk } from './kabuk.js';
import { soruHucresi, suzulenListe } from './ders.js';

const gunAdi = new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long' });

export async function arsivEkrani(kap) {
  const hepsi = await sorulariOku();
  const sinav = sinavi(ayar.alan);
  const arsiv = hepsi.filter(s => s.arsiv && s.sinav === sinav);
  const l = suzulenListe(arsiv, uyan => {
    const gruplar = gorunenDersler(ayar.alan, hepsi).map(d => [d, uyan.filter(s => s.ders === d)]).filter(([, s]) => s.length);
    const ids = () => gruplar.flatMap(([, s]) => s.map(x => x.id));
    return gruplar.map(([d, sorular]) => el('section', { sinif: 'serit' },
      el('div', { sinif: 'serit-baslik' }, el('h2', {}, dersAdi(sinav, d)), el('span', { sinif: 'ikincil' }, sorular.length)),
      el('div', { sinif: 'izgara' }, sorular.map(s => soruHucresi(s, `Arşive geçti: ${gunAdi.format(s.arsiv)}`, ids)))));
  });
  if (arsiv.length) l.tazele();
  else l.kap.append(el('div', { sinif: 'bosluk' }, el('p', {}, `Arşivde ${ALAN_ADI[ayar.alan]} sorusu yok. Bir soru, en az 7 gün arayla iki kez doğru çözülünce ya da "Anladım, arşivle" dediğinde buraya gelir.`)));
  return kabuk(kap, {
    sorular: hepsi, secili: 'arsiv',
    sag: arsiv.length > 0 && el('div', { sinif: 'cam kapsul' }, l.dugme),
    icerik: [el('div', { sinif: 'baslik' }, el('h1', {}, 'Arşiv'), el('span', { sinif: 'ikincil' }, ALAN_ADI[ayar.alan])), l.kap],
  });
}
