const EN_COK = 2400;
const KUCUK = 600;
export const TAM = { x: 0, y: 0, w: 1, h: 1, donus: 0 };

export async function resimAc(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const r = new Image();
    r.src = url;
    await r.decode();
    if (!r.naturalWidth) throw new Error('Boş görsel');
    return r;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function tuvaleCiz(resim, { x, y, w, h, donus }, enCok) {
  const en = resim.naturalWidth || resim.width, boy = resim.naturalHeight || resim.height;
  const [den, dboy] = donus % 180 ? [boy, en] : [en, boy];
  const olcek = Math.min(1, enCok / Math.max(w * den, h * dboy));
  const t = document.createElement('canvas');
  t.width = Math.max(1, Math.round(w * den * olcek));
  t.height = Math.max(1, Math.round(h * dboy * olcek));
  const c = t.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, t.width, t.height);
  c.imageSmoothingQuality = 'high';
  c.scale(olcek, olcek);
  c.translate(den / 2 - x * den, dboy / 2 - y * dboy);
  c.rotate(donus * Math.PI / 180);
  c.drawImage(resim, -en / 2, -boy / 2, en, boy);
  return t;
}

export async function tuvaldenBlob(tuval, kalite) {
  const blob = await new Promise(tamam => tuval.toBlob(tamam, 'image/jpeg', kalite));
  if (!blob) throw new Error('Görsel kodlanamadı');
  return blob;
}

export const tuvaliBirak = t => { t.width = t.height = 0; };

export async function boyutlar(blob, istenen, kirp = TAM) {
  const resim = await resimAc(blob);
  const cikan = [];
  let kaynak = resim, k = kirp, onceki;
  for (const [enCok, kalite] of istenen) {
    const t = tuvaleCiz(kaynak, k, enCok);
    if (onceki) tuvaliBirak(onceki);
    cikan.push(await tuvaldenBlob(t, kalite));
    kaynak = onceki = t;
    k = TAM;
  }
  tuvaliBirak(onceki);
  return cikan;
}

export async function kayitlik(blob, kirp) {
  const [foto, kucuk] = await boyutlar(blob, [[EN_COK, .88], [KUCUK, .8]], kirp);
  return { foto, kucuk };
}
export async function onizlemelik(blob) {
  const [onizleme, mini] = await boyutlar(blob, [[1600, .85], [160, .7]]);
  return { onizleme, mini };
}
export const yazdirmalik = async blob => (await boyutlar(blob, [[1200, .85]]))[0];
