// FretPath service worker: precaches the app shell and all lesson content for offline use.
const CACHE_NAME = 'fretpath-v3';

// Guitar recordings in samples/: every note from D2 to D5, sharps written as "s" (As2.mp3 = A#2).
const NOTE_FILES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
const SAMPLES = [];
for (let midi = 38; midi <= 74; midi++) {
  SAMPLES.push(`samples/${NOTE_FILES[midi % 12]}${Math.floor(midi / 12) - 1}.mp3`);
}

const PRECACHE = [
  ...SAMPLES,
  'vendor/tone/Tone.js',
  './',
  'index.html',
  'getting-started.html',
  'tutorial.html',
  'practice.html',
  'resources.html',
  'offline.html',
  'manifest.json',
  'css/styles.css',
  'js/app.js',
  'js/guitar-audio.js',
  'js/chords.js',
  'js/practice.js',
  'js/getting-started.js',
  'vendor/bootstrap/bootstrap.min.css',
  'vendor/bootstrap/bootstrap.bundle.min.js',
  'images/logo.svg',
  'images/hero-image.jpg',
  'images/gear.jpg',
  'images/posture.jpg',
  'images/posture-tutorial.jpg',
  'images/fretting.jpg',
  'images/pick.jpg',
  'icons/sprite.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Video uses byte-range requests, which the Cache API cannot answer; let the network handle it.
  if (request.headers.has('range') || url.pathname.endsWith('.mp4')) return;

  // Pages: network first so updates show up, falling back to cache, then the offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request, { ignoreSearch: true })
            .then((cached) => cached || caches.match('offline.html'))
        )
    );
    return;
  }

  // Assets: serve from cache immediately, refresh the cached copy in the background.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
