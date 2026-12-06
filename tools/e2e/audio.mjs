import { launch, BASE, sleep } from './lib.mjs';
const { browser, page, errors } = await launch();
await page.goto(BASE + '/?debug=1#/', { waitUntil: 'networkidle0' });
await page.mouse.click(10, 10);   // 解锁音频
const res = await page.evaluate(async () => {
  const out = {};
  const list = ['elephant', "I'd like some bread and eggs, please.", 'What colour is it?', 'hard-working', 'T-shirt', "o'clock", 'CPC Founding Day', 'Hello! I\'m Mike Black.', 'no-such-word-xyz'];
  for (const t of list) {
    const t0 = performance.now();
    const ok = await TT.snd.say(t);
    out[t] = { ok, ms: Math.round(performance.now() - t0), slug: TT.slug(t), inManifest: TT.audioManifest[TT.slug(t)] === 1 };
  }
  const t0 = performance.now(); out['letter Q'] = { ok: await TT.snd.sayLetter('Q'), ms: Math.round(performance.now() - t0) };
  const t1 = performance.now(); out['zh balloon'] = { ok: await TT.snd.sayZh('balloon'), ms: Math.round(performance.now() - t1) };
  // 每个词条都有对应音频吗
  let missing = [];
  TT.books.forEach(b => b.units.forEach(u => { u.words.forEach(w => { if (!TT.audioManifest[TT.slug(w.en)]) missing.push(w.en); }); u.sents.forEach(s => { if (!TT.audioManifest[TT.slug(s.en)]) missing.push(s.en); }); }));
  out.missing = missing;
  return out;
});
console.log(JSON.stringify(res, null, 1));
console.log('errors:', errors.join('\n') || 'none');
await browser.close();
