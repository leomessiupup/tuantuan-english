import { launch, BASE, sleep } from './lib.mjs';
const { browser, page, errors } = await launch();
await page.goto(BASE + '/?debug=1&fast=1', { waitUntil: 'load' });
const r = [];
r.push(['no profile', await page.evaluate(() => TT.back())]);
await page.evaluate(() => { TT.store.addProfile('豆豆', '🐼', 'g3'); TT.go('home'); });
await sleep(200);
r.push(['home', await page.evaluate(() => TT.back())]);
for (const path of ['unit/n3a/u1', 'play/n3a/u1/balloon', 'review', 'album', 'parent', 'who/new']) {
  await page.evaluate(p => TT.go(p), path); await sleep(300);
  const v = await page.evaluate(() => TT.back()); await sleep(300);
  r.push([path, v, await page.evaluate(() => location.hash)]);
}
await page.evaluate(() => { TT.go('home'); }); await sleep(200);
await page.evaluate(() => TT._rest()); await sleep(200);
r.push(['resting', await page.evaluate(() => TT.back()), await page.evaluate(() => !!document.querySelector('.modal.rest'))]);
console.log(r.map(x => x.join(' → ')).join('\n')); console.log('errors:', errors.length ? errors : 'none');
await browser.close();
