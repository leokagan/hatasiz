import { cevapKaydet, depoAdi, soruEkle, soruGuncelle } from '../js/veri.js';
import { kayitlik } from '../js/gorsel.js';
import { cizimBlobu } from '../js/cizim.js';
import { bugun } from '../js/kurallar.js';

export const SORULAR = [
  ['Fizik', 'İş, Güç ve Enerji', 'B', ['Sürtünmesiz yatay düzlemde durmakta olan', '4 kg kütleli cisme zıt yönlü 20 N ve 8 N', 'büyüklüğünde yatay kuvvetler uygulanıyor.', 'Buna göre cismin ivmesi kaç m/s² olur?', '', 'A) 2    B) 3    C) 4    D) 5    E) 7']],
  ['Fizik', 'Elektrik Akımı ve Devreler', 'E', ['Özdeş iki direnç paralel bağlandığında', 'eşdeğer direnç 6 ohm oluyor.', 'Seri bağlanırsa eşdeğer direnç kaç ohm olur?', '', 'A) 3   B) 6   C) 12   D) 18   E) 24']],
  ['Fizik', null, 'D', ['Sabit hızla giden bir araç 3 saniyede', '12 metre yol alıyor. 5 saniyede kaç metre alır?', '', 'A) 14   B) 16   C) 18   D) 20   E) 24']],
  ['Matematik', 'Sayı Problemleri', 'C', ['Ardışık üç çift sayının toplamı 78', 'olduğuna göre, en büyük sayı kaçtır?', '', 'A) 24   B) 26   C) 28   D) 30   E) 32']],
  ['Matematik', 'Fonksiyonlar', 'C', ['f(x) = 2x - 5 olduğuna göre,', 'f(f(4)) kaçtır?', '', 'A) -1   B) 0   C) 1   D) 3   E) 5']],
  ['Matematik', 'Olasılık', 'A', ['Bir zar iki kez atılıyor. Üste gelen sayıların', 'toplamının 7 olma olasılığı kaçtır?', '', 'A) 1/6   B) 1/9   C) 1/12   D) 5/36   E) 7/36']],
  ['Geometri', 'Dik Üçgen ve Trigonometri', 'D', ['Dik kenarları 9 cm ve 12 cm olan', 'dik üçgenin hipotenüsü kaç cm\'dir?', '', 'A) 10   B) 12   C) 13   D) 15   E) 18']],
];

export async function soruGorseli(satirlar, en = 1000) {
  const t = document.createElement('canvas');
  t.width = en;
  t.height = 90 + satirlar.length * 62;
  const c = t.getContext('2d');
  c.fillStyle = '#F6F4EF';
  c.fillRect(0, 0, t.width, t.height);
  c.fillStyle = '#1c1c1c';
  c.font = '42px Georgia';
  satirlar.forEach((s, i) => c.fillText(s, 50, 90 + i * 62));
  return new Promise(tamam => t.toBlob(tamam, 'image/jpeg', .9));
}

export const yeniSoru = ek => ({
  id: crypto.randomUUID(), sinav: 'TYT', ders: 'Fizik', konu: null, sik: 'B', neden: null, eklenme: Date.now(),
  seri: 0, tekrarGunu: bugun(), arsiv: null, sonSonuc: null, not: '', cozumFoto: false, cozumSes: false, ...ek,
});

export async function ornekYukle(depo) {
  await new Promise(tamam => { const i = indexedDB.deleteDatabase(`hatasiz-${depo}`); i.onsuccess = i.onerror = i.onblocked = tamam; });
  depoAdi(`hatasiz-${depo}`);
  const ids = [];
  for (const [n, [ders, konu, sik, satirlar]] of SORULAR.entries()) {
    const soru = yeniSoru({ ders, konu, sik, eklenme: Date.now() - (SORULAR.length - n) * 36e5 });
    ids.push(soru.id);
    await soruEkle(soru, await kayitlik(await soruGorseli(satirlar)));
  }
  const cizim = cizimBlobu([{ a: 'kalem', r: 'mavi', k: 3, n: [40, 40, .5, 90, 80, .6, 160, 50, .5, 220, 90, .5] }], 600);
  await cevapKaydet({ id: crypto.randomUUID(), soru: ids[3], zaman: Date.now(), sonuc: 'yanlis', secilen: 'A', sik: 'C' }, cizim, bugun());
  await soruGuncelle(ids[1], { neden: 'Konu eksiği', not: 'Paralelde R/2 = 6, R = 12. Seride 2R = 24.' });
  return ids;
}
