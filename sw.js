// Offline mode. The build fills in the version and the file list (see vite.config.ts).
const CACHE = 'math-cards-b5610b10173a';
const FILES = ["./","apple-touch-icon.png","assets/aistudio/back-home-from-video_5023d965.wav","assets/aistudio/completed-from-video_eecb3910.wav","assets/aistudio/count-tick_54942e5a.wav","assets/aistudio/right-from-video_37b2a917.wav","assets/aistudio/start-game-from-video_90b52275.wav","assets/aistudio/wrong-from-video_2a055b0f.wav","assets/index-5ii4UU5D.css","assets/index-CEkYC6O9.js","icon-192.png","icon-32.png","manifest.json"];

self.addEventListener('install', (event) => {
  // 'reload' skips the browser's own saved copies, which can be ten minutes old
  event.waitUntil(save().then(() => self.skipWaiting()));
});

async function save() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  // While a new version is still spreading, the page can be older than its files: try again later
  const page = await (await cache.match('./')).text();
  if (!FILES.filter((f) => /\.(js|css)$/.test(f)).every((f) => page.includes(f))) {
    await caches.delete(CACHE);
    throw new Error('Page and files are from different versions');
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('math-cards-') && k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
  if (!saved) return fetch(request);
  // Safari asks for sounds in pieces and won't play them otherwise
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!range) return saved;
  const body = await saved.arrayBuffer();
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1);
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': saved.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
