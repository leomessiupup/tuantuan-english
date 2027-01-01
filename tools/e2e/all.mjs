// 每个单元的每个活动都启动一次, 确认能出第一屏且没有报错
import { launch, BASE, pool } from './lib.mjs';
const N = 4, parts = [], errors = [];       // 分成 4 份, 4 个浏览器同时跑
const run = async k => {
const { browser, page, errors: errs } = await launch();
await page.goto(BASE + '/?debug=1&fast=1#/', { waitUntil: 'networkidle0' });
await page.evaluate(() => { TT.store.addProfile('测试', '🐼', 'g3'); });
parts.push(await page.evaluate(async (k, N) => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = { n: 0, bad: [], counts: {} };
  const need = { learn: '.l-card, .l-wait', trace: '.t-pad', balloon: '.opt', match: '.m-card', mole: '.mo-hole', spell: '.b-tile', sentence: '.b-tile', boss: '.opt' };
  let no = 0;
  for (const b of TT.books) for (const u of b.units) {
    if (no++ % N !== k) continue;
    const acts = TT.game.activities(u, TT.levelOf(b.stage));
    for (const a of acts) {
      location.hash = '#/play/' + b.id + '/' + u.id + '/' + a;
      await wait(a === 'trace' ? 140 : 70);
      out.n++;
      out.counts[a] = (out.counts[a] || 0) + 1;
      const game = document.querySelector('.game');
      const ok = game && game.querySelector(need[a]);
      if (!ok) { await wait(250); if (!(document.querySelector('.game') && document.querySelector('.game').querySelector(need[a]))) out.bad.push(b.id + '/' + u.id + '/' + a); }
      if (a === 'boss' || a === 'balloon') {
        const n = document.querySelectorAll('.opt').length, lv = TT.levelOf(b.stage);
        const rows = !!document.querySelector('.q-opts.rows');
        if (n && !rows && n !== (lv === 0 ? 3 : 4)) out.bad.push(b.id + '/' + u.id + '/' + a + ' opts=' + n);
        const oks = document.querySelectorAll('.opt[data-ok="1"]').length;
        if (n && oks !== 1) out.bad.push(b.id + '/' + u.id + '/' + a + ' correct=' + oks);
      }
    }
  }
  location.hash = '#/home';
  return out;
}, k, N));
errors.push(...errs);
await browser.close();
};
await pool(N, Array.from({ length: N }, (_, k) => () => run(k)));
const res = { n: 0, bad: [], counts: {} };
parts.forEach(x => { res.n += x.n; res.bad.push(...x.bad); for (const a in x.counts) res.counts[a] = (res.counts[a] || 0) + x.counts[a]; });
console.log('started', res.n, 'games', JSON.stringify(res.counts));
console.log('bad:', res.bad.length ? res.bad.join('\n  ') : 'none');
console.log('errors:', errors.length ? '\n  ' + [...new Set(errors)].join('\n  ') : 'none');
process.exit(res.bad.length || errors.length ? 1 : 0);
