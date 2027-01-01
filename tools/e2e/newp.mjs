import { launch, BASE, sleep, shot } from './lib.mjs';
for (const [n, w, h] of [['np-1280', 1280, 900], ['np-1000', 1000, 600], ['np-844', 844, 390], ['np-390', 390, 844]]) {
  const { browser, page } = await launch({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/?debug=1&fast=1#/who/new', { waitUntil: 'load' }); await sleep(300);
  const r = await page.evaluate(() => { const b = document.getElementById('go-create').getBoundingClientRect(); return { bottom: Math.round(b.bottom), H: innerHeight, scrollH: document.documentElement.scrollHeight }; });
  console.log(n, JSON.stringify(r));
  await shot(page, n); await browser.close();
}
