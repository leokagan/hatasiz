import { bildir, dugme, el, hataNedeni, sayfa, sor } from '../dom.js';
import { ayar, ayarla } from '../ayar.js';
import { git, yenile } from '../gezinme.js';
import { istanbulGunu } from '../kurallar.js';
import { icsUret } from '../hatirlatma.js';
import { YedekHatasi, yedekOku, yedekOlustur } from '../yedek.js';
import { topluEkle } from '../veri.js';

const boyMetni = n => n < 1e6 ? '1 MB\'tan az' : `yaklaşık ${Math.round(n / 1e6)} MB`;

export const yedekGerek = sorular => sorular.filter(s => s.eklenme > ayar.sonYedek).length >= 20;
export const evdeDegil = () => navigator.maxTouchPoints > 0 && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone;

export function evAnlat() {
  ayarla('evAnlatildi', true);
  sayfa('Ana ekrana ekle', [
    el('ol', {}, el('li', {}, 'Safari\'de Paylaş düğmesine dokun.'), el('li', {}, '"Ana Ekrana Ekle"yi seç, sonra "Ekle"ye dokun.'), el('li', {}, 'Hatasız\'ı artık ana ekrandaki simgesinden aç.')),
    el('p', {}, 'Ana ekrana eklenmeyen sitenin verisini Safari uzun süre açılmayınca silebilir.'),
    el('p', {}, 'Ana ekrandaki uygulama boş açılır. Burada soru eklediysen önce "Yedek al", sonra orada "Yedekten geri yükle".'),
  ]);
}

function indir(blob, ad) {
  const url = URL.createObjectURL(blob);
  el('a', { href: url, download: ad }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function dosyaVer(blob, ad) {
  const dosya = new File([blob], ad, { type: blob.type });
  if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  indir(blob, ad);
  return true;
}

function yedekAl() {
  const not = el('p', { role: 'status' }, 'Yedek hazırlanıyor.');
  const sira = el('div', { sinif: 'sira sagda' });
  const s = sayfa('Yedek al', [not, el('p', { sinif: 'ikincil' }, 'Yedek yalnızca seçtiğin yerdedir. Şifreli değildir.'), sira]);
  const goster = (metin, ad, is) => { not.textContent = metin; sira.replaceChildren(dugme(ad, is, { sinif: 'sari' })); };
  async function hazirla() {
    try {
      const { blob, adet } = await yedekOlustur();
      goster(`${adet} soru, fotoğrafların, çizimlerin ve ses kayıtların tek dosyada, ${boyMetni(blob.size)}.`, 'Yedek dosyasını kaydet', async () => {
        if (!await dosyaVer(blob, `Hatasiz yedek ${istanbulGunu(new Date())}.hatasiz`)) return;
        ayarla('sonYedek', Date.now());
        goster('Yedeğin Dosyalar uygulamasında mı, bir bak. Orada yoksa yeniden kaydet.', 'Kapat', () => { s.close(); yenile(); });
      });
    } catch (e) {
      goster(`Yedek alınamadı. ${hataNedeni(e)}`, 'Yeniden dene', hazirla);
    }
  }
  hazirla();
}

function yedekSec() {
  const g = el('input', { type: 'file', hidden: true, id: 'yedek-dosyasi', onchange: () => { if (g.files[0]) geriYukle(g.files[0]); g.remove(); }, oncancel: () => g.remove() });
  document.body.append(g);
  g.click();
}

async function geriYukle(dosya) {
  const vazgec = new AbortController(), { signal } = vazgec;
  const not = el('p', { role: 'status' }, 'Yedek okunuyor.');
  const sira = el('div', { sinif: 'sira sagda' }, dugme('Vazgeç', () => s.close(), { sinif: 'duz' }));
  const s = sayfa('Yedekten geri yükle', [not, sira], { kapaninca: () => vazgec.abort() });
  let yedek;
  try {
    yedek = await yedekOku(dosya, (n, t) => { if (n % 20 === 0) not.textContent = `Yedek okunuyor, ${n} / ${t}`; }, signal);
  } catch (e) {
    if (signal.aborted) return;
    s.close();
    if (e instanceof YedekHatasi && e.message === 'yeni') sor('Bu yedek daha yeni bir sürümle alınmış. İnternete bağlanıp uygulamayı kapatıp yeniden aç.');
    else if (await sor('Bu dosya bir Hatasız yedeği değil ya da bozuk. Hiçbir şey değişmedi.', ['Başka dosya seç', 'Kapat']) === 0) yedekSec();
    return;
  }
  if (signal.aborted) return;
  const eski = yedek.sorular.length - yedek.yeni;
  if (!yedek.yeni) {
    not.textContent = 'Yedekteki bütün sorular zaten burada.';
    sira.replaceChildren(dugme('Kapat', () => s.close(), { sinif: 'sari' }));
    return;
  }
  not.textContent = `Yedekte ${yedek.sorular.length} soru var: ${eski ? `${eski} tanesi zaten burada, ` : ''}${yedek.yeni} tanesi eklenecek. Buradaki sorular silinmez.`;
  const ekle = dugme(`${yedek.yeni} soruyu ekle`, async () => {
    ekle.disabled = true;
    try {
      const n = await topluEkle(yedek, signal);
      s.close();
      bildir(`${n} soru eklendi`);
      yenile();
    } catch (e) {
      if (signal.aborted) return;
      not.textContent = `Geri yüklenemedi, hiçbir şey değişmedi. ${hataNedeni(e)}`;
      ekle.disabled = false;
    }
  }, { sinif: 'sari' });
  sira.append(ekle);
}

function hatirlat() {
  sayfa('Günlük hatırlatma', [
    el('p', {}, 'Takvimine 19 Haziran 2027\'ye kadar her gün saat 13.00 için bir hatırlatma eklenir: "Bugün çözmezsen ÜNİVERSİTEYİ unut".'),
    el('p', { sinif: 'ikincil' }, 'Açılan dosyada etkinliği takvimine ekle. İstemezsen Takvim\'den silebilirsin.'),
    el('div', { sinif: 'sira sagda' }, dugme('Takvime ekle', () => dosyaVer(new Blob([icsUret()], { type: 'text/calendar' }), 'hatasiz-hatirlatma.ics'), { sinif: 'sari' })),
  ]);
}

export const anaMenu = sorular => [
  { metin: 'Kişisel deneme', kapali: !sorular.length, is: () => git('deneme') },
  { metin: 'Arşiv', is: () => git('arsiv') },
  { metin: 'Günlük hatırlatma ekle', is: hatirlat },
  { metin: 'Yedek al', kapali: !sorular.length, isaret: yedekGerek(sorular), is: yedekAl },
  { metin: 'Yedekten geri yükle', is: yedekSec },
  evdeDegil() && { metin: 'Ana ekrana ekle', is: evAnlat },
];
