import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import * as dotenv from 'dotenv';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env.local') });
dotenv.config({ path: path.join(ROOT, '.env') });

interface BgmJob {
  id: string;
  title: string;
  imageRel: string;
  prompt: string;
  loopSec: number;
}

interface VoiceJob {
  id: string;
  voice: string;
  style: string;
  text: string;
}

// Recurring 5-note fate motif unifying the entire soundtrack (like Ghost Trick's night motif):
// "G - A - E - D - G" in Qing-San-Liu, morphing to weeping Huo-Wu heavy-A in Ch4/Ch7/Dispel.
const BGM_JOBS: BgmJob[] = [
  {
    id: 'bgm_00_title',
    title: '溪尾夜引（标题与序幕）',
    imageRel: 'public/art/bg_realm.webp',
    loopSec: 44,
    prompt:
      'Instrumental only, strictly no vocals, no singing, no humming. ' +
      'Atmospheric Southern Chinese folk-noir mystery game title theme inspired by Ghost Trick and Chaoshan Xian-Shi chamber music. ' +
      '52 BPM nocturnal pulse. Subtle hypnotic plucked low guzheng/bass ostinato underneath a lonely, expressive Chaoshan yehu (coconut-shell bowed fiddle) and delicate bamboo-mallet yangqin dulcimer harmonics in Qing-San-Liu pentatonic mode. ' +
      'Misty rainy temple courtyard mood, deep wooden resonance, mysterious, poignant, clean studio acoustic recording, zero jump-scare impacts.',
  },
  {
    id: 'bgm_00_interlude',
    title: '水墨暗涌（水墨过场剧场）',
    imageRel: 'src/assets/images/interlude1_puddle_sedan_1796094636923.jpg',
    loopSec: 40,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Suspenseful ink-wash noir chamber interlude blending Masakazu Sugimori Ghost Trick-style muted bass ostinato with authentic Chaoshan erxian bowed silk string and sparse rosewood muyu woodblock tap. ' +
      '54 BPM, dark indigo nocturnal intrigue, secret knife in rainy alley, restrained chamber tension, intimate acoustic realism.',
  },
  {
    id: 'bgm_ch1_temple',
    title: '一炷香前（第一章 王爷宫埕）',
    imageRel: 'public/art/bg_spirit.webp',
    loopSec: 46,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Engaging puzzle investigation soundtrack in the spirit of Ghost Trick: Phantom Detective fused with traditional Chaoshan string-poem instruments (yangqin dulcimer, yehu bowed fiddle, plucked low sanxian/bass pulse). ' +
      '58 BPM steady gentle nocturnal groove that supports thinking during a 4-minute incense countdown, warm temple incense vs cool celadon spirit world, crisp plucked string transients and airy silk overtones.',
  },
  {
    id: 'bgm_ch2_street',
    title: '暗街旧影（第二章 溪尾老街）',
    imageRel: 'public/art/bg2_realm.webp',
    loopSec: 46,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Southern Chinese rainy old-street mystery puzzle theme. Syncopated low plucked bassline ostinato (Ghost Trick detective groove) paired with haunting Chaoshan erxian fiddle and crisp yangqin arpeggios in Zhong-San-Liu mode. ' +
      '60 BPM, wet stone flagstones, red paper lanterns, an unseen ninth pair of footsteps in puddles, eerie elegance without harsh jump-scares.',
  },
  {
    id: 'bgm_ch3_clan',
    title: '樟箱除名（第三章 陈氏宗祠）',
    imageRel: 'public/art/bg3a_realm.webp',
    loopSec: 46,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Solemn ancestral hall investigation music. Deep resonant low plucked zither pulse, mournful Chaoshan yehu cello-like bowed phrases, delicate porcelain teacup harmonics, and rare hollow temple woodblock taps. ' +
      '50 BPM, dusty camphor wood chests, a sixty-three-year-old family cover-up and torn clan registry, brooding psychological mystery.',
  },
  {
    id: 'bgm_ch4_bridge',
    title: '石桥借口（第四章 溪尾石桥 · 活五调）',
    imageRel: 'public/art/bg4_spirit.webp',
    loopSec: 48,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Deeply emotional Chaoshan Huo-Wu mode chamber piece with a gentle hypnotic river-ripple yangqin ostinato and weeping expressive bowed erxian/yehu melody with wide traditional pitch vibrato and sliding notes. ' +
      '52 BPM, stone bridge at midnight, listening to a misunderstood ghost who spent sixty-three years trying to save villagers, sorrowful beauty and empathy.',
  },
  {
    id: 'bgm_ch5_vigil',
    title: '长明守更（第五章 老爷宫守夜）',
    imageRel: 'public/art/bg5_realm.webp',
    loopSec: 48,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Intimate late-night temple vigil soundtrack. Warm flickering oil-lamp glow, gentle steady low plucked string heartbeat, tender Chaoshan yehu and yangqin duet, distant soft bronze temple bell resonance. ' +
      '50 BPM, quiet devotion, a younger brother guarding his comatose brother soul, bittersweet warmth amidst cold night wind.',
  },
  {
    id: 'bgm_ch6_dual',
    title: '青朱守灯（第六章 双魂守灯）',
    imageRel: 'src/assets/images/interlude3_dual_spirits_lamp_1795682566285.jpg',
    loopSec: 44,
    prompt:
      'Instrumental only, strictly no vocals, no singing, no rock drums. ' +
      'Focused dual-protagonist puzzle confrontation theme inspired by Ghost Trick Countdown tension using pure Chinese chamber instruments: agile interlocking yangqin hammered dulcimer ostinato, taut low plucked bass pulse, and two intertwining bowed fiddles (bright erxian and warm yehu) trading phrases. ' +
      '68 BPM crisp rhythmic drive, two spirits defending a sacred oil lamp in the dark hall, clever, urgent, refined.',
  },
  {
    id: 'bgm_ch7_storm63',
    title: '甲子雨桥（第七章 六十三年前）',
    imageRel: 'src/assets/images/interlude2_storm_gong_1796112219810.jpg',
    loopSec: 46,
    prompt:
      'Instrumental only, strictly no vocals, no singing, no modern percussion. ' +
      'Tragic time-travel climax chamber score set 63 years ago on a storm-lashed stone bridge. Urgent rolling yangqin tremolos and pulsing low strings beneath a soaring, heart-wrenching Chaoshan Huo-Wu erxian melody and deep bronze gong resonance. ' +
      '64 BPM, fate reversal across sixty-three years, heroic sacrifice of ordinary mortals mistaken for a deity.',
  },
  {
    id: 'bgm_08_orthodox',
    title: '西巷破晓（终章与正史结局 · 破晓苏醒）',
    imageRel: 'public/art/bg6_dawn.webp',
    loopSec: 52,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Luminous, tearful dawn reconciliation theme in Chaoshan Qing-San-Liu major pentatonic mode. Begins softly with solo yangqin harmonics as morning light touches an abandoned alley, blooming into a warm, humane duet of yehu fiddle and plucked guzheng/yangqin. ' +
      '52 BPM, red lanterns lighting up one by one at daybreak, sixty-three years of grief finally healed, gentle catharsis.',
  },
  {
    id: 'bgm_08_dispel',
    title: '化烟未归（驱散结局 · 化烟告别）',
    imageRel: 'src/assets/images/epilogue_dawn_dispel_1795684499079.jpg',
    loopSec: 46,
    prompt:
      'Instrumental only, strictly no vocals, no singing. ' +
      'Cold, solitary, unresolved bittersweet ending in Chaoshan Huo-Wu minor mode. Sparse isolated yangqin notes and a fragile, fading distant yehu bowed string that trails into misty morning air without resolving to the tonic. ' +
      '44 BPM, a soul dissolving into pale morning smoke, quiet farewell and lingering regret.',
  },
];

