/* 出国旅游: 自动把每一站从头玩到尾。
 *   node travel.mjs            泰国 + 越南, 手机竖屏
 *   node travel.mjs th tab     只测泰国, 平板横屏 (ph 手机 / sm 小屏手机 / tab 平板 / land 手机横屏)
 *   SHOTS=1 node travel.mjs    每一步都截图到 shots/ */
import { launch, BASE, sleep, shot } from './lib.mjs';
const SIZE = { ph: [390, 844], sm: [360, 640], tab: [1280, 800], land: [740, 360] };
const trips = (process.argv[2] || 'th,vi').split(','), size = process.argv[3] || 'ph', pics = process.env.SHOTS === '1';
const [width, height] = SIZE[size];
const { browser, page, errors } = await launch({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const bad = [], check = (ok, what) => { if (!ok) bad.push(what); };
await page.goto(BASE + '/?debug=1&fast=1', { waitUntil: 'load' });

/* 每一句都要有录音 */
const miss = await page.evaluate(() => TT.travel.allClips().filter(c => !TT.audioManifest[c.id]).map(c => c.voice + ' ' + c.text));
check(!miss.length, `缺 ${miss.length} 条录音: ` + miss.slice(0, 5).join(' / '));

/* 五个互不相干的页签一起走, 每个页签一站接一站 */
async function open() {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  p.on('pageerror', e => errors.push(p.at + ' ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(p.at + ' console: ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) errors.push(p.at + ' http ' + r.status() + ' ' + r.url()); });
  await p.goto(BASE + '/?debug=1&fast=1', { waitUntil: 'load' });
  return p;
}
async function walk(p, trip, sid, me) {
  const at = p.at = trip + '/' + sid;
  await p.evaluate(() => { location.hash = '#/hub'; }); await sleep(150);
  await p.evaluate((trip, sid, me) => { const q = TT.store.addProfile('豆豆', '🐼', 'g3'); TT.travel.state(q).me = me; TT.store.touch(); location.hash = '#/trip/' + trip + '/' + sid; }, trip, sid, me);
  await p.waitForSelector('#st-go'); await p.evaluate(() => document.querySelector('#st-go').click());
  const tight = []; let n = 0;
  for (let guard = 0; ; guard++) {
    if (guard > 400) { bad.push(at + ' 没走完, 卡在第 ' + n + ' 步'); break; }
    await sleep(90);
    const st = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      if (q('.result')) return 'end';
      if (q('.pad')) return q('.pin.ok') ? 'wait' : 'pad';
      if (q('.tapping')) return 'tap';
      if (q('.st-next')) { q('.st-next').click(); return 'next'; }
      return q('.st-opts:not(.done) .so:not([disabled])') ? 'opt' : 'wait';
    });
    if (st === 'end') break;
    if (st === 'wait' || st === 'next') continue;
    n++;
    await sleep(pics ? 330 : 60);
    if (pics) await shot(p, `t-${size}-${trip}-${sid}-${String(n).padStart(2, '0')}`);
    const over = await p.evaluate(() => { const q = document.querySelector('.st-panel'); return q ? q.scrollHeight - q.clientHeight : 0; });
    if (over > 12) tight.push(n + ':' + over);
    if (st === 'opt') await p.evaluate(() => {
      const all = [...document.querySelectorAll('.st-opts:not(.done) .so')].filter(x => !x.disabled), ok = all.filter(x => x.getAttribute('data-ok') === '1');
      if (document.querySelector('.st-opts.items')) ok.forEach(x => x.click()); else (ok[0] || all[0]).click();
    });
    else if (st === 'pad') for (const k of '8862') await p.evaluate(k => document.querySelector('.key[data-k="' + k + '"]').click(), k);
    else {
      const r = await p.evaluate((trip, sid) => {
        const T = TT.travel, ask = document.querySelector('.tapme').textContent, s = T.sceneById[sid].steps.filter(s => s.t === 'tap' && ask.indexOf(T.fillVars(s.ask, trip)) >= 0)[0];
        const el = [...document.querySelectorAll('.scene [data-t="' + s.to + '"]')].filter(e => e.getBoundingClientRect().width)[0];
        if (!el) return null;
        const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height, to: s.to };
      }, trip, sid);
      if (!r) { bad.push(at + ' 画面里没有要点的东西'); break; }
      check(Math.min(r.w, r.h) >= 30, `${at} ${r.to} 太小, 不好点 (${Math.round(r.w)}×${Math.round(r.h)})`);
      await p.touchscreen.tap(r.x, r.y);
      for (let k = 0; k < 15 && await p.evaluate(() => !!document.querySelector('.tapping')); k++) await sleep(60);
      check(!await p.evaluate(() => !!document.querySelector('.tapping')), `${at} 点 ${r.to} 的正中间没有反应`);
      if (await p.evaluate(() => !!document.querySelector('.tapping'))) break;
    }
  }
  const end = await p.evaluate((trip, sid) => { const q = TT.store.me(); return { stars: TT.store.actStars(q, TT.travel.unitKey(trip, sid), 'story'), stamp: !!TT.travel.state(q)[trip].stamps[sid], card: !!document.querySelector('.r-trip, .cert') }; }, trip, sid);
  check(end.stars === 3 && end.stamp && end.card, at + ' 结算不对 ' + JSON.stringify(end));
  return at + ' ' + n + ' 步' + (tight.length ? ' (要滚动: ' + tight.join(' ') + ')' : '');
}

