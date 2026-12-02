#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Scene- & Emotion-Directed Voice Synthesis for 《夜巡 · Yexun》 using Qwen3-TTS-12Hz-1.7B-VoiceDesign.

Addresses the two core narrative audio requirements:
1. 1-to-1 Plot & Line Alignment: Every voice file corresponds to a specific storyboard panel,
   witness cut-in line, or narrative twist—zero generic catchphrases.
2. Somber / Tense / Fearful / Poignant Emotional Acting + Spatial Room Acoustics:
   Uses Qwen3-TTS natural-language VoiceDesign instructions with anti-cheerful F0 prosody gating
   and FFmpeg scene-matched early reflections (rainy courtyard, wooden clan hall, ethereal spirit realm).
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

os.environ.setdefault("HF_HOME", r"F:\comfyui\hf_cache")
os.environ.setdefault("HF_HUB_CACHE", r"F:\comfyui\hf_cache\hub")

import librosa
import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

FFMPEG_EXE = r"C:\Users\Administrator\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe"
LOCAL_MODEL_DIR = Path(r"F:\comfyui\hf_cache\Qwen3-TTS-12Hz-1.7B-VoiceDesign")
MODEL_ID = str(LOCAL_MODEL_DIR) if (LOCAL_MODEL_DIR / "model.safetensors").exists() else "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"


@dataclass(frozen=True)
class VoiceCueSpec:
    cue_id: str
    space: str  # "courtyard" | "hall" | "spirit"
    max_f0_hz: float
    instruct: str
    text: str


