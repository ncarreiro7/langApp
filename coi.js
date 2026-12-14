/* Service worker for Samen. GitHub Pages can't send custom headers, so this adds the two that make the page
   "cross-origin isolated". That lets the on-device speech recogniser (whisper.js) use several CPU cores, which
   makes it about twice as fast. It only changes the page itself; every other request passes straight through.
   Registered by whisperIsolate() in whisper.js, and only in browsers that use on-device recognition. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if(e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then(r => {
    if(r.status === 0) return r;
    const h = new Headers(r.headers);
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    h.set('Cross-Origin-Embedder-Policy', 'credentialless');
    return new Response(r.body, {status: r.status, statusText: r.statusText, headers: h});
  }));
});
