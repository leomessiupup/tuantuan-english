/* 团团英语岛 · 出国旅游 — 画面零件 (二): 飞机、行李、家具、寺庙、城市、国旗 */
(function () {
  var T = window.TT.travel, A = T.art;
  var R = A.R, C = A.C, E = A.E, P = A.P, L = A.L, X = A.X, G = A.G;
  var n = 0;

  /* 画面状态: on(状态) 之后才出现 / 出现某状态后消失 */
  A.on = function (state, body, cls) { return '<g class="st st-' + state + (cls ? ' ' + cls : '') + '">' + body + '</g>'; };
  A.off = function (state, body, cls) { return '<g class="un un-' + state + (cls ? ' ' + cls : '') + '">' + body + '</g>'; };

  /* 整屏渐变背景 (往四周多铺一些, 屏幕比例不同时会露出来) */
  A.wash = function (stops, y1, y2, x, y, w, h) {
    var id = 'tg' + (++n);
    return '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + y1 + '" x2="0" y2="' + y2 + '">' +
      stops.map(function (c, i) { return '<stop offset="' + (i / (stops.length - 1)).toFixed(3) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient></defs>' +
      (w ? R(x, y, w, h, 'url(#' + id + ')') : R(-300, -400, 1000, 740, 'url(#' + id + ')'));
  };
  A.clipTo = function (shape, body) {
    var id = 'tc' + (++n);
    return '<clipPath id="' + id + '">' + shape + '</clipPath><g clip-path="url(#' + id + ')">' + body + '</g>';
  };
  function rep(list, fn) { return list.map(fn).join(''); }
  A.rep = rep;
  function rot(a, body) { return '<g transform="rotate(' + a + ')">' + body + '</g>'; }
  A.rot = rot;
  A.tap = function (x, y, w, h) { return R(x, y, w, h, 'transparent'); };

  /* ---------- 大厅 ---------- */
  A.hall = function (o) {
    var y = o.y || 234, s = A.wash([o.wall, o.wall2 || o.wall], -60, y);
    s += R(-300, -400, 1000, 322, o.ceil || '#c6d8e8') + R(-300, -82, 1000, 6, 'rgba(0,0,0,.06)');
    s += rep([-250, -130, -10, 110, 230, 350, 470, 590], function (x) { return R(x, -100, 62, 9, '#fff', 4); });
    s += R(-300, y, 1000, 120, o.floor || '#e6ebf1') + R(-300, y, 1000, 4, o.line || 'rgba(0,0,0,.08)');
    s += rep([-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7], function (k) { return L('M' + (200 + k * 62) + ' ' + (y + 4) + ' L' + (200 + k * 128) + ' 340', 'rgba(0,0,0,.05)', 1.6); });
    s += L('M-300 ' + (y + 26) + ' L700 ' + (y + 26), 'rgba(0,0,0,.05)', 1.6);
    return s;
  };
  A.desk = function (x, y, w, c, c2, label, lc) {
    return R(x + 4, y + 8, w - 8, 110, c, 0) + R(x + 4, y + 8, w - 8, 9, 'rgba(0,0,0,.12)') + R(x, y - 2, w, 12, c2, 5) + R(x, y - 2, w, 4, 'rgba(255,255,255,.45)', 2) +
      (label ? R(x + w / 2 - label.length * 4.6 - 9, y + 27, label.length * 9.2 + 18, 24, lc ? 'rgba(255,255,255,.94)' : 'rgba(255,255,255,.2)', 12) + X(x + w / 2, y + 44, label, 14, lc || '#fff', { 'font-weight': 800 }) : '');
  };
  A.sign = function (x, y, w, h, c, lines, tc, hang) {
    var s = hang === false ? '' : L('M' + (x + 14) + ' ' + y + ' L' + (x + 14) + ' -400 M' + (x + w - 14) + ' ' + y + ' L' + (x + w - 14) + ' -400', 'rgba(90,110,130,.55)', 2);
    s += R(x, y, w, h, c, 7) + R(x + 2.5, y + 2.5, w - 5, h - 5, 'none', 5, { stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.4 });
    lines.forEach(function (l) { s += X(x + (l[3] != null ? l[3] : w / 2), y + l[1], l[0], l[2], l[4] || tc || '#fff', { 'font-weight': 800, 'text-anchor': l[5] || 'middle' }); });
    return s;
  };
  A.clock = function (x, y, r, hh, mm) {
    var s = C(0, 0, r, '#fff', { stroke: '#4b5d73', 'stroke-width': r * .14 });
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; s += C((Math.sin(a) * r * .74).toFixed(1), (-Math.cos(a) * r * .74).toFixed(1), i % 3 ? r * .035 : r * .07, '#4b5d73'); }
    s += rot((hh % 12) * 30 + mm / 2, L('M0 0 L0 ' + (-r * .44), '#2b2d42', r * .12)) + rot(mm * 6, L('M0 0 L0 ' + (-r * .66), '#2b2d42', r * .08)) + C(0, 0, r * .1, '#ff6b6b');
    return G(x, y, s);
  };
  A.plant = function (x, y, s) {
    var leaf = 'M0 0 C-14 -14 -14 -40 0 -58 C14 -40 14 -14 0 0 Z';
    return G(x, y, '<g transform="translate(0 -24)">' + rot(-46, P(leaf, '#2f9e6e')) + rot(46, P(leaf, '#2f9e6e')) + rot(-22, P(leaf, '#43b581')) + rot(22, P(leaf, '#43b581')) + P(leaf, '#5fcf98') + '</g>' + P('M-16 -26 L16 -26 L11 0 L-11 0 Z', '#e07a5f') + R(-18, -30, 36, 7, '#c9654b', 3), null, s || 1);
  };

  /* ---------- 飞机 / 行李 ---------- */
  A.jet = function (x, y, s, c, cls) {
    c = c || '#06d6a0';
    var b = P('M-58 -8 L-80 -46 L-60 -46 L-26 -14 Z', c) + P('M-96 0 C-96 -15 -78 -20 -58 -20 L66 -20 C90 -18 106 -6 108 3 C100 12 84 14 66 14 L-64 14 C-86 13 -96 8 -96 0 Z', '#fff') +
      P('M-95 4 C-90 11 -80 13 -64 14 L66 14 C84 14 100 12 108 3 C92 7 -70 9 -95 4 Z', '#d5e0ec') + L('M-90 2 C-60 5 70 5 104 2', c, 3.4) +
      P('M84 -13 C93 -10 99 -6 102 -3 L86 -3 Z', '#37506b');
    b += rep([-66, -54, -42, -30, -18, -6, 6, 18, 30, 42, 54], function (w) { return R(w, -10, 6, 7, '#8fb7da', 3); });
    b += R(68, -12, 8, 17, '#eef3f8', 3, { stroke: '#b9c8d8', 'stroke-width': 1 });
    b += P('M-2 3 L-44 44 L-24 44 L38 5 Z', '#b9c9d9') + R(-20, 17, 28, 12, '#8499ae', 6) + R(4, 18, 5, 10, '#62778c', 3) + P('M-86 -3 L-112 -13 L-98 -14 L-64 -4 Z', '#b9c9d9');
    return G(x, y, b, cls, s);
  };
  /* 小行李箱, 原点在底部中间。kind: panda / star / stripe */
  A.bag = function (x, y, s, c, kind, cls) {
    var b = L('M-9 -56 L-9 -70 L9 -70 L9 -56', '#5b6b80', 3.4) + R(-23, -58, 46, 54, c, 9) + R(-23, -58, 46, 54, 'none', 9, { stroke: 'rgba(0,0,0,.14)', 'stroke-width': 2 }) +
      C(-14, -2, 4, '#3a4253') + C(14, -2, 4, '#3a4253');
    if (kind === 'panda') b += '<g transform="translate(0 -30) scale(.34)">' + A.pandaHead() + '</g>';
    else if (kind === 'star') b += P('M0 -46 l4.4 9 9.9 1.4 -7.2 7 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.2 -7 9.9 -1.4 Z', '#ffe08a');
    else b += L('M-21 -44 L21 -44 M-21 -31 L21 -31 M-21 -18 L21 -18', 'rgba(255,255,255,.55)', 4);
    return G(x, y, b, cls, s);
  };
  A.trolley = function (x, y, s) {
    return G(x, y, L('M-24 -78 L-16 -8 L34 -8', '#8895a7', 5) + L('M-30 -78 L-16 -78', '#ff9f1c', 7) + L('M-19 -34 L6 -34 L6 -48 L-21 -48', '#8895a7', 3.4) + C(-12, -3, 6, '#3a4253') + C(28, -3, 6, '#3a4253'), null, s || 1);
  };

  /* ---------- 天空 / 植物 ---------- */
  A.cloud = function (x, y, s, o, cls) { return G(x, y, C(-22, 0, 14, '#fff') + C(-4, -8, 19, '#fff') + C(18, -2, 15, '#fff') + R(-34, -2, 66, 16, '#fff', 8), cls, s, { opacity: o == null ? .9 : o }); };
  A.palm = function (x, y, s, cls) {
    var leaf = 'M0 0 C16 -20 42 -18 56 8 C40 -4 20 0 0 0 Z';
    var top = rep([[-162, '#2c8f63'], [-128, '#38a874'], [162, '#2c8f63'], [-18, '#2c8f63'], [14, '#38a874'], [-52, '#4cc08a'], [-92, '#4cc08a']], function (l) { return rot(l[0], P(leaf, l[1])); });
    return G(x, y, L('M0 0 C5 -32 -6 -64 6 -98', '#a9744f', 9) + L('M-2 -18 L6 -20 M-1 -36 L6 -38 M-3 -56 L4 -58 M-1 -76 L6 -79', '#8a5c3c', 2) + G(6, -98, top + C(-4, 5, 5, '#8a5c3c') + C(5, 6, 5, '#7a4f33'), cls), null, s || 1);
  };
  A.lotus = function (x, y, s, c) {
    c = c || '#ff8fab';
    var q = 'M0 0 C-9 -8 -8 -22 0 -30 C8 -22 9 -8 0 0 Z';
    return G(x, y, rot(-62, P(q, c)) + rot(62, P(q, c)) + rot(-32, P(q, '#ffb3c6')) + rot(32, P(q, '#ffb3c6')) + P(q, '#ffd6e0'), null, s || 1);
  };
  A.lantern = function (x, y, s, c, cls) {
    return G(x, y, L('M0 -34 L0 -24', '#8a5c3c', 2) + C(0, 0, 32, c, { opacity: .18 }) + R(-9, -26, 18, 6, '#b5793b', 2) + E(0, 0, 21, 20, c) + L('M0 -20 L0 20 M-11 -17 C-18 -8 -18 8 -11 17 M11 -17 C18 -8 18 8 11 17', 'rgba(255,255,255,.4)', 1.8) + R(-9, 19, 18, 5, '#b5793b', 2) + L('M0 24 L0 38 M-4 25 L-5 35 M4 25 L5 35', '#ffd166', 2), cls, s || 1);
  };

  /* ---------- 建筑 ---------- */
  var GOLD = '#f2b632';
  A.wat = function (x, y, s) {
    var b = R(-74, -7, 148, 7, '#dccfb4', 2) + R(-66, -14, 132, 7, '#efe4cc', 2) + R(-52, -56, 104, 42, '#fffaf0');
    b += rep([-48, -30, 24, 42], function (c) { return R(c, -56, 6, 42, '#f0dcae') + R(c - 1, -18, 8, 4, GOLD); });
    b += P('M-12 -14 L-12 -38 L0 -52 L12 -38 L12 -14 Z', GOLD) + P('M-8 -14 L-8 -36 L0 -46 L8 -36 L8 -14 Z', '#a23b2a');
    b += P('M-76 -50 C-62 -54 -52 -66 -46 -80 L46 -80 C52 -66 62 -54 76 -50 Z', '#d9532c') + L('M-76 -50 L76 -50', GOLD, 4) + L('M-76 -50 C-62 -54 -52 -66 -46 -80 M76 -50 C62 -54 52 -66 46 -80', GOLD, 3.4);
    b += P('M-56 -76 C-44 -80 -36 -92 -31 -106 L31 -106 C36 -92 44 -80 56 -76 Z', '#2d8a5b') + L('M-56 -76 L56 -76', GOLD, 3.6) + L('M-56 -76 C-44 -80 -36 -92 -31 -106 M56 -76 C44 -80 36 -92 31 -106', GOLD, 3.2);
    b += P('M-38 -102 C-20 -110 -8 -130 0 -152 C8 -130 20 -110 38 -102 Z', '#d9532c') + L('M-38 -102 C-20 -110 -8 -130 0 -152 C8 -130 20 -110 38 -102 Z', GOLD, 3.4) + P('M-10 -107 L0 -130 L10 -107 Z', '#ffe7a0');
    b += L('M0 -152 C-5 -160 4 -164 0 -174 M-76 -50 C-82 -50 -85 -55 -84 -61 M76 -50 C82 -50 85 -55 84 -61 M-56 -76 C-61 -76 -64 -80 -63 -86 M56 -76 C61 -76 64 -80 63 -86 M-38 -102 C-43 -102 -45 -106 -44 -111 M38 -102 C43 -102 45 -106 44 -111', GOLD, 3.2);
    return G(x, y, b, null, s || 1);
  };
  A.chedi = function (x, y, s, c) {
    c = c || '#f2c14e';
    return G(x, y, R(-34, -8, 68, 8, '#d9a93a', 2) + R(-29, -15, 58, 7, c, 2) + R(-24, -21, 48, 6, '#d9a93a', 2) + P('M-21 -21 C-20 -46 -11 -54 -7 -64 L7 -64 C11 -54 20 -46 21 -21 Z', c) + P('M-10 -26 C-10 -44 -5 -52 -3 -62 L1 -62 C-1 -52 -4 -42 -3 -26 Z', 'rgba(255,255,255,.35)') + R(-8, -69, 16, 5, '#d9a93a', 2) + P('M-6 -69 L0 -126 L6 -69 Z', c) + L('M-4.6 -78 L4.6 -78 M-3.6 -88 L3.6 -88 M-2.6 -98 L2.6 -98', '#d9a93a', 2), null, s || 1);
  };
  A.chua = function (x, y, s) {
    var roof = '#a9452f', dark = '#8a3524';
    var b = R(-70, -7, 140, 7, '#bfae93', 2) + R(-60, -13, 120, 6, '#d8c8ac', 2) + R(-46, -52, 92, 39, '#f8e6c2');
    b += rep([-46, -24, 18, 40], function (c) { return R(c, -52, 6, 39, '#c0392b'); });
    b += R(-12, -42, 24, 29, '#7a3b25', 2) + L('M0 -42 L0 -13', '#5e2b1a', 1.6) + C(-31, -32, 5, '#7a3b25') + C(32, -32, 5, '#7a3b25');
    b += P('M-82 -64 C-66 -56 -56 -60 -46 -76 L46 -76 C56 -60 66 -56 82 -64 C76 -50 62 -46 50 -48 L-50 -48 C-62 -46 -76 -50 -82 -64 Z', roof) + L('M-50 -48 L50 -48', dark, 3) + L('M-34 -74 L-38 -51 M-17 -74 L-19 -51 M0 -74 L0 -51 M17 -74 L19 -51 M34 -74 L38 -51', dark, 1.5);
    b += R(-28, -94, 56, 18, '#f8e6c2') + rep([-28, -11, 6, 23], function (c) { return R(c, -94, 5, 18, '#c0392b'); });
    b += P('M-60 -106 C-47 -98 -38 -102 -30 -118 L30 -118 C38 -102 47 -98 60 -106 C55 -93 44 -89 34 -91 L-34 -91 C-44 -89 -55 -93 -60 -106 Z', roof) + L('M-34 -91 L34 -91', dark, 3) + L('M-20 -116 L-23 -94 M0 -116 L0 -94 M20 -116 L23 -94', dark, 1.5);
    b += L('M-30 -118 C-34 -126 -26 -130 -20 -124 M30 -118 C34 -126 26 -130 20 -124', GOLD, 3) + C(0, -123, 5, GOLD) + P('M0 -138 L4 -126 L-4 -126 Z', GOLD);
    return G(x, y, b, null, s || 1);
  };
  function tower(x, w, h, c, win) {
    var s = R(x, -h, w, h, c, 2), i, j;
    if (win) for (i = 0; i * 9 + 8 < h - 4; i++) for (j = 0; j * 8 + 5 < w - 3; j++) s += R(x + 4 + j * 8, -h + 6 + i * 9, 4, 5, win, 1);
    return s;
  }
  A.tower = tower;
  /* 越南的“筒子楼”: 又窄又高, 五颜六色 */
  function tube(x, w, h, c) { return R(x, -h, w, h, c, 1) + R(x - 2, -h - 3, w + 4, 5, 'rgba(0,0,0,.16)', 1) + rep([.2, .47, .74], function (k) { return R(x + w * .2, -h + h * k, w * .6, h * .15, 'rgba(255,255,255,.75)', 1) + L('M' + (x + w * .12) + ' ' + (-h + h * k + h * .17) + ' L' + (x + w * .88) + ' ' + (-h + h * k + h * .17), 'rgba(0,0,0,.25)', 1.6); }); }
  A.tube = tube;
  A.karst = function (x, y, s, c) { return G(x, y, P('M-34 0 C-36 -34 -30 -62 -14 -74 C-4 -80 10 -74 16 -60 C26 -46 32 -24 32 0 Z', c || '#5b9a7f') + P('M-14 -74 C-4 -80 10 -74 16 -60 C8 -56 -4 -60 -22 -52 C-20 -62 -18 -70 -14 -74 Z', '#7dbb97') + L('M-16 -42 L-18 -18 M4 -46 L6 -14 M18 -30 L20 -10', 'rgba(0,0,0,.12)', 2.4), null, s || 1); };
  A.longtail = function (x, y, s, cls) { return G(x, y, P('M-62 -8 C-40 4 36 4 74 -26 C62 2 44 12 20 12 L-44 12 C-54 10 -60 2 -62 -8 Z', '#a5673f') + L('M-60 -7 C-40 4 36 4 72 -24', '#7d4a2b', 2.6) + L('M72 -24 L70 -10 M73 -24 L76 -8 M74 -25 L80 -12', '#ff6b6b', 2.6) + P('M-34 -26 L22 -30 L26 -24 L-36 -20 Z', '#ffd166') + L('M-28 -22 L-28 0 M16 -25 L16 0', '#7d4a2b', 2.2), cls, s || 1); };
  A.elephant = function (x, y, s, cls) {
    var g = '#93a5b8', d = '#7b8ea3';
    return G(x, y, R(-34, -26, 15, 26, d, 6) + R(14, -26, 15, 26, d, 6) + E(-4, -40, 42, 27, g) + R(-24, -26, 15, 26, g, 6) + R(2, -26, 15, 26, g, 6) + C(40, -54, 21, g) + P('M52 -52 C66 -46 64 -24 60 -8 C59 -2 51 -2 52 -8 C55 -22 52 -34 42 -38 Z', g) + E(27, -54, 13, 18, d) + E(28, -54, 8, 12, '#c9b0b8') + C(47, -60, 2.6, '#2b2430') + P('M50 -42 C56 -38 60 -38 63 -41 C61 -34 53 -33 48 -37 Z', '#fff') + L('M-45 -46 C-52 -42 -52 -32 -50 -26', d, 3.4) + P('M-26 -64 C-14 -70 8 -70 18 -64 L16 -40 L-24 -40 Z', '#e63946') + L('M-25 -44 L17 -44', '#ffd166', 3) + C(-4, -54, 5, '#ffd166'), cls, s || 1);
  };

  /* ---------- 城市小景: 原点在底部中间, 宽约 220 ---------- */
  A.city = function (id) {
    var s = '';
    if (id === 'bkk') {
      s += tower(-104, 24, 66, '#b9cbe3', '#e6effa') + tower(-76, 20, 92, '#c9d7ea', '#eef4fc') + tower(56, 22, 84, '#c9d7ea', '#eef4fc') + tower(82, 26, 60, '#b9cbe3', '#e6effa') + tower(36, 16, 58, '#b9cbe3', '#e6effa');
      s += A.chedi(-44, 0, .78) + A.wat(10, 0, .62) + A.chedi(66, 0, .55) + R(-112, -2, 224, 8, '#7ecbe8', 3) + A.longtail(-74, 2, .36);
    } else if (id === 'cnx') {
      s += P('M-112 0 C-84 -58 -60 -66 -34 -34 C-14 -74 20 -82 46 -40 C66 -62 92 -52 112 0 Z', '#8fc9a9') + P('M-112 0 C-80 -32 -44 -30 -10 -16 C30 -38 80 -32 112 0 Z', '#6fb78f') + A.chedi(-34, 0, .88) + A.wat(-78, 0, .36) + A.elephant(48, 0, .72) + A.palm(96, 0, .5);
    } else if (id === 'hkt') {
      s += R(-112, -34, 224, 34, '#62c8e8') + A.karst(-66, -28, .74) + A.karst(70, -30, .6, '#6aa98c') + A.longtail(8, -20, .56, 'bob') + P('M-112 0 C-60 -18 60 -18 112 0 Z', '#ffe3a6') + A.palm(-92, 0, .7) + A.palm(92, 2, .56) + C(30, -76, 13, '#ffd166');
    } else if (id === 'han') {
      s += tube(-108, 20, 70, '#ffd6a5') + tube(-86, 18, 88, '#bde0fe') + tube(-66, 20, 62, '#ffc8dd') + tube(54, 18, 80, '#caffbf') + tube(74, 20, 64, '#ffe5a0') + tube(95, 16, 90, '#d7c6ff');
      s += E(0, -2, 64, 9, '#8fd3c8') + G(0, -4, R(-20, -12, 40, 10, '#b9a988', 2) + R(-15, -34, 30, 22, '#e3d3ae') + P('M-6 -12 L-6 -24 C-6 -30 6 -30 6 -24 L6 -12 Z', '#8a7350') + P('M-22 -34 L-14 -42 L14 -42 L22 -34 Z', '#a9452f') + R(-10, -56, 20, 14, '#e3d3ae') + P('M-16 -56 L-9 -64 L9 -64 L16 -56 Z', '#a9452f')) + A.lantern(-36, -58, .5, '#ff6b6b') + A.lantern(38, -62, .5, '#ffb703');
    } else if (id === 'dad') {
      s += R(-112, -30, 224, 30, '#64c6e6') + P('M-112 -28 C-84 -56 -58 -50 -40 -28 Z', '#7fbf9d') + P('M-104 -22 C-78 -64 -46 -64 -20 -30 C2 -2 34 -66 66 -36 C78 -24 90 -28 104 -44', 'none', { stroke: '#ffb703', 'stroke-width': 9, 'stroke-linecap': 'round' }) + P('M100 -52 C112 -56 118 -44 110 -38 C104 -34 98 -38 98 -44 Z', '#ffb703') + C(108, -46, 2, '#2b2430') + R(-112, -18, 224, 6, '#8fa3b8', 2) + rep([-80, -40, 0, 40, 80], function (x) { return R(x, -14, 5, 14, '#7b8ea3'); }) + P('M-112 0 C-60 -9 60 -9 112 0 Z', '#ffe3a6') + A.lantern(-6, -76, .5, '#ff6b6b') + A.lantern(22, -84, .42, '#4cc9f0');
    } else {
      s += tower(-104, 22, 58, '#c3cfe6', '#eef4fc') + tower(-78, 20, 82, '#d3dcee', '#f4f8fd') + tower(58, 24, 70, '#c3cfe6', '#eef4fc') + tower(86, 20, 54, '#d3dcee', '#f4f8fd');
      s += G(-22, 0, P('M-15 0 L-12 -84 C-10 -104 0 -116 6 -122 C12 -108 15 -94 15 -80 L17 0 Z', '#7fa8d6') + L('M-8 -14 L10 -14 M-8 -30 L10 -30 M-7 -46 L9 -46 M-6 -62 L9 -62 M-4 -78 L8 -78', 'rgba(255,255,255,.55)', 2) + E(14, -72, 15, 3.6, '#5b86b8'));
      s += G(28, 0, R(-14, -36, 28, 36, '#e9a58a') + R(-22, -44, 11, 44, '#d98b70') + R(11, -44, 11, 44, '#d98b70') + P('M-22 -44 L-16.500 -66 L-11 -44 Z', '#8c9db3') + P('M11 -44 L16.500 -66 L22 -44 Z', '#8c9db3') + P('M-5 0 L-5 -14 C-5 -20 5 -20 5 -14 L5 0 Z', '#8a4b36') + C(0, -26, 4.400, '#fff1d6')) + A.moto(-62, 4, .5) + A.moto(82, 4, .46, '#06d6a0');
    }
    return s;
  };
  A.moto = function (x, y, s, c, cls) {
    return G(x, y, C(-24, -10, 11, '#2b2d42') + C(-24, -10, 4, '#cfd8e6') + C(26, -10, 11, '#2b2d42') + C(26, -10, 4, '#cfd8e6') + P('M-30 -24 C-20 -32 -4 -32 2 -22 L10 -18 L18 -40 L24 -40 L26 -14 L16 -10 L-16 -10 Z', c || '#ff6b6b') + L('M18 -42 L10 -46', '#2b2d42', 3) + R(-22, -36, 26, 7, '#3a4253', 3) + L('M-8 -36 L-4 -60 L10 -46', '#4cc9f0', 9) + C(-2, -74, 9, '#eebd90') + P('M-12 -75 C-12 -88 9 -88 8 -75 Z', '#ffb703'), cls, s || 1);
  };

  /* ---------- 国旗 (圆角) ---------- */
  A.flag = function (trip, x, y, w, h) {
    var s;
    if (trip === 'th') s = R(0, 0, w, h, '#e0313b') + R(0, h / 6, w, h * 4 / 6, '#fff') + R(0, h / 3, w, h / 3, '#2d3b82');
    else if (trip === 'vi') {
      var r = h * .32, pts = '', i, a, q;
      for (i = 0; i < 10; i++) { a = i * Math.PI / 5; q = i % 2 ? r * .4 : r; pts += (i ? 'L' : 'M') + (w / 2 + Math.sin(a) * q).toFixed(2) + ' ' + (h / 2 - Math.cos(a) * q).toFixed(2) + ' '; }
      s = R(0, 0, w, h, '#da251d') + P(pts + 'Z', '#ffdd00');
    } else s = R(0, 0, w, h, '#ccc');
    return '<g transform="translate(' + x + ' ' + y + ')">' + A.clipTo('<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="' + (h * .1) + '"/>', s) + '</g>';
  };
})();