VOICE_SPECS: list[VoiceCueSpec] = [
    # === Opening Storyboard (5 Panels) ===
    VoiceCueSpec(
        "vo_open_1",
        "courtyard",
        155.0,
        "深沉苍老、饱经风霜的七十岁老者旁白男声，音调偏低，语速缓慢凝重，压低嗓音在雨夜古村里低沉诉说，充满肃穆与宿命感，绝不轻快昂扬。",
        "正月十五，溪尾村营老爷……白日里六叔公连掷三个圣杯，执意重走西巷。",
    ),
    VoiceCueSpec(
        "vo_open_2",
        "courtyard",
        185.0,
        "二十岁青年男声，压低声音回忆险境，前半句平缓克制，后半句说到绳断时呼吸骤紧、带着猝不及防的惊愕与寒意，语气阴沉紧张。",
        "傍晚爬上竹棚去挂最后一盏花灯，伸手拉了一把主绳……绳子明明是新的，却在掌心，一扯即断。",
    ),
    VoiceCueSpec(
        "vo_open_3",
        "spirit",
        180.0,
        "二十岁青年男声压极低的气声独白，呼吸微颤，语速偏慢，带着坠落瞬间的恍惚、阴冷与深切疑惑，声音轻而悬疑。",
        "灯架斜落前的最后一瞬，雨幕深处竟传来急促的轿铃……可宫埕外，明明只有一顶神轿。",
    ),
    VoiceCueSpec(
        "vo_open_4",
        "spirit",
        180.0,
        "二十岁青年男声屏住呼吸的轻声耳语，幽冷、空灵、震惊而克制，仿佛置身时间静止的死寂灵域，绝无半点欢快。",
        "再睁眼时，满埕皆是青灰色的寂静……香炉里的火星停在半空，签筒里一支签背，竟已微微发潮。",
    ),
    VoiceCueSpec(
        "vo_open_5",
        "hall",
        155.0,
        "七十多岁苍老沙哑的庙祝老人男声，深夜守在昏迷青年榻旁压低嗓门焦灼祈祷，声音微颤、低沉紧迫，带着心疼与凝重嘱托。",
        "这炷香得替阿澄续稳……在它燃尽之前，把该改的命，改掉。",
    ),
    # === Water-Ink Interludes (7 Key Panels across Interludes 1, 2, 3) ===
    VoiceCueSpec(
        "vo_interlude_1",
        "hall",
        165.0,
        "低沉阴冷的深夜悬疑旁白男声，压低嗓音、语速沉缓，透着暗巷冷雨里的鬼祟与压迫感，绝不播音腔或轻快。",
        "阿澄坠棚，反倒叫管事叔认定西巷煞气克人……他冒雨溜去老街与桥头补割新绳，妄图凑齐三凶兆，逼大老爷停轿改道。",
    ),
    VoiceCueSpec(
        "vo_interlude_1_liushu",
        "hall",
        155.0,
        "八十多岁极度苍老沙哑的老人男声，呼吸衰弱颤巍巍，翻着旧木箱压低声音哽咽悲叹，带着执拗、愧疚与沧桑悲悯。",
        "连掷三个圣杯，大老爷都应允了……我这把老骨头活不到明年元宵，今晚若不抬轿过桥替西巷复籍，这声求救锣，就真被全村颠倒一辈子了。",
    ),
    VoiceCueSpec(
        "vo_interlude_2",
        "hall",
        155.0,
        "七十岁疲惫沙哑的庙祝老人男声，彻夜未眠守着油灯，压低嗓音忧心忡忡、语气沉重紧绷地低声叹息。",
        "陈大夫摸过脉说只是冲撞走魂唤不醒……山洪封了路，全靠正殿这盏长明灯，和阿弟替身扛轿吊着他回魂呢。",
    ),
    VoiceCueSpec(
        "vo_interlude_2_keeper",
        "hall",
        175.0,
        "五十多岁走火入魔的中年男声，躲在殿门暗缝里压低声音咬牙切齿，嗓音干涩发抖，充满偏执恐惧与阴狠紧张。",
        "后厢那小子定是撞了西巷的邪！趁天没亮剪灭长明灯断魂灭煞……绝不能让西巷冤魂，断我家香火！",
    ),
    VoiceCueSpec(
        "vo_interlude_2_azao",
        "hall",
        162.0,
        "六十岁沧桑沉稳的老轿夫男声，音调低沉厚重，在危急关头压低嗓门果决叮嘱，透着生死一线的凝重与紧迫。",
        "你守东殿灯与油，我守西廊马与纸人……今晚咱们联手护住长明灯，把这魔怔人当场拿住！",
    ),
    VoiceCueSpec(
        "vo_interlude_3",
        "hall",
        168.0,
        "低沉紧绷的深夜叙事男声，屏息凝神、压低声音，带着灯油泼洒、危在旦夕的窒息感与神秘震颤。",
        "烧了六十三年的长明灯油泼洒满案，灯芯危焰只剩豆大一点……案侧纸轿剧烈共鸣，涌出六十三年前暴雨山洪的水汽。",
    ),
    VoiceCueSpec(
        "vo_interlude_3_azao",
        "spirit",
        162.0,
        "苍老嘶哑、困守暴雨六十三年含冤未雪的老轿夫亡魂男声，声音颤抖哽咽、悲怆急切地低声恳求。",
        "后生仔，我一个亡魂太轻，困在那场雨里六十三年都敲不响那面沉锣……借你生魂的重量，随我跳进轿里！",
    ),
    # === Chapter 1 Exact Cut-Ins (4) ===
    VoiceCueSpec(
        "vo_ch1_adi_wet",
        "courtyard",
        175.0,
        "十八岁低沉青年男声，音调偏低，在寒冷雨夜捡起地上竹签，压低嗓门轻声低语，摸到背面冷水时倒吸一口气，语气困惑发怵、阴冷克制，绝不轻快高亢。",
        "逢冲则避……这签背面，怎么湿漉漉的？",
    ),
    VoiceCueSpec(
        "vo_ch1_ayong_pole",
        "courtyard",
        165.0,
        "三十岁嗓音粗犷浑厚的壮实轿夫低音男声，音调低沉，在雨夜肩扛沉重神轿吃力咬牙，压低喉咙用胸腔紧促低沉地招呼，气息沉重，切勿高音呼喊。",
        "阿弟……轿杠沉，快过来扶一把。",
    ),
    VoiceCueSpec(
        "vo_ch1_miaozhu_fire",
        "courtyard",
        160.0,
        "七十五岁极度苍老沙哑的低音老者男声，音调低沉暗哑，夜里看见烛火引燃金纸，压着粗哑嗓子急促低声催促，语气紧张凝重，切勿尖细高音。",
        "不好，金纸烧着了……快把鞭炮挪开。",
    ),
    VoiceCueSpec(
        "vo_ch1_xiaoying_pa",
        "courtyard",
        240.0,
        "二十二岁沉着冷静的青年女声，音调偏低克制，在雨夜宫埕听见广播异动，神色紧绷严肃地低声喝止起轿，绝不甜美雀跃。",
        "戏台口播起收埕了……先缓一缓起轿！",
    ),
    # === Chapter 2 Exact Cut-Ins (5) ===
    VoiceCueSpec(
        "vo_ch2_xishu_ripple",
        "courtyard",
        178.0,
        "五十多岁老街茶铺掌柜男声，深夜冷雨里亲眼看见浅水洼怪象，头皮发麻、压低嗓音惊恐发颤地低呼。",
        "邪门了……浅水洼里一串急水纹蹿进轿底，死封的纸轿帘，自己松开乱颤了！",
    ),
    VoiceCueSpec(
        "vo_ch2_acheng_eaves",
        "spirit",
        185.0,
        "二十岁青年男声，压低声音急促警觉地低语，呼吸紧绷，透着眼看断绳将坠的焦急与凝重。",
        "茶铺悬绳在风里吱呀欲断……它听见动静，扑去檐下护人了！",
    ),
    VoiceCueSpec(
        "vo_ch2_acheng_steady",
        "spirit",
        185.0,
        "二十岁青年男声，暗松一口气却依旧压低嗓音紧迫低语，沉稳克制，不带轻浮笑意。",
        "西边危檐已稳……再唤它一记，就能引回旧纸小轿了。",
    ),
    VoiceCueSpec(
        "vo_ch2_lianshen_vat",
        "courtyard",
        235.0,
        "六十多岁苍老朴实的妇人女声，夜雨里听见门前敬神水缸木盖滑落，心慌又敬畏地压低声音急切念叨，语气担忧凝重。",
        "哎哟……候大老爷过门的石榴花净水怎泼了，可别让脏檐水污了神水！",
    ),
    VoiceCueSpec(
        "vo_ch2_xishu_rope",
        "courtyard",
        178.0,
        "五十多岁中年男声，深夜目睹纸轿帘掀开露出断绳与旧号布，骇然倒吸凉气、声音颤抖低沉地失声惊叹。",
        "天爷……死封的纸轿帘自己掀开了，里头怎抱着桥头断绳和老辈轿班号布？！",
    ),
    # === Chapter 3 Exact Cut-In (1) ===
    VoiceCueSpec(
        "vo_ch3_shuisheng_lie",
        "hall",
        195.0,
        "二十岁做贼心虚的青年男声，在幽暗肃穆的祠堂里突然被吓得一激灵，结结巴巴、声音发虚发颤地慌忙掩饰否认。",
        "没、没有！库房的灯，一整晚没亮过！",
    ),
    # === Chapter 4 First Major Twist (1) ===
    VoiceCueSpec(
        "vo_ch4_azao_truth",
        "spirit",
        160.0,
        "苍老沙哑、背负六十三年冤屈的老轿夫亡魂男声，在凄冷江风桥头压着哽咽与悲怆，一字一顿低沉泣诉。",
        "那年……他们没响锣。今晚我的急铃、敲鼓，都不是挡路……是救人。",
    ),
    # === Chapter 5 Second Major Twist (1) ===
    VoiceCueSpec(
        "vo_ch5_acheng_twist",
        "spirit",
        180.0,
        "二十岁青年男声，透过门缝看见昏迷的自己如遭雷击，呼吸微弱颤抖，带着心痛与哽咽轻声喃喃自语。",
        "竹榻上胸口起伏的人……竟是我自己？原来这一路阿弟替我扛轿，是在一步步替我招魂……",
    ),
    # === Chapter 6 Exact Cut-Ins (3) ===
    VoiceCueSpec(
        "vo_ch6_keeper_horse",
        "hall",
        182.0,
        "五十多岁做贼心虚的中年男声，深夜在幽暗神殿独处时突闻背后纸马铃响，吓得魂飞魄散、嗓音嘶哑发抖地低吼。",
        "谁在后殿廊下牵纸马？！",
    ),
    VoiceCueSpec(
        "vo_ch6_keeper_fig",
        "hall",
        172.0,
        "五十多岁嗓音低沉沙哑的中年男声，音调偏低，在黑夜神殿看见纸人转头指着自己，吓得呼吸发颤、压低喉咙结结巴巴地颤声低语，切勿高音尖叫。",
        "这、这纸人怎么突然窜到柱子边……指着我的剪刀？",
    ),
    VoiceCueSpec(
        "vo_ch6_keeper_burn",
        "hall",
        178.0,
        "五十多岁嗓音粗哑低沉的中年男声，音调偏低，手背突遭热粥烫痛松手掉剪刀，咬牙倒吸冷气低沉闷哼一声，狼狈惊慌。",
        "哎哟，好烫……我的剪刀。",
    ),
    # === Chapter 7 Exact Cut-Ins (2) ===
    VoiceCueSpec(
        "vo_ch7_liushu_bell",
        "courtyard",
        175.0,
        "二十五岁低沉浑厚的青年男声，音调偏低，在狂风暴雨黑夜石桥上突然停步，喘着粗气、压低嗓音充满惊疑与警惕地自语。",
        "谁在桥那头摇纸轿铃？这雨这么大……",
    ),
    VoiceCueSpec(
        "vo_ch7_liushu_bridge",
        "courtyard",
        172.0,
        "二十五岁低沉沙哑的青年男声，音调偏低，眼看面前石桥轰然坍塌劫后余生，嗓音低微颤抖、倒吸凉气，带着深深后怕与敬畏轻声喃喃，绝不欢快高亢。",
        "桥塌了……前头无人举灯摇铃拉住我，是大老爷显灵啊……",
    ),
    # === Chapter 8 Finale Mobius Closure (1) ===
    VoiceCueSpec(
        "vo_ch8_mobius_sign",
        "spirit",
        178.0,
        "二十岁青年男声，在破晓微光与青瓷水汽中温柔低语，历经彻夜风雨后平静、释然、深情而克制。",
        "原来第一章那支潮湿的逢冲则避签……正是此刻穿越香火，回到起点救下阿弟的我。",
    ),
]


