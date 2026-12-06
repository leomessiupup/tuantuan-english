#!/usr/bin/env python3
"""团团英语岛 — 用 Kokoro (本地运行的神经网络语音) 生成朗读。

由 tools/build.mjs 调用, 一般不用手动跑:
    .toolchain/tts-venv/bin/python tools/tts/kokoro_tts.py jobs.json

jobs.json: { "voice": "af_heart", "zhVoice": "zf_001", "items": [ { "slug", "text", "kind", "out" } ] }
    kind = word (单词/词组) | sent (句子) | letter (字母) | zh (中文提示)
每条写出一个 24kHz 单声道 wav (去掉首尾静音, 音量统一), 并在 jobs.json 旁边写一份 .log.json (音标, 时长)。
"""
import json
import os
import re
import sys
import warnings

warnings.filterwarnings('ignore')

import numpy as np
import soundfile as sf
from kokoro import KModel, KPipeline

SR = 24000
EN_REPO = 'hexgrad/Kokoro-82M'
ZH_REPO = 'hexgrad/Kokoro-82M-v1.1-zh'
SPEED = {'word': 0.85, 'sent': 0.85, 'letter': 0.85}   # 比正常语速稍慢, 方便孩子跟读

# ---------- 读音修正 (Kokoro 的音标写法: A=eɪ I=aɪ O=oʊ W=aʊ Y=ɔɪ) ----------
# 课本里的中文人名、地名, 以及词典读错的词
SAY = {
    'Zhang': 'ʤˈɑŋ', 'Wang': 'wˈɑŋ', 'Liu': 'ljˈO', 'Jie': 'ʤjˈɛ', 'Peng': 'pˈʌŋ', 'Feng': 'fˈʌŋ', 'Heng': 'hˈʌŋ',
    'Xiao': 'ʃjˈW', 'Xun': 'ʃˈun', 'Yifan': 'ˈifˈɑn', 'Letian': 'lˈʌtjˈɛn', 'Wenjing': 'wˈʌnʤˈɪŋ', 'Tingting': 'tˈɪŋtˈɪŋ',
    'Binbin': 'bˈɪnbˈɪn', 'Wukong': 'wˈukˈɔŋ', 'Dongzhi': 'dˈɔŋʤˈɜɹ', 'Qingming': 'ʧˈɪŋmˈɪŋ', 'Qufu': 'ʧˈufˈu',
    'Molihua': 'mˈOlihwˌɑ', 'Nanyue': 'nˈɑnjwˈɛ', 'Renmin': 'ɹˈɛnmˈɪn', 'Sanya': 'sˈɑnjˈɑ', 'Taishan': 'tˈIʃˈɑn',
    'Turpan': 'tˌʊɹpˈɑn', "Xi'an": 'ʃˈiˈɑn', 'Zhangjiajie': 'ʤˈɑŋʤjˌɑʤjˈɛ', 'Dalian': 'dˈɑljˈɛn', 'Zhuhai': 'ʤˈuhˈI',
    'Jinggangshan': 'ʤˈɪŋɡˌɑŋʃˈɑn', 'Changsha': 'ʧˈɑŋʃˈɑ', 'Chi': 'ʧˈi', 'taijiquan': 'tˌIʤiʧwˈɑn', 'pipa': 'pˈipˈɑ',
    'jiaozi': 'ʤjˈWdzə', 'Bethune': 'bəθjˈun', 'Lucas': 'lˈukəs', 'Ms': 'mˈɪz', 'Shh': 'ʃʃ', 'shh': 'ʃʃ',
    'mooncake': 'mˈunkˌAk', 'mooncakes': 'mˈunkˌAks', 'poorer': 'pˈʊɹəɹ',
}
# 单独念 (单词卡) 时要用的读法: 多音词按课本里的词性, 虚词用重读式
SAY_ALONE = {
    'a': 'ˈA', 'an': 'ˈæn', 'the': 'ðˈʌ', 'than': 'ðˈæn', 'live': 'lˈɪv', 'use': 'jˈuz', 'close': 'klˈOz', 'read books': 'ɹˈid bˈʊks',
}
# 整句里个别读错的地方
SAY_IN = {
    'I often read a storybook or watch cartoons.': {'read': 'ɹˈid'},
}
LETTERS = {
    'A': 'ˈA', 'B': 'bˈi', 'C': 'sˈi', 'D': 'dˈi', 'E': 'ˈi', 'F': 'ˈɛf', 'G': 'ʤˈi', 'H': 'ˈAʧ', 'I': 'ˈI', 'J': 'ʤˈA',
    'K': 'kˈA', 'L': 'ˈɛl', 'M': 'ˈɛm', 'N': 'ˈɛn', 'O': 'ˈO', 'P': 'pˈi', 'Q': 'kjˈu', 'R': 'ˈɑɹ', 'S': 'ˈɛs', 'T': 'tˈi',
    'U': 'jˈu', 'V': 'vˈi', 'W': 'dˈʌbᵊlju', 'X': 'ˈɛks', 'Y': 'wˈI', 'Z': 'zˈi',
}
VOWELS = 'AIOWYaæɑɒɔəɛɜɪʊʌᵻiuɐeo'
WEAK_OK = {'to', 'the', 'a', 'an', 'of', 'at', 'for', 'in', 'on', 'and', 'or', 'be', 'is', 'are', 'am', 'from', 'with', 'as', 'by'}


