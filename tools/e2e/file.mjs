// 直接用 file:// 打开 (安卓安装包里就是这样加载的)
import { launch, sleep, autoplay, tap } from './lib.mjs';
const URL0 = new URL('../../index.html', import.meta.url).href;
const { browser, page, errors } = await launch();
await page.goto(URL0 + '?debug=1', { waitUntil: 'load' });
await page.evaluate(() => { TT.store.addProfile('豆豆', '🐼', 'g3'); TT.go('home'); });
await sleep(300);
console.log('home units:', await page.evaluate(() => document.querySelectorAll('.u-card, .unit').length), 'hash', await page.evaluate(() => location.hash));
// 真实播放一个音频
const played = await page.evaluate(async () => { TT.snd.unlock(); const t = Date.now(); const ok = await TT.snd.say('pencil'); return { ok, ms: Date.now() - t }; });
console.log('say(pencil):', JSON.stringify(played));
const zh = await page.evaluate(async () => { const t = Date.now(); const ok = await TT.snd.sayZh('balloon'); return { ok, ms: Date.now() - t }; });
console.log('sayZh:', JSON.stringify(zh));
await page.reload({ waitUntil: 'load' }); await sleep(300);
console.log('after reload profile:', await page.evaluate(() => TT.store.me() && TT.store.me().name), 'sw:', await page.evaluate(() => document.body.innerText.length > 0));
await page.evaluate(() => TT.go('parent')); await sleep(300);
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
