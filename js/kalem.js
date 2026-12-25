import { el, simgeDugme, popoverAc, menu } from './dom.js';
import { ayar, ayarla } from './ayar.js';
import { RENKLER, FOSFORLAR, KALINLIK, renkKodu } from './cizim.js';
import { koyuTema } from './tuval.js';

const ADLAR = { kalem: 'Tükenmez kalem', kursun: 'Kurşun kalem', fosfor: 'Fosforlu kalem', silgi: 'Silgi', kement: 'Kement' };
const KALINLIK_ADI = ['ince', 'orta', 'kalın'];

export function kalemCubugu(tuval) {
  let cetvelAcik = false, sonKalem = 'kalem';
  const k = () => ayar.kalem;
  const yaz = degisen => { ayarla('kalem', { ...k(), ...degisen }); tazele(); };

  const araclar = Object.fromEntries(Object.entries(ADLAR).map(([ad, etiket]) => [ad, simgeDugme(ad, etiket, () => sec(ad), ad === 'kement' ? 'genisse' : '')]));
  const cetvel = simgeDugme('cetvel', 'Cetvel', cetveliDegistir, 'genisse');
  const nokta = el('i', { sinif: 'renk-noktasi' });
  const renk = el('button', { type: 'button', sinif: 'yuvarlak', onclick: () => renkAc() }, nokta);
  const daha = simgeDugme('nokta', 'Diğer araçlar', () => menu(daha, [
    { ad: 'kement', metin: 'Kement', secili: k().arac === 'kement', is: () => sec('kement') },
    { ad: 'cetvel', metin: 'Cetvel', secili: cetvelAcik, is: cetveliDegistir },
  ]), 'darsa');
  const geri = simgeDugme('geri', 'Geri al', tuval.geri), yinele = simgeDugme('yinele', 'Yinele', tuval.yinele);
  const kok = el('div', { sinif: 'kalem-cubugu cam', role: 'toolbar', 'aria-label': 'Kalem araçları' },
    Object.values(araclar), cetvel, daha, renk, el('i', { sinif: 'dikey-cizgi' }), geri, yinele);

  function cetveliDegistir() { cetvelAcik = !cetvelAcik; tuval.cetvelAc(cetvelAcik); tazele(); }

  function sec(ad) {
    if (k().arac === ad) {
      if (ad === 'silgi') return menu(araclar.silgi, [['cizgi', 'Çizgiyi sil'], ['parca', 'Parça sil']]
        .map(([silgi, metin]) => ({ metin, secili: k().silgi === silgi, is: () => yaz({ silgi }) })));
      if (ad !== 'kement') renkAc();
      return;
    }
    tuval.secimiBirak();
    yaz({ arac: ad });
  }

  function renkAc() {
    const arac = KALINLIK[k().arac] ? k().arac : sonKalem;
    const [enAz, enCok] = KALINLIK[arac];
    const kalinliklar = arac === 'fosfor' ? [12, 20, 32] : [1.4, 2.4, 4.4];
    const kap = el('div', { sinif: 'menu renk-kutusu', popover: 'auto' });
    const degis = d => { yaz({ arac, [arac]: { ...k()[arac], ...d } }); ciz(); };
    const ozel = el('input', { type: 'color', 'aria-label': 'Başka renk', onchange: e => degis({ r: e.target.value }) });
    const surgu = el('input', { type: 'range', min: enAz, max: enCok, step: .2, 'aria-label': 'Kalınlık', oninput: e => degis({ k: Number(e.target.value) }) });
    const renkler = Object.entries(arac === 'fosfor' ? FOSFORLAR : RENKLER).map(([ad, [metin]]) => {
      const i = el('i', { sinif: 'renk-noktasi' });
      i.style.background = renkKodu(ad, koyuTema.matches);
      return el('button', { type: 'button', sinif: 'yuvarlak', 'aria-label': metin, 'data-renk': ad, onclick: () => degis({ r: ad }) }, i);
    });
    const kalinlar = kalinliklar.map((n, i) => {
      const cizgi = el('i', { sinif: 'kalinlik-ornegi' });
      cizgi.style.height = `${n}px`;
      return el('button', { type: 'button', sinif: 'secenek', 'aria-label': KALINLIK_ADI[i], 'data-kalinlik': n, onclick: () => degis({ k: n }) }, cizgi);
    });
    function ciz() {
      const s = k()[arac];
      for (const d of renkler) d.setAttribute('aria-pressed', String(d.dataset.renk === s.r));
      for (const d of kalinlar) d.setAttribute('aria-pressed', String(Number(d.dataset.kalinlik) === s.k));
      ozel.value = renkKodu(s.r, koyuTema.matches);
      surgu.value = s.k;
    }
    kap.append(el('div', { sinif: 'sira' }, renkler, ozel), el('div', { sinif: 'sira' }, kalinlar), surgu);
    ciz();
    popoverAc(renk, kap);
  }

  function tazele() {
    const { arac } = k();
    if (KALINLIK[arac]) sonKalem = arac;
    const s = k()[sonKalem];
    for (const [ad, d] of Object.entries(araclar)) d.setAttribute('aria-pressed', String(ad === arac));
    cetvel.setAttribute('aria-pressed', String(cetvelAcik));
    nokta.style.background = renkKodu(s.r, koyuTema.matches);
    const ad = (RENKLER[s.r] ?? FOSFORLAR[s.r])?.[0].toLocaleLowerCase('tr') ?? 'özel renk';
    const oran = (s.k - KALINLIK[sonKalem][0]) / (KALINLIK[sonKalem][1] - KALINLIK[sonKalem][0]);
    renk.setAttribute('aria-label', `Renk ve kalınlık, ${ad}, ${KALINLIK_ADI[oran < .15 ? 0 : oran < .45 ? 1 : 2]}`);
    geri.disabled = !tuval.geriVar();
    yinele.disabled = !tuval.yineleVar();
  }
  tazele();
  return { kok, tazele };
}