def mark(text, table):
    """把表里的词换成 Kokoro 的行内音标写法 [词](/音标/)。"""
    for w in sorted(table, key=len, reverse=True):
        pat = r"(?<![\w\[/])" + re.escape(w) + r"(?:'s|s')?(?![\w\]])"
        def rep(m, w=w):
            tail = m.group(0)[len(w):]
            ph = table[w] + ('z' if tail else '')
            return '[%s](/%s/)' % (m.group(0), ph)
        text = re.sub(pat, rep, text)
    return text


def stress(ph):
    """没有重音的词补上主重音。"""
    if 'ˈ' in ph:
        return ph
    if 'ˌ' in ph:
        return ph.replace('ˌ', 'ˈ', 1)
    for i, c in enumerate(ph):
        if c in VOWELS:
            return ph[:i] + 'ˈ' + ph[i:]
    return ph


def en_phonemes(g2p, item):
    text, kind = item['text'], item['kind']
    if kind == 'letter':
        return LETTERS[text.upper()]
    if kind == 'word' and text in SAY_ALONE:
        return SAY_ALONE[text]
    marked = mark(text, SAY)
    if text in SAY_IN:
        marked = mark(marked, SAY_IN[text])
    ps, toks = g2p(marked)
    if kind != 'word':
        return ps
    # 单词卡: 每个词都要念清楚, 词组末尾以外的虚词可以轻读
    words = [t for t in (toks or []) if t.phonemes]
    out = ''
    for i, t in enumerate(words):
        ph = t.phonemes
        if any(c.isalpha() for c in t.text) and (len(words) == 1 or t.text.lower() not in WEAK_OK):
            ph = stress(ph)
        out += ph + (t.whitespace or '')
    return out.strip() or ps


