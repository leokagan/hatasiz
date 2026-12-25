// Dosyalardan biri değişince SURUM artırılır.
const SURUM = 'hatasiz-7';
const DOSYALAR = [
  './', 'manifest.webmanifest', 'veri/konular.json',
  'css/temel.css', 'css/ekranlar.css', 'css/cozme.css', 'css/yazdir.css',
  'simgeler/simge.svg', 'simgeler/simge-koyu.svg', 'simgeler/simge-192.png', 'simgeler/simge-512.png', 'simgeler/apple-touch-icon.png',
  'js/uygulama.js', 'js/ayar.js', 'js/cizim.js', 'js/cozum.js', 'js/dom.js', 'js/gezinme.js', 'js/gorsel.js', 'js/hatirlatma.js',
  'js/kalem.js', 'js/kaynak.js', 'js/kirp.js', 'js/konular.js', 'js/kurallar.js', 'js/sabitler.js', 'js/secim.js', 'js/ses.js',
  'js/sik.js', 'js/tuval.js', 'js/veri.js', 'js/yakinlas.js', 'js/yazdir.js', 'js/yedek.js',
  'js/ekranlar/ana.js', 'js/ekranlar/arsiv.js', 'js/ekranlar/ayrinti.js', 'js/ekranlar/coz.js', 'js/ekranlar/deneme.js',
  'js/ekranlar/ders.js', 'js/ekranlar/ekle.js', 'js/ekranlar/eksik.js', 'js/ekranlar/kabuk.js', 'js/ekranlar/menu.js', 'js/ekranlar/oturum-sonu.js',
];

addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(d => new Request(d, { cache: 'reload' })))));
});

addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(adlar => Promise.all(adlar.filter(a => a.startsWith('hatasiz-') && a !== SURUM).map(a => caches.delete(a))))
    .then(() => clients.claim()));
});

addEventListener('message', e => { if (e.data === 'gec') skipWaiting(); });

addEventListener('fetch', e => {
  const { request } = e;
  const testte = new URL(request.url).pathname.includes('/testler/');
  if (request.method !== 'GET' || testte) return;
  e.respondWith(caches.open(SURUM)
    .then(c => c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
    .then(yanit => yanit ?? fetch(request)));
});
