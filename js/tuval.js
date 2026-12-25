import { el, simgeDugme } from './dom.js';
import {
  FOSFOR_SAYDAM, birlesikKutu, cizgiCiz, degiyor, hepsiniCiz, kalemHazirla, kementle, kutu, parcala, parcalariCiz, tasi,
} from './cizim.js';

const UST_PAY = 76;
const SILGI = { cizgi: 9, parca: 12 };
const CETVEL = 36;
const AVUC_MS = 300;
const GECMIS = 100;

export const koyuTema = matchMedia('(prefers-color-scheme: dark)');

export function tuvalKur(kap, { ayar, parmakCizer, degisti, kalemde }) {
  const taban = el('canvas'), canli = el('canvas');
  const cubuk = el('div', { sinif: 'kaydirma-izi' });
  const cetvel = el('div', { sinif: 'cetvel', hidden: true }, el('button', { type: 'button', 'aria-label': 'Cetveli 15 derece döndür' }));
  const sil = simgeDugme('kapat', 'Seçileni sil', () => secimiSil(), 'secim-sil');
  sil.hidden = true;
  kap.append(taban, canli, cubuk, cetvel, sil);
  const b = taban.getContext('2d'), c = canli.getContext('2d');

  let W = 0, H = 0, dpr = 1, boy = 0, kx = 0, ky = -UST_PAY;
  let cizgiler = [], gecmis = [], ileri = [], secim = [];
  let aktif = null, kalemGoruldu = false, kalemBitti = -1e9, kayma = 0;
  const parmaklar = new Map(), cetvelParmak = new Map();
  const cet = { x: 0, y: 0, aci: 0 };
  const koyu = () => koyuTema.matches;

  function tazele(y0 = ky, y1 = ky + H) {
    y0 = Math.floor(Math.max(ky, y0));
    y1 = Math.ceil(Math.min(ky + H, y1));
    if (y1 <= y0) return;
    b.save();
    b.scale(dpr, dpr);
    b.beginPath();
    b.rect(0, y0 - ky, W, y1 - y0);
    b.clip();
    b.clearRect(0, y0 - ky, W, y1 - y0);
    b.translate(-kx, -ky);
    hepsiniCiz(b, cizgiler, koyu(), z => {
      const k = kutu(z);
      return k.alt >= y0 && k.ust <= y1 && k.sag >= kx && k.sol <= kx + W && !(aktif?.is === 'tasi' && secim.includes(z));
    });
    b.restore();
  }

  function canliyiSil() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canli.width, canli.height);
    canli.style.opacity = canli.style.transform = '';
  }
  const canliyiHazirla = () => { canliyiSil(); c.setTransform(dpr, 0, 0, dpr, -kx * dpr, -ky * dpr); };

  function boyutla() {
    const yeniW = kap.clientWidth, yeniH = kap.clientHeight, yeniDpr = Math.min(3, devicePixelRatio || 1);
    if (!yeniW || !yeniH || (yeniW === W && yeniH === H && yeniDpr === dpr)) return;
    [W, H, dpr] = [yeniW, yeniH, yeniDpr];
    for (const t of [taban, canli]) {
      t.width = Math.round(W * dpr);
      t.height = Math.round(H * dpr);
    }
    if (!cet.x) { cet.x = W / 2; cet.y = H / 2; }
    boy = Math.max(boy, 2 * H);
    sinirla();
    cetveliYerlestir();
    tazele();
    secimiGoster();
  }

  function sinirla() {
    const enGenis = cizgiler.length ? birlesikKutu(cizgiler).sag + 8 : 0;
    kx = Math.max(0, Math.min(kx, enGenis - W));
    ky = Math.round(Math.max(-UST_PAY, Math.min(ky, boy - H)) * dpr) / dpr;
    kap.style.backgroundPosition = `${-kx}px ${-ky}px`;
    cubuk.style.height = `${H * H / (boy + UST_PAY)}px`;
    cubuk.style.transform = `translateY(${(ky + UST_PAY) * H / (boy + UST_PAY)}px)`;
  }

  function kaydir(dx, dy) {
    const eskiX = kx, eskiY = ky;
    kx += dx;
    ky += dy;
    sinirla();
    const fark = Math.round((ky - eskiY) * dpr);
    if (kx === eskiX && !fark) return false;
    if (kx === eskiX && Math.abs(fark) < taban.height) {
      b.globalCompositeOperation = 'copy';
      b.drawImage(taban, 0, -fark);
      b.globalCompositeOperation = 'source-over';
      if (fark > 0) tazele(eskiY + H - 1, ky + H);
      else tazele(ky, eskiY + 1);
    } else tazele();
    secimiGoster();
    return true;
  }

  function savrul(hiz) {
    cancelAnimationFrame(kayma);
    let son = performance.now();
    const adim = an => {
      const dt = Math.min(32, an - son);
      son = an;
      hiz *= Math.exp(-dt / 325);
      if (Math.abs(hiz) > .03 && kaydir(0, -hiz * dt)) kayma = requestAnimationFrame(adim);
    };
    if (Math.abs(hiz) > .2) kayma = requestAnimationFrame(adim);
  }

  function uygula(yeni, onceki = cizgiler) {
    gecmis.push(onceki);
    if (gecmis.length > GECMIS) gecmis.shift();
    ileri = [];
    cizgiler = yeni;
    uzat();
    degisti();
  }
  function uzat() {
    const alt = cizgiler.length ? birlesikKutu(cizgiler).alt : 0;
    boy = Math.max(boy, 2 * H);
    while (alt > boy - 200) boy += H || 800;
    sinirla();
  }
  function adimla(kaynak, hedef) {
    if (!kaynak.length || aktif) return;
    hedef.push(cizgiler);
    cizgiler = kaynak.pop();
    secimiBirak();
    uzat();
    tazele();
    degisti();
  }

  function secimiGoster() {
    sil.hidden = !secim.length || aktif?.is === 'tasi';
    if (!secim.length) return;
    canliyiHazirla();
    const k = birlesikKutu(secim);
    if (aktif?.is === 'tasi') hepsiniCiz(c, secim, koyu());
    c.setLineDash([6, 5]);
    c.lineWidth = 1.5;
    c.strokeStyle = koyu() ? '#A7AFB6' : '#535A61';
    c.strokeRect(k.sol, k.ust, k.sag - k.sol, k.alt - k.ust);
    c.setLineDash([]);
    sil.style.left = `${Math.max(4, Math.min(W - 48, k.sag - kx - 18))}px`;
    sil.style.top = `${Math.max(4, Math.min(H - 48, k.ust - ky - 26))}px`;
  }
  function secimiBirak() {
    if (!secim.length) return;
    secim = [];
    sil.hidden = true;
    canliyiSil();
  }
  function secimiSil() {
    if (!secim.length) return false;
    const giden = secim;
    secimiBirak();
    uygula(cizgiler.filter(z => !giden.includes(z)));
    tazele();
    return true;
  }

  function cetveliYerlestir() {
    cetvel.style.transform = `translate(${cet.x}px, ${cet.y}px) translate(-50%, -50%) rotate(${cet.aci}rad)`;
    const derece = Math.round(cet.aci * 180 / Math.PI);
    cetvel.firstChild.textContent = `${((derece % 180) + 180) % 180}°`;
  }
  const cetvelde = (x, y) => {
    const dx = x - cet.x, dy = y - cet.y, cs = Math.cos(cet.aci), sn = Math.sin(cet.aci);
    return [dx * cs + dy * sn, dy * cs - dx * sn];
  };
  function oturt(x, y) {
    if (!aktif.kenar) return [x, y];
    const [u] = cetvelde(x, y), cs = Math.cos(cet.aci), sn = Math.sin(cet.aci);
    return [cet.x + u * cs - aktif.kenar * sn, cet.y + u * sn + aktif.kenar * cs];
  }

  const yer = e => {
    const k = aktif?.kap ?? kap.getBoundingClientRect();
    return [e.clientX - k.left, e.clientY - k.top];
  };

  function basla(e) {
    const arac = ayar().arac;
    aktif = { id: e.pointerId, tur: e.pointerType, kap: kap.getBoundingClientRect(), once: cizgiler };
    const [x, y] = yer(e), px = x + kx, py = y + ky;
    const k = secim.length && birlesikKutu(secim);
    if (arac === 'kement' && k && px > k.sol && px < k.sag && py > k.ust && py < k.alt) {
      Object.assign(aktif, { is: 'tasi', x, y, dx: 0, dy: 0 });
      tazele(k.ust, k.alt);
      secimiGoster();
      return;
    }
    secimiBirak();
    if (arac === 'kement') { aktif.is = 'kement'; aktif.halka = [[px, py]]; canliyiHazirla(); return; }
    if (arac === 'silgi') { aktif.is = 'sil'; aktif.son = [px, py]; silgiYurut(px, py); return; }
    aktif.is = 'ciz';
    aktif.cizgi = { a: arac, ...ayar()[arac], n: [] };
    if (!cetvel.hidden) {
      const [, v] = cetvelde(x, y);
      if (Math.abs(v) < CETVEL + 22) aktif.kenar = Math.sign(v || 1) * (CETVEL + aktif.cizgi.k / 2);
    }
    canliyiHazirla();
    if (arac === 'fosfor') canli.style.opacity = FOSFOR_SAYDAM;
    kalemHazirla(c, aktif.cizgi, koyu());
    noktaEkle(e);
  }

  function noktaEkle(e) {
    const { cizgi } = aktif, n = cizgi.n;
    const [vx, vy] = oturt(...yer(e));
    const x = vx + kx, y = vy + ky, i = n.length;
    if (i && Math.hypot(x - n[i - 3], y - n[i - 2]) < .8) return;
    const ham = aktif.tur === 'pen' ? e.pressure : .5;
    n.push(x, y, i ? n[i - 1] * .6 + ham * .4 : ham);
  }

  function silgiYurut(x, y) {
    const a = aktif.son, z = [x, y], mod = ayar().silgi, r = SILGI[mod];
    aktif.son = z;
    const giden = cizgiler.filter(q => degiyor(q, a, z, r));
    if (giden.length) {
      cizgiler = cizgiler.flatMap(q => !giden.includes(q) ? [q] : mod === 'parca' ? parcala(q, a, z, r) : []);
      const k = birlesikKutu(giden);
      tazele(k.ust, k.alt);
    }
    canliyiHazirla();
    c.lineWidth = 1.5;
    c.strokeStyle = koyu() ? '#A7AFB6' : '#535A61';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.stroke();
  }

  function surdur(e) {
    const olaylar = e.getCoalescedEvents?.() ?? [];
    if (!olaylar.length) olaylar.push(e);
    if (aktif.is === 'ciz') {
      const once = aktif.cizgi.n.length / 3;
      for (const o of olaylar) noktaEkle(o);
      parcalariCiz(c, aktif.cizgi, once, aktif.cizgi.n.length / 3);
      return;
    }
    if (aktif.is === 'sil') { for (const o of olaylar) { const [x, y] = yer(o); silgiYurut(x + kx, y + ky); } return; }
    const [x, y] = yer(e);
    if (aktif.is === 'tasi') {
      aktif.dx = x - aktif.x;
      aktif.dy = y - aktif.y;
      canli.style.transform = `translate(${aktif.dx}px, ${aktif.dy}px)`;
      return;
    }
    const son = aktif.halka.at(-1);
    aktif.halka.push([x + kx, y + ky]);
    c.setLineDash([6, 5]);
    c.lineWidth = 1.5;
    c.strokeStyle = koyu() ? '#A7AFB6' : '#535A61';
    c.beginPath();
    c.moveTo(...son);
    c.lineTo(x + kx, y + ky);
    c.stroke();
    c.setLineDash([]);
  }

  function bitir(vazgec) {
    const { is, once, cizgi, halka, dx, dy } = aktif;
    aktif = null;
    if (is === 'ciz') {
      canliyiSil();
      if (vazgec || !cizgi.n.length) return;
      uygula([...cizgiler, cizgi]);
      const k = kutu(cizgi);
      if (cizgi.a === 'fosfor') return tazele(k.ust, k.alt);
      b.save();
      b.setTransform(dpr, 0, 0, dpr, -kx * dpr, -ky * dpr);
      cizgiCiz(b, cizgi, koyu());
      b.restore();
    } else if (is === 'sil') {
      canliyiSil();
      if (cizgiler === once) return;
      if (vazgec) { cizgiler = once; tazele(); } else uygula(cizgiler, once);
    } else if (is === 'kement') {
      canliyiSil();
      if (!vazgec) secim = kementle(cizgiler, halka);
      secimiGoster();
    } else {
      const eski = secim;
      if (!vazgec && (dx || dy)) {
        secim = eski.map(z => tasi(z, dx, dy));
        uygula(cizgiler.map(z => eski.includes(z) ? secim[eski.indexOf(z)] : z));
      }
      tazele();
      secimiGoster();
    }
  }

  function cetvelTut(e) {
    const once = [...cetvelParmak.values()];
    cetvelParmak.set(e.pointerId, yer(e));
    const simdi = [...cetvelParmak.values()];
    if (once.length !== simdi.length) return;
    const orta = p => [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
    const [ax, ay] = orta(once), [zx, zy] = orta(simdi);
    cet.x = Math.max(0, Math.min(W, cet.x + zx - ax));
    cet.y = Math.max(0, Math.min(H, cet.y + zy - ay));
    if (simdi.length === 2) {
      const aci = p => Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
      cet.aci += aci(simdi) - aci(once);
    }
    cetveliYerlestir();
  }

  function bas(e) {
    if (e.button > 0 || e.target.closest('button')) return;
    cancelAnimationFrame(kayma);
    const kalem = e.pointerType === 'pen';
    const parmak = e.pointerType === 'touch';
    if (kalem) {
      kalemGoruldu = true;
      if (aktif) bitir(true);
      parmaklar.clear();
      cetvelParmak.clear();
      kalemde(true);
    } else if (aktif?.tur === 'pen' || (parmak && performance.now() - kalemBitti < AVUC_MS)) return;
    kap.setPointerCapture(e.pointerId);
    if (!kalem && cetvel.contains(e.target)) return cetvelTut(e);
    if (!parmak || (parmakCizer() && !kalemGoruldu && !parmaklar.size && !aktif)) return basla(e);
    if (aktif) {
      parmaklar.set(aktif.id, yer(e));
      bitir(true);
    }
    parmaklar.set(e.pointerId, yer(e));
    if (parmaklar.size === 1) aktifKaydirma = { yol: 0, hiz: 0, an: e.timeStamp };
    else aktifKaydirma.yol = 9;
  }
  let aktifKaydirma = { yol: 0, hiz: 0, an: 0 };

  function yuru(e) {
    if (aktif?.id === e.pointerId) return surdur(e);
    if (cetvelParmak.has(e.pointerId)) return cetvelTut(e);
    const eski = parmaklar.get(e.pointerId);
    if (!eski) return;
    const yeni = yer(e), dx = yeni[0] - eski[0], dy = yeni[1] - eski[1], s = aktifKaydirma;
    s.yol += Math.hypot(dx, dy);
    parmaklar.set(e.pointerId, yeni);
    if (s.yol < 8) return;
    s.hiz = s.hiz * .5 + .5 * dy / Math.max(1, e.timeStamp - s.an);
    s.an = e.timeStamp;
    kaydir(-dx / parmaklar.size, -dy / parmaklar.size);
  }

  function kalk(e) {
    cetvelParmak.delete(e.pointerId);
    const kalem = e.pointerType === 'pen';
    if (kalem) { kalemBitti = performance.now(); kalemde(false); }
    if (aktif?.id === e.pointerId) return bitir(e.type === 'pointercancel' && !kalem);
    if (parmaklar.delete(e.pointerId) && !parmaklar.size && e.type === 'pointerup' && e.timeStamp - aktifKaydirma.an < 60) savrul(aktifKaydirma.hiz);
  }

  const engelle = e => { if (!e.target.closest('button')) e.preventDefault(); };
  kap.addEventListener('pointerdown', bas);
  kap.addEventListener('pointermove', yuru);
  kap.addEventListener('pointerup', kalk);
  kap.addEventListener('pointercancel', kalk);
  for (const t of ['touchstart', 'touchmove', 'contextmenu', 'selectstart', 'dragstart']) kap.addEventListener(t, engelle, { passive: false });
  kap.addEventListener('wheel', e => { e.preventDefault(); kaydir(e.deltaX, e.deltaY); }, { passive: false });
  cetvel.firstChild.addEventListener('click', () => { cet.aci += Math.PI / 12; cetveliYerlestir(); });
  const temaDegisti = () => { tazele(); secimiGoster(); };
  koyuTema.addEventListener('change', temaDegisti);
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);
  boyutla();

  return {
    yukle(yeni) {
      if (aktif) bitir(true);
      secimiBirak();
      [cizgiler, gecmis, ileri, boy, kx, ky] = [yeni, [], [], 0, 0, -UST_PAY];
      uzat();
      tazele();
    },
    cizgiler: () => cizgiler,
    en: () => W,
    geri: () => adimla(gecmis, ileri),
    yinele: () => adimla(ileri, gecmis),
    geriVar: () => gecmis.length > 0,
    yineleVar: () => ileri.length > 0,
    temizle() { if (cizgiler.length) { secimiBirak(); uygula([]); tazele(); } },
    secimiSil,
    secimiBirak,
    parmagaIzinVer() { kalemGoruldu = false; },
    cetvelAc(acik) { cetvel.hidden = !acik; cetveliYerlestir(); },
    kapat() {
      cancelAnimationFrame(kayma);
      gozcu.disconnect();
      koyuTema.removeEventListener('change', temaDegisti);
      for (const t of [taban, canli]) t.width = t.height = 0;
    },
  };
}
