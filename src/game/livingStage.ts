import { CH5_SEG_DUR, VIEW_H, VIEW_W } from './data';
import type { YexunEngine } from './engine';
import { drawMidAirSpiritStasisOverlay, isMidAirVesselNode } from './midAirVessels';
import { drawMobileVesselSpiritOverlay, isMobileVesselNode } from './mobileVessels';
import { clamp, lerp } from './types';

const TAU = Math.PI * 2;

// ================= Offscreen Radial Glow Sprite Cache (Item 8: Zero Per-Frame Gradient Allocation) =================
const GLOW_SPRITE_SIZE = 128;
const GLOW_SPRITE_MAX = 64;
const GLOW_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();

/**
 * Returns a cached 128x128 pre-rendered radial glow sprite quantized to 16-level RGB buckets,
 * replacing dozens of per-frame `ctx.createRadialGradient` allocations with hardware-blitted `drawImage`.
 */
export function getCachedRadialGlowSprite(
  r: number,
  g: number,
  b: number,
  midStop = 0.48,
  midAlpha = 0.42,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const rq = Math.round(clamp(r, 0, 1) * 15) * 17;
  const gq = Math.round(clamp(g, 0, 1) * 15) * 17;
  const bq = Math.round(clamp(b, 0, 1) * 15) * 17;
  const ms = Math.round(clamp(midStop, 0.2, 0.8) * 10);
  const ma = Math.round(clamp(midAlpha, 0.1, 0.85) * 10);
  const key = `${rq}_${gq}_${bq}_${ms}_${ma}`;
  const cached = GLOW_SPRITE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = GLOW_SPRITE_SIZE;
  canvas.height = GLOW_SPRITE_SIZE;
  const c = canvas.getContext('2d');
  if (!c) return null;

  const half = GLOW_SPRITE_SIZE * 0.5;
  const grad = c.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${rq}, ${gq}, ${bq}, 1)`);
  grad.addColorStop(ms / 10, `rgba(${rq}, ${gq}, ${bq}, ${(ma / 10).toFixed(2)})`);
  grad.addColorStop(1, `rgba(${rq}, ${gq}, ${bq}, 0)`);
  c.fillStyle = grad;
  c.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);

  if (GLOW_SPRITE_CACHE.size >= GLOW_SPRITE_MAX) {
    const oldest = GLOW_SPRITE_CACHE.keys().next().value;
    if (oldest !== undefined) GLOW_SPRITE_CACHE.delete(oldest);
  }
  GLOW_SPRITE_CACHE.set(key, canvas);
  return canvas;
}

/**
 * Draws a soft radial glow centered at (x, y) using the cached offscreen sprite when in a browser
 * (falling back gracefully to a direct radial gradient in headless contexts).
 */
export function drawCachedRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  midStop = 0.48,
  midAlpha = 0.42,
): void {
  if (radius <= 0.5 || alpha <= 0.004) return;
  const sprite = getCachedRadialGlowSprite(r, g, b, midStop, midAlpha);
  if (sprite) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * clamp(alpha, 0, 1);
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = prevAlpha;
    return;
  }
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const rq = Math.round(clamp(r, 0, 1) * 255);
  const gq = Math.round(clamp(g, 0, 1) * 255);
  const bq = Math.round(clamp(b, 0, 1) * 255);
  grad.addColorStop(0, `rgba(${rq}, ${gq}, ${bq}, ${clamp(alpha, 0, 1).toFixed(3)})`);
  grad.addColorStop(clamp(midStop, 0.2, 0.8), `rgba(${rq}, ${gq}, ${bq}, ${(clamp(alpha, 0, 1) * midAlpha).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rq}, ${gq}, ${bq}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

export function getGlowSpriteCacheSize(): number {
  return GLOW_SPRITE_CACHE.size;
}

// ================= Character Wake Turbulence Field (Item 1: Human-Passes-Creates-Breeze) =================
export interface WakePulse {
  x: number;
  y: number;
  vx: number;
  strength: number;
  age: number;
  maxAge: number;
}

export interface WakeSample {
  /** Horizontal wake velocity deflection (-1.5..1.5) */
  dx: number;
  /** Gentle upward vortex eddy lift (0..1) */
  lift: number;
  /** Flame/water turbulence excitation (0..1) */
  excite: number;
}

export interface WakeTurbulenceField {
  pulses: WakePulse[];
}

export function createWakeTurbulenceField(): WakeTurbulenceField {
  return { pulses: [] };
}

export function resetWakeTurbulenceField(field: WakeTurbulenceField): void {
  field.pulses.length = 0;
}

export function injectWakePulse(
  field: WakeTurbulenceField,
  x: number,
  y: number,
  vx: number,
  strength = 0.75,
  maxAge = 1.05,
): void {
  if (Math.abs(vx) < 12 && strength < 0.2) return;
  if (field.pulses.length >= 24) {
    field.pulses.shift();
  }
  field.pulses.push({
    x,
    y,
    vx: clamp(vx, -260, 260),
    strength: clamp(strength, 0.1, 1.35),
    age: 0,
    maxAge: clamp(maxAge, 0.4, 1.8),
  });
}

export function stepWakeTurbulenceField(field: WakeTurbulenceField, dt: number): void {
  if (field.pulses.length === 0 || dt <= 0) return;
  const safeDt = Math.min(dt, 0.1);
  let write = 0;
  for (let i = 0; i < field.pulses.length; i++) {
    const p = field.pulses[i];
    p.age += safeDt;
    if (p.age >= p.maxAge) continue;
    // Wake pocket drifts gently in the character's travel direction and rises slightly as air swirls
    p.x += p.vx * safeDt * 0.22;
    p.y -= 10 * safeDt;
    p.vx *= Math.exp(-2.6 * safeDt);
    field.pulses[write++] = p;
  }
  field.pulses.length = write;
}

export function sampleWakeTurbulence(field: WakeTurbulenceField | undefined, x: number, y: number): WakeSample {
  if (!field || field.pulses.length === 0) return { dx: 0, lift: 0, excite: 0 };
  let dx = 0;
  let lift = 0;
  let excite = 0;
  for (let i = 0; i < field.pulses.length; i++) {
    const p = field.pulses[i];
    const u = clamp(p.age / p.maxAge, 0, 1);
    const radius = 64 + u * 86;
    const ddx = x - p.x;
    const ddy = (y - p.y) * 1.15;
    const d2 = ddx * ddx + ddy * ddy;
    if (d2 >= radius * radius) continue;
    const falloff = 1 - Math.sqrt(d2) / radius;
    const env = (u < 0.14 ? u / 0.14 : Math.pow(1 - (u - 0.14) / 0.86, 1.45)) * falloff * falloff * p.strength;
    if (env <= 0.002) continue;
    const dirNorm = clamp(p.vx / 115, -1.25, 1.25);
    dx += dirNorm * env * 0.92;
    lift += env * 0.45;
    excite += env * (0.45 + Math.abs(dirNorm) * 0.55);
  }
  return {
    dx: clamp(dx, -1.45, 1.45),
    lift: clamp(lift, 0, 1.0),
    excite: clamp(excite, 0, 1.1),
  };
}

// ================= Improved Perlin Noise (1D & 2D) for Organic Flame Breathing & Wall Shadow Tremor =================
const PERLIN_PERM = new Uint8Array(512);
(() => {
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  // Deterministic Fisher-Yates shuffle seeded for Chaoshan nocturnal light harmony
  let s = 0x51a7c3d9;
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i++) PERLIN_PERM[i] = base[i & 255];
})();

function perlinFade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function perlinGrad1(hash: number, x: number): number {
  // Smooth continuous 1D gradients in [-1, 1]
  const g = ((hash & 15) / 7.5) - 1.0;
  return g * x;
}

function perlinGrad2(hash: number, x: number, y: number): number {
  switch (hash & 7) {
    case 0:
      return x + y;
    case 1:
      return -x + y;
    case 2:
      return x - y;
    case 3:
      return -x - y;
    case 4:
      return x;
    case 5:
      return -x;
    case 6:
      return y;
    default:
      return -y;
  }
}

/**
 * 1D Improved Gradient Perlin Noise returning smooth non-periodic values in roughly [-1, 1].
 */
export function perlin1D(x: number): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const X = xi & 255;
  const u = perlinFade(xf);
  const g0 = perlinGrad1(PERLIN_PERM[X], xf);
  const g1 = perlinGrad1(PERLIN_PERM[X + 1], xf - 1);
  return clamp(lerp(g0, g1, u) * 1.9, -1, 1);
}

/**
 * 2D Improved Gradient Perlin Noise returning smooth non-periodic values in roughly [-1, 1].
 */
export function perlin2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const X = xi & 255;
  const Y = yi & 255;
  const u = perlinFade(xf);
  const v = perlinFade(yf);

  const aa = PERLIN_PERM[PERLIN_PERM[X] + Y];
  const ab = PERLIN_PERM[PERLIN_PERM[X] + Y + 1];
  const ba = PERLIN_PERM[PERLIN_PERM[X + 1] + Y];
  const bb = PERLIN_PERM[PERLIN_PERM[X + 1] + Y + 1];

  const x1 = lerp(perlinGrad2(aa, xf, yf), perlinGrad2(ba, xf - 1, yf), u);
  const x2 = lerp(perlinGrad2(ab, xf, yf - 1), perlinGrad2(bb, xf - 1, yf - 1), u);
  return clamp(lerp(x1, x2, v) * 1.35, -1, 1);
}

export type FlameFlickerKind = 'candle' | 'lantern' | 'everlamp' | 'ember';

export interface FlamePerlinSample {
  /** Overall breathing luminous intensity multiplier (~0.70..1.35) */
  intensity: number;
  /** Slow organic lung-like flame breath in [0..1] */
  breath: number;
  /** Crisp high-frequency wick/draft micro-tremor in [-1..1] */
  tremor: number;
  /** 2D Perlin-driven light-origin micro-jitter (px) driving wall-cast shadow tremble */
  jitterX: number;
  jitterY: number;
  /** Warm color temperature factor [0..1] (0 = deeper cinnabar-ochre dip, 1 = bright beeswax-gold swell) */
  warmthShift: number;
  /** Organic flame tip lean offset (px) combining Perlin turbulence and night wind */
  leanX: number;
}

/**
 * Multi-octave Perlin Noise (fBm) flickering synthesizer calibrated for Chaoshan ink-wash candlelight:
 * - Octave 1 (0.46 Hz): calm poetic breathing swell
 * - Octave 2 (1.62 Hz): organic nocturnal draft undulations
 * - Octave 3 (4.85 Hz): delicate wick crackle & wall shadow micro-tremor
 * - 2D Perlin spatial-temporal drift: coherent light-origin wander for wall shadow parallax
 */
export function sampleFlamePerlinFlicker(
  seed: number,
  t: number,
  kind: FlameFlickerKind = 'candle',
  wind = 0.25,
  excite = 0,
  reducedMotion = false,
  fragility = 0,
): FlamePerlinSample {
  if (reducedMotion) {
    return {
      intensity: 1.0 + excite * 0.16,
      breath: 0.5,
      tremor: 0,
      jitterX: 0,
      jitterY: 0,
      warmthShift: 0.5,
      leanX: 0,
    };
  }

  const s = seed * 3.173;
  const speedMul = kind === 'candle' ? 1.08 : kind === 'everlamp' ? 0.88 : kind === 'lantern' ? 0.78 : 0.62;
  const tt = t * speedMul;

  // 3-octave non-periodic Perlin fBm
  const slowBreathN = perlin1D(tt * 0.46 + s);
  const draftN = perlin1D(tt * 1.62 + s * 1.73 + 19.4);
  const microN = perlin1D(tt * 4.85 + s * 2.91 + 57.1);

  // Subtle asymmetric breathing curve so swells linger softly and dips feel like a gentle breeze brush
  const breath = clamp(0.5 + slowBreathN * 0.48, 0, 1);
  const windTurbulence = clamp(Math.abs(wind), 0, 1.5);
  const fragBoost = 1 + clamp(fragility, 0, 1) * 0.85;

  const breathAmp =
    kind === 'candle' ? 0.17 : kind === 'everlamp' ? 0.19 : kind === 'lantern' ? 0.12 : 0.14;
  const draftAmp =
    (kind === 'candle' ? 0.11 : kind === 'everlamp' ? 0.12 : kind === 'lantern' ? 0.065 : 0.075) *
    (0.85 + windTurbulence * 0.45) *
    fragBoost;
  const microAmp =
    (kind === 'candle' ? 0.068 : kind === 'everlamp' ? 0.062 : kind === 'lantern' ? 0.032 : 0.035) *
    (0.8 + windTurbulence * 0.55) *
    fragBoost;

  // Occasional soft draft dip when low & mid octaves align negatively
  const combined = slowBreathN * breathAmp + draftN * draftAmp + microN * microAmp;
  const dip = combined < -0.14 ? (combined + 0.14) * 0.55 : 0;
  const intensity = clamp(1.0 + combined + dip + excite * 0.32, 0.66, 1.48);

  // Coherent 2D Perlin light-origin wander for wall shadow & halo micro-tremor
  const jScale =
    (kind === 'candle' ? 3.2 : kind === 'everlamp' ? 2.8 : kind === 'lantern' ? 2.2 : 1.5) *
    (0.85 + windTurbulence * 0.4 + excite * 0.55) *
    fragBoost;
  const jx = perlin2D(tt * 2.15 + s, s * 0.41 + 7.3) * jScale + microN * jScale * 0.24;
  const jy = perlin2D(s * 0.53 + 13.7, tt * 2.45 + s) * (jScale * 0.72) + slowBreathN * 0.85;

  const leanX =
    wind * (kind === 'lantern' ? 1.4 : 2.9) +
    perlin1D(tt * 3.2 + s * 1.37 + 91.2) * (kind === 'candle' ? 2.3 : 1.4) * (0.85 + windTurbulence * 0.45);

  const warmthShift = clamp(0.52 + (intensity - 1.0) * 1.45, 0, 1);

  return {
    intensity,
    breath,
    tremor: microN,
    jitterX: jx,
    jitterY: jy,
    warmthShift,
    leanX,
  };
}

export type PropKineticKind =
  | 'hanging'
  | 'cloth'
  | 'percussion'
  | 'flame'
  | 'water'
  | 'buoyant'
  | 'paper'
  | 'horn'
  | 'rigid';

export interface PropKineticProfile {
  kind: PropKineticKind;
  /** Vertical pivot fraction inside sprite [0 = top mount, 0.5 = center, 1 = bottom base] */
  pivotFracY: number;
  /** Harmonic angular spring stiffness */
  rotStiff: number;
  /** Angular viscous damping */
  rotDamp: number;
  /** Squash-and-stretch spring stiffness */
  squashStiff: number;
  /** Squash-and-stretch damping */
  squashDamp: number;
  /** Ambient wind sway sensitivity (radians or shear) */
  windGain: number;
  /** Ambient secondary phase frequency multiplier */
  idleFreq: number;
  /** Impulse strength when player triggers Act on this prop */
  actRotImpulse: number;
  actSquashImpulse: number;
  actDyImpulse: number;
  actShearImpulse: number;
  /** True if hitting/acting this prop warrants a crisp Ghost Trick micro hit-stop */
  heavyHit?: boolean;
}

export interface PropKineticState {
  angle: number;
  angVel: number;
  dx: number;
  vx: number;
  dy: number;
  vy: number;
  squash: number;
  squashVel: number;
  shear: number;
  shearVel: number;
  /** 0..1 excitation energy (flare for flames, ripple boost for water, shimmer for cloth) */
  excite: number;
  seed: number;
}

export interface EvaluatedPropTransform {
  dx: number;
  dy: number;
  rot: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  pivotFracY: number;
  excite: number;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 10007;
}

// ================= Global Chaoshan Breeze Field (Non-Periodic 2D Perlin fBm + Gust Fronts) =================

export interface BreezeFieldConfig {
  /** Dominant horizontal wind direction (-1 = east-to-west / leftward, +1 = west-to-east / rightward) */
  dirX: number;
  /** Subtle vertical draft bias (negative = gentle upward courtyard thermal) */
  dirY: number;
  /** Baseline ambient breeze strength [0..1.5] */
  baseStrength: number;
  /** Strength of intermittent non-periodic passing gusts [0..1.2] */
  gustiness: number;
  /** Local micro-eddy turbulence & cloth/leaf flutter amplitude [0..1.0] */
  turbulence: number;
  /** Advection speed of traveling wind waves across the stage */
  flowSpeed: number;
  /** Spatial frequency of traveling air-mass waves (1/px) */
  spatialScale: number;
}

export interface BreezeFieldState {
  /** Current smoothed active breeze parameters */
  config: BreezeFieldConfig;
  /** Target preset parameters (smoothly interpolated on chapter/atmosphere changes) */
  targetConfig: BreezeFieldConfig;
  /** Non-periodic flow clock driven by YexunEngine livingClock (freezes in Spirit Realm) */
  flowClock: number;
  /** Transient gust burst energy [0..1.2] injected by wind/percussion/shockwave events */
  gustEnergy: number;
  /** Horizontal direction bias of active transient gust (-1 | +1) */
  gustDirX: number;
  /** Exponential decay rate (1/s) of transient gust energy */
  gustDecay: number;
  /** Deterministic spatial seed offset */
  seed: number;
}

export interface BreezeSample {
  /** Signed horizontal wind force (typically -1.5..+1.5, following preset dirX) */
  x: number;
  /** Subtle vertical draft/eddy force (typically -0.45..+0.45) */
  y: number;
  /** Non-negative local wind speed magnitude */
  speed: number;
  /** Normalized dominant horizontal direction (-1..+1) */
  dirX: number;
  /** Intermittent passing gust front intensity [0..1.5] */
  gust: number;
  /** Mid-frequency local vortex/eddy curl in [-1..1] */
  turbulence: number;
  /** Crisp non-periodic cloth/leaf/flame-tip flutter in [-1..1] */
  flutter: number;
}

/**
 * Preset Chaoshan temple-fair micro-climates per chapter so flags, candle flames,
 * incense smoke, foliage, and drifting leaves share a coherent nocturnal breeze.
 */
export const CHAPTER_BREEZE_PRESETS: Record<number, BreezeFieldConfig> = {
  // Ch1 庙埕夜巡: gentle eastward courtyard night breeze drifting incense & white ritual banner across the temple yard
  1: {
    dirX: 1.0,
    dirY: -0.08,
    baseStrength: 0.58,
    gustiness: 0.48,
    turbulence: 0.38,
    flowSpeed: 0.74,
    spatialScale: 0.0021,
  },
  // Ch2 老街花轿: lively shophouse alley draft sweeping along the lantern street
  2: {
    dirX: 0.86,
    dirY: -0.05,
    baseStrength: 0.68,
    gustiness: 0.60,
    turbulence: 0.46,
    flowSpeed: 0.86,
    spatialScale: 0.0024,
  },
  // Ch3 宗祠夜守: hushed indoor ancestral hall cross-draft curling censer smoke gently leftward
  3: {
    dirX: -0.68,
    dirY: -0.10,
    baseStrength: 0.34,
    gustiness: 0.28,
    turbulence: 0.26,
    flowSpeed: 0.52,
    spatialScale: 0.0018,
  },
  // Ch4 韩江渡口: brisk riverside breeze sweeping from the water across bamboo leaves & ferry lanterns
  4: {
    dirX: -1.0,
    dirY: -0.04,
    baseStrength: 0.88,
    gustiness: 0.72,
    turbulence: 0.52,
    flowSpeed: 1.02,
    spatialScale: 0.0025,
  },
  // Ch5 长明灯守夜: shifting nocturnal draft testing the fragile everlamp flame
  5: {
    dirX: 0.76,
    dirY: -0.08,
    baseStrength: 0.48,
    gustiness: 0.54,
    turbulence: 0.42,
    flowSpeed: 0.68,
    spatialScale: 0.0022,
  },
  // Ch6 巡游破晓: expansive Chaoshan procession breeze (softens calmly during Dawn finale)
  6: {
    dirX: 0.92,
    dirY: -0.06,
    baseStrength: 0.72,
    gustiness: 0.56,
    turbulence: 0.40,
    flowSpeed: 0.82,
    spatialScale: 0.0020,
  },
};

