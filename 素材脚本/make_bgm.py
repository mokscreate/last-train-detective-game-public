"""合成两段可无缝循环的背景音（纯 numpy，不依赖外部服务）。

calm.wav  舒缓平淡：慢速和弦铺底 + 零星电钢琴 + 很轻的空气声，64 秒一循环
tense.wav 紧张有氛围：低音持续音 + 心跳般的低鼓 + 时钟滴答 + 不协和高音 + 噪声起伏，48 秒一循环

用法：python 素材脚本/make_bgm.py
"""
import wave
from pathlib import Path

import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parent.parent / '游戏' / 'assets' / 'bgm'
rng = np.random.default_rng(1122)


def hz(note):
    """'A3' 这类音名 → 频率。"""
    names = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'Gb': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
    name, octave = note[:-1], int(note[-1])
    return 440 * 2 ** ((names[name] + 12 * (octave + 1) - 69) / 12)


def place(buf, sig, start):
    """把 sig 放进循环缓冲，超出末尾的部分绕回开头，保证无缝。"""
    n = len(buf)
    idx = (np.arange(len(sig)) + start) % n
    np.add.at(buf, idx, sig)


def spectral(sig, lo=None, hi=None):
    """FFT 滤波（循环卷积，天然无缝）。"""
    f = np.fft.rfft(sig)
    freq = np.fft.rfftfreq(len(sig), 1 / SR)
    gain = np.ones_like(freq)
    if hi:
        gain *= 1 / np.sqrt(1 + (freq / hi) ** 4)
    if lo:
        gain *= 1 / np.sqrt(1 + (lo / np.maximum(freq, 1e-3)) ** 4)
    return np.fft.irfft(f * gain, len(sig))


def pad_voice(freq, dur, bright=1.0):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for detune in (-0.12, 0.0, 0.13):
        f = freq * 2 ** (detune / 12)
        for h in range(1, 7):
            out += np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6.28)) / h ** (2.2 - 0.6 * bright)
    attack, release = min(2.5, dur / 3), min(3.0, dur / 3)
    env = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / release)
    return out * np.clip(env, 0, 1) ** 1.5


def epiano(freq, dur=4.0):
    t = np.arange(int(dur * SR)) / SR
    tone = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t * 3) \
        + 0.12 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t * 6)
    env = np.exp(-t * 1.1) * np.minimum(1, t / 0.006)
    return tone * env * (1 + 0.15 * np.sin(2 * np.pi * 4.5 * t))


def calm():
    bar = 8.0
    chords = [['A2', 'E3', 'G3', 'B3', 'C4'], ['F2', 'C3', 'E3', 'A3'], ['C3', 'G3', 'B3', 'E4'], ['G2', 'D3', 'E3', 'A3'],
              ['A2', 'E3', 'G3', 'C4'], ['F2', 'A3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'F4'], ['E2', 'B2', 'D3', 'G3', 'B3']]
    n = int(bar * len(chords) * SR)
    buf = np.zeros(n)
    for i, chord in enumerate(chords):
        start = int((i * bar - 1.5) * SR) % n
        for note in chord:
            place(buf, 0.05 * pad_voice(hz(note), bar + 3.0, 0.6), start)
        # 每小节两三个电钢琴音，取和弦里的高音
        tops = [hz(x) * 2 for x in chord[1:]]
        for j, beat in enumerate(sorted(rng.choice([0, 1.5, 3, 4, 5.5, 6.5], size=rng.integers(2, 4), replace=False))):
            place(buf, 0.09 * epiano(tops[rng.integers(len(tops))]), int((i * bar + beat) * SR))
    air = spectral(rng.normal(size=n), lo=150, hi=900)
    buf += 0.012 * air / np.std(air)
    return buf


def tense():
    n = int(48 * SR)
    t = np.arange(n) / SR
    buf = np.zeros(n)
    # 低音持续：D2 + A2，轻微失谐产生拍频；频率取整到循环长度，首尾相位一致
    def loop_freq(f):
        return round(f * 48) / 48
    for f, a in ((hz('D2'), 0.12), (hz('D2') * 1.004, 0.1), (hz('A2'), 0.06), (hz('D1'), 0.1)):
        f = loop_freq(f)
        tone = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * np.sin(2 * np.pi * 3 * f * t)
        buf += a * tone
    buf *= 0.8 + 0.2 * np.sin(2 * np.pi * t / 12)
    # 心跳低鼓：72 拍/分钟，两下一组
    beat = 60 / 72
    k = np.arange(int(0.5 * SR)) / SR
    thump = np.sin(2 * np.pi * (48 + 40 * np.exp(-k * 30)) * k) * np.exp(-k * 9)
    for i in range(int(48 / (beat * 2))):
        at = i * beat * 2
        place(buf, 0.35 * thump, int(at * SR))
        place(buf, 0.22 * thump, int((at + 0.28) * SR))
    # 时钟滴答
    click = spectral(np.concatenate([rng.normal(size=200) * np.exp(-np.arange(200) / 30), np.zeros(n - 200)]), lo=2500)
    for i in range(48):
        place(buf, 0.5 * (1 if i % 2 else 0.7) * np.roll(click, 0)[:400], int(i * SR))
    # 不协和高音：D5 与 Eb5 交替淡入淡出
    for start, note in ((4, 'D5'), (16, 'Eb5'), (28, 'D5'), (36, 'Ab4')):
        v = pad_voice(hz(note), 10, 0.3)
        v *= 1 + 0.4 * np.sin(2 * np.pi * 6 * np.arange(len(v)) / SR)
        place(buf, 0.03 * v, int(start * SR))
    # 噪声起伏：每 12 秒一次像远处列车经过的风声
    noise = spectral(rng.normal(size=n), lo=80, hi=600)
    noise /= np.std(noise)
    swell = np.sin(np.pi * ((t % 12) / 12)) ** 4
    buf += 0.06 * noise * swell
    return buf


def save(name, sig):
    sig = sig / np.max(np.abs(sig)) * 0.8
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / name), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((sig * 32767).astype('<i2').tobytes())
    print(name, round(len(sig) / SR, 1), '秒')


save('calm.wav', calm())
save('tense.wav', tense())
