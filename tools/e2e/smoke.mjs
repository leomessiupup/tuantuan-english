import fs from 'node:fs';
import { launch, BASE, SHOTS, sleep, shot, tap, autoplay, pool } from './lib.mjs';
fs.mkdirSync(SHOTS, { recursive: true });
const stage = process.argv[2] || 'g3';
const unitKey = process.argv[3] || null;
const { browser, page, errors } = await launch();
await page.goto(BASE + '/?debug=1&fast=1#/', { waitUntil: 'networkidle0' });
/* 第一次打开: 先看到两大块, 点“课本”才问名字和年级 */
await page.waitForSelector('#hub-travel'); await shot(page, `${stage}-00-first`);
await tap(page, '#hub-book');
await page.waitForSelector('.inp'); await shot(page, `${stage}-01-new`);
await page.type('.inp', '豆豆');
await tap(page, `.stg[data-stage="${stage}"]`);
await shot(page, `${stage}-02-new-filled`);
await tap(page, '#go-create');
await page.waitForSelector('.u-card');
await shot(page, `${stage}-03-home`);
const key = unitKey || await page.evaluate(() => document.querySelector('.u-card').dataset.unit);
await tap(page, `.u-card[data-unit="${key}"]`);
await page.waitForSelector('.a-card');
await shot(page, `${stage}-04-unit`);
const acts = await page.evaluate(() => [...document.querySelectorAll('.a-card')].map(a => a.dataset.act));
console.log('unit', key, 'acts', acts.join(','));
/* 各个活动分给 3 个浏览器同时玩; 第一个就是上面这个, 后面接着测复习和扭蛋 */
const play = async (page, act) => {
  await tap(page, `.a-card[data-act="${act}"]`);
  await page.waitForSelector('.game');
  await sleep(act === 'mole' ? 2600 : 900);
  await shot(page, `${stage}-10-${act}`);
  const t = Date.now();
  await autoplay(page, act, { wrongFirst: act === 'balloon' });
  await sleep(1900);
  await shot(page, `${stage}-11-${act}-result`);
  const r = await page.evaluate(() => ({ title: document.querySelector('.r-card h2').textContent, stars: document.querySelectorAll('.r-star.on').length, score: (document.querySelector('.r-score') || {}).textContent, coins: document.querySelector('.r-coins').textContent }));
  console.log(' ', act, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(1) + 's');
  await page.evaluate(() => [...document.querySelectorAll('.r-btns .btn')].pop().click());
  await page.waitForSelector('.a-card');
};
const todo = acts.slice();
await pool(3, [
  async () => { while (todo.length) await play(page, todo.shift()); },
  ...[1, 2].map(() => async () => {
    const x = await launch();
    await x.page.goto(BASE + '/?debug=1&fast=1#/', { waitUntil: 'networkidle0' });
    await x.page.evaluate((s, k) => { TT.store.addProfile('豆豆', '🐼', s); location.hash = '#/unit/' + k; }, stage, key);
    await x.page.waitForSelector('.a-card');
    while (todo.length) await play(x.page, todo.shift());
    errors.push(...x.errors); await x.browser.close();
  })
]);
await shot(page, `${stage}-05-unit-after`);
await page.goto(BASE + '/?debug=1&fast=1#/home'); await page.waitForSelector('.u-card'); await shot(page, `${stage}-06-home-after`);
await tap(page, '.nav-b[data-nav="review"]'); await sleep(300); await shot(page, `${stage}-20-review`);
if (await page.$('#rv-start')) { await tap(page, '#rv-start'); await page.waitForSelector('.game'); await sleep(800); await shot(page, `${stage}-21-review-play`); await autoplay(page, 'review'); await sleep(1800); await shot(page, `${stage}-22-review-result`); await page.evaluate(() => [...document.querySelectorAll('.r-btns .btn')].pop().click()); await sleep(300); }
await tap(page, '.nav-b[data-nav="album"]'); await sleep(300); await shot(page, `${stage}-30-album`);
await tap(page, '#gacha'); await sleep(1900); await shot(page, `${stage}-31-capsule`);
if (await page.$('#cap-ok')) await tap(page, '#cap-ok');
await sleep(300); await shot(page, `${stage}-32-album-after`);
await tap(page, '.nav-b[data-nav="parent"]'); await sleep(300); await tap(page, '#parent-enter'); await sleep(300); await shot(page, `${stage}-40-gate`);
await tap(page, '.gate-opts [data-ok="1"]'); await sleep(400); await shot(page, `${stage}-41-parent`);
await page.evaluate(() => window.scrollTo(0, 900)); await sleep(200); await shot(page, `${stage}-42-parent2`);
await page.evaluate(() => window.scrollTo(0, 99999)); await sleep(200); await shot(page, `${stage}-43-parent3`);
console.log('errors:', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
