#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Compose and master 11 authentic Chaoshan Xian-Shi (潮州弦诗乐) BGM tracks for 《夜巡 · Yexun》.

Design & Aesthetic Rules (aligned with Notion YX-22):
- Instruments: Chaoshan Yehu (椰胡), Erxian (二弦), Yangqin (扬琴 dual-course waveguide),
  and sparse ritual Muyu (木鱼) / distant bronze Qing (铜磬).
- Modes:
  * Qing-San-Liu (轻三六): clear, wistful pentatonic/hexatonic (Title, Ch1, Ch8/Orthodox Dawn)
  * Zhong-San-Liu (重三六): solemn ancestral mode with heavy 4 & lowered 7 (Ch2, Ch3, Ch5, Ch6, Interludes)
  * Huo-Wu (活五调): weeping microtonal heavy-6 (+34c) with delayed vibrato & sighing glide (Ch4, Ch7, Dispel Ending)
- Zero jump-scares, no vocals, no modern drums, generous nocturnal silence (留白),
  seamless 3.0s cosine loop crossfade, mastered via ffmpeg loudnorm (-17 LUFS, TP <= -1.2 dBTP).
"""

from __future__ import annotations

import math
import os
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple

import imageio_ffmpeg
import numpy as np
from scipy import signal

SR = 44100


def cents_to_ratio(cents: float) -> float:
    return 2.0 ** (cents / 1200.0)


def midi_to_hz(midi_float: float) -> float:
    return 440.0 * (2.0 ** ((midi_float - 69.0) / 12.0))


# Pitch helpers in F / G / D / C modal centers (MIDI numbers, with microtonal offsets in cents)
# Using warm nocturnal register around D3..A5 (MIDI 50..81) so nothing ever sounds shrill.
def deg_to_hz(root_midi: float, semitones: float, cents: float = 0.0) -> float:
    return midi_to_hz(root_midi + semitones) * cents_to_ratio(cents)


# Chaoshan modal scale degree maps (0..9 degrees across ~2 octaves):
# Qing-San-Liu (轻三六): 1, 2, 3, 5, 6 | 1', 2', 3', 5', 6'
SCALE_QING = [
    (0, 0),
    (2, 0),
    (4, -4),
    (7, 2),
    (9, 0),
    (12, 0),
    (14, 0),
    (16, -4),
    (19, 2),
    (21, 0),
]

# Zhong-San-Liu (重三六): 1, 2, 4(+14c), 5, b7(-12c) | 1', 2', 4'(+14c), 5', b7'(-12c)
SCALE_ZHONG = [
    (0, 0),
    (2, 0),
    (5, 14),
    (7, 2),
    (10, -12),
    (12, 0),
    (14, 0),
    (17, 14),
    (19, 2),
    (22, -12),
]

# Huo-Wu (活五调): 5,, 6,(+34c), 1, 2, 4(+18c), 5, 6(+34c), 1', 2', 4'(+18c)
# Centered so degree 2 is tonic 1, degree 1 is weeping heavy-6, degree 0 is low-5!
SCALE_HUOWU = [
    (-5, 2),
    (-3, 34),
    (0, 0),
    (2, 0),
    (5, 18),
    (7, 2),
    (9, 34),
    (12, 0),
    (14, 0),
    (17, 18),
]


def render_yangqin_note(
    freq: float,
    dur: float,
    vel: float = 0.7,
    rng: np.random.Generator | None = None,
) -> np.ndarray:
    """
    Dual-course Karplus-Strong hammered dulcimer (潮州扬琴) with felt-bamboo mallet excitation.
    """
    if rng is None:
        rng = np.random.default_rng(42)
    n_samples = int(SR * dur)
    out = np.zeros(n_samples, dtype=np.float64)

    # Dual unison strings slightly detuned (+/- 1.6 cents) + faint octave sympathetic string
    courses = [
        (freq * cents_to_ratio(-1.6), 0.52),
        (freq * cents_to_ratio(1.6), 0.48),
        (freq * 2.0, 0.09),
    ]

    for c_freq, weight in courses:
        c_freq = max(65.0, min(2600.0, c_freq))
        delay = max(8, int(round(SR / c_freq)))
        # Felt-bamboo mallet strike burst (smooth 9ms hammer pulse + warm filtered noise)
        burst_len = min(n_samples, max(delay * 2, int(0.014 * SR)))
        t_b = np.arange(burst_len) / SR
        hammer_env = np.sin(np.pi * np.clip(t_b / 0.009, 0, 1)) ** 1.4
        noise = rng.standard_normal(burst_len) * 0.35
        b_lp, a_lp = signal.butter(2, min(0.45, (c_freq * 3.8) / (SR * 0.5)), btype="low")
        exc = signal.lfilter(b_lp, a_lp, noise) * hammer_env
        exc += 0.55 * np.sin(2 * np.pi * c_freq * t_b) * hammer_env

        buf = np.zeros(n_samples, dtype=np.float64)
        buf[:burst_len] = exc

        # Waveguide loop with gentle frequency-dependent damping so notes ring 2.2-3.5s warmly
        decay_per_cycle = 0.9965 - min(0.0045, (c_freq / 4000.0) * 0.0035)
        damp = 0.32  # warm wood-bridge lowpass averaging
        prev = 0.0
        for i in range(delay, n_samples):
            delayed = buf[i - delay]
            filtered = (1.0 - damp) * delayed + damp * prev
            prev = delayed
            buf[i] += filtered * decay_per_cycle

        out += buf * weight

    # Soft soundboard body resonance around 280 Hz & 640 Hz + gentle fadeout envelope
    sos_body = signal.butter(2, [140 / (SR * 0.5), 3400 / (SR * 0.5)], btype="bandpass", output="sos")
    out = signal.sosfilt(sos_body, out)

    t = np.arange(n_samples) / SR
    attack = np.clip(t / 0.006, 0.0, 1.0)
    tail_fade = np.clip((dur - t) / 0.18, 0.0, 1.0)
    env = attack * np.exp(-t / max(1.3, dur * 0.62)) * tail_fade
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak) * env * vel * 0.34


def render_bowed_note(
    freq: float,
    dur: float,
    instrument: str = "yehu",
    vel: float = 0.65,
    huowu_lament: bool = False,
    slide_from_hz: float | None = None,
    sigh_end: bool = False,
    rng: np.random.Generator | None = None,
) -> np.ndarray:
    """
    Expressive Chaoshan Yehu (椰胡 coconut-shell fiddle) or Erxian (二弦 silk fiddle)
    with gradual bow pressure swell, portamento slide, delayed vibrato (活五揉弦), and body formants.
    """
    if rng is None:
        rng = np.random.default_rng(99)
    n_samples = int(SR * dur)
    t = np.arange(n_samples) / SR

    # Pitch contour: optional portamento entry + delayed expressive vibrato + optional downward sigh
    f_curve = np.full(n_samples, freq, dtype=np.float64)
    if slide_from_hz is not None and dur > 0.25:
        slide_t = min(0.16, dur * 0.22)
        alpha = np.clip(t / slide_t, 0.0, 1.0)
        smooth = 0.5 - 0.5 * np.cos(np.pi * alpha)
        f_curve = slide_from_hz + (freq - slide_from_hz) * smooth

    # Delayed vibrato: enters gently after 0.22s
    vib_onset = np.clip((t - 0.22) / 0.35, 0.0, 1.0)
    if huowu_lament:
        # Classic Chaoshan Huo-Wu wide crying finger-press vibrato (揉弦)
        vib_rate = 4.75
        vib_cents = 26.0 * vib_onset * (0.65 + 0.35 * np.sin(2 * np.pi * 0.6 * t))
    else:
        vib_rate = 5.15
        vib_cents = 10.5 * vib_onset
    f_curve = f_curve * (2.0 ** ((vib_cents * np.sin(2 * np.pi * vib_rate * t)) / 1200.0))

    if sigh_end and dur > 0.6:
        sigh_start = dur * 0.72
        s_alpha = np.clip((t - sigh_start) / (dur - sigh_start), 0.0, 1.0)
        f_curve = f_curve * (2.0 ** ((-42.0 * (s_alpha ** 1.6)) / 1200.0))

    phase = 2.0 * np.pi * np.cumsum(f_curve) / SR

    # Bowed silk string harmonic synthesis (softened Helmholtz sawtooth + bow rosin breath)
    n_harm = 11 if instrument == "yehu" else 14
    raw = np.zeros(n_samples, dtype=np.float64)
    for k in range(1, n_harm + 1):
        if freq * k > SR * 0.42:
            break
        # Yehu emphasizes warm odd/low harmonics; Erxian has clearer 2nd-5th singing harmonics
        if instrument == "yehu":
            amp = (1.0 / (k ** 1.28)) * (1.15 if k in (1, 3) else 0.78)
        else:
            amp = (1.0 / (k ** 1.15)) * (1.22 if k in (2, 3, 4) else 0.85)
        raw += amp * np.sin(k * phase + (k * 0.37))

    # Subtle rosin bow friction noise modulated by bow envelope
    rosin = rng.standard_normal(n_samples)
    sos_rosin = signal.butter(2, [900 / (SR * 0.5), 2900 / (SR * 0.5)], btype="bandpass", output="sos")
    rosin = signal.sosfilt(sos_rosin, rosin) * 0.032

    sig = raw + rosin

    # Acoustic body formant bank (coconut shell vs hardwood cylinder)
    if instrument == "yehu":
        formants = [(375.0, 3.2, 1.0), (830.0, 4.0, 0.68), (1680.0, 4.5, 0.28)]
        lp_cut = 2750.0
    else:
        formants = [(560.0, 3.4, 0.82), (1290.0, 4.2, 0.95), (2420.0, 5.0, 0.36)]
        lp_cut = 3550.0

    bodied = np.zeros(n_samples, dtype=np.float64)
    for f0, q, gain in formants:
        bw = max(55.0, f0 / q)
        lo = max(60.0, f0 - bw * 0.5) / (SR * 0.5)
        hi = min(0.46, (f0 + bw * 0.5) / (SR * 0.5))
        sos = signal.butter(2, [lo, hi], btype="bandpass", output="sos")
        bodied += signal.sosfilt(sos, sig) * gain

    sos_lp = signal.butter(2, lp_cut / (SR * 0.5), btype="lowpass", output="sos")
    bodied = signal.sosfilt(sos_lp, bodied + sig * 0.18)

    # Expressive breathing bow envelope (NEVER abrupt: 140-260ms silk fade-in, gentle swell, long release)
    atk_t = min(0.24, dur * 0.28)
    rel_t = min(0.42, dur * 0.34)
    atk = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / atk_t, 0.0, 1.0))
    rel = 0.5 - 0.5 * np.cos(np.pi * np.clip((dur - t) / rel_t, 0.0, 1.0))
    swell = 0.78 + 0.22 * np.sin(np.pi * np.clip(t / dur, 0.0, 1.0))
    env = atk * rel * swell

    peak = np.max(np.abs(bodied)) + 1e-9
    return (bodied / peak) * env * vel * 0.27


def render_muyu_or_qing(kind: str = "muyu", pitch_hz: float = 265.0, vel: float = 0.45) -> np.ndarray:
    """
    Round ritual rosewood muyu (木鱼, soft rounded transient) or distant temple bronze qing (铜磬).
    """
    if kind == "muyu":
        dur = 0.55
        n = int(SR * dur)
        t = np.arange(n) / SR
        # Hollow carved wood cavity: fundamental + minor-tenth cavity overtone, rounded 9ms attack
        f1 = pitch_hz * (1.0 - 0.06 * np.clip(t / 0.05, 0, 1))
        p1 = 2 * np.pi * np.cumsum(f1) / SR
        body = np.sin(p1) * np.exp(-t / 0.095) + 0.36 * np.sin(2.42 * p1) * np.exp(-t / 0.042)
        atk = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.009, 0.0, 1.0))
        sos = signal.butter(2, 1350 / (SR * 0.5), btype="lowpass", output="sos")
        body = signal.sosfilt(sos, body * atk)
        peak = np.max(np.abs(body)) + 1e-9
        return (body / peak) * vel * 0.19
    else:
        dur = 4.6
        n = int(SR * dur)
        t = np.arange(n) / SR
        atk = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.022, 0.0, 1.0))
        partials = [
            (pitch_hz, 1.0, 2.4),
            (pitch_hz * 1.502, 0.42, 1.9),
            (pitch_hz * 2.756, 0.18, 1.15),
        ]
        chime = np.zeros(n, dtype=np.float64)
        for pf, amp, tau in partials:
            chime += amp * np.sin(2 * np.pi * pf * t) * np.exp(-t / tau)
        tail = np.clip((dur - t) / 0.4, 0.0, 1.0)
        peak = np.max(np.abs(chime)) + 1e-9
        return (chime / peak) * atk * tail * vel * 0.16


def mix_mono_to_stereo(
    stereo: np.ndarray,
    mono: np.ndarray,
    start_sec: float,
    pan: float = 0.0,
) -> None:
    idx0 = int(round(start_sec * SR))
    if idx0 >= stereo.shape[0] or idx0 < 0:
        return
    end = min(stereo.shape[0], idx0 + len(mono))
    seg = mono[: end - idx0]
    angle = (np.clip(pan, -0.85, 0.85) + 1.0) * (math.pi * 0.25)
    gl = math.cos(angle)
    gr = math.sin(angle)
    stereo[idx0:end, 0] += seg * gl
    stereo[idx0:end, 1] += seg * gr


def apply_courtyard_reverb(stereo: np.ndarray, wet: float = 0.42) -> np.ndarray:
    """
    Warm nocturnal Chaoshan courtyard / ancestral-hall reverb (early stone/timber reflections + dark diffuse tail).
    """
    n = stereo.shape[0]
    rev_l = np.zeros(n, dtype=np.float64)
    rev_r = np.zeros(n, dtype=np.float64)

    # Early reflections (stone courtyard walls & wooden eaves)
    early_taps = [
        (0.029, 0.26, 0.18),
        (0.053, 0.16, 0.24),
        (0.089, 0.21, 0.14),
        (0.137, 0.12, 0.19),
    ]
    for d_sec, wl, wr in early_taps:
        d = int(d_sec * SR)
        if d < n:
            rev_l[d:] += stereo[: n - d, 0] * wl + stereo[: n - d, 1] * (wr * 0.5)
            rev_r[d:] += stereo[: n - d, 1] * wr + stereo[: n - d, 0] * (wl * 0.5)

    # Parallel feedback comb network with lowpass damping inside feedback via pre-filtered diffused input
    sos_dark = signal.butter(2, [110 / (SR * 0.5), 2350 / (SR * 0.5)], btype="bandpass", output="sos")
    diff_in_l = signal.sosfilt(sos_dark, stereo[:, 0] * 0.7 + stereo[:, 1] * 0.3)
    diff_in_r = signal.sosfilt(sos_dark, stereo[:, 1] * 0.7 + stereo[:, 0] * 0.3)

    comb_specs = [
        (int(0.173 * SR), 0.76),
        (int(0.229 * SR), 0.73),
        (int(0.307 * SR), 0.69),
        (int(0.389 * SR), 0.65),
    ]
    for idx, (delay, fb) in enumerate(comb_specs):
        b = np.zeros(1, dtype=np.float64)
        b[0] = 1.0
        a = np.zeros(delay + 1, dtype=np.float64)
        a[0] = 1.0
        a[delay] = -fb
        if idx % 2 == 0:
            rev_l += signal.lfilter(b, a, diff_in_l) * 0.22
            rev_r += signal.lfilter(b, a, diff_in_r) * 0.18
        else:
            rev_l += signal.lfilter(b, a, diff_in_r) * 0.18
            rev_r += signal.lfilter(b, a, diff_in_l) * 0.22

    rev_l = signal.sosfilt(sos_dark, rev_l)
    rev_r = signal.sosfilt(sos_dark, rev_r)

    out = np.column_stack([
        stereo[:, 0] * (1.0 - wet * 0.35) + rev_l * wet,
        stereo[:, 1] * (1.0 - wet * 0.35) + rev_r * wet,
    ])
    return out


def make_seamless_loop(stereo: np.ndarray, crossfade_sec: float = 3.0) -> np.ndarray:
    """
    Wraps the trailing `crossfade_sec` reverb/phrase tail smoothly into the head of the loop
    with a cosine equal-power crossfade so `loop = true` has zero click or discontinuity.
    """
    xf = int(round(crossfade_sec * SR))
    assert stereo.shape[0] > xf * 3
    body_len = stereo.shape[0] - xf
    out = stereo[:body_len].copy()
    tail = stereo[body_len:]

    t = np.linspace(0.0, 1.0, xf, endpoint=False)[:, None]
    fade_in = np.sin(t * math.pi * 0.5)
    fade_out = np.cos(t * math.pi * 0.5)
    out[:xf] = out[:xf] * fade_in + tail * fade_out
    return out


# Event tuple: (beat_pos, kind, degree_idx, dur_beats, vel, extra)
# kind: 'yehu' | 'erxian' | 'yangqin' | 'muyu' | 'qing' | 'drone'
@dataclass
class TrackSpec:
    filename: str
    title: str
    bpm: float
    total_beats: float
    root_midi: float  # e.g. 53=F3, 55=G3, 50=D3, 52=E3, 57=A3
    scale: List[Tuple[float, float]]
    wet: float
    events: List[Tuple[float, str, int, float, float, str]]


def build_tracks() -> List[TrackSpec]:
    return [
        # 1. Title & Opening — 轻三六, F3 root, 46 BPM, spacious night mist
        TrackSpec(
            filename="bgm_00_title",
            title="溪尾夜引（标题与序幕 · 轻三六）",
            bpm=46.0,
            total_beats=28.0,
            root_midi=53.0,  # F3
            scale=SCALE_QING,
            wet=0.48,
            events=[
                (0.4, "qing", 5, 4.0, 0.36, ""),
                (1.2, "yangqin", 3, 3.2, 0.52, ""),
                (2.8, "yangqin", 4, 3.0, 0.44, ""),
                (4.2, "yehu", 3, 4.2, 0.58, "slide"),
                (8.6, "yehu", 2, 3.6, 0.50, "sigh"),
                # generous rain-breathing silence beats 12..14.5
                (14.5, "yangqin", 5, 3.2, 0.48, ""),
                (16.0, "yangqin", 3, 3.0, 0.42, ""),
                (17.5, "yehu", 4, 3.8, 0.55, "slide"),
                (21.4, "yangqin", 1, 2.8, 0.40, ""),
                (22.8, "yehu", 0, 4.0, 0.48, ""),
                (25.2, "muyu", 0, 1.0, 0.28, ""),
            ],
        ),
        # 2. Water-Ink Interludes 1-3 — 重三六, D3 root, 48 BPM, mysterious ink-wash undercurrent
        TrackSpec(
            filename="bgm_00_interlude",
            title="水墨暗涌（过场剧场 · 重三六）",
            bpm=48.0,
            total_beats=28.0,
            root_midi=50.0,  # D3
            scale=SCALE_ZHONG,
            wet=0.50,
            events=[
                (0.5, "muyu", 0, 1.0, 0.34, ""),
                (1.6, "yangqin", 0, 3.4, 0.48, ""),
                (3.2, "yangqin", 2, 3.2, 0.45, ""),
                (5.0, "erxian", 5, 3.8, 0.52, "slide"),
                (9.0, "erxian", 4, 3.5, 0.46, "sigh"),
                (14.0, "yangqin", 3, 3.2, 0.46, ""),
                (15.6, "yangqin", 2, 3.0, 0.42, ""),
                (17.2, "yehu", 2, 4.0, 0.54, "slide"),
                (21.5, "yehu", 0, 4.2, 0.48, "sigh"),
                (24.8, "qing", 3, 4.0, 0.30, ""),
            ],
        ),
        # 3. Chapter 1 Forecourt — 轻三六, G3 root, 52 BPM, warm temple incense & quiet inquiry
        TrackSpec(
            filename="bgm_ch1_temple",
            title="一炷香前（第一章 王爷宫埕 · 轻三六）",
            bpm=52.0,
            total_beats=32.0,
            root_midi=55.0,  # G3
            scale=SCALE_QING,
            wet=0.42,
            events=[
                (0.5, "yangqin", 0, 2.8, 0.52, ""),
                (2.0, "yangqin", 3, 2.8, 0.48, ""),
                (3.5, "yangqin", 4, 3.2, 0.44, ""),
                (5.5, "yehu", 3, 3.6, 0.54, "slide"),
                (9.2, "yehu", 2, 3.4, 0.48, ""),
                (13.5, "muyu", 0, 1.0, 0.30, ""),
                (15.2, "yangqin", 5, 2.8, 0.50, ""),
                (16.8, "yangqin", 4, 2.8, 0.45, ""),
                (18.5, "yangqin", 2, 3.2, 0.44, ""),
                (21.0, "yehu", 1, 3.4, 0.50, "slide"),
                (24.6, "yehu", 3, 4.2, 0.46, ""),
                (28.5, "qing", 3, 3.8, 0.28, ""),
            ],
        ),
        # 4. Chapter 2 Old Street — 重三六, E3 root, 54 BPM, wet flagstones & unseen 9th sandals
        TrackSpec(
            filename="bgm_ch2_street",
            title="暗街旧影（第二章 溪尾老街 · 重三六）",
            bpm=54.0,
            total_beats=32.0,
            root_midi=52.0,  # E3
            scale=SCALE_ZHONG,
            wet=0.44,
            events=[
                (0.5, "yangqin", 3, 2.6, 0.50, ""),
                (2.0, "yangqin", 2, 2.6, 0.46, ""),
                (4.0, "erxian", 5, 3.6, 0.52, "slide"),
                (7.8, "erxian", 4, 3.2, 0.46, "sigh"),
                (12.2, "yangqin", 0, 2.8, 0.46, ""),
                (13.8, "yangqin", 3, 2.8, 0.44, ""),
                (16.2, "yehu", 2, 3.8, 0.54, "slide"),
                (20.2, "yehu", 1, 3.4, 0.48, ""),
                (24.5, "yangqin", 4, 2.8, 0.42, ""),
                (26.5, "muyu", 1, 1.0, 0.30, ""),
                (28.0, "yangqin", 0, 3.4, 0.44, ""),
            ],
        ),
        # 5. Chapter 3 Ancestral Hall — 重三六, D3 root, 46 BPM, solemn camphor chests & torn registry
        TrackSpec(
            filename="bgm_ch3_clan",
            title="樟箱除名（第三章 陈氏宗祠 · 重三六）",
            bpm=46.0,
            total_beats=28.0,
            root_midi=50.0,  # D3
            scale=SCALE_ZHONG,
            wet=0.48,
            events=[
                (0.6, "muyu", 0, 1.0, 0.36, ""),
                (2.0, "yehu", 0, 4.4, 0.58, ""),
                (6.6, "yehu", 2, 3.8, 0.54, "slide"),
                (10.6, "yangqin", 3, 3.2, 0.45, ""),
                (12.4, "yangqin", 0, 3.4, 0.42, ""),
                (16.2, "yehu", 4, 3.8, 0.52, "slide"),
                (20.2, "yehu", 2, 4.0, 0.48, "sigh"),
                (24.4, "qing", 0, 4.0, 0.32, ""),
            ],
        ),
        # 6. Chapter 4 Stone Bridge — 活五调, F3 root, 50 BPM, weeping river truth & gentle answer
        TrackSpec(
            filename="bgm_ch4_bridge",
            title="石桥借口（第四章 溪尾石桥 · 活五调）",
            bpm=50.0,
            total_beats=30.0,
            root_midi=53.0,  # F3
            scale=SCALE_HUOWU,
            wet=0.48,
            events=[
                (0.5, "yangqin", 2, 3.2, 0.48, ""),
                (2.2, "yangqin", 5, 3.2, 0.44, ""),
                (4.2, "erxian", 6, 4.2, 0.58, "huowu"),
                (8.6, "erxian", 5, 3.8, 0.52, "sigh"),
                (13.6, "yangqin", 4, 3.0, 0.45, ""),
                (15.2, "yangqin", 2, 3.2, 0.42, ""),
                (17.5, "yehu", 1, 4.2, 0.56, "huowu"),
                (21.9, "yehu", 0, 4.0, 0.50, "sigh"),
                (26.4, "qing", 5, 3.8, 0.30, ""),
            ],
        ),
        # 7. Chapter 5 Night Vigil — 重三六温润慢板, F3 root, 48 BPM, Everlamp warmth & father's gaze
        TrackSpec(
            filename="bgm_ch5_vigil",
            title="长明守更（第五章 老爷宫守夜 · 慢三六）",
            bpm=48.0,
            total_beats=30.0,
            root_midi=53.0,  # F3
            scale=SCALE_QING,
            wet=0.46,
            events=[
                (0.5, "muyu", 0, 1.0, 0.32, ""),
                (1.8, "yehu", 0, 4.2, 0.56, "slide"),
                (6.2, "yehu", 3, 4.0, 0.52, ""),
                (10.8, "yangqin", 4, 3.2, 0.46, ""),
                (12.4, "yangqin", 2, 3.2, 0.44, ""),
                (16.2, "yehu", 4, 3.8, 0.54, "slide"),
                (20.2, "yehu", 2, 4.2, 0.50, "sigh"),
                (25.0, "yangqin", 3, 3.0, 0.42, ""),
                (26.8, "qing", 5, 3.8, 0.30, ""),
            ],
        ),
        # 8. Chapter 6 Dual-Spirit Lamp Defense — 重三六紧板留白, G3 root, 60 BPM, Celadon & Vermilion duet
        TrackSpec(
            filename="bgm_ch6_dual",
            title="青朱守灯（第六章 双魂守灯 · 重三六合鸣）",
            bpm=60.0,
            total_beats=32.0,
            root_midi=55.0,  # G3
            scale=SCALE_ZHONG,
            wet=0.40,
            events=[
                (0.5, "yangqin", 0, 2.2, 0.54, ""),
                (1.5, "yangqin", 3, 2.2, 0.50, ""),
                (2.5, "yangqin", 2, 2.4, 0.48, ""),
                (4.0, "erxian", 5, 3.2, 0.54, "slide"),
                (7.5, "yehu", 3, 3.2, 0.54, "slide"),
                (11.5, "muyu", 1, 1.0, 0.34, ""),
                (12.5, "yangqin", 3, 2.2, 0.52, ""),
                (13.5, "yangqin", 5, 2.2, 0.50, ""),
                (15.0, "yangqin", 4, 2.6, 0.48, ""),
                (17.5, "erxian", 7, 3.2, 0.54, "slide"),
                (21.0, "yehu", 2, 3.6, 0.52, "sigh"),
                (25.5, "yangqin", 0, 2.6, 0.46, ""),
                (27.5, "yangqin", 3, 3.0, 0.44, ""),
            ],
        ),
        # 9. Chapter 7 63 Years Ago Storm Bridge — 活五悲调, D3 root, 56 BPM, tragic flood & nameless deity
        TrackSpec(
            filename="bgm_ch7_storm63",
            title="甲子雨桥（第七章 六十三年前 · 活五悲调）",
            bpm=56.0,
            total_beats=32.0,
            root_midi=50.0,  # D3
            scale=SCALE_HUOWU,
            wet=0.46,
            events=[
                (0.5, "qing", 2, 4.2, 0.36, ""),
                (1.5, "yangqin", 2, 2.6, 0.52, ""),
                (3.0, "yangqin", 4, 2.6, 0.48, ""),
                (5.0, "erxian", 6, 4.0, 0.60, "huowu"),
                (9.2, "erxian", 5, 3.4, 0.54, ""),
                (12.8, "yehu", 4, 3.6, 0.56, "slide"),
                (16.8, "yangqin", 5, 2.6, 0.50, ""),
                (18.2, "yangqin", 7, 2.8, 0.48, ""),
                (20.5, "erxian", 8, 3.4, 0.56, "slide"),
                (24.0, "yehu", 6, 4.2, 0.58, "huowu"),
                (28.4, "yangqin", 2, 3.2, 0.46, ""),
            ],
        ),
        # 10. Chapter 8 Dawn & Orthodox Epilogue — 轻三六归正, F3 root, 52 BPM, warm luminous reconciliation
        TrackSpec(
            filename="bgm_08_orthodox",
            title="西巷破晓（终章与正史结局 · 轻三六归正）",
            bpm=52.0,
            total_beats=32.0,
            root_midi=53.0,  # F3
            scale=SCALE_QING,
            wet=0.46,
            events=[
                (0.5, "qing", 5, 4.2, 0.36, ""),
                (1.5, "yangqin", 0, 3.0, 0.50, ""),
                (3.0, "yangqin", 2, 3.0, 0.48, ""),
                (4.5, "yangqin", 3, 3.4, 0.52, ""),
                (6.5, "yehu", 4, 3.8, 0.56, "slide"),
                (10.5, "erxian", 5, 4.0, 0.54, "slide"),
                (15.5, "yangqin", 7, 3.0, 0.48, ""),
                (17.0, "yangqin", 5, 3.0, 0.46, ""),
                (18.8, "yangqin", 3, 3.4, 0.46, ""),
                (21.2, "yehu", 2, 3.4, 0.52, "slide"),
                (24.8, "yehu", 5, 4.6, 0.54, ""),
                (28.8, "qing", 5, 3.8, 0.32, ""),
            ],
        ),
        # 11. Dispel Ending — 活五悬停不完满终止, E3 root, 44 BPM, solitary morning smoke
        TrackSpec(
            filename="bgm_08_dispel",
            title="化烟未归（驱散结局 · 活五悬停）",
            bpm=44.0,
            total_beats=26.0,
            root_midi=52.0,  # E3
            scale=SCALE_HUOWU,
            wet=0.52,
            events=[
                (0.6, "yangqin", 2, 3.6, 0.44, ""),
                (2.8, "yangqin", 0, 3.6, 0.40, ""),
                (5.2, "erxian", 6, 4.6, 0.54, "huowu"),
                (10.0, "erxian", 4, 3.8, 0.46, "sigh"),
                # long solitary silence beats 14..16.5
                (16.5, "yangqin", 5, 3.4, 0.40, ""),
                (19.0, "yehu", 1, 5.2, 0.50, "huowu"),
                # intentionally unresolved on heavy-6 / low-5!
            ],
        ),
    ]


def render_track_wav(spec: TrackSpec, wav_path: Path, seed: int) -> float:
    rng = np.random.default_rng(seed)
    sec_per_beat = 60.0 / spec.bpm
    body_dur = spec.total_beats * sec_per_beat
    xfade_sec = 3.0
    render_dur = body_dur + xfade_sec
    n_total = int(round(render_dur * SR))
    dry = np.zeros((n_total, 2), dtype=np.float64)

    prev_bow_hz: float | None = None

    for beat, kind, deg, dur_beats, vel, extra in spec.events:
        t0 = beat * sec_per_beat
        semi, cents = spec.scale[deg % len(spec.scale)]
        hz = deg_to_hz(spec.root_midi, semi, cents)
        dur_s = max(0.45, dur_beats * sec_per_beat)

        if kind == "yangqin":
            # Yangqin rises an octave above low fiddle root so plucked notes shimmer clearly
            yq_hz = hz * 2.0 if hz < 230.0 else hz
            mono = render_yangqin_note(yq_hz, dur_s + 1.4, vel=vel, rng=rng)
            pan = -0.22 + 0.44 * ((deg % 6) / 5.0)
            mix_mono_to_stereo(dry, mono, t0, pan=pan)
        elif kind in ("yehu", "erxian"):
            bow_hz = hz * (2.0 if kind == "erxian" and hz < 240.0 else 1.0)
            slide_from = None
            if "slide" in extra or "huowu" in extra:
                slide_from = prev_bow_hz if prev_bow_hz is not None else bow_hz * cents_to_ratio(-140.0)
            mono = render_bowed_note(
                bow_hz,
                dur_s,
                instrument=kind,
                vel=vel,
                huowu_lament=("huowu" in extra),
                slide_from_hz=slide_from,
                sigh_end=("sigh" in extra or "huowu" in extra),
                rng=rng,
            )
            prev_bow_hz = bow_hz
            pan = -0.18 if kind == "yehu" else 0.18
            mix_mono_to_stereo(dry, mono, t0, pan=pan)
        elif kind == "muyu":
            mono = render_muyu_or_qing("muyu", pitch_hz=258.0 + (deg % 3) * 18.0, vel=vel)
            mix_mono_to_stereo(dry, mono, t0, pan=0.10)
        elif kind == "qing":
            qing_hz = max(380.0, hz * 2.0)
            mono = render_muyu_or_qing("qing", pitch_hz=qing_hz, vel=vel)
            mix_mono_to_stereo(dry, mono, t0, pan=-0.12)

    wet_stereo = apply_courtyard_reverb(dry, wet=spec.wet)
    loop_stereo = make_seamless_loop(wet_stereo, crossfade_sec=xfade_sec)

    # Pre-normalize to -3 dBFS peak before ffmpeg EBU R128 loudness normalization
    peak = float(np.max(np.abs(loop_stereo))) + 1e-9
    normed = (loop_stereo / peak) * 0.707
    pcm16 = np.clip(normed * 32767.0, -32767, 32767).astype(np.int16)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    return loop_stereo.shape[0] / SR


def master_to_mp3(ffmpeg_exe: str, wav_path: Path, mp3_path: Path) -> None:
    cmd = [
        ffmpeg_exe,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(wav_path),
        "-af",
        "loudnorm=I=-17:TP=-1.2:LRA=9",
        "-ar",
        "44100",
        "-ac",
        "2",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "128k",
        str(mp3_path),
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

    specs = build_tracks()
    print(f"Composing & mastering {len(specs)} Chaoshan BGM tracks using {os.path.basename(ffmpeg_exe)}...")
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for idx, spec in enumerate(specs, start=1):
            wav_path = tmp_dir / f"{spec.filename}.wav"
            mp3_path = out_dir / f"{spec.filename}.mp3"
            dur_s = render_track_wav(spec, wav_path, seed=1000 + idx * 37)
            master_to_mp3(ffmpeg_exe, wav_path, mp3_path)
            kb = mp3_path.stat().st_size / 1024.0
            print(f"  [{idx:02d}/{len(specs)}] {spec.filename}.mp3 ({dur_s:.1f}s, {kb:.1f} KB) — {spec.title}")

    print("All 11 Chaoshan BGM tracks mastered cleanly (-17 LUFS, TP <= -1.2 dBTP).")


if __name__ == "__main__":
    main()
