import { bildir, blobaBagla, dugme, el, hataNedeni, sor } from '../dom.js';
import { soruEkle } from '../veri.js';
import { ayar, ayarla } from '../ayar.js';
import { cikisiKoru, git, yerineGit } from '../gezinme.js';
import { alanBul, bugun, sinavi } from '../kurallar.js';
import { kayitlik, onizlemelik, TAM } from '../gorsel.js';
import { kirpici } from '../kirp.js';
import { sikSecici } from '../sik.js';
import { alanSecici, dersSec, konuKullanildi, konuSec, nedenSecici, satir } from '../secim.js';
import { cozumDuzenle } from '../cozum.js';
import { dosyaSec, kaynakMenusu } from '../kaynak.js';

const GECIS_MS = 400;
let bekleyen = null;
let sonZaman = 0;

export const soruEkleMenusu = (kaynakDugme, baglam) => kaynakMenusu(kaynakDugme, async kaynak => {
  const dosyalar = await dosyaSec(kaynak, true);
  if (!dosyalar.length) return;
  bekleyen = { dosyalar, kaynak, donus: location.hash || '#/', ...baglam };
  git('ekle');
});

export async function ekleEkrani(kap) {
  if (!bekleyen) return yerineGit();
  const { dosyalar, kaynak, donus, sinav = sinavi(ayar.alan), ders } = bekleyen;
  bekleyen = null;
  const ortak = { sinav, ders: ders ?? (ayar.ders?.sinav === sinav ? ayar.ders.ders : null), konu: null };
  let alan = alanBul(ortak.sinav, ortak.ders, ayar.alan);
  const toplu = dosyalar.length > 1;
  const fotolar = [];
  let i = 0, neden = null, cozum = {};
  let kirpKapat = null, gecis = 0, mesgul = false, acik = true, sikler;

  const baslik = el('h1', {}), altBaslik = el('span', { sinif: 'ikincil', 'aria-live': 'polite' });
  const resimKap = el('div', { sinif: 'ekle-resim' }), film = el('div', { sinif: 'film', role: 'group', 'aria-label': 'Fotoğraflar', hidden: !toplu });
  const form = el('div', { sinif: 'ekle-form' }), altCubuk = el('footer', { sinif: 'alt' });
  const bolme = el('div', { sinif: 'ekle-bolme' }, el('div', { sinif: 'ekle-sol' }, resimKap, film), form);
  const bitir = () => { location.hash = donus; };
  kap.append(el('header', { sinif: 'ust' }, dugme('Vazgeç', bitir), el('div', { sinif: 'ust-baslik' }, baslik, altBaslik), el('span')), bolme, altCubuk);

  cikisiKoru(async () => !fotolar.length || await sor(`Kaydedilmeyen ${fotolar.length} fotoğraf silinsin mi?`, ['Sil', 'Vazgeç'], { tehlikeli: true }) === 0);
  const uyar = e => { if (fotolar.length) e.preventDefault(); };
  addEventListener('beforeunload', uyar);

  async function oku(liste) {
    let bozuk = 0;
    for (const [n, dosya] of liste.entries()) {
      altBaslik.textContent = `Hazırlanıyor, ${n + 1} / ${liste.length}`;
      try {
        fotolar.push({ dosya, ...await onizlemelik(dosya), kirp: TAM, sik: null });
      } catch { bozuk++; }
      if (!acik) return;
    }
    if (fotolar.length) bastan();
    if (!bozuk) return;
    await sor(fotolar.length ? `${bozuk} fotoğraf açılamadı, ${fotolar.length} fotoğraf hazır.` : 'Bu fotoğraf açılamadı.');
    if (!fotolar.length) bitir();
  }

  function bastan() { formuCiz(); fotoyuAc(0); }

  async function fotoyuAc(yeni) {
    clearTimeout(gecis);
    i = yeni;
    const f = fotolar[i];
    kirpKapat?.();
    kirpKapat = null;
    sikler.goster(f.sik);
    tazele();
    kirpKapat = await kirpici(resimKap, f.onizleme, f.kirp, k => { f.kirp = k; }, () => acik && fotolar[i] === f) ?? kirpKapat;
  }

  function sikSecildi(s) {
    clearTimeout(gecis);
    fotolar[i].sik = s;
    tazele();
    const n = fotolar.length;
    const sonraki = Array.from({ length: n }, (_, j) => (i + 1 + j) % n).find(j => !fotolar[j].sik);
    if (sonraki !== undefined) gecis = setTimeout(() => fotoyuAc(sonraki), GECIS_MS);
  }

  function filmiCiz() {
    if (film.childElementCount !== fotolar.length) {
      film.replaceChildren(...fotolar.map(f => {
        const r = el('img', { alt: '' });
        blobaBagla(r, f.mini);
        return el('button', { type: 'button', onclick: () => fotoyuAc(fotolar.indexOf(f)) }, r, el('em'));
      }));
    }
    fotolar.forEach((f, j) => {
      const d = film.children[j];
      d.setAttribute('aria-label', `${j + 1}. fotoğraf, ${f.sik ? `şık ${f.sik}` : 'şık girilmedi'}`);
      d.setAttribute('aria-current', String(j === i));
      d.lastChild.textContent = f.sik ?? '';
    });
    film.scrollLeft = film.children[i].offsetLeft - film.clientWidth / 2 + 32;
  }

  function tazele() {
    const n = fotolar.length, girilen = fotolar.filter(f => f.sik).length;
    baslik.textContent = toplu ? `${n} soru ekle` : 'Soru ekle';
    altBaslik.textContent = toplu ? `${i + 1} / ${n}` : '';
    if (toplu) filmiCiz();
    const eksik = !ortak.ders ? 'Dersi seç.' : !girilen ? 'Doğru şıkkı seç.' : '';
    const kapali = !!eksik || mesgul;
    const dugmeler = kaynak === 'kamera'
      ? [dugme('Kaydet ve bitir', () => kaydet(), { disabled: kapali }), dugme('Kaydet, yenisini çek', () => kaydet(true), { sinif: 'sari', disabled: kapali })]
      : dugme(toplu ? `${girilen} soruyu kaydet` : 'Kaydet', () => kaydet(), { sinif: girilen === n ? 'sari' : 'cam', disabled: kapali, id: 'kaydet' });
    altCubuk.replaceChildren(el('p', { sinif: 'ikincil', role: 'status' }, mesgul ? 'Kaydediliyor.' : eksik), el('div', { sinif: 'sira' }, dugmeler));
  }

  function formuCiz() {
    const alanlar = el('div', { sinif: 'alanlar' });
    const degis = d => { Object.assign(ortak, d); alanlariCiz(); tazele(); };
    function alanlariCiz() {
      alanlar.replaceChildren(...[
        el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Sınav'), alanSecici(alan, a => {
          alan = a;
          degis(alanBul(ortak.sinav, ortak.ders, a) === a ? {} : { sinav: sinavi(a), ders: null, konu: null });
        })),
        satir('Ders', ortak.ders, async () => {
          const y = await dersSec(alan, ortak.ders);
          if (y && y.deger !== ortak.ders) degis({ ders: y.deger, konu: null });
        }),
        ortak.ders && satir('Konu (isteğe bağlı)', ortak.konu, async () => {
          const y = await konuSec(ortak.sinav, ortak.ders, ortak.konu);
          if (y) degis({ konu: y.deger });
        }),
        !toplu && el('div', { sinif: 'alan' }, el('span', { sinif: 'alan-ad' }, 'Hata nedeni (isteğe bağlı)'), nedenSecici(neden, n => { neden = n; })),
        !toplu && satir('Çözüm (isteğe bağlı)', cozum.not || cozum.foto || cozum.ses ? 'Eklendi' : null, async () => {
          cozum = await cozumDuzenle(cozum) ?? cozum;
          alanlariCiz();
        }),
      ].filter(Boolean));
    }
    alanlariCiz();
    sikler = sikSecici({ secildi: sikSecildi, etiket: 'Doğru şık' });
    form.replaceChildren(...[
      el('h2', {}, toplu ? 'Bu sorunun doğru şıkkı' : 'Doğru şık'), sikler.kok,
      toplu && dugme('Bu fotoğrafı çıkar', cikar, { sinif: 'duz' }),
      toplu && el('h2', {}, `${fotolar.length} sorunun hepsi için`), alanlar,
    ].filter(Boolean));
  }

  function cikar() {
    fotolar.splice(i, 1);
    if (!fotolar.length) return bitir();
    formuCiz();
    fotoyuAc(Math.min(i, fotolar.length - 1));
  }

  async function tekKaydet(f) {
    const { foto, kucuk } = await kayitlik(f.dosya, f.kirp);
    sonZaman = Math.max(Date.now(), sonZaman + 1);
    await soruEkle({
      id: crypto.randomUUID(), ...ortak, sik: f.sik, neden, eklenme: sonZaman, seri: 0, tekrarGunu: bugun(), arsiv: null, sonSonuc: null,
      not: cozum.not ?? '', cozumFoto: !!cozum.foto, cozumSes: !!cozum.ses,
    }, { foto, kucuk, cozum: cozum.foto, ses: cozum.ses });
  }

  async function kaydet(yenisi) {
    clearTimeout(gecis);
    mesgul = kap.inert = true;
    tazele();
    let kaydedilen = 0, hata = 0, sonHata;
    for (const f of fotolar.filter(x => x.sik)) {
      try {
        await tekKaydet(f);
        fotolar.splice(fotolar.indexOf(f), 1);
        kaydedilen++;
      } catch (e) { hata++; sonHata = e; }
    }
    mesgul = kap.inert = false;
    if (kaydedilen) {
      navigator.storage?.persist?.();
      ayarla('ders', { sinav: ortak.sinav, ders: ortak.ders });
      ayarla('alan', alan);
      konuKullanildi(ortak.sinav, ortak.ders, ortak.konu);
    }
    if (fotolar.length) bastan();
    if (hata) {
      const metin = kaydedilen ? `${kaydedilen} soru kaydedildi, ${hata} soru kaydedilemedi.` : 'Soru kaydedilemedi.';
      if (await sor(`${metin} ${hataNedeni(sonHata)}`, ['Yeniden dene', 'Kapat']) === 0) kaydet(yenisi);
      return;
    }
    bildir(`${kaydedilen} soru eklendi`);
    if (fotolar.length || !acik) return;
    if (yenisi) yeniCekim();
    else bitir();
  }

  function yeniCekim() {
    neden = null;
    cozum = {};
    const cek = async () => {
      const yeni = await dosyaSec('kamera', false);
      if (!yeni.length || !acik) return;
      bolme.hidden = false;
      bekle.remove();
      oku(yeni);
    };
    const bekle = el('div', { sinif: 'bosluk' }, el('p', {}, 'Soru eklendi.'), el('div', { sinif: 'sira' }, dugme('Bitti', bitir), dugme('Kamerayla çek', cek, { sinif: 'sari' })));
    bolme.hidden = true;
    altCubuk.replaceChildren();
    kap.append(bekle);
    cek();
  }

  kap.addEventListener('goster', () => oku(dosyalar), { once: true });
  return () => {
    acik = false;
    clearTimeout(gecis);
    kirpKapat?.();
    removeEventListener('beforeunload', uyar);
  };
}
