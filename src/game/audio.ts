import { AMBIENT_DB, FX_DB } from "./data";
import { moveToward } from "./types";

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

interface AmbChannel {
  kind: string;
  source: AudioBufferSourceNode | null;
  gain: GainNode;
  level: number;
  target: number;
}

interface BgmDeck {
  kind: string;
  source: AudioBufferSourceNode | null;
  gain: GainNode;
  level: number;
  target: number;
}

export const BGM_DB = -11.5;

export class YexunAudio {
  private ctx: AudioContext | null = null;
  private ambBus: GainNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private musBus: GainNode | null = null;
  private musFilter: BiquadFilterNode | null = null;
  private fxBus: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();

  private ambChannels: Record<"realm" | "spirit", AmbChannel | null> = {
    realm: null,
    spirit: null,
  };
  private bgmDecks: [BgmDeck | null, BgmDeck | null] = [null, null];
  private activeBgmSlot: 0 | 1 = 0;
  private desiredBgmKind: string | null = null;
  private musDuckTimer = 0;
  private musDialogueDuck = false;
  private ambOn = false;
  private desiredAmbKinds: Record<"realm" | "spirit", string> = {
    realm: "amb_realm",
    spirit: "amb_spirit",
  };
  private desiredAmbTargets: Record<"realm" | "spirit", number> = {
    realm: 0,
    spirit: 0,
  };

  public volMus = 0.75;
  public volAmb = 0.8;
  public volFx = 0.9;
  public volMute = false;
  /** Enables restrained character-coded folk-instrument cadence syllables during dialogue playback */
  public dialogueVoiceEnabled = true;
  private paused = false;
  private pageHidden = false;
  private previewSource: AudioBufferSourceNode | null = null;
  private previewGain: GainNode | null = null;
  private previewKind: string | null = null;
  private voiceCueSource: AudioBufferSourceNode | null = null;
  private voiceCueGain: GainNode | null = null;
  private missingOptionalCues = new Set<string>();
  private lastVoiceBarkMs = 0;
  private pendingPreloadKinds = new Set<string>();
  private threatPulseCd = 0.6;
  private urgencyPulseCd = 0.9;
  private folkNoteCd = 3.2;
  private folkStep = 0;
  private dawnChimeCd = 1.4;
  private dawnStep = 0;
  private lastSpiritHoverMs = 0;
  private lastFootstepMs = 0;
  private lastDialogueVoiceMs = 0;
  private scrollDragNodes: {
    src: AudioBufferSourceNode;
    inkBp: BiquadFilterNode;
    paperBp: BiquadFilterNode;
    woodBp: BiquadFilterNode;
    gain: GainNode;
    tearTriggered: boolean;
  } | null = null;
  private activeRollerSlideStop: (() => void) | null = null;

