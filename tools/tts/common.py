"""两个朗读脚本共用的收尾处理: 去掉首尾静音, 统一响度。"""
import numpy as np

SR = 24000


def level(a, target=0.09):
    """把响度拉到一致, 首尾淡入淡出。"""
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
    return level(a, target)


def cuts(a, tail=.12, pause=.12, longest=.2):
    """VoxCPM 合成短句时, 前后有时会多出一声杂音或者一段呼吸声, 中间有时停得太久。

    按静音把录音切成几段, 返回几种裁法, 每种是一个 dict:
        gone  去掉了哪几段 [(在头/尾, 秒数)]     saved 中间缩短了几秒     a 声音
    光看波形分不清“杂音”和“一个真的音节”, 所以由语音识别来挑 (见 vox_tts.py 的 clean)。
    tail 紧凑的裁法收尾留多长 (秒);  停顿超过 longest 就缩成 pause。
    """
    a = np.asarray(a, dtype=np.float32)
    hop = SR // 100
    n = len(a) // hop
    if n < 12:
        return [{'gone': [], 'saved': 0.0, 'a': a}]
    env = np.sqrt((a[:n * hop].reshape(n, hop) ** 2).mean(axis=1))
    env = np.convolve(env, np.ones(3) / 3, 'same')
    db = 20 * np.log10(env / env.max() + 1e-7)
    seg, i = [], 0
    while i < n:                                            # 有声音的段: 中间安静不到 0.2 秒的算一段
        if db[i] > -30:
            j = i
            while j < n and db[j] > -30:
                j += 1
            if seg and i - seg[-1][1] < 20:
                seg[-1][1] = j
            else:
                seg.append([i, j])
            i = j
        else:
            i += 1
    small = [e - s <= 28 or db[s:e].max() < -18 for s, e in seg]

    def build(part, tight):
        (s, x), (y, e) = part[0], part[-1]
        if tight:                                           # 从够响的地方往外走, 走到安静为止; 前后的呼吸声和轻微的咔哒声就留在外面了
            k = next((i for i in range(s, x) if db[i] > -18), s)
            s2 = k
            while s2 > s and k - s2 < 20 and db[s2 - 1] > -36:
                s2 -= 1
            k = next((i for i in range(e - 1, y - 1, -1) if db[i] > -18), e - 1) + 1
            e2 = k
            while e2 < e and e2 - k < tail * 100 and db[e2] > -36:
                e2 += 1
            s, e = s2, e2
        s, e = max(0, s - (3 if tight else 5)), min(n, e + (6 if tight else 12))
        out, at, saved = [], s, 0.0
        for (_, x), (y, _) in zip(part, part[1:]):           # 中间停得太久的缩短
            gap = y - x
            if gap > longest * 100:
                k = int(pause * 50)
                out.append(a[at * hop:(x + k) * hop].copy())
                at = y - k
                saved += gap / 100 - 2 * k / 100
        out.append(a[at * hop:min(len(a), e * hop + hop)].copy())
        f = int(.006 * SR)
        for u, v in zip(out, out[1:]):
            u[-f:] *= np.linspace(1, 0, f, dtype=np.float32)
            v[:f] *= np.linspace(0, 1, f, dtype=np.float32)
        k = min(len(out[-1]) // 3, int(.03 * SR))
        out[-1][-k:] *= np.linspace(1, 0, k, dtype=np.float32)
        pad = np.zeros(int(.02 * SR), np.float32)
        return round(saved, 2), np.concatenate([pad, *out, pad])

    res = []
    for i in range(3):
        for j in range(3):
            if i + j < len(seg) and all(small[:i]) and all(small[len(seg) - j:]):
                gone = [('头', round((e - s) / 100, 2)) for s, e in seg[:i]] + [('尾', round((e - s) / 100, 2)) for s, e in seg[len(seg) - j:]]
                for tight in (False, True):
                    saved, x = build(seg[i:len(seg) - j], tight)
                    if not tight or len(res[-1]['a']) - len(x) > .03 * SR:
                        res.append({'gone': gone, 'saved': saved, 'a': x})
    return res
