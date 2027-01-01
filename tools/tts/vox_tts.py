#!/usr/bin/env python3
"""团团英语岛 — 用 VoxCPM2 (本地运行) 生成泰语、越南语, 和带当地口音的英语。

由 tools/build.mjs 调用, 一般不用手动跑:
    .toolchain/vox-venv/bin/python tools/tts/vox_tts.py 工作目录/jobs.json

jobs.json: { "universe": { "th": [全部泰语句子], "vi": [...], "en": [...] },
             "items": [ { "slug", "key", "voice", "lang", "text", "out" } ] }
    key   = 内容的指纹, 变了就重新生成
    voice = th_f1 / vi_m2 …  对应 tools/tts/voices/<voice>.flac (用文字描述“设计”出来的虚构音色, 不是哪个真人的声音)
    lang  = th | vi | en     en 表示这个当地人在说英语 (带口音)

每句会试好几遍, 用 Whisper (语音识别) 当考官, 挑念得最准的一遍:
    当地话     识别模型单独听一个短词很不可靠, 所以先接在一句“这个词读作…”后面再听,
               然后比较“就是这一句”和“别的句子 / 只差一个声调的近音词”哪个更像。
               (用系统自带的标准泰语、越南语声音校准过: 64 个短词, 这样判对 63 个)
    口音英语   听写必须能还原成原句 (听得懂), 在听得懂的里面挑口音明显的

听写查不出来的毛病 (音高忽高忽低像换了个人、词尾拖着呼吸声、偏轻) 另外用波形检查, 见 flaws / even。

每条写出一个 24kHz 单声道 wav; 结果记在 工作目录/log.json。中途停了再跑一遍会接着做, 没过关的会换新的随机数重试。
某一句不满意: 删掉 audio/ 和工作目录里这一句的文件 (名字相同, 扩展名 m4a / wav), 再运行 node tools/build.mjs 就会重录。
"""
import difflib
import json
import os
import re
import sys
import time
import unicodedata
import warnings

warnings.filterwarnings('ignore')

import mlx.core as mx
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from common import SR, cuts, level, polish

HERE = os.path.dirname(os.path.abspath(__file__))
TTS = 'mlx-community/VoxCPM2-bf16'
ASR = 'mlx-community/whisper-large-v3-turbo'
ACCENT = json.load(open(os.path.join(HERE, 'accent.json'), encoding='utf8'))
CARRIER = {'th': 'คำนี้อ่านว่า', 'vi': 'Từ này đọc là'}      # “这个词读作”
GAP = np.zeros(int(.22 * SR), np.float32)

# ---------- 数字: 识别结果常写成阿拉伯数字, 两种写法都算对 ----------
NUM = {
    'th': {'หนึ่งร้อยยี่สิบ': '120', 'สามร้อยห้าสิบ': '350', 'หนึ่งร้อย': '100', 'สองร้อย': '200', 'สามร้อย': '300', 'ห้าร้อย': '500', 'หนึ่งพัน': '1,000',
           'หนึ่ง': '1', 'สอง': '2', 'สาม': '3', 'สี่': '4', 'ห้า': '5', 'หก': '6', 'เจ็ด': '7', 'แปด': '8', 'เก้า': '9', 'สิบ': '10'},
    'vi': {'Hai trăm năm mươi nghìn': '250.000', 'Một trăm nghìn': '100.000', 'Hai trăm nghìn': '200.000', 'Ba trăm nghìn': '300.000', 'Tám mươi nghìn': '80.000',
           'Một trăm': '100', 'Một nghìn': '1.000', 'Một': '1', 'Hai': '2', 'Ba': '3', 'Bốn': '4', 'Năm': '5', 'Sáu': '6', 'Bảy': '7', 'Tám': '8', 'Chín': '9', 'Mười': '10'},
}
EN_NUM = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10', 'twelve': '12', 'twenty': '20', 'oh': '0', 'o': '0'}

