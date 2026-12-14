/* 璇嶅濉┖ service worker锛氱綉缁滀紭鍏堬紙淇濊瘉鑷姩鏇存柊锛夛紝绂荤嚎鍥為€€缂撳瓨 */
const CACHE = 'word-context-v7';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  // 鍙鐞嗗悓婧?http(s) 璇锋眰锛岃烦杩?blob/data 绛?  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== location.origin) return;

  // 页面与脚本一律绕开 HTTP 缓存取最新（GitHub Pages 会给 10 分钟缓存，导致改完看不到）；
  // 只把成功结果放进 Cache Storage 供离线兜底。
  const bypass = req.mode === 'navigate' ? 'reload' : 'no-store';
  event.respondWith(
    fetch(req, { cache: bypass })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/index.html')))
  );
});
