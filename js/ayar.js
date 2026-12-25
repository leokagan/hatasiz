import { ayarlariOku, ayarYaz } from './veri.js';

const VARSAYILAN = {
  alan: 'TYT', ders: null, sonKonular: {}, siralama: 'cozme',
  kagit: 'kareli', parmak: false, solak: false, oran: null, yaziIpucu: true,
  kalem: {
    arac: 'kalem', silgi: 'cizgi',
    kalem: { r: 'siyah', k: 2.4 }, kursun: { r: 'siyah', k: 2 }, fosfor: { r: 'f-sari', k: 20 },
  },
  evAnlatildi: false, sonYedek: 0,
};

export const ayar = {};

export async function ayarlariYukle() {
  Object.assign(ayar, structuredClone(VARSAYILAN), await ayarlariOku());
}

export function ayarla(anahtar, deger) {
  ayar[anahtar] = deger;
  return ayarYaz(anahtar, deger).catch(() => {});
}