const jobs = [];
const scenes = await page.evaluate(() => TT.travel.scenes.map(s => s.id));
trips.forEach((t, k) => scenes.forEach((s, i) => jobs.push([t, s, (i + k) % 2 ? 'm' : 'f'])));
const tabs = []; for (let i = 0; i < 5; i++) tabs.push(await open());
await Promise.all(tabs.map(async p => { while (jobs.length) console.log('  ' + await walk(p, ...jobs.shift())); }));

/* 听懂挑战: 先故意答错一题, 再答完 */
await page.evaluate(() => { TT.store.addProfile('豆豆', '🐼', 'g3'); });
for (const t of trips) {
  await page.evaluate(t => { location.hash = '#/trip/' + t + '/food/quiz'; }, t);
  await page.waitForSelector('.zhopt');
  await page.evaluate(() => document.querySelector('.zhopt[data-ok="0"]').click());
  for (let k = 0; k < 200 && !await page.$('.result'); k++) { await page.evaluate(() => { const b = document.querySelector('.qz-foot [data-ok]') || document.querySelector('.st-opts:not(.done) .zhopt[data-ok="1"]'); if (b) b.click(); }); await sleep(60); }
  check(await page.$('.result'), t + ' 听懂挑战没有结算');
  /* 口语本: 每一类都能打开、能点; “给对方看”能弹出来 */
  for (const c of await page.evaluate(() => TT.travel.cats.map(c => c.id))) {
    await page.evaluate((t, c) => { location.hash = '#/phrases/' + t + '/' + c; }, t, c); await sleep(120);
    const r = await page.evaluate(c => { const rows = [...document.querySelectorAll('.ph-r')]; rows.forEach(x => x.querySelector('.ph-m').click()); const wide = rows.some(x => x.scrollWidth > x.clientWidth + 2); return { n: rows.length, want: TT.travel.cats.filter(x => x.id === c)[0].keys.length, wide, page: document.documentElement.scrollWidth - innerWidth }; }, c);
    check(r.n === r.want && !r.wide && r.page <= 0, `${t} 口语本 ${c} ` + JSON.stringify(r));
  }
  await page.evaluate(t => { location.hash = '#/phrases/' + t + '/help'; }, t); await sleep(120);
  await page.evaluate(() => document.querySelector('.ph-r [aria-label="给对方看"]').click());
  check(await page.$('.showcard'), t + ' 给对方看 没有弹出来');
  await page.evaluate(t => { location.hash = '#/trip/' + t; }, t); await sleep(150);
  check(await page.evaluate(() => document.querySelectorAll('.rt').length === 14 && document.documentElement.scrollWidth <= innerWidth), t + ' 行程页不对');
  await page.evaluate(() => document.querySelector('[data-scene="taxi"]').click()); await sleep(100);
  check(await page.$('#sh-play'), t + ' 点一站没有弹出小窗');
}
if (pics) for (const [n, h] of [['hub', 'hub'], ['travel', 'travel'], ['trip', 'trip/th'], ['pass', 'passport'], ['phr', 'phrases/vi/eat']]) { await page.evaluate(h => { location.hash = '#/' + h; }, h); await sleep(300); await shot(page, `t-${size}-${n}`); }
console.log('有问题的地方:', bad.length ? '\n  ' + bad.join('\n  ') : '没有');
console.log('errors:', errors.length ? '\n  ' + [...new Set(errors)].slice(0, 20).join('\n  ') : 'none');
await browser.close();
process.exit(bad.length || errors.length ? 1 : 0);
