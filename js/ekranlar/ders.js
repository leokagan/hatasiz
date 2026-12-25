import { bildir, dugme, el, kucukResim, menu, simgeDugme, sor } from '../dom.js';
import { soruGuncelle, soruSil, sorulariOku } from '../veri.js';
import { ayar, ayarla } from '../ayar.js';
import { adres, git, liste, yenile } from '../gezinme.js';
import { alanBul, bugun, cozmeSirasi, kalanlar, suz, tekrarMetni, yenidenSor } from '../kurallar.js';
import { dersVar } from '../konular.js';
import { NEDENLER } from '../sabitler.js';
import { altSerit, kabuk } from './kabuk.js';

export async function silmeyiSor(id) {
  if (await sor('Soru, çözümü ve çizimlerin silinecek. Geri alınamaz.', ['Sil', 'Vazgeç'], { tehlikeli: true }) !== 0) return false;
  await soruSil(id);
  bildir('Soru silindi');
  return true;
}

export function soruHucresi(s, altYazi, ids) {
  const daha = simgeDugme('nokta', 'Soru işlemleri', () => menu(daha, [
    s.arsiv ? { metin: 'Yeniden sor', is: () => soruGuncelle(s.id, yenidenSor(bugun())).then(yenile) }
      : { metin: 'Anladım, arşivle', is: () => soruGuncelle(s.id, { arsiv: Date.now() }).then(yenile) },
    { metin: 'Sil', tehlike: true, is: async () => { if (await silmeyiSor(s.id)) yenile(); } },
  ]));
  return el('div', { sinif: 'izgara-hucre' },
    el('button', { type: 'button', sinif: 'hucre', 'aria-label': `${s.sinav} ${s.ders} sorusu, ${s.konu ?? 'Konu yok'}, ${altYazi}`, onclick: () => { liste.ids = ids(); git('soru', s.id); } }, kucukResim(s)),
    el('div', { sinif: 'hucre-alt' }, el('div', {}, el('span', {}, s.konu ?? 'Konu yok'), el('small', { sinif: 'ikincil' }, altYazi)), daha));
}

const SIRALAR = { cozme: 'Çözme sırası', yeni: 'Önce yeni', eski: 'Önce eski' };
const sirala = (sorular, sira) => sira === 'cozme' ? cozmeSirasi(sorular, bugun())
  : [...sorular].sort((a, b) => sira === 'yeni' ? b.eklenme - a.eklenme : a.eklenme - b.eklenme);

export function suzulenListe(sorular, ciz, suzuldu = () => {}) {
  let suzgec = {};
  const kap = el('div');
  const dugmesi = simgeDugme('suz', 'Filtrele ve sırala', () => {
    const secenek = (alan, deger, metin) => {
      const secili = alan in suzgec && suzgec[alan] === deger;
      return { metin, secili, is: () => {
        suzgec = { ...suzgec, [alan]: deger };
        if (secili) delete suzgec[alan];
        tazele();
      } };
    };
    const konular = [...new Set(sorular.map(s => s.konu))].sort((a, b) => (a === null) - (b === null) || a.localeCompare(b, 'tr'));
    menu(dugmesi, [
      { baslik: 'Sırala' }, ...Object.entries(SIRALAR).map(([ad, metin]) => ({ metin, secili: ayar.siralama === ad, is: () => { ayarla('siralama', ad); tazele(); } })),
      { baslik: 'Hata nedeni' }, ...[...NEDENLER, null].map(n => secenek('neden', n, n ?? 'Neden seçilmedi')),
      { baslik: 'Konu' }, ...konular.map(k => secenek('konu', k, k ?? 'Konu yok')),
    ]);
  });
  function tazele() {
    const acik = Object.keys(suzgec).length > 0;
    const uyan = sirala(suz(sorular, suzgec), ayar.siralama);
    const kaldir = dugme('Filtreyi kaldır', () => { suzgec = {}; tazele(); }, { sinif: 'duz' });
    const adlar = [['konu', 'Konu yok'], ['neden', 'Neden seçilmedi']].filter(([a]) => a in suzgec).map(([a, yok]) => suzgec[a] ?? yok);
    dugmesi.setAttribute('aria-pressed', String(acik));
    kap.replaceChildren(...[
      acik && (uyan.length ? el('div', { sinif: 'suz-satiri' }, el('span', {}, `${adlar.join(', ')}: ${uyan.length} soru`), kaldir)
        : el('div', { sinif: 'bosluk' }, el('p', {}, 'Bu filtreye uyan soru yok.'), kaldir)),
      ...ciz(uyan),
    ].filter(Boolean));
    suzuldu(acik);
  }
  return { kap, dugme: dugmesi, tazele };
}

export async function dersEkrani(kap, sinav, ders) {
  if (!dersVar(sinav, ders)) return git();
  const alan = alanBul(sinav, ders, ayar.alan);
  if (alan !== ayar.alan) ayarla('alan', alan);
  const hepsi = await sorulariOku();
  const buDers = hepsi.filter(s => s.sinav === sinav && s.ders === ders);
  const kalan = kalanlar(buDers), gun = bugun();
  const not = el('p', { sinif: 'ikincil' });
  const l = suzulenListe(kalan,
    uyan => [el('div', { sinif: 'izgara' }, uyan.map(s => soruHucresi(s, tekrarMetni(s, gun), () => uyan.map(x => x.id))))],
    acik => { not.textContent = acik ? `Filtre çözmeyi etkilemez, kalan ${kalan.length} sorunun hepsi gelir.` : ''; });
  if (kalan.length) l.tazele();
  else {
    l.kap.append(el('div', { sinif: 'bosluk' }, el('p', {}, buDers.length ? 'Bu derste kalan soru yok.' : 'Bu derste soru yok. İlk yanlışını ekle.'),
      buDers.length > 0 && el('a', { sinif: 'dugme duz', href: adres('arsiv') }, 'Arşivi gör')));
  }
  return kabuk(kap, {
    sorular: hepsi, secili: `${sinav} ${ders}`,
    sag: kalan.length > 0 && el('div', { sinif: 'cam kapsul' }, l.dugme),
    icerik: [el('div', { sinif: 'baslik' }, el('h1', {}, ders), el('span', { sinif: 'ikincil' }, `${sinav}, kalan ${kalan.length}`)), l.kap],
    alt: altSerit({ kalan: kalan.length, coz: () => git('coz', sinav, ders), ekleBaglami: { sinav, ders }, not }),
  });
}
