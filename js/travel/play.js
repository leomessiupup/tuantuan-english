/* 团团英语岛 · 出国旅游 — 剧情引擎
 * T.story  画面式的对话闯关 (剧本在 scenes.js, 画面在 art-scenes.js)
 * T.quiz   听懂挑战: 只听声音, 选意思 */
(function () {
  var TT = window.TT, h = TT.h, S = TT.store, snd = TT.snd, G = TT.game, T = TT.travel, A = T.art;
  var FAST = /[?&]fast=1/.test(location.search);        // 自动化测试用, 见 audio.js
  function ms(n) { return FAST ? Math.min(n, 15) : n; }

  /* ---------- 存档: p.trip ---------- */
  T.state = function (p) {
    var t = p.trip && typeof p.trip === 'object' ? p.trip : (p.trip = {});
    if (!T.trips[t.cur]) t.cur = 'th';
    if (t.me !== 'm') t.me = 'f';              // 我是女生 / 男生: 决定泰语说 卡 / 卡普, 和谁来念“你”的台词
    if (t.zh == null) t.zh = true;             // 选项下面显示中文
    if (t.acc !== 'std') t.acc = 'local';      // 当地口音 / 标准音
    T.tripList.forEach(function (k) {
      var x = t[k] && typeof t[k] === 'object' ? t[k] : (t[k] = {});
      if (!T.trips[k].cities.some(function (c) { return c.id === x.city; })) x.city = T.trips[k].cities[0].id;
      if (!x.stamps || typeof x.stamps !== 'object') x.stamps = {};
    });
    return t;
  };
  T.unitKey = function (trip, sid) { return 'travel-' + trip + '/' + sid; };
  T.cityOf = function (trip, id) { var c = null; T.trips[trip].cities.forEach(function (x) { if (x.id === id) c = x; }); return c || T.trips[trip].cities[0]; };

  /* ---------- 一句话 ---------- */
  T.line = function (src, voice, trip, city) {
    var p = T.split(src);
    if (p.key) {
      var q = T.local(trip, p.key, T.genderOf(voice));
      return { lang: trip, key: p.key, text: q.text, rom: q.rom, say: q.say, zh: q.zh, en: q.en, x: q.x, note: p.note, val: p.val, clip: T.clip(trip + '_' + voice, q.text) };
    }
    var t = T.fillVars(p.en, trip, city), std = voice.indexOf('en_') === 0;
    return { lang: 'en', text: t, zh: T.fillVars(p.zh, trip, city), note: p.note, val: p.val, clip: T.clip(std ? voice : trip + '_' + voice, t), std: std ? null : T.clip(T.stdVoice(voice), t) };
  };
  T.myLine = function (src, trip, city, g) { return T.line(src, (src.charAt(0) === '@' ? 'me' : 'en_me') + (g === 'm' ? 'm' : 'f'), trip, city); };
  T.sayLine = function (l, acc, rate) { return snd.clip(acc === 'std' && l.std ? l.std : l.clip, l.text, l.lang, rate); };

  /* 一个场景里出现的全部对白 → [{ line, who, mine }] (复习清单和听力题都用它) */
  T.linesOf = function (trip, sid, city, g) {
    var sc = T.sceneById[sid], out = [], seen = {};
    function add(src, v, who) {
      var l = v ? T.line(src, v, trip, city) : T.myLine(src, trip, city, g);
      var k = (v ? 'n' : 'm') + l.text;
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ line: l, who: who, mine: !v });
    }
    sc.steps.forEach(function (s) {
      if (s.only && s.only !== trip) return;
      var c = sc.cast[s.who || 'a'];
      if (s.npc) add(s.npc, c.v, c);
      if (s.say) add(s.say, null);
      if (s.self) add(s.self, null);
      if (s.t === 'reply') add(s.ok, null);
      if (s.t === 'free') s.opts.forEach(function (o) { add(o, null); });
      if (s.then) add(s.then, c.v, c);
      if (s.price) add('@' + s.price, c.v, c);
      if (s.seq) s.seq.forEach(function (k) { add('@' + k, c.v, c); });
      if (s.me) add(s.me, null);
    });
    return out;
  };

  /* 提前把接下来要用的声音取回来 (网页版), 点下去就能立刻播放 */
  var fetched = {};
  T.preload = function (ids) {
    if (FAST || !/^https?:$/.test(location.protocol) || !window.fetch) return;
    ids.forEach(function (id) {
      if (fetched[id] || !TT.audioManifest || !TT.audioManifest[id]) return;
      fetched[id] = 1;
      try { window.fetch('audio/' + id + '.m4a' + (TT.audioRev ? '?v=' + TT.audioRev : '')).catch(function () { fetched[id] = 0; }); } catch (e) {}
    });
  };

  /* 当地文字 + 罗马音 + 谐音 */
  function textEls(l, big) {
    if (l.lang === 'en') return [h('div', { class: 'tt-en' + (l.text.length > 46 ? ' long' : '') }, l.text)];
    return [h('div', { class: 'tt-loc' + (big ? ' big' : '') + (l.text.length > 22 ? ' long' : ''), lang: l.lang }, l.text),
      h('div', { class: 'tt-say' }, h('b', null, l.say), l.rom ? h('i', null, l.rom) : null)];
  }
  T.textEls = textEls;

  /* ================= 剧情 ================= */
  T.story = function (root, p, trip, sid, hooks) {
    var sc = T.sceneById[sid], tr = T.trips[trip], set = T.state(p), my = set[trip];
    var vars = {}, states = [], steps, n, over = false;
    var idx = T.scenes.indexOf(sc), nextSc = T.scenes[idx + 1];
    var ctx = G.shell(root, {
      unit: { id: sid, book: { id: 'travel-' + trip } }, p: p, level: 2, act: 'story',
      onExit: hooks.exit, onAgain: hooks.again,
      next: nextSc ? { icon: T.emo(nextSc.i, '▶'), name: nextSc.zh } : null,
      onNext: function () { hooks.next(nextSc.id); },
      extra: function (r) { return resultExtra(r); }
    });
    ctx.el.style.setProperty('--c1', tr.c1);
    ctx.el.style.setProperty('--c2', tr.c2);

    var zhBtn = h('button', { class: 'st-zh' + (set.zh ? ' on' : ''), 'aria-label': '显示中文', onclick: function () {
      snd.fx('tap'); set.zh = !set.zh; S.touch();
      zhBtn.className = 'st-zh' + (set.zh ? ' on' : '');
      story.className = 'story' + (set.zh ? '' : ' nozh');
    } }, '中');
    ctx.side.appendChild(zhBtn);
    var art = h('div', { class: 'st-art' }), word = h('div', { class: 'st-word' }), panel = h('div', { class: 'st-panel' });
    var stageEl = h('div', { class: 'st-scene' }, art, word);
    var story = h('div', { class: 'story' + (set.zh ? '' : ' nozh') }, stageEl, panel);
    ctx.stage.appendChild(story);
    /* 竖屏: 选项放不下时, 让画面矮一点 (最矮留三成), 免得第三个选项藏在屏幕外面 */
    var fitT = null;
    function fit() {
      if (fitT) return;
      fitT = ctx.later(function () {
        fitT = null;
        var H = story.clientHeight, last = panel.lastChild;
        if (!last || !H) return;
        if (story.clientWidth > H) { stageEl.style.flexBasis = ''; return; }
        var need = last.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + panel.scrollTop + 8;
        stageEl.style.flexBasis = '';
        var base = parseFloat(getComputedStyle(stageEl).flexBasis) / 100 * H;
        if (need > H - base) stageEl.style.flexBasis = Math.max(H * 0.28, H - need).toFixed(0) + 'px';
      }, 0);
    }

    /* ---------- 画面 ---------- */
    var svg;
    function each(sel, fn) { var l = svg.querySelectorAll(sel), i; for (i = 0; i < l.length; i++) fn(l[i]); }
    function draw() {
      art.innerHTML = A.scene(sid, trip, my.city);
      svg = art.firstChild;
      svg.addEventListener('click', onTap);
      states.forEach(apply);
    }
    function apply(s) {
      svg.classList.add('on-' + s);
      each('.st-' + s, function (e) { e.classList.add('show'); });
      each('.un-' + s, function (e) { e.classList.add('gone'); });
    }
    function setState(s) {
      if (!s || states.indexOf(s) >= 0) return;
      states.push(s);
      apply(s);
      if (REACT[s]) REACT[s]();
    }
    function pose(who, name, back) {
      each('[data-who="' + who + '"]', function (e) { e.setAttribute('data-pose', name); });
      if (back) ctx.later(function () { pose(who, 'rest'); }, back);
    }
    var greet = trip === 'th' ? 'wai' : 'wave';
    var gives = function () { pose('a', 'give', 2200); pose('b', 'give', 2200); snd.fx('star'); };
    var REACT = {
      hello: function () { pose('a', greet, 2600); }, tickets: gives, pass: gives, notes: gives, dish: gives, pill: gives, found: gives,
      arms: function () { pose('me', 'up', 2600); }, tray: function () { pose('me', 'give', 1200); }, buy: function () { pose('me', 'up', 1800); snd.fx('coin'); },
      stamp: function () { ctx.later(function () { snd.fx('hit'); }, ms(420)); }, flash: function () { snd.fx('flip'); }, scan: function () { snd.fx('whoosh'); },
      fly: function () { snd.fx('whoosh'); }, binned: function () { snd.fx('hit'); }, drive: function () { snd.fx('whoosh'); }, back: function () { pose('a', 'wave', 2600); },
      granny: function () { pose('c', 'wave', 1600); }, tourist: function () { pose('b', 'wave', 1600); }, yum: function () { pose('me', 'up', 1800); }, walk: function () { snd.fx('whoosh'); }
    };
    function jump(who) { each('.npc-' + who + ' .np', function (e) { bounce(e, 'hop'); }); }
    function bounce(e, cls) { e.classList.remove(cls); if (e.getBoundingClientRect) e.getBoundingClientRect(); e.classList.add(cls); ctx.later(function () { e.classList.remove(cls); }, 700); }

    /* ---------- 说话 (嘴会动) ---------- */
    var talkNo = 0;
    function hush() {
      each('.talk', function (e) { e.classList.remove('talk'); });
      ['a', 'b', 'c', 'n', 'me'].forEach(function (w) { svg.classList.remove('talk-' + w); });
    }
    function speak(l, who, rate) {
      var no = ++talkNo;
      hush();
      each('[data-who="' + who + '"]', function (e) { e.classList.add('talk'); });
      svg.classList.add('talk-' + who);
      if (who === 'me' && (l.key === 'hello' || l.key === 'thanks' || l.key === 'goodnight' || l.key === 'seeyou')) pose('me', greet, 1900);
      return T.sayLine(l, set.acc, rate).then(function (ok) { if (no === talkNo && !ctx.dead) hush(); return ok; });
    }

    /* ---------- 点画面: 听单词 / 完成“点一点” ---------- */
    var want = null, wordT = null;
    function spotLine(id) { var v = T.by(sc.spots[id], trip); return v ? T.line(v, v.charAt(0) === '@' ? 'f1' : 'en_f1', trip, my.city) : null; }
    function onTap(e) {
      var el = e.target.closest ? e.target.closest('[data-t]') : null;
      if (!el || ctx.dead || over) return;
      var id = el.getAttribute('data-t');
      if (want && want.hit(id, el)) return;
      var l = spotLine(id);
      if (!l) { if (want) want.miss(null); return; }
      bounce(el, 'poke');
      snd.fx('pop');
      word.innerHTML = '';
      word.appendChild(h('b', { lang: l.lang }, l.text));
      if (l.say) word.appendChild(h('i', null, l.say));
      word.appendChild(h('span', null, l.zh));
      word.className = 'st-word show';
      if (wordT) clearTimeout(wordT);
      wordT = ctx.later(function () { word.className = 'st-word'; }, 2600);
      if (want) want.miss(l);
      if (canWord()) { talkNo++; hush(); T.sayLine(l, 'local'); }
    }
    var busy = false;                       // 正在念关键台词时, 点画面只弹单词, 不打断声音
    function canWord() { return !busy; }

    /* ---------- 对话气泡 ---------- */
    function nameOf(who) { return who === 'me' ? '你' : sc.cast[who].name; }
    function bubble(l, who, o) {
      o = o || {};
      var zh = h('div', { class: 'tb-z' }, l.zh);
      var txt = h('div', { class: 'tb-t' }, textEls(l, true));
      var tools = h('div', { class: 'tb-tools' });
      var el = h('div', { class: 'tb ' + (who === 'me' ? 'mine' : 'npcs') + (o.listen ? ' wait' : '') },
        h('div', { class: 'tb-h' }, h('span', { class: 'tb-n' }, nameOf(who)), tools),
        h('div', { class: 'tb-b' }, h('div', { class: 'tb-dots' }, h('i'), h('i'), h('i')), txt, zh));
      var b = { el: el, shown: false };
      b.play = function (rate) {
        stopAuto();
        el.classList.add('on');
        return speak(l, who, rate).then(function (ok) { el.classList.remove('on'); el.classList.remove('wait'); return ok; });
      };
      b.reveal = function () { el.classList.remove('wait'); el.classList.add('open'); b.shown = true; };
      function tool(cls, label, text, fn) { var t = h('button', { class: 'tb-i ' + cls, 'aria-label': label, onclick: function () { snd.fx('tap'); fn(t); } }, text); tools.appendChild(t); return t; }
      if (l.std) tool('acc', '切换口音', set.acc === 'std' ? '标准音' : '当地口音', function (t) { set.acc = set.acc === 'std' ? 'local' : 'std'; S.touch(); t.textContent = set.acc === 'std' ? '标准音' : '当地口音'; b.play(); });
      if (who !== 'me' && !o.secret) tool('zh', '看中文', '中文', function () { if (el.classList.contains('open')) el.classList.remove('open'); else el.classList.add('open'); });
      tool('slow', '慢速', '🐢', function () { b.play(0.68); });
      tool('again', '再听一遍', '🔊', function () { b.play(); });
      return b;
    }

    /* ---------- 面板 ---------- */
    function clear() { stopAuto(); panel.innerHTML = ''; panel.scrollTop = 0; }
    function put(list) { for (var i = 0; i < list.length; i++) if (list[i]) panel.appendChild(list[i]); }
    function add() { put(arguments); fit(); }
    function askEl(t, cls) { return t ? h('div', { class: 'st-ask' + (cls ? ' ' + cls : '') }, T.fillVars(t, trip, my.city)) : null; }
    function hintBox() {
      var el = h('div', { class: 'st-hint' });
      return { el: el, show: function (t) { el.textContent = t; el.className = 'st-hint show'; fit(); } };
    }
    function confuse(who) { var q = h('div', { class: 'st-q' }, '？'); word.parentNode.appendChild(q); ctx.later(function () { if (q.parentNode) q.parentNode.removeChild(q); }, 900); if (who) each('.npc-' + who + ' .np', function (e) { bounce(e, 'shakey'); }); }

    /* “继续”按钮: 没有小贴士时会自己倒数前进, 点了重听就停住 */
    var autoT = null, autoEl = null;
    function stopAuto() { if (autoT) { clearTimeout(autoT); autoT = null; } if (autoEl) { autoEl.classList.remove('run'); autoEl = null; } }
    function goOn(tip, auto) {
      return new Promise(function (res) {
        var done = false;
        function go() { if (done || ctx.dead) return; done = true; stopAuto(); res(); }
        var btn = h('button', { class: 'btn primary st-next', onclick: function () { snd.fx('tap'); go(); } }, h('i'), h('span', null, '继续 ▶'));
        put([tip ? h('div', { class: 'st-tip' }, h('b', null, '💡'), h('span', null, tip)) : null, btn]);
        ctx.later(function () { panel.scrollTop = panel.scrollHeight; }, ms(60));
        if (!tip && auto) {
          autoEl = btn;
          btn.firstChild.style.animationDuration = auto + 'ms';
          btn.classList.add('run');
          autoT = ctx.later(go, ms(auto));
        }
      });
    }

    /* 先听对方说 */
    function listen(b) { if (!b) return Promise.resolve(); busy = true; return b.play().then(function () { busy = false; }); }

    /* 通用选择: opts [{ ok, body, cls, hint, line }] → { first, x } */
    function choose(o) {
      return new Promise(function (resolve) {
        var first = true, lock = false, wrongs = 0, els = [];
        clear();
        var b = o.line ? bubble(o.line, o.who || 'a', { listen: true, secret: o.secret }) : null;
        var hint = hintBox();
        var box = h('div', { class: 'st-opts ' + (o.cls || 'rows') });
        o.opts.forEach(function (x) {
          var btn = h('button', { class: 'so' + (x.cls ? ' ' + x.cls : '') }, x.body);
          if (x.line) btn.appendChild(h('span', { class: 'so-sp', role: 'button', 'aria-label': '听一听', onclick: function (e) { e.stopPropagation(); if (lock) return; stopAuto(); talkNo++; hush(); T.sayLine(x.line, 'local'); } }, '🔊'));
          if (TT.debug) btn.setAttribute('data-ok', x.ok ? '1' : '0');
          btn.addEventListener('click', function () {
            if (lock || btn.disabled) return;
            if (x.ok) {
              lock = true;
              btn.classList.add('right');
              box.classList.add('done');
              snd.fx('ok');
              if (b) b.reveal();
              resolve({ first: first, x: x, b: b, btn: btn });
              return;
            }
            first = false; wrongs++;
            btn.classList.add('wrong'); btn.disabled = true;
            snd.fx('bad');
            confuse(o.who || 'a');
            hint.show(x.hint || '再听一遍，想一想。');
            if (b && !x.keep) ctx.later(function () { if (!lock) b.play(wrongs > 1 ? 0.75 : 1); }, ms(900));
            if (wrongs >= 2 || o.opts.length - wrongs <= 1) els.forEach(function (q, i) { if (o.opts[i].ok) q.classList.add('hint'); });
          });
          els.push(btn);
          box.appendChild(btn);
        });
        add(b && b.el, askEl(o.ask), hint.el, box);
        listen(b);
      });
    }

    /* 我说的话作为选项 */
    function myOpt(src, ok) {
      var l = T.myLine(src, trip, my.city, set.me);
      var hint = l.note || (l.key ? '“' + l.say + '”的意思是：' + l.zh : '');
      return { ok: ok, line: l, hint: hint, cls: 'say', body: optBody(l) };
    }
    /* 选项里的一句话: 当地话把谐音和中文排在同一行, 三个选项一屏才放得下 */
    function optBody(l) {
      if (l.lang === 'en') return [h('span', { class: 'so-t' }, textEls(l)), h('span', { class: 'so-z' }, l.zh)];
      return [h('div', { class: 'tt-loc' + (l.text.length > 22 ? ' long' : ''), lang: l.lang }, l.text), h('div', { class: 'tt-say' }, h('b', null, l.say), h('span', { class: 'so-z in' }, l.zh))];
    }
    /* 选对之后: 团团把这句话说出来 */
    function iSay(l, keep) {
      if (!keep) { clear(); }
      var b = bubble(l, 'me', {});
      b.reveal();
      add(b.el);
      if (l.lang === 'en' && !/[!！]$/.test(l.text)) pose('me', 'wave', 1300);
      busy = true;
      return b.play().then(function () { busy = false; return b; });
    }
    function npcSays(src, who, keep) {
      if (!keep) clear();
      var l = T.line(src, sc.cast[who].v, trip, my.city), b = bubble(l, who, { listen: true });
      add(b.el);
      jump(who);
      busy = true;
      return b.play().then(function () { busy = false; b.reveal(); return b; });
    }
    function ta(s) { var c = sc.cast[s.who || 'a']; return T.genderOf(c.v) === 'm' ? '他' : '她'; }
    function npcLine(s) { return s.npc ? T.line(s.npc, sc.cast[s.who || 'a'].v, trip, my.city) : null; }
    function tipOf(s) { return s.tip ? T.fillVars(T.by(s.tip, trip), trip, my.city) : null; }
    function alive(fn) { return function (v) { if (ctx.dead) return new Promise(function () {}); return fn(v); }; }

    /* ---------- 各种步骤 ---------- */
    var K = {
      /* 选一句话回答 */
      reply: function (s) {
        var who = s.who || 'a';
        return choose({ line: npcLine(s), who: who, ask: s.ask || '你该怎么回答？', opts: TT.shuffle([myOpt(s.ok, true)].concat(s.no.map(function (x) { return myOpt(x, false); }))) }).then(alive(function (r) {
          ctx.mark(null, r.first);
          return ctx.sleep(ms(420)).then(function () { return iSay(r.x.line); }).then(alive(function () {
            jump(who); setState(s.fx);
            if (s.then) return ctx.sleep(ms(250)).then(function () { return npcSays(s.then, who, true); });
          })).then(alive(function () { return goOn(tipOf(s), 1500); }));
        }));
      },
      /* 都对, 只是选择不同 */
      free: function (s) {
        var opts = s.opts.map(function (x) { return myOpt(x, true); });
        if (s.set === 'dish') opts.forEach(function (o, i) { o.body.unshift(h('span', { class: 'so-dish', html: '<svg viewBox="-42 -42 84 46">' + A.dish(trip, i + 1) + '</svg>' })); o.cls += ' hasdish'; });
        return choose({ line: npcLine(s), who: s.who, ask: s.ask || '选哪个都可以，说出你想要的。', opts: opts }).then(alive(function (r) {
          vars[s.set] = r.x.line.val;
          return ctx.sleep(ms(350)).then(function () { return iSay(r.x.line); }).then(alive(function () {
            setState(s.set + '-' + r.x.line.val);
            setState(s.fx);
            jump(s.who || 'a');
            return goOn(tipOf(s), 1300);
          }));
        }));
      },
      /* 听懂他的意思 */
      mean: function (s) {
        var l = npcLine(s);
        return choose({
          line: l, who: s.who, secret: true, ask: s.ask || (sc.cast[s.who || 'a'].look === 'speaker' ? '广播在说什么？' : ta(s) + '是什么意思？'),
          opts: TT.shuffle([{ ok: true, body: s.ok, cls: 'zhopt' }].concat(s.no.map(function (x) { return { ok: false, body: x, cls: 'zhopt' }; })))
        }).then(alive(function (r) {
          ctx.mark(null, r.first);
          setState(s.fx);
          jump(s.who || 'a');
          return ctx.sleep(ms(500)).then(function () { return l.lang === 'en' ? null : r.b.play(); }).then(alive(function () { return goOn(tipOf(s), l.lang === 'en' ? 1500 : 2200); }));
        }));
      },
      /* 选卡片 */
      pick: function (s) {
        var cards, who = s.who || 'a', l = npcLine(s);
        if (s.cards === 'wc') cards = set.me === 'm' ? ['wc:m', 'wc:w'] : ['wc:w', 'wc:m'];
        else if (typeof s.cards === 'string') cards = T.money[trip][s.cards].map(function (v) { return 'amt:' + v; });
        else cards = s.cards;
        var kind = cards[0].split(':')[0];
        return choose({
          line: l, who: who, secret: true, ask: s.ask, cls: 'cards k-' + kind + ' n' + cards.length,
          opts: TT.shuffle(cards.map(function (c, i) { return { ok: i === 0, body: h('span', { class: 'so-c', html: A.card(c, trip) }), hint: kind === 'wc' ? '进错啦！看看门上的字。' : '' }; }))
        }).then(alive(function (r) {
          ctx.mark(null, r.first);
          setState(s.fx);
          jump(who);
          return ctx.sleep(ms(700)).then(alive(function () { return goOn(tipOf(s), 1700); }));
        }));
      },
      /* 听价钱付钱 */
      pay: function (s) {
        var who = s.who || 'a', l = T.line('@' + s.price, sc.cast[who].v, trip, my.city);
        var vals = T.money[trip][s.alts];
        return choose({
          line: l, who: who, secret: true, ask: '听一听要付多少钱，点对的钱给' + ta(s) + '。', cls: 'cards k-cash n3',
          opts: TT.shuffle(vals.map(function (v, i) { return { ok: i === 0, body: [h('span', { class: 'so-c', html: A.cash(trip, v) }), h('span', { class: 'so-n' }, A.fmt(trip, v))] }; }))
        }).then(alive(function (r) {
          ctx.mark(null, r.first);
          fly(r.btn.querySelector('.so-c'), who);
          snd.fx('coin');
          return ctx.sleep(ms(750)).then(alive(function () { setState(s.fx); jump(who); return goOn(tipOf(s), 2000); }));
        }));
      },
      /* 从背包里拿东西给他 */
      give: function (s) {
        var who = s.who || 'a', l = npcLine(s), need = s.ok.slice(), total = need.length, first = true;
        return new Promise(function (resolve) {
          clear();
          var b = bubble(l, who, { listen: true }), hint = hintBox();
          var count = total > 1 ? h('b', { class: 'st-cnt' }, '0/' + total) : null;
          var box = h('div', { class: 'st-opts items' });
          var bag = h('div', { class: 'st-bag' }, h('div', { class: 'st-bag-h' }, '🎒 ' + (s.ask || '从背包里拿给' + ta(s)), count), box);
          TT.shuffle(s.ok.concat(s.no)).forEach(function (id) {
            var nm = T.items[id], ok = s.ok.indexOf(id) >= 0;
            var btn = h('button', { class: 'so item' }, h('span', { class: 'so-c', html: A.item(id) }), h('span', { class: 'it-en' }, nm[0]), h('span', { class: 'so-z' }, nm[1]));
            if (TT.debug) btn.setAttribute('data-ok', ok ? '1' : '0');
            btn.addEventListener('click', function () {
              if (btn.disabled) return;
              btn.disabled = true;
              if (ok) {
                btn.classList.add('right');
                snd.fx('ok');
                fly(btn.querySelector('.so-c'), who);
                pose('me', 'give', 1100);
                talkNo++; hush(); busy = false;
                snd.clip(T.clip('en_f1', nm[0]), nm[0], 'en');
                need.splice(need.indexOf(id), 1);
                if (count) count.textContent = (total - need.length) + '/' + total;
                if (!need.length) { b.reveal(); box.classList.add('done'); ctx.later(function () { resolve(b); }, ms(1150)); }
              } else {
                first = false;
                btn.classList.add('wrong');
                snd.fx('bad'); confuse(who);
                hint.show('这是 ' + nm[0] + '（' + nm[1] + '），' + ta(s) + '要的不是这个。');
                ctx.later(function () { if (need.length) b.play(); }, ms(900));
              }
            });
            box.appendChild(btn);
          });
          add(b.el, hint.el, bag);
          listen(b);
        }).then(alive(function () {
          ctx.mark(null, first);
          setState(s.fx);
          jump(who);
          return goOn(tipOf(s), 1100);
        }));
      },
      /* 在画面里点对地方 */
      tap: function (s) {
        var who = s.self ? 'me' : s.who || 'a';
        var l = s.self ? T.myLine(s.self, trip, my.city, set.me) : npcLine(s), first = true;
        return new Promise(function (resolve) {
          clear();
          var b = bubble(l, who, { listen: true }), hint = hintBox();
          add(b.el, h('div', { class: 'st-ask tapme' }, h('span', { class: 'finger' }, '👆'), ' ' + T.fillVars(s.ask, trip, my.city)), hint.el);
          story.classList.add('tapping');
          // 手指比画面里的小东西粗: 给目标垫一块看不见的底, 点到旁边一点也算
          each('[data-t="' + s.to + '"]', function (e) {
            var q; try { q = e.getBBox(); } catch (err) { return; }
            if (!q.width || e.querySelector('.pad-hit')) return;
            var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            r.setAttribute('class', 'pad-hit'); r.setAttribute('fill', 'transparent');
            r.setAttribute('x', q.x - 13); r.setAttribute('y', q.y - 13); r.setAttribute('width', q.width + 26); r.setAttribute('height', q.height + 26);
            e.insertBefore(r, e.firstChild);
          });
          var guide = ctx.later(show, ms(6500));
          var finger = null;
          function show() {
            if (!want || finger) return;
            var at = null, sc0 = word.parentNode.getBoundingClientRect();
            each('[data-t="' + s.to + '"]', function (e) { var b = e.getBoundingClientRect(); e.classList.add('glow'); if (!at && b.width) at = b; });
            if (!at) return;
            finger = h('div', { class: 'st-point' }, '👇');
            finger.style.left = Math.max(24, Math.min(sc0.width - 24, at.left + at.width / 2 - sc0.left)).toFixed(0) + 'px';
            finger.style.top = Math.max(60, at.top + Math.min(at.height * 0.3, 40) - sc0.top).toFixed(0) + 'px';
            word.parentNode.appendChild(finger);
          }
          want = {
            hit: function (id, el) {
              if (id !== s.to && id !== s.also) return false;
              want = null;
              clearTimeout(guide);
              if (finger) finger.parentNode.removeChild(finger);
              story.classList.remove('tapping');
              each('.glow', function (e) { e.classList.remove('glow'); });
              snd.fx('ok');
              bounce(el, 'poke');
              b.reveal();
              resolve();
              return true;
            },
            miss: function (spot) {
              first = false;
              snd.fx('bad');
              hint.show(spot ? '这是 ' + spot.text + '（' + spot.zh + '），再找找。' : '不是这里，再找找。');
              ctx.later(show, ms(1200));
            }
          };
          listen(b);
        }).then(alive(function () {
          ctx.mark(null, first);
          talkNo++; hush(); busy = false; snd.stop();
          setState(s.fx);
          return ctx.sleep(ms(s.fx === 'walk' || s.fx === 'onbelt' || s.fx === 'gotcase' ? 1300 : 800));
        })).then(alive(function () { return goOn(tipOf(s), 1100); }));
      },
      /* 选城市 */
      city: function (s) {
        var l = npcLine(s);
        return choose({
          line: l, ask: '你想去哪个城市？', cls: 'cards k-city n3',
          opts: tr.cities.map(function (c) { return { ok: true, city: c, body: [h('span', { class: 'so-c', html: A.cityCard(trip, c.id) }), h('b', null, c.zh), h('small', null, c.en)] }; })
        }).then(alive(function (r) {
          my.city = r.x.city.id; S.touch();
          draw();
          return ctx.sleep(ms(300)).then(function () { return iSay(T.myLine(s.say, trip, my.city, set.me)); }).then(alive(function () { jump('a'); return goOn(null, 1200); }));
        }));
      },
      /* 听导航 */
      dir: function (s) {
        var NAME = { straight: ['⬆️', '直走'], left: ['⬅️', '左转'], right: ['➡️', '右转'] }, i = 0;
        function round() {
          if (i >= s.seq.length) return goOn(null, 900);
          var k = s.seq[i], l = T.line('@' + k, sc.cast[s.who].v, trip, my.city);
          return choose({
            line: l, who: s.who, secret: true, ask: s.ask + '（' + (i + 1) + '/' + s.seq.length + '）', cls: 'dirs',
            opts: ['left', 'straight', 'right'].map(function (d) { var q = T.local(trip, d, 'f'); return { ok: d === k, hint: '“' + q.say + '”是' + q.zh + '。', body: [h('span', { class: 'dir-i d-' + d }, arrow(d)), h('b', null, NAME[d][1])] }; })
          }).then(alive(function (r) {
            ctx.mark(null, r.first); i++;
            svg.classList.add('turn-' + k);
            ctx.later(function () { svg.classList.remove('turn-' + k); }, 800);
            return ctx.sleep(ms(800)).then(alive(round));
          }));
        }
        return round();
      },
      /* 听数字 */
      nums: function (s) {
        var list = TT.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, s.rounds), i = 0;
        function round() {
          if (i >= list.length) return goOn(null, 900);
          var k = list[i], who = s.who || 'a', l = T.line('@n' + k, sc.cast[who].v, trip, my.city);
          var others = TT.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(function (x) { return x !== k; })).slice(0, 3);
          return choose({
            line: l, who: who, secret: true, ask: s.ask + '（' + (i + 1) + '/' + list.length + '）', cls: 'cards k-num n4',
            opts: TT.shuffle([k].concat(others)).map(function (v) { var q = T.local(trip, 'n' + v, 'f'); return { ok: v === k, hint: '“' + q.say + '”是 ' + v + '。', body: h('span', { class: 'so-big' }, String(v)) }; })
          }).then(alive(function (r) { ctx.mark(null, r.first); jump(who); i++; return ctx.sleep(ms(1100)).then(alive(round)); }));
        }
        return round();
      },
      /* 听数字, 按密码 */
      digits: function (s) {
        var l = npcLine(s), typed = '', first = true;
        return new Promise(function (resolve) {
          clear();
          var b = bubble(l, 'a', { listen: true, secret: true }), hint = hintBox(), slots = h('div', { class: 'pin' }), pad = h('div', { class: 'pad' });
          function show() { slots.innerHTML = ''; for (var i = 0; i < s.code.length; i++) slots.appendChild(h('i', { class: i < typed.length ? 'on' : '' }, typed.charAt(i) || '')); }
          ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach(function (d) {
            var k = h('button', { class: 'key', 'data-k': d, onclick: function () {
              if (typed.length >= s.code.length) return;
              if (s.code.charAt(typed.length) === d) {
                typed += d; snd.fx('pop'); show();
                if (typed === s.code) { b.reveal(); slots.classList.add('ok'); snd.fx('ok'); ctx.later(resolve, ms(900)); }
              } else {
                first = false; snd.fx('bad'); bounce(k, 'shakey');
                hint.show('第 ' + (typed.length + 1) + ' 个数字不对，再听一遍。');
                ctx.later(function () { if (typed !== s.code) b.play(0.75); }, ms(600));
              }
            } }, d);
            pad.appendChild(k);
          });
          show();
          add(b.el, h('div', { class: 'st-ask' }, '📶 听一听，输入 Wi-Fi 密码'), slots, hint.el, pad);
          listen(b);
        }).then(alive(function () { ctx.mark(null, first); return goOn(tipOf(s), 900); }));
      },
      /* 一来一回, 你说一句就行 */
      say: function (s) {
        var who = s.who || 'a', l = T.myLine(s.me, trip, my.city, set.me);
        return new Promise(function (resolve) {
          clear();
          var b = s.npc ? bubble(npcLine(s), who, { listen: true }) : null;
          var btn = h('button', { class: 'so say one', 'data-ok': TT.debug ? '1' : null }, optBody(l), h('span', { class: 'so-go' }, '🗣️ 说'));
          btn.addEventListener('click', function () { if (btn.disabled) return; btn.disabled = true; snd.fx('ok'); if (b) b.reveal(); resolve(); });
          add(b && b.el, askEl(s.ask || '轮到你说啦，点一下：'), h('div', { class: 'st-opts rows' }, btn));
          if (b) jump(who);
          listen(b);
        }).then(alive(function () {
          return iSay(l).then(alive(function () { setState(s.fx); jump(who); return goOn(tipOf(s), 1000); }));
        }));
      },
      play: function (s) {
        clear();
        add(h('div', { class: 'st-narr' }, s.text));
        setState(s.fx);
        return ctx.sleep(ms(s.ms || 2000));
      }
    };
    function arrow(d) {
      var a = d === 'left' ? -90 : d === 'right' ? 90 : 0;
      return h('span', { html: '<svg viewBox="0 0 60 60"><g transform="rotate(' + a + ' 30 30)"><path d="M30 6 L50 28 L38 28 L38 54 L22 54 L22 28 L10 28 Z" fill="currentColor"/></g></svg>' });
    }
    /* 东西从面板飞到对方手里 */
    function fly(el, who) {
      if (!el || FAST) return;
      var q = null, r = el.getBoundingClientRect();
      each('.npc-' + who + ' .np', function (e) { var b = e.getBoundingClientRect(); if (!q && b.width) q = b; });   // 有的角色画了几份, 只有一份显示着
      if (!q) return;
      var c = h('div', { class: 'flyer', style: 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px', html: el.innerHTML });
      ctx.el.appendChild(c);
      c.getBoundingClientRect();
      c.style.transform = 'translate(' + (q.left + q.width / 2 - r.left - r.width / 2).toFixed(0) + 'px,' + (q.top + q.height * .62 - r.top - r.height / 2).toFixed(0) + 'px) scale(.42)';
      c.style.opacity = '0.15';
      ctx.later(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 760);
    }

    /* ---------- 主流程 ---------- */
    function ok(w) { var m = /^(\w+)(!?=)(\w+)$/.exec(w); return m ? (vars[m[1]] === m[3]) === (m[2] === '=') : true; }
    function run(i) {
      if (ctx.dead) return;
      ctx.progress(i / n);
      if (i >= n) return end();
      var s = steps[i];
      if (s.when && !ok(s.when)) return run(i + 1);
      var nx = steps[i + 1];
      if (nx) T.preload(clipsOf(nx));
      if (s.pre) setState(s.pre);
      K[s.t](s).then(function () { run(i + 1); });
    }
    function clipsOf(s) {
      var out = [], v = sc.cast[s.who || 'a'].v;
      if (s.npc) out.push(npcLine(s).clip);
      if (s.price) out.push(T.line('@' + s.price, v, trip, my.city).clip);
      if (s.then) out.push(T.line(s.then, v, trip, my.city).clip);
      if (s.seq) s.seq.forEach(function (k) { out.push(T.line('@' + k, v, trip, my.city).clip); });
      [s.ok].concat(s.t === 'reply' ? s.no : [], s.opts || [], s.me || [], s.self || []).forEach(function (x) { if (typeof x === 'string' && (x.charAt(0) === '@' || x.indexOf('|') > 0)) out.push(T.myLine(x, trip, my.city, set.me).clip); });
      return out;
    }
    function end() {
      over = true;
      my.stamps[sid] = my.stamps[sid] || TT.today();
      ctx.finish();
    }
    function resultExtra() {
      var list = T.linesOf(trip, sid, my.city, set.me).filter(function (x) { return x.line.lang !== 'en'; });
      if (list.length < 3) list = T.linesOf(trip, sid, my.city, set.me).filter(function (x) { return !x.mine; });
      return h('div', { class: 'r-trip' },
        h('div', { class: 'r-stamp', html: A.stamp(sc, trip, my.stamps[sid], idx) }),
        h('details', { class: 'r-lines' }, h('summary', null, '📖 刚才学到的话（' + list.length + ' 句）'), lineList(list)));
    }
    function lineList(list) { return T.lineList(list, 'local'); }

    /* 开场: 任务卡 */
    function intro() {
      clear();
      add(h('div', { class: 'st-intro' },
        h('small', null, '第 ' + sc.no + ' 站 · ' + T.by(sc.place, trip)),
        h('h2', null, sc.zh, h('span', null, sc.en)),
        h('p', null, T.fillVars(T.by(sc.goal, trip), trip, my.city)),
        h('p', { class: 'st-intro-t' }, '画面里的东西都可以点，会告诉你英语怎么说。'),
        h('button', { class: 'btn primary big', id: 'st-go', onclick: function () { snd.fx('ok'); start(); } }, '开始 ▶')));
    }
    function start() {
      steps = sc.steps.filter(function (s) { return !s.only || s.only === trip; });
      n = steps.length;
      run(0);
    }
    draw();
    T.preload(clipsOf(sc.steps[0]).concat(sc.steps[1] ? clipsOf(sc.steps[1]) : []));
    intro();
    ctx.story = { setState: setState, vars: vars, states: states };
    return ctx;
  };

  /* 可以点着听的句子清单 */
  T.lineList = function (list, acc) {
    return h('div', { class: 'll' }, list.map(function (x) {
      var l = x.line || x;
      return h('button', { class: 'll-r', onclick: function () { T.sayLine(l, acc); } },
        h('span', { class: 'll-i' }, x.mine ? '🐼' : '💬'),
        h('span', { class: 'll-t' }, h('b', { lang: l.lang }, l.text), l.say ? h('i', null, l.say) : null, h('small', null, l.zh)),
        h('span', { class: 'll-s' }, '🔊'));
    }));
  };

  /* ================= 听懂挑战 ================= */
  function kindOf(l) { return l.key ? (/^p_/.test(l.key) ? 'price' : /^n\d/.test(l.key) ? 'num' : 'local') : 'en'; }
  function pool(trip, sid, city) {
    var out = T.linesOf(trip, sid, city, 'f').filter(function (x) { return !x.mine; });
    var sc = T.sceneById[sid];
    sc.steps.forEach(function (s) {
      if (s.t === 'nums') TT.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 3).forEach(function (n) { out.push({ line: T.line('@n' + n, sc.cast[s.who || 'a'].v, trip, city), who: sc.cast[s.who || 'a'] }); });
    });
    return out;
  }
  /* 意思太接近的两句不同时当选项, 不然怎么选都像对的 */
  var NEAR = [/愉快|顺风/, /请出示(一下)?护照/];
  function tooNear(a, b) { return a === b || NEAR.some(function (r) { return r.test(a) && r.test(b); }); }
  function uniq(list) { var seen = {}; return list.filter(function (x) { var k = x.line.zh; if (seen[k]) return false; seen[k] = 1; return true; }); }

  T.quiz = function (root, p, trip, sid, hooks) {
    var sc = T.sceneById[sid], tr = T.trips[trip], set = T.state(p), my = set[trip], exam = !!sc.exam;
    var ctx = G.shell(root, {
      unit: { id: sid, book: { id: 'travel-' + trip } }, p: p, level: 2, act: exam ? 'story' : 'quiz',
      onExit: hooks.exit, onAgain: hooks.again, next: null,
      extra: function (r) { return exam ? cert(r) : null; }
    });
    ctx.el.style.setProperty('--c1', tr.c1);
    ctx.el.style.setProperty('--c2', tr.c2);
    var all = [];
    T.scenes.forEach(function (s) { if (s.steps.length && (s.part === sc.part || exam && s.part === 2)) all = all.concat(pool(trip, s.id, my.city)); });
    all = uniq(all);
    var qs;
    if (exam) {
      var loc = TT.shuffle(all.filter(function (x) { return x.line.lang !== 'en'; })), en = TT.shuffle(all.filter(function (x) { return x.line.lang === 'en'; }));
      qs = TT.shuffle(loc.slice(0, 7).concat(en.slice(0, sc.exam - 7)));
    } else {
      qs = TT.shuffle(uniq(pool(trip, sid, my.city))).slice(0, 8);
    }
    var face = h('div', { class: 'qz-face' }), name = h('div', { class: 'qz-n' }), txt = h('div', { class: 'qz-t' }), box = h('div', { class: 'st-opts rows' }), foot = h('div', { class: 'qz-foot' });
    var acc = h('button', { class: 'tb-i acc', onclick: function () { set.acc = set.acc === 'std' ? 'local' : 'std'; S.touch(); label(); play(); } });
    var i = 0, cur = null;
    function label() { acc.textContent = set.acc === 'std' ? '标准音' : '当地口音'; acc.style.display = cur && cur.line.std ? '' : 'none'; }
    function play(rate) {
      face.classList.add('talk');
      return T.sayLine(cur.line, set.acc, rate).then(function () { face.classList.remove('talk'); });
    }
    ctx.stage.appendChild(h('div', { class: 'qz' },
      h('div', { class: 'qz-top' }, face, name,
        h('div', { class: 'qz-tools' },
          h('button', { class: 'speaker big', 'aria-label': '再听一遍', onclick: function () { snd.fx('tap'); play(); } }, '🔊'),
          h('button', { class: 'speaker', 'aria-label': '慢速', onclick: function () { snd.fx('tap'); play(0.68); } }, '🐢'), acc),
        txt),
      h('div', { class: 'qz-b' }, h('div', { class: 'st-ask' }, '这句话是什么意思？'), box, foot)));
    function round() {
      if (ctx.dead) return;
      ctx.progress(i / qs.length);
      if (i >= qs.length) {
        if (exam) { my.stamps[sid] = my.stamps[sid] || TT.today(); }
        return ctx.finish();
      }
      cur = qs[i];
      var k = kindOf(cur.line);
      var other = all.filter(function (x) { return !tooNear(x.line.zh, cur.line.zh); });
      var same = other.filter(function (x) { return kindOf(x.line) === k; });
      if (same.length < 2) same = other;
      var opts = TT.shuffle([cur].concat(TT.shuffle(same).slice(0, 2)));
      var person = cur.who && A.looks(trip)[cur.who.look];
      face.innerHTML = person ? A.face(person) : '<svg viewBox="0 0 92 92"><text x="46" y="62" font-size="46" text-anchor="middle">📢</text></svg>';
      name.textContent = cur.who ? cur.who.name : '';
      txt.innerHTML = ''; txt.className = 'qz-t';
      foot.innerHTML = '';
      box.innerHTML = ''; box.className = 'st-opts rows';
      label();
      var lock = false;
      opts.forEach(function (x) {
        var b = h('button', { class: 'so zhopt' }, x.line.zh);
        if (TT.debug) b.setAttribute('data-ok', x === cur ? '1' : '0');
        b.addEventListener('click', function () {
          if (lock) return;
          lock = true;
          var good = x === cur;
          b.classList.add(good ? 'right' : 'wrong');
          if (!good) opts.forEach(function (y, j) { if (y === cur) box.childNodes[j].classList.add('right'); });
          box.classList.add('done');
          snd.fx(good ? 'ok' : 'bad');
          ctx.mark(null, good);
          textEls(cur.line, true).forEach(function (e) { txt.appendChild(e); });
          txt.className = 'qz-t show';
          i++;
          if (good) { ctx.later(function () { play(); }, ms(500)); ctx.later(round, ms(2600)); }
          else {
            ctx.later(function () { play(0.8); }, ms(700));
            foot.appendChild(h('button', { class: 'btn primary', 'data-ok': TT.debug ? '1' : null, onclick: function () { snd.fx('tap'); round(); } }, '知道了，下一题 ▶'));
          }
        });
        box.appendChild(b);
      });
      ctx.later(function () { if (!lock) play(); }, ms(350));
    }
    function cert(r) {
      if (r.stars < 2) return h('p', { class: 'muted' }, '再练练就能拿到旅行达人证书啦！');
      return h('div', { class: 'cert' }, h('div', { class: 'cert-f', html: A.flagSvg(trip, 44) }), h('small', null, 'CERTIFICATE'), h('b', null, '旅行达人证书'),
        h('p', null, p.avatar + ' ' + p.name + ' 听懂了 ' + r.correct + ' 句旅行' + tr.langZh + '和英语'), h('small', null, TT.today().replace(/-/g, '.')));
    }
    if (exam) {
      ctx.stage.firstChild.classList.add('hide');
      var cover = h('div', { class: 'story' }, h('div', { class: 'st-scene' }, h('div', { class: 'st-art', html: A.scene(sid, trip, my.city) })), h('div', { class: 'st-panel' }, h('div', { class: 'st-intro' },
        h('small', null, '最后一站 · ' + T.by(sc.place, trip)), h('h2', null, sc.zh, h('span', null, sc.en)), h('p', null, sc.goal),
        h('button', { class: 'btn primary big', id: 'st-go', onclick: function () { snd.fx('ok'); cover.parentNode.removeChild(cover); ctx.stage.firstChild.classList.remove('hide'); round(); } }, '开始考验 ▶'))));
      ctx.stage.appendChild(cover);
    } else round();
    return ctx;
  };
})();
