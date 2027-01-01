#!/usr/bin/env node
/* 团团英语岛 — 构建脚本 (只在 macOS 上需要)
 *
 *   node tools/build.mjs            检查课程数据 → 生成缺少的音频 → 更新离线清单
 *   node tools/build.mjs --check    只检查数据, 不生成音频
 *   node tools/build.mjs --force    全部音频重新生成
 *
 * 朗读用哪种声音:
 *   kokoro  本地运行的神经网络语音, 自然得多。装好 .toolchain/tts-venv 后默认用它 (见 README「换声音」)
 *           VOICE=af_bella node tools/build.mjs        换一个 Kokoro 音色 (af_heart / af_bella / af_sarah / am_michael)
 *   vox     VoxCPM2, 只用在“出国旅游”: 泰语、越南语, 和带当地口音的英语。装好 .toolchain/vox-venv 才会生成 (见 README);
 *           没装的时候保留仓库里已有的录音, 不会删
 *   say     macOS 自带的声音, 不用装任何东西, 但比较机械
 *           TTS=say VOICE=Samantha node tools/build.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO = path.join(ROOT, 'audio');
const args = new Set(process.argv.slice(2));
const PY = path.join(ROOT, '.toolchain/tts-venv/bin/python');
const ENGINE = process.env.TTS || (fs.existsSync(PY) ? 'kokoro' : 'say');
const KOKORO = ENGINE === 'kokoro';
const VOICE = process.env.VOICE || (KOKORO ? 'af_heart' : 'Samantha');
const ZH_VOICE = process.env.ZH_VOICE || (KOKORO ? 'zf_001' : 'Tingting');
const TTS_REV = 3;   // 生成方法有改动时加 1, 所有音频会重新生成
const VOX_PY = path.join(ROOT, '.toolchain/vox-venv/bin/python');
const VOX_DIR = path.join(ROOT, '.toolchain/vox-work');        // 生成到一半停了, 下次接着做
const VOX_REV = 1;
/* 旅游篇里说标准英语的角色, 各用哪个 Kokoro 音色 */
const CAST = { en_mef: 'af_heart', en_mem: 'am_michael', en_f1: 'af_bella', en_f2: 'af_sarah', en_f3: 'af_kore', en_f4: 'af_aoede', en_m1: 'am_puck', en_m2: 'am_fenrir' };

/* ---------- 读入课程数据 ---------- */
export function loadData() {
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const files = ['js/util.js', 'js/data/00-core.js']
    .concat(fs.readdirSync(path.join(ROOT, 'js/data')).filter(f => f.endsWith('.js') && f !== '00-core.js').sort().map(f => 'js/data/' + f))
    .concat(['js/stickers.js', 'js/travel/phrases.js', 'js/travel/scenes.js']);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  return sandbox.TT;
}

/* ---------- 朗读文本的小修正 (只影响发音, 不影响显示) ----------
 * 这张表只给 macOS 的 say 用; Kokoro 的读音修正在 tools/tts/kokoro_tts.py 里。 */