// Wuhe (《乌合之众》)-inspired atmospheric opening narrations & short Chaoshan-flavored character cut-in barks
const VOICE_JOBS: VoiceJob[] = [
  {
    id: 'vo_open_1',
    voice: 'Algenib',
    style:
      'Weathered elderly Southern Chinese / Chaoshan clan elder speaking hushed, solemn Mandarin with subtle Teochew cadence in a rainy ancestral temple at midnight, slow and atmospheric',
    text: '正月十五，溪尾村营老爷……连掷三个圣杯，今晚，重走西巷。',
  },
  {
    id: 'vo_open_2',
    voice: 'Charon',
    style:
      'Calm, slightly hushed young Southern Chinese narrator, quiet suspense and sudden realization, intimate close-mic',
    text: '竹棚上的主绳，明明是新的……却在掌心，一扯即断。',
  },
  {
    id: 'vo_open_3',
    voice: 'Charon',
    style: 'Hushed eerie nocturnal whisper, distant mystery in the rain, slow deliberate pacing',
    text: '灯架倒下那一瞬，雨幕外……怎么会有第二声轿铃？',
  },
  {
    id: 'vo_open_4',
    voice: 'Enceladus',
    style: 'Ethereal, quiet spirit-realm stillness, breathy and calm, otherworldly clarity',
    text: '再睁开眼，香灰停在半空……签筒里的竹签，已经湿了。',
  },
  {
    id: 'vo_open_5',
    voice: 'Algenib',
    style: 'Urgent yet hushed elderly temple keeper praying over an incense stick in the rain',
    text: '老爷保号……这炷香烧完之前，把该改的命，改过来。',
  },
  {
    id: 'vo_interlude_1',
    voice: 'Charon',
    style: 'Low noir suspense whisper, rainy Southern alley at midnight',
    text: '暗巷旧影……浅水洼里，多出了第九双草鞋。',
  },
  {
    id: 'vo_interlude_2',
    voice: 'Orus',
    style: 'Trembling superstitious panic under breath, tense and hushed',
    text: '三根绳都拦不住……绝不能让西巷的煞，过桥进村！',
  },
  {
    id: 'vo_interlude_3',
    voice: 'Algenib',
    style: 'Solemn weathered artisan ghost speaking across sixty-three years of rain, emotional and urgent',
    text: '后生仔，借你生魂的重量……随我跳进轿里！',
  },
  // Short 0.8-1.4s Ace Attorney / Wuhe style dramatic cut-in barks (Chaoshan folk flavor)
  {
    id: 'vo_bark_miaozhu',
    voice: 'Algenib',
    style: 'Startled elderly Chaoshan temple keeper exclamation, authentic folk piety, crisp and short',
    text: '大老爷保号！',
  },
  {
    id: 'vo_bark_liushu',
    voice: 'Gacrux',
    style: 'Resolute, commanding elderly Chaoshan procession elder calling out, short and dignified',
    text: '起轿——过桥！',
  },
  {
    id: 'vo_bark_lianshen',
    voice: 'Sulafat',
    style: 'Warm, caring Southern Chinese teahouse auntie with Teochew warmth, short exclamation',
    text: '胶己人，当心呐！',
  },
  {
    id: 'vo_bark_adi',
    voice: 'Puck',
    style: 'Startled, earnest teenage younger brother gasping in concern, short crisp call',
    text: '咦？这竹签——',
  },
  {
    id: 'vo_bark_ayong',
    voice: 'Alnilam',
    style: 'Sturdy young palanquin team leader calling out firmly in the rain, short',
    text: '扶稳轿杠！',
  },
  {
    id: 'vo_bark_xiaoying',
    voice: 'Kore',
    style: 'Sharp, alert young woman calling out a warning, crisp and brief',
    text: '且慢起轿！',
  },
  {
    id: 'vo_bark_keeper',
    voice: 'Orus',
    style: 'Startled, guilty superstitious middle-aged steward gasping sharply',
    text: '谁在那儿？！',
  },
  {
    id: 'vo_bark_shuisheng',
    voice: 'Fenrir',
    style: 'Panicked, cornered young villager blurting out defensively, short',
    text: '真不是我！',
  },
];