export function createBreezeFieldState(chapter = 1): BreezeFieldState {
  const preset = CHAPTER_BREEZE_PRESETS[chapter] ?? CHAPTER_BREEZE_PRESETS[1];
  return {
    config: { ...preset },
    targetConfig: { ...preset },
    flowClock: 0,
    gustEnergy: 0,
    gustDirX: preset.dirX >= 0 ? 1 : -1,
    gustDecay: 1.45,
    seed: (chapter * 17.31 + 3.7) % 97,
  };
}

export function setBreezeFieldConfig(
  state: BreezeFieldState,
  patch: Partial<BreezeFieldConfig>,
  immediate = false,
): void {
  state.targetConfig = {
    dirX: clamp(patch.dirX ?? state.targetConfig.dirX, -1.5, 1.5),
    dirY: clamp(patch.dirY ?? state.targetConfig.dirY, -0.6, 0.6),
    baseStrength: clamp(patch.baseStrength ?? state.targetConfig.baseStrength, 0, 1.8),
    gustiness: clamp(patch.gustiness ?? state.targetConfig.gustiness, 0, 1.4),
    turbulence: clamp(patch.turbulence ?? state.targetConfig.turbulence, 0, 1.2),
    flowSpeed: clamp(patch.flowSpeed ?? state.targetConfig.flowSpeed, 0.1, 2.2),
    spatialScale: clamp(patch.spatialScale ?? state.targetConfig.spatialScale, 0.0008, 0.006),
  };
  if (immediate) {
    state.config = { ...state.targetConfig };
  }
}

export function triggerBreezeFieldGust(
  state: BreezeFieldState,
  strength = 0.6,
  dirX?: number,
  decayRate = 1.45,
): void {
  state.gustEnergy = clamp(Math.max(state.gustEnergy, strength), 0, 1.25);
  state.gustDirX = dirX !== undefined ? (dirX >= 0 ? 1 : -1) : state.config.dirX >= 0 ? 1 : -1;
  state.gustDecay = clamp(decayRate, 0.4, 4.0);
}

export function stepBreezeField(
  state: BreezeFieldState,
  dt: number,
  livingRate: number,
): void {
  const effDt = Math.max(0, dt) * clamp(livingRate, 0, 1.5);
  state.flowClock += effDt * state.config.flowSpeed;
  if (state.gustEnergy > 0.001) {
    state.gustEnergy = Math.max(0, state.gustEnergy * Math.exp(-state.gustDecay * effDt));
  } else {
    state.gustEnergy = 0;
  }

  const blend = 1 - Math.exp(-Math.max(0, dt) * 2.4);
  const c = state.config;
  const t = state.targetConfig;
  c.dirX = lerp(c.dirX, t.dirX, blend);
  c.dirY = lerp(c.dirY, t.dirY, blend);
  c.baseStrength = lerp(c.baseStrength, t.baseStrength, blend);
  c.gustiness = lerp(c.gustiness, t.gustiness, blend);
  c.turbulence = lerp(c.turbulence, t.turbulence, blend);
  c.flowSpeed = lerp(c.flowSpeed, t.flowSpeed, blend);
  c.spatialScale = lerp(c.spatialScale, t.spatialScale, blend);
}

const NEUTRAL_BREEZE: BreezeSample = {
  x: 0.16,
  y: -0.02,
  speed: 0.16,
  dirX: 1,
  gust: 0,
  turbulence: 0,
  flutter: 0,
};

/**
 * Samples the global non-periodic Chaoshan Breeze Field at any (worldX, worldY) coordinate.
 * Combines 3-octave 2D Perlin fBm traveling along the preset wind direction with intermittent
 * passing gust fronts and transient prop-triggered wind pulses.
 */
export function sampleBreezeField(
  state: BreezeFieldState | undefined,
  worldX: number,
  worldY = 360,
  localSeed = 0,
  reducedMotion = false,
): BreezeSample {
  if (reducedMotion) {
    const dir = state ? (state.config.dirX >= 0 ? 1 : -1) : 1;
    const str = state ? state.config.baseStrength * 0.25 : 0.16;
    return {
      x: dir * str,
      y: -0.02,
      speed: Math.abs(str),
      dirX: dir,
      gust: 0,
      turbulence: 0,
      flutter: 0,
    };
  }
  if (!state) return NEUTRAL_BREEZE;

  const c = state.config;
  const dirSign = Math.abs(c.dirX) > 0.04 ? Math.sign(c.dirX) : 1;
  const dirMag = Math.max(0.25, Math.abs(c.dirX));
  const t = state.flowClock;
  const sx = worldX * c.spatialScale;
  const sy = worldY * 0.0018;
  const adv = t * dirSign;

  // Octave 1: broad, non-periodic traveling airmass undulation
  const macro = perlin2D(sx - adv * 0.42 + state.seed, sy + 4.1);
  // Octave 2: medium courtyard eddy / swirl
  const eddy = perlin2D(sx * 2.15 - adv * 1.12 + 23.7 + localSeed * 0.31, sy * 1.85 - t * 0.28 + 11.4);
  // Octave 3: fine cloth/leaf/flame-tip non-periodic micro-flutter
  const flutter = perlin2D(sx * 4.25 - adv * 2.75 + localSeed * 1.73, sy * 2.6 + 41.3);

  // Intermittent passing gust front (stays calm most of the time, rises organically when Perlin peaks)
  const rawGust = perlin1D(t * 0.31 - worldX * 0.00072 * dirSign + state.seed * 0.67 + 7.3);
  const ambientGust = Math.pow(clamp((rawGust - 0.12) / 0.88, 0, 1), 1.65) * c.gustiness;
  const totalGust = clamp(ambientGust + state.gustEnergy, 0, 1.5);

  // Combine steady preset drift + organic Perlin breath + passing gust + local turbulence
  const steadyFlow = c.baseStrength * (0.72 + macro * 0.44);
  const gustForceX = ambientGust * dirSign * 0.92 + state.gustEnergy * state.gustDirX * 0.95;
  const x =
    dirSign * dirMag * steadyFlow +
    gustForceX +
    eddy * c.turbulence * 0.42 +
    flutter * c.turbulence * 0.16;

  // Subtle vertical thermal / curling cross-draft
  const vertNoise = perlin2D(sx * 1.65 + 53.2, sy * 2.1 - t * 0.72 + localSeed * 0.47);
  const y = c.dirY * (c.baseStrength + totalGust * 0.5) + vertNoise * c.turbulence * 0.28;
  const speed = Math.hypot(x, y);

  return {
    x,
    y,
    speed,
    dirX: dirSign,
    gust: totalGust,
    turbulence: eddy,
    flutter,
  };
}

/**
 * Coherent spatial traveling night-breeze wave across the Chaoshan village stage.
 * Delegates to the engine's Global Breeze Field when provided, or uses non-periodic
 * 2D Perlin fBm fallback so wind motion is never mechanically periodic.
 */
export function sampleNightWind(
  worldX: number,
  livingClock: number,
  breeze?: BreezeFieldState,
  worldY = 360,
  localSeed = 0,
): number {
  if (breeze) {
    return sampleBreezeField(breeze, worldX, worldY, localSeed, false).x;
  }
  const sx = worldX * 0.0021;
  const macro = perlin2D(sx - livingClock * 0.32, worldY * 0.0018 + 4.1);
  const eddy = perlin2D(sx * 2.2 - livingClock * 0.92 + 17.3 + localSeed, 9.7);
  const gustRaw = perlin1D(livingClock * 0.24 - worldX * 0.0007 + 7.3);
  const gust = Math.pow(clamp((gustRaw - 0.12) / 0.88, 0, 1), 1.65) * 0.56;
  return 0.44 + macro * 0.28 + gust + eddy * 0.16;
}

const DEFAULT_PROP_PROFILE: PropKineticProfile = {
  kind: 'rigid',
  pivotFracY: 0.92,
  rotStiff: 170,
  rotDamp: 12.5,
  squashStiff: 260,
  squashDamp: 15,
  windGain: 0.0,
  idleFreq: 0.0,
  actRotImpulse: 0.18,
  actSquashImpulse: 0.0,
  actDyImpulse: 0.0,
  actShearImpulse: 0.0,
};

