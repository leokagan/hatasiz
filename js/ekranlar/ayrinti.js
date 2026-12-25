import { bildir, dugme, el, menu, simge, simgeDugme, sor } from '../dom.js';
import { cozmeleriOku, dosyaOku, soruGuncelle, soruOku } from '../veri.js';
import { ayar } from '../ayar.js';
import { git, liste, yenile, yerineGit } from '../gezinme.js';
import { alanBul, bugun, sinavi, tekrarMetni, yenidenSor } from '../kurallar.js';
import { kayitlik, resimAc } from '../gorsel.js';
import { yakinlas } from '../yakinlas.js';
import { kirpSayfasi } from '../kirp.js';
import { alanSecici, dersSec, konuKullanildi, konuSec, nedenSecici, satir } from '../secim.js';
import { sikSecici } from '../sik.js';
import { cozumuDegistir, cozumuGoster, cozumVar } from '../cozum.js';
import { SONUC_ADI } from '../sabitler.js';
import { evDugmesi } from './kabuk.js';
import { silmeyiSor } from './ders.js';
import { cizimiGoster } from './coz.js';

const tarih = new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', year: 'numeric' });

export async function ayrintiEkrani(kap, id) {
  let soru = await soruOku(id);
  if (!soru) return yerineGit();
  const blob = await dosyaOku(id, 'foto');
  const yer = liste.ids.indexOf(id);
  const alan = () => alanBul(soru.sinav, soru.ders, ayar.alan);
  const gec = yon => { const y = liste.ids[yer + yon]; if (yer >= 0 && y) yerineGit('soru', y); };
  const don = () => soru.arsiv ? git('arsiv') : git('ders', soru.sinav, soru.ders);

  const foto = el('div', { sinif: 'ayrinti-foto', role: 'group', 'aria-label': `Soru fotoğrafı, ${soru.sinav} ${soru.ders}` });
  const bilgi = el('div', { sinif: 'ayrinti-bilgi' }), baslik = el('strong');
  const arsivDugmesi = dugme('', async () => {
    soru = await soruGuncelle(id, soru.arsiv ? yenidenSor(bugun()) : { arsiv: Date.now() });
    bildir(soru.arsiv ? 'Soru arşive geçti' : 'Soru bugün yeniden sorulur');
    ciz();
  });
  const daha = simgeDugme('nokta', 'Diğer', () => menu(daha, [
    blob && { metin: 'Kırp', is: kirp },
    { metin: 'Sil', tehlike: true, is: async () => { if (await silmeyiSor(id)) don(); } },
  ]), 'cam');
  kap.append(el('header', { sinif: 'ust' }, el('div', { sinif: 'ust-sag' }, dugme('Geri', don, { ad: 'sol' }), evDugmesi()),
    el('div', { sinif: 'ust-baslik satir' }, baslik, yer >= 0 && liste.ids.length > 1 && el('span', { sinif: 'gecis' },
      simgeDugme('sol', 'Önceki soru', () => gec(-1), '', { disabled: yer === 0 }), `${yer + 1} / ${liste.ids.length}`,
      simgeDugme('sag', 'Sonraki soru', () => gec(1), '', { disabled: yer === liste.ids.length - 1 }))),
    el('div', { sinif: 'ust-sag' }, arsivDugmesi, daha)), el('div', { sinif: 'ayrinti-govde' }, foto, bilgi));

  async function kirp() {
    const k = await kirpSayfasi(blob);
    if (!k) return;
    await soruGuncelle(id, {}, await kayitlik(blob, k));
    yenile();
  }

  async function tasi(yeni) {
    if (soru.konu && await sor('Ders değişince konu silinir.', ['Değiştir', 'Vazgeç']) !== 0) return ciz();
    guncelle({ ...yeni, konu: null });
  }
  async function guncelle(d) { soru = await soruGuncelle(id, d); ciz(); }

  const cevapYeri = el('div', { sinif: 'alanlar' });
  const kapaliCevap = dugme('Cevabı göster', () => cevabiCiz(), { sinif: 'duz' });
  cevapYeri.append(kapaliCevap);

  async function cevabiCiz() {
    const cozmeler = await cozmeleriOku(id);
    const sikYeri = el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Doğru şık'), sikSecici({ secili: soru.sik, etiket: 'Doğru şık', secildi: async s => {
      if (s !== soru.sik && await sor(`Doğru şık ${s} olarak değişsin mi? Soru bugün yeniden sorulur.`, ['Değiştir', 'Vazgeç']) === 0) {
        soru = await soruGuncelle(id, { sik: s, ...yenidenSor(bugun()) });
        ciz();
      }
      cevabiCiz();
    } }).kok);
    cevapYeri.replaceChildren(...[sikYeri,
      el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Çözüm'), el('div', { sinif: 'sira' },
        cozumVar(soru) && dugme('Çözümü gör', () => cozumuGoster(soru), { sinif: 'duz' }),
        dugme(cozumVar(soru) ? 'Değiştir' : 'Çözüm ekle', async () => { soru = await cozumuDegistir(soru); cevabiCiz(); }, { sinif: 'duz' }))),
      cozmeler.length > 0 && el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Önceki çözümlerin'), cozmeler.map(c => el('button', {
        type: 'button', sinif: 'alan-deger', onclick: async () => cizimiGoster(await dosyaOku(id, `cizim/${c.id}`), tarih.format(c.zaman)),
      }, el('span', {}, tarih.format(c.zaman)), el('span', { sinif: `sonuc-kucuk ${c.sonuc}` }, simge(c.sonuc), SONUC_ADI[c.sonuc])))),
    ].filter(Boolean));
  }

  function ciz() {
    baslik.textContent = `${soru.sinav} ${soru.ders}`;
    arsivDugmesi.textContent = soru.arsiv ? 'Yeniden sor' : 'Anladım, arşivle';
    bilgi.replaceChildren(
      el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Sınav'), alanSecici(alan(), async a => {
        const y = await dersSec(a, null);
        if (y && (y.deger !== soru.ders || sinavi(a) !== soru.sinav)) tasi({ sinav: sinavi(a), ders: y.deger }); else ciz();
      })),
      satir('Ders', soru.ders, async () => { const y = await dersSec(alan(), soru.ders); if (y && y.deger !== soru.ders) tasi({ ders: y.deger }); }),
      satir('Konu', soru.konu ?? 'Konu yok', async () => {
        const y = await konuSec(soru.sinav, soru.ders, soru.konu);
        if (!y) return;
        konuKullanildi(soru.sinav, soru.ders, y.deger);
        guncelle({ konu: y.deger });
      }),
      el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Hata nedeni'), nedenSecici(soru.neden, async neden => { soru = await soruGuncelle(id, { neden }); })),
      cevapYeri,
      el('p', { sinif: 'ikincil' }, `Eklendi: ${tarih.format(soru.eklenme)}`, el('br'), soru.arsiv ? `Arşive geçti: ${tarih.format(soru.arsiv)}` : `Tekrar: ${tekrarMetni(soru, bugun()).toLocaleLowerCase('tr')}`));
  }
  ciz();

  let bakis;
  if (blob) {
    const r = await resimAc(blob);
    r.alt = '';
    kap.addEventListener('goster', () => { bakis = yakinlas(foto, r, { en: r.naturalWidth, boy: r.naturalHeight, yana: gec }); }, { once: true });
  } else foto.append(el('p', { sinif: 'bosluk' }, 'Fotoğraf bulunamadı'));

  const tus = e => {
    if (e.target.closest('[role=radiogroup], input, dialog') || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowLeft') gec(-1);
    if (e.key === 'ArrowRight') gec(1);
  };
  document.addEventListener('keydown', tus);
  return () => { document.removeEventListener('keydown', tus); bakis?.kapat(); };
}