const SAY_AS = [
  [/\b(UK|USA|PE|TV|GPS|RSVP|UFO|LED|CPC|PLA)\b/g, m => m.split('').join(' ')],
  [/\bMr\b\.?/g, 'Mister'], [/\bMrs\b\.?/g, 'Missus'], [/\bMs\b\.?/g, 'Miz'],
  [/\ba\.m\./g, 'A M'], [/\bp\.m\./g, 'P M'],
  [/\bLi Tingting\b/g, 'Lee Ting-ting'], [/\bTingting\b/g, 'Ting-ting'], [/\bWang Wenjing\b/g, 'Wahng Wen-jing'], [/\bWenjing\b/g, 'Wen-jing'],
  [/\bZhang Letian\b/g, 'Jahng Luh-tyen'], [/\bLetian\b/g, 'Luh-tyen'], [/\bLiu Ming\b/g, 'Lyoh Ming'], [/\b(Miss|Mr|Ms|Mrs) Li\b/g, '$1 Lee'],
  [/\bLi Wei\b/g, 'Lee Way'], [/\bLi Xiao\b/g, 'Lee Shyow'], [/\bZhou Lin\b/g, 'Joe Lin'], [/\bLei Feng\b/g, 'Lay Fung'], [/\bLu Xun\b/g, 'Loo Shwun'],
  [/\bZhangjiajie\b/g, 'Jahng-jyah-jyeh'], [/\bMolihua\b/g, 'Mo-lee-hwah'], [/\bHarbin\b/g, 'Har-bin'], [/\bUrumqi\b/g, 'Oo-room-chee'], [/\bQingming\b/g, 'Ching-ming'],
  [/\bTai Chi\b/g, 'Tie Chee'], [/\bjiaozi\b/g, 'jyow-dzuh'], [/\bIT\b/g, 'I T'], [/\bCD\b/g, 'C D'], [/\bDVD\b/g, 'D V D'],
  [/\bWu Binbin\b/g, 'Woo Bin-bin'], [/\bBinbin\b/g, 'Bin-bin'], [/\bZhang Peng\b/g, 'Jahng Pung'], [/\bChen Jie\b/g, 'Chen Jyeh'],
  [/\bWu Yifan\b/g, 'Woo Ee-fahn'], [/\bXi'an\b/g, 'She-ahn'], [/\bQufu\b/g, 'Chew-foo'], [/\bDongzhi\b/g, 'Dong-jer'],
  [/\bDalian\b/g, 'Dah-lee-en'], [/\bTaishan\b/g, 'Tie-shahn'], [/\bRenmin\b/g, 'Ren-min'], [/\btaijiquan\b/g, 'tie-chee-chwen'],
  [/\bpipa\b/g, 'pee-pah'], [/\btaikonaut\b/g, 'tie-ko-naut'], [/\byuan\b/g, 'you-en'], [/\bT-Rex\b/g, 'T Rex'],
  [/\bSanya\b/g, 'Sahn-yah'], [/\bTurpan\b/g, 'Tour-pahn'], [/\bZhuhai\b/g, 'Joo-high'], [/\bJinggangshan\b/g, 'Jing-gahng-shahn'],
  [/(\d)(st|nd|rd|th)\b/g, '$1$2']
];
function speakText(t) {
  let s = t;
  for (const [re, to] of SAY_AS) s = s.replace(re, to);
  return s;
}

const ZH = {
  learn: '听一听，跟着读。点一点卡片，可以再听一遍。',
  balloon: '听声音，戳破对的气球！',
  match: '记住它们的位置，找到一样的两张牌！',
  mole: '听一听，敲对的小地鼠！',
  trace: '用手指，沿着字母描一描！',
  boss: '小怪兽来了！答对题目，打败它！',
  great: '太棒了！',
  done: '完成啦，真不错！',
  rest: '休息一下，看看远处，保护眼睛。'
};

/* ---------- 检查数据 ---------- */
function validate(TT) {
  const problems = [];
  let words = 0, sents = 0, units = 0;
  const ids = new Set();
  for (const b of TT.books) {
    if (ids.has(b.id)) problems.push(`书 id 重复: ${b.id}`);
    ids.add(b.id);
    if (!TT.stageById[b.stage]) problems.push(`${b.id}: 未知年级 ${b.stage}`);
    for (const u of b.units) {
      units++;
      const where = `${b.id}/${u.id} (${u.title})`;
      const seen = new Set();
      if (u.words.length < (u.kind === 'abc' ? 3 : 4)) problems.push(`${where}: 单词少于 4 个, 游戏出不了题`);
      for (const w of u.words) {
        words++;
        if (!w.zh) problems.push(`${where}: "${w.en}" 没有中文`);
        if (seen.has(w.id)) problems.push(`${where}: 单词重复 "${w.en}"`);
        seen.add(w.id);
        if (/[|;]/.test(w.en + w.zh)) problems.push(`${where}: "${w.en}" 里有分隔符`);
      }
      for (const s of u.sents) {
        sents++;
        if (!s.en || !s.zh) problems.push(`${where}: 句子缺少英文或中文: ${s.en}`);
      }
      if (u.kind === 'abc') for (const w of u.words) if (!/^[A-Z]$/.test(w.letter)) problems.push(`${where}: 字母不对 ${w.en}`);
    }
  }
  return { problems, words, sents, units };
}

/* ---------- 要生成的音频清单 ---------- */
function collect(TT) {
  const items = new Map();   // slug → { text, src, kind, voice, rate }
  const add = (slug, text, voice, rate) => {
    if (items.has(slug)) {
      const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (norm(items.get(slug).src) !== norm(text)) console.warn(`  ⚠︎ 文件名撞车: "${items.get(slug).src}" 和 "${text}" → ${slug}`);
      return;
    }
    items.set(slug, { text: KOKORO ? text : speakText(text), src: text, kind: rate === 158 ? 'sent' : 'word', voice, rate });
  };
  for (const b of TT.books) for (const u of b.units) {
    for (const w of u.words) add(TT.slug(w.en), w.en, VOICE, 150);
    for (const s of u.sents) add(TT.slug(s.en), s.en, VOICE, 158);
    if (u.kind === 'abc') for (const w of u.words) {
      const slug = 'letter_' + w.letter.toLowerCase();
      // say: 小写才会只念字母名, 大写会念成 "capital A"
      if (!items.has(slug)) items.set(slug, { text: KOKORO ? w.letter : `[[char LTRL]]${w.letter.toLowerCase()}[[char NORM]]`, src: w.letter, kind: 'letter', voice: VOICE, rate: 140 });
    }
  }
  for (const s of TT.stickerList()) add(TT.slug(s.en), s.en, VOICE, 150);
  for (const [k, text] of Object.entries(ZH)) items.set('zh_' + k, { text, src: text, kind: 'zh', voice: ZH_VOICE, rate: 190 });
  // 出国旅游: 每个角色一个声音
  for (const c of TT.travel.allClips()) {
    if (c.voice in CAST) {
      const one = !/ /.test(c.text.trim());
      items.set(c.id, { text: KOKORO ? c.text : speakText(c.text), src: c.text, kind: one ? 'word' : 'talk', voice: KOKORO ? CAST[c.voice] : VOICE, rate: 165 });
    } else if (/^(th|vi)_/.test(c.voice)) items.set(c.id, { text: c.text, src: c.text, kind: 'vox', voice: c.voice, lang: c.lang });
    else throw new Error('不认识的角色声音: ' + c.voice);
  }
  return items;
}

const sha = (...x) => { const h = crypto.createHash('sha1'); for (const y of x) h.update(y); return h.digest('hex').slice(0, 10); };
let ACCENT = null;
/* 内容的指纹: 文字、音色、方法有一样变了就重新生成 */
function keyOf(item) {
  if (item.kind === 'vox') {
    ACCENT = ACCENT || JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/tts/accent.json'), 'utf8'));
    const ref = sha(fs.readFileSync(path.join(ROOT, 'tools/tts/voices', item.voice + '.flac')));
    return `vox${VOX_REV}:${item.voice}:${ref}|${item.lang}|${item.text}` + (item.lang === 'en' ? '|' + sha(ACCENT[item.voice.slice(0, 2)][item.text]) : '');
  }
  return KOKORO ? `kokoro${TTS_REV}:${item.voice}|${item.kind}|${item.text}` : `${item.voice}|${item.rate}|${item.text}`;
}

function run(cmd, argv) {
  return new Promise((resolve, reject) => {
    execFile(cmd, argv, { timeout: 60000 }, (err, _so, se) => err ? reject(new Error(se || err.message)) : resolve());
  });
}

/* afconvert 写出的 m4a 在 moov 和 mdat 之间留了约 3KB 的空白(free)。
 * 上千个小文件加起来很可观, 这里把它去掉, 并把 stco 里的数据偏移相应前移。 */
export function shrinkM4a(buf) {
  const boxes = [];
  for (let i = 0; i + 8 <= buf.length;) {
    const size = buf.readUInt32BE(i), type = buf.toString('latin1', i + 4, i + 8);
    if (size < 8) return buf;
    boxes.push({ type, start: i, size });
    i += size;
  }
  const order = boxes.map(b => b.type).join(',');
  if (order !== 'ftyp,moov,free,mdat') return buf;
  const [ftyp, moov, free, mdat] = boxes;
  const moovBuf = Buffer.from(buf.subarray(moov.start, moov.start + moov.size));
  const at = moovBuf.indexOf('stco', 0, 'latin1');
  if (at < 0 || moovBuf.indexOf('co64', 0, 'latin1') >= 0) return buf;
  const count = moovBuf.readUInt32BE(at + 8);
  for (let k = 0; k < count; k++) {
    const pos = at + 12 + k * 4;
    moovBuf.writeUInt32BE(moovBuf.readUInt32BE(pos) - free.size, pos);
  }
  return Buffer.concat([buf.subarray(ftyp.start, ftyp.start + ftyp.size), moovBuf, buf.subarray(mdat.start, mdat.start + mdat.size)]);
}

async function toM4a(src, out, bitrate) {
  await run('afconvert', [src, '-f', 'm4af', '-d', 'aac', '-b', String(bitrate), '-o', out]);
  fs.writeFileSync(out, shrinkM4a(fs.readFileSync(out)));
}

let tmpN = 0;
async function say(item, out) {
  const tmp = path.join(os.tmpdir(), `tt-say-${process.pid}-${tmpN++}.aiff`);
  try {
    await run('say', ['-v', item.voice, '-r', String(item.rate), '-o', tmp, item.text]);
    await toM4a(tmp, out, 32000);
  } catch (e) {
    throw new Error(`${item.src}: ${e.message}`);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

/* Kokoro: 模型加载要十来秒, 所以把要念的内容一次交给 tools/tts/kokoro_tts.py, 它每条写一个 wav。
 * TT_WAV_DIR=某个目录 可以把 wav 和音标记录留下来检查。 */
async function kokoro(todo) {
  const dir = process.env.TT_WAV_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'tt-kokoro-'));
  fs.mkdirSync(dir, { recursive: true });
  const jobs = path.join(dir, 'jobs.json');
  fs.writeFileSync(jobs, JSON.stringify({
    voice: VOICE, zhVoice: ZH_VOICE,
    items: todo.map(([slug, item]) => ({ slug, text: item.text, kind: item.kind, voice: item.kind === 'zh' ? undefined : item.voice, out: path.join(dir, slug + '.wav') }))
  }));
  const failed = [];
  await new Promise((resolve, reject) => {
    const child = spawn(PY, [path.join(ROOT, 'tools/tts/kokoro_tts.py'), jobs], {
      env: { ...process.env, HF_HOME: process.env.HF_HOME || path.join(ROOT, '.toolchain/hf'), PYTHONWARNINGS: 'ignore' },
      stdio: ['ignore', 'pipe', 'ignore']
    });
    let buf = '';
    child.stdout.on('data', d => {
      buf += d;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const l of lines) { if (l.startsWith('FAIL ')) failed.push(l.slice(5)); else if (l.trim()) console.log(l); }
    });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`kokoro_tts.py 退出码 ${code} (先确认 .toolchain/tts-venv 装好了, 见 README)`)));
  });
  return { dir, failed, keep: !!process.env.TT_WAV_DIR };
}

