export const RENKLER = {
  siyah: ['Siyah', '#14171A', '#F2F4F5'], mavi: ['Mavi', '#1F5FD0', '#7FA9F5'],
  kirmizi: ['Kırmızı', '#C8282F', '#FF807A'], yesil: ['Yeşil', '#15803D', '#4FCB8D'],
};
export const FOSFORLAR = {
  'f-sari': ['Sarı', '#FFD426', '#FFD426'], 'f-yesil': ['Yeşil', '#4FD675', '#4FD675'],
  'f-pembe': ['Pembe', '#FF6FAE', '#FF6FAE'], 'f-turuncu': ['Turuncu', '#FF9838', '#FF9838'],
};
export const KALINLIK = { kalem: [1, 8], kursun: [1, 8], fosfor: [8, 40] };
export const FOSFOR_SAYDAM = .4;

export const renkKodu = (r, koyu) => (RENKLER[r] ?? FOSFORLAR[r])?.[koyu ? 2 : 1] ?? r;

const nokta = (c, i) => [c.n[3 * i], c.n[3 * i + 1], c.n[3 * i + 2]];
const adet = c => c.n.length / 3;

function kalinlik(c, basinc) {
  if (c.a === 'fosfor') return c.k;
  return c.a === 'kursun' ? c.k * (.35 + 1.1 * basinc) : c.k * (.6 + .8 * basinc);
}

export function kalemHazirla(ctx, c, koyu) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = renkKodu(c.r, koyu);
}

// Çizginin yalnızca [bas, son) aralığındaki parçalarını çizer.
export function parcalariCiz(ctx, c, bas, son) {
  for (let i = Math.max(1, bas); i < son; i++) {
    const [x0, y0, p0] = nokta(c, i - 1), [x1, y1] = nokta(c, i);
    const [xo, yo] = i > 1 ? nokta(c, i - 2) : [x0, y0];
    ctx.beginPath();
    ctx.lineWidth = kalinlik(c, p0);
    ctx.moveTo((xo + x0) / 2, (yo + y0) / 2);
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    ctx.stroke();
  }
}

export function cizgiCiz(ctx, c, koyu) {
  const n = adet(c);
  const [x, y, p] = nokta(c, 0);
  const [sx, sy, sp] = nokta(c, n - 1);
  kalemHazirla(ctx, c, koyu);
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(x, y, kalinlik(c, p) / 2, 0, 7);
    ctx.fill();
  } else if (c.a === 'fosfor') {
    ctx.beginPath();
    ctx.lineWidth = c.k;
    ctx.moveTo(x, y);
    for (let i = 1; i < n; i++) {
      const [a, b] = nokta(c, i - 1), [d, e] = nokta(c, i);
      ctx.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2);
    }
    ctx.lineTo(sx, sy);
    ctx.stroke();
  } else {
    parcalariCiz(ctx, c, 1, n);
    const [ox, oy] = nokta(c, n - 2);
    ctx.beginPath();
    ctx.lineWidth = kalinlik(c, sp);
    ctx.moveTo((ox + sx) / 2, (oy + sy) / 2);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
}

const kutular = new WeakMap();
export function kutu(c) {
  let k = kutular.get(c);
  if (k) return k;
  k = { sol: Infinity, ust: Infinity, sag: -Infinity, alt: -Infinity };
  for (let i = 0; i < c.n.length; i += 3) {
    k.sol = Math.min(k.sol, c.n[i]); k.sag = Math.max(k.sag, c.n[i]);
    k.ust = Math.min(k.ust, c.n[i + 1]); k.alt = Math.max(k.alt, c.n[i + 1]);
  }
  const p = c.k + 2;
  k = { sol: k.sol - p, ust: k.ust - p, sag: k.sag + p, alt: k.alt + p };
  kutular.set(c, k);
  return k;
}

export function birlesikKutu(cizgiler) {
  return cizgiler.map(kutu).reduce((a, b) => ({
    sol: Math.min(a.sol, b.sol), ust: Math.min(a.ust, b.ust), sag: Math.max(a.sag, b.sag), alt: Math.max(a.alt, b.alt),
  }), { sol: Infinity, ust: Infinity, sag: -Infinity, alt: -Infinity });
}

export function hepsiniCiz(ctx, cizgiler, koyu, gorunur = () => true) {
  ctx.globalAlpha = FOSFOR_SAYDAM;
  for (const c of cizgiler) if (c.a === 'fosfor' && gorunur(c)) cizgiCiz(ctx, c, koyu);
  ctx.globalAlpha = 1;
  for (const c of cizgiler) if (c.a !== 'fosfor' && gorunur(c)) cizgiCiz(ctx, c, koyu);
}

