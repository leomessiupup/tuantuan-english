/* 团团英语岛 — 声音: 预生成的英语朗读 (audio/*.m4a) + 合成音效 */
(function () {
  var TT = window.TT;
  var A = TT.snd = {};

  var voice = null;        // 共用一个 <audio>, 第一次触摸时“解锁”, 之后可随时播放 (iOS 需要)
  var token = 0;
  var ctx = null;
  var unlocked = false;
  var SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

  function el() {
    if (!voice) {
      voice = new Audio();
      voice.preload = 'auto';
    }
    return voice;
  }

  A.unlock = function () {
    if (unlocked) return;
    unlocked = true;
    try {
      var v = el();
      v.src = SILENCE;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !ctx) ctx = new AC();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch (e2) {}
  };
  ['touchend', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (!unlocked) A.unlock();
      else if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    }, true);
  });

  /* 网页版在地址后面带上声音版本号, 换了朗读声音后浏览器不会继续用缓存里的旧文件 */
  var REV = /^https?:$/.test(location.protocol) && TT.audioRev ? '?v=' + TT.audioRev : '';
  function fileOf(slug) { return 'audio/' + slug + '.m4a' + REV; }

  function has(slug) {
    return !TT.audioManifest || TT.audioManifest[slug] === 1;
  }

  /* 设备自带语音合成, 只在缺少音频文件时兜底 */
  function tts(text, lang, rate) {
    return new Promise(function (res) {
      try {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return res(false);
        var u = new SpeechSynthesisUtterance(text);
        u.lang = lang || 'en-US';
        u.rate = 0.85 * (rate || 1);
        var done = false;
        var fin = function () { if (!done) { done = true; res(true); } };
        u.onend = fin; u.onerror = fin;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
        setTimeout(fin, 6000);
      } catch (e) { res(false); }
    });
  }

  function playFile(src, my, rate) {
    cutClip();
    return new Promise(function (res) {
      var v = el();
      var done = false, guard = null;
      function fin(ok) {
        if (done) return;
        done = true;
        if (guard) clearTimeout(guard);
        // 已经换成别的录音在播了就别动: 那是人家的回调
        if (v.onended === ended) v.onended = null;
        if (v.onerror === failed) v.onerror = null;
        res(ok);
      }
      function ended() { fin(true); }
      function failed() { fin(false); }
      try {
        v.onended = ended;
        v.onerror = failed;
        v.src = src;
        v.currentTime = 0;
        // 换了地址以后浏览器会把速度改回 defaultPlaybackRate, 所以两个都要设
        v.defaultPlaybackRate = v.playbackRate = rate || 1;
        var p = v.play();
        if (p && p.catch) p.catch(function () { fin(false); });
        guard = setTimeout(function () { fin(my === token); }, 12000 / (rate || 1));
      } catch (e) { fin(false); }
    });
  }

  /* 自动化测试用: 地址带 ?fast=1 时不真的播放, 立刻完成 */
  var FAST = /[?&]fast=1/.test(location.search);
  A.log = [];
  function quick(what) { A.log.push(what); return new Promise(function (res) { setTimeout(function () { res(true); }, 15); }); }

  /* 朗读一段英语。返回 Promise, 读完(或被新的朗读打断)后完成。 */
  A.say = function (text) {
    if (FAST) return quick(TT.slug(text));
    var my = ++token;
    var slug = TT.slug(text);
    if (!has(slug)) return tts(speakable(text));
    return playFile(fileOf(slug), my).then(function (ok) {
      if (!ok && my === token) return tts(speakable(text));
      return ok;
    });
  };
  function speakable(t) { return String(t).replace(/^letter:/, ''); }

  /* 字母名: A → audio/letter_a.m4a */
  A.sayLetter = function (L) {
    if (FAST) return quick('letter_' + L.toLowerCase());
    var my = ++token;
    var slug = 'letter_' + L.toLowerCase();
    if (!has(slug)) return tts(L);
    return playFile(fileOf(slug), my).then(function (ok) {
      if (!ok && my === token) return tts(L);
      return ok;
    });
  };

  /* 中文提示语 (给还不识字的小朋友)。key 见 tools/build.mjs 的 ZH 表 */
  A.sayZh = function (key) {
    if (!TT.store.settings().zhVoice) return Promise.resolve(false);
    if (FAST) return quick('zh_' + key);
    var my = ++token;
    var slug = 'zh_' + key;
    if (!has(slug)) return Promise.resolve(false);
    return playFile(fileOf(slug), my);
  };

  /* 播放一段指定的录音 (出国旅游里的当地话和对白)。rate < 1 = 慢速。
   * 和 say 不同: 被别的声音打断时会马上结束 (返回 false), 这样画面上说话的人能立刻闭嘴。 */
  var cutter = null;
  function cutClip() { var c = cutter; cutter = null; if (c) c(); }
  var LOCALE = { th: 'th-TH', vi: 'vi-VN', en: 'en-US' };
  A.clip = function (id, text, lang, rate) {
    if (FAST) return quick(id);
    cutClip();
    var my = ++token;
    if (document.hidden) return Promise.resolve(false);      // 已经切到后台 / 锁屏: 剧情自己往下走时不要突然出声
    return new Promise(function (res) {
      function back() { return my === token ? tts(text, LOCALE[lang], rate) : false; }
      var p = has(id) ? playFile(fileOf(id), my, rate).then(function (ok) { return ok || back(); }) : Promise.resolve(back());
      cutter = function () { res(false); };
      p.then(function (ok) { if (my === token) cutter = null; res(ok); });
    });
  };

  A.stop = function () {
    token++;
    cutClip();
    try { if (voice) voice.pause(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e2) {}
  };

  /* ---------- 音效 (WebAudio 合成, 不需要任何文件) ---------- */
  function tone(freq, start, dur, type, vol, slideTo) {
    if (!ctx) return;
    var t0 = ctx.currentTime + start;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  var FX = {
    tap: function () { tone(520, 0, 0.06, 'sine', 0.1); },
    pop: function () { tone(420, 0, 0.12, 'sine', 0.2, 900); },
    ok: function () { tone(660, 0, 0.12, 'sine', 0.2); tone(990, 0.1, 0.2, 'sine', 0.2); },
    bad: function () { tone(220, 0, 0.18, 'triangle', 0.16, 150); },
    flip: function () { tone(700, 0, 0.05, 'triangle', 0.08); },
    coin: function () { tone(988, 0, 0.08, 'square', 0.07); tone(1319, 0.07, 0.22, 'square', 0.07); },
    hit: function () { tone(180, 0, 0.14, 'sawtooth', 0.14, 70); },
    star: function () { tone(784, 0, 0.1, 'sine', 0.18); tone(1175, 0.08, 0.25, 'sine', 0.18); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.22, 'triangle', 0.16); }); tone(1319, 0.48, 0.5, 'triangle', 0.16); },
    lose: function () { tone(392, 0, 0.2, 'triangle', 0.14); tone(330, 0.18, 0.2, 'triangle', 0.14); tone(262, 0.36, 0.4, 'triangle', 0.14); },
    whoosh: function () { tone(300, 0, 0.25, 'sine', 0.1, 1200); }
  };
  A.fx = function (name) {
    if (!TT.store.settings().sfx) return;
    try {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (FX[name]) FX[name]();
    } catch (e) {}
  };

  // 切到后台 / 锁屏时立刻停止朗读
  document.addEventListener('visibilitychange', function () { if (document.hidden) A.stop(); });

  var PRAISE = ['Great!', 'Good job!', 'Excellent!', 'Well done!', 'Super!', 'Wonderful!'];
  A.praiseText = function () { return TT.pick(PRAISE); };
  A.PRAISE = PRAISE;
})();
