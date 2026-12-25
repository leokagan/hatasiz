import { bildir, dugme, el, hataNedeni, menu, sayfa, simge, simgeDugme, sor } from '../dom.js';
import { cevapKaydet, cozmeleriOku, dosyaOku, dosyaYaz, soruGuncelle, soruOku, sorulariOku } from '../veri.js';
import { ayar, ayarla } from '../ayar.js';
import { git, yerineGit } from '../gezinme.js';
import { bugun, ertele, oturumSirasi, sonucBul } from '../kurallar.js';
import { SIKLAR } from '../sabitler.js';
import { konuKullanildi, konuSec, nedenSecici } from '../secim.js';
import { sikSecici, sonucSiklari } from '../sik.js';
import { yakinlas } from '../yakinlas.js';
import { resimAc } from '../gorsel.js';
import { cizimBlobu, cizimOku, cizimResmi } from '../cizim.js';
import { koyuTema, tuvalKur } from '../tuval.js';
import { kalemCubugu } from '../kalem.js';
import { cozumuDegistir, cozumuGoster, cozumVar } from '../cozum.js';
import { oturumSonu } from './oturum-sonu.js';

const KAYIT_MS = 600;
const EN_GEC_MS = 5000;
const AVUC_MS = 300;
const SONRAKI_MS = 500;
const ORAN = { enAz: 34, enCok: 60, orta: 44, dikey: 42 };

let hazirSira = null;
export const siraylaCoz = ids => { hazirSira = ids; git('coz'); };

export async function cizimiGoster(blob, baslik) {
  let cizim;
  try { cizim = await cizimOku(blob); } catch { return bildir('Bu çizim açılamadı.'); }
  if (!cizim?.cizgiler.length) return bildir('Bu çözümde çizim yok.');
  const resim = cizimResmi(cizim, 1600, koyuTema.matches);
  const kutu = el('div', { sinif: 'cozum-bakis kagit-duz', role: 'group', 'aria-label': baslik });
  let bakis;
  sayfa(baslik, kutu, { sinif: 'genis', kapaninca: () => bakis.kapat() });
  bakis = yakinlas(kutu, resim, { en: resim.width, boy: resim.height });
}

async function siraKur(sinav, ders, konu) {
  if (!sinav) return hazirSira;
  const uygun = (await sorulariOku()).filter(s => s.sinav === sinav && s.ders === ders && (!konu || s.konu === (konu === '-' ? null : konu)));
  return oturumSirasi(uygun, bugun()).map(s => s.id);
}