/* VoxCPM2: 每句要试好几遍挑最准的, 很慢 (全部四百多条大约一小时)。工作目录会留着, 中途停了再跑一遍就接着做。 */
async function vox(todo, items) {
  fs.mkdirSync(VOX_DIR, { recursive: true });
  const universe = { th: [], vi: [], en: [] };
  for (const it of items.values()) if (it.kind === 'vox' && !universe[it.lang].includes(it.text)) universe[it.lang].push(it.text);
  const jobs = path.join(VOX_DIR, 'jobs.json');
  fs.writeFileSync(jobs, JSON.stringify({ universe, items: todo.map(([slug, item, , key]) => ({ slug, key, voice: item.voice, lang: item.lang, text: item.text, out: path.join(VOX_DIR, slug + '.wav') })) }));
  const weak = [];
  await new Promise((resolve, reject) => {
    const child = spawn(VOX_PY, [path.join(ROOT, 'tools/tts/vox_tts.py'), jobs], {
      env: { ...process.env, HF_HOME: process.env.HF_HOME || path.join(ROOT, '.toolchain/hf'), PYTHONWARNINGS: 'ignore', PYTHONDONTWRITEBYTECODE: '1' },
      stdio: ['ignore', 'pipe', 'ignore']
    });
    let buf = '';
    child.stdout.on('data', d => {
      buf += d;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const l of lines) { if (/^(FAIL|WEAK) /.test(l)) weak.push(l); else if (l.trim()) console.log(l); }
    });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`vox_tts.py 退出码 ${code} (先确认 .toolchain/vox-venv 装好了, 见 README; 再跑一遍会接着做)`)));
  });
  return weak;
}

