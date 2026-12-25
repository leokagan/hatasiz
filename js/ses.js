import { el, dugme } from './dom.js';

const EN_UZUN = 30;
export const SES_TURLERI = ['audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac', 'audio/mpeg'];

export function sesCalar(blob) {
  const url = URL.createObjectURL(blob);
  const oge = el('audio', { controls: true, preload: 'metadata', src: url, 'aria-label': 'Sesli not' });
  return { oge, birak: () => { oge.pause(); URL.revokeObjectURL(url); } };
}

export function sesKaydedici(ses, degisti) {
  const kok = el('div', { sinif: 'ses' });
  let kayit = null, calar = null, saat = null, kapandi = false;

  function ciz(uyari) {
    calar?.birak();
    calar = null;
    if (kayit) {
      const sure = el('span', { role: 'timer' }, `0 / ${EN_UZUN} sn`);
      const bas = Date.now();
      saat = setInterval(() => {
        const s = Math.floor((Date.now() - bas) / 1000);
        sure.textContent = `${s} / ${EN_UZUN} sn`;
        if (s >= EN_UZUN) durdur();
      }, 250);
      kok.replaceChildren(dugme('Kaydı bitir', durdur, { sinif: 'duz tehlike' }), sure);
    } else if (ses) {
      calar = sesCalar(ses);
      kok.replaceChildren(calar.oge, dugme('Sesi sil', () => { ses = null; degisti(null); ciz(); }, { sinif: 'duz' }));
    } else {
      kok.replaceChildren(dugme('Sesli not kaydet', basla, { sinif: 'duz', ad: 'mikrofon' }), el('span', { sinif: 'ikincil' }, uyari ?? `En çok ${EN_UZUN} saniye`));
    }
  }

  const durdur = () => { if (kayit?.state === 'recording') kayit.stop(); };

  async function basla() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return ciz('Bu tarayıcı ses kaydedemiyor.');
    let akis;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return ciz('Mikrofon izni verilmedi. Safari\'nin site ayarlarından açabilirsin.');
    }
    const parcalar = [];
    const tur = SES_TURLERI.find(t => MediaRecorder.isTypeSupported(t));
    kayit = new MediaRecorder(akis, { mimeType: tur, audioBitsPerSecond: 64000 });
    kayit.ondataavailable = e => { if (e.data.size) parcalar.push(e.data); };
    kayit.onstop = () => {
      clearInterval(saat);
      akis.getTracks().forEach(t => t.stop());
      kayit = null;
      if (kapandi) return;
      if (parcalar.length) ses = new Blob(parcalar, { type: tur });
      degisti(ses);
      ciz();
    };
    if (kapandi) return akis.getTracks().forEach(t => t.stop());
    kayit.start();
    ciz();
    degisti(ses);
  }

  ciz();
  return { kok, kayitta: () => !!kayit, kapat() { kapandi = true; durdur(); calar?.birak(); } };
}
