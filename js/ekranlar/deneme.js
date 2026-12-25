import { dugme, el } from '../dom.js';
import { sorulariOku } from '../veri.js';
import { ayar } from '../ayar.js';
import { git } from '../gezinme.js';
import { konular } from '../konular.js';
import { denemeSec, sinavi } from '../kurallar.js';
import { NEDENLER } from '../sabitler.js';
import { alanSecici, bolmeli, gorunenDersler } from '../secim.js';
import { yazdir } from '../yazdir.js';
import { siraylaCoz } from './coz.js';

export async function denemeEkrani(kap) {
  const hepsi = await sorulariOku();
  const secim = { alan: ayar.alan, ders: '', konu: undefined, neden: undefined, gun: 0, arsiv: false };
  const alanlar = el('div', { sinif: 'alanlar' }), alt = el('footer', { sinif: 'alt' });
  const dersListesi = () => gorunenDersler(secim.alan, hepsi);
  const secilenler = () => denemeSec(hepsi, { ...secim, sinav: sinavi(secim.alan), dersler: dersListesi() }, Date.now())
    .sort((a, b) => dersListesi().indexOf(a.ders) - dersListesi().indexOf(b.ders) || a.eklenme - b.eklenme);
  const alan = (ad, icerik) => el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, ad), icerik);
  const kutu = (ad, secenekler, deger, degisti) => alan(ad, el('select', { 'aria-label': ad, onchange: e => { degisti(e.target.selectedIndex); ciz(); } },
    secenekler.map(s => el('option', { selected: s === deger }, s))));

  function ciz() {
    const konuListesi = secim.ders && [null, ...konular(sinavi(secim.alan), secim.ders)];
    const nedenler = [null, ...NEDENLER];
    alanlar.replaceChildren(...[
      alan('Sınav', alanSecici(secim.alan, alan => { Object.assign(secim, { alan, ders: '', konu: undefined }); ciz(); })),
      kutu('Ders', ['Hepsi', ...dersListesi()], secim.ders, n => { Object.assign(secim, { ders: n ? dersListesi()[n - 1] : '', konu: undefined }); }),
      konuListesi && kutu('Konu', ['Hepsi', ...konuListesi.map(k => k ?? 'Konu yok')], secim.konu === null ? 'Konu yok' : secim.konu, n => { secim.konu = n ? konuListesi[n - 1] : undefined; }),
      kutu('Hata nedeni', ['Hepsi', ...nedenler.map(n => n ?? 'Neden seçilmedi')], secim.neden === null ? 'Neden seçilmedi' : secim.neden, n => { secim.neden = n ? nedenler[n - 1] : undefined; }),
      alan('Ne zaman eklendi', bolmeli([[7, 'Son 1 hafta'], [30, 'Son 1 ay'], [0, 'Hepsi']], secim.gun, n => { secim.gun = n; ciz(); }, 'Ne zaman eklendi')),
      el('label', { sinif: 'onay' }, el('input', { type: 'checkbox', checked: secim.arsiv, onchange: e => { secim.arsiv = e.target.checked; ciz(); } }), 'Arşivdeki soruları da kat'),
    ].filter(Boolean));
    altCiz();
  }

  function altCiz() {
    const secilen = secilenler(), kapali = !secilen.length;
    const durum = el('p', { sinif: 'ikincil', role: 'status' }, kapali ? 'Bu seçime uyan soru yok.' : `${secilen.length} soru`);
    alt.replaceChildren(durum, el('div', { sinif: 'sira' },
      dugme('Yazdır ya da PDF yap', async e => {
        e.currentTarget.disabled = true;
        try {
          await yazdir(secilen, (n, t) => { durum.textContent = `Sayfalar hazırlanıyor, ${n} / ${t}`; });
        } finally { altCiz(); }
      }, { disabled: kapali }),
      dugme('Burada çöz', () => siraylaCoz(secilen.map(s => s.id)), { sinif: 'sari', disabled: kapali })));
  }

  kap.append(el('header', { sinif: 'ust' }, dugme('Ana sayfa', () => git(), { ad: 'ev' }), el('div', { sinif: 'ust-baslik' }, el('h1', {}, 'Kişisel deneme')), el('span')),
    el('main', { sinif: 'deneme' }, alanlar), alt);
  ciz();
}
