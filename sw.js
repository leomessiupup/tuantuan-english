/* 团团英语岛 — Service Worker (由 tools/build.mjs 生成 sw.js, 改这里再重新 build)
 * 应用本体: 安装时一次缓存好。
 * 语音文件: 播放过的自动缓存; 家长中心里可以一键全部下载。 */
var VERSION = 'cf534cce52';
var CORE = ["./","index.html","manifest.webmanifest","css/app.css","js/util.js","js/data/00-core.js","js/data/10-pre.js","js/data/20-g12.js","js/data/40-pep-new-3.js","js/data/41-pep-new-4.js","js/data/42-pep-new-5.js","js/data/43-pep-new-6.js","js/data/30-pep-classic-34.js","js/data/31-pep-classic-56.js","js/data/50-xl-3.js","js/data/51-xl-4.js","js/data/52-xl-5.js","js/data/53-xl-6.js","js/stickers.js","js/audio-manifest.js","js/store.js","js/audio.js","js/games.js","js/ui.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
var CORE_CACHE = 'tt-core-' + VERSION;
var AUDIO_CACHE = 'tt-audio-7dcb8c28';   // 换了朗读的声音, 名字就会变, 旧语音自动清掉

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CORE_CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k.indexOf('tt-core-') === 0 && k !== CORE_CACHE) return caches.delete(k);
      if (k.indexOf('tt-audio-') === 0 && k !== AUDIO_CACHE) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

/* Safari 播放音频时会发 Range 请求, 缓存里是完整文件, 需要自己切片返回 206 */
function ranged(request, response) {
  var range = request.headers.get('range');
  if (!range || !response || response.status !== 200) return Promise.resolve(response);
  return response.arrayBuffer().then(function (buf) {
    var m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    var size = buf.byteLength;
    var start = m[1] ? parseInt(m[1], 10) : 0;
    var end = m[2] ? parseInt(m[2], 10) : size - 1;
    if (!m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
    end = Math.min(end, size - 1);
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), {
      status: 206, statusText: 'Partial Content',
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'audio/mp4',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var isAudio = /\/audio\/[^/]+\.m4a$/.test(url.pathname);

  if (isAudio) {
    e.respondWith(caches.open(AUDIO_CACHE).then(function (c) { return c.match(url.pathname, { ignoreSearch: true }); }).then(function (hit) {
      if (hit) return ranged(req, hit);
      // 没缓存: 取完整文件存起来, 再按需切片
      return fetch(url.pathname).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(AUDIO_CACHE).then(function (c) { c.put(url.pathname, copy); });
        }
        return ranged(req, res);
      });
    }));
    return;
  }

  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      return res;
    }).catch(function () {
      if (req.mode === 'navigate') return caches.match('index.html');
      throw new Error('offline');
    });
  }));
});
