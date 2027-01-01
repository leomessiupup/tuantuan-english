import { launch, BASE, sleep } from './lib.mjs';
const { browser, page, errors } = await launch();
await page.goto(BASE + '/?debug=1&fast=1', { waitUntil: 'load' });
const r = [];
const at = () => page.evaluate(() => location.hash + (document.querySelector('#hub-travel') ? ' 两大块' : document.querySelector('.inp') ? ' 填名字' : ''));
r.push(['第一次打开', await page.evaluate(() => TT.back()), await at()]);
/* 还没有档案: 点“课本”先问名字, 返回 = 回到两大块 */
await page.evaluate(() => document.querySelector('#hub-book').click()); await sleep(200);
r.push(['点课本', await at(), await page.evaluate(() => TT.back())]); await sleep(200); r.push(['  返回后', await at()]);
/* 点“旅游”直接进; 之后点“课本”补上名字, 旅游进度要留着 */
await page.evaluate(() => document.querySelector('#hub-travel').click()); await sleep(200);
r.push(['点旅游', await at(), await page.evaluate(() => { const p = TT.store.me(); p.coins = 33; return p.name + ' guest=' + p.guest; })]);
await page.evaluate(() => TT.go('hub')); await sleep(200); await page.evaluate(() => document.querySelector('#hub-book').click()); await sleep(200);
r.push(['  再点课本', await at()]);
await page.evaluate(() => { document.querySelector('.inp').value = '乐乐'; document.querySelector('#go-create').click(); }); await sleep(200);
r.push(['  填好', await at(), await page.evaluate(() => { const p = TT.store.me(); return p.name + ' guest=' + p.guest + ' coins=' + p.coins + ' 档案数=' + TT.store.profiles().length + ' 单元=' + document.querySelectorAll('.u-card').length; })]);
await page.evaluate(() => { TT.store.addProfile('豆豆', '🐼', 'g3'); TT.go('hub'); });
await sleep(200);
r.push(['hub', await page.evaluate(() => TT.back())]);
for (const path of ['home', 'unit/n3a/u1', 'play/n3a/u1/balloon', 'review', 'album', 'parent', 'who/new', 'travel', 'trip/th', 'trip/vi/taxi', 'trip/vi/taxi/quiz', 'phrases/th/eat', 'passport']) {
  await page.evaluate(p => TT.go(p), path); await sleep(300);
  const v = await page.evaluate(() => TT.back()); await sleep(300);
  r.push([path, v, await page.evaluate(() => location.hash)]);
}
await page.evaluate(() => { TT.go('home'); }); await sleep(200);
await page.evaluate(() => TT._rest()); await sleep(200);
r.push(['resting', await page.evaluate(() => TT.back()), await page.evaluate(() => !!document.querySelector('.modal.rest'))]);
console.log(r.map(x => x.join(' → ')).join('\n')); console.log('errors:', errors.length ? errors : 'none');
await browser.close();
