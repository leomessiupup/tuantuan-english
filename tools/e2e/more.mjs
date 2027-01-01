import { launch, BASE, sleep, shot, tap, autoplay, pool } from './lib.mjs';
let fails = 0; const jobs = [];
/* 每一段自己开浏览器, 互不影响, 所以几段一起跑; 结果按段打印 */
const part = (title, fn) => jobs.push(async () => {
  const out = [title], log = x => out.push(x);
  const check = (name, ok, extra) => { if (!ok) fails++; log((ok ? '  ✓ ' : '  ✗ ') + name + (extra ? '  ' + extra : '')); };
  try { await fn(check); } catch (e) { fails++; log('  ✗ 中断: ' + e.message); }
  console.log(out.join('\n'));
});

async function fresh(viewport, stage) {
  const ctx = await launch(viewport);
  await ctx.page.goto(BASE + '/?debug=1&fast=1#/', { waitUntil: 'networkidle0' });
  await ctx.page.evaluate(s => { TT.store.addProfile('豆豆', '🐼', s); location.hash = '#/home'; }, stage);
  await ctx.page.waitForSelector('.u-card');
  return ctx;
}
const go = async (page, hash, sel) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector(sel); await sleep(700); };

// ---------- 1. 描红: 真实的手指轨迹 ----------
part('描红', async check => {
  const { browser, page, errors } = await fresh(undefined, 'pre');
  await go(page, '#/play/abc/u1/trace', '.t-ink');
  const box = await (await page.$('.t-ink')).boundingBox();
  const prog = () => page.evaluate(() => parseFloat(document.querySelector('.t-meter i').style.width) || 0);
  // 只在角落乱画一小下: 不应该完成
  await page.mouse.move(box.x + 8, box.y + 8); await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y + 20, { steps: 4 }); await page.mouse.up();
  check('角落乱画不算完成', (await prog()) < 20 && !(await page.$('.t-pad.ok')), 'progress=' + await prog());
  // 沿 A 的三笔写
  const P = (fx, fy) => [box.x + box.width * fx, box.y + box.height * fy];
  const strokes = [[P(.5, .2), P(.28, .82)], [P(.5, .2), P(.72, .82)], [P(.36, .62), P(.64, .62)]];
  for (const [a, b] of strokes) { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps: 14 }); await page.mouse.up(); await sleep(80); }
  const p1 = await prog();
  await sleep(300);
  await shot(page, 'x-trace-drawn');
  const done = await page.evaluate(() => !!document.querySelector('.t-pad.ok') || document.querySelector('.t-aa b.on').textContent === 'a');
  check('按笔画写完 A 能通过', done, 'progress=' + p1);
  check('无报错', !errors.length, errors.join(' | '));
  await browser.close();
});