def polish(a, lead=0.02, tail=0.12, target=0.09):
    """去掉首尾静音, 留一点余量; 把响度拉到一致。"""
    a = np.asarray(a, dtype=np.float32)
    if not len(a):
        return a
    win = 240
    n = len(a) // win
    if n >= 4:
        env = np.sqrt((a[:n * win].reshape(n, win) ** 2).mean(axis=1))
        thr = max(env.max() * 0.03, 1e-4)
        loud = np.nonzero(env > thr)[0]
        if len(loud):
            s = max(0, loud[0] * win - int(lead * SR))
            e = min(len(a), (loud[-1] + 1) * win + int(tail * SR))
            a = a[s:e]
    voiced = a[np.abs(a) > 0.01]
    rms = float(np.sqrt((voiced ** 2).mean())) if len(voiced) else 0.0
    if rms > 0:
        a = a * (target / rms)
    peak = float(np.abs(a).max())
    if peak > 0.95:
        a = a * (0.95 / peak)
    k = min(len(a) // 2, int(0.008 * SR))
    if k:
        a[:k] *= np.linspace(0, 1, k, dtype=np.float32)
        a[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
    return a


def frames(a, win=240):
    """每 10 毫秒一格: 响度, 过零率 (过零率高 = 气声/擦音, 低 = 嗓音)。"""
    n = len(a) // win
    x = a[:n * win].reshape(n, win)
    return np.sqrt((x ** 2).mean(axis=1)), (np.diff(np.sign(x), axis=1) != 0).mean(axis=1)


def quiet_runs(env, thr, least):
    """响度低于 thr、至少连续 least 格的静音段 → [(开始格, 结束格)]。"""
    runs, start = [], None
    for i, q in enumerate(list(env < thr) + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if i - start >= least:
                runs.append((start, i))
            start = None
    return runs


SOFT_END = set(VOWELS + 'mnŋlɹwjᵊ')            # 元音和响音结尾: 后面不该有擦音
LEADS = ['lˈɪsᵊn. ', 'nˈO. ', 'X. ']             # 引导词, 依次试 (X = 把正文自己再念一遍)


def speak(model, pack, ps, speed):
    """Kokoro 每段话的开头会多出一小段杂音, 念单个词时特别明显。
    办法: 前面垫一个引导词, 让杂音落在引导词上, 再从两者之间的停顿处切开, 只留后面。
    另外, 以元音/响音结尾的词后面常带一口气声, 听起来像多了个 s, 也去掉。"""
    import torch
    ps = ''.join(c for c in ps if c in model.vocab).strip()
    if ps[-1] not in '.?!':
        ps += '.'
    a, note = None, 'once'
    for n, lead in enumerate(LEADS):
        whole = lead.replace('X', ps[:-1]) + ps
        if len(whole) > 500:
            continue
        with torch.no_grad():
            o = model(whole, pack[len(whole) - 1], speed, return_output=True)
        x = to_np(o.audio).astype(np.float32)
        pd = to_np(o.pred_dur).astype(np.float64)
        t0 = int(pd[:1 + len(whole) - len(ps)].sum() * len(x) / pd.sum() / 240)   # 正文按预测该从第几格开始 (实际会早一点)
        env, _ = frames(x)
        thr = max(float(env.max()) * 0.02, 1e-4)
        loud = np.nonzero(env > thr)[0]
        first = int(loud[0]) if len(loud) else 0
        cut = None
        runs = [r for r in quiet_runs(env, thr, 6) if first < r[0] < t0 + 5 and (n < 2 or r[1] > t0 - 40)]
        if runs:                                            # 一般情况: 引导词后面有一段明显的停顿
            r = max(runs, key=lambda r: r[1] - r[0])
            cut = max(r[0] * 240, r[1] * 240 - int(0.03 * SR))
        elif n == 0:
            # 有时模型几乎不停顿。"listen" 中间有一段 s 的擦音, 以它为记号: s 之后第一处安静的地方就是分界
            _, zc = frames(x)
            hiss = [i for i in range(first, min(t0, len(env))) if zc[i] > 0.25 and env[i] > thr * 2.5]
            groups = [g for g in np.split(np.array(hiss), np.nonzero(np.diff(hiss) > 2)[0] + 1) if len(g) >= 4] if hiss else []
            if groups:
                after = int(groups[0][-1]) + 5
                short = [r for r in quiet_runs(env, thr, 2) if after <= r[0] < t0]
                if short:
                    cut = short[0][1] * 240 - 120
                elif t0 - after >= 3:
                    k = np.convolve(env, np.ones(3) / 3, mode='same')[after:t0]
                    i = int(k.argmin())
                    if k[i] < float(env.max()) * 0.12:
                        cut = (after + i) * 240 + 120
        if cut is not None:
            a = x[cut:]
            note = ['', 'lead1', 'lead2'][n] if runs else 'tight'
            break
    if a is None:                                           # 都切不开 (或句子太长): 老老实实只念一遍
        with torch.no_grad():
            o = model(ps, pack[len(ps) - 1], speed, return_output=True)
        a = to_np(o.audio).astype(np.float32)
    last = [c for c in ps if c not in '.?!,; ˈˌː'][-1:]
    if last and last[0] in SOFT_END:
        env, zc = frames(a)
        top = float(env.max())
        strong = np.nonzero((env > top * 0.12) & (zc < 0.2))[0]
        if len(strong):
            i = int(strong[-1]) + 1
            while i < len(env) and env[i] > top * 0.01 and zc[i] <= 0.25:
                i += 1
            if i < len(env) and env[i] > top * 0.01:        # 后面跟着气声
                cut = i * 240
                k = min(cut, int(0.03 * SR))
                a = a[:cut].copy()
                a[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
    return polish(a), note


def to_np(audio):
    return audio.detach().cpu().numpy() if hasattr(audio, 'detach') else np.asarray(audio)


def main():
    jobs_file = sys.argv[1]
    jobs = json.load(open(jobs_file, encoding='utf8'))
    voice = jobs.get('voice') or 'af_heart'
    zh_voice = jobs.get('zhVoice') or 'zf_001'
    items = jobs['items']
    log = {}
    en = [it for it in items if it['kind'] != 'zh']
    zh = [it for it in items if it['kind'] == 'zh']
    done = 0

    if en:
        pipe = KPipeline(lang_code='b' if voice[0] == 'b' else 'a', repo_id=EN_REPO)
        pack = pipe.load_voice(voice)
        for it in en:
            ps = en_phonemes(pipe.g2p, it)
            a, note = speak(pipe.model, pack, ps, SPEED[it['kind']])
            if len(a) < SR * 0.12:
                print('FAIL %s: 没有声音 (%s)' % (it['slug'], ps), flush=True)
                continue
            sf.write(it['out'], a, SR, subtype='PCM_16')
            log[it['slug']] = {'text': it['text'], 'ph': ps, 'sec': round(len(a) / SR, 2), 'note': note}
            done += 1
            if done % 100 == 0:
                print('  %d / %d' % (done, len(items)), flush=True)

    if zh:
        model = KModel(repo_id=ZH_REPO).eval()
        en_pipe = KPipeline(lang_code='a', repo_id=ZH_REPO, model=False)
        pipe = KPipeline(lang_code='z', repo_id=ZH_REPO, model=model, en_callable=lambda t: next(en_pipe(t)).phonemes)
        for it in zh:
            parts = [to_np(r.audio) for r in pipe(it['text'], voice=zh_voice, speed=1.0) if r.audio is not None]
            a = polish(np.concatenate(parts), tail=0.15) if parts else np.zeros(0, dtype=np.float32)
            if len(a) < SR * 0.2:
                print('FAIL %s: 没有声音' % it['slug'], flush=True)
                continue
            sf.write(it['out'], a, SR, subtype='PCM_16')
            log[it['slug']] = {'text': it['text'], 'ph': '', 'sec': round(len(a) / SR, 2)}
            done += 1

    json.dump(log, open(re.sub(r'\.json$', '', jobs_file) + '.log.json', 'w', encoding='utf8'), ensure_ascii=False)
    print('OK %d / %d' % (done, len(items)), flush=True)


if __name__ == '__main__':
    main()
