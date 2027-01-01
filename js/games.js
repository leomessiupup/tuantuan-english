/* 团团英语岛 — 小游戏
 * 学一学 learn / 戳气球 balloon / 翻牌配对 match / 打地鼠 mole / 拼写 spell /
 * 句子小火车 sentence / 字母描红 trace / 打怪闯关 boss / 每日复习 review */
(function () {
  var TT = window.TT, h = TT.h, S = TT.store, snd = TT.snd;
  var G = TT.game = {};
  var live = null;   // 当前这一局的上下文

  G.ACT = {
    learn: { name: '学一学', icon: '📖', color: '#4cc9f0', tip: '听一听，跟着读' },
    trace: { name: '字母描红', icon: '✏️', color: '#f72585', tip: '用手指写字母' },
    balloon: { name: '戳气球', icon: '🎈', color: '#ff6b6b', tip: '听声音，戳对的气球' },
    match: { name: '翻牌配对', icon: '🃏', color: '#7b61ff', tip: '找到一样的两张' },
    mole: { name: '打地鼠', icon: '🔨', color: '#f4a261', tip: '看准了再敲' },
    spell: { name: '拼单词', icon: '🔤', color: '#2a9d8f', tip: '把字母排好队' },
    sentence: { name: '句子小火车', icon: '🚂', color: '#3a86ff', tip: '把单词连成句子' },
    boss: { name: '打怪闯关', icon: '👾', color: '#e63946', tip: '答对题目打败小怪兽' }
  };

  /* ---------- 这个单元能玩哪些 ---------- */
  function letters(en) { return en.replace(/[^A-Za-z]/g, ''); }
  function spellable(w, level) {
    if (!/^[A-Za-z][A-Za-z' \-]*$/.test(w.en)) return false;
    var n = letters(w.en).length;
    return n >= 2 && n <= (level <= 1 ? 7 : 12);
  }
  function tokens(s) { return s.en.split(/\s+/).filter(Boolean); }
  function buildable(s, level) {
    var n = tokens(s).length;
    return n >= 3 && n <= (level <= 1 ? 5 : 9) && s.en.length <= 64;
  }
  G.activities = function (unit, level) {
    if (unit.kind === 'abc') return ['learn', 'trace', 'balloon', 'match', 'boss'];
    var a = ['learn', 'balloon', 'match', 'mole'];
    if (level >= 1 && unit.words.filter(function (w) { return spellable(w, level); }).length >= 3) a.push('spell');
    if (level >= 1 && unit.sents.filter(function (s) { return buildable(s, level); }).length >= 2) a.push('sentence');
    a.push('boss');
    return a;
  };

  /* ---------- 选词 / 干扰项 ---------- */
  function pickWords(ctx, n, filter) {
    var ws = ctx.unit.words.filter(filter || function () { return true; });
    var hasCore = ws.some(function (w) { return w.core; });
    var scored = ws.map(function (w) {
      var rec = S.word(ctx.p, w.id);
      var sc = (rec ? rec[0] : -1) + (hasCore && !w.core ? 1.6 : 0) + Math.random() * 1.3;
      return { w: w, sc: sc };
    }).sort(function (a, b) { return a.sc - b.sc; });
    var out = scored.slice(0, n).map(function (x) { return x.w; });
    while (out.length < n && out.length) out.push(out[out.length % ws.length]);
    return TT.shuffle(out);
  }

  function sameLook(a, b, mode) {
    if (a.id === b.id) return true;
    if (TT.zhShort(a.zh) === TT.zhShort(b.zh)) return true;
    if (mode === 'pic' && a.pic && a.pic === b.pic) return true;
    return false;
  }
  /* 给 target 找 n 个干扰词: 先本单元, 不够再从本册其他单元借 */
  function distract(unit, target, n, mode, needPic) {
    var out = [];
    function take(list) {
      TT.shuffle(list).forEach(function (w) {
        if (out.length >= n) return;
        if (sameLook(w, target, mode)) return;
        if (needPic && !TT.hasPic(w)) return;
        for (var i = 0; i < out.length; i++) if (sameLook(out[i], w, mode)) return;
        out.push(w);
      });
    }
    take(unit.words);
    if (out.length < n) {
      var more = [];
      unit.book.units.forEach(function (u) { if (u !== unit) more = more.concat(u.words); });
      take(more);
    }
    if (out.length < n) {
      var all = [];
      TT.books.forEach(function (b) { if (b.stage === unit.book.stage) b.units.forEach(function (u) { all = all.concat(u.words); }); });
      take(all);
    }
    return out;
  }

  /* ---------- 一局游戏的外壳 ---------- */
  function Shell(root, opts) {
    var ctx = this;
    ctx.unit = opts.unit || null;
    ctx.p = opts.p;
    ctx.level = opts.level;
    ctx.act = opts.act;
    ctx.dead = false;
    ctx.timers = [];
    ctx.correct = 0;
    ctx.total = 0;
    ctx.onExit = opts.onExit;
    ctx.opts = opts;

    ctx.bar = h('i');
    ctx.side = h('div', { class: 'g-side' });
    ctx.stage = h('div', { class: 'g-stage' });
    ctx.el = h('div', { class: 'game g-' + opts.act + ' lv' + opts.level },
      h('div', { class: 'g-top' },
        h('button', { class: 'g-x', 'aria-label': '退出', onclick: function () { snd.fx('tap'); ctx.quit(); } }, '✕'),
        h('div', { class: 'g-bar' }, ctx.bar),
        ctx.side),
      ctx.stage);
    root.appendChild(ctx.el);
  }
  Shell.prototype.later = function (fn, ms) {
    var ctx = this;
    var t = setTimeout(function () { if (!ctx.dead) fn(); }, ms);
    ctx.timers.push(t);
    return t;
  };
  Shell.prototype.every = function (fn, ms) {
    var ctx = this;
    var t = setInterval(function () { if (!ctx.dead) fn(); }, ms);
    ctx.timers.push(t);
    return t;
  };
  Shell.prototype.sleep = function (ms) {
    var ctx = this;
    return new Promise(function (res) { ctx.later(res, ms); });
  };
  Shell.prototype.progress = function (f) { this.bar.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; };
  Shell.prototype.mark = function (word, ok) {
    this.total++;
    if (ok) this.correct++;
    if (word && word.id) S.mark(this.p, word.id, ok);
  };
  Shell.prototype.destroy = function () {
    this.dead = true;
    this.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    this.timers = [];
    if (this.cleanup) { try { this.cleanup(); } catch (e) {} }
    snd.stop();
    if (live === this) live = null;
  };
  Shell.prototype.quit = function () {
    this.destroy();
    if (this.onExit) this.onExit();
  };
  /* 朗读, 但最多等 ms 毫秒, 游戏不会被长音频卡住 */
  Shell.prototype.say = function (text, maxMs) {
    var ctx = this;
    return Promise.race([snd.say(text), ctx.sleep(maxMs || 3500)]);
  };
  Shell.prototype.finish = function (res) {
    var ctx = this;
    if (ctx.dead) return;
    res = res || {};
    var correct = res.correct != null ? res.correct : ctx.correct;
    var total = res.total != null ? res.total : ctx.total;
    var stars = res.stars;
    if (stars == null) {
      var r = total ? correct / total : 1;
      stars = r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1;
    }
    ctx.progress(1);
    var out;
    if (ctx.unit) out = S.recordAct(ctx.p, ctx.unit.book.id + '/' + ctx.unit.id, ctx.act, stars, correct, total);
    else {
      var c = correct + stars * 3;
      ctx.p.coins = (ctx.p.coins || 0) + c;
      S.bumpDay(ctx.p, correct, total, 1);
      S.touch();
      out = { gained: 0, coins: c };
    }
    ctx.dead = true;
    ctx.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    if (ctx.cleanup) { try { ctx.cleanup(); } catch (e) {} }
    showResult(ctx, { stars: stars, coins: out.coins, correct: correct, total: total, lost: !!res.lost });
  };

  function confetti(parent, n) {
    var box = h('div', { class: 'confetti' });
    var colors = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#b78cf7', '#ff8fab'];
    for (var i = 0; i < (n || 26); i++) {
      box.appendChild(h('i', {
        style: 'left:' + Math.round(Math.random() * 100) + '%;background:' + colors[i % colors.length] +
          ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.4).toFixed(2) + 's'
      }));
    }
    parent.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 3600);
  }
  G.confetti = confetti;

  function showResult(ctx, r) {
    var title = r.lost ? '差一点点，再试一次！' : r.stars >= 3 ? '太棒了！' : r.stars === 2 ? '真不错！' : '完成啦！';
    var starEls = [0, 1, 2].map(function (i) { return h('span', { class: 'r-star' }, '⭐'); });
    var btns = h('div', { class: 'r-btns' });
    var o = ctx.opts;
    btns.appendChild(h('button', { class: 'btn ghost', onclick: function () { snd.fx('tap'); if (o.onAgain) o.onAgain(); } }, '🔄 再玩一次'));
    if (o.next && !r.lost) {
      btns.appendChild(h('button', { class: 'btn primary', onclick: function () { snd.fx('tap'); o.onNext(); } }, o.next.icon + ' 下一个：' + o.next.name));
    }
    btns.appendChild(h('button', { class: 'btn ' + (o.next && !r.lost ? 'ghost' : 'primary'), onclick: function () { snd.fx('tap'); if (ctx.onExit) ctx.onExit(); } }, '返回'));
    var card = h('div', { class: 'r-card' },
      h('div', { class: 'r-mascot' }, r.lost ? '🐼' : '🐼'),
      h('h2', null, title),
      h('div', { class: 'r-stars' }, starEls),
      r.total ? h('div', { class: 'r-score' }, '答对 ' + r.correct + ' / ' + r.total) : null,
      h('div', { class: 'r-coins' }, '+' + r.coins + ' ', h('span', { class: 'coin' })),
      o.extra ? o.extra(r) : null,
      btns);
    var ov = h('div', { class: 'result' }, card);
    ctx.el.appendChild(ov);
    if (!r.lost) { confetti(ov); snd.fx('win'); } else snd.fx('lose');
    starEls.forEach(function (el, i) {
      if (i < r.stars) setTimeout(function () { el.className = 'r-star on'; if (!r.lost) snd.fx('star'); }, 500 + i * 380);
    });
    if (!r.lost) setTimeout(function () { snd.sayZh(r.stars >= 3 ? 'great' : 'done'); }, 500 + r.stars * 380);
  }

  /* ---------- 选择题 ---------- */
  function speakerBtn(onTap, big) {
    return h('button', { class: 'speaker' + (big ? ' big' : ''), 'aria-label': '再听一遍', onclick: function (e) { e.stopPropagation(); onTap(); } }, '🔊');
  }

  function optionEl(opt, level) {
    if (opt.kind === 'pic') return TT.pic(opt.word, level >= 2);
    if (opt.kind === 'letter') return h('span', { class: 't-letter' }, opt.text);
    if (opt.kind === 'zh') return h('span', { class: 't-zh' }, opt.text);
    return h('span', { class: 't-en' + (opt.text.length > 12 ? ' long' : '') }, opt.text);
  }

  /* q: { prompt:{type:'audio'|'pic'|'en'|'zh'|'letter', text, word, speak}, options:[{kind,word,text,ok}], after, rows }
   * 返回 Promise<是否第一次就答对> */
  function askChoice(ctx, area, q, skin) {
    return new Promise(function (resolve) {
      var first = true, wrongs = 0, locked = false;
      var speak = q.prompt.speak;
      function replay() { if (speak) return speak(); return Promise.resolve(); }

      var promptEl = h('div', { class: 'q-prompt q-' + q.prompt.type });
      if (q.prompt.type === 'audio') {
        promptEl.appendChild(speakerBtn(function () { snd.fx('tap'); replay(); }, true));
        if (q.prompt.text) promptEl.appendChild(h('div', { class: 'q-sub' }, q.prompt.text));
      } else if (q.prompt.type === 'pic') {
        promptEl.appendChild(TT.pic(q.prompt.word, true));
      } else if (q.prompt.type === 'en') {
        promptEl.appendChild(h('div', { class: 'q-en' + (q.prompt.text.length > 22 ? ' long' : '') }, q.prompt.text));
        if (speak) promptEl.appendChild(speakerBtn(function () { snd.fx('tap'); replay(); }));
      } else if (q.prompt.type === 'letter') {
        promptEl.appendChild(h('div', { class: 'q-letter' }, q.prompt.text));
      } else {
        promptEl.appendChild(h('div', { class: 'q-zh' }, q.prompt.text));
      }
      if (q.hint) promptEl.appendChild(h('div', { class: 'q-hint' }, q.hint));

      var optBox = h('div', { class: 'q-opts n' + q.options.length + (q.rows ? ' rows' : '') + (skin ? ' ' + skin : '') });
      var els = [];
      q.options.forEach(function (opt, i) {
        var b = h('button', { class: 'opt opt-' + opt.kind + (skin === 'balloon' ? ' bl' + (i % 5) : '') }, optionEl(opt, ctx.level));
        if (TT.debug) b.setAttribute('data-ok', opt.ok ? '1' : '0');
        b.addEventListener('click', function () {
          if (locked || b.disabled) return;
          if (opt.ok) {
            locked = true;
            b.className += ' right';
            snd.fx(skin === 'balloon' ? 'pop' : 'ok');
            var done = function () { resolve(first); };
            if (q.after) Promise.resolve(q.after()).then(function () { ctx.later(done, 250); });
            else ctx.later(done, 700);
          } else {
            first = false; wrongs++;
            b.className += ' wrong';
            b.disabled = true;
            snd.fx('bad');
            if (q.prompt.type === 'audio') ctx.later(replay, 350);
            if (wrongs >= (ctx.level === 0 ? 1 : 2)) {
              els.forEach(function (x, k) { if (q.options[k].ok && x.className.indexOf('hint') < 0) x.className += ' hint'; });
            }
          }
        });
        els.push(b);
        optBox.appendChild(b);
      });

      area.innerHTML = '';
      area.appendChild(h('div', { class: 'q' + (q.cls ? ' ' + q.cls : '') }, promptEl, optBox));
      if (speak && q.prompt.auto !== false) ctx.later(replay, 300);
    });
  }

  /* 出题: 根据年龄段混合题型 */
  var MIX = [
    ['a2p'],
    ['a2p', 'a2p', 'p2w', 'a2w'],
    ['a2p', 'a2w', 'p2w', 'w2p'],
    ['a2w', 'p2w', 'w2p', 'p2w']
  ];
  function wordQ(ctx, unit, w, type) {
    var nOpt = ctx.level === 0 ? 3 : 4;
    var sayW = function () { return snd.say(w.en); };
    var mode = (type === 'a2p' || type === 'w2p') ? 'pic' : 'text';
    var ds = distract(unit, w, nOpt - 1, mode, ctx.level === 0 && TT.hasPic(w));
    if (TT.debug && ds.length < nOpt - 1) console.error('干扰项不够: ' + unit.book.id + '/' + unit.id + ' ' + w.en);
    var mk = function (x) {
      return mode === 'pic' ? { kind: 'pic', word: x, ok: x === w } : { kind: 'en', word: x, text: x.en, ok: x === w };
    };
    var options = TT.shuffle([w].concat(ds)).map(mk);
    var prompt;
    if (type === 'a2p' || type === 'a2w') prompt = { type: 'audio', speak: sayW };
    else if (type === 'p2w') prompt = { type: 'pic', word: w };
    else prompt = { type: 'en', text: w.en };
    return {
      prompt: prompt, options: options, word: w,
      after: (type === 'p2w' || type === 'w2p') ? function () { return ctx.say(w.en, 2500); } : function () { return ctx.sleep(450); }
    };
  }
  function sentQ(ctx, unit, s, type) {
    var others = TT.shuffle(unit.sents.filter(function (x) { return x !== s && x.zh !== s.zh && x.en !== s.en; })).slice(0, 2);
    if (others.length < 2) return null;
    var sayS = function () { return snd.say(s.en); };
    if (type === 'sa2z') {
      return {
        prompt: { type: 'en', text: s.en, speak: sayS }, rows: true, cls: 'sentq',
        options: TT.shuffle([s].concat(others)).map(function (x) { return { kind: 'zh', text: x.zh, ok: x === s }; }),
        after: function () { return ctx.sleep(500); }
      };
    }
    return {
      prompt: { type: 'zh', text: s.zh }, rows: true, cls: 'sentq',
      options: TT.shuffle([s].concat(others)).map(function (x) { return { kind: 'en', text: x.en, ok: x === s }; }),
      after: function () { return ctx.say(s.en, 4500); }
    };
  }
  function letterQ(ctx, unit, w, type) {
    var all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    var mine = unit.words.map(function (x) { return x.letter; });
    var pool = TT.shuffle(mine.filter(function (L) { return L !== w.letter; }))
      .concat(TT.shuffle(all.filter(function (L) { return mine.indexOf(L) < 0; })));
    var nOpt = ctx.level === 0 ? 3 : 4;
    var Ls = TT.shuffle([w.letter].concat(pool.slice(0, nOpt - 1)));
    var sayL = function () { return snd.sayLetter(w.letter); };
    if (type === 'l2low') {   // 看大写, 找小写
      return {
        prompt: { type: 'letter', text: w.letter, speak: sayL }, word: w,
        options: Ls.map(function (L) { return { kind: 'letter', text: L.toLowerCase(), ok: L === w.letter }; }),
        after: function () { return ctx.say(w.en, 2500); }
      };
    }
    if (type === 'a2word') {  // 听字母, 找这个字母开头的图
      var ds = distract(unit, w, nOpt - 1, 'pic', true);
      return {
        prompt: { type: 'letter', text: w.letter + ' ' + w.letter.toLowerCase(), speak: sayL }, word: w,
        options: TT.shuffle([w].concat(ds)).map(function (x) { return { kind: 'pic', word: x, ok: x === w }; }),
        after: function () { return ctx.say(w.en, 2500); }
      };
    }
    return {                  // 听字母, 找大写
      prompt: { type: 'audio', speak: sayL }, word: w,
      options: Ls.map(function (L) { return { kind: 'letter', text: L, ok: L === w.letter }; }),
      after: function () { return ctx.sleep(450); }
    };
  }

  /* ================= 学一学 ================= */
  function playLearn(ctx) {
    var unit = ctx.unit, abc = unit.kind === 'abc';
    var ws = unit.words.slice();
    if (!abc) ws.sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); });
    var cards = ws.map(function (w) { return { w: w }; }).concat(unit.sents.map(function (s) { return { s: s }; }));
    var idx = 0;
    var cardBox = h('div', { class: 'l-cardbox' });
    var count = h('span', { class: 'l-count' });
    var prev = h('button', { class: 'btn ghost round', onclick: function () { snd.fx('tap'); go(-1); } }, '◀');
    var next = h('button', { class: 'btn primary l-next', onclick: function () { snd.fx('tap'); go(1); } }, '下一个 ▶');
    ctx.stage.appendChild(h('div', { class: 'learn' }, cardBox, h('div', { class: 'l-nav' }, prev, count, next)));

    function speak(c) {
      if (c.s) return snd.say(c.s.en);
      if (abc) return snd.sayLetter(c.w.letter).then(function () { if (!ctx.dead && cards[idx] === c) return snd.say(c.w.en); });
      return snd.say(c.w.en);
    }
    function show() {
      var c = cards[idx];
      var card;
      if (c.s) {
        card = h('div', { class: 'l-card sent' },
          h('div', { class: 'l-tag' }, '重点句子'),
          h('div', { class: 'l-sen' }, c.s.en),
          h('div', { class: 'l-zh' }, c.s.zh),
          h('div', { class: 'l-tap' }, '🔊 点一点，再听一遍'));
      } else if (abc) {
        card = h('div', { class: 'l-card abc' },
          h('div', { class: 'l-letter' }, h('b', null, c.w.letter), h('i', null, c.w.letter.toLowerCase())),
          h('div', { class: 'l-txt' },
            h('div', { class: 'l-row' }, TT.pic(c.w), h('div', null, h('div', { class: 'l-en' }, c.w.en), h('div', { class: 'l-zh' }, c.w.zh))),
            h('div', { class: 'l-tap' }, '🔊 点一点，再听一遍')));
        S.seen(ctx.p, c.w.id);
      } else {
        card = h('div', { class: 'l-card' + (unit.marked && c.w.core ? ' core' : '') },
          unit.marked && c.w.core ? h('div', { class: 'l-tag' }, '⭐ 重点词') : null,
          TT.pic(c.w),
          h('div', { class: 'l-txt' },
            h('div', { class: 'l-en' + (c.w.en.length > 14 ? ' long' : '') }, c.w.en),
            h('div', { class: 'l-zh' }, c.w.zh),
            h('div', { class: 'l-tap' }, '🔊 点一点，再听一遍')));
        S.seen(ctx.p, c.w.id);
      }
      card.addEventListener('click', function () { card.className = card.className.replace(' bump', '') + ' bump'; speak(c); });
      cardBox.innerHTML = '';
      cardBox.appendChild(card);
      count.textContent = (idx + 1) + ' / ' + cards.length;
      prev.style.visibility = idx === 0 ? 'hidden' : 'visible';
      next.textContent = idx === cards.length - 1 ? '学完啦 ✓' : '下一个 ▶';
      ctx.progress(idx / cards.length);
      ctx.later(function () { speak(c); }, 250);
    }
    function go(d) {
      if (idx + d < 0) return;
      if (idx + d >= cards.length) { ctx.finish({ stars: 3, correct: 0, total: 0 }); return; }
      idx += d;
      show();
    }
    if (ctx.level === 0) snd.sayZh('learn').then(function () { if (!ctx.dead) show(); }); else show();
    if (ctx.level === 0) cardBox.appendChild(h('div', { class: 'l-wait' }, '🐼'));
  }

  /* ================= 戳气球 ================= */
  function playBalloon(ctx) {
    var unit = ctx.unit, abc = unit.kind === 'abc';
    var n = abc ? unit.words.length * 2 : ctx.level === 0 ? 6 : 8;
    var ws = pickWords(ctx, abc ? unit.words.length : n);
    if (abc) ws = ws.concat(TT.shuffle(ws));
    var i = 0;
    function round() {
      if (i >= ws.length) return ctx.finish();
      ctx.progress(i / ws.length);
      var w = ws[i];
      var q;
      if (abc) q = letterQ(ctx, unit, w, i < unit.words.length ? 'a2L' : 'a2word');
      else q = wordQ(ctx, unit, w, ctx.level === 0 ? 'a2p' : (i % 2 === 0 ? 'a2p' : 'a2w'));
      askChoice(ctx, ctx.stage, q, 'balloon').then(function (first) {
        ctx.mark(w, first);
        i++;
        round();
      });
    }
    intro(ctx, 'balloon', round);
  }

  function intro(ctx, key, start) {
    if (ctx.level === 0) {
      var t = false;
      var go = function () { if (!t && !ctx.dead) { t = true; start(); } };
      snd.sayZh(key).then(go);
      ctx.later(go, 4000);
    } else start();
  }

  /* ================= 翻牌配对 ================= */
  function playMatch(ctx) {
    var unit = ctx.unit, abc = unit.kind === 'abc';
    var pairs = Math.min(ctx.level === 0 ? 4 : 6, unit.words.length);
    var ws = pickWords(ctx, pairs, ctx.level === 0 ? function (w) { return TT.hasPic(w); } : null);
    // 去重 (pickWords 词不够时会重复)
    var seen = {}; ws = ws.filter(function (w) { if (seen[w.id]) return false; seen[w.id] = 1; return true; });
    pairs = ws.length;
    var cards = [];
    ws.forEach(function (w) {
      if (abc) {
        cards.push({ w: w, face: h('span', { class: 't-letter' }, w.letter), say: 'L' });
        cards.push({ w: w, face: h('span', { class: 't-letter low' }, w.letter.toLowerCase()), say: 'W' });
      } else if (ctx.level === 0) {
        cards.push({ w: w, face: TT.pic(w) });
        cards.push({ w: w, face: TT.pic(w) });
      } else {
        cards.push({ w: w, face: TT.pic(w, ctx.level >= 2) });
        cards.push({ w: w, face: h('span', { class: 't-en' + (w.en.length > 9 ? ' long' : '') }, w.en) });
      }
    });
    cards = TT.shuffle(cards);
    var open = [], done = 0, mistakes = 0, busy = false;
    var grid = h('div', { class: 'm-grid c' + cards.length });
    cards.forEach(function (c) {
      c.el = h('button', { class: 'm-card' },
        h('span', { class: 'm-in' }, h('span', { class: 'm-back' }, '🐼'), h('span', { class: 'm-face' }, c.face)));
      if (TT.debug) c.el.setAttribute('data-id', c.w.id);
      c.el.addEventListener('click', function () { flip(c); });
      grid.appendChild(c.el);
    });
    ctx.stage.appendChild(h('div', { class: 'match' }, grid));

    function sayCard(c) {
      if (abc && c.say === 'L') return snd.sayLetter(c.w.letter);
      return snd.say(c.w.en);
    }
    function flip(c) {
      if (busy || c.open || c.done) return;
      c.open = true;
      c.el.className = 'm-card open';
      snd.fx('flip');
      sayCard(c);
      open.push(c);
      if (open.length < 2) return;
      var a = open[0], b = open[1];
      open = [];
      if (a.w === b.w) {
        a.done = b.done = true;
        done++;
        ctx.later(function () {
          a.el.className = b.el.className = 'm-card open done';
          snd.fx('ok');
          S.mark(ctx.p, a.w.id, true);
          ctx.progress(done / pairs);
          if (done === pairs) {
            ctx.later(function () {
              ctx.finish({ correct: pairs, total: pairs + mistakes, stars: mistakes <= pairs ? 3 : mistakes <= pairs * 2 ? 2 : 1 });
            }, 900);
          }
        }, 450);
      } else {
        mistakes++;
        busy = true;
        ctx.later(function () {
          a.open = b.open = false;
          a.el.className = b.el.className = 'm-card';
          busy = false;
        }, ctx.level === 0 ? 1500 : 1100);
      }
    }
    if (ctx.level === 0) {
      // 小小孩: 先全部翻开看 3 秒
      busy = true;
      cards.forEach(function (c) { c.el.className = 'm-card open'; });
      snd.sayZh('match');
      ctx.later(function () { cards.forEach(function (c) { c.el.className = 'm-card'; }); busy = false; }, 3200);
    }
  }

  /* ================= 打地鼠 ================= */
  function playMole(ctx) {
    var unit = ctx.unit, lv = ctx.level;
    var rounds = lv === 0 ? 6 : 8;
    var ws = pickWords(ctx, rounds, lv === 0 ? function (w) { return TT.hasPic(w); } : null);
    var stay = [4200, 3400, 2900, 2500][lv];
    var gap = lv === 0 ? 1500 : 1150;
    var i = -1, target = null, first = true, misses = 0, pool = [], pausing = true;
    var promptBox = h('div', { class: 'mo-prompt' });
    var holes = [];
    var field = h('div', { class: 'mo-field' });
    for (var k = 0; k < 6; k++) {
      var hole = { idx: k, mole: null };
      hole.el = h('div', { class: 'mo-hole' }, h('div', { class: 'mo-dirt' }));
      holes.push(hole);
      field.appendChild(hole.el);
    }
    ctx.stage.appendChild(h('div', { class: 'mole' }, promptBox, field));

    function nextRound() {
      i++;
      holes.forEach(clearHole);
      if (i >= ws.length) return ctx.finish();
      ctx.progress(i / ws.length);
      target = ws[i]; first = true; misses = 0;
      pool = distract(unit, target, 5, lv === 0 ? 'pic' : 'text', lv === 0);
      promptBox.innerHTML = '';
      var sayT = function () { return snd.say(target.en); };
      if (lv === 0) {
        promptBox.appendChild(speakerBtn(function () { sayT(); }, true));
        ctx.later(sayT, 250);
      } else {
        promptBox.appendChild(TT.pic(target, true));
        if (lv === 1) { promptBox.appendChild(speakerBtn(function () { sayT(); })); ctx.later(sayT, 250); }
      }
      pausing = false;
    }
    function clearHole(hole) {
      if (hole.mole) {
        clearTimeout(hole.mole.t);
        if (hole.mole.el.parentNode) hole.mole.el.parentNode.removeChild(hole.mole.el);
        hole.mole = null;
      }
    }
    function spawn() {
      if (pausing || !target) return;
      var free = holes.filter(function (x) { return !x.mole; });
      var up = holes.filter(function (x) { return x.mole; });
      if (!free.length || up.length >= 3) return;
      var targetUp = up.some(function (x) { return x.mole.w === target; });
      var w;
      if (!targetUp && (Math.random() < 0.5 || misses >= 2 || !pool.length)) { w = target; }
      else {
        var cand = pool.filter(function (x) { return !up.some(function (y) { return y.mole.w === x; }); });
        if (!cand.length) { if (targetUp) return; w = target; } else w = TT.pick(cand);
      }
      if (w !== target) misses++; else misses = 0;
      var hole = TT.pick(free);
      var body = lv === 0 ? TT.pic(w) : h('span', { class: 't-en' + (w.en.length > 9 ? ' long' : '') }, w.en);
      var el = h('div', { class: 'mo-mole', role: 'button' }, h('span', { class: 'mo-face' }, '🐹'), h('span', { class: 'mo-sign' }, body));
      if (TT.debug) el.setAttribute('data-ok', w === target ? '1' : '0');
      var mole = { w: w, el: el };
      el.addEventListener('click', function () { whack(hole, mole); });
      mole.t = ctx.later(function () {
        if (hole.mole !== mole) return;
        el.className += ' down';
        ctx.later(function () { if (hole.mole === mole) clearHole(hole); }, 260);
      }, stay);
      hole.mole = mole;
      hole.el.appendChild(el);
    }
    function whack(hole, mole) {
      if (pausing || mole.hit) return;
      mole.hit = true;
      if (mole.w === target) {
        pausing = true;
        mole.el.className += ' bonk';
        snd.fx('hit');
        ctx.later(function () { snd.fx('ok'); }, 120);
        ctx.mark(target, first);
        ctx.say(target.en, 2200).then(function () { ctx.later(nextRound, 300); });
      } else {
        first = false;
        mole.el.className += ' nope';
        snd.fx('bad');
        ctx.later(function () { if (hole.mole === mole) clearHole(hole); }, 420);
      }
    }
    ctx.every(spawn, gap);
    intro(ctx, 'mole', function () { nextRound(); ctx.later(spawn, 500); });
  }

  /* ================= 拼搭类 (拼单词 / 句子小火车) ================= */
  /* cfg: { head: 元素, slots:[{text, fixed}], extra:[干扰块], cls, speak } → Promise<出错次数> */
  function askBuild(ctx, area, cfg) {
    return new Promise(function (resolve) {
      var pos = 0, mistakes = 0, posMiss = 0, locked = false;
      var slotEls = cfg.slots.map(function (s) {
        return h('span', { class: 'b-slot' + (s.fixed ? ' fixed filled' : '') + (s.gap ? ' gap' : '') }, s.fixed ? s.text : '');
      });
      function skip() { while (pos < cfg.slots.length && cfg.slots[pos].fixed) pos++; }
      skip();
      var pieces = cfg.slots.filter(function (s) { return !s.fixed; }).map(function (s) { return { text: s.text }; })
        .concat((cfg.extra || []).map(function (t) { return { text: t, extra: true }; }));
      var order = TT.shuffle(pieces);
      // 避免洗牌后刚好就是正确顺序
      if (order.length > 2 && order.every(function (p, i) { return p === pieces[i]; })) order.reverse();
      var tray = h('div', { class: 'b-tray' });
      order.forEach(function (p) {
        p.el = h('button', { class: 'b-tile' }, p.text);
        p.el.addEventListener('click', function () { tap(p); });
        tray.appendChild(p.el);
      });
      function same(a, b) { return cfg.cls === 'spell' ? a.toLowerCase() === b.toLowerCase() : a === b; }
      function tap(p) {
        if (locked || p.used) return;
        var need = cfg.slots[pos];
        if (same(p.text, need.text)) {
          p.used = true;
          p.el.className = 'b-tile used';
          slotEls[pos].textContent = need.text;
          slotEls[pos].className += ' filled pop';
          snd.fx('tap');
          pos++; posMiss = 0;
          tray.querySelectorAll('.hint').forEach(function (x) { x.className = x.className.replace(' hint', ''); });
          skip();
          if (pos >= cfg.slots.length) {
            locked = true;
            snd.fx('ok');
            line.className += ' done';
            Promise.resolve(cfg.speak ? cfg.speak() : null).then(function () { ctx.later(function () { resolve(mistakes); }, 450); });
          }
        } else {
          mistakes++; posMiss++;
          snd.fx('bad');
          p.el.className = 'b-tile shake';
          ctx.later(function () { if (!p.used) p.el.className = 'b-tile'; }, 400);
          if (posMiss >= 2) {
            for (var i = 0; i < order.length; i++) {
              if (!order[i].used && same(order[i].text, need.text)) { ctx.later((function (el) { return function () { el.className = 'b-tile hint'; }; })(order[i].el), 420); break; }
            }
          }
        }
      }
      if (TT.debug) {
        // 测试用: 依次点出正确答案
        ctx.autoBuild = function () {
          var guard = 0;
          while (pos < cfg.slots.length && guard++ < 99) {
            var need = cfg.slots[pos].text;
            for (var i = 0; i < order.length; i++) if (!order[i].used && same(order[i].text, need)) { tap(order[i]); break; }
          }
        };
      }
      var line = h('div', { class: 'b-line' }, slotEls);
      area.innerHTML = '';
      area.appendChild(h('div', { class: 'build ' + cfg.cls }, cfg.head, line, tray));
    });
  }

  function playSpell(ctx) {
    var unit = ctx.unit, lv = ctx.level;
    var ws = pickWords(ctx, lv === 1 ? 5 : 6, function (w) { return spellable(w, lv); });
    var seen = {}; ws = ws.filter(function (w) { if (seen[w.id]) return false; seen[w.id] = 1; return true; });
    var i = 0;
    function round() {
      if (i >= ws.length) return ctx.finish();
      ctx.progress(i / ws.length);
      var w = ws[i];
      var sayW = function () { return ctx.say(w.en, 2500); };
      var slots = w.en.split('').map(function (ch, k) {
        if (!/[A-Za-z]/.test(ch)) return { text: ch === ' ' ? ' ' : ch, fixed: true, gap: ch === ' ' };
        return { text: ch, fixed: lv === 1 && k === 0 };
      });
      var extra = [];
      var nExtra = lv === 1 ? 0 : lv === 2 ? 2 : 3;
      var abc = 'abcdefghijklmnopqrstuvwxyz';
      while (extra.length < nExtra) {
        var c = abc.charAt(Math.floor(Math.random() * 26));
        if (w.en.toLowerCase().indexOf(c) < 0 && extra.indexOf(c) < 0) extra.push(c);
      }
      var head = h('div', { class: 'b-head' }, TT.pic(w, true), speakerBtn(function () { snd.say(w.en); }));
      ctx.later(function () { snd.say(w.en); }, 300);
      askBuild(ctx, ctx.stage, { head: head, slots: slots, extra: extra, cls: 'spell', speak: sayW }).then(function (m) {
        ctx.mark(w, m <= 1);
        i++;
        round();
      });
    }
    round();
  }

  function playSentence(ctx) {
    var unit = ctx.unit, lv = ctx.level;
    var ss = TT.shuffle(unit.sents.filter(function (s) { return buildable(s, lv); })).slice(0, 5);
    var i = 0;
    function round() {
      if (i >= ss.length) return ctx.finish();
      ctx.progress(i / ss.length);
      var s = ss[i];
      var slots = tokens(s).map(function (t) { return { text: t }; });
      var head = h('div', { class: 'b-head sent' },
        h('div', { class: 'b-zh' }, s.zh), speakerBtn(function () { snd.say(s.en); }));
      ctx.later(function () { snd.say(s.en); }, 300);
      askBuild(ctx, ctx.stage, { head: head, slots: slots, cls: 'sent', speak: function () { return ctx.say(s.en, 5000); } }).then(function (m) {
        ctx.total++;
        if (m <= 1) ctx.correct++;
        i++;
        round();
      });
    }
    round();
  }

  /* ================= 字母描红 ================= */
  function playTrace(ctx) {
    var unit = ctx.unit;
    var steps = [];
    unit.words.forEach(function (w) {
      steps.push({ w: w, ch: w.letter });
      steps.push({ w: w, ch: w.letter.toLowerCase() });
    });
    var i = 0;
    var head = h('div', { class: 't-head' });
    var wrap = h('div', { class: 't-wrap' });
    var meter = h('i');
    var clearBtn = h('button', { class: 'btn ghost', onclick: function () { snd.fx('tap'); if (cur) cur.reset(); } }, '↺ 重写');
    var skipBtn = h('button', { class: 'btn ghost', onclick: function () { snd.fx('tap'); if (cur && !cur.done) cur.win(); } }, '跳过 ▶');
    ctx.stage.appendChild(h('div', { class: 'trace' }, head, wrap,
      h('div', { class: 't-foot' }, h('div', { class: 't-meter' }, meter, h('span', null, '⭐')), h('div', { class: 't-btns' }, clearBtn, skipBtn))));
    var cur = null;

    function setup() {
      if (i >= steps.length) return ctx.finish({ stars: 3, correct: unit.words.length, total: unit.words.length });
      ctx.progress(i / steps.length);
      var st = steps[i];
      head.innerHTML = '';
      head.appendChild(h('div', { class: 't-aa' }, h('b', { class: st.ch === st.w.letter ? 'on' : '' }, st.w.letter), h('b', { class: st.ch !== st.w.letter ? 'on' : '' }, st.w.letter.toLowerCase())));
      head.appendChild(h('div', { class: 't-word' }, TT.pic(st.w), h('span', null, st.w.en)));
      head.appendChild(speakerBtn(function () { snd.sayLetter(st.w.letter).then(function () { if (!ctx.dead) snd.say(st.w.en); }); }));
      wrap.innerHTML = '';
      meter.style.width = '0%';
      cur = tracer(wrap, st.ch, function (f) { meter.style.width = Math.round(f * 100) + '%'; }, function () {
        snd.fx('star');
        S.seen(ctx.p, st.w.id);
        var p = st.ch === st.w.letter ? snd.sayLetter(st.w.letter) : snd.say(st.w.en);
        Promise.race([p, ctx.sleep(2500)]).then(function () { ctx.later(function () { i++; setup(); }, 500); });
      });
      if (TT.debug) ctx.autoTrace = function () { if (cur && !cur.done) cur.win(); };
      if (st.ch === st.w.letter) ctx.later(function () { snd.sayLetter(st.w.letter); }, 300);
    }

    /* 描红画板。
     * 注意: 不直接显示大画布 —— 部分旧版安卓 WebView 里, 面积超过 256×256 的画布(走显卡加速)会整块不显示。
     * 所以: 引导字母先画在不显示的画布上, 再转成图片显示; 手写的墨迹画在一格格的小画布上 (每格不超过 256×256)。 */
    function tracer(box, ch, onProgress, onDone) {
      var size = Math.floor(Math.min(box.clientWidth || 320, (box.clientHeight || 320), 460));
      if (size < 160) size = 240;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var N = Math.max(1, Math.ceil(size * dpr / 256));     // 每边几格
      size = Math.floor(size / N) * N;
      var px = Math.round(size * dpr);                      // 逻辑坐标的边长 (取样、落笔都用这个坐标)
      var cell = px / N, tp = Math.min(256, Math.ceil(cell)), cssCell = size / N;
      var off = h('canvas', { width: px, height: px });     // 不放进页面
      var bg = h('img', { class: 't-bg', alt: '', draggable: 'false', style: 'width:' + size + 'px;height:' + size + 'px' });
      var ink = h('div', { class: 't-ink', style: 'width:' + size + 'px;height:' + size + 'px' });
      var tiles = [];
      for (var ty = 0; ty < N; ty++) {
        for (var tx = 0; tx < N; tx++) {
          var tc = h('canvas', { width: tp, height: tp, style: 'left:' + (tx * cssCell) + 'px;top:' + (ty * cssCell) + 'px;width:' + cssCell + 'px;height:' + cssCell + 'px' });
          ink.appendChild(tc);
          tiles.push({ x: tx * cell, y: ty * cell, c: tc.getContext('2d') });
        }
      }
      /* 在所有碰得到 (x0,y0)-(x1,y1) 的格子上执行同一段绘制 */
      function paint(x0, y0, x1, y1, pad, fn) {
        var minX = Math.min(x0, x1) - pad, maxX = Math.max(x0, x1) + pad, minY = Math.min(y0, y1) - pad, maxY = Math.max(y0, y1) + pad;
        for (var i = 0; i < tiles.length; i++) {
          var t = tiles[i];
          if (maxX < t.x || minX > t.x + cell || maxY < t.y || minY > t.y + cell) continue;
          var sc = tp / cell;
          t.c.setTransform(sc, 0, 0, sc, -t.x * sc, -t.y * sc);
          fn(t.c);
        }
      }
      function wipe() {
        for (var i = 0; i < tiles.length; i++) { tiles[i].c.setTransform(1, 0, 0, 1, 0, 0); tiles[i].c.clearRect(0, 0, tp, tp); }
      }
      var holder = h('div', { class: 't-pad', style: 'width:' + size + 'px;height:' + size + 'px' }, bg, ink);
      box.appendChild(holder);
      var b = off.getContext('2d');
      var font = 'bold ' + Math.round(px * 0.74) + 'px "Arial Rounded MT Bold","Helvetica Neue","Nunito",Arial,sans-serif';
      // 字母位置: 尽量用真实包围盒居中
      b.font = font;
      var mt = b.measureText(ch);
      var x = (px - mt.width) / 2, y;
      if (mt.actualBoundingBoxAscent != null && mt.actualBoundingBoxDescent != null) {
        y = (px + mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2;
        if (mt.actualBoundingBoxLeft != null && mt.actualBoundingBoxRight != null) x = (px - (mt.actualBoundingBoxRight - mt.actualBoundingBoxLeft)) / 2 + mt.actualBoundingBoxLeft;
      } else {
        y = /[gjpqy]/.test(ch) ? px * 0.62 : /[a-z]/.test(ch) && !/[bdfhklt]/.test(ch) ? px * 0.72 : px * 0.77;
      }
      function drawGuide(done) {
        b.clearRect(0, 0, px, px);
        b.font = font;
        b.textBaseline = 'alphabetic';
        b.fillStyle = done ? '#06d6a0' : '#e9eef6';
        b.fillText(ch, x, y);
        if (!done) {
          b.lineWidth = Math.max(2, px * 0.008);
          b.strokeStyle = '#9fb3c8';
          if (b.setLineDash) b.setLineDash([px * 0.02, px * 0.018]);
          b.strokeText(ch, x, y);
        }
        try { bg.src = off.toDataURL('image/png'); } catch (e) {}
      }
      drawGuide(false);
      // 取样点
      var pts = [], step = Math.max(4, Math.round(px / 34));
      var data = b.getImageData(0, 0, px, px).data;
      for (var yy = step >> 1; yy < px; yy += step) {
        for (var xx = step >> 1; xx < px; xx += step) {
          var di = (yy * px + xx) * 4;
          // 浅色填充区域: 底色 #e9eef6
          if (data[di + 3] > 200 && data[di] > 200) pts.push({ x: xx, y: yy, hit: false });
        }
      }
      var R = px * 0.075, hitN = 0, need = ctx.level === 0 ? 0.7 : 0.8;
      var api = { done: false };
      var hue = Math.floor(Math.random() * 360), last = null, down = false;
      function cover(cx2, cy2) {
        for (var q = 0; q < pts.length; q++) {
          var p = pts[q];
          if (!p.hit && Math.abs(p.x - cx2) < R && Math.abs(p.y - cy2) < R && (p.x - cx2) * (p.x - cx2) + (p.y - cy2) * (p.y - cy2) < R * R) { p.hit = true; hitN++; }
        }
      }
      function pos(e) {
        var r = ink.getBoundingClientRect();
        var t = e.touches && e.touches.length ? e.touches[0] : e;
        return { x: (t.clientX - r.left) * (px / r.width), y: (t.clientY - r.top) * (px / r.height) };
      }
      function start(e) { if (api.done) return; e.preventDefault(); down = true; last = pos(e); dot(last); }
      function move(e) {
        if (!down || api.done) return;
        e.preventDefault();
        var p = pos(e), from = last;
        hue = (hue + 3) % 360;
        paint(from.x, from.y, p.x, p.y, px * 0.05, function (k) {
          k.lineCap = 'round'; k.lineJoin = 'round';
          k.lineWidth = px * 0.085;
          k.strokeStyle = 'hsl(' + hue + ',85%,60%)';
          k.beginPath(); k.moveTo(from.x, from.y); k.lineTo(p.x, p.y); k.stroke();
        });
        // 两点之间插值, 快速划过也算
        var dx = p.x - last.x, dy = p.y - last.y, dist = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(dist / (R * 0.6)));
        for (var s = 1; s <= n; s++) cover(last.x + dx * s / n, last.y + dy * s / n);
        last = p;
        check();
      }
      function dot(p) {
        paint(p.x, p.y, p.x, p.y, px * 0.05, function (k) {
          k.fillStyle = 'hsl(' + hue + ',85%,60%)';
          k.beginPath(); k.arc(p.x, p.y, px * 0.042, 0, Math.PI * 2); k.fill();
        });
        cover(p.x, p.y); check();
      }
      function end() { down = false; }
      function check() {
        var f = pts.length ? hitN / pts.length : 1;
        onProgress(Math.min(1, f / need));
        if (f >= need) api.win();
      }
      api.win = function () {
        if (api.done) return;
        api.done = true;
        onProgress(1);
        wipe();
        drawGuide(true);
        holder.className += ' ok';
        onDone();
      };
      api.reset = function () {
        if (api.done) return;
        wipe();
        pts.forEach(function (p) { p.hit = false; });
        hitN = 0; onProgress(0);
      };
      if (window.PointerEvent) {
        ink.addEventListener('pointerdown', function (e) { try { ink.setPointerCapture(e.pointerId); } catch (er) {} start(e); });
        ink.addEventListener('pointermove', move);
        ink.addEventListener('pointerup', end);
        ink.addEventListener('pointercancel', end);
      } else {
        ink.addEventListener('touchstart', start, { passive: false });
        ink.addEventListener('touchmove', move, { passive: false });
        ink.addEventListener('touchend', end);
        ink.addEventListener('mousedown', start);
        ink.addEventListener('mousemove', move);
        window.addEventListener('mouseup', end);
      }
      return api;
    }
    if (ctx.level === 0) snd.sayZh('trace');
    // 等布局完成再量尺寸
    ctx.later(setup, 60);
  }

  /* ================= 打怪闯关 ================= */
  var MONSTERS = ['👾', '🐲', '🦖', '🐙', '👹', '🤖', '👻', '🦂'];
  function buildQuiz(ctx, unit, n) {
    var lv = ctx.level, qs = [];
    if (unit.kind === 'abc') {
      var ws0 = TT.shuffle(unit.words);
      var types = ['a2L', 'l2low', 'a2word'];
      for (var a = 0; a < n; a++) qs.push(letterQ(ctx, unit, ws0[a % ws0.length], types[a % 3]));
      return qs;
    }
    var nSent = lv >= 2 && unit.sents.length >= 3 ? (lv === 2 ? 2 : 3) : 0;
    var ws = pickWords(ctx, n - nSent);
    var mix = MIX[lv];
    ws.forEach(function (w, i) {
      var t = mix[i % mix.length];
      if ((t === 'a2p' || t === 'w2p') && lv === 0 && !TT.hasPic(w)) t = 'a2p';
      qs.push(wordQ(ctx, unit, w, t));
    });
    TT.shuffle(unit.sents).slice(0, nSent).forEach(function (s, i) {
      var q = sentQ(ctx, unit, s, lv >= 3 && i % 2 ? 'z2s' : 'sa2z');
      if (q) qs.push(q);
    });
    return TT.shuffle(qs);
  }

  function playBoss(ctx) {
    var unit = ctx.unit, lv = ctx.level;
    var n = lv === 0 ? 6 : lv === 1 ? 8 : 10;
    var qs = buildQuiz(ctx, unit, n);
    var hearts = lv === 0 ? 0 : lv === 1 ? 4 : 3, left = hearts;
    var mon = h('div', { class: 'bo-mon' }, TT.emojiOK(MONSTERS[(unit.no - 1) % MONSTERS.length]) ? MONSTERS[(unit.no - 1) % MONSTERS.length] : '👾');
    var hp = h('i');
    var area = h('div', { class: 'bo-q' });
    ctx.stage.appendChild(h('div', { class: 'boss' },
      h('div', { class: 'bo-top' }, mon, h('div', { class: 'bo-hp' }, hp)), area));
    function drawHearts() {
      ctx.side.innerHTML = '';
      for (var k = 0; k < hearts; k++) ctx.side.appendChild(h('span', { class: 'heart' + (k < left ? '' : ' off') }, '❤️'));
    }
    drawHearts();
    var i = 0;
    function round() {
      hp.style.width = Math.round((1 - i / qs.length) * 100) + '%';
      ctx.progress(i / qs.length);
      if (i >= qs.length) {
        mon.className = 'bo-mon dead';
        snd.fx('whoosh');
        return ctx.later(function () { ctx.finish(); }, 800);
      }
      var q = qs[i];
      askChoice(ctx, area, q).then(function (first) {
        if (q.word) ctx.mark(q.word, first); else { ctx.total++; if (first) ctx.correct++; }
        if (!first && hearts) {
          left--;
          drawHearts();
          if (left <= 0) {
            mon.className = 'bo-mon flee';
            return ctx.later(function () { ctx.finish({ stars: 0, lost: true }); }, 700);
          }
        }
        mon.className = 'bo-mon hit';
        snd.fx('hit');
        ctx.later(function () { mon.className = 'bo-mon'; }, 400);
        i++;
        ctx.later(round, 350);
      });
    }
    intro(ctx, 'boss', round);
  }

  /* ================= 每日复习 ================= */
  G.reviewPool = function (p) {
    var today = TT.dayNo();
    var due = [], rest = [];
    Object.keys(p.w).forEach(function (id) {
      var ent = TT.findWord(id, p);
      if (!ent) return;
      var rec = p.w[id];
      (S.isDue(rec, today) ? due : rest).push({ ent: ent, rec: rec });
    });
    return { due: due, rest: rest };
  };

  function playReview(ctx) {
    var pool = G.reviewPool(ctx.p);
    var byBox = function (a, b) { return a.rec[0] - b.rec[0] || a.rec[1] - b.rec[1]; };
    var list = TT.shuffle(pool.due).sort(byBox).slice(0, 10);
    if (list.length < 10) list = list.concat(TT.shuffle(pool.rest).sort(byBox).slice(0, 10 - list.length));
    list = TT.shuffle(list);
    var eaten = h('div', { class: 'rv-eaten' });
    var panda = h('div', { class: 'rv-panda' }, '🐼');
    var area = h('div', { class: 'bo-q' });
    ctx.stage.appendChild(h('div', { class: 'boss review' }, h('div', { class: 'bo-top' }, panda, eaten), area));
    var i = 0;
    function round() {
      ctx.progress(i / list.length);
      if (i >= list.length) return ctx.finish();
      var ent = list[i].ent, unit = ent.unit, w = ent.word;
      var lv = TT.levelOf(unit.book.stage);
      var saved = ctx.level; ctx.level = lv;
      var q;
      if (unit.kind === 'abc') q = letterQ(ctx, unit, w, TT.pick(['a2L', 'l2low', 'a2word']));
      else {
        var t = TT.pick(MIX[lv]);
        q = wordQ(ctx, unit, w, t);
      }
      askChoice(ctx, area, q).then(function (first) {
        ctx.level = saved;
        ctx.mark(w, first);
        if (first) { eaten.appendChild(h('span', null, '🎋')); panda.className = 'rv-panda yum'; ctx.later(function () { panda.className = 'rv-panda'; }, 500); }
        i++;
        ctx.later(round, 300);
      });
    }
    round();
  }

  var PLAY = { learn: playLearn, trace: playTrace, balloon: playBalloon, match: playMatch, mole: playMole, spell: playSpell, sentence: playSentence, boss: playBoss };

  /* 开始一个单元活动 */
  G.run = function (root, unit, act, p, hooks) {
    if (live) live.destroy();
    var level = TT.levelOf(unit.book.stage);
    var acts = G.activities(unit, level);
    var ni = acts.indexOf(act) + 1;
    var nextId = ni > 0 && ni < acts.length ? acts[ni] : null;
    var ctx = new Shell(root, {
      unit: unit, p: p, level: level, act: act,
      onExit: hooks.exit, onAgain: hooks.again,
      next: nextId ? G.ACT[nextId] : null,
      onNext: function () { hooks.next(nextId); }
    });
    live = ctx;
    PLAY[act](ctx);
    return ctx;
  };
  G.runReview = function (root, p, hooks) {
    if (live) live.destroy();
    var ctx = new Shell(root, { p: p, level: TT.levelOf(p.stage), act: 'review', onExit: hooks.exit, onAgain: hooks.again });
    live = ctx;
    playReview(ctx);
    return ctx;
  };
  /* 给别的玩法用的空外壳 (出国旅游的剧情和听力题, 见 js/travel/play.js)。
   * opts 多一个 extra(r): 结算卡片上额外显示的内容 */
  G.shell = function (root, opts) {
    if (live) live.destroy();
    live = new Shell(root, opts);
    return live;
  };
  G.stop = function () { if (live) live.destroy(); };
  G.live = function () { return live; };
})();
