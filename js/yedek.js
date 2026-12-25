import { hepsiniOku, sorulariOku } from './veri.js';
import { NEDENLER, SIKLAR } from './sabitler.js';
import { dersVar } from './konular.js';
import { cizimGecerli } from './cizim.js';
import { SES_TURLERI } from './ses.js';

const IMZA = 'HATASIZ1';
const SURUM = 1;
const SINIR = { dosya: 4e9, bilgi: 64e6, parca: 40e6, soru: 50000, kayit: 500000 };
const KIMLIK = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const ANAHTAR = /^([0-9a-f-]{36})\/(foto|kucuk|cozum|ses|taslak|cizim\/[0-9a-f-]{36})$/;
const GUN = /^\d{4}-\d\d-\d\d$/;

export class YedekHatasi extends Error {}

export async function yedekOlustur() {
  const { sorular, ...h } = await hepsiniOku();
  const kimlikler = new Set(sorular.map(s => s.id));
  const cozmeler = h.cozmeler.filter(c => kimlikler.has(c.soru)), dosyalar = h.dosyalar.filter(d => kimlikler.has(d.anahtar.slice(0, 36)));
  const bilgi = new TextEncoder().encode(JSON.stringify({
    surum: SURUM, tarih: Date.now(), sorular, cozmeler,
    dosyalar: dosyalar.map(d => ({ anahtar: d.anahtar, tur: d.blob.type, boy: d.blob.size })),
  }));
  const uzunluk = new DataView(new ArrayBuffer(4));
  uzunluk.setUint32(0, bilgi.length, true);
  const blob = new Blob([IMZA, uzunluk.buffer, bilgi, ...dosyalar.map(d => d.blob)], { type: 'application/octet-stream' });
  return { blob, adet: sorular.length };
}

const gerekli = kosul => { if (!kosul) throw new YedekHatasi('bozuk'); };
const zaman = v => Number.isFinite(v) && v >= 0 && v < 1e14;
const metin = (v, n) => typeof v === 'string' && v.length <= n;

function soruTemizle(s) {
  gerekli(s && KIMLIK.test(s.id) && dersVar(s.sinav, s.ders) && SIKLAR.includes(s.sik));
  gerekli(s.konu === null || metin(s.konu, 200));
  gerekli(s.neden === null || NEDENLER.includes(s.neden));
  gerekli(zaman(s.eklenme) && [0, 1, 2].includes(s.seri) && GUN.test(s.tekrarGunu) && Number.isFinite(Date.parse(s.tekrarGunu)));
  gerekli((s.arsiv === null || zaman(s.arsiv)) && [null, 'dogru', 'yanlis', 'bos'].includes(s.sonSonuc) && metin(s.not, 5000));
  const { id, sinav, ders, konu, sik, neden, eklenme, seri, tekrarGunu, arsiv, sonSonuc, not } = s;
  return { id, sinav, ders, konu, sik, neden, eklenme, seri, tekrarGunu, arsiv, sonSonuc, not, cozumFoto: false, cozumSes: false };
}

function cozmeTemizle(c, kimlikler) {
  gerekli(c && KIMLIK.test(c.id) && kimlikler.has(c.soru) && zaman(c.zaman));
  gerekli(['dogru', 'yanlis', 'bos'].includes(c.sonuc) && (c.secilen === null || SIKLAR.includes(c.secilen)) && SIKLAR.includes(c.sik));
  return { id: c.id, soru: c.soru, zaman: c.zaman, sonuc: c.sonuc, secilen: c.secilen, sik: c.sik };
}

async function dosyaDenetle(anahtar, tur, parca) {
  const ad = ANAHTAR.exec(anahtar)[2];
  if (ad === 'ses') {
    const temel = SES_TURLERI.find(t => tur.startsWith(t));
    gerekli(temel);
    return temel;
  }
  if (ad === 'taslak' || ad.startsWith('cizim/')) {
    let cizim;
    try { cizim = JSON.parse(await parca.text()); } catch { gerekli(false); }
    gerekli(cizimGecerli(cizim));
    return 'application/json';
  }
  const bas = new Uint8Array(await parca.slice(0, 3).arrayBuffer());
  gerekli(bas[0] === 0xFF && bas[1] === 0xD8 && bas[2] === 0xFF);
  return 'image/jpeg';
}

const tekil = (liste, anahtar) => [...new Map(liste.toReversed().map(x => [x[anahtar], x])).values()].reverse();

export async function yedekOku(dosya, ilerleme = () => {}, sinyal) {
  gerekli(dosya.size > 12 && dosya.size <= SINIR.dosya);
  gerekli(await dosya.slice(0, 8).text() === IMZA);
  const uzunluk = new DataView(await dosya.slice(8, 12).arrayBuffer()).getUint32(0, true);
  gerekli(uzunluk <= SINIR.bilgi && 12 + uzunluk <= dosya.size);
  let ham;
  try { ham = JSON.parse(await dosya.slice(12, 12 + uzunluk).text()); } catch { gerekli(false); }
  if (ham?.surum > SURUM) throw new YedekHatasi('yeni');
  gerekli(ham?.surum === SURUM && [ham.sorular, ham.cozmeler, ham.dosyalar].every(Array.isArray));
  gerekli(ham.sorular.length <= SINIR.soru && ham.cozmeler.length <= SINIR.kayit && ham.dosyalar.length <= SINIR.kayit);

  const sorular = tekil(ham.sorular.map(soruTemizle), 'id');
  const bul = new Map(sorular.map(s => [s.id, s]));
  const cozmeler = tekil(ham.cozmeler.map(c => cozmeTemizle(c, bul)), 'id');
  const dosyalar = new Map();
  let yer = 12 + uzunluk, i = 0;
  for (const d of ham.dosyalar) {
    sinyal?.throwIfAborted();
    gerekli(d && typeof d.anahtar === 'string' && typeof d.tur === 'string' && Number.isInteger(d.boy) && d.boy > 0 && d.boy <= SINIR.parca);
    const es = ANAHTAR.exec(d.anahtar);
    gerekli(es && bul.has(es[1]) && yer + d.boy <= dosya.size);
    const tur = await dosyaDenetle(d.anahtar, d.tur, dosya.slice(yer, yer + d.boy));
    if (!dosyalar.has(d.anahtar)) dosyalar.set(d.anahtar, { anahtar: d.anahtar, blob: dosya.slice(yer, yer + d.boy, tur) });
    if (es[2] === 'cozum') bul.get(es[1]).cozumFoto = true;
    if (es[2] === 'ses') bul.get(es[1]).cozumSes = true;
    yer += d.boy;
    ilerleme(++i, ham.dosyalar.length);
  }
  gerekli(yer === dosya.size);
  const burada = new Set((await sorulariOku()).map(s => s.id));
  return { sorular, cozmeler, dosyalar: [...dosyalar.values()], yeni: sorular.filter(s => !burada.has(s.id)).length };
}

