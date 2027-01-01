/* 团团英语岛 · 出国旅游 — 页面: 入口(两大块) / 选国家 / 行程地图 / 口语本 / 护照
 * 页面的通用零件 (顶栏、弹窗…) 来自 ui.js 的 TT.ui */
(function () {
  var TT = window.TT, h = TT.h, S = TT.store, snd = TT.snd, T = TT.travel, A = T.art;
  var U = TT.ui;
  var V = T.views = {};

  function tap(fn) { return function (e) { snd.fx('tap'); fn(e); }; }
  function go(path) { return tap(function () { TT.go(path); }); }
  /* 老系统 (安卓 8 以前) 没有的表情, 换成意思差不多、早就有的 */
  var OLD = { '🧳': '💼', '🛕': '🏯', '🧊': '❄️', '🪧': '🚻' };
  var emo = T.emo = function (e, alt) { return TT.emojiOK(e) ? e : OLD[e] && TT.emojiOK(OLD[e]) ? OLD[e] : (alt || '📍'); };
  function theme(trip) {
    var r = U.root().style, t = T.trips[trip];
    r.setProperty('--c1', t ? t.c1 : '#1f8fe0');
    r.setProperty('--c2', t ? t.c2 : '#5cc8f5');
  }
  function stars(p, trip, sid) { return S.unitStars(p, T.unitKey(trip, sid)); }
  function maxStars(sc) { return sc.exam ? 3 : 6; }
  function total(p, trip) { var n = 0, m = 0; T.scenes.forEach(function (s) { n += stars(p, trip, s.id); m += maxStars(s); }); return [n, m]; }
  function doneCount(p, trip) { return T.scenes.filter(function (s) { return S.actStars(p, T.unitKey(trip, s.id), 'story') > 0; }).length; }
  function nextScene(p, trip) { for (var i = 0; i < T.scenes.length; i++) if (!S.actStars(p, T.unitKey(trip, T.scenes[i].id), 'story')) return T.scenes[i]; return null; }

  /* 旅游这一块自己的底栏 */
  function nav(trip, active) {
    var items = [['hub', '🏠', '首页', 'hub'], ['map', '🗺️', '行程', 'trip/' + trip], ['phr', '💬', '口语本', 'phrases/' + trip], ['pass', '🛂', '护照', 'passport']];
    return h('div', { class: 'nav' }, items.map(function (it) {
      return h('button', { class: 'nav-b' + (it[0] === active ? ' on' : ''), 'data-nav': 't-' + it[0], onclick: go(it[3]) }, h('span', { class: 'nav-i' }, emo(it[1], '●')), h('span', { class: 'nav-t' }, it[2]));
    }));
  }

  /* ================= 入口: 两大块 ================= */
  /* p 为空: 第一次打开, 还没有档案 */
  V.hub = function (p) {
    var root = U.root(), kid = p && !p.guest, st = kid && TT.stageById[p.stage];
    var trip = p ? T.state(p).cur : 'th', nx = p && nextScene(p, trip), dn = p ? doneCount(p, trip) : 0;
    root.style.setProperty('--c1', '#1f8fe0'); root.style.setProperty('--c2', '#5cc8f5');
    var ed = { xl: '湘鲁版', 'new': '人教版 PEP', classic: '人教版 PEP（旧版）' }[p && p.ed] || '湘鲁版';
    root.appendChild(p ? U.topbar(p) : h('div', { class: 'hub-logo' }, h('span', null, '🐼'), h('b', null, '团团英语岛')));
    root.appendChild(h('div', { class: 'page hub' },
      h('h2', { class: 'hub-h' }, '你好' + (kid ? '，' + p.name : '') + '！今天去哪儿？'),
      h('div', { class: 'hub-two' },
        h('button', { class: 'hub-c', id: 'hub-travel', onclick: go('travel') },
          h('span', { class: 'hub-art', html: A.hubTravel() }),
          h('span', { class: 'hub-t' }, h('b', null, '✈️ 出国旅游'), h('small', null, '泰国 · 越南　听得懂、说得出'),
            h('span', { class: 'hub-s' }, dn ? T.trips[trip].zh + ' ' + dn + '/' + T.scenes.length + ' 站' + (nx ? '，下一站：' + nx.zh : '，全部完成') : '从买机票开始，一路闯关到回家'))),
        h('button', { class: 'hub-c', id: 'hub-book', onclick: go('home') },
          h('span', { class: 'hub-art', html: A.hubBook() }),
          h('span', { class: 'hub-t' }, h('b', null, '📚 课本英语'), h('small', null, '跟着课本学单词、玩游戏'),
            h('span', { class: 'hub-s' }, !st ? '启蒙乐园 + 一到六年级' : st.name + (/^g[3-6]$/.test(st.id) ? ' · ' + ed : ''))))),
      !p ? null : h('div', { class: 'hub-more' },
        h('button', { class: 'btn ghost', onclick: go('album') }, '🎁 扭蛋机'),
        h('button', { class: 'btn ghost', onclick: go('parent') }, '👪 家长中心'),
        h('button', { class: 'btn ghost', onclick: go('who') }, '🔄 换人玩'))));
  };

  /* ================= 选国家 ================= */
  V.travel = function (p) {
    var root = U.root(), set = T.state(p);
    theme(null);
    var seg = h('div', { class: 'seg' }, [['f', '👩 我是女生'], ['m', '👨 我是男生']].map(function (o) {
      return h('button', { class: set.me === o[0] ? 'on' : '', 'data-me': o[0], onclick: tap(function () { set.me = o[0]; S.touch(); TT.refresh(); }) }, o[1]);
    }));
    root.appendChild(U.header('出国旅游', 'hub'));
    root.appendChild(h('div', { class: 'page' },
      h('h2', { class: 'tv-h' }, '想去哪个国家？'),
      h('div', { class: 'tv-two' }, T.tripList.map(function (k) {
        var t = T.trips[k], n = total(p, k), d = doneCount(p, k);
        return h('button', { class: 'tv-c', 'data-trip': k, onclick: tap(function () { set.cur = k; S.touch(); TT.go('trip/' + k); }) },
          h('span', { class: 'tv-art', html: A.country(k) }),
          h('span', { class: 'tv-t' }, h('span', { class: 'tv-f', html: A.flagSvg(k, 42) }),
            h('span', { class: 'tv-n' }, h('b', null, t.zh + ' ', h('i', null, t.en)), h('small', null, t.cities.map(function (c) { return c.zh; }).join(' · '))),
            h('span', { class: 'tv-s' }, d ? '★ ' + n[0] + '/' + n[1] : '出发 ▶')));
      })),
      h('div', { class: 'sec' }, h('h3', null, '你是谁？'),
        h('div', { class: 'set' }, h('div', { class: 'set-l' }, h('small', null, '泰语里，女生每句话最后说“卡”，男生说“卡普”。选好了，教你说的话和声音都会跟着变。')), h('div', { class: 'set-c' }, seg))),
      h('div', { class: 'sec how' }, h('h3', null, '怎么玩'),
        h('div', { class: 'how-r' }, [['🎬', '进画面', '买机票、过安检、打车、点菜……每一站都是一段会说话的动画。'], ['👂', '先听再看', '对方说当地话，或者带口音的英语；字幕等他说完才出现。🐢 可以放慢。'], ['👆', '点一点', '选回答、递护照、付钱、指路。画面里的东西点了也会说话。']].map(function (x) {
          return h('div', null, h('span', null, x[0]), h('b', null, x[1]), h('small', null, x[2]));
        })))));
  };

  /* ================= 行程地图 ================= */
  V.trip = function (p, trip) {
    var root = U.root(), set = T.state(p), t = T.trips[trip], my = set[trip], n = total(p, trip), nx = nextScene(p, trip);
    set.cur = trip;
    theme(trip);
    var city = T.cityOf(trip, my.city);
    var body = h('div', { class: 'page trip' });
    body.appendChild(h('div', { class: 'tp-hero' },
      h('div', { class: 'tp-art', html: A.country(trip) }),
      h('div', { class: 'tp-b' },
        h('div', { class: 'tp-h' }, h('span', { html: A.flagSvg(trip, 46) }), h('div', null, h('h2', null, t.zh + '之旅'), h('small', null, '★ ' + n[0] + ' / ' + n[1] + ' · 盖章 ' + doneCount(p, trip) + ' / ' + T.scenes.length))),
        h('div', { class: 'tp-c' }, h('span', null, '目的地'), t.cities.map(function (c) {
          return h('button', { class: 'chip-c' + (c.id === city.id ? ' on' : ''), 'data-city': c.id, onclick: tap(function () { my.city = c.id; S.touch(); TT.refresh(true); }) }, c.zh);
        })),
        nx ? h('button', { class: 'btn primary tp-go', id: 'tp-go', onclick: go('trip/' + trip + '/' + nx.id) }, (doneCount(p, trip) ? '继续：' : '出发：') + nx.zh + ' ▶') : h('button', { class: 'btn primary tp-go', id: 'tp-go', onclick: go('passport') }, '全部完成，看护照 🛂'))));

    // 路线
    var HEAD = { ticket: [emo('🧳') + ' 出发前', '国内和国际机场 · 标准英语'], border: ['🛬 到了' + t.zh, t.langZh + ' + 带当地口音的英语'], home: ['🏁 回家', '把路上听过的话再听一遍'] };
    var route = h('div', { class: 'route' });
    T.scenes.forEach(function (s, i) {
      if (HEAD[s.id]) route.appendChild(h('div', { class: 'rt-h' }, h('b', null, HEAD[s.id][0]), h('small', null, HEAD[s.id][1])));
      var got = stars(p, trip, s.id), left = i % 2 === 0, last = i === T.scenes.length - 1 || HEAD[T.scenes[i + 1].id];
      var now = nx && nx.id === s.id, done = !!my.stamps[s.id];
      route.appendChild(h('button', { class: 'rt ' + (left ? 'l' : 'r') + (now ? ' now' : '') + (done ? ' done' : ''), 'data-scene': s.id, onclick: tap(function () { sheet(p, trip, s); }) },
        last ? null : h('span', { class: 'rt-line', html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + (left ? 'M16 0 C16 62 84 38 84 100' : 'M84 0 C84 62 16 38 16 100') + '" vector-effect="non-scaling-stroke"/></svg>' }),
        h('span', { class: 'rt-o' }, h('span', { class: 'rt-i' }, emo(s.i)), now ? h('span', { class: 'rt-me', html: A.headIcon() }) : null, done ? h('span', { class: 'rt-ok' }, '✓') : null),
        h('span', { class: 'rt-t' }, h('b', null, s.zh), h('small', null, s.en), h('span', { class: 'rt-s' }, '★ ' + got + '/' + maxStars(s)))));
    });
    body.appendChild(route);

    // 小贴士
    body.appendChild(h('div', { class: 'sec' }, h('h3', null, '📌 去' + t.zh + '要知道'),
      h('div', { class: 'tips' }, t.tips.map(function (x) { return h('div', { class: 'tip' }, h('span', null, emo(x[0], '📌')), h('div', null, h('b', null, x[1]), h('small', null, x[2]))); })),
      h('p', { class: 'note' }, '签证、入境和电话号码会变，出发前请以大使馆和官方网站的最新通知为准。')));
    // 离线包
    if (U.canSW()) {
      var ids = T.allClips([trip]).map(function (c) { return c.id; }), box = h('div', { class: 'muted' }, '出国以后网络可能不好。出发前在 Wi-Fi 下点一下，' + t.zh + '这一路的声音就都存在手机里了（约 ' + Math.max(1, Math.round(ids.length * 0.0085)) + ' MB）。');
      body.appendChild(h('div', { class: 'sec' }, h('h3', null, '📦 离线包'), box,
        h('button', { class: 'btn ghost', id: 'dl-trip', onclick: function () { snd.fx('tap'); U.cacheAudio(ids, box); } }, '⬇️ 下载' + t.zh + '离线包')));
    }
    root.appendChild(U.header(h('span', null, t.zh + ' ', h('small', null, t.hello)), 'travel'));
    root.appendChild(body);
    root.appendChild(nav(trip, 'map'));
  };

  /* 点一站: 弹出小窗 */
  function sheet(p, trip, s) {
    var set = T.state(p), my = set[trip], key = T.unitKey(trip, s.id);
    var list = s.exam ? [] : T.linesOf(trip, s.id, my.city, set.me);
    var loc = list.filter(function (x) { return x.line.lang !== 'en'; }), en = list.filter(function (x) { return x.line.lang === 'en' && !x.mine; });
    var m = U.modal([
      h('button', { class: 'sh-x', 'aria-label': '关闭', onclick: tap(function () { m.close(); }) }, '✕'),
      h('div', { class: 'sh-art', html: A.scene(s.id, trip, my.city) }),
      h('div', { class: 'sh-b' },
        h('h3', null, '第 ' + s.no + ' 站 · ' + s.zh, h('small', null, s.en)),
        h('p', { class: 'muted' }, T.fillVars(T.by(s.goal, trip), trip, my.city)),
        h('div', { class: 'sh-act' },
          h('button', { class: 'btn primary', id: 'sh-play', onclick: go('trip/' + trip + '/' + s.id) }, s.exam ? '🏆 开始考验' : '🎬 开始剧情', U.starRow(S.actStars(p, key, 'story'))),
          s.exam ? null : h('button', { class: 'btn ghost', id: 'sh-quiz', onclick: go('trip/' + trip + '/' + s.id + '/quiz') }, '👂 听懂挑战', U.starRow(S.actStars(p, key, 'quiz')))),
        loc.length ? h('h4', null, T.trips[trip].langZh + '（点一下听）') : null, loc.length ? T.lineList(loc, 'local') : null,
        en.length ? h('h4', null, s.part === 1 ? '他们会说的英语' : '当地口音的英语') : null, en.length ? T.lineList(en, set.acc) : null)
    ], 'sheet');
  }
  V.openSheet = sheet;

  /* ================= 剧情 / 听懂挑战 ================= */
  V.play = function (p, trip, sid, mode) {
    var s = T.sceneById[sid];
    T.state(p).cur = trip;
    theme(trip);
    var hooks = {
      exit: function () { TT.go('trip/' + trip); },
      again: function () { TT.refresh(); },
      next: function (id) { TT.go('trip/' + trip + '/' + id); }
    };
    (mode === 'quiz' || s.exam ? T.quiz : T.story)(U.root(), p, trip, sid, hooks);
  };

  /* ================= 口语本 ================= */
  V.phrases = function (p, trip, cat) {
    var root = U.root(), set = T.state(p), t = T.trips[trip];
    theme(trip);
    var c = T.cats[0];
    T.cats.forEach(function (x) { if (x.id === cat) c = x; });
    var chips = h('div', { class: 'stage-row ph-cats' }, T.cats.map(function (x) {
      return h('button', { class: 'stage-chip' + (x === c ? ' on' : ''), 'data-cat': x.id, onclick: tap(function () { TT.go('phrases/' + trip + '/' + x.id, true); }) }, h('span', null, emo(x.i, '▪️')), x.zh);
    }));
    var voice = c.id === 'num' || c.id === 'sign' ? 'f1' : 'me' + set.me;
    var list = h('div', { class: 'ph' + (c.id === 'num' ? ' nums' : '') }, c.keys.map(function (k) {
      var l = T.line('@' + k, voice, trip, set[trip].city);
      var row = h('div', { class: 'ph-r', 'data-key': k });
      row.appendChild(h('button', { class: 'ph-m', onclick: function () { hi(row); T.sayLine(l, 'local'); } },
        h('span', { class: 'ph-zh' }, l.zh), h('span', { class: 'ph-loc', lang: trip }, l.text),
        h('span', { class: 'ph-say' }, l.say, l.rom ? h('i', null, l.rom) : null)));
      row.appendChild(h('div', { class: 'ph-a' },
        h('button', { 'aria-label': '慢速', onclick: function () { hi(row); T.sayLine(l, 'local', 0.68); } }, '🐢'),
        h('button', { 'aria-label': '英语', class: 'en', onclick: function () { hi(row); snd.clip(T.clip('en_f1', l.en), l.en, 'en'); } }, 'EN'),
        c.id === 'num' ? null : h('button', { 'aria-label': '给对方看', onclick: tap(function () { show(l, trip); }) }, '📱')));
      return row;
    }));
    function hi(row) { var o = list.querySelector('.on'); if (o) o.classList.remove('on'); row.classList.add('on'); }
    root.appendChild(U.header(t.langZh + '口语本', 'trip/' + trip, h('button', { class: 'hdr-sw', onclick: tap(function () { var o = trip === 'th' ? 'vi' : 'th'; set.cur = o; S.touch(); TT.go('phrases/' + o + '/' + c.id, true); }) }, trip === 'th' ? '换越南语' : '换泰语')));
    root.appendChild(h('div', { class: 'page' }, chips,
      h('p', { class: 'ph-tip muted' }, c.id === 'sign' ? '路上常见的牌子，先认个脸熟。' : '点句子听发音 · 🐢 慢速 · EN 英语 · 📱 放大给对方看。中文谐音只是帮助记忆，以声音为准。'), list));
    root.appendChild(nav(trip, 'phr'));
    var on = chips.querySelector('.on');
    if (on) chips.scrollLeft = Math.max(0, on.offsetLeft - 60);
  };
  /* 说不清楚的时候, 放大给对方看 */
  function show(l, trip) {
    var m = U.modal([
      h('div', { class: 'sc-loc', lang: trip }, l.text),
      h('div', { class: 'sc-en' }, l.en), h('div', { class: 'sc-zh' }, l.zh),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: function () { m.close(); } }, '关闭'), h('button', { class: 'btn primary grow', onclick: function () { T.sayLine(l, 'local'); } }, '🔊 播放给对方听'))
    ], 'showcard');
  }

  /* ================= 护照 ================= */
  V.passport = function (p) {
    var root = U.root(), set = T.state(p);
    theme(set.cur);
    var pages = T.tripList.map(function (k) {
      var my = set[k], t = T.trips[k], n = 0;
      var grid = h('div', { class: 'pp-g' }, T.scenes.map(function (s, i) {
        var d = my.stamps[s.id];
        if (d) n++;
        return h('div', { class: 'pp-s' + (d ? ' got' : '') }, d ? h('span', { html: A.stamp(s, k, d.replace(/-/g, '.'), i) }) : h('span', { class: 'pp-e' }, String(s.no), h('small', null, s.zh)));
      }));
      return h('div', { class: 'pp-p' }, h('div', { class: 'pp-h' }, h('span', { html: A.flagSvg(k, 34) }), h('b', null, t.zh), h('small', null, '盖章 ' + n + ' / ' + T.scenes.length)), grid);
    });
    root.appendChild(U.header('我的护照', 'travel'));
    root.appendChild(h('div', { class: 'page' },
      h('div', { class: 'pp-me' }, h('div', { class: 'pp-av' }, p.avatar), h('div', null, h('b', null, p.name), h('small', null, 'PASSPORT · 团团旅行社'), h('p', null, '玩完一站剧情，就会盖上一个章。'))), pages));
    root.appendChild(nav(set.cur, 'pass'));
  };
})();
