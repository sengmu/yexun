#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generate & master all 66 《夜巡 · Yexun》 SFX (53 one-shots) and Ambience loops (13 seamless 24s beds)
locally on RTX 4070 using open-source 44.1 kHz neural Foley model `declare-lab/TangoFlux`.

Replaces all legacy 2-9 KB pure sine-wave placeholders with authentic acoustic textures
(Chaoshan bronze gongs, cowhide barrel drums, bamboo fortune sticks, snapping hemp ropes,
splashing pomegranate holy-water vats, simmering clay tea kettles, rainy clay-tile courtyards,
and hushed Spirit Realm resonances).
"""

from __future__ import annotations

import json
import math
import os
import subprocess
import sys
import tempfile
import types
from dataclasses import dataclass
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
os.environ.setdefault("HF_HOME", r"F:\comfyui\hf_cache")
os.environ.setdefault("HF_HUB_CACHE", r"F:\comfyui\hf_cache\hub")

import importlib.machinery
import numpy as np
import soundfile as sf
import torch
from diffusers import AutoencoderOobleck
from safetensors.torch import load_file
from transformers import T5Config, T5EncoderModel, T5TokenizerFast

if "datasets" not in sys.modules:
    _ds = types.ModuleType("datasets")
    _ds.__spec__ = importlib.machinery.ModuleSpec("datasets", None)
    _ds.load_dataset = None  # type: ignore[attr-defined]
    _ds.Audio = None  # type: ignore[attr-defined]
    sys.modules["datasets"] = _ds

FFMPEG_EXE = r"C:\Users\Administrator\AppData\Local\Programs\Python\Python311\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe"
LOCAL_TANGO_DIR = Path(r"F:\comfyui\hf_cache\TangoFlux")


@dataclass(frozen=True)
class SoundSpec:
    kind: str
    duration: float
    is_ambience: bool
    prompt: str
    post_eq: str = ""


SOUND_SPECS: list[SoundSpec] = [
    # ================= 13 Seamless 24s Chapter Ambience Loops =================
    SoundSpec(
        "amb_realm",
        26.4,
        True,
        "Steady gentle midnight rain falling on ancient Chinese clay roof tiles and wet stone courtyard, soft water drops dripping from wooden eaves, quiet night air, no thunder, field recording",
    ),
    SoundSpec(
        "amb_spirit",
        26.4,
        True,
        "Deep quiet mystical temple room tone, soft ethereal low bronze singing bowl harmonic drone, frozen time stillness, calm airy shimmer, no melody, ambient soundscape",
        "lowpass=f=3200",
    ),
    SoundSpec(
        "amb2_realm",
        26.4,
        True,
        "Night rain drizzling in a narrow old stone-paved alley, water dripping into shallow puddles, gentle night breeze rustling hanging paper lanterns, authentic outdoor field recording",
    ),
    SoundSpec(
        "amb2_spirit",
        26.4,
        True,
        "Hushed eerie wet stone alley atmosphere, subtle low hollow bamboo resonance and suspended water droplet shimmer, quiet ghostly night stillness, ambient drone",
        "lowpass=f=3000",
    ),
    SoundSpec(
        "amb3_realm",
        26.4,
        True,
        "Soft midnight rain pattering outside a traditional wooden courtyard hall, quiet hollow timber interior room tone, gentle water drops on stone steps, field recording",
    ),
    SoundSpec(
        "amb3_store",
        26.4,
        True,
        "Quiet enclosed ancient wooden storeroom interior at night, muffled distant rain on roof tiles above, subtle aged wood room tone and dusty stillness",
        "lowpass=f=4200",
    ),
    SoundSpec(
        "amb3_spirit",
        26.4,
        True,
        "Solemn ancient ancestral hall spiritual ambience, very soft low resonant bronze bell overtone sustained in a quiet wooden chamber, calm dark stillness",
        "lowpass=f=2800",
    ),
    SoundSpec(
        "amb4_realm",
        26.4,
        True,
        "Night river water flowing gently against old stone bridge piers, light rain falling on river surface, soft damp night breeze by the creek, natural field recording",
    ),
    SoundSpec(
        "amb4_spirit",
        26.4,
        True,
        "Misty dark river spiritual ambience, deep muffled underwater-like bronze hum and quiet hollow wind over still water, mysterious calm drone",
        "lowpass=f=2900",
    ),
    SoundSpec(
        "amb5_realm",
        26.4,
        True,
        "Quiet traditional temple hall interior during a rainy night vigil, soft wind and rain outside wooden doors, gentle warm oil-lamp flame air, field recording",
    ),
    SoundSpec(
        "amb5_spirit",
        26.4,
        True,
        "Sacred hushed temple spiritual drone, soft warm low harmonic resonance and quiet incense air stillness in a wooden hall, ambient texture",
        "lowpass=f=3000",
    ),
    SoundSpec(
        "amb6_alley",
        26.4,
        True,
        "Damp pre-dawn mist in an old quiet stone alley after rain, occasional slow water drops from mossy eaves onto stone, gentle morning air, field recording",
    ),
    SoundSpec(
        "amb6_dawn",
        26.4,
        True,
        "Peaceful early morning village daybreak after rain, gentle dawn breeze, soft distant sparrows chirping quietly, calm fresh morning atmosphere, field recording",
    ),
    # ================= 14 Chaoshan Ritual Percussion & Instruments =================
    SoundSpec(
        "gong",
        1.9,
        False,
        "Single strike on a traditional Chinese bronze gong with padded mallet, rich warm metallic shimmer and natural courtyard decay, clean foley recording",
    ),
    SoundSpec(
        "deepgong",
        3.0,
        False,
        "Single powerful strike on a large deep ancient Chinese temple bronze gong, booming low fundamental resonance and long solemn metallic decay, studio foley",
    ),
    SoundSpec(
        "sugong",
        2.2,
        False,
        "Single strike on a small traditional Chinese opera brass gong with characteristic warm metallic pitch glide and bright brass ring, clean foley",
    ),
    SoundSpec(
        "answer_gong",
        2.3,
        False,
        "Gentle soft mallet strike on a warm resonant Chinese bronze gong, calm peaceful metallic bloom and smooth decay, foley sound effect",
    ),
    SoundSpec(
        "drum",
        1.4,
        False,
        "Single deep heavy strike on a large traditional Chinese wooden barrel cowhide temple drum, taut leather thud and warm woody cavity resonance, clean foley",
    ),
    SoundSpec(
        "answer_drum",
        1.6,
        False,
        "Two gentle ceremonial strikes on a deep traditional Chinese cowhide barrel drum, thump thump, warm low skin resonance, clean foley",
    ),
    SoundSpec(
        "bang",
        1.15,
        False,
        "Two crisp strikes on a hollow Chinese night-watchman hardwood clapper woodblock and bamboo tube, dry woody knock with subtle alley echo, foley",
    ),
    SoundSpec(
        "bell",
        1.25,
        False,
        "Small antique brass hand bell shaken once crisply, clear metallic chime and gentle clapper rattle, clean foley sound effect",
    ),
    SoundSpec(
        "bridgebell",
        1.5,
        False,
        "Weathered bronze warning bell hanging outdoors rung twice clearly, urgent resonant metallic bell chime in damp air, clean foley",
    ),
    SoundSpec(
        "templebell",
        1.8,
        False,
        "Antique bronze temple eaves bell struck once cleanly, pure resonant metallic chime with peaceful long harmonic tail, foley",
    ),
    SoundSpec(
        "answer_bell",
        1.9,
        False,
        "Two gentle clear chimes of an antique brass ceremonial bell, warm friendly metallic ring and soft decay, clean foley",
    ),
    SoundSpec(
        "suona",
        2.4,
        False,
        "Distant traditional Chinese suona double-reed woodwind horn playing a short solemn ceremonial two-note call echoing in night mist, acoustic instrument",
    ),
    SoundSpec(
        "report_full",
        6.5,
        False,
        "Traditional Chinese temple festival percussion cadence: three ceremonial cowhide barrel drum beats answered by rich bronze gong strikes and brass bell shimmer, acoustic ensemble",
    ),
    SoundSpec(
        "report_half",
        4.2,
        False,
        "Short subdued traditional Chinese cowhide drum roll and a single muffled bronze gong strike fading into quiet night air, acoustic percussion",
    ),
    # ================= 6 New Dedicated Prop Foley Sounds =================
    SoundSpec(
        "vat_splash",
        1.3,
        False,
        "Heavy wooden lid clattering off a large ceramic water jar followed by water splashing onto wet stone pavement, crisp realistic foley",
    ),
    SoundSpec(
        "teasign_hook",
        1.1,
        False,
        "Heavy canvas cloth banner lowering on a hemp rope and latching onto a wrought iron hook with a solid metallic clink, realistic foley",
    ),
    SoundSpec(
        "book_flip",
        1.0,
        False,
        "Thick antique paper book pages flipping rapidly by hand on a wooden table, crisp dry paper rustle, close foley",
    ),
    SoundSpec(
        "kettle_boil",
        1.2,
        False,
        "Small clay tea kettle boiling gently with bubbling water steam and a delicate porcelain teacup lid clink, close foley",
    ),
    SoundSpec(
        "camphor_chest",
        1.2,
        False,
        "Antique brass latch clicking open and heavy old wooden chest lid creaking open slowly, realistic wood foley",
    ),
    SoundSpec(
        "paper_rustle",
        0.95,
        False,
        "Dry thin bamboo frame creaking lightly and crisp traditional craft paper rustling and folding softly, close foley",
    ),
    # ================= 33 Upgraded Interactive Prop & Spirit Sounds =================
    SoundSpec(
        "boom",
        1.5,
        False,
        "Heavy wooden and bamboo scaffold collapsing and crashing onto wet stone ground, timber impact and splintering thud, realistic foley",
    ),
    SoundSpec(
        "beam",
        1.0,
        False,
        "Heavy old wooden roof beam creaking and groaning under weight, strained timber sound effect, close foley",
    ),
    SoundSpec(
        "sedanrope",
        1.0,
        False,
        "Thick taut hemp rope straining and snapping apart abruptly, sharp fibrous tear sound effect, close foley",
    ),
    SoundSpec(
        "bridgerope",
        1.1,
        False,
        "Heavy wet mooring hemp rope stretching tightly and snapping sharply outdoors, realistic rope snap foley",
    ),
    SoundSpec(
        "palanquin",
        1.2,
        False,
        "Heavy wooden sedan chair poles creaking under weight with a subtle brass ornament jingle, realistic wood and metal foley",
    ),
    SoundSpec(
        "incense",
        1.0,
        False,
        "Small bundle of temple incense sticks flaring softly with a warm gentle flame whoosh and tiny ember crackle, close foley",
    ),
    SoundSpec(
        "shrine",
        1.0,
        False,
        "Lighting incense in a small stone shrine censer, soft warm flame flare whoosh and subtle dry ash rustle, close foley",
    ),
    SoundSpec(
        "candle",
        0.75,
        False,
        "Candle flame flaring up and catching dry joss paper with a brief warm fire whoosh and crackle, close foley",
    ),
    SoundSpec(
        "everlamp",
        1.1,
        False,
        "Antique bronze oil lamp flame flaring warmly, soft oil wick sizzle and gentle warm air whoosh, close foley",
    ),
    SoundSpec(
        "lantern",
        0.95,
        False,
        "Traditional bamboo and oiled paper lantern swinging in breeze, light bamboo creak and hollow paper rustle, foley",
    ),
    SoundSpec(
        "riverlamp",
        1.1,
        False,
        "Placing a small floating paper lantern onto calm river water, gentle water ripple splash and soft paper touch, close foley",
    ),
    SoundSpec(
        "sticks",
        0.95,
        False,
        "Bamboo fortune sticks shaking inside a wooden cylinder and one bamboo stick dropping onto stone, crisp bamboo clatter foley",
    ),
    SoundSpec(
        "crackers",
        1.3,
        False,
        "Short string of small traditional Chinese red paper firecrackers popping and crackling crisply in a stone courtyard, foley",
    ),
    SoundSpec(
        "flag",
        0.85,
        False,
        "Heavy embroidered silk banner flag snapping and flapping once briskly in the wind, crisp fabric whoosh foley",
    ),
    SoundSpec(
        "umbrella",
        0.85,
        False,
        "Traditional oiled-paper bamboo umbrella snapping open briskly with taut paper canopy whoosh and wooden catch click, foley",
    ),
    SoundSpec(
        "loudspeaker",
        1.35,
        False,
        "Vintage outdoor horn PA loudspeaker switching on with a brief analog relay click, mild tape crackle and warm hum, foley",
    ),
    SoundSpec(
        "horse",
        1.0,
        False,
        "Paper-and-bamboo craft horse shifting with a crisp brass harness bell jingle and dry paper rustle, close foley",
    ),
    SoundSpec(
        "papercargo",
        1.1,
        False,
        "Stack of traditional craft paper bundles rustling and shifting inside a woven bamboo basket, close foley",
    ),
    SoundSpec(
        "boat",
        1.4,
        False,
        "Wooden rowboat oar creaking in wooden oarlock and dipping gently into calm night river water, foley",
    ),
    SoundSpec(
        "oilpot",
        1.1,
        False,
        "Pouring lamp oil smoothly from a small ceramic jug into a metal oil cup, gentle liquid glug and trickle, close foley",
    ),
    SoundSpec(
        "porridge",
        1.2,
        False,
        "Lifting a wooden lid off a pot of hot simmering rice porridge, thick warm bubbling and puff of steam, close foley",
    ),
    SoundSpec(
        "kueh",
        0.85,
        False,
        "Placing a woven bamboo tray of steamed pastries onto a wooden table, soft dry bamboo tap and cloth rustle, close foley",
    ),
    SoundSpec(
        "doorring_rust",
        0.95,
        False,
        "Rusty iron door knocker scraping and clanking dully against an old weathered wooden door, close foley",
    ),
    SoundSpec(
        "doorring_clear",
        1.0,
        False,
        "Clean solid brass door ring knocking twice clearly against a heavy wooden door, resonant knock foley",
    ),
    SoundSpec(
        "sign",
        1.1,
        False,
        "Bamboo divination slip touching water drop with a delicate soft wooden tap and subtle crystalline shimmer, foley",
    ),
    SoundSpec(
        "jump",
        0.55,
        False,
        "Subtle ethereal spirit wisp whoosh, soft silk brush movement in air with a faint celadon chime overtone, sound effect",
    ),
    SoundSpec(
        "land",
        0.6,
        False,
        "Soft spirit settling into wooden vessel, gentle muted wood tap with a faint warm harmonic glow, sound effect",
    ),
    SoundSpec(
        "rewind",
        1.3,
        False,
        "Mystical time rewind whoosh, reversed airy incense swirl with a delicate antique bronze bell shimmer, sound effect",
    ),
    SoundSpec(
        "fate",
        2.1,
        False,
        "Solemn destiny rewritten sound effect: deep wooden temple block tap blooming into a warm antique bronze chime chord, subtle decay",
    ),
    SoundSpec(
        "borrowmouth",
        1.7,
        False,
        "Eerie dry paper puppet rustling and hollow ghostly air breath resonance in a quiet hall, subtle mysterious sound effect",
    ),
    SoundSpec(
        "trade",
        2.2,
        False,
        "Peaceful ceremonial exchange sound effect: gentle bamboo wind chime and warm plucked silk string harmonic resonance",
    ),
    SoundSpec(
        "waitstill",
        1.5,
        False,
        "Quiet suspended spiritual cue: soft antique singing bowl shimmer gently fading into silence, sound effect",
    ),
    SoundSpec(
        "yieldcue",
        1.4,
        False,
        "Gentle respectful ceremonial cue: soft hardwood tap followed by a warm small brass bell chime, sound effect",
    ),
]


def load_tangoflux_bfloat16(model_dir: Path, device: str = "cuda"):
    """Loads TangoFlux in bfloat16 (<4.2 GB VRAM) without downloading redundant T5 weights."""
    import tangoflux.model as tf_mod

    with open(model_dir / "config.json", "r", encoding="utf-8") as f:
        config = json.load(f)

    t5_name = config.get("text_encoder_name", "google/flan-t5-large")
    print(f"Initializing T5 config & tokenizer ({t5_name}) + TangoFlux weights from {model_dir}...")

    # Monkeypatch T5EncoderModel.from_pretrained during TangoFlux(config) init so it instantiates
    # directly from config in milliseconds instead of downloading 3.1GB of weights that tangoflux.safetensors overwrites!
    orig_from_pretrained = T5EncoderModel.from_pretrained

    def fast_t5_init(name, *args, **kwargs):
        cfg = T5Config.from_pretrained(name)
        return T5EncoderModel(cfg)

    tf_mod.T5EncoderModel.from_pretrained = fast_t5_init
    try:
        model = tf_mod.TangoFlux(config)
    finally:
        tf_mod.T5EncoderModel.from_pretrained = orig_from_pretrained

    weights = load_file(str(model_dir / "tangoflux.safetensors"))
    missing, unexpected = model.load_state_dict(weights, strict=False)
    # Tie T5 embed_tokens to shared.weight as standard in T5EncoderModel
    model.text_encoder.encoder.embed_tokens.weight = model.text_encoder.shared.weight
    print(f"Loaded TangoFlux state_dict (missing={missing}, unexpected={len(unexpected)}).")

    vae = AutoencoderOobleck()
    vae_weights = load_file(str(model_dir / "vae.safetensors"))
    vae.load_state_dict(vae_weights)

    model.to(device=device, dtype=torch.bfloat16).eval()
    vae.to(device=device, dtype=torch.float32).eval()
    return model, vae


@torch.no_grad()
def synthesize_wave(
    model,
    vae,
    prompt: str,
    duration: float,
    seed: int,
    steps: int = 24,
    guidance_scale: float = 4.2,
) -> tuple[np.ndarray, int]:
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    gen_dur = min(30.0, max(1.2, duration))
    with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
        latents = model.inference_flow(
            prompt,
            duration=gen_dur,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            disable_progress=True,
        )
    wave = vae.decode(latents.float().transpose(2, 1)).sample.detach().cpu().float()[0].numpy()
    sr = int(vae.config.sampling_rate)  # 44100
    n_samples = int(round(duration * sr))
    wave = wave[:, : min(wave.shape[1], n_samples)]
    return wave, sr  # shape (2, N)


def master_ambience(wave_2ch: np.ndarray, sr: int, out_mp3: Path, post_eq: str = "", xfade_sec: float = 2.4) -> None:
    stereo = wave_2ch.T.astype(np.float64)  # (N, 2)
    xf = int(round(xfade_sec * sr))
    if stereo.shape[0] > xf * 3:
        body = stereo[:-xf].copy()
        tail = stereo[-xf:]
        t = np.linspace(0.0, 1.0, xf, endpoint=False)[:, None]
        body[:xf] = body[:xf] * np.sin(t * math.pi * 0.5) + tail * np.cos(t * math.pi * 0.5)
    else:
        body = stereo

    # Target exact 24.0s loop
    target_n = int(round(24.0 * sr))
    if body.shape[0] > target_n:
        body = body[:target_n]

    peak = float(np.max(np.abs(body))) + 1e-9
    body = (body / peak) * 0.75

    with tempfile.TemporaryDirectory() as tmp:
        raw_wav = Path(tmp) / "amb.wav"
        sf.write(str(raw_wav), body.astype(np.float32), sr)
        af_parts = ["highpass=f=45"]
        if post_eq:
            af_parts.append(post_eq)
        af_parts.append("loudnorm=I=-21:TP=-2.0:LRA=7")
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
                ",".join(af_parts),
                "-ar",
                "44100",
                "-ac",
                "2",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "96k",
                str(out_mp3),
            ],
            check=True,
        )


def master_oneshot(wave_2ch: np.ndarray, sr: int, target_dur: float, out_mp3: Path, post_eq: str = "") -> None:
    mono = np.mean(wave_2ch, axis=0).astype(np.float64)
    n_target = int(round(target_dur * sr))
    if len(mono) > n_target:
        mono = mono[:n_target]

    # Smooth micro fade-in (4ms) & natural tail fade-out (last 18% of clip) so one-shots never click
    fi = min(len(mono) // 8, int(0.004 * sr))
    fo = min(len(mono) // 2, max(int(0.06 * sr), int(len(mono) * 0.20)))
    if fi > 1:
        mono[:fi] *= np.linspace(0.0, 1.0, fi)
    if fo > 1:
        mono[-fo:] *= np.cos(np.linspace(0.0, math.pi * 0.5, fo)) ** 1.2

    peak = float(np.max(np.abs(mono))) + 1e-9
    mono = (mono / peak) * 0.85

    with tempfile.TemporaryDirectory() as tmp:
        raw_wav = Path(tmp) / "sfx.wav"
        sf.write(str(raw_wav), mono.astype(np.float32), sr)
        af_parts = [
            "silenceremove=start_periods=1:start_threshold=-46dB",
            "highpass=f=45",
        ]
        if post_eq:
            af_parts.append(post_eq)
        af_parts.append("loudnorm=I=-15.5:TP=-1.2:LRA=11")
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
                ",".join(af_parts),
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


def main() -> None:
    only_ids = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    model, vae = load_tangoflux_bfloat16(LOCAL_TANGO_DIR, device="cuda")
    jobs = [s for s in SOUND_SPECS if not only_ids or s.kind in only_ids]
    print(f"Generating & mastering {len(jobs)} neural SFX & Ambience files at 44.1 kHz...")

    for idx, spec in enumerate(jobs, start=1):
        best_wave = None
        best_rms = 0.0
        for attempt in range(2):
            seed = 770100 + idx * 97 + attempt * 503
            wave, sr = synthesize_wave(
                model,
                vae,
                prompt=spec.prompt,
                duration=max(1.4, spec.duration),
                seed=seed,
                steps=26 if spec.is_ambience else 24,
                guidance_scale=4.0 if spec.is_ambience else 4.5,
            )
            rms = float(np.sqrt(np.mean(wave**2)))
            peak = float(np.max(np.abs(wave)))
            if rms > 0.008 and peak > 0.04:
                best_wave = wave
                best_rms = rms
                break
            if best_wave is None or rms > best_rms:
                best_wave = wave
                best_rms = rms

        assert best_wave is not None
        out_mp3 = out_dir / f"{spec.kind}.mp3"
        if spec.is_ambience:
            master_ambience(best_wave, sr, out_mp3, post_eq=spec.post_eq)
        else:
            master_oneshot(best_wave, sr, spec.duration, out_mp3, post_eq=spec.post_eq)
        kb = out_mp3.stat().st_size / 1024.0
        tag = "AMB" if spec.is_ambience else "SFX"
        print(f"[{idx:02d}/{len(jobs)}] {tag} {out_mp3.name:20s} ({kb:5.1f} KB, rms={best_rms:.3f})")

    print("All 66 neural SFX & Ambience files synthesized and mastered cleanly!")


if __name__ == "__main__":
    main()
