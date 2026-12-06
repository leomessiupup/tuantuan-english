import { launch, BASE, sleep, shot } from './lib.mjs';
for (const [n, vp] of [['tr-phone', { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['tr-pad15', { width: 1000, height: 600, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }]]) {
  const { browser, page, errors } = await launch(vp);
  await page.goto(BASE + '/?debug=1&fast=1', { waitUntil: 'load' });
  await page.evaluate(() => { TT.store.addProfile('豆豆', '🐼', 'pre'); TT.go('play/abc/u1/trace'); });
  await page.waitForSelector('.t-ink canvas'); await sleep(400);
  const box = await (await page.$('.t-ink')).boundingBox();
  const info = await page.evaluate(() => ({ tiles: document.querySelectorAll('.t-ink canvas').length, tp: document.querySelector('.t-ink canvas').width, img: document.querySelector('.t-bg').naturalWidth }));
  // 画一个大大的 X 和一个圈, 看格子之间有没有缝
  const P = (fx, fy) => [box.x + box.width * fx, box.y + box.height * fy];
  for (const [a, b] of [[[0.1, 0.1], [0.9, 0.9]], [[0.9, 0.1], [0.1, 0.9]], [[0.05, 0.5], [0.95, 0.5]], [[0.5, 0.05], [0.5, 0.95]]]) {
    const [x0, y0] = P(...a), [x1, y1] = P(...b);
    await page.mouse.move(x0, y0); await page.mouse.down();
    for (let i = 1; i <= 20; i++) await page.mouse.move(x0 + (x1 - x0) * i / 20, y0 + (y1 - y0) * i / 20);
    await page.mouse.up();
  }
  await sleep(200);
  console.log(n, JSON.stringify(info), 'meter', await page.evaluate(() => document.querySelector('.t-meter i').style.width), 'errors', errors.length ? errors : 'none');
  await shot(page, n); await browser.close();
}
