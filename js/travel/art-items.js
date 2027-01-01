/* 团团英语岛 · 出国旅游 — 物品, 答题卡片, 纸币, 印章, 封面 */
(function () {
  var T = window.TT.travel, A = T.art;
  var R = A.R, C = A.C, E = A.E, P = A.P, L = A.L, X = A.X, G = A.G, rep = A.rep, rot = A.rot;
  var B9 = { 'font-weight': 900 }, B8 = { 'font-weight': 800 };
  function svg(w, h, body, cls) { return '<svg class="' + (cls || 'pic-svg') + '" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>'; }

  /* ---------- 背包里的东西 (64×64) ---------- */
  function qr(x, y, s) {
    var b = '', bits = '1110111100110101101101011', i;
    for (i = 0; i < 25; i++) if (bits.charAt(i) === '1') b += R(x + (i % 5) * s, y + Math.floor(i / 5) * s, s + .2, s + .2, '#2b2d42');
    return b;
  }
  var ITEM = {
    passport: function () { return R(14, 6, 36, 52, '#8f1d2f', 5) + R(14, 6, 5, 52, 'rgba(0,0,0,.18)', 3) + X(33, 20, '护照', 8.500, '#f3c95f', B9) + C(33, 33, 8, 'none', { stroke: '#f3c95f', 'stroke-width': 2 }) + P('M33 27.500 l1.700 3.500 3.800 .5 -2.800 2.700 .7 3.800 -3.400 -1.800 -3.400 1.800 .7 -3.800 -2.800 -2.700 3.800 -.5 Z', '#f3c95f') + X(33, 51.500, 'PASSPORT', 5.400, '#f3c95f', B9); },
    ticket: function () { return '<g transform="rotate(-10 32 32)">' + R(6, 18, 52, 28, '#fff', 4, { stroke: '#c5d3e2', 'stroke-width': 1.400 }) + R(6, 18, 52, 9, '#3a86ff', 4) + X(25, 25, 'TICKET', 6, '#fff', B9) + G(24, 37, A.jet(0, 0, .15, '#3a86ff')) + L('M45 18 L45 46', '#c5d3e2', 1.400, { 'stroke-dasharray': '2 2' }) + L('M50 32 L50 42 M53 32 L53 42', '#2b2d42', 1.600) + '</g>'; },
    pass: function () { return R(5, 17, 54, 31, '#fff', 4, { stroke: '#c5d3e2', 'stroke-width': 1.400 }) + R(5, 17, 54, 9, '#06b27c', 4) + X(25, 24, 'BOARDING PASS', 4.200, '#fff', B9) + X(17, 40, 'B12', 11, '#2b2d42', B9) + X(35, 39, '12A', 7, '#7a8399', B9) + L('M44 17 L44 48', '#c5d3e2', 1.400, { 'stroke-dasharray': '2 2' }) + qr(47, 31, 2.200); },
    phone: function () { return R(18, 5, 28, 54, '#2b2d42', 7) + R(21, 11, 22, 41, '#8ed1fc', 3) + C(32, 55.500, 1.800, '#8a93a8') + R(24, 15, 7, 7, '#ffd166', 2) + R(33, 15, 7, 7, '#ff8fab', 2) + R(24, 24, 7, 7, '#7ef0c5', 2) + R(33, 24, 7, 7, '#b78cf7', 2) + R(24, 41, 16, 6, '#fff', 3); },
    laptop: function () { return R(12, 14, 40, 28, '#4b5d73', 4) + R(15, 17, 34, 22, '#8ed1fc', 2) + P('M15 39 L30 17 L42 17 L27 39 Z', 'rgba(255,255,255,.35)') + P('M5 46 L12 42 L52 42 L59 46 C59 49 57 50 55 50 L9 50 C7 50 5 49 5 46 Z', '#aab9ca') + R(26, 43, 12, 2.500, '#7c8b9f', 1); },
    water: function () { return P('M26 16 L38 16 C43 20 44 24 44 29 L44 55 C44 58 42 59 40 59 L24 59 C22 59 20 58 20 55 L20 29 C20 24 21 20 26 16 Z', '#a8defa') + R(25, 6, 14, 9, '#3a86ff', 3) + R(20, 31, 24, 15, '#fff') + X(32, 41.500, 'WATER', 6.500, '#3a86ff', B9) + R(24, 20, 3, 34, 'rgba(255,255,255,.6)', 1.500); },
    tshirt: function () { return P('M22 10 L8 18 L13 31 L19 28 L19 56 L45 56 L45 28 L51 31 L56 18 L42 10 C39 16 25 16 22 10 Z', '#ff6b6b') + P('M22 10 C25 16 39 16 42 10 L39 9 C36 13 28 13 25 9 Z', '#d94f4f') + P('M32 28 l2.600 5.300 5.800 .8 -4.200 4.100 1 5.800 -5.200 -2.700 -5.200 2.700 1 -5.800 -4.200 -4.100 5.800 -.8 Z', '#ffe08a'); },
    book: function () { return P('M32 14 C25 9 14 9 7 12 L7 51 C14 48 25 48 32 53 C39 48 50 48 57 51 L57 12 C50 9 39 9 32 14 Z', '#fff', { stroke: '#3a86ff', 'stroke-width': 3 }) + L('M32 14 L32 53', '#3a86ff', 2.400) + L('M13 20 L26 21 M13 28 L26 29 M13 36 L26 37 M38 21 L51 20 M38 29 L51 28 M38 37 L51 36', '#b9c8d8', 2.400); },
    apple: function () { return P('M32 20 C24 12 9 15 9 32 C9 48 20 58 27 57 C30 56 34 56 37 57 C44 58 55 48 55 32 C55 15 40 12 32 20 Z', '#ef476f') + P('M17 26 C18 21 22 20 25 21 C21 24 20 29 19 34 C17 32 16 29 17 26 Z', 'rgba(255,255,255,.5)') + L('M32 20 C31 14 33 10 36 7', '#8a5c3c', 3) + P('M35 14 C38 7 46 6 50 8 C48 14 41 17 35 14 Z', '#5fcf98'); },
    card: function () { return R(5, 15, 54, 35, '#5b5fef', 6) + R(5, 22, 54, 8, '#2b2d42') + R(11, 35, 11, 8, '#ffd166', 2) + X(44, 45, 'BANK', 7, '#fff', B9) + C(49, 36, 0, '#fff'); },
    cash: function () { return '<g transform="rotate(8 32 32)">' + R(7, 14, 48, 26, '#c9575f', 3) + '</g><g transform="rotate(-6 32 36)">' + R(7, 22, 50, 27, '#e2717a', 3) + R(10, 25, 44, 21, 'none', 2, { stroke: '#fbd5d8', 'stroke-width': 1.400 }) + C(32, 35.500, 8, '#fbd5d8') + X(32, 39.500, '¥', 11, '#c9575f', B9) + '</g>'; },
    glasses: function () { return L('M8 24 L16 22 M56 24 L48 22', '#2b2d42', 4) + P('M8 24 L29 24 C30 38 25 43 18 43 C11 43 7 37 8 24 Z', '#2b2d42') + P('M35 24 L56 24 C57 37 53 43 46 43 C39 43 34 38 35 24 Z', '#2b2d42') + L('M28 26 C30 23 34 23 36 26', '#2b2d42', 4) + P('M12 28 L18 28 L14 37 C12 35 12 31 12 28 Z', 'rgba(255,255,255,.4)') + P('M39 28 L45 28 L41 37 C39 35 39 31 39 28 Z', 'rgba(255,255,255,.4)'); },
    umbrella: function () { return L('M32 10 L32 50 C32 58 22 58 22 51', '#8a5c3c', 3.400) + P('M6 33 C8 15 20 9 32 9 C44 9 56 15 58 33 C54 29 49 29 45 33 C41 29 36 29 32 33 C28 29 23 29 19 33 C15 29 10 29 6 33 Z', '#b78cf7') + P('M19 33 C20 20 25 13 32 9 C39 13 44 20 45 33 C41 29 36 29 32 33 C28 29 23 29 19 33 Z', '#d7c2fb') + L('M32 9 L32 5', '#8a5c3c', 3); },
    teddy: function () { return C(18, 15, 8, '#b5793b') + C(46, 15, 8, '#b5793b') + C(18, 15, 4, '#e0b07a') + C(46, 15, 4, '#e0b07a') + E(32, 46, 17, 14, '#b5793b') + E(32, 48, 10, 9, '#e0b07a') + C(13, 44, 6, '#b5793b') + C(51, 44, 6, '#b5793b') + C(32, 24, 17, '#c98f4c') + E(32, 29, 8, 6, '#f0d3a8') + C(25, 22, 2.400, '#2b2d42') + C(39, 22, 2.400, '#2b2d42') + E(32, 26.500, 2.800, 2, '#2b2d42') + C(21, 58, 6, '#c98f4c') + C(43, 58, 6, '#c98f4c'); },
    sandwich: function () { return P('M5 42 L32 11 L59 42 Z', '#f0c98a') + P('M9 42 L32 16 L55 42 Z', '#fbe7c2') + P('M4 42 C8 48 14 40 18 45 C22 50 28 41 32 46 C36 50 42 41 46 45 C50 50 56 41 60 42 L60 46 L4 46 Z', '#5fcf98') + R(6, 46, 52, 4, '#ef476f', 2) + R(5, 49, 54, 7, '#f0c98a', 3); },
    tdac: function () { return R(14, 3, 36, 58, '#2b2d42', 7) + R(17, 9, 30, 46, '#fff', 2) + R(17, 9, 30, 11, '#7b3ff2', 2) + X(32, 17, 'TDAC', 7.500, '#fff', B9) + qr(22, 25, 4) + R(22, 49, 20, 3, '#c5d3e2', 1.500); },
    visa: function () { return R(8, 10, 48, 44, '#fdf6e3', 4, { stroke: '#dcc79c', 'stroke-width': 1.400 }) + X(23, 23, 'VISA', 10, '#b5432f', B9) + R(40, 15, 11, 14, '#c5d3e2', 1) + C(45.500, 20, 3, '#8a9bb0') + P('M41 29 C41 24 50 24 50 29 Z', '#8a9bb0') + L('M13 30 L34 30 M13 36 L30 36 M13 42 L33 42', '#dcc79c', 2.400) + '<g transform="rotate(-14 42 42)">' + C(42, 42, 9, 'none', { stroke: '#da251d', 'stroke-width': 2 }) + X(42, 45, 'OK', 7.500, '#da251d', B9) + '</g>'; },
    hat: function () { return E(32, 44, 28, 8, '#e9c27a') + P('M16 43 C15 18 49 18 48 43 C40 48 24 48 16 43 Z', '#f5dca0') + P('M16 41 C25 46 39 46 48 41 L48 35 C39 40 25 40 16 35 Z', '#ff6b6b'); },
    map: function () { return P('M6 15 L22 9 L42 15 L58 9 L58 49 L42 55 L22 49 L6 55 Z', '#dff5d8') + P('M22 9 L42 15 L42 55 L22 49 Z', '#c4e8bb') + L('M11 42 C18 30 26 44 32 32 C38 20 46 30 52 20', '#ff6b6b', 2.600, { 'stroke-dasharray': '5 4' }) + P('M48 22 C44 16 47 11 51 11 C55 11 58 16 54 22 L51 27 Z', '#ef476f') + C(51, 16, 2, '#fff') + C(12, 43, 3, '#3a86ff'); }
  };
  A.item = function (id) { return svg(64, 64, ITEM[id] ? ITEM[id]() : X(32, 40, '?', 30, '#7a8399'), 'pic-svg item'); };

  /* ---------- 钱 ---------- */
  var DEN = {
    th: [[1000, '#a07c63', '#e9d8cb'], [500, '#8f63ab', '#e3d3ee'], [100, '#cf5560', '#f7d4d7'], [50, '#4f86cc', '#d3e2f6'], [20, '#5aa35c', '#d5ecd5'], [10, 'coin'], [5, 'coin'], [1, 'coin']],
    vi: [[500000, '#3f97ae', '#d0e9ef'], [200000, '#b0664f', '#f0d9d1'], [100000, '#5f9f5b', '#d7ebd5'], [50000, '#bb5c90', '#f3d6e6'], [20000, '#4f7cc4', '#d3dff4'], [10000, '#bd953c', '#f1e5c6']]
  };
  A.fmt = function (trip, v) {
    return trip === 'vi' ? String(v).replace(/\B(?=(\d{3})+$)/g, '.') + ' ₫' : String(v) + ' ฿';
  };
  /* 中文里怎么说: 20 万 / 300 */
  A.fmtZh = function (trip, v) { return trip === 'vi' ? (v >= 10000 ? v / 10000 + ' 万' : String(v)) + '越南盾' : v + ' 泰铢'; };
  function noteFace(trip, d, w, h) {
    var txt = trip === 'vi' ? String(d[0]).replace(/\B(?=(\d{3})+$)/g, '.') : String(d[0]);
    return R(0, 0, w, h, d[1], h * .1) + R(w * .04, h * .08, w * .92, h * .84, d[2], h * .07) + C(w * .74, h * .52, h * .27, d[1], { opacity: .28 }) +
      (trip === 'vi' ? G(w * .74, h * .72, P('M0 0 C-5 -4 -5 -12 0 -16 C5 -12 5 -4 0 0 Z M-2 0 C-10 -1 -13 -7 -12 -12 C-7 -11 -3 -6 -2 0 Z M2 0 C10 -1 13 -7 12 -12 C7 -11 3 -6 2 0 Z', d[1]), null, h / 44) : G(w * .74, h * .76, P('M-9 0 L-9 -8 L-13 -8 L0 -24 L13 -8 L9 -8 L9 0 Z', d[1]), null, h / 44)) +
      X(w * .07, h * .46, txt, (h * (txt.length > 6 ? .27 : .32)).toFixed(1), d[1], { 'font-weight': 900, 'text-anchor': 'start' }) + L('M' + w * .08 + ' ' + h * .66 + ' L' + w * .44 + ' ' + h * .66 + ' M' + w * .08 + ' ' + h * .78 + ' L' + w * .34 + ' ' + h * .78, d[1], h * .035, { opacity: .5 });
  }
  A.note = function (trip, i, w, h) { return noteFace(trip, DEN[trip][i], w, h); };
  function coin(v) { return C(0, 0, 15, '#c3ccd8', { stroke: '#8a9bb0', 'stroke-width': 1.600 }) + C(0, 0, 9, '#ffd166') + X(0, 4, v, 10, '#8a5a00', B9); }
  A.cash = function (trip, v) {
    var list = [], left = v;
    DEN[trip].forEach(function (d) { while (left >= d[0]) { list.push(d); left -= d[0]; } });
    var notes = list.filter(function (d) { return d[1] !== 'coin'; }), coins = list.filter(function (d) { return d[1] === 'coin'; });
    var n = notes.length, step = n > 1 ? Math.min(20, 46 / (n - 1)) : 0, b = '';
    notes.forEach(function (d, i) { b += '<g transform="translate(' + (16 + i * step) + ' ' + (16 + i * 9 - n * 3) + ') rotate(' + ((i - (n - 1) / 2) * 5).toFixed(1) + ' 45 20)">' + noteFace(trip, d, 88, 42) + '</g>'; });
    coins.forEach(function (d, i) { b += G(n ? 134 : 60 + i * 30, 62 - i * 12, coin(d[0])); });
    return svg(150, 84, b);
  };
  A.tag = function (txt) {
    var fs = txt.length > 9 ? 17 : txt.length > 7 ? 20 : txt.length > 6 ? 23 : 28;
    return svg(150, 84, L('M26 42 C14 34 10 20 16 8', '#b9a07a', 2.600) + P('M12 42 L32 14 L136 14 C140 14 143 17 143 21 L143 63 C143 67 140 70 136 70 L32 70 Z', '#fff3c4', { stroke: '#f0b429', 'stroke-width': 3 }) + C(28, 42, 5.500, '#fff', { stroke: '#f0b429', 'stroke-width': 2.600 }) + X(89, 42 + fs * .36, txt, fs, '#8a5300', B9));
  };

  /* ---------- 答题卡片 ---------- */
  var WEAR = {
    long: P('M36 12 L18 20 L12 56 L22 58 L27 34 L27 56 L63 56 L63 34 L68 58 L78 56 L72 20 L54 12 C50 18 40 18 36 12 Z', '#3a86ff') + P('M28 60 L62 60 L66 112 L50 112 L45 74 L40 112 L24 112 Z', '#4b5d73') + P('M36 12 C40 18 50 18 54 12 L57 20 C50 27 40 27 33 20 Z', '#ffd166'),
    short: P('M33 14 L39 14 C39 24 51 24 51 14 L57 14 L60 56 L30 56 Z', '#ff8c61') + P('M30 60 L60 60 L64 82 L48 82 L45 72 L42 82 L26 82 Z', '#5fcf98') + L('M34 92 L42 92 M48 92 L56 92', '#c98f5c', 5),
    swim: C(45, 40, 24, '#ff6b6b') + C(45, 40, 12, '#f4f8fd') + rep([0, 90, 180, 270], function (a) { return '<g transform="translate(45 40) rotate(' + a + ')">' + P('M-6 -23.500 C-3 -24 3 -24 6 -23.500 L3.500 -12 L-3.500 -12 Z', '#fff') + '</g>'; }) + P('M26 74 L64 74 L68 102 L49 102 L45 88 L41 102 L22 102 Z', '#4cc9f0') + rep([[34, 84], [52, 82], [56, 94], [32, 95]], function (q) { return C(q[0], q[1], 2.600, '#fff'); })
  };
  function path(k) {
    var d = { SL: 'M50 88 L50 30 L20 30', SR: 'M50 88 L50 30 L80 30', L: 'M50 88 L50 64 L20 64', R: 'M50 88 L50 64 L80 64' }[k];
    var left = k === 'SL' || k === 'L', y = k.charAt(0) === 'S' ? 30 : 64, x = left ? 11 : 89;
    return svg(100, 100, R(0, 0, 100, 100, '#d8efcf', 12) + R(41, 0, 18, 100, '#f7f9fc') + R(0, 21, 100, 18, '#f7f9fc') + R(0, 55, 100, 18, '#f7f9fc') + rep([[6, 5], [66, 5], [6, 43], [66, 43], [6, 78], [66, 78]], function (q) { return R(q[0], q[1], 28, q[1] === 43 ? 8 : 12, '#b9dcae', 3); }) +
      L(d, '#ff6b6b', 7) + P(left ? 'M' + x + ' ' + y + ' l13 -10 l0 20 Z' : 'M' + x + ' ' + y + ' l-13 -10 l0 20 Z', '#ff6b6b') + G(50, 90, A.pandaHead(), null, .17));
  }
  function seat(k) {
    var row = k.slice(0, -1), col = k.slice(-1), cols = ['A', 'B', 'C', '', 'D', 'E', 'F'], b = R(2, 2, 146, 80, '#eef3f9', 24) + R(66, 2, 18, 80, '#dfe7f1');
    [[40, ''], [66, '']].forEach(function (r, ri) { cols.forEach(function (c, i) { if (c) b += R(9 + i * 19, r[0] - 12, 16, 17, ri === 0 && c === col ? '#ff6b6b' : '#9fb4d0', 5) + (ri === 0 ? X(17 + i * 19, r[0], c, 9, '#fff', B9) : ''); }); });
    b += R(1, 24, 4, 16, '#8ed1fc', 2) + R(145, 24, 4, 16, '#8ed1fc', 2) + X(75, 20, k, 17, '#2b2d42', B9) + X(75, 44, row, 8, '#7a8399', B8);
    return svg(150, 84, b);
  }
  A.card = function (spec, trip) {
    var i = spec.indexOf(':'), k = spec.slice(0, i), v = spec.slice(i + 1);
    if (k === 'price') return A.tag(v);
    if (k === 'amt') return A.tag(A.fmt(trip, +v));
    if (k === 'cash') return A.cash(trip, +v);
    if (k === 'gate') return svg(150, 84, R(5, 10, 140, 64, '#ffcc00', 9) + R(9, 14, 132, 56, 'none', 6, { stroke: 'rgba(255,255,255,.6)', 'stroke-width': 2 }) + X(36, 35, 'Gate', 14, '#2b2d42', B8) + X(36, 54, '登机口', 12.500, '#2b2d42', B8) + X(97, 57, v, 36, '#2b2d42', B9));
    if (k === 'clock') { var t = v.split(':'); return svg(120, 110, A.clock(60, 46, 42, +t[0], +t[1]) + X(60, 106, v, 17, '#2b2d42', B9)); }
    if (k === 'pose') {
      if (v === 'sit') return svg(150, 170, G(75, 160, R(-38, -96, 76, 62, '#e0a458', 8) + A.panda() + R(-46, -40, 92, 12, '#c98f5c', 4) + R(-42, -30, 9, 32, '#a8703f', 2) + R(33, -30, 9, 32, '#a8703f', 2), null, .82));
      return svg(150, 170, G(75, 164, A.panda().replace('data-pose="rest"', 'data-pose="' + v + '"'), null, .84));
    }
    if (k === 'path') return path(v);
    if (k === 'seat') return seat(v);
    if (k === 'belt') return svg(150, 84, R(5, 6, 140, 72, '#2b2d42', 9) + G(40, 62, A.bag(0, 0, .6, '#ffd166', 'stripe') + L('M-26 2 L26 2', '#8a9bb0', 5)) + X(100, 61, v, 54, '#ffd166', B9));
    if (k === 'door') return svg(100, 118, R(6, 4, 88, 114, '#8a5c3c', 4) + R(12, 10, 76, 108, '#b9794a', 2) + R(20, 52, 60, 56, 'none', 3, { stroke: '#a0653a', 'stroke-width': 3 }) + R(22, 18, 56, 26, '#ffe9b8', 5, { stroke: '#d9a93a', 'stroke-width': 2 }) + X(50, 37.500, v, 19, '#7a4b00', B9) + C(78, 66, 4, '#ffd166'));
    if (k === 'wear') return svg(90, 118, WEAR[v]);
    if (k === 'wc') {
      var w = T.table[trip][v === 'm' ? 's_men' : 's_women'];
      return svg(110, 118, R(6, 4, 98, 114, '#dfe7f1', 6) + R(14, 12, 82, 106, '#f7fafd', 3) + R(22, 26, 66, 40, '#2a6fd6', 8) + X(55, 53, w.src, trip === 'th' ? 23 : 25, '#fff', B9) + C(86, 88, 4, '#8a9bb0') +
        '<g class="wc-ico">' + C(50, 82, 5.500, '#2b2d42') + (v === 'm' ? R(43, 89, 14, 22, '#2b2d42', 4) : P('M50 88 L60 110 L40 110 Z', '#2b2d42')) + '</g>');
    }
    return svg(60, 60, X(30, 40, v, 20, '#2b2d42', B9));
  };

  /* ---------- 护照印章 ---------- */
  var INK = ['#2a6fd6', '#c0392b', '#1f8a5b', '#7b3ff2', '#c9721f', '#0f8b8d'];
  A.stamp = function (sc, trip, date, i) {
    var c = INK[i % INK.length], round = i % 3 !== 1, tr = T.trips[trip];
    var frame = round ? C(60, 60, 52, 'none', { stroke: c, 'stroke-width': 3.400 }) + C(60, 60, 45, 'none', { stroke: c, 'stroke-width': 1.400, 'stroke-dasharray': '4 3' }) : R(8, 18, 104, 84, 'none', 10, { stroke: c, 'stroke-width': 3.400 }) + R(14, 24, 92, 72, 'none', 7, { stroke: c, 'stroke-width': 1.400, 'stroke-dasharray': '4 3' });
    return svg(120, 120, '<g transform="rotate(' + [-9, 6, -4, 11, -13, 3][i % 6] + ' 60 60)">' + frame + X(60, 42, tr.en.toUpperCase(), 10.500, c, { 'font-weight': 900, 'letter-spacing': '.08em' }) + X(60, 65, sc.zh, sc.zh.length > 4 ? 15 : 20, c, B9) + X(60, 79, sc.en, sc.en.length > 13 ? 7.500 : 9, c, B8) + X(60, 92, date || '', 8.500, c, B8) + '</g>', 'stamp');
  };

  /* ---------- 入口封面 ---------- */
  function cover(w, h, body, cls) { return '<svg class="cover ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>'; }
  function posed(p) { return A.panda().replace('data-pose="rest"', 'data-pose="' + p + '"'); }
  A.hubTravel = function () {
    return cover(400, 230, A.wash(['#45b7f0', '#bdeafc', '#fff3d6'], -60, 190) + C(330, 44, 20, '#ffe08a') + A.cloud(70, 48, .9, .95, 'fx-drift') + A.cloud(286, 84, .7, .85, 'fx-drift') +
      L('M-20 92 C60 76 110 74 168 62', '#fff', 5, { 'stroke-dasharray': '2 12', opacity: .9 }) + '<g class="fx-bob"><g transform="rotate(-7 214 52)">' + A.jet(214, 52, .62, '#ff6b6b') + '</g></g>' +
      P('M-300 176 C-100 150 120 160 200 168 C300 150 520 160 700 176 L700 260 L-300 260 Z', '#8fd6a8') + G(76, 184, A.wat(0, 0, .72) + A.chedi(-62, 2, .62)) + G(330, 184, A.chua(0, 0, .74)) + A.lantern(276, 118, .6, '#ff6b6b', 'fx-sway') + A.lantern(388, 112, .5, '#ffb703', 'fx-sway') + A.palm(20, 196, .78, 'fx-sway') + A.palm(394, 200, .7, 'fx-sway') +
      R(-300, 190, 1000, 60, '#ffe3a6') + R(-300, 190, 1000, 4, '#f4cf85') + A.bag(262, 224, .74, '#3a86ff', 'panda') + G(200, 226, posed('wave'), null, .74), 'c-travel');
  };
  A.hubBook = function () {
    return cover(400, 230, A.wash(['#7be0c0', '#d9f7ec', '#f4fff6'], -60, 190) + C(66, 46, 19, '#ffe08a') + A.cloud(320, 46, .9, .95, 'fx-drift') + A.cloud(150, 30, .6, .8, 'fx-drift') +
      R(-300, 182, 1000, 80, '#58c8e8') + L('M20 214 L60 214 M320 206 L364 206 M340 220 L392 220 M-10 200 L20 200', 'rgba(255,255,255,.7)', 3, { class: 'fx-wave' }) + E(200, 206, 176, 26, '#ffe3a6') + E(200, 199, 156, 20, '#8fd6a8') +
      R(92, 74, 142, 92, '#8a5c3c', 7) + R(99, 81, 128, 78, '#2f6b53', 3) + X(163, 112, 'Aa Bb Cc', 23, '#fff', B9) + X(163, 142, 'Hello!', 22, '#ffe08a', B9) + L('M110 166 L100 200 M216 166 L226 200', '#8a5c3c', 6) +
      G(330, 200, R(-34, -12, 64, 12, '#ef476f', 3) + R(-28, -24, 60, 12, '#ffd166', 3) + R(-32, -36, 58, 12, '#4361ee', 3) + P('M-4 -46 C-9 -51 -18 -49 -18 -41 C-18 -34 -12 -29 -4 -32 C4 -29 10 -34 10 -41 C10 -49 1 -51 -4 -46 Z', '#ff6b6b') + L('M-4 -46 L-2 -53', '#8a5c3c', 2.400)) +
      A.palm(50, 200, .74, 'fx-sway') + G(268, 208, posed('give').replace('<g class="panda"', '<g transform="scale(-1 1)" class="panda"'), null, .7), 'c-book');
  };
  A.country = function (trip) {
    if (trip === 'th') return cover(400, 200, A.wash(['#7b5cf0', '#ff9ec4', '#ffe0b0'], -40, 170) + C(316, 56, 26, '#fff1b8', { opacity: .9 }) + A.cloud(90, 40, .8, .7) + G(150, 168, A.wat(0, 0, .92)) + A.chedi(66, 168, .92) + A.chedi(232, 168, .7) + R(-300, 164, 1000, 60, '#7fc79b') + A.palm(24, 176, .9, 'fx-sway') + A.palm(376, 178, .96, 'fx-sway') + G(304, 184, A.elephant(0, 0, .96)) + A.lotus(214, 190, .7) + A.lotus(184, 196, .5));
    return cover(400, 200, A.wash(['#e0433a', '#ff9d5c', '#ffe7a8'], -40, 170) + C(88, 58, 26, '#fff1b8', { opacity: .9 }) + A.cloud(320, 40, .8, .7) + P('M-300 170 C-100 110 20 130 120 150 C220 120 340 116 700 170 Z', '#e88a55', { opacity: .6 }) + G(222, 170, A.chua(0, 0, .98)) + rep([[20, '#ffd6a5', 66], [44, '#bde0fe', 82], [70, '#ffc8dd', 60]], function (q) { return G(q[0], 170, A.tube(0, 24, q[2], q[1])); }) + R(-300, 166, 1000, 60, '#7dbb78') +
      L('M-20 18 C90 50 200 46 420 8', '#a5452f', 2) + A.lantern(40, 56, .6, '#ffd166', 'fx-sway') + A.lantern(132, 62, .56, '#ff6b6b', 'fx-sway') + A.lantern(330, 52, .6, '#ffd166', 'fx-sway') + A.moto(338, 190, .78, '#2a9d8f') + A.palm(390, 184, .7, 'fx-sway'));
  };
  A.cityCard = function (trip, id) {
    return svg(240, 130, A.clipTo('<rect x="0" y="0" width="240" height="130" rx="14"/>', A.wash(trip === 'th' ? ['#bfe6fb', '#fdeaf4'] : ['#cdebfb', '#fff2d9'], 0, 120, 0, 0, 240, 130) + G(120, 122, A.city(id)) + R(0, 120, 240, 12, '#9ad1a5')), 'cityc');
  };
  A.headIcon = function () { return '<svg class="head-ico" viewBox="-52 -48 104 92" xmlns="http://www.w3.org/2000/svg">' + A.pandaHead() + '</svg>'; };
  /* 头像 (对话框里用) */
  A.face = function (look) { return '<svg class="face" viewBox="-46 -158 92 92" xmlns="http://www.w3.org/2000/svg">' + A.person(look) + '</svg>'; };
  A.flagSvg = function (trip, w) { w = w || 48; return '<svg class="flag" viewBox="0 0 48 32" width="' + w + '" xmlns="http://www.w3.org/2000/svg">' + A.flag(trip, 0, 0, 48, 32) + '</svg>'; };
})();