async function generate(items, force) {
  fs.mkdirSync(AUDIO, { recursive: true });
  const stampFile = path.join(AUDIO, '.voices.json');
  let stamp = {};
  try { stamp = JSON.parse(fs.readFileSync(stampFile, 'utf8')); } catch { /* 第一次 */ }
  const todo = [], todoVox = [];
  let kept = 0;
  for (const [slug, item] of items) {
    const f = path.join(AUDIO, slug + '.m4a');
    const key = keyOf(item);
    if (!force && fs.existsSync(f) && fs.statSync(f).size >= 200 && stamp[slug] === key) continue;
    if (item.kind !== 'vox') todo.push([slug, item, f, key]);
    else if (fs.existsSync(VOX_PY)) todoVox.push([slug, item, f, key]);
    else kept++;
  }
  // 删掉不再需要的文件
  let removed = 0;
  for (const f of fs.readdirSync(AUDIO)) {
    if (f.endsWith('.m4a') && !items.has(f.slice(0, -4))) { fs.unlinkSync(path.join(AUDIO, f)); removed++; }
  }
  console.log(`音频 (${ENGINE} / ${VOICE}): 共 ${items.size} 条, 需要生成 ${todo.length} 条, 当地口音 (vox) ${todoVox.length} 条` + (removed ? `, 清理 ${removed} 条旧文件` : '') + (kept ? `\n  ⚠︎ 有 ${kept} 条当地口音的录音需要更新, 但没装 .toolchain/vox-venv, 先保持原样` : ''));
  const failed = [], workers = Math.max(2, Math.min(8, os.cpus().length));
  async function each(list, fn) {
    let idx = 0;
    await Promise.all(Array.from({ length: workers }, async () => {
      while (idx < list.length) {
        const t = list[idx++];
        try { if (await fn(...t) !== false) stamp[t[0]] = t[3]; } catch (e) { failed.push(`${t[1].src}: ${e.message}`); }
      }
    }));
    fs.writeFileSync(stampFile, JSON.stringify(stamp));
  }
  if (KOKORO && todo.length) {
    const wav = await kokoro(todo);
    failed.push(...wav.failed);
    await each(todo, async (slug, item, f) => {
      const src = path.join(wav.dir, slug + '.wav');
      if (!fs.existsSync(src)) return false;      // 已经记在 failed 里了
      await toM4a(src, f, 40000);
    });
    if (!wav.keep) fs.rmSync(wav.dir, { recursive: true, force: true });
  } else if (todo.length) {
    let done = 0;
    await each(todo, async (slug, item, f) => { await say(item, f); if (++done % 100 === 0) console.log(`  ${done} / ${todo.length}`); });
  }
  if (todoVox.length) {
    const weak = await vox(todoVox, items);
    const log = JSON.parse(fs.readFileSync(path.join(VOX_DIR, 'log.json'), 'utf8'));
    await each(todoVox, async (slug, item, f) => {
      const src = path.join(VOX_DIR, slug + '.wav');
      if (!fs.existsSync(src)) { failed.push(item.src + ': 没有声音'); return false; }
      await toM4a(src, f, 40000);
      return log[slug].ok || log[slug].tries >= 40;      // 不够准的先用着, 下次再重试
    });
    if (weak.length) console.log(`  有 ${weak.length} 条念得不够准 (再跑一遍会换随机数重试):\n    ` + weak.join('\n    '));
  }
  for (const k of Object.keys(stamp)) if (!items.has(k)) delete stamp[k];
  fs.writeFileSync(stampFile, JSON.stringify(stamp));
  if (failed.length) { console.error(`生成失败 ${failed.length} 条:\n  ` + failed.slice(0, 20).join('\n  ')); process.exitCode = 1; }
}

