import { el, menu } from './dom.js';

const dokunmatik = navigator.maxTouchPoints > 0;

export function dosyaSec(kaynak, coklu) {
  return new Promise(tamam => {
    const g = el('input', {
      type: 'file', accept: kaynak === 'dosya' ? '.jpg,.jpeg,.png,.heic,.heif,.webp,.gif,.bmp,.tif,.tiff' : 'image/*', multiple: coklu && kaynak !== 'kamera',
      capture: kaynak === 'kamera' ? 'environment' : null, hidden: true,
      onchange: () => { tamam([...g.files]); g.remove(); }, oncancel: () => { tamam([]); g.remove(); },
    });
    document.body.append(g);
    g.click();
  });
}

export const kaynakMenusu = (dugme, secildi) => menu(dugme, [
  dokunmatik && { ad: 'kamera', metin: 'Kamerayla çek', is: () => secildi('kamera') },
  { ad: 'galeri', metin: 'Galeriden seç', is: () => secildi('galeri') },
  { ad: 'dosya', metin: 'Dosyadan seç', is: () => secildi('dosya') },
]);