  /**
   * Routes a one-shot Web Audio effect through camera-relative stereo panning and gentle distance
   * low-pass air absorption before hitting the master fxBus (Item 6).
   */
  private createSpatialOutput(ctx: AudioContext, stereoPan = 0, distAtten = 1.0): AudioNode {
    if (!this.fxBus) return ctx.destination;
    const clampedPan = Math.max(-0.82, Math.min(0.82, stereoPan));
    const clampedAtten = Math.max(0.24, Math.min(1.0, distAtten));
    const needsPan = Math.abs(clampedPan) > 0.02 && typeof ctx.createStereoPanner === "function";
    const needsAtten = clampedAtten < 0.97;
    if (!needsPan && !needsAtten) return this.fxBus;

    let head: AudioNode = this.fxBus;
    if (needsPan) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clampedPan;
      panner.connect(head);
      head = panner;
    }
    if (needsAtten) {
      const attenGain = ctx.createGain();
      attenGain.gain.value = clampedAtten;
      attenGain.connect(head);
      const airLpf = ctx.createBiquadFilter();
      airLpf.type = "lowpass";
      // Far off-center sounds soften naturally via high-frequency air rolloff (2.2kHz..11kHz)
      airLpf.frequency.value = 2200 + clampedAtten * clampedAtten * 9000;
      airLpf.Q.value = 0.7;
      airLpf.connect(attenGain);
      head = airLpf;
    }
    return head;
  }

  private shouldSuspend(): boolean {
    // Only hard-suspend Web Audio when browser tab is hidden/locked; UI pause uses velvety lowpass veil + ducking
    return this.pageHidden;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.ambBus = this.ctx.createGain();
      this.ambFilter = this.ctx.createBiquadFilter();
      this.ambFilter.type = "lowpass";
      this.ambFilter.frequency.value = 14000;
      this.ambFilter.Q.value = 0.85;
      this.musBus = this.ctx.createGain();
      this.musFilter = this.ctx.createBiquadFilter();
      this.musFilter.type = "lowpass";
      this.musFilter.frequency.value = 16000;
      this.musFilter.Q.value = 0.7;
      this.fxBus = this.ctx.createGain();
      this.ambBus.connect(this.ambFilter);
      this.ambFilter.connect(this.ctx.destination);
      this.musBus.connect(this.musFilter);
      this.musFilter.connect(this.ctx.destination);
      this.fxBus.connect(this.ctx.destination);
      this.applyVolumes(true);
    }
    if (this.ctx.state === "suspended" && !this.shouldSuspend()) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended" && !this.shouldSuspend()) {
      ctx.resume().catch(() => {});
    }
    if (this.ambOn) {
      this.syncAmbSources();
    }
    if (this.desiredBgmKind) {
      this.syncBgmDeck();
    }
    if (this.pendingPreloadKinds.size > 0) {
      const queued = Array.from(this.pendingPreloadKinds);
      this.pendingPreloadKinds.clear();
      this.preloadSounds(queued);
    }
  }

  public applyVolumes(immediate = false): void {
    if (!this.ambBus || !this.fxBus) return;
    const pauseDuck = this.paused ? (this.previewKind ? 0.08 : 0.42) : 1.0;
    const musPauseDuck = this.paused ? (this.previewKind ? 0.05 : 0.48) : 1.0;
    const musTransientDuck = this.musDuckTimer > 0 ? 0.46 : this.musDialogueDuck ? 0.68 : 1.0;
    const ambVal = (this.volMute || this.volAmb <= 0.001 ? 0 : this.volAmb) * pauseDuck;
    const musVal = (this.volMute || this.volMus <= 0.001 ? 0 : this.volMus) * musPauseDuck * musTransientDuck;
    const fxVal = this.volMute || this.volFx <= 0.001 ? 0 : this.volFx;
    const isBgmPreview = Boolean(this.previewKind && this.previewKind.startsWith("bgm_"));
    const basePreviewVol = isBgmPreview ? this.volMus : this.volAmb;
    const previewVal =
      this.volMute || basePreviewVol <= 0.001 ? 0 : Math.max(0.28, basePreviewVol) * 0.88;
    if (this.ctx && !immediate && typeof this.ambBus.gain.setTargetAtTime === "function") {
      const now = this.ctx.currentTime;
      this.ambBus.gain.setTargetAtTime(ambVal, now, 0.032);
      if (this.musBus) {
        this.musBus.gain.setTargetAtTime(musVal, now, 0.065);
      }
      this.fxBus.gain.setTargetAtTime(fxVal, now, 0.024);
      if (this.previewGain) {
        this.previewGain.gain.setTargetAtTime(previewVal, now, 0.04);
      }
    } else {
      this.ambBus.gain.value = ambVal;
      if (this.musBus) {
        this.musBus.gain.value = musVal;
      }
      this.fxBus.gain.value = fxVal;
      if (this.previewGain) {
        this.previewGain.gain.value = previewVal;
      }
    }
  }

  private syncSuspendState(): void {
    if (!this.ctx) return;
    if (this.shouldSuspend()) {
      if (this.ctx.state !== "suspended") {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  private syncPauseVeil(): void {
    this.applyVolumes();
    if (this.ctx && this.ctx.state === "running") {
      const now = this.ctx.currentTime;
      if (this.ambFilter) {
        if (this.paused) {
          // Velvety muffled street acoustics while Pause Modal or Codex Drawer is open
          this.ambFilter.frequency.setTargetAtTime(520, now, 0.07);
          this.ambFilter.Q.setTargetAtTime(0.65, now, 0.07);
        } else {
          this.ambFilter.frequency.setTargetAtTime(14000, now, 0.09);
          this.ambFilter.Q.setTargetAtTime(0.82, now, 0.09);
        }
      }
      if (this.musFilter) {
        this.musFilter.frequency.setTargetAtTime(this.paused ? 950 : 16000, now, 0.08);
      }
    }
  }

  public setPaused(v: boolean): void {
    this.paused = v;
    if (!v && this.previewKind) {
      this.stopSoundscapePreview();
    }
    this.syncPauseVeil();
    this.syncSuspendState();
  }

  public setPageHidden(hidden: boolean): void {
    this.pageHidden = hidden;
    this.syncSuspendState();
  }

  public getSoundscapePreviewKind(): string | null {
    return this.previewKind;
  }

  /** Auditions a chapter ambience or BGM loop cleanly inside the Codex Soundscape Jukebox */
  public startSoundscapePreview(kind: string): void {
    this.unlock();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.previewKind === kind) {
      this.stopSoundscapePreview();
      return;
    }
    this.stopSoundscapePreview(true);
    this.previewKind = kind;
    this.applyVolumes();

    void this.loadBuffer(kind).then((buf) => {
      if (!buf || !this.ctx || this.previewKind !== kind) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = this.ctx.createGain();
      const baseVol = kind.startsWith("bgm_") ? this.volMus : this.volAmb;
      const targetVol = this.volMute || baseVol <= 0.001 ? 0 : Math.max(0.28, baseVol) * 0.88;
      const now = this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.setTargetAtTime(targetVol, now, 0.08);
      src.connect(g);
      g.connect(this.ctx.destination);
      try {
        src.start();
        this.previewSource = src;
        this.previewGain = g;
      } catch {
        // Ignore if suspended
      }
    });
  }

  public stopSoundscapePreview(silentRestore = false): void {
    this.previewKind = null;
    if (this.previewGain && this.ctx) {
      const g = this.previewGain;
      const src = this.previewSource;
      const now = this.ctx.currentTime;
      try {
        g.gain.setTargetAtTime(0.0001, now, 0.035);
        window.setTimeout(() => {
          try {
            src?.stop();
            src?.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        }, 160);
      } catch {
        try {
          src?.stop();
        } catch {
          // ignore
        }
      }
    } else if (this.previewSource) {
      try {
        this.previewSource.stop();
        this.previewSource.disconnect();
      } catch {
        // ignore
      }
    }
    this.previewSource = null;
    this.previewGain = null;
    if (!silentRestore) {
      this.applyVolumes();
    }
  }

  /** Plays a crisp Chaoshan folk instrument sample inside Codex Soundscape Jukebox even while paused */
  public playSoundscapeSample(kind: string): void {
    this.unlock();
    this.playFx(kind, FX_DB - 1.5, 1.0, 0, 1.0);
  }

  /** Pre-decodes a chapter's key ambience & SFX buffers gently during idle time once audio is unlocked. */
  public preloadSounds(kinds: string[]): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      for (const k of kinds) this.pendingPreloadKinds.add(k);
      return;
    }
    const toLoad = kinds.filter((k) => !this.buffers.has(k) && !this.loading.has(k));
    if (toLoad.length === 0) return;

    const kick = () => {
      for (const kind of toLoad) {
        void this.loadBuffer(kind);
      }
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
    if (typeof ric === "function") {
      ric(kick, { timeout: 1200 });
    } else {
      window.setTimeout(kick, 180);
    }
  }

  public dispose(): void {
    this.pendingPreloadKinds.clear();
    this.stopSoundscapePreview(true);
    this.stopAmbience();
    this.stopBgm();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.ambBus = null;
      this.ambFilter = null;
      this.musBus = null;
      this.musFilter = null;
      this.fxBus = null;
    }
  }

  private async loadBuffer(kind: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(kind)) return this.buffers.get(kind)!;
    if (this.loading.has(kind)) return this.loading.get(kind)!;
    const ctx = this.ensureContext();
    if (!ctx) return null;

    const rawBase =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
    const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const p = fetch(`${base}audio/${kind}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : fetch(`${base}audio/${kind}.wav`).then((r2) => (r2.ok ? r2.arrayBuffer() : null))))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.buffers.set(kind, buf);
        this.loading.delete(kind);
        return buf;
      })
      .catch(() => {
        this.loading.delete(kind);
        return null;
      });
    this.loading.set(kind, p);
    return p;
  }

  public playFx(kind: string, db: number = FX_DB, pitch = 1.0, stereoPan = 0, distAtten = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    if (kind === "boom" || kind === "crackers" || kind === "gong" || kind === "deepgong") {
      this.musDuckTimer = Math.max(this.musDuckTimer, 0.45);
      this.applyVolumes();
    }
    const gainVal = dbToLinear(db);
    this.loadBuffer(kind).then((buf) => {
      if (!buf || !this.ctx || !this.fxBus) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = pitch;
      const g = this.ctx.createGain();
      g.gain.value = gainVal;
      const out = this.createSpatialOutput(this.ctx, stereoPan, distAtten);
      src.connect(g);
      g.connect(out);
      try {
        src.start();
      } catch {
        // ignore if suspended
      }
    });
  }

  /**
   * Plays a spatialized one-shot SFX with subtle organic pitch micro-variation so repeated
   * prop actions never sound mechanical, while keeping playbackRate safely clamped.
   */
  public playSpatialFx(
    kind: string,
    db: number = FX_DB,
    stereoPan = 0,
    distAtten = 1.0,
    pitchJitter = 0.025,
    basePitch = 1.0,
  ): void {
    const jitter = pitchJitter > 0 ? (Math.random() * 2 - 1) * pitchJitter : 0;
    const safePitch = Math.max(0.75, Math.min(1.25, basePitch + jitter));
    this.playFx(kind, db, safePitch, stereoPan, distAtten);
  }

  public playAnswer(kind: string, stereoPan = 0, distAtten = 1.0): void {
    this.playSpatialFx(`answer_${kind}`, FX_DB, stereoPan, distAtten, 0.02);
  }

  public playBoom(stereoPan = 0, distAtten = 1.0): void {
    this.playSpatialFx("boom", -1.0, stereoPan, distAtten, 0.015);
  }

  public playGong(db: number = FX_DB, pitch = 1.0, stereoPan = 0, distAtten = 1.0): void {
    this.playSpatialFx("gong", db, stereoPan, distAtten, 0.018, pitch);
  }

  /**
   * Restrained low-incense countdown wooden muyu / night-watch drum (更鼓) / bamboo clapper (梆子) pulse
   * when remaining time <= 30s. Softly conveys urgency in Living Realm without breaking nocturnal stillness.
   */
  public playIncenseUrgencyPulse(urgency01: number): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;
    const u = Math.max(0, Math.min(1, urgency01));
    if (u <= 0.01) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const db = -20.5 + u * 6.8;
    const gainLevel = dbToLinear(db) * 0.56;

    // 1) Warm hollow temple woodblock / muyu pulse
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const lpf = ctx.createBiquadFilter();
    osc.type = "triangle";
    const startHz = 138 + u * 24;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(84 + u * 10, now + 0.075);

    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(420 + u * 260, now);
    lpf.Q.value = 1.4;

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(lpf);
    lpf.connect(bodyGain);
    bodyGain.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + 0.15);

    // 2) Deep Chaoshan night-watch drum (更鼓) membrane swell when <= ~23s remain
    if (u > 0.22) {
      const drumMix = Math.min(1, (u - 0.22) / 0.78);
      const drumBeats: Array<[number, number, number]> =
        u > 0.72
          ? [
              [0.0, 82, 1.0],
              [0.165, 68, 0.58],
            ]
          : [[0.0, 80, 1.0]];
      for (const [offset, baseHz, mult] of drumBeats) {
        const t0 = now + offset;
        const drumOsc = ctx.createOscillator();
        const drumLpf = ctx.createBiquadFilter();
        const drumGain = ctx.createGain();
        drumOsc.type = "sine";
        drumOsc.frequency.setValueAtTime(baseHz + drumMix * 8, t0);
        drumOsc.frequency.exponentialRampToValueAtTime(46, t0 + 0.18);
        drumLpf.type = "lowpass";
        drumLpf.frequency.setValueAtTime(190 + drumMix * 60, t0);
        drumGain.gain.setValueAtTime(0.0001, t0);
        drumGain.gain.linearRampToValueAtTime(gainLevel * 0.72 * drumMix * mult, t0 + 0.012);
        drumGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.21);
        drumOsc.connect(drumLpf);
        drumLpf.connect(drumGain);
        drumGain.connect(this.fxBus);
        drumOsc.start(t0);
        drumOsc.stop(t0 + 0.23);
      }
    }

    // 3) Subtle crisp dry-wood knock / bamboo clapper (梆子) transient at high urgency
    if (u > 0.35) {
      const clapperMix = (u - 0.35) / 0.65;
      const tap = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tap.type = "sine";
      tap.frequency.setValueAtTime(520 + u * 110, now);
      tap.frequency.exponentialRampToValueAtTime(290, now + 0.028);
      tapGain.gain.setValueAtTime(0.0001, now);
      tapGain.gain.linearRampToValueAtTime(gainLevel * 0.24 * clapperMix, now + 0.003);
      tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      tap.connect(tapGain);
      tapGain.connect(this.fxBus);
      tap.start(now);
      tap.stop(now + 0.045);

      // Final ~12s: delicate echoing bamboo clapper flick (梆子回响)
      if (u > 0.58) {
        const echoT = now + 0.14;
        const echoMix = (u - 0.58) / 0.42;
        const clp = ctx.createOscillator();
        const clpGain = ctx.createGain();
        clp.type = "triangle";
        clp.frequency.setValueAtTime(740 + echoMix * 80, echoT);
        clp.frequency.exponentialRampToValueAtTime(460, echoT + 0.022);
        clpGain.gain.setValueAtTime(0.0001, echoT);
        clpGain.gain.linearRampToValueAtTime(gainLevel * 0.17 * echoMix, echoT + 0.0025);
        clpGain.gain.exponentialRampToValueAtTime(0.0001, echoT + 0.03);
        clp.connect(clpGain);
        clpGain.connect(this.fxBus);
        clp.start(echoT);
        clp.stop(echoT + 0.038);
      }
    }
  }

  /**
   * Restrained character-coded Chaoshan folk-instrument dialogue cadence syllable (Item 7).
   * Matches each character's identity (muyu woodblock, bamboo clapper, plucked silk string, clay tap)
   * with subtle punctuation inflection ('question' gentle rise, 'exclaim' crisp clarity) and stereo pan.
   */
  public playDialogueSyllable(
    speakerCid: string,
    ch: string,
    opts?: {
      spirit?: boolean;
      stereoPan?: number;
      inflection?: "normal" | "question" | "exclaim";
      emotion?: "calm" | "urgent" | "twist";
      immersive?: boolean;
      speedRatio?: number;
    },
  ): void {
    if (!this.dialogueVoiceEnabled || this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - this.lastDialogueVoiceMs < 46) return;
    this.lastDialogueVoiceMs = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const spirit = Boolean(opts?.spirit);
    const inflection = opts?.inflection ?? "normal";
    const emotion = opts?.emotion ?? "calm";
    const immersive = Boolean(opts?.immersive);
    const speedRatio = Math.max(0.35, Math.min(1.4, opts?.speedRatio ?? 1.0));
    const charHash = ch ? ch.charCodeAt(0) : 17;
    // Pentatonic-biased micro-detune around character's natural Chaoshan instrument register
    const pentaSteps = [0.94, 1.0, 1.06, 1.12, 1.0];
    const stepMult = pentaSteps[charHash % pentaSteps.length];

    let baseHz = 252;
    let wave: OscillatorType = "triangle";
    let decaySec = 0.062;
    let harmonicRatio = 2.0;
    let harmonicMix = 0.18;
    let lpfHz = 1480;
    let gainPeak = 0.034;

    if (["miaozhu", "liushu", "laobo", "master", "elder", "patrol"].includes(speakerCid)) {
      // Warm resonant temple woodblock (muyu) register for elders & temple keeper
      baseHz = 192;
      wave = "sine";
      decaySec = 0.074;
      harmonicRatio = 1.5;
      harmonicMix = 0.24;
      lpfHz = 1120;
      gainPeak = 0.04;
    } else if (["acheng"].includes(speakerCid)) {
      // Airy celadon-jade harmonic for Ah-Cheng (spirit lantern bearer)
      baseHz = 362;
      wave = "sine";
      decaySec = 0.076;
      harmonicRatio = 2.0;
      harmonicMix = 0.2;
      lpfHz = 1860;
      gainPeak = 0.03;
    } else if (["chenazao", "backview"].includes(speakerCid)) {
      // Antique solemn low-mid paper-craft artisan & old wooden clapper resonance
      baseHz = 216;
      wave = "triangle";
      decaySec = 0.082;
      harmonicRatio = 1.498;
      harmonicMix = 0.22;
      lpfHz = 1220;
      gainPeak = 0.036;
    } else if (["xiaoying"].includes(speakerCid)) {
      // Crisp spirited Yingge bamboo mallet (英歌竹槌) register
      baseHz = 388;
      wave = "triangle";
      decaySec = 0.05;
      harmonicRatio = 2.03;
      harmonicMix = 0.19;
      lpfHz = 2180;
      gainPeak = 0.03;
    } else if (["ayong", "member_a", "member_b"].includes(speakerCid)) {
      // Grounded sturdy Chaoshan drum-rim timber register
      baseHz = 182;
      wave = "triangle";
      decaySec = 0.064;
      harmonicRatio = 1.58;
      harmonicMix = 0.17;
      lpfHz = 1080;
      gainPeak = 0.038;
    } else if (["keeper"].includes(speakerCid)) {
      // Tense guarded low plucked string with slight metallic pinch for the culprit steward
      baseHz = 164;
      wave = "sawtooth";
      decaySec = 0.066;
      harmonicRatio = 2.38;
      harmonicMix = 0.14;
      lpfHz = 960;
      gainPeak = 0.025;
    } else if (["adi", "child", "boy"].includes(speakerCid)) {
      // Crisp youthful bamboo-clapper (zhuban) register
      baseHz = 424;
      wave = "triangle";
      decaySec = 0.048;
      harmonicRatio = 2.02;
      harmonicMix = 0.16;
      lpfHz = 2150;
      gainPeak = 0.028;
    } else if (["lianshen", "apo", "laopo", "woman", "mother"].includes(speakerCid)) {
      // Rounded warm ceramic teacup & sandalwood register
      baseHz = 294;
      wave = "sine";
      decaySec = 0.068;
      harmonicRatio = 1.5;
      harmonicMix = 0.15;
      lpfHz = 1420;
      gainPeak = 0.032;
    } else if (["wenren", "doctor", "scholar", "clerk"].includes(speakerCid)) {
      // Refined plucked guqin silk-string harmonic
      baseHz = 334;
      wave = "triangle";
      decaySec = 0.078;
      harmonicRatio = 2.0;
      harmonicMix = 0.22;
      lpfHz = 1750;
      gainPeak = 0.03;
    } else if (["shuisheng", "xishu", "dengjiang", "ferryman", "fisherman", "boatman", "carpenter"].includes(speakerCid)) {
      // Dry hollow bamboo-reed & craft timber cadence
      baseHz = 242;
      wave = "triangle";
      decaySec = 0.058;
      harmonicRatio = 1.62;
      harmonicMix = 0.16;
      lpfHz = 1280;
      gainPeak = 0.034;
    }

    const emotionPitch = emotion === "twist" ? 0.96 : emotion === "urgent" ? 1.055 : 1.0;
    const f0 = baseHz * stepMult * emotionPitch * (spirit ? 0.94 : 1.0);
    const fEnd =
      inflection === "question"
        ? f0 * 1.18
        : inflection === "exclaim"
          ? f0 * 1.05
          : f0 * 0.91;
    const speedAtten = Math.max(0.64, Math.min(1.16, (immersive ? 1.1 : 0.96) / Math.sqrt(speedRatio)));
    const emotionGain = emotion === "twist" ? 1.22 : emotion === "urgent" ? 1.15 : 1.0;
    // Boosted Ghost Trick-style crisp presence so every character's voice texture reads clearly
    const level = gainPeak * 1.55 * speedAtten * emotionGain * (inflection === "exclaim" ? 1.24 : 1.0);

    const out = this.createSpatialOutput(ctx, opts?.stereoPan ?? 0, 1.0);
    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(
      (spirit ? lpfHz * 1.08 : lpfHz * 1.48) * (emotion === "twist" ? 1.15 : 1.0),
      now,
    );
    lpf.Q.value = emotion === "twist" ? 1.55 : inflection === "exclaim" ? 1.35 : 1.12;
    lpf.connect(out);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(85, fEnd), now + decaySec);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.0035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);
    osc.connect(g);
    g.connect(lpf);
    osc.start(now);
    osc.stop(now + decaySec + 0.02);

    // Shu Takumi-style crisp 3ms consonant articulation transient (wood/jade/bamboo bite)
    const bite = ctx.createOscillator();
    const biteG = ctx.createGain();
    bite.type = "triangle";
    const biteHz = Math.min(3200, f0 * (inflection === "exclaim" ? 3.4 : 2.7));
    bite.frequency.setValueAtTime(biteHz, now);
    bite.frequency.exponentialRampToValueAtTime(Math.max(180, f0 * 1.1), now + 0.012);
    biteG.gain.setValueAtTime(0.0001, now);
    biteG.gain.linearRampToValueAtTime(level * (inflection === "exclaim" ? 0.58 : 0.36), now + 0.0018);
    biteG.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    bite.connect(biteG);
    biteG.connect(out);
    bite.start(now);
    bite.stop(now + 0.018);

    // Subtle wooden/silk overtone body
    const ov = ctx.createOscillator();
    const og = ctx.createGain();
    ov.type = "sine";
    ov.frequency.setValueAtTime(f0 * harmonicRatio, now);
    ov.frequency.exponentialRampToValueAtTime(Math.max(120, fEnd * harmonicRatio), now + decaySec * 0.72);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(level * harmonicMix, now + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, now + decaySec * 0.72);
    ov.connect(og);
    og.connect(lpf);
    ov.start(now);
    ov.stop(now + decaySec + 0.015);
  }

  /**
   * Ghost Trick × Chaoshan Opera corner witness cut-in sting:
   * - 'startled': crisp bamboo clapper double-snap + taut string glint
   * - 'urgent': driving rapid muyu/drum-rim alert
   * - 'relieved': warm rising Chaoshan bronze bell fifth
   */
  public playWitnessCutInSting(
    mood: "startled" | "relieved" | "urgent" = "startled",
    stereoPan = 0,
  ): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const out = this.createSpatialOutput(ctx, stereoPan, 1.0);

    const notes =
      mood === "relieved"
        ? [392.0, 587.33]
        : mood === "urgent"
          ? [329.63, 440.0]
          : [523.25, 783.99];
    notes.forEach((hz, idx) => {
      const t0 = now + idx * (mood === "relieved" ? 0.055 : 0.032);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = mood === "relieved" ? "sine" : "triangle";
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(
        mood === "startled" ? hz * 1.08 : hz * 0.96,
        t0 + 0.14,
      );
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.058 : 0.048, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (mood === "relieved" ? 0.28 : 0.16));
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  /** Smoothly stops any active optional voice cue (e.g. when skipping an opening or interlude panel). */
  public stopVoiceCue(): void {
    if (!this.voiceCueSource) return;
    const src = this.voiceCueSource;
    const g = this.voiceCueGain;
    this.voiceCueSource = null;
    this.voiceCueGain = null;
    if (g && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        g.gain.setTargetAtTime(0.0001, now, 0.025);
        window.setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        }, 90);
        return;
      } catch {
        // fallback below
      }
    }
    try {
      src.stop();
      src.disconnect();
      g?.disconnect();
    } catch {
      // ignore
    }
  }

  /**
   * Wuhe (《乌合之众》)-inspired scene-specific emotional voiceover & witness cut-in player.
   * Gracefully skips if the optional `/audio/vo_*.mp3` asset has not been generated yet,
   * stops any prior voice cue cleanly on panel skip, and gently ducks BGM while speaking.
   */
  public tryPlayOptionalVoiceCue(
    cueKind: string,
    stereoPan = 0,
    db = -2.0,
    isCutIn = false,
  ): void {
    if (!this.dialogueVoiceEnabled || this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (typeof window === "undefined") return;
    if (this.missingOptionalCues.has(cueKind)) return;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (isCutIn && nowMs - this.lastVoiceBarkMs < 750) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    if (isCutIn) this.lastVoiceBarkMs = nowMs;

    this.stopVoiceCue();

    void this.loadBuffer(cueKind).then((buf) => {
      if (!buf) {
        this.missingOptionalCues.add(cueKind);
        return;
      }
      if (!this.ctx || !this.fxBus || this.paused || this.volMute) return;
      this.musDuckTimer = Math.max(this.musDuckTimer, Math.min(4.8, buf.duration * 0.92));
      this.applyVolumes();
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.value = dbToLinear(db);
      const out = this.createSpatialOutput(this.ctx, stereoPan, 1.0);
      src.connect(g);
      g.connect(out);
      try {
        src.start();
        this.voiceCueSource = src;
        this.voiceCueGain = g;
      } catch {
        // ignore
      }
    });
  }

  /** Subtle woodblock/paper tap dynamically weighted to dialogue character cadence */
  public playUiTick(
    spirit = false,
    options?: { speedRatio?: number; immersive?: boolean; emphasis?: number },
  ): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const speedRatio = Math.max(0.25, Math.min(1.5, options?.speedRatio ?? 1.0));
    const immersive = Boolean(options?.immersive);
    const emphasis = Math.max(0.6, Math.min(1.3, options?.emphasis ?? 1.0));

    // Slower text -> warmer lower pitch, longer gentle resonance, slightly fuller presence
    // Faster text -> lighter, shorter, higher tap so rapid characters stay crisp and uncrowded
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = immersive ? "sine" : "triangle";

    const realmBase = spirit ? 640 : 470;
    const pitchWeight = immersive ? 0.78 + 0.16 * speedRatio : 0.86 + 0.22 * speedRatio;
    const jitter = (Math.random() - 0.5) * (immersive ? 24 : 42);
    const startFreq = realmBase * pitchWeight + jitter;
    const decaySec = immersive
      ? 0.052 + (1.0 - Math.min(1, speedRatio)) * 0.022
      : 0.026 + (1.0 - Math.min(1, speedRatio)) * 0.018;
    const peakGain =
      (immersive ? 0.048 : 0.028 + (1.0 - Math.min(1, speedRatio)) * 0.016) * emphasis;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * (immersive ? 0.72 : 0.62), now + decaySec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + (immersive ? 0.007 : 0.004));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec + 0.006);
    osc.connect(gain);
    gain.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + decaySec + 0.01);

    // Subtle wooden overtone in immersive slow-reading mode
    if (immersive) {
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = "triangle";
      sub.frequency.setValueAtTime(startFreq * 0.5, now);
      sub.frequency.exponentialRampToValueAtTime(startFreq * 0.36, now + decaySec * 0.85);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(peakGain * 0.42, now + 0.006);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec * 0.9);
      sub.connect(subGain);
      subGain.connect(this.fxBus);
      sub.start(now);
      sub.stop(now + decaySec);
    }
  }

  /** Soft xuan-paper page rustle when opening or switching Codex tabs */
  public playPageTurn(direction: 1 | -1 = 1): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const dur = 0.16;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // Asymmetric paper-lift & settle envelope matching visual curl curve
      const env = Math.pow(Math.sin(t * Math.PI), 0.78) * (1 - t * 0.28);
      data[i] = (Math.random() * 2 - 1) * env * 0.36;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const startFreq = direction >= 0 ? 1720 : 1460;
    const endFreq = direction >= 0 ? 860 : 760;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    filter.Q.value = 1.35;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.115, now + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.fxBus);
    src.start(now);
  }

  /** Restrained two-tone bronze/jade chime when unlocking clues, lore, or achievements */
  public playClueChime(): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 pentatonic resonance
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(this.fxBus!);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  /** Crisp mulberry Xuan-paper seam tear transient with pull-speed pitch modulation */
  public playScrollSealTear(speedNorm = 0.5): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== "running") return;

    const now = ctx.currentTime;
    const v = Math.max(0, Math.min(1, speedNorm));
    const rate = 0.78 + v * 0.88;
    const tearDur = 0.135;
    const tearLen = Math.floor(ctx.sampleRate * tearDur);
    const tearBuf = ctx.createBuffer(2, tearLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = tearBuf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < tearLen; i++) {
        const u = i / tearLen;
        const baseEnv = Math.pow(1 - u, 1.85) * Math.min(1, u * 26);
        const fiberPulse =
          Math.sin(u * 46 + ch * 1.4) > 0.35 || Math.random() < 0.045 ? 1.55 : 0.42;
        const white = Math.random() * 2 - 1;
        const crisp = white - prev * 0.52;
        prev = white;
        out[i] = crisp * baseEnv * fiberPulse * 0.34;
      }
    }
    const tearSrc = ctx.createBufferSource();
    tearSrc.buffer = tearBuf;
    tearSrc.playbackRate.setValueAtTime(rate, now);

    const tearHp = ctx.createBiquadFilter();
    tearHp.type = "highpass";
    tearHp.frequency.setValueAtTime(1180 + v * 480, now);

    const tearBp = ctx.createBiquadFilter();
    tearBp.type = "bandpass";
    tearBp.Q.value = 1.9;
    tearBp.frequency.setValueAtTime(2150 * rate, now);
    tearBp.frequency.exponentialRampToValueAtTime(Math.min(7200, 3900 * rate), now + 0.065);
    tearBp.frequency.exponentialRampToValueAtTime(2600 * rate, now + tearDur);

    const tearGain = ctx.createGain();
    tearGain.gain.setValueAtTime(0.0001, now);
    tearGain.gain.linearRampToValueAtTime(0.075 + v * 0.042, now + 0.012);
    tearGain.gain.exponentialRampToValueAtTime(0.0001, now + tearDur);

    tearSrc.connect(tearHp);
    tearHp.connect(tearBp);
    tearBp.connect(tearGain);
    tearGain.connect(this.fxBus);
    tearSrc.start(now);
  }

  /** Begin continuous velocity-sensitive Xuan-paper & wet ink-brush drag foley */
  public startScrollDragSound(): void {
    this.stopScrollDragSound("cancel", 0);
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const dur = 1.6;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    const fadeSamples = Math.floor(ctx.sampleRate * 0.06);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lpState = 0;
      const stereoPhase = ch === 0 ? 0 : 0.48;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const bristle =
          0.74 +
          0.18 * Math.sin(t * Math.PI * 16 + stereoPhase) +
          0.08 * Math.sin(t * Math.PI * 42 + stereoPhase * 1.9);
        const raw = Math.random() * 2 - 1;
        lpState = lpState * 0.64 + raw * 0.36;
        data[i] = (raw * 0.52 + lpState * 0.76) * bristle * 0.34;
      }
      // Seamless loop boundary crossfade so dragging never clicks
      for (let i = 0; i < fadeSamples; i++) {
        const k = i / fadeSamples;
        const tailIdx = len - fadeSamples + i;
        const blended = data[i] * k + data[tailIdx] * (1 - k);
        data[i] = blended;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.setValueAtTime(0.76, now);

    // 1. Wet ink-brush body resonance
    const inkBp = ctx.createBiquadFilter();
    inkBp.type = "bandpass";
    inkBp.Q.value = 1.7;
    inkBp.frequency.setValueAtTime(480, now);

    // 2. Crisp silk-backed Xuan paper upper friction air
    const paperBp = ctx.createBiquadFilter();
    paperBp.type = "bandpass";
    paperBp.Q.value = 1.25;
    paperBp.frequency.setValueAtTime(1120, now);

    // 3. Heavy rosewood roller low timber glide resonance
    const woodBp = ctx.createBiquadFilter();
    woodBp.type = "bandpass";
    woodBp.Q.value = 2.6;
    woodBp.frequency.setValueAtTime(210, now);

    const inkMix = ctx.createGain();
    inkMix.gain.value = 0.62;
    const paperMix = ctx.createGain();
    paperMix.gain.value = 0.56;
    const woodMix = ctx.createGain();
    woodMix.gain.value = 0.34;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    src.connect(inkBp);
    inkBp.connect(inkMix);
    inkMix.connect(gain);

    src.connect(paperBp);
    paperBp.connect(paperMix);
    paperMix.connect(gain);

    src.connect(woodBp);
    woodBp.connect(woodMix);
    woodMix.connect(gain);

    gain.connect(this.fxBus);
    src.start(now);

    this.scrollDragNodes = {
      src,
      inkBp,
      paperBp,
      woodBp,
      gain,
      tearTriggered: false,
    };
  }

  /** Modulate drag pitch, filter resonance & intensity continuously from manual pulling speed */
  public updateScrollDragSound(speedNorm: number, progress: number): void {
    const nodes = this.scrollDragNodes;
    const ctx = this.ctx;
    if (!nodes || !ctx || this.volMute || this.volFx <= 0.001) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
      return;
    }
    if (ctx.state !== "running") return;

    const now = ctx.currentTime;
    const v = Math.max(0, Math.min(1, speedNorm));
    const p = Math.max(0, Math.min(1, progress));

    if (!nodes.tearTriggered && p > 0.022 && v > 0.03) {
      nodes.tearTriggered = true;
      this.playScrollSealTear(Math.max(0.22, v));
    }

    // Noticeable physical pitch shift: slow careful pull (0.68x deep dry scrape) -> brisk sweep (1.92x taut bright unfurl)
    const targetRate = 0.68 + v * 1.24;
    const targetInkFreq = 430 + v * 1160 + p * 180;
    const targetPaperFreq = 1020 + v * 2520 + p * 260;
    const targetWoodFreq = 185 + v * 310;
    const targetGain = v < 0.015 ? 0.0001 : 0.032 + Math.pow(v, 0.72) * 0.145;

    nodes.src.playbackRate.setTargetAtTime(targetRate, now, 0.035);
    nodes.inkBp.frequency.setTargetAtTime(targetInkFreq, now, 0.035);
    nodes.paperBp.frequency.setTargetAtTime(targetPaperFreq, now, 0.035);
    nodes.woodBp.frequency.setTargetAtTime(targetWoodFreq, now, 0.04);
    nodes.gain.gain.setTargetAtTime(targetGain, now, v < 0.015 ? 0.038 : 0.028);
  }

  /** Cleanly fade out continuous drag foley and optionally fire velocity-pitched commit/snapback settle */
  public stopScrollDragSound(
    outcome: "commit" | "snapback" | "cancel" = "cancel",
    releaseSpeedNorm = 0.35,
  ): void {
    const nodes = this.scrollDragNodes;
    this.scrollDragNodes = null;
    const ctx = this.ctx;

    if (nodes && ctx) {
      const now = ctx.currentTime;
      try {
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setTargetAtTime(0.0001, now, 0.028);
        nodes.src.stop(now + 0.11);
      } catch {
        // ignore if source already stopped
      }
    }

    const v = Math.max(0, Math.min(1, releaseSpeedNorm));
    if (outcome === "commit") {
      this.playScrollUnfurl("open", 0.84 + v * 0.76, true);
    } else if (outcome === "snapback") {
      this.playScrollUnfurl("close", 0.78 + v * 0.42, true);
    }
  }

  /** Silk-lined Xuan-paper handscroll unfurling foley: paper-fiber tear, wet ink-brush sweep, wooden roller knock & qing shimmer */
  public playScrollUnfurl(
    direction: "open" | "close" = "open",
    speedScale = 1,
    skipTear = false,
  ): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const isOpen = direction === "open";
    const rate = Math.max(0.68, Math.min(1.78, speedScale));

    // Layer 1: Crisp Xuan-paper seal break / delicate mulberry-fiber tear micro-crackles (0–125ms)
    if (isOpen && !skipTear) {
      this.playScrollSealTear(Math.max(0, Math.min(1, (rate - 0.75) / 0.85)));
    }

    // Layer 2: Stereo wet horsehair ink-brush sweep (刷墨) + silk-lined Xuan-paper unspooling drag
    const dur = 0.62;
    const len = Math.floor(ctx.sampleRate * dur);
    const sweepBuf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = sweepBuf.getChannelData(ch);
      let lpState = 0;
      const stereoPhase = ch === 0 ? 0 : 0.42;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Smooth brush-stroke swell with slight organic bristle grain
        const env = Math.pow(Math.sin(t * Math.PI), 0.68) * (1 - t * 0.22);
        const bristle = 0.78 + 0.22 * Math.sin(t * 28 + stereoPhase + Math.sin(t * 9) * 1.4);
        const raw = Math.random() * 2 - 1;
        // Blend soft low-passed damp body with fibrous paper noise
        lpState = lpState * 0.62 + raw * 0.38;
        data[i] = (raw * 0.55 + lpState * 0.72) * env * bristle * 0.32;
      }
    }

    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = sweepBuf;
    sweepSrc.playbackRate.setValueAtTime(rate, now + 0.012);

    const effDur = dur / rate;

    // 2a. Wet ink-brush body resonance (low-mid damp stroke)
    const inkBp = ctx.createBiquadFilter();
    inkBp.type = "bandpass";
    inkBp.Q.value = 1.65;
    inkBp.frequency.setValueAtTime((isOpen ? 540 : 1080) * rate, now + 0.015);
    inkBp.frequency.exponentialRampToValueAtTime(
      Math.min(5800, (isOpen ? 1240 : 520) * rate),
      now + effDur * 0.46,
    );
    inkBp.frequency.exponentialRampToValueAtTime(
      Math.max(260, (isOpen ? 610 : 410) * rate),
      now + effDur,
    );
    const inkGain = ctx.createGain();
    inkGain.gain.setValueAtTime(0.0001, now + 0.012);
    inkGain.gain.linearRampToValueAtTime(0.105, now + 0.095 / Math.max(0.8, rate));
    inkGain.gain.exponentialRampToValueAtTime(0.0001, now + effDur + 0.02);
    sweepSrc.connect(inkBp);
    inkBp.connect(inkGain);
    inkGain.connect(this.fxBus);

    // 2b. Silk-backed Xuan paper upper air rustle
    const paperBp = ctx.createBiquadFilter();
    paperBp.type = "bandpass";
    paperBp.Q.value = 1.15;
    paperBp.frequency.setValueAtTime((isOpen ? 1120 : 2150) * rate, now + 0.015);
    paperBp.frequency.exponentialRampToValueAtTime(
      Math.min(7200, (isOpen ? 2420 : 960) * rate),
      now + effDur * 0.62,
    );
    paperBp.frequency.exponentialRampToValueAtTime(
      Math.max(480, (isOpen ? 1280 : 720) * rate),
      now + effDur,
    );
    const paperGain = ctx.createGain();
    paperGain.gain.setValueAtTime(0.0001, now + 0.012);
    paperGain.gain.linearRampToValueAtTime(0.088, now + 0.11 / Math.max(0.8, rate));
    paperGain.gain.exponentialRampToValueAtTime(0.0001, now + effDur + 0.02);
    sweepSrc.connect(paperBp);
    paperBp.connect(paperGain);
    paperGain.connect(this.fxBus);

    sweepSrc.start(now + 0.012);

    // Layer 3: Subtle lacquered wooden roller rod unlock thud + distant temple qing harmonic
    const wood = ctx.createOscillator();
    const woodGain = ctx.createGain();
    wood.type = "triangle";
    wood.frequency.setValueAtTime((isOpen ? 178 : 152) * (0.85 + rate * 0.18), now + 0.006);
    wood.frequency.exponentialRampToValueAtTime(92 * (0.88 + rate * 0.12), now + 0.068);
    woodGain.gain.setValueAtTime(0.0001, now + 0.006);
    woodGain.gain.linearRampToValueAtTime(0.042, now + 0.014);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.078);
    wood.connect(woodGain);
    woodGain.connect(this.fxBus);
    wood.start(now + 0.006);
    wood.stop(now + 0.085);

    const qing = ctx.createOscillator();
    const qGain = ctx.createGain();
    qing.type = "sine";
    const baseQing = isOpen ? 659.25 : 523.25; // E5 or C5
    const qFreq = baseQing * (0.94 + Math.min(0.24, Math.max(0, rate - 0.72) * 0.22));
    qing.frequency.setValueAtTime(qFreq, now + 0.09);
    qGain.gain.setValueAtTime(0.0001, now + 0.09);
    qGain.gain.linearRampToValueAtTime(0.028, now + 0.15);
    qGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.84);
    qing.connect(qGain);
    qGain.connect(this.fxBus);
    qing.start(now + 0.09);
    qing.stop(now + 0.88);
  }

  /** Crisp theatrical editorial cut-in cue (wood clapper / bronze qing / low twist gong) */
  public playEditorialCutIn(tone: "clue" | "twist" | "jolt" = "clue"): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    if (tone === "jolt" || tone === "twist") {
      // Deep Chaoshan low gong thrum + crisp bamboo paiban transient
      const low = ctx.createOscillator();
      const lg = ctx.createGain();
      low.type = "sine";
      low.frequency.setValueAtTime(tone === "jolt" ? 132 : 156, now);
      low.frequency.exponentialRampToValueAtTime(tone === "jolt" ? 68 : 94, now + 0.48);
      lg.gain.setValueAtTime(0.0001, now);
      lg.gain.linearRampToValueAtTime(tone === "jolt" ? 0.14 : 0.095, now + 0.012);
      lg.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      low.connect(lg);
      lg.connect(this.fxBus);
      low.start(now);
      low.stop(now + 0.6);

      const clap = ctx.createOscillator();
      const cg = ctx.createGain();
      clap.type = "triangle";
      clap.frequency.setValueAtTime(840, now);
      clap.frequency.exponentialRampToValueAtTime(340, now + 0.055);
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.068, now + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      clap.connect(cg);
      cg.connect(this.fxBus);
      clap.start(now);
      clap.stop(now + 0.08);
      return;
    }

    // Crisp Xuan-paper slide + silver-jade two-note cut-in chime
    this.playPageTurn(1);
    const notes = [659.25, 987.77]; // E5 -> B5
    notes.forEach((freq, i) => {
      const t0 = now + 0.03 + i * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.055, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc.connect(g);
      g.connect(this.fxBus!);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
  }

  /** Heavy tactile stone-seal thump on Xuan paper when stamping "结案" or "真相大白" */
  public playSealStamp(): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(142, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + 0.2);

    // Faint bronze after-ring
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = "sine";
    ring.frequency.setValueAtTime(523.25, now + 0.04);
    rg.gain.setValueAtTime(0.0001, now + 0.04);
    rg.gain.linearRampToValueAtTime(0.034, now + 0.07);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    ring.connect(rg);
    rg.connect(this.fxBus);
    ring.start(now + 0.04);
    ring.stop(now + 0.5);
  }

  /**
   * Ceremonial Chaoshan ancestral drum strike + heavy vermilion stone-seal stamp on Xuan paper
   * ("击鼓落印") triggered when unlocking an achievement.
   */
  public playAchievementDrumSeal(delaySec = 0): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== "running") return;

    const base = ctx.currentTime + Math.max(0, delaySec);

    // 1) Crisp hardwood drum-rim prelude tap (堂鼓击边引拍)
    const rimOsc = ctx.createOscillator();
    const rimGain = ctx.createGain();
    rimOsc.type = "triangle";
    rimOsc.frequency.setValueAtTime(980, base);
    rimOsc.frequency.exponentialRampToValueAtTime(380, base + 0.042);
    rimGain.gain.setValueAtTime(0.0001, base);
    rimGain.gain.linearRampToValueAtTime(0.072, base + 0.004);
    rimGain.gain.exponentialRampToValueAtTime(0.0001, base + 0.05);
    rimOsc.connect(rimGain);
    rimGain.connect(this.fxBus);
    rimOsc.start(base);
    rimOsc.stop(base + 0.055);

    // 2) Deep Chaoshan ancestral hall drumhead strike (祠堂大鼓重槌沉震)
    const drumAt = base + 0.085;
    const drumFund = ctx.createOscillator();
    const drumBody = ctx.createOscillator();
    const drumLpf = ctx.createBiquadFilter();
    const drumGain = ctx.createGain();
    drumFund.type = "sine";
    drumFund.frequency.setValueAtTime(136, drumAt);
    drumFund.frequency.exponentialRampToValueAtTime(48, drumAt + 0.28);
    drumBody.type = "triangle";
    drumBody.frequency.setValueAtTime(204, drumAt);
    drumBody.frequency.exponentialRampToValueAtTime(72, drumAt + 0.18);
    drumLpf.type = "lowpass";
    drumLpf.frequency.setValueAtTime(310, drumAt);
    drumGain.gain.setValueAtTime(0.0001, drumAt);
    drumGain.gain.linearRampToValueAtTime(0.185, drumAt + 0.01);
    drumGain.gain.exponentialRampToValueAtTime(0.0001, drumAt + 0.32);
    drumFund.connect(drumLpf);
    drumBody.connect(drumLpf);
    drumLpf.connect(drumGain);
    drumGain.connect(this.fxBus);
    drumFund.start(drumAt);
    drumBody.start(drumAt);
    drumFund.stop(drumAt + 0.34);
    drumBody.stop(drumAt + 0.22);

    // 3) Heavy carved stone-seal stamp & cinnabar paste contact on Xuan paper (朱砂石印落纸)
    const sealAt = base + 0.15;
    const sealOsc = ctx.createOscillator();
    const sealGain = ctx.createGain();
    sealOsc.type = "triangle";
    sealOsc.frequency.setValueAtTime(172, sealAt);
    sealOsc.frequency.exponentialRampToValueAtTime(56, sealAt + 0.125);
    sealGain.gain.setValueAtTime(0.0001, sealAt);
    sealGain.gain.linearRampToValueAtTime(0.15, sealAt + 0.006);
    sealGain.gain.exponentialRampToValueAtTime(0.0001, sealAt + 0.155);
    sealOsc.connect(sealGain);
    sealGain.connect(this.fxBus);
    sealOsc.start(sealAt);
    sealOsc.stop(sealAt + 0.17);

    const pressDur = 0.062;
    const pressLen = Math.max(1, Math.floor(ctx.sampleRate * pressDur));
    const pressBuf = ctx.createBuffer(1, pressLen, ctx.sampleRate);
    const pressData = pressBuf.getChannelData(0);
    for (let i = 0; i < pressLen; i++) {
      const u = i / pressLen;
      const env = Math.pow(1 - u, 2.1) * Math.min(1, u * 28);
      pressData[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const pressSrc = ctx.createBufferSource();
    pressSrc.buffer = pressBuf;
    const pressBpf = ctx.createBiquadFilter();
    pressBpf.type = "bandpass";
    pressBpf.Q.value = 1.65;
    pressBpf.frequency.setValueAtTime(1480, sealAt);
    pressBpf.frequency.exponentialRampToValueAtTime(840, sealAt + pressDur);
    const pressGain = ctx.createGain();
    pressGain.gain.setValueAtTime(0.0001, sealAt);
    pressGain.gain.linearRampToValueAtTime(0.075, sealAt + 0.007);
    pressGain.gain.exponentialRampToValueAtTime(0.0001, sealAt + pressDur);
    pressSrc.connect(pressBpf);
    pressBpf.connect(pressGain);
    pressGain.connect(this.fxBus);
    pressSrc.start(sealAt);

    // 4) Solemn bronze qing pentatonic overtone (金石余韵 · 宫徵清鸣)
    const chimeNotes: Array<[number, number, number]> = [
      [587.33, 0.048, 0.54], // D5
      [880.0, 0.038, 0.62],  // A5
      [1174.66, 0.018, 0.46], // D6 shimmer
    ];
    chimeNotes.forEach(([freq, peak, dur], idx) => {
      const t0 = sealAt + 0.018 + idx * 0.032;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.fxBus!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    });
  }

  /** Taut vermilion silk-thread snap when solving a deduction edge on CaseWebBoard */
  public playRedThreadSnap(solvedAll = false): void {
    if (this.volMute || this.volFx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = solvedAll ? [440, 587.33, 659.25, 880] : [440, 659.25];
    notes.forEach((freq, i) => {
      const t0 = now + i * 0.068;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq * 1.03, t0);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.04);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.072 - i * 0.008, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (solvedAll ? 0.52 : 0.34));
      osc.connect(g);
      g.connect(this.fxBus!);
      osc.start(t0);
      osc.stop(t0 + (solvedAll ? 0.56 : 0.38));
    });
  }

  /** Solemn low incense-gong / pulse cue during the final 30 seconds of a living-realm incense */
  public playUrgencyPulse(): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(92, now);
    osc1.frequency.exponentialRampToValueAtTime(64, now + 0.45);
    osc2.frequency.setValueAtTime(184, now);
    osc2.frequency.exponentialRampToValueAtTime(128, now + 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.fxBus);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.55);
    osc2.stop(now + 0.55);
  }

  /** Subtle low-frequency spirit-realm echo when hovering a possessable vessel */
  public playSpiritHoverResonance(pitchSeed = 0, stereoPan = 0, distAtten = 1.0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;

    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - this.lastSpiritHoverMs < 240) return;
    this.lastSpiritHoverMs = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Slight organic pitch variation anchored to D2-E2 nocturnal spirit tuning (~73-84 Hz)
    const detuneRatio = 0.94 + ((Math.abs(pitchSeed) % 13) / 12) * 0.12;
    const baseFreq = 76 * detuneRatio;

    // Warm low-pass filter to keep resonance cavernous and unobtrusive (spatialized to hovered prop)
    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(320, now);
    lpf.frequency.exponentialRampToValueAtTime(175, now + 0.72);
    lpf.Q.value = 1.8;
    lpf.connect(this.createSpatialOutput(ctx, stereoPan, distAtten));

    // Primary low spirit hum
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(baseFreq * 1.03, now);
    subOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, now + 0.56);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.088, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    subOsc.connect(subGain);
    subGain.connect(lpf);
    subOsc.start(now);
    subOsc.stop(now + 0.65);

    // Hollow fifth overtone for subtle bronze/stone vessel timbre
    const fifthOsc = ctx.createOscillator();
    const fifthGain = ctx.createGain();
    fifthOsc.type = "triangle";
    fifthOsc.frequency.setValueAtTime(baseFreq * 1.5, now);
    fifthOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.46, now + 0.44);
    fifthGain.gain.setValueAtTime(0.0001, now);
    fifthGain.gain.linearRampToValueAtTime(0.026, now + 0.055);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    fifthOsc.connect(fifthGain);
    fifthGain.connect(lpf);
    fifthOsc.start(now);
    fifthOsc.stop(now + 0.52);

    // Soft delayed echo tap (+0.17s) creating a distant spirit-realm reverberation
    const echoT = now + 0.17;
    const echoOsc = ctx.createOscillator();
    const echoGain = ctx.createGain();
    echoOsc.type = "sine";
    echoOsc.frequency.setValueAtTime(baseFreq * 0.99, echoT);
    echoOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.91, echoT + 0.54);
    echoGain.gain.setValueAtTime(0.0001, echoT);
    echoGain.gain.linearRampToValueAtTime(0.04, echoT + 0.075);
    echoGain.gain.exponentialRampToValueAtTime(0.0001, echoT + 0.58);
    echoOsc.connect(echoGain);
    echoGain.connect(lpf);
    echoOsc.start(echoT);
    echoOsc.stop(echoT + 0.62);
  }

  /** Synthesized material-specific tactile foley accent layered on Living-Realm object actions */
  public playObjectFoley(id: string, stereoPan = 0, distAtten = 1.0, fallbackOnly = false): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const foleyBufferMap: Record<string, string> = {
      rope: "sedanrope",
      sedan: "palanquin",
      sedanrope: "sedanrope",
      bridgerope: "bridgerope",
      palanquin: "palanquin",
      minisedan: "paper_rustle",
      sedanrem: "paper_rustle",
      paperfig: "paper_rustle",
      bamboo: "paper_rustle",
      incense: "incense",
      censer: "incense",
      hallcenser: "incense",
      oldcenser: "incense",
      shrine: "shrine",
      candle: "candle",
      lantern: "lantern",
      lampstand: "lantern",
      riverlamp: "riverlamp",
      everlamp: "everlamp",
      vat: "vat_splash",
      teasign: "teasign_hook",
      teatable: "kettle_boil",
      roster: "book_flip",
      chest: "camphor_chest",
      bell: "bell",
      bridgebell: "bridgebell",
      templebell: "templebell",
      doorring: "doorring_clear",
      gong: "gong",
      deepgong: "deepgong",
      drum: "drum",
      gengbang: "bang",
      sticks: "sticks",
      flag: "flag",
      umbrella: "umbrella",
      sign: "sign",
      boat: "boat",
      porridge: "porridge",
      crackers: "crackers",
      horse: "horse",
      beam: "beam",
    };
    const mapped = foleyBufferMap[id];
    if (mapped && this.buffers.has(mapped)) {
      if (!fallbackOnly) {
        this.playSpatialFx(mapped, -4.5, stereoPan, distAtten, 0.025);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const spatialOut = this.createSpatialOutput(ctx, stereoPan, distAtten);

    if (["bell", "bridgebell", "templebell", "doorring"].includes(id)) {
      // Crisp bronze bell / brass knocker inharmonic shimmer
      const partials = [
        { freq: id === "doorring" ? 720 : 1046.5, gain: 0.055, dur: 0.42 },
        { freq: id === "doorring" ? 1140 : 1568.0, gain: 0.036, dur: 0.34 },
        { freq: id === "doorring" ? 1890 : 2489.0, gain: 0.02, dur: 0.24 },
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.gain, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
        osc.connect(g);
        g.connect(spatialOut);
        osc.start(now);
        osc.stop(now + p.dur + 0.03);
      }
      return;
    }

    if (["gong", "deepgong", "drum", "gengbang"].includes(id)) {
      // Resonant low-mid brass/timber strike reinforcement
      const isWood = id === "gengbang" || id === "drum";
      const base = id === "deepgong" ? 112 : id === "gong" ? 168 : id === "gengbang" ? 310 : 104;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isWood ? "triangle" : "sine";
      osc.frequency.setValueAtTime(base * 1.12, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.86, now + (isWood ? 0.16 : 0.48));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isWood ? 0.075 : 0.068, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (isWood ? 0.2 : 0.56));
      osc.connect(g);
      g.connect(spatialOut);
      osc.start(now);
      osc.stop(now + 0.6);
      return;
    }

    if (
      [
        "incense",
        "censer",
        "hallcenser",
        "oldcenser",
        "shrine",
        "candle",
        "lantern",
        "lampstand",
        "riverlamp",
        "everlamp",
        "porridge",
        "crackers",
      ].includes(id)
    ) {
      // Warm flame-flare breath whoosh + tiny ember pop
      const len = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.34;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.11);
      bp.frequency.exponentialRampToValueAtTime(620, now + 0.22);
      bp.Q.value = 1.3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      src.connect(bp);
      bp.connect(g);
      g.connect(spatialOut);
      src.start(now);

      // Delicate ember spark pop
      const pop = ctx.createOscillator();
      const pg = ctx.createGain();
      pop.type = "triangle";
      pop.frequency.setValueAtTime(1320, now + 0.035);
      pop.frequency.exponentialRampToValueAtTime(520, now + 0.085);
      pg.gain.setValueAtTime(0.0001, now + 0.035);
      pg.gain.linearRampToValueAtTime(0.032, now + 0.042);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      pop.connect(pg);
      pg.connect(spatialOut);
      pop.start(now + 0.035);
      pop.stop(now + 0.1);
      return;
    }

    if (["vat", "boat"].includes(id)) {
      // Liquid splash wash + upward water droplet bloop
      const len = Math.floor(ctx.sampleRate * 0.24);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, 1.5) * 0.3;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(760, now);
      bp.frequency.exponentialRampToValueAtTime(1680, now + 0.14);
      bp.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.078, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      src.connect(bp);
      bp.connect(g);
      g.connect(spatialOut);
      src.start(now);

      const drop = ctx.createOscillator();
      const dg = ctx.createGain();
      drop.type = "sine";
      drop.frequency.setValueAtTime(340, now + 0.05);
      drop.frequency.exponentialRampToValueAtTime(780, now + 0.14);
      dg.gain.setValueAtTime(0.0001, now + 0.05);
      dg.gain.linearRampToValueAtTime(0.042, now + 0.068);
      dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      drop.connect(dg);
      dg.connect(spatialOut);
      drop.start(now + 0.05);
      drop.stop(now + 0.17);
      return;
    }

    if (["sticks", "book", "register", "archive", "scroll", "flag", "umbrella", "sign", "paperfig"].includes(id)) {
      // Crisp Xuan-paper flutter or bamboo fortune-stick clatter
      const isBamboo = id === "sticks";
      if (isBamboo) {
        [0, 0.048, 0.105].forEach((offset, idx) => {
          const t0 = now + offset;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          const f = 920 + idx * 145;
          osc.frequency.setValueAtTime(f, t0);
          osc.frequency.exponentialRampToValueAtTime(f * 0.62, t0 + 0.055);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.048 - idx * 0.008, t0 + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
          osc.connect(g);
          g.connect(spatialOut);
          osc.start(t0);
          osc.stop(t0 + 0.07);
        });
      }
      const len = Math.floor(ctx.sampleRate * 0.15);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * 0.32;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(2100, now);
      hp.frequency.exponentialRampToValueAtTime(1150, now + 0.15);
      hp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      src.connect(hp);
      hp.connect(g);
      g.connect(spatialOut);
      src.start(now);
      return;
    }

    // Rope, timber, palanquin, chest, horse, bamboo: taut hemp snap / wooden creak
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.16);
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(560, now);
    lpf.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.052, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(lpf);
    lpf.connect(g);
    g.connect(spatialOut);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Calligraphic ink-brush swish + celadon chime on possession, or muted wooden recoil if blocked */
  public playInkTether(blocked = false, stereoPan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const spatialOut = this.createSpatialOutput(ctx, stereoPan, 1.0);

    if (blocked) {
      // Muted stone/wood rejection thump + brief damp scratch
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(spatialOut);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    // Soft horsehair brush-on-paper sweep
    const len = Math.floor(ctx.sampleRate * 0.19);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const f = i / len;
      const env = Math.pow(Math.sin(f * Math.PI), 0.85);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(880, now + 0.19);
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.095, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(spatialOut);
    src.start(now);

    // Whisper-soft celadon jade harmonic overtone + grounded bronze qing (铜磬) undertone
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = "sine";
    chime.frequency.setValueAtTime(784, now + 0.02);
    chime.frequency.exponentialRampToValueAtTime(1046.5, now + 0.22);
    cGain.gain.setValueAtTime(0.0001, now + 0.02);
    cGain.gain.linearRampToValueAtTime(0.042, now + 0.055);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    chime.connect(cGain);
    cGain.connect(spatialOut);
    chime.start(now + 0.02);
    chime.stop(now + 0.36);

    // Subtle Chaoshan temple bronze qing shimmer on vessel possession
    const qingFund = ctx.createOscillator();
    const qingOvertone = ctx.createOscillator();
    const qGain = ctx.createGain();
    const qOverGain = ctx.createGain();
    qingFund.type = "sine";
    qingOvertone.type = "sine";
    qingFund.frequency.setValueAtTime(329.63, now + 0.015);
    qingOvertone.frequency.setValueAtTime(889.0, now + 0.015);
    qGain.gain.setValueAtTime(0.0001, now + 0.015);
    qGain.gain.linearRampToValueAtTime(0.032, now + 0.04);
    qGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    qOverGain.gain.setValueAtTime(0.0001, now + 0.015);
    qOverGain.gain.linearRampToValueAtTime(0.015, now + 0.03);
    qOverGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    qingFund.connect(qGain);
    qingOvertone.connect(qOverGain);
    qGain.connect(spatialOut);
    qOverGain.connect(spatialOut);
    qingFund.start(now + 0.015);
    qingOvertone.start(now + 0.015);
    qingFund.stop(now + 0.58);
    qingOvertone.stop(now + 0.35);
  }

  /**
   * Subtle procedural Xuan-paper calligraphy foley for AntiqueScrollCurtain:
   * - 'stroke': soft horsehair bristle glide across raw Xuan fibers
   * - 'pause': wet ink-nib press & micro-splatter dab at 起笔顿锋 / 收笔回锋
   * - 'cinnabar': crisp restrained cinnabar dot / seal dab
   */
  public playCalligraphyBrushCue(kind: "stroke" | "pause" | "cinnabar"): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    if (!this.ctx || !this.fxBus || this.ctx.state !== "running") return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (kind === "stroke") {
      const dur = 0.095;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = Math.pow(Math.sin(u * Math.PI), 0.75);
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bpf = ctx.createBiquadFilter();
      bpf.type = "bandpass";
      bpf.frequency.setValueAtTime(1650 + Math.random() * 260, now);
      bpf.frequency.exponentialRampToValueAtTime(880, now + dur);
      bpf.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bpf);
      bpf.connect(g);
      g.connect(this.fxBus);
      src.start(now);
      return;
    }

    if (kind === "cinnabar") {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(760, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.036, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(this.fxBus);
      osc.start(now);
      osc.stop(now + 0.075);
      return;
    }

    // 'pause': damp nib-press thump + whisper wet-paper capillary dab
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(195 + Math.random() * 28, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.06);
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(420, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.026, now + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
    osc.connect(lpf);
    lpf.connect(g);
    g.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Procedural carved sandalwood scroll-roller friction foley (檀木滚轴摩擦音效)
   * synchronized 1:1 with the Scroll Sidebar drawer's cubic-bezier(0.22, 1, 0.36, 1) slide transition.
   * Layers: (1) warm dense hardwood roller grain rub, (2) silk-mounted Xuan paper edge glide,
   * and (3) subtle initial unlatch & terminal sandalwood end-cap detent knock as the slide settles.
   */
  public playSandalwoodRollerSlide(
    direction: "open" | "close" = "open",
    durationSec = 0.34,
  ): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;

    // Cross-fade out any in-flight roller slide cleanly if user reverses hover mid-motion
    if (this.activeRollerSlideStop) {
      this.activeRollerSlideStop();
      this.activeRollerSlideStop = null;
    }

    const now = ctx.currentTime;
    const isOpen = direction === "open";
    const dur = Math.max(0.12, Math.min(0.65, durationSec));

    // Master voice gain & subtle right-edge stereo spatialization matching the right-docked scroll drawer
    const out = this.createSpatialOutput(ctx, isOpen ? 0.24 : 0.32, 1.0);
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(1.0, now);
    voiceGain.connect(out);

    // 1. Generate dense sandalwood grain + silk edge friction buffer matching cubic-bezier(0.22, 1, 0.36, 1) speed curve
    const sampleLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(2, sampleLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      let lp2 = 0;
      const phOff = ch === 0 ? 0 : 0.78;
      for (let i = 0; i < sampleLen; i++) {
        const u = i / sampleLen;
        // Analytical velocity-like curve of cubic-bezier(0.22, 1, 0.36, 1): brisk onset (~14%), silky exponential coast
        const onset = Math.min(1, u / 0.12);
        const coast = Math.pow(Math.max(0, 1 - u), 1.48);
        const velEnv = onset * (0.18 + 0.82 * coast);
        // Subtle periodic wood-grain turning texture (sandalwood axle rolling along lacquered rail)
        const grainRipple =
          0.74 +
          0.16 * Math.sin(u * Math.PI * (isOpen ? 16 : 13) + phOff) +
          0.1 * Math.sin(u * Math.PI * 37 + phOff * 1.7);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        lp2 = lp2 * 0.88 + lp * 0.12;
        data[i] = (lp * 0.62 + lp2 * 0.56 + white * 0.16) * velEnv * grainRipple;
      }
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;

    // Layer 1a: Warm dense sandalwood body friction (resonant hardwood bandpass)
    const woodBp = ctx.createBiquadFilter();
    woodBp.type = "bandpass";
    woodBp.Q.value = 4.4;
    woodBp.frequency.setValueAtTime(isOpen ? 310 : 510, now);
    woodBp.frequency.exponentialRampToValueAtTime(isOpen ? 560 : 310, now + dur * 0.26);
    woodBp.frequency.exponentialRampToValueAtTime(isOpen ? 265 : 215, now + dur);

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0001, now);
    woodGain.gain.linearRampToValueAtTime(isOpen ? 0.088 : 0.076, now + dur * 0.13);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noiseSrc.connect(woodBp);
    woodBp.connect(woodGain);
    woodGain.connect(voiceGain);

    // Layer 1b: Subtle wooden rail harmonic rub (second formant around ~1.05kHz for lacquered rosewood sheen)
    const railBp = ctx.createBiquadFilter();
    railBp.type = "bandpass";
    railBp.Q.value = 3.2;
    railBp.frequency.setValueAtTime(isOpen ? 920 : 1240, now);
    railBp.frequency.exponentialRampToValueAtTime(isOpen ? 1280 : 780, now + dur * 0.45);
    railBp.frequency.exponentialRampToValueAtTime(isOpen ? 820 : 620, now + dur);

    const railGain = ctx.createGain();
    railGain.gain.setValueAtTime(0.0001, now);
    railGain.gain.linearRampToValueAtTime(0.032, now + dur * 0.16);
    railGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noiseSrc.connect(railBp);
    railBp.connect(railGain);
    railGain.connect(voiceGain);

    // Layer 2: Silk-backed Xuan scroll edge whisper
    const silkBp = ctx.createBiquadFilter();
    silkBp.type = "bandpass";
    silkBp.Q.value = 1.35;
    silkBp.frequency.setValueAtTime(isOpen ? 1560 : 2280, now);
    silkBp.frequency.exponentialRampToValueAtTime(isOpen ? 2620 : 1140, now + dur * 0.55);
    silkBp.frequency.exponentialRampToValueAtTime(isOpen ? 1480 : 920, now + dur);

    const silkGain = ctx.createGain();
    silkGain.gain.setValueAtTime(0.0001, now);
    silkGain.gain.linearRampToValueAtTime(0.026, now + dur * 0.18);
    silkGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noiseSrc.connect(silkBp);
    silkBp.connect(silkGain);
    silkGain.connect(voiceGain);

    noiseSrc.start(now);

    // Layer 3a: Soft initial static-friction unlatch tick at onset (t = 4ms)
    const unlatchOsc = ctx.createOscillator();
    const unlatchGain = ctx.createGain();
    unlatchOsc.type = "triangle";
    unlatchOsc.frequency.setValueAtTime(isOpen ? 275 : 235, now + 0.004);
    unlatchOsc.frequency.exponentialRampToValueAtTime(128, now + 0.034);
    unlatchGain.gain.setValueAtTime(0.0001, now + 0.004);
    unlatchGain.gain.linearRampToValueAtTime(0.022, now + 0.01);
    unlatchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    unlatchOsc.connect(unlatchGain);
    unlatchGain.connect(voiceGain);
    unlatchOsc.start(now + 0.004);
    unlatchOsc.stop(now + 0.045);

    // Layer 3b: Terminal sandalwood roller end-cap settle knock as the CSS easing lands (t = 84% of slide)
    const settleAt = now + dur * 0.84;
    const settleOsc = ctx.createOscillator();
    const settleOver = ctx.createOscillator();
    const settleLpf = ctx.createBiquadFilter();
    const settleGain = ctx.createGain();

    settleOsc.type = "triangle";
    settleOver.type = "sine";
    settleOsc.frequency.setValueAtTime(isOpen ? 236 : 196, settleAt);
    settleOsc.frequency.exponentialRampToValueAtTime(isOpen ? 124 : 104, settleAt + 0.046);
    settleOver.frequency.setValueAtTime(isOpen ? 612 : 498, settleAt);
    settleOver.frequency.exponentialRampToValueAtTime(isOpen ? 410 : 330, settleAt + 0.032);

    settleLpf.type = "lowpass";
    settleLpf.frequency.setValueAtTime(1100, settleAt);

    settleGain.gain.setValueAtTime(0.0001, settleAt);
    settleGain.gain.linearRampToValueAtTime(isOpen ? 0.026 : 0.032, settleAt + 0.006);
    settleGain.gain.exponentialRampToValueAtTime(0.0001, settleAt + 0.056);

    settleOsc.connect(settleLpf);
    settleOver.connect(settleLpf);
    settleLpf.connect(settleGain);
    settleGain.connect(voiceGain);
    settleOsc.start(settleAt);
    settleOver.start(settleAt);
    settleOsc.stop(settleAt + 0.062);
    settleOver.stop(settleAt + 0.062);

    const stopVoice = () => {
      const tNow = ctx.currentTime;
      try {
        voiceGain.gain.cancelScheduledValues(tNow);
        voiceGain.gain.setValueAtTime(Math.max(0.0001, voiceGain.gain.value), tNow);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.022);
        noiseSrc.stop(tNow + 0.026);
        unlatchOsc.stop(tNow + 0.026);
        settleOsc.stop(tNow + 0.026);
        settleOver.stop(tNow + 0.026);
      } catch {
        // Ignore already-stopped Web Audio nodes
      }
    };

    this.activeRollerSlideStop = stopVoice;
    noiseSrc.onended = () => {
      if (this.activeRollerSlideStop === stopVoice) {
        this.activeRollerSlideStop = null;
      }
    };
  }

  /**
   * Restrained distant 正月十五 Lantern Festival firework ambience:
   * soft muffled low-sky bloom thump followed by a delicate high-air shimmer crackle,
   * stereo-panned to match the world X position of the sky glint cluster.
   */
  public playDistantFestivalFirework(stereoPan = 0, intensity = 0.65): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const lvl = Math.max(0.25, Math.min(1.0, intensity));
    const out = this.createSpatialOutput(ctx, stereoPan * 0.72, 0.72);

    // 1. Muffled distant night-sky low bloom (soft warm sub-bass thump)
    const thumpOsc = ctx.createOscillator();
    const thumpLpf = ctx.createBiquadFilter();
    const thumpGain = ctx.createGain();
    thumpOsc.type = "sine";
    thumpOsc.frequency.setValueAtTime(74 + Math.random() * 14, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    thumpLpf.type = "lowpass";
    thumpLpf.frequency.setValueAtTime(195, now);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.044 * lvl, now + 0.018);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    thumpOsc.connect(thumpLpf);
    thumpLpf.connect(thumpGain);
    thumpGain.connect(out);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.35);

    // 2. Delicate far-off sparkle crackle tail (75-130ms delayed through humid night air)
    const sparkleAt = now + 0.075 + Math.random() * 0.055;
    const dur = 0.34;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.pow(Math.max(0, 1 - u), 1.8) * Math.min(1, u / 0.14);
      // Sparse micro-crackle pops riding gentle airy shimmer
      const pop = Math.random() < 0.032 ? 1.0 : 0.22;
      data[i] = (Math.random() * 2 - 1) * env * pop;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bpf = ctx.createBiquadFilter();
    bpf.type = "bandpass";
    bpf.frequency.setValueAtTime(2800 + Math.random() * 900, sparkleAt);
    bpf.Q.value = 1.6;
    const spGain = ctx.createGain();
    spGain.gain.setValueAtTime(0.0001, sparkleAt);
    spGain.gain.linearRampToValueAtTime(0.022 * lvl, sparkleAt + 0.035);
    spGain.gain.exponentialRampToValueAtTime(0.0001, sparkleAt + dur);
    src.connect(bpf);
    bpf.connect(spGain);
    spGain.connect(out);
    src.start(sparkleAt);
  }

  /** Chaoshan ritual realm transition: Xuan-paper ink sweep + hollow wooden-fish (木鱼) tap + bronze qing (铜磬) bell resonance */
  public playRealmShift(toSpirit: boolean): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // 1. Xuan-paper ink-water refractive sweep
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.24;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(toSpirit ? 1750 : 460, now);
    filter.frequency.exponentialRampToValueAtTime(toSpirit ? 420 : 2100, now + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.fxBus);
    src.start(now);

    // 2. Crisp hollow Chaoshan wooden-fish (木鱼) knock punctuating the boundary crossing
    const muyuOsc = ctx.createOscillator();
    const muyuFilter = ctx.createBiquadFilter();
    const muyuGain = ctx.createGain();
    muyuOsc.type = "triangle";
    muyuOsc.frequency.setValueAtTime(toSpirit ? 340 : 415, now);
    muyuOsc.frequency.exponentialRampToValueAtTime(toSpirit ? 195 : 265, now + 0.075);
    muyuFilter.type = "bandpass";
    muyuFilter.frequency.setValueAtTime(toSpirit ? 620 : 780, now);
    muyuFilter.Q.value = 3.2;
    muyuGain.gain.setValueAtTime(0.0001, now);
    muyuGain.gain.linearRampToValueAtTime(0.072, now + 0.007);
    muyuGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    muyuOsc.connect(muyuFilter);
    muyuFilter.connect(muyuGain);
    muyuGain.connect(this.fxBus);
    muyuOsc.start(now);
    muyuOsc.stop(now + 0.13);

    // 3. Layered temple bronze qing (铜磬) harmonic partials anchoring realm polarity
    const partials = toSpirit
      ? [
          { freq: 440.0, endFreq: 432.0, amp: 0.044, dur: 0.72 },
          { freq: 1188.0, endFreq: 1180.0, amp: 0.019, dur: 0.48 },
          { freq: 2336.0, endFreq: 2328.0, amp: 0.008, dur: 0.26 },
        ]
      : [
          { freq: 523.25, endFreq: 526.0, amp: 0.042, dur: 0.56 },
          { freq: 1396.9, endFreq: 1402.0, amp: 0.018, dur: 0.36 },
          { freq: 2093.0, endFreq: 2098.0, amp: 0.009, dur: 0.22 },
        ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const tGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, now + 0.012);
      osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.dur);
      tGain.gain.setValueAtTime(0.0001, now + 0.012);
      tGain.gain.linearRampToValueAtTime(p.amp, now + 0.028);
      tGain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
      osc.connect(tGain);
      tGain.connect(this.fxBus);
      osc.start(now + 0.012);
      osc.stop(now + p.dur + 0.03);
    }
  }

  /** Warm flint spark & ascending bronze chime when rekindling a fresh incense stick */
  public playIncenseRekindle(): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // Brief warm match/spark puff
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const f = i / len;
      const env = Math.pow(1 - f, 1.8) * Math.sin(Math.min(1, f * 6) * Math.PI * 0.5);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.12);
    filter.Q.value = 1.5;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.09, now + 0.018);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.fxBus);
    src.start(now);

    // Ascending warm pentatonic bronze chime (G4 -> D5)
    const freqs = [392.0, 587.33];
    freqs.forEach((freq, idx) => {
      const t0 = now + 0.03 + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.068, t0 + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(this.fxBus!);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  private playThreatHeartbeat(strength: number): void {
    if (this.volMute || this.volAmb <= 0.001 || this.paused) return;
    if (!this.ctx || !this.ambBus || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.068, Math.max(0.015, strength * 0.062));
    const beats: Array<[number, number, number]> = [
      [0.0, 62, 1.0],
      [0.19, 50, 0.72],
    ];
    for (const [offset, freq, mult] of beats) {
      const t0 = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, t0 + 0.16);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol * mult, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      osc.connect(gain);
      gain.connect(this.ambBus);
      osc.start(t0);
      osc.stop(t0 + 0.21);
    }
  }

  /**
   * Restrained Chaoshan Xian-Shi (潮州弦诗) interactive harmonic layer routed through musBus:
   * - Authentic 8-chapter modal mapping (轻三六 / 重三六 / 活五, fixing legacy Ch5/6/7 order)
   * - Dual-course detuned yangqin shimmer in Living Realm & Huo-Wu weeping vibrato silk harmonic in Spirit Realm
   * - Automatically softens & spaces out when a mastered BGM bed is actively playing on bgmDecks
   */
  private playFolkMotif(chapter: number, spiritMix: number, duck = 1.0, bgmActive = false): void {
    if (this.volMute || this.volMus <= 0.001 || this.paused) return;
    if (!this.ctx || !this.musBus || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const bedAtten = bgmActive ? 0.38 : 1.0;

    // Canonical 8-chapter Chaoshan modal palettes (matched to BGM root & mode so ornaments blend in-key!)
    const scales: Record<number, number[]> = {
      1: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0], // Ch1 Temple Forecourt: G 轻三六
      2: [164.81, 185.0, 222.0, 246.94, 290.0, 329.63], // Ch2 Old Street: E 重三六
      3: [146.83, 164.81, 197.6, 220.0, 259.0, 293.66], // Ch3 Ancestral Hall: D 重三六
      4: [174.61, 196.0, 235.2, 261.63, 299.5, 349.23], // Ch4 Stone Bridge: F 活五调 (heavy-6 ~299.5Hz)
      5: [174.61, 196.0, 220.0, 261.63, 293.66, 349.23], // Ch5 Night Vigil: F 慢三六
      6: [196.0, 220.0, 263.8, 293.66, 346.5, 392.0], // Ch6 Dual-Spirit Lamp Defense: G 重三六
      7: [146.83, 164.81, 197.8, 220.0, 251.8, 293.66], // Ch7 63Y Storm Bridge: D 活五悲调 (heavy-6 ~251.8Hz)
      8: [261.63, 293.66, 349.23, 392.0, 440.0, 523.25], // Ch8 West Alley Dawn: F 轻三六归正
    };
    const scale = scales[chapter] ?? scales[1];
    const pattern = [0, 3, 4, 2, 1, 5, 3, 0];
    const idx = pattern[this.folkStep % pattern.length];
    this.folkStep = (this.folkStep + 1) % 32;
    const baseFreq = scale[idx] ?? 261.63;
    const inSpirit = spiritMix > 0.55;
    const isHuowuNote = (chapter === 4 || chapter === 7) && idx === 4;

    if (inSpirit) {
      // Ethereal Spirit-Realm silk harmonic with subtle Huo-Wu weeping vibrato on modal 6th
      const freq = baseFreq * 2.0;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      overtone.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      overtone.frequency.setValueAtTime(freq * 1.5, now);
      if (isHuowuNote) {
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.setValueAtTime(4.8, now);
        lfoGain.gain.setValueAtTime(freq * 0.011, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now + 0.18);
        lfo.stop(now + 2.45);
      }
      const peak = 0.021 * duck * bedAtten;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      const overGain = this.ctx.createGain();
      overGain.gain.value = 0.22;
      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.musBus);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.5);
      overtone.stop(now + 2.5);
      return;
    }

    // Living Realm: dual-course detuned Chaoshan yangqin bamboo-mallet pluck
    const c1 = this.ctx.createOscillator();
    const c2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    c1.type = "triangle";
    c2.type = "sine";
    c1.frequency.setValueAtTime(baseFreq * 0.9991, now);
    c2.frequency.setValueAtTime(baseFreq * 1.0009, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1750, now);
    filter.frequency.exponentialRampToValueAtTime(440, now + 1.65);
    const peak = 0.028 * duck * bedAtten;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);
    const c2Gain = this.ctx.createGain();
    c2Gain.gain.value = 0.65;
    c1.connect(filter);
    c2.connect(c2Gain);
    c2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musBus);
    c1.start(now);
    c2.start(now);
    c1.stop(now + 2.02);
    c2.stop(now + 2.02);

    // Sparse distant bronze qing overtone every 6th phrase when BGM is off
    if (!bgmActive && this.folkStep % 6 === 0) {
      const bell = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(baseFreq * 2.0, now + 0.16);
      bGain.gain.setValueAtTime(0.0001, now + 0.16);
      bGain.gain.linearRampToValueAtTime(0.016 * duck, now + 0.24);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      bell.connect(bGain);
      bGain.connect(this.musBus);
      bell.start(now + 0.16);
      bell.stop(now + 2.9);
    }
  }

  /** Warm luminous dawn bronze-chime & breeze harmonic for Chapter 8 sunrise finale & epilogue */
  public playDawnChime(dispel = false): void {
    if (this.volMute || this.volMus <= 0.001 || this.paused) return;
    if (!this.ctx || !this.musBus || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const chord = dispel
      ? [329.63, 392.0, 493.88, 598.5, 659.25] // Unresolved wistful E Huo-Wu mist
      : [523.25, 587.33, 698.46, 783.99, 880.0]; // Warm F Qing-San-Liu dawn resolution
    const freq = chord[this.dawnStep % chord.length];
    this.dawnStep = (this.dawnStep + 1) % chord.length;

    const osc = this.ctx.createOscillator();
    const fifth = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    fifth.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    fifth.frequency.setValueAtTime(freq * 1.5, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(dispel ? 0.018 : 0.024, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    const fGain = this.ctx.createGain();
    fGain.gain.value = 0.2;
    osc.connect(gain);
    fifth.connect(fGain);
    fGain.connect(gain);
    gain.connect(this.musBus);
    osc.start(now);
    fifth.start(now);
    osc.stop(now + 2.7);
    fifth.stop(now + 2.7);
  }

  public resolveBgmKind(info: {
    chapter?: number;
    phase?: string;
    dispelBranch?: boolean;
  }): string | null {
    const phase = info.phase ?? "title";
    const ch = info.chapter ?? 1;
    if (phase === "title" || phase === "opening") return "bgm_00_title";
    if (phase === "interlude") return "bgm_00_interlude";
    if (phase === "epilogue") {
      return info.dispelBranch ? "bgm_08_dispel" : "bgm_08_orthodox";
    }
    if (phase === "ending" && ch === 8) {
      return info.dispelBranch ? "bgm_08_dispel" : "bgm_08_orthodox";
    }
    const chMap: Record<number, string> = {
      1: "bgm_ch1_temple",
      2: "bgm_ch2_street",
      3: "bgm_ch3_clan",
      4: "bgm_ch4_bridge",
      5: "bgm_ch5_vigil",
      6: "bgm_ch6_dual",
      7: "bgm_ch7_storm63",
      8: "bgm_08_orthodox",
    };
    return chMap[ch] ?? "bgm_ch1_temple";
  }

  public getActiveBgmKind(): string | null {
    return this.desiredBgmKind;
  }

  public setBgmTrack(kind: string | null): void {
    if (this.desiredBgmKind === kind) {
      const cur = this.bgmDecks[this.activeBgmSlot];
      if (kind && (!cur || !cur.source) && this.ctx) {
        this.syncBgmDeck();
      }
      return;
    }
    this.desiredBgmKind = kind;
    const prevDeck = this.bgmDecks[this.activeBgmSlot];
    if (prevDeck) {
      prevDeck.target = 0;
    }
    this.activeBgmSlot = this.activeBgmSlot === 0 ? 1 : 0;
    if (!kind) {
      const nextDeck = this.bgmDecks[this.activeBgmSlot];
      if (nextDeck) nextDeck.target = 0;
      return;
    }
    this.syncBgmDeck();
  }

  public stopBgm(): void {
    this.desiredBgmKind = null;
    for (const slot of [0, 1] as const) {
      const d = this.bgmDecks[slot];
      if (d) {
        try {
          d.source?.stop();
          d.source?.disconnect();
        } catch {
          // ignore
        }
        d.source = null;
        d.kind = "";
        d.level = 0;
        d.target = 0;
        d.gain.gain.value = 0;
      }
    }
  }

  private syncBgmDeck(): void {
    const wantKind = this.desiredBgmKind;
    if (!wantKind) return;
    if (typeof window === "undefined" || !this.ctx || !this.musBus) return;

    const slot = this.activeBgmSlot;
    let deck = this.bgmDecks[slot];
    if (!deck) {
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.musBus);
      deck = {
        kind: "",
        source: null,
        gain,
        level: 0,
        target: 1.0,
      };
      this.bgmDecks[slot] = deck;
    }
    deck.target = 1.0;
    if (deck.kind === wantKind && deck.source) return;
    if (deck.source) {
      try {
        deck.source.stop();
        deck.source.disconnect();
      } catch {
        // ignore
      }
      deck.source = null;
    }
    deck.kind = wantKind;
    deck.level = 0;
    deck.gain.gain.value = 0;

    void this.loadBuffer(wantKind).then((buf) => {
      if (!buf || !this.ctx || this.desiredBgmKind !== wantKind || this.activeBgmSlot !== slot) return;
      const curDeck = this.bgmDecks[slot];
      if (!curDeck || curDeck.kind !== wantKind) return;
      if (curDeck.source) {
        try {
          curDeck.source.stop();
          curDeck.source.disconnect();
        } catch {
          // ignore
        }
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(curDeck.gain);
      try {
        src.start();
        curDeck.source = src;
      } catch {
        // ignore if suspended
      }
    });
  }

  public setAmbiencePair(realmKind: string, spiritKind: string): void {
    const changed =
      this.desiredAmbKinds.realm !== realmKind ||
      this.desiredAmbKinds.spirit !== spiritKind;
    this.desiredAmbKinds.realm = realmKind;
    this.desiredAmbKinds.spirit = spiritKind;
    if (this.ambOn && changed) {
      this.syncAmbSources();
    }
  }

  public startAmbience(realmKind: string, spiritKind: string, spirit: boolean): void {
    this.ambOn = true;
    this.desiredAmbKinds.realm = realmKind;
    this.desiredAmbKinds.spirit = spiritKind;
    this.desiredAmbTargets.spirit = spirit ? 1.0 : 0.0;
    this.desiredAmbTargets.realm = spirit ? 0.0 : 1.0;
    this.syncAmbSources();
  }

  public setSpiritTarget(spirit: boolean): void {
    if (!this.ambOn) return;
    this.desiredAmbTargets.spirit = spirit ? 1.0 : 0.0;
    this.desiredAmbTargets.realm = spirit ? 0.0 : 1.0;
  }

  public stopAmbience(): void {
    this.ambOn = false;
    for (const key of ["realm", "spirit"] as const) {
      const ch = this.ambChannels[key];
      if (ch) {
        try {
          ch.source?.stop();
        } catch {
          // ignore
        }
        ch.source = null;
        ch.level = 0;
        ch.gain.gain.value = 0;
      }
    }
  }

  private syncAmbSources(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambBus) return;

    for (const key of ["realm", "spirit"] as const) {
      const wantKind = this.desiredAmbKinds[key];
      let ch = this.ambChannels[key];
      if (!ch) {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(this.ambBus);
        ch = {
          kind: "",
          source: null,
          gain,
          level: 0,
          target: this.desiredAmbTargets[key],
        };
        this.ambChannels[key] = ch;
      }
      if (ch.kind === wantKind && ch.source) continue;
      ch.kind = wantKind;
      if (ch.source) {
        try {
          ch.source.stop();
        } catch {
          // ignore
        }
        ch.source = null;
      }
      this.loadBuffer(wantKind).then((buf) => {
        if (!buf || !this.ambOn || !this.ctx) return;
        const curCh = this.ambChannels[key];
        if (!curCh || curCh.kind !== wantKind) return;
        if (curCh.source) {
          try {
            curCh.source.stop();
          } catch {
            // ignore
          }
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(curCh.gain);
        try {
          src.start();
          curCh.source = src;
        } catch {
          // ignore
        }
      });
    }
  }

  public tick(
    delta: number,
    spiritMix = 0.0,
    threatMix = 0.0,
    ctxInfo?: {
      chapter?: number;
      phase?: string;
      endingT?: number;
      dialogueTyping?: boolean;
      incenseUrgency?: number;
      dispelBranch?: boolean;
    },
  ): void {
    // Update transient SFX & dialogue ducking on musBus
    const prevDuckActive = this.musDuckTimer > 0;
    if (this.musDuckTimer > 0) {
      this.musDuckTimer = Math.max(0, this.musDuckTimer - delta);
    }
    const wantDiagDuck = Boolean(ctxInfo?.dialogueTyping);
    if ((prevDuckActive && this.musDuckTimer <= 0) || wantDiagDuck !== this.musDialogueDuck) {
      this.musDialogueDuck = wantDiagDuck;
      this.applyVolumes();
    }

    // Smooth lowpass filter & resonant breath sweep between crisp Living Realm rain (14 kHz)
    // and hushed Spirit Realm (1.35 kHz); musFilter stays luminous (5.2 kHz in Spirit Realm, 950 Hz when paused).
    if (this.ctx && this.ctx.state === "running") {
      const now = this.ctx.currentTime;
      const sm = Math.max(0, Math.min(1, spiritMix));
      if (this.ambFilter) {
        if (this.paused) {
          this.ambFilter.frequency.setTargetAtTime(520, now, 0.08);
          this.ambFilter.Q.setTargetAtTime(0.65, now, 0.08);
        } else {
          const targetFreq = 14000 * Math.pow(1350 / 14000, sm);
          const targetQ = 0.72 + Math.sin(sm * Math.PI) * 1.18 + sm * 0.22;
          this.ambFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
          this.ambFilter.Q.setTargetAtTime(targetQ, now, 0.09);
        }
      }
      if (this.musFilter) {
        const musFreq = this.paused ? 950 : 16000 * Math.pow(5200 / 16000, sm);
        this.musFilter.frequency.setTargetAtTime(musFreq, now, 0.1);
      }
    }

    // Sync target BGM track with 1.6s smooth crossfade across all phases (Title, Opening, Interludes, Ch1-8, Dual Endings)
    if (ctxInfo?.phase) {
      const wantBgm = this.resolveBgmKind(ctxInfo);
      this.setBgmTrack(wantBgm);
    }
    const bgmMaxLinear = dbToLinear(BGM_DB);
    let bgmPlaying = false;
    for (const slot of [0, 1] as const) {
      const deck = this.bgmDecks[slot];
      if (!deck) continue;
      if (deck.level !== deck.target) {
        deck.level = moveToward(deck.level, deck.target, delta / 1.6);
      }
      if (deck.level <= 0.001 && deck.target === 0 && deck.source) {
        try {
          deck.source.stop();
          deck.source.disconnect();
        } catch {
          // ignore
        }
        deck.source = null;
        deck.kind = "";
      }
      if (deck.source && deck.level > 0.05) {
        bgmPlaying = true;
      }
      const lin = deck.level <= 0.001 ? 0 : deck.level * bgmMaxLinear;
      if (this.ctx && typeof deck.gain.gain.setTargetAtTime === "function") {
        deck.gain.gain.setTargetAtTime(lin, this.ctx.currentTime, 0.04);
      } else {
        deck.gain.gain.value = lin;
      }
    }

    // Subtle low-frequency proximity heartbeat pulse when opponent/fog threat is close
    if (threatMix > 0.36 && !this.paused) {
      this.threatPulseCd -= delta;
      if (this.threatPulseCd <= 0) {
        this.playThreatHeartbeat(threatMix);
        this.threatPulseCd = 1.48 - Math.min(1, threatMix) * 0.56;
      }
    } else {
      this.threatPulseCd = Math.min(this.threatPulseCd, 0.35);
    }

    // Restrained night-watch drum (更鼓) & muyu countdown pulse when incense time <= 30s in Living Realm
    const incUrg = Math.max(0, Math.min(1, ctxInfo?.incenseUrgency ?? 0));
    if (incUrg > 0.02 && !this.paused && threatMix <= 0.72) {
      this.urgencyPulseCd -= delta;
      if (this.urgencyPulseCd <= 0) {
        const duckByThreat = threatMix > 0.38 ? 1 - (threatMix - 0.38) * 0.75 : 1.0;
        this.playIncenseUrgencyPulse(incUrg * Math.max(0.45, duckByThreat));
        this.urgencyPulseCd = 1.48 - incUrg * 0.84;
      }
    } else {
      this.urgencyPulseCd = Math.min(this.urgencyPulseCd, 0.42);
    }

    // Restrained chapter-tailored Chaoshan folk ornament & Chapter 8 dawn finale shimmer
    if (!this.paused && ctxInfo?.phase) {
      const phase = ctxInfo.phase;
      const ch = ctxInfo.chapter ?? 1;
      const isDawnFinale =
        phase === "epilogue" || (phase === "ending" && ch === 8 && (ctxInfo.endingT ?? 0) >= 3.05);
      if (isDawnFinale) {
        this.dawnChimeCd -= delta;
        if (this.dawnChimeCd <= 0) {
          this.playDawnChime(Boolean(ctxInfo.dispelBranch));
          this.dawnChimeCd = (bgmPlaying ? 5.2 : 2.9) + Math.random() * 2.8;
        }
      } else if (["tutorial", "explore", "playing"].includes(phase)) {
        this.folkNoteCd -= delta;
        if (this.folkNoteCd <= 0) {
          const duck = ctxInfo.dialogueTyping ? 0.45 : 1.0;
          this.playFolkMotif(ch, spiritMix, duck, bgmPlaying);
          this.folkNoteCd = (bgmPlaying ? 8.5 : 4.6) + Math.random() * (bgmPlaying ? 5.5 : 4.2);
        }
      }
    }

    if (!this.ambOn) return;
    for (const key of ["realm", "spirit"] as const) {
      const ch = this.ambChannels[key];
      if (!ch) continue;
      ch.target = this.desiredAmbTargets[key];
      if (ch.level !== ch.target) {
        ch.level = moveToward(ch.level, ch.target, delta / 0.3);
      }
      const db = -60.0 + ch.level * (AMBIENT_DB + 60.0);
      const linear = ch.level <= 0.001 ? 0 : dbToLinear(db);
      if (this.ctx && typeof ch.gain.gain.setTargetAtTime === "function") {
        ch.gain.gain.setTargetAtTime(linear, this.ctx.currentTime, 0.025);
      } else {
        ch.gain.gain.value = linear;
      }
    }
  }

  /**
   * Surface-material-aware footstep foley synced to articulated stride contact & Ground Reaction Force:
   * - 'wet-stone': cloth-sole heel strike + wet flagstone micro-splash sheen
   * - 'wood-plank': hollow resonant bridge/pier timber thud + restrained board creak overtone
   * - 'mud-bank': damped low-mid river-bank squelch/thud
   * - 'dry-hall': understated quiet ancestral-hall indoor sole tap
   * Includes subtle left/right foot pitch & gain micro-variation so strides never sound robotic.
   */
  public playFootstep(
    intensity = 0.55,
    isElder = false,
    stereoPan = 0,
    material: "wet-stone" | "wood-plank" | "mud-bank" | "dry-hall" = "wet-stone",
    isLeftFoot = true,
    cadenceNorm = 0.85,
  ): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - this.lastFootstepMs < 118) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    this.lastFootstepMs = nowMs;

    const now = ctx.currentTime;
    const footGainBias = isLeftFoot ? 1.03 : 0.95;
    const footPitchBias = isLeftFoot ? 1.035 : 0.965;
    const cadenceBright = 0.92 + Math.max(0, Math.min(1.3, cadenceNorm)) * 0.14;
    const vol = Math.max(0.08, Math.min(1.05, intensity * footGainBias));
    const jitter = (0.95 + Math.random() * 0.10) * footPitchBias;

    let dest: AudioNode = this.fxBus;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, stereoPan)), now);
      panner.connect(this.fxBus);
      dest = panner;
    }

    // 1. Heel-strike body resonance shaped per ground surface material
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = material === "wood-plank" ? "sine" : "triangle";

    let baseHz = isElder ? 105 : 128;
    let decayS = 0.06;
    let thudLevel = 0.032;
    if (material === "wood-plank") {
      baseHz = isElder ? 148 : 178;
      decayS = 0.085;
      thudLevel = 0.038;
    } else if (material === "mud-bank") {
      baseHz = isElder ? 78 : 94;
      decayS = 0.072;
      thudLevel = 0.034;
    } else if (material === "dry-hall") {
      baseHz = isElder ? 118 : 142;
      decayS = 0.048;
      thudLevel = 0.022;
    }

    const startHz = baseHz * jitter * cadenceBright;
    thud.frequency.setValueAtTime(startHz, now);
    thud.frequency.exponentialRampToValueAtTime(Math.max(38, startHz * 0.44), now + decayS * 0.88);
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(thudLevel * vol, now + (material === "mud-bank" ? 0.011 : 0.005));
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + decayS);
    thud.connect(thudGain);
    thudGain.connect(dest);
    thud.start(now);
    thud.stop(now + decayS + 0.01);

    // Optional warm hollow wood overtone for bridge/pier timber planks
    if (material === "wood-plank") {
      const knock = ctx.createOscillator();
      const kGain = ctx.createGain();
      knock.type = "triangle";
      const kHz = (isElder ? 275 : 330) * jitter;
      knock.frequency.setValueAtTime(kHz, now + 0.004);
      knock.frequency.exponentialRampToValueAtTime(kHz * 0.58, now + 0.055);
      kGain.gain.setValueAtTime(0.0001, now + 0.004);
      kGain.gain.linearRampToValueAtTime(0.014 * vol, now + 0.01);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
      knock.connect(kGain);
      kGain.connect(dest);
      knock.start(now + 0.004);
      knock.stop(now + 0.068);
    }

    // 2. Surface texture layer (wet splash / timber scrape / mud squelch / subtle dry cloth)
    const durS = material === "mud-bank" ? 0.095 : material === "dry-hall" ? 0.046 : 0.075;
    const len = Math.floor(ctx.sampleRate * durS);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.pow(1 - u, material === "mud-bank" ? 1.4 : 1.85) * Math.min(1, u * 10);
      ch[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";

    let bpStart = (isElder ? 1280 : 1620) * jitter * cadenceBright;
    let bpEnd = 860;
    let bpQ = 1.65;
    let noiseLevel = 0.026;
    if (material === "wood-plank") {
      bpStart = (isElder ? 620 : 780) * jitter;
      bpEnd = 420;
      bpQ = 2.1;
      noiseLevel = 0.017;
    } else if (material === "mud-bank") {
      bpStart = (isElder ? 520 : 660) * jitter;
      bpEnd = 340;
      bpQ = 1.3;
      noiseLevel = 0.024;
    } else if (material === "dry-hall") {
      bpStart = (isElder ? 960 : 1180) * jitter;
      bpEnd = 680;
      bpQ = 1.8;
      noiseLevel = 0.012;
    }

    bp.frequency.setValueAtTime(bpStart, now);
    bp.frequency.exponentialRampToValueAtTime(bpEnd, now + durS * 0.94);
    bp.Q.value = bpQ;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(noiseLevel * vol, now + (material === "mud-bank" ? 0.016 : 0.009));
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + durS);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
  }

  /** Ethereal celadon harmonic chime + gentle muyu tap when listening to a frozen NPC's heart thought in Spirit Realm */
  public playSpiritHeartWhisper(stereoPan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    let dest: AudioNode = this.fxBus;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, stereoPan)), now);
      panner.connect(this.fxBus);
      dest = panner;
    }

    // Soft hollow wood-heart tap (木鱼泛音)
    const tap = ctx.createOscillator();
    const tapGain = ctx.createGain();
    tap.type = "triangle";
    tap.frequency.setValueAtTime(587.33, now);
    tap.frequency.exponentialRampToValueAtTime(392.0, now + 0.09);
    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(0.036, now + 0.008);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    tap.connect(tapGain);
    tapGain.connect(dest);
    tap.start(now);
    tap.stop(now + 0.15);

    // Shimmering fifth harmonic resonance
    const notes = [880.0, 1318.5];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t0 = now + idx * 0.045;
      osc.frequency.setValueAtTime(hz, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.028 : 0.018, t0 + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.62);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.65);
    });
  }

  /** Restrained celadon porcelain chime when a patrolling mobile lantern enters Spirit reach in Living Realm */
  public playMobileVesselAlignChime(stereoPan = 0, distAtten = 1.0, priority = false): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const dest = this.createSpatialOutput(ctx, stereoPan, distAtten);
    const scale = priority ? 1.0 : 0.62;

    const notes = [659.25, 987.77];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.004, t0 + 0.34);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime((idx === 0 ? 0.022 : 0.015) * scale, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  /** Punchy Ghost-Trick realm-shatter silk snap + Chaoshan small-cymbal accent on Spirit-to-Living Trick actuation */
  public playTrickBreakthroughSting(heavy = false, isVermilion = false, stereoPan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    let dest: AudioNode = this.fxBus;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, stereoPan)), now);
      panner.connect(this.fxBus);
      dest = panner;
    }

    // Low-end kinetic impact punch
    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = "triangle";
    const startHz = isVermilion ? 196 : heavy ? 164 : 210;
    punch.frequency.setValueAtTime(startHz, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(heavy ? 0.085 : 0.062, now + 0.006);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    punch.connect(pGain);
    pGain.connect(dest);
    punch.start(now);
    punch.stop(now + 0.17);

    // Crisp silk-shatter / bronze cymbal transient
    const durS = 0.16;
    const len = Math.floor(ctx.sampleRate * durS);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, 2.2) * 0.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(isVermilion ? 2450 : 3200, now);
    hp.Q.value = 1.9;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(heavy ? 0.055 : 0.04, now + 0.005);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + durS);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
  }

  /** Ceremonial bronze temple chime + rising 4-note Chaoshan pentatonic motif for '命运已改写！' seal stamp */
  public playFateUpdatedCeremony(): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // 1. Deep bronze seal thud + crystalline qing (铜磬) bell
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(130.81, now + 0.08);
    sub.frequency.exponentialRampToValueAtTime(65.4, now + 0.36);
    subGain.gain.setValueAtTime(0.0001, now + 0.08);
    subGain.gain.linearRampToValueAtTime(0.085, now + 0.095);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(subGain);
    subGain.connect(this.fxBus);
    sub.start(now + 0.08);
    sub.stop(now + 0.44);

    // 2. Rising Chaoshan victorious pentatonic phrase (G4 -> A4 -> C5 -> D5 -> G5)
    const phrase = [392.0, 440.0, 523.25, 587.33, 783.99];
    phrase.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const ov = ctx.createOscillator();
      const g = ctx.createGain();
      const ovG = ctx.createGain();
      const t0 = now + 0.06 + idx * 0.065;
      const isLast = idx === phrase.length - 1;
      osc.type = "triangle";
      ov.type = "sine";
      osc.frequency.setValueAtTime(hz, t0);
      ov.frequency.setValueAtTime(hz * 2, t0);
      ovG.gain.value = 0.25;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(isLast ? 0.052 : 0.036, t0 + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (isLast ? 1.15 : 0.42));
      osc.connect(g);
      ov.connect(ovG);
      ovG.connect(g);
      g.connect(this.fxBus!);
      osc.start(t0);
      ov.start(t0);
      osc.stop(t0 + (isLast ? 1.2 : 0.45));
      ov.stop(t0 + (isLast ? 1.2 : 0.45));
    });
  }

  /** Crisp Xuan-paper wind swirl + twin vermilion talisman chime sweeping across stereo space during Ch7 Paper-Craft Transposition */
  public playPaperTransposeWhoosh(fromPan = -0.35, toPan = 0.35): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;

    let dest: AudioNode = this.fxBus;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, fromPan)), now);
      panner.pan.linearRampToValueAtTime(Math.max(-0.85, Math.min(0.85, toPan)), now + 0.32);
      panner.connect(this.fxBus);
      dest = panner;
    }

    // Rustling paper-craft wind sweep
    const durS = 0.34;
    const len = Math.floor(ctx.sampleRate * durS);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.sin(u * Math.PI) * (1 - u * 0.25);
      ch[i] = (Math.random() * 2 - 1) * env * 0.36;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(2150, now + 0.17);
    bp.frequency.exponentialRampToValueAtTime(780, now + durS);
    bp.Q.value = 1.7;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.056, now + 0.08);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + durS);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);

    // Twin symmetrical paper-fire harmonic notes (D5 <-> A5)
    [587.33, 880.0].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + idx * 0.12;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 880.0 : 587.33, t0 + 0.18);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.038, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }

  /**
   * Ascending Chaoshan woodblock + brass harmonic domino-step tick (`1 -> 2 -> 3 -> 4`)
   * for multi-beat Rube Goldberg contraption cascades.
   */
  public playDominoStepTick(stepIdx: number, totalSteps = 3, pan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const out = this.createSpatialOutput(ctx, Math.max(-0.85, Math.min(0.85, pan)), 1.0);

    // Pentatonic ascending pitches (C5 -> D5 -> E5 -> G5 -> A5)
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const idx = Math.max(0, Math.min(scale.length - 1, stepIdx - 1));
    const baseHz = scale[idx];
    const isFinal = stepIdx >= totalSteps;

    // 1. Crisp rosewood muyu / domino knock transient
    const wood = ctx.createOscillator();
    const woodG = ctx.createGain();
    wood.type = "triangle";
    wood.frequency.setValueAtTime(baseHz * 1.5, now);
    wood.frequency.exponentialRampToValueAtTime(baseHz * 0.92, now + 0.055);
    woodG.gain.setValueAtTime(0.0001, now);
    woodG.gain.linearRampToValueAtTime(isFinal ? 0.072 : 0.054, now + 0.004);
    woodG.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    wood.connect(woodG);
    woodG.connect(out);
    wood.start(now);
    wood.stop(now + 0.11);

    // 2. Shimmering brass lock-in overtone (stronger on terminal domino impact)
    const chime = ctx.createOscillator();
    const chimeG = ctx.createGain();
    chime.type = "sine";
    chime.frequency.setValueAtTime(baseHz * (isFinal ? 2.0 : 1.0), now);
    chimeG.gain.setValueAtTime(0.0001, now);
    chimeG.gain.linearRampToValueAtTime(isFinal ? 0.052 : 0.032, now + 0.008);
    chimeG.gain.exponentialRampToValueAtTime(0.0001, now + (isFinal ? 0.28 : 0.16));
    chime.connect(chimeG);
    chimeG.connect(out);
    chime.start(now);
    chime.stop(now + (isFinal ? 0.3 : 0.18));
  }

  /** Forged-iron scissors / metal tool clanging & bouncing onto stone flagstones */
  public playMetalDropBounce(bounceIdx = 0, pan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const atten = Math.pow(0.54, Math.max(0, bounceIdx));
    const out = this.createSpatialOutput(ctx, Math.max(-0.85, Math.min(0.85, pan)), atten);

    // Inharmonic forged-iron partials
    const partials = [1380, 2290, 3540];
    partials.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 1 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(hz * (1 + bounceIdx * 0.03), now);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.96, now + 0.16);
      const amp = (i === 0 ? 0.055 : i === 1 ? 0.038 : 0.024) * atten;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (0.22 - i * 0.04));
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  /** Crisp parabolic water / boiling tea splash foley */
  public playSplashArcFoley(pan = 0): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const out = this.createSpatialOutput(ctx, Math.max(-0.85, Math.min(0.85, pan)), 1.0);

    const durS = 0.19;
    const len = Math.floor(ctx.sampleRate * durS);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * (1 - u * 0.4) * 0.42;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.exponentialRampToValueAtTime(2450, now + 0.08);
    bp.frequency.exponentialRampToValueAtTime(860, now + durS);
    bp.Q.value = 2.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.052, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durS);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now);
  }

  /** Subtle celadon wind-glint cueing that an airborne prop can be caught in Spirit Realm */
  public playMidAirLaunchGlint(pan = 0, atten = 0.85): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const out = this.createSpatialOutput(ctx, Math.max(-0.85, Math.min(0.85, pan)), atten);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.028 * atten, now + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Crisp Ghost-Trick stasis catch lock-in chime or mid-air flick redirect snap */
  public playMidAirStasisCatch(pan = 0, redirect = false): void {
    if (this.volMute || this.volFx <= 0.001 || this.paused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.fxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const out = this.createSpatialOutput(ctx, Math.max(-0.85, Math.min(0.85, pan)), 1.0);

    const notes = redirect ? [880, 1318.5, 1760] : [659.25, 987.77, 1318.5];
    notes.forEach((hz, idx) => {
      const t0 = now + idx * (redirect ? 0.024 : 0.018);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 2 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(hz, t0);
      if (redirect) {
        osc.frequency.exponentialRampToValueAtTime(hz * 1.06, t0 + 0.12);
      }
      const amp = idx === 0 ? 0.044 : idx === 1 ? 0.036 : 0.026;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (redirect ? 0.26 : 0.20));
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }
}

export { YexunAudio as AudioEngine };