const PROP_PROFILES: Record<string, PropKineticProfile> = {
  // === Chapter 1 Courtyard Props ===
  lantern: {
    // Top-loop hanging paper lotus lantern: true pendulum
    kind: 'hanging',
    pivotFracY: 0.06,
    rotStiff: 26,
    rotDamp: 2.3,
    squashStiff: 210,
    squashDamp: 14,
    windGain: 0.064,
    idleFreq: 1.05,
    actRotImpulse: 1.95,
    actSquashImpulse: 0.18,
    actDyImpulse: -10,
    actShearImpulse: 0.0,
  },
  beam: {
    // Horizontal bamboo crossbeam lashed at both ends: stays steady at idle, creaks in-place on actuation
    kind: 'rigid',
    pivotFracY: 0.5,
    rotStiff: 150,
    rotDamp: 10.5,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.22,
    actSquashImpulse: 0.0,
    actDyImpulse: 4,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  crackers: {
    // Top-loop hanging firecracker string (automatically switches to grounded stillness when fallen)
    kind: 'hanging',
    pivotFracY: 0.06,
    rotStiff: 34,
    rotDamp: 2.6,
    squashStiff: 240,
    squashDamp: 13.5,
    windGain: 0.052,
    idleFreq: 1.24,
    actRotImpulse: 2.1,
    actSquashImpulse: 0.45,
    actDyImpulse: -18,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  flag: {
    // Upright bamboo pole stays straight; localized renderer animates ONLY the right-side silk banner
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 220,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  gong: {
    // Floor-mounted wooden frame stays planted; localized renderer vibrates ONLY the hanging bronze gong disc
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  drum: {
    // 4-legged wooden drum stand stays planted; localized renderer thumps ONLY the upper drum barrel
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  loudspeaker: {
    // Handheld horn resting on ground: tight acoustic recoil shudder, no airborne hopping
    kind: 'horn',
    pivotFracY: 0.78,
    rotStiff: 175,
    rotDamp: 10.5,
    squashStiff: 310,
    squashDamp: 13.5,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: -0.42,
    actSquashImpulse: -0.65,
    actDyImpulse: 0.0,
    actShearImpulse: 0.12,
  },
  candle: {
    // Heavy bronze candlesticks stay stationary; localized renderer flickers & slants ONLY the top flame tips
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  incense: {
    // Heavy cast-bronze courtyard cauldron: rock-solid stationary body; only smoke & embers react
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  vat: {
    // Stone-propped heavy earthenware water vat: never tilts/jumps; water ripples animate inside
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  sedan: {
    // Heavy carved wooden palanquin: subtle grounded creak on actuation, legs stay planted
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 165,
    rotDamp: 11.5,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.16,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  umbrella: {
    // Rigid bamboo-ribbed oiled-paper umbrella: stays steady at idle, crisp twirl/spread on open
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 115,
    rotDamp: 8.5,
    squashStiff: 240,
    squashDamp: 14,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.58,
    actSquashImpulse: 0.25,
    actDyImpulse: -8,
    actShearImpulse: 0.0,
  },
  teasign: {
    // Rigid hanging wooden signboard on V-rope: pure rigid top-knot pendulum, zero cloth skew
    kind: 'hanging',
    pivotFracY: 0.08,
    rotStiff: 34,
    rotDamp: 3.1,
    squashStiff: 240,
    squashDamp: 15,
    windGain: 0.044,
    idleFreq: 1.2,
    actRotImpulse: 1.45,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  paperfig: {
    // Standing bamboo-skeleton paper effigy: body stays planted on feet; dedicated paperHead rotates cleanly
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 210,
    rotDamp: 15,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },

  // === Chapters 2–6 Props ===
  lampstand: {
    // Hanging paper lantern on carrying pole: true top-loop pendulum
    kind: 'hanging',
    pivotFracY: 0.08,
    rotStiff: 28,
    rotDamp: 2.5,
    squashStiff: 220,
    squashDamp: 14,
    windGain: 0.048,
    idleFreq: 1.0,
    actRotImpulse: 1.45,
    actSquashImpulse: 0.14,
    actDyImpulse: -10,
    actShearImpulse: 0.0,
  },
  censer: {
    // Stone Tudigong incense bowl on stone slab: rock-solid; localized renderer animates ONLY top smoke
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  hallcenser: {
    // Massive carved wooden ancestral altar table: rock-solid; localized renderer animates ONLY smoke & flames
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  oldcenser: {
    // Heavy cracked bronze censer bowl: rock-solid; embers & wisps glow inside
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  palanquin: {
    // Heavy 4-legged wooden palanquin: subtle grounded creak rock on actuation, zero hop/squash
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 165,
    rotDamp: 11.5,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.16,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  minisedan: {
    // Grounded bamboo paper sedan: frame stays planted; localized renderer animates ONLY the hanging curtains
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 220,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  horse: {
    // Standing 4-legged bamboo paper horse: hooves stay planted; crisp subtle head/neck turn cue on actuation
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 185,
    rotDamp: 13.5,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.14,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  bell: {
    // Floor-standing 2-pillar wooden bell rack on stone pedestals: rack stays rigid; localized renderer swings ONLY inner bronze bell
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  bridgebell: {
    // Small hanging bronze bell tied to bridge: true top-pivoted pendulum
    kind: 'hanging',
    pivotFracY: 0.08,
    rotStiff: 34,
    rotDamp: 2.5,
    squashStiff: 260,
    squashDamp: 14,
    windGain: 0.042,
    idleFreq: 1.16,
    actRotImpulse: 2.2,
    actSquashImpulse: 0.18,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  templebell: {
    // Hanging eave bronze bell at Tudigong temple: true top-pivoted pendulum
    kind: 'hanging',
    pivotFracY: 0.08,
    rotStiff: 30,
    rotDamp: 2.4,
    squashStiff: 260,
    squashDamp: 14,
    windGain: 0.028,
    idleFreq: 0.96,
    actRotImpulse: 2.1,
    actSquashImpulse: 0.18,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  deepgong: {
    // Floor-standing wooden gong frame: frame stays rigid; localized renderer vibrates ONLY hanging bronze gong
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  gengbang: {
    // Ground-planted 2-pillar tiled pavilion frame: frame stays rigid; localized renderer swings ONLY suspended clapper
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
    heavyHit: true,
  },
  doorring: {
    // Feathered red wooden door plank + mounted iron knocker: door panel NEVER swings; micro knock pulse via excite
    kind: 'rigid',
    pivotFracY: 0.5,
    rotStiff: 260,
    rotDamp: 18,
    squashStiff: 280,
    squashDamp: 18,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  boat: {
    // Moored wooden ferry boat on river water: true buoyant swell & roll
    kind: 'buoyant',
    pivotFracY: 0.78,
    rotStiff: 22,
    rotDamp: 2.4,
    squashStiff: 180,
    squashDamp: 12,
    windGain: 0.028,
    idleFreq: 0.88,
    actRotImpulse: 0.72,
    actSquashImpulse: 0.0,
    actDyImpulse: 22,
    actShearImpulse: 0.0,
  },
  riverlamp: {
    // Iron kerosene hurricane lantern hanging by its top wire bail handle at the river pier (NOT floating on water)
    kind: 'hanging',
    pivotFracY: 0.06,
    rotStiff: 34,
    rotDamp: 3.1,
    squashStiff: 240,
    squashDamp: 15,
    windGain: 0.036,
    idleFreq: 1.08,
    actRotImpulse: 1.25,
    actSquashImpulse: 0.0,
    actDyImpulse: -8,
    actShearImpulse: 0.0,
  },
  bridgerope: {
    // Two bridge wooden pilings stay planted; localized renderer sways/twangs ONLY the middle hemp rope span
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  everlamp: {
    // 4-legged wooden stool + heavy bronze oil basin stay rigid; localized renderer flickers ONLY the wick flame
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  shrine: {
    // Solid carved-stone tiled wayside Tudigong shrine: completely immovable; only inner flame & incense smoke move
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  porridge: {
    // Heavy wheeled wooden porridge cart: cart & cauldron stay rigid; localized renderer flutters awning flaps & steam surges
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  sign: {
    // Solid bamboo divination slip ("逢冲则避"签): rigid resting slip, NOT a cloth banner
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 210,
    rotDamp: 14,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.12,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  signboard: {
    // Hanging wooden shop plaque: rigid top-hung pendulum
    kind: 'hanging',
    pivotFracY: 0.1,
    rotStiff: 34,
    rotDamp: 3.0,
    squashStiff: 240,
    squashDamp: 15,
    windGain: 0.044,
    idleFreq: 1.24,
    actRotImpulse: 1.4,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  sticks: {
    // Solid bamboo divination tube on altar table: subtle inviting base-pivoted looping wobble + crisp shake-rattle on actuation
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 165,
    rotDamp: 8.5,
    squashStiff: 260,
    squashDamp: 15,
    windGain: 0.0,
    idleFreq: 2.55,
    actRotImpulse: 0.85,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  roster: {
    // 4-legged wooden archive cabinet stays rigid; localized renderer rustles ONLY the top open ledger pages on actuation
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  papercargo: {
    // Carrying pole with bundled bamboo & tied paper stacks resting on floor: rigid at idle, crisp rustle shudder on actuation
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 190,
    rotDamp: 13,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.18,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  chest: {
    // Heavy iron-bound wooden trunk: stays planted; lid rattle tremor via excite without hopping/rocking
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 220,
    rotDamp: 15,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.08,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  teatable: {
    // 4-legged wooden Gongfu tea table stays rigid; localized renderer curls ONLY teapot steam & lid rattle
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 240,
    rotDamp: 16,
    squashStiff: 280,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.0,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  oilpot: {
    // Small stoneware oil pot on altar: still at idle, subtle in-place lid clink tremor on actuation
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 185,
    rotDamp: 12,
    squashStiff: 260,
    squashDamp: 15,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.32,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  cake: {
    // Plate of Chaoshan red peach cakes on table: still at idle, subtle grounded nudge on actuation
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 195,
    rotDamp: 13,
    squashStiff: 260,
    squashDamp: 15,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.18,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  bamboo: {
    // Heavy stack of bamboo poles, ladder & woven baskets in storeroom: stays grounded, slight clatter rattle only
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 190,
    rotDamp: 13,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.16,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  sedanrem: {
    // Collapsed bamboo-frame paper sedan wreck on floor: stays grounded; tattered cloth rustles slightly on actuation
    kind: 'rigid',
    pivotFracY: 0.94,
    rotStiff: 205,
    rotDamp: 14,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.12,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
  sedanrope: {
    // Carrying pole with two coiled hemp ropes on ground: stays steady at idle, crisp rope shudder on actuation
    kind: 'rigid',
    pivotFracY: 0.92,
    rotStiff: 190,
    rotDamp: 13,
    squashStiff: 260,
    squashDamp: 16,
    windGain: 0.0,
    idleFreq: 0.0,
    actRotImpulse: 0.2,
    actSquashImpulse: 0.0,
    actDyImpulse: 0.0,
    actShearImpulse: 0.0,
  },
};

export function getPropKineticProfile(id: string): PropKineticProfile {
  return PROP_PROFILES[id] ?? DEFAULT_PROP_PROFILE;
}

export function ensurePropKineticState(
  bank: Record<string, PropKineticState>,
  id: string,
): PropKineticState {
  let st = bank[id];
  if (!st) {
    st = {
      angle: 0,
      angVel: 0,
      dx: 0,
      vx: 0,
      dy: 0,
      vy: 0,
      squash: 0,
      squashVel: 0,
      shear: 0,
      shearVel: 0,
      excite: 0,
      seed: (hashStr(id) / 10007) * TAU,
    };
    bank[id] = st;
  }
  return st;
}

/**
 * Injects a physical impulse into a prop's persistent damped spring state.
 * Multiple props can swing, bounce, and settle concurrently during chain reactions!
 */
export function impulsePropKinetic(
  bank: Record<string, PropKineticState>,
  id: string,
  intensity = 1.0,
  dirSign = 1,
): PropKineticProfile {
  const profile = getPropKineticProfile(id);
  const st = ensurePropKineticState(bank, id);
  const s = dirSign >= 0 ? 1 : -1;
  st.angVel += profile.actRotImpulse * intensity * s;
  st.squashVel += profile.actSquashImpulse * intensity;
  st.vy += profile.actDyImpulse * intensity;
  st.shearVel += profile.actShearImpulse * intensity * s;
  st.excite = clamp(Math.max(st.excite, intensity), 0, 1.35);
  return profile;
}

/**
 * Steps every active prop spring-damper oscillator forward in time.
 * Smoothly slows to near-freeze when entering Spirit Realm (`spiritFreezeMix -> 1`).
 */
export function stepPropKinetics(
  bank: Record<string, PropKineticState>,
  dt: number,
  spiritFreezeMix: number,
): void {
  const effDt = dt * lerp(1.0, 0.04, clamp(spiritFreezeMix, 0, 1));
  if (effDt <= 0.00001) return;

  for (const id of Object.keys(bank)) {
    const st = bank[id];
    const p = getPropKineticProfile(id);

    // Angular damped spring
    const angAcc = -p.rotStiff * st.angle - p.rotDamp * st.angVel;
    st.angVel += angAcc * effDt;
    st.angle = clamp(st.angle + st.angVel * effDt, -0.42, 0.42);

    // Vertical bounce spring
    const yAcc = -185 * st.dy - 12.5 * st.vy;
    st.vy += yAcc * effDt;
    st.dy = clamp(st.dy + st.vy * effDt, -26, 18);

    // Horizontal recoil spring
    const xAcc = -195 * st.dx - 13.5 * st.vx;
    st.vx += xAcc * effDt;
    st.dx = clamp(st.dx + st.vx * effDt, -22, 22);

    // Squash & stretch elastic spring
    const sqAcc = -p.squashStiff * st.squash - p.squashDamp * st.squashVel;
    st.squashVel += sqAcc * effDt;
    st.squash = clamp(st.squash + st.squashVel * effDt, -0.22, 0.24);

    // Cloth / whip horizontal shear spring
    const shAcc = -82 * st.shear - 6.8 * st.shearVel;
    st.shearVel += shAcc * effDt;
    st.shear = clamp(st.shear + st.shearVel * effDt, -0.26, 0.26);

    // Excitation decay
    st.excite = Math.max(0, st.excite - effDt * 0.92);

    // Zero micro-noise when settled
    if (
      Math.abs(st.angle) < 0.0004 &&
      Math.abs(st.angVel) < 0.0004 &&
      Math.abs(st.dy) < 0.02 &&
      Math.abs(st.vy) < 0.02 &&
      Math.abs(st.squash) < 0.0004 &&
      Math.abs(st.squashVel) < 0.0004 &&
      Math.abs(st.shear) < 0.0004 &&
      st.excite <= 0.001
    ) {
      st.angle = 0;
      st.angVel = 0;
      st.dx = 0;
      st.vx = 0;
      st.dy = 0;
      st.vy = 0;
      st.squash = 0;
      st.squashVel = 0;
      st.shear = 0;
      st.shearVel = 0;
    }
  }
}

/**
 * Evaluates combined continuous living idle motion + active spring recoil for any prop.
 * Everything breathes naturally with the traveling Chaoshan night breeze in Reality,
 * and gracefully freezes into dramatic Ghost Trick stillness in Spirit Realm!
 */
export function evaluatePropKineticTransform(
  id: string,
  worldX: number,
  livingClock: number,
  state: PropKineticState | undefined,
  reducedMotion: boolean,
  breeze?: BreezeFieldState,
  worldY = 340,
  groundedOverride = false,
): EvaluatedPropTransform {
  const p = getPropKineticProfile(id);
  if (reducedMotion || groundedOverride) {
    return {
      dx: 0,
      dy: 0,
      rot: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: 0,
      pivotFracY: groundedOverride ? 0.92 : p.pivotFracY,
      excite: state?.excite ?? 0,
    };
  }

  const seed = state?.seed ?? (hashStr(id) / 10007) * TAU;
  const b = breeze
    ? sampleBreezeField(breeze, worldX, worldY, seed, false)
    : {
        x: sampleNightWind(worldX, livingClock, undefined, worldY, seed),
        y: -0.04,
        speed: 0.5,
        dirX: 1,
        gust: 0.18,
        turbulence: perlin1D(livingClock * 1.15 + seed),
        flutter: perlin1D(livingClock * 3.1 + seed * 1.7),
      };
  const wind = b.x;

  let idleRot = 0;
  let idleDx = 0;
  let idleDy = 0;
  let idleSkew = 0;
  let idleScaleY = 1;
  let idleScaleX = 1;

  if (p.kind === 'hanging') {
    // Top-pivoted pendulum: non-periodic breeze lean + organic Perlin inertia sway (respects preset wind direction!)
    const swayNoise =
      perlin1D(livingClock * 0.92 * p.idleFreq + seed * 1.31) * 0.68 +
      b.turbulence * 0.32;
    idleRot = (-wind * 0.62 + swayNoise * (0.48 + b.gust * 0.35)) * p.windGain;
  } else if (p.kind === 'cloth') {
    // Soft cloth-only items: non-periodic directional billow + crisp silk ripple
    const ripple =
      b.flutter * 0.62 +
      perlin1D(livingClock * 2.45 * p.idleFreq + seed * 1.73 + worldX * 0.004) * 0.38;
    const billow = wind * (0.68 + b.gust * 0.42);
    idleRot = (-billow * 0.42 + ripple * 0.24) * p.windGain;
    idleSkew = (-billow * 0.72 - ripple * (0.34 + b.gust * 0.32)) * p.windGain * 1.35;
    idleScaleX = 1 + ripple * 0.015 * clamp(0.45 + b.speed * 0.65, 0.35, 1.4);
  } else if (p.kind === 'buoyant') {
    // Moored wooden boat on water: gentle river swell + breeze drift
    const heave = perlin1D(livingClock * 0.78 * p.idleFreq + seed) * 0.75 + Math.sin(livingClock * 1.15 + seed) * 0.25;
    const roll = perlin1D(livingClock * 0.66 * p.idleFreq + seed * 1.57 + 13.4);
    idleDy = heave * 2.6;
    idleRot = (roll * 1.15 - wind * 0.28) * p.windGain;
    idleDx = (perlin1D(livingClock * 0.48 + seed * 0.9) * 1.6 + wind * 0.75) * 1.1;
  } else if (p.kind === 'paper') {
    // Loose single-sheet paper items: subtle dry-paper breeze tremor
    const rustle = b.flutter * 0.65 + perlin1D(livingClock * 1.95 * p.idleFreq + seed) * 0.35;
    idleSkew = -wind * p.windGain * 0.65 - rustle * (0.006 + b.gust * 0.008);
    idleRot = rustle * p.windGain * 0.22;
  } else if (p.kind === 'flame') {
    // Pure flame sprites (rigid vessels with flames use localized part-split rendering instead)
    const pf = sampleFlamePerlinFlicker(seed, livingClock, id === 'everlamp' ? 'everlamp' : 'candle', wind, state?.excite ?? 0, false);
    idleScaleY = 1 + (pf.intensity - 1.0) * 0.022;
    idleSkew = pf.leanX * 0.004;
  } else if (id === 'sticks' && p.idleFreq > 0) {
    // Subtle looping base-pivoted wobble on the fortune stick tube (bottom stays planted on altar table)
    const ph = livingClock * p.idleFreq + seed;
    idleRot = Math.sin(ph) * 0.026 + Math.sin(ph * 2.0 + 0.65) * 0.009;
    idleDx = Math.sin(ph) * 0.45;
  }

  const spAngle = state?.angle ?? 0;
  const spDx = state?.dx ?? 0;
  const spDy = state?.dy ?? 0;
  const spSquash = state?.squash ?? 0;
  const spShear = state?.shear ?? 0;

  // Volume-preserving elastic squash-and-stretch
  const scaleY = clamp(idleScaleY * (1 - spSquash * 0.85), 0.78, 1.24);
  const scaleX = clamp(idleScaleX * (1 + spSquash * 0.62), 0.82, 1.24);

  return {
    dx: idleDx + spDx,
    dy: idleDy + spDy,
    rot: idleRot + spAngle,
    scaleX,
    scaleY,
    skewX: idleSkew + spShear,
    pivotFracY: p.pivotFracY,
    excite: state?.excite ?? 0,
  };
}

function rgba(r: number, g: number, b: number, a: number): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${clamp(a, 0, 1).toFixed(3)})`;
}

/**
 * Draws living wet-courtyard lantern reflections and shimmering river surface ripples.
 * Smoothly freezes into still glass when switching into Spirit Realm.
 */
export function drawLivingWaterGlints(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.reducedMotion || g.fxQuality === 'low') return;
  const inGame =
    g.phase !== 'title' &&
    g.phase !== 'opening' &&
    g.phase !== 'epilogue' &&
    !(g.phase === 'ending' && g.endingT >= g.endingDuration);
  if (!inGame) return;

  const isRiver = g.chapter === 4 || g.chapter === 7 || (g.chapter === 8 && g.camX > 1350);
  const isWetCourtyard = g.chapter === 1 || g.chapter === 2 || g.chapter === 5 || g.chapter === 6;
  if (!isRiver && !isWetCourtyard) return;

  const t = g.livingClock;
  const sm = clamp(g.spiritMix, 0, 1);
  const count = isRiver
    ? g.fxQuality === 'high'
      ? 24
      : 15
    : g.fxQuality === 'high'
      ? 14
      : 9;

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const seed = i * 91.73 + g.chapter * 17.3;
    const u = ((seed * 0.6180339) % 1 + 1) % 1;
    const screenX = u * (VIEW_W + 80) - 40;
    const worldX = screenX + g.camX;
    const yBase = isRiver ? 556 + ((i * 29) % 116) : 522 + ((i * 23) % 88);
    const wave = Math.sin(t * (1.8 + (i % 4) * 0.45) + seed + worldX * 0.015);
    const shimmer = 0.5 + 0.5 * Math.sin(t * (2.6 + (i % 3) * 0.7) + seed * 1.9);
    const wake = sampleWakeTurbulence(g.wakeField, worldX, yBase);
    const len = (isRiver ? 24 : 16) + (i % 4) * 8 + wave * 5 + wake.excite * 10;
    const alpha =
      (isRiver ? 0.16 : 0.095) * (0.35 + 0.65 * shimmer + wake.excite * 0.35) * lerp(1.0, 0.48, sm);

    // Warm golden lantern glint in Reality -> cool celadon-moonlight glint in Spirit Realm
    const r = lerp(isRiver ? 0.92 : 1.0, 0.58, sm);
    const gr = lerp(isRiver ? 0.82 : 0.78, 0.94, sm);
    const b = lerp(isRiver ? 0.58 : 0.45, 0.92, sm);

    ctx.strokeStyle = rgba(r, gr, b, alpha);
    ctx.lineWidth = isRiver ? 1.55 : 1.2;
    ctx.beginPath();
    const wakeShift = wake.dx * 8;
    ctx.moveTo(screenX - len * 0.5 + wave * 3 + wakeShift, yBase);
    ctx.quadraticCurveTo(
      screenX + wave * 2 + wakeShift,
      yBase - 1.2 * wave - wake.lift * 2.4,
      screenX + len * 0.5 + wave * 3 + wakeShift,
      yBase,
    );
    ctx.stroke();
  }
  ctx.restore();
}

interface StageEmitter {
  id: string;
  x: number;
  y: number;
  kind: 'flame' | 'smoke' | 'steam' | 'lantern-glow' | 'ember';
  scale: number;
  flickerKind?: FlameFlickerKind;
}

function collectStageEmitters(g: YexunEngine): StageEmitter[] {
  const out: StageEmitter[] = [];
  const pushNode = (
    id: string,
    dx: number,
    dy: number,
    kind: StageEmitter['kind'],
    scale = 1.0,
    flickerKind?: FlameFlickerKind,
  ) => {
    if (!g.nodes[id]) return;
    const p = g.npos(id);
    out.push({ id, x: p.x + dx, y: p.y + dy, kind, scale, flickerKind });
  };

  const stage = g.visualStage();
  if (stage === 1) {
    pushNode('candle', -22, -36, 'flame', 0.96, 'candle');
    pushNode('candle', 18, -35, 'flame', 0.88, 'candle');
    pushNode('incense', 0, -48, 'smoke', 1.15);
    pushNode('incense', 0, -44, 'ember', 0.95, 'ember');
    pushNode('lantern', 0, -4, 'lantern-glow', 1.25, 'lantern');
    pushNode('teasign', 10, 48, 'steam', 0.85);
    // Painted temple eave lantern on left courtyard wall
    out.push({ id: '_eave_left', x: 152, y: 206, kind: 'lantern-glow', scale: 1.05, flickerKind: 'lantern' });
  } else if (stage === 2) {
    pushNode('censer', 0, -26, 'smoke', 1.15);
    pushNode('censer', 0, -20, 'ember', 0.92, 'ember');
    pushNode('lampstand', 0, -6, 'lantern-glow', 1.18, 'lantern');
    pushNode('palanquin', 0, -28, 'lantern-glow', 0.85, 'lantern');
  } else if (stage === 3) {
    pushNode('hallcenser', 0, -38, 'smoke', 1.2);
    pushNode('hallcenser', 0, -34, 'ember', 1.0, 'ember');
    pushNode('oldcenser', 0, -38, 'smoke', 0.95);
    pushNode('oldcenser', 0, -36, 'ember', 0.78, 'ember');
    pushNode('teatable', 6, -24, 'steam', 0.78);
    out.push({ id: '_hall_left', x: 128, y: 175, kind: 'lantern-glow', scale: 1.1, flickerKind: 'lantern' });
    out.push({ id: '_hall_right', x: 652, y: 195, kind: 'lantern-glow', scale: 1.15, flickerKind: 'lantern' });
  } else if (stage === 4) {
    pushNode('lampstand', 0, -6, 'lantern-glow', 1.18, 'lantern');
    pushNode('riverlamp', 0, -8, 'flame', 0.86, 'candle');
    pushNode('shrine', 0, -18, 'smoke', 0.9);
    pushNode('shrine', -8, -12, 'flame', 0.74, 'candle');
    pushNode('shrine', 8, 12, 'ember', 0.82, 'ember');
  } else if (stage === 5) {
    const lampFrac5 =
      g.chapter === 5
        ? clamp(g.remaining / (CH5_SEG_DUR[g.seg5 - 1] ?? 180), 0.12, 1)
        : clamp(g.remaining / 150, 0.25, 1);
    pushNode('everlamp', 0, -15, 'flame', lerp(0.55, 1.22, lampFrac5), 'everlamp');
    pushNode('candle', -22, -35, 'flame', 0.92, 'candle');
    pushNode('candle', 18, -35, 'flame', 0.86, 'candle');
    pushNode('porridge', 0, -24, 'steam', 1.25);
    pushNode('porridge', -36, 8, 'ember', g.chapter === 5 && g.seg5 === 3 ? 1.12 : 0.72, 'ember');
  } else if (stage === 6) {
    pushNode('everlamp', 0, -15, 'flame', 1.16, 'everlamp');
    pushNode('censer', 0, -24, 'smoke', 1.15);
    pushNode('censer', 0, -22, 'ember', 0.9, 'ember');
    pushNode('lampstand', 0, -6, 'lantern-glow', 1.18, 'lantern');
  }
  return out;
}

interface WallLightSource {
  id: string;
  x: number;
  y: number;
  radius: number;
  strength: number;
  kind: FlameFlickerKind;
  /** Wall surface projection offset (light washes slightly behind/upward onto walls & eaves) */
  wallBiasX: number;
  wallLiftY: number;
  /** Soft trembling Xuan-ink shadow silhouette radius cast opposite the flickering light */
  shadowScale: number;
  /** Optional fragility [0..1] (e.g. Ch5 dying oil lamp trembles more noticeably) */
  fragility?: number;
}

function collectWallLightSources(g: YexunEngine): WallLightSource[] {
  const out: WallLightSource[] = [];
  const pushNode = (
    id: string,
    dx: number,
    dy: number,
    radius: number,
    strength: number,
    kind: FlameFlickerKind,
    wallBiasX = 0,
    wallLiftY = 18,
    shadowScale = 1.0,
    fragility = 0,
  ) => {
    if (!g.nodes[id]) return;
    const p = g.npos(id);
    out.push({
      id,
      x: p.x + dx,
      y: p.y + dy,
      radius,
      strength,
      kind,
      wallBiasX,
      wallLiftY,
      shadowScale,
      fragility,
    });
  };

  const stage = g.visualStage();
  if (stage === 1) {
    pushNode('lantern', 0, -6, 175, 1.08, 'lantern', 8, 26, 1.25);
    pushNode('candle', -4, -36, 148, 0.95, 'candle', -6, 22, 1.05);
    pushNode('incense', 0, -44, 108, 0.52, 'ember', 0, 14, 0.72);
    out.push({
      id: '_eave_left',
      x: 152,
      y: 205,
      radius: 165,
      strength: 0.92,
      kind: 'lantern',
      wallBiasX: -12,
      wallLiftY: 16,
      shadowScale: 1.15,
    });
  } else if (stage === 2) {
    pushNode('lampstand', 0, -8, 178, 1.06, 'lantern', 6, 24, 1.18);
    pushNode('censer', 0, -20, 112, 0.56, 'ember', 0, 16, 0.78);
    pushNode('palanquin', 0, -24, 125, 0.62, 'lantern', 0, 14, 0.85);
    // Warm market-street shopfront & eave lanterns casting gentle trembling light onto brick walls
    out.push(
      { id: '_ch2_shop1', x: 540, y: 316, radius: 165, strength: 0.78, kind: 'lantern', wallBiasX: 0, wallLiftY: 14, shadowScale: 0.95 },
      { id: '_ch2_shop2', x: 860, y: 316, radius: 165, strength: 0.78, kind: 'lantern', wallBiasX: 0, wallLiftY: 14, shadowScale: 0.95 },
      { id: '_ch2_eave1', x: 1820, y: 226, radius: 150, strength: 0.72, kind: 'lantern', wallBiasX: 8, wallLiftY: 18, shadowScale: 1.05 },
      { id: '_ch2_eave2', x: 2050, y: 236, radius: 150, strength: 0.70, kind: 'lantern', wallBiasX: -6, wallLiftY: 18, shadowScale: 1.0 },
    );
  } else if (stage === 3) {
    pushNode('hallcenser', 0, -34, 138, 0.74, 'ember', 0, 22, 0.92);
    pushNode('oldcenser', 0, -36, 112, 0.58, 'ember', 0, 16, 0.82);
    out.push(
      { id: '_hall_left', x: 128, y: 175, radius: 195, strength: 1.05, kind: 'lantern', wallBiasX: -10, wallLiftY: 22, shadowScale: 1.25 },
      { id: '_hall_right', x: 652, y: 195, radius: 205, strength: 1.08, kind: 'lantern', wallBiasX: 8, wallLiftY: 22, shadowScale: 1.28 },
      { id: '_hall_door', x: 1205, y: 360, radius: 145, strength: 0.72, kind: 'lantern', wallBiasX: 0, wallLiftY: 18, shadowScale: 0.95 },
    );
  } else if (stage === 4) {
    pushNode('lampstand', 0, -6, 172, 1.02, 'lantern', 4, 22, 1.12);
    pushNode('shrine', 0, 4, 140, 0.82, 'candle', -6, 18, 1.08);
    pushNode('riverlamp', 0, 2, 132, 0.74, 'candle', 0, 12, 0.65);
  } else if (stage === 5) {
    const lampFrac5 =
      g.chapter === 5
        ? clamp(g.remaining / (CH5_SEG_DUR[g.seg5 - 1] ?? 180), 0.14, 1)
        : clamp(g.remaining / 150, 0.25, 1);
    const fragility = clamp(1 - lampFrac5, 0, 1);
    pushNode('everlamp', 0, -16, 185 * lerp(0.65, 1.05, lampFrac5), lerp(0.55, 1.14, lampFrac5), 'everlamp', 0, 24, 1.22, fragility);
    pushNode('candle', -2, -34, 152, 0.94, 'candle', -6, 20, 1.08);
    pushNode('porridge', -36, 8, 142, g.chapter === 5 && g.seg5 === 3 ? 0.86 : 0.56, 'ember', -8, 14, 0.92);
  } else if (stage === 6) {
    pushNode('everlamp', 0, -16, 178, 1.04, 'everlamp', 0, 24, 1.18);
    pushNode('lampstand', 0, -8, 172, 1.02, 'lantern', 6, 22, 1.15);
    pushNode('censer', 0, -24, 118, 0.62, 'ember', 0, 16, 0.82);
    out.push(
      { id: '_ch6_shop1', x: 1580, y: 258, radius: 168, strength: 0.80, kind: 'lantern', wallBiasX: 0, wallLiftY: 16, shadowScale: 1.0 },
      { id: '_ch6_shop2', x: 1745, y: 262, radius: 162, strength: 0.76, kind: 'lantern', wallBiasX: 0, wallLiftY: 16, shadowScale: 0.95 },
    );
  }

  // Also include handheld lanterns carried by Miaozhu & Dengjiang casting soft moving light on temple walls behind them!
  for (const holder of ['miaozhu', 'dengjiang'] as const) {
    const np = g.npcPos[holder];
    if (!np) continue;
    const anim = g.npcAnim[holder];
    const face = anim ? anim.facing : 1;
    out.push({
      id: `_char_${holder}`,
      x: np.x + face * 26,
      y: np.y - 18,
      radius: 134,
      strength: 0.72,
      kind: 'lantern',
      wallBiasX: -face * 10,
      wallLiftY: 22,
      shadowScale: 0.92,
    });
  }

  return out;
}

// ================= Dynamic Directional Ground Cast Shadow Sampler (Item 2) =================
export interface DirectionalLightShadow {
  /** Cast direction away from the dominant scene lamp (-1 = cast left, +1 = cast right) */
  dirX: number;
  /** Shadow stretch factor driven by lamp distance & elevation angle (0.75..1.85) */
  elongation: number;
  /** Combined shadow intensity in [0..1] (fades gently when far from lamps or in Spirit Realm) */
  strength: number;
}

/**
 * Computes a soft, physically consistent directional ground-cast shadow vector for a character
 * from the active chapter's real lanterns, candles, and everlamps (excluding the character's own handheld lantern).
 */
export function sampleDominantLightShadow(
  g: YexunEngine,
  worldX: number,
  groundY: number,
  excludeCid?: string,
): DirectionalLightShadow {
  const sources = collectWallLightSources(g);
  if (sources.length === 0) return { dirX: 0, elongation: 1, strength: 0 };

  const selfId = excludeCid ? `_char_${excludeCid}` : '';
  let sumDir = 0;
  let sumWeight = 0;
  let maxWeight = 0;

  for (let i = 0; i < sources.length; i++) {
    const src = sources[i];
    if (src.id === selfId) continue;
    const dx = worldX - src.x;
    const dy = Math.max(40, groundY - src.y);
    const dist = Math.hypot(dx, dy * 0.45);
    const reach = src.radius * 2.35 + 120;
    if (dist >= reach) continue;

    const falloff = Math.pow(1 - dist / reach, 1.35);
    const weight = falloff * src.strength;
    if (weight <= 0.01) continue;

    // Horizontal cast direction points away from light source; steep overhead lamps cast compact shadows
    const horizRatio = clamp(dx / Math.max(85, dy * 0.72), -1.35, 1.35);
    sumDir += horizRatio * weight;
    sumWeight += weight;
    if (weight > maxWeight) maxWeight = weight;
  }

  if (sumWeight <= 0.02) return { dirX: 0, elongation: 1, strength: 0 };
  const dirX = clamp(sumDir / sumWeight, -1, 1);
  const elongation = clamp(0.85 + Math.abs(dirX) * 0.82, 0.78, 1.75);
  const realmFade = lerp(1.0, 0.34, clamp(g.spiritMix, 0, 1));
  const strength = clamp(maxWeight * 0.92 * realmFade, 0, 0.92);
  return { dirX, elongation, strength };
}

/**
 * Projects Perlin-noise-driven trembling candlelight/lantern light washes and subtle inverse-phase
 * Xuan-ink wall shadow silhouettes directly onto the painted temple walls, eaves, and columns
 * behind all foreground props & characters!
 */
export function drawPerlinWallLightProjection(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const inGame =
    g.phase !== 'title' &&
    g.phase !== 'opening' &&
    g.phase !== 'epilogue' &&
    !(g.phase === 'ending' && g.endingT >= g.endingDuration);
  if (!inGame) return;

  const isDawn = g.chapter === 8 && g.seg6 === 6 && Boolean(g.flags.update1) && !g.spirit;
  if (isDawn) return;

  const sources = collectWallLightSources(g);
  if (sources.length === 0) return;

  const t = g.livingClock;
  const sm = clamp(g.spiritMix, 0, 1);
  // Warm wall light breathes vividly in Living Realm, hushes into subtle moonlit memory in Spirit Realm
  const realmWarmAmt = lerp(1.0, 0.22, sm);
  const lowFx = g.fxQuality === 'low';
  const highFx = g.fxQuality === 'high';

  ctx.save();
  for (let i = 0; i < sources.length; i++) {
    const src = sources[i];
    const sx = src.x - g.camX;
    if (sx < -src.radius - 80 || sx > VIEW_W + src.radius + 80) continue;

    const kinetic = g.propKinetics[src.id];
    const excite = kinetic ? clamp(kinetic.excite, 0, 1.35) : 0;
    const swayDx = kinetic ? Math.sin(kinetic.angle) * 24 + kinetic.dx : 0;
    const swayDy = kinetic ? kinetic.dy : 0;
    const seed = (hashStr(src.id) % 997) * 0.037 + i * 1.618;
    const breeze = g.sampleBreeze(src.x, src.y, seed);
    const wake = sampleWakeTurbulence(g.wakeField, src.x, src.y);
    const wind = breeze.x + wake.dx * 0.72;

    const pf = sampleFlamePerlinFlicker(
      seed,
      t,
      src.kind,
      wind,
      clamp(excite + breeze.gust * 0.35 + wake.excite * 0.55, 0, 1.35),
      g.reducedMotion,
      src.fragility ?? 0,
    );

    // 1. Trembling Xuan-ink wall-cast shadow silhouette (moves in exact inverse phase to the Perlin flame center!)
    if (!lowFx && src.shadowScale > 0.2) {
      const shDx = -pf.jitterX * 3.1 - swayDx * 0.42 + src.wallBiasX * 1.15;
      const shDy = -pf.jitterY * 2.4 - src.wallLiftY * 0.55;
      const shX = sx + shDx;
      const shY = src.y + swayDy + shDy;
      const shRx = src.radius * 0.46 * src.shadowScale * (1.06 - (pf.intensity - 1.0) * 0.28);
      const shRy = shRx * (src.kind === 'lantern' ? 0.78 : 0.92);
      const shAlpha =
        clamp(0.14 + (pf.intensity - 0.85) * 0.14 + excite * 0.06, 0.07, 0.25) *
        src.strength *
        lerp(1.0, 0.35, sm);

      // Soft feathery dark-ink shadow behind the lantern frame / candlestick / eave mount (cached sprite blit)
      ctx.save();
      ctx.translate(shX, shY);
      ctx.rotate(pf.tremor * 0.045 + (kinetic ? -kinetic.angle * 0.45 : 0));
      ctx.scale(1.0, shRy / Math.max(1, shRx));
      drawCachedRadialGlow(ctx, 0, 0, shRx, 0.04, 0.05, 0.08, shAlpha, 0.55, 0.46);
      ctx.restore();
    }

    // 2. Primary breathing warm candlelight wash projected onto the wall plane behind the prop
    const wallX = sx + swayDx * 0.85 + src.wallBiasX + pf.jitterX * 2.35;
    const wallY = src.y + swayDy - src.wallLiftY + pf.jitterY * 1.95;
    const washR = src.radius * (0.94 + pf.intensity * 0.14 + excite * 0.18);
    const washAlpha =
      clamp((0.125 + pf.intensity * 0.075 + excite * 0.09) * src.strength * realmWarmAmt, 0.02, 0.30);

    // Organic Xuan-ink color temperature shift: swells glow beeswax gold, dips deepen to warm cinnabar ochre
    const rMain = lerp(0.92, 1.0, pf.warmthShift);
    const gMain = lerp(0.56, 0.78, pf.warmthShift);
    const bMain = lerp(0.22, 0.44, pf.warmthShift);
    const rOut = lerp(0.82, 0.96, pf.warmthShift);
    const gOut = lerp(0.42, 0.56, pf.warmthShift);
    const bOut = lerp(0.16, 0.24, pf.warmthShift);

    // Blend gently toward cool celadon-amber in Spirit Realm
    const rC = lerp(rMain, 0.56, sm * 0.78);
    const gC = lerp(gMain, 0.88, sm * 0.78);
    const bC = lerp(bMain, 0.84, sm * 0.78);

    ctx.save();
    ctx.translate(wallX, wallY);
    // Subtle organic plaster-wall anisotropy stretching gently with flame tremor
    ctx.scale(1.12 + pf.tremor * 0.025, 0.86 - pf.tremor * 0.02);
    drawCachedRadialGlow(ctx, 0, 0, washR, rC, gC, bC, washAlpha, 0.45, 0.46);
    ctx.restore();

    // 3. Delicate trembling ink-wash wall light-dapples / eave-shadow rays (medium/high quality)
    if (!lowFx && sm < 0.72 && (src.kind === 'candle' || src.kind === 'lantern' || src.kind === 'everlamp')) {
      const rays = highFx ? 4 : 2;
      ctx.save();
      ctx.translate(wallX, wallY);
      const baseTilt = pf.leanX * 0.035 + pf.tremor * 0.03;
      for (let r = 0; r < rays; r++) {
        const ang = -Math.PI * 0.82 + (r / Math.max(1, rays - 1)) * (Math.PI * 0.64) + baseTilt;
        const rayLen = washR * (0.64 + 0.16 * ((r + i) % 2) + (pf.intensity - 1.0) * 0.24);
        const raySpread = (src.kind === 'lantern' ? 0.18 : 0.14) * (1 + pf.tremor * 0.08);
        const rayA = washAlpha * (highFx ? 0.32 : 0.24) * (1 - sm);
        if (rayA <= 0.008) continue;

        const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, rayLen);
        rg.addColorStop(0, rgba(rMain, gMain, bMain, rayA));
        rg.addColorStop(0.65, rgba(rOut, gOut, bOut, rayA * 0.34));
        rg.addColorStop(1, 'rgba(240, 160, 72, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rayLen, ang - raySpread, ang + raySpread);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Draws continuous Perlin-noise-driven flickering flames, swaying paper-lantern glows, glowing embers,
 * and wind-bent Xuan-ink incense smoke & warm porridge/tea steam across all 6 chapters.
 * Automatically freezes into calm poised breath in Spirit Realm and intensifies on prop actuation!
 */
export function drawLivingStageFlamesAndSmoke(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const inGame =
    g.phase !== 'title' &&
    g.phase !== 'opening' &&
    g.phase !== 'epilogue' &&
    !(g.phase === 'ending' && g.endingT >= g.endingDuration);
  if (!inGame) return;

  const emitters = collectStageEmitters(g);
  if (emitters.length === 0) return;

  const t = g.livingClock;
  const sm = clamp(g.spiritMix, 0, 1);
  const lowFx = g.fxQuality === 'low';
  const highFx = g.fxQuality === 'high';
  const ch5Fragility =
    g.chapter === 5 ? clamp(1 - g.remaining / (CH5_SEG_DUR[g.seg5 - 1] ?? 180), 0, 1) : 0;

  ctx.save();
  for (let idx = 0; idx < emitters.length; idx++) {
    const em = emitters[idx];
    const sx = em.x - g.camX;
    if (sx < -120 || sx > VIEW_W + 120) continue;

    const kinetic = g.propKinetics[em.id];
    const excite = kinetic ? clamp(kinetic.excite, 0, 1.35) : 0;
    const seed = (hashStr(em.id) % 997) * 0.037 + (idx + 1) * 2.13;
    const breeze = g.sampleBreeze(em.x, em.y, seed);
    const wake = sampleWakeTurbulence(g.wakeField, em.x, em.y);
    const wind = breeze.x + wake.dx * 0.88;

    // Offset flame/glow with prop pendulum sway so fire tracks the swinging lantern!
    const swayDx = kinetic ? Math.sin(kinetic.angle) * 22 + kinetic.dx : 0;
    const swayDy = kinetic ? kinetic.dy : 0;
    const px = sx + swayDx;
    const py = em.y + swayDy;

    if (em.kind === 'flame') {
      const fKind = em.flickerKind ?? 'candle';
      const fragility = em.id === 'everlamp' ? ch5Fragility : 0;
      const gustExcite = clamp(excite + breeze.gust * 0.38 + wake.excite * 0.65, 0, 1.4);
      const pf = sampleFlamePerlinFlicker(seed, t, fKind, wind, gustExcite, g.reducedMotion, fragility);
      const boost = 1 + excite * 0.45 + wake.excite * 0.12;
      const fx = px + pf.jitterX * 0.42;
      const fy = py + pf.jitterY * 0.28;
      const flameH = (11.5 + pf.intensity * 4.8 + pf.breath * 1.8) * em.scale * boost;
      const flameW = (4.2 + pf.intensity * 1.15) * em.scale * (1 + excite * 0.22);
      const lean = (pf.leanX + breeze.flutter * 0.9 + wake.dx * 2.6) * (g.reducedMotion ? 0 : 1);

      // Soft Perlin-breathing warm Xuan-ink candle aura (cached offscreen radial sprite blit)
      const haloR = (28 + pf.intensity * 13 + pf.breath * 5) * em.scale * boost;
      const haloA = clamp((0.20 + pf.intensity * 0.14 + excite * 0.16) * lerp(1.0, 0.40, sm), 0.04, 0.56);
      const gWarm = lerp(0.68, 0.86, pf.warmthShift);
      const bWarm = lerp(0.28, 0.46, pf.warmthShift);
      drawCachedRadialGlow(
        ctx,
        fx + pf.jitterX * 0.65,
        fy - flameH * 0.38 + pf.jitterY * 0.5,
        haloR,
        1.0,
        lerp(gWarm, 0.92, sm),
        lerp(bWarm, 0.72, sm),
        haloA,
        0.48,
        0.40,
      );

      // Outer cinnabar-amber calligraphic teardrop flame tongue
      ctx.beginPath();
      ctx.moveTo(fx, fy + 2);
      ctx.bezierCurveTo(
        fx - flameW,
        fy - flameH * 0.26,
        fx - flameW * 0.62 + lean * 0.42,
        fy - flameH * 0.76,
        fx + lean,
        fy - flameH,
      );
      ctx.bezierCurveTo(
        fx + flameW * 0.62 + lean * 0.42,
        fy - flameH * 0.76,
        fx + flameW,
        fy - flameH * 0.26,
        fx,
        fy + 2,
      );
      ctx.fillStyle = rgba(
        1.0,
        lerp(0.58 + pf.warmthShift * 0.14, 0.85, sm),
        lerp(0.18 + pf.warmthShift * 0.08, 0.62, sm),
        lerp(0.86 + pf.breath * 0.08, 0.50, sm),
      );
      ctx.fill();

      // Bright beeswax-ivory incandescent inner core breathing softly
      ctx.beginPath();
      ctx.ellipse(
        fx + lean * 0.24,
        fy - flameH * 0.34,
        flameW * (0.34 + pf.breath * 0.08),
        flameH * (0.34 + pf.breath * 0.06),
        lean * 0.04,
        0,
        TAU,
      );
      ctx.fillStyle = rgba(1.0, 0.96, 0.80, lerp(0.90, 0.54, sm));
      ctx.fill();
    } else if (em.kind === 'lantern-glow') {
      const pf = sampleFlamePerlinFlicker(
        seed,
        t,
        'lantern',
        wind,
        clamp(excite + breeze.gust * 0.25 + wake.excite * 0.45, 0, 1.35),
        g.reducedMotion,
      );
      const lx = px + pf.jitterX * 0.75;
      const ly = py + pf.jitterY * 0.65;
      const rad = (50 + pf.intensity * 18 + pf.breath * 6 + excite * 24) * em.scale;
      const a = clamp((0.12 + pf.intensity * 0.075 + excite * 0.14) * lerp(1.0, 0.34, sm), 0.02, 0.44);
      drawCachedRadialGlow(
        ctx,
        lx,
        ly,
        rad,
        1.0,
        lerp(0.70, 0.84, pf.warmthShift),
        lerp(0.30, 0.44, pf.warmthShift),
        a,
        0.50,
        0.40,
      );
    } else if (em.kind === 'ember') {
      const pf = sampleFlamePerlinFlicker(
        seed,
        t,
        'ember',
        wind,
        clamp(excite + breeze.gust * 0.22 + wake.excite * 0.38, 0, 1.35),
        g.reducedMotion,
      );
      const ex = px + pf.jitterX * 0.35;
      const ey = py + pf.jitterY * 0.25;
      const rad = (14 + pf.intensity * 6 + excite * 12) * em.scale;
      const a = clamp((0.22 + pf.intensity * 0.12 + excite * 0.22) * lerp(1.0, 0.38, sm), 0.03, 0.58);
      drawCachedRadialGlow(
        ctx,
        ex,
        ey,
        rad,
        1.0,
        lerp(0.58, 0.76, pf.warmthShift),
        0.24,
        a,
        0.52,
        0.42,
      );
    } else {
      // Continuous curling Xuan-ink incense smoke or warm tea/porridge steam bent by Global Breeze + Character Wake
      const isSteam = em.kind === 'steam';
      const puffs = lowFx ? 3 : highFx ? 7 : 5;
      const riseH = (isSteam ? 54 : 88) * em.scale * (1 + excite * 0.36 + wake.lift * 0.16 - breeze.gust * 0.12);

      // Subtle rising calligraphic smoke tendril spine (high/medium quality) for incense
      if (!isSteam && !lowFx && !g.reducedMotion) {
        ctx.save();
        ctx.beginPath();
        const segs = 8;
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const bAt = g.sampleBreeze(em.x + wind * u * 30, em.y - u * riseH, seed + u * 2.1);
          const eddyCurl = perlin2D(u * 2.4 - t * 0.45 + seed, seed * 0.37 + 3.1) * (5 + u * 13);
          const tx = px + (bAt.x + wake.dx * 1.15) * u * u * 50 + eddyCurl;
          const ty = py - u * riseH + bAt.y * u * 22 - wake.lift * u * 10;
          if (s === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = rgba(
          lerp(0.86, 0.68, sm),
          lerp(0.89, 0.95, sm),
          lerp(0.91, 0.92, sm),
          0.11 * (1 + excite * 0.45) * lerp(1.0, 0.65, sm),
        );
        ctx.lineWidth = 3.2 * em.scale;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      for (let k = 0; k < puffs; k++) {
        const u = (((t * (isSteam ? 0.32 : 0.22) + k / puffs + seed * 0.11) % 1) + 1) % 1;
        const env = u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 1.35);
        const bLocal = g.sampleBreeze(em.x + wind * u * 36, em.y - u * riseH, seed + k * 0.73);
        const vortex = perlin2D(u * 2.8 - t * 0.55 + seed + k * 0.41, seed * 0.7 + u * 1.4);
        const driftX =
          (bLocal.x + wake.dx * 1.25) * u * u * (isSteam ? 28 : 54) +
          vortex * (6.5 + u * 12.5) * (0.8 + bLocal.gust * 0.45 + wake.excite * 0.35);
        const driftY = bLocal.y * u * (isSteam ? 14 : 24) - wake.lift * u * 12;
        const curlX = px + driftX;
        const curlY = py - u * riseH + driftY;
        const rad = (isSteam ? 6.5 : 5.2) * em.scale + u * (isSteam ? 14 : 18.5);
        const alpha =
          env *
          (isSteam ? 0.14 : 0.165) *
          (1 + excite * 0.65) *
          lerp(1.0, isSteam ? 0.42 : 0.72, sm);
        if (alpha <= 0.008) continue;

        const r = lerp(isSteam ? 0.96 : 0.84, 0.66, sm);
        const gr = lerp(isSteam ? 0.94 : 0.88, 0.95, sm);
        const b = lerp(isSteam ? 0.88 : 0.90, 0.92, sm);

        drawCachedRadialGlow(ctx, curlX, curlY, rad, r, gr, b, alpha, 0.55, 0.38);
      }
    }
  }
  ctx.restore();
}

interface FoliageBoughSpec {
  worldX: number;
  y: number;
  side: 1 | -1; // 1 = extends right from left eave, -1 = extends left from right eave
  kind: 'banyan' | 'bamboo';
  scale: number;
  seed: number;
}

function collectChapterFoliageBoughs(g: YexunEngine): FoliageBoughSpec[] {
  const stage = g.visualStage();
  // Indoor ancestral hall (Stage 3) has no outdoor banyan/bamboo tree boughs
  if (stage === 3) return [];
  if (stage === 1) {
    return [
      { worldX: 398, y: 12, side: 1, kind: 'banyan', scale: 0.96, seed: 1.7 },
      { worldX: 830, y: 6, side: -1, kind: 'banyan', scale: 0.88, seed: 4.3 },
    ];
  }
  if (stage === 2) {
    return [
      { worldX: 340, y: 10, side: 1, kind: 'banyan', scale: 0.95, seed: 2.1 },
      { worldX: 1180, y: 8, side: -1, kind: 'banyan', scale: 1.0, seed: 5.4 },
      { worldX: 2040, y: 12, side: 1, kind: 'banyan', scale: 0.9, seed: 8.2 },
    ];
  }
  if (stage === 4) {
    return [
      { worldX: 185, y: 14, side: 1, kind: 'bamboo', scale: 1.08, seed: 3.1 },
      { worldX: 1120, y: 10, side: -1, kind: 'bamboo', scale: 1.04, seed: 6.7 },
      { worldX: 1960, y: 16, side: 1, kind: 'bamboo', scale: 1.0, seed: 9.4 },
    ];
  }
  if (stage === 5) {
    return [
      { worldX: 310, y: 10, side: 1, kind: 'banyan', scale: 0.92, seed: 2.9 },
      { worldX: 980, y: 8, side: -1, kind: 'banyan', scale: 0.9, seed: 7.1 },
    ];
  }
  // Stage 6 courtyard + river procession
  return [
    { worldX: 380, y: 12, side: 1, kind: 'banyan', scale: 0.94, seed: 1.9 },
    { worldX: 1420, y: 10, side: -1, kind: 'banyan', scale: 0.96, seed: 5.2 },
    { worldX: 2580, y: 12, side: 1, kind: 'bamboo', scale: 1.02, seed: 8.8 },
  ];
}

/**
 * Renders subtle Xuan-ink & muted mineral-jade Chaoshan banyan / bamboo foliage boughs framing
 * the upper outdoor courtyard eaves & riverside edges, swaying non-periodically with YexunEngine's
 * Global Breeze Field (and freezing cleanly in Spirit Realm).
 */
export function drawLivingBreezeFoliage(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.fxQuality === 'low') return;
  const inGame =
    g.phase !== 'title' &&
    g.phase !== 'opening' &&
    g.phase !== 'interlude' &&
    g.phase !== 'epilogue' &&
    !(g.phase === 'ending' && g.endingT >= g.endingDuration);
  if (!inGame) return;

  const boughs = collectChapterFoliageBoughs(g);
  if (boughs.length === 0) return;

  const sm = clamp(g.spiritMix, 0, 1);
  const dawn = g.chapter === 8 && g.seg6 === 6 && Boolean(g.flags.update1) && !g.spirit;
  const highFx = g.fxQuality === 'high';
  const leafCount = highFx ? 9 : 6;

  // Muted Chaoshan Xuan-ink jade palette shifting softly to pale silver-celadon in Spirit Realm
  const branchColor = rgba(
    lerp(dawn ? 0.18 : 0.08, 0.14, sm),
    lerp(dawn ? 0.21 : 0.11, 0.22, sm),
    lerp(dawn ? 0.17 : 0.11, 0.24, sm),
    lerp(0.62, 0.42, sm),
  );

  ctx.save();
  for (let bi = 0; bi < boughs.length; bi++) {
    const bough = boughs[bi];
    const sx = bough.worldX - g.camX;
    if (sx < -220 || sx > VIEW_W + 220) continue;

    const b = g.sampleBreeze(bough.worldX, bough.y + 40, bough.seed);
    const baseBend = b.x * 0.14 + b.turbulence * 0.045;
    const stemLen = (bough.kind === 'bamboo' ? 128 : 112) * bough.scale;
    const tipX = sx + bough.side * stemLen + b.x * 16;
    const tipY = bough.y + (bough.kind === 'bamboo' ? 68 : 54) * bough.scale + b.y * 14 + Math.abs(b.x) * 5;
    const ctrlX = sx + bough.side * stemLen * 0.48 + b.x * 6;
    const ctrlY = bough.y + (bough.kind === 'bamboo' ? 22 : 28) * bough.scale + b.y * 6;

    // Graceful ink-wash twig arching into the courtyard air
    ctx.strokeStyle = branchColor;
    ctx.lineWidth = (bough.kind === 'bamboo' ? 1.8 : 2.5) * bough.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, bough.y - 6);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();

    // Individual painted banyan / bamboo leaves rustling non-periodically with local breeze & flutter
    for (let li = 0; li < leafCount; li++) {
      const frac = 0.24 + (li / Math.max(1, leafCount - 1)) * 0.76;
      const inv = 1 - frac;
      const lx = inv * inv * sx + 2 * inv * frac * ctrlX + frac * frac * tipX;
      const ly = inv * inv * (bough.y - 6) + 2 * inv * frac * ctrlY + frac * frac * tipY;

      const lSeed = bough.seed * 3.1 + li * 1.73;
      const lb = g.sampleBreeze(bough.worldX + (lx - sx), ly, lSeed);
      const alt = li % 2 === 0 ? 1 : -1;
      const baseAngle =
        (bough.side > 0 ? 0.35 : Math.PI - 0.35) +
        alt * (bough.kind === 'bamboo' ? 0.46 : 0.62) +
        frac * 0.24 * bough.side;
      // Leaves pivot gently along the wind vector and shiver non-periodically during gusts
      const windTorque = -lb.x * (0.24 + frac * 0.22) + lb.flutter * (0.11 + lb.gust * 0.16);
      const rot = baseAngle + baseBend * frac + windTorque;

      const leafLen =
        (bough.kind === 'bamboo' ? 21 : 15) *
        bough.scale *
        (0.76 + 0.32 * Math.sin(frac * Math.PI));
      const leafWid = (bough.kind === 'bamboo' ? 3.8 : 6.4) * bough.scale;
      const shade = 0.85 + 0.15 * ((li * 37) % 10) / 10;

      const rCol = lerp(dawn ? 0.22 * shade : 0.11 * shade, 0.24, sm);
      const gCol = lerp(dawn ? 0.31 * shade : 0.19 * shade, 0.38, sm);
      const bCol = lerp(dawn ? 0.22 * shade : 0.16 * shade, 0.39, sm);
      const alpha = lerp(0.56, 0.34, sm) * (0.78 + 0.22 * frac);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = rgba(rCol, gCol, bCol, alpha);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(leafLen * 0.48, -leafWid, leafLen, 0);
      ctx.quadraticCurveTo(leafLen * 0.48, leafWid, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Ghost Trick-inspired Xuan-ink calligraphic comic emotion burst above reacting NPCs:
 * - Bold tapered ink-brush shock rays on sudden startle / movement
 * - Flying startled sweat-drops for vivid readable acting
 * - Concentric ink shout arcs when NPCs call out
 */
export function drawGhostTrickReactionBurst(
  ctx: CanvasRenderingContext2D,
  t: number,
  kind: 'alert' | 'causal' | 'move' | 'shout',
  alpha: number,
  reducedMotion: boolean,
  fxQuality: 'low' | 'medium' | 'high',
): void {
  if (reducedMotion || fxQuality === 'low' || alpha <= 0.03) return;
  const isStrong = kind === 'move' || kind === 'causal' || kind === 'shout';
  const burstEnv = t < 0.48 ? Math.sin((t / 0.48) * Math.PI) : 0;

  // 1. Radiating tapered Xuan-ink shock rays (peaks right on the startled pop!)
  if (isStrong && burstEnv > 0.02) {
    const rays = fxQuality === 'high' ? 8 : 6;
    const innerR = 16 + t * 8;
    const outerR = 25 + burstEnv * 14;
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < rays; k++) {
      const ang = (k / rays) * TAU - Math.PI * 0.5 + 0.18;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      ctx.strokeStyle =
        kind === 'move' || kind === 'shout'
          ? `rgba(255, 224, 154, ${(0.82 * burstEnv * alpha).toFixed(3)})`
          : `rgba(222, 240, 248, ${(0.68 * burstEnv * alpha).toFixed(3)})`;
      ctx.lineWidth = (k % 2 === 0 ? 2.1 : 1.35) * burstEnv;
      ctx.beginPath();
      ctx.moveTo(c * innerR, s * innerR);
      ctx.lineTo(c * outerR, s * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Crisp flying ink-teardrop sweat flicks on startle / alert
  if ((kind === 'move' || kind === 'alert') && t < 0.65) {
    const st = clamp(t / 0.65, 0, 1);
    const dropA = Math.sin(st * Math.PI) * 0.85 * alpha;
    ctx.save();
    for (const side of [-1, 1]) {
      const dx = side * (16 + st * 14);
      const dy = -6 - Math.sin(st * Math.PI) * 10 + st * 8;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(side * (0.45 + st * 0.35));
      ctx.fillStyle = `rgba(210, 238, 248, ${dropA.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.8, 3.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 3. Expanding shout sound arcs when a character cries out
  if (kind === 'shout' && t < 0.72) {
    const st = clamp(t / 0.72, 0, 1);
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const lt = clamp((st - k * 0.16) / (1 - k * 0.16), 0, 1);
      if (lt <= 0) continue;
      const r = 18 + lt * 22;
      const a = (1 - lt) * 0.72 * alpha;
      ctx.strokeStyle = `rgba(255, 220, 146, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.9 * (1 - lt * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.32, Math.PI * 0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI * 0.68, Math.PI * 1.32);
      ctx.stroke();
    }
    ctx.restore();
  }
}

const CALLIGRAPHY_FONT = '"LXGWWenKai", "Kaiti SC", "STKaiti", "Noto Serif SC", serif';

/**
 * Ghost Trick-inspired Spirit Realm Soul Core Web, Reach Aura, Flowing Energy Filaments,
 * Live Drag-to-Possess Soul Ribbon, and Blazing Soul Comet Transfer!
 * Rendered in world-space coordinates (ctx already translated by -g.camX).
 */
export type PropMaterialKind = 'bronze' | 'flame' | 'water' | 'paper' | 'wood';

/** Classifies every interactive prop by physical material for tactile resonance & ink-ring palettes (Item 7) */
export function getPropMaterialKind(id: string): PropMaterialKind {
  switch (id) {
    case 'bell':
    case 'gong':
    case 'deepgong':
    case 'templebell':
    case 'bridgebell':
    case 'doorring':
    case 'palanquin':
    case 'incense':
    case 'censer':
    case 'hallcenser':
    case 'oldcenser':
      return 'bronze';
    case 'candle':
    case 'everlamp':
    case 'lantern':
    case 'lampstand':
    case 'crackers':
      return 'flame';
    case 'vat':
    case 'boat':
    case 'riverlamp':
    case 'porridge':
      return 'water';
    case 'horse':
    case 'paperfig':
    case 'minisedan':
    case 'sedanrem':
    case 'papercargo':
    case 'flag':
    case 'umbrella':
    case 'roster':
    case 'sign':
      return 'paper';
    default:
      return 'wood';
  }
}

/** Returns restrained Xuan-ink outer & inner RGB triplets [r,g,b] (0..255) for a prop's physical material */
export function getPropMaterialRingPalette(
  id: string | undefined,
  spirit: boolean,
): { outer: readonly [number, number, number]; inner: readonly [number, number, number]; kind: PropMaterialKind } {
  const kind = getPropMaterialKind(id ?? '');
  if (spirit) {
    switch (kind) {
      case 'bronze':
        return { outer: [218, 204, 134], inner: [34, 48, 56], kind };
      case 'flame':
        return { outer: [244, 186, 108], inner: [52, 34, 28], kind };
      case 'water':
        return { outer: [116, 232, 236], inner: [20, 44, 58], kind };
      case 'paper':
        return { outer: [224, 236, 228], inner: [36, 48, 54], kind };
      default:
        return { outer: [152, 232, 214], inner: [30, 46, 52], kind };
    }
  }
  switch (kind) {
    case 'bronze':
      return { outer: [226, 182, 92], inner: [42, 32, 20], kind };
    case 'flame':
      return { outer: [248, 152, 74], inner: [48, 24, 18], kind };
    case 'water':
      return { outer: [132, 216, 224], inner: [22, 38, 46], kind };
    case 'paper':
      return { outer: [232, 224, 198], inner: [38, 34, 28], kind };
    default:
      return { outer: [214, 168, 104], inner: [34, 26, 20], kind };
  }
}

export function drawGhostTrickSpiritWeb(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  occPos: string,
  cleanMap: Record<string, boolean>,
): void {
  const curPos = g.nodes[g.current] ? g.npos(g.current) : null;
  const neighbors = new Set(g.graph[g.current] ?? []);
  const lowFx = g.fxQuality === 'low';
  const activeAimId = g.soulDragging ? g.soulDragSnapId : g.hoverId;

  // 1. Iconic Ghost Trick "Soul Reach Aura" pulsing softly around the currently possessed vessel
  if (g.spirit && curPos) {
    let maxReach = 150;
    for (const nb of neighbors) {
      if (!g.nodes[nb]) continue;
      if (
        g.chapter === 1 &&
        !g.flags.umbrella &&
        ((g.current === 'umbrella' && nb === 'loudspeaker') ||
          (g.current === 'loudspeaker' && nb === 'umbrella'))
      ) {
        continue;
      }
      const np = g.npos(nb);
      maxReach = Math.max(maxReach, Math.hypot(np.x - curPos.x, np.y - curPos.y) + 28);
    }
    const reachR = clamp(maxReach, 140, 390);
    const pulse = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.fxTime * 1.9);

    ctx.save();
    if (!lowFx) {
      const auraGrad = ctx.createRadialGradient(curPos.x, curPos.y, reachR * 0.55, curPos.x, curPos.y, reachR);
      auraGrad.addColorStop(0, 'rgba(64, 224, 214, 0)');
      auraGrad.addColorStop(0.84, `rgba(64, 224, 214, ${(0.045 + 0.02 * pulse).toFixed(3)})`);
      auraGrad.addColorStop(0.97, `rgba(110, 248, 238, ${(0.11 + 0.04 * pulse).toFixed(3)})`);
      auraGrad.addColorStop(1, 'rgba(64, 224, 214, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(curPos.x, curPos.y, reachR, 0, TAU);
      ctx.fill();
    }
    // Delicate rotating dashed Ghost-Range compass ring
    const spin = g.reducedMotion ? 0 : g.fxTime * 0.16;
    ctx.strokeStyle = `rgba(104, 244, 234, ${(0.22 + 0.08 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([12, 14, 4, 14]);
    ctx.beginPath();
    ctx.arc(curPos.x, curPos.y, reachR - 4, spin, spin + TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Deduplicated Spirit Graph Filaments + Streaming Energy Beads on Reachable Paths
  if (g.spirit) {
    const drawnEdges = new Set<string>();
    ctx.save();
    ctx.lineCap = 'round';
    for (const id of Object.keys(g.graph)) {
      if (!g.nodes[id]) continue;
      const p1 = g.npos(id);
      for (const other of g.graph[id] ?? []) {
        if (!g.nodes[other]) continue;
        const key = id < other ? `${id}|${other}` : `${other}|${id}`;
        if (drawnEdges.has(key)) continue;
        drawnEdges.add(key);

        const p2 = g.npos(other);
        const isFromCur = id === g.current && neighbors.has(other);
        const isToCur = other === g.current && neighbors.has(id);
        const isAdjacent = isFromCur || isToCur;

        const fromP = isToCur ? p2 : p1;
        const toP = isToCur ? p1 : p2;
        const targetId = isToCur ? id : other;
        const isCh1UmbrellaGap =
          g.chapter === 1 &&
          !g.flags.umbrella &&
          ((id === 'umbrella' && other === 'loudspeaker') ||
            (id === 'loudspeaker' && other === 'umbrella'));
        const isBlocked =
          (occPos !== '' && targetId === occPos) || (g.chapter === 8 && g.fog6 !== '' && targetId === g.fog6);
        const isAimed = isAdjacent && activeAimId === targetId;

        if (isCh1UmbrellaGap) {
          // Out-of-reach wind-bridged gap: dashed amber-slate wind trajectory hinting "open umbrella to glide over"
          const span = Math.hypot(toP.x - fromP.x, toP.y - fromP.y);
          const bow = clamp(span * 0.11, 14, 34);
          const midX = (fromP.x + toP.x) * 0.5;
          const midY = (fromP.y + toP.y) * 0.5 - bow;
          ctx.setLineDash([7, 8]);
          ctx.strokeStyle = isAdjacent
            ? isAimed
              ? 'rgba(255, 206, 126, 0.86)'
              : 'rgba(232, 178, 108, 0.54)'
            : 'rgba(176, 148, 108, 0.24)';
          ctx.lineWidth = isAdjacent ? (isAimed ? 2.4 : 1.7) : 1.15;
          ctx.beginPath();
          ctx.moveTo(fromP.x, fromP.y);
          ctx.quadraticCurveTo(midX, midY, toP.x, toP.y);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        const touchesMobile = isMobileVesselNode(id) || isMobileVesselNode(other);
        const touchesMidAir = isMidAirVesselNode(id) || isMidAirVesselNode(other);
        const mobileBridging =
          (touchesMobile && g.mobileVesselState.isBridgingZones) || touchesMidAir;

        if (!isAdjacent) {
          // Distant puzzle topology sightline: calm, airy dashed celadon-mist line
          ctx.setLineDash(g.highContrastSpirit ? [7, 7] : mobileBridging ? [7, 6] : [5, 8]);
          ctx.strokeStyle = g.highContrastSpirit
            ? 'rgba(118, 224, 228, 0.52)'
            : mobileBridging
              ? 'rgba(136, 244, 234, 0.54)'
              : 'rgba(52, 144, 152, 0.30)';
          ctx.lineWidth = g.highContrastSpirit ? 2.1 : mobileBridging ? 1.65 : 1.25;
          ctx.beginPath();
          ctx.moveTo(fromP.x, fromP.y);
          ctx.lineTo(toP.x, toP.y);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        // Reachable Ghost Trick energy filament: subtle graceful bow + streaming soul-beads
        const span = Math.hypot(toP.x - fromP.x, toP.y - fromP.y);
        const bow = clamp(span * 0.085, 8, 28);
        const midX = (fromP.x + toP.x) * 0.5;
        const midY = (fromP.y + toP.y) * 0.5 - bow;

        // High-contrast dark ink backing under filament so bright lanterns/dawn never wash out paths
        if (g.highContrastSpirit) {
          ctx.strokeStyle = 'rgba(4, 10, 18, 0.78)';
          ctx.lineWidth = isAimed ? 7.2 : 5.6;
          ctx.beginPath();
          ctx.moveTo(fromP.x, fromP.y);
          ctx.quadraticCurveTo(midX, midY, toP.x, toP.y);
          ctx.stroke();
        }

        // Soft glowing underlay
        if (!lowFx) {
          ctx.strokeStyle = isBlocked
            ? 'rgba(168, 42, 38, 0.24)'
            : isAimed
              ? 'rgba(130, 255, 245, 0.42)'
              : mobileBridging
                ? 'rgba(116, 248, 236, 0.34)'
                : 'rgba(66, 224, 216, 0.22)';
          ctx.lineWidth = isAimed ? 7.0 : mobileBridging ? 5.6 : 4.5;
          ctx.beginPath();
          ctx.moveTo(fromP.x, fromP.y);
          ctx.quadraticCurveTo(midX, midY, toP.x, toP.y);
          ctx.stroke();
        }

        // Inner luminous thread (dashed for blocked paths in high-contrast mode)
        if (g.highContrastSpirit && isBlocked) {
          ctx.setLineDash([6, 6]);
        }
        ctx.strokeStyle = isBlocked
          ? g.highContrastSpirit
            ? 'rgba(255, 118, 106, 0.94)'
            : 'rgba(216, 84, 72, 0.62)'
          : isAimed
            ? 'rgba(255, 248, 212, 0.98)'
            : g.highContrastSpirit
              ? 'rgba(154, 255, 246, 0.92)'
              : mobileBridging
                ? 'rgba(182, 255, 246, 0.88)'
                : 'rgba(104, 246, 236, 0.64)';
        ctx.lineWidth = (isAimed ? 2.4 : mobileBridging ? 2.1 : 1.75) + (g.highContrastSpirit ? 1.15 : 0);
        ctx.beginPath();
        ctx.moveTo(fromP.x, fromP.y);
        ctx.quadraticCurveTo(midX, midY, toP.x, toP.y);
        ctx.stroke();
        if (g.highContrastSpirit && isBlocked) {
          ctx.setLineDash([]);
        }

        // Streaming directional soul-beads flowing from current vessel -> reachable neighbor
        if (!g.reducedMotion && !isBlocked) {
          const beadCount = isAimed ? 3 : 2;
          const speed = isAimed ? 1.15 : 0.58;
          for (let b = 0; b < beadCount; b++) {
            const u = (((g.fxTime * speed + b / beadCount + (hashStr(targetId) % 7) * 0.13) % 1) + 1) % 1;
            const omt = 1 - u;
            const bx = omt * omt * fromP.x + 2 * omt * u * midX + u * u * toP.x;
            const by = omt * omt * fromP.y + 2 * omt * u * midY + u * u * toP.y;
            const env = Math.sin(u * Math.PI);
            const br = (isAimed ? 3.4 : 2.3) * (0.7 + 0.3 * env);
            ctx.fillStyle = isAimed
              ? `rgba(255, 246, 210, ${(0.95 * env).toFixed(3)})`
              : `rgba(176, 255, 248, ${(0.82 * env).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, TAU);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  // 3. Swirling Soul Cores for every vessel in Spirit Realm (clear visual hierarchy!)
  for (const id of Object.keys(g.nodes)) {
    const p = g.npos(id);
    if (id === g.flashId && g.flashT >= 0) {
      const fr = 62 * (0.7 + 0.3 * g.flashT);
      const fg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, fr);
      fg.addColorStop(0, rgba(1.0, 0.88, 0.52, 0.42 * (1 - g.flashT)));
      fg.addColorStop(1, 'rgba(255, 215, 115, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, fr, 0, TAU);
      ctx.fill();
    }

    if (g.spirit) {
      const isCur = id === g.current;
      const isAdj = neighbors.has(id);
      const isAimed = activeAimId === id && (isAdj || isCur);
      const isBlocked =
        (occPos !== '' && id === occPos) || (g.chapter === 8 && g.fog6 !== '' && id === g.fog6);
      const phase = (hashStr(id) % 13) * 0.5;
      const pulse = g.reducedMotion
        ? 1.0
        : 1.0 + (isCur ? 0.14 : isAdj ? 0.12 : 0.07) * Math.sin(g.fxTime * (isCur ? 4.4 : 2.6) + phase);
      const spin = g.reducedMotion ? 0 : g.fxTime * (isCur ? 1.55 : isAimed ? 2.4 : 0.95) + phase;

      ctx.save();
      // Soft ambient soul halo
      if (!lowFx) {
        const haloR = isCur ? 38 * pulse : isAimed ? 30 * pulse : isAdj ? 22 * pulse : 13;
        const hg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, haloR);
        if (isBlocked) {
          hg.addColorStop(0, 'rgba(180, 38, 34, 0.45)');
          hg.addColorStop(1, 'rgba(90, 14, 18, 0)');
        } else if (isCur) {
          hg.addColorStop(0, 'rgba(165, 255, 248, 0.52)');
          hg.addColorStop(0.5, 'rgba(72, 232, 224, 0.24)');
          hg.addColorStop(1, 'rgba(72, 232, 224, 0)');
        } else if (isAimed) {
          hg.addColorStop(0, 'rgba(255, 238, 172, 0.52)');
          hg.addColorStop(0.55, 'rgba(96, 248, 238, 0.26)');
          hg.addColorStop(1, 'rgba(96, 248, 238, 0)');
        } else if (isAdj) {
          hg.addColorStop(0, 'rgba(104, 248, 238, 0.36)');
          hg.addColorStop(1, 'rgba(64, 212, 208, 0)');
        } else {
          hg.addColorStop(0, 'rgba(84, 198, 196, 0.22)');
          hg.addColorStop(1, 'rgba(60, 160, 165, 0)');
        }
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, TAU);
        ctx.fill();
      }

      // Rotating segmented Ghost Trick orbit brackets on current & reachable cores
      if (isCur || isAdj) {
        const orbitR = isCur ? 17.5 * pulse : isAimed ? 16.5 * pulse : 13.0 * pulse;
        ctx.lineCap = 'round';
        ctx.strokeStyle = isBlocked
          ? 'rgba(224, 78, 68, 0.85)'
          : isAimed
            ? 'rgba(255, 234, 158, 0.96)'
            : isCur
              ? 'rgba(176, 255, 248, 0.92)'
              : 'rgba(102, 242, 232, 0.72)';
        ctx.lineWidth = isCur || isAimed ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, orbitR, spin, spin + Math.PI * 0.72);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, orbitR, spin + Math.PI, spin + Math.PI * 1.72);
        ctx.stroke();
      }

      // Core soul orb (bright incandescent center + outer celadon rim)
      const coreR = isCur ? 9.2 * pulse : isAimed ? 8.8 * pulse : isAdj ? 7.2 * pulse : 5.2 * pulse;
      ctx.fillStyle = isBlocked
        ? 'rgba(116, 20, 24, 0.95)'
        : isCur
          ? '#d8fffb'
          : isAimed
            ? '#fff2c4'
            : isAdj
              ? '#58f8ec'
              : 'rgba(82, 208, 206, 0.72)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, coreR, 0, TAU);
      ctx.fill();

      // Inner white-jade soul spark
      if (!isBlocked) {
        ctx.fillStyle = isCur || isAimed ? 'rgba(255, 255, 255, 0.94)' : 'rgba(226, 255, 252, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, coreR * 0.44, 0, TAU);
        ctx.fill();
      }

      if (isMobileVesselNode(id)) {
        drawMobileVesselSpiritOverlay(
          ctx,
          p,
          g.mobileVesselState.carrierMoveDir,
          g.mobileVesselState.isBridgingZones,
          isCur,
          g.fxTime,
          g.reducedMotion,
          g.highContrastSpirit,
        );
      } else if (isMidAirVesselNode(id)) {
        drawMidAirSpiritStasisOverlay(
          ctx,
          p,
          g.midAirState.lastVel,
          g.midAirState.boosted,
          isCur,
          g.fxTime,
          g.reducedMotion,
          g.highContrastSpirit,
        );
      }

      // High-contrast / color-vision-friendly geometric markers (double ring, diamond target, blocked cross)
      if (g.highContrastSpirit) {
        if (isBlocked) {
          ctx.strokeStyle = 'rgba(255, 228, 224, 0.95)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(p.x - 5.5, p.y - 5.5);
          ctx.lineTo(p.x + 5.5, p.y + 5.5);
          ctx.moveTo(p.x + 5.5, p.y - 5.5);
          ctx.lineTo(p.x - 5.5, p.y + 5.5);
          ctx.stroke();
        } else if (isCur || isAdj) {
          const outerR = isCur ? 22.5 : isAimed ? 21.5 : 18.0;
          ctx.strokeStyle = 'rgba(4, 10, 18, 0.82)';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, outerR, 0, TAU);
          ctx.stroke();
          ctx.strokeStyle = isAimed ? '#ffe99e' : isCur ? '#ffffff' : '#96fff6';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(p.x, p.y, outerR, 0, TAU);
          ctx.stroke();
        }
        // Golden diamond sight around recommended next puzzle vessel
        const recId = g.recommendedNodeId();
        if (recId !== '' && id === recId && !isCur) {
          const dR = 25.0 * pulse;
          ctx.strokeStyle = 'rgba(4, 10, 18, 0.8)';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - dR);
          ctx.lineTo(p.x + dR, p.y);
          ctx.lineTo(p.x, p.y + dR);
          ctx.lineTo(p.x - dR, p.y);
          ctx.closePath();
          ctx.stroke();
          ctx.strokeStyle = '#ffe58c';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }

      // Chapter-specific sacred/warning rings preserved cleanly
      if (g.chapter === 4 && g.bmActive && id === 'paperfig') {
        ctx.strokeStyle = rgba(0.92, 0.76, 0.45, 0.9);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, TAU);
        ctx.stroke();
      }
      if (g.chapter === 5 && g.wait5 && g.yield5Left <= 0 && id === g.opp5Pos) {
        ctx.strokeStyle = rgba(0.88, 0.34, 0.26, 0.9);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, TAU);
        ctx.stroke();
      }
      if (g.chapter === 8 && g.fog6 !== '' && id === g.fog6) {
        ctx.strokeStyle = rgba(0.75, 0.16, 0.14, 0.85);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, TAU);
        ctx.stroke();
      }
      if (g.chapter >= 2 && cleanMap[id]) {
        ctx.strokeStyle = rgba(0.88, 0.74, 0.44, 0.84);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18.5, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Current possessed vessel seal ring (both Spirit & Reality)
    if (id === g.current) {
      const selPulse = g.reducedMotion ? 1.0 : 0.94 + 0.06 * Math.sin(g.fxTime * 2.6);
      const selR = 44.0 * selPulse;
      const rot = g.reducedMotion ? 0 : -g.fxTime * 0.42;
      const matPal = getPropMaterialRingPalette(id, g.spirit);
      ctx.save();
      ctx.lineCap = 'round';
      if (g.spirit) {
        ctx.strokeStyle = `rgba(${matPal.outer[0]}, ${matPal.outer[1]}, ${matPal.outer[2]}, 0.22)`;
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR + 3, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = rgba(0.62, 0.99, 0.96, 0.88);
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR, rot + 0.12, rot + Math.PI * 0.92);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR, rot + Math.PI + 0.12, rot + Math.PI * 1.92);
        ctx.stroke();
        // Material-coded subtle inner harmonic arc (bronze double-chime / flame tick / water ripple / paper corner)
        if (!lowFx) {
          ctx.strokeStyle = `rgba(${matPal.outer[0]}, ${matPal.outer[1]}, ${matPal.outer[2]}, 0.44)`;
          ctx.lineWidth = 1.25;
          ctx.setLineDash(matPal.kind === 'bronze' ? [8, 6] : matPal.kind === 'water' ? [4, 7] : [6, 9]);
          ctx.beginPath();
          ctx.arc(p.x, p.y, selR - 7.5, -rot * 0.7, -rot * 0.7 + TAU);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        ctx.strokeStyle = rgba(0.45, 0.9, 0.86, 0.2);
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR + 2, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = rgba(0.86, 0.82, 0.56, 0.78);
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR, rot, rot + Math.PI * 0.86);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, selR, rot + Math.PI, rot + Math.PI * 1.86);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Interactive Ghost Trick Drag-to-Possess Elastic Soul Ribbon ("灵丝牵引")
  if (g.spirit && g.soulDragging && g.soulDragMoved && curPos) {
    const snapped = g.soulDragSnapId !== '' && Boolean(g.nodes[g.soulDragSnapId]);
    const tip = snapped ? g.npos(g.soulDragSnapId) : g.soulDragWorldPos;
    const dx = tip.x - curPos.x;
    const dy = tip.y - curPos.y;
    const len = Math.hypot(dx, dy);
    if (len > 8) {
      const wave = g.reducedMotion ? 0 : Math.sin(g.fxTime * 9.0) * clamp(len * 0.04, 3, 14);
      const nx = -dy / len;
      const ny = dx / len;
      const ctrlX = (curPos.x + tip.x) * 0.5 + nx * wave;
      const ctrlY = (curPos.y + tip.y) * 0.5 + ny * wave - clamp(len * 0.08, 6, 26);

      ctx.save();
      ctx.lineCap = 'round';
      // Wide luminous celadon-gold ribbon glow
      ctx.strokeStyle = snapped ? 'rgba(255, 232, 146, 0.44)' : 'rgba(92, 248, 240, 0.34)';
      ctx.lineWidth = snapped ? 11 : 8;
      ctx.beginPath();
      ctx.moveTo(curPos.x, curPos.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
      ctx.stroke();

      // Crisp inner white-jade soul core strand
      ctx.strokeStyle = snapped ? 'rgba(255, 250, 224, 0.98)' : 'rgba(210, 255, 252, 0.94)';
      ctx.lineWidth = snapped ? 3.2 : 2.5;
      ctx.beginPath();
      ctx.moveTo(curPos.x, curPos.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
      ctx.stroke();

      // Glowing soul tip orb + magnetic lock reticle when snapped onto an adjacent core
      const tipR = snapped ? 11.5 : 8.0;
      const tg = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, tipR * 2.4);
      tg.addColorStop(0, snapped ? 'rgba(255, 248, 210, 0.95)' : 'rgba(180, 255, 250, 0.9)');
      tg.addColorStop(1, 'rgba(90, 245, 235, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, tipR * 2.4, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, snapped ? 5.2 : 4.0, 0, TAU);
      ctx.fill();

      if (snapped) {
        const lockR = 23 + Math.sin(g.fxTime * 11) * 2.2;
        ctx.strokeStyle = 'rgba(255, 230, 142, 0.95)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, lockR, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 5. Blazing Soul Comet Transfer Ribbon during Possession Jump (g.jumpT: 0 -> 1)
  if (g.jumpT >= 0 && !g.reducedMotion) {
    const jt = clamp(g.jumpT, 0, 1);
    const sx = g.jumpFrom.x;
    const sy = g.jumpFrom.y;
    const tx = g.jumpToPos.x;
    const ty = g.jumpToPos.y;
    const span = Math.hypot(tx - sx, ty - sy);
    const archH = clamp(span * 0.22, 26, 84);
    const mx = (sx + tx) * 0.5;
    const my = Math.min(sy, ty) - archH;

    const headU = 1 - Math.pow(1 - jt, 2.3);
    const tailU = clamp((jt - 0.18) / 0.82, 0, 1);
    const evalCurve = (u: number) => {
      const omt = 1 - u;
      return {
        x: omt * omt * sx + 2 * omt * u * mx + u * u * tx,
        y: omt * omt * sy + 2 * omt * u * my + u * u * ty,
      };
    };

    ctx.save();
    ctx.lineCap = 'round';
    const segs = lowFx ? 8 : 14;
    if (headU > tailU + 0.01) {
      const env = Math.sin(clamp(jt / 0.95, 0, 1) * Math.PI);
      // Item 7: Calligraphic Xuan-ink smoke wisp brush ribbon trailing Spirit Acheng's leap arc
      if (!lowFx) {
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const frac = i / segs;
          const u = lerp(tailU, headU, frac);
          const pt = evalCurve(u);
          const inkWave = Math.sin(frac * Math.PI * 2.5 - jt * 9.0) * 4.2 * (1 - frac);
          if (i === 0) ctx.moveTo(pt.x, pt.y + inkWave + 2.5);
          else ctx.lineTo(pt.x, pt.y + inkWave + 2.5);
        }
        ctx.strokeStyle = `rgba(14, 34, 42, ${(0.34 * env).toFixed(3)})`;
        ctx.lineWidth = 13.5 * (1 - jt * 0.35);
        ctx.stroke();
      }

      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const pt = evalCurve(lerp(tailU, headU, i / segs));
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `rgba(96, 248, 240, ${(0.45 * env).toFixed(3)})`;
      ctx.lineWidth = 10 * (1 - jt * 0.35);
      ctx.stroke();
      ctx.strokeStyle = `rgba(232, 255, 252, ${(0.95 * env).toFixed(3)})`;
      ctx.lineWidth = 3.2 * (1 - jt * 0.35);
      ctx.stroke();
    }

    // Comet head flare
    const head = evalCurve(headU);
    const headFade = 1 - Math.pow(jt, 2.2);
    if (headFade > 0.04) {
      const cg = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 26);
      cg.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * headFade).toFixed(3)})`);
      cg.addColorStop(0.35, `rgba(116, 252, 244, ${(0.65 * headFade).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(64, 224, 218, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 26, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Item 8 — Restrained Spirit-Realm Causal Influence Preview (non-spoiler Xuan-ink dotted sightlines)
  if (g.spirit && !lowFx) {
    const previewId = activeAimId && g.nodes[activeAimId] ? activeAimId : g.current;
    const pNode = previewId && g.nodes[previewId] ? g.npos(previewId) : null;
    if (pNode) {
      const breath = g.reducedMotion ? 0.72 : 0.58 + 0.42 * Math.sin(g.fxTime * 2.2);
      ctx.save();
      ctx.lineCap = 'round';

      // (a) Acoustic reach preview for loudspeaker & bronze/drum percussion instruments
      if (previewId === 'loudspeaker') {
        const dir = g.chapter === 1 ? -1 : 1;
        const baseAng = dir < 0 ? Math.PI : 0;
        for (let k = 0; k < 3; k++) {
          const r = 46 + k * 34 + (g.reducedMotion ? 0 : ((g.fxTime * 22 + k * 14) % 24));
          const a = (0.28 - k * 0.07) * breath;
          ctx.strokeStyle = `rgba(136, 244, 234, ${a.toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.arc(pNode.x, pNode.y - 8, r, baseAng - 0.56, baseAng + 0.56);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      } else if (
        previewId === 'drum' ||
        previewId === 'gong' ||
        previewId === 'deepgong' ||
        previewId === 'bell' ||
        previewId === 'templebell' ||
        previewId === 'bridgebell'
      ) {
        const reachR = previewId === 'drum' || previewId === 'deepgong' ? 148 : 118;
        ctx.strokeStyle = `rgba(222, 198, 128, ${(0.22 * breath).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.arc(pNode.x, pNode.y, reachR, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // (b) Ch1 overhead scaffold drop-zone & chain whisper (beam / lantern / crackers)
      if (g.chapter === 1 && (previewId === 'beam' || previewId === 'lantern' || previewId === 'crackers')) {
        const dropTop = g.nodes.beam ? g.npos('beam') : pNode;
        const dropFloorY = Math.min(g.groundBaselineY(dropTop.x, 1) + 16, 566);
        ctx.strokeStyle = `rgba(136, 232, 224, ${(0.24 * breath).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.moveTo(dropTop.x, dropTop.y + 18);
        ctx.lineTo(dropTop.x, dropFloorY);
        ctx.stroke();
        // Subtle courtyard fall-point ink ellipse
        ctx.beginPath();
        ctx.ellipse(dropTop.x, dropFloorY, 34, 7.5, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // (c) Ch3 dual-room smoke-road (hallcenser <-> oldcenser) & paper-road (horse <-> sedanrem) subtle ink whisper
      if (g.chapter === 3) {
        let pairA: string | null = null;
        let pairB: string | null = null;
        let pairTint = 'rgba(148, 228, 220, ';
        if (previewId === 'hallcenser' || previewId === 'oldcenser') {
          pairA = 'hallcenser';
          pairB = 'oldcenser';
          pairTint = 'rgba(170, 234, 228, ';
        } else if (previewId === 'horse' || previewId === 'sedanrem') {
          pairA = 'horse';
          pairB = 'sedanrem';
          pairTint = 'rgba(232, 220, 176, ';
        }
        if (pairA && pairB && g.nodes[pairA] && g.nodes[pairB]) {
          const pa = g.npos(pairA);
          const pb = g.npos(pairB);
          const midX = (pa.x + pb.x) * 0.5;
          const midY = Math.min(pa.y, pb.y) - 52;
          ctx.strokeStyle = `${pairTint}${(0.26 * breath).toFixed(3)})`;
          ctx.lineWidth = 1.35;
          ctx.setLineDash([4, 9]);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y - 12);
          ctx.quadraticCurveTo(midX, midY, pb.x, pb.y - 12);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      ctx.restore();
    }
  }
}

/**
 * Ghost Trick-inspired Calligraphic "TRICK! / 操纵！" Action Stamp popping cleanly above actuated props!
 * Elastic slam-in with tapered Xuan-ink brush slash and vermilion/gold accent rule.
 */
export function drawTrickCalloutStamps(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.trickStamps.length === 0) return;
  ctx.save();
  for (let i = 0; i < g.trickStamps.length; i++) {
    const st = g.trickStamps[i];
    const t = clamp(st.t, 0, 1);
    const fadeIn = clamp(t / 0.1, 0, 1);
    const fadeOut = t > 0.62 ? clamp(1 - (t - 0.62) / 0.38, 0, 1) : 1;
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.02) continue;

    // Spirit-to-Living Realm-Break shattering rays radiating from the vessel core on actuation
    if (st.fromSpirit && !g.reducedMotion && t < 0.44) {
      const bt = clamp(t / 0.44, 0, 1);
      const bAlpha = (1 - bt) * 0.82;
      ctx.save();
      ctx.translate(st.x, st.y - 18);
      const rayCount = 8;
      for (let r = 0; r < rayCount; r++) {
        const ang = (r / rayCount) * Math.PI * 2 + 0.22;
        const r0 = 10 + bt * 28;
        const r1 = r0 + (r % 2 === 0 ? 28 : 18) * (1 - bt * 0.45);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0 * 0.68);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1 * 0.68);
        ctx.strokeStyle = st.vermilion
          ? `rgba(255, 168, 128, ${bAlpha.toFixed(3)})`
          : r % 2 === 0
            ? `rgba(126, 248, 238, ${bAlpha.toFixed(3)})`
            : `rgba(255, 224, 146, ${bAlpha.toFixed(3)})`;
        ctx.lineWidth = r % 2 === 0 ? 2.1 : 1.3;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Elastic Ghost Trick slam-in: 1.42 -> 0.94 -> 1.0
    const scale = g.reducedMotion
      ? 1.0
      : t < 0.13
        ? lerp(st.fromSpirit ? 1.44 : 1.36, 0.94, t / 0.13)
        : t < 0.25
          ? lerp(0.94, 1.03, (t - 0.13) / 0.12)
          : lerp(1.03, 1.0, clamp((t - 0.25) / 0.16, 0, 1));
    const riseY = g.reducedMotion ? 0 : -14 - t * 24;
    const tilt = g.reducedMotion ? 0 : (st.vermilion ? 0.05 : -0.05) * (1 - t * 0.48);

    ctx.save();
    ctx.translate(st.x, st.y - 56 + riseY);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    ctx.font = `700 ${st.heavy ? 21 : 18}px ${CALLIGRAPHY_FONT}`;
    const prefix = st.fromSpirit ? (st.vermilion ? '纸灵 · ' : '显灵 · ') : '';
    const label = `${prefix}${st.text}！`;
    const tw = ctx.measureText(label).width;
    const bw = tw + 30;
    const bh = st.heavy ? 32 : 28;

    // Crisp rectangular/slanted Xuan-paper ink plate
    ctx.beginPath();
    ctx.moveTo(-bw * 0.53, -bh * 0.46);
    ctx.lineTo(bw * 0.52, -bh * 0.50);
    ctx.lineTo(bw * 0.55, bh * 0.46);
    ctx.lineTo(-bw * 0.50, bh * 0.50);
    ctx.closePath();
    ctx.fillStyle = st.vermilion
      ? 'rgba(142, 30, 22, 0.93)'
      : st.heavy
        ? 'rgba(124, 28, 24, 0.92)'
        : 'rgba(12, 28, 42, 0.92)';
    ctx.fill();

    // Fine hairline calligraphic frame
    ctx.strokeStyle = st.vermilion
      ? 'rgba(255, 214, 152, 0.95)'
      : st.fromSpirit || st.heavy
        ? 'rgba(255, 222, 142, 0.94)'
        : 'rgba(122, 244, 234, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp text with soft ink shadow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 8, 14, 0.68)';
    ctx.fillText(label, 1.2, 1.5);
    ctx.fillStyle = st.vermilion || st.heavy ? '#fff4d6' : '#e8fffb';
    ctx.fillText(label, 0, 0);

    ctx.restore();
  }
  ctx.restore();
}

/* ============================================================================
 * Compound Trick-Actuation Choreography & Dynamic Lighting Shockwaves
 * (Firecracker chains, drum dust plumes, lantern beam sweeps, rain-shed spray)
 * ============================================================================ */

export type StageFxParticleKind = 'spark' | 'smoke' | 'dust' | 'droplet' | 'ash' | 'glint';

export interface StageFxParticle {
  kind: StageFxParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  windGain: number;
  size: number;
  endSize: number;
  age: number;
  maxAge: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  rot: number;
  vRot: number;
}

export interface ActLightPulse {
  x: number;
  y: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  intensity: number;
  age: number;
  duration: number;
  flickerFreq: number;
  seed: number;
  kind: 'flash' | 'flare' | 'beam' | 'shock';
}

export interface DelayedCompoundBurst {
  id: string;
  x: number;
  y: number;
  delay: number;
  beatIndex: number;
  seed: number;
}

export interface StageCompoundFxState {
  particles: StageFxParticle[];
  lightPulses: ActLightPulse[];
  delayedBursts: DelayedCompoundBurst[];
  rngState: number;
}

const MAX_STAGE_FX_PARTICLES = 140;
const MAX_ACT_LIGHT_PULSES = 8;

function nextFxRand(state: { rngState: number }): number {
  let x = state.rngState | 0;
  if (x === 0) x = 0x9e3779b9;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0;
  return (state.rngState & 0x0fffffff) / 0x10000000;
}

export function createStageCompoundFxState(): StageCompoundFxState {
  return {
    particles: [],
    lightPulses: [],
    delayedBursts: [],
    rngState: 0x51a3c7d9,
  };
}

export function resetStageCompoundFx(state: StageCompoundFxState): void {
  state.particles.length = 0;
  state.lightPulses.length = 0;
  state.delayedBursts.length = 0;
}

function pushStageParticle(state: StageCompoundFxState, p: StageFxParticle): void {
  if (state.particles.length >= MAX_STAGE_FX_PARTICLES) {
    state.particles.shift();
  }
  state.particles.push(p);
}

function pushActLightPulse(state: StageCompoundFxState, pulse: ActLightPulse): void {
  if (state.lightPulses.length >= MAX_ACT_LIGHT_PULSES) {
    state.lightPulses.shift();
  }
  state.lightPulses.push(pulse);
}

function emitCrackerPopBeat(
  state: StageCompoundFxState,
  x: number,
  y: number,
  beatIndex: number,
  qScale: number,
): void {
  const sparkCount = Math.max(4, Math.round((8 + (beatIndex % 2) * 3) * qScale));
  for (let i = 0; i < sparkCount; i++) {
    const a = nextFxRand(state) * TAU;
    const spd = 75 + nextFxRand(state) * 145;
    const hotGold = nextFxRand(state) < 0.55;
    pushStageParticle(state, {
      kind: 'spark',
      x: x + (nextFxRand(state) - 0.5) * 10,
      y: y + (nextFxRand(state) - 0.5) * 10,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 35,
      gravity: 270,
      drag: 1.9,
      windGain: 14,
      size: 1.7 + nextFxRand(state) * 1.4,
      endSize: 0.5,
      age: 0,
      maxAge: 0.34 + nextFxRand(state) * 0.32,
      r: 1.0,
      g: hotGold ? 0.84 : 0.44,
      b: hotGold ? 0.38 : 0.16,
      alpha: 0.96,
      rot: a,
      vRot: 0,
    });
  }

  const smokeCount = Math.max(2, Math.round(4 * qScale));
  for (let i = 0; i < smokeCount; i++) {
    pushStageParticle(state, {
      kind: 'smoke',
      x: x + (nextFxRand(state) - 0.5) * 16,
      y: y + (nextFxRand(state) - 0.5) * 12,
      vx: (nextFxRand(state) - 0.5) * 28,
      vy: -14 - nextFxRand(state) * 24,
      gravity: -8,
      drag: 1.4,
      windGain: 38,
      size: 8 + nextFxRand(state) * 6,
      endSize: 28 + nextFxRand(state) * 14,
      age: 0,
      maxAge: 1.05 + nextFxRand(state) * 0.75,
      r: 0.78,
      g: 0.77,
      b: 0.74,
      alpha: 0.28,
      rot: nextFxRand(state) * TAU,
      vRot: (nextFxRand(state) - 0.5) * 0.9,
    });
  }

  pushActLightPulse(state, {
    x,
    y,
    radius: 215 + (beatIndex % 2) * 35,
    r: 1.0,
    g: 0.52,
    b: 0.22,
    intensity: 0.88,
    age: 0,
    duration: 0.24,
    flickerFreq: 26,
    seed: nextFxRand(state) * 30,
    kind: 'flash',
  });
}

/**
 * Spawns prop-specific multi-stage compound actuation choreography:
 * firecracker chains + smoke, drum ground-dust plumes, incense ember fountains,
 * lantern rotating light-beam sweeps, umbrella rain-shed sprays, and dynamic lighting pulses.
 */
export function spawnCompoundActFx(
  state: StageCompoundFxState,
  id: string,
  pos: { x: number; y: number },
  fxQuality: 'low' | 'medium' | 'high',
  reducedMotion: boolean,
): void {
  if (reducedMotion) {
    // Calm single warm glow pulse without flashing/ballistic motion
    pushActLightPulse(state, {
      x: pos.x,
      y: pos.y - 16,
      radius: 140,
      r: 0.98,
      g: 0.82,
      b: 0.46,
      intensity: 0.32,
      age: 0,
      duration: 0.55,
      flickerFreq: 0,
      seed: 1.0,
      kind: 'flare',
    });
    return;
  }

  const qScale = fxQuality === 'high' ? 1.0 : fxQuality === 'medium' ? 0.7 : 0.4;

  if (id === 'crackers') {
    // 4 staggered micro-detonations cascading along the firecracker braid
    emitCrackerPopBeat(state, pos.x, pos.y - 8, 0, qScale);
    const offsets = [
      { delay: 0.11, dx: -7, dy: 10 },
      { delay: 0.23, dx: 8, dy: 22 },
      { delay: 0.36, dx: -4, dy: -2 },
    ];
    for (let i = 0; i < offsets.length; i++) {
      state.delayedBursts.push({
        id: 'crackers',
        x: pos.x + offsets[i].dx,
        y: pos.y + offsets[i].dy,
        delay: offsets[i].delay,
        beatIndex: i + 1,
        seed: nextFxRand(state) * 100,
      });
    }
    return;
  }

  if (['drum', 'gong', 'deepgong', 'bell', 'bridgebell', 'templebell', 'gengbang', 'doorring'].includes(id)) {
    const heavy = ['drum', 'gong', 'deepgong', 'bell'].includes(id);
    // Ground-hugging acoustic dust plumes sweeping outward from base
    const dustCount = Math.max(4, Math.round((heavy ? 12 : 7) * qScale));
    const baseY = pos.y + (id === 'drum' ? 28 : 16);
    for (let i = 0; i < dustCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spd = (heavy ? 52 : 34) + nextFxRand(state) * (heavy ? 68 : 42);
      pushStageParticle(state, {
        kind: 'dust',
        x: pos.x + side * (8 + nextFxRand(state) * 18),
        y: baseY + (nextFxRand(state) - 0.5) * 10,
        vx: side * spd,
        vy: -10 - nextFxRand(state) * (heavy ? 26 : 16),
        gravity: 22,
        drag: 2.35,
        windGain: 24,
        size: 6 + nextFxRand(state) * 5,
        endSize: 22 + nextFxRand(state) * 12,
        age: 0,
        maxAge: 0.72 + nextFxRand(state) * 0.48,
        r: 0.84,
        g: 0.79,
        b: 0.68,
        alpha: heavy ? 0.30 : 0.20,
        rot: nextFxRand(state) * TAU,
        vRot: side * (0.6 + nextFxRand(state) * 0.9),
      });
    }
    // Shimmering bronze strike glint motes
    const glintCount = Math.max(3, Math.round((heavy ? 8 : 5) * qScale));
    for (let i = 0; i < glintCount; i++) {
      const a = nextFxRand(state) * TAU;
      const spd = 45 + nextFxRand(state) * 75;
      pushStageParticle(state, {
        kind: 'glint',
        x: pos.x,
        y: pos.y - 12,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 14,
        gravity: 40,
        drag: 2.6,
        windGain: 10,
        size: 2.0 + nextFxRand(state) * 1.4,
        endSize: 0.4,
        age: 0,
        maxAge: 0.42 + nextFxRand(state) * 0.25,
        r: 1.0,
        g: 0.86,
        b: 0.48,
        alpha: 0.88,
        rot: a,
        vRot: 2.0,
      });
    }
    pushActLightPulse(state, {
      x: pos.x,
      y: pos.y - 10,
      radius: heavy ? 220 : 150,
      r: 0.98,
      g: 0.82,
      b: 0.44,
      intensity: heavy ? 0.54 : 0.34,
      age: 0,
      duration: heavy ? 0.56 : 0.40,
      flickerFreq: 14,
      seed: nextFxRand(state) * 20,
      kind: 'shock',
    });
    return;
  }

  if (['incense', 'candle', 'everlamp', 'censer', 'hallcenser', 'oldcenser', 'shrine', 'porridge'].includes(id)) {
    // Rising golden ember fountain + dense breeze-swept incense curl + warm flare
    const sparkCount = Math.max(5, Math.round(12 * qScale));
    for (let i = 0; i < sparkCount; i++) {
      pushStageParticle(state, {
        kind: 'spark',
        x: pos.x + (nextFxRand(state) - 0.5) * 20,
        y: pos.y - 18,
        vx: (nextFxRand(state) - 0.5) * 44,
        vy: -58 - nextFxRand(state) * 82,
        gravity: 34,
        drag: 1.25,
        windGain: 34,
        size: 1.8 + nextFxRand(state) * 1.4,
        endSize: 0.4,
        age: 0,
        maxAge: 0.65 + nextFxRand(state) * 0.55,
        r: 1.0,
        g: 0.78 + nextFxRand(state) * 0.16,
        b: 0.28 + nextFxRand(state) * 0.2,
        alpha: 0.94,
        rot: 0,
        vRot: 0,
      });
    }
    const smokeCount = Math.max(2, Math.round(5 * qScale));
    for (let i = 0; i < smokeCount; i++) {
      pushStageParticle(state, {
        kind: 'smoke',
        x: pos.x + (nextFxRand(state) - 0.5) * 18,
        y: pos.y - 24,
        vx: (nextFxRand(state) - 0.5) * 16,
        vy: -26 - nextFxRand(state) * 24,
        gravity: -6,
        drag: 0.9,
        windGain: 46,
        size: 9 + nextFxRand(state) * 5,
        endSize: 28 + nextFxRand(state) * 14,
        age: 0,
        maxAge: 1.25 + nextFxRand(state) * 0.75,
        r: 0.88,
        g: 0.86,
        b: 0.82,
        alpha: 0.24,
        rot: nextFxRand(state) * TAU,
        vRot: (nextFxRand(state) - 0.5) * 0.7,
      });
    }
    pushActLightPulse(state, {
      x: pos.x,
      y: pos.y - 22,
      radius: 245,
      r: 1.0,
      g: 0.72,
      b: 0.30,
      intensity: 0.72,
      age: 0,
      duration: 0.82,
      flickerFreq: 18,
      seed: nextFxRand(state) * 20,
      kind: 'flare',
    });
    return;
  }

  if (['lantern', 'lampstand', 'riverlamp'].includes(id)) {
    // Rotating carved-paper lantern warm light beam sweep + floating gold glints
    const glints = Math.max(4, Math.round(9 * qScale));
    for (let i = 0; i < glints; i++) {
      const a = nextFxRand(state) * TAU;
      pushStageParticle(state, {
        kind: 'glint',
        x: pos.x + Math.cos(a) * 14,
        y: pos.y - 8 + Math.sin(a) * 10,
        vx: Math.cos(a) * (24 + nextFxRand(state) * 36),
        vy: -14 - nextFxRand(state) * 24,
        gravity: -4,
        drag: 1.6,
        windGain: 22,
        size: 2.2 + nextFxRand(state) * 1.4,
        endSize: 0.5,
        age: 0,
        maxAge: 0.85 + nextFxRand(state) * 0.5,
        r: 1.0,
        g: 0.88,
        b: 0.52,
        alpha: 0.84,
        rot: a,
        vRot: 1.6,
      });
    }
    pushActLightPulse(state, {
      x: pos.x,
      y: pos.y - 6,
      radius: 265,
      r: 1.0,
      g: 0.80,
      b: 0.38,
      intensity: 0.76,
      age: 0,
      duration: 1.15,
      flickerFreq: 7.5,
      seed: nextFxRand(state) * 20,
      kind: 'beam',
    });
    return;
  }

  if (['umbrella', 'flag'].includes(id)) {
    // Centrifugal rain-droplet shed spray arcing off oil-paper canopy or wet banner cloth
    const drops = Math.max(6, Math.round(14 * qScale));
    for (let i = 0; i < drops; i++) {
      const frac = i / Math.max(1, drops - 1);
      const a = lerp(-Math.PI * 0.92, -Math.PI * 0.08, frac) + (nextFxRand(state) - 0.5) * 0.24;
      const spd = 65 + nextFxRand(state) * 95;
      pushStageParticle(state, {
        kind: 'droplet',
        x: pos.x + Math.cos(a) * 24,
        y: pos.y - 24 + Math.sin(a) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 22,
        gravity: 340,
        drag: 0.75,
        windGain: 18,
        size: 1.8 + nextFxRand(state) * 1.3,
        endSize: 0.8,
        age: 0,
        maxAge: 0.44 + nextFxRand(state) * 0.28,
        r: 0.84,
        g: 0.94,
        b: 0.98,
        alpha: 0.84,
        rot: a,
        vRot: 0,
      });
    }
    return;
  }

  // Ceremonial paper / timber / sedan / general props: dry courtyard dust + gold-ash motes
  const motes = Math.max(4, Math.round(8 * qScale));
  for (let i = 0; i < motes; i++) {
    const a = nextFxRand(state) * TAU;
    pushStageParticle(state, {
      kind: i % 2 === 0 ? 'ash' : 'dust',
      x: pos.x + (nextFxRand(state) - 0.5) * 28,
      y: pos.y - 10 + (nextFxRand(state) - 0.5) * 16,
      vx: Math.cos(a) * (24 + nextFxRand(state) * 34),
      vy: -18 - nextFxRand(state) * 28,
      gravity: 16,
      drag: 1.8,
      windGain: 32,
      size: 2.6 + nextFxRand(state) * 2.2,
      endSize: 1.2,
      age: 0,
      maxAge: 0.75 + nextFxRand(state) * 0.45,
      r: 0.92,
      g: 0.86,
      b: 0.72,
      alpha: 0.55,
      rot: a,
      vRot: (nextFxRand(state) - 0.5) * 3.8,
    });
  }
}

export function stepStageCompoundFx(
  state: StageCompoundFxState,
  dt: number,
  livingRate: number,
  breeze: BreezeFieldState | undefined,
  fxQuality: 'low' | 'medium' | 'high',
): void {
  const effDt = dt * clamp(livingRate, 0, 1);
  if (effDt <= 0.00001) return;

  const qScale = fxQuality === 'high' ? 1.0 : fxQuality === 'medium' ? 0.7 : 0.4;

  // 1. Trigger staggered compound sub-bursts (e.g. cascading firecracker pops)
  if (state.delayedBursts.length > 0) {
    let w = 0;
    for (let i = 0; i < state.delayedBursts.length; i++) {
      const db = state.delayedBursts[i];
      db.delay -= effDt;
      if (db.delay <= 0) {
        if (db.id === 'crackers') {
          emitCrackerPopBeat(state, db.x, db.y, db.beatIndex, qScale);
        }
      } else {
        state.delayedBursts[w++] = db;
      }
    }
    state.delayedBursts.length = w;
  }

  // 2. Step ballistic sub-particles with gravity, air drag & live Global Breeze Field advection
  if (state.particles.length > 0) {
    let w = 0;
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      p.age += effDt;
      if (p.age >= p.maxAge) continue;

      const b = breeze ? sampleBreezeField(breeze, p.x, p.y, p.rot, false) : NEUTRAL_BREEZE;
      const damp = Math.exp(-p.drag * effDt);
      p.vx = p.vx * damp + (b.x * p.windGain + b.turbulence * p.windGain * 0.35) * effDt;
      p.vy = p.vy * damp + (p.gravity + b.y * p.windGain * 0.4) * effDt;
      p.x += p.vx * effDt;
      p.y += p.vy * effDt;
      p.rot += p.vRot * effDt;
      state.particles[w++] = p;
    }
    state.particles.length = w;
  }

  // 3. Advance transient illumination shockwaves
  if (state.lightPulses.length > 0) {
    let w = 0;
    for (let i = 0; i < state.lightPulses.length; i++) {
      const lp = state.lightPulses[i];
      lp.age += effDt;
      if (lp.age < lp.duration) {
        state.lightPulses[w++] = lp;
      }
    }
    state.lightPulses.length = w;
  }
}

/**
 * Evaluates transient illumination boost [0..1] contributed by active compound Trick light pulses
 * at any world coordinate — closing the loop between firecracker/lantern flares and character shadow sensing!
 */
export function sampleActLightBoost(state: StageCompoundFxState, worldX: number, worldY: number): number {
  if (state.lightPulses.length === 0) return 0;
  let boost = 0;
  for (let i = 0; i < state.lightPulses.length; i++) {
    const lp = state.lightPulses[i];
    const u = clamp(lp.age / Math.max(0.05, lp.duration), 0, 1);
    const env = Math.sin(u * Math.PI) * (1 - u * 0.35);
    if (env <= 0.02) continue;
    const d = Math.hypot(lp.x - worldX, (lp.y - worldY) * 0.45);
    if (d >= lp.radius) continue;
    const falloff = 1 - d / lp.radius;
    boost += falloff * falloff * lp.intensity * env;
  }
  return clamp(boost, 0, 1);
}

/**
 * Renders world-space compound actuation sub-particles (sparks, dust plumes, gunpowder smoke,
 * rain-shed droplets) and dynamic wall-illuminating light pulses + rotating lantern light shafts.
 */
export function drawStageCompoundFx(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const fx = g.compoundFx;
  if (!fx || (fx.particles.length === 0 && fx.lightPulses.length === 0)) return;

  const sm = clamp(g.spiritMix, 0, 1);
  const viewLeft = g.camX - 180;
  const viewRight = g.camX + 1460;

  ctx.save();
  // 1. Dynamic lighting shockwaves & rotating carved-paper lantern light shafts
  for (let i = 0; i < fx.lightPulses.length; i++) {
    const lp = fx.lightPulses[i];
    if (lp.x + lp.radius < viewLeft || lp.x - lp.radius > viewRight) continue;
    const u = clamp(lp.age / Math.max(0.05, lp.duration), 0, 1);
    const env = lp.kind === 'flash' ? Math.pow(1 - u, 1.55) : Math.sin(u * Math.PI);
    const flick =
      lp.flickerFreq > 0 && !g.reducedMotion
        ? 0.86 + 0.14 * perlin1D(lp.age * lp.flickerFreq + lp.seed)
        : 1.0;
    const alpha = clamp(lp.intensity * env * flick * lerp(1.0, 0.35, sm), 0, 0.72);
    if (alpha <= 0.015) continue;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const curR = lp.radius * (lp.kind === 'shock' ? lerp(0.55, 1.12, u) : lerp(0.82, 1.06, env));
    const grad = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, curR);
    grad.addColorStop(0, rgba(lp.r, lp.g, lp.b, alpha * 0.56));
    grad.addColorStop(0.45, rgba(lp.r, lp.g * 0.86, lp.b * 0.7, alpha * 0.24));
    grad.addColorStop(1, rgba(lp.r, lp.g * 0.7, lp.b * 0.5, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, curR, 0, TAU);
    ctx.fill();

    // Carved-paper lantern rotating warm projection shafts sweeping across temple walls
    if (lp.kind === 'beam' && g.fxQuality !== 'low' && !g.reducedMotion) {
      const rays = 4;
      const baseAngle = lp.seed + u * 2.4;
      for (let k = 0; k < rays; k++) {
        const a = baseAngle + (k * TAU) / rays;
        const spread = 0.22;
        const rayLen = curR * 0.92;
        const rg = ctx.createRadialGradient(lp.x, lp.y, 6, lp.x, lp.y, rayLen);
        rg.addColorStop(0, rgba(1.0, 0.88, 0.54, alpha * 0.34));
        rg.addColorStop(0.6, rgba(1.0, 0.78, 0.38, alpha * 0.14));
        rg.addColorStop(1, 'rgba(255, 198, 96, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(lp.x, lp.y);
        ctx.arc(lp.x, lp.y, rayLen, a - spread, a + spread);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 2. Pooled ballistic sub-particles (smoke/dust underneath sparks/droplets)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < fx.particles.length; i++) {
      const p = fx.particles[i];
      const isSoftCloud = p.kind === 'smoke' || p.kind === 'dust';
      if ((pass === 0) !== isSoftCloud) continue;
      if (p.x < viewLeft || p.x > viewRight) continue;

      const u = clamp(p.age / Math.max(0.05, p.maxAge), 0, 1);
      const fadeIn = clamp(u / 0.14, 0, 1);
      const fadeOut = 1 - Math.pow(u, 1.45);
      const a = p.alpha * fadeIn * fadeOut * lerp(1.0, 0.55, sm);
      if (a <= 0.01) continue;

      const r = lerp(p.size, p.endSize, u);
      if (isSoftCloud) {
        const cg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
        cg.addColorStop(0, rgba(p.r, p.g, p.b, a));
        cg.addColorStop(0.55, rgba(p.r, p.g, p.b, a * 0.42));
        cg.addColorStop(1, rgba(p.r, p.g, p.b, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.15, r * 0.78, p.rot * 0.2, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'spark' || p.kind === 'droplet') {
        const spd = Math.hypot(p.vx, p.vy);
        const tailLen = clamp(spd * (p.kind === 'spark' ? 0.048 : 0.032), 2.5, 13.5);
        const nx = spd > 1 ? p.vx / spd : 0;
        const ny = spd > 1 ? p.vy / spd : 1;
        ctx.strokeStyle = rgba(p.r, p.g, p.b, a);
        ctx.lineWidth = Math.max(1.0, r);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - nx * tailLen, p.y - ny * tailLen);
        ctx.stroke();
        if (p.kind === 'spark') {
          ctx.fillStyle = rgba(1.0, 0.96, 0.82, a * 0.9);
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, r * 0.62), 0, TAU);
          ctx.fill();
        }
      } else if (p.kind === 'glint') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.strokeStyle = rgba(p.r, p.g, p.b, a);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(-r * 1.4, 0);
        ctx.lineTo(r * 1.4, 0);
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(0, r * 1.4);
        ctx.stroke();
        ctx.restore();
      } else {
        // 'ash' / ceremonial gold-paper mote
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.r, p.g, p.b, a);
        ctx.fillRect(-r * 0.7, -r * 0.45, r * 1.4, r * 0.9);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

/* ============================================================================
 * Nocturnal Rain-Surface & Water Ripple Choreography
 * (Umbrella canopy splashes, sedan eaves drips, river/puddle elliptical rings)
 * ============================================================================ */

export interface RainImpactRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRx: number;
  aspect: number;
  /** Warm lantern specular tint [0..1] when landing near warm stage lights */
  warmth: number;
  /** 'ground' | 'water' | 'canopy' */
  surface: 'ground' | 'water' | 'canopy';
  seed: number;
}

export interface RainSplashBead {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  warmth: number;
}

export interface RainSurfaceFxState {
  ripples: RainImpactRipple[];
  splashes: RainSplashBead[];
  spawnAccum: number;
  canopyAccum: number;
  rngState: number;
}

const MAX_RAIN_RIPPLES = 36;
const MAX_RAIN_SPLASHES = 54;

export function createRainSurfaceFxState(): RainSurfaceFxState {
  return {
    ripples: [],
    splashes: [],
    spawnAccum: 0,
    canopyAccum: 0,
    rngState: 0x3c6ef372,
  };
}

export function resetRainSurfaceFx(state: RainSurfaceFxState): void {
  state.ripples.length = 0;
  state.splashes.length = 0;
  state.spawnAccum = 0;
  state.canopyAccum = 0;
}

function isOutdoorRainActive(g: YexunEngine): boolean {
  if (g.visualStage() === 3) return false; // Indoors inside ancestral hall
  if (g.chapter === 8 && g.seg6 === 6 && Boolean(g.flags.update1) && !g.spirit) return false; // Clear Dawn finale
  return (
    g.phase === 'tutorial' ||
    g.phase === 'explore' ||
    g.phase === 'playing' ||
    g.phase === 'ending'
  );
}

interface RainCatchSurface {
  kind: 'umbrella' | 'palanquin' | 'vat' | 'boat';
  x: number;
  y: number;
  halfW: number;
  archH: number;
}

function collectRainCatchSurfaces(g: YexunEngine): RainCatchSurface[] {
  const out: RainCatchSurface[] = [];
  if (g.nodes.umbrella) {
    const p = g.npos('umbrella');
    out.push({ kind: 'umbrella', x: p.x, y: p.y - 34, halfW: 52, archH: 18 });
  }
  if (g.nodes.palanquin) {
    const p = g.npos('palanquin');
    out.push({ kind: 'palanquin', x: p.x, y: p.y - 72, halfW: 64, archH: 10 });
  }
  if (g.nodes.vat) {
    const p = g.npos('vat');
    out.push({ kind: 'vat', x: p.x, y: p.y - 44, halfW: 24, archH: 0 });
  }
  if (g.nodes.boat) {
    const p = g.npos('boat');
    out.push({ kind: 'boat', x: p.x, y: p.y - 26, halfW: 56, archH: 12 });
  }
  return out;
}

function pushRainRipple(state: RainSurfaceFxState, r: RainImpactRipple): void {
  if (state.ripples.length >= MAX_RAIN_RIPPLES) {
    state.ripples.shift();
  }
  state.ripples.push(r);
}

function pushRainSplash(state: RainSurfaceFxState, s: RainSplashBead): void {
  if (state.splashes.length >= MAX_RAIN_SPLASHES) {
    state.splashes.shift();
  }
  state.splashes.push(s);
}

function spawnImpactCrown(
  state: RainSurfaceFxState,
  x: number,
  y: number,
  warmth: number,
  count: number,
  speedScale = 1.0,
): void {
  for (let i = 0; i < count; i++) {
    const spread = count === 1 ? (nextFxRand(state) - 0.5) * 20 : ((i / (count - 1)) - 0.5) * 44;
    pushRainSplash(state, {
      x: x + (nextFxRand(state) - 0.5) * 2.5,
      y,
      vx: (spread + (nextFxRand(state) - 0.5) * 14) * speedScale,
      vy: (-26 - nextFxRand(state) * 26) * speedScale,
      age: 0,
      maxAge: 0.22 + nextFxRand(state) * 0.14,
      size: 1.05 + nextFxRand(state) * 0.75,
      warmth,
    });
  }
}

/**
 * Injects an immediate burst of elliptical wet-surface ripples and splash beads
 * when a rainy-scene prop actuates (e.g., umbrella snapping open, drum震动, vat/boat splash).
 */
export function injectRainSurfaceRippleBurst(
  state: RainSurfaceFxState,
  x: number,
  y: number,
  count: number,
  warmth: number,
  surface: 'ground' | 'water' | 'canopy' = 'ground',
  opts?: { spanX?: number; spanY?: number; aspect?: number; maxRxBase?: number; splashScale?: number },
): void {
  const spanX = opts?.spanX ?? 62;
  const spanY = opts?.spanY ?? 14;
  const aspect = opts?.aspect ?? 0.27;
  const rxBase = opts?.maxRxBase ?? (surface === 'water' ? 28 : 18);
  const rxVar = opts?.maxRxBase !== undefined ? opts.maxRxBase * 0.55 : surface === 'water' ? 18 : 14;
  const splashScale = opts?.splashScale ?? 1.15;
  for (let i = 0; i < count; i++) {
    const ox = (nextFxRand(state) - 0.5) * spanX;
    const oy = (nextFxRand(state) - 0.5) * spanY;
    pushRainRipple(state, {
      x: x + ox,
      y: y + oy,
      age: 0,
      maxAge: 0.68 + nextFxRand(state) * 0.42,
      maxRx: rxBase + nextFxRand(state) * rxVar,
      aspect,
      warmth,
      surface,
      seed: nextFxRand(state) * TAU,
    });
    spawnImpactCrown(state, x + ox, y + oy, warmth, splashScale < 0.75 ? 1 : 2, splashScale);
  }
}

export function stepRainSurfaceFx(
  state: RainSurfaceFxState,
  g: YexunEngine,
  dt: number,
  livingRate: number,
): void {
  if (g.reducedMotion || !isOutdoorRainActive(g)) {
    if (g.reducedMotion) resetRainSurfaceFx(state);
    return;
  }

  const effDt = dt * clamp(livingRate, 0, 1);
  if (effDt <= 0.00001) return;

  const isLow = g.fxQuality === 'low';
  const isHigh = g.fxQuality === 'high';
  const isRiver = g.visualStage() === 4 || (g.visualStage() === 6 && g.camX > 1350);

  // 1. Spawn restrained, organic ground flagstone & river surface raindrop ripples + micro-crowns
  const groundRate = isLow ? 3.2 : isHigh ? 10.5 : 6.8;
  state.spawnAccum += effDt * groundRate;
  while (state.spawnAccum >= 1.0) {
    state.spawnAccum -= 1.0;
    const rx = g.camX + 45 + nextFxRand(state) * 1190;
    const ry = isRiver
      ? 486 + nextFxRand(state) * 102
      : 506 + nextFxRand(state) * 68;
    const warmth = clamp(1.0 - g.sampleShadowFactor(rx, ry) * 1.18, 0, 1);
    pushRainRipple(state, {
      x: rx,
      y: ry,
      age: 0,
      maxAge: (isRiver ? 0.92 : 0.72) + nextFxRand(state) * 0.36,
      maxRx: (isRiver ? 24 : 15) + nextFxRand(state) * (isRiver ? 16 : 11),
      aspect: isRiver ? 0.24 : 0.28,
      warmth,
      surface: isRiver ? 'water' : 'ground',
      seed: nextFxRand(state) * TAU,
    });
    if (!isLow && nextFxRand(state) < (isHigh ? 0.78 : 0.55)) {
      spawnImpactCrown(state, rx, ry, warmth, isHigh ? 2 : 1, 0.82);
    }
  }

  // 2. Spawn tactile rain impacts on umbrella canopy, palanquin carved roof, boat & water vat
  const surfaces = collectRainCatchSurfaces(g);
  if (surfaces.length > 0 && !isLow) {
    const canopyRate = (isHigh ? 7.5 : 4.5) * Math.min(2.2, surfaces.length * 0.75);
    state.canopyAccum += effDt * canopyRate;
    while (state.canopyAccum >= 1.0) {
      state.canopyAccum -= 1.0;
      const surf = surfaces[Math.floor(nextFxRand(state) * surfaces.length)];
      if (!surf) break;
      const normU = (nextFxRand(state) - 0.5) * 2; // [-1..1] across surface span
      const hitX = surf.x + normU * surf.halfW;
      // Follow curved dome for umbrella/boat, flat ridge for palanquin/vat
      const curveDrop = surf.archH * normU * normU;
      const hitY = surf.y + curveDrop;
      const warmth = clamp(1.0 - g.sampleShadowFactor(hitX, hitY) * 1.15, 0, 1);

      if (surf.kind === 'vat') {
        pushRainRipple(state, {
          x: hitX,
          y: hitY,
          age: 0,
          maxAge: 0.62 + nextFxRand(state) * 0.28,
          maxRx: 9 + nextFxRand(state) * 6,
          aspect: 0.14,
          warmth,
          surface: 'water',
          seed: nextFxRand(state) * TAU,
        });
        spawnImpactCrown(state, hitX, hitY, warmth, 1, 0.52);
      } else {
        pushRainRipple(state, {
          x: hitX,
          y: hitY,
          age: 0,
          maxAge: 0.32 + nextFxRand(state) * 0.16,
          maxRx: 7.5 + nextFxRand(state) * 4.5,
          aspect: 0.34,
          warmth,
          surface: 'canopy',
          seed: nextFxRand(state) * TAU,
        });
        spawnImpactCrown(state, hitX, hitY, warmth, surf.kind === 'umbrella' ? 3 : 2, 0.92);
      }

      // Occasional beaded drip rolling cleanly off umbrella / palanquin eaves rim
      if ((surf.kind === 'umbrella' || surf.kind === 'palanquin') && nextFxRand(state) < 0.34) {
        const edgeSign = nextFxRand(state) < 0.5 ? -1 : 1;
        pushRainSplash(state, {
          x: surf.x + edgeSign * (surf.halfW * 0.92),
          y: surf.y + surf.archH + 2,
          vx: edgeSign * (6 + nextFxRand(state) * 8),
          vy: 12 + nextFxRand(state) * 14,
          age: 0,
          maxAge: 0.42 + nextFxRand(state) * 0.18,
          size: 1.45,
          warmth,
        });
      }
    }
  }

  // 3. Advance active ripples & crown droplets
  if (state.ripples.length > 0) {
    let w = 0;
    for (let i = 0; i < state.ripples.length; i++) {
      const r = state.ripples[i];
      r.age += effDt;
      if (r.age < r.maxAge) state.ripples[w++] = r;
    }
    state.ripples.length = w;
  }
  if (state.splashes.length > 0) {
    let w = 0;
    for (let i = 0; i < state.splashes.length; i++) {
      const s = state.splashes[i];
      s.age += effDt;
      if (s.age >= s.maxAge) continue;
      s.vy += 265 * effDt;
      s.x += s.vx * effDt;
      s.y += s.vy * effDt;
      state.splashes[w++] = s;
    }
    state.splashes.length = w;
  }
}

/**
 * Renders tactile rain-surface splash crowns, canopy beads, and perspective-foreshortened
 * double-ring elliptical puddle & river ripples with subtle warm lantern specular glints.
 */
export function drawRainSurfaceInteractions(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const rf = g.rainFx;
  if (!rf || g.reducedMotion || !isOutdoorRainActive(g)) return;
  if (rf.ripples.length === 0 && rf.splashes.length === 0) return;

  const sm = clamp(g.spiritMix, 0, 1);
  const viewLeft = g.camX - 80;
  const viewRight = g.camX + 1360;

  ctx.save();
  // 1. Perspective-foreshortened elliptical rain ripples (ground flagstones, river, canopy micro-rings)
  for (let i = 0; i < rf.ripples.length; i++) {
    const r = rf.ripples[i];
    if (r.x < viewLeft || r.x > viewRight) continue;
    const u = clamp(r.age / Math.max(0.05, r.maxAge), 0, 1);
    const ease = 1 - Math.pow(1 - u, 2.0);
    const fade = (1 - u) * (1 - u * 0.25) * lerp(1.0, 0.48, sm);
    if (fade <= 0.015) continue;

    const rx = lerp(2.2, r.maxRx, ease);
    const ry = rx * r.aspect;
    const warm = r.warmth * (1 - sm);
    const cr = lerp(lerp(0.74, 0.98, warm * 0.65), 0.56, sm);
    const cg = lerp(lerp(0.85, 0.86, warm * 0.45), 0.90, sm);
    const cb = lerp(lerp(0.94, 0.66, warm * 0.72), 0.92, sm);

    // Primary perspective elliptical ring
    ctx.strokeStyle = rgba(cr, cg, cb, (r.surface === 'canopy' ? 0.34 : 0.24) * fade);
    ctx.lineWidth = lerp(1.35, 0.65, u);
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, rx, ry, 0, 0, TAU);
    ctx.stroke();

    // Secondary inner trailing crest on water & ground puddles (restrained Xuan-ink realism)
    if (r.surface !== 'canopy' && u > 0.16 && g.fxQuality !== 'low') {
      const rx2 = rx * 0.58;
      const ry2 = ry * 0.58;
      ctx.strokeStyle = rgba(cr, cg, cb, 0.15 * fade);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rx2, ry2, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
  }

  // 2. Crisp miniature rain splash crowns & umbrella/eave beaded drips
  for (let i = 0; i < rf.splashes.length; i++) {
    const s = rf.splashes[i];
    if (s.x < viewLeft || s.x > viewRight) continue;
    const u = clamp(s.age / Math.max(0.05, s.maxAge), 0, 1);
    const a = Math.sin(u * Math.PI) * 0.62 * lerp(1.0, 0.42, sm);
    if (a <= 0.015) continue;

    const warm = s.warmth * (1 - sm);
    const cr = lerp(lerp(0.82, 1.0, warm * 0.5), 0.64, sm);
    const cg = lerp(lerp(0.91, 0.88, warm * 0.35), 0.95, sm);
    const cb = lerp(lerp(0.98, 0.72, warm * 0.55), 0.96, sm);

    ctx.fillStyle = rgba(cr, cg, cb, a);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.size * 0.85, s.size * 1.15, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}


