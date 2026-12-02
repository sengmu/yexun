#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Synthesize 16 Wuhe (《乌合之众》)-inspired atmospheric voice cues & short Chaoshan-flavored character barks
locally on RTX 4070 using pre-cached OmniVoice (`k2-fsa/OmniVoice`), mastered via ffmpeg to -16 LUFS.
"""

from __future__ import annotations

import os
import subprocess
import tempfile
from pathlib import Path

FFMPEG_EXE = r"C:\Users\Administrator\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe"

try:
    from pydub import AudioSegment

    AudioSegment.converter = FFMPEG_EXE
except Exception:
    pass

import soundfile as sf
import torch
from omnivoice.models.omnivoice import OmniVoice

MODEL_PATH = r"D:\VoiceStudio\cache\models--k2-fsa--OmniVoice\snapshots\c5fdb5ccb189668d56333f77ba2629f4cd7535f4"

# Valid OmniVoice Chinese tags (full-width comma separated):
# 男，女，老年，中年，青年，少年，儿童，极低音调，低音调，中音调，高音调，耳语
VOICE_JOBS = [
    # 5 Opening Storyboard Narrations
    ("vo_open_1", "男，老年，低音调", "正月十五，溪尾村营老爷……连掷三个圣杯，今晚，重走西巷。", 0.90),
    ("vo_open_2", "男，青年，低音调", "竹棚上的主绳，明明是新的……却在掌心，一扯即断。", 0.94),
    ("vo_open_3", "男，青年，耳语", "灯架倒下那一瞬，雨幕外……怎么会有第二声轿铃？", 0.93),
    ("vo_open_4", "男，青年，耳语", "再睁开眼，香灰停在半空……签筒里的竹签，已经湿了。", 0.92),
    ("vo_open_5", "男，老年，低音调", "大老爷保号……这炷香烧完之前，把该改的命，改过来。", 0.94),
    # 3 Interlude Curtain-Raisers
    ("vo_interlude_1", "男，青年，耳语", "暗巷旧影……浅水洼里，多出了第九双草鞋。", 0.92),
    ("vo_interlude_2", "男，中年，耳语", "三根绳都拦不住……绝不能让西巷的煞，过桥进村！", 0.96),
    ("vo_interlude_3", "男，老年，低音调", "后生仔，借你生魂的重量……随我跳进轿里！", 0.94),
    # 8 Short Dramatic Cut-In Character Barks
    ("vo_bark_miaozhu", "男，老年，中音调", "大老爷保号！", 1.00),
    ("vo_bark_liushu", "男，老年，低音调", "起轿，过桥！", 0.96),
    ("vo_bark_lianshen", "女，中年，中音调", "胶己人，当心呐！", 1.00),
    ("vo_bark_adi", "男，少年，中音调", "咦？这支竹签！", 1.02),
    ("vo_bark_ayong", "男，青年，低音调", "扶稳轿杠！", 1.02),
    ("vo_bark_xiaoying", "女，青年，高音调", "且慢起轿！", 1.02),
    ("vo_bark_keeper", "男，中年，中音调", "谁在那儿？！", 1.04),
    ("vo_bark_shuisheng", "男，青年，中音调", "真不是我！", 1.04),
]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    print("Loading local OmniVoice on CUDA (RTX 4070)...")
    model = OmniVoice.from_pretrained(MODEL_PATH, device_map="cuda", dtype=torch.float16)
    sr = model.sampling_rate

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for idx, (cid, instruct, text, speed) in enumerate(VOICE_JOBS, start=1):
            torch.manual_seed(2026 + idx * 17)
            print(f"[{idx:02d}/{len(VOICE_JOBS)}] {cid} ({instruct}): {text}")
            audios = model.generate(
                text=text,
                language="Chinese",
                instruct=instruct,
                num_step=28,
                guidance_scale=2.2,
                speed=speed,
                denoise=True,
                postprocess_output=False,
            )
            wav_np = audios[0].squeeze().detach().cpu().float().numpy()
            raw_wav = tmp_dir / f"{cid}.wav"
            sf.write(str(raw_wav), wav_np, sr)

            out_mp3 = out_dir / f"{cid}.mp3"
            subprocess.run(
                [
                    FFMPEG_EXE,
                    "-y",
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-i",
                    str(raw_wav),
                    "-af",
                    "silenceremove=start_periods=1:start_threshold=-42dB,loudnorm=I=-16:TP=-1.5:LRA=7",
                    "-ar",
                    "44100",
                    "-ac",
                    "1",
                    "-codec:a",
                    "libmp3lame",
                    "-b:a",
                    "96k",
                    str(out_mp3),
                ],
                check=True,
            )
            kb = out_mp3.stat().st_size / 1024.0
            print(f"  -> saved {out_mp3.name} ({kb:.1f} KB)")

    print("All 16 OmniVoice cues synthesized and mastered cleanly!")


if __name__ == "__main__":
    main()
