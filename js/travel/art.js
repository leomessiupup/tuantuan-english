/* 团团英语岛 · 出国旅游 — 画面零件 (全部用代码画的 SVG, 没有图片文件)
 *
 * 坐标约定: 场景画布 400×300, 地面在最下面; 背景要往左右和上方多画一些, 不同屏幕比例时会露出来。
 * 人物的原点在腰 (柜台边缘), 团团的原点在脚底。
 * 需要转动的部位都套一层 <g translate> 再动画, 这样旋转中心就是 0,0 —— 老浏览器也没问题。
 */
(function () {
  var TT = window.TT, T = TT.travel;
  var A = T.art = {};

  /* ---------- 基本形状 ---------- */
  function at(o) { var s = '', k; for (k in o) if (o[k] != null) s += ' ' + k + '="' + o[k] + '"'; return s; }
  var R = A.R = function (x, y, w, h, fill, rx, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + at(o) + '/>'; };
  var C = A.C = function (x, y, r, fill, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + at(o) + '/>'; };
  var E = A.E = function (x, y, rx, ry, fill, o) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + at(o) + '/>'; };
  var P = A.P = function (d, fill, o) { return '<path d="' + d + '" fill="' + fill + '"' + at(o) + '/>'; };
  var L = A.L = function (d, stroke, w, o) { return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + at(o) + '/>'; };
  var X = A.X = function (x, y, s, size, fill, o) {
    o = o || {};
    if (!o['text-anchor']) o['text-anchor'] = 'middle';
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '"' + at(o) + '>' + String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>';
  };
  var G = A.G = function (x, y, body, cls, scale, o) {
    return '<g transform="translate(' + x + ' ' + y + ')' + (scale ? ' scale(' + scale + ')' : '') + '"' + at(o) + '>' + (cls ? '<g class="' + cls + '">' + body + '</g>' : body) + '</g>';
  };
  /* 画面里可以点的东西: id 对应剧情里的 to / spots */
  var H = A.H = function (id, body, cls) { return '<g class="hot' + (cls ? ' ' + cls : '') + '" data-t="' + id + '">' + body + '</g>'; };
  function flip(s) { return '<g transform="scale(-1 1)">' + s + '</g>'; }

  /* ---------- 人物 ---------- */
  function eye(x, y, r) {
    return G(x, y, E(0, 0, r, r * 1.3, '#2b2430') + C(r * .35, -r * .45, r * .36, '#fff'), 'p-eye');
  }
  function mouth(y, w) {
    return '<g transform="translate(0 ' + y + ')"><g class="p-mc">' + L('M' + (-w) + ' -1 Q0 ' + (w * .9) + ' ' + w + ' -1', '#9c3b3b', 2.4) + '</g>' +
      '<g class="p-mo">' + E(0, 1, w * .86, w * .78, '#8c2f39') + E(0, w * .42, w * .5, w * .3, '#ff8fa3') + '</g></g>';
  }
  var HAIR_BACK = {
    long: function (c) { return P('M-33 -28 C-37 -70 37 -70 33 -28 L36 18 C26 26 -26 26 -36 18 Z', c); },
    bob: function (c) { return P('M-33 -28 C-37 -68 37 -68 33 -28 L34 -4 C32 6 20 4 18 -6 L-18 -6 C-20 4 -32 6 -34 -4 Z', c); },
    bun: function (c) { return C(0, -62, 13, c) + P('M-31 -26 C-35 -66 35 -66 31 -26 L26 -14 L-26 -14 Z', c); },
    low: function (c) { return E(0, -6, 30, 14, c) + P('M-31 -26 C-35 -66 35 -66 31 -26 L26 -10 L-26 -10 Z', c); },
    pony: function (c) { return P('M22 -50 C52 -54 50 -8 40 6 C36 -8 34 -24 24 -32 Z', c) + P('M-31 -26 C-35 -66 35 -66 31 -26 L26 -14 L-26 -14 Z', c); },
    curly: function (c) { var s = ''; [[-26, -24], [-31, -38], [-24, -53], [-9, -62], [9, -62], [24, -53], [31, -38], [26, -24]].forEach(function (p) { s += C(p[0], p[1], 12, c); }); return s; },
    short: function (c) { return P('M-30 -24 C-35 -66 35 -66 30 -24 Z', c); },
    bald: function () { return ''; }
  };
  var HAIR_FRONT = {
    long: function (c) { return P('M-29 -22 C-33 -62 33 -62 29 -22 C27 -40 16 -48 2 -50 C-8 -46 -24 -42 -29 -22 Z', c); },
    bob: function (c) { return P('M-30 -18 C-34 -62 34 -62 30 -18 C28 -32 26 -38 22 -41 C8 -36 -12 -36 -23 -41 C-27 -36 -29 -30 -30 -18 Z', c); },
    bun: function (c) { return P('M-29 -26 C-32 -62 32 -62 29 -26 C24 -42 10 -47 -6 -47 C-18 -46 -26 -40 -29 -26 Z', c); },
    low: function (c) { return P('M-29 -24 C-32 -62 32 -62 29 -24 C27 -40 12 -47 0 -50 C-12 -47 -27 -40 -29 -24 Z', c); },
    pony: function (c) { return P('M-29 -24 C-33 -62 33 -62 29 -24 C26 -42 16 -46 8 -46 C-6 -40 -20 -40 -25 -42 C-28 -36 -29 -30 -29 -24 Z', c); },
    curly: function (c) { return C(-17, -49, 10, c) + C(-4, -53, 11, c) + C(10, -52, 10, c) + C(21, -45, 9, c) + C(-26, -40, 8, c); },
    short: function (c) { return P('M-29 -26 C-34 -64 34 -66 29 -26 C27 -36 25 -41 20 -44 C10 -46 2 -40 -8 -42 C-16 -43 -22 -42 -24 -40 C-27 -36 -28 -32 -29 -26 Z', c); },
    bald: function (c) { return P('M-29 -26 C-31 -38 -28 -42 -25 -44 C-26 -38 -26 -32 -27 -24 Z', c) + P('M29 -26 C31 -38 28 -42 25 -44 C26 -38 26 -32 27 -24 Z', c); }
  };
  var HAT = {
    peak: function (c, b) { return P('M-33 -42 C-42 -68 -24 -74 0 -74 C24 -74 42 -68 33 -42 Z', c) + R(-32, -48, 64, 9, b || '#1d2433', 3) + P('M-28 -40 C-14 -30 14 -30 28 -40 C14 -42 -14 -42 -28 -40 Z', '#151a26') + C(0, -56, 6.5, '#ffd166') + C(0, -56, 3, '#f4a100'); },
    non: function () { return P('M-50 -36 L0 -80 L50 -36 C30 -26 -30 -26 -50 -36 Z', '#f3dca0') + L('M-36 -39 L0 -72 M36 -39 L0 -72 M-16 -33 L0 -72 M16 -33 L0 -72', '#dcbd72', 1.4) + P('M-50 -36 C-30 -26 30 -26 50 -36 C30 -30 -30 -30 -50 -36 Z', '#d6b25e'); },
    ngob: function () { return P('M-44 -38 L-16 -68 C-8 -73 8 -73 16 -68 L44 -38 C28 -28 -28 -28 -44 -38 Z', '#eccb85') + L('M-34 -41 L34 -41 M-28 -48 L28 -48 M-21 -56 L21 -56 M-14 -64 L14 -64', '#cfa659', 1.5); },
    cap: function (c) { return P('M-30 -38 C-34 -70 34 -70 30 -38 Z', c) + P('M-30 -40 C-46 -38 -50 -32 -48 -30 C-36 -36 -20 -36 -8 -38 Z', c) + P('M-30 -40 C-46 -38 -50 -32 -48 -30 C-36 -36 -20 -36 -8 -38 Z', 'rgba(0,0,0,.18)') + C(0, -65, 3, 'rgba(255,255,255,.6)'); },
    headset: function () { return L('M-29 -26 C-32 -66 32 -66 29 -26', '#2b2d42', 4) + R(-35, -32, 9, 16, '#2b2d42', 4) + R(26, -32, 9, 16, '#2b2d42', 4) + L('M-30 -16 C-26 -4 -16 -2 -10 -4', '#2b2d42', 2.4) + C(-9, -4, 3, '#2b2d42'); },
    flower: function (c) { var s = ''; for (var i = 0; i < 5; i++) { var a = i * 72 * Math.PI / 180; s += C((Math.cos(a) * 5.4).toFixed(1), (Math.sin(a) * 5.4).toFixed(1), 4.6, c || '#ff8fd0'); } return G(25, -48, s + C(0, 0, 3.2, '#ffd166')); },
    glasses: function () { return C(-11, -27, 8.5, 'rgba(255,255,255,.35)', { stroke: '#6b4f3a', 'stroke-width': 2 }) + C(11, -27, 8.5, 'rgba(255,255,255,.35)', { stroke: '#6b4f3a', 'stroke-width': 2 }) + L('M-3 -27 L3 -27', '#6b4f3a', 2); },
    straw: function () { return E(0, -44, 47, 9, '#f0cf8a') + P('M-25 -45 C-26 -70 26 -70 25 -45 Z', '#f6dc9f') + P('M-25 -47 C-10 -42 10 -42 25 -47 L25 -52 C10 -47 -10 -47 -25 -52 Z', '#ff6b6b'); }
  };
  /* 衣服: 画在身体上面的细节 */
  var WEAR = {
    suit: function (o) { return P('M-12 -72 L0 -44 L12 -72 Z', '#fff') + P('M-12 -72 L-20 -66 L-3 -38 L0 -44 Z', o.top2) + P('M12 -72 L20 -66 L3 -38 L0 -44 Z', o.top2) + P('M-11 -73 C-4 -66 4 -66 11 -73 L8 -62 L0 -56 L-8 -62 Z', o.ac) + P('M0 -58 L10 -46 L2 -44 Z', o.ac) + L('M0 -38 L0 0', 'rgba(0,0,0,.14)', 2) + C(4, -22, 2, '#ffe08a') + C(4, -10, 2, '#ffe08a') + R(14, -50, 13, 5, '#ffe08a', 2); },
    tie: function (o) { return P('M-12 -72 L0 -60 L12 -72 L8 -76 L-8 -76 Z', '#fff') + P('M-3.5 -62 L3.5 -62 L6 -26 L0 -18 L-6 -26 Z', o.ac) + P('M-4 -64 L4 -64 L2.5 -57 L-2.5 -57 Z', o.ac) + R(13, -48, 14, 5, '#fff', 2) + L('M0 -18 L0 0', 'rgba(0,0,0,.1)', 2); },
    officer: function (o) { return P('M-12 -72 L0 -60 L12 -72 L8 -76 L-8 -76 Z', o.top2) + R(-34, -66, 15, 6, '#ffd166', 2) + R(19, -66, 15, 6, '#ffd166', 2) + R(-25, -48, 16, 15, 'rgba(0,0,0,.1)', 3) + R(9, -48, 16, 15, 'rgba(0,0,0,.1)', 3) + P('M17 -60 l2.2 4.4 4.9 .7 -3.5 3.4 .8 4.8 -4.4 -2.3 -4.4 2.3 .8 -4.8 -3.5 -3.4 4.9 -.7 Z', '#ffe08a') + L('M0 -58 L0 0', 'rgba(0,0,0,.16)', 2) + (o.ac ? P('M-3 -62 L3 -62 L5 -32 L0 -26 L-5 -32 Z', o.ac) : '') + R(-37, -6, 74, 8, '#3a2f2a', 2) + R(-6, -6, 12, 8, '#ffd166', 2); },
    polo: function (o) { return P('M-13 -73 L0 -58 L13 -73 L8 -77 L-8 -77 Z', o.top2) + L('M0 -58 L0 -40', o.top2, 4) + C(0, -52, 1.3, 'rgba(0,0,0,.35)') + C(0, -45, 1.3, 'rgba(0,0,0,.35)'); },
    aodai: function (o) { return P('M-10 -84 L10 -84 L12 -70 C4 -66 -4 -66 -12 -70 Z', o.top) + L('M-10 -76 C-4 -73 4 -73 10 -76', 'rgba(255,255,255,.55)', 1.6) + L('M0 -70 C10 -62 20 -58 26 -50 L30 -18', 'rgba(255,255,255,.6)', 1.8) + C(9, -63, 1.9, '#ffe08a') + C(19, -56, 1.9, '#ffe08a') + flowers([[-16, -42, 5], [-22, -22, 4], [-6, -24, 3.6], [8, -36, 3.4], [14, -12, 4]], o.ac || '#fff'); },
    thai: function (o) { return P('M-34 -56 C-32 -66 -24 -71 -14 -72 L36 -18 L36 0 L14 0 Z', o.ac) + L('M-14 -72 L36 -18', '#ffd166', 3) + L('M-33 -50 L12 0', '#ffd166', 3) + flowers([[-12, -50, 3], [2, -35, 3], [16, -20, 3]], 'rgba(255,255,255,.65)') + L('M-11 -73 C-4 -66 4 -66 11 -73', '#ffd166', 3); },
    apron: function (o) { return P('M-20 -58 L20 -58 L24 -34 L30 0 L-30 0 L-24 -34 Z', o.ac) + L('M-20 -58 L-12 -73 M20 -58 L12 -73', o.ac, 4) + R(-13, -26, 26, 17, 'rgba(255,255,255,.35)', 5) + L('M-24 -36 L24 -36', 'rgba(0,0,0,.08)', 2); },
    baba: function (o) { return L('M0 -72 L0 0', 'rgba(0,0,0,.16)', 2) + C(0, -58, 2, '#fff') + C(0, -42, 2, '#fff') + C(0, -26, 2, '#fff') + P('M-12 -73 L0 -62 L12 -73 L6 -75 L-6 -75 Z', 'rgba(0,0,0,.14)') + flowers([[-20, -46, 3.6], [-16, -18, 3.6], [18, -34, 3.6], [20, -10, 3.6]], o.ac || 'rgba(255,255,255,.6)'); },
    coat: function (o) { return P('M-12 -72 L0 -34 L12 -72 Z', o.ac) + P('M-12 -73 L-22 -66 L-4 -30 L0 -34 Z', '#eef3f8') + P('M12 -73 L22 -66 L4 -30 L0 -34 Z', '#eef3f8') + L('M0 -32 L0 0', '#d5dee8', 2) + R(13, -42, 15, 13, '#f4f7fb', 3, { stroke: '#d5dee8' }) + R(18.5, -41, 4, 11, '#06b27c') + R(15, -37.5, 11, 4, '#06b27c'); },
    cardi: function (o) { return P('M-10 -72 L0 -34 L10 -72 Z', '#fff7ec') + L('M-10 -72 L0 -34 L10 -72 M0 -34 L0 0', 'rgba(0,0,0,.13)', 2) + C(4, -24, 2, '#fff') + C(4, -10, 2, '#fff'); },
    tee: function (o) { return P('M-12 -73 C-6 -64 6 -64 12 -73 L8 -76 L-8 -76 Z', 'rgba(0,0,0,.12)') + X(0, -28, o.print || '♥', 22, o.ac || '#fff', { 'font-weight': 900 }); }
  };
  function flowers(list, c) {
    return list.map(function (f) {
      var s = '', r = f[2];
      for (var i = 0; i < 5; i++) { var a = (i * 72 - 90) * Math.PI / 180; s += C((f[0] + Math.cos(a) * r * .62).toFixed(1), (f[1] + Math.sin(a) * r * .62).toFixed(1), (r * .46).toFixed(1), c); }
      return s + C(f[0], f[1], (r * .3).toFixed(1), '#ffd166');
    }).join('');
  }

  function arm(d, hx, hy, sleeve, skin, bare) {
    return L(d, bare ? skin : sleeve, 15) + C(hx, hy, 7.6, skin);
  }

  /* o: { skin, hair, hs 发型, top 衣服, top2, ac 点缀, wear, hat, hatC, extra, bare 短袖, old, beard, legs } */
  A.person = function (o, id) {
    var skin = o.skin || '#f6c99f', dark = o.dark || '#e5ab7e', hair = o.hair || '#3a2a28', top = o.top;
    var s = '';
    s += '<g class="person" data-pose="rest"' + (id ? ' data-who="' + id + '"' : '') + '>';
    if (o.legs) s += P('M-24 -4 L-22 62 L-3 62 L0 8 L3 62 L22 62 L24 -4 Z', o.legs) + E(-13, 64, 13, 6, '#2b2d42') + E(13, 64, 13, 6, '#2b2d42');
    s += '<g class="p-breath">';
    var behind = o.hs === 'long' || o.hs === 'low';          // 垂到脖子的头发要画在身体后面, 不然像胡子
    if (behind) s += G(0, -78, HAIR_BACK[o.hs](hair), 'p-head');
    // 身体
    s += P('M-37 2 L-37 -42 C-37 -60 -26 -69 -10 -72 L10 -72 C26 -69 37 -60 37 -42 L37 2 Z', top);
    s += R(-8.5, -86, 17, 20, dark, 8);
    s += (WEAR[o.wear] || WEAR.polo)(o);
    // 头
    var head = '';
    if (!behind) head += (HAIR_BACK[o.hs] || HAIR_BACK.short)(hair);
    head += E(-28, -25, 5.5, 7, dark) + E(28, -25, 5.5, 7, dark);
    head += E(0, -28, 28, 30, skin);
    head += E(-17, -15, 5.4, 3.4, '#ff8f8f', { opacity: .45 }) + E(17, -15, 5.4, 3.4, '#ff8f8f', { opacity: .45 });
    head += L('M-16 -39.5 Q-11 -42.5 -6 -40', o.brow || hair, 2.4) + L('M6 -40 Q11 -42.5 16 -39.5', o.brow || hair, 2.4);
    head += eye(-11, -27, 3.5) + eye(11, -27, 3.5);
    head += L('M-1.5 -19 Q0 -17.5 1.8 -19', dark, 2.2);
    if (o.beard) head += P('M-9 -14 C-5 -19 5 -19 9 -14 C5 -15.5 -5 -15.5 -9 -14 Z', o.beard);
    head += mouth(-10, 6.4);
    if (o.old) head += L('M-21 -12 Q-18 -8 -15 -8 M21 -12 Q18 -8 15 -8', dark, 1.5);
    head += (HAIR_FRONT[o.hs] || HAIR_FRONT.short)(hair);
    [].concat(o.hat || []).forEach(function (k) { head += HAT[k](o.hatC, o.hatB); });
    s += G(0, -78, head, 'p-head');
    // 手臂 (按姿势显示其中一组)
    var b = o.bare;
    s += '<g class="ps ps-rest">' + arm('M-32 -56 Q-46 -32 -33 -8', -31, -5, top, skin, 0) + arm('M32 -56 Q46 -32 33 -8', 31, -5, top, skin, 0) + '</g>';
    s += '<g class="ps ps-wai">' + arm('M-32 -56 Q-48 -28 -9 -34', -5, -38, top, skin, 0) + arm('M32 -56 Q48 -28 9 -34', 5, -38, top, skin, 0) + E(-3.4, -48, 4.6, 13, skin) + E(3.4, -48, 4.6, 13, dark) + '</g>';
    s += '<g class="ps ps-give">' + arm('M32 -56 Q46 -32 33 -8', 31, -5, top, skin, 0) + arm('M-32 -56 Q-52 -46 -66 -36', -72, -34, top, skin, 0) + '</g>';
    s += '<g class="ps ps-wave">' + arm('M-32 -56 Q-46 -32 -33 -8', -31, -5, top, skin, 0) + G(33, -56, arm('M0 0 Q18 -4 22 -28', 23, -34, top, skin, 0), 'p-wave') + '</g>';
    if (b) s = s.replace(/stroke="[^"]*" stroke-width="15"/g, 'stroke="' + skin + '" stroke-width="13"') + '';
    s += '</g></g>';
    return s;
  };

  /* ---------- 主角: 团团 ---------- */
  A.panda = function (o) {
    o = o || {};
    var K = '#2b2d42', s = '<g class="panda" data-pose="rest" data-who="me"><g class="p-breath">';
    // 背包
    s += '<g class="me-pack">' + R(-49, -106, 98, 70, '#ff9f1c', 22) + R(-49, -76, 98, 40, '#f48c06', 18) + '</g>';
    // 腿和脚
    s += P('M-36 -40 L-34 -8 C-34 0 -8 0 -8 -8 L-6 -34 Z', K) + P('M36 -40 L34 -8 C34 0 8 0 8 -8 L6 -34 Z', K);
    s += E(-21, -5, 15, 7, '#3b3e57') + E(21, -5, 15, 7, '#3b3e57');
    s += '<g class="me-shoes" data-t="shoes">' + R(-46, -22, 92, 26, 'transparent') + P('M-37 -14 C-37 -18 -8 -18 -7 -12 L-6 -2 C-6 1 -38 1 -39 -3 C-40 -8 -38 -11 -37 -14 Z', '#ff6b6b') + R(-39, -4, 33, 5, '#fff', 2.5) + P('M37 -14 C37 -18 8 -18 7 -12 L6 -2 C6 1 38 1 39 -3 C40 -8 38 -11 37 -14 Z', '#ff6b6b') + R(6, -4, 33, 5, '#fff', 2.5) + L('M-30 -12 L-22 -12 M30 -12 L22 -12', '#fff', 2) + '</g>';
    // 身体
    s += E(0, -58, 41, 42, '#fff') + P('M-41 -58 C-41 -36 -24 -16 0 -16 C24 -16 41 -36 41 -58 C36 -38 20 -26 0 -26 C-20 -26 -36 -38 -41 -58 Z', '#eef1f6');
    // 外套 (安检时会脱掉) / 长袖长裤 (进寺庙时穿)
    s += '<g class="me-jacket" data-t="jacket">' + P('M-20 -97 C-44 -90 -46 -60 -42 -34 C-36 -24 -26 -20 -14 -18 L-10 -94 Z', '#3a86ff') + P('M20 -97 C44 -90 46 -60 42 -34 C36 -24 26 -20 14 -18 L10 -94 Z', '#3a86ff') + L('M-12 -92 L-15 -20 M12 -92 L15 -20', '#ffd166', 2.6) + R(-36, -52, 15, 12, 'rgba(0,0,0,.12)', 4) + R(21, -52, 15, 12, 'rgba(0,0,0,.12)', 4) + P('M-40 -96 L40 -96 L40 -20 L-40 -20 Z', 'transparent') + '</g>';        // 透明的那块: 点肚子也算点到外套
    // 背带和领巾
    s += '<g class="me-strap">' + L('M-25 -96 C-31 -80 -31 -64 -28 -50 M25 -96 C31 -80 31 -64 28 -50', '#e07a00', 7) + '</g>';
    s += P('M-26 -97 C-10 -86 10 -86 26 -97 L22 -88 C10 -79 -10 -79 -22 -88 Z', '#ef476f') + P('M-5 -84 L5 -84 L10 -66 L0 -72 L-10 -66 Z', '#ef476f') + C(0, -84, 5, '#d62f58');
    // 头
    var h = C(-34, -62, 15, K) + C(34, -62, 15, K) + C(-34, -61, 7, '#50546e') + C(34, -61, 7, '#50546e');
    h += E(0, -32, 46, 39, '#fff') + P('M-46 -32 C-46 -8 -24 7 0 7 C24 7 46 -8 46 -32 C40 -12 22 -3 0 -3 C-22 -3 -40 -12 -46 -32 Z', '#eef1f6');
    h += '<g transform="rotate(-20 -18 -32)">' + E(-18, -32, 11.5, 14.5, K) + '</g><g transform="rotate(20 18 -32)">' + E(18, -32, 11.5, 14.5, K) + '</g>';
    h += G(-16, -32, C(0, 0, 5.4, '#fff') + C(1, .4, 3.4, '#1c1d2b') + C(2.1, -1, 1.2, '#fff'), 'p-eye') + G(16, -32, C(0, 0, 5.4, '#fff') + C(1, .4, 3.4, '#1c1d2b') + C(2.1, -1, 1.2, '#fff'), 'p-eye');
    h += E(-31, -16, 7, 4.6, '#ff9db0', { opacity: .6 }) + E(31, -16, 7, 4.6, '#ff9db0', { opacity: .6 });
    h += E(0, -20, 5.6, 4, K);
    h += '<g transform="translate(0 -12)"><g class="p-mc">' + L('M-7 -2 Q-3.5 3 0 -2 Q3.5 3 7 -2', K, 2.4) + '</g><g class="p-mo">' + E(0, 1, 7, 6, '#8c2f39') + E(0, 4, 4, 2.4, '#ff8fa3') + '</g></g>';
    s += G(0, -92, h, 'p-head');
    // 手臂
    function pa(d, x, y) { return '<g class="me-arm">' + L(d, K, 18) + C(x, y, 9.5, K) + '</g><g class="me-sleeve">' + L(d, '#3a86ff', 19) + C(x, y, 9.5, K) + '</g>'; }
    s += '<g class="ps ps-rest">' + pa('M-35 -80 Q-50 -62 -43 -42', -42, -40) + pa('M35 -80 Q50 -62 43 -42', 42, -40) + '</g>';
    s += '<g class="ps ps-give">' + pa('M-35 -80 Q-50 -62 -43 -42', -42, -40) + G(35, -80, pa('M0 0 Q16 -2 30 -12', 34, -15), 'p-reach') + '</g>';
    s += '<g class="ps ps-up">' + pa('M-35 -80 Q-54 -94 -58 -122', -58, -126) + pa('M35 -80 Q54 -94 58 -122', 58, -126) + '</g>';
    s += '<g class="ps ps-wave">' + pa('M-35 -80 Q-50 -62 -43 -42', -42, -40) + G(35, -80, pa('M0 0 Q18 -8 22 -38', 22, -42), 'p-wave') + '</g>';
    s += '<g class="ps ps-wai">' + pa('M-35 -80 Q-46 -52 -9 -62', -4, -66) + pa('M35 -80 Q46 -52 9 -62', 4, -66) + '</g>';
    s += '<g class="ps ps-hips">' + pa('M-35 -80 Q-76 -64 -42 -46', -40, -46) + pa('M35 -80 Q76 -64 42 -46', 40, -46) + '</g>';
    s += '</g></g>';
    return s;
  };
  /* 小图标用的熊猫头 */
  A.pandaHead = function () {
    var K = '#2b2d42';
    return C(-34, -30, 15, K) + C(34, -30, 15, K) + E(0, 0, 46, 39, '#fff') + '<g transform="rotate(-20 -18 0)">' + E(-18, 0, 11.5, 14.5, K) + '</g><g transform="rotate(20 18 0)">' + E(18, 0, 11.5, 14.5, K) + '</g>' +
      C(-16, 0, 5, '#fff') + C(16, 0, 5, '#fff') + C(-15, .4, 3, '#1c1d2b') + C(17, .4, 3, '#1c1d2b') + E(0, 12, 5.6, 4, K) + L('M-7 18 Q-3.5 23 0 18 Q3.5 23 7 18', K, 2.4);
  };

  /* ---------- 谁长什么样 ---------- */
  A.looks = function (trip) {
    var th = trip === 'th';
    var tan = { skin: '#eebd90', dark: '#d79f6e' };
    function mk(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
    return {
      lily: { hs: 'bun', hair: '#5a3a2e', top: '#2f5fd0', top2: '#2550b5', ac: '#ff6b8b', wear: 'suit' },
      ben: { hs: 'short', hair: '#c98b4a', top: '#eaf2ff', ac: '#2a9d8f', wear: 'tie', hat: 'headset' },
      sam: { hs: 'short', hair: '#2c2422', skin: '#b9835a', dark: '#9c6b46', top: '#41557a', top2: '#35476a', wear: 'officer', hat: 'peak', hatC: '#41557a', legs: '#2f3d5c' },
      amy: { hs: 'bob', hair: '#8a3b2a', top: '#11998e', top2: '#0e857b', ac: '#ffd166', wear: 'suit' },
      granny: { hs: 'bun', hair: '#d9dce3', brow: '#b9bdc8', top: '#c77dce', wear: 'cardi', hat: 'glasses', old: 1, legs: '#7d6b91' },
      tourist: { hs: 'long', hair: '#e7b75f', top: '#ff8c61', wear: 'tee', print: '☀', ac: '#fff3b0', hat: 'straw', legs: '#5b8def' },
      crew: th ? mk(tan, { hs: 'low', hair: '#2c201f', top: '#8e44ad', ac: '#f4c542', wear: 'thai', hat: 'flower', hatC: '#f78fd0' })
        : mk(tan, { hs: 'low', hair: '#2c201f', top: '#0f8b8d', ac: '#ffe08a', wear: 'aodai', hat: 'flower', hatC: '#fff1a8' }),
      officer: th ? mk(tan, { hs: 'short', hair: '#241b1a', top: '#8a8f6a', top2: '#787d5a', wear: 'officer', hat: 'peak', hatC: '#6f7454' })
        : mk(tan, { hs: 'short', hair: '#241b1a', top: '#4f7d4b', top2: '#426b3f', ac: '#2f4d2d', wear: 'officer', hat: 'peak', hatC: '#4f7d4b', hatB: '#b03434' }),
      info: th ? mk(tan, { hs: 'pony', hair: '#2c201f', top: '#ff8fab', top2: '#f2789a', ac: '#7b3ff2', wear: 'suit' })
        : mk(tan, { hs: 'long', hair: '#2c201f', top: '#f28482', ac: '#fff', wear: 'aodai' }),
      money: mk(tan, { hs: 'short', hair: '#241b1a', top: '#fdf3d8', ac: th ? '#7b3ff2' : '#c1121f', wear: 'tie', hat: 'glasses' }),
      driver: th ? mk(tan, { hs: 'short', hair: '#241b1a', top: '#4cc9f0', top2: '#36b3da', wear: 'polo', hat: 'cap', hatC: '#ff9f1c', beard: '#4b3a36' })
        : mk(tan, { hs: 'short', hair: '#241b1a', top: '#8ecae6', top2: '#6fb3d3', wear: 'polo', hat: 'cap', hatC: '#2a9d8f' }),
      desk: th ? mk(tan, { hs: 'bun', hair: '#2c201f', top: '#e07a9b', ac: '#f9c74f', wear: 'thai', hat: 'flower', hatC: '#fff' })
        : mk(tan, { hs: 'low', hair: '#2c201f', top: '#d94a64', ac: '#ffe3e8', wear: 'aodai', hat: 'flower', hatC: '#fff' }),
      auntie: th ? mk(tan, { hs: 'curly', hair: '#4a3430', top: '#ffb703', ac: '#e63946', wear: 'apron', old: 1 })
        : mk(tan, { hs: 'low', hair: '#4a3430', top: '#9d4edd', ac: 'rgba(255,255,255,.7)', wear: 'baba', hat: 'non', old: 1 }),
      seller: th ? mk(tan, { hs: 'low', hair: '#2c201f', top: '#2a9d8f', ac: 'rgba(255,255,255,.65)', wear: 'baba', hat: 'ngob' })
        : mk(tan, { hs: 'long', hair: '#2c201f', top: '#3d5a98', ac: 'rgba(255,255,255,.65)', wear: 'baba', hat: 'non' }),
      guard: th ? mk(tan, { hs: 'short', hair: '#8f8a86', brow: '#77726f', top: '#fff', top2: '#dfe6ee', wear: 'polo', old: 1, legs: '#4a4e69' })
        : mk(tan, { hs: 'short', hair: '#8f8a86', brow: '#77726f', top: '#b08968', top2: '#94714f', wear: 'baba', ac: 'transparent', old: 1, legs: '#7f5f43' }),
      police: th ? mk(tan, { hs: 'short', hair: '#241b1a', top: '#a07850', top2: '#8b6641', wear: 'officer', hat: 'peak', hatC: '#8b6641' })
        : mk(tan, { hs: 'short', hair: '#241b1a', top: '#5b8c5a', top2: '#4b764a', wear: 'officer', hat: 'peak', hatC: '#5b8c5a', hatB: '#b03434' }),
      pharm: mk(tan, { hs: 'bob', hair: '#2c201f', top: '#fff', ac: '#9ad7c5', wear: 'coat', hat: 'glasses' })
    };
  };
})();