SPACE_FILTERS: dict[str, str] = {
    "courtyard": (
        "silenceremove=start_periods=1:start_threshold=-44dB,"
        "areverse,silenceremove=start_periods=1:start_threshold=-44dB,areverse,"
        "highpass=f=75,"
        "equalizer=f=3600:t=q:w=1.2:g=-2.4,"
        "lowpass=f=9400,"
        "aecho=0.88:0.82:28|56:0.13|0.06,"
        "loudnorm=I=-16.5:TP=-1.5:LRA=8"
    ),
    "hall": (
        "silenceremove=start_periods=1:start_threshold=-44dB,"
        "areverse,silenceremove=start_periods=1:start_threshold=-44dB,areverse,"
        "highpass=f=80,"
        "equalizer=f=240:t=q:w=1.1:g=1.4,"
        "equalizer=f=3800:t=q:w=1.2:g=-2.2,"
        "lowpass=f=9600,"
        "aecho=0.86:0.84:38|78|118:0.17|0.09|0.04,"
        "loudnorm=I=-16.5:TP=-1.5:LRA=8"
    ),
    "spirit": (
        "silenceremove=start_periods=1:start_threshold=-44dB,"
        "areverse,silenceremove=start_periods=1:start_threshold=-44dB,areverse,"
        "highpass=f=95,"
        "equalizer=f=3200:t=q:w=1.0:g=-2.8,"
        "lowpass=f=8200,"
        "aecho=0.84:0.86:46|96|156:0.20|0.12|0.06,"
        "loudnorm=I=-17.0:TP=-1.5:LRA=8"
    ),
}