function resolveFfmpegExe(): string {
  try {
    const out = execFileSync(
      'python',
      ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],
      { encoding: 'utf8' },
    ).trim();
    if (out && fs.existsSync(out)) return out;
  } catch {
    // fallback to PATH
  }
  return 'ffmpeg';
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.webp') return 'image/webp';
  if (ext === '.png') return 'image/png';
  return 'image/jpeg';
}

function extractAudioBase64(interaction: unknown): string | null {
  const obj = interaction as {
    output_audio?: { data?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string }>;
    }>;
  };
  if (obj.output_audio?.data) return obj.output_audio.data;
  for (const step of obj.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'audio' && block.data) {
          return block.data;
        }
      }
    }
  }
  return null;
}

/**
 * Trims leading/trailing silence, extracts a clean musical body, folds a 2.8s cosine seamless loop
 * crossfade (tail -> head), and normalizes loudness to -17 LUFS / TP <= -1.2 dBTP.
 */
function masterBgmLoop(ffmpeg: string, rawFile: string, outMp3: string, targetSec: number): void {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yexun-lyria-'));
  const cleanWav = path.join(tmpDir, 'clean.wav');
  const loopedWav = path.join(tmpDir, 'looped.wav');
  try {
    const xfade = 2.8;
    const sliceDur = targetSec + xfade;
    // 1. Decode, strip leading dead silence, take `sliceDur` seconds from 2.0s in (skipping cold intro)
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        rawFile,
        '-af',
        `silenceremove=start_periods=1:start_threshold=-48dB,atrim=0:${sliceDur},asetpts=PTS-STARTPTS`,
        '-ar',
        '44100',
        '-ac',
        '2',
        cleanWav,
      ],
      { stdio: 'inherit' },
    );

    // 2. Seamless loop wrap via Python numpy cosine equal-power crossfade if > 12s, else direct
    execFileSync(
      'python',
      [
        '-c',
        `
import wave, math, sys
import numpy as np
inp, outp, xf_s = sys.argv[1], sys.argv[2], float(sys.argv[3])
with wave.open(inp, 'rb') as wf:
    sr = wf.getframerate()
    ch = wf.getnchannels()
    raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).reshape(-1, ch).astype(np.float64)
xf = int(round(xf_s * sr))
if raw.shape[0] > xf * 3:
    body = raw[:-xf].copy()
    tail = raw[-xf:]
    t = np.linspace(0.0, 1.0, xf, endpoint=False)[:, None]
    body[:xf] = body[:xf] * np.sin(t * math.pi * 0.5) + tail * np.cos(t * math.pi * 0.5)
else:
    body = raw
pcm = np.clip(body, -32767, 32767).astype(np.int16)
with wave.open(outp, 'wb') as wf:
    wf.setnchannels(ch)
    wf.setsampwidth(2)
    wf.setframerate(sr)
    wf.writeframes(pcm.tobytes())
`,
        cleanWav,
        loopedWav,
        String(xfade),
      ],
      { stdio: 'inherit' },
    );

    // 3. EBU R128 Loudness Master (-17 LUFS, TP -1.2 dBTP) -> 128k stereo MP3
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        loopedWav,
        '-af',
        'loudnorm=I=-17:TP=-1.2:LRA=9',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-codec:a',
        'libmp3lame',
        '-b:a',
        '128k',
        outMp3,
      ],
      { stdio: 'inherit' },
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function masterVoiceCue(ffmpeg: string, rawWav: string, outMp3: string): void {
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      rawWav,
      '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5:LRA=7,afade=t=out:st=8:d=0.25',
      '-ar',
      '44100',
      '-ac',
      '1',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '96k',
      outMp3,
    ],
    { stdio: 'inherit' },
  );
}

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.error(
      'ERROR: Missing GEMINI_API_KEY. Please set GEMINI_API_KEY in .env.local and re-run `npm run gen:audio`.',
    );
    process.exit(2);
  }

  const args = process.argv.slice(2);
  const onlyArg = args.find((a) => a.startsWith('--only='))?.split('=')[1];
  const trackFilter = args.find((a) => a.startsWith('--id='))?.split('=')[1];
  const runBgm = !onlyArg || onlyArg === 'bgm';
  const runTts = !onlyArg || onlyArg === 'tts';

  const ffmpeg = resolveFfmpegExe();
  const outDir = path.join(ROOT, 'public', 'audio');
  fs.mkdirSync(outDir, { recursive: true });

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });

  if (runBgm) {
    const jobs = trackFilter ? BGM_JOBS.filter((j) => j.id === trackFilter) : BGM_JOBS;
    console.log(`=== Generating ${jobs.length} BGM tracks with lyria-3.5 ===`);
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      const imgPath = path.join(ROOT, job.imageRel);
      const inputs: Array<Record<string, unknown>> = [{ type: 'text', text: job.prompt }];
      if (fs.existsSync(imgPath)) {
        inputs.push({
          type: 'image',
          mime_type: getMimeType(imgPath),
          data: fs.readFileSync(imgPath).toString('base64'),
        });
      }
      console.log(`[BGM ${i + 1}/${jobs.length}] Requesting ${job.id} — ${job.title}...`);
      const interaction = await client.interactions.create({
        model: 'lyria-3.5',
        input: inputs as never,
        store: false,
      });
      const b64 = extractAudioBase64(interaction);
      if (!b64) {
        throw new Error(`No audio returned by lyria-3.5 for ${job.id}`);
      }
      const tmpRaw = path.join(os.tmpdir(), `${job.id}_raw.mp3`);
      fs.writeFileSync(tmpRaw, Buffer.from(b64, 'base64'));
      const outMp3 = path.join(outDir, `${job.id}.mp3`);
      masterBgmLoop(ffmpeg, tmpRaw, outMp3, job.loopSec);
      fs.rmSync(tmpRaw, { force: true });
      const kb = (fs.statSync(outMp3).size / 1024).toFixed(1);
      console.log(`  ✓ Saved ${job.id}.mp3 (${kb} KB, seamless loop + -17 LUFS)`);
    }
  }

  if (runTts) {
    const jobs = trackFilter ? VOICE_JOBS.filter((j) => j.id === trackFilter) : VOICE_JOBS;
    console.log(`=== Generating ${jobs.length} Atmospheric Voice Cues with gemini-3.8-flash-tts ===`);
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      console.log(`[TTS ${i + 1}/${jobs.length}] Synthesizing ${job.id} (${job.voice})...`);
      const interaction = await client.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: job.text,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: job.style,
                  },
                ],
              },
            ],
          },
        ] as never,
        response_format: { type: 'audio' } as never,
        generation_config: {
          speech_config: [{ voice: job.voice }],
        } as never,
        store: false,
      });
      const b64 = extractAudioBase64(interaction);
      if (!b64) {
        throw new Error(`No audio returned by gemini-3.8-flash-tts for ${job.id}`);
      }
      const tmpWav = path.join(os.tmpdir(), `${job.id}_raw.wav`);
      fs.writeFileSync(tmpWav, Buffer.from(b64, 'base64'));
      const outMp3 = path.join(outDir, `${job.id}.mp3`);
      masterVoiceCue(ffmpeg, tmpWav, outMp3);
      fs.rmSync(tmpWav, { force: true });
      const kb = (fs.statSync(outMp3).size / 1024).toFixed(1);
      console.log(`  ✓ Saved ${job.id}.mp3 (${kb} KB)`);
    }
  }

  console.log('=== All requested Lyria 3.5 BGM & Gemini 3.8 TTS Voice Cues generated cleanly! ===');
}

main().catch((err) => {
  console.error('Generation failed:', err);
  process.exit(1);
});
