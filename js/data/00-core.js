/* 团团英语岛 — 课程数据注册表
 *
 * 每本书:  TT.book({ id, stage, ed, title, sub, units:[...] })
 * 每个单元: { t:'英文标题', z:'中文标题', i:'图标',
 *            w:'en|中文|图; en|中文|图; ...',     // 单词
 *            s:['English sentence.|中文', ...] }  // 重点句型
 *
 * “图”这一栏:  emoji      → 直接显示表情图
 *              #rrggbb    → 颜色色块
 *              =文字      → 大号文字(数字等)
 *              留空       → 用中文意思做卡片
 * 想改内容/加单元, 只改 js/data 里的文件, 然后运行 `node tools/build.mjs` 重新生成音频和离线清单。
 */
(function (root) {
  var TT = root.TT = root.TT || {};
  TT.books = [];
  TT.bookById = {};

  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }

  TT.wordId = function (en) { return trim(en).toLowerCase(); };

  function parseWords(str) {
    var out = [];
    if (!str) return out;
    String(str).split(';').forEach(function (part) {
      part = trim(part);
      if (!part) return;
      var f = part.split('|');
      var en = trim(f[0]);
      var core = false;
      if (en.charAt(0) === '*') { core = true; en = trim(en.slice(1)); }   // * = 教材黑体词(重点词)
      if (!en) return;
      out.push({ en: en, zh: trim(f[1]), pic: trim(f[2]), id: TT.wordId(en), core: core });
    });
    return out;
  }

  function parseSents(arr) {
    return (arr || []).map(function (line) {
      var k = line.indexOf('|');
      return { en: trim(k < 0 ? line : line.slice(0, k)), zh: trim(k < 0 ? '' : line.slice(k + 1)) };
    });
  }

  TT.book = function (b) {
    b.units = (b.units || []).map(function (u, idx) {
      var unit = {
        id: 'u' + (idx + 1),
        no: idx + 1,
        title: u.t,
        zh: u.z || '',
        icon: u.i || '📘',
        kind: u.k || 'words',
        words: parseWords(u.w),
        sents: parseSents(u.s),
        book: b
      };
      // 没有标 * 的单元(经典版/启蒙), 所有词都算重点词
      if (!unit.words.some(function (w) { return w.core; })) unit.words.forEach(function (w) { w.core = true; });
      unit.marked = unit.words.some(function (w) { return !w.core; });
      if (unit.kind === 'abc') {
        // 字母单元: 每个词条的第一个字母就是要学的字母
        unit.words.forEach(function (w) {
          w.letter = w.en.charAt(0).toUpperCase();
          if (w.en.toLowerCase() === 'box' || w.en.toLowerCase() === 'fox') w.letter = 'X';
        });
      }
      return unit;
    });
    TT.books.push(b);
    TT.bookById[b.id] = b;
  };

  /* 学习阶段 */
  TT.stages = [
    { id: 'pre', name: '启蒙乐园', age: '2–5 岁', icon: '🎈', color: '#ff8fab', color2: '#ffb3c6' },
    { id: 'g1', name: '一年级', age: '6–7 岁', icon: '🐣', color: '#ffb703', color2: '#ffd166' },
    { id: 'g2', name: '二年级', age: '7–8 岁', icon: '🐥', color: '#fb8500', color2: '#ffb347' },
    { id: 'g3', name: '三年级', age: '8–9 岁', icon: '🦊', color: '#06d6a0', color2: '#7ae7c7' },
    { id: 'g4', name: '四年级', age: '9–10 岁', icon: '🐬', color: '#118ab2', color2: '#73c2e0' },
    { id: 'g5', name: '五年级', age: '10–11 岁', icon: '🦄', color: '#8338ec', color2: '#b78cf7' },
    { id: 'g6', name: '六年级', age: '11–12 岁', icon: '🚀', color: '#ef476f', color2: '#f78fa7' }
  ];
  TT.stageById = {};
  TT.stages.forEach(function (s, i) { s.idx = i; TT.stageById[s.id] = s; });

  if (typeof module !== 'undefined' && module.exports) module.exports = TT;
})(typeof window !== 'undefined' ? window : globalThis);
