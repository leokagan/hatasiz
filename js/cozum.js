import { el, sayfa, dugme, blobaBagla, sor } from './dom.js';
import { dosyaOku, soruGuncelle } from './veri.js';
import { kirpSayfasi } from './kirp.js';
import { kayitlik, resimAc } from './gorsel.js';
import { yakinlas } from './yakinlas.js';
import { sesCalar, sesKaydedici } from './ses.js';
import { dosyaSec, kaynakMenusu } from './kaynak.js';

export const cozumVar = s => !!(s.not || s.cozumFoto || s.cozumSes);

// Kaydedilirse { not, foto, ses } döner; vazgeçilirse undefined.
export function cozumDuzenle(ilk = {}) {
  return new Promise(tamam => {
    let { foto = null, ses = null, not = '' } = ilk, sonuc, isleniyor = false;
    const resimYeri = el('div', { sinif: 'cozum-resim' });
    const yazi = el('textarea', { rows: 4, maxLength: 2000, value: not, placeholder: 'Kısa not', 'aria-label': 'Kısa not', oninput: () => { not = yazi.value.trim(); tazele(); } });
    const kaydedici = sesKaydedici(ses, yeni => { ses = yeni; tazele(); });
    const kaydet = dugme('Kaydet', () => { sonuc = { not, foto, ses }; d.close(); }, { sinif: 'sari' });
    const sil = (ilk.not || ilk.foto || ilk.ses) && dugme('Çözümü sil', async () => {
      if (await sor('Bu sorunun çözümü silinsin mi?', ['Sil', 'Vazgeç'], { tehlikeli: true }) !== 0) return;
      sonuc = { not: '', foto: null, ses: null };
      d.close();
    }, { sinif: 'duz tehlike' });

    const tazele = () => { kaydet.disabled = isleniyor || kaydedici.kayitta() || !(not || foto || ses); };
    function resmiCiz() {
      const sec = dugme(foto ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle', e => kaynakMenusu(e.currentTarget, async kaynak => {
        const [dosya] = await dosyaSec(kaynak, false);
        const kirp = dosya && await kirpSayfasi(dosya, 'Çözüm fotoğrafı');
        if (!kirp) return;
        isleniyor = true;
        tazele();
        try { ({ foto } = await kayitlik(dosya, kirp)); } finally { isleniyor = false; resmiCiz(); }
      }), { sinif: 'duz', ad: 'galeri' });
      const resim = foto && el('img', { alt: 'Çözüm fotoğrafı' });
      if (resim) blobaBagla(resim, foto);
      resimYeri.replaceChildren(...[resim, el('div', { sinif: 'sira' }, sec, foto && dugme('Fotoğrafı sil', () => { foto = null; resmiCiz(); }, { sinif: 'duz' }))].filter(Boolean));
      tazele();
    }
    resmiCiz();
    const d = sayfa('Çözüm', [resimYeri, yazi, kaydedici.kok, el('div', { sinif: 'sira sagda' }, sil, kaydet)],
      { kapaninca: () => { kaydedici.kapat(); tamam(sonuc); } });
  });
}

const cozumDosyalari = async soru => ({
  not: soru.not,
  foto: soru.cozumFoto ? await dosyaOku(soru.id, 'cozum') : null,
  ses: soru.cozumSes ? await dosyaOku(soru.id, 'ses') : null,
});

export async function cozumuDegistir(soru) {
  const yeni = await cozumDuzenle(await cozumDosyalari(soru));
  if (!yeni) return soru;
  return soruGuncelle(soru.id, { not: yeni.not, cozumFoto: !!yeni.foto, cozumSes: !!yeni.ses }, { cozum: yeni.foto, ses: yeni.ses });
}

export async function cozumuGoster(soru) {
  const { not, foto, ses } = await cozumDosyalari(soru);
  const calar = ses && sesCalar(ses);
  const kutu = foto && el('div', { sinif: 'cozum-bakis', role: 'group', 'aria-label': 'Çözüm fotoğrafı' });
  let bakis;
  sayfa('Çözüm', [kutu, not && el('p', { sinif: 'not' }, not), calar?.oge].filter(Boolean),
    { sinif: foto ? 'genis' : '', kapaninca: () => { bakis?.kapat(); calar?.birak(); } });
  if (foto) {
    const r = await resimAc(foto);
    r.alt = 'Çözüm fotoğrafı';
    bakis = yakinlas(kutu, r, { en: r.naturalWidth, boy: r.naturalHeight, sigdir: 'icine' });
  }
}