export async function cozEkrani(kap, sinav, ders, konu) {
  const ids = await siraKur(sinav, ders, konu);
  if (!ids?.length) return yerineGit();
  hazirSira = null;

  let oturum = { sira: ids, ertelenen: [], i: 0 };
  const cevaplar = [];
  let soru, cozme, secilen, bakis, sikler, bitti = false, atlanan = 0;
  let kayitSaati = 0, kirli = false, kirlenme = 0, kilitSaati = 0, mesgul = false;

  const baslik = el('strong'), sayi = el('span', { sinif: 'ikincil' });
  const daha = simgeDugme('nokta', 'Kâğıt ve kalem ayarları', () => menu(daha, [
    { baslik: 'Kâğıt' }, ...[['duz', 'Düz'], ['kareli', 'Kareli'], ['cizgili', 'Çizgili']]
      .map(([ad, metin]) => ({ metin, secili: ayar.kagit === ad, is: () => { ayarla('kagit', ad); duzen(); } })),
    { baslik: 'Yazma' },
    { metin: 'Parmakla çiz', secili: ayar.parmak, is: () => parmak(!ayar.parmak) },
    { metin: 'Solağım', secili: ayar.solak, is: () => { ayarla('solak', !ayar.solak); duzen(); } },
    { metin: 'Kâğıdı temizle', kapali: !tuval.cizgiler().length, is: () => tuval.temizle() },
  ]), 'cam');
  const foto = el('div', { sinif: 'coz-foto', role: 'group' });
  const panel = el('div', { sinif: 'coz-panel' });
  const soruBolme = el('section', { sinif: 'soru-bolme', 'aria-label': 'Soru' }, foto, panel);
  const ayirici = el('div', { sinif: 'ayirici', role: 'separator', tabindex: 0, 'aria-label': 'Soru ve yazı alanı ayırıcısı', 'aria-valuemin': ORAN.enAz, 'aria-valuemax': ORAN.enCok });
  const yazi = el('div', { sinif: 'yazi' });
  const yaziBolme = el('section', { sinif: 'yazi-bolme', 'aria-label': 'Yazı alanı' }, yazi);
  const govde = el('div', { sinif: 'coz-govde' }, soruBolme, ayirici, yaziBolme);
  kap.append(el('header', { sinif: 'ust' }, dugme('Bitir', () => bitir()), el('div', { sinif: 'ust-baslik satir' }, baslik, sayi), daha), govde);

  const tuval = tuvalKur(yazi, {
    ayar: () => ayar.kalem,
    parmakCizer: () => ayar.parmak,
    degisti: () => {
      if (!kirli) kirlenme = performance.now();
      kirli = true;
      clearTimeout(kayitSaati);
      kayitSaati = setTimeout(kaydet, Math.max(0, Math.min(KAYIT_MS, kirlenme + EN_GEC_MS - performance.now())));
      cubuk.tazele();
      if (ayar.yaziIpucu) { ayarla('yaziIpucu', false); ipucu.remove(); }
    },
    kalemde: acik => {
      clearTimeout(kilitSaati);
      if (acik) panel.dataset.kilit = '';
      else kilitSaati = setTimeout(() => delete panel.dataset.kilit, AVUC_MS);
    },
  });
  const cubuk = kalemCubugu(tuval);
  yaziBolme.append(cubuk.kok);
  const ipucu = el('div', { sinif: 'yazi-ipucu' }, el('p', {}, 'Apple Pencil ile yaz. Kalemin yoksa parmakla çizebilirsin.'),
    !ayar.parmak && dugme('Parmakla çiz', () => { parmak(true); ipucu.remove(); }, { sinif: 'duz' }));
  if (ayar.yaziIpucu) yaziBolme.append(ipucu);

  // Avuç koruması: kalem yazarken ve hemen sonrasında panel parmağa kapalıdır.
  let parmakla = false, engelli = false;
  panel.addEventListener('pointerdown', e => { parmakla = e.pointerType === 'touch'; engelli = parmakla && 'kilit' in panel.dataset; }, true);
  panel.addEventListener('keydown', () => { parmakla = engelli = false; }, true);
  panel.addEventListener('click', e => {
    if (engelli || (parmakla && 'kilit' in panel.dataset)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  function parmak(acik) { ayarla('parmak', acik); tuval.parmagaIzinVer(); }

  function oranYaz(oran) {
    const o = Math.max(ORAN.enAz, Math.min(ORAN.enCok, oran));
    govde.style.setProperty('--oran', `${o}%`);
    ayirici.setAttribute('aria-valuenow', Math.round(o));
    return o;
  }
  const varsayilanOran = () => innerWidth > innerHeight ? ORAN.orta : ORAN.dikey;
  function duzen() {
    kap.classList.toggle('solak', ayar.solak);
    yazi.className = `yazi kagit-${ayar.kagit}`;
    oranYaz(ayar.oran ?? varsayilanOran());
  }
  ayirici.addEventListener('pointerdown', e => { ayirici.setPointerCapture(e.pointerId); });
  ayirici.addEventListener('pointermove', e => {
    if (!ayirici.hasPointerCapture(e.pointerId)) return;
    const k = govde.getBoundingClientRect();
    let oran = getComputedStyle(govde).flexDirection.startsWith('column') ? (e.clientY - k.top) / k.height : (e.clientX - k.left) / k.width;
    if (getComputedStyle(govde).flexDirection.endsWith('reverse')) oran = 1 - oran;
    oran *= 100;
    ayar.oran = oranYaz(Math.abs(oran - ORAN.orta) < 1.5 ? ORAN.orta : oran);
  });
  ayirici.addEventListener('lostpointercapture', () => ayarla('oran', ayar.oran));
  ayirici.addEventListener('dblclick', () => { ayarla('oran', null); duzen(); });
  ayirici.addEventListener('keydown', e => {
    const yon = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 }[e.key];
    if (yon) ayarla('oran', oranYaz((ayar.oran ?? varsayilanOran()) + yon));
  });

  const cizim = () => tuval.cizgiler().length ? cizimBlobu(tuval.cizgiler(), tuval.en()) : null;
  function kaydet() {
    clearTimeout(kayitSaati);
    if (!kirli || !soru || mesgul) return Promise.resolve(true);
    kirli = false;
    return dosyaYaz(soru.id, cozme ? `cizim/${cozme.id}` : 'taslak', cizim()).then(() => true, e => {
      kirli = true;
      bildir(`Çizimin kaydedilemedi. ${hataNedeni(e)}`);
      return false;
    });
  }

  async function soruyuAc() {
    let yeni, resim;
    for (;;) {
      if (oturum.i >= oturum.sira.length) return bitir(true);
      const id = oturum.sira[oturum.i];
      yeni = await soruOku(id);
      const blob = yeni && await dosyaOku(id, 'foto');
      resim = blob && await resimAc(blob).catch(() => null);
      if (resim) break;
      atlanan++;
      oturum = { ...oturum, sira: oturum.sira.filter(x => x !== id) };
    }
    let eski;
    try {
      eski = await cizimOku(await dosyaOku(yeni.id, 'taslak'));
    } catch {
      if (bitti) return;
      const cevap = await sor('Bu sorudaki eski çizimin açılamadı. Boş kâğıtla başlarsan eskisi silinir.', ['Yeniden dene', 'Boş kâğıtla başla']);
      if (cevap !== 1) return cevap === 0 ? soruyuAc() : bitir();
    }
    if (bitti) return;
    kaydet();
    soru = yeni;
    panel.inert = false;
    cozme = secilen = null;
    kirli = false;
    baslik.textContent = `${soru.sinav} ${soru.ders}`;
    sayi.textContent = `${oturum.i + 1} / ${oturum.sira.length}`;
    resim.alt = `Soru fotoğrafı, ${soru.sinav} ${soru.ders}`;
    bakis?.kapat();
    cevapPaneli();
    bakis = yakinlas(foto, resim, { en: resim.naturalWidth, boy: resim.naturalHeight, altBosluk: () => panel.offsetHeight + 12 });
    tuval.yukle(eski?.cizgiler ?? []);
    cubuk.tazele();
  }

  function cevapPaneli() {
    const kontrol = dugme('Cevabı kontrol et', () => cevapla(secilen), { sinif: 'sari', disabled: true, id: 'kontrol' });
    sikler = sikSecici({ secildi: s => { secilen = s; kontrol.disabled = false; } });
    const digerleri = [{ metin: 'Boş bırak', is: () => cevapla(null) }, { metin: 'Sonra çöz', is: sonraCoz }];
    const fazla = simgeDugme('nokta', 'Boş bırak ya da sonra çöz', () => menu(fazla, digerleri), 'duz darsa');
    panel.className = 'coz-panel cam';
    panel.replaceChildren(sikler.kok, el('div', { sinif: 'sira' }, digerleri.map(d => dugme(d.metin, d.is, { sinif: 'duz genisse' })), fazla, kontrol));
  }

  // Çizim yazılamadıysa soru değişmez; kâğıttaki kaybolmasın.
  async function cizimSaklandi() {
    panel.inert = true;
    const saklandi = await kaydet();
    if (!saklandi) panel.inert = false;
    return saklandi;
  }

  async function sonraCoz() {
    if (mesgul || !await cizimSaklandi()) return;
    oturum = ertele(oturum);
    soruyuAc();
  }

  async function cevapla(s) {
    if (mesgul || cozme) return;
    mesgul = true;
    clearTimeout(kayitSaati);
    const yeni = { id: crypto.randomUUID(), soru: soru.id, zaman: Date.now(), sonuc: sonucBul(s, soru.sik), secilen: s, sik: soru.sik };
    const kirliydi = kirli;
    kirli = false;
    try {
      const { once, sonra } = await cevapKaydet(yeni, cizim(), bugun());
      cozme = yeni;
      soru = sonra;
      cevaplar.push({ ...yeni, konu: soru.konu });
      sonucPaneli(once);
    } catch (e) {
      kirli ||= kirliydi;
      sor(`Cevabın kaydedilemedi. ${hataNedeni(e)}`);
    }
    mesgul = false;
    kaydet();
  }

  function sonrakiMetni(once) {
    if (cozme.sonuc !== 'dogru') return 'Yarın yeniden sorulacak.';
    if (soru.arsiv && !once.arsiv) return 'Bu soru arşive geçti.';
    return soru.seri === 1 && once.seri === 0 ? '7 gün sonra bir kez daha sorulacak.' : null;
  }

  async function sonucPaneli(once) {
    const buCozme = cozme;
    const guncelle = y => { if (y.id === soru.id) soru = y; };
    const metin = { dogru: `Doğru. Cevap ${soru.sik}.`, yanlis: `Yanlış. Sen ${cozme.secilen} dedin, doğru cevap ${soru.sik}.`, bos: `Boş. Doğru cevap ${soru.sik}.` }[cozme.sonuc];
    const satir = el('p', { sinif: `sonuc ${cozme.sonuc}`, tabindex: -1, id: 'sonuc' }, simge(cozme.sonuc), metin);
    const konuYeri = el('div', { sinif: 'sonuc-konu' });
    const konuyuCiz = () => konuYeri.replaceChildren(soru.konu ? el('span', { sinif: 'ikincil' }, soru.konu) : dugme('Konu seç', async () => {
      const y = await konuSec(soru.sinav, soru.ders, null);
      if (!y?.deger) return;
      guncelle(await soruGuncelle(soru.id, { konu: y.deger }));
      konuKullanildi(soru.sinav, soru.ders, soru.konu);
      konuyuCiz();
    }, { sinif: 'duz' }));
    konuyuCiz();
    const cozumDugmesi = dugme('', async () => {
      if (cozumVar(soru)) return cozumuGoster(soru);
      guncelle(await cozumuDegistir(soru));
      cozumDugmesi.textContent = cozumVar(soru) ? 'Çözümü gör' : 'Çözüm ekle';
    }, { sinif: 'duz' });
    cozumDugmesi.textContent = cozumVar(soru) ? 'Çözümü gör' : 'Çözüm ekle';
    const son = oturum.i === oturum.sira.length - 1;
    const sonraki = dugme(son ? 'Bitir' : 'Sonraki soru', async () => { if (!await cizimSaklandi()) return; oturum.i++; soruyuAc(); }, { sinif: 'sari', disabled: true, id: 'sonraki' });
    setTimeout(() => { sonraki.disabled = false; }, SONRAKI_MS);
    const metinSonra = sonrakiMetni(once);
    const icerik = el('div', { sinif: 'sonuc-ic' }, satir, sonucSiklari(soru.sik, cozme.secilen), metinSonra && el('p', { sinif: 'ikincil' }, metinSonra), konuYeri,
      cozme.sonuc === 'yanlis' && el('div', {}, el('h3', {}, 'Hata nedeni'), nedenSecici(soru.neden, async neden => guncelle(await soruGuncelle(soru.id, { neden })))));
    panel.className = 'coz-panel cam sonuclu';
    panel.replaceChildren(icerik, el('div', { sinif: 'sira' }, cozumDugmesi, sonraki));
    bakis.uygula();
    satir.focus({ preventScroll: true });

    const onceki = (await cozmeleriOku(soru.id)).find(c => c.id !== buCozme.id);
    const eskiCizim = onceki && await dosyaOku(soru.id, `cizim/${onceki.id}`);
    if (eskiCizim && cozme === buCozme) icerik.append(dugme('Önceki çözümün', () => cizimiGoster(eskiCizim, 'Önceki çözümün'), { sinif: 'duz' }));
  }

  async function bitir(sonuna) {
    await kaydet();
    if (!cevaplar.length && !(sonuna && atlanan)) return sinav ? yerineGit('ders', sinav, ders) : yerineGit();
    kapat();
    const ad = sinav ? `${sinav} ${ders}` : 'Kişisel deneme';
    kap.replaceChildren(oturumSonu({ ad, bitti: sonuna === true, cevaplar, atlanan }));
  }

  function tus(e) {
    if (bitti || document.querySelector('dialog[open], :popover-open')) return;
    const harf = e.key.toLocaleUpperCase('en');
    if ((e.metaKey || e.ctrlKey) && harf === 'Z') {
      e.preventDefault();
      return e.shiftKey ? tuval.yinele() : tuval.geri();
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!cozme && SIKLAR.includes(harf)) sikler.sec(harf);
    else if (e.key === 'Enter' && !(e.target.matches('button') && !e.target.matches('.sik'))) {
      e.preventDefault();
      if (!panel.inert) panel.querySelector('#kontrol, #sonraki')?.click();
    } else if (e.key === 'Backspace' || e.key === 'Delete') tuval.secimiSil();
    else if (e.key === 'Escape') tuval.secimiBirak();
  }
  const gizlendi = () => { if (document.visibilityState === 'hidden') kaydet(); };
  document.addEventListener('keydown', tus);
  document.addEventListener('visibilitychange', gizlendi);
  addEventListener('pagehide', kaydet);
  koyuTema.addEventListener('change', cubuk.tazele);

  function kapat() {
    if (bitti) return;
    bitti = true;
    document.removeEventListener('keydown', tus);
    document.removeEventListener('visibilitychange', gizlendi);
    removeEventListener('pagehide', kaydet);
    koyuTema.removeEventListener('change', cubuk.tazele);
    bakis?.kapat();
    tuval.kapat();
  }

  duzen();
  kap.addEventListener('goster', soruyuAc, { once: true });
  return async () => { if (!bitti) { await kaydet(); kapat(); } };
}
