const EN_COK = 5;

// Kutunun içindeki öğeyi iki parmakla yakınlaştırır ve gezdirir.
export function yakinlas(kutu, icerik, { en, boy, sigdir = 'en', pay = 0, altBosluk = () => 0, degisti, yana }) {
  let W = 0, H = 0, taban = 1, o = 1, x = 0, y = 0;
  const parmaklar = new Map();
  let bas = null, sonDokunma = null;

  const sinirla = (v, icerikBoyu, alan, ortala) =>
    icerikBoyu <= alan - 2 * pay ? (ortala ? (alan - icerikBoyu) / 2 : pay) : Math.min(pay, Math.max(alan - pay - icerikBoyu, v));

  function uygula() {
    x = sinirla(x, en * taban * o, W, true);
    y = sinirla(y, boy * taban * o, H - altBosluk(), sigdir === 'icine');
    icerik.style.transform = `translate(${x}px, ${y}px) scale(${o})`;
    degisti?.({ x, y, en: en * taban * o, boy: boy * taban * o });
  }

  function olc() {
    W = kutu.clientWidth;
    H = kutu.clientHeight;
    if (!W || !H) return;
    taban = (W - 2 * pay) / en;
    if (sigdir === 'icine') taban = Math.min(taban, (H - 2 * pay) / boy);
    icerik.style.width = `${en * taban}px`;
    icerik.style.height = `${boy * taban}px`;
    uygula();
  }

  function buyut(yeni, px, py) {
    yeni = Math.min(EN_COK, Math.max(1, yeni));
    x = px - (px - x) * yeni / o;
    y = py - (py - y) * yeni / o;
    o = yeni;
    uygula();
  }

  const yer = e => {
    const k = kutu.getBoundingClientRect();
    return { x: e.clientX - k.left, y: e.clientY - k.top };
  };
  const ikili = () => {
    const [a, b] = [...parmaklar.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };

  function bitir(e) {
    if (!parmaklar.delete(e.pointerId)) return;
    if (parmaklar.size || !bas) return;
    const p = yer(e), dx = p.x - bas.x, dy = p.y - bas.y;
    if (!bas.coklu && Math.hypot(dx, dy) < 10) {
      if (sonDokunma && e.timeStamp - sonDokunma.t < 350 && Math.hypot(p.x - sonDokunma.x, p.y - sonDokunma.y) < 30) {
        buyut(o > 1.01 ? 1 : 2.5, p.x, p.y);
        sonDokunma = null;
      } else sonDokunma = { ...p, t: e.timeStamp };
    } else if (!bas.coklu && o < 1.01 && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) yana?.(dx < 0 ? 1 : -1);
    bas = null;
  }

  // Aynı kutuya sıradaki soru gelince eski dinleyiciler ve fotoğraf bellekte kalmaz.
  const dinleme = new AbortController(), { signal } = dinleme;
  kutu.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    kutu.setPointerCapture(e.pointerId);
    parmaklar.set(e.pointerId, yer(e));
    if (parmaklar.size === 1) bas = { ...yer(e), coklu: false };
    else if (bas) bas.coklu = true;
  }, { signal });
  kutu.addEventListener('pointermove', e => {
    const eski = parmaklar.get(e.pointerId);
    if (!eski) return;
    const yeni = yer(e);
    if (parmaklar.size === 1) {
      parmaklar.set(e.pointerId, yeni);
      x += yeni.x - eski.x;
      y += yeni.y - eski.y;
      uygula();
    } else if (parmaklar.size === 2) {
      const once = ikili();
      parmaklar.set(e.pointerId, yeni);
      const simdi = ikili();
      x += simdi.x - once.x;
      y += simdi.y - once.y;
      buyut(o * simdi.d / once.d, simdi.x, simdi.y);
    }
  }, { signal });
  kutu.addEventListener('pointerup', bitir, { signal });
  kutu.addEventListener('pointercancel', e => { parmaklar.delete(e.pointerId); bas = null; }, { signal });
  kutu.addEventListener('wheel', e => {
    e.preventDefault();
    const p = yer(e);
    if (e.ctrlKey) return buyut(o * Math.exp(-e.deltaY / 100), p.x, p.y);
    x -= e.deltaX;
    y -= e.deltaY;
    uygula();
  }, { passive: false, signal });
  kutu.addEventListener('keydown', e => {
    if (e.target !== kutu || e.metaKey || e.ctrlKey) return;
    if (e.key === '+' || e.key === '=') buyut(o * 1.5, W / 2, H / 2);
    else if (e.key === '-') buyut(o / 1.5, W / 2, H / 2);
    else if (e.key === 'ArrowDown') { y -= 60; uygula(); }
    else if (e.key === 'ArrowUp') { y += 60; uygula(); }
    else return;
    e.preventDefault();
  }, { signal });
  kutu.tabIndex = 0;
  kutu.replaceChildren(icerik);
  kutu.classList.add('yakinlasan');

  const gozcu = new ResizeObserver(olc);
  gozcu.observe(kutu);
  olc();
  return { uygula, kapat() { gozcu.disconnect(); dinleme.abort(); } };
}
