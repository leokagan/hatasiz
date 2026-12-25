import { el, sayfa, dugme } from '../dom.js';
import { git } from '../gezinme.js';

export function eksikPaneli(gruplar) {
  const s = sayfa('Eksik konular', gruplar.map(g => el('section', { sinif: 'eksik-ders' },
    el('h3', {}, `${g.sinav} ${g.ders}`),
    g.konular.map(({ konu, adet }) => el('div', { sinif: 'eksik-konu' },
      el('span', {}, konu ?? 'Konu yok'), el('span', { sinif: 'ikincil' }, `${adet} soru`),
      dugme(konu ? 'Bu konuyu çöz' : 'Bunları çöz', () => { s.close(); git('coz', g.sinav, g.ders, konu ?? '-'); }, { sinif: 'duz' }))))));
}