/* ---------- 清单文件 ---------- */
function writeManifests(items) {
  const have = [...items.keys()].filter(s => fs.existsSync(path.join(AUDIO, s + '.m4a'))).sort();
  const obj = {};
  for (const s of have) obj[s] = 1;
  // 朗读声音的版本号: 换声音后变化, 让手机上缓存的旧语音失效
  const rev = crypto.createHash('sha1').update(KOKORO ? `kokoro${TTS_REV}:${VOICE}:${ZH_VOICE}` : `say:${VOICE}:${ZH_VOICE}`).digest('hex').slice(0, 8);
  fs.writeFileSync(path.join(ROOT, 'js/audio-manifest.js'),
    '/* 自动生成 (node tools/build.mjs), 请勿手改 */\nTT.audioRev = ' + JSON.stringify(rev) + ';\nTT.audioManifest = ' + JSON.stringify(obj) + ';\n');

  // Service Worker 要预先缓存的“应用本体”
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const core = ['./', 'index.html', 'manifest.webmanifest']
    .concat([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]))
    .concat([...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]))
    .concat(fs.existsSync(path.join(ROOT, 'icons')) ? fs.readdirSync(path.join(ROOT, 'icons')).filter(f => f.endsWith('.png')).map(f => 'icons/' + f) : []);
  const hash = crypto.createHash('sha1');
  for (const f of core) if (f !== './') hash.update(fs.readFileSync(path.join(ROOT, f)));
  const version = hash.digest('hex').slice(0, 10);
  const tpl = fs.readFileSync(path.join(ROOT, 'tools/sw.template.js'), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'sw.js'), tpl.replace('__VERSION__', version).replace('__AUDIO__', rev).replace('__CORE__', JSON.stringify(core)));
  const bytes = have.reduce((n, s) => n + fs.statSync(path.join(AUDIO, s + '.m4a')).size, 0);
  console.log(`清单: ${have.length} 条音频 (${(bytes / 1048576).toFixed(1)} MB), 离线缓存版本 ${version}`);
}

/* ---------- 主流程 ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const TT = loadData();
  const v = validate(TT);
  console.log(`课程: ${TT.books.length} 册 / ${v.units} 个单元 / ${v.words} 个词条 / ${v.sents} 个句子`);
  if (v.problems.length) {
    console.error('数据有问题:\n  ' + v.problems.join('\n  '));
    process.exit(1);
  }
  const items = collect(TT);
  if (!args.has('--check')) await generate(items, args.has('--force'));
  writeManifests(items);
}