# ---------- 只差一点点的近音词 (声调、长短音): 录音必须更像原词, 而不是这些 ----------
TH_NEAR = {
    'ตรงไป': 'ต้องไป ต่อไป ตรงใบ', 'เลี้ยวซ้าย': 'เลี้ยวสาย เลียวซาย ลิ้วสาย เรียวสาย เลี้ยวทราย', 'เลี้ยวขวา': 'เรียวขวา เลี้ยวกว่า เลี้ยวคว้า เลียวหวา แล้วขวา',
    'หนึ่ง': 'นิ่ง หนัง นึก', 'สอง': 'ส่อง ซอง ซ่อง สอน', 'สาม': 'ซาม สาน ส่าม สาย', 'สี่': 'สี ซี ซี่ สิ', 'ห้า': 'หา ฮา ห่า หน้า ขา', 'หก': 'หมก โหก ฮก หัว โห อก',
    'เจ็ด': 'เจด เจ็บ เช็ด เก็ด เผ็ด', 'แปด': 'แบด แปก แป๊ด แฝด แปะ', 'เก้า': 'เก่า เกา เข้า แก้ว กาว', 'สิบ': 'ซิบ สิ ศีล สีบ', 'หนึ่งร้อย': 'หนึ่งลอย หนึ่งร่อย', 'หนึ่งพัน': 'หนึ่งบัน หนึ่งผัน หนึ่งปั้น',
    'ทางออก': 'ทางอก ทางนอก ทั้งออก', 'ทางเข้า': 'ทางข้าว ทางเขา ทางเก้า ท่าเข้า', 'ห้องน้ำ': 'ห้องนาม ห้องนำ ห้องนั้น', 'ชาย': 'ใช่ ช้าย ใช้ ทราย ชัย ฉาย', 'หญิง': 'ยิ่ง ยิง หนิง ยิ้ม หยิ่ง',
    'ห้ามเข้า': 'หามเข้า ห้ามเขา ข้ามเขา ห้ามข้าว', 'ตำรวจ': 'ตำหนวด ตำบล ตรวจ', 'ร้านขายยา': 'ลานขายยา ร้านค้ายา ร้านขายหญ้า', 'อันตราย': 'อันตาย อันทราย', 'ช่วยด้วย!': 'สวยด้วย! ช่วยด่วน! ชวนด้วย!',
}
# ---------- 拼写和读音不一致的词: 换成“照着读音拼”的写法也试一试; 听写写成这些也算对 ----------
RESPELL = {'th': {'สวัสดิ์': ['สะหวัด', 'สวัสด์'], 'เผ็ด': ['เผ็ต'], 'ผัดไทย': ['ผัตไท'], 'บิล': ['บิน']}, 'vi': {}}


def respell(lang, text):
    return [text.replace(w, x) for w, alts in RESPELL.get(lang, {}).items() if w in text for x in alts]


VI_TONES = ['', '\u0300', '\u0301', '\u0309', '\u0303', '\u0323']
TH_PAIR = {'ผ': 'พ', 'ฝ': 'ฟ', 'ถ': 'ท', 'ข': 'ค', 'ส': 'ซ', 'ศ': 'ซ', 'ฉ': 'ช', 'พ': 'ผ', 'ฟ': 'ฝ', 'ท': 'ถ', 'ค': 'ข', 'ซ': 'ส', 'ช': 'ฉ'}      # 换一个就只差声调
RV = 2              # 近音词的比法改了就加一: 以前录好的会重新打一次分, 没过关的才重录
# 考官自己的偏差: macOS 自带的标准泰语声音念这几个词, 识别模型照样会听写成别的 (差 5.2 / 6.6 / 0.2), 所以按那个分数放宽
TH_BIAS = {'ข้าวเหนียวมะม่วง': 7, 'ราตรีสวัสดิ์': 7, 'เลี้ยว': 1}