// ---------- 2. 闯关失败分支 + 存档 ----------
part('闯关答错', async check => {
  const { browser, page, errors } = await fresh(undefined, 'g4');
  await go(page, '#/play/n4a/u1/boss', '.opt');
  for (let i = 0; i < 12; i++) {
    if (await page.$('.result')) break;
    await page.evaluate(() => { const w = document.querySelector('.opt[data-ok="0"]:not(.wrong)'); if (w) w.click(); });
    await sleep(150);
    await page.evaluate(() => { const ok = document.querySelector('.opt[data-ok="1"]:not(.right)'); if (ok) ok.click(); });
    await sleep(1400);
  }
  await page.waitForSelector('.result', { timeout: 8000 }); await sleep(600);
  await shot(page, 'x-boss-lost');
  const r = await page.evaluate(() => ({ title: document.querySelector('.r-card h2').textContent, stars: document.querySelectorAll('.r-star.on').length, btns: [...document.querySelectorAll('.r-btns .btn')].map(b => b.textContent) }));
  check('三次答错后闯关失败, 0 星', r.title.includes('再试') && r.stars === 0, JSON.stringify(r));
  const saved = await page.evaluate(() => { const p = TT.store.me(); return { boss: TT.store.actStars(p, 'n4a/u1', 'boss'), words: Object.keys(p.w).length, wrong: Object.values(p.w).filter(x => x[3] > 0).length }; });
  check('失败不记星, 但错词被记录', saved.boss === 0 && saved.wrong >= 2, JSON.stringify(saved));
  // 再赢一次, 然后刷新页面看存档
  await page.evaluate(() => document.querySelector('.r-btns .btn').click());
  await page.waitForSelector('.opt'); await autoplay(page, 'boss'); await sleep(500);
  await page.reload({ waitUntil: 'networkidle0' });
  const after = await page.evaluate(() => { const p = TT.store.me(); return p ? { name: p.name, boss: TT.store.actStars(p, 'n4a/u1', 'boss'), coins: p.coins, streak: TT.store.streak(p) } : null; });
  check('刷新后存档还在', after && after.boss === 3 && after.coins > 0 && after.streak === 1, JSON.stringify(after));
  // 同一天答对多次只升一级
  const boxes = await page.evaluate(() => Math.max(...Object.values(TT.store.me().w).map(x => x[0])));
  check('同一天最多升一级 (最高盒子=1)', boxes === 1, 'max box=' + boxes);
  // 休息提醒
  await page.evaluate(() => TT._rest()); await sleep(300); await shot(page, 'x-rest');
  check('休息提醒弹出且按钮先不可点', await page.evaluate(() => !!document.querySelector('.modal.rest') && document.querySelector('.modal.rest .btn').disabled));
  // 换页面不会把休息提醒冲掉
  await page.evaluate(() => { location.hash = '#/album'; }); await sleep(300);
  check('切换页面后休息提醒仍在', await page.evaluate(() => !!document.querySelector('.modal.rest')));
  // 表情检测
  const em = await page.evaluate(() => ({ panda: TT.emojiOK('🐼'), flag: TT.emojiOK('🇨🇳'), zwj: TT.emojiOK('👨‍⚕️'), two: TT.emojiOK('🍎🍌'), pua: TT.emojiOK(''), letter: TT.emojiOK('A') }));
  check('表情检测', em.panda && em.flag && em.zwj && em.two && !em.pua && !em.letter, JSON.stringify(em));
  check('无报错', !errors.length, errors.join(' | '));
  await browser.close();
});

// ---------- 3. 各种屏幕 ----------
const screens = { tablet: { width: 1280, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, small: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, land: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  pad: { width: 1000, height: 600, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, padp: { width: 600, height: 1000, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, ipad: { width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, bigland: { width: 932, height: 430, deviceScaleFactor: 1, isMobile: true, hasTouch: true } };
for (const [name, vp] of Object.entries(screens)) part('屏幕 ' + name, async check => {
  const { browser, page, errors } = await fresh(vp, 'g5');
  await shot(page, `s-${name}-home`);
  await go(page, '#/unit/n5a/u4', '.a-card'); await shot(page, `s-${name}-unit`);
  for (const [act, sel] of [['learn', '.l-card'], ['balloon', '.opt'], ['match', '.m-card'], ['mole', '.mo-hole'], ['spell', '.b-tile'], ['sentence', '.b-tile'], ['boss', '.opt']]) {
    await go(page, '#/play/n5a/u4/' + act, sel);
    if (act === 'mole') await sleep(2600);
    await shot(page, `s-${name}-${act}`);
    // 有没有东西跑到屏幕外面
    const over = await page.evaluate(() => {
      const W = innerWidth, H = innerHeight, bad = [];
      document.querySelectorAll('.game .opt, .game .b-tile, .game .b-slot, .game .m-card, .game .mo-hole, .game .l-card, .game .l-next, .game .speaker, .game .q-prompt').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) bad.push(el.className.split(' ')[0] + ` [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
      });
      return bad;
    });
    check(`${act} 不出屏`, !over.length, over.slice(0, 3).join(' '));
  }
  await go(page, '#/play/abc/u2/trace', '.t-ink'); await shot(page, `s-${name}-trace`);
  await go(page, '#/album', '.stk'); await shot(page, `s-${name}-album`);
  check('无报错', !errors.length, errors.join(' | '));
  await browser.close();
});
await pool(4, jobs);
console.log(fails ? `\n${fails} 项失败` : '\n全部通过');
process.exit(fails ? 1 : 0);