def analyze_prosody(wav: np.ndarray, sr: int) -> tuple[float, float, float]:
    """Returns (duration_sec, f0_median_hz, f0_iqr_hz) on voiced frames."""
    y = wav.astype(np.float32)
    yt, _ = librosa.effects.trim(y, top_db=38)
    dur = len(yt) / float(sr)
    if dur < 0.35:
        return dur, 999.0, 999.0
    f0 = librosa.yin(yt, fmin=60, fmax=420, sr=sr)
    rms = librosa.feature.rms(y=yt)[0]
    voiced = f0[(rms > np.percentile(rms, 35)) & (f0 > 62) & (f0 < 400)]
    if len(voiced) < 4:
        return dur, 140.0, 20.0
    med = float(np.median(voiced))
    iqr = float(np.percentile(voiced, 75) - np.percentile(voiced, 25))
    return dur, med, iqr


def main() -> None:
    only_ids = set(sys.argv[1:])
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Remove stale generic vo_bark_*.mp3 files if present
    if not only_ids:
        for old_bark in out_dir.glob("vo_bark_*.mp3"):
            print(f"Removing obsolete generic bark: {old_bark.name}")
            old_bark.unlink()

    print(f"Loading {MODEL_ID} on CUDA (bfloat16, SDPA) with HF_HOME={os.environ['HF_HOME']}...")
    model = Qwen3TTSModel.from_pretrained(
        MODEL_ID,
        device_map="cuda:0",
        dtype=torch.bfloat16,
        attn_implementation="sdpa",
    )

    jobs = [s for s in VOICE_SPECS if not only_ids or s.cue_id in only_ids]
    print(f"Synthesizing {len(jobs)} scene-matched emotional voice cues...")

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for idx, spec in enumerate(jobs, start=1):
            char_len = max(4, len([c for c in spec.text if c.isalnum()]))
            min_dur = max(0.9, char_len * 0.11)
            max_dur = max(3.6, char_len * 0.42 + 1.8)

            best_wav: np.ndarray | None = None
            best_sr = 24000
            best_score = 1e9
            best_stats = (0.0, 0.0, 0.0)

            # Generate candidate takes and select the more grounded, non-cheerful take
            seed_schedule = (
                [(101, 0.72), (307, 0.65), (613, 0.58), (919, 0.54), (1301, 0.68)]
                if only_ids
                else [(101, 0.76), (307, 0.68), (613, 0.62)]
            )
            for attempt, (seed_off, temp) in enumerate(seed_schedule, start=1):
                torch.manual_seed(202604 + idx * 31 + seed_off)
                torch.cuda.manual_seed_all(202604 + idx * 31 + seed_off)
                wavs, sr = model.generate_voice_design(
                    text=spec.text,
                    language="Chinese",
                    instruct=spec.instruct,
                    temperature=temp,
                    top_p=0.88,
                    repetition_penalty=1.08,
                )
                wav = np.asarray(wavs[0], dtype=np.float32).squeeze()
                dur, f0_med, f0_iqr = analyze_prosody(wav, sr)

                # Penalty if F0 exceeds somber character ceiling or duration is abnormal
                f0_excess = max(0.0, f0_med - spec.max_f0_hz) * 4.0
                bounce_excess = max(0.0, f0_iqr - 52.0) * 1.5
                dur_penalty = 0.0
                if dur < min_dur:
                    dur_penalty = (min_dur - dur) * 80.0
                elif dur > max_dur:
                    dur_penalty = (dur - max_dur) * 50.0

                score = f0_excess + bounce_excess + dur_penalty + f0_med * 0.12
                print(
                    f"  [{spec.cue_id} take {attempt}] dur={dur:.2f}s f0_med={f0_med:.1f}Hz "
                    f"(ceil {spec.max_f0_hz:.0f}Hz) iqr={f0_iqr:.1f}Hz score={score:.1f}"
                )
                if score < best_score:
                    best_score = score
                    best_wav = wav
                    best_sr = sr
                    best_stats = (dur, f0_med, f0_iqr)

                # Early accept if take 2 already cleanly passes both duration and F0 ceiling
                if attempt >= 2 and best_stats[0] >= min_dur and best_stats[0] <= max_dur and best_stats[1] <= spec.max_f0_hz:
                    break

            assert best_wav is not None
            raw_wav = tmp_dir / f"{spec.cue_id}.wav"
            sf.write(str(raw_wav), best_wav, best_sr)

            out_mp3 = out_dir / f"{spec.cue_id}.mp3"
            af_chain = SPACE_FILTERS[spec.space]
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
                    af_chain,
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
            print(
                f"[{idx:02d}/{len(jobs)}] OK {out_mp3.name} ({kb:.1f} KB, space={spec.space}, "
                f"dur={best_stats[0]:.2f}s, F0={best_stats[1]:.1f}Hz)"
            )

    print("All scene-directed emotional voice cues synthesized and mastered!")


if __name__ == "__main__":
    main()
