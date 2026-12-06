#!/usr/bin/env node
/* 团团英语岛 — 本机小服务器: 同一个 Wi-Fi 下的手机/平板可以直接打开
 *   node tools/serve.mjs [端口, 默认 8080]
 * 支持 Range 请求 (iPhone 播放音频需要)。只提供本项目目录里的静态文件。 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.ico': 'image/x-icon', '.apk': 'application/vnd.android.package-archive'
};
const PUBLIC = /^\/(index\.html|sw\.js|manifest\.webmanifest|(css|js|audio|icons|dist)\/.*)?$/;

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (!PUBLIC.test(p)) { res.writeHead(404); return res.end('not found'); }
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    const headers = {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      let start = m[1] ? parseInt(m[1], 10) : Math.max(0, st.size - parseInt(m[2], 10));
      let end = m[1] && m[2] ? Math.min(parseInt(m[2], 10), st.size - 1) : st.size - 1;
      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '0.0.0.0', () => {
  const APK = 'dist/tuantuan-english.apk';
  const hasApk = fs.existsSync(path.join(ROOT, APK));
  console.log(`团团英语岛 已启动:\n  这台电脑:  http://localhost:${PORT}/`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) {
    if (a.family !== 'IPv4' || a.internal) continue;
    console.log(`  手机/平板: http://${a.address}:${PORT}/   (需连同一个 Wi-Fi)`);
    if (hasApk) console.log(`  安卓安装包: http://${a.address}:${PORT}/${APK}`);
  }
});
