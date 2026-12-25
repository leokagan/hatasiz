import { sonucIsle } from './kurallar.js';

const SURUM = 1;
let ad = 'hatasiz';
let db = null;

export function depoAdi(yeni) { ad = yeni; db?.close(); db = null; }

export function ac() {
  return new Promise((tamam, hata) => {
    const istek = indexedDB.open(ad, SURUM);
    istek.onupgradeneeded = () => {
      const d = istek.result;
      d.createObjectStore('sorular', { keyPath: 'id' });
      d.createObjectStore('cozmeler', { keyPath: 'id' }).createIndex('soru', 'soru');
      d.createObjectStore('dosyalar');
      d.createObjectStore('ayarlar');
    };
    istek.onerror = () => hata(istek.error);
    istek.onsuccess = () => {
      db = istek.result;
      db.onversionchange = () => { db?.close(); db = null; };
      db.onclose = () => { db = null; };
      tamam();
    };
  });
}

// iPadOS arka planda bağlantıyı koparabilir; kopmuşsa bir kez yeniden açılır.
function islem(depolar, mod, is, ikinci = false) {
  if (!db) return ac().then(() => islem(depolar, mod, is, true));
  let t;
  try {
    t = db.transaction(depolar, mod);
  } catch (e) {
    if (ikinci) return Promise.reject(e);
    db = null;
    return islem(depolar, mod, is);
  }
  return new Promise((tamam, hata) => {
    let sonuc;
    t.oncomplete = () => tamam(sonuc instanceof IDBRequest ? sonuc.result : sonuc);
    t.onabort = () => hata(t.error ?? new DOMException('İşlem iptal edildi', 'AbortError'));
    try { sonuc = is(t); } catch (e) { hata(e); t.abort(); }
  });
}

function dosyalariYaz(t, id, dosyalar) {
  const d = t.objectStore('dosyalar');
  for (const [dosya, blob] of Object.entries(dosyalar)) {
    if (blob) d.put(blob, `${id}/${dosya}`);
    else if (blob === null) d.delete(`${id}/${dosya}`);
  }
}

export const sorulariOku = () => islem('sorular', 'readonly', t => t.objectStore('sorular').getAll());
export const soruOku = id => islem('sorular', 'readonly', t => t.objectStore('sorular').get(id));
export const dosyaOku = (id, dosya) => islem('dosyalar', 'readonly', t => t.objectStore('dosyalar').get(`${id}/${dosya}`));
// Soru başka sekmede silindiyse yazılmaz; sahipsiz dosya kalmaz.
export const dosyaYaz = (id, dosya, blob) => islem(['sorular', 'dosyalar'], 'readwrite', t => {
  t.objectStore('sorular').getKey(id).onsuccess = e => { if (e.target.result) dosyalariYaz(t, id, { [dosya]: blob }); };
});
export const cozmeleriOku = id => islem('cozmeler', 'readonly', t => t.objectStore('cozmeler').index('soru').getAll(id))
  .then(liste => liste.sort((a, b) => b.zaman - a.zaman));

export const soruEkle = (soru, dosyalar) => islem(['sorular', 'dosyalar'], 'readwrite', t => {
  t.objectStore('sorular').add(soru);
  dosyalariYaz(t, soru.id, dosyalar);
});

export function soruGuncelle(id, degisiklik, dosyalar = {}) {
  let yeni;
  return islem(['sorular', 'dosyalar'], 'readwrite', t => {
    const depo = t.objectStore('sorular');
    depo.get(id).onsuccess = e => {
      yeni = { ...e.target.result, ...degisiklik };
      depo.put(yeni);
      dosyalariYaz(t, id, dosyalar);
    };
  }).then(() => yeni);
}

export const soruSil = id => islem(['sorular', 'cozmeler', 'dosyalar'], 'readwrite', t => {
  t.objectStore('sorular').delete(id);
  t.objectStore('dosyalar').delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`));
  t.objectStore('cozmeler').index('soru').openKeyCursor(id).onsuccess = e => {
    const c = e.target.result;
    if (!c) return;
    t.objectStore('cozmeler').delete(c.primaryKey);
    c.continue();
  };
});

export function cevapKaydet(cozme, cizim, gun) {
  let once, sonra;
  return islem(['sorular', 'cozmeler', 'dosyalar'], 'readwrite', t => {
    const depo = t.objectStore('sorular');
    depo.get(cozme.soru).onsuccess = e => {
      once = e.target.result;
      sonra = { ...once, ...sonucIsle(once, cozme.sonuc, gun, cozme.zaman) };
      depo.put(sonra);
      t.objectStore('cozmeler').add(cozme);
      dosyalariYaz(t, cozme.soru, { [`cizim/${cozme.id}`]: cizim, taslak: null });
    };
  }).then(() => ({ once, sonra }));
}

export function ayarlariOku() {
  const ayar = {};
  return islem('ayarlar', 'readonly', t => {
    t.objectStore('ayarlar').openCursor().onsuccess = e => {
      const c = e.target.result;
      if (c) { ayar[c.key] = c.value; c.continue(); }
    };
  }).then(() => ayar);
}
export const ayarYaz = (anahtar, deger) => islem('ayarlar', 'readwrite', t => { t.objectStore('ayarlar').put(deger, anahtar); });

export async function hepsiniOku() {
  const okunan = {};
  await islem(['sorular', 'cozmeler', 'dosyalar'], 'readonly', t => {
    const al = (ad, istek) => { istek.onsuccess = () => { okunan[ad] = istek.result; }; };
    al('sorular', t.objectStore('sorular').getAll());
    al('cozmeler', t.objectStore('cozmeler').getAll());
    al('anahtarlar', t.objectStore('dosyalar').getAllKeys());
    al('bloblar', t.objectStore('dosyalar').getAll());
  });
  const dosyalar = okunan.anahtarlar.map((anahtar, i) => ({ anahtar, blob: okunan.bloblar[i] }));
  return { sorular: okunan.sorular, cozmeler: okunan.cozmeler, dosyalar };
}

export function topluEkle({ sorular, cozmeler, dosyalar }, sinyal) {
  let eklenen = 0;
  return islem(['sorular', 'cozmeler', 'dosyalar'], 'readwrite', t => {
    const vazgec = () => t.abort();
    sinyal?.addEventListener('abort', vazgec);
    t.addEventListener('complete', () => sinyal?.removeEventListener('abort', vazgec));
    t.objectStore('sorular').getAllKeys().onsuccess = e => {
      const eski = new Set(e.target.result);
      const yeni = new Set(sorular.map(s => s.id).filter(id => !eski.has(id)));
      eklenen = yeni.size;
      for (const id of yeni) t.objectStore('dosyalar').delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`));
      for (const s of sorular) if (yeni.has(s.id)) t.objectStore('sorular').add(s);
      for (const c of cozmeler) if (yeni.has(c.soru)) t.objectStore('cozmeler').add(c);
      for (const d of dosyalar) if (yeni.has(d.anahtar.slice(0, 36))) t.objectStore('dosyalar').add(d.blob, d.anahtar);
    };
  }).then(() => eklenen);
}