def rivals(lang, text):
    if lang == 'th':
        out = TH_NEAR.get(text, '').split()
        for i, c in enumerate(text):
            if c in '่้' and len(text) > 9:
                out += [text[:i] + text[i + 1:], text[:i] + ('้' if c == '่' else '่') + text[i + 1:]]
            if c in TH_PAIR and text[i:i + 4] not in ('ครับ',):
                out.append(text[:i] + TH_PAIR[c] + text[i + 1:])
            if c == 'ห' and text[i + 1:i + 2] in tuple('นมงวลรยญ'):           # 前引 ห: 去掉就变了声调
                out.append(text[:i] + text[i + 1:])
        out += [text.replace('เผ็ด', x) for x in ('เพชร', 'เพ็ด', 'เป็ด') if 'เผ็ด' in text]
    else:
        out, words = [], text.split(' ')
        for i, w in enumerate(words):
            d = unicodedata.normalize('NFD', w)
            base = ''.join(c for c in d if c not in VI_TONES[1:])
            cur = next((c for c in d if c in VI_TONES[1:]), '')
            if cur:
                at = d.index(cur)
            else:
                v = [k for k, c in enumerate(base) if c.lower() in 'aeiouy']
                if not v:
                    continue
                at = v[-1] + 1 if len(v) == 1 or base[-1].lower() not in 'aeiouy' else v[-2] + 1
                while at < len(base) and unicodedata.combining(base[at]):
                    at += 1
            out += [' '.join(words[:i] + [unicodedata.normalize('NFC', base[:at] + m + base[at:])] + words[i + 1:]) for m in VI_TONES if m != cur]
    out = list(dict.fromkeys(out))
    return out if len(out) <= 36 else out[::-(-len(out) // 36)]


def plain(s):
    """去掉空格和标点, 声调符号要留着。"""
    return re.sub(r'[\s.,!?;:…"“”‘’\'()\-–]+', '', unicodedata.normalize('NFC', s).lower())


def sound(lang, s):
    """当地人本来就读成一样的写法, 归成一种: 泰语口语 ร=ล、复辅音里的 ล 不读; 越南北方 gi=d=r、tr=ch、s=x。"""
    if lang == 'th':
        return re.sub('([กขคตปผพ])ล', r'\1', plain(s).replace('ร', 'ล'))
    return ''.join(re.sub(r'^s', 'x', re.sub(r'^tr', 'ch', re.sub(r'^(gi(?=[^\W\d])|d|r)', 'z', plain(w)))) for w in s.split())


def surfaces(lang, text):
    """同一句话可能的几种写法。"""
    out = [text]
    if lang == 'en':
        t = re.sub(r'three oh five', '305', text)
        t = re.sub(r'twelve ([AC])', r'12\1', t)
        t = re.sub(r'\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b', lambda m: EN_NUM[m.group(1)], t)
        out.append(t)
        out.append(re.sub(r'(\d), (?=\d)', r'\1', t))
    else:
        out += respell(lang, text)
        for w, d in NUM[lang].items():
            if text == w or text.startswith(w) and ('บาท' in text or 'đồng' in text):
                out += [d + text[len(w):], d + ' ' + text[len(w):].strip()]
                if d.endswith('.000'):
                    out.append(d[:-4] + ' nghìn đồng')
                break
    return list(dict.fromkeys(x.strip() for x in out))


def norm(lang, s):
    s = unicodedata.normalize('NFC', s).lower()
    if lang == 'en':
        s = s.replace('2nd', 'second').replace('t-shirt', 'tshirt').replace('o\'clock', 'oclock').replace('okay', 'ok')
        s = re.sub(r'[a-z]+', lambda m: EN_NUM.get(m.group(0), m.group(0)), s)
    return re.sub(r'[\s\W_]+', '', s, flags=re.U)


def f0(a, sr):
    """基频中位数: 男女声和音色有没有跑偏。"""
    a = resample_poly(a, 8000, sr)
    w, out = 400, []
    for i in range(0, len(a) - w * 2, 80):
        x = a[i:i + w * 2] - a[i:i + w * 2].mean()
        if np.sqrt((x ** 2).mean()) < .02:
            continue
        c = np.correlate(x, x, 'full')[len(x) - 1:]
        c = c / (c[0] + 1e-9)
        lo, hi = 8000 // 400, 8000 // 70
        k = lo + int(c[lo:hi].argmax())
        if c[k] > .5:
            out.append(8000 / k)
    return float(np.median(out)) if out else 0.0


def loud(a):
    """每 20 毫秒的响度 (dB)。"""
    k = int(.02 * SR)
    m = len(a) // k
    return 20 * np.log10(np.sqrt((a[:m * k].reshape(m, k) ** 2).mean(axis=1)) + 1e-6)


def even(a):
    """level() 看的是整句的平均, 带着呼吸声的短词会偏轻: 再按最响的那部分补到一样响。"""
    db = np.sort(loud(a))
    a = a * 10 ** (float(np.clip(-18.4 - db[-max(3, len(db) // 5):].mean(), -3, 12)) / 20)
    peak = float(np.abs(a).max())
    return a * (.95 / peak) if peak > .95 else a


def flaws(a, hz, ref, tiny):
    """听写查不出来、但耳朵听得出来的毛病: 音高和平时差太多 (像换了个人), 词尾拖着一段呼吸声。0 = 没有。"""
    db = loud(a)
    last = np.nonzero(db > db.max() - 12)[0][-1]
    breath = .02 * int((db[last + 1:] > db.max() - 30).sum())
    drift = abs(float(np.log2(hz / ref))) if hz > 0 else 0.0
    return .5 * max(0.0, drift - (.45 if tiny else .2)) + .6 * max(0.0, breath - .2)        # 单音节词的声调本来就有高有低, 放宽一点


def good(lang, c):
    """过关了吗。c: 一条录音的成绩 (听写相似度 sim, 平均概率 lp, 比别的句子 / 近音词高出多少 margin / tone)。"""
    if c.get('off'):
        return False
    if lang == 'en':
        return c['sim'] > .985 and c['margin'] > 0 and c['lp'] > -.45
    # 单音节词 (数字等) 的平均概率天生偏低: “2”“hai”“Hai.” 几种写法会互相分走。听写全对、又远远超过近音词的也算过关
    return c['margin'] > 2 and c['tone'] > .5 and c['lp'] > -1 or c['sim'] > .985 and c['margin'] > 4 and c['tone'] > 2 and c['lp'] > -1.6


class Judge:
    """Whisper: 听写 + 给定文字时打分。"""

    def __init__(self):
        from mlx_whisper.transcribe import ModelHolder
        self.m = ModelHolder.get_model(ASR, mx.float16)
        self.toks = {}

    def tok(self, lang):
        if lang not in self.toks:
            from mlx_whisper.tokenizer import get_tokenizer
            self.toks[lang] = get_tokenizer(self.m.is_multilingual, num_languages=self.m.num_languages, language=lang, task='transcribe')
        return self.toks[lang]

    def listen(self, a, sr):
        from mlx_whisper.audio import N_FRAMES, N_SAMPLES, log_mel_spectrogram, pad_or_trim
        x = resample_poly(a, 16000, sr).astype(np.float32)
        mel = log_mel_spectrogram(x, n_mels=self.m.dims.n_mels, padding=N_SAMPLES)
        f = self.m.embed_audio(pad_or_trim(mel, N_FRAMES, axis=-2).astype(mx.float16)[None])
        mx.eval(f)
        return f

    def write(self, feats, lang):
        from mlx_whisper.decoding import DecodingOptions, decode
        r = decode(self.m, feats, DecodingOptions(language=lang, without_timestamps=True, temperature=0.0, fp16=True))
        return (r[0] if isinstance(r, list) else r).text.strip()

    def langs(self, feats):
        _, p = self.m.detect_language(feats)
        return p[0] if isinstance(p, list) else p

    def score(self, feats, lang, texts, head_text=''):
        """每段文字的 (总对数概率, 平均对数概率)。head_text: 前面已经知道的话, 不计入平均。"""
        t = self.tok(lang)
        head = list(t.sot_sequence_including_notimestamps)
        known = len(t.encode(' ' + head_text)) if head_text else 0
        seqs = [head + t.encode(' ' + (head_text + ' ' + x if head_text else x) if lang != 'th' or head_text else x) + [t.eot] for x in texts]
        out = []
        for i in range(0, len(seqs), 16):
            part = seqs[i:i + 16]
            n = max(len(s) for s in part)
            ids = np.array([s + [t.eot] * (n - len(s)) for s in part])
            lg = self.m.logits(mx.array(ids[:, :-1]), mx.broadcast_to(feats, (len(part),) + feats.shape[1:]))
            lp = lg.astype(mx.float32) - mx.logsumexp(lg.astype(mx.float32), axis=-1, keepdims=True)
            got = np.array(mx.take_along_axis(lp, mx.array(ids[:, 1:])[..., None], axis=-1)[..., 0])
            for s, row in zip(part, got):
                v = row[len(head) - 1:len(s) - 1]
                out.append((float(v.sum()), float(v[known:].mean())))
        return out


def mixes(en, local):
    """把拼读逐词换回英语, 得到口音轻一点的两种写法。"""
    e, l = en.split(), local.split()
    return [' '.join(l[i] if i % 2 == k else e[i] for i in range(len(e))) for k in (0, 1)]


def main():
    from mlx_audio.tts import load_model
    jobs_file = sys.argv[1]
    jobs = json.load(open(jobs_file, encoding='utf8'))
    work = os.path.dirname(os.path.abspath(jobs_file))
    log_file = os.path.join(work, 'log.json')
    log = json.load(open(log_file, encoding='utf8')) if os.path.exists(log_file) else {}
    same = lambda it: (lambda l: l and l['key'] == it['key'] and os.path.exists(it['out']))(log.get(it['slug']))
    rated = lambda it: same(it) and 'cut' in log[it['slug']] and (it['lang'] == 'en' or log[it['slug']].get('rv') == RV)
    for it in jobs['items']:
        if rated(it):
            log[it['slug']]['ok'] = bool(good(it['lang'], log[it['slug']]))
    todo = [it for it in jobs['items'] if not (rated(it) and log[it['slug']]['ok'])]
    todo.sort(key=lambda it: it['voice'])
    print('  当地口音: 共 %d 条, 还要生成 %d 条' % (len(jobs['items']), len(todo)), flush=True)

    def save():
        json.dump(log, open(log_file + '.tmp', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        os.replace(log_file + '.tmp', log_file)

    save()
    if not todo:
        print('OK %d / %d' % (len(jobs['items']), len(jobs['items'])), flush=True)
        return
    mx.set_cache_limit(768 * 1024 * 1024)
    model, judge = load_model(TTS), Judge()
    uni = jobs.get('universe') or {}
    pitch, lead, t0 = {}, {}, time.time()

    def once(text, voice, seed):
        mx.random.seed(seed)
        a = np.concatenate([np.array(r.audio) for r in model.generate(text=text, ref_audio=os.path.join(HERE, 'voices', voice + '.flac'))])
        return resample_poly(a, SR, model.sample_rate).astype(np.float32)

    def carrier(voice, lang):
        """用同一个声音念一遍“这个词读作”, 接在短词前面给考官听。"""
        if voice not in lead:
            tries = [polish(once(CARRIER[lang], voice, 500 + s)) for s in range(5)]
            sc = [judge.score(judge.listen(a, SR), lang, [CARRIER[lang]])[0][1] for a in tries]
            lead[voice] = tries[int(np.argmax(sc))]
        return lead[voice]

    def usual(voice):
        """这个角色平时的音高: 已经录好的那些句子的中位数, 太少就看设定音色。"""
        l = [x['hz'] for x in log.values() if x['voice'] == voice and x['hz'] and len(x['text']) > 6]
        return float(np.median(l)) if len(l) >= 8 else pitch[voice]

    def near(lang, text):
        """最容易混的一批句子。"""
        rest = [x for x in uni.get(lang, []) if x != text]
        rest.sort(key=lambda x: -difflib.SequenceMatcher(None, text, x).ratio())
        short = [x for x in rest if len(x) <= 6] if len(text) <= 8 else []
        return list(dict.fromkeys(short[:14] + rest[:12]))

    def clean(a, lang, text, voice, mine):
        """去掉前后的杂音、缩短中间过长的停顿; 用识别模型确认没有把真的音节裁掉。"""
        whole = not re.search(r'[,.?!] ' if lang != 'th' else r' ', text)          # 中间没有标点: 不该有停顿
        opts = cuts(a, tail=.25 if lang == 'en' else .12, pause=.12 if whole else .3, longest=.2 if whole else .45)
        if len(opts) > 1:
            head = [] if lang == 'en' else [carrier(voice, lang), GAP]
            for o in opts:
                f = judge.listen(np.concatenate(head + [level(o['a'].copy())]), SR)
                o['p'] = max(x[0] for x in judge.score(f, lang, mine, CARRIER.get(lang, '')))
            big = lambda o: any(sec > .13 for _, sec in o['gone'])                 # 去掉了像一个音节那么长的段
            safe = [o for o in opts if not big(o)]
            top = max(o['p'] for o in safe)
            pick = min((o for o in safe if o['p'] >= top - .4), key=lambda o: len(o['a']))
            risky = max((o for o in opts if big(o)), key=lambda o: o['p'], default=None)
            return risky if risky and risky['p'] > top + .3 else pick              # 去掉以后反而更像原句, 才算杂音
        return opts[0]

    def grade(a, it, mine, others, tones, trim=True):
        """整句打分。trim=False: 已经裁过的, 不再裁。"""
        lang, voice, accent = it['lang'], it['voice'], it['lang'] == 'en'
        cut = clean(a, lang, it['text'], voice, mine) if trim else {'gone': [], 'saved': 0.0, 'a': a}
        gone, saved, a = cut['gone'], cut['saved'], even(level(cut['a']))
        if len(a) < SR * .18:
            return None
        hz, sec = f0(a, SR), len(a) / SR
        off = hz > 0 and not .68 < hz / pitch[voice] < 1.47          # 音色跑了
        if accent:
            feats = judge.listen(a, SR)
            sc = judge.score(feats, lang, mine + others)
        else:
            feats = judge.listen(np.concatenate([carrier(voice, lang), GAP, a]), SR)
            sc = judge.score(feats, lang, mine + others + tones, CARRIER[lang])
        m = max(sc[:len(mine)])
        margin = m[0] - max((x[0] for x in sc[len(mine):len(mine) + len(others)]), default=-99.0)
        tone = m[0] - max((x[0] for x in sc[len(mine) + len(others):]), default=m[0] - 99)
        heard = judge.write(feats, lang)
        if not accent:
            heard = re.split(r'ว่า|đọc là|là', heard, maxsplit=1)[-1].strip()
        sim = max(difflib.SequenceMatcher(None, norm(lang, s), norm(lang, heard)).ratio() for s in mine)
        if not accent and plain(heard) and all(plain(heard) != plain(s) for s in mine):
            if any(sound(lang, heard) == sound(lang, s) for s in mine):
                sim = max(sim, .99)
            else:                                                    # 自由听写成了别的词: 就拿那个词来正面比
                sim = min(sim, .97)
                easy = next((x for w, x in TH_BIAS.items() if w in it['text']), 0)
                tone = min(tone, m[0] + easy - judge.score(feats, lang, [re.sub(r'[\s.!?]+$', '', heard)], CARRIER[lang])[0][0])
        c = {'heard': heard, 'sim': round(sim, 2), 'lp': round(m[1], 3), 'margin': round(margin, 2), 'tone': round(min(tone, 99), 2), 'hz': round(hz), 'sec': round(sec, 2),
             'cut': [gone, saved], 'a': a}
        if off:
            c['off'] = True
        c['flaw'] = round(flaws(a, hz, usual(voice), len(it['text']) <= 6), 3)
        mess = .05 * len(gone) + .15 * saved + c['flaw']             # 修过的不如一次念好的
        if accent:
            c['en'] = round(float(judge.langs(feats)['en']), 2)
            strong = 1 - c['en']
            c['ok'] = ok = bool(good(lang, c))
            c['rank'] = [1 if ok else 0, round(min(strong, .6) - max(0, strong - .8) + .35 * m[1] - mess if ok else sim + .2 * m[1], 4)]
        else:
            c['rv'] = RV
            c['ok'] = ok = bool(good(lang, c))
            c['rank'] = [1 if ok else 0, round(m[1] + .3 * sim + .05 * min(margin, 8) + .08 * min(tone, 6) - mess, 4)]
        return c

    done = 0
    for it in todo:
        lang, text, voice = it['lang'], it['text'], it['voice']
        if voice not in pitch:
            r, sr = sf.read(os.path.join(HERE, 'voices', voice + '.flac'), dtype='float32')
            pitch[voice] = f0(r, sr)
        mine = surfaces(lang, text)
        others = [s for x in near(lang, text) for s in surfaces(lang, x)]
        accent = lang == 'en'
        tiny = False
        if accent:
            full = ACCENT[voice[:2]][text]
            a1, a2 = mixes(text, full)
            plan = [full, full, a1, a2, full, a1, a2, full, a1, a2, text, text]
            tones = []
        else:
            tiny = len(text) <= 6                         # 一两个音节的词最难念准, 多试几次
            plan = ([text] + respell(lang, text)[:1]) * 9 if respell(lang, text) else [text] * (18 if tiny else 12)
            tones = [x for x in rivals(lang, text) if x not in mine] + ([text + ' ' + text] if len(text) <= 14 else [])      # 也不能把一个词念成两遍
        old = log[it['slug']] if same(it) else None          # 上次没过关的: 换新的随机数接着试, 只有更好才替换
        if old and not rated(it):                            # 早先录好的: 补做裁剪 / 按新的比法重新打分
            raw = 'cut' not in old
            c = grade(sf.read(it['out'], dtype='float32')[0], it, mine, others, tones, trim=raw)
            if c:
                a = c.pop('a')
                if raw:
                    sf.write(it['out'], a, SR, subtype='PCM_16')
                else:
                    c['cut'] = old['cut']
                old.update(c)
                save()
                if old['ok'] and (not raw or old['lp'] > -.6 and old['flaw'] < .05):       # 还是很准, 不用重录
                    done += 1
                    continue
        start = (log.get(it['slug']) or {}).get('tries', 0)  # 接着上次的随机数往后试, 所以删掉某句的 wav 再跑一遍 = 重录这一句
        if old:
            print('  重录 %s「%s」(听成「%s」, 近音词差 %.1f)' % (voice, text, old['heard'], old['tone']), flush=True)
        best = None
        for k, say in enumerate(plan):
            c = grade(once(say, voice, 1000 + 37 * (start + k)), it, mine, others, tones)
            if not c:
                continue
            c.update(k=start + k, say=say)
            if best is None or c['rank'] > best['rank']:
                best = c
            neat = best['ok'] and not best['cut'][0] and best['cut'][1] < .15 and best['flaw'] < .04
            if k >= (5 if accent else 2) and neat and (accent or best['lp'] > -.25 and best['tone'] > 2) or k >= (13 if tiny else 7) and best['ok'] and best['flaw'] < .1:
                break
        tries = start + k + 1
        if best and (not old or best['rank'] > old['rank']):
            sf.write(it['out'], best.pop('a'), SR, subtype='PCM_16')
            log[it['slug']] = dict(best, voice=voice, lang=lang, text=text, key=it['key'], tries=tries)
        elif old:
            old['tries'] = tries
        else:
            print('FAIL %s: 没有声音' % it['slug'], flush=True)
            continue
        r = log[it['slug']]
        if not r['ok']:
            print('WEAK %s %s「%s」听成「%s」' % (it['slug'], voice, text, r['heard']), flush=True)
        done += 1
        save()
        if done % 20 == 0:
            print('  %d / %d  (%.0f 秒)' % (done, len(todo), time.time() - t0), flush=True)
    print('OK %d / %d  (%.0f 秒)' % (done, len(todo), time.time() - t0), flush=True)


if __name__ == '__main__':
    main()
