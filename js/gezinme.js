let cikis = null;
let sonAdres = location.hash;
let gosterici = () => {};

export const liste = { ids: [] };

export const adres = (...parca) => `#/${parca.map(encodeURIComponent).join('/')}`;
export const git = (...parca) => { location.hash = adres(...parca); };
export const yerineGit = (...parca) => { cikis = null; location.replace(adres(...parca)); };
export const cikisiKoru = islev => { cikis = islev; };

export function gezinmeyiBaslat(goster) {
  gosterici = goster;
  addEventListener('hashchange', async () => {
    if (location.hash === sonAdres) return;
    if (cikis) {
      const hedef = location.hash;
      history.replaceState(null, '', sonAdres);
      if (!await cikis()) return;
      cikis = null;
      history.replaceState(null, '', hedef);
    }
    yenile();
  });
  yenile();
}

export function yenile() {
  sonAdres = location.hash;
  gosterici(location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent));
}
