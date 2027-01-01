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
// 出国旅游: 每一条录音都解码一遍 (当地话、带口音的英语、标准英语), 看有没有坏文件或长短不对的
const t = await page.evaluate(async () => {
  const list = TT.travel.allClips(), ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 24000, 24000), bad = [];
  let i = 0, sec = 0, bytes = 0, n = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (i < list.length) {
      const c = list[i++], name = c.voice + ' ' + c.text;
      if (!TT.audioManifest[c.id]) { bad.push('缺录音 ' + name); continue; }
      try {
        const buf = await (await fetch('audio/' + c.id + '.m4a')).arrayBuffer(); bytes += buf.byteLength;
        const d = (await ctx.decodeAudioData(buf)).duration, want = c.text.length * 0.065; sec += d; n++;
        if (d < 0.25 || d > 1.6 + want * 2.6) bad.push(d.toFixed(2) + ' 秒 ' + name);
      } catch (e) { bad.push('打不开 ' + name + ' ' + e.message); }
    }
  }));
  return { n, total: list.length, minutes: +(sec / 60).toFixed(1), kbEach: +(bytes / n / 1024).toFixed(1), bad };
});
console.log(`旅游录音: ${t.n} / ${t.total} 条能播, 共 ${t.minutes} 分钟, 平均 ${t.kbEach} KB` + (t.bad.length ? '\n  ' + t.bad.slice(0, 20).join('\n  ') + `\n  (共 ${t.bad.length} 条有问题)` : ''));
console.log('errors:', errors.join('\n') || 'none');
await browser.close();
process.exit(t.bad.length || errors.length ? 1 : 0);
