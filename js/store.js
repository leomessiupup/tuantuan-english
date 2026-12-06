/* 团团英语岛 — 存档 (全部保存在本机 localStorage, 不联网) */
(function () {
  var TT = window.TT;
  var KEY = 'tuantuan.v1';
  var mem = null;

  function blank() {
    return { v: 1, edv: 2, cur: null, profiles: [], settings: { sfx: true, zhVoice: true, limitMin: 20 } };
  }

  function load() {
    if (mem) return mem;
    try {
      var raw = window.localStorage.getItem(KEY);
      mem = raw ? JSON.parse(raw) : blank();
    } catch (e) { mem = blank(); }
    if (!mem || typeof mem !== 'object' || !Array.isArray(mem.profiles)) mem = blank();
    if (!mem.settings) mem.settings = blank().settings;
    migrate(mem);
    return mem;
  }

  /* 教材: 'xl' 湘鲁版(默认) / 'new' 人教 PEP 新版 / 'classic' 人教 PEP 经典版。
   * 最早的版本只有人教版; 升级后把已有档案一次性切到湘鲁版 (家长中心里可以再改回去)。 */
  function migrate(st) {
    if (st.edv === 2) return;
    st.profiles.forEach(function (p) { p.ed = 'xl'; });
    st.edv = 2;
  }

  var saveTimer = null;
  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 存储不可用时只保留在内存 */ }
    }, 60);
  }
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {}
  }
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });

  var S = TT.store = {};

  S.state = function () { return load(); };
  S.settings = function () { return load().settings; };
  S.setSetting = function (k, v) { load().settings[k] = v; save(); };

  S.profiles = function () { return load().profiles; };
  S.me = function () {
    var st = load();
    for (var i = 0; i < st.profiles.length; i++) if (st.profiles[i].id === st.cur) return st.profiles[i];
    return null;
  };
  S.select = function (id) { load().cur = id; save(); };

  S.addProfile = function (name, avatar, stage) {
    var p = {
      id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      name: name, avatar: avatar, stage: stage, ed: 'xl',
      coins: 0, act: {}, w: {}, stickers: {}, streak: { last: '', n: 0 }, log: {}, last: null
    };
    load().profiles.push(p);
    load().cur = p.id;
    save();
    return p;
  };
  S.removeProfile = function (id) {
    var st = load();
    st.profiles = st.profiles.filter(function (p) { return p.id !== id; });
    if (st.cur === id) st.cur = st.profiles.length ? st.profiles[0].id : null;
    save();
  };
  S.touch = save;

  /* ---------- 活动成绩 ---------- */
  S.actStars = function (p, unitKey, act) {
    var a = p.act[unitKey];
    return a && a[act] ? a[act] : 0;
  };
  S.unitStars = function (p, unitKey) {
    var a = p.act[unitKey], n = 0, k;
    if (a) for (k in a) n += a[k];
    return n;
  };
  S.totalStars = function (p) {
    var n = 0, k;
    for (k in p.act) n += S.unitStars(p, k);
    return n;
  };
  /* 记录一次活动结果, 返回 { gained: 新增星星, coins: 获得金币 } */
  S.recordAct = function (p, unitKey, act, stars, correct, total) {
    var a = p.act[unitKey] || (p.act[unitKey] = {});
    var before = a[act] || 0;
    var gained = Math.max(0, stars - before);
    if (stars > before) a[act] = stars;
    var coins = (correct || 0) + stars * 3 + gained * 4;
    p.coins = (p.coins || 0) + coins;
    S.bumpDay(p, correct || 0, total || 0, 1);
    save();
    return { gained: gained, coins: coins };
  };

  /* ---------- 每日记录 / 连续打卡 ---------- */
  S.bumpDay = function (p, correct, total, acts) {
    var d = TT.today();
    var L = p.log[d] || (p.log[d] = { n: 0, c: 0, t: 0, s: 0 });
    L.n += acts || 0; L.c += correct; L.t += total;
    if (p.streak.last !== d) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      p.streak.n = (p.streak.last === TT.today(y)) ? p.streak.n + 1 : 1;
      p.streak.last = d;
    }
    // 只保留最近 60 天
    var keys = Object.keys(p.log).sort();
    while (keys.length > 60) delete p.log[keys.shift()];
  };
  S.addSeconds = function (p, sec) {
    var d = TT.today();
    var L = p.log[d] || (p.log[d] = { n: 0, c: 0, t: 0, s: 0 });
    L.s = (L.s || 0) + sec;
    save();
  };
  S.streak = function (p) {
    if (!p.streak.last) return 0;
    var d = TT.today();
    if (p.streak.last === d) return p.streak.n;
    var y = new Date(); y.setDate(y.getDate() - 1);
    return p.streak.last === TT.today(y) ? p.streak.n : 0;
  };

  /* ---------- 单词掌握度: 莱特纳盒子 0..5 ----------
   * p.w[id] = [盒子, 上次练习的日号, 答对次数, 答错次数, 上次升级的日号] */
  var GAP = [0, 1, 2, 4, 7, 15];
  S.word = function (p, id) { return p.w[id] || null; };
  S.seen = function (p, id) {
    if (!p.w[id]) { p.w[id] = [0, TT.dayNo(), 0, 0]; save(); }
  };
  S.mark = function (p, id, ok) {
    var r = p.w[id] || (p.w[id] = [0, 0, 0, 0, 0]);
    var today = TT.dayNo();
    if (ok) {
      // 同一天里答对再多次也只升一级: 要隔天还记得, 才算真的记住
      if (r[4] !== today) { r[0] = Math.min(5, r[0] + 1); r[4] = today; }
      r[2]++;
    } else {
      r[0] = Math.max(1, r[0] - 1); r[3]++;
    }
    r[1] = today;
    save();
  };
  S.isDue = function (rec, today) {
    if (!rec) return false;
    return today - rec[1] >= GAP[rec[0]];
  };
  S.mastered = function (rec) { return !!rec && rec[0] >= 3; };
  S.wordStats = function (p) {
    var seen = 0, mastered = 0, k;
    for (k in p.w) { seen++; if (p.w[k][0] >= 3) mastered++; }
    return { seen: seen, mastered: mastered };
  };

  /* ---------- 备份 ---------- */
  S.exportText = function () { return JSON.stringify(load()); };
  S.importText = function (txt) {
    var obj = JSON.parse(txt);
    if (!obj || !Array.isArray(obj.profiles)) throw new Error('bad');
    obj.profiles.forEach(function (p) {
      if (!p.id || typeof p.name !== 'string') throw new Error('bad');
      p.act = p.act || {}; p.w = p.w || {}; p.stickers = p.stickers || {};
      p.streak = p.streak || { last: '', n: 0 }; p.log = p.log || {}; p.coins = p.coins || 0;
      p.ed = p.ed || 'xl';
    });
    if (!obj.settings) obj.settings = blank().settings;
    migrate(obj);
    mem = obj;
    saveNow();
  };
  S.resetAll = function () { mem = blank(); saveNow(); };
})();
