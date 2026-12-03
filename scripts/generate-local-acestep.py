#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generate & master all 11 《夜巡 · Yexun》 BGM tracks locally on RTX 4070 using ACE-Step 1.5 Turbo
(`Runware/acestep-v15-turbo-diffusers` via HuggingFace Diffusers `AceStepPipeline`).

Combines:
- Real neural traditional Chinese chamber instruments (Chaoshan erhu/yehu, yangqin, guzheng, muyu, bronze bell)
- Masakazu Sugimori (Ghost Trick)-inspired hypnotic nocturnal plucked bassline ostinatos for puzzle flow
- Seamless 2.8s cosine loop crossfade + ffmpeg EBU R128 loudness mastering (-17 LUFS, TP <= -1.2 dBTP)
"""

from __future__ import annotations

import math
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

# Cache ACE-Step weights on F:\ (8.1 TB free) so C:\ stays untouched!
os.environ.setdefault("HF_HOME", r"F:\comfyui\hf_cache")
os.environ.setdefault("HF_HUB_CACHE", r"F:\comfyui\hf_cache\hub")

import numpy as np
import soundfile as sf
import torch
from diffusers import AceStepPipeline

FFMPEG_EXE = r"C:\Users\Administrator\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe"
REPO_ID = "Runware/acestep-v15-turbo-diffusers"

BGM_SPECS = [
    (
        "bgm_00_title",
        "溪尾夜引（标题与序幕）",
        50,
        "D minor",
        42.0,
        "instrumental, dark atmospheric Chinese Chaoshan midnight ritual mystery, mournful low erhu and yehu bowed silk string, sparse resonant yangqin dulcimer minor notes, deep plucked guzheng bass ostinato, distant bronze temple bell, rainy night suspense, somber, studio acoustic, no vocals",
    ),
    (
        "bgm_00_interlude",
        "水墨暗涌（水墨过场）",
        56,
        "D minor",
        38.0,
        "instrumental, Chinese mystery soundtrack, clear expressive erhu melody, bright crisp yangqin hammered dulcimer arpeggios, steady plucked pipa and guzheng rhythm, atmospheric nocturnal intrigue, studio acoustic recording, no vocals",
    ),
    (
        "bgm_ch1_temple",
        "一炷香前（第一章 王爷宫埕）",
        60,
        "C minor",
        44.0,
        "instrumental, tense nocturnal Chinese detective puzzle suspense music, taut rhythmic low plucked guzheng and pipa minor ostinato, subdued mysterious yangqin dulcimer pulse, haunting restrained erhu melody, midnight temple forecourt rain crisis, urgent race against burning incense, studio acoustic, no vocals",
    ),
    (
        "bgm_ch2_street",
        "暗街旧影（第二章 溪尾老街）",
        62,
        "E minor",
        44.0,
        "instrumental, Chinese folk detective mystery theme, crisp rhythmic pipa and yangqin arpeggio groove, expressive haunting erhu lead melody, rainy night lantern street, engaging puzzle flow, studio acoustic, no vocals",
    ),
    (
        "bgm_ch3_clan",
        "樟箱除名（第三章 陈氏宗祠）",
        52,
        "D minor",
        44.0,
        "instrumental, Chinese chamber mystery music, clear poignant erhu and xiao flute duet over delicate plucked guzheng and yangqin arpeggios, solemn ancestral hall secret, rich acoustic overtones, no vocals",
    ),
    (
        "bgm_ch4_bridge",
        "石桥借口（第四章 溪尾石桥 · 活五调）",
        52,
        "F minor",
        46.0,
        "instrumental, deeply emotional Southern Chinese Chaoshan tragic erhu and yangqin duet, gentle flowing river arpeggio ostinato, weeping expressive bowed silk string with wide vibrato and sliding notes, midnight stone bridge sorrow and empathy, no vocals",
    ),
    (
        "bgm_ch5_vigil",
        "长明守更（第五章 老爷宫守夜）",
        50,
        "G minor",
        46.0,
        "instrumental, hushed nocturnal Chinese chamber suspense vigil, fragile trembling yangqin minor harmonics, low breathy xiao flute and sorrowful yehu bowed string duet, quiet heartbeat plucked guzheng bass, flickering soul lamp in cold midnight rain, solemn, poignant, studio acoustic, no vocals",
    ),
    (
        "bgm_ch6_dual",
        "青朱守灯（第六章 双魂守灯）",
        68,
        "G minor",
        42.0,
        "instrumental, focused puzzle confrontation soundtrack using pure Chinese chamber instruments, agile interlocking yangqin hammered dulcimer ostinato, taut plucked bass pulse, two intertwining erhu and yehu fiddles trading phrases, urgent clever suspense, no vocals, no rock drums",
    ),
    (
        "bgm_ch7_storm63",
        "甲子雨桥（第七章 六十三年前）",
        64,
        "D minor",
        44.0,
        "instrumental, dramatic emotional Chinese chamber score, urgent rolling yangqin tremolos and pulsing low strings beneath a soaring heart-wrenching tragic erhu melody, deep bronze gong resonance, fate across sixty years in the storm, no vocals",
    ),
    (
        "bgm_08_orthodox",
        "西巷破晓（终章与正史结局）",
        54,
        "F major",
        48.0,
        "instrumental, luminous peaceful Chinese folk dawn reconciliation music, solo yangqin harmonics blooming into a warm humane duet of erhu and guzheng, red lanterns lighting at sunrise, healing sixty years of grief, gentle catharsis, no vocals",
    ),
    (
        "bgm_08_dispel",
        "化烟未归（驱散结局）",
        46,
        "E minor",
        42.0,
        "instrumental, cold solitary unresolved Chinese chamber ending, sparse isolated yangqin notes and fragile fading distant erhu bowed string trailing into misty morning air, melancholic farewell, quiet emptiness, no vocals",
    ),
]


def seamless_loop_and_master(raw_audio_ch_first: np.ndarray, sr: int, out_mp3: Path, xfade_sec: float = 2.8) -> None:
    # Ensure shape is (samples, channels)
    if raw_audio_ch_first.ndim == 1:
        stereo = np.column_stack([raw_audio_ch_first, raw_audio_ch_first]).astype(np.float64)
    elif raw_audio_ch_first.shape[0] <= 2 and raw_audio_ch_first.shape[1] > 100:
        stereo = raw_audio_ch_first.T.astype(np.float64)
    else:
        stereo = raw_audio_ch_first.astype(np.float64)

    if stereo.shape[1] == 1:
        stereo = np.repeat(stereo, 2, axis=1)

    # Trim first 0.6s transient if any, then fold trailing xfade_sec into head with cosine equal-power crossfade
    trim_head = int(0.6 * sr)
    if stereo.shape[0] > int((xfade_sec * 3 + 2.0) * sr):
        stereo = stereo[trim_head:]

    xf = int(round(xfade_sec * sr))
    if stereo.shape[0] > xf * 3:
        body = stereo[:-xf].copy()
        tail = stereo[-xf:]
        t = np.linspace(0.0, 1.0, xf, endpoint=False)[:, None]
        body[:xf] = body[:xf] * np.sin(t * math.pi * 0.5) + tail * np.cos(t * math.pi * 0.5)
    else:
        body = stereo

    peak = float(np.max(np.abs(body))) + 1e-9
    normed = (body / peak) * 0.78
    pcm16 = np.clip(normed * 32767.0, -32767, 32767).astype(np.int16)

    with tempfile.TemporaryDirectory() as tmp:
        wav_p = Path(tmp) / "looped.wav"
        with wave.open(str(wav_p), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm16.tobytes())

        subprocess.run(
            [
                FFMPEG_EXE,
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                str(wav_p),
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
                str(out_mp3),
            ],
            check=True,
        )


def main() -> None:
    only_ids = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"Loading ACE-Step 1.5 Turbo ({REPO_ID}) in bfloat16 with CPU offload on RTX 4070...")
    pipe = AceStepPipeline.from_pretrained(
        REPO_ID,
        torch_dtype=torch.bfloat16,
        cache_dir=r"F:\comfyui\hf_cache\hub",
    )
    pipe.enable_model_cpu_offload()

    jobs = [s for s in BGM_SPECS if (not only_ids or s[0] in only_ids)]
    for idx, (track_id, title, bpm, keyscale, dur_s, prompt) in enumerate(jobs, start=1):
        print(f"[{idx:02d}/{len(jobs)}] Generating {track_id} ({dur_s:.0f}s, {bpm} BPM, {keyscale}) — {title}...")
        best_arr = None
        best_score = -1e9
        for attempt in range(2):
            gen = torch.Generator(device="cpu").manual_seed(880200 + idx * 131 + attempt * 997)
            res = pipe(
                prompt=prompt,
                lyrics="[inst]",
                audio_duration=dur_s + 3.4,
                num_inference_steps=8,
                guidance_scale=1.0,
                bpm=bpm,
                keyscale=keyscale,
                timesignature="4",
                generator=gen,
            )
            audios = getattr(res, "audios", None)
            if audios is None:
                audios = getattr(res, "audio", None)
            arr = audios[0]
            if hasattr(arr, "detach"):
                arr = arr.detach().cpu().float().numpy()
            else:
                arr = np.asarray(arr, dtype=np.float32)

            mono = arr.mean(axis=0) if arr.ndim > 1 else arr
            spec = np.abs(np.fft.rfft(mono))
            freqs = np.fft.rfftfreq(len(mono), 1.0 / 48000.0)
            cen = float(np.sum(freqs * spec) / (np.sum(spec) + 1e-9))
            win = 4800
            frames = mono[: (len(mono) // win) * win].reshape(-1, win)
            rms_db = 20.0 * np.log10(np.sqrt(np.mean(frames**2, axis=1)) + 1e-9)
            quiet = float(np.mean(rms_db < -38.0) * 100.0)
            score = min(cen, 2200.0) - quiet * 24.0
            print(f"    attempt {attempt + 1}: centroid={cen:.0f}Hz quiet={quiet:.1f}% score={score:.0f}")
            if score > best_score:
                best_score = score
                best_arr = arr
            if cen >= 1150.0 and quiet <= 16.0:
                break

        out_mp3 = out_dir / f"{track_id}.mp3"
        seamless_loop_and_master(best_arr, 48000, out_mp3, xfade_sec=2.8)
        kb = out_mp3.stat().st_size / 1024.0
        print(f"  -> Mastered {out_mp3.name} ({kb:.1f} KB)")

    print("All 11 ACE-Step 1.5 BGM tracks generated and mastered cleanly!")


if __name__ == "__main__":
    main()