function noktaDogruya(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
const yon = (ax, ay, bx, by, cx, cy) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
function parcaMesafesi(a, b, c, d) {
  if (yon(...a, ...b, ...c) * yon(...a, ...b, ...d) < 0 && yon(...c, ...d, ...a) * yon(...c, ...d, ...b) < 0) return 0;
  return Math.min(noktaDogruya(...a, ...c, ...d), noktaDogruya(...b, ...c, ...d), noktaDogruya(...c, ...a, ...b), noktaDogruya(...d, ...a, ...b));
}

export function degiyor(c, a, b, yaricap) {
  const k = kutu(c), r = yaricap + c.k / 2;
  if (Math.max(a[0], b[0]) + r < k.sol || Math.min(a[0], b[0]) - r > k.sag ||
      Math.max(a[1], b[1]) + r < k.ust || Math.min(a[1], b[1]) - r > k.alt) return false;
  for (let i = 0; i < adet(c); i++) {
    const [x, y] = nokta(c, Math.max(0, i - 1)), [z, w] = nokta(c, i);
    if (parcaMesafesi([x, y], [z, w], a, b) < r) return true;
  }
  return false;
}

export function parcala(c, a, b, yaricap) {
  const r = yaricap + c.k / 2, parcalar = [];
  let acik = null;
  const ekle = (x, y, p) => {
    if (noktaDogruya(x, y, ...a, ...b) < r) { acik = null; return; }
    if (!acik) parcalar.push(acik = { ...c, n: [] });
    acik.n.push(x, y, p);
  };
  ekle(...nokta(c, 0));
  for (let i = 1; i < adet(c); i++) {
    const [x, y, p] = nokta(c, i - 1), [z, w, q] = nokta(c, i);
    const say = Math.max(1, Math.ceil(Math.hypot(z - x, w - y) / 3));
    for (let j = 1; j <= say; j++) ekle(x + (z - x) * j / say, y + (w - y) * j / say, p + (q - p) * j / say);
  }
  return parcalar;
}

export function kementle(cizgiler, halka) {
  const icinde = (x, y) => {
    let ic = false;
    for (let i = 0, j = halka.length - 1; i < halka.length; j = i++) {
      const [ax, ay] = halka[i], [bx, by] = halka[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ic = !ic;
    }
    return ic;
  };
  return cizgiler.filter(c => {
    let say = 0;
    for (let i = 0; i < adet(c); i++) if (icinde(c.n[3 * i], c.n[3 * i + 1])) say++;
    return say * 2 >= adet(c);
  });
}

export const tasi = (c, dx, dy) => ({ ...c, n: c.n.map((v, i) => i % 3 === 0 ? v + dx : i % 3 === 1 ? v + dy : v) });

const yuvarla = v => Math.round(v * 100) / 100;
export const cizimBlobu = (cizgiler, en) => new Blob(
  [JSON.stringify({ v: 1, en: Math.round(en), cizgiler: cizgiler.map(c => ({ ...c, n: c.n.map(yuvarla) })) })],
  { type: 'application/json' });

export async function cizimOku(blob) {
  if (!blob) return null;
  const cizim = JSON.parse(await blob.text());
  if (!cizimGecerli(cizim)) throw new Error('Çizim okunamadı');
  return cizim;
}

export function cizimGecerli(z) {
  return !!z && z.v === 1 && z.en > 0 && z.en < 1e4 && Array.isArray(z.cizgiler) && z.cizgiler.length <= 50000 && z.cizgiler.every(c =>
    c && Object.hasOwn(KALINLIK, c.a) && c.k > 0 && c.k <= 60 && typeof c.r === 'string' &&
    (Object.hasOwn(RENKLER, c.r) || Object.hasOwn(FOSFORLAR, c.r) || /^#[0-9a-f]{6}$/i.test(c.r)) &&
    Array.isArray(c.n) && c.n.length > 0 && c.n.length % 3 === 0 && c.n.every(v => Number.isFinite(v) && Math.abs(v) < 1e6));
}

export function cizimResmi({ en, cizgiler }, enCok, koyu) {
  const k = birlesikKutu(cizgiler);
  const sol = Math.min(0, k.sol), ust = Math.max(0, k.ust - 16);
  const w = Math.max(en, k.sag) - sol, h = Math.max(120, k.alt + 16 - ust);
  const olcek = Math.min(enCok / w, 4000 / h);
  const t = document.createElement('canvas');
  t.width = Math.round(w * olcek);
  t.height = Math.round(h * olcek);
  const ctx = t.getContext('2d');
  ctx.scale(olcek, olcek);
  ctx.translate(-sol, -ust);
  hepsiniCiz(ctx, cizgiler, koyu);
  return t;
}
