import * as K from '../js/kurallar.js';
import { konulariYukle } from '../js/konular.js';
import * as V from '../js/veri.js';
import { yedekOku, yedekOlustur } from '../js/yedek.js';
import { icsUret } from '../js/hatirlatma.js';
import { kayitlik, resimAc } from '../js/gorsel.js';
import { cizimBlobu, cizimGecerli, cizimOku, degiyor, kementle, parcala } from '../js/cizim.js';
import { dondurulmus, kenarOynat } from '../js/kirp.js';
import { yakinlas } from '../js/yakinlas.js';
import { sayfala } from '../js/yazdir.js';
import { SORULAR, ornekYukle, soruGorseli, yeniSoru } from './ornek.js';

const satirlar = [];
let gecen = 0, kalan = 0;
const esit = (a, b, ad = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${ad} beklenen ${JSON.stringify(b)}, gelen ${JSON.stringify(a)}`); };
const dogru = (k, ad = 'koşul sağlanmadı') => { if (!k) throw new Error(ad); };
async function test(ad, is) {
  try { await is(); gecen++; satirlar.push(`GEÇTİ ${ad}`); } catch (e) { kalan++; satirlar.push(`KALDI ${ad}: ${e.message}`); }
}
async function hataVerir(is, ileti) {
  try { await is(); } catch (e) { if (ileti) esit(e.message, ileti); return; }
  throw new Error('hata bekleniyordu');
}
const sil = ad => new Promise(t => { const i = indexedDB.deleteDatabase(ad); i.onsuccess = i.onerror = i.onblocked = t; });
async function bekle(bul, ad) {
  for (let i = 0; i < 100; i++) { const x = bul(); if (x) return x; await new Promise(t => setTimeout(t, 50)); }
  throw new Error(`beklenen gelmedi: ${ad}`);
}

const G = '2026-12-25';
const s0 = ek => yeniSoru({ tekrarGunu: G, ...ek });
for (const [ad, soru, sonuc, beklenen] of [
  ['günü gelmiş, seri 0, doğru', {}, 'dogru', { sonSonuc: 'dogru', seri: 1, tekrarGunu: '2027-01-01' }],
  ['günü gelmiş, seri 1, doğru', { seri: 1 }, 'dogru', { sonSonuc: 'dogru', seri: 2, arsiv: 99 }],
  ['günü gelmemiş, seri 0, doğru', { tekrarGunu: '2026-12-26' }, 'dogru', { sonSonuc: 'dogru' }],
  ['günü gelmemiş, seri 1, doğru', { seri: 1, tekrarGunu: '2026-12-26' }, 'dogru', { sonSonuc: 'dogru' }],
  ['günü gelmiş, yanlış', { seri: 1 }, 'yanlis', { sonSonuc: 'yanlis', seri: 0, tekrarGunu: '2026-12-26', arsiv: null }],
  ['günü gelmemiş, yanlış', { seri: 1, tekrarGunu: '2027-01-05' }, 'yanlis', { sonSonuc: 'yanlis', seri: 0, tekrarGunu: '2026-12-26', arsiv: null }],
  ['günü gelmiş, boş', { seri: 1 }, 'bos', { sonSonuc: 'bos', seri: 0, tekrarGunu: '2026-12-26', arsiv: null }],
  ['günü gelmemiş, boş', { seri: 1, tekrarGunu: '2027-01-05' }, 'bos', { sonSonuc: 'bos', seri: 0, tekrarGunu: '2026-12-26', arsiv: null }],
  ['arşivde doğru', { seri: 2, arsiv: 5 }, 'dogru', { sonSonuc: 'dogru' }],
]) await test(`Tekrar: ${ad}`, () => esit(K.sonucIsle(s0(soru), sonuc, G, 99), beklenen));

await test('Oturum sırası: önce günü gelen, sonra eskiden yeniye, arşiv yok', () => {
  const liste = [s0({ id: 'a', eklenme: 1, tekrarGunu: '2026-12-30' }), s0({ id: 'b', eklenme: 3 }), s0({ id: 'c', eklenme: 2 }), s0({ id: 'd', eklenme: 0, arsiv: 1 }), s0({ id: 'e', eklenme: 0, tekrarGunu: '2027-01-05' })];
  esit(K.oturumSirasi(liste, G).map(s => s.id), ['c', 'b', 'e', 'a']);
});
await test('Sonra çöz: bir kez sona, ikincide oturumdan çıkar', () => {
  let o = K.ertele({ sira: ['a', 'b'], ertelenen: [], i: 0 });
  esit(o.sira, ['b', 'a']);
  o = K.ertele({ ...o, i: 1 });
  esit([o.sira, o.i], [['b'], 1]);
});
await test('Eksik konular', () => {
  const g = K.eksikKonular([
    s0({ konu: 'Dalgalar', sonSonuc: 'yanlis', neden: 'Konu eksiği' }), s0({ konu: 'Dalgalar', sonSonuc: 'bos' }), s0({ konu: 'Basınç', sonSonuc: 'dogru' }),
    s0({ konu: 'Basınç', neden: 'Konu eksiği' }), s0({ konu: 'Hareket', sonSonuc: 'yanlis', arsiv: 1 }), s0({ konu: 'Hareket' }),
    s0({ ders: 'Tarih', konu: null, sonSonuc: 'yanlis' }), s0({ sinav: 'AYT', konu: 'Tork', sonSonuc: 'dogru' }),
  ]);
  esit(g.map(x => [x.ders, x.adet, x.konular]), [['Fizik', 3, [{ konu: 'Dalgalar', adet: 2 }, { konu: 'Basınç', adet: 1 }]], ['Tarih', 1, [{ konu: null, adet: 1 }]]]);
});
await test('Sayaç, İstanbul takvim günüyle', () => {
  for (const [an, metin] of [
    ['2026-12-25T10:00Z', "YKS'ye 176 gün"], ['2027-06-18T09:00Z', "YKS'ye 1 gün"], ['2027-06-18T20:59Z', "YKS'ye 1 gün"], ['2027-06-18T21:00Z', 'TYT bugün'],
    ['2027-06-19T23:00:00-11:00', 'AYT bugün'], ['2027-06-20T20:59Z', 'AYT bugün'], ['2027-06-20T21:00Z', '2027-YKS bitti'], ['2027-06-21T12:00Z', '2027-YKS bitti'],
  ]) esit(K.sayac(new Date(an)), metin, an);
});
await test('Alan dersleri: TYT, SAY, EA; sorusu olan alan dışı ders sonda', () => {
  const l = ['Matematik', 'Fizik', 'Tarih', 'Din Kültürü'], soru = [s0({ sinav: 'AYT', ders: 'Tarih', arsiv: 1 }), s0({ ders: 'Din Kültürü' })];
  esit(K.alanDersleri(l, 'SAY', []), ['Matematik', 'Fizik']);
  esit(K.alanDersleri(l, 'SAY', soru), ['Matematik', 'Fizik', 'Tarih']);
  esit(K.alanDersleri(l, 'EA', []), ['Matematik', 'Tarih']);
  esit(K.alanDersleri(l, 'TYT', []), l);
  esit([K.alanBul('TYT', 'Fizik', 'EA'), K.alanBul('AYT', 'Fizik', 'EA'), K.alanBul('AYT', 'Matematik', 'EA'), K.alanBul('AYT', 'Din Kültürü', 'TYT')], ['TYT', 'SAY', 'EA', 'SAY']);
});
await test('Kişisel deneme seçimi', () => {
  const simdi = 1e12, gun = 864e5;
  const l = [s0({ id: 'a', eklenme: simdi - 3 * gun }), s0({ id: 'b', eklenme: simdi - 20 * gun, konu: 'Dalgalar' }), s0({ id: 'c', eklenme: simdi, arsiv: 1 }), s0({ id: 'd', sinav: 'AYT', eklenme: simdi })];
  const sec = f => K.denemeSec(l, f, simdi).map(s => s.id);
  esit(sec({}), ['a', 'b', 'd']);
  esit(sec({ sinav: 'TYT', gun: 7 }), ['a']);
  esit(sec({ sinav: 'TYT', arsiv: true }), ['a', 'b', 'c']);
  esit(sec({ konu: null, sinav: 'TYT' }), ['a']);
});
await test('Oturum özeti sıfırları yazmaz', () => esit(K.oturumOzeti([{ sonuc: 'dogru' }, { sonuc: 'yanlis' }, { sonuc: 'dogru' }]), '3 soru: 2 doğru, 1 yanlış'));

await test('konular.json: 20 ders, belgeyle aynı, yinelenen konu yok', async () => {
  const l = await konulariYukle('../veri/konular.json');
  esit([l.filter(d => d.sinav === 'TYT').length, l.filter(d => d.sinav === 'AYT').length], [10, 10]);
  for (const d of l) dogru(d.konular.length > 8 && new Set(d.konular).size === d.konular.length, `${d.sinav} ${d.ders}`);
  esit(l, await (await fetch('../docs/konular.json')).json());
});
await test('ICS içeriği', () => {
  const ics = icsUret(new Date('2026-12-25T22:30:00Z'));
  for (const s of ['DTSTART;TZID=Europe/Istanbul:20261226T130000', 'RRULE:FREQ=DAILY;UNTIL=20270619T100000Z', 'SUMMARY:Bugün çözmezsen ÜNİVERSİTEYİ unut', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'TZID:Europe/Istanbul', 'DTSTAMP:20261225T223000Z'])
    dogru(ics.split('\r\n').includes(s), s);
  dogru(ics.split('\r\n').every(s => new TextEncoder().encode(s).length <= 75), 'satır uzun');
});
await test('Kırpma: döndürme ve kenar sınırları', () => {
  esit(dondurulmus({ x: 0, y: 0, w: .5, h: .25, donus: 270 }), { x: .75, y: 0, w: .25, h: .5, donus: 0 });
  const k = kenarOynat({ x: 0, y: 0, w: 1, h: 1, donus: 0 }, ['', 1, 1, 0, 0], .95, -.5, .1, .1);
  esit([k.x, k.w.toFixed(2), k.y, k.h], [.9, '0.10', 0, 1]);
});
await test('Çizim: silgi, parça silme, kement, doğrulama', () => {
  const c = { a: 'kalem', r: 'siyah', k: 2, n: [0, 0, .5, 100, 0, .5] };
  dogru(degiyor(c, [50, -20], [50, 20], 5) && !degiyor(c, [50, 20], [60, 30], 5));
  const p = parcala(c, [50, -5], [50, 5], 5);
  esit(p.length, 2);
  dogru(p[0].n.at(-3) < 45 && p[1].n[0] > 55);
  esit(kementle([c], [[-5, -5], [105, -5], [105, 5], [-5, 5]]).length, 1);
  dogru(cizimGecerli({ v: 1, en: 5, cizgiler: [c] }) && !cizimGecerli({ v: 1, en: 5, cizgiler: [{ ...c, r: 'url(x)' }] }) && !cizimGecerli(null));
});
await test('Okunamayan çizim boş sayılmaz, hata verir', async () => {
  esit(await cizimOku(undefined), null);
  await hataVerir(() => cizimOku(new Blob(['bozuk'])));
  await hataVerir(() => cizimOku(new Blob(['{"v":1}'])));
});
await test('Yakınlaştırma kapanınca eski fotoğrafın dinleyicileri kalkar', () => {
  const kutu = document.createElement('div'), eski = document.createElement('img'), yeni = document.createElement('img');
  kutu.style.cssText = 'width:200px;height:200px';
  document.body.append(kutu);
  yakinlas(kutu, eski, { en: 100, boy: 400 }).kapat();
  const once = eski.style.transform, bakis = yakinlas(kutu, yeni, { en: 100, boy: 400 }), ilk = yeni.style.transform;
  kutu.dispatchEvent(new WheelEvent('wheel', { deltaY: 50, cancelable: true }));
  dogru(yeni.style.transform !== ilk, 'yeni fotoğraf kaymadı');
  esit(eski.style.transform, once, 'eski fotoğraf');
  bakis.kapat();
  kutu.remove();
});
await test('Yazdırma: soru bölünmez, sütun taşmaz', () => {
  const s = sayfala([1, 1, 1, .3, 5, .5]);
  esit(s.flat(2).map(x => x.i), [0, 1, 2, 3, 4, 5]);
  for (const sutun of s.flat()) dogru(sutun.reduce((t, x) => t + x.boy + 20, 0) <= 258.01, 'sütun taştı');
});

await test('EXIF ve konum silinir, boyut sınırlanır, küçük resim üretilir', async () => {
  const temiz = new Uint8Array(await (await soruGorseli(SORULAR[0][3], 3000)).arrayBuffer());
  const govde = new TextEncoder().encode('Exif\0\0GPSLatitude 41.0082 GIZLI-KONUM');
  const app1 = new Uint8Array([0xFF, 0xE1, 0, govde.length + 2, ...govde]);
  const kirli = new Blob([temiz.slice(0, 2), app1, temiz.slice(2)], { type: 'image/jpeg' });
  dogru((await kirli.text()).includes('GIZLI-KONUM'), 'deney dosyası hatalı');
  const { foto, kucuk } = await kayitlik(kirli);
  dogru(!/GIZLI-KONUM|GPS/.test(await foto.text()), 'konum kaldı');
  esit([foto.type, (await resimAc(foto)).naturalWidth, (await resimAc(kucuk)).naturalWidth], ['image/jpeg', 2400, 600]);
});

await sil('hatasiz-yedek-a');
await sil('hatasiz-yedek-b');
let yedek;
await test('Yedek al ve boş cihaza geri yükle: fotoğraf, ses, çizim aynı', async () => {
  V.depoAdi('hatasiz-yedek-a');
  const soru = yeniSoru({ cozumSes: true, not: '<b>not</b>' }), g = await kayitlik(await soruGorseli(['Soru']));
  const cizim = cizimBlobu([{ a: 'fosfor', r: 'f-sari', k: 20, n: [1, 2, .5] }], 500);
  await V.soruEkle(soru, { ...g, ses: new Blob([new Uint8Array(5000).fill(7)], { type: 'audio/mp4' }) });
  await V.cevapKaydet({ id: crypto.randomUUID(), soru: soru.id, zaman: 5, sonuc: 'yanlis', secilen: 'A', sik: 'B' }, cizim, G);
  yedek = (await yedekOlustur()).blob;
  const once = await V.hepsiniOku();
  V.depoAdi('hatasiz-yedek-b');
  const okunan = await yedekOku(yedek);
  esit([okunan.yeni, await V.topluEkle(okunan)], [1, 1]);
  const sonra = await V.hepsiniOku();
  esit([sonra.sorular, sonra.cozmeler], [once.sorular, once.cozmeler]);
  const ozet = async h => Promise.all(h.dosyalar.map(async d => [d.anahtar, d.blob.type, [...new Uint8Array(await crypto.subtle.digest('SHA-256', await d.blob.arrayBuffer()))].join()]));
  esit(await ozet(sonra), await ozet(once));
});
await test('Aynı yedek ikinci kez hiçbir şey eklemez', async () => {
  const okunan = await yedekOku(yedek);
  esit([okunan.yeni, await V.topluEkle(okunan), (await V.sorulariOku()).length, (await V.hepsiniOku()).cozmeler.length], [0, 0, 1, 1]);
});
const kurcala = async degistir => {
  const b = new Uint8Array(await yedek.arrayBuffer()), n = new DataView(b.buffer).getUint32(8, true);
  const bilgi = JSON.parse(new TextDecoder().decode(b.slice(12, 12 + n)));
  degistir(bilgi);
  const yeni = new TextEncoder().encode(JSON.stringify(bilgi)), u = new DataView(new ArrayBuffer(4));
  u.setUint32(0, yeni.length, true);
  return new Blob([b.slice(0, 8), u.buffer, yeni, b.slice(12 + n)]);
};
await test('Dosya içinde yinelenen kimlik bir kez eklenir', async () => {
  await sil('hatasiz-yedek-c');
  V.depoAdi('hatasiz-yedek-c');
  const okunan = await yedekOku(await kurcala(b => { b.sorular.push(b.sorular[0]); b.cozmeler.push(b.cozmeler[0]); }));
  esit([await V.topluEkle(okunan), (await V.sorulariOku()).length], [1, 1]);
});
await test('Bozuk, kesik, kurcalanmış ve yeni sürüm yedek reddedilir', async () => {
  await hataVerir(() => yedekOku(new Blob(['HATASIZ değil, düz metin dosyası'])), 'bozuk');
  await hataVerir(() => yedekOku(yedek.slice(0, yedek.size - 50)), 'bozuk');
  await hataVerir(() => yedekOku(new Blob([yedek, 'fazla'])), 'bozuk');
  for (const f of [b => { b.sorular[0].sik = 'F'; }, b => { b.sorular[0].ders = 'Uydurma'; }, b => { b.dosyalar[0].anahtar = '../x'; }, b => { b.dosyalar[0].boy = -1; }, b => { b.sorular[0].tekrarGunu = '2026-99-99'; }, b => { b.cozmeler[0].soru = crypto.randomUUID(); }])
    await hataVerir(async () => yedekOku(await kurcala(f)), 'bozuk');
  await hataVerir(async () => yedekOku(await kurcala(b => { b.surum = 2; })), 'yeni');
});
await test('Geri yükleme yarıda kalırsa hiçbir şey eklenmez', async () => {
  await sil('hatasiz-yedek-d');
  V.depoAdi('hatasiz-yedek-d');
  const okunan = await yedekOku(yedek);
  okunan.dosyalar.push(okunan.dosyalar[0]);
  await hataVerir(() => V.topluEkle(okunan));
  const h = await V.hepsiniOku();
  esit([h.sorular.length, h.cozmeler.length, h.dosyalar.length], [0, 0, 0]);
});
await test('Soru silinince çözmeleri ve dosyaları da gider', async () => {
  V.depoAdi('hatasiz-yedek-b');
  await V.soruSil((await V.sorulariOku())[0].id);
  const h = await V.hepsiniOku();
  esit([h.sorular.length, h.cozmeler.length, h.dosyalar.length], [0, 0, 0]);
});

await test('Silinmiş soruya geç gelen çizim yazılmaz, sahipsiz dosya yedeği bozmaz', async () => {
  await sil('hatasiz-yedek-e');
  V.depoAdi('hatasiz-yedek-e');
  const okunan = await yedekOku(yedek), { id } = okunan.sorular[0];
  await V.topluEkle(okunan);
  await V.soruSil(id);
  await V.dosyaYaz(id, 'taslak', cizimBlobu([], 500));
  esit((await V.hepsiniOku()).dosyalar.length, 0, 'silinen sorunun dosyası');
  const db = await new Promise(r => { const i = indexedDB.open('hatasiz-yedek-e'); i.onsuccess = () => r(i.result); });
  await new Promise(r => { const y = db.transaction('dosyalar', 'readwrite'); y.objectStore('dosyalar').put(cizimBlobu([], 500), `${id}/taslak`); y.oncomplete = r; });
  db.close();
  await V.soruEkle(yeniSoru(), await kayitlik(await soruGorseli(['Soru'])));
  esit((await yedekOku((await yedekOlustur()).blob)).sorular.length, 1, 'yedek');
  esit(await V.topluEkle(await yedekOku(yedek)), 1, 'silinen soru yedekten dönmeli');
  esit(await V.dosyaOku(id, 'taslak'), undefined, 'eski taslak');
});
await test('Önbellek listesi bütün modülleri kapsar', async () => {
  const liste = [...(await (await fetch('../sw.js')).text()).matchAll(/'([^' ]+\.(?:js|css|json|svg|png|webmanifest))'/g)].map(m => new URL(`../${m[1]}`, location).href);
  for (const a of liste) dogru((await fetch(a)).ok, a);
  const gorulen = new Set(), sirada = [new URL('../js/uygulama.js', location).href];
  while (sirada.length) {
    const a = sirada.pop();
    if (gorulen.has(a)) continue;
    gorulen.add(a);
    dogru(liste.includes(a), `eksik: ${a}`);
    for (const m of (await (await fetch(a)).text()).matchAll(/from '(\.[^']+)'/g)) sirada.push(new URL(m[1], a).href);
  }
});

await sil('hatasiz-akis');
const cerceve = Object.assign(document.createElement('iframe'), { width: 1210, height: 834, src: '../index.html?depo=akis' });
document.body.append(cerceve);
const D = () => cerceve.contentDocument;
const metinli = (secici, metin) => [...D().querySelectorAll(secici)].find(e => e.textContent.includes(metin) && !e.disabled);
await test('Uçtan uca: ekle, çöz, sonuç önce gizli sonra görünür, yenileyince durur', async () => {
  (await bekle(() => D()?.querySelector('#soru-ekle'), 'ana ekran')).click();
  (await bekle(() => metinli('.menu button', 'Galeriden seç'), 'kaynak menüsü')).click();
  const girdi = await bekle(() => D().querySelector('input[type=file]'), 'dosya girişi');
  const t = new DataTransfer();
  for (const s of SORULAR.slice(0, 2)) t.items.add(new File([await soruGorseli(s[3])], 'a.jpg', { type: 'image/jpeg' }));
  girdi.files = t.files;
  girdi.dispatchEvent(new Event('change'));
  await bekle(() => D().querySelector('.kirp-cerceve'), 'kırpma');
  dogru(!D().querySelector('.sik[aria-checked=true]'), 'şık boş gelmeli');
  metinli('.alan-deger', 'Seç').click();
  (await bekle(() => metinli('.secim-listesi button', 'Fizik'), 'ders listesi')).click();
  D().querySelectorAll('.sik')[1].click();
  await bekle(() => D().querySelector('.ust-baslik .ikincil').textContent === '2 / 2', 'sıradakine geçiş');
  D().querySelectorAll('.sik')[4].click();
  (await bekle(() => metinli('#kaydet', '2 soruyu kaydet'), 'kaydet')).click();
  (await bekle(() => D().querySelector('#coz'), 'çözmeye başla')).click();
  (await bekle(() => metinli('.secim-listesi button', 'Fizik'), 'ders seçimi')).click();
  await bekle(() => D().querySelector('#kontrol'), 'çözme ekranı');
  dogru(D().querySelector('#kontrol').disabled, 'şıksız kontrol kapalı olmalı');
  D().querySelectorAll('.sik')[0].click();
  dogru(!D().querySelector('#sonuc') && !/doğru cevap|Doğru\.|Yanlış\./.test(D().querySelector('.ekran-coz').textContent), 'sonuç erken göründü');
  D().querySelector('#kontrol').click();
  const sonuc = await bekle(() => D().querySelector('#sonuc'), 'sonuç');
  esit(sonuc.textContent, 'Yanlış. Sen A dedin, doğru cevap B.');
  (await bekle(() => metinli('#sonraki', 'Sonraki soru'), 'sonraki')).click();
  await bekle(() => D().querySelector('#kontrol'), 'ikinci soru');
  cerceve.contentWindow.location.reload();
  await new Promise(r => { cerceve.onload = r; });
  await bekle(() => D().querySelector('#kontrol'), 'yeniden yükleme');
  V.depoAdi('hatasiz-akis');
  const h = await V.hepsiniOku();
  esit([h.sorular.length, h.cozmeler.length, h.sorular.filter(s => s.sonSonuc === 'yanlis').length], [2, 1, 1]);
});
cerceve.remove();

await sil('hatasiz-cizim');
V.depoAdi('hatasiz-cizim');
const cizilen = [yeniSoru({ eklenme: 1 }), yeniSoru({ eklenme: 2 })];
for (const s of cizilen) await V.soruEkle(s, await kayitlik(await soruGorseli(['Soru'])));
cerceve.src = '../index.html?depo=cizim#/coz/TYT/Fizik';
document.body.append(cerceve);
async function cizgi(y) {
  const { PointerEvent, Element } = cerceve.contentWindow, yazi = D().querySelector('.yazi'), k = yazi.getBoundingClientRect();
  Element.prototype.setPointerCapture = () => {};
  const olay = (tur, x) => yazi.dispatchEvent(new PointerEvent(tur, { pointerId: 7, pointerType: 'pen', pressure: .5, bubbles: true, cancelable: true, clientX: k.left + x, clientY: k.top + y }));
  olay('pointerdown', 40); olay('pointermove', 80); olay('pointermove', 120); olay('pointerup', 120);
}
const cizgiSayisi = async (id, ad) => (await cizimOku(await V.dosyaOku(id, ad)))?.cizgiler.length ?? 0;
await test('Cevap kaydedilirken çizilen çizgi kaybolmaz, sonraki soruya geçmez', async () => {
  await bekle(() => D()?.querySelector('.ust-baslik span')?.textContent === '1 / 2', 'ilk soru');
  await cizgi(150);
  D().querySelectorAll('.sik')[0].click();
  D().querySelector('#kontrol').click();
  await cizgi(200);
  await bekle(() => D().querySelector('#sonuc'), 'sonuç');
  (await bekle(() => metinli('#sonraki', 'Sonraki soru'), 'sonraki')).click();
  await bekle(() => D().querySelector('.ust-baslik span').textContent === '2 / 2', 'ikinci soru');
  const [c] = await V.cozmeleriOku(cizilen[0].id);
  esit([await cizgiSayisi(cizilen[0].id, `cizim/${c.id}`), await cizgiSayisi(cizilen[1].id, 'taslak')], [2, 0]);
});
await test('Ara vermeden yazarken de çizim düzenli saklanır', async () => {
  for (let i = 0; i < 20; i++) { await cizgi(100 + 20 * i); await new Promise(r => setTimeout(r, 330)); }
  dogru(await cizgiSayisi(cizilen[1].id, 'taslak') > 5, 'taslak yazılmadı');
});
cerceve.remove();

await test('Örnek veri yüklenir', async () => esit((await ornekYukle('ornek')).length, SORULAR.length));
document.getElementById('sonuc').textContent = `${satirlar.join('\n')}\n\nBİTTİ: ${gecen} geçti, ${kalan} kaldı`;
