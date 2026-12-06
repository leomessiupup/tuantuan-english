// 把多张截图拼成一张联系表: node sheet.mjs out.png cols a.png b.png ...
import { launch, SHOTS } from './lib.mjs';
import fs from 'node:fs';
const [out, cols, ...names] = process.argv.slice(2);
const { browser, page } = await launch({ width: 1600, height: 900, deviceScaleFactor: 1 });
const imgs = names.map(n => `<figure><img src="file://${SHOTS}${n}.png"><figcaption>${n}</figcaption></figure>`).join('');
const html = `<style>body{margin:8px;background:#444;font:12px sans-serif;color:#fff}.g{display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px}figure{margin:0}img{width:100%;display:block}figcaption{text-align:center;padding:2px}</style><div class="g">${imgs}</div>`;
fs.writeFileSync(SHOTS + '_sheet.html', html);
await page.goto('file://' + SHOTS + '_sheet.html', { waitUntil: 'load' });
const h = await page.evaluate(() => document.documentElement.scrollHeight);
await page.setViewport({ width: 1600, height: Math.min(h, 4000), deviceScaleFactor: 1 });
await page.screenshot({ path: SHOTS + out });
await browser.close();
