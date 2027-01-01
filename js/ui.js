/* 团团英语岛 — 界面: 档案选择 / 课本英语 (首页 / 单元 / 游戏 / 复习) / 贴纸册 / 家长中心
 * 入口页和“出国旅游”的页面在 js/travel/pages.js, 路由都在这里 */
(function () {
  var TT = window.TT, h = TT.h, S = TT.store, snd = TT.snd, G = TT.game;
  var root;
  var VERSION = '1.3.0';
  var AVATARS = ['🐼', '🦊', '🐰', '🐯', '🐵', '🦁', '🐸', '🐧', '🦄', '🐶', '🐱', '🐨'];
  var UNIT_COLORS = ['#ff6b6b', '#f4a261', '#2a9d8f', '#4cc9f0', '#7b61ff', '#f72585', '#06d6a0', '#3a86ff'];
  var GACHA_COST = 40;

  var LEVEL = { pre: 0, g1: 1, g2: 1, g3: 2, g4: 2, g5: 3, g6: 3 };
  TT.levelOf = function (stageId) { return LEVEL[stageId] || 0; };

  /* 某个年级 + 教材版本 → 要显示的几本书 (某册没有该版本时用另一个版本顶上) */
  TT.booksFor = function (stageId, ed) {
    var own = TT.books.filter(function (b) { return b.stage === stageId; });
    var extra = TT.books.filter(function (b) { return b.alsoIn && b.alsoIn.indexOf(stageId) >= 0; });
    var fixed = own.filter(function (b) { return b.ed === 'all'; });
    var terms = {};
    own.filter(function (b) { return b.ed !== 'all'; }).forEach(function (b) {
      var t = b.id.slice(-1);
      (terms[t] = terms[t] || []).push(b);
    });
    var out = [];
    Object.keys(terms).sort().forEach(function (t) {
      var m = terms[t].filter(function (b) { return b.ed === ed; });
      out.push(m.length ? m[0] : terms[t][0]);
    });
    return fixed.concat(out, extra);
  };
  TT.hasEditions = function (stageId) {
    return TT.books.some(function (b) { return b.stage === stageId && b.ed === 'classic'; }) &&
      TT.books.some(function (b) { return b.stage === stageId && b.ed === 'new'; });
  };

  /* 单词索引: id → 出现在哪些单元 */
  var wordIndex = null;
  TT.findWord = function (id, p) {
    if (!wordIndex) {
      wordIndex = {};
      TT.books.forEach(function (b) {
        b.units.forEach(function (u) {
          u.words.forEach(function (w) { (wordIndex[w.id] = wordIndex[w.id] || []).push({ unit: u, word: w }); });
        });
      });
    }
    var list = wordIndex[id];
    if (!list) return null;
    var best = list[0], bestScore = -1;
    list.forEach(function (e) {
      var b = e.unit.book;
      var sc = (b.stage === p.stage ? 2 : 0) + (b.ed === p.ed || b.ed === 'all' ? 1 : 0);
      if (sc > bestScore) { best = e; bestScore = sc; }
    });
    return best;
  };

  function unitOf(bookId, uid) {
    var b = TT.bookById[bookId];
    if (!b) return null;
    for (var i = 0; i < b.units.length; i++) if (b.units[i].id === uid) return b.units[i];
    return null;
  }
  function safeIcon(e, fallback) { return TT.emojiOK(e) ? e : (fallback || '📘'); }

  /* ---------- 路由 ---------- */
  TT.go = function (path, replace) {
    var target = '#/' + path;
    if (location.hash === target) return render();
    if (replace) location.replace(target); else location.hash = target;
  };
  function back(fallback) {
    return function () { snd.fx('tap'); TT.go(fallback); };
  }

  /* 安卓外壳的“返回键”: 有弹窗先关弹窗, 否则一层一层往回退; 在入口页再按就退到桌面 */
  TT.back = function () {
    var open = modals.filter(function (m) { return !m.sticky; });
    if (modals.length > open.length) return 'stay';
    if (open.length) { closeModals(); return 'stay'; }
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var name = parts[0] || 'hub', any = S.profiles().length > 0;
    if (name === 'hub' || (!S.me() && any && !(name === 'who' && parts[1]))) return 'exit';
    if (name === 'who') TT.go(parts[1] && any ? 'who' : 'hub');
    else if (name === 'play') TT.go('unit/' + parts[1] + '/' + parts[2]);
    else if (name === 'review' && parts[1]) TT.go('review');
    else if (name === 'trip' && parts[2]) TT.go('trip/' + parts[1]);
    else if (name === 'phrases') TT.go('trip/' + parts[1]);
    else if (name === 'trip' || name === 'passport') TT.go('travel');
    else if (/^(travel|home|album|parent)$/.test(name)) TT.go('hub');
    else TT.go('home');
    return 'stay';
  };

  var leaveHook = null, newer = false;
  function render() {
    if (newer) { location.reload(); return; }            // 后台已经换成新版本: 趁切换页面的时候刷新
    if (leaveHook) { try { leaveHook(); } catch (e) {} leaveHook = null; }
    G.stop();
    snd.stop();
    closeModals();
    var parts = location.hash.replace(/^#\/?/, '').split('/').map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
    var name = parts[0] || 'hub';
    var p = S.me(), any = S.profiles().length > 0;
    /* 第一次打开先看到两大块: 点“旅游”直接进 (自动建一个临时档案), 点“课本”再问名字和年级 */
    if (!p && !any && /^(travel|trip|phrases|passport)$/.test(name)) { p = S.addProfile('旅行者', '🐼', 'g3'); p.guest = true; }
    var form = (!p || p.guest) && /^(home|unit|play|review)$/.test(name) && (p || !any);
    if (form || (!p && (any || name !== 'hub'))) name = 'who';
    var V = TT.travel.views, trip = TT.travel.trips[parts[1]] ? parts[1] : 'th';
    root.innerHTML = '';
    root.className = 'app v-' + name;
    window.scrollTo(0, 0);
    if (p) theme(p.stage);
    if (form) viewNewProfile(p);
    else if (name === 'who') viewWho(parts[1]);
    else if (name === 'unit') viewUnit(p, parts[1], parts[2]);
    else if (name === 'play') viewPlay(p, parts[1], parts[2], parts[3]);
    else if (name === 'review') viewReview(p, parts[1]);
    else if (name === 'album') viewAlbum(p);
    else if (name === 'parent') viewParent(p);
    else if (name === 'travel') V.travel(p);
    else if (name === 'trip' && TT.travel.sceneById[parts[2]]) V.play(p, trip, parts[2], parts[3]);
    else if (name === 'trip') V.trip(p, trip);
    else if (name === 'phrases') V.phrases(p, trip, parts[2]);
    else if (name === 'passport') V.passport(p);
    else if (name === 'home') viewHome(p);
    else V.hub(p);
  }
  /* 重画当前页。keep = true 时停在原来的滚动位置 */
  TT.refresh = function (keep) {
    var y = window.pageYOffset || 0;
    render();
    if (keep) window.scrollTo(0, y);
  };
  function theme(stageId) {
    var st = TT.stageById[stageId] || TT.stages[0];
    root.style.setProperty('--c1', st.color);
    root.style.setProperty('--c2', st.color2);
  }

  /* ---------- 弹窗 ---------- */
  var modals = [];
  function modal(content, cls) {
    var ov = h('div', { class: 'modal ' + (cls || '') }, h('div', { class: 'modal-card' }, content));
    document.body.appendChild(ov);
    var m = { el: ov, close: function () { if (ov.parentNode) ov.parentNode.removeChild(ov); modals = modals.filter(function (x) { return x !== m; }); } };
    modals.push(m);
    return m;
  }
  function closeModals() { modals.slice().forEach(function (m) { if (!m.sticky) m.close(); }); }
  function toast(msg) {
    var t = h('div', { class: 'toast' }, msg);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
  }

  /* 家长验证: 一道乘法题 */
  function gate(onPass) {
    var a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
    var ans = a * b;
    var opts = TT.shuffle([ans, ans + 10, ans - a, ans + b - 3]);
    var m = modal([
      h('div', { class: 'gate-ico' }, '🔒'),
      h('h3', null, '家长验证'),
      h('p', { class: 'muted' }, '请家长回答：'),
      h('div', { class: 'gate-q' }, a + ' × ' + b + ' = ?'),
      h('div', { class: 'gate-opts' }, opts.map(function (v) {
        return h('button', { class: 'btn ghost', 'data-ok': TT.debug && v === ans ? '1' : null, onclick: function () { m.close(); if (v === ans) onPass(); else toast('答案不对哦'); } }, String(v));
      })),
      h('button', { class: 'link', onclick: function () { m.close(); } }, '取消')
    ], 'gate');
    return m;
  }

  /* ---------- 公共小部件 ---------- */
  function coinEl() { return h('span', { class: 'coin' }); }
  function topbar(p) {
    return h('div', { class: 'top' },
      h('button', { class: 'me', onclick: function () { snd.fx('tap'); TT.go('who'); } },
        h('span', { class: 'me-av' }, p.avatar), h('span', { class: 'me-name' }, p.name)),
      h('div', { class: 'chips' },
        h('span', { class: 'chip' }, '⭐ ' + S.totalStars(p)),
        h('span', { class: 'chip' }, coinEl(), ' ' + (p.coins || 0)),
        h('span', { class: 'chip' + (S.streak(p) ? ' hot' : '') }, '🔥 ' + S.streak(p))));
  }
  function nav(active) {
    var items = [['hub', '🏠', '首页'], ['home', '🏝️', '冒险'], ['review', '🔁', '复习'], ['album', '🎁', '扭蛋'], ['parent', '👪', '家长']];
    return h('div', { class: 'nav' }, items.map(function (it) {
      return h('button', { class: 'nav-b' + (it[0] === active ? ' on' : ''), 'data-nav': it[0], onclick: function () { snd.fx('tap'); TT.go(it[0]); } },
        h('span', { class: 'nav-i' }, it[1]), h('span', { class: 'nav-t' }, it[2]));
    }));
  }
  function header(title, backTo, right) {
    return h('div', { class: 'hdr' },
      h('button', { class: 'hdr-back', 'aria-label': '返回', onclick: back(backTo) }, '‹'),
      h('div', { class: 'hdr-title' }, title),
      h('div', { class: 'hdr-right' }, right || null));
  }
  function starRow(n, max) {
    var out = [];
    for (var i = 0; i < (max || 3); i++) out.push(h('span', { class: 'st' + (i < n ? ' on' : '') }, '★'));
    return h('span', { class: 'stars' }, out);
  }

  /* ================= 谁来玩 ================= */
  function viewWho(mode) {
    var list = S.profiles();
    if (!list.length || mode === 'new') return viewNewProfile(null);
    root.appendChild(h('div', { class: 'who' },
      h('div', { class: 'logo' }, h('div', { class: 'logo-panda' }, '🐼'), h('h1', null, '团团英语岛'), h('p', null, '课本英语 · 出国旅游 · 边玩边学')),
      h('h2', null, '谁来玩？'),
      h('div', { class: 'who-list' },
        list.map(function (p) {
          var st = TT.stageById[p.stage];
          return h('button', { class: 'who-card', onclick: function () { snd.fx('ok'); S.select(p.id); TT.go('hub'); } },
            h('span', { class: 'who-av' }, p.avatar), h('span', { class: 'who-name' }, p.name), h('span', { class: 'who-st' }, p.guest ? '出国旅游' : st ? st.name : ''));
        }),
        h('button', { class: 'who-card add', onclick: function () { snd.fx('tap'); TT.go('who/new'); } },
          h('span', { class: 'who-av' }, '＋'), h('span', { class: 'who-name' }, '添加一个人')))));
  }

  /* guest: 旅游时自动建的临时档案, 在这里补上名字和年级 (旅游进度、金币都留着) */
  function viewNewProfile(guest) {
    var book = !/^#\/who/.test(location.hash);            // 从“课本英语”进来的, 填完接着去课本
    var name = h('input', { class: 'inp', type: 'text', maxlength: '8', placeholder: '名字或小名，例如：豆豆' });
    var av = AVATARS[Math.floor(Math.random() * AVATARS.length)], stage = 'g3';
    var avBox = h('div', { class: 'pick-av' });
    var stBox = h('div', { class: 'pick-st' });
    function drawAv() {
      avBox.innerHTML = '';
      AVATARS.forEach(function (a) {
        avBox.appendChild(h('button', { class: 'av' + (a === av ? ' on' : ''), onclick: function () { snd.fx('tap'); av = a; drawAv(); } }, a));
      });
    }
    function drawSt() {
      stBox.innerHTML = '';
      TT.stages.forEach(function (s) {
        stBox.appendChild(h('button', { class: 'stg' + (s.id === stage ? ' on' : ''), 'data-stage': s.id, onclick: function () { snd.fx('tap'); stage = s.id; drawSt(); } },
          h('span', { class: 'stg-i' }, s.icon), h('b', null, s.name), h('small', null, s.age)));
      });
    }
    drawAv(); drawSt();
    root.appendChild(h('div', { class: 'who newp' },
      h('div', { class: 'logo small' }, h('div', { class: 'logo-panda' }, '🐼'), h('h1', null, '团团英语岛')),
      h('div', { class: 'panel' },
        h('h2', null, '谁来玩？'),
        h('label', null, '叫什么名字？'), name,
        h('label', null, '选一个头像'), avBox,
        h('label', null, '现在几岁 / 读几年级？'), stBox,
        h('p', { class: 'muted' }, '以后随时可以换。'),
        h('div', { class: 'row' },
          h('button', { class: 'btn ghost', onclick: back(!book && S.profiles().length ? 'who' : 'hub') }, '取消'),
          h('button', { class: 'btn primary grow', id: 'go-create', onclick: function () {
            snd.fx('ok');
            var nm = (name.value || '').replace(/^\s+|\s+$/g, '') || '宝贝';
            if (guest) { guest.name = nm; guest.avatar = av; guest.stage = stage; delete guest.guest; S.touch(); }
            else S.addProfile(nm, av, stage);
            if (book) render(); else TT.go('hub');
          } }, '开始冒险 🚀')))));
  }

  /* ================= 首页 ================= */
  function viewHome(p) {
    var st = TT.stageById[p.stage] || TT.stages[0];
    var level = TT.levelOf(st.id);
    var body = h('div', { class: 'page' });

    // 年级切换
    body.appendChild(h('div', { class: 'stage-row' }, TT.stages.map(function (s) {
      return h('button', { class: 'stage-chip' + (s.id === st.id ? ' on' : ''), 'data-stage': s.id, onclick: function () {
        snd.fx('tap'); p.stage = s.id; S.touch(); render();
      } }, h('span', null, s.icon), s.name);
    })));

    // 继续学习 + 复习
    var cards = h('div', { class: 'home-cards' });
    var lastUnit = p.last ? unitOf(p.last.b, p.last.u) : null;
    if (lastUnit) {
      cards.appendChild(h('button', { class: 'hc go', onclick: function () { snd.fx('tap'); TT.go('unit/' + lastUnit.book.id + '/' + lastUnit.id); } },
        h('span', { class: 'hc-i' }, safeIcon(lastUnit.icon)),
        h('span', { class: 'hc-t' }, h('b', null, '继续学习'), h('small', null, lastUnit.book.title + ' · Unit ' + lastUnit.no + ' ' + lastUnit.title)),
        h('span', { class: 'hc-a' }, '▶')));
    } else {
      cards.appendChild(h('div', { class: 'hc hello' },
        h('span', { class: 'hc-i' }, '🐼'),
        h('span', { class: 'hc-t' }, h('b', null, '你好，' + p.name + '！'), h('small', null, '选一个单元，开始今天的冒险吧'))));
    }
    var pool = G.reviewPool(p);
    var due = pool.due.length;
    if (due + pool.rest.length >= 4) {
      cards.appendChild(h('button', { class: 'hc rv', onclick: function () { snd.fx('tap'); TT.go('review'); } },
        h('span', { class: 'hc-i' }, '🎋'),
        h('span', { class: 'hc-t' }, h('b', null, '今日复习'), h('small', null, due ? '有 ' + due + ' 个单词该复习了' : '喂团团吃竹子')),
        h('span', { class: 'hc-a' }, '▶')));
    }
    body.appendChild(cards);

    // 课本和单元
    TT.booksFor(st.id, p.ed).forEach(function (b) {
      var got = 0, max = 0;
      var grid = h('div', { class: 'units' });
      b.units.forEach(function (u, i) {
        var key = b.id + '/' + u.id;
        var acts = G.activities(u, TT.levelOf(b.stage));
        var s = S.unitStars(p, key), m = acts.length * 3;
        got += s; max += m;
        var crown = S.actStars(p, key, 'boss') > 0;
        grid.appendChild(h('button', { class: 'u-card' + (s >= m ? ' full' : ''), 'data-unit': key, style: '--uc:' + UNIT_COLORS[i % UNIT_COLORS.length], onclick: function () {
          snd.fx('tap'); TT.go('unit/' + b.id + '/' + u.id);
        } },
          crown ? h('span', { class: 'u-crown' }, '👑') : null,
          h('span', { class: 'u-ico' }, safeIcon(u.icon)),
          h('span', { class: 'u-no' }, b.id === 'abc' ? '第 ' + u.no + ' 关' : 'Unit ' + u.no),
          h('span', { class: 'u-title' }, u.title),
          h('span', { class: 'u-zh' }, u.zh),
          h('span', { class: 'u-prog' }, h('i', { style: 'width:' + Math.round(s / m * 100) + '%' })),
          h('span', { class: 'u-st' }, '★ ' + s + '/' + m)));
      });
      body.appendChild(h('div', { class: 'book' },
        h('div', { class: 'book-h' },
          h('span', { class: 'book-i' }, safeIcon(b.icon || st.icon)),
          h('div', null, h('b', null, b.title), h('small', null, b.sub)),
          h('span', { class: 'book-st' }, '★ ' + got + '/' + max)),
        grid));
    });
    if (st.id === 'g6' && p.ed === 'new') {
      body.appendChild(h('p', { class: 'note' }, '六年级下册新版教材 2027 年春季才出版，这里先用经典版，出版后更新词表即可。'));
    }
    if ((st.id === 'g5' || st.id === 'g6') && p.ed === 'xl') {
      body.appendChild(h('p', { class: 'note' }, '湘鲁版' + st.name + '下册的新版课本 2027 年春季才出版，这里先放的是旧版内容，新书到手后再更新。'));
    }
    if (st.id === 'g1' || st.id === 'g2') {
      body.appendChild(h('p', { class: 'note' }, '湘鲁版从三年级开始。一、二年级这里用的是人教版《新起点》的内容，可以当作三年级前的预备。'));
    }

    root.appendChild(topbar(p));
    root.appendChild(body);
    root.appendChild(nav('home'));
    var on = body.querySelector('.stage-chip.on');
    if (on && on.parentNode) on.parentNode.scrollLeft = Math.max(0, on.offsetLeft - 60);
  }

  /* ================= 单元页 ================= */
  function viewUnit(p, bookId, uid) {
    var u = unitOf(bookId, uid);
    if (!u) return TT.go('home', true);
    var b = u.book, key = b.id + '/' + u.id;
    var level = TT.levelOf(b.stage);
    theme(b.stage);
    p.last = { b: b.id, u: u.id };
    S.touch();
    var acts = G.activities(u, level);
    var body = h('div', { class: 'page' });
    body.appendChild(h('div', { class: 'u-hero' },
      h('div', { class: 'u-hero-i' }, safeIcon(u.icon)),
      h('div', { class: 'u-hero-t' },
        h('small', null, b.title + (b.id === 'abc' ? ' · 第 ' + u.no + ' 关' : ' · Unit ' + u.no)),
        h('h2', null, u.title), h('p', null, u.zh)),
      h('div', { class: 'u-hero-s' }, '★ ' + S.unitStars(p, key) + '/' + acts.length * 3)));

    var grid = h('div', { class: 'acts' });
    acts.forEach(function (a) {
      var info = G.ACT[a];
      grid.appendChild(h('button', { class: 'a-card', 'data-act': a, style: '--ac:' + info.color, onclick: function () {
        snd.fx('tap'); TT.go('play/' + b.id + '/' + u.id + '/' + a);
      } },
        h('span', { class: 'a-i' }, info.icon),
        h('span', { class: 'a-n' }, info.name),
        h('span', { class: 'a-t' }, info.tip),
        starRow(S.actStars(p, key, a))));
    });
    body.appendChild(grid);

    // 单词表
    var wl = h('div', { class: 'wl' });
    u.words.forEach(function (w) {
      var rec = S.word(p, w.id);
      wl.appendChild(h('button', { class: 'w-row' + (u.marked && w.core ? ' core' : ''), onclick: function () { snd.say(w.en); } },
        h('span', { class: 'w-p' }, TT.hasPic(w) ? TT.pic(w) : h('span', { class: 'w-dot' })),
        h('span', { class: 'w-en' }, (u.kind === 'abc' ? w.letter + w.letter.toLowerCase() + ' · ' : '') + w.en),
        h('span', { class: 'w-zh' }, w.zh),
        h('span', { class: 'w-m m' + (rec ? rec[0] : 'x') }, rec ? (rec[0] >= 3 ? '✓' : '') : '')));
    });
    body.appendChild(h('div', { class: 'sec' },
      h('h3', null, '本单元单词 ', h('small', null, u.words.length + ' 个' + (u.marked ? ' · 蓝色是重点词' : '') + ' · 点一下听发音')), wl));
    if (u.sents.length) {
      var sl = h('div', { class: 'sl' });
      u.sents.forEach(function (s) {
        sl.appendChild(h('button', { class: 's-row', onclick: function () { snd.say(s.en); } },
          h('span', { class: 's-en' }, s.en), h('span', { class: 's-zh' }, s.zh)));
      });
      body.appendChild(h('div', { class: 'sec' }, h('h3', null, '重点句子'), sl));
    }
    root.appendChild(header(b.id === 'abc' ? u.title : 'Unit ' + u.no, 'home'));
    root.appendChild(body);
  }

  /* ================= 游戏 ================= */
  function viewPlay(p, bookId, uid, act) {
    var u = unitOf(bookId, uid);
    if (!u || !G.ACT[act] || G.activities(u, TT.levelOf(u.book.stage)).indexOf(act) < 0) return TT.go('home', true);
    theme(u.book.stage);
    var unitPath = 'unit/' + bookId + '/' + uid;
    G.run(root, u, act, p, {
      exit: function () { TT.go(unitPath); },
      again: function () { render(); },
      next: function (id) { TT.go('play/' + bookId + '/' + uid + '/' + id); }
    });
  }

  function viewReview(p, go) {
    var pool = G.reviewPool(p);
    var n = pool.due.length + pool.rest.length;
    if (go === 'go' && n >= 4) {
      G.runReview(root, p, { exit: function () { TT.go('home'); }, again: function () { render(); } });
      return;
    }
    var st = S.wordStats(p);
    var body = h('div', { class: 'page center' },
      h('div', { class: 'rv-hero' }, h('div', { class: 'rv-big' }, '🐼'), h('div', { class: 'rv-bamboo' }, '🎋🎋🎋')),
      h('h2', null, '每日复习'),
      n >= 4
        ? h('p', { class: 'muted' }, '团团饿了！答对一题，喂它一根竹子。', h('br'), '今天有 ', h('b', null, String(pool.due.length)), ' 个单词该复习了。')
        : h('p', { class: 'muted' }, '先去冒险学几个单词，', h('br'), '学过的单词会在这里定期出现，帮你记得更牢。'),
      h('div', { class: 'rv-stats' },
        h('div', null, h('b', null, String(st.seen)), h('small', null, '学过的词')),
        h('div', null, h('b', null, String(st.mastered)), h('small', null, '已掌握')),
        h('div', null, h('b', null, String(pool.due.length)), h('small', null, '待复习'))),
      n >= 4
        ? h('button', { class: 'btn primary big', id: 'rv-start', onclick: function () { snd.fx('tap'); TT.go('review/go'); } }, '开始复习 ▶')
        : h('button', { class: 'btn primary big', onclick: back('home') }, '去冒险 🏝️'));
    root.appendChild(topbar(p));
    root.appendChild(body);
    root.appendChild(nav('review'));
  }

  /* ================= 扭蛋 + 贴纸册 ================= */
  function stickers() {
    return TT.stickerList().filter(function (s) { return TT.emojiOK(s.e); });
  }
  function viewAlbum(p) {
    var all = stickers();
    var have = all.filter(function (s) { return p.stickers[s.id]; }).length;
    var coinsEl = h('b', null, String(p.coins || 0));
    var machine = h('div', { class: 'machine' },
      h('div', { class: 'mc-dome' }, [0, 1, 2, 3, 4, 5, 6, 7].map(function (c, i) {
        return h('span', { class: 'mc-ball b' + i, style: 'background:' + ['#ff6b6b', '#ffd166', '#4cc9f0', '#06d6a0', '#b78cf7', '#f4a261', '#ff8fab', '#3a86ff'][i] });
      })),
      h('div', { class: 'mc-base' }, h('div', { class: 'mc-knob' }), h('div', { class: 'mc-out' })));
    var btn = h('button', { class: 'btn primary big', id: 'gacha', onclick: spin }, '扭一个 ', coinEl(), ' ' + GACHA_COST);
    var body = h('div', { class: 'page' },
      h('div', { class: 'gacha' }, machine,
        h('div', { class: 'gacha-r' },
          h('h2', null, '扭蛋机'),
          h('p', { class: 'muted' }, '玩游戏赚金币，换神秘贴纸！'),
          h('div', { class: 'gacha-c' }, '我的金币：', coinEl(), ' ', coinsEl),
          btn,
          h('div', { class: 'muted small' }, '已收集 ' + have + ' / ' + all.length))));
    TT.stickerSets.forEach(function (set) {
      var items = set.items.filter(function (s) { return TT.emojiOK(s.e); });
      if (!items.length) return;
      var grid = h('div', { class: 'stk-grid' });
      items.forEach(function (s) {
        var id = set.id + ':' + s.en;
        var got = !!p.stickers[id];
        grid.appendChild(h('button', { class: 'stk' + (got ? ' got' : ''), onclick: function () {
          if (got) { snd.say(s.en); toast(s.en + ' · ' + s.zh); } else { snd.fx('tap'); toast('还没有抽到哦'); }
        } }, h('span', { class: 'stk-e' }, s.e), h('span', { class: 'stk-n' }, got ? s.en : '？')));
      });
      body.appendChild(h('div', { class: 'sec' }, h('h3', { style: 'color:' + set.color }, set.name), grid));
    });
    root.appendChild(topbar(p));
    root.appendChild(body);
    root.appendChild(nav('album'));

    var busy = false;
    function spin() {
      if (busy) return;
      if ((p.coins || 0) < GACHA_COST) {
        snd.fx('bad');
        btn.className = 'btn primary big shake';
        setTimeout(function () { btn.className = 'btn primary big'; }, 450);
        return toast('金币不够，去冒险赚金币吧！');
      }
      busy = true;
      p.coins -= GACHA_COST;
      var missing = all.filter(function (s) { return !p.stickers[s.id]; });
      var s = missing.length && (Math.random() < 0.75 || missing.length === all.length) ? TT.pick(missing) : TT.pick(all);
      var isNew = !p.stickers[s.id];
      p.stickers[s.id] = (p.stickers[s.id] || 0) + 1;
      if (!isNew) p.coins += 10;
      S.touch();
      coinsEl.textContent = String(p.coins);
      snd.fx('coin');
      machine.className = 'machine spin';
      setTimeout(function () {
        machine.className = 'machine';
        snd.fx('win');
        var m = modal([
          h('div', { class: 'cap-tag' }, isNew ? '✨ 新贴纸！' : '已经有啦，退还 10 金币'),
          h('div', { class: 'cap-e' }, s.e),
          h('div', { class: 'cap-en' }, s.en),
          h('div', { class: 'cap-zh' }, s.zh),
          h('div', { class: 'row' },
            h('button', { class: 'btn ghost', onclick: function () { snd.say(s.en); } }, '🔊 再听'),
            h('button', { class: 'btn primary grow', id: 'cap-ok', onclick: function () { m.close(); render(); } }, '收下！'))
        ], 'capsule');
        G.confetti(m.el, 22);
        snd.say(s.en);
        busy = false;
      }, 1300);
    }
  }

  /* ================= 家长中心 ================= */
  var parentOK = 0;
  function viewParent(p) {
    if (Date.now() - parentOK > 5 * 60000) {
      root.appendChild(topbar(p));
      root.appendChild(h('div', { class: 'page center' },
        h('div', { class: 'rv-big' }, '👪'), h('h2', null, '家长中心'),
        h('p', { class: 'muted' }, '学习报告、教材版本、休息提醒都在这里。'),
        h('button', { class: 'btn primary big', id: 'parent-enter', onclick: function () { gate(function () { parentOK = Date.now(); render(); }); } }, '进入家长中心')));
      root.appendChild(nav('parent'));
      return;
    }
    var st = S.wordStats(p), set = S.settings();
    var today = p.log[TT.today()] || { n: 0, c: 0, t: 0, s: 0 };
    var body = h('div', { class: 'page parent' });

    // ---- 报告 ----
    body.appendChild(h('div', { class: 'sec' },
      h('h3', null, p.avatar + ' ' + p.name + ' 的学习报告'),
      h('div', { class: 'kpis' },
        kpi(Math.round((today.s || 0) / 60), '今日分钟'),
        kpi(today.n, '今日活动'),
        kpi(today.t ? Math.round(today.c / today.t * 100) + '%' : '–', '今日正确率'),
        kpi(S.streak(p), '连续天数'),
        kpi(st.seen, '学过的词'),
        kpi(st.mastered, '已掌握'),
        kpi(S.totalStars(p), '星星'))));

    // 近 7 天
    var days = [], maxMin = 5;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var L = p.log[TT.today(d)];
      var mins = L ? Math.round((L.s || 0) / 60) : 0;
      maxMin = Math.max(maxMin, mins);
      days.push({ label: (d.getMonth() + 1) + '/' + d.getDate(), mins: mins, n: L ? L.n : 0 });
    }
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '最近 7 天 ', h('small', null, '每天学习分钟数')),
      h('div', { class: 'bars' }, days.map(function (x) {
        return h('div', { class: 'bar' },
          h('span', { class: 'bar-v' }, x.mins ? String(x.mins) : ''),
          h('i', { style: 'height:' + Math.max(3, Math.round(x.mins / maxMin * 100)) + '%', class: x.mins ? '' : 'zero' }),
          h('small', null, x.label));
      }))));

    // 各册进度
    var prog = h('div', { class: 'progs' });
    TT.booksFor(p.stage, p.ed).forEach(function (b) {
      var got = 0, max = 0;
      b.units.forEach(function (u) { got += S.unitStars(p, b.id + '/' + u.id); max += G.activities(u, TT.levelOf(b.stage)).length * 3; });
      prog.appendChild(h('div', { class: 'prog' }, h('span', null, b.title), h('div', { class: 'prog-b' }, h('i', { style: 'width:' + Math.round(got / max * 100) + '%' })), h('small', null, got + '/' + max)));
    });
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '课本进度 ', h('small', null, (TT.stageById[p.stage] || {}).name)), prog));

    // 易错词
    var weak = Object.keys(p.w).map(function (id) { return { id: id, rec: p.w[id] }; })
      .filter(function (x) { return x.rec[3] > 0; })
      .sort(function (a, b) { return (b.rec[3] - b.rec[2] * 0.3) - (a.rec[3] - a.rec[2] * 0.3); }).slice(0, 16);
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '需要多练的词'),
      weak.length ? h('div', { class: 'weak' }, weak.map(function (x) {
        var e = TT.findWord(x.id, p);
        if (!e) return null;
        return h('button', { class: 'weak-w', onclick: function () { snd.say(e.word.en); } }, h('b', null, e.word.en), h('small', null, TT.zhShort(e.word.zh) + ' · 错 ' + x.rec[3] + ' 次'));
      })) : h('p', { class: 'muted' }, '暂时没有，继续保持！')));

    // ---- 设置 ----
    var stageSel = h('select', { class: 'inp', onchange: function () { p.stage = stageSel.value; S.touch(); render(); } },
      TT.stages.map(function (s) { return h('option', { value: s.id, selected: s.id === p.stage ? 'selected' : null }, s.name + '（' + s.age + '）'); }));
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '设置'),
      setRow('当前年级', stageSel),
      setRow('教材（三～六年级）', seg([['xl', '湘鲁版'], ['new', '人教PEP 新版'], ['classic', '人教PEP 旧版']], p.ed, function (v) { p.ed = v; S.touch(); render(); }),
        '看课本封底的出版社：湖南教育出版社 / 山东教育出版社 → 湘鲁版；人民教育出版社 → 人教 PEP。如果单元标题和孩子的课本对不上，换一个试试。'),
      setRow('休息提醒', seg([[0, '关'], [10, '10分'], [15, '15分'], [20, '20分'], [30, '30分']], set.limitMin, function (v) { S.setSetting('limitMin', v); render(); }),
        '连续学习到时间后，提醒孩子让眼睛休息 1 分钟。'),
      setRow('中文语音提示', seg([[true, '开'], [false, '关']], set.zhVoice, function (v) { S.setSetting('zhVoice', v); render(); }), '给还不识字的小朋友读玩法说明。'),
      setRow('音效', seg([[true, '开'], [false, '关']], set.sfx, function (v) { S.setSetting('sfx', v); render(); }))));

    // ---- 档案 ----
    var plist = h('div', { class: 'plist' });
    S.profiles().forEach(function (q) {
      plist.appendChild(h('div', { class: 'prow' },
        h('span', { class: 'who-av sm' }, q.avatar),
        h('span', { class: 'grow' }, h('b', null, q.name), h('small', null, ' ' + ((TT.stageById[q.stage] || {}).name || ''))),
        h('button', { class: 'btn ghost sm', onclick: function () {
          var v = window.prompt('改个名字', q.name);
          if (v && v.replace(/\s/g, '')) { q.name = v.slice(0, 8); S.touch(); render(); }
        } }, '改名'),
        h('button', { class: 'btn ghost sm danger', onclick: function () {
          if (window.confirm('确定删除“' + q.name + '”的全部学习记录吗？删除后无法恢复。')) { S.removeProfile(q.id); render(); }
        } }, '删除')));
    });
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '玩家档案'), plist,
      h('button', { class: 'btn ghost', onclick: function () { TT.go('who/new'); } }, '＋ 添加一个人')));

    // ---- 离线 / 备份 ----
    var offBox = h('div', { class: 'muted' }, offlineText());
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '离线使用'), offBox,
      canSW() ? h('button', { class: 'btn ghost', id: 'dl-audio', onclick: function () { cacheAudio(Object.keys(TT.audioManifest || {}), offBox); } }, '⬇️ 下载全部语音到本机') : null));

    var ta = h('textarea', { class: 'inp ta', placeholder: '把备份文字粘贴到这里，再点“导入”' });
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '备份与换设备'),
      h('p', { class: 'muted' }, '学习记录只保存在这台设备上。换设备时：在旧设备点“导出”，把文字发到新设备，粘贴后点“导入”。'),
      ta,
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost', onclick: function () {
          ta.value = S.exportText(); ta.select();
          try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('请长按文字手动复制'); }
        } }, '导出'),
        h('button', { class: 'btn ghost', onclick: function () {
          if (!ta.value) return toast('请先粘贴备份文字');
          if (!window.confirm('导入会覆盖这台设备上现有的全部记录，确定吗？')) return;
          try { S.importText(ta.value); toast('导入成功'); TT.go('who'); } catch (e) { toast('这段文字不是有效的备份'); }
        } }, '导入'))));

    body.appendChild(h('div', { class: 'sec about' }, h('h3', null, '关于'),
      h('p', { class: 'muted' }, '团团英语岛 v' + VERSION + ' · 共 ' + countWords() + ' 个词条。',
        h('br'), '三～六年级：湘鲁版（湖南教育出版社 / 山东教育出版社，三年级起点），也可切换为人教版 PEP；一、二年级：人教版新起点；启蒙乐园按课本最先出现的话题编排。',
        h('br'), '词表和句型依据教材单元词汇表整理，不含课文原文。',
        h('br'), '出国旅游：泰语、越南语和对白的声音都是电脑合成的，人物是虚构的。签证、入境等信息请以官方最新通知为准。',
        h('br'), '学习记录只存在本机，应用不联网、无广告。')));

    root.appendChild(header('家长中心', 'hub'));
    root.appendChild(body);
    root.appendChild(nav('parent'));
  }
  function kpi(v, label) { return h('div', { class: 'kpi' }, h('b', null, String(v)), h('small', null, label)); }
  function setRow(label, control, hint) {
    return h('div', { class: 'set' }, h('div', { class: 'set-l' }, h('b', null, label), hint ? h('small', null, hint) : null), h('div', { class: 'set-c' }, control));
  }
  function seg(opts, value, onPick) {
    return h('div', { class: 'seg' }, opts.map(function (o) {
      return h('button', { class: o[0] === value ? 'on' : '', onclick: function () { snd.fx('tap'); onPick(o[0]); } }, o[1]);
    }));
  }
  function countWords() {
    var seen = {}, n = 0;
    TT.books.forEach(function (b) { b.units.forEach(function (u) { u.words.forEach(function (w) { if (!seen[w.id]) { seen[w.id] = 1; n++; } }); }); });
    return n;
  }

  /* ---------- 离线缓存 ---------- */
  function canSW() { return 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'); }
  function offlineText() {
    if (location.protocol === 'file:') return '这是安装版，所有内容和语音都已内置，完全离线可用。';
    if (canSW()) return '第一次打开后，应用本身会自动缓存。点下面的按钮可以把全部语音也存到本机，之后没有网络也能用。';
    return '当前通过局域网地址访问，需要保持电脑上的服务开着。部署到 HTTPS 网址或安装 APK 后可完全离线使用（见 README）。';
  }
  /* 把一批录音存到本机。list: 录音的文件名 (不带后缀) */
  function cacheAudio(list, box) {
    list = list.filter(function (id) { return TT.audioManifest && TT.audioManifest[id]; });
    if (!list.length || !window.caches) return toast('这个浏览器不支持离线缓存');
    var done = 0, fail = 0, i = 0, running = 0;
    box.textContent = '正在下载语音 0 / ' + list.length;
    window.caches.open('tt-audio-' + (TT.audioRev || 'v1')).then(function (cache) {
      function pump() {
        while (running < 6 && i < list.length) {
          var url = 'audio/' + list[i++] + '.m4a';
          running++;
          (function (u) {
            cache.match(u).then(function (hit) { return hit || cache.add(u); }).then(function () { done++; }, function () { fail++; }).then(function () {
              running--;
              if ((done + fail) % 25 === 0 || done + fail === list.length) box.textContent = '正在下载语音 ' + (done + fail) + ' / ' + list.length;
              if (done + fail === list.length) box.textContent = fail ? '完成，但有 ' + fail + ' 个没下载成功，可以再点一次。' : '✅ ' + list.length + ' 条语音已保存到本机，没有网络也能听。';
              else pump();
            });
          })(url);
        }
      }
      pump();
    });
  }

  /* ---------- 休息提醒 ---------- */
  var sessionSec = 0, resting = false;
  function tick() {
    if (document.hidden || resting) return;
    var p = S.me();
    var name = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'hub';
    if (!p || name === 'who' || name === 'parent') return;
    sessionSec += 15;
    S.addSeconds(p, 15);
    var lim = S.settings().limitMin;
    if (p.guest || (document.querySelector('.st-scene') && !document.querySelector('.result'))) return;      // 大人自己用不提醒; 旅游的一站走完再提醒
    if (lim && sessionSec >= lim * 60) rest();
  }
  function rest() {
    resting = true;
    snd.stop();
    var left = 60;
    var num = h('div', { class: 'rest-n' }, String(left));
    var btn = h('button', { class: 'btn primary big', disabled: 'disabled' }, '再等一下…');
    var m = modal([
      h('div', { class: 'rest-i' }, '👀'),
      h('h2', null, '眼睛休息一下'),
      h('p', { class: 'muted' }, '看看窗外远远的地方，眨眨眼睛。'),
      num, btn,
      h('button', { class: 'link', onclick: function () { gate(finish); } }, '家长跳过')
    ], 'rest');
    m.sticky = true;
    snd.sayZh('rest');
    var t = setInterval(function () {
      left--;
      num.textContent = String(Math.max(0, left));
      if (left <= 0) { clearInterval(t); btn.disabled = false; btn.textContent = '继续玩 ▶'; }
    }, 1000);
    btn.addEventListener('click', function () { if (left <= 0) finish(); });
    function finish() { clearInterval(t); m.sticky = false; m.close(); resting = false; sessionSec = 0; }
  }
  TT._rest = rest;

  /* ---------- 启动 ---------- */
  /* 给超大的 emoji 加上限 (见 TT.emojiCap) */
  var BIG = [['.l-card .pic-emoji', 7.5], ['.l-wait', 5.6], ['.q-prompt .pic-emoji', 5.25], ['.b-head .pic-emoji', 5.25], ['.mo-prompt .pic-emoji', 4.4],
    ['.opt .pic-emoji', 4], ['.l-row .pic-emoji', 4], ['.r-mascot', 4], ['.bo-mon', 3.5], ['.rv-panda', 3.4], ['.m-face .pic-emoji', 3.4], ['.r-star', 3.4],
    ['.speaker.big', 3.3], ['.logo-panda', 5.25], ['.mo-sign .pic-emoji', 2.75], ['.mo-face', 2.4]];
  function capEmoji() {
    var cap = TT.emojiCap();
    TT.emojiLimit = cap;
    if (!cap) return;
    var el = document.getElementById('emoji-cap') || document.head.appendChild(h('style', { id: 'emoji-cap' }));
    var remPx = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    var css = '';
    BIG.forEach(function (b) { if (b[1] * remPx > cap) css += b[0] + '{font-size:' + cap + 'px !important}'; });
    el.textContent = css;
  }

  /* 给 js/travel/pages.js 用的零件 */
  TT.ui = {
    root: function () { return root; }, topbar: topbar, header: header, modal: modal, toast: toast, starRow: starRow,
    canSW: canSW, cacheAudio: cacheAudio
  };

  TT.start = function () {
    root = document.getElementById('app');
    // 很老的浏览器 (学习机): 关掉背景里的装饰动画, 免得卡
    var cr = /Chrome\/(\d+)/.exec(navigator.userAgent);
    if (cr && +cr[1] < 75) document.documentElement.classList.add('lite');
    capEmoji();
    window.addEventListener('resize', function () { if (TT.emojiLimit) capEmoji(); });
    TT.debug = /[?&]debug=1/.test(location.search);
    window.addEventListener('hashchange', render);
    setInterval(tick, 15000);
    render();
    if (canSW()) {
      var sw = navigator.serviceWorker, had = !!sw.controller;      // 第一次安装也会触发 controllerchange, 那次不用刷新
      sw.addEventListener('controllerchange', function () {
        if (!had) { had = true; return; }
        newer = true;
        if (!document.querySelector('.game') && !modals.length) location.reload();      // 正在玩就等这一局结束
      });
      try { sw.register('sw.js'); } catch (e) {}
    }
  };
})();
