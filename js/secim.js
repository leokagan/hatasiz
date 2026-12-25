import { el, sayfa, simge } from './dom.js';
import { ayar, ayarla } from './ayar.js';
import { dersler, konular } from './konular.js';
import { alanDersleri, sinavi } from './kurallar.js';
import { sorulariOku } from './veri.js';
import { ALAN_ADI, KISALTMA, NEDENLER } from './sabitler.js';

export const kisaltma = ders => el('span', { sinif: 'kisaltma', 'aria-hidden': 'true' }, KISALTMA[ders]);

export const dersAdi = (sinav, ders) => sinav === 'AYT' ? `AYT ${ders === 'Türk Dili ve Edebiyatı' ? 'Edebiyat' : ders}` : ders;

export const gorunenDersler = (alan, sorular) => alanDersleri(dersler(sinavi(alan)), alan, sorular);

function listeSec(baslik, gruplar, secili, { aranir = false } = {}) {
  return new Promise(tamam => {
    let sonuc;
    const kap = el('div', { sinif: 'secim-listesi' });
    const ciz = aranan => kap.replaceChildren(...gruplar.flatMap(g => {
      const uyan = g.maddeler.filter(m => m.metin.toLocaleLowerCase('tr').includes(aranan));
      return uyan.length ? [g.baslik && el('h3', {}, g.baslik), ...uyan.map(m => el('button', {
        type: 'button', 'aria-pressed': String(m.deger === secili), onclick: () => { sonuc = { deger: m.deger }; d.close(); },
      }, el('span', {}, m.metin), m.deger === secili && simge('tik')))].filter(Boolean) : [];
    }));
    const ara = aranir && el('input', {
      type: 'search', placeholder: 'Konu ara', 'aria-label': 'Konu ara', autocomplete: 'off',
      oninput: e => ciz(e.target.value.trim().toLocaleLowerCase('tr')),
    });
    ciz('');
    const d = sayfa(baslik, [ara, kap], { sinif: 'dar', kapaninca: () => tamam(sonuc) });
  });
}

export async function dersSec(alan, secili) {
  const maddeler = gorunenDersler(alan, await sorulariOku()).map(d => ({ metin: d, deger: d }));
  return listeSec(`${ALAN_ADI[alan]} dersi`, [{ maddeler }], secili);
}

export function konuSec(sinav, ders, secili) {
  const hepsi = konular(sinav, ders).map(k => ({ metin: k, deger: k }));
  const son = (ayar.sonKonular[`${sinav} ${ders}`] ?? []).map(k => ({ metin: k, deger: k }));
  return listeSec('Konu', [
    { maddeler: [{ metin: 'Konu yok', deger: null }] },
    { baslik: 'Son kullandıkların', maddeler: son },
    { baslik: `${sinav} ${ders}`, maddeler: hepsi },
  ], secili, { aranir: true });
}

export function konuKullanildi(sinav, ders, konu) {
  if (!konu) return;
  const ad = `${sinav} ${ders}`;
  const son = [konu, ...(ayar.sonKonular[ad] ?? []).filter(k => k !== konu)].slice(0, 3);
  ayarla('sonKonular', { ...ayar.sonKonular, [ad]: son });
}

export function nedenSecici(secili, secildi) {
  const kok = el('div', { sinif: 'nedenler', role: 'group', 'aria-label': 'Hata nedeni' });
  const ciz = () => kok.replaceChildren(...NEDENLER.map(n => el('button', {
    type: 'button', sinif: 'secenek', 'aria-pressed': String(n === secili),
    onclick: () => { secili = n === secili ? null : n; ciz(); kok.children[NEDENLER.indexOf(n)].focus(); secildi(secili); },
  }, n)));
  ciz();
  return kok;
}

export function bolmeli(secenekler, secili, secildi, etiket) {
  const kok = el('div', { sinif: 'bolmeli', role: 'group', 'aria-label': etiket });
  kok.append(...secenekler.map(([deger, metin]) => el('button', {
    type: 'button', 'aria-pressed': String(deger === secili),
    onclick: e => {
      for (const d of kok.children) d.setAttribute('aria-pressed', String(d === e.currentTarget));
      secildi(deger);
    },
  }, metin)));
  return kok;
}

export function alanSecici(secili, secildi) {
  const kok = bolmeli(Object.keys(ALAN_ADI).map(a => [a, a]), secili, secildi, 'Sınav ve alan');
  Object.values(ALAN_ADI).forEach((ad, i) => kok.children[i].setAttribute('aria-label', ad));
  return kok;
}

export const satir = (etiket, deger, tikla) => el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, etiket),
  el('button', { type: 'button', sinif: 'alan-deger', 'aria-label': `${etiket}: ${deger ?? 'seçilmedi'}`, onclick: tikla },
    el('span', {}, deger ?? ''), el('span', { sinif: 'ikincil', 'aria-hidden': 'true' }, deger ? 'Değiştir' : 'Seç')));
