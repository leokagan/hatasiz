import { ac, depoAdi } from './veri.js';
import { ayarlariYukle } from './ayar.js';
import { konulariYukle } from './konular.js';
import { gezinmeyiBaslat, cikisiKoru } from './gezinme.js';
import { bildir, dugme, el, hataNedeni, izlemeyiBirak } from './dom.js';
import { anaEkran } from './ekranlar/ana.js';
import { dersEkrani } from './ekranlar/ders.js';
import { arsivEkrani } from './ekranlar/arsiv.js';
import { ayrintiEkrani } from './ekranlar/ayrinti.js';
import { ekleEkrani } from './ekranlar/ekle.js';
import { cozEkrani } from './ekranlar/coz.js';
import { denemeEkrani } from './ekranlar/deneme.js';

const EKRANLAR = { ders: dersEkrani, arsiv: arsivEkrani, soru: ayrintiEkrani, ekle: ekleEkrani, coz: cozEkrani, deneme: denemeEkrani };
const kok = document.getElementById('ekran');
let kapat, sira = 0;

async function goster([ad, ...parca]) {
  const bu = ++sira;
  await kapat?.();
  kapat = null;
  cikisiKoru(null);
  izlemeyiBirak();
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  const kap = el('div', { sinif: `ekran ekran-${ad ?? 'ana'}` });
  const birak = await (EKRANLAR[ad] ?? anaEkran)(kap, ...parca);
  if (bu !== sira) return birak?.();
  kapat = birak;
  kok.replaceChildren(kap);
  kap.dispatchEvent(new Event('goster'));
}

// Bekleyen sürüme yalnızca açılışta geçilir; çözerken sayfa yenilenmez.
async function yeniSurumeGec() {
  if (!('serviceWorker' in navigator)) return false;
  const kayit = await navigator.serviceWorker.getRegistration();
  if (!kayit?.waiting) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    return false;
  }
  await new Promise(tamam => {
    navigator.serviceWorker.addEventListener('controllerchange', tamam, { once: true });
    setTimeout(tamam, 3000);
    kayit.waiting.postMessage('gec');
  });
  location.reload();
  return true;
}

async function basla() {
  const depo = new URLSearchParams(location.search).get('depo');
  if (depo) depoAdi(`hatasiz-${depo}`);
  if (await yeniSurumeGec()) return;
  try {
    await ac();
    await ayarlariYukle();
    await konulariYukle();
  } catch {
    kok.replaceChildren(el('div', { sinif: 'bosluk' },
      el('p', {}, 'Soruların açılamadı ama silinmedi. Uygulamayı kapatıp yeniden aç.'),
      dugme('Yeniden dene', () => location.reload(), { sinif: 'sari' })));
    return;
  }
  gezinmeyiBaslat(goster);
}

addEventListener('unhandledrejection', e => bildir(`İşlem tamamlanamadı. ${hataNedeni(e.reason)}`));
basla();
