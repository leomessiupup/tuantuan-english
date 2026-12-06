/* 团团英语岛 — 通用小工具 (浏览器和 Node 构建脚本共用) */
(function (root) {
  var TT = root.TT = root.TT || {};

  function hash36(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /* 文本 → 音频文件名 (不含扩展名)。问句加 _q, 让 "Really?" 和 "Really." 是两个文件。 */
  TT.slug = function (text) {
    var raw = String(text);
    var s = raw.toLowerCase().replace(/[‘’]/g, "'");
    var q = /\?\s*$/.test(s) ? '_q' : '';
    s = s.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!s) s = 'x' + hash36(raw);
    if (s.length > 56) s = s.slice(0, 48) + '_' + hash36(raw);
    return s + q;
  };

  TT.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  TT.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  TT.today = function (d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  };

  /* 距离 1970 的天数 (本地时区), 用来算间隔复习 */
  TT.dayNo = function (d) {
    d = d || new Date();
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  };

  /* 中文释义取最短的第一段, 用在小卡片上 */
  TT.zhShort = function (zh) {
    var s = String(zh || '').split(/[；;]/)[0];
    if (s.length > 7) s = s.replace(/[（(][^）)]*[）)]/g, '') || s;
    return s;
  };

  if (typeof document === 'undefined') return;

  /* ---------- DOM ---------- */
  TT.h = function (tag, attrs) {
    var el = document.createElement(tag);
    var k;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style') el.style.cssText = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  };
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    if (typeof c === 'string' || typeof c === 'number') c = document.createTextNode(String(c));
    el.appendChild(c);
  }

  TT.wait = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };

  /* ---------- 表情图支持检测 (老设备缺新表情时自动退回文字卡) ---------- */
  var emojiCache = {};
  var cv, cx, baseW;
  /* 旧版安卓 (图形库 Skia 的老版本) 画不出特别大的彩色 emoji: 字号超过 256 物理像素就是一片空白。
   * 这里试画一个很大的和一个普通大小的: 小的能画、大的画不出, 就说明有这个限制。
   * 返回这台设备上 emoji 的安全字号上限 (CSS 像素); 没有限制时返回 0。 */
  TT.emojiCap = function () {
    function draws(s) {
      var c = document.createElement('canvas');
      c.width = c.height = s + 40;
      var x = c.getContext('2d');
      x.textBaseline = 'middle'; x.textAlign = 'center';
      x.font = s + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.fillText('🐼', c.width / 2, c.height / 2);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      for (var j = 3; j < d.length; j += 4 * 23) if (d[j] > 40) return true;
      return false;
    }
    try {
      if (draws(440) || !draws(64)) return 0;
      return Math.floor(230 / (window.devicePixelRatio || 1));
    } catch (e) { return 0; }
  };

  TT.emojiOK = function (str) {
    if (!str) return false;
    if (Object.prototype.hasOwnProperty.call(emojiCache, str)) return emojiCache[str];
    var ok = true;
    try {
      if (!cv) {
        cv = document.createElement('canvas');
        cv.width = 96; cv.height = 40;
        cx = cv.getContext('2d');
        cx.textBaseline = 'top';
        cx.font = '28px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        baseW = cx.measureText('😀').width || 28;
      }
      var chars = Array.from(str.replace(/[️‍]/g, ''));
      var hasZwj = str.indexOf('‍') >= 0;
      // 逐个检查: 画出来必须有“彩色”像素 (缺字时是纯黑的方框)
      var parts = hasZwj ? [str] : splitEmoji(str);
      for (var p = 0; p < parts.length && ok; p++) {
        cx.clearRect(0, 0, 96, 40);
        cx.fillStyle = '#000';
        cx.fillText(parts[p], 2, 4);
        var d = cx.getImageData(0, 0, 96, 40).data;
        var colored = false, any = false;
        for (var i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 40) {
            any = true;
            if (Math.abs(d[i] - d[i + 1]) > 24 || Math.abs(d[i + 1] - d[i + 2]) > 24 || d[i] > 60) { colored = true; break; }
          }
        }
        if (!any || !colored) ok = false;
      }
      // ZWJ 组合表情不支持时会散成几个字, 宽度会明显变大
      if (ok && hasZwj && cx.measureText(str).width > baseW * 1.6) ok = false;
      if (ok && !hasZwj && chars.length === 1 && cx.measureText(str).width > baseW * 1.6) ok = false;
    } catch (e) { ok = true; }
    emojiCache[str] = ok;
    return ok;
  };
  function splitEmoji(str) {
    // 国旗(两个区域指示符)算一个; 其余按码点切, 变体选择符并到前一个
    var out = [], cps = Array.from(str);
    for (var i = 0; i < cps.length; i++) {
      var c = cps[i], code = c.codePointAt(0);
      if (code === 0xFE0F || code === 0x20E3) { if (out.length) out[out.length - 1] += c; continue; }
      if (code >= 0x1F1E6 && code <= 0x1F1FF && i + 1 < cps.length) { out.push(c + cps[i + 1]); i++; continue; }
      if (code >= 0x1F3FB && code <= 0x1F3FF) { if (out.length) out[out.length - 1] += c; continue; }
      out.push(c);
    }
    return out;
  }

  /* ---------- 词条的“图” ---------- */
  TT.hasPic = function (w) {
    var p = w.pic;
    if (!p) return false;
    if (p.charAt(0) === '#' || p.charAt(0) === '=') return true;
    return TT.emojiOK(p);
  };
  /* 返回一个元素: 表情 / 色块 / 大字 / 中文卡。cap=true 时下面带一行中文 */
  TT.pic = function (w, cap) {
    var p = w.pic || '';
    var inner;
    if (p.charAt(0) === '#') {
      inner = TT.h('span', { class: 'pic-color' + (p.toLowerCase() === '#ffffff' ? ' is-white' : ''), style: 'background:' + p });
    } else if (p.charAt(0) === '=') {
      inner = TT.h('span', { class: 'pic-num' + (p.length > 3 ? ' sm' : '') }, p.slice(1));
    } else if (p && TT.emojiOK(p)) {
      inner = TT.h('span', { class: 'pic-emoji' + (Array.from(p.replace(/[️‍]/g, '')).length > 1 && p.indexOf('‍') < 0 && !/^[\uD83C][\uDDE6-\uDDFF]/.test(p) ? ' two' : '') }, p);
    } else {
      var z = TT.zhShort(w.zh);
      return TT.h('span', { class: 'pic pic-zh' + (z.length > 4 ? ' long' : '') }, z);
    }
    var box = TT.h('span', { class: 'pic' }, inner);
    if (cap && w.zh) box.appendChild(TT.h('span', { class: 'pic-cap' }, TT.zhShort(w.zh)));
    return box;
  };
})(typeof window !== 'undefined' ? window : globalThis);
