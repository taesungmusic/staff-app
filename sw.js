// 앱 껍데기만 저장해 두고(빠른 실행), 화면 파일은 항상 최신을 먼저 받아요.
const CACHE = 'ts-staff-v129';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icons/icon-192-v3.png', 'icons/icon-512-v3.png', 'icons/logo-full.png', 'icons/mark-white.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // 로그인·데이터 요청은 건드리지 않음
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});

/* ---------- 푸시 알림 ----------
 * 엔진은 내용 없는 푸시만 보내요. 여기서 깨어나 기기 열쇠로 엔진에 알림 내용을 물어보고 화면에 띄워요. */
function pdb() { return new Promise((res, rej) => { const r = indexedDB.open('ts-push', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function pget(k) { return pdb().then(db => new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })); }
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = null;
    try {
      const c = await pget('push');
      if (c && c.api && c.key) {
        const r = await fetch(c.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'pushPull', key: c.key }) });
        const j = await r.json(); m = j && j.ok ? j.data : null;
      }
    } catch (err) {}
    if (!m) m = { t: '태성실용음악학원', b: '새 알림이 있어요. 눌러서 확인해 주세요.', v: '' };
    await self.registration.showNotification(m.t || '태성실용음악학원', { body: m.b || '', icon: 'icons/icon-192-v3.png', badge: 'icons/mark-white.png',
      tag: m.tag || undefined, renotify: !!m.tag, data: { v: m.v || '' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const v = (e.notification.data || {}).v || '';
  e.waitUntil((async () => {
    const scope = self.registration.scope;
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if (c.url.indexOf(scope) === 0) { try { await c.focus(); } catch (err) {} c.postMessage({ pushView: v }); return; }
    await self.clients.openWindow(scope + (v ? '?v=' + encodeURIComponent(v) : ''));
  })());
});
