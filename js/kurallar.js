import { ALAN_DERSLERI, KONU_EKSIGI, SONUC_ADI } from './sabitler.js';

const GUN = 864e5;
const iki = n => String(n).padStart(2, '0');
const sayi = gun => Date.parse(`${gun}T00:00Z`) / GUN;

export const gunYaz = t => `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
export const bugun = () => gunYaz(new Date());
export const gunEkle = (gun, n) => new Date((sayi(gun) + n) * GUN).toISOString().slice(0, 10);
export const gunFarki = (a, b) => sayi(b) - sayi(a);

export const sonucBul = (secilen, sik) => !secilen ? 'bos' : secilen === sik ? 'dogru' : 'yanlis';

export function sonucIsle(soru, sonuc, gun, zaman) {
  if (sonuc !== 'dogru') return { sonSonuc: sonuc, seri: 0, tekrarGunu: gunEkle(gun, 1), arsiv: null };
  if (soru.arsiv || soru.tekrarGunu > gun) return { sonSonuc: sonuc };
  if (soru.seri === 0) return { sonSonuc: sonuc, seri: 1, tekrarGunu: gunEkle(gun, 7) };
  return { sonSonuc: sonuc, seri: 2, arsiv: zaman };
}

export const yenidenSor = gun => ({ arsiv: null, seri: 0, tekrarGunu: gun });

export const kalanlar = sorular => sorular.filter(s => !s.arsiv);

export const cozmeSirasi = (sorular, gun) => [...sorular].sort((a, b) =>
  (a.tekrarGunu > gun) - (b.tekrarGunu > gun) || a.eklenme - b.eklenme);

export const oturumSirasi = (sorular, gun) => cozmeSirasi(kalanlar(sorular), gun);

export function ertele({ sira, ertelenen, i }) {
  const id = sira[i];
  const kalan = sira.filter((_, j) => j !== i);
  if (ertelenen.includes(id)) return { sira: kalan, ertelenen, i };
  return { sira: [...kalan, id], ertelenen: [...ertelenen, id], i };
}

const eksikMi = s => !s.arsiv && (s.sonSonuc === 'yanlis' || s.sonSonuc === 'bos' || s.neden === KONU_EKSIGI);

export function eksikKonular(sorular) {
  const gruplar = new Map();
  for (const s of sorular.filter(eksikMi)) {
    const ad = `${s.sinav} ${s.ders}`;
    if (!gruplar.has(ad)) gruplar.set(ad, { sinav: s.sinav, ders: s.ders, adet: 0, konular: new Map() });
    const g = gruplar.get(ad);
    g.adet++;
    g.konular.set(s.konu, (g.konular.get(s.konu) ?? 0) + 1);
  }
  return [...gruplar.values()]
    .map(g => ({ ...g, konular: [...g.konular].map(([konu, adet]) => ({ konu, adet })).sort((a, b) => b.adet - a.adet) }))
    .sort((a, b) => b.adet - a.adet);
}

export const sinavi = alan => alan === 'TYT' ? 'TYT' : 'AYT';

// Alan dışı derste soru varsa ders gizlenmez, sona eklenir.
export function alanDersleri(dersler, alan, sorular) {
  const alanin = ALAN_DERSLERI[alan];
  if (!alanin) return dersler;
  const dolu = d => sorular.some(s => s.sinav === 'AYT' && s.ders === d);
  return [...dersler.filter(d => alanin.includes(d)), ...dersler.filter(d => !alanin.includes(d) && dolu(d))];
}

export function alanBul(sinav, ders, tercih) {
  if (sinav === 'TYT') return 'TYT';
  const uyan = Object.keys(ALAN_DERSLERI).filter(a => ALAN_DERSLERI[a].includes(ders));
  if (tercih !== 'TYT' && (!uyan.length || uyan.includes(tercih))) return tercih;
  return uyan[0] ?? 'SAY';
}

export function suz(sorular, { konu, neden }) {
  return sorular.filter(s => (konu === undefined || s.konu === konu) && (neden === undefined || s.neden === neden));
}

export function denemeSec(sorular, { sinav, dersler, ders, konu, neden, gun, arsiv }, simdi) {
  return suz(sorular, { konu, neden }).filter(s =>
    (!sinav || s.sinav === sinav) && (!dersler || dersler.includes(s.ders)) && (!ders || s.ders === ders) &&
    (!gun || s.eklenme >= simdi - gun * GUN) && (arsiv || !s.arsiv));
}

const istanbul = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const istanbulGunu = an => {
  const p = Object.fromEntries(istanbul.formatToParts(an).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

export function sayac(an = new Date()) {
  const kalan = gunFarki(istanbulGunu(an), '2027-06-19');
  if (kalan > 0) return `YKS'ye ${kalan} gün`;
  return ['TYT bugün', 'AYT bugün'][-kalan] ?? '2027-YKS bitti';
}

export function tekrarMetni(soru, gun) {
  const n = gunFarki(gun, soru.tekrarGunu);
  return n <= 0 ? 'Bugün' : n === 1 ? 'Yarın' : `${n} gün sonra`;
}

export function oturumOzeti(cevaplar) {
  const parca = Object.entries(SONUC_ADI)
    .map(([tur, ad]) => [cevaplar.filter(c => c.sonuc === tur).length, ad.toLocaleLowerCase('tr')])
    .filter(([n]) => n);
  return `${cevaplar.length} soru: ${parca.map(p => p.join(' ')).join(', ')}`;
}
