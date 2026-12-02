import type { SceneGradeSpec, SpriteMetrics } from './assets';
import {
  computeWalkFrameIndex,
  computeWalkSheetMix,
  drawArticulatedCharacter,
  drawFluidSpiritCharacter,
  drawFootstepRipples,
  evaluateCharCogCompensation,
  evaluateCharGaitRig,
  getCharRigProfile,
  getCharWalkSheet,
  getStartNeutralWalkPhase,
  getStopSettleWalkPhase,
  sampleCharIdlePerlinOffset,
  solveFootPelvisIK,
  type NpcAnimState,
  type WalkSheetConfig,
} from './charAnim';
import { FOLKLORE_GLOSSARY, OPENING_PANELS } from './codex';
import {
  ALL_CHAR_ART,
  CARD_TEXTS,
  CH5_SEG_DUR,
  CH5_YIELD_POS,
  CH6_STATIONS,
  DRAW_OFF,
  HORSE_EPI_RECT,
  SEDAN_NEW_POS,
  SEDAN_NEW_SPEC,
  VIEW_H,
  VIEW_W,
  getObjArtForChapter,
} from './data';
import type { DepthLayer, PropMaskRelation, YexunEngine } from './engine';
import { drawDominoContraptions } from './dominoStage';
import {
  ACHENG_NODES_6,
  ACHENG_NODES_7_FB,
  AZAO_NODES_6,
  AZAO_NODES_7_FB,
  INTERLUDES,
} from './expandedStory';
import {
  drawCachedRadialGlow,
  drawGhostTrickReactionBurst,
  drawGhostTrickSpiritWeb,
  drawLivingBreezeFoliage,
  drawLivingStageFlamesAndSmoke,
  drawLivingWaterGlints,
  drawPerlinWallLightProjection,
  drawRainSurfaceInteractions,
  drawStageCompoundFx,
  drawTrickCalloutStamps,
  evaluatePropKineticTransform,
  getPropMaterialRingPalette,
  perlin1D,
  sampleBreezeField,
  sampleDominantLightShadow,
  sampleFlamePerlinFlicker,
  type FlameFlickerKind,
} from './livingStage';
import {
  drawMidAirLivingCatchCue,
  getMidAirVesselForChapter,
} from './midAirVessels';
import {
  drawCarriedMobileVessel,
  drawMobileAlignmentPulses,
  getMobileVesselForChapter,
} from './mobileVessels';
import { evalTheaterEnvelope, getChapterActingPools } from './stageTheater';
import { CharArtSpec, ObjArtSpec, Rect, Vec2, clamp, lerp, stringHash } from './types';

const FONT_FAMILY = '"LXGWWenKai", "Kaiti SC", "STKaiti", "Noto Serif SC", serif';
const SORTED_FOLKLORE_TERMS = [...FOLKLORE_GLOSSARY]
  .map((item) => item.term)
  .sort((a, b) => b.length - a.length);
const TAU = Math.PI * 2;
const SPIRIT_RGB: [number, number, number] = [0.56, 0.78, 0.90];

// Objects mounted on eaves, walls, bridges, or hanging overhead (no floor shadow/reflection)
const ELEVATED_OBJECTS = new Set([
  'lantern',
  'lampstand',
  'beam',
  'teasign',
  'bridgebell',
  'bridgerope',
  'doorring',
  'templebell',
]);

// Objects resting on altars, shrines, or tables (crisp base shadow, no wet-flagstone reflection)
const TABLE_ONLY_OBJECTS = new Set([
  'sticks',
  'candle',
  'censer',
  'oldcenser',
  'shrine',
  'riverlamp',
  'everlamp',
  'oilpot',
  'cake',
  'sign',
]);

// Objects floating directly on river water
const WATER_OBJECTS = new Set(['boat']);

// Self-illuminated or flame/ember-bearing objects that stay subtly warmer in dark scenes
const EMISSIVE_OBJECTS = new Set([
  'lantern',
  'lampstand',
  'candle',
  'everlamp',
  'riverlamp',
  'incense',
  'censer',
  'hallcenser',
  'oldcenser',
  'shrine',
  'porridge',
]);

// Heavy stone, bronze, furniture, mounted, or frame-anchored props whose rigid body must stay
// rock-solid on possession (visual/aura/smoke/localized-part reactions carry tactile feedback)
const STATIONARY_BODY_PROPS = new Set([
  'incense',
  'censer',
  'hallcenser',
  'oldcenser',
  'shrine',
  'candle',
  'everlamp',
  'porridge',
  'vat',
  'teatable',
  'chest',
  'roster',
  'bell',
  'gong',
  'deepgong',
  'drum',
  'gengbang',
  'doorring',
  'bridgerope',
  'flag',
  'beam',
  'sign',
  'bamboo',
  'sedanrem',
  'papercargo',
  'sedanrope',
  'palanquin',
  'minisedan',
  'paperfig',
  'horse',
]);

// Localized multi-part props whose wet-stone reflections stay synchronized with live flames, smoke, silk & curtains (Item 6)
const SYNCED_REFLECTION_PROPS = new Set([
  'incense',
  'censer',
  'candle',
  'everlamp',
  'flag',
  'bridgerope',
  'horse',
  'minisedan',
  'palanquin',
]);

// Paper figure head neck alignment verified against original 1024x1536 & 1287x1222 textures
const PAPER_S_ORIG = 190.0 / (1536.0 * 0.986);
const PAPER_NECK_X = -7.0 * PAPER_S_ORIG;
const PAPER_NECK_Y = -442.0 * PAPER_S_ORIG;
const PAPER_HEAD_W = 1287.0 * 0.305 * PAPER_S_ORIG;
const PAPER_HEAD_H = 1222.0 * 0.305 * PAPER_S_ORIG;
const PAPER_HEAD_CX = -1.5 * 0.305 * PAPER_S_ORIG;
const PAPER_HEAD_CY = -569.0 * 0.305 * PAPER_S_ORIG;

function rgba(r: number, g: number, b: number, a = 1): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${clamp(a, 0, 1)})`;
}

function posMod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

function textAt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  value: string,
  size = 18,
  color = '#ffffff',
): void {
  ctx.font = `${size}px ${FONT_FAMILY}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(value, x, y);
}

// ================= Offscreen High-Frequency Gradient & Glow Caches (60fps Hygiene) =================
const GLOW_SPRITE_SIZE = 128;
const MAX_GLOW_CACHE = 48;
const glowSpriteCache = new Map<string, HTMLCanvasElement>();

function makeOffscreenCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getGlowSprite(r: number, g: number, b: number): HTMLCanvasElement | null {
  const rq = Math.round(clamp(r, 0, 1) * 16);
  const gq = Math.round(clamp(g, 0, 1) * 16);
  const bq = Math.round(clamp(b, 0, 1) * 16);
  const key = `${rq},${gq},${bq}`;
  const existing = glowSpriteCache.get(key);
  if (existing) return existing;

  const c = makeOffscreenCanvas(GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);
  if (!c) return null;
  const gctx = c.getContext('2d');
  if (!gctx) return null;

  const half = GLOW_SPRITE_SIZE * 0.5;
  const rn = rq / 16;
  const gn = gq / 16;
  const bn = bq / 16;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, rgba(rn, gn, bn, 1.0));
  grad.addColorStop(0.32, rgba(rn, gn, bn, 0.58));
  grad.addColorStop(0.68, rgba(rn, gn, bn, 0.18));
  grad.addColorStop(1, rgba(rn, gn, bn, 0));
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);

  if (glowSpriteCache.size >= MAX_GLOW_CACHE) {
    const oldest = glowSpriteCache.keys().next().value;
    if (oldest !== undefined) glowSpriteCache.delete(oldest);
  }
  glowSpriteCache.set(key, c);
  return c;
}

let cachedTopScrim: HTMLCanvasElement | null = null;
function getTopScrimCanvas(): HTMLCanvasElement | null {
  if (cachedTopScrim) return cachedTopScrim;
  const c = makeOffscreenCanvas(VIEW_W, 158);
  if (!c) return null;
  const sctx = c.getContext('2d');
  if (!sctx) return null;
  const grad = sctx.createLinearGradient(0, 0, 0, 158);
  grad.addColorStop(0, 'rgba(4, 9, 17, 0.84)');
  grad.addColorStop(0.6, 'rgba(4, 9, 17, 0.46)');
  grad.addColorStop(1, 'rgba(4, 9, 17, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, VIEW_W, 158);
  cachedTopScrim = c;
  return c;
}

type VignetteKind = 'dawn' | 'living' | 'spirit' | 'threat' | 'ember';
const vignetteCache: Partial<Record<VignetteKind, HTMLCanvasElement>> = {};
function getVignetteCanvas(kind: VignetteKind): HTMLCanvasElement | null {
  const existing = vignetteCache[kind];
  if (existing) return existing;
  // Half-resolution smooth radial mask upscales cleanly via bilinear filtering at 1/4 fill cost
  const vw = 640;
  const vh = 360;
  const c = makeOffscreenCanvas(vw, vh);
  if (!c) return null;
  const vctx = c.getContext('2d');
  if (!vctx) return null;

  let grad: CanvasGradient;
  if (kind === 'dawn') {
    grad = vctx.createRadialGradient(vw * 0.5, vh * 0.46, vw * 0.3, vw * 0.5, vh * 0.48, vw * 0.68);
    grad.addColorStop(0, 'rgba(240, 224, 198, 0)');
    grad.addColorStop(0.75, 'rgba(34, 28, 24, 0.03)');
    grad.addColorStop(1, 'rgba(28, 24, 26, 0.16)');
  } else if (kind === 'living') {
    grad = vctx.createRadialGradient(vw * 0.5, vh * 0.46, vw * 0.3, vw * 0.5, vh * 0.48, vw * 0.68);
    grad.addColorStop(0, 'rgba(6, 11, 18, 0)');
    grad.addColorStop(0.7, 'rgba(6, 11, 18, 0.05)');
    grad.addColorStop(1, 'rgba(6, 11, 18, 0.26)');
  } else if (kind === 'spirit') {
    grad = vctx.createRadialGradient(vw * 0.5, vh * 0.46, vw * 0.26, vw * 0.5, vh * 0.48, vw * 0.68);
    grad.addColorStop(0, 'rgba(3, 18, 26, 0)');
    grad.addColorStop(0.7, 'rgba(3, 18, 26, 0.09)');
    grad.addColorStop(1, 'rgba(3, 18, 26, 0.35)');
  } else if (kind === 'threat') {
    grad = vctx.createRadialGradient(vw * 0.5, vh * 0.48, vw * 0.34, vw * 0.5, vh * 0.5, vw * 0.68);
    grad.addColorStop(0, 'rgba(68, 12, 16, 0)');
    grad.addColorStop(0.76, 'rgba(68, 12, 16, 0.32)');
    grad.addColorStop(1, 'rgba(88, 16, 20, 1.0)');
  } else {
    grad = vctx.createRadialGradient(vw * 0.5, vh * 0.5, vw * 0.37, vw * 0.5, vh * 0.5, vw * 0.69);
    grad.addColorStop(0, 'rgba(130, 32, 18, 0)');
    grad.addColorStop(0.78, 'rgba(148, 38, 20, 0.28)');
    grad.addColorStop(1, 'rgba(176, 46, 22, 1.0)');
  }
  vctx.fillStyle = grad;
  vctx.fillRect(0, 0, vw, vh);
  vignetteCache[kind] = c;
  return c;
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
): void {
  if (radius <= 0.5 || alpha <= 0.002) return;
  const peak = clamp(alpha * 1.45, 0, 0.92);
  const sprite = getGlowSprite(r, g, b);
  if (sprite) {
    const prevA = ctx.globalAlpha;
    ctx.globalAlpha = prevA * peak;
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = prevA;
    return;
  }
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, rgba(r, g, b, peak));
  grad.addColorStop(0.32, rgba(r, g, b, peak * 0.58));
  grad.addColorStop(0.68, rgba(r, g, b, peak * 0.18));
  grad.addColorStop(1, rgba(r, g, b, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function drawStrokeRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  lineWidth = 1.5,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(x, y, w, h);
}

function drawArcStroke(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  color: string,
  lineWidth = 2.0,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y, radius, startAngle, endAngle);
  ctx.stroke();
}

function drawCircleFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 2.0,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function wrapLine(value: string, count: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < value.length; i += count) {
    result.push(value.slice(i, i + count));
  }
  return result;
}

function drawCenteredImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  cx: number,
  cy: number,
  drawW: number,
  drawH: number,
  rotation = 0,
  alpha = 1,
  flipY = false,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (rotation !== 0) ctx.rotate(rotation);
  if (flipY) ctx.scale(1, -1);
  if (alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();
}

function resolvePortraitFile(speaker: string): string | null {
  if (!speaker) return null;
  if (speaker.includes('阿澄')) return ALL_CHAR_ART.acheng?.[0] ?? null;
  if (speaker.includes('阿弟')) return ALL_CHAR_ART.adi?.[0] ?? null;
  if (speaker.includes('小英')) return ALL_CHAR_ART.xiaoying?.[0] ?? null;
  if (speaker.includes('庙祝')) return ALL_CHAR_ART.miaozhu?.[0] ?? null;
  if (speaker.includes('阿勇')) return ALL_CHAR_ART.ayong?.[0] ?? null;
  if (speaker.includes('莲婶')) return ALL_CHAR_ART.lianshen?.[0] ?? null;
  if (speaker.includes('细叔')) return ALL_CHAR_ART.xishu?.[0] ?? null;
  if (speaker.includes('六叔')) return ALL_CHAR_ART.liushu?.[0] ?? null;
  if (speaker.includes('管事') || speaker.includes('管册')) return ALL_CHAR_ART.keeper?.[0] ?? null;
  if (speaker.includes('水生')) return ALL_CHAR_ART.shuisheng?.[0] ?? null;
  if (speaker.includes('灯匠')) return ALL_CHAR_ART.dengjiang?.[0] ?? null;
  if (speaker.includes('摆渡')) return ALL_CHAR_ART.ferryman?.[0] ?? null;
  if (speaker.includes('老伯')) return ALL_CHAR_ART.laobo?.[0] ?? null;
  if (speaker.includes('纸灶') || speaker.includes('陈阿灶') || speaker.includes('轿中')) {
    return 'char6_zhizao.webp';
  }
  if (speaker.includes('队员')) return ALL_CHAR_ART.member_a?.[0] ?? null;
  return null;
}

function drawWetLanternReflections(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.fxQuality === 'low') return;
  const sources: Array<{
    x: number;
    warm: boolean;
    strength: number;
    seed: number;
    kind: FlameFlickerKind;
    fragility: number;
  }> = [];
  const pushNode = (
    id: string,
    warm = true,
    strength = 1.0,
    seed = 0.0,
    kind: FlameFlickerKind = 'lantern',
    fragility = 0,
  ) => {
    if (!g.nodes[id]) return;
    sources.push({ x: g.npos(id).x, warm, strength, seed, kind, fragility });
  };
  const st = g.visualStage();
  if (st === 1) {
    pushNode('lantern', true, 1.05, 1.1, 'lantern');
    pushNode('candle', true, 0.78, 2.3, 'candle');
    sources.push({ x: 152, warm: true, strength: 0.72, seed: 3.1, kind: 'lantern', fragility: 0 });
  } else if (st === 2) {
    pushNode('lampstand', true, 1.05, 1.4, 'lantern');
    pushNode('censer', true, 0.68, 2.6, 'ember');
    pushNode('palanquin', true, 0.74, 3.7, 'lantern');
    sources.push({ x: 540, warm: true, strength: 0.65, seed: 4.1, kind: 'lantern', fragility: 0 });
    sources.push({ x: 860, warm: true, strength: 0.65, seed: 5.3, kind: 'lantern', fragility: 0 });
    sources.push({ x: 1820, warm: true, strength: 0.6, seed: 6.7, kind: 'lantern', fragility: 0 });
  } else if (st === 3) {
    pushNode('hallcenser', true, 0.56, 1.5, 'ember');
    sources.push({ x: 1138, warm: true, strength: 0.72, seed: 4.6, kind: 'lantern', fragility: 0 });
  } else if (st === 4) {
    pushNode('lampstand', true, 1.2, 1.3, 'lantern');
    pushNode('riverlamp', true, 1.32, 2.6, 'lantern');
    pushNode('shrine', true, 0.8, 3.5, 'ember');
  } else if (st === 5) {
    const frac =
      g.chapter === 5 ? clamp(g.remaining / CH5_SEG_DUR[g.seg5 - 1], 0.22, 1) : 0.92;
    const fragility = g.chapter === 5 ? clamp((0.65 - frac) / 0.43, 0, 1) : 0.12;
    pushNode('everlamp', true, 0.55 + 0.55 * frac, 1.4, 'everlamp', fragility);
    pushNode('candle', true, 0.8, 2.7, 'candle');
    pushNode('porridge', true, g.chapter === 6 || g.seg5 === 3 ? 0.95 : 0.65, 3.8, 'ember');
  } else if (st === 6) {
    pushNode('everlamp', true, 0.95, 1.3, 'everlamp');
    pushNode('lampstand', true, 1.08, 2.4, 'lantern');
    pushNode('palanquin', true, 0.88, 3.2, 'lantern');
    sources.push({ x: 1580, warm: true, strength: 0.72, seed: 4.9, kind: 'lantern', fragility: 0 });
    sources.push({ x: 1745, warm: true, strength: 0.68, seed: 6.0, kind: 'lantern', fragility: 0 });
    if (g.chapter === 8 && g.ch8AlleyLanternsT > 0.02) {
      const la = clamp(g.ch8AlleyLanternsT, 0, 1);
      sources.push({ x: 2740, warm: true, strength: 0.92 * la, seed: 7.2, kind: 'lantern', fragility: 0 });
      sources.push({ x: 2940, warm: true, strength: 0.88 * la, seed: 8.4, kind: 'lantern', fragility: 0 });
    }
  }

  const sm = clamp(g.spiritMix, 0, 1);
  const dawn = isDawnScene(g);
  const boost = g.fxQuality === 'high' ? 1.26 : 0.9;
  const rows = st === 4 || st === 6 ? 8 : 6;
  const dawnScale = dawn ? 0.58 : 1.0;
  const baseAlpha = lerp(0.16, 0.085, sm) * boost * dawnScale;
  const tClock = g.livingClock;

  ctx.save();
  for (let si = 0; si < sources.length; si++) {
    const src = sources[si];
    if (src.x < g.camX - 200 || src.x > g.camX + VIEW_W + 200) continue;

    // Multi-octave Perlin breathing pulse synced with the Global Breeze Field & light source above
    const bRef = g.sampleBreeze(src.x, 380, src.seed);
    const pf = sampleFlamePerlinFlicker(
      src.seed + g.chapter * 1.37,
      tClock,
      src.kind,
      bRef.x,
      bRef.gust * 0.25,
      g.reducedMotion,
      src.fragility,
    );
    const breathe = lerp(pf.intensity, 1.0, sm * 0.65);
    const jitterX = pf.jitterX * 0.65 * (1 - sm * 0.7);
    const warmShift = (pf.warmthShift - 0.5) * 2 * (1 - sm);

    // Color shifts smoothly between Perlin-breathing rain-amber/cinnabar in Living Realm and cool silver-celadon in Spirit Realm
    const rCol = lerp(clamp(1.0 + warmShift * 0.04, 0.9, 1.0), 0.44, sm);
    const gCol = lerp(clamp(0.76 + warmShift * 0.09, 0.58, 0.88), 0.9, sm);
    const bCol = lerp(clamp(0.38 + warmShift * 0.1, 0.24, 0.54), 0.88, sm);

    const floorBaseY = g.chapter === 3 ? 554 : 510;
    const floorSpanY = g.chapter === 3 ? 42 : 50;
    const puddleY = floorBaseY + floorSpanY * 0.4;
    const puddleR = 68 * src.strength * breathe;
    const puddleX = src.x + jitterX;
    const puddleGrad = ctx.createRadialGradient(puddleX, puddleY, 4, puddleX, puddleY, puddleR);
    puddleGrad.addColorStop(0, rgba(rCol, gCol, bCol, baseAlpha * 0.48 * src.strength * breathe));
    puddleGrad.addColorStop(1, rgba(rCol, gCol, bCol, 0));
    ctx.fillStyle = puddleGrad;
    ctx.beginPath();
    ctx.ellipse(puddleX, puddleY + 2, puddleR, puddleR * 0.24, 0, 0, TAU);
    ctx.fill();

    for (let r = 0; r < rows; r++) {
      const frac = r / Math.max(1, rows - 1);
      const ry = floorBaseY + frac * floorSpanY;
      // Use rainPhase so water ripples visibly slow & freeze into glass in Spirit Realm
      const wave = g.reducedMotion
        ? 0
        : Math.sin(g.rainPhase * 2.4 + r * 1.45 + src.seed) * (5.5 + frac * 8.5) +
          Math.cos(g.rainPhase * 4.1 - r * 0.9 + si) * (1.8 + frac * 2.4) +
          jitterX * (1.0 - frac * 0.35);
      const rw = (36 + (1 - frac) * 52) * src.strength * breathe;
      const rh = 2.2 + frac * 1.7;
      const a = baseAlpha * src.strength * breathe * (1.0 - frac * 0.56);
      ctx.fillStyle = rgba(rCol, gCol, bCol, a);
      ctx.beginPath();
      ctx.ellipse(src.x + wave, ry, rw * 0.5, rh * 0.5, 0, 0, TAU);
      ctx.fill();

      // High-quality crisp liquid specular core sliver on foreground ripples
      if (g.fxQuality === 'high' && r % 2 === 0 && a > 0.03) {
        ctx.fillStyle = rgba(lerp(1.0, 0.78, sm), lerp(0.92, 0.98, sm), lerp(0.72, 0.96, sm), a * 0.52);
        ctx.beginPath();
        ctx.ellipse(src.x + wave * 1.15, ry, rw * 0.22, rh * 0.28, 0, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/**
 * Signature chapter set-pieces & environmental storytelling in world-space:
 * - Ch1: Firecracker climax fluttering red/gold confetti, brief warm wall flash & pale gunpowder haze
 * - Ch4: Shimmering moonlit river glints beneath Xixi Bridge synced to livingClock (freezes in Spirit Realm)
 * - Ch5: Everlamp rekindling expanding golden warmth wave across the temple courtyard
 * - Ch6: West Alley iron door-ring falling rust flakes & stone dust, plus Dawn Finale slanted sunbeams
 */
function drawChapterClimaxAndAtmosphereFx(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const dawn = isDawnScene(g);
  const sm = clamp(g.spiritMix, 0, 1);

  // 1. Stage 4 (Ch4 & Ch5 63Y Flashback) Moonlit River Glints (freezes cleanly in Spirit Realm via livingClock)
  if (g.visualStage() === 4 && !dawn && g.fxQuality !== 'low') {
    const count = g.fxQuality === 'high' ? 28 : 16;
    const breezeX = g.reducedMotion ? 0 : g.sampleBreeze(g.camX + 640, 540).x;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const seed = i * 79.37 + 11.3;
      const baseX = 960 + posMod(seed * 23.7, 1540);
      const drift = g.reducedMotion ? 0 : Math.sin(g.livingClock * 1.15 + seed) * 14 + breezeX * 9;
      const gx = baseX + drift;
      if (gx < g.camX - 60 || gx > g.camX + VIEW_W + 60) continue;
      const gy = 508 + posMod(seed * 5.3, 66);
      const shimmer = g.reducedMotion
        ? 0.55
        : Math.pow(0.5 + 0.5 * Math.sin(g.livingClock * (1.8 + posMod(seed, 1.4)) + seed * 1.9), 2);
      const a = (0.06 + shimmer * 0.17) * lerp(1.0, 0.45, sm);
      if (a < 0.02) continue;
      const rw = 16 + posMod(seed * 3.1, 30) * (0.65 + shimmer * 0.55);
      const rh = 1.6 + posMod(seed, 1.4);
      const rCol = lerp(0.76, 0.56, sm);
      const gCol = lerp(0.86, 0.94, sm);
      const bCol = lerp(0.95, 0.92, sm);
      ctx.fillStyle = rgba(rCol, gCol, bCol, a);
      ctx.beginPath();
      ctx.ellipse(gx, gy, rw * 0.5, rh * 0.5, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Ch1 Firecracker Climax: brief warm wall flash, fluttering red paper confetti & gunpowder haze
  if (g.chapter === 1 && g.ch1ConfettiBurstT >= 0.0 && g.ch1ConfettiBurstT < 1.0) {
    const t = clamp(g.ch1ConfettiBurstT, 0, 1);
    const ox = g.ch1ConfettiPos.x;
    const oy = g.ch1ConfettiPos.y;
    ctx.save();

    // Brief warm amber-vermilion courtyard flash (first 16% of burst)
    if (t < 0.16) {
      const fEnv = Math.sin((t / 0.16) * Math.PI);
      const flashR = lerp(120, 390, t / 0.16);
      const fg = ctx.createRadialGradient(ox, oy - 16, 10, ox, oy - 16, flashR);
      fg.addColorStop(0, rgba(1.0, 0.86, 0.54, 0.34 * fEnv));
      fg.addColorStop(0.45, rgba(0.96, 0.42, 0.22, 0.16 * fEnv));
      fg.addColorStop(1, rgba(0.96, 0.42, 0.22, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(ox, oy - 16, flashR, 0, TAU);
      ctx.fill();
    }

    if (!g.reducedMotion) {
      const breeze = g.sampleBreeze(ox, oy, 1.3);
      // Lingering rising blue-gray gunpowder haze
      const hazePuffs = g.fxQuality === 'low' ? 3 : 5;
      for (let i = 0; i < hazePuffs; i++) {
        const pt = clamp(t * 1.15 - i * 0.04, 0, 1);
        const pEnv = pt < 0.18 ? pt / 0.18 : 1 - (pt - 0.18) / 0.82;
        if (pEnv <= 0.01) continue;
        const px = ox + (i - (hazePuffs - 1) * 0.5) * 28 + breeze.x * pt * 52;
        const py = oy - 14 - pt * (88 + i * 14);
        const pr = 26 + pt * (54 + i * 9);
        const hg = ctx.createRadialGradient(px, py, 2, px, py, pr);
        hg.addColorStop(0, rgba(0.76, 0.78, 0.82, 0.15 * pEnv));
        hg.addColorStop(1, rgba(0.76, 0.78, 0.82, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TAU);
        ctx.fill();
      }

      // Fluttering crimson & gold firecracker paper confetti scraps
      const scraps = g.fxQuality === 'low' ? 12 : 24;
      const groundY = 532;
      for (let i = 0; i < scraps; i++) {
        const s = i * 47.19 + 3.7;
        const ang = -Math.PI * (0.14 + posMod(s, 0.72));
        const spd = 115 + posMod(s * 3.1, 165);
        const ageS = t * 2.6;
        const drag = 1 - Math.exp(-ageS * 2.1);
        const vx = Math.cos(ang) * spd;
        const vy = Math.sin(ang) * spd;
        const flutter = Math.sin(ageS * (5.2 + posMod(s, 3.4)) + s) * 14 * Math.min(1, ageS);
        const sx = ox + vx * drag * 0.62 + breeze.x * ageS * 22 + flutter;
        const rawY = oy - 12 + vy * drag * 0.52 + 0.5 * 220 * ageS * ageS * 0.58;
        const sy = Math.min(groundY + posMod(s, 14), rawY);
        const cAlpha = t > 0.72 ? (1 - t) / 0.28 : 1.0;
        const rot = s + ageS * (rawY < groundY ? 6.5 : 0.0);
        const sw = 4.2 + posMod(s * 2.3, 3.2);
        const sh = 2.4 + posMod(s * 1.7, 1.8);
        const isGold = i % 5 === 0;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = isGold
          ? rgba(0.98, 0.82, 0.36, 0.86 * cAlpha)
          : rgba(0.86 + posMod(s, 0.12), 0.18 + posMod(s, 0.1), 0.14, 0.9 * cAlpha);
        ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 3. Ch5/Ch6 Everlamp Rekindling Warmth Wave: expanding golden radiance sweeping across the courtyard
  if ((g.chapter === 5 || g.chapter === 6) && g.ch5LampBloomT >= 0.0 && g.ch5LampBloomT < 1.0) {
    const t = clamp(g.ch5LampBloomT, 0, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    const fade = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.35);
    const ox = g.ch5LampBloomPos.x;
    const oy = g.ch5LampBloomPos.y - 12;
    const outerR = lerp(34, 540, ease);

    ctx.save();
    // Soft expanding warm-gold halo wash
    const wash = ctx.createRadialGradient(ox, oy, 8, ox, oy, outerR);
    wash.addColorStop(0, rgba(1.0, 0.88, 0.56, 0.28 * fade));
    wash.addColorStop(0.45, rgba(0.98, 0.72, 0.34, 0.14 * fade));
    wash.addColorStop(0.82, rgba(0.96, 0.62, 0.24, 0.06 * fade));
    wash.addColorStop(1, rgba(0.96, 0.62, 0.24, 0));
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(ox, oy, outerR, 0, TAU);
    ctx.fill();

    // Subtle feathered golden ring crest
    if (!g.reducedMotion) {
      ctx.strokeStyle = rgba(1.0, 0.86, 0.52, 0.26 * fade);
      ctx.lineWidth = lerp(6.0, 1.5, ease);
      ctx.beginPath();
      ctx.arc(ox, oy, outerR * 0.84, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Ch8 West Alley Door-Ring Falling Iron Rust Flakes & Mortar Dust
  if (g.chapter === 8 && g.ch6RustDustT >= 0.0 && g.ch6RustDustT < 1.0 && !g.reducedMotion) {
    const t = clamp(g.ch6RustDustT, 0, 1);
    const ox = g.ch6RustDustPos.x;
    const oy = g.ch6RustDustPos.y;
    const breeze = g.sampleBreeze(ox, oy, 2.7);
    const flakes = g.fxQuality === 'low' ? 8 : 16;
    ctx.save();
    for (let i = 0; i < flakes; i++) {
      const s = i * 31.7 + 5.1;
      const ageS = t * 1.45;
      const dx = (posMod(s, 1) - 0.5) * 32 + breeze.x * ageS * 16 + Math.sin(ageS * 4.5 + s) * 3.5;
      const dy = 6 + (28 + posMod(s * 2.1, 44)) * ageS + 68 * ageS * ageS;
      const a = (1 - t) * (0.55 + posMod(s, 0.35));
      const r = 1.1 + posMod(s * 1.3, 1.5);
      const isMortar = i % 3 === 0;
      ctx.fillStyle = isMortar
        ? rgba(0.84, 0.8, 0.72, a * 0.72)
        : rgba(0.62, 0.26, 0.14, a * 0.88);
      ctx.beginPath();
      ctx.ellipse(ox + dx, oy + dy, r * 1.2, r * 0.75, s + ageS * 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Ch6 Dawn Finale: slanted warm-amber morning sunbeams & suspended golden motes
  if (dawn && g.fxQuality !== 'low') {
    const beamCount = g.fxQuality === 'high' ? 3 : 2;
    const breathe = g.reducedMotion ? 1.0 : 0.88 + 0.12 * Math.sin(g.fxTime * 0.75);
    ctx.save();
    for (let i = 0; i < beamCount; i++) {
      const topX = g.camX + 420 + i * 340;
      const botX = topX - 240;
      const wTop = 86 + i * 24;
      const wBot = 190 + i * 34;
      const grad = ctx.createLinearGradient(topX, 0, botX, 580);
      grad.addColorStop(0, rgba(1.0, 0.88, 0.62, 0.12 * breathe));
      grad.addColorStop(0.55, rgba(1.0, 0.82, 0.52, 0.065 * breathe));
      grad.addColorStop(1, rgba(1.0, 0.78, 0.48, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - wTop * 0.5, 0);
      ctx.lineTo(topX + wTop * 0.5, 0);
      ctx.lineTo(botX + wBot * 0.5, 585);
      ctx.lineTo(botX - wBot * 0.5, 585);
      ctx.closePath();
      ctx.fill();
    }
    if (!g.reducedMotion) {
      const motes = g.fxQuality === 'high' ? 18 : 10;
      for (let i = 0; i < motes; i++) {
        const s = i * 53.9 + 9.4;
        const mx = g.camX + 140 + posMod(s * 17.3 + g.fxTime * 6.5, VIEW_W - 220);
        const my = 70 + posMod(s * 11.1 - g.fxTime * (7 + posMod(s, 5)), 470);
        const tw = 0.45 + 0.55 * Math.sin(g.fxTime * 1.9 + s);
        const r = 1.4 + posMod(s, 1.5);
        ctx.fillStyle = rgba(1.0, 0.91, 0.66, 0.28 * tw);
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/**
 * Proscenium Stage Wings & Foreground Parallax (1.22x–1.25x):
 * Frames every chapter (Ch1–Ch6) with restrained, out-of-focus Chaoshan architectural silhouettes
 * strictly confined to safe outer margins (x < 54 / x > VIEW_W - 54, top y < 34) so interactive
 * nodes and HUD controls are never obstructed while giving the stage deep theatrical dimensionality.
 */
function drawForegroundInkParallax(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.fxQuality === 'low') return;
  const dawn = isDawnScene(g);
  const baseAlpha = g.fxQuality === 'high' ? (dawn ? 0.24 : 0.46) : dawn ? 0.16 : 0.32;
  const inkCol = g.spirit
    ? rgba(0.02, 0.08, 0.11, baseAlpha)
    : dawn
      ? rgba(0.14, 0.16, 0.2, baseAlpha)
      : rgba(0.02, 0.03, 0.06, baseAlpha);
  const rimCol = g.spirit
    ? rgba(0.32, 0.72, 0.76, baseAlpha * 0.28)
    : rgba(0.84, 0.68, 0.42, baseAlpha * 0.22);
  const sway = g.reducedMotion ? 0 : Math.sin(g.livingClock * 1.45) * 4.2;

  ctx.save();
  ctx.fillStyle = inkCol;

  // 1. Fixed Proscenium Corner Wings (all chapters, including Ch1 temple courtyard)
  // Left corner upturned Chaoshan eave silhouette (strictly x <= 52, y <= 148)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(132, 0);
  ctx.quadraticCurveTo(66, 20, 26, 48);
  ctx.quadraticCurveTo(18, 92, 0, 146);
  ctx.closePath();
  ctx.fill();

  // Right corner upturned Chaoshan eave silhouette (strictly x >= VIEW_W - 52)
  ctx.beginPath();
  ctx.moveTo(VIEW_W, 0);
  ctx.lineTo(VIEW_W - 132, 0);
  ctx.quadraticCurveTo(VIEW_W - 66, 20, VIEW_W - 26, 48);
  ctx.quadraticCurveTo(VIEW_W - 18, 92, VIEW_W, 146);
  ctx.closePath();
  ctx.fill();

  const st = g.visualStage();
  // Subtle Chaoshan temple / arcade hanging lantern tassel silhouette on Ch1 & Ch2 far left edge
  if (st === 1 || st === 2) {
    const tx = 20;
    const ty = 44;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tx, 16);
    ctx.quadraticCurveTo(tx + sway * 0.4, ty + 14, tx + sway * 0.85, ty + 38);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(tx + sway * 0.5, ty + 10, 7.5, 11, sway * 0.015, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Lower-corner dark stage proscenium base anchor (strictly x <= 38 / x >= VIEW_W - 38, below dialogue safe zone)
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, VIEW_H - 92);
  ctx.quadraticCurveTo(22, VIEW_H - 42, 46, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW_W, VIEW_H);
  ctx.lineTo(VIEW_W, VIEW_H - 92);
  ctx.quadraticCurveTo(VIEW_W - 22, VIEW_H - 42, VIEW_W - 46, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // 2. Parallax Top Canopy / Eaves / Bamboo Silhouettes on Wide Stages 2–6 (1.22x–1.25x depth)
  if (st >= 2) {
    const rate =
      st === 2 ? 1.24 : st === 4 ? 1.22 : st === 5 ? 1.25 : 1.23;
    const shift = -(g.camX * rate);
    const posts =
      st === 2
        ? [210, 960, 1720, 2480]
        : st === 3
          ? [320, 1180, 1980]
          : st === 4
            ? [240, 880, 1560, 2240]
            : [260, 1140, 2060, 2980];

    for (let i = 0; i < posts.length; i++) {
      const sx = posts[i] + shift;
      if (sx < -220 || sx > VIEW_W + 220) continue;

      if (st === 4) {
        // Riverside swaying bamboo frond silhouettes along very top edge (y <= 34)
        for (let f = -1; f <= 1; f++) {
          const bx = sx + f * 36;
          const tipX = bx + f * 24 + sway * (1 + Math.abs(f) * 0.35);
          const tipY = 24 + (i % 2) * 7 + (f === 0 ? 5 : 0);
          ctx.beginPath();
          ctx.moveTo(bx - 14, 0);
          ctx.quadraticCurveTo(bx + f * 6, tipY * 0.65, tipX, tipY);
          ctx.quadraticCurveTo(bx + 12, tipY * 0.45, bx + 22, 0);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Hanging Chaoshan timber eaves / porcelain roof ridge bracket at top edge (y <= 34)
        const dip = 28 + (i % 2) * 6;
        ctx.beginPath();
        ctx.moveTo(sx - 122, 0);
        ctx.quadraticCurveTo(sx - 30, dip, sx + 108, 0);
        ctx.closePath();
        ctx.fill();

        // Delicate rim glint under the eave ridge
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - 84, 4);
        ctx.quadraticCurveTo(sx - 24, dip - 3, sx + 68, 4);
        ctx.stroke();

        // Subtle swaying lantern tassel hanging from Ch2 & Ch8 arcade beams
        if ((st === 2 || st === 6) && i % 2 === 1) {
          const lx = sx - 18;
          ctx.strokeStyle = inkCol;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(lx, dip - 8);
          ctx.lineTo(lx + sway * 0.7, dip + 14);
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
}

function getObjTransform(
  id: string,
  t: number,
): { dx: number; dy: number; rot: number; scale: number } {
  if (t < 0) return { dx: 0, dy: 0, rot: 0, scale: 1 };
  const env = 1.0 - t;
  const env2 = env * env;
  switch (id) {
    // Heavy rigid / localized-part props: body stays rock-solid; smoke, flames, banners, bells, gongs, ropes & ripples carry motion
    case 'incense':
    case 'censer':
    case 'hallcenser':
    case 'oldcenser':
    case 'shrine':
    case 'candle':
    case 'everlamp':
    case 'porridge':
    case 'vat':
    case 'teatable':
    case 'chest':
    case 'roster':
    case 'bell':
    case 'gong':
    case 'deepgong':
    case 'drum':
    case 'gengbang':
    case 'doorring':
    case 'bridgerope':
    case 'flag':
    case 'sign':
    case 'paperfig':
      return { dx: 0, dy: 0, rot: 0, scale: 1 };
    case 'sticks':
      // In-place bamboo tube rattle (zero airborne hopping)
      return {
        dx: Math.sin(t * Math.PI * 5.0) * env * 1.4,
        dy: 0,
        rot: Math.sin(t * Math.PI * 4.0) * env * 0.11,
        scale: 1,
      };
    case 'bridgebell':
    case 'templebell':
      return {
        dx: Math.sin(t * Math.PI * 5.0) * env2 * 2.2,
        dy: 0,
        rot: Math.sin(t * Math.PI * 5.0) * env * 0.14,
        scale: 1,
      };
    case 'beam':
      // Tied crossbeam creaks subtly in place without detaching
      return {
        dx: Math.sin(t * Math.PI * 4.0) * env2 * 1.8,
        dy: Math.sin(t * Math.PI * 2.0) * env2 * 0.9,
        rot: Math.sin(t * Math.PI * 3.0) * env * 0.018,
        scale: 1,
      };
    case 'teasign':
    case 'signboard':
      // Rigid hanging wooden signboard pendulum swing
      return {
        dx: 0,
        dy: 0,
        rot: Math.sin(t * Math.PI * 3.0) * env * 0.095,
        scale: 1,
      };
    case 'palanquin':
      // Heavy wooden palanquin grounded creak & subtle vertical pole-heave oscillation
      return {
        dx: Math.sin(t * Math.PI * 2.0) * env2 * 1.1,
        dy: Math.sin(t * Math.PI * 3.0) * env2 * 1.55,
        rot: Math.sin(t * Math.PI * 2.0) * env * 0.014,
        scale: 1,
      };
    case 'minisedan':
      // Grounded bamboo sedan frame stays planted; localized curtains lift
      return { dx: 0, dy: 0, rot: 0, scale: 1 };
    case 'horse':
      // Grounded paper horse: hooves planted, subtle crisp head-turn accent
      return { dx: 0, dy: 0, rot: Math.sin(t * Math.PI) * 0.032, scale: 1 };
    case 'umbrella':
      // Crisp umbrella open/twirl flourish
      return {
        dx: 0,
        dy: -Math.sin(t * Math.PI) * 1.8,
        rot: Math.sin(t * Math.PI * 2.0) * env * 0.055,
        scale: 1.0 + 0.09 * Math.sin(t * Math.PI),
      };
    case 'lantern':
    case 'lampstand':
    case 'riverlamp':
      // Top-hung lantern swing
      return {
        dx: 0,
        dy: -Math.sin(t * Math.PI) * 1.0,
        rot: Math.sin(t * Math.PI * 2.5) * env * 0.065,
        scale: 1,
      };
    case 'boat':
      // Moored wooden boat gentle river rock
      return {
        dx: Math.sin(t * Math.PI * 2.0) * env * 1.8,
        dy: Math.sin(t * Math.PI * 2.5) * env * 2.6,
        rot: Math.sin(t * Math.PI * 2.0) * env * 0.042,
        scale: 1,
      };
    case 'oilpot':
    case 'cake':
    case 'bamboo':
    case 'sedanrem':
    case 'papercargo':
    case 'sedanrope':
      // Grounded/tabletop props: crisp tiny in-place rattle, zero airborne bounce
      return {
        dx: Math.sin(t * Math.PI * 4.0) * env2 * 1.3,
        dy: 0,
        rot: Math.sin(t * Math.PI * 3.0) * env2 * 0.022,
        scale: 1,
      };
    case 'crackers':
      return {
        dx: Math.sin(t * 50.0) * env2 * 2.6,
        dy: Math.cos(t * 42.0) * env2 * 1.2,
        rot: Math.sin(t * 34.0) * env2 * 0.04,
        scale: 1 + 0.03 * Math.sin(t * Math.PI * 2.0) * env,
      };
    case 'loudspeaker':
      // Tight horn acoustic vibration without hopping off the ground
      return {
        dx: Math.sin(t * 54.0) * env2 * 2.1,
        dy: 0,
        rot: Math.sin(t * 36.0) * env2 * 0.026,
        scale: 1 + 0.035 * Math.sin(t * Math.PI * 3.0) * env,
      };
    default:
      return {
        dx: Math.sin(t * Math.PI * 3.0) * env2 * 1.0,
        dy: 0,
        rot: Math.sin(t * Math.PI * 2.0) * env2 * 0.02,
        scale: 1,
      };
  }
}

function drawBackgroundLayer(ctx: CanvasRenderingContext2D, g: YexunEngine, sp: boolean): void {
  const ch = g.visualStage();
  if (ch === 3) {
    const fileA = sp ? 'bg3a_spirit.webp' : 'bg3a_realm.webp';
    const fileB = sp ? 'bg3b_spirit.webp' : 'bg3b_realm.webp';
    const imgA = g.assets.get(fileA);
    const imgB = g.assets.get(fileB);
    if (imgA) {
      const s = Math.max(VIEW_W / imgA.naturalWidth, VIEW_H / imgA.naturalHeight);
      drawCenteredImage(
        ctx,
        imgA,
        640 - g.camX,
        360,
        imgA.naturalWidth * s,
        imgA.naturalHeight * s,
      );
    }
    if (imgB) {
      const s = Math.max(VIEW_W / imgB.naturalWidth, VIEW_H / imgB.naturalHeight);
      drawCenteredImage(
        ctx,
        imgB,
        1920 - g.camX,
        360,
        imgB.naturalWidth * s,
        imgB.naturalHeight * s,
      );
    }
    // Architectural weathered timber threshold pillar & soft ink-veil framing the x=1280 ancestral-hall -> back-storeroom transition
    const seamX = 1280 - g.camX;
    if (seamX > -80 && seamX < VIEW_W + 80) {
      ctx.save();
      const veilGrad = ctx.createLinearGradient(seamX - 44, 0, seamX + 44, 0);
      if (sp) {
        veilGrad.addColorStop(0, 'rgba(6, 20, 28, 0)');
        veilGrad.addColorStop(0.42, 'rgba(7, 22, 30, 0.56)');
        veilGrad.addColorStop(0.5, 'rgba(5, 16, 24, 0.78)');
        veilGrad.addColorStop(0.58, 'rgba(7, 22, 30, 0.56)');
        veilGrad.addColorStop(1, 'rgba(6, 20, 28, 0)');
      } else {
        veilGrad.addColorStop(0, 'rgba(14, 10, 10, 0)');
        veilGrad.addColorStop(0.42, 'rgba(20, 13, 12, 0.58)');
        veilGrad.addColorStop(0.5, 'rgba(15, 10, 9, 0.80)');
        veilGrad.addColorStop(0.58, 'rgba(20, 13, 12, 0.58)');
        veilGrad.addColorStop(1, 'rgba(14, 10, 10, 0)');
      }
      ctx.fillStyle = veilGrad;
      ctx.fillRect(seamX - 44, 0, 88, VIEW_H);

      // Subtle lacquered timber jamb column anchoring both interior walls
      const pillarW = 22;
      const pilGrad = ctx.createLinearGradient(seamX - pillarW * 0.5, 0, seamX + pillarW * 0.5, 0);
      if (sp) {
        pilGrad.addColorStop(0, 'rgba(14, 34, 42, 0.82)');
        pilGrad.addColorStop(0.38, 'rgba(28, 56, 66, 0.88)');
        pilGrad.addColorStop(0.72, 'rgba(18, 40, 48, 0.86)');
        pilGrad.addColorStop(1, 'rgba(10, 24, 32, 0.84)');
      } else {
        pilGrad.addColorStop(0, 'rgba(28, 17, 16, 0.86)');
        pilGrad.addColorStop(0.38, 'rgba(56, 33, 28, 0.90)');
        pilGrad.addColorStop(0.72, 'rgba(38, 22, 19, 0.88)');
        pilGrad.addColorStop(1, 'rgba(22, 13, 12, 0.86)');
      }
      ctx.fillStyle = pilGrad;
      ctx.fillRect(seamX - pillarW * 0.5, 0, pillarW, VIEW_H - 96);

      // Stone plinth base grounding the timber column onto the wet flagstones
      ctx.fillStyle = sp ? 'rgba(34, 62, 72, 0.78)' : 'rgba(54, 52, 50, 0.82)';
      ctx.fillRect(seamX - pillarW * 0.68, VIEW_H - 102, pillarW * 1.36, 18);
      ctx.restore();
    }
    return;
  }

  let file = sp ? 'bg_spirit.webp' : 'bg_realm.webp';
  let targetW = 1280;
  let cx = 640;
  let cy = 360;
  let ch5DrawH = 0;
  if (ch === 2) {
    file = sp ? 'bg2_spirit.webp' : 'bg2_realm.webp';
    targetW = 2560;
    cx = 1280 - g.camX;
  } else if (ch === 4) {
    file = sp ? 'bg4_spirit.webp' : 'bg4_realm.webp';
    targetW = 2560;
    cx = 1280 - g.camX;
  } else if (ch === 5) {
    file = sp ? 'bg5_spirit.webp' : 'bg5_realm.webp';
    targetW = 3200;
    cx = 1600 - g.camX;
    // Gentle panoramic vertical framing so Ch5's ornate porcelain roof ridges and wet courtyard stones both stay in view
    ch5DrawH = 860;
    cy = 376;
  } else if (ch === 6) {
    if (g.chapter === 8 && g.seg6 === 6 && g.flags.update1 && !sp) {
      file = 'bg6_dawn.webp';
    } else {
      file = sp ? 'bg6_spirit.webp' : 'bg6_realm.webp';
    }
    targetW = 3200;
    cx = 1600 - g.camX;
  }

  const img = g.assets.get(file);
  if (img) {
    if (ch5DrawH > 0) {
      drawCenteredImage(ctx, img, cx, cy, targetW, ch5DrawH);
    } else {
      const s = Math.max(targetW / img.naturalWidth, VIEW_H / img.naturalHeight);
      drawCenteredImage(ctx, img, cx, cy, img.naturalWidth * s, img.naturalHeight * s);
    }
  }
}

function getRealmWaveRadius(g: YexunEngine): { ox: number; oy: number; r: number; wt: number; fade: number } {
  const wt = clamp(g.realmWaveT, 0, 1);
  const ease = 1.0 - Math.pow(1.0 - wt, 3);
  const ox = g.realmWaveOrigin.x;
  const oy = g.realmWaveOrigin.y;
  const maxR = Math.hypot(Math.max(ox, VIEW_W - ox), Math.max(oy, VIEW_H - oy)) + 48.0;
  return { ox, oy, r: 18.0 + maxR * ease, wt, fade: 1.0 - wt };
}

function drawBackground(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  // True radial ink-water reveal from the possessed object on Realm <-> Spirit switch
  if (g.realmWaveT >= 0.0 && !g.reducedMotion) {
    const { ox, oy, r, fade } = getRealmWaveRadius(g);
    const toSp = g.spirit;

    // 1. Outgoing realm as full base layer
    drawBackgroundLayer(ctx, g, !toSp);

    // 2. Incoming realm revealed radially inside the expanding ink wave
    ctx.save();
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, TAU);
    ctx.clip();
    drawBackgroundLayer(ctx, g, toSp);
    ctx.restore();

    // 3. Soft feathered Xuan-paper ink-wash rim right along the circular seam
    const innerR = Math.max(0, r - 56.0);
    const outerR = r + 26.0;
    const seamGrad = ctx.createRadialGradient(ox, oy, innerR, ox, oy, outerR);
    const rimAlpha = Math.sin(clamp(g.realmWaveT, 0, 1) * Math.PI) * 0.42 + fade * 0.14;
    if (toSp) {
      seamGrad.addColorStop(0.0, 'rgba(18, 66, 74, 0)');
      seamGrad.addColorStop(0.56, rgba(0.06, 0.22, 0.28, 0.34 * rimAlpha));
      seamGrad.addColorStop(0.72, rgba(0.38, 0.92, 0.88, 0.38 * rimAlpha));
      seamGrad.addColorStop(0.84, rgba(0.04, 0.14, 0.2, 0.24 * rimAlpha));
      seamGrad.addColorStop(1.0, 'rgba(6, 16, 24, 0)');
    } else {
      seamGrad.addColorStop(0.0, 'rgba(84, 52, 22, 0)');
      seamGrad.addColorStop(0.56, rgba(0.24, 0.14, 0.06, 0.28 * rimAlpha));
      seamGrad.addColorStop(0.72, rgba(0.98, 0.78, 0.44, 0.34 * rimAlpha));
      seamGrad.addColorStop(0.84, rgba(0.1, 0.14, 0.2, 0.22 * rimAlpha));
      seamGrad.addColorStop(1.0, 'rgba(12, 18, 28, 0)');
    }
    ctx.fillStyle = seamGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    return;
  }

  // Motion-safe smooth cross-dissolve when reducedMotion is active
  if (g.reducedMotion && g.realmT >= 0.0) {
    const t = clamp(g.realmT, 0, 1);
    const alpha = t * t * (3.0 - 2.0 * t);
    drawBackgroundLayer(ctx, g, !g.spirit);
    ctx.save();
    ctx.globalAlpha = alpha;
    drawBackgroundLayer(ctx, g, g.spirit);
    ctx.restore();
    return;
  }

  drawBackgroundLayer(ctx, g, g.spirit);
}

interface SceneLight {
  x: number;
  y: number;
  radius: number;
  power: number;
}

interface SceneRenderItem {
  kind: 'obj' | 'char' | 'special' | 'support' | 'acheng';
  id: string;
  file: string;
  img?: HTMLImageElement | HTMLCanvasElement;
  metrics?: SpriteMetrics;
  grade?: SceneGradeSpec;
  worldX: number;
  cx: number;
  cy: number;
  drawW: number;
  drawH: number;
  footX: number;
  footY: number;
  footW: number;
  groundY?: number;
  shadowLift?: number;
  depthLayer?: DepthLayer;
  maskOffsetY?: number;
  maskRelation?: PropMaskRelation;
  zIndex: number;
  rotation: number;
  alpha: number;
  scale: number;
  propScaleX?: number;
  propScaleY?: number;
  propSkewX?: number;
  propPivotFracY?: number;
  hasShadow: boolean;
  shadowStrength: number;
  hasReflection: boolean;
  isWater: boolean;
  isElevated?: boolean;
  isEmissive?: boolean;
  isTableOnly?: boolean;
  isInteractive?: boolean;
  facingX?: number;
  walkReflection?: {
    file: string;
    frameIdx: number;
    config: WalkSheetConfig;
    standTorsoOffsetX: number;
    walkDrawW: number;
    walkDrawH: number;
    walkMix: number;
  };
  paperHead?: {
    img: HTMLImageElement | HTMLCanvasElement;
    tilt: number;
  };
  persistentCue?: {
    frayedRope?: boolean;
    truthBeam?: boolean;
    wetPuddle?: boolean;
  };
  charDraw?: (ctx: CanvasRenderingContext2D, hasLayerOverlap?: boolean) => void;
  customDraw?: (ctx: CanvasRenderingContext2D) => void;
}

function isDawnScene(g: YexunEngine): boolean {
  return g.chapter === 8 && g.seg6 === 6 && Boolean(g.flags.update1) && !g.spirit;
}

function collectSceneLights(g: YexunEngine): SceneLight[] {
  if (g.spirit || isDawnScene(g)) return [];
  const lights: SceneLight[] = [];
  const addNode = (id: string, radius: number, power: number, dy = -20) => {
    if (!g.nodes[id]) return;
    const p = g.npos(id);
    lights.push({ x: p.x, y: p.y + dy, radius, power });
  };

  const st = g.visualStage();
  if (st === 1) {
    addNode('lantern', 300, 1.15, -20);
    addNode('candle', 250, 1.0, -35);
    addNode('incense', 190, 0.68, -45);
    lights.push({ x: 152, y: 205, radius: 260, power: 0.9 });
    lights.push({ x: 420, y: 310, radius: 220, power: 0.7 });
  } else if (st === 2) {
    addNode('lampstand', 295, 1.15, -24);
    addNode('censer', 210, 0.78, -32);
    // Warm glowing shop windows & string lanterns in bg2_realm
    lights.push({ x: 540, y: 320, radius: 270, power: 0.85 });
    lights.push({ x: 860, y: 320, radius: 270, power: 0.85 });
    lights.push({ x: 1820, y: 230, radius: 240, power: 0.72 });
    lights.push({ x: 2050, y: 240, radius: 240, power: 0.72 });
    lights.push({ x: 2275, y: 205, radius: 240, power: 0.72 });
  } else if (st === 3) {
    addNode('hallcenser', 250, 0.95, -36);
    addNode('oldcenser', 180, 0.68, -35);
    // Warm ancestral hall lanterns in bg3a_realm & doorway courtyard lantern
    lights.push({ x: 128, y: 175, radius: 330, power: 1.05 });
    lights.push({ x: 652, y: 195, radius: 350, power: 1.1 });
    lights.push({ x: 1205, y: 365, radius: 240, power: 0.72 });
  } else if (st === 4) {
    addNode('shrine', 220, 0.88, 16);
    addNode('lampstand', 285, 1.1, -18);
    addNode('riverlamp', 275, 1.05, 6);
    lights.push({ x: 375, y: 382, radius: 190, power: 0.68 });
  } else if (st === 5) {
    const frac =
      g.chapter === 5 ? clamp(g.remaining / CH5_SEG_DUR[g.seg5 - 1], 0.22, 1) : 0.9;
    addNode('everlamp', 280, 0.45 + 0.75 * frac, -10);
    addNode('candle', 235, 0.92, -16);
    addNode('porridge', 255, g.chapter === 6 || g.seg5 === 3 ? 0.96 : 0.55, 4);
  } else if (st === 6) {
    addNode('everlamp', 285, 1.05, -10);
    addNode('lampstand', 285, 1.05, -24);
    addNode('censer', 210, 0.78, -24);
    // Warm glowing Xiwei Street tea-shop windows in Panel 3 (x=1480..1900)
    lights.push({ x: 1580, y: 260, radius: 280, power: 0.78 });
    lights.push({ x: 1745, y: 265, radius: 280, power: 0.76 });
    lights.push({ x: 1585, y: 415, radius: 230, power: 0.68 });
    if (g.chapter === 8 && g.ch8AlleyLanternsT > 0.02) {
      const la = clamp(g.ch8AlleyLanternsT, 0, 1);
      lights.push({ x: 2745, y: 310, radius: 275, power: 0.95 * la });
      lights.push({ x: 2955, y: 295, radius: 265, power: 0.9 * la });
    }
  }

  return lights;
}

function sampleWarmLight(
  lights: SceneLight[],
  worldX: number,
  worldY: number,
): { warmth: 0 | 1 | 2; lightSide: -1 | 0 | 1 } {
  if (lights.length === 0) return { warmth: 0, lightSide: 0 };
  let total = 0;
  let weightedDx = 0;

  for (let i = 0; i < lights.length; i++) {
    const l = lights[i];
    const dx = l.x - worldX;
    const dy = (l.y - worldY) * 0.72;
    const dist = Math.hypot(dx, dy);
    if (dist >= l.radius) continue;
    const falloff = 1.0 - dist / l.radius;
    const contrib = falloff * falloff * l.power;
    total += contrib;
    weightedDx += dx * contrib;
  }

  if (total < 0.14) return { warmth: 0, lightSide: 0 };
  const warmth: 1 | 2 = total >= 0.48 ? 2 : 1;
  const avgDx = weightedDx / total;
  const lightSide: -1 | 0 | 1 = avgDx < -36 ? -1 : avgDx > 36 ? 1 : 0;
  return { warmth, lightSide };
}

interface CharLightSmoothState {
  total: number;
  avgDx: number;
  warmth: 0 | 1 | 2;
  lightSide: -1 | 0 | 1;
  lastT: number;
}

const charLightSmoothCache = new Map<string, CharLightSmoothState>();

/**
 * Velocity-responsive smoothed warm-light sampler for moving characters:
 * Eliminates harsh discrete warm/shadow rim pops as characters cross lantern pools or doorway shadows.
 */
function sampleSmoothedCharWarmLight(
  cid: string,
  lights: SceneLight[],
  worldX: number,
  worldY: number,
  fxTime: number,
  speed: number,
  reducedMotion: boolean,
): { warmth: 0 | 1 | 2; lightSide: -1 | 0 | 1; smoothTotal: number; smoothDir: number } {
  if (lights.length === 0) return { warmth: 0, lightSide: 0, smoothTotal: 0, smoothDir: 0 };

  let rawTotal = 0;
  let weightedDx = 0;
  for (let i = 0; i < lights.length; i++) {
    const l = lights[i];
    const dx = l.x - worldX;
    const dy = (l.y - worldY) * 0.72;
    const d = Math.hypot(dx, dy);
    if (d >= l.radius) continue;
    const falloff = 1.0 - d / l.radius;
    const contrib = falloff * falloff * l.power;
    rawTotal += contrib;
    weightedDx += dx * contrib;
  }
  const rawAvgDx = rawTotal > 0.02 ? weightedDx / rawTotal : 0;

  if (reducedMotion) {
    const base = sampleWarmLight(lights, worldX, worldY);
    return {
      ...base,
      smoothTotal: clamp(rawTotal, 0, 1.2),
      smoothDir: clamp(rawAvgDx / 90, -1, 1),
    };
  }

  let st = charLightSmoothCache.get(cid);
  const dt = st ? clamp(fxTime - st.lastT, 0, 0.12) : 0.12;
  if (!st || fxTime < st.lastT || fxTime - st.lastT > 0.8) {
    const init = sampleWarmLight(lights, worldX, worldY);
    st = { total: rawTotal, avgDx: rawAvgDx, warmth: init.warmth, lightSide: init.lightSide, lastT: fxTime };
    charLightSmoothCache.set(cid, st);
    return {
      ...init,
      smoothTotal: clamp(rawTotal, 0, 1.2),
      smoothDir: clamp(rawAvgDx / 90, -1, 1),
    };
  }

  st.lastT = fxTime;
  const rate = 4.2 + clamp(speed / 90, 0, 1.8);
  const alpha = 1 - Math.exp(-rate * dt);
  st.total = lerp(st.total, rawTotal, alpha);
  st.avgDx = lerp(st.avgDx, rawAvgDx, alpha);

  // Hysteresis band around thresholds (0.14 / 0.48) prevents boundary flicker
  if (st.warmth === 0) {
    if (st.total >= 0.16) st.warmth = st.total >= 0.50 ? 2 : 1;
  } else if (st.warmth === 1) {
    if (st.total < 0.11) st.warmth = 0;
    else if (st.total >= 0.51) st.warmth = 2;
  } else {
    if (st.total < 0.11) st.warmth = 0;
    else if (st.total < 0.44) st.warmth = 1;
  }

  if (st.warmth === 0) {
    st.lightSide = 0;
  } else if (st.avgDx < -42) {
    st.lightSide = -1;
  } else if (st.avgDx > 42) {
    st.lightSide = 1;
  } else if (Math.abs(st.avgDx) < 26) {
    st.lightSide = 0;
  }

  return {
    warmth: st.warmth,
    lightSide: st.lightSide,
    smoothTotal: clamp(st.total, 0, 1.2),
    smoothDir: clamp(st.avgDx / 90, -1, 1),
  };
}

function buildSceneGrade(
  g: YexunEngine,
  opts: {
    isEmissive?: boolean;
    isElevated?: boolean;
    isSpiritApparition?: boolean;
    customTint?: [number, number, number] | null;
    warmth?: 0 | 1 | 2;
    lightSide?: -1 | 0 | 1;
    noBottomAo?: boolean;
    worldX?: number;
    propId?: string;
  } = {},
): SceneGradeSpec {
  const isEmissive = Boolean(opts.isEmissive);
  const isElevated = Boolean(opts.isElevated);
  const aoMult = opts.noBottomAo ? 0 : isElevated ? 0.24 : 1.0;
  const wx = opts.worldX ?? g.camX + VIEW_W * 0.5;
  const isCh3BackRoom = g.chapter === 3 && wx >= 1280;

  // Explicit dark-silhouette / special narrative overrides (e.g. Ch5 shadowed liushu, Ch2 backview)
  if (opts.customTint) {
    return {
      r: opts.customTint[0],
      g: opts.customTint[1],
      b: opts.customTint[2],
      veilColor: g.spirit ? [22, 52, 66] : [34, 46, 56],
      veilAlpha: 0.16,
      colorBlend: 0.26,
      blackLift: 0.14,
      bottomAo: 0.24 * aoMult,
      topRimAlpha: 0.05,
      warmth: 0,
      lightSide: 0,
    };
  }

  if (g.spirit) {
    const ch3bSpirit = isCh3BackRoom && !isEmissive;
    const bodyEmissive = isEmissive && opts.propId !== 'oldcenser';
    return {
      r: bodyEmissive ? 0.68 : ch3bSpirit ? 0.56 : SPIRIT_RGB[0],
      g: bodyEmissive ? 0.86 : ch3bSpirit ? 0.78 : SPIRIT_RGB[1],
      b: bodyEmissive ? 0.94 : ch3bSpirit ? 0.84 : SPIRIT_RGB[2],
      veilColor: bodyEmissive ? [28, 72, 86] : [26, 62, 74],
      veilAlpha: bodyEmissive ? 0.14 : isCh3BackRoom ? 0.26 : 0.21,
      colorBlend: bodyEmissive ? 0.22 : isCh3BackRoom ? 0.44 : 0.34,
      blackLift: bodyEmissive ? 0.14 : isCh3BackRoom ? 0.22 : 0.17,
      bottomAo: (bodyEmissive ? 0.16 : 0.24) * aoMult,
      bottomFade: opts.isSpiritApparition ? 0.44 : 0,
      topRimAlpha: 0.12,
      warmth: 0,
      lightSide: 0,
    };
  }

  if (isDawnScene(g)) {
    return {
      r: isEmissive ? 0.92 : 0.84,
      g: isEmissive ? 0.89 : 0.84,
      b: isEmissive ? 0.84 : 0.85,
      veilColor: [116, 120, 126],
      veilAlpha: isEmissive ? 0.09 : 0.15,
      colorBlend: isEmissive ? 0.10 : 0.18,
      blackLift: 0.12,
      bottomAo: (isEmissive ? 0.14 : 0.22) * aoMult,
      topRimAlpha: 0.07,
      warmth: 0,
      lightSide: 0,
    };
  }

  const st = g.visualStage();
  // Living realm night palettes calibrated per stage & room background
  if (st === 3) {
    if (isCh3BackRoom) {
      // Back storeroom (bg3b_realm): cold, dim, hazy moonlit room (mean ~(56,69,76), black floor ~(38,48,54), sat ~15%)
      if (opts.propId === 'oldcenser') {
        // Recessed stone altar niche: deeply veiled in hazy alcove air; top ember bloom supplies local warmth
        return {
          r: 0.56,
          g: 0.66,
          b: 0.73,
          veilColor: [50, 64, 74],
          veilAlpha: 0.30,
          colorBlend: 0.48,
          blackLift: 0.25,
          bottomAo: 0.16 * aoMult,
          topRimAlpha: 0.10,
          warmth: 0,
          lightSide: 0,
        };
      }
      if (wx < 1860) {
        // Left shadowed corner behind doorway (paper horse, wooden chest, hanging crackers)
        return {
          r: 0.55,
          g: 0.65,
          b: 0.72,
          veilColor: [46, 59, 68],
          veilAlpha: 0.27,
          colorBlend: 0.46,
          blackLift: 0.22,
          bottomAo: 0.24 * aoMult,
          topRimAlpha: 0.07,
          warmth: 0,
          lightSide: opts.lightSide ?? 0,
        };
      }
      // Center-right moonlit storeroom floor (collapsed palanquin, bamboo cluster, NPCs)
      return {
        r: 0.59,
        g: 0.70,
        b: 0.77,
        veilColor: [52, 66, 76],
        veilAlpha: 0.24,
        colorBlend: 0.44,
        blackLift: 0.20,
        bottomAo: 0.24 * aoMult,
        topRimAlpha: 0.11,
        warmth: 0,
        lightSide: opts.lightSide ?? 0,
      };
    }

    // Front ancestral hall (bg3a_realm): warm amber-wood indoor hall (wx < 930) vs cool rainy courtyard (wx >= 930)
    if (wx >= 930) {
      return {
        r: isEmissive ? 0.86 : 0.66,
        g: isEmissive ? 0.82 : 0.72,
        b: isEmissive ? 0.74 : 0.79,
        veilColor: [56, 66, 76],
        veilAlpha: isEmissive ? 0.10 : 0.21,
        colorBlend: isEmissive ? 0.14 : 0.32,
        blackLift: isEmissive ? 0.10 : 0.17,
        bottomAo: (isEmissive ? 0.16 : 0.26) * aoMult,
        topRimAlpha: isEmissive ? 0.05 : 0.09,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }

    return {
      r: isEmissive ? 0.90 : 0.78,
      g: isEmissive ? 0.82 : 0.71,
      b: isEmissive ? 0.72 : 0.66,
      veilColor: [64, 54, 50],
      veilAlpha: isEmissive ? 0.08 : 0.17,
      colorBlend: isEmissive ? 0.12 : 0.24,
      blackLift: isEmissive ? 0.10 : 0.14,
      bottomAo: (isEmissive ? 0.16 : 0.26) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.05,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  if (st === 4) {
    if (g.isFlashback63()) {
      // Chapter 5: 63-Years-Ago warm antique sepia-ink memory grade
      return {
        r: isEmissive ? 0.92 : 0.74,
        g: isEmissive ? 0.82 : 0.69,
        b: isEmissive ? 0.64 : 0.62,
        veilColor: [58, 48, 38],
        veilAlpha: isEmissive ? 0.10 : 0.23,
        colorBlend: isEmissive ? 0.16 : 0.34,
        blackLift: isEmissive ? 0.11 : 0.19,
        bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
        topRimAlpha: isEmissive ? 0.04 : 0.08,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }
    return {
      r: isEmissive ? 0.86 : 0.63,
      g: isEmissive ? 0.81 : 0.71,
      b: isEmissive ? 0.72 : 0.79,
      veilColor: [40, 56, 68],
      veilAlpha: isEmissive ? 0.09 : 0.21,
      colorBlend: isEmissive ? 0.14 : 0.30,
      blackLift: isEmissive ? 0.10 : 0.18,
      bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.09,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  if (st === 1) {
    // Left warm candlelit temple porch (wx < 325) vs cool rainy moonlit courtyard (wx >= 325)
    if (wx < 325) {
      return {
        r: isEmissive ? 0.92 : 0.80,
        g: isEmissive ? 0.84 : 0.72,
        b: isEmissive ? 0.72 : 0.62,
        veilColor: [68, 54, 42],
        veilAlpha: isEmissive ? 0.08 : 0.15,
        colorBlend: isEmissive ? 0.12 : 0.22,
        blackLift: isEmissive ? 0.09 : 0.12,
        bottomAo: (isEmissive ? 0.14 : 0.24) * aoMult,
        topRimAlpha: isEmissive ? 0.04 : 0.05,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }
    return {
      r: isEmissive ? 0.88 : 0.64,
      g: isEmissive ? 0.83 : 0.71,
      b: isEmissive ? 0.74 : 0.79,
      veilColor: [42, 56, 68],
      veilAlpha: isEmissive ? 0.08 : 0.20,
      colorBlend: isEmissive ? 0.12 : 0.28,
      blackLift: isEmissive ? 0.09 : 0.16,
      bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.08,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  if (st === 2) {
    // Warm lantern-lit Shunxing teahouse veranda (wx in [540, 1160]) vs cool moonlit shrine/plaza/bridgehead
    if (wx >= 540 && wx <= 1160) {
      return {
        r: isEmissive ? 0.90 : 0.75,
        g: isEmissive ? 0.84 : 0.72,
        b: isEmissive ? 0.74 : 0.68,
        veilColor: [56, 54, 52],
        veilAlpha: isEmissive ? 0.08 : 0.17,
        colorBlend: isEmissive ? 0.12 : 0.24,
        blackLift: isEmissive ? 0.09 : 0.14,
        bottomAo: (isEmissive ? 0.15 : 0.26) * aoMult,
        topRimAlpha: isEmissive ? 0.04 : 0.06,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }
    return {
      r: isEmissive ? 0.88 : 0.63,
      g: isEmissive ? 0.83 : 0.70,
      b: isEmissive ? 0.74 : 0.78,
      veilColor: [42, 56, 68],
      veilAlpha: isEmissive ? 0.08 : 0.20,
      colorBlend: isEmissive ? 0.12 : 0.28,
      blackLift: isEmissive ? 0.09 : 0.16,
      bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.08,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  if (st === 5) {
    // Warm candlelit sanctuary porch (wx < 960), cool rainy courtyard (960..2420), shadowed timber veranda & storeroom (wx >= 2420)
    if (wx < 960) {
      return {
        r: isEmissive ? 0.92 : 0.77,
        g: isEmissive ? 0.85 : 0.72,
        b: isEmissive ? 0.74 : 0.66,
        veilColor: [60, 52, 46],
        veilAlpha: isEmissive ? 0.08 : 0.16,
        colorBlend: isEmissive ? 0.12 : 0.22,
        blackLift: isEmissive ? 0.09 : 0.13,
        bottomAo: (isEmissive ? 0.14 : 0.25) * aoMult,
        topRimAlpha: isEmissive ? 0.04 : 0.05,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }
    if (wx >= 2420) {
      return {
        r: isEmissive ? 0.86 : 0.59,
        g: isEmissive ? 0.81 : 0.66,
        b: isEmissive ? 0.72 : 0.73,
        veilColor: [38, 50, 60],
        veilAlpha: isEmissive ? 0.09 : 0.22,
        colorBlend: isEmissive ? 0.13 : 0.30,
        blackLift: isEmissive ? 0.10 : 0.17,
        bottomAo: (isEmissive ? 0.16 : 0.30) * aoMult,
        topRimAlpha: isEmissive ? 0.04 : 0.07,
        warmth: isEmissive ? 0 : (opts.warmth ?? 0),
        lightSide: opts.lightSide ?? 0,
      };
    }
    return {
      r: isEmissive ? 0.88 : 0.65,
      g: isEmissive ? 0.83 : 0.72,
      b: isEmissive ? 0.74 : 0.79,
      veilColor: [44, 58, 70],
      veilAlpha: isEmissive ? 0.08 : 0.18,
      colorBlend: isEmissive ? 0.12 : 0.25,
      blackLift: isEmissive ? 0.09 : 0.15,
      bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.08,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  // Stage 6 (Ch8): Warm lantern-lit Earth Shrine & Xiwei Market storefronts (wx in [830, 1560]) vs rainy Palace Gate / Stone Bridge / West Alley
  if (st === 6 && wx >= 830 && wx <= 1560) {
    return {
      r: isEmissive ? 0.90 : 0.75,
      g: isEmissive ? 0.84 : 0.72,
      b: isEmissive ? 0.74 : 0.69,
      veilColor: [56, 54, 52],
      veilAlpha: isEmissive ? 0.08 : 0.16,
      colorBlend: isEmissive ? 0.12 : 0.22,
      blackLift: isEmissive ? 0.09 : 0.14,
      bottomAo: (isEmissive ? 0.15 : 0.26) * aoMult,
      topRimAlpha: isEmissive ? 0.04 : 0.06,
      warmth: isEmissive ? 0 : (opts.warmth ?? 0),
      lightSide: opts.lightSide ?? 0,
    };
  }

  return {
    r: isEmissive ? 0.88 : 0.65,
    g: isEmissive ? 0.83 : 0.71,
    b: isEmissive ? 0.74 : 0.79,
    veilColor: [44, 58, 70],
    veilAlpha: isEmissive ? 0.08 : 0.18,
    colorBlend: isEmissive ? 0.12 : 0.25,
    blackLift: isEmissive ? 0.09 : 0.15,
    bottomAo: (isEmissive ? 0.16 : 0.28) * aoMult,
    topRimAlpha: isEmissive ? 0.04 : 0.08,
    warmth: isEmissive ? 0 : (opts.warmth ?? 0),
    lightSide: opts.lightSide ?? 0,
  };
}

function drawGroundHorizonMist(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.fxQuality === 'low') return;
  const dawn = isDawnScene(g);
  const strength = g.fxQuality === 'high' ? 1.0 : 0.72;
  const mistTop = 385;
  const mistBot = 574;

  ctx.save();
  const grad = ctx.createLinearGradient(0, mistTop, 0, mistBot);
  if (g.spirit) {
    grad.addColorStop(0, 'rgba(30, 88, 98, 0)');
    grad.addColorStop(0.45, `rgba(42, 112, 122, ${0.12 * strength})`);
    grad.addColorStop(0.82, `rgba(24, 66, 78, ${0.09 * strength})`);
    grad.addColorStop(1, 'rgba(14, 34, 46, 0)');
  } else if (dawn) {
    grad.addColorStop(0, 'rgba(155, 160, 165, 0)');
    grad.addColorStop(0.5, `rgba(146, 150, 156, ${0.08 * strength})`);
    grad.addColorStop(1, 'rgba(120, 126, 134, 0)');
  } else {
    const ch4Boost = g.visualStage() === 4 ? 1.35 : 1.0;
    grad.addColorStop(0, 'rgba(54, 72, 86, 0)');
    grad.addColorStop(0.42, `rgba(60, 78, 92, ${0.11 * strength * ch4Boost})`);
    grad.addColorStop(0.78, `rgba(38, 52, 64, ${0.08 * strength * ch4Boost})`);
    grad.addColorStop(1, 'rgba(20, 30, 40, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, mistTop, VIEW_W, mistBot - mistTop);

  // Slow drifting low-courtyard mist ribbons
  if (!g.reducedMotion) {
    const count = g.fxQuality === 'high' ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const mx = posMod(g.fxTime * (7.0 + i * 2.4) + i * 370.0 - g.camX * 0.4, VIEW_W + 460) - 230;
      const my = 468 + (i % 2) * 34 + Math.sin(g.fxTime * 0.45 + i * 2.1) * 8;
      const rw = 240 + i * 38;
      const rh = 34 + (i % 2) * 10;
      const rg = ctx.createRadialGradient(mx, my, 12, mx, my, rw);
      const col = g.spirit
        ? `rgba(64, 152, 158, ${0.065 * strength})`
        : dawn
          ? `rgba(170, 174, 178, ${0.05 * strength})`
          : `rgba(88, 108, 122, ${0.06 * strength})`;
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(60, 78, 92, 0)');
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, rh / rw);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, rw, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

interface ShadowOptions {
  lightSide?: -1 | 0 | 1;
  warmth?: 0 | 1 | 2;
  lift?: number;
  aspectMult?: number;
  bgTint?: [number, number, number];
}

interface GroundLightShadowState {
  baselineY: number;
  baselineDeltaY: number;
  shadowY: number;
  lift: number;
  occlusion: number;
  shadowOpacity: number;
  lightOpacity: number;
  bgR: number;
  bgG: number;
  bgB: number;
  bgLuma: number;
}

const WALL_MOUNTED_OBJECTS = new Set(['doorring', 'teasign']);
const TABLETOP_OBJECTS = new Set([
  'sticks',
  'candle',
  'censer',
  'oldcenser',
  'oilpot',
  'cake',
  'everlamp',
  'shrine',
  'riverlamp',
]);
const FOREGROUND_INK_POSTS = [260, 1180, 2140, 3060];

/**
 * Samples the active chapter background layer color & luminance right beneath a world position,
 * matching drawBackground()'s exact aspect-cover projection.
 */
function sampleActiveBackground(
  g: YexunEngine,
  worldX: number,
  screenY: number,
): { r: number; g: number; b: number; luma: number } {
  const ch = g.visualStage();
  const sp = g.spirit;
  let file = sp ? 'bg_spirit.webp' : 'bg_realm.webp';
  let targetW = 1280;
  let panelCx = 640;

  if (ch === 3) {
    if (worldX < 1280) {
      file = sp ? 'bg3a_spirit.webp' : 'bg3a_realm.webp';
      panelCx = 640;
    } else {
      file = sp ? 'bg3b_spirit.webp' : 'bg3b_realm.webp';
      panelCx = 1920;
    }
    targetW = 1280;
  } else if (ch === 2) {
    file = sp ? 'bg2_spirit.webp' : 'bg2_realm.webp';
    targetW = 2560;
    panelCx = 1280;
  } else if (ch === 4) {
    file = sp ? 'bg4_spirit.webp' : 'bg4_realm.webp';
    targetW = 2560;
    panelCx = 1280;
  } else if (ch === 5) {
    file = sp ? 'bg5_spirit.webp' : 'bg5_realm.webp';
    targetW = 3200;
    panelCx = 1600;
  } else if (ch === 6) {
    if (g.chapter === 8 && g.seg6 === 6 && g.flags.update1 && !sp) {
      file = 'bg6_dawn.webp';
    } else {
      file = sp ? 'bg6_spirit.webp' : 'bg6_realm.webp';
    }
    targetW = 3200;
    panelCx = 1600;
  }

  const img = g.assets.get(file);
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const isCh5 = ch === 5;
    const s = Math.max(targetW / img.naturalWidth, VIEW_H / img.naturalHeight);
    const drawW = isCh5 ? targetW : img.naturalWidth * s;
    const drawH = isCh5 ? 860 : img.naturalHeight * s;
    const drawCy = isCh5 ? 376 : 360;
    const normX = clamp((worldX - (panelCx - drawW * 0.5)) / drawW, 0, 1);
    const normY = clamp((screenY - (drawCy - drawH * 0.5)) / drawH, 0, 1);
    const sample = g.assets.sampleBackgroundColor(file, normX, normY);
    if (sample) return sample;
  }

  if (sp) return { r: 0.14, g: 0.28, b: 0.34, luma: 0.25 };
  if (isDawnScene(g)) return { r: 0.44, g: 0.45, b: 0.48, luma: 0.45 };
  return { r: 0.22, g: 0.25, b: 0.29, luma: 0.25 };
}

/**
 * Computes real-time elliptical light-and-shadow anchoring (relative to groundBaselineY)
 * and occlusion-driven opacity adjustments from background layers, foreground parallax
 * silhouettes, architectural step edges, and front-sorted occluding sprites.
 */
function computeGroundLightShadowState(
  g: YexunEngine,
  items: SceneRenderItem[],
  index: number,
): GroundLightShadowState {
  const item = items[index];
  const baselineY = g.groundBaselineY(item.worldX);
  const rawGroundY = item.groundY ?? item.footY;
  const baselineDeltaY = rawGroundY - baselineY;
  const isWallMounted = Boolean(item.isElevated && WALL_MOUNTED_OBJECTS.has(item.id));

  let shadowY = rawGroundY;
  let lift = item.shadowLift ?? 0;
  if (item.isElevated) {
    if (isWallMounted) {
      shadowY = rawGroundY + 4;
      lift = Math.max(lift, 14);
    } else {
      // Overhead/hanging interactive props project their elliptical light-and-shadow onto the Y baseline below
      shadowY = baselineY;
      lift = Math.max(22, baselineY - rawGroundY);
    }
  }

  const bg = sampleActiveBackground(g, item.worldX, shadowY);

  // 1. Background-layer depth & architectural recess occlusion relative to groundBaselineY
  // Props resting flush on painted altars, offering tables, or shrine ledges stay crisp on their tabletop plane
  let bgDepthOcc = 0;
  if (item.isElevated) {
    bgDepthOcc = isWallMounted ? 0.34 : clamp(lift / 360, 0.14, 0.56);
  } else if (baselineDeltaY < -8 && !TABLETOP_OBJECTS.has(item.id)) {
    bgDepthOcc = clamp((-baselineDeltaY - 8) / 145, 0, 0.48);
  }

  // Soften shadow across architectural step/ramp transitions so ellipses never look pasted across drop-offs
  let edgeTransitionOcc = 0;
  const st = g.visualStage();
  if (st === 1 && item.worldX > 290 && item.worldX < 355) {
    edgeTransitionOcc = 0.16;
  } else if (
    (st === 4 &&
      ((item.worldX > 795 && item.worldX < 855) || (item.worldX > 1895 && item.worldX < 1955))) ||
    (st === 6 &&
      ((item.worldX > 1915 && item.worldX < 2025) || (item.worldX > 2305 && item.worldX < 2430)))
  ) {
    edgeTransitionOcc = 0.18;
  }

  // 2. Background-surface shadow-zone occlusion from real-time sampled background luminance
  // Dark recessed areas of the background painting naturally mute cast shadow contrast and bright floor bounce
  const bgLumaOcc = clamp((0.25 - bg.luma) / 0.25, 0, 0.42);

  // 3. Foreground ink parallax pillar occlusion (Stages 2..6 bottom silhouette posts)
  let fgParallaxOcc = 0;
  if (g.fxQuality !== 'low' && st >= 2 && shadowY >= 496) {
    const shift = -(g.camX * 1.18);
    const halfSpan = Math.max(18, item.footW * 0.42);
    for (let pi = 0; pi < FOREGROUND_INK_POSTS.length; pi++) {
      const postX = FOREGROUND_INK_POSTS[pi] + shift;
      const dist = Math.abs(item.footX - postX);
      if (dist < halfSpan + 18) {
        const cover = clamp(1.0 - dist / (halfSpan + 18), 0, 1);
        if (cover > fgParallaxOcc) fgParallaxOcc = cover;
      }
    }
  }

  // 4. Real-time sprite-to-sprite occlusion against all higher-zIndex foreground items
  const probeRx = clamp(item.footW * 0.55, 16, 110);
  const probeLeft = item.footX - probeRx;
  const probeRight = item.footX + probeRx;
  const probeTop = shadowY - 14;
  const probeBot = shadowY + 10;

  let fgSpriteOcc = 0;
  let sharedShadowDamp = 0;

  for (let j = index + 1; j < items.length; j++) {
    const other = items[j];
    if (other.alpha <= 0.12 || other.kind === 'acheng' || other.id === 'zhizao') continue;
    if (other.isElevated && !WALL_MOUNTED_OBJECTS.has(other.id)) continue;

    const m = other.metrics;
    const oLeft = other.cx + ((m ? m.leftX : 0.15) - 0.5) * other.drawW;
    const oRight = other.cx + ((m ? m.rightX : 0.85) - 0.5) * other.drawW;
    const oTop = other.cy + ((m ? m.topY : 0.08) - 0.5) * other.drawH;
    const oBot = other.cy + ((m ? m.bottomY : 0.96) - 0.5) * other.drawH;

    const overlapX = Math.min(probeRight, oRight) - Math.max(probeLeft, oLeft);
    if (overlapX <= 0) continue;
    const overlapY = Math.min(probeBot, oBot) - Math.max(probeTop, oTop);
    if (overlapY <= 0) continue;

    const hFrac = clamp(overlapX / Math.max(1, probeRight - probeLeft), 0, 1);
    const vFrac = clamp(overlapY / Math.max(1, probeBot - probeTop), 0, 1);
    const cover = hFrac * vFrac * other.alpha;

    const zGap = other.zIndex - item.zIndex;
    if (zGap > 36) {
      fgSpriteOcc = Math.min(0.95, fgSpriteOcc + cover * 0.95);
    } else if (zGap >= 0) {
      sharedShadowDamp = Math.min(0.14, sharedShadowDamp + cover * 0.12);
    }
  }

  const occlusion = clamp(
    bgDepthOcc * 0.62 +
      edgeTransitionOcc +
      bgLumaOcc * 0.42 +
      fgParallaxOcc * 0.84 +
      fgSpriteOcc * 0.86,
    0,
    0.92,
  );

  const behindPropDamp =
    item.maskRelation?.relation === 'behind'
      ? clamp(item.maskRelation.proximity * 0.26, 0, 0.26)
      : 0;

  const shadowOpacity = clamp(
    (1.0 - fgSpriteOcc * 0.34) *
      (1.0 - fgParallaxOcc * 0.78) *
      (1.0 - bgLumaOcc * 0.26) *
      (1.0 - edgeTransitionOcc * 0.35) *
      (1.0 - sharedShadowDamp) *
      (1.0 - behindPropDamp),
    item.isElevated ? 0.16 : 0.44,
    1.0,
  );

  const lightOpacity = clamp(
    (1.0 - fgSpriteOcc * 0.82) *
      (1.0 - fgParallaxOcc * 0.88) *
      (1.0 - bgDepthOcc * 0.36) *
      (1.0 - edgeTransitionOcc * 0.35) *
      (0.58 + bg.luma * 0.62),
    0.08,
    1.0,
  );

  return {
    baselineY,
    baselineDeltaY,
    shadowY,
    lift,
    occlusion,
    shadowOpacity,
    lightOpacity,
    bgR: bg.r,
    bgG: bg.g,
    bgB: bg.b,
    bgLuma: bg.luma,
  };
}

/**
 * Computes perspective-responsive elliptical shadow parameters from the object's
 * ground Y coordinate and vertical elevation lift above the ground plane.
 */
function computeYShadowParams(y: number, lift: number, isWater: boolean) {
  const depthT = clamp((y - 380) / 210, 0, 1);
  const perspScale = lerp(0.84, 1.12, depthT);
  const baseAspect = isWater ? lerp(0.14, 0.19, depthT) : lerp(0.17, 0.25, depthT);
  const depthAlpha = lerp(0.76, 1.12, depthT);
  const liftSpread = 1.0 + clamp(lift / 42, 0, 0.58);
  const liftFade = clamp(1.0 - lift / 95, 0.26, 1.0);
  return { perspScale, baseAspect, depthAlpha, liftSpread, liftFade };
}

function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  footW: number,
  strength: number,
  spirit: boolean,
  isWater: boolean,
  alphaMult = 1,
  opts: ShadowOptions = {},
): void {
  if (strength <= 0.01 || alphaMult <= 0.04) return;
  const lift = Math.max(0, opts.lift ?? 0);
  const lightSide = opts.lightSide ?? 0;
  const warmth = opts.warmth ?? 0;
  const { perspScale, baseAspect, depthAlpha, liftSpread, liftFade } = computeYShadowParams(
    y,
    lift,
    isWater,
  );

  const rxOuter = clamp(
    footW * (isWater ? 0.72 : 0.64) * perspScale * liftSpread,
    14,
    148,
  );
  const ryOuter = clamp(rxOuter * baseAspect * (opts.aspectMult ?? 1), 4.5, 26);
  const rxInner = rxOuter * 0.64;
  const ryInner = ryOuter * 0.54;
  // Subtle directional cast away from nearby warm lantern/candle light
  const castDx = -lightSide * rxOuter * (warmth > 0 ? 0.14 : 0.06);
  const warmBoost = 1.0 + warmth * 0.08;
  const effStrength = strength * depthAlpha * liftFade * warmBoost * alphaMult;

  // Harmonize shadow hue & black-point with the local sampled background layer beneath the foot
  const bgTint = opts.bgTint;
  const baseR = bgTint
    ? Math.round(lerp(spirit ? 8 : 10, bgTint[0] * 38, 0.45))
    : spirit
      ? 8
      : 10;
  const baseG = bgTint
    ? Math.round(lerp(spirit ? 20 : 14, bgTint[1] * 40, 0.45))
    : spirit
      ? 20
      : 14;
  const baseB = bgTint
    ? Math.round(lerp(spirit ? 28 : 20, bgTint[2] * 46, 0.45))
    : spirit
      ? 28
      : 20;

  ctx.save();

  // 1. Outer soft elliptical penumbra gradient
  const outerAlpha = clamp((spirit ? 0.28 : 0.40) * effStrength, 0, 0.58);
  ctx.save();
  ctx.translate(x + castDx, y + 1.4);
  ctx.scale(1, ryOuter / rxOuter);
  const gOuter = ctx.createRadialGradient(0, 0, rxOuter * 0.06, 0, 0, rxOuter);
  gOuter.addColorStop(0, `rgba(${baseR}, ${baseG}, ${baseB}, ${outerAlpha})`);
  gOuter.addColorStop(0.55, `rgba(${baseR}, ${baseG}, ${baseB}, ${outerAlpha * 0.50})`);
  gOuter.addColorStop(0.84, `rgba(${baseR}, ${baseG}, ${baseB}, ${outerAlpha * 0.16})`);
  gOuter.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
  ctx.fillStyle = gOuter;
  ctx.beginPath();
  ctx.arc(0, 0, rxOuter, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 2. Inner elliptical ambient-occlusion core directly under the contact foot/base
  const innerAlpha = clamp((spirit ? 0.44 : 0.62) * effStrength, 0, 0.74);
  ctx.save();
  ctx.translate(x + castDx * 0.3, y + 0.4);
  ctx.scale(1, ryInner / rxInner);
  const gInner = ctx.createRadialGradient(0, 0, rxInner * 0.04, 0, 0, rxInner);
  gInner.addColorStop(0, `rgba(${Math.max(0, baseR - 3)}, ${Math.max(0, baseG - 4)}, ${Math.max(0, baseB - 5)}, ${innerAlpha})`);
  gInner.addColorStop(0.62, `rgba(${baseR}, ${baseG}, ${baseB}, ${innerAlpha * 0.48})`);
  gInner.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
  ctx.fillStyle = gInner;
  ctx.beginPath();
  ctx.arc(0, 0, rxInner, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 3. Crisp tight sole/leg-tip contact AO crease eliminating any hovering gap on bright wet flagstones
  if (lift < 8) {
    const creaseRx = Math.max(8, rxInner * 0.84);
    const creaseRy = clamp(ryInner * 0.52, 1.8, 4.8);
    const creaseAlpha = clamp((spirit ? 0.48 : 0.68) * effStrength * (1 - lift / 8), 0, 0.78);
    ctx.save();
    ctx.translate(x + castDx * 0.12, y + 0.2);
    ctx.scale(1, creaseRy / creaseRx);
    const gCrease = ctx.createRadialGradient(0, 0, creaseRx * 0.05, 0, 0, creaseRx);
    gCrease.addColorStop(0, `rgba(${Math.max(0, baseR - 5)}, ${Math.max(0, baseG - 6)}, ${Math.max(0, baseB - 7)}, ${creaseAlpha})`);
    gCrease.addColorStop(0.68, `rgba(${Math.max(0, baseR - 2)}, ${Math.max(0, baseG - 3)}, ${Math.max(0, baseB - 4)}, ${creaseAlpha * 0.45})`);
    gCrease.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
    ctx.fillStyle = gCrease;
    ctx.beginPath();
    ctx.arc(0, 0, creaseRx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws a baseline-anchored elliptical light pool beneath interactive objects & characters,
 * modulating color and opacity in real time with scene occlusion and sampled background tone.
 */
function drawEllipticalFloorLight(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
  state: GroundLightShadowState,
): void {
  if (item.alpha <= 0.05 || state.lightOpacity <= 0.04) return;
  if (item.cx < -220 || item.cx > VIEW_W + 220) return;

  const gy = state.shadowY;
  const { perspScale, baseAspect, liftSpread } = computeYShadowParams(
    gy,
    state.lift,
    item.isWater,
  );
  const breathe = g.reducedMotion
    ? 1.0
    : 0.92 + 0.08 * Math.sin(g.fxTime * 2.1 + (stringHash(item.id) % 11));

  const isSelected = Boolean(item.isInteractive && item.id === g.current);
  const isHovered = Boolean(item.isInteractive && item.id === g.hoverId);
  const isGuide = Boolean(item.isInteractive && g.guideNodeId !== '' && item.id === g.guideNodeId);
  const isEmissive = Boolean(item.isEmissive);

  // 1. Subtle ambient floor glow ONLY for emissive light sources and interactive spirit vessels
  const baseRx = clamp(item.footW * 0.88 * perspScale * liftSpread, 22, 168);
  const baseRy = clamp(baseRx * baseAspect * 1.18, 6, 30);

  let ambR = 0;
  let ambG = 0;
  let ambB = 0;
  let ambAlpha = 0;

  if (g.spirit && item.isInteractive) {
    ambR = lerp(state.bgR, 0.36, 0.45);
    ambG = lerp(state.bgG, 0.86, 0.48);
    ambB = lerp(state.bgB, 0.88, 0.5);
    ambAlpha = 0.14 * breathe;
  } else if (isEmissive) {
    ambR = lerp(state.bgR, 1.0, 0.72);
    ambG = lerp(state.bgG, 0.76, 0.68);
    ambB = lerp(state.bgB, 0.4, 0.62);
    const elevScale = item.isElevated ? 0.72 : 1.0;
    ambAlpha = (item.id === 'incense' ? 0.21 : 0.24) * elevScale * breathe;
  }

  const lightX =
    item.id === 'chest'
      ? item.cx
      : item.id === 'roster'
        ? item.cx - item.drawW * 0.08
        : item.footX;
  const lightY =
    item.id === 'chest'
      ? gy - item.drawH * 0.075
      : item.id === 'bamboo'
        ? gy - item.drawH * 0.055
        : item.id === 'sedanrem'
          ? gy - 5
          : gy + 1.0;

  const finalAmbAlpha = clamp(ambAlpha * state.lightOpacity * item.alpha, 0, 0.34);
  if (finalAmbAlpha > 0.008) {
    ctx.save();
    ctx.translate(lightX, lightY + 0.5);
    ctx.scale(1, baseRy / baseRx);
    const grad = ctx.createRadialGradient(0, 0, baseRx * 0.08, 0, 0, baseRx);
    grad.addColorStop(0, rgba(ambR, ambG, ambB, finalAmbAlpha));
    grad.addColorStop(0.54, rgba(ambR, ambG, ambB, finalAmbAlpha * 0.46));
    grad.addColorStop(1, rgba(ambR, ambG, ambB, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, baseRx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 2. Interactive floor-plane focus / hover / guide elliptical light pool (occlusion-aware)
  if (isSelected || isHovered || isGuide) {
    const focusRx = clamp(baseRx * (isSelected ? 1.12 : 1.02), 26, 178);
    const focusRy = clamp(focusRx * baseAspect * 1.16, 7, 32);
    const [fr, fg, fb] = isGuide
      ? [1.0, 0.82, 0.46]
      : g.spirit
        ? [0.42, 0.96, 0.92]
        : [0.64, 0.92, 0.86];
    const focusAlpha = clamp(
      (isSelected ? 0.28 : isGuide ? 0.25 : 0.18) * breathe * state.lightOpacity * item.alpha,
      0,
      0.38,
    );

    if (focusAlpha > 0.01) {
      ctx.save();
      ctx.translate(lightX, lightY);
      ctx.scale(1, focusRy / focusRx);
      const fgGrad = ctx.createRadialGradient(0, 0, focusRx * 0.12, 0, 0, focusRx);
      fgGrad.addColorStop(0, rgba(fr, fg, fb, focusAlpha));
      fgGrad.addColorStop(0.58, rgba(fr, fg, fb, focusAlpha * 0.42));
      fgGrad.addColorStop(1, rgba(fr, fg, fb, 0));
      ctx.fillStyle = fgGrad;
      ctx.beginPath();
      ctx.arc(0, 0, focusRx, 0, TAU);
      ctx.fill();

      // Delicate perspective floor rim tracing the contact ellipse
      ctx.strokeStyle = rgba(fr, fg, fb, focusAlpha * 0.62);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, focusRx * 0.78, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * Ultra-soft foreground mist/bounce glaze over the bottom 3-6px seam of grounded sprites
 * so feet and bronze/wood bases melt naturally into the painted flagstones instead of looking pasted.
 */
function drawBaseIntegrationGlaze(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
  state: GroundLightShadowState,
): void {
  if (g.fxQuality === 'low' || item.isElevated || item.isTableOnly || !item.hasShadow) return;
  if (item.alpha <= 0.08 || state.lightOpacity <= 0.05) return;

  const gy = state.shadowY;
  const rx = clamp(item.footW * 0.62, 16, 118);
  const ry = clamp(rx * 0.14, 3.2, 11);
  const glazeAlpha = clamp(
    (g.spirit ? 0.085 : 0.05) * state.lightOpacity * item.alpha * (1.0 - state.occlusion * 0.35),
    0,
    0.09,
  );
  if (glazeAlpha <= 0.01) return;

  const gr = g.spirit ? lerp(state.bgR, 0.22, 0.45) : clamp(state.bgR * 0.96, 0, 1);
  const gg = g.spirit ? lerp(state.bgG, 0.56, 0.45) : clamp(state.bgG * 0.98, 0, 1);
  const gb = g.spirit ? lerp(state.bgB, 0.62, 0.45) : clamp(state.bgB * 1.02, 0, 1);

  const glazeX =
    item.id === 'chest'
      ? item.cx
      : item.id === 'roster'
        ? item.cx - item.drawW * 0.08
        : item.footX;
  const glazeY =
    item.id === 'chest'
      ? gy - item.drawH * 0.07
      : item.id === 'bamboo'
        ? gy - item.drawH * 0.055
        : item.id === 'sedanrem'
          ? gy - 5
          : gy - 0.5;

  ctx.save();
  ctx.translate(glazeX, glazeY);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, rgba(gr, gg, gb, glazeAlpha));
  grad.addColorStop(0.68, rgba(gr, gg, gb, glazeAlpha * 0.45));
  grad.addColorStop(1, rgba(gr, gg, gb, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDynamicGroundShadow(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
  state: GroundLightShadowState,
): void {
  const gy = state.shadowY;
  const effAlpha = item.alpha * state.shadowOpacity;
  if (effAlpha <= 0.03) return;

  const sharedOpts: ShadowOptions = {
    lightSide: item.grade?.lightSide ?? 0,
    warmth: item.grade?.warmth ?? 0,
    lift: state.lift,
    bgTint: [state.bgR, state.bgG, state.bgB],
  };

  if (item.isElevated) {
    // Elevated/hanging interactive props cast a wide, soft height-attenuated elliptical shadow onto the baseline
    const elevStrength = item.isEmissive ? 0.34 : 0.48;
    drawContactShadow(
      ctx,
      item.footX,
      gy,
      Math.max(item.footW, item.drawW * 0.62),
      item.shadowStrength * elevStrength,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.08 },
    );
    return;
  }

  if (item.id === 'incense') {
    // Broad elliptical cauldron base shadow + exact pixel-calibrated 3-paw contact ellipses
    drawContactShadow(
      ctx,
      item.cx,
      gy - 3,
      item.drawW * 0.72,
      item.shadowStrength * 0.80,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.04 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.19,
      gy - 5,
      20,
      item.shadowStrength * 1.12,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.76 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.175,
      gy - 5,
      20,
      item.shadowStrength * 1.12,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.76 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.005,
      gy,
      24,
      item.shadowStrength * 1.18,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.76 },
    );
    return;
  }

  if (item.id === 'umbrella') {
    // Grounded oil-paper parasol resting upright on its centered bamboo shaft + soft wide canopy ambient shadow
    drawContactShadow(
      ctx,
      item.cx,
      gy - 2,
      item.drawW * 0.64,
      item.shadowStrength * 0.44,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.92 },
    );
    drawContactShadow(
      ctx,
      item.cx,
      gy,
      14,
      item.shadowStrength * 1.18,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.68 },
    );
    return;
  }

  if (item.id === 'loudspeaker') {
    // Grounded horn loudspeaker: crisp handle-base foot contact + soft elliptical horn-mouth under-shadow
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.16,
      gy - 2,
      item.drawW * 0.56,
      item.shadowStrength * 0.56,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.96 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.165,
      gy,
      20,
      item.shadowStrength * 1.16,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.72 },
    );
    return;
  }

  if (item.id === 'candle') {
    // Pair of brass temple candlesticks resting flush on the wooden offering altar tabletop
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.14,
      gy,
      22,
      item.shadowStrength * 1.12,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.68 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.11,
      gy,
      22,
      item.shadowStrength * 1.12,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.68 },
    );
    return;
  }

  if (item.id === 'sticks') {
    // Cylindrical bamboo fortune-stick tube resting flush on the offering altar tabletop
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.01,
      gy,
      item.drawW * 0.54,
      item.shadowStrength * 1.14,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.66 },
    );
    return;
  }

  if (item.id === 'horse') {
    // Wide elliptical under-barrel shadow + 4 individual hoof contact ellipses on the floor plane
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.02,
      gy - 5,
      item.drawW * 0.72,
      item.shadowStrength * 0.68,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.04 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.23,
      gy - item.drawH * 0.04,
      18,
      item.shadowStrength * 1.04,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.17,
      gy,
      20,
      item.shadowStrength * 1.14,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.13,
      gy - item.drawH * 0.04,
      18,
      item.shadowStrength * 1.04,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.22,
      gy - item.drawH * 0.015,
      20,
      item.shadowStrength * 1.12,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    return;
  }

  if (item.id === 'palanquin') {
    // Heavy elliptical sedan base shadow + subtle pole ground penumbra + carved leg contact ellipses
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.01,
      gy - 4,
      item.drawW * 0.56,
      item.shadowStrength * 0.52,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.88 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.02,
      gy - 5,
      item.drawW * 0.44,
      item.shadowStrength * 0.92,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.08 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.15,
      gy,
      24,
      item.shadowStrength * 1.14,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.08,
      gy,
      24,
      item.shadowStrength * 1.14,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.14,
      gy - item.drawH * 0.04,
      20,
      item.shadowStrength * 1.0,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    return;
  }

  if (item.id === 'drum') {
    // Broad under-stand elliptical AO + 4 splayed wooden stand leg contact ellipses
    drawContactShadow(
      ctx,
      item.cx,
      gy - 6,
      item.drawW * 0.74,
      item.shadowStrength * 0.66,
      g.spirit,
      false,
      effAlpha,
      sharedOpts,
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.27, gy - item.drawH * 0.03, 18, item.shadowStrength * 1.05, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx - item.drawW * 0.04, gy, 20, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.06, gy - item.drawH * 0.07, 16, item.shadowStrength * 0.92, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.27, gy - item.drawH * 0.04, 18, item.shadowStrength * 1.05, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'flag') {
    // Tall bamboo banner planted in a stone/wood pedestal socket at pole X (~35% from left edge)
    const poleX = item.cx - item.drawW * 0.15;
    drawContactShadow(
      ctx,
      poleX,
      gy + 1,
      36,
      item.shadowStrength * 1.08,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.72 },
    );
    return;
  }

  if (item.id === 'minisedan') {
    // Wide bamboo pole penumbra + under-sedan AO + left/right bamboo corner-foot contact ellipses
    drawContactShadow(
      ctx,
      item.cx,
      gy - 3,
      item.drawW * 0.54,
      item.shadowStrength * 0.44,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.85 },
    );
    drawContactShadow(
      ctx,
      item.cx,
      gy - 3,
      item.drawW * 0.34,
      item.shadowStrength * 0.94,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.05 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.145, gy, 20, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.145, gy, 20, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'gong' || item.id === 'deepgong') {
    // Soft under-stand span + pixel-calibrated left/right splayed wooden stand-foot contact ellipses
    drawContactShadow(
      ctx,
      item.cx,
      gy - 4,
      item.drawW * 0.74,
      item.shadowStrength * 0.56,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.90 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.345, gy, 26, item.shadowStrength * 1.16, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.78 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.325, gy, 26, item.shadowStrength * 1.16, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.78 });
    return;
  }

  if (item.id === 'vat') {
    // Heavy round ceramic vat grounded flush on flat base stones
    drawContactShadow(
      ctx,
      item.cx,
      gy - 1.5,
      item.drawW * 0.74,
      item.shadowStrength * 1.06,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.84 },
    );
    return;
  }

  if (item.id === 'censer') {
    // Wide flat carved stone pedestal resting flush on temple shrine floor
    drawContactShadow(
      ctx,
      item.cx,
      gy - 1,
      item.drawW * 0.62,
      item.shadowStrength * 1.08,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.86 },
    );
    return;
  }

  if (item.id === 'paperfig') {
    // Ambient ground AO + pixel-calibrated dual paper-shoe contact ellipses
    drawContactShadow(ctx, item.footX, gy - 2, item.footW * 1.08, item.shadowStrength * 0.72, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx - item.drawW * 0.105, gy, 18, item.shadowStrength * 1.14, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.76 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.065, gy - 0.5, 20, item.shadowStrength * 1.14, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.76 });
    return;
  }

  if (item.id === 'hallcenser') {
    // 4-legged wooden ancestral offering table: broad under-table AO + four grounded leg ellipses
    drawContactShadow(
      ctx,
      item.cx,
      gy - 6,
      item.drawW * 0.88,
      item.shadowStrength * 0.68,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.02 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.391, gy, 24, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.324, gy, 24, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx - item.drawW * 0.33, gy - item.drawH * 0.08, 20, item.shadowStrength * 0.9, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.265, gy - item.drawH * 0.08, 20, item.shadowStrength * 0.9, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'roster') {
    // Straight-on front-elevation wooden archive cabinet with two level front feet + slightly open right door
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.08,
      gy - 1.5,
      item.drawW * 0.78,
      item.shadowStrength * 0.72,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.84 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.432, gy, 20, item.shadowStrength * 1.14, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.273, gy, 20, item.shadowStrength * 1.14, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    // Soft ambient floor shadow beneath the slightly open right cabinet door
    drawContactShadow(ctx, item.cx + item.drawW * 0.39, gy + 0.5, 28, item.shadowStrength * 0.38, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.85 });
    return;
  }

  if (item.id === 'bell') {
    // Carved wooden bell frame resting on two heavy stone plinth feet
    drawContactShadow(
      ctx,
      item.cx,
      gy - 5,
      item.drawW * 0.78,
      item.shadowStrength * 0.52,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.9 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.364, gy, 34, item.shadowStrength * 1.16, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.359, gy, 34, item.shadowStrength * 1.16, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'teatable') {
    // Low 4-legged gongfu tea table grounded on ancestral hall flagstones:
    // broad under-table AO spanning between the 4 legs + exact pixel-calibrated front & back leg contact ellipses
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.01,
      gy - item.drawH * 0.055,
      item.drawW * 0.78,
      item.shadowStrength * 0.92,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 1.15 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.373, gy, 24, item.shadowStrength * 1.24, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.356, gy, 24, item.shadowStrength * 1.24, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    drawContactShadow(ctx, item.cx - item.drawW * 0.278, gy - item.drawH * 0.118, 20, item.shadowStrength * 1.04, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.257, gy - item.drawH * 0.118, 20, item.shadowStrength * 1.04, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.72 });
    return;
  }

  if (item.id === 'oldcenser') {
    // Eye-level antique bronze tripod censer resting flush on the back-hall stone altar ledge
    drawContactShadow(
      ctx,
      item.cx,
      gy - 1,
      item.drawW * 0.74,
      item.shadowStrength * 0.82,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.72 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.305, gy, 15, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx, gy, 17, item.shadowStrength * 1.16, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.305, gy, 15, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'chest') {
    // Heavy damp wooden storage chest in 3/4 perspective: trace its true angled floor footprint
    // so both the short left base edge and long right base edge sit flush on the flagstones
    const w = item.drawW;
    const h = item.drawH;
    const { depthAlpha, liftFade } = computeYShadowParams(gy, state.lift, false);
    const baseStr = item.shadowStrength * depthAlpha * liftFade * effAlpha;
    const baseR = Math.round(lerp(g.spirit ? 14 : 18, state.bgR * 54, 0.56));
    const baseG = Math.round(lerp(g.spirit ? 28 : 26, state.bgG * 58, 0.56));
    const baseB = Math.round(lerp(g.spirit ? 36 : 34, state.bgB * 64, 0.56));

    // Bottom vertices of obj3_chest.webp in screen space (back-left -> front-left -> front-right -> back-right)
    const blX = item.cx - w * 0.455;
    const blY = gy - h * 0.145;
    const flX = item.cx - w * 0.285;
    const flY = gy - 1;
    const frX = item.cx + w * 0.455;
    const frY = gy - h * 0.125;
    const brX = item.cx + w * 0.26;
    const brY = gy - h * 0.24;

    ctx.save();
    // 1. Soft Gaussian-feathered slate penumbra matching the room's lifted black-point
    ctx.shadowColor = `rgba(${baseR}, ${baseG}, ${baseB}, ${clamp((g.spirit ? 0.30 : 0.42) * baseStr, 0, 0.58)})`;
    ctx.shadowBlur = g.fxQuality === 'low' ? 8 : 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2.5;
    ctx.fillStyle = `rgba(${baseR}, ${baseG}, ${baseB}, ${clamp((g.spirit ? 0.24 : 0.34) * baseStr, 0, 0.48)})`;
    ctx.beginPath();
    ctx.moveTo(blX - 3, blY + 1.5);
    ctx.lineTo(flX, flY + 2);
    ctx.lineTo(frX + 3, frY + 1.5);
    ctx.lineTo(brX, brY);
    ctx.closePath();
    ctx.fill();

    // 2. Soft dark contact occlusion seam directly under both visible wood edges (never pitch black)
    ctx.shadowColor = `rgba(${Math.max(0, baseR - 3)}, ${Math.max(0, baseG - 4)}, ${Math.max(0, baseB - 5)}, ${clamp((g.spirit ? 0.34 : 0.46) * baseStr, 0, 0.58)})`;
    ctx.shadowBlur = 5.5;
    ctx.shadowOffsetY = 1;
    ctx.strokeStyle = `rgba(${Math.max(0, baseR - 3)}, ${Math.max(0, baseG - 4)}, ${Math.max(0, baseB - 5)}, ${clamp((g.spirit ? 0.34 : 0.46) * baseStr, 0, 0.58)})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(blX + 2, blY + 1);
    ctx.lineTo(flX, flY + 1);
    ctx.lineTo(frX - 2, frY + 1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (item.id === 'sedanrem') {
    // Collapsed bamboo-and-cloth palanquin frame: continuous low-profile shadow tucked snugly along the bottom rail
    drawContactShadow(
      ctx,
      item.cx,
      gy - 5,
      item.drawW * 0.88,
      item.shadowStrength * 1.08,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.48 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.27,
      gy - 4,
      54,
      item.shadowStrength * 0.82,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.42 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.25,
      gy - 4,
      54,
      item.shadowStrength * 0.82,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.42 },
    );
    return;
  }

  if (item.id === 'bamboo') {
    // Leaning bamboo pole bundle + tipped baskets + ladder feet: anchor each shadow to its actual base height
    const h = item.drawH;
    drawContactShadow(
      ctx,
      item.cx,
      gy - h * 0.065,
      item.drawW * 0.80,
      item.shadowStrength * 0.88,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.68 },
    );
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.27,
      gy - h * 0.065,
      44,
      item.shadowStrength * 0.98,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.52 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.04,
      gy - h * 0.035,
      62,
      item.shadowStrength * 1.02,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.48 },
    );
    drawContactShadow(
      ctx,
      item.cx + item.drawW * 0.34,
      gy - h * 0.095,
      30,
      item.shadowStrength * 0.96,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.54 },
    );
    return;
  }

  if (item.id === 'shrine') {
    // Mossy stone wayside shrine seated flush on the raised stone terrace
    drawContactShadow(
      ctx,
      item.cx,
      gy - 2,
      item.drawW * 0.76,
      item.shadowStrength * 1.08,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.9 },
    );
    return;
  }

  if (item.id === 'sedanrope') {
    // Carrying pole with two heavy coiled hemp rope loops touching down at left/right ends
    drawContactShadow(
      ctx,
      item.cx,
      gy - 4,
      item.drawW * 0.72,
      item.shadowStrength * 0.36,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.7 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.423, gy, 32, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.424, gy, 32, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'papercargo') {
    // Bamboo-strip bundle on left + stacked colored paper sheets on right
    drawContactShadow(
      ctx,
      item.cx,
      gy - 4,
      item.drawW * 0.74,
      item.shadowStrength * 0.38,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.7 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.32, gy - 1, 46, item.shadowStrength * 1.08, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.34, gy, 44, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'riverlamp') {
    // Round flat iron lantern base resting squarely atop the bridge railing post cap
    drawContactShadow(
      ctx,
      item.cx,
      gy - 1,
      item.drawW * 0.64,
      item.shadowStrength * 1.05,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.78 },
    );
    return;
  }

  if (item.id === 'sedannew') {
    // Newly crafted white paper sedan resting under the river pier pavilion
    drawContactShadow(
      ctx,
      item.cx,
      gy - 3,
      item.drawW * 0.44,
      item.shadowStrength * 0.88,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.96 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.14, gy, 18, item.shadowStrength * 1.1, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.14, gy, 18, item.shadowStrength * 1.1, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'everlamp') {
    // Low 4-legged wooden altar stool holding the antique oil lamp bowl
    drawContactShadow(
      ctx,
      item.cx,
      gy - 2,
      item.drawW * 0.34,
      item.shadowStrength * 0.85,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.92 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.097, gy, 15, item.shadowStrength * 1.10, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.74 });
    drawContactShadow(ctx, item.cx + item.drawW * 0.111, gy, 15, item.shadowStrength * 1.10, g.spirit, false, effAlpha, { ...sharedOpts, aspectMult: 0.74 });
    return;
  }

  if (item.id === 'oilpot') {
    // Small ceramic oil pot resting on the carved wooden offering table
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.03,
      gy - 1,
      item.drawW * 0.54,
      item.shadowStrength * 1.02,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.84 },
    );
    return;
  }

  if (item.id === 'cake') {
    // Ceramic plate of steaming red-peach kuehs seated on the wooden shelf
    drawContactShadow(
      ctx,
      item.cx,
      gy - 1,
      item.drawW * 0.68,
      item.shadowStrength * 1.02,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.78 },
    );
    return;
  }

  if (item.id === 'porridge') {
    // Wheeled night-porridge vendor pushcart: soft canopy shadow + spoked wheel & front support leg contact
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.04,
      gy - 5,
      item.drawW * 0.72,
      item.shadowStrength * 0.68,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.94 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.15, gy, 42, item.shadowStrength * 1.16, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.17, gy, 24, item.shadowStrength * 1.12, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'gengbang') {
    // Tile-roofed night watchman clapper frame on two grounded wooden posts
    drawContactShadow(
      ctx,
      item.cx,
      gy - 5,
      item.drawW * 0.64,
      item.shadowStrength * 0.48,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.88 },
    );
    drawContactShadow(ctx, item.cx - item.drawW * 0.27, gy, 24, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    drawContactShadow(ctx, item.cx + item.drawW * 0.25, gy, 24, item.shadowStrength * 1.14, g.spirit, false, effAlpha, sharedOpts);
    return;
  }

  if (item.id === 'sign') {
    // Tall slender wooden divination bamboo stick planted upright in flagstones/bridge deck
    drawContactShadow(
      ctx,
      item.cx - item.drawW * 0.04,
      gy,
      Math.max(16, item.drawW * 0.42),
      item.shadowStrength * 1.06,
      g.spirit,
      false,
      effAlpha,
      { ...sharedOpts, aspectMult: 0.82 },
    );
    return;
  }

  // Resolve per-shoe screen-space contact footprints for characters (supports both perspective-staggered
  // standing poses like Xiaoying/Lianshen/Keeper and dynamic multi-frame walk-cycle strides,
  // smoothly crossfading contact weights across walkMix so stopping never snaps shadows in 1 frame).
  let charShoeContacts: { x: number; y: number; w: number; liftPx: number; weight: number }[] | null = null;
  let charAvgX = item.footX;
  let charAvgY = gy;
  let charSpanW = item.footW;
  let charSplitShoes = false;
  if (item.kind === 'char') {
    const facingX = item.facingX ?? 1;
    const contacts: { x: number; y: number; w: number; liftPx: number; weight: number }[] = [];
    const wr = item.walkReflection;
    const walkContacts =
      wr ? g.assets.getWalkFrameFootContacts(wr.file, wr.config.frames)?.[wr.frameIdx] : null;
    const walkMix = wr && walkContacts && walkContacts.length > 0 ? clamp(wr.walkMix, 0, 1) : 0;
    const standMix = 1 - walkMix;

    if (walkMix > 0.02 && wr && walkContacts && walkContacts.length > 0) {
      if (walkContacts.length >= 2) charSplitShoes = true;
      for (let ci = 0; ci < walkContacts.length; ci++) {
        const fc = walkContacts[ci];
        const sx = item.cx + (wr.standTorsoOffsetX + (fc.cx - 0.5) * wr.walkDrawW) * facingX;
        const rawLiftPx = Math.max(0, (wr.config.footYFrac - fc.bottomY) * wr.walkDrawH);
        const sy = gy - rawLiftPx * 0.65;
        const sw = Math.max(13, fc.width * wr.walkDrawW);
        contacts.push({ x: sx, y: sy, w: sw, liftPx: rawLiftPx, weight: walkMix });
      }
    }
    if (standMix > 0.02 && item.metrics?.footContacts && item.metrics.footContacts.length > 0) {
      if (item.metrics.footContacts.length >= 2) charSplitShoes = true;
      const mBot = item.metrics.bottomY;
      const standRootFrac = getCharRigProfile(item.id).rootCenterX ?? 0.5;
      for (let ci = 0; ci < item.metrics.footContacts.length; ci++) {
        const fc = item.metrics.footContacts[ci];
        const sx = item.cx + (fc.cx - standRootFrac) * item.drawW * facingX;
        const sy = gy - Math.max(0, (mBot - fc.bottomY) * item.drawH);
        const sw = Math.max(13, fc.width * item.drawW);
        contacts.push({ x: sx, y: sy, w: sw, liftPx: 0, weight: standMix });
      }
    }
    if (contacts.length > 0) {
      charShoeContacts = contacts;
      let sumXW = 0;
      let sumYW = 0;
      let totalW = 0;
      let minLeft = Infinity;
      let maxRight = -Infinity;
      for (let ci = 0; ci < contacts.length; ci++) {
        const c = contacts[ci];
        const ww = c.w * c.weight;
        sumXW += c.x * ww;
        sumYW += c.y * ww;
        totalW += ww;
        if (c.weight > 0.15) {
          minLeft = Math.min(minLeft, c.x - c.w * 0.5);
          maxRight = Math.max(maxRight, c.x + c.w * 0.5);
        }
      }
      if (totalW > 0) {
        charAvgX = sumXW / totalW;
        charAvgY = sumYW / totalW;
      }
      if (maxRight > minLeft) {
        charSpanW = Math.max(item.footW * 0.85, maxRight - minLeft);
      }
    }
  }

  // Item 2: Soft directional Xuan-ink cast shadow projected away from the nearest dominant scene lamp
  if (item.kind === 'char' && g.fxQuality !== 'low' && !item.isWater) {
    const dirShadow = sampleDominantLightShadow(g, item.worldX, charAvgY, item.id);
    if (dirShadow.strength > 0.04) {
      const castLen = clamp(item.drawH * 0.34 * dirShadow.elongation, 26, 98);
      const castRx = castLen * 0.54;
      const castRy = clamp(charSpanW * 0.15, 4.2, 10.5);
      const castOffsetX = dirShadow.dirX * castRx * 0.64;
      const castOffsetY = clamp(Math.abs(dirShadow.dirX) * 1.4, 0.2, 2.0);
      const castAlpha = clamp(0.19 * dirShadow.strength * effAlpha * (1 - clamp(state.lift / 34, 0, 0.55)), 0, 0.20);
      if (castAlpha > 0.012) {
        ctx.save();
        ctx.translate(charAvgX + castOffsetX, charAvgY + castOffsetY);
        ctx.rotate(dirShadow.dirX * 0.045);
        ctx.scale(1, castRy / Math.max(1, castRx));
        drawCachedRadialGlow(ctx, 0, 0, castRx, 0.03, 0.04, 0.07, castAlpha, 0.52, 0.44);
        ctx.restore();
      }
    }
  }

  if (item.kind === 'char') {
    // Dedicated sole-grounded character contact shadow:
    // anchors a subtle body penumbra across the stance plane plus crisp individual contact pads
    // and sole-to-stone AO creases directly beneath EACH shoe (eliminating floating gaps on
    // wide or perspective-staggered stances and mid-stride walk frames).
    const lift = Math.max(0, state.lift);
    const liftFade = clamp(1.0 - lift / 75, 0.25, 1.0);
    const liftSpread = 1.0 + clamp(lift / 42, 0, 0.45);
    const charFootW = Math.max(32, charSpanW * 1.08);
    const sEff = item.shadowStrength * effAlpha * liftFade;
    const baseR = Math.round(lerp(g.spirit ? 7 : 9, state.bgR * 28, 0.35));
    const baseG = Math.round(lerp(g.spirit ? 18 : 11, state.bgG * 30, 0.35));
    const baseB = Math.round(lerp(g.spirit ? 26 : 15, state.bgB * 34, 0.35));

    // Tier 1: Soft ambient standing-body floor penumbra centered on the true stance plane
    const hasSplitShoes = charSplitShoes;
    const rx1 = clamp(charFootW * (hasSplitShoes ? 0.80 : 0.86) * liftSpread, 24, 52);
    const ry1 = clamp(rx1 * 0.22, 6.0, 10.8);
    const a1 = clamp((g.spirit ? 0.22 : hasSplitShoes ? 0.28 : 0.38) * sEff, 0, 0.46);
    ctx.save();
    ctx.translate(charAvgX, charAvgY + 0.5);
    ctx.scale(1, ry1 / rx1);
    const g1 = ctx.createRadialGradient(0, 0, rx1 * 0.08, 0, 0, rx1);
    g1.addColorStop(0, `rgba(${baseR}, ${baseG}, ${baseB}, ${a1})`);
    g1.addColorStop(0.54, `rgba(${baseR}, ${baseG}, ${baseB}, ${a1 * 0.52})`);
    g1.addColorStop(0.84, `rgba(${baseR}, ${baseG}, ${baseB}, ${a1 * 0.16})`);
    g1.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(0, 0, rx1, 0, TAU);
    ctx.fill();
    ctx.restore();

    const shoeList =
      charShoeContacts && charShoeContacts.length > 0
        ? charShoeContacts
        : [{ x: item.footX, y: gy, w: charFootW * 0.72, liftPx: 0, weight: 1 }];

    for (let si = 0; si < shoeList.length; si++) {
      const shoe = shoeList[si];
      if (shoe.weight <= 0.015) continue;
      const shoeLift = lift + shoe.liftPx;
      const shoeFade = clamp(1.0 - shoe.liftPx / 22, 0.42, 1.0) * shoe.weight;
      const shoeSpread = liftSpread * (1.0 + clamp(shoe.liftPx / 28, 0, 0.32));

      // Tier 2: Shoe-fitted grounded contact pad directly beneath this sole
      const rx2 = clamp(shoe.w * (hasSplitShoes ? 0.78 : 0.72) * shoeSpread, 12, 34);
      const ry2 = clamp(rx2 * (hasSplitShoes ? 0.27 : 0.23), 3.6, 7.0);
      const a2 = clamp((g.spirit ? 0.46 : 0.68) * sEff * shoeFade, 0, 0.78);
      ctx.save();
      ctx.translate(shoe.x, shoe.y + 0.3);
      ctx.scale(1, ry2 / rx2);
      const g2 = ctx.createRadialGradient(0, 0, rx2 * 0.04, 0, 0, rx2);
      g2.addColorStop(0, `rgba(${Math.max(0, baseR - 2)}, ${Math.max(0, baseG - 3)}, ${Math.max(0, baseB - 4)}, ${a2})`);
      g2.addColorStop(0.48, `rgba(${baseR}, ${baseG}, ${baseB}, ${a2 * 0.84})`);
      g2.addColorStop(0.78, `rgba(${baseR}, ${baseG}, ${baseB}, ${a2 * 0.28})`);
      g2.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(0, 0, rx2, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Tier 3: Crisp sole-to-stone contact AO seam hugging the shoe underside (zero floating gap)
      if (shoeLift < 9) {
        const rx3 = clamp(shoe.w * (hasSplitShoes ? 0.62 : 0.58), 10, 27);
        const ry3 = clamp(rx3 * (hasSplitShoes ? 0.17 : 0.15), 2.2, 4.0);
        const a3 = clamp((g.spirit ? 0.58 : 0.84) * sEff * (1 - shoeLift / 9) * shoe.weight, 0, 0.88);
        ctx.save();
        ctx.translate(shoe.x, shoe.y - 0.2);
        ctx.scale(1, ry3 / rx3);
        const g3 = ctx.createRadialGradient(0, 0, rx3 * 0.04, 0, 0, rx3);
        g3.addColorStop(0, `rgba(${Math.max(0, baseR - 4)}, ${Math.max(0, baseG - 5)}, ${Math.max(0, baseB - 6)}, ${a3})`);
        g3.addColorStop(0.52, `rgba(${Math.max(0, baseR - 3)}, ${Math.max(0, baseG - 4)}, ${Math.max(0, baseB - 5)}, ${a3 * 0.82})`);
        g3.addColorStop(0.82, `rgba(${baseR}, ${baseG}, ${baseB}, ${a3 * 0.24})`);
        g3.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
        ctx.fillStyle = g3;
        ctx.beginPath();
        ctx.arc(0, 0, rx3, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    return;
  }

  drawContactShadow(
    ctx,
    item.footX,
    gy,
    item.footW,
    item.shadowStrength,
    g.spirit,
    item.isWater,
    effAlpha,
    sharedOpts,
  );
}

function drawGroundReflection(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
): void {
  if (!item.hasReflection || !item.grade || !item.metrics || g.fxQuality === 'low') return;
  if (item.cx < -180 || item.cx > VIEW_W + 180) return;

  const wr = item.walkReflection;
  const walkMix = wr ? clamp(wr.walkMix, 0, 1) : 0;
  const standMix = 1 - walkMix;
  const walkRefCanvas =
    wr && walkMix > 0.015
      ? g.assets.getSoftReflection(wr.file, item.grade.r, item.grade.g, item.grade.b)
      : null;
  const standRefCanvas =
    standMix > 0.015 || !walkRefCanvas
      ? g.assets.getSoftReflection(item.file, item.grade.r, item.grade.g, item.grade.b)
      : null;
  if (!walkRefCanvas && !standRefCanvas) return;

  const dawn = isDawnScene(g);
  const sm = clamp(g.spiritMix, 0, 1);
  const qualityScale = g.fxQuality === 'high' ? 1.0 : 0.8;
  const stRef = g.visualStage();
  const chapterWetness =
    stRef === 3 ? 0.74 : stRef === 4 ? 1.16 : dawn ? 0.65 : 1.04;
  const charRefScale = item.kind === 'char' ? 0.48 : 1.0;
  const baseAlpha = (item.isWater ? 0.3 : lerp(0.23, 0.15, sm)) * chapterWetness * qualityScale * charRefScale;
  const refAlpha = clamp(baseAlpha * item.alpha, 0, 0.36);
  if (refAlpha <= 0.01) return;

  const refScaleY = item.isWater ? 0.54 : 0.35;
  // Sync puddle/river shimmer with rainPhase so reflections calm into near-still glass in Spirit Realm
  const rippleX = g.reducedMotion
    ? 0
    : Math.sin(g.rainPhase * (item.isWater ? 2.8 : 2.1) + item.cx * 0.018) *
      (item.isWater ? 3.2 : 1.5);

  const refYOffset =
    item.id === 'chest'
      ? -item.drawH * 0.065
      : item.id === 'bamboo'
        ? -item.drawH * 0.045
        : item.kind === 'char'
          ? -0.5
          : -1;
  const standRefShiftX =
    item.kind === 'char' && getCharRigProfile(item.id).rootCenterX !== undefined
      ? (0.5 - (getCharRigProfile(item.id).rootCenterX ?? 0.5)) * item.drawW
      : 0;
  ctx.save();
  ctx.translate(item.cx + rippleX, item.footY + refYOffset);
  ctx.scale(item.facingX ?? 1, -refScaleY);
  if (wr && walkRefCanvas) {
    if (standRefCanvas && standMix > 0.015) {
      ctx.globalAlpha = refAlpha * standMix;
      ctx.drawImage(
        standRefCanvas,
        -item.drawW * 0.5 + standRefShiftX,
        -item.metrics.bottomY * item.drawH,
        item.drawW,
        item.drawH,
      );
    }
    ctx.globalAlpha = refAlpha * walkMix;
    const cellW = walkRefCanvas.width / wr.config.frames;
    const cellH = walkRefCanvas.height;
    ctx.drawImage(
      walkRefCanvas,
      wr.frameIdx * cellW,
      0,
      cellW,
      cellH,
      wr.standTorsoOffsetX - wr.walkDrawW * 0.5,
      -wr.config.footYFrac * wr.walkDrawH,
      wr.walkDrawW,
      wr.walkDrawH,
    );
  } else if (
    standRefCanvas &&
    item.kind === 'obj' &&
    !g.reducedMotion &&
    SYNCED_REFLECTION_PROPS.has(item.id)
  ) {
    // Item 6: Render localized moving parts (flames, smoke, billowing silk, turning horse neck, curtains)
    // in exact phase sync inside the wet-stone reflection using coarser reflection slices
    ctx.globalAlpha = refAlpha;
    const refDrawX = -item.drawW * 0.5;
    const refDrawY = -item.metrics.bottomY * item.drawH;
    drawLocalizedPropSprite(ctx, g, item, standRefCanvas, true, refDrawX, refDrawY);
  } else if (standRefCanvas) {
    ctx.globalAlpha = refAlpha;
    ctx.drawImage(
      standRefCanvas,
      -item.drawW * 0.5 + standRefShiftX,
      -item.metrics.bottomY * item.drawH,
      item.drawW,
      item.drawH,
    );
  }
  ctx.restore();

  // Subtle horizontal liquid ripple highlights beneath waterborne objects (boat, riverlamp, vat)
  if (item.isWater && g.fxQuality === 'high') {
    const rw = Math.max(26, item.footW * 0.78);
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const sy = item.footY + 6 + k * 7;
      const sx =
        item.cx +
        (g.reducedMotion ? 0 : Math.sin(g.rainPhase * 3.1 + k * 1.9 + item.cx * 0.02) * (3 + k * 1.5));
      const a = (0.14 - k * 0.03) * item.alpha;
      ctx.fillStyle = rgba(lerp(0.95, 0.52, sm), lerp(0.84, 0.94, sm), lerp(0.62, 0.92, sm), a);
      ctx.beginPath();
      ctx.ellipse(sx, sy, rw * (0.45 - k * 0.08), 1.15, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

function postXAtY(
  footX: number,
  footY: number,
  topX: number,
  topY: number,
  y: number,
): number {
  const span = footY - topY;
  if (Math.abs(span) < 0.001) return footX;
  return footX + (topX - footX) * ((footY - y) / span);
}

interface Ch1RackKinematics {
  instability: number;
  windWeight: number;
  windSway: number;
  activeMotion: number;
  extSpring: number;
  beamTiltRad: number;
  beamCenterDx: number;
  beamCenterDy: number;
  leftOuterJointX: number;
  leftOuterJointY: number;
  leftInnerJointX: number;
  leftInnerJointY: number;
  leftBraceBeamX: number;
  leftBraceBeamY: number;
  pillarLeftX: number;
  pillarRightX: number;
  rightUpperJointY: number;
  rightJointX: number;
  rightJointY: number;
  origUpperPillarY: number;
  origPillarY: number;
  hookWorldX: number;
  hookWorldY: number;
  lanternDx: number;
  lanternDy: number;
  crackerTipX: number;
  crackerTipY: number;
  crackerDx: number;
  crackerDy: number;
}

/**
 * Single source of truth for Chapter 1's sabotaged Chaoshan bamboo-scaffolding flower-plaque
 * archway (`潮汕庙埕竹棚花牌大灯架`). Left side is supported by a twin-column cross-braced
 * weathered bamboo scaffolding pier seated in a wide granite counterweight pier (`灯架底座石礅`);
 * right side's double-tier bamboo truss is lashed around the carved opera-stage stone gate pillar
 * by a half-cut multi-strand hemp sling that has visibly slipped downward under the massive weight
 * of the three-peak scalloped flower plaque and bamboo truss.
 * Strictly motionless in calm air; yields gently along a smooth nonlinear wind-gust curve or on
 * external shocks (drum, beam shake, firecrackers).
 */
function computeCh1RackInstability(g: YexunEngine): Ch1RackKinematics {
  const bp = g.npos('beam');
  // Matches OBJ_ART1.beam = ["obj_beam.png", 176.5, 0.968, 0.765, 1.5] (680x376 → 328.0x181.4px)
  // Spans x=840..1168: flower plaque frames the courtyard sky cleanly up to the stone pillar (1117),
  // while the right hemp-bound bamboo beam ends rest squarely on the stone pillar face (1117..1178)
  // without ever poking past into the opera-stage curtain (1180+).
  const drawW = 328.0;
  const drawH = 181.4;
  const beamSpriteY0 = bp.y + 1.5 + 176.5 * (0.5 - 0.765); // 222.73
  const localUpperBeamY = (0.683 - 0.5) * drawH; // +33.20 (upper horizontal bamboo cross-ledger)
  const localLowerBeamY = (0.847 - 0.5) * drawH; // +62.95 (lower horizontal bamboo cross-ledger)
  const localTrussMidY = (0.765 - 0.5) * drawH; // +48.07 (vertical midpoint of bamboo truss)
  const localHookY = (0.968 - 0.5) * drawH; // +84.90 (forged-iron lantern hook curl → y=307.6)

  const localLeftOuterX = (0.084 - 0.5) * drawW; // -136.4 (world X=867.6, left outer truss post)
  const localLeftInnerX = (0.216 - 0.5) * drawW; // -93.2 (world X=910.8, left inner truss post)
  const localLeftMidX = (localLeftOuterX + localLeftInnerX) * 0.5; // -114.8 (world X=889.2)
  const leftMidBaseX = bp.x + localLeftMidX; // 889.2
  const trussMidY0 = beamSpriteY0 + localTrussMidY; // 270.80
  const upperBeamY0 = beamSpriteY0 + localUpperBeamY; // 255.93
  const lowerBeamY0 = beamSpriteY0 + localLowerBeamY; // 285.68

  const pillarLeftX = 1117; // inner-left carved corner of temple opera-stage stone pillar
  const pillarRightX = 1178; // right outer face edge of stone pillar (stops short of red opera curtain)

  // Static precarious droop escalates organically with countdown, drums, shakes, and armed state
  let instability = 0.46;
  if (g.phase === 'playing') {
    instability += clamp((210 - g.remaining) / 210, 0, 1) * 0.26;
  }
  instability += Number(g.flags.drums ?? 0) * 0.08 + Number(g.flags.shakes ?? 0) * 0.2;
  if (Boolean(g.flags.armed)) {
    instability = Math.max(instability, 0.96);
  }
  instability = clamp(instability, 0.46, 1.0);
  const severity = clamp((instability - 0.46) / 0.54, 0, 1);

  // Wind-curve weighting: strictly 0 in calm air (dead-zone), rising smoothly via C1 smoothstep +
  // nonlinear power curve only when a real non-periodic Perlin gust sweeps across the courtyard.
  const breeze = sampleBreezeField(g.breeze, bp.x, trussMidY0, 1.73, g.reducedMotion);
  const rawWind = g.reducedMotion ? 0 : clamp((breeze.gust - 0.06) / 0.44, 0, 1);
  const smoothWind = rawWind * rawWind * (3 - 2 * rawWind);
  const windWeight = Math.pow(smoothWind, 1.35);
  const windSway =
    windWeight === 0
      ? 0
      : windWeight * clamp(breeze.x * 0.62 + breeze.turbulence * 0.38, -1.0, 1.0);

  // External physical shock impulses (drum hits, shaking beam, firecrackers); 0 when untouched
  const beamKin = g.propKinetics?.beam;
  const extExcite = g.reducedMotion || !beamKin ? 0 : clamp(beamKin.excite, 0, 1);
  const extSpring = g.reducedMotion || !beamKin ? 0 : clamp(beamKin.angle, -0.32, 0.32);
  const activeMotion = clamp(Math.max(windWeight, extExcite), 0, 1);

  // Monumental bamboo-truss flower plaque bows slowly & heavily only under wind gusts or shocks
  const dynamicTiltRad =
    windWeight * (0.011 + severity * 0.009) +
    windSway * (0.006 + severity * 0.005) +
    extSpring * 0.32;
  const beamTiltRad = lerp(0.06, 0.108, severity) + dynamicTiltRad;

  // Twin-column bamboo scaffolding pier yields subtly rightward under the slipping archway load
  const leftMidJointX =
    leftMidBaseX + lerp(1.6, 4.4, severity) + windWeight * 0.7 + windSway * 0.5 - extSpring * 2.8;
  const leftMidJointY =
    trussMidY0 + lerp(0.5, 2.0, severity) + windWeight * 0.32 + Math.abs(extSpring) * 0.9;

  const cosT = Math.cos(beamTiltRad);
  const sinT = Math.sin(beamTiltRad);
  const beamCenterX = leftMidJointX - (localLeftMidX * cosT - localTrussMidY * sinT);
  const beamCenterY = leftMidJointY - (localLeftMidX * sinT + localTrussMidY * cosT);
  const beamCenterDx = beamCenterX - bp.x;
  const beamCenterDy = beamCenterY - beamSpriteY0;

  const mapBeam = (lx: number, ly: number) => ({
    x: beamCenterX + lx * cosT - ly * sinT,
    y: beamCenterY + lx * sinT + ly * cosT,
  });

  // Exact structural socket joints tucked cleanly BEHIND obj_beam.webp's bamboo truss
  const leftOuterJoint = mapBeam(localLeftOuterX, localLowerBeamY);
  const leftInnerJoint = mapBeam(localLeftInnerX, localLowerBeamY);
  const leftBraceBeam = mapBeam(-48, localLowerBeamY);
  const rightUpperJoint = mapBeam(116, localUpperBeamY);
  const rightLowerJoint = mapBeam(116, localLowerBeamY);
  const hook = mapBeam(0, localHookY);
  const crackerTip = mapBeam(localLeftOuterX - 10, localLowerBeamY + 4);

  return {
    instability,
    windWeight,
    windSway,
    activeMotion,
    extSpring,
    beamTiltRad,
    beamCenterDx,
    beamCenterDy,
    leftOuterJointX: leftOuterJoint.x,
    leftOuterJointY: leftOuterJoint.y,
    leftInnerJointX: leftInnerJoint.x,
    leftInnerJointY: leftInnerJoint.y,
    leftBraceBeamX: leftBraceBeam.x,
    leftBraceBeamY: leftBraceBeam.y,
    pillarLeftX,
    pillarRightX,
    rightUpperJointY: rightUpperJoint.y,
    rightJointX: rightLowerJoint.x,
    rightJointY: rightLowerJoint.y,
    origUpperPillarY: upperBeamY0 - 1.5,
    origPillarY: lowerBeamY0 - 1.5,
    hookWorldX: hook.x,
    hookWorldY: hook.y,
    lanternDx: hook.x - bp.x,
    lanternDy: hook.y - (beamSpriteY0 + localHookY),
    crackerTipX: crackerTip.x,
    crackerTipY: crackerTip.y,
    crackerDx: crackerTip.x - 874,
    crackerDy: crackerTip.y - (beamSpriteY0 + localLowerBeamY + 4),
  };
}

interface Ch1CollapseState {
  active: boolean;
  t: number;
  buriesAdi: boolean;
  snapT: number;
  fall: number;
  settleY: number;
  pierFold: number;
  beamDx: number;
  beamDy: number;
  beamRot: number;
  lanternDx: number;
  lanternDy: number;
  lanternRot: number;
  crackerDx: number;
  crackerDy: number;
  crackerRot: number;
  adiCrumple: number;
  impactDustT: number;
  wispAlpha: number;
}

/**
 * Computes Chapter 1 bamboo flower-plaque collapse physics when rescue fails (`phase === 'failure'`)
 * or when the archway safely collapses into the empty courtyard on victory (`phase === 'ending'`).
 */
function computeCh1CollapseState(g: YexunEngine): Ch1CollapseState {
  const active =
    g.chapter === 1 &&
    g.ch1CollapseT >= 0.0 &&
    (g.phase === 'failure' ||
      g.phase === 'ending' ||
      g.phase === 'tutorial' ||
      g.phase === 'explore' ||
      g.ch1RewindT >= 0.0);
  if (!active) {
    return {
      active: false,
      t: -1,
      buriesAdi: false,
      snapT: 0,
      fall: 0,
      settleY: 0,
      pierFold: 0,
      beamDx: 0,
      beamDy: 0,
      beamRot: 0,
      lanternDx: 0,
      lanternDy: 0,
      lanternRot: 0,
      crackerDx: 0,
      crackerDy: 0,
      crackerRot: 0,
      adiCrumple: 0,
      impactDustT: -1,
      wispAlpha: 0,
    };
  }
  const t = g.reducedMotion && g.ch1RewindT < 0 ? 1.45 : Math.max(0, g.ch1CollapseT);
  const buriesAdi = Boolean(g.ch1CollapseBuriesAdi);
  const snapT = clamp(t / 0.16, 0, 1);
  const fallRaw = clamp((t - 0.04) / 0.44, 0, 1);
  const fall = Math.pow(fallRaw, 2.2);
  const settleY =
    t > 0.48
      ? -Math.sin(clamp((t - 0.48) / 0.18, 0, 1) * Math.PI) *
        Math.exp(-(t - 0.48) * 10.5) *
        5.2
      : 0;
  const pierFold = Math.pow(clamp((t - 0.08) / 0.4, 0, 1), 1.9);

  const lanternU = clamp((t - 0.08) / 0.38, 0, 1);
  const lanternFall = Math.pow(lanternU, 1.95);
  const lanternRoll =
    t > 0.46
      ? Math.sin(clamp((t - 0.46) / 0.28, 0, 1) * Math.PI) * Math.exp(-(t - 0.46) * 6.5)
      : 0;

  const crackerU = clamp((t - 0.06) / 0.4, 0, 1);
  const adiRaw = buriesAdi ? clamp((t - 0.14) / 0.3, 0, 1) : 0;
  const adiCrumple = adiRaw * adiRaw * (3 - 2 * adiRaw);

  return {
    active: true,
    t,
    buriesAdi,
    snapT,
    fall,
    settleY,
    pierFold,
    beamDx: 12 * fall,
    beamDy: 248 * fall + settleY,
    beamRot: 0.155 * fall + settleY * 0.0035,
    lanternDx: -82 * lanternU - lanternRoll * 7,
    lanternDy: 186 * lanternFall - Math.abs(lanternRoll) * 5.5,
    lanternRot: -0.52 * lanternU - lanternRoll * 0.14,
    crackerDx: -14 * crackerU,
    crackerDy: 188 * Math.pow(crackerU, 2.0),
    crackerRot: 0.36 * crackerU,
    adiCrumple,
    impactDustT: t >= 0.46 ? clamp((t - 0.46) / 1.1, 0, 1) : -1,
    wispAlpha: buriesAdi ? clamp((t - 0.85) / 0.85, 0, 1) : 0,
  };
}

interface Ch2CollapseState {
  active: boolean;
  t: number;
  fall: number;
  signDx: number;
  signDy: number;
  signRot: number;
  impactDustT: number;
}

function computeCh2CollapseState(g: YexunEngine): Ch2CollapseState {
  const active =
    g.chapter === 2 &&
    g.ch2CollapseT >= 0.0 &&
    (g.phase === 'failure' || g.phase === 'ending');
  if (!active) {
    return {
      active: false,
      t: -1,
      fall: 0,
      signDx: 0,
      signDy: 0,
      signRot: 0,
      impactDustT: -1,
    };
  }
  const t = g.reducedMotion ? 1.25 : Math.max(0, g.ch2CollapseT);
  const fallRaw = clamp((t - 0.04) / 0.40, 0, 1);
  const fall = Math.pow(fallRaw, 2.15);
  const bounce =
    t > 0.44
      ? -Math.sin(clamp((t - 0.44) / 0.18, 0, 1) * Math.PI) *
        Math.exp(-(t - 0.44) * 9.5) *
        6.8
      : 0;
  return {
    active: true,
    t,
    fall,
    signDx: -14 * fall,
    signDy: 242 * fall + bounce,
    signRot: -0.15 - 0.33 * fall + bounce * 0.008,
    impactDustT: t >= 0.44 ? clamp((t - 0.44) / 1.05, 0, 1) : -1,
  };
}

/**
 * Draws a mist-veiled, rain-weathered Chaoshan bamboo culm segment (`雨雾老毛竹杆`) whose cool
 * grey-olive palette and soft watercolor contour match obj_beam.webp AFTER scene atmospheric
 * grading so the scaffolding merges organically into the rainy temple courtyard (`入画`).
 */
function drawMatchedBambooSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  spirit: boolean,
  dawn: boolean,
  opts?: { nodeSpacing?: number; warmBounceY?: number },
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(angle);

  // Cool rain-veiled aged-bamboo shading matching graded obj_beam.webp (low-contrast watercolor patina)
  const g = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
  if (spirit) {
    g.addColorStop(0, '#4f7680');
    g.addColorStop(0.35, '#3b5d67');
    g.addColorStop(0.76, '#28434c');
    g.addColorStop(1, '#1c3138');
  } else if (dawn) {
    g.addColorStop(0, '#968f7f');
    g.addColorStop(0.35, '#7e786a');
    g.addColorStop(0.76, '#656156');
    g.addColorStop(1, '#4c4941');
  } else {
    g.addColorStop(0, '#72766f');
    g.addColorStop(0.35, '#5e625c');
    g.addColorStop(0.76, '#4b504c');
    g.addColorStop(1, '#393e3c');
  }

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-0.8, -thickness * 0.5, len + 1.6, thickness, 1.2);
  ctx.fill();

  // Subtle wet rain-sheen highlight along upper culm fiber
  ctx.strokeStyle = spirit ? 'rgba(148, 204, 212, 0.14)' : 'rgba(196, 202, 194, 0.12)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(2, -thickness * 0.2);
  ctx.lineTo(len - 2, -thickness * 0.2);
  ctx.stroke();

  // Soft low-contrast ink-wash edge (no harsh vector black outline!)
  ctx.strokeStyle = spirit ? 'rgba(18, 36, 44, 0.42)' : 'rgba(34, 39, 40, 0.38)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(-0.8, -thickness * 0.5, len + 1.6, thickness, 1.2);
  ctx.stroke();

  // Soft watercolor bamboo internode rings
  const spacing = opts?.nodeSpacing ?? 46;
  for (let d = spacing * 0.72; d < len - 12; d += spacing) {
    ctx.strokeStyle = spirit ? 'rgba(18, 38, 46, 0.44)' : 'rgba(38, 42, 40, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(d, -thickness * 0.5);
    ctx.lineTo(d, thickness * 0.5);
    ctx.stroke();

    ctx.strokeStyle = spirit ? 'rgba(140, 198, 206, 0.18)' : 'rgba(176, 180, 172, 0.18)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(d + 1.3, -thickness * 0.44);
    ctx.lineTo(d + 1.3, thickness * 0.44);
    ctx.stroke();
  }

  // Soft warm lotus-lantern bounce spill on right-facing inner pole in Living Realm
  if (!spirit && !dawn && opts?.warmBounceY !== undefined) {
    const proj = clamp(((opts.warmBounceY - y0) * dy) / (len * len), 0, 1) * len;
    const bounce = ctx.createRadialGradient(proj, 0, 2, proj, 0, 74);
    bounce.addColorStop(0, 'rgba(232, 182, 108, 0.16)');
    bounce.addColorStop(1, 'rgba(232, 182, 108, 0)');
    ctx.fillStyle = bounce;
    ctx.fillRect(Math.max(0, proj - 74), -thickness * 0.5, 148, thickness);
  }

  ctx.restore();
}

/**
 * Draws subtle rain-softened charcoal bamboo-strip cross-lashings (`黑竹篾十字扎结`) at bamboo
 * scaffolding intersections without harsh high-contrast black stamps.
 */
function drawBlackStripCrossTie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  spirit: boolean,
): void {
  const r = size * 0.48;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  const dark = spirit ? 'rgba(22, 42, 50, 0.68)' : 'rgba(38, 42, 41, 0.62)';
  const edge = spirit ? 'rgba(116, 168, 178, 0.24)' : 'rgba(142, 146, 140, 0.22)';

  for (const offset of [-1.1, 1.1]) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-r + offset * 0.35, -r);
    ctx.lineTo(r + offset * 0.35, r);
    ctx.moveTo(r + offset * 0.35, -r);
    ctx.lineTo(-r + offset * 0.35, r);
    ctx.stroke();
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-r + 0.6, -r + 0.5);
  ctx.lineTo(r - 0.6, r - 0.5);
  ctx.moveTo(r - 0.6, -r + 0.5);
  ctx.lineTo(-r + 0.6, r - 0.5);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a small weathered mossy Chaoshan granite socket stone (`老石礅`) beneath a bamboo leg,
 * softly blended into the wet courtyard flagstones.
 */
function drawWeatheredStoneSocket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  width: number,
  height: number,
  spirit: boolean,
): void {
  ctx.save();
  ctx.translate(cx, footY);
  const sg = ctx.createLinearGradient(-width * 0.5, -height, width * 0.5, 0);
  if (spirit) {
    sg.addColorStop(0, '#29444e');
    sg.addColorStop(0.45, '#3b5f6b');
    sg.addColorStop(1, '#1d323a');
  } else {
    sg.addColorStop(0, '#555b59');
    sg.addColorStop(0.42, '#696e6a');
    sg.addColorStop(1, '#3f4544');
  }
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(-width * 0.42, -height);
  ctx.lineTo(width * 0.42, -height);
  ctx.lineTo(width * 0.5, -height * 0.35);
  ctx.lineTo(width * 0.54, 0);
  ctx.lineTo(-width * 0.54, 0);
  ctx.lineTo(-width * 0.5, -height * 0.35);
  ctx.closePath();
  ctx.fill();

  // Soft watercolor edge + subtle weathered granite top bevel
  ctx.strokeStyle = spirit ? 'rgba(18, 36, 44, 0.38)' : 'rgba(38, 43, 43, 0.36)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.strokeStyle = spirit ? 'rgba(136, 198, 206, 0.2)' : 'rgba(186, 190, 184, 0.2)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-width * 0.38, -height + 0.9);
  ctx.lineTo(width * 0.38, -height + 0.9);
  ctx.stroke();

  // Damp moss & rain darkening along bottom stone contact with wet flagstones
  const moss = ctx.createLinearGradient(0, -height * 0.48, 0, 0);
  moss.addColorStop(0, 'rgba(20, 28, 28, 0)');
  moss.addColorStop(1, spirit ? 'rgba(14, 30, 38, 0.48)' : 'rgba(26, 33, 32, 0.46)');
  ctx.fillStyle = moss;
  ctx.fillRect(-width * 0.54, -height * 0.48, width * 1.08, height * 0.48);
  ctx.restore();
}

/**
 * Renders the 1-point perspective Chaoshan 3D bamboo scaffolding pier (`前后立体双排竹棚立架`)
 * planted on the true foreground courtyard ground plane (`footY=568`, matching the right stone
 * gate pillar and Adi's feet), with subtle recessed rear depth legs converging along the scene's
 * vanishing point `(720, 420)`, 3 balanced X-brace bays, twin weathered granite socket stones,
 * and wet flagstone reflections — tucked cleanly BEHIND obj_beam.webp's bamboo truss.
 */
function drawBambooScaffoldPier(
  ctx: CanvasRenderingContext2D,
  outerFootX: number,
  innerFootX: number,
  footY: number,
  outerTopX: number,
  outerTopY: number,
  innerTopX: number,
  innerTopY: number,
  braceTopX: number,
  braceTopY: number,
  spirit: boolean,
  dawn: boolean,
): void {
  // 1-point perspective depth offset receding toward courtyard vanishing point (~720, 420),
  // matching the receding inner-left stone face of the right opera-stage gate pillar!
  const vpX = 720;
  const vpY = 420;
  const depthFrac = 0.115; // ~17px depth recession matching stone pillar side face
  const projectBack = (x: number, y: number) => ({
    x: x + (vpX - x) * depthFrac,
    y: y + (vpY - y) * depthFrac,
  });

  const rearOuterFoot = projectBack(outerFootX, footY);
  const rearInnerFoot = projectBack(innerFootX, footY);
  const rearOuterTop = projectBack(outerTopX, outerTopY);
  const rearInnerTop = projectBack(innerTopX, innerTopY);

  // 0. Soft vertical reflections on rain-wet courtyard flagstones (`湿青石板倒影`)
  ctx.save();
  for (const [fx, fy, w, alpha] of [
    [rearOuterFoot.x, rearOuterFoot.y, 9, 0.13],
    [rearInnerFoot.x, rearInnerFoot.y, 9, 0.13],
    [outerFootX, footY, 12, 0.22],
    [innerFootX, footY, 12, 0.22],
  ] as const) {
    const reflGrad = ctx.createLinearGradient(fx, fy + 2, fx, fy + 40);
    reflGrad.addColorStop(
      0,
      spirit
        ? `rgba(36, 68, 78, ${(alpha * 1.05).toFixed(2)})`
        : `rgba(42, 48, 48, ${alpha.toFixed(2)})`,
    );
    reflGrad.addColorStop(1, 'rgba(42, 48, 48, 0)');
    ctx.fillStyle = reflGrad;
    ctx.fillRect(fx - w * 0.5, fy + 2, w, 38);
  }
  ctx.restore();

  // Contact shadows beneath recessed rear stones & foreground granite socket stones
  drawContactShadow(ctx, rearOuterFoot.x, rearOuterFoot.y + 1, 22, 0.52, spirit, false, 1);
  drawContactShadow(ctx, rearInnerFoot.x, rearInnerFoot.y + 1, 22, 0.52, spirit, false, 1);
  drawContactShadow(ctx, outerFootX, footY + 1, 32, 0.8, spirit, false, 1);
  drawContactShadow(ctx, innerFootX, footY + 1, 32, 0.8, spirit, false, 1);

  const outerXAt = (y: number) => postXAtY(outerFootX, footY, outerTopX, outerTopY, y);
  const innerXAt = (y: number) => postXAtY(innerFootX, footY, innerTopX, innerTopY, y);

  // 3 authentic structural scaffolding bays spanning the full ~282px height (y=286..568)
  const rungY0 = Math.round(lerp(innerTopY, footY, 0.2));
  const rungY1 = Math.round(lerp(innerTopY, footY, 0.45));
  const rungY2 = Math.round(lerp(innerTopY, footY, 0.7));
  const rungY3 = Math.round(lerp(innerTopY, footY, 0.92));

  // 1. Recessed 3D rear depth scaffolding legs & perspective side-ties (slightly dimmer & thinner for aerial depth)
  ctx.save();
  ctx.globalAlpha = 0.72;
  drawMatchedBambooSegment(
    ctx,
    rearOuterFoot.x,
    rearOuterFoot.y - 4,
    rearOuterTop.x,
    rearOuterTop.y,
    6.4,
    spirit,
    dawn,
    { nodeSpacing: 44 },
  );
  drawMatchedBambooSegment(
    ctx,
    rearInnerFoot.x,
    rearInnerFoot.y - 4,
    rearInnerTop.x,
    rearInnerTop.y,
    6.4,
    spirit,
    dawn,
    { nodeSpacing: 44 },
  );
  // Perspective front-to-back horizontal depth ties (`纵深横档`) converging strictly toward VP (720, 420)
  drawMatchedBambooSegment(ctx, rearOuterTop.x, rearOuterTop.y, rearInnerTop.x, rearInnerTop.y, 4.8, spirit, dawn, {
    nodeSpacing: 36,
  });
  drawMatchedBambooSegment(ctx, rearOuterTop.x, rearOuterTop.y, outerTopX, outerTopY, 4.8, spirit, dawn, {
    nodeSpacing: 36,
  });
  drawMatchedBambooSegment(ctx, rearInnerTop.x, rearInnerTop.y, innerTopX, innerTopY, 4.8, spirit, dawn, {
    nodeSpacing: 36,
  });
  for (const ry of [rungY0, rungY1, rungY2, rungY3]) {
    const fOut = { x: outerXAt(ry), y: ry };
    const fIn = { x: innerXAt(ry), y: ry };
    const bOut = projectBack(fOut.x, fOut.y);
    const bIn = projectBack(fIn.x, fIn.y);
    drawMatchedBambooSegment(ctx, bOut.x, bOut.y, fOut.x, fOut.y, 4.8, spirit, dawn, { nodeSpacing: 36 });
    drawMatchedBambooSegment(ctx, bIn.x, bIn.y, fIn.x, fIn.y, 4.8, spirit, dawn, { nodeSpacing: 36 });
  }
  drawWeatheredStoneSocket(ctx, rearOuterFoot.x, rearOuterFoot.y, 19, 10, spirit);
  drawWeatheredStoneSocket(ctx, rearInnerFoot.x, rearInnerFoot.y, 19, 10, spirit);
  ctx.restore();

  // 2. Front-plane diagonal X-bracing (`剪刀交叉斜撑`) inside all 3 structural bays
  const bays: Array<[number, number]> = [
    [rungY0, rungY1],
    [rungY1, rungY2],
    [rungY2, rungY3],
  ];
  for (const [ya, yb] of bays) {
    drawMatchedBambooSegment(ctx, outerXAt(ya), ya, innerXAt(yb), yb, 5.1, spirit, dawn, {
      nodeSpacing: 44,
    });
    drawMatchedBambooSegment(ctx, innerXAt(ya), ya, outerXAt(yb), yb, 5.1, spirit, dawn, {
      nodeSpacing: 44,
    });
  }

  // 3. Inner diagonal bamboo knee-brace tucking cleanly BEHIND the overhead lower bamboo crossbeam
  const braceBaseY = rungY0 + 6;
  const braceBaseX = innerXAt(braceBaseY);
  drawMatchedBambooSegment(ctx, braceBaseX, braceBaseY, braceTopX, braceTopY, 6.2, spirit, dawn, {
    nodeSpacing: 40,
  });

  // 4. Twin primary foreground aged-bamboo columns terminating seamlessly BEHIND obj_beam.webp's truss
  drawMatchedBambooSegment(ctx, outerFootX, footY - 5, outerTopX, outerTopY, 8.0, spirit, dawn, {
    nodeSpacing: 46,
  });
  drawMatchedBambooSegment(ctx, innerFootX, footY - 5, innerTopX, innerTopY, 8.0, spirit, dawn, {
    nodeSpacing: 46,
    warmBounceY: 365,
  });

  // 5. Front horizontal bamboo cross-ledgers (`横档`) & compact rain-softened bamboo-strip cross-ties
  for (const ry of [rungY0, rungY1, rungY2, rungY3]) {
    const ox = outerXAt(ry);
    const ix = innerXAt(ry);
    drawMatchedBambooSegment(ctx, ox - 4, ry, ix + 4, ry, 5.7, spirit, dawn, { nodeSpacing: 38 });
    drawBlackStripCrossTie(ctx, ox, ry, 8.6, spirit);
    drawBlackStripCrossTie(ctx, ix, ry, 8.6, spirit);
  }

  for (const [ya, yb] of bays) {
    drawBlackStripCrossTie(
      ctx,
      (outerXAt(ya) + innerXAt(yb)) * 0.5,
      (ya + yb) * 0.5,
      6.8,
      spirit,
    );
  }
  drawBlackStripCrossTie(ctx, braceBaseX, braceBaseY, 8.2, spirit);

  // 6. Twin foreground weathered mossy Chaoshan granite socket stones (`双压脚石礅`)
  drawWeatheredStoneSocket(ctx, outerFootX, footY, 24, 13, spirit);
  drawWeatheredStoneSocket(ctx, innerFootX, footY, 24, 13, spirit);
}

/**
 * Renders the splintered & toppled left 3D bamboo scaffolding pier during Chapter 1 collapse:
 * jagged snapped bamboo stumps remain rooted in the mossy granite sockets while the buckled
 * upper cross-braced frame folds down-right beneath the crashing flower plaque.
 */
function drawCollapsedBambooScaffoldPier(
  ctx: CanvasRenderingContext2D,
  outerFootX: number,
  innerFootX: number,
  footY: number,
  outerTopX: number,
  outerTopY: number,
  innerTopX: number,
  innerTopY: number,
  pierFold: number,
  spirit: boolean,
  dawn: boolean,
): void {
  const vpX = 720;
  const vpY = 420;
  const depthFrac = 0.115;
  const projectBack = (x: number, y: number) => ({
    x: x + (vpX - x) * depthFrac,
    y: y + (vpY - y) * depthFrac,
  });

  const rearOuterFoot = projectBack(outerFootX, footY);
  const rearInnerFoot = projectBack(innerFootX, footY);
  const breakOuterY = footY - 68; // y=500
  const breakInnerY = footY - 58; // y=510
  const rearBreakOuter = projectBack(outerFootX + 2, breakOuterY + 6);
  const rearBreakInner = projectBack(innerFootX + 2, breakInnerY + 6);

  // Contact shadows under granite sockets & fallen bamboo frame
  drawContactShadow(ctx, rearOuterFoot.x, rearOuterFoot.y + 1, 22, 0.52, spirit, false, 1);
  drawContactShadow(ctx, rearInnerFoot.x, rearInnerFoot.y + 1, 22, 0.52, spirit, false, 1);
  drawContactShadow(ctx, outerFootX, footY + 1, 32, 0.8, spirit, false, 1);
  drawContactShadow(ctx, innerFootX, footY + 1, 32, 0.8, spirit, false, 1);

  // 1. Rear broken stumps rooted in rear granite sockets
  ctx.save();
  ctx.globalAlpha = 0.72;
  drawMatchedBambooSegment(
    ctx,
    rearOuterFoot.x,
    rearOuterFoot.y - 4,
    rearBreakOuter.x,
    rearBreakOuter.y,
    6.4,
    spirit,
    dawn,
    { nodeSpacing: 44 },
  );
  drawMatchedBambooSegment(
    ctx,
    rearInnerFoot.x,
    rearInnerFoot.y - 4,
    rearBreakInner.x,
    rearBreakInner.y,
    6.4,
    spirit,
    dawn,
    { nodeSpacing: 44 },
  );
  drawWeatheredStoneSocket(ctx, rearOuterFoot.x, rearOuterFoot.y, 19, 10, spirit);
  drawWeatheredStoneSocket(ctx, rearInnerFoot.x, rearInnerFoot.y, 19, 10, spirit);
  ctx.restore();

  // 2. Toppled upper X-braced bamboo frame rotating clockwise from the break joint into the courtyard
  ctx.save();
  const pivotX = (outerFootX + innerFootX) * 0.5 + 8;
  const pivotY = breakInnerY + 4;
  const foldAngle = pierFold * 1.18;
  ctx.translate(pivotX + pierFold * 26, pivotY + pierFold * 32);
  ctx.rotate(foldAngle);
  ctx.translate(-pivotX, -pivotY);

  const upperHeight = Math.max(120, breakOuterY - outerTopY);
  const midY = breakOuterY - upperHeight * 0.48;
  const topY = breakOuterY - upperHeight * 0.92;
  drawMatchedBambooSegment(ctx, outerFootX + 2, breakOuterY, outerTopX, topY, 7.6, spirit, dawn, {
    nodeSpacing: 46,
  });
  drawMatchedBambooSegment(ctx, innerFootX + 2, breakInnerY, innerTopX, topY + 6, 7.6, spirit, dawn, {
    nodeSpacing: 46,
  });
  drawMatchedBambooSegment(ctx, outerFootX - 2, midY, innerFootX + 6, midY, 5.4, spirit, dawn, {
    nodeSpacing: 36,
  });
  drawMatchedBambooSegment(ctx, outerFootX + 2, breakOuterY - 6, innerFootX + 2, midY, 4.9, spirit, dawn, {
    nodeSpacing: 44,
  });
  drawMatchedBambooSegment(ctx, innerFootX + 2, breakInnerY - 6, outerFootX + 2, midY, 4.9, spirit, dawn, {
    nodeSpacing: 44,
  });
  drawBlackStripCrossTie(ctx, outerFootX + 2, midY, 8.2, spirit);
  drawBlackStripCrossTie(ctx, innerFootX + 2, midY, 8.2, spirit);
  ctx.restore();

  // 3. Foreground snapped bamboo stumps (`断茬毛竹桩`) & remaining lowest rung
  drawMatchedBambooSegment(
    ctx,
    outerFootX,
    footY - 5,
    outerFootX + 4 * pierFold,
    breakOuterY,
    8.0,
    spirit,
    dawn,
    { nodeSpacing: 46 },
  );
  drawMatchedBambooSegment(
    ctx,
    innerFootX,
    footY - 5,
    innerFootX + 5 * pierFold,
    breakInnerY,
    8.0,
    spirit,
    dawn,
    { nodeSpacing: 46 },
  );
  const lowRungY = footY - 24;
  drawMatchedBambooSegment(ctx, outerFootX - 3, lowRungY, innerFootX + 3, lowRungY, 5.6, spirit, dawn, {
    nodeSpacing: 36,
  });
  drawBlackStripCrossTie(ctx, outerFootX + 1, lowRungY, 8.4, spirit);
  drawBlackStripCrossTie(ctx, innerFootX + 1, lowRungY, 8.4, spirit);

  // Pale jagged split-bamboo fracture splinters at the broken stump tops
  ctx.save();
  ctx.strokeStyle = spirit ? '#98c2c8' : '#b7ad92';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (const [sx, sy] of [
    [outerFootX + 4 * pierFold, breakOuterY],
    [innerFootX + 5 * pierFold, breakInnerY],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx - 3.5, sy + 2);
    ctx.lineTo(sx - 1.5, sy - 7);
    ctx.moveTo(sx, sy + 1);
    ctx.lineTo(sx + 3.2, sy - 9);
    ctx.moveTo(sx + 2.8, sy + 2);
    ctx.lineTo(sx + 5.5, sy - 4);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Twin foreground mossy granite socket stones
  drawWeatheredStoneSocket(ctx, outerFootX, footY, 24, 13, spirit);
  drawWeatheredStoneSocket(ctx, innerFootX, footY, 24, 13, spirit);
}

/**
 * Draws the Chapter 1 foreground collapse debris & Adi burial scene (`灯架压垮残骸与阿弟被埋`):
 * - Impact rain-mist & wet ash shockwave + flying bamboo splinters at impact (`t = 0.46..1.55s`)
 * - Grounded heavy wreckage shadow, crisscrossed broken bamboo poles & wet dark-crimson cloth fold
 * - When `collapse.buriesAdi`: Adi's dropped coiled hemp rope (`散落麻绳圈`), a heartbreaking peek
 *   of his small dark cloth shoe/hem pinned beneath the bamboo edge, and a faint translucent cyan
 *   spirit wisp (`阿弟的亡魂轻烟`) drifting slowly upward from beneath the rubble.
 * - When `!collapse.buriesAdi`: clean collapsed archway across empty flagstones + severed clean
 *   knife-cut hemp rope resting in the fallen lotus lantern's warm puddle glow.
 */
function drawCh1CollapseDebrisOverlay(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  collapse: Ch1CollapseState,
  dawn: boolean,
): void {
  if (!collapse.active) return;
  const spirit = g.spirit;
  const cx = 1022 - g.camX;
  const floorY = 568;

  ctx.save();

  // 1. Fallen lotus lantern warm amber reflection pool on the rain-wet courtyard stones
  if (collapse.fall > 0.55) {
    const glowAlpha = clamp((collapse.fall - 0.55) / 0.45, 0, 1) * (spirit ? 0.2 : 0.34);
    const lx = 922 - g.camX;
    const ly = 560;
    const flicker = g.reducedMotion ? 1.0 : 0.92 + 0.08 * Math.sin(g.livingClock * 7.4);
    const poolGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly + 4, 72);
    poolGrad.addColorStop(0, `rgba(248, 184, 96, ${(glowAlpha * flicker).toFixed(3)})`);
    poolGrad.addColorStop(0.55, `rgba(222, 138, 62, ${(glowAlpha * 0.42 * flicker).toFixed(3)})`);
    poolGrad.addColorStop(1, 'rgba(180, 100, 44, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4, 72, 22, 0, 0, TAU);
    ctx.fill();
  }

  // 2. Heavy grounded shadow beneath the crashed flower-plaque wreckage (`残骸压地重影`)
  if (collapse.fall > 0.45) {
    const sA = clamp((collapse.fall - 0.45) / 0.55, 0, 1);
    const shadGrad = ctx.createRadialGradient(cx, floorY + 2, 16, cx, floorY + 4, 168);
    shadGrad.addColorStop(0, `rgba(8, 10, 12, ${(0.76 * sA).toFixed(3)})`);
    shadGrad.addColorStop(0.62, `rgba(10, 12, 15, ${(0.44 * sA).toFixed(3)})`);
    shadGrad.addColorStop(1, 'rgba(10, 12, 15, 0)');
    ctx.fillStyle = shadGrad;
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 4, 168, 26, 0.03, 0, TAU);
    ctx.fill();
  }

  // 3. Foreground crisscrossed broken bamboo poles & wet dark-crimson cloth fold pinning the wreckage
  if (collapse.fall > 0.65) {
    const debA = clamp((collapse.fall - 0.65) / 0.35, 0, 1);
    ctx.save();
    ctx.globalAlpha = debA;

    // Draped rain-soaked dark-crimson flower-plaque bunting fold resting over the crushed right pocket
    const drapeX = 1044 - g.camX;
    const drapeGrad = ctx.createLinearGradient(drapeX - 50, 520, drapeX + 48, 574);
    drapeGrad.addColorStop(0, spirit ? 'rgba(56, 76, 84, 0.86)' : 'rgba(96, 44, 42, 0.9)');
    drapeGrad.addColorStop(0.55, spirit ? 'rgba(38, 58, 66, 0.92)' : 'rgba(72, 30, 30, 0.94)');
    drapeGrad.addColorStop(1, spirit ? 'rgba(24, 40, 48, 0.88)' : 'rgba(46, 20, 22, 0.9)');
    ctx.fillStyle = drapeGrad;
    ctx.beginPath();
    ctx.moveTo(drapeX - 48, 530);
    ctx.quadraticCurveTo(drapeX - 10, 522, drapeX + 38, 536);
    ctx.quadraticCurveTo(drapeX + 54, 558, drapeX + 32, 570);
    ctx.quadraticCurveTo(drapeX - 8, 576, drapeX - 44, 566);
    ctx.quadraticCurveTo(drapeX - 58, 550, drapeX - 48, 530);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = spirit ? 'rgba(128, 178, 186, 0.25)' : 'rgba(176, 128, 96, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // If rescue failed with Adi underneath: show a heartbreaking peek of his dark cloth shoe, hem,
    // and outstretched hand peeking from beneath the fallen bamboo truss
    if (collapse.buriesAdi) {
      const shoeX = 1040 - g.camX;
      const shoeY = 571;
      // Wet cloth trouser cuff & small dark cloth shoe peeking from beneath the fallen bamboo truss
      ctx.fillStyle = spirit ? 'rgba(34, 52, 60, 0.92)' : 'rgba(54, 52, 49, 0.95)';
      ctx.beginPath();
      ctx.moveTo(shoeX - 18, shoeY - 6);
      ctx.lineTo(shoeX - 3, shoeY - 8);
      ctx.lineTo(shoeX + 2, shoeY + 2);
      ctx.lineTo(shoeX - 15, shoeY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = spirit ? '#1f333b' : '#242322';
      ctx.beginPath();
      ctx.ellipse(shoeX + 5, shoeY + 1, 10.5, 4.6, 0.16, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 190, 178, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(shoeX + 6, shoeY + 2.4, 9.2, 2.2, 0.16, 0, Math.PI);
      ctx.stroke();

      // Outstretched forearm & pale fingers reaching left toward Xiaoying from beneath the bamboo pole
      const handX = 978 - g.camX;
      const handY = 561;
      // Dark-indigo cuff peeking out of the crimson bunting
      ctx.fillStyle = spirit ? 'rgba(42, 66, 76, 0.92)' : 'rgba(52, 56, 60, 0.94)';
      ctx.beginPath();
      ctx.moveTo(handX + 24, handY - 7);
      ctx.lineTo(handX + 4, handY - 3);
      ctx.lineTo(handX + 6, handY + 6);
      ctx.lineTo(handX + 26, handY + 5);
      ctx.closePath();
      ctx.fill();
      // Pale hand & slightly curled fingers resting on the wet flagstones
      ctx.fillStyle = spirit ? 'rgba(166, 206, 212, 0.86)' : 'rgba(206, 178, 152, 0.92)';
      ctx.beginPath();
      ctx.ellipse(handX - 2, handY + 2, 7.5, 3.8, -0.18, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = spirit ? 'rgba(182, 226, 232, 0.72)' : 'rgba(214, 186, 158, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(handX - 7, handY + 1);
      ctx.lineTo(handX - 13, handY + 2.5);
      ctx.moveTo(handX - 6, handY + 3.2);
      ctx.lineTo(handX - 12, handY + 5.2);
      ctx.moveTo(handX - 4, handY - 0.8);
      ctx.lineTo(handX - 10, handY - 0.2);
      ctx.stroke();
    } else {
      // Empty-courtyard collapse (Adi safe!): severed clean knife-cut hemp rope end lit by lantern
      const cutX = 954 - g.camX;
      const cutY = 564;
      ctx.strokeStyle = spirit ? '#6e9aa0' : '#a49576';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cutX - 24, cutY - 5);
      ctx.quadraticCurveTo(cutX - 8, cutY + 4, cutX + 6, cutY + 1);
      ctx.stroke();
      // Crisp pale-gold gleam on the flat diagonal knife-cut cross-section
      ctx.strokeStyle = spirit ? '#b8f0ea' : '#f2d39c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cutX + 5, cutY - 1.5);
      ctx.lineTo(cutX + 8.5, cutY + 2.8);
      ctx.stroke();
    }

    // Crisscrossed broken bamboo poles & snapped ledger resting heavily in front of the rubble
    const bx = 970 - g.camX;
    drawMatchedBambooSegment(ctx, bx - 44, 540, bx + 152, 567, 7.2, spirit, dawn, {
      nodeSpacing: 46,
    });
    drawMatchedBambooSegment(ctx, bx + 16, 571, bx + 172, 536, 6.2, spirit, dawn, {
      nodeSpacing: 42,
    });
    drawMatchedBambooSegment(ctx, bx - 78, 564, bx + 38, 526, 5.6, spirit, dawn, {
      nodeSpacing: 40,
    });
    drawBlackStripCrossTie(ctx, bx + 78, 557, 8.6, spirit);
    drawBlackStripCrossTie(ctx, bx - 10, 545, 7.6, spirit);
    ctx.restore();
  }

  // 4. Live physics-simulated shattered bamboo shards, wood splinters, torn wet cloth & hemp fibers
  if (g.ch1Shards.length > 0) {
    ctx.save();
    for (const s of g.ch1Shards) {
      const sx = s.x - g.camX;
      const sy = s.y;
      if (sx < -60 || sx > VIEW_W + 60) continue;

      // Subtle wet-stone contact shadow once a shard settles near the ground plane
      if (sy >= s.floorY - 6) {
        drawContactShadow(ctx, sx, s.floorY + 2, Math.max(10, s.len * 0.72), 0.42, spirit, false, 1);
      }

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(s.rot);
      const halfL = s.len * 0.5;
      if (s.kind === 'bamboo') {
        // Aged Chaoshan bamboo pole segment with central nodal ring & pale split fracture ends
        const bg = ctx.createLinearGradient(0, -s.thick * 0.5, 0, s.thick * 0.5);
        bg.addColorStop(0, spirit ? '#799ea6' : '#9b967f');
        bg.addColorStop(0.55, spirit ? '#4e737b' : '#736f5c');
        bg.addColorStop(1, spirit ? '#2d4952' : '#4a473c');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(-halfL, -s.thick * 0.5, s.len, s.thick, 1.5);
        ctx.fill();
        ctx.strokeStyle = spirit ? 'rgba(18, 34, 42, 0.75)' : 'rgba(34, 32, 26, 0.72)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        // Bamboo node ring
        ctx.strokeStyle = spirit ? 'rgba(20, 38, 46, 0.75)' : 'rgba(44, 40, 32, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -s.thick * 0.55);
        ctx.lineTo(0, s.thick * 0.55);
        ctx.stroke();
        // Jagged pale splintered tips
        ctx.strokeStyle = spirit ? '#a4ccd2' : '#c4ba9e';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-halfL, -s.thick * 0.25);
        ctx.lineTo(-halfL - 3.5, 0);
        ctx.moveTo(halfL, s.thick * 0.25);
        ctx.lineTo(halfL + 3.8, -0.8);
        ctx.stroke();
      } else if (s.kind === 'splinter') {
        ctx.fillStyle = spirit ? '#8cb8be' : '#b7aa89';
        ctx.beginPath();
        ctx.moveTo(-halfL, 0);
        ctx.lineTo(-halfL * 0.2, -s.thick * 0.55);
        ctx.lineTo(halfL, 0.3);
        ctx.lineTo(-halfL * 0.15, s.thick * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (s.kind === 'cloth') {
        // Torn rain-soaked dark-crimson flower-plaque bunting strip
        const flutter = g.reducedMotion ? 0 : Math.sin(g.livingClock * 11 + s.x) * 2.2;
        ctx.fillStyle = spirit ? 'rgba(54, 78, 86, 0.88)' : 'rgba(98, 40, 38, 0.92)';
        ctx.beginPath();
        ctx.moveTo(-halfL, -s.thick * 0.45);
        ctx.quadraticCurveTo(0, -s.thick * 0.65 + flutter, halfL, -s.thick * 0.3);
        ctx.lineTo(halfL - 2, s.thick * 0.48);
        ctx.quadraticCurveTo(0, s.thick * 0.32 - flutter * 0.6, -halfL + 1, s.thick * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = spirit ? 'rgba(130, 178, 184, 0.28)' : 'rgba(182, 132, 98, 0.34)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else {
        // Severed hemp strand
        ctx.strokeStyle = spirit ? '#7ea8ae' : '#a89c80';
        ctx.lineWidth = s.thick;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-halfL, -1);
        ctx.quadraticCurveTo(0, 2.2, halfL, -0.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 4b. Multi-wave aerodynamic billowing dust & rain-mist clouds (`层层扬尘`)
  if (g.ch1DustPuffs.length > 0 && !g.reducedMotion) {
    ctx.save();
    for (const p of g.ch1DustPuffs) {
      const u = clamp(p.age / p.life, 0, 1);
      const fadeIn = clamp(u / 0.14, 0, 1);
      const fadeOut = Math.pow(1 - u, 1.35);
      const a = clamp(p.baseAlpha * fadeIn * fadeOut, 0, 0.48);
      if (a <= 0.008) continue;
      const px = p.x - g.camX;
      const py = p.y;
      const dg = ctx.createRadialGradient(px, py, p.r * 0.12, px, py, p.r);
      if (spirit) {
        dg.addColorStop(0, `rgba(148, 198, 206, ${a.toFixed(3)})`);
        dg.addColorStop(0.55, `rgba(116, 166, 176, ${(a * 0.48).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(92, 140, 152, 0)');
      } else if (p.warm) {
        dg.addColorStop(0, `rgba(202, 188, 162, ${a.toFixed(3)})`);
        dg.addColorStop(0.55, `rgba(166, 156, 138, ${(a * 0.46).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(138, 136, 128, 0)');
      } else {
        dg.addColorStop(0, `rgba(182, 182, 174, ${a.toFixed(3)})`);
        dg.addColorStop(0.55, `rgba(146, 150, 146, ${(a * 0.48).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(122, 130, 128, 0)');
      }
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Heartbreaking faint pale-cyan spirit wisp (`阿弟的亡魂轻烟`) rising slowly from beneath the rubble
  if (collapse.wispAlpha > 0.01) {
    const wx = 1044 - g.camX;
    const wyBase = 554;
    const t = g.livingClock;
    const wa = collapse.wispAlpha;

    // Soft pale-cyan glow pooling gently beneath the bamboo gap
    const baseGlow = ctx.createRadialGradient(wx, wyBase, 2, wx, wyBase - 14, 46);
    baseGlow.addColorStop(0, `rgba(142, 224, 226, ${(0.34 * wa).toFixed(3)})`);
    baseGlow.addColorStop(0.55, `rgba(94, 184, 194, ${(0.14 * wa).toFixed(3)})`);
    baseGlow.addColorStop(1, 'rgba(72, 154, 168, 0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath();
    ctx.arc(wx, wyBase - 10, 46, 0, TAU);
    ctx.fill();

    // Two slender curling cyan spirit wisps rising softly into the rain
    for (let strand = 0; strand < 2; strand++) {
      const phase = g.reducedMotion ? strand * 1.4 : t * (1.25 + strand * 0.25) + strand * 1.9;
      const riseH = 74 + strand * 22;
      const wGrad = ctx.createLinearGradient(wx, wyBase, wx, wyBase - riseH);
      wGrad.addColorStop(0, `rgba(166, 238, 236, ${(0.38 * wa).toFixed(3)})`);
      wGrad.addColorStop(0.5, `rgba(124, 214, 220, ${(0.22 * wa).toFixed(3)})`);
      wGrad.addColorStop(1, 'rgba(110, 198, 210, 0)');
      ctx.strokeStyle = wGrad;
      ctx.lineWidth = strand === 0 ? 4.2 : 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx + (strand - 0.5) * 8, wyBase);
      ctx.bezierCurveTo(
        wx + Math.sin(phase) * 14,
        wyBase - riseH * 0.33,
        wx - Math.cos(phase * 0.85) * 16,
        wyBase - riseH * 0.68,
        wx + Math.sin(phase * 0.7 + 1.0) * 10,
        wyBase - riseH,
      );
      ctx.stroke();
    }

    // 4 tiny rising cyan spirit motes
    for (let m = 0; m < 4; m++) {
      const mu = g.reducedMotion ? (m + 0.3) / 4 : posMod(t * 0.38 + m * 0.27, 1);
      const mx = wx + Math.sin(mu * TAU + m * 1.7) * (10 + m * 2.5);
      const my = wyBase - 8 - mu * 98;
      const ma = Math.sin(mu * Math.PI) * 0.62 * wa;
      drawCircleFill(ctx, mx, my, 1.5 + (m % 2) * 0.8, `rgba(176, 246, 242, ${ma.toFixed(3)})`);
    }
  }

  ctx.restore();
}

/**
 * Renders the Chapter 1 three-peak flower-plaque bamboo archway (`obj_beam.webp`) fracturing and
 * collapsing LAYER BY LAYER (`层层倒塌`):
 * - Tier 1 (Bottom double-tier bamboo truss): plunges first (`t=0.03..0.44s`), slamming flattest
 *   across the courtyard and pinning Adi underneath.
 * - Tier 2 (Middle flower-plaque panel): splits along a jagged vertical fracture seam (`u=0.47`),
 *   left & right halves buckling inward at distinct angles (`t=0.09..0.51s`).
 * - Tier 3 (Upper three-peak scalloped crest): crashes down last (`t=0.15..0.60s`) atop the
 *   collapsed truss & mid-panel with a secondary aftershock bounce!
 */
function drawFracturedCh1BeamTiers(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  baseCx: number,
  baseCy: number,
  drawW: number,
  drawH: number,
  baseRot: number,
  collapse: Ch1CollapseState,
  spirit: boolean,
): void {
  const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (srcW <= 0 || srcH <= 0) return;

  const t = collapse.t;
  const tierFall = (delay: number, dur: number, bounceAmp: number) => {
    const raw = clamp((t - delay) / dur, 0, 1);
    const f = Math.pow(raw, 2.15);
    const endT = delay + dur;
    const bounce =
      t > endT
        ? -Math.sin(clamp((t - endT) / 0.18, 0, 1) * Math.PI) *
          Math.exp(-(t - endT) * 10.5) *
          bounceAmp
        : 0;
    return { f, bounce };
  };

  const t1 = tierFall(0.03, 0.41, 5.0); // Bottom bamboo truss (strikes first!)
  const t2L = tierFall(0.08, 0.42, 4.4); // Mid panel left half
  const t2R = tierFall(0.11, 0.42, 5.2); // Mid panel right half (collapses steeper!)
  const t3 = tierFall(0.15, 0.45, 6.2); // Upper 3-peak crest (secondary heavy crash!)

  const drawTierPiece = (
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    dx: number,
    dy: number,
    dRot: number,
    crackFrac: number,
    jaggedEdge: 'none' | 'right' | 'left' | 'bottom',
  ) => {
    const sx = u0 * srcW;
    const sy = v0 * srcH;
    const sw = (u1 - u0) * srcW;
    const sh = (v1 - v0) * srcH;
    const localX = (u0 - 0.5) * drawW;
    const localY = (v0 - 0.5) * drawH;
    const pw = (u1 - u0) * drawW;
    const ph = (v1 - v0) * drawH;
    const pcx = localX + pw * 0.5;
    const pcy = localY + ph * 0.5;

    ctx.save();
    ctx.translate(baseCx + dx, baseCy + dy);
    ctx.rotate(baseRot);
    // Pivot each fractured piece around its own centroid for authentic split-body tumbling
    ctx.translate(pcx, pcy);
    ctx.rotate(dRot);
    ctx.translate(-pcx, -pcy);

    // Jagged fracture clip mask when splitting apart
    if (crackFrac > 0.03 && jaggedEdge !== 'none') {
      ctx.beginPath();
      if (jaggedEdge === 'right') {
        ctx.moveTo(localX - 2, localY - 2);
        ctx.lineTo(localX + pw + 2, localY - 2);
        ctx.lineTo(localX + pw - 5, localY + ph * 0.34);
        ctx.lineTo(localX + pw + 4, localY + ph * 0.68);
        ctx.lineTo(localX + pw - 3, localY + ph + 2);
        ctx.lineTo(localX - 2, localY + ph + 2);
      } else if (jaggedEdge === 'left') {
        ctx.moveTo(localX + 2, localY - 2);
        ctx.lineTo(localX + pw + 2, localY - 2);
        ctx.lineTo(localX + pw + 2, localY + ph + 2);
        ctx.lineTo(localX - 3, localY + ph + 2);
        ctx.lineTo(localX + 4, localY + ph * 0.68);
        ctx.lineTo(localX - 5, localY + ph * 0.34);
      } else {
        ctx.moveTo(localX - 2, localY - 2);
        ctx.lineTo(localX + pw + 2, localY - 2);
        ctx.lineTo(localX + pw + 2, localY + ph - 2);
        ctx.lineTo(localX + pw * 0.72, localY + ph + 4);
        ctx.lineTo(localX + pw * 0.45, localY + ph - 4);
        ctx.lineTo(localX + pw * 0.2, localY + ph + 3);
        ctx.lineTo(localX - 2, localY + ph - 1);
      }
      ctx.closePath();
      ctx.clip();
    }

    ctx.drawImage(img, sx, sy, sw, sh, localX, localY, pw, ph);

    // Subtle pale split-bamboo fracture highlight along the freshly torn edge
    if (crackFrac > 0.08 && jaggedEdge !== 'none') {
      ctx.strokeStyle = spirit
        ? `rgba(154, 210, 214, ${(0.45 * crackFrac).toFixed(3)})`
        : `rgba(202, 188, 152, ${(0.52 * crackFrac).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (jaggedEdge === 'right') {
        ctx.moveTo(localX + pw + 1, localY);
        ctx.lineTo(localX + pw - 5, localY + ph * 0.34);
        ctx.lineTo(localX + pw + 3, localY + ph * 0.68);
        ctx.lineTo(localX + pw - 3, localY + ph);
      } else if (jaggedEdge === 'left') {
        ctx.moveTo(localX + 1, localY);
        ctx.lineTo(localX - 5, localY + ph * 0.34);
        ctx.lineTo(localX + 3, localY + ph * 0.68);
        ctx.lineTo(localX - 3, localY + ph);
      } else {
        ctx.moveTo(localX, localY + ph - 1);
        ctx.lineTo(localX + pw * 0.2, localY + ph + 2);
        ctx.lineTo(localX + pw * 0.45, localY + ph - 3);
        ctx.lineTo(localX + pw * 0.72, localY + ph + 3);
        ctx.lineTo(localX + pw, localY + ph - 1);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  // Draw bottom-to-top stacking order so upper fractured tiers visibly slam DOWN ON TOP of lower wreckage!
  // 1. Bottom double-tier bamboo truss (`v = 0.58..1.00`)
  drawTierPiece(
    0,
    0.58,
    1.0,
    1.0,
    8 * t1.f,
    244 * t1.f + t1.bounce,
    0.15 * t1.f,
    t1.f,
    'none',
  );
  // 2a. Middle scalloped panel — Left fractured wing (`u = 0..0.49, v = 0.31..0.64`)
  drawTierPiece(
    0,
    0.31,
    0.49,
    0.64,
    -6 * t2L.f,
    246 * t2L.f + t2L.bounce,
    0.09 * t2L.f,
    t2L.f,
    'right',
  );
  // 2b. Middle scalloped panel — Right fractured wing buckling steeper over Adi (`u = 0.47..1.0, v = 0.31..0.64`)
  drawTierPiece(
    0.47,
    0.31,
    1.0,
    0.64,
    22 * t2R.f,
    254 * t2R.f + t2R.bounce,
    0.24 * t2R.f,
    t2R.f,
    'left',
  );
  // 3. Upper three-peak scalloped flower-plaque crest crashing down last (`v = 0.00..0.38`)
  drawTierPiece(
    0,
    0.0,
    1.0,
    0.38,
    16 * t3.f,
    264 * t3.f + t3.bounce,
    0.21 * t3.f,
    t3.f,
    'bottom',
  );
}

function drawBambooPole(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  footY: number,
  width: number,
  spirit: boolean,
  dawn: boolean,
  opts?: {
    stoneBase?: boolean;
    warmBounceY?: number;
    topX?: number;
    matchBeamPatina?: boolean;
    noShadow?: boolean;
  },
): void {
  const topX = opts?.topX ?? x;
  const dx = topX - x;
  const dy = topY - footY; // negative (upward)
  const height = Math.max(20, Math.hypot(dx, dy));
  const leanAngle = Math.atan2(dx, -dy);

  // Grounded contact shadow at the pole base
  if (!opts?.noShadow) {
    drawContactShadow(ctx, x, footY, width * (opts?.stoneBase ? 3.8 : 2.8), 0.85, spirit, false, 1);
  }

  ctx.save();
  ctx.translate(x, footY);
  ctx.rotate(leanAngle);

  // Weathered aged-bamboo cylinder shading
  const g = ctx.createLinearGradient(-width * 0.5, 0, width * 0.5, 0);
  if (spirit) {
    g.addColorStop(0, '#26434d');
    g.addColorStop(0.32, '#578791');
    g.addColorStop(0.68, '#3d646f');
    g.addColorStop(1, '#1c333c');
  } else if (dawn) {
    g.addColorStop(0, '#5a5547');
    g.addColorStop(0.32, '#9a917a');
    g.addColorStop(0.68, '#756e5c');
    g.addColorStop(1, '#433f35');
  } else if (opts?.matchBeamPatina) {
    g.addColorStop(0, '#4f5550');
    g.addColorStop(0.34, '#92978c');
    g.addColorStop(0.68, '#737970');
    g.addColorStop(1, '#3c413e');
  } else {
    g.addColorStop(0, '#444139');
    g.addColorStop(0.32, '#827b69');
    g.addColorStop(0.68, '#625d4f');
    g.addColorStop(1, '#312f29');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-width * 0.5, -height, width, height, [2, 2, 0, 0]);
  ctx.fill();

  // Subtle vertical bamboo culm dry-brush fiber highlights
  ctx.strokeStyle = spirit
    ? 'rgba(148, 208, 214, 0.16)'
    : opts?.matchBeamPatina
      ? 'rgba(218, 222, 210, 0.18)'
      : 'rgba(205, 196, 172, 0.14)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-width * 0.16, -height + 3);
  ctx.lineTo(-width * 0.16, -4);
  ctx.stroke();

  // Subtle weathered hollow bamboo top cut rim
  ctx.fillStyle = spirit ? 'rgba(20, 38, 46, 0.72)' : 'rgba(42, 44, 40, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, -height + 1, width * 0.44, 1.5, 0, 0, TAU);
  ctx.fill();

  // Soft ink-wash bamboo internode rings every ~48px
  for (let ny = -height + 34; ny < -18; ny += 48) {
    ctx.fillStyle = spirit
      ? 'rgba(18, 38, 46, 0.52)'
      : opts?.matchBeamPatina
        ? 'rgba(38, 42, 39, 0.44)'
        : 'rgba(34, 31, 25, 0.52)';
    ctx.beginPath();
    ctx.roundRect(-width * 0.55, ny, width * 1.1, 2.1, 1);
    ctx.fill();
    ctx.fillStyle = spirit
      ? 'rgba(148, 206, 214, 0.24)'
      : opts?.matchBeamPatina
        ? 'rgba(210, 214, 202, 0.26)'
        : 'rgba(196, 186, 160, 0.26)';
    ctx.fillRect(-width * 0.48, ny - 1.1, width * 0.96, 1.0);
  }

  // Soft warm lantern bounce spill on the facing side of the bamboo pole in Living Realm
  if (!spirit && !dawn && opts?.warmBounceY !== undefined) {
    const bounceLocalY = opts.warmBounceY - footY;
    const bounceGrad = ctx.createRadialGradient(0, bounceLocalY, 2, 0, bounceLocalY, 72);
    bounceGrad.addColorStop(0, 'rgba(232, 182, 108, 0.18)');
    bounceGrad.addColorStop(1, 'rgba(232, 182, 108, 0)');
    ctx.fillStyle = bounceGrad;
    ctx.fillRect(-width * 0.5, bounceLocalY - 72, width, 144);
  }

  // Wet courtyard moisture & bottom ambient occlusion on lower pole
  const ao = ctx.createLinearGradient(0, -54, 0, 0);
  ao.addColorStop(0, 'rgba(10, 16, 22, 0)');
  ao.addColorStop(1, 'rgba(10, 16, 22, 0.42)');
  ctx.fillStyle = ao;
  ctx.fillRect(-width * 0.55, -54, width * 1.1, 54);
  ctx.restore();

  if (opts?.stoneBase) {
    const bw = width * 2.25;
    const bh = 11;
    const sg = ctx.createLinearGradient(x - bw * 0.5, footY - bh, x + bw * 0.5, footY);
    if (spirit) {
      sg.addColorStop(0, '#2a4650');
      sg.addColorStop(0.45, '#426974');
      sg.addColorStop(1, '#1d323a');
    } else {
      sg.addColorStop(0, '#5a5d5b');
      sg.addColorStop(0.42, '#7b7c74');
      sg.addColorStop(1, '#3b3e3e');
    }
    ctx.save();
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(x - bw * 0.42, footY - bh);
    ctx.lineTo(x + bw * 0.42, footY - bh);
    ctx.lineTo(x + bw * 0.54, footY);
    ctx.lineTo(x - bw * 0.54, footY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHempLashing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spirit: boolean,
  dawn: boolean,
): void {
  // Organic multi-strand crisscrossing hemp cord wrap (soft painterly strokes, no boxy rectangles)
  ctx.save();
  const baseCol = spirit ? '#6c959b' : dawn ? '#a39377' : '#968b74';
  const darkCol = spirit ? 'rgba(22, 42, 50, 0.76)' : 'rgba(38, 34, 28, 0.74)';
  const hiCol = spirit ? 'rgba(168, 218, 224, 0.42)' : 'rgba(218, 210, 186, 0.38)';
  ctx.lineCap = 'round';
  const rx = w * 0.52;
  const ry = h * 0.48;
  for (let i = -1; i <= 1; i++) {
    const off = i * 2.4;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(x - rx + off * 0.4, y - ry + 1 + off * 0.6);
    ctx.lineTo(x + rx + off * 0.4, y + ry + 1 - off * 0.2);
    ctx.moveTo(x + rx - off * 0.4, y - ry + 1 + off * 0.6);
    ctx.lineTo(x - rx - off * 0.4, y + ry + 1 - off * 0.2);
    ctx.stroke();

    ctx.strokeStyle = baseCol;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x - rx + off * 0.4, y - ry + off * 0.6);
    ctx.lineTo(x + rx + off * 0.4, y + ry - off * 0.2);
    ctx.moveTo(x + rx - off * 0.4, y - ry + off * 0.6);
    ctx.lineTo(x - rx - off * 0.4, y + ry - off * 0.2);
    ctx.stroke();
  }
  ctx.strokeStyle = hiCol;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.7, y - ry * 0.6);
  ctx.lineTo(x + rx * 0.7, y - ry * 0.4);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the sabotaged, half-cut heavy hemp sling binding the timber archway crossbeam directly
 * around the carved temple stone gate pillar (`右石柱暗割滑绳`).
 */
function drawStonePillarSlipRope(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  rack: Ch1RackKinematics,
  dawn: boolean,
): void {
  const spirit = g.spirit;
  const pLeft = rack.pillarLeftX - g.camX;
  const pRight = rack.pillarRightX - g.camX;
  const pW = pRight - pLeft;
  const y = rack.rightJointY;
  const upperY = rack.rightUpperJointY;
  const origY = rack.origPillarY;
  const origUpperY = rack.origUpperPillarY;

  // Rain-soaked, mist-muted hemp colors matching obj_beam.webp's weathered rope coils
  const baseCol = spirit ? '#5b8289' : dawn ? '#928771' : '#767264';
  const paleStrand = spirit ? '#98c4cb' : '#aba592';
  const darkCol = spirit ? 'rgba(18, 36, 44, 0.54)' : 'rgba(30, 32, 30, 0.52)';
  // Strictly still in calm air; frayed tails drift gently only under gusts or external shocks
  const sway = g.reducedMotion ? 0 : rack.windSway * 4.2 + rack.extSpring * 6.5;

  ctx.save();

  // 1. Faint weathered dark rope-rub grooves higher up on the stone pillar showing how far the heavy truss slipped
  if (y - origY > 4) {
    for (const rubY of [origUpperY, origY]) {
      const rubGrad = ctx.createLinearGradient(pLeft, rubY, pRight, rubY);
      rubGrad.addColorStop(0, spirit ? 'rgba(16, 32, 40, 0.28)' : 'rgba(34, 34, 30, 0.22)');
      rubGrad.addColorStop(0.5, spirit ? 'rgba(16, 32, 40, 0.14)' : 'rgba(34, 34, 30, 0.12)');
      rubGrad.addColorStop(1, spirit ? 'rgba(16, 32, 40, 0.24)' : 'rgba(34, 34, 30, 0.20)');
      ctx.strokeStyle = rubGrad;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(pLeft + 1, rubY);
      ctx.lineTo(pRight - 1, rubY + 1.2);
      ctx.stroke();
    }

    // Small broken hemp fiber clinging at the old upper anchor spot
    ctx.strokeStyle = baseCol;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pLeft + 2, origUpperY + 1);
    ctx.quadraticCurveTo(pLeft - 2.5, origUpperY + 7, pLeft - 1 + sway * 0.28, origUpperY + 12);
    ctx.stroke();
  }

  // During Chapter 1 collapse, the sabotaged hemp slings have SNAPPED CLEANLY at the knife cut:
  // only slack severed rope tails remain dangling limply down the stone pillar edge!
  const collapse = computeCh1CollapseState(g);
  if (collapse.active) {
    const snap = collapse.snapT;
    const whip = g.reducedMotion ? 0 : Math.sin(snap * Math.PI) * 9.5;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const [anchorY, len] of [
      [origUpperY + 2, 26],
      [origY + 2, 34],
    ] as const) {
      // Remaining severed right-side coils hanging slack against the stone face
      ctx.strokeStyle = baseCol;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(pRight - 2, anchorY);
      ctx.quadraticCurveTo(pLeft + pW * 0.56, anchorY + 4 + snap * 10, pLeft + 10 - whip * 0.5, anchorY + len * snap + 6);
      ctx.stroke();

      // Frayed pale knife-cut tip at the bottom of the dangling severed rope
      ctx.strokeStyle = paleStrand;
      ctx.lineWidth = 1.2;
      const tx = pLeft + 10 - whip * 0.5;
      const ty = anchorY + len * snap + 6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 4.5, ty + 7);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 3.2, ty + 8);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 2. Rain-muted hemp lashing gradient hugging the stone pillar contour (`x = pLeft..pRight`)
  const slingGrad = ctx.createLinearGradient(pLeft, y, pRight, y);
  slingGrad.addColorStop(0, spirit ? '#3d6169' : '#535249');
  slingGrad.addColorStop(0.24, baseCol);
  slingGrad.addColorStop(0.76, baseCol);
  slingGrad.addColorStop(1, spirit ? '#325159' : '#47463e');

  ctx.lineCap = 'round';
  // Upper bamboo crossbeam secondary hemp tie (2 weathered coils)
  for (let s = 0; s < 2; s++) {
    const uyL = upperY - 1.8 + s * 3.3;
    const uyR = upperY + 1.0 + s * 3.1;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pLeft + 1.5, uyL + 1.1);
    ctx.quadraticCurveTo(pLeft + pW * 0.5, (uyL + uyR) * 0.5 + 2.0, pRight - 1.5, uyR + 1.0);
    ctx.stroke();

    ctx.strokeStyle = slingGrad;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(pLeft + 1.5, uyL);
    ctx.quadraticCurveTo(pLeft + pW * 0.5, (uyL + uyR) * 0.5 + 0.9, pRight - 1.5, uyR);
    ctx.stroke();
  }

  // 3. Lower main load-bearing 3-coil weathered hemp sling around the stone pillar
  for (let s = 0; s < 3; s++) {
    const yL = y - 4.2 + s * 3.4;
    const yR = y - 0.6 + s * 3.2;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pLeft + 1.5, yL + 1.2);
    ctx.quadraticCurveTo(pLeft + pW * 0.5, (yL + yR) * 0.5 + 2.2, pRight - 1.5, yR + 1.1);
    ctx.stroke();

    ctx.strokeStyle = slingGrad;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(pLeft + 1.5, yL);
    ctx.quadraticCurveTo(pLeft + pW * 0.5, (yL + yR) * 0.5 + 1.0, pRight - 1.5, yR);
    ctx.stroke();
  }

  // 4. Subtle clean knife-cut slit & parted frayed hemp strands along the stone pillar corner
  //    (natural split fibers instead of any dark square sticker!)
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pLeft + 2.5, y - 5.2);
  ctx.lineTo(pLeft + 6.5, y + 1.8);
  ctx.stroke();

  // Short crisp pale-hemp severed fiber ends curling out of the knife cut
  ctx.strokeStyle = paleStrand;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(pLeft + 1.5, y - 3.6);
  ctx.quadraticCurveTo(pLeft - 2.2, y - 1.8, pLeft - 3.6 + sway * 0.22, y + 1.5);
  ctx.moveTo(pLeft + 4.5, y - 1.5);
  ctx.quadraticCurveTo(pLeft + 7.5, y + 0.5, pLeft + 9.2 + sway * 0.28, y + 4.2);
  ctx.stroke();

  // Splayed, frayed severed hemp tails hanging lightly down along the stone pillar edge
  ctx.strokeStyle = baseCol;
  const tails: Array<[number, number, number, number, number]> = [
    [pLeft + 1.5, y + 2.2, pLeft - 4.5 + sway * 0.45, y + 17, 1.3],
    [pLeft + 4.0, y + 3.0, pLeft + 2.0 + sway * 0.6, y + 22, 1.15],
    [pLeft + 6.8, y + 2.0, pLeft + 10.5 + sway * 0.4, y + 15, 1.05],
  ];
  for (const [x0, y0, x1, y1, lw] of tails) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 - 1.2, (y0 + y1) * 0.5, x1, y1);
    ctx.stroke();
  }

  // Subtle steady cinnabar gleam right along the sharp knife-cut fiber edge when revealed
  const revealCut = Boolean(g.flags.lantern) || Boolean(g.flags.armed) || g.spiritMix > 0.12;
  if (revealCut) {
    const glintAlpha = clamp(
      (Boolean(g.flags.lantern) || Boolean(g.flags.armed) ? 0.58 : 0.34) + rack.activeMotion * 0.18,
      0,
      0.76,
    );
    ctx.strokeStyle = spirit
      ? `rgba(244, 126, 98, ${glintAlpha.toFixed(3)})`
      : `rgba(226, 98, 72, ${glintAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(pLeft + 2.0, y - 4.6);
    ctx.lineTo(pLeft + 6.2, y + 1.2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws falling weathered wood dust specks & subtle severed hemp fibers ONLY when wind gusts
 * or external impacts actively sway the strained Chapter 1 archway (completely quiet in calm air).
 */
function drawCh1RackStressCues(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  rack: Ch1RackKinematics,
): void {
  if (g.reducedMotion || rack.activeMotion <= 0.08) return;

  const spirit = g.spirit;
  const rx = rack.pillarLeftX - g.camX;
  const ry = rack.rightJointY;
  const hx = rack.hookWorldX - g.camX;
  const hy = rack.hookWorldY;
  const cueGain = clamp((rack.activeMotion - 0.08) / 0.65, 0, 1);

  ctx.save();
  const t = g.livingClock;
  const fiberCount = rack.instability > 0.72 ? 5 : 3;
  for (let i = 0; i < fiberCount; i++) {
    const cycle = 2.6 + (i % 3) * 0.75;
    const u = ((t + i * 0.67) % cycle) / cycle;
    const fromRight = i % 3 !== 2;
    const ox = fromRight ? rx + ((i % 2) * 6 - 3) : hx + ((i % 2) * 6 - 3);
    const oy = fromRight ? ry + 8 : hy + 4;
    const fallDist = 66 + (i % 3) * 26;
    const px = ox + u * (rack.windSway * 26 + 4) + Math.sin(u * Math.PI * 1.5 + i * 1.7) * 4.0;
    const py = oy + u * u * fallDist + u * 16;
    const alpha = Math.sin(u * Math.PI) * (0.24 + 0.3 * rack.instability) * cueGain;
    if (alpha <= 0.015) continue;

    ctx.strokeStyle = spirit
      ? `rgba(148, 210, 216, ${alpha.toFixed(3)})`
      : `rgba(210, 194, 158, ${alpha.toFixed(3)})`;
    ctx.fillStyle = ctx.strokeStyle;
    if (i % 2 === 0) {
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(px - 2.2, py - 1.2);
      ctx.quadraticCurveTo(px + 0.5, py + 1.4, px + 2.4, py - 0.6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 1.15, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function pushSupportItems(items: SceneRenderItem[], g: YexunEngine): void {
  const dawn = isDawnScene(g);

  // Ch1: Authentic Chaoshan temple courtyard bamboo-scaffolding flower-plaque archway
  // (`潮汕庙埕竹棚花牌大灯架`): twin-column X-braced bamboo scaffolding pier anchored in a
  // weathered granite base pier (`灯架底座石礅`) on the left, carrying the monumental three-peak
  // scalloped flower plaque & double-tier bamboo truss whose right end is half-cut and slipping
  // down the carved opera-stage stone gate pillar.
  if (g.chapter === 1 && g.nodes.beam) {
    const rack = computeCh1RackInstability(g);
    const outerFootX = 868 - g.camX;
    const innerFootX = 911 - g.camX;
    const midFootX = (outerFootX + innerFootX) * 0.5;
    // Plant on the true foreground courtyard ground plane (y=568), horizontally level with the
    // right opera-stage stone pillar (568..578) and Adi's feet (576) for true 1-point perspective!
    const leftFootY = 568;
    const outerTopX = rack.leftOuterJointX - g.camX;
    const outerTopY = rack.leftOuterJointY;
    const innerTopX = rack.leftInnerJointX - g.camX;
    const innerTopY = rack.leftInnerJointY;

    items.push({
      kind: 'support',
      id: '__support_beam_pole',
      file: '',
      worldX: 889,
      cx: midFootX,
      cy: (innerTopY + leftFootY) * 0.5,
      drawW: 120,
      drawH: leftFootY - innerTopY,
      footX: midFootX,
      footY: leftFootY,
      footW: 72,
      depthLayer: 'object',
      // Sort strictly BEHIND obj_beam.webp (anchorY=566, bias=2), hanging crackers/lantern (566, bias=5),
      // and foreground loudspeaker/umbrella/Adi (footY=576)!
      zIndex: g.computeZIndex(leftFootY, { layer: 'object', anchorY: 564, bias: -6 }),
      rotation: 0,
      alpha: 1,
      scale: 1,
      hasShadow: true,
      shadowStrength: 0.85,
      hasReflection: false,
      isWater: false,
      customDraw: (ctx) => {
        const collapse = computeCh1CollapseState(g);
        if (collapse.active) {
          drawCollapsedBambooScaffoldPier(
            ctx,
            outerFootX,
            innerFootX,
            leftFootY,
            outerTopX,
            outerTopY,
            innerTopX,
            innerTopY,
            collapse.pierFold,
            g.spirit,
            dawn,
          );
          return;
        }

        drawBambooScaffoldPier(
          ctx,
          outerFootX,
          innerFootX,
          leftFootY,
          outerTopX,
          outerTopY,
          innerTopX,
          innerTopY,
          rack.leftBraceBeamX - g.camX,
          rack.leftBraceBeamY,
          g.spirit,
          dawn,
        );

        // Short hemp hanging cord linking the left bamboo cantilever tip to the hanging firecrackers when aloft
        if (g.crackersVis.y < 410 && Math.abs(g.crackersVis.x - 874) < 26) {
          const tipX = rack.crackerTipX - g.camX;
          const tipY = rack.crackerTipY;
          const crX = g.crackersVis.x - g.camX + rack.crackerDx;
          const crTopY = g.crackersVis.y + rack.crackerDy - 62;
          ctx.save();
          ctx.strokeStyle = g.spirit ? 'rgba(104, 152, 160, 0.72)' : 'rgba(136, 132, 118, 0.76)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(crX, crTopY);
          ctx.stroke();
          ctx.restore();
        }
      },
    });

    // Foreground overhead overlay: renders the right stone-pillar half-cut slipping hemp sling
    // (or snapped dangling ends on collapse) and wind-gated falling dust/fibers
    const rightOverlayX = rack.pillarLeftX - g.camX;
    items.push({
      kind: 'support',
      id: '__support_beam_danger_overlay',
      file: '',
      worldX: rack.pillarLeftX,
      cx: rightOverlayX,
      cy: rack.rightJointY,
      drawW: 320,
      drawH: 180,
      footX: rightOverlayX,
      footY: rack.rightJointY,
      footW: 24,
      depthLayer: 'overhead',
      zIndex: g.computeZIndex(rack.rightJointY, { layer: 'overhead', anchorY: 566, bias: 7 }),
      rotation: 0,
      alpha: 1,
      scale: 1,
      hasShadow: false,
      shadowStrength: 0,
      hasReflection: false,
      isWater: false,
      customDraw: (ctx) => {
        drawStonePillarSlipRope(ctx, g, rack, dawn);
        const collapse = computeCh1CollapseState(g);
        if (!collapse.active) {
          drawCh1RackStressCues(ctx, g, rack);
        }
      },
    });

    // Foreground crash debris & Adi burial overlay (sorted strictly IN FRONT OF Adi & fallen beam!)
    const collapse = computeCh1CollapseState(g);
    if (collapse.active) {
      const debrisX = 1022 - g.camX;
      items.push({
        kind: 'support',
        id: '__support_ch1_collapse_debris',
        file: '',
        worldX: 1022,
        cx: debrisX,
        cy: 530,
        drawW: 360,
        drawH: 180,
        footX: debrisX,
        footY: 588,
        footW: 240,
        depthLayer: 'overhead',
        zIndex: g.computeZIndex(588, { layer: 'overhead', anchorY: 588, bias: 8 }),
        rotation: 0,
        alpha: 1,
        scale: 1,
        hasShadow: false,
        shadowStrength: 0,
        hasReflection: false,
        isWater: false,
        customDraw: (ctx) => {
          drawCh1CollapseDebrisOverlay(ctx, g, collapse, dawn);
        },
      });
    }
  }

  // Stage 2 (Ch2): Severed eave rope stub & street splinter/dust debris when Shunxing teahouse signboard crashes
  if (g.chapter === 2) {
    const ch2Col = computeCh2CollapseState(g);
    if (ch2Col.active) {
      const signX = 890 - g.camX;
      if (signX > -220 && signX < VIEW_W + 220) {
        items.push({
          kind: 'support',
          id: '__support_ch2_collapse_debris',
          file: '',
          worldX: 890,
          cx: signX,
          cy: 476,
          drawW: 260,
          drawH: 320,
          footX: signX,
          footY: 586,
          footW: 190,
          depthLayer: 'overhead',
          zIndex: g.computeZIndex(586, { layer: 'overhead', anchorY: 586, bias: 7 }),
          rotation: 0,
          alpha: 1,
          scale: 1,
          hasShadow: false,
          shadowStrength: 0,
          hasReflection: false,
          isWater: false,
          customDraw: (ctx) => {
            ctx.save();
            // 1. Cleanly knife-cut upper hemp rope remnant swaying from the teahouse eave
            const sway = g.reducedMotion ? 0 : Math.sin(ch2Col.t * 7.5) * Math.exp(-ch2Col.t * 1.8) * 5.5;
            ctx.strokeStyle = g.spirit ? 'rgba(134, 212, 214, 0.82)' : 'rgba(198, 168, 114, 0.88)';
            ctx.lineWidth = 3.0;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(signX - 18, 180);
            ctx.quadraticCurveTo(signX - 18 + sway * 0.5, 198, signX - 16 + sway, 214);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(signX + 20, 180);
            ctx.quadraticCurveTo(signX + 20 + sway * 0.4, 196, signX + 22 + sway * 0.8, 210);
            ctx.stroke();

            // 2. Wet cobblestone impact dust, rain splash & dark-lacquer wood splinters once fallen
            if (ch2Col.fall >= 0.92) {
              const dustU = ch2Col.impactDustT >= 0 ? ch2Col.impactDustT : 1.0;
              if (dustU < 1.0 && !g.reducedMotion) {
                const da = (1 - dustU) * (1 - dustU) * 0.52;
                drawGlow(ctx, signX - 12, 478, 54 + dustU * 68, 0.84, 0.76, 0.62, da);
                drawArcStroke(
                  ctx,
                  signX - 12,
                  482,
                  26 + dustU * 74,
                  0,
                  TAU,
                  `rgba(216, 224, 232, ${(da * 0.85).toFixed(3)})`,
                  1.5,
                );
              }
              const splinters: Array<[number, number, number, number]> = [
                [-56, 8, -0.28, 18],
                [-34, 15, 0.42, 14],
                [28, 12, -0.19, 20],
                [52, 6, 0.34, 15],
                [-8, 18, 0.12, 16],
              ];
              ctx.strokeStyle = g.spirit ? 'rgba(92, 156, 166, 0.86)' : 'rgba(78, 52, 34, 0.92)';
              ctx.lineWidth = 2.8;
              for (const [dx, dy, ang, len] of splinters) {
                const sx0 = signX + dx;
                const sy0 = 474 + dy;
                ctx.beginPath();
                ctx.moveTo(sx0, sy0);
                ctx.lineTo(sx0 + Math.cos(ang) * len, sy0 + Math.sin(ang) * len);
                ctx.stroke();
              }
              // Severed lower hemp rope coil beside the fallen signboard
              ctx.strokeStyle = g.spirit ? 'rgba(148, 234, 228, 0.88)' : 'rgba(216, 182, 118, 0.92)';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(signX + 12, 468);
              ctx.quadraticCurveTo(signX + 32, 482, signX + 46, 476);
              ctx.stroke();
            }
            ctx.restore();
          },
        });
      }
    }
  }

  // Stage 4 (Ch4/Ch5) & Stage 6 (Ch8): Weathered bamboo lantern-pole stand (`花灯担`) supporting the hanging lotus lantern
  // (Ch2 hangs directly from the painted wooden bamboo rack in bg2_realm/bg2_spirit)
  if ((g.visualStage() === 4 || g.visualStage() === 6) && g.nodes.lampstand) {
    const lp = g.npos('lampstand');
    const lx = lp.x - g.camX;
    if (lx > -120 && lx < VIEW_W + 120) {
      const poleX = lx - 24;
      const poleTop = lp.y - 54;
      const poleFoot = Math.min(g.groundBaselineY(lp.x - 24) + 4, 580);
      items.push({
        kind: 'support',
        id: '__support_lampstand_pole',
        file: '',
        worldX: lp.x - 24,
        cx: poleX,
        cy: (poleTop + poleFoot) * 0.5,
        drawW: 28,
        drawH: poleFoot - poleTop,
        footX: poleX,
        footY: poleFoot,
        footW: 26,
        depthLayer: 'object',
        zIndex: g.computeZIndex(poleFoot, { layer: 'object', bias: -2 }),
        rotation: 0,
        alpha: 1,
        scale: 1,
        hasShadow: true,
        shadowStrength: 0.90,
        hasReflection: false,
        isWater: false,
        customDraw: (ctx) => {
          drawBambooPole(ctx, poleX, poleTop, poleFoot, 8, g.spirit, dawn);

          // Short horizontal bamboo arm extending from pole top to the lantern's top loop
          ctx.save();
          ctx.strokeStyle = g.spirit ? '#426d78' : dawn ? '#8e8670' : '#736d5c';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(poleX - 4, poleTop + 5);
          ctx.lineTo(lx + 6, poleTop + 5);
          ctx.stroke();

          // Tiny diagonal bamboo brace
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(poleX + 1, poleTop + 26);
          ctx.lineTo(lx - 4, poleTop + 6);
          ctx.stroke();

          // Hemp rope knot binding arm to pole
          drawHempLashing(ctx, poleX, poleTop + 5, 11, 10, g.spirit, dawn);
          ctx.restore();
        },
      });
    }
  }

  // Grounded carved stone flag socket (`石旗座`) anchoring the tall bamboo procession banner (`flag`)
  if (g.nodes.flag) {
    const fSpec = getObjArtForChapter(g.chapter).flag;
    if (fSpec) {
      const fp = g.npos('flag');
      const rawFlag = g.assets.get(fSpec[0]);
      const drawH = fSpec[1] / fSpec[2];
      const drawW =
        rawFlag && rawFlag.naturalHeight > 0
          ? drawH * (rawFlag.naturalWidth / rawFlag.naturalHeight)
          : drawH * 0.5;
      const poleWorldX = fp.x - drawW * 0.15;
      const poleX = poleWorldX - g.camX;
      const footY = fp.y + g.objectFootSpan('flag');
      if (poleX > -90 && poleX < VIEW_W + 90) {
        items.push({
          kind: 'support',
          id: '__support_flag_pedestal',
          file: '',
          worldX: poleWorldX,
          cx: poleX,
          cy: footY - 8,
          drawW: 30,
          drawH: 18,
          footX: poleX,
          footY,
          footW: 32,
          depthLayer: 'object',
          zIndex: g.computeZIndex(footY, { layer: 'object', bias: 2 }),
          rotation: 0,
          alpha: 1,
          scale: 1,
          hasShadow: false,
          shadowStrength: 0,
          hasReflection: false,
          isWater: false,
          customDraw: (ctx) => {
            ctx.save();
            const cTop = g.spirit ? '#2a4d57' : dawn ? '#6b6d6c' : '#4a555e';
            const cMid = g.spirit ? '#1e3942' : dawn ? '#515354' : '#353f47';
            const cDark = g.spirit ? '#13252c' : dawn ? '#3a3c3e' : '#242c33';
            // Stepped stone flag plinth seated flush on flagstones
            const grad = ctx.createLinearGradient(poleX - 15, footY - 14, poleX + 15, footY + 2);
            grad.addColorStop(0, cTop);
            grad.addColorStop(0.55, cMid);
            grad.addColorStop(1, cDark);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(poleX - 14, footY + 1);
            ctx.lineTo(poleX - 11, footY - 7);
            ctx.lineTo(poleX + 11, footY - 7);
            ctx.lineTo(poleX + 14, footY + 1);
            ctx.closePath();
            ctx.fill();
            // Upper socket collar hugging the bamboo shaft
            ctx.fillStyle = cTop;
            ctx.beginPath();
            ctx.moveTo(poleX - 8, footY - 7);
            ctx.lineTo(poleX - 6.5, footY - 14);
            ctx.lineTo(poleX + 6.5, footY - 14);
            ctx.lineTo(poleX + 8, footY - 7);
            ctx.closePath();
            ctx.fill();
            // Subtle moonlit/sky top bevel
            ctx.strokeStyle = g.spirit
              ? 'rgba(130, 212, 222, 0.28)'
              : 'rgba(176, 194, 208, 0.24)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(poleX - 6, footY - 13.5);
            ctx.lineTo(poleX + 6, footY - 13.5);
            ctx.moveTo(poleX - 10.5, footY - 6.8);
            ctx.lineTo(poleX + 10.5, footY - 6.8);
            ctx.stroke();
            ctx.restore();
          },
        });
      }
    }
  }
}

function pushObjectItem(
  items: SceneRenderItem[],
  g: YexunEngine,
  lights: SceneLight[],
  id: string,
  spec: ObjArtSpec,
): void {
  let file = spec[0];
  let isSpiritNative = false;

  if (g.chapter === 2 && id === 'minisedan') {
    if (g.spirit) {
      file = 'obj_minisedan_spirit.webp';
      isSpiritNative = true;
    } else {
      file = 'obj_minisedan.webp';
    }
  } else if (g.chapter === 4 && id === 'bridgerope' && g.flags.reinforced) {
    file = 'obj4_rope_fixed.webp';
  } else if (g.chapter === 5 && id === 'everlamp') {
    const frac = clamp(g.remaining / CH5_SEG_DUR[g.seg5 - 1], 0, 1);
    if (frac <= 0.22) file = 'obj5_everlamp_dying.webp';
    else if (frac <= 0.5) file = 'obj5_everlamp_low.webp';
    else file = 'obj5_everlamp.webp';
  } else if (g.chapter === 6 && id === 'everlamp') {
    file = g.d7KeeperStage >= 2 && !g.flags.update3 ? 'obj5_everlamp_low.webp' : 'obj5_everlamp.webp';
  } else if (g.chapter === 8 && id === 'doorring' && g.flags.knocked) {
    file = 'obj6_ring_clear.webp';
  }

  const rawImg = g.assets.get(file);
  if (!rawImg) return;
  const w = rawImg.naturalWidth;
  const h = rawImg.naturalHeight;
  if (w === 0 || h === 0) return;

  const basePos = g.chapter === 1 && id === 'crackers' ? g.crackersVis : g.npos(id);
  const pScale = g.nodePerspectiveScale(id, basePos.x);
  const targetH = spec[1] * pScale;
  const hfrac = spec[2];
  const pivotY = spec[3];
  const yOff = spec[4] * pScale;
  const s = targetH / (h * hfrac);
  const metrics = g.assets.getMetrics(file);
  const approxFootY =
    basePos.y + yOff + targetH * (0.5 - pivotY) + (metrics.bottomY - 0.5) * (h * s);
  const isGroundedCracker = id === 'crackers' && approxFootY >= 470;
  const kinetic = evaluatePropKineticTransform(
    id,
    basePos.x,
    g.livingClock,
    g.propKinetics[id],
    g.reducedMotion,
    g.breeze,
    basePos.y,
    isGroundedCracker,
  );
  // Blend subtle legacy keyframe accents (scaled down so spring-damper physics leads smoothly)
  const legacyAnim =
    id === g.objAnimId && g.objAnimT >= 0 && !g.reducedMotion
      ? getObjTransform(id, g.objAnimT)
      : { dx: 0, dy: 0, rot: 0, scale: 1 };
  // Persistent stage prop state mutations + Ghost Trick elastic Squash-and-Stretch
  const persistDef = g.getPersistentPropDeform(id);
  const skipBeamPersistTilt = g.chapter === 1 && id === 'beam';
  const anim = {
    dx: kinetic.dx + legacyAnim.dx * 0.35 + persistDef.dx,
    dy:
      kinetic.dy +
      (isGroundedCracker ? 0 : legacyAnim.dy * 0.35) +
      (skipBeamPersistTilt ? 0 : persistDef.dy),
    rot:
      kinetic.rot +
      (isGroundedCracker ? 0 : legacyAnim.rot * 0.3) +
      (skipBeamPersistTilt ? 0 : persistDef.rot),
    scale: 1 + (legacyAnim.scale - 1) * 0.35,
  };
  // Two-way physical coupling when Adi holds & steadies the palanquin's wooden carrying poles ('扶轿子')
  if (id === 'palanquin' && g.palanquinHoldPhysics.blend > 0.004 && !g.reducedMotion) {
    anim.dx += g.palanquinHoldPhysics.dx;
    anim.dy += g.palanquinHoldPhysics.dy;
    anim.rot += g.palanquinHoldPhysics.rot;
  }
  // Ch1 Precarious Bamboo Rack Rigid-Body Coupling + Real-Time Collapse Choreography
  const ch1Collapse =
    g.chapter === 1 && g.nodes.beam ? computeCh1CollapseState(g) : null;
  if (g.chapter === 1 && g.nodes.beam && (id === 'beam' || id === 'lantern' || (id === 'crackers' && !isGroundedCracker))) {
    const rack = computeCh1RackInstability(g);
    if (id === 'beam') {
      anim.dx += rack.beamCenterDx + (ch1Collapse?.beamDx ?? 0);
      anim.dy += rack.beamCenterDy + (ch1Collapse?.beamDy ?? 0);
      anim.rot += rack.beamTiltRad + (ch1Collapse?.beamRot ?? 0);
    } else if (id === 'lantern') {
      anim.dx += rack.lanternDx + (ch1Collapse?.lanternDx ?? 0);
      anim.dy += rack.lanternDy + (ch1Collapse?.lanternDy ?? 0);
      if (ch1Collapse?.active) {
        anim.rot += ch1Collapse.lanternRot;
      } else if (!g.reducedMotion) {
        anim.rot += rack.windSway * 0.032 + rack.extSpring * 0.18;
      }
    } else if (id === 'crackers' && Math.abs(g.crackersVis.x - 874) < 26) {
      anim.dx += rack.crackerDx + (ch1Collapse?.crackerDx ?? 0);
      anim.dy += rack.crackerDy + (ch1Collapse?.crackerDy ?? 0);
      if (ch1Collapse?.active) {
        anim.rot += ch1Collapse.crackerRot;
      } else if (!g.reducedMotion) {
        anim.rot += rack.windSway * 0.022 + rack.extSpring * 0.12;
      }
    }
  }
  const ch2Collapse =
    g.chapter === 2 && id === 'teasign' ? computeCh2CollapseState(g) : null;
  if (ch2Collapse?.active) {
    anim.dx += ch2Collapse.signDx - persistDef.dx;
    anim.dy += ch2Collapse.signDy - persistDef.dy;
    anim.rot += ch2Collapse.signRot - persistDef.rot;
  }
  // Ch1 Hover-Anticipation Shiver + Full One-Shot '摇签' Fortune-Stick Tube Shake Animation
  if (g.chapter === 1 && id === 'sticks' && !g.reducedMotion) {
    if (g.ch1SticksShake.active) {
      const u = clamp(g.ch1SticksShake.t, 0, 1);
      if (u < 0.72) {
        const p = u / 0.72;
        // Ramp quickly into 5 brisk, unmistakable temple tube shakes -> lean rightward at p=1.0 to eject the slip
        const env = Math.sin(Math.pow(p, 0.72) * Math.PI * 0.92);
        const rattle = Math.sin(p * Math.PI * 10.0);
        const ejectLean = Math.pow(clamp((p - 0.55) / 0.45, 0, 1), 1.35) * 0.24;
        anim.rot += rattle * env * 0.30 + ejectLean;
        anim.dx += rattle * env * 5.2 + ejectLean * 16.0;
        anim.dy += -Math.abs(Math.sin(p * Math.PI * 5.0)) * env * 4.2;
      } else {
        const sp = (u - 0.72) / 0.28;
        const settleEnv = (1 - sp) * (1 - sp);
        anim.rot += (0.20 * settleEnv) + Math.cos(sp * Math.PI * 2.5) * settleEnv * 0.11;
        anim.dx += Math.cos(sp * Math.PI * 2.5) * settleEnv * 2.4;
      }
    } else if (g.ch1SticksHoverDwell > 0 && !g.spirit) {
      const hFrac = clamp(g.ch1SticksHoverDwell / 0.3, 0, 1);
      const shiver = Math.sin(g.livingClock * 26.0) * (0.04 + hFrac * 0.055);
      anim.rot += shiver;
      anim.dx += shiver * 10.0;
    }
  }
  // Ch1 Oil-Paper Umbrella: tucked near banner -> charge-up tension quiver -> catches night wind & glides -> tilts to shelter megaphone from rain
  if (g.chapter === 1 && id === 'umbrella') {
    if (g.ch1UmbrellaGlideT >= 0.0 && !g.reducedMotion) {
      const u = clamp(g.ch1UmbrellaGlideT, 0, 1);
      anim.dy -= Math.sin(u * Math.PI) * 26.0;
      anim.rot += lerp(-0.13, 0.24, u) + Math.sin(u * Math.PI) * 0.22;
      anim.scale *= lerp(0.91, 1.07, clamp(u / 0.26, 0, 1));
    } else if (g.flags.umbrella) {
      anim.rot += 0.22;
      anim.scale *= 1.06;
      anim.dy -= 4.0;
    } else if (g.ch1UmbrellaChargeT > 0.005) {
      const c = clamp(g.ch1UmbrellaChargeT, 0, 1);
      const qFreq = 24.0 + c * 38.0;
      const quiver = g.reducedMotion ? 0 : Math.sin(g.livingClock * qFreq);
      // Coiled compression + escalating rib tension leaning toward the loudspeaker
      anim.dx += quiver * (1.2 + c * 4.2);
      anim.dy += c * 5.2 - Math.pow(c, 3) * 4.0;
      anim.rot += -0.13 + c * 0.16 + quiver * (0.02 + c * 0.075);
      anim.scale *= 0.91 * (1.0 - 0.055 * Math.sin(c * Math.PI * 0.72) + 0.14 * Math.pow(c, 3));
    } else {
      anim.rot -= 0.13;
      anim.scale *= 0.91;
    }
  }
  // Ch1 Loudspeaker sympathetic magnetic-resonance micro-vibration when umbrella possesses & charges
  if (
    g.chapter === 1 &&
    id === 'loudspeaker' &&
    !g.flags.umbrella &&
    g.ch1LoudspeakerInterference > 0.08 &&
    !g.reducedMotion
  ) {
    const inter = clamp(g.ch1LoudspeakerInterference, 0, 1);
    const freq = 26.0 + inter * 32.0;
    anim.dx += Math.sin(g.livingClock * freq) * inter * 1.9;
    anim.rot += Math.cos(g.livingClock * (freq * 0.82)) * inter * 0.048;
  }
  // Stage 4 (Ch4/Ch5) River-Night Hydrodynamic Coupling
  if (g.visualStage() === 4 && !g.reducedMotion) {
    if (id === 'riverlamp') {
      anim.rot += Math.cos(g.livingClock * 1.3) * 0.008;
    } else if (id === 'boat') {
      anim.dy += Math.sin(g.livingClock * 1.35) * 2.0;
      anim.rot += Math.sin(g.livingClock * 1.15 - 0.6) * 0.016;
    }
  }

  // Tactile damped micro-vibration when this object is selected/possessed (skip rigid heavy/mounted bodies)
  let vibDx = 0;
  let vibDy = 0;
  let vibRot = 0;
  let vibScale = 1;
  if (
    id === g.possessTargetId &&
    g.possessVibT >= 0 &&
    !g.reducedMotion &&
    !STATIONARY_BODY_PROPS.has(id) &&
    !isGroundedCracker
  ) {
    const vt = clamp(g.possessVibT, 0, 1);
    const venv = (1 - vt) * (1 - vt);
    if (g.possessBlocked) {
      vibDx = Math.sin(vt * Math.PI * 9.0) * venv * 3.8;
      vibDy = Math.cos(vt * Math.PI * 6.0) * venv * 0.8;
      vibRot = Math.sin(vt * Math.PI * 7.5) * venv * 0.018;
      vibScale = 1 + Math.sin(vt * Math.PI) * 0.014;
    } else {
      vibDx = Math.sin(vt * Math.PI * 7.5) * venv * 2.4;
      vibDy = Math.cos(vt * Math.PI * 5.0) * venv * 0.7;
      vibRot = Math.sin(vt * Math.PI * 6.0) * venv * 0.014;
      vibScale = 1 + Math.sin(vt * Math.PI) * 0.018;
    }
  }

  let rot = anim.rot + vibRot;
  if (g.chapter === 1 && id === 'loudspeaker') rot = -0.2 + anim.rot + vibRot;
  // Note (Item 1): Paper horse 4 hooves stay planted (rot = 0); horse3Rot/horse5Tilt pivot ONLY neck & head inside drawLocalizedPropSprite!

  // Item 4: Ch8 procession marching cadence vertical bearer heave (strictly 0 when stopped at a station)
  const ch6MarchHeaveY =
    g.chapter === 8 && id === 'palanquin' && g.ch6MarchSpeed > 0.01 && !g.reducedMotion
      ? -Math.abs(Math.sin(g.ch6MarchCycle)) * 2.8 * g.ch6MarchSpeed
      : 0;

  const totalScale = anim.scale * vibScale;
  const cx = basePos.x - g.camX + anim.dx + vibDx;
  const cy = basePos.y + yOff + targetH * (0.5 - pivotY) + anim.dy + vibDy + ch6MarchHeaveY;
  const drawW = w * s * totalScale;
  const drawH = h * s * totalScale;

  const footX = cx + (metrics.footCenterX - 0.5) * drawW;
  const footY = cy + (metrics.bottomY - 0.5) * drawH;
  const footW = Math.max(20, metrics.footWidth * drawW);
  // Keep bottom shadow anchored to the static ground plane while attenuating on upward lift
  const staticGroundY =
    basePos.y + yOff + targetH * (0.5 - pivotY) + (metrics.bottomY - 0.5) * (h * s);
  const shadowLift = Math.max(0, staticGroundY - footY);

  const isHangingCracker = id === 'crackers' && footY < 470;
  const isElevated = ELEVATED_OBJECTS.has(id) || isHangingCracker;
  const isTableOnly = TABLE_ONLY_OBJECTS.has(id);
  const isWater = WATER_OBJECTS.has(id);
  const isEmissive = EMISSIVE_OBJECTS.has(id);

  const worldX = basePos.x + anim.dx;
  const lightSample =
    !isEmissive && g.fxQuality !== 'low'
      ? sampleWarmLight(lights, worldX, basePos.y)
      : { warmth: 0 as const, lightSide: 0 as const };

  const grade: SceneGradeSpec = isSpiritNative
    ? {
        r: 0.88,
        g: 0.95,
        b: 1.0,
        veilColor: [24, 62, 76],
        veilAlpha: 0.12,
        bottomAo: 0.22,
        topRimAlpha: 0.1,
        warmth: 0,
        lightSide: 0,
      }
    : buildSceneGrade(g, {
        isEmissive,
        isElevated,
        warmth: lightSample.warmth,
        lightSide: lightSample.lightSide,
        worldX,
        propId: id,
      });

  const gradedImg = g.assets.getSceneGraded(file, grade);
  if (!gradedImg) return;

  let paperHead: SceneRenderItem['paperHead'];
  if (id === 'paperfig' && g.chapter >= 2) {
    const headGrade: SceneGradeSpec = { ...grade, bottomAo: 0 };
    const headImg = g.assets.getSceneGraded('obj_paperfig_head.webp', headGrade);
    if (headImg) {
      let headTilt = 0;
      if (g.chapter === 2) headTilt = g.paperHeadTilt;
      else if (g.chapter === 4) headTilt = g.paperHead4Tilt;
      else if (g.chapter === 5 || g.chapter === 6) headTilt = g.paperHead5Tilt;
      else if (g.chapter === 8) headTilt = g.paperHead6Tilt;
      paperHead = { img: headImg, tilt: headTilt };
    }
  }

  const isInteractive = Boolean(g.nodes[id]);
  const onWetFloor = !isElevated && !isTableOnly && footY >= 415;
  // Every interactive object receives an occlusion-aware elliptical light-and-shadow anchored relative to groundBaselineY
  const hasShadow = isInteractive || (!isElevated && footY >= 325);
  const shadowStrength = isElevated ? 0.58 : isTableOnly ? 0.78 : isWater ? 0.8 : 0.98;

  // Dynamic Y-based zIndex with scene-layer base height offset & per-prop perspective maskOffsetY:
  // anchored to structural mount plane for hanging rack props, background layer for elevated wall/niche
  // props, and object layer with calibrated 3D perspective mask lines for fixed tables/stools/cabinets.
  const maskProfile = !isElevated ? g.getPropMaskProfile(id) : null;
  const maskOffsetY = maskProfile?.maskOffsetY ?? 0;
  let depthLayer: DepthLayer;
  let zIndex: number;
  const stObj = g.visualStage();
  if (stObj === 1 && id === 'beam') {
    depthLayer = 'overhead';
    // Once collapsing past mid-drop, raise beam strictly IN FRONT OF Adi (footY=576) so it physically buries him!
    const beamAnchorY = ch1Collapse?.active && ch1Collapse.fall > 0.25 ? 584 : 566;
    zIndex = g.computeZIndex(footY, { layer: depthLayer, anchorY: beamAnchorY, bias: 2 });
  } else if (stObj === 1 && (id === 'lantern' || (id === 'crackers' && isHangingCracker))) {
    depthLayer = 'overhead';
    const hangAnchorY = ch1Collapse?.active && ch1Collapse.fall > 0.25 ? 585 : 566;
    zIndex = g.computeZIndex(footY, { layer: depthLayer, anchorY: hangAnchorY, bias: 5 });
  } else if ((stObj === 2 || stObj === 4 || stObj === 6) && id === 'lampstand') {
    const poleFoot = stObj === 2 ? 566 : Math.min(g.groundBaselineY(worldX - 24) + 4, 580);
    depthLayer = 'overhead';
    zIndex = g.computeZIndex(footY, { layer: depthLayer, anchorY: poleFoot, bias: 4 });
  } else if (stObj === 2 && id === 'teasign' && ch2Collapse?.active && ch2Collapse.fall > 0.35) {
    depthLayer = 'overhead';
    zIndex = g.computeZIndex(footY, { layer: depthLayer, anchorY: 582, bias: 4 });
  } else if (isElevated) {
    depthLayer = 'background';
    zIndex = g.computeZIndex(footY, { layer: depthLayer });
  } else {
    depthLayer = 'object';
    zIndex = g.computeZIndex(footY, { layer: depthLayer, maskOffsetY });
  }

  const beamFractureDraw: SceneRenderItem['customDraw'] =
    stObj === 1 && id === 'beam' && ch1Collapse?.active
      ? (ctx) => {
          const baseBeamCx = cx - ch1Collapse.beamDx;
          const baseBeamCy = cy - ch1Collapse.beamDy;
          const baseBeamRot = rot - ch1Collapse.beamRot;
          drawFracturedCh1BeamTiers(
            ctx,
            gradedImg,
            baseBeamCx,
            baseBeamCy,
            drawW,
            drawH,
            baseBeamRot,
            ch1Collapse,
            g.spirit,
          );
        }
      : undefined;

  items.push({
    kind: 'obj',
    id,
    file,
    img: gradedImg,
    metrics,
    grade,
    worldX,
    cx,
    cy,
    drawW,
    drawH,
    footX,
    footY,
    footW,
    groundY: staticGroundY,
    shadowLift,
    depthLayer,
    maskOffsetY,
    zIndex,
    rotation: rot,
    alpha: 1,
    scale: totalScale,
    propScaleX: kinetic.scaleX * persistDef.scaleX,
    propScaleY: kinetic.scaleY * persistDef.scaleY,
    propSkewX: kinetic.skewX,
    propPivotFracY: kinetic.pivotFracY ?? (isElevated ? 0.12 : 0.88),
    hasShadow: beamFractureDraw ? false : hasShadow,
    shadowStrength,
    hasReflection: beamFractureDraw ? false : onWetFloor || isWater,
    isWater,
    isElevated,
    isEmissive,
    isTableOnly,
    isInteractive,
    paperHead,
    customDraw: beamFractureDraw,
    persistentCue:
      persistDef.frayedRope || persistDef.truthBeam || persistDef.wetPuddle
        ? {
            frayedRope: persistDef.frayedRope,
            truthBeam: persistDef.truthBeam,
            wetPuddle: persistDef.wetPuddle,
          }
        : undefined,
  });
}

export type WalkCyclePhase =
  | 'idle'
  | 'step-right'
  | 'passing-right'
  | 'step-left'
  | 'passing-left';

interface CharWalkCycleState {
  phase: WalkCyclePhase;
  stepIndex: 0 | 1 | 2 | 3;
  stridePhase: number;
  prevStepHalf: number;
  walkBlend: number;
  strideAmp: number;
  bobY: number;
  swayRot: number;
  facing: 1 | -1;
  facingVisual: number;
  settleTargetPhase: number | null;
}

interface CharIdleMicroState {
  /** Random-seed state for deterministic-safe per-character gaze intervals */
  rng: number;
  /** Countdown (seconds) until picking the next subtle head-only gaze shift */
  gazeTimer: number;
  /** Target subtle head-only horizontal gaze offset (px) */
  gazeTargetHeadX: number;
  /** Target subtle head-only vertical gaze offset (px) */
  gazeTargetHeadY: number;
  /** Current smoothed head-only horizontal gaze offset (px) */
  gazeHeadX: number;
  /** Current smoothed head-only vertical gaze offset (px) */
  gazeHeadY: number;
  /** Velocity channels for 2nd-order critically damped idle gaze smoothing */
  gazeHeadVx: number;
  gazeHeadVy: number;
  /** Current idle vertical breathing stretch factor (centered around 1.0, feet locked) */
  breathScaleY: number;
  /** Subtle volume-preserving horizontal compensation (centered around 1.0) */
  breathScaleX: number;
  /** Non-linearly warped Perlin clock (s) for continuous organic idle drift (frozen in Spirit Realm) */
  perlinClock: number;
  /** Smoothed non-linear Perlin upper-torso postural micro-offset (px, soles locked at 0) */
  perlinTorsoDx: number;
  /** Smoothed non-linear Perlin ribcage breathing lift modulation (px) */
  perlinBreathLiftY: number;
  /** Continuous non-linear Perlin micro-wander layered onto idle head gaze (px) */
  perlinHeadMicroX: number;
  perlinHeadMicroY: number;
}

interface CharStopDecelSample {
  /** Remaining velocity retention ratio along the stopping curve [0..1] (C2-smooth to 0) */
  speedFactor: number;
  /** Normalized instantaneous braking deceleration magnitude -dv/dt [0..1] */
  decelForce: number;
  /** Smooth mass-weighted braking cushion & upright recovery envelope [0..1] */
  settleEnvelope: number;
}

interface CharStopEasingState {
  /** True while actively easing along the velocity-vector stopping curve or damping residual mass inertia */
  active: boolean;
  /** Captured 2D velocity vector (px/s) at deceleration onset */
  entryVx: number;
  entryVy: number;
  /** Unit direction vector of incoming travel velocity */
  dirX: number;
  dirY: number;
  /** Incoming travel speed magnitude ||v0|| (px/s) */
  entrySpeed: number;
  /** Mass-weighted normalized incoming momentum [0..1.35] */
  peakMomentum: number;
  /** Elapsed time (s) along the active velocity-vector deceleration curve */
  elapsed: number;
  /** Total deceleration duration (s) scaled by incoming speed, character mass, and ground friction */
  duration: number;
  /** Current eased 2D residual velocity vector (px/s) evaluated from the stopping curve */
  residualVx: number;
  residualVy: number;
  /** Normalized progress [0..1] along the active stopping curve */
  curveProgress: number;
  /** Normalized instantaneous braking deceleration intensity [0..1] */
  decelIntensity: number;
  /** Combined mass-weighted settle weight [0..1] synchronized with drawArticulatedCharacter stopSettle */
  settleWeight: number;
  /** Ground-pinned upper-body horizontal inertial carry along entryVx (px, soles pinned at y=0) */
  inertiaCarryX: number;
  /** Ground-pinned braking knee-cushion compression (px >= 0 downward, micro-rebound on recovery) */
  inertiaCarryY: number;
  /** 2nd-order mass-spring velocities for continuous C2 inertial follow-through */
  inertiaVelX: number;
  inertiaVelY: number;
  /** Braking Ground Reaction Force boost for grounded contact shadow weight [0..0.24] */
  shadowLoadBoost: number;
  /** Previous-frame observed motion vector for reliable moving->stopping edge detection */
  lastObservedVx: number;
  lastObservedVy: number;
  lastObservedSpeed: number;
  lastMoving: boolean;
}

interface CharRenderMotionState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  waypoints: Vec2[];
  waypointIndex: number;
  vx: number;
  vy: number;
  speed: number;
  isMoving: boolean;
  walk: CharWalkCycleState;
  idle: CharIdleMicroState;
  stopEase: CharStopEasingState;
}

interface RenderCharMotionStore {
  chapter: number;
  lastPhase: string;
  lastFxTime: number;
  frameDt: number;
  chars: Map<string, CharRenderMotionState>;
}

const renderCharMotionStores = new WeakMap<YexunEngine, RenderCharMotionStore>();
const BASE_LERP_WALK_SPEED = 148;

function createIdleStopEasingState(): CharStopEasingState {
  return {
    active: false,
    entryVx: 0,
    entryVy: 0,
    dirX: 0,
    dirY: 0,
    entrySpeed: 0,
    peakMomentum: 0,
    elapsed: 0,
    duration: 0.34,
    residualVx: 0,
    residualVy: 0,
    curveProgress: 1,
    decelIntensity: 0,
    settleWeight: 0,
    inertiaCarryX: 0,
    inertiaCarryY: 0,
    inertiaVelX: 0,
    inertiaVelY: 0,
    shadowLoadBoost: 0,
    lastObservedVx: 0,
    lastObservedVy: 0,
    lastObservedSpeed: 0,
    lastMoving: false,
  };
}

function resetCharStopEasing(stopEase: CharStopEasingState): void {
  stopEase.active = false;
  stopEase.entryVx = 0;
  stopEase.entryVy = 0;
  stopEase.dirX = 0;
  stopEase.dirY = 0;
  stopEase.entrySpeed = 0;
  stopEase.peakMomentum = 0;
  stopEase.elapsed = 0;
  stopEase.duration = 0.34;
  stopEase.residualVx = 0;
  stopEase.residualVy = 0;
  stopEase.curveProgress = 1;
  stopEase.decelIntensity = 0;
  stopEase.settleWeight = 0;
  stopEase.inertiaCarryX = 0;
  stopEase.inertiaCarryY = 0;
  stopEase.inertiaVelX = 0;
  stopEase.inertiaVelY = 0;
  stopEase.shadowLoadBoost = 0;
  stopEase.lastObservedVx = 0;
  stopEase.lastObservedVy = 0;
  stopEase.lastObservedSpeed = 0;
  stopEase.lastMoving = false;
}

/**
 * Evaluates a C2-continuous velocity-vector stopping deceleration curve parameterized by character mass:
 * - speedFactor(u) = (1 - u)^2 * (1 + 2u) * exp(-k * u): strictly monotone decay from 1 to 0 with zero slope at rest.
 * - decelForce(u) = normalized -d(speedFactor)/du: smoothly ramps up as the lead foot plants and tapers cleanly to 0.
 * - settleEnvelope(u): mass-carrying braking weight absorption & upright recovery curve.
 */
function evaluateVelocityStopDecelCurve(uRaw: number, mass: number): CharStopDecelSample {
  const u = clamp(uRaw, 0, 1);
  const q = 1 - u;
  const viscousK = 0.58 / clamp(mass, 0.72, 1.55);
  const expDecay = Math.exp(-viscousK * u);
  const hermite = q * q * (1 + 2 * u);
  const speedFactor = hermite * expDecay;
  const rawDecel = (6 * u * q + viscousK * hermite) * expDecay;
  const decelForce = clamp(rawDecel / 1.62, 0, 1);
  const settleEnvelope =
    u >= 1 ? 0 : Math.sin(Math.PI * Math.pow(u, 0.78)) * (1 - 0.16 * u);
  return { speedFactor, decelForce, settleEnvelope };
}

/**
 * Advances the renderer's velocity-vector stopping deceleration curve & 2nd-order mass-spring
 * inertial settle for both engine-driven and renderer-waypoint-driven locomotion.
 */
function updateCharStopEasing(
  stopEase: CharStopEasingState,
  profile: ReturnType<typeof getCharRigProfile>,
  obsVx: number,
  obsVy: number,
  obsSpeed: number,
  isActivelyWalking: boolean,
  isBrakingHint: boolean,
  dt: number,
): void {
  const safeDt = clamp(dt, 0.0001, 0.05);
  const mass = profile.mass ?? (profile.isElder ? 1.18 : 1.0);
  const maxSpeed = Math.max(48, BASE_LERP_WALK_SPEED * profile.speedMult);
  const brakeDecel = Math.max(110, (profile.groundFriction ?? (profile.isElder ? 225 : 295)) / mass);

  const curSpeed = Number.isFinite(obsSpeed) ? obsSpeed : Math.hypot(obsVx, obsVy);
  const movingFast = isActivelyWalking && !isBrakingHint && curSpeed > 18;

  // Detect transition from active cruise into braking / stopping using the observed 2D velocity vector
  const speedDrop = stopEase.lastObservedSpeed - curSpeed;
  const sharpDecel = speedDrop > brakeDecel * safeDt * 0.45 && stopEase.lastObservedSpeed > 22;
  const enteredStop =
    !stopEase.active &&
    ((!isActivelyWalking && (stopEase.lastMoving || stopEase.lastObservedSpeed > 16)) ||
      (isBrakingHint && Math.max(curSpeed, stopEase.lastObservedSpeed) > 16) ||
      (!isActivelyWalking && sharpDecel));

  if (enteredStop) {
    // Prefer the stronger pre-brake 2D velocity vector so sudden 1-frame velocity zeroes still carry real momentum
    const usePrev = stopEase.lastObservedSpeed > curSpeed * 1.12;
    const capVx = usePrev ? stopEase.lastObservedVx : obsVx;
    const capVy = usePrev ? stopEase.lastObservedVy : obsVy;
    const capSpeed = Math.hypot(capVx, capVy);
    if (capSpeed > 10) {
      stopEase.active = true;
      stopEase.entryVx = capVx;
      stopEase.entryVy = capVy;
      stopEase.entrySpeed = capSpeed;
      stopEase.dirX = capVx / capSpeed;
      stopEase.dirY = capVy / capSpeed;
      const speedNorm = clamp(capSpeed / maxSpeed, 0.14, 1.25);
      stopEase.peakMomentum = clamp(speedNorm * Math.sqrt(mass), 0.14, 1.35);
      stopEase.elapsed = 0;
      stopEase.duration = clamp(
        (0.24 + (capSpeed / brakeDecel) * 0.62) * Math.sqrt(mass),
        0.26,
        0.74,
      );
      stopEase.curveProgress = 0;
      // Gentle downward-only knee-cushion impulse (strictly zero horizontal shear impulse to prevent mechanical upper-body rocking)
      const slopeLoad = 1 + clamp(stopEase.dirY * 0.28, -0.16, 0.30);
      stopEase.inertiaCarryX = 0;
      stopEase.inertiaVelX = 0;
      stopEase.inertiaVelY += stopEase.peakMomentum * 3.4 * slopeLoad * Math.sqrt(mass);
    }
  } else if (movingFast && stopEase.active) {
    // Character cleanly resumed walking mid-settle: disengage stopping curve without snapping
    stopEase.active = false;
    stopEase.curveProgress = 1;
    stopEase.decelIntensity = 0;
  }

  let targetCarryY = 0;
  let targetSettleWeight = 0;
  let targetShadowBoost = 0;

  if (stopEase.active) {
    stopEase.elapsed += safeDt;
    const u = clamp(stopEase.elapsed / Math.max(0.18, stopEase.duration), 0, 1);
    stopEase.curveProgress = u;
    const sample = evaluateVelocityStopDecelCurve(u, mass);

    stopEase.residualVx = stopEase.entryVx * sample.speedFactor;
    stopEase.residualVy = stopEase.entryVy * sample.speedFactor;
    stopEase.decelIntensity = sample.decelForce * stopEase.peakMomentum;

    const mom = stopEase.peakMomentum;
    const slopeLoad = 1 + clamp(stopEase.dirY * 0.28, -0.16, 0.30);
    // Grounded vertical knee-cushion settle (zero horizontal upper-body sway)
    const cushionScaleY = (profile.isElder ? 1.05 : 1.35) * Math.sqrt(mass) * slopeLoad;
    targetCarryY = mom * cushionScaleY * sample.settleEnvelope;
    targetSettleWeight = clamp(
      sample.settleEnvelope * 0.52 * Math.min(1.0, mom * 0.85),
      0,
      0.55,
    );
    targetShadowBoost = clamp(
      (sample.decelForce * 0.65 + sample.settleEnvelope * 0.35) * mom * 0.20,
      0,
      0.24,
    );

    if (u >= 1) {
      stopEase.active = false;
      stopEase.residualVx = 0;
      stopEase.residualVy = 0;
      stopEase.decelIntensity = 0;
    }
  } else {
    stopEase.residualVx = 0;
    stopEase.residualVy = 0;
    stopEase.decelIntensity = lerp(stopEase.decelIntensity, 0, 1 - Math.exp(-10 * safeDt));
  }

  // Critically damped (zeta = 1.0) vertical knee-settle integration: zero horizontal carry and zero rebound oscillation
  const omega = movingFast ? 11.2 : (profile.isElder ? 8.2 : 9.4) / Math.sqrt(mass);
  const zeta = 1.0;
  const k = omega * omega;
  const c = 2 * zeta * omega;

  stopEase.inertiaCarryX = 0;
  stopEase.inertiaVelX = 0;
  stopEase.inertiaVelY += ((targetCarryY - stopEase.inertiaCarryY) * k - stopEase.inertiaVelY * c) * safeDt;
  stopEase.inertiaCarryY = clamp(stopEase.inertiaCarryY + stopEase.inertiaVelY * safeDt, 0, 1.35);
  if (stopEase.inertiaCarryY <= 0 && stopEase.inertiaVelY < 0) {
    stopEase.inertiaVelY = 0;
  }
  if (
    !stopEase.active &&
    Math.abs(stopEase.inertiaCarryY) < 0.015 &&
    Math.abs(stopEase.inertiaVelY) < 0.04
  ) {
    stopEase.inertiaCarryY = 0;
    stopEase.inertiaVelY = 0;
  }

  stopEase.settleWeight = lerp(stopEase.settleWeight, targetSettleWeight, 1 - Math.exp(-9.5 * safeDt));
  if (!stopEase.active && stopEase.settleWeight < 0.005) stopEase.settleWeight = 0;
  stopEase.shadowLoadBoost = lerp(stopEase.shadowLoadBoost, targetShadowBoost, 1 - Math.exp(-9.0 * safeDt));
  if (!stopEase.active && stopEase.shadowLoadBoost < 0.004) stopEase.shadowLoadBoost = 0;

  stopEase.lastObservedVx = obsVx;
  stopEase.lastObservedVy = obsVy;
  stopEase.lastObservedSpeed = curSpeed;
  stopEase.lastMoving = isActivelyWalking;
}

function nextIdleRand(idle: CharIdleMicroState): number {
  // Lightweight LCG per character so gaze intervals feel genuinely organic and independent
  idle.rng = (idle.rng * 1664525 + 1013904223) >>> 0;
  return idle.rng / 4294967296;
}

function getRenderCharMotionStore(g: YexunEngine): RenderCharMotionStore {
  let store = renderCharMotionStores.get(g);
  if (!store) {
    store = {
      chapter: g.chapter,
      lastPhase: g.phase,
      lastFxTime: g.fxTime,
      frameDt: 1 / 60,
      chars: new Map(),
    };
    renderCharMotionStores.set(g, store);
  }
  return store;
}

/**
 * Updates per-frame delta timing and clears stale character paths on chapter transitions
 * or restarts from non-gameplay phases.
 */
function beginRenderCharMotionFrame(g: YexunEngine): void {
  const store = getRenderCharMotionStore(g);
  const rawDt = g.fxTime - store.lastFxTime;
  const resetFromMenu =
    (store.lastPhase === 'title' || store.lastPhase === 'opening' || store.lastPhase === 'epilogue') &&
    g.phase !== store.lastPhase;

  if (store.chapter !== g.chapter || resetFromMenu || rawDt < -0.5) {
    store.chars.clear();
    store.chapter = g.chapter;
    store.frameDt = 1 / 60;
  } else {
    store.frameDt = clamp(rawDt, 0, 0.05);
  }

  store.lastPhase = g.phase;
  store.lastFxTime = g.fxTime;
}

/**
 * Generates intermediate path waypoints between a character's current rendered position
 * and a new scene destination, following the chapter's ground contour along steps/ramps.
 */
function buildCharWalkWaypoints(
  g: YexunEngine,
  cid: string,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): Vec2[] {
  const totalDist = Math.hypot(toX - fromX, toY - fromY);
  if (totalDist <= 84) {
    return [{ x: toX, y: toY }];
  }

  const segments = clamp(Math.ceil(totalDist / 78), 2, 10);
  const groundOff = g.charGroundOffset(cid);
  const startBaseY = g.groundBaselineY(fromX);
  const endBaseY = g.groundBaselineY(toX);
  const waypoints: Vec2[] = [];

  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const wx = lerp(fromX, toX, t);
    let wy = lerp(fromY, toY, t);
    if (i < segments && groundOff === null) {
      // Follow architectural courtyard steps / bridge ramps smoothly between endpoints
      const expectedBaseY = lerp(startBaseY, endBaseY, t);
      const actualBaseY = g.groundBaselineY(wx);
      wy += (actualBaseY - expectedBaseY) * 0.85;
    }
    waypoints.push({ x: wx, y: wy });
  }

  return waypoints;
}

function phaseFromStepIndex(stepIndex: 0 | 1 | 2 | 3, walkBlend: number): WalkCyclePhase {
  if (walkBlend < 0.04) return 'idle';
  switch (stepIndex) {
    case 0:
      return 'step-right';
    case 1:
      return 'passing-right';
    case 2:
      return 'step-left';
    default:
      return 'passing-left';
  }
}

/**
 * Updates subtle ground-anchored vertical breathing stretch and quiet head-only gaze micro-shifts
 * so standing characters feel genuinely alive without any stiff left-right body swaying or shear.
 */
function updateCharIdleMicroMotion(
  g: YexunEngine,
  cid: string,
  _profile: ReturnType<typeof getCharRigProfile>,
  state: CharRenderMotionState,
  engineAnim: NpcAnimState,
  dt: number,
  spiritFrozen: boolean,
): void {
  const idle = state.idle;
  const effWalk = Math.max(engineAnim.walkBlend, state.walk.walkBlend);
  const idleWeight = clamp(1 - effWalk * 1.15, 0, 1);

  // Keep full-body scale strictly neutral (1.0) so legs, boots, and head never stretch like rubber;
  // organic ribcage-only breathing is driven anatomically inside drawArticulatedCharacter.
  idle.breathScaleY = 1.0;
  idle.breathScaleX = 1.0;

  // 1b. Non-linear multi-octave Perlin + phase-warped smooth-sine postural & respiratory micro-drift:
  // Eliminates uniform linear sway ("纸片感") by giving each character soft equilibrium dwell and organic breathing variation.
  const safeDt = clamp(dt, 0.0001, 0.05);
  const isReacting =
    Boolean(g.npcReact[cid]) ||
    engineAnim.micro.idleKind !== 'none' ||
    engineAnim.micro.overrideKind !== 'none' ||
    engineAnim.expression.kind !== 'neutral' ||
    engineAnim.social.mode !== 'none' ||
    engineAnim.gaze.active ||
    engineAnim.gaze.weight > 0.08;

  if (!spiritFrozen) {
    const seedPhase = engineAnim.idleSeed;
    const clockWarp = 1 + 0.15 * perlin1D(idle.perlinClock * 0.22 + seedPhase * 2.13);
    idle.perlinClock += safeDt * clamp(clockWarp, 0.84, 1.16);

    const perlinWeight = idleWeight * (isReacting ? 0.28 : 1.0);
    const pSample = sampleCharIdlePerlinOffset(
      idle.perlinClock,
      seedPhase,
      engineAnim.physiology?.breathWave ?? 0,
    );
    const pAlpha = 1 - Math.exp(-3.4 * safeDt);
    const elderScale = _profile.isElder ? 0.82 : 1.0;
    idle.perlinTorsoDx = lerp(idle.perlinTorsoDx, pSample.torsoDriftX * 0.36 * elderScale * perlinWeight, pAlpha);
    idle.perlinBreathLiftY = lerp(idle.perlinBreathLiftY, pSample.breathDepthMod * 0.20 * perlinWeight, pAlpha);
    idle.perlinHeadMicroX = lerp(idle.perlinHeadMicroX, pSample.headMicroX * 0.14 * elderScale * perlinWeight, pAlpha);
    idle.perlinHeadMicroY = lerp(idle.perlinHeadMicroY, pSample.headMicroY * 0.18 * perlinWeight, pAlpha);
  }

  // 2. Subtle dignified head gaze shifts (vertical chin micro-nods with minimal horizontal drift; zero neck shear)
  if (idleWeight > 0.45 && !spiritFrozen && !isReacting) {
    idle.gazeTimer -= dt;
    if (idle.gazeTimer <= 0) {
      const rMode = nextIdleRand(idle);
      const rHold = nextIdleRand(idle);
      const rX = nextIdleRand(idle);
      const rY = nextIdleRand(idle);
      if (rMode < 0.72) {
        // Calm poised neutral gaze (majority of standing time is quiet, dignified stillness)
        idle.gazeTargetHeadX = 0;
        idle.gazeTargetHeadY = 0;
        idle.gazeTimer = 4.2 + rHold * 3.6;
      } else if (rMode < 0.88) {
        // Quiet courtyard / eaves check (gentle chin lift, minimal horizontal shift)
        idle.gazeTargetHeadX = (rX - 0.5) * 0.42;
        idle.gazeTargetHeadY = (rY - 0.65) * 0.68;
        idle.gazeTimer = 2.8 + rHold * 2.8;
      } else {
        // Thoughtful slight downward glance
        idle.gazeTargetHeadX = (rX - 0.5) * 0.32;
        idle.gazeTargetHeadY = 0.22 + rY * 0.38;
        idle.gazeTimer = 2.6 + rHold * 2.4;
      }
    }
  } else if (!spiritFrozen) {
    idle.gazeTargetHeadX = 0;
    idle.gazeTargetHeadY = 0;
  }

  // 2nd-order critically damped spring integration eliminates sharp velocity corners on random gaze target changes,
  // layered with continuous non-linear Perlin micro-wander so long neutral holds still breathe organically.
  const omega = spiritFrozen ? 0.65 : idleWeight > 0.45 && !isReacting ? 2.05 : 5.2;
  const zeta = 0.98;
  const targetX = idle.gazeTargetHeadX * idleWeight + idle.perlinHeadMicroX;
  const targetY = idle.gazeTargetHeadY * idleWeight + idle.perlinHeadMicroY;
  const k = omega * omega;
  const c = 2 * zeta * omega;
  idle.gazeHeadVx += ((targetX - idle.gazeHeadX) * k - idle.gazeHeadVx * c) * safeDt;
  idle.gazeHeadVy += ((targetY - idle.gazeHeadY) * k - idle.gazeHeadVy * c) * safeDt;
  idle.gazeHeadX = clamp(idle.gazeHeadX + idle.gazeHeadVx * safeDt, -0.38, 0.38);
  idle.gazeHeadY = clamp(idle.gazeHeadY + idle.gazeHeadVy * safeDt, -0.58, 0.68);
}

/**
 * Advances a character's renderer-side Lerp locomotion along computed waypoints (for discrete jumps)
 * while seamlessly syncing with `engine.moveNpc` when the engine is already walking the character,
 * and updates subtle idle breathing & head-only gaze micro-shifts.
 */
function resolveCharRenderMotion(
  g: YexunEngine,
  cid: string,
  targetX: number,
  targetY: number,
  engineAnim: NpcAnimState,
): CharRenderMotionState {
  const store = getRenderCharMotionStore(g);
  const profile = getCharRigProfile(cid);
  let state = store.chars.get(cid);

  if (!state) {
    const seedInt = (stringHash(`${cid}_${g.chapter}`) ^ 0x9e3779b9) >>> 0;
    const initIdle: CharIdleMicroState = {
      rng: seedInt || 1337,
      gazeTimer: 1.6 + ((seedInt % 1000) / 1000) * 3.8,
      gazeTargetHeadX: 0,
      gazeTargetHeadY: 0,
      gazeHeadX: 0,
      gazeHeadY: 0,
      gazeHeadVx: 0,
      gazeHeadVy: 0,
      breathScaleY: 1.0,
      breathScaleX: 1.0,
      perlinClock: ((seedInt % 4096) / 4096) * 64,
      perlinTorsoDx: 0,
      perlinBreathLiftY: 0,
      perlinHeadMicroX: 0,
      perlinHeadMicroY: 0,
    };
    state = {
      x: targetX,
      y: targetY,
      targetX,
      targetY,
      waypoints: [],
      waypointIndex: 0,
      vx: 0,
      vy: 0,
      speed: 0,
      isMoving: false,
      walk: {
        phase: 'idle',
        stepIndex: 0,
        stridePhase: engineAnim.stridePhase,
        prevStepHalf: Math.floor(engineAnim.stridePhase / Math.PI),
        walkBlend: 0,
        strideAmp: 0,
        bobY: 0,
        swayRot: 0,
        facing: engineAnim.facing,
        facingVisual: engineAnim.facingVisual,
        settleTargetPhase: null,
      },
      idle: initIdle,
      stopEase: createIdleStopEasingState(),
    };
    store.chars.set(cid, state);
    return state;
  }

  if (g.reducedMotion || profile.legStyle === 'static') {
    state.x = targetX;
    state.y = targetY;
    state.targetX = targetX;
    state.targetY = targetY;
    state.waypoints.length = 0;
    state.waypointIndex = 0;
    state.vx = 0;
    state.vy = 0;
    state.speed = 0;
    state.isMoving = false;
    state.walk.walkBlend = 0;
    state.walk.strideAmp = 0;
    state.walk.bobY = 0;
    state.walk.swayRot = 0;
    state.walk.phase = 'idle';
    state.walk.facing = engineAnim.facing;
    state.walk.facingVisual = engineAnim.facingVisual;
    state.idle.breathScaleY = 1.0;
    state.idle.breathScaleX = 1.0;
    state.idle.gazeHeadX = 0;
    state.idle.gazeHeadY = 0;
    state.idle.gazeHeadVx = 0;
    state.idle.gazeHeadVy = 0;
    state.idle.perlinTorsoDx = 0;
    state.idle.perlinBreathLiftY = 0;
    state.idle.perlinHeadMicroX = 0;
    state.idle.perlinHeadMicroY = 0;
    resetCharStopEasing(state.stopEase);
    return state;
  }

  const dt = store.frameDt;
  const spiritFrozen = g.spirit && ['tutorial', 'explore', 'playing'].includes(g.phase);
  if (dt <= 0.00001 || g.paused) {
    return state;
  }
  if (spiritFrozen) {
    updateCharIdleMicroMotion(g, cid, profile, state, engineAnim, dt, true);
    return state;
  }

  // If the engine's own `moveNpc` is already smoothly walking this character and we aren't
  // traversing a discrete waypoint jump, track engine position & stride phase directly so
  // there is never double-smoothing lag or an abrupt stridePhase snap on stop.
  const hasActiveWaypoints = state.waypointIndex < state.waypoints.length;
  const distToTarget = Math.hypot(targetX - state.x, targetY - state.y);
  const engineDriving =
    Boolean(g.npcWalking[cid]) ||
    engineAnim.isCoasting ||
    engineAnim.speed > 1.5 ||
    engineAnim.locomotionState !== 'idle' ||
    engineAnim.walkBlend > 0.015;

  if (!hasActiveWaypoints && engineDriving && distToTarget < 42) {
    state.x = targetX;
    state.y = targetY;
    state.targetX = targetX;
    state.targetY = targetY;
    state.vx = engineAnim.vx;
    state.vy = engineAnim.vy;
    state.speed = engineAnim.speed;
    state.isMoving = Boolean(g.npcWalking[cid]);
    state.walk.stridePhase = engineAnim.stridePhase;
    state.walk.prevStepHalf = Math.floor(engineAnim.stridePhase / Math.PI);
    state.walk.walkBlend = engineAnim.walkBlend;
    state.walk.strideAmp = engineAnim.strideAmp;
    state.walk.facing = engineAnim.facing;
    state.walk.facingVisual = engineAnim.facingVisual;
    state.walk.settleTargetPhase = null;
    const cycleNorm = posMod(state.walk.stridePhase / TAU, 1);
    state.walk.stepIndex = (Math.floor(cycleNorm * 4) & 3) as 0 | 1 | 2 | 3;
    state.walk.phase = phaseFromStepIndex(state.walk.stepIndex, state.walk.walkBlend);
    state.walk.bobY = 0;
    state.walk.swayRot = 0;
    const engineBraking =
      engineAnim.isCoasting ||
      engineAnim.locomotionState === 'stopping' ||
      (!g.npcWalking[cid] && engineAnim.walkBlend > 0.015);
    updateCharStopEasing(
      state.stopEase,
      profile,
      engineAnim.vx,
      engineAnim.vy,
      engineAnim.speed,
      Boolean(g.npcWalking[cid]) && !engineAnim.isCoasting,
      engineBraking,
      dt,
    );
    updateCharIdleMicroMotion(g, cid, profile, state, engineAnim, dt, false);
    return state;
  }

  // Rebuild path waypoints whenever a discrete scene destination shifts
  const targetShift = Math.hypot(targetX - state.targetX, targetY - state.targetY);
  if (targetShift > 2.0) {
    if (!hasActiveWaypoints && state.walk.walkBlend < 0.05) {
      const startPhase = getStartNeutralWalkPhase(engineAnim.stridePhase, cid);
      state.walk.stridePhase = startPhase;
      state.walk.prevStepHalf = Math.floor(startPhase / Math.PI);
      state.walk.settleTargetPhase = null;
    }
    state.targetX = targetX;
    state.targetY = targetY;
    state.waypoints = buildCharWalkWaypoints(g, cid, state.x, state.y, targetX, targetY);
    state.waypointIndex = 0;
  }

  const prevX = state.x;
  const prevY = state.y;
  const mass = profile.mass ?? (profile.isElder ? 1.18 : 1.0);
  const maxSpeed = BASE_LERP_WALK_SPEED * profile.speedMult;
  const accelRate = (profile.accelForce ?? (profile.isElder ? 320 : 420)) / mass;
  const brakeRate = (profile.groundFriction ?? (profile.isElder ? 225 : 295)) / mass;
  let waypointBraking = false;

  if (state.waypointIndex < state.waypoints.length) {
    const wp = state.waypoints[state.waypointIndex];
    const isFinalWp = state.waypointIndex === state.waypoints.length - 1;
    const dx = wp.x - state.x;
    const dy = wp.y - state.y;
    const rem = Math.hypot(dx, dy);

    if (rem <= (isFinalWp ? 0.85 : 5.5)) {
      if (isFinalWp) {
        state.x = wp.x;
        state.y = wp.y;
      }
      state.waypointIndex++;
    } else {
      const dirX = dx / rem;
      const dirY = dy / rem;
      const curSpd = Math.hypot(state.vx, state.vy);
      // Dynamic physics-derived braking distance d = v^2 / (2a) scaled by mass for weighted stopping glide
      const stopDist = isFinalWp
        ? clamp(((curSpd * curSpd) / Math.max(120, 2 * brakeRate)) * 1.48 * Math.sqrt(mass) + 20, 22, 74)
        : 0;

      let desiredSpeed = maxSpeed;
      if (isFinalWp && rem < stopDist) {
        waypointBraking = true;
        // Map remaining distance onto the velocity-vector deceleration curve so speed glides smoothly to 0
        const brakeU = clamp(1 - rem / Math.max(1, stopDist), 0, 1);
        const curve = evaluateVelocityStopDecelCurve(brakeU * 0.92, mass);
        const kinematicCap = Math.sqrt(2 * brakeRate * rem);
        desiredSpeed = Math.min(maxSpeed * Math.max(0.06, curve.speedFactor * 1.08), kinematicCap);
      }

      const targetVx = dirX * desiredSpeed;
      const targetVy = dirY * desiredSpeed;
      const dvx = targetVx - state.vx;
      const dvy = targetVy - state.vy;
      const dvMag = Math.hypot(dvx, dvy);
      const isDecelerating = desiredSpeed < curSpd - 2;
      const maxDv = (isDecelerating ? brakeRate * 1.35 : accelRate) * dt;
      if (dvMag <= maxDv || dvMag < 0.001) {
        state.vx = targetVx;
        state.vy = targetVy;
      } else {
        const s = maxDv / dvMag;
        state.vx += dvx * s;
        state.vy += dvy * s;
      }

      let stepX = state.vx * dt;
      let stepY = state.vy * dt;
      const stepMag = Math.hypot(stepX, stepY);
      if (isFinalWp && stepMag >= rem) {
        state.x = wp.x;
        state.y = wp.y;
        state.waypointIndex++;
      } else {
        state.x += stepX;
        state.y += stepY;
        const postRem = Math.hypot(wp.x - state.x, wp.y - state.y);
        if (postRem <= (isFinalWp ? 0.85 : 5.5)) {
          if (isFinalWp) {
            state.x = wp.x;
            state.y = wp.y;
          }
          state.waypointIndex++;
        }
      }
    }
  } else {
    // No active waypoints: smoothly decay any residual renderer velocity along viscous friction
    const resSpd = Math.hypot(state.vx, state.vy);
    if (resSpd > 0.6) {
      const decel = Math.min(resSpd, brakeRate * 1.25 * dt);
      const nextSpd = Math.max(0, resSpd - decel) * Math.exp(-5.2 * dt);
      const scale = nextSpd / resSpd;
      state.vx *= scale;
      state.vy *= scale;
    } else {
      state.vx = 0;
      state.vy = 0;
    }
  }

  const stepDx = state.x - prevX;
  const stepDy = state.y - prevY;
  const moved = Math.hypot(stepDx, stepDy);
  const instSpeed = moved / dt;
  const distToFinal = Math.hypot(state.targetX - state.x, state.targetY - state.y);

  state.speed = lerp(state.speed, Math.max(instSpeed, Math.hypot(state.vx, state.vy) * 0.65), 1 - Math.exp(-12 * dt));
  state.isMoving = state.waypointIndex < state.waypoints.length || distToFinal > 1.2 || moved > 0.16;

  updateCharStopEasing(
    state.stopEase,
    profile,
    state.vx,
    state.vy,
    state.speed,
    state.isMoving && !waypointBraking,
    waypointBraking || (!state.isMoving && state.walk.walkBlend > 0.015),
    dt,
  );

  const walk = state.walk;
  if (Math.abs(stepDx) > 0.25) {
    walk.facing = stepDx >= 0 ? 1 : -1;
  } else if (!state.isMoving) {
    walk.facing = engineAnim.facing;
  }
  walk.facingVisual = walk.facing;

  // Advance distance-locked step cycle, emit wet-stone heel-strike ripples & update 4-phase gait state
  const strideLen = Math.max(36, profile.strideLen);
  if (moved > 0.08) {
    walk.stridePhase += (moved / strideLen) * TAU;
    const stepHalf = Math.floor(walk.stridePhase / Math.PI);
    if (stepHalf !== walk.prevStepHalf) {
      walk.prevStepHalf = stepHalf;
      const charOff = g.charGroundOffset(cid);
      const groundY =
        charOff !== null ? Math.min(g.groundBaselineY(state.x) + charOff, 598) : state.y + 72;
      const speedFrac = clamp(state.speed / Math.max(40, maxSpeed), 0.3, 1.0);
      const strideReach = clamp(12 + speedFrac * 8, 8, 20) * (profile.isElder ? 0.72 : 1.0);
      const surfaceMat = g.resolveGroundSurface(state.x, groundY);
      const grfLoad = clamp((engineAnim.cogComp?.groundLoad ?? 1.0) + state.stopEase.shadowLoadBoost, 0.85, 1.32);
      g.footstepRipples.push({
        x: state.x + walk.facing * strideReach,
        y: groundY,
        t: 0,
        strength: clamp((0.42 + speedFrac * 0.5) * grfLoad, 0.32, 1.15),
        facing: walk.facing,
        material: surfaceMat,
        foot: (stepHalf & 1) === 0 ? 'L' : 'R',
        groundLoad: grfLoad,
      });
      if (g.footstepRipples.length > 22) {
        g.footstepRipples.shift();
      }
    }
  }

  if (state.isMoving) {
    walk.settleTargetPhase = null;
    const speedRatio = clamp(state.speed / Math.max(40, maxSpeed), 0.14, 1.0);
    // Taper walkBlend smoothly with real braking speed during final deceleration approach
    const approachBlend = waypointBraking
      ? clamp(0.36 + speedRatio * 0.64, 0.36, 0.98)
      : distToFinal < 28
        ? clamp(0.42 + (distToFinal / 28) * 0.58, 0.42, 1)
        : 1;
    walk.walkBlend = lerp(walk.walkBlend, approachBlend, 1 - Math.exp(-8.0 * dt));
    walk.strideAmp = lerp(walk.strideAmp, speedRatio, 1 - Math.exp(-7.8 * dt));
  } else if (walk.walkBlend > 0.015) {
    if (walk.settleTargetPhase === null) {
      walk.settleTargetPhase = getStopSettleWalkPhase(walk.stridePhase, cid);
    }
    const remPhase = walk.settleTargetPhase - walk.stridePhase;
    if (remPhase > 0.02) {
      // Scale phase completion rate smoothly with remaining deceleration curve speed so foot placement has real weight
      const curveSpeed = state.stopEase.active
        ? evaluateVelocityStopDecelCurve(state.stopEase.curveProgress, mass).speedFactor
        : 0.25;
      const phaseRate = 5.2 + curveSpeed * 3.4;
      const minStep = (profile.isElder ? 2.0 : 2.4) * dt;
      const phaseStep = Math.min(remPhase, Math.max(remPhase * (1 - Math.exp(-phaseRate * dt)), minStep));
      walk.stridePhase += phaseStep;
    } else {
      walk.stridePhase = walk.settleTargetPhase;
    }
    const postRem = Math.max(0, walk.settleTargetPhase - walk.stridePhase);
    if (postRem > 0.78) {
      walk.walkBlend = lerp(walk.walkBlend, 0.76, 1 - Math.exp(-5.0 * dt));
      walk.strideAmp = lerp(walk.strideAmp, 0.18, 1 - Math.exp(-5.5 * dt));
    } else {
      const curveTarget = state.stopEase.active
        ? evaluateVelocityStopDecelCurve(state.stopEase.curveProgress, mass).speedFactor * 0.74
        : 0;
      walk.walkBlend = lerp(walk.walkBlend, Math.min(curveTarget, walk.walkBlend), 1 - Math.exp(-6.2 * dt));
      walk.strideAmp = lerp(walk.strideAmp, curveTarget * 0.45, 1 - Math.exp(-6.4 * dt));
      if (walk.walkBlend < 0.018 && postRem <= 0.04) {
        walk.walkBlend = 0;
        walk.strideAmp = 0;
        walk.settleTargetPhase = null;
      }
    }
  } else {
    walk.walkBlend = 0;
    walk.strideAmp = 0;
    walk.settleTargetPhase = null;
  }

  const cycleNorm = posMod(walk.stridePhase / TAU, 1);
  walk.stepIndex = (Math.floor(cycleNorm * 4) & 3) as 0 | 1 | 2 | 3;
  walk.phase = phaseFromStepIndex(walk.stepIndex, walk.walkBlend);
  walk.bobY = -Math.abs(Math.sin(walk.stridePhase)) * 1.4 * walk.strideAmp * walk.walkBlend;
  walk.swayRot = 0;

  updateCharIdleMicroMotion(g, cid, profile, state, engineAnim, dt, false);
  return state;
}

function getRenderCharWorldPos(g: YexunEngine, cid: string, fallback: Vec2): Vec2 {
  const store = renderCharMotionStores.get(g);
  const state = store?.chars.get(cid);
  if (!state) return fallback;
  return { x: state.x, y: state.y };
}

/**
 * WeakMap cache of soft-edge preprocessed character canvases keyed by the scene-graded source
 * image/canvas so preprocessing runs once per graded variant and auto-releases on LRU eviction.
 */
const charSoftEdgeCache = new WeakMap<HTMLImageElement | HTMLCanvasElement, HTMLCanvasElement>();

/**
 * Character sprite soft-edge preprocessor using CanvasRenderingContext2D `globalCompositeOperation`:
 * 1. `destination-over` sub-pixel inward color bleed fills underneath semi-transparent outer edge
 *    pixels with true adjacent interior pigment (neutralizing residual bright/white matte halos).
 * 2. `destination-in` 4-way micro-offset alpha intersection softly feathers & trims the outermost
 *    ~0.45px halo rim while preserving 100% solid opaque interior clarity (zero interior blur).
 */
function preprocessCharSoftEdgeSprite(
  src: HTMLImageElement | HTMLCanvasElement,
  enabled = true,
): HTMLImageElement | HTMLCanvasElement {
  if (!enabled || typeof document === 'undefined') return src;
  const cached = charSoftEdgeCache.get(src);
  if (cached && cached.width > 0 && cached.height > 0) return cached;

  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  if (w <= 2 || h <= 2) return src;

  try {
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    if (!octx) return src;

    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    const mctx = mask.getContext('2d');
    if (!mctx) return src;

    // Pass 1: Draw crisp base sprite, then bleed interior RGB slightly outward underneath edge alpha
    octx.clearRect(0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';
    octx.globalAlpha = 1;
    octx.drawImage(src, 0, 0);

    octx.globalCompositeOperation = 'destination-over';
    octx.globalAlpha = 0.42;
    const bleed = 0.6;
    octx.drawImage(src, -bleed, 0);
    octx.drawImage(src, bleed, 0);
    octx.drawImage(src, 0, -bleed);
    octx.drawImage(src, 0, bleed);

    // Pass 2: Build micro-choked soft-edge alpha mask (interior remains 1.0*1.0=1.0 opaque;
    // outermost ~0.45px semi-transparent halo is smoothly feathered down via destination-in)
    mctx.clearRect(0, 0, w, h);
    mctx.globalCompositeOperation = 'source-over';
    mctx.globalAlpha = 1;
    mctx.drawImage(src, 0, 0);

    mctx.globalCompositeOperation = 'destination-in';
    mctx.globalAlpha = 1;
    const choke = 0.42;
    mctx.drawImage(src, -choke, 0);
    mctx.drawImage(src, choke, 0);
    mctx.drawImage(src, 0, -choke);
    mctx.drawImage(src, 0, choke);

    // Pass 3: Apply the soft-edge silhouette mask cleanly onto the color-bled character sprite
    octx.globalCompositeOperation = 'destination-in';
    octx.globalAlpha = 1;
    octx.drawImage(mask, 0, 0);

    // Release scratch mask backing memory immediately
    mask.width = 0;
    mask.height = 0;

    charSoftEdgeCache.set(src, out);
    return out;
  } catch {
    return src;
  }
}

/**
 * Subtle draw-time alpha channel correction to soften bright anti-aliased edge buildup
 * when character sprites composite over dark room backgrounds or overlap foreground/background layers.
 */
function computeCharDrawAlpha(
  baseAlpha: number,
  hasLayerOverlap: boolean,
  isCrossfading: boolean,
): number {
  if (baseAlpha <= 0.001) return 0;
  let mult = 0.986;
  if (hasLayerOverlap) mult -= 0.014;
  if (isCrossfading) mult -= 0.01;
  return clamp(baseAlpha * mult, 0, 1);
}

function pushCharItem(
  items: SceneRenderItem[],
  g: YexunEngine,
  lights: SceneLight[],
  cid: string,
  screenCenter: Vec2,
  worldX: number,
  customTint: [number, number, number] | null = null,
  alpha = 1,
  rotation = 0,
  scaleMult = 1,
  isWorking = false,
): void {
  const spec: CharArtSpec | undefined = ALL_CHAR_ART[cid];
  if (!spec) return;
  const isXiaoyingLeadingDance =
    cid === 'xiaoying' &&
    g.chapter === 2 &&
    !g.flags.xiaoying_safe &&
    g.windowLeft <= 0 &&
    !g.npcWalking.xiaoying;
  const danceImg = isXiaoyingLeadingDance ? g.assets.get('char_xiaoying_dance.webp') : null;
  const file = danceImg ? 'char_xiaoying_dance.webp' : spec[0];
  const rawImg = danceImg ?? g.assets.get(file);
  if (!rawImg) return;
  const w = rawImg.naturalWidth;
  const h = rawImg.naturalHeight;
  if (w === 0 || h === 0) return;

  const targetH = spec[1];
  const hfrac = spec[2];
  const pivotY = spec[3];

  const camOffset = worldX - screenCenter.x;
  const baseAnim = g.getNpcAnim(cid, worldX, screenCenter.y);
  const motion =
    cid === 'backview'
      ? null
      : resolveCharRenderMotion(g, cid, worldX, screenCenter.y, baseAnim);

  const renderWorldX = motion ? motion.x : worldX;
  const renderScreenX = motion ? motion.x - camOffset : screenCenter.x;
  const renderScreenY = motion ? motion.y : screenCenter.y;

  // Merge renderer-side waypoint Lerp & step-cycle state with engine anim so discrete target jumps
  // also play full articulated stride, facing turn, and smooth idle settle.
  const useRenderCycle = Boolean(motion && motion.walk.walkBlend > baseAnim.walkBlend + 0.02);
  const mergedWalkBlend =
    motion && useRenderCycle ? Math.max(baseAnim.walkBlend, motion.walk.walkBlend) : baseAnim.walkBlend;
  const mergedStrideAmp =
    motion && useRenderCycle ? Math.max(baseAnim.strideAmp, motion.walk.strideAmp) : baseAnim.strideAmp;
  const renderStepFreqHz =
    motion && useRenderCycle
      ? clamp(motion.speed / Math.max(24, getCharRigProfile(cid).strideLen * 0.5), 0, 4.5) * mergedWalkBlend
      : 0;
  const renderGait =
    motion && useRenderCycle
      ? evaluateCharGaitRig(motion.walk.stridePhase, mergedWalkBlend, mergedStrideAmp, cid, 0)
      : null;
  let renderCogComp = baseAnim.cogComp;
  if (motion && useRenderCycle && renderGait) {
    const rigProf = getCharRigProfile(cid);
    const charOffForRender = g.charGroundOffset(cid);
    const baseCharYAt = (fx: number) =>
      charOffForRender !== null
        ? Math.min(g.groundBaselineY(fx) + charOffForRender, 598)
        : renderScreenY + 72;
    const stanceCoordX =
      renderGait.supportLeg === 'left'
        ? renderGait.legs.left.x
        : renderGait.supportLeg === 'right'
          ? renderGait.legs.right.x
          : (renderGait.legs.left.x + renderGait.legs.right.x) * 0.5;
    const plantedX = renderWorldX + motion.walk.facing * stanceCoordX;
    const centerGroundSample = g.sampleGroundPerspectivePreset(renderWorldX, baseCharYAt(renderWorldX));
    const footGroundSample = g.sampleGroundPerspectivePreset(plantedX, baseCharYAt(plantedX));
    const renderIK = solveFootPelvisIK({
      hipToFootDx: stanceCoordX,
      stanceFootCoordX: stanceCoordX,
      stanceLeg: renderGait.supportLeg,
      walkBlend: mergedWalkBlend,
      strideAmp: mergedStrideAmp,
      adhesionWeight: renderGait.adhesion.adhesionWeight,
      isElder: Boolean(rigProf.isElder),
      plantedFootWorldX: plantedX,
      plantedFootWorldY: footGroundSample.groundY,
      footGroundY: footGroundSample.groundY,
      footGroundDeltaY: footGroundSample.groundY - centerGroundSample.groundY,
      perspectiveSinkPx: footGroundSample.perspectiveSinkPx,
      slopeDyPerPx: footGroundSample.slopeDyPerPx,
      surfaceCompressPx: footGroundSample.surfaceCompressPx,
    });
    renderCogComp = evaluateCharCogCompensation(
      motion.walk.stridePhase,
      renderStepFreqHz,
      mergedWalkBlend,
      mergedStrideAmp,
      cid,
      0,
      undefined,
      renderGait.adhesion,
      renderIK,
    );
  }
  const stopEase = motion && !g.reducedMotion ? motion.stopEase : null;
  const mergedStopSettle = stopEase
    ? Math.max(baseAnim.stopSettle ?? 0, stopEase.settleWeight)
    : (baseAnim.stopSettle ?? 0);
  const mergedAccelBias = Math.max(0, baseAnim.accelBias ?? 0);

  const anim: NpcAnimState =
    motion && useRenderCycle
      ? {
          ...baseAnim,
          vx: motion.vx,
          vy: motion.vy,
          speed: motion.speed,
          accelBias: mergedAccelBias,
          stopSettle: mergedStopSettle,
          facing: motion.walk.facing,
          facingVisual: motion.walk.facing,
          turn: {
            ...baseAnim.turn,
            visualFacing: motion.walk.facing,
            targetFacing: motion.walk.facing,
          },
          gait: renderGait ?? baseAnim.gait,
          cogComp: renderCogComp,
          walkBlend: mergedWalkBlend,
          strideAmp: mergedStrideAmp,
          stridePhase: motion.walk.stridePhase,
        }
      : stopEase && mergedStopSettle > (baseAnim.stopSettle ?? 0) + 0.004
        ? {
            ...baseAnim,
            accelBias: mergedAccelBias,
            stopSettle: mergedStopSettle,
          }
        : baseAnim;

  const react = g.npcReact[cid];
  const wb = g.reducedMotion ? 0 : clamp(anim.walkBlend, 0, 1);
  const amp = g.reducedMotion ? 0 : clamp(anim.strideAmp, 0, 1);
  const gait = anim.gait;
  const cogComp = anim.cogComp;

  // Grounded contact shadow lift & Ground Reaction Force + Foot-Ground Adhesion + "脚踏实地" coupling:
  // keeps contact shadow firmly anchored when supporting sole is planted onto the ground perspective plane,
  // and deepens shadow density via GRF groundLoad, adhesion weight-bearing pressure, and stopping brake load!
  const adhesion = gait?.adhesion;
  const footPlantLocked = !g.reducedMotion && Boolean(cogComp?.ik?.footPlantLocked);
  const rawWalkArcLift = g.reducedMotion
    ? 0
    : cogComp
      ? Math.max(0, -cogComp.pelvisHeightY) * 0.48
      : gait
        ? Math.max(0, -gait.pelvis.y) * 0.65
        : Math.abs(Math.sin(anim.stridePhase)) * 1.4 * amp * wb;
  const walkArcLift = footPlantLocked
    ? rawWalkArcLift * 0.12
    : adhesion?.active
      ? rawWalkArcLift * (1 - adhesion.pelvisLockWeight * 0.85)
      : rawWalkArcLift;
  const adhesionLoadMult = !g.reducedMotion && adhesion?.active ? 0.65 + 0.35 * adhesion.weightBearingLoad : 1.0;
  const stopShadowBoost = stopEase ? stopEase.shadowLoadBoost : 0;
  const shadowLoadStrength =
    g.reducedMotion || !cogComp
      ? 1.0 + stopShadowBoost
      : clamp(cogComp.groundLoad * adhesionLoadMult + stopShadowBoost, 0.84, 1.38);
  const reactLift = 0;

  const charGroundOff = g.charGroundOffset(cid);
  const preGroundY =
    charGroundOff !== null ? Math.min(g.groundBaselineY(renderWorldX) + charGroundOff, 598) : undefined;
  const effScaleMult = scaleMult * g.samplePerspectiveScale(renderWorldX, preGroundY);
  const s = (targetH / (h * hfrac)) * effScaleMult;
  const cx = renderScreenX;
  // Grounded 3-layer gait undulation is applied anatomically inside drawArticulatedCharacter
  const stepBobY = 0;
  let cy = renderScreenY + targetH * effScaleMult * (0.5 - pivotY) + stepBobY;
  const drawW = w * s;
  const drawH = h * s;

  const metrics = g.assets.getMetrics(file);
  const flipSign: 1 | -1 = anim.turn
    ? anim.turn.visualFacing
    : anim.facingVisual >= 0
      ? 1
      : -1;
  // Shift contact shadow subtly toward the active weight-bearing support leg, IK planted foot & braking inertia foot
  const ikShadowPinX =
    !g.reducedMotion && cogComp?.ik?.active
      ? clamp(cogComp.ik.hipToFootDx * 0.22 * cogComp.ik.ikBlend, -3.5, 3.5) * flipSign
      : 0;
  const stopShadowShiftX = stopEase ? clamp(stopEase.inertiaCarryX * 0.42, -2.2, 2.2) : 0;
  const supportShadowShiftX =
    (!g.reducedMotion && gait ? gait.legs.supportAnchorX * 0.55 * flipSign : 0) + ikShadowPinX + stopShadowShiftX;
  const charRigProf = getCharRigProfile(cid);
  const effFootCenterX = charRigProf.rootCenterX !== undefined ? 0.5 : metrics.footCenterX;
  const footX = cx + (effFootCenterX - 0.5) * drawW * flipSign + supportShadowShiftX;
  let footY = cy + (metrics.bottomY - 0.5) * drawH;
  // Contact shadow widens organically with dual-leg ankle spread and braking plant weight
  const strideShadowMult =
    (!g.reducedMotion && gait
      ? 1 + clamp(gait.legs.strideSpread / 26, 0, 1) * 0.16
      : 1 + 0.14 * Math.abs(Math.cos(anim.stridePhase)) * amp * wb) *
    (1 + stopShadowBoost * 0.14);
  const idleGazeHeadX = motion && !g.reducedMotion ? motion.idle.gazeHeadX : 0;
  const idleGazeHeadY = motion && !g.reducedMotion ? motion.idle.gazeHeadY : 0;
  const idlePerlinTorsoDx = motion && !g.reducedMotion ? motion.idle.perlinTorsoDx : 0;
  const idlePerlinBreathLiftY = motion && !g.reducedMotion ? motion.idle.perlinBreathLiftY : 0;
  const footW = Math.max(26, metrics.footWidth * drawW * strideShadowMult);
  let staticGroundY = footY;

  // Automatically snap character feet onto the calibrated scene ground baseline when enabled for this chapter
  if (preGroundY !== undefined) {
    staticGroundY = preGroundY;
    footY = staticGroundY;
    cy = footY - (metrics.bottomY - 0.5) * drawH + stepBobY;
  }

  // Align contact shadow Y directly with the planted sole's "脚踏实地" perspective floor seating offset
  // using the exact same heightScale as drawArticulatedCharacter so soles & contact shadows never drift.
  const soleLockShadowY =
    !g.reducedMotion && !g.spirit && cogComp?.ik
      ? cogComp.ik.soleGroundLockPx * clamp(drawH / 185, 0.78, 1.24)
      : 0;
  footY += soleLockShadowY;

  const shadowLift = Math.max(0, walkArcLift + reactLift);

  const lightSample =
    !customTint && g.fxQuality !== 'low'
      ? sampleSmoothedCharWarmLight(cid, lights, renderWorldX, cy, g.fxTime, anim.speed, g.reducedMotion)
      : { warmth: 0 as const, lightSide: 0 as const, smoothTotal: 0, smoothDir: 0 };

  // Keep character graded canvases on a stable base room grade (warmth: 0) so walking past
  // lanterns/candles/censers never triggers abrupt 1-frame quantized brightness swaps;
  // directional warm light is applied continuously below via smoothTotal & smoothDir.
  const grade = buildSceneGrade(g, {
    customTint,
    warmth: 0,
    lightSide: 0,
    worldX: renderWorldX,
  });

  const softEdgeEnabled = g.fxQuality !== 'low';
  const rawGradedImg = g.assets.getSceneGraded(file, grade);
  if (!rawGradedImg) return;
  const gradedImg = preprocessCharSoftEdgeSprite(rawGradedImg, softEdgeEnabled);

  const ch1RescueWeight = g.getCh1RescuePostureWeight(cid);
  const walkCfg = getCharWalkSheet(cid);
  const rawGradedWalkImg = walkCfg
    ? g.assets.getSceneGraded(walkCfg.file, grade, walkCfg.frames)
    : null;
  const gradedWalkImg = rawGradedWalkImg
    ? preprocessCharSoftEdgeSprite(rawGradedWalkImg, softEdgeEnabled)
    : null;
  const walkSheet =
    walkCfg && gradedWalkImg ? { img: gradedWalkImg, config: walkCfg } : undefined;

  let walkReflection: SceneRenderItem['walkReflection'];
  const effWalkMix = computeWalkSheetMix(wb, Boolean(walkSheet));
  if (walkSheet && effWalkMix > 0.01) {
    const sw =
      walkSheet.img instanceof HTMLImageElement
        ? walkSheet.img.naturalWidth
        : walkSheet.img.width;
    const sh =
      walkSheet.img instanceof HTMLImageElement
        ? walkSheet.img.naturalHeight
        : walkSheet.img.height;
    if (sw > 0 && sh > 0) {
      const cellW = sw / walkSheet.config.frames;
      const standVisibleH = Math.max(8, (metrics.bottomY - metrics.topY) * drawH);
      const walkDrawH = standVisibleH / walkSheet.config.figHFrac;
      const walkDrawW = walkDrawH * (cellW / sh);
      walkReflection = {
        file: walkSheet.config.file,
        frameIdx: computeWalkFrameIndex(anim.stridePhase, walkSheet.config),
        config: walkSheet.config,
        standTorsoOffsetX: charRigProf.rootCenterX !== undefined ? 0 : (metrics.torsoCenterX - 0.5) * drawW,
        walkDrawW,
        walkDrawH,
        walkMix: effWalkMix,
      };
    }
  }

  const facingX = flipSign;
  let effRotation = rotation;
  let effCx = cx;
  let effCy = cy;
  let effDrawH = drawH;
  let effAlpha = alpha;
  let effZIndex = g.computeZIndex(staticGroundY, { layer: 'midground' });
  let effHasReflection = staticGroundY >= 415;
  let adiBuried = false;
  let adiBurialMaskProg = 0;

  // Ch1 Failure Burial: when the sabotaged flower-plaque archway collapses onto Adi,
  // Adi crumples & slumps onto the wet flagstones while a progressive slanted burial clip-mask
  // sweeps down over him in lockstep with the descending bamboo truss tiers!
  if (g.chapter === 1 && cid === 'adi') {
    const ch1Col = computeCh1CollapseState(g);
    if (ch1Col.buriesAdi && ch1Col.adiCrumple > 0.001) {
      const c = ch1Col.adiCrumple;
      adiBuried = c > 0.12;
      adiBurialMaskProg = clamp((ch1Col.t - 0.22) / 0.34, 0, 1);
      effCx = cx - 14 * c;
      effDrawH = drawH * (1 - 0.34 * c);
      effCy = staticGroundY - (metrics.bottomY - 0.5) * effDrawH + 10 * c;
      effRotation = rotation - 0.78 * c;
      effAlpha = alpha * (1 - 0.32 * c);
      effZIndex = g.computeZIndex(staticGroundY - 2, { layer: 'midground' });
      effHasReflection = c < 0.45 && staticGroundY >= 415;
    }
  }

  // Ch1 Dedicated 'crouch-pickup' ('俯身捡拾') Animation State Machine Node:
  // Driven strictly by anim.locomotionState === 'crouch-pickup' (movement-locked until grasp & rise complete),
  // smoothly blending standing Adi into char_adi_crouch.webp across descending -> reaching -> grasping -> rising.
  const adiPickupState =
    g.chapter === 1 && cid === 'adi' && anim && anim.locomotionState === 'crouch-pickup' && anim.pickup.active
      ? anim.pickup
      : null;
  const adiCrouchWeight = adiPickupState ? clamp(adiPickupState.crouchWeight, 0, 1) : 0;
  const adiCrouchingPickup = Boolean(adiPickupState && adiCrouchWeight > 0.01 && !adiBuried);
  const rawAdiCrouchImg = adiCrouchingPickup
    ? g.assets.getSceneGraded('char_adi_crouch.webp', grade)
    : null;
  const adiCrouchImg = rawAdiCrouchImg
    ? preprocessCharSoftEdgeSprite(rawAdiCrouchImg, softEdgeEnabled)
    : null;
  const adiCrouchMetrics = adiCrouchImg ? g.assets.getMetrics('char_adi_crouch.webp') : null;
  const useAdiCrouch = Boolean(adiCrouchingPickup && adiCrouchImg && adiCrouchMetrics);
  const fullAdiCrouch = useAdiCrouch && adiCrouchWeight >= 0.96;
  let crouchDrawW = drawW;
  let crouchDrawH = effDrawH;
  let crouchCx = effCx;
  let crouchCy = effCy;
  let crouchFootX = footX;
  let crouchFootW = footW;
  if (useAdiCrouch && adiCrouchImg && adiCrouchMetrics) {
    const cw =
      adiCrouchImg instanceof HTMLImageElement ? adiCrouchImg.naturalWidth : adiCrouchImg.width;
    const ch =
      adiCrouchImg instanceof HTMLImageElement ? adiCrouchImg.naturalHeight : adiCrouchImg.height;
    if (cw > 0 && ch > 0) {
      // Natural squatting height (~66% of standing stature) anchored strictly to ground plane staticGroundY
      const standVisH = Math.max(40, (metrics.bottomY - metrics.topY) * drawH);
      const crouchVisFrac = Math.max(0.5, adiCrouchMetrics.bottomY - adiCrouchMetrics.topY);
      crouchDrawH = (standVisH * 0.66) / crouchVisFrac;
      crouchDrawW = crouchDrawH * (cw / ch);
      crouchCx = effCx - 12;
      crouchCy = staticGroundY - (adiCrouchMetrics.bottomY - 0.5) * crouchDrawH;
      crouchFootX = crouchCx + (adiCrouchMetrics.footCenterX - 0.5) * crouchDrawW;
      crouchFootW = Math.max(36, adiCrouchMetrics.footWidth * crouchDrawW * 1.15);
    }
  }

  // Dedicated Adi '扶轿子' (Palanquin Carrying-Pole Hold) Sprite & Coupled Pole-Grip Pose:
  // Blends smoothly into `char_adi_hold_sedan.webp` whenever Adi is stationed at the horizontal wooden carrying pole.
  const rawHoldWeight =
    cid === 'adi' && !adiBuried && !useAdiCrouch
      ? clamp((anim.holdPalanquinBlend ?? 0) * (1 - wb * 1.35), 0, 1)
      : 0;
  const rawAdiHoldImg =
    rawHoldWeight > 0.01 ? g.assets.getSceneGraded('char_adi_hold_sedan.webp', grade) : null;
  const adiHoldImg = rawAdiHoldImg
    ? preprocessCharSoftEdgeSprite(rawAdiHoldImg, softEdgeEnabled)
    : null;
  const adiHoldMetrics = adiHoldImg ? g.assets.getMetrics('char_adi_hold_sedan.webp') : null;
  const useAdiHold = Boolean(rawHoldWeight > 0.01 && adiHoldImg && adiHoldMetrics);
  const adiHoldWeight = useAdiHold ? rawHoldWeight : 0;
  const fullAdiHold = useAdiHold && adiHoldWeight >= 0.94;
  if (adiHoldWeight > 0.25) {
    // Sort Adi cleanly in front of the near wooden carrying pole so his palms visibly rest atop the timber
    effZIndex = Math.max(effZIndex, g.computeZIndex(staticGroundY + 4, { layer: 'midground' }));
  }
  const effFacingX = fullAdiCrouch
    ? 1
    : ch1RescueWeight > 0.1
      ? 1
      : adiHoldWeight > 0.5
        ? anim.holdPalanquinDir
        : facingX;

  items.push({
    kind: 'char',
    id: cid,
    file: fullAdiCrouch ? 'char_adi_crouch.webp' : fullAdiHold ? 'char_adi_hold_sedan.webp' : file,
    img: fullAdiCrouch && adiCrouchImg ? adiCrouchImg : fullAdiHold && adiHoldImg ? adiHoldImg : gradedImg,
    metrics:
      fullAdiCrouch && adiCrouchMetrics
        ? adiCrouchMetrics
        : fullAdiHold && adiHoldMetrics
          ? adiHoldMetrics
          : metrics,
    grade,
    worldX: renderWorldX,
    cx: fullAdiCrouch ? crouchCx : effCx,
    cy: fullAdiCrouch ? crouchCy : effCy,
    drawW: fullAdiCrouch ? crouchDrawW : drawW,
    drawH: fullAdiCrouch ? crouchDrawH : effDrawH,
    footX: fullAdiCrouch ? crouchFootX : footX,
    footY,
    footW: fullAdiCrouch
      ? crouchFootW
      : ch1RescueWeight > 0.05
        ? footW * (1 + 0.16 * ch1RescueWeight)
        : footW,
    groundY: staticGroundY + soleLockShadowY,
    shadowLift: useAdiCrouch ? 0 : shadowLift,
    depthLayer: 'midground',
    zIndex: effZIndex,
    rotation: effRotation,
    alpha: effAlpha,
    scale: scaleMult,
    facingX: effFacingX,
    walkReflection: useAdiCrouch || fullAdiHold ? undefined : walkReflection,
    hasShadow: true,
    shadowStrength: useAdiCrouch ? lerp(shadowLoadStrength, 1.06, adiCrouchWeight) : shadowLoadStrength,
    hasReflection: effHasReflection,
    isWater: false,
    charDraw: (ctx, hasLayerOverlap = false) => {
      const standCrossfading = wb > 0.04 && wb < 0.96;
      const correctedEffAlpha = computeCharDrawAlpha(effAlpha, hasLayerOverlap, standCrossfading);
      if (useAdiCrouch && adiPickupState && adiCrouchImg && adiCrouchMetrics) {
        const cwBlend = adiCrouchWeight;
        const reachDepth = clamp(adiPickupState.reachDepth, 0, 1);
        const standAlpha = computeCharDrawAlpha(effAlpha * (1 - cwBlend), hasLayerOverlap, true);
        // Smooth descending/rising crossfade: standing posture bends smoothly downward into crouch
        if (standAlpha > 0.015) {
          const kneeBendScaleY = lerp(1.0, 0.84, cwBlend);
          const kneeBendLean = -0.095 * cwBlend;
          ctx.save();
          ctx.translate(effCx, staticGroundY);
          ctx.rotate(kneeBendLean);
          ctx.scale(1 + 0.04 * cwBlend, kneeBendScaleY);
          ctx.translate(-effCx, -staticGroundY);
          drawArticulatedCharacter(ctx, gradedImg, metrics, effCx, effCy, drawW, effDrawH, effRotation, standAlpha, {
            cid,
            fxTime: g.fxTime,
            livingClock: g.livingClock,
            worldX: renderWorldX,
            breeze: g.breeze,
            rainPhase: g.rainPhase,
            reducedMotion: g.reducedMotion,
            spirit: g.spirit,
            anim,
            react,
            isWorking: false,
            idleGazeX: 0,
            idleGazeY: 0,
            walkSheet: undefined,
          });
          ctx.restore();
        }

        // Grounded crouch-pickup pose driven by state machine reachDepth & Perlin-modulated breathing
        const crouchAnim = !g.reducedMotion && !g.spirit;
        const crouchWarp = crouchAnim ? perlin1D(g.livingClock * 0.36 + 5.1) * 0.85 : 0;
        const breathWave = crouchAnim
          ? 0.68 * Math.sin(g.livingClock * 1.55 + 0.5 + crouchWarp) + 0.32 * perlin1D(g.livingClock * 0.48 + 18.2)
          : 0;
        const dipY = reachDepth * 4.2 + breathWave * 0.52;
        const leanRot = crouchAnim ? -0.014 - reachDepth * 0.042 : 0;
        const riseScaleY = lerp(1.08, 1.0, cwBlend);
        const pivotX = crouchCx + crouchDrawW * 0.14;
        const pivotY = staticGroundY;
        ctx.save();
        ctx.globalAlpha = computeCharDrawAlpha(effAlpha * cwBlend, hasLayerOverlap, cwBlend < 0.98);
        ctx.translate(pivotX, pivotY);
        ctx.rotate(leanRot);
        ctx.scale(1 + breathWave * 0.006, riseScaleY - breathWave * 0.006);
        ctx.drawImage(
          adiCrouchImg,
          crouchCx - pivotX - crouchDrawW * 0.5,
          crouchCy + dipY - pivotY - crouchDrawH * 0.5,
          crouchDrawW,
          crouchDrawH,
        );
        ctx.restore();

        // Delicate warm Xuan-ink grasp glint right at Adi's outstretched fingers during 'grasping' beat
        if (adiPickupState.phase === 'grasping' && !g.spirit) {
          const graspU = clamp((adiPickupState.t - 0.56) / 0.20, 0, 1);
          const glintAlpha = Math.sin(graspU * Math.PI) * 0.72 * effAlpha;
          if (glintAlpha > 0.02) {
            const handX = crouchCx - crouchDrawW * 0.30;
            const handY = staticGroundY - crouchDrawH * 0.14 - graspU * 10;
            ctx.save();
            ctx.globalAlpha = glintAlpha;
            const rad = 11 + graspU * 9;
            const gr = ctx.createRadialGradient(handX, handY, 1, handX, handY, rad);
            gr.addColorStop(0, 'rgba(255, 240, 196, 0.95)');
            gr.addColorStop(0.5, 'rgba(232, 186, 108, 0.45)');
            gr.addColorStop(1, 'rgba(232, 186, 108, 0)');
            ctx.fillStyle = gr;
            ctx.beginPath();
            ctx.arc(handX, handY, rad, 0, TAU);
            ctx.fill();
            ctx.restore();
          }
        }
        return;
      }

      if (adiBurialMaskProg > 0.005) {
        // Animated slanted burial clip-mask (`倒塌压埋遮罩动画`):
        // sweeps downward from Adi's head toward the wet flagstones in sync with the slanted crashing truss!
        const maskTopY = lerp(effCy - effDrawH * 0.58, staticGroundY - 4, adiBurialMaskProg);
        const slope = 0.24; // matches the descending bamboo truss tilt
        const spanW = drawW * 1.4;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(effCx - spanW, maskTopY - spanW * slope);
        ctx.lineTo(effCx + spanW, maskTopY + spanW * slope);
        ctx.lineTo(effCx + spanW, staticGroundY + 46);
        ctx.lineTo(effCx - spanW, staticGroundY + 46);
        ctx.closePath();
        ctx.clip();

        drawArticulatedCharacter(ctx, gradedImg, metrics, effCx, effCy, drawW, effDrawH, effRotation, correctedEffAlpha, {
          cid,
          fxTime: g.fxTime,
          livingClock: g.livingClock,
          worldX: renderWorldX,
          breeze: g.breeze,
          rainPhase: g.rainPhase,
          reducedMotion: g.reducedMotion,
          spirit: g.spirit,
          anim,
          react,
          isWorking: isWorking && wb < 0.12,
          idleGazeX: idleGazeHeadX,
          idleGazeY: idleGazeHeadY,
          idleTorsoDx: idlePerlinTorsoDx,
          idleBreathModY: idlePerlinBreathLiftY,
          walkSheet,
        });

        // Dark crushing occlusion shadow cast onto Adi along the descending burial mask lip
        const lipGrad = ctx.createLinearGradient(effCx, maskTopY - 8, effCx, maskTopY + 34);
        lipGrad.addColorStop(0, `rgba(6, 8, 12, ${(0.88 * adiBurialMaskProg).toFixed(3)})`);
        lipGrad.addColorStop(1, 'rgba(6, 8, 12, 0)');
        ctx.fillStyle = lipGrad;
        ctx.fillRect(effCx - spanW, maskTopY - 24, spanW * 2, 64);
        ctx.restore();
      } else if (ch1RescueWeight > 0.01 && (cid === 'xiaoying' || cid === 'ayong' || cid === 'miaozhu')) {
        // Chapter 1 Seamless Vertex-Welded Rescue Posture ('屈膝俯身抬梁 / 提灯照亮残骸'):
        // Renders in a single continuous skinned pass so planted soles stay locked on the flagstones,
        // walkBlend crossfades naturally upon arrival (zero 1-frame snap or mid-run waist slicing!),
        // and Ayong's akimbo hand, crimson sash & articulated shoulder-pivoted left arm bend seamlessly!
        const w = ch1RescueWeight;
        const isXiaoyingRescue = cid === 'xiaoying';
        const isAyongRescue = cid === 'ayong';
        const liveStrain = !g.spirit && !g.reducedMotion && g.ch1RewindT < 0;
        const effortSeed = isXiaoyingRescue ? 3.1 : isAyongRescue ? 11.7 : 23.4;
        const effortWarp = liveStrain ? perlin1D(g.fxTime * 0.42 + effortSeed) * 0.85 : 0;
        const heavePulse = liveStrain
          ? 0.5 + 0.5 * Math.sin(g.fxTime * (isXiaoyingRescue ? 2.6 : 2.05) + effortWarp)
          : 0;
        const strainWave = liveStrain
          ? perlin1D(g.fxTime * 2.1 + effortSeed * 1.7) * (0.45 + 0.55 * heavePulse) * w
          : 0;
        const heaveLiftDy =
          liveStrain && (isXiaoyingRescue || isAyongRescue)
            ? -(heavePulse - 0.5) * (isXiaoyingRescue ? 1.8 : 2.1)
            : 0;
        const heaveLeanDx =
          liveStrain && (isXiaoyingRescue || isAyongRescue)
            ? (heavePulse - 0.45) * (isXiaoyingRescue ? 1.25 : 1.45) + strainWave * 0.65
            : strainWave * 0.45;

        const rescueAnim =
          anim.turn.visualFacing !== 1 || anim.facing !== 1
            ? {
                ...anim,
                facing: 1 as const,
                facingVisual: 1,
                turn: {
                  ...anim.turn,
                  visualFacing: 1 as const,
                  targetFacing: 1 as const,
                },
              }
            : anim;

        drawArticulatedCharacter(
          ctx,
          gradedImg,
          metrics,
          effCx,
          effCy,
          drawW,
          effDrawH,
          effRotation,
          correctedEffAlpha,
          {
            cid,
            fxTime: g.fxTime,
            livingClock: g.livingClock,
            worldX: renderWorldX,
            breeze: g.breeze,
            rainPhase: g.rainPhase,
            reducedMotion: g.reducedMotion,
            spirit: g.spirit,
            anim: rescueAnim,
            react,
            isWorking: false,
            isDancing: false,
            idleGazeX: 0.36,
            idleGazeY: 0.82,
            walkSheet,
            rescuePosture: {
              weight: w,
              kneeDipPx: (isXiaoyingRescue ? 10.2 : isAyongRescue ? 9.0 : 6.0) + heaveLiftDy,
              forwardLeanPx: (isXiaoyingRescue ? 12.8 : isAyongRescue ? 11.4 : 8.4) + heaveLeanDx,
              headNodPx: isXiaoyingRescue ? 2.2 : isAyongRescue ? 1.9 : 1.7,
              armAngleOverride: isAyongRescue ? 0.14 - heavePulse * 0.065 * w : undefined,
              lanternBoostRad: cid === 'miaozhu' ? 0.09 : undefined,
            },
          },
        );

        // Warm forward lantern glow strictly from Miaozhu's outstretched lantern illuminating the rubble & rescuers
        if (cid === 'miaozhu' && g.fxQuality !== 'low') {
          const standMix = 1 - computeWalkSheetMix(clamp(rescueAnim.walkBlend, 0, 1), Boolean(walkSheet?.img));
          const glowWeight = w * standMix;
          if (glowWeight > 0.04) {
            const visibleH = Math.max(60, (metrics.bottomY - metrics.topY) * effDrawH);
            const glowX = effCx + 46 * glowWeight;
            const glowY = staticGroundY - visibleH * 0.44 + 8;
            const lAlpha = (g.spirit ? 0.14 : 0.24) * glowWeight * correctedEffAlpha;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            drawCachedRadialGlow(ctx, glowX, glowY, 76, 1.0, 0.78, 0.42, lAlpha, 0.45, 0.28);
            ctx.restore();
          }
        }
      } else {
        // Apply ground-pinned vertical knee-cushion settle directly at staticGroundY (zero horizontal skewX shear):
        // At y = 0 (soles), vertical compression (scaleY * 0 = 0) evaluates to strictly 0px so shoes remain 100% locked onto the flagstones.
        const stopCarryY = stopEase && !g.spirit ? stopEase.inertiaCarryY : 0;
        const hasStopMassSettle = stopCarryY > 0.02;
        if (hasStopMassSettle) {
          const visH = Math.max(110, (metrics.bottomY - metrics.topY) * effDrawH);
          const anchorY = staticGroundY + soleLockShadowY;
          const stopScaleY = 1 - clamp(stopCarryY / visH, 0, 0.010);
          ctx.save();
          ctx.translate(effCx, anchorY);
          ctx.transform(1, 0, 0, stopScaleY, 0, 0);
          ctx.translate(-effCx, -anchorY);
        }
        if (useAdiHold && adiHoldImg && adiHoldMetrics && adiHoldWeight > 0.01) {
          const hw = adiHoldWeight;
          const coupledDx = g.palanquinHoldPhysics.gripDx * hw;
          const coupledDy = g.palanquinHoldPhysics.gripDy * hw;
          const holdAnim =
            hw > 0.5 && anim.turn.visualFacing !== anim.holdPalanquinDir
              ? {
                  ...anim,
                  facing: anim.holdPalanquinDir,
                  facingVisual: anim.holdPalanquinDir,
                  turn: {
                    ...anim.turn,
                    visualFacing: anim.holdPalanquinDir,
                    targetFacing: anim.holdPalanquinDir,
                  },
                }
              : anim;

          if (hw < 0.985) {
            const standAlpha = computeCharDrawAlpha(effAlpha * (1 - hw), hasLayerOverlap, true);
            if (standAlpha > 0.012) {
              drawArticulatedCharacter(ctx, gradedImg, metrics, effCx, effCy, drawW, effDrawH, effRotation, standAlpha, {
                cid,
                fxTime: g.fxTime,
                livingClock: g.livingClock,
                worldX: renderWorldX,
                breeze: g.breeze,
                rainPhase: g.rainPhase,
                reducedMotion: g.reducedMotion,
                spirit: g.spirit,
                anim: holdAnim,
                react,
                isWorking: false,
                isDancing: false,
                idleGazeX: idleGazeHeadX,
                idleGazeY: idleGazeHeadY,
                idleTorsoDx: idlePerlinTorsoDx,
                idleBreathModY: idlePerlinBreathLiftY,
                holdPoleCoupledDx: coupledDx,
                holdPoleCoupledDy: coupledDy,
                walkSheet,
              });
            }
          }

          const holdAlpha = computeCharDrawAlpha(effAlpha * hw, hasLayerOverlap, hw < 0.985);
          const holdCy = staticGroundY - (adiHoldMetrics.bottomY - 0.5) * effDrawH;
          drawArticulatedCharacter(
            ctx,
            adiHoldImg,
            adiHoldMetrics,
            effCx,
            holdCy,
            drawW,
            effDrawH,
            effRotation,
            holdAlpha,
            {
              cid,
              fxTime: g.fxTime,
              livingClock: g.livingClock,
              worldX: renderWorldX,
              breeze: g.breeze,
              rainPhase: g.rainPhase,
              reducedMotion: g.reducedMotion,
              spirit: g.spirit,
              anim: holdAnim,
              react,
              isWorking: false,
              isDancing: false,
              idleGazeX: idleGazeHeadX,
              idleGazeY: idleGazeHeadY,
              idleTorsoDx: idlePerlinTorsoDx * 0.5,
              idleBreathModY: idlePerlinBreathLiftY,
              holdPoleCoupledDx: coupledDx,
              holdPoleCoupledDy: coupledDy,
              walkSheet: undefined,
            },
          );
        } else {
          const ayHoldW =
            cid === 'ayong' ? clamp((anim.holdPalanquinBlend ?? 0) * (1 - wb * 1.25), 0, 1) : 0;
          const ayCoupledDx =
            ayHoldW > 0.02 && g.palanquinHoldPhysics.active
              ? -g.palanquinHoldPhysics.gripDx * 0.42 * ayHoldW
              : 0;
          const ayCoupledDy =
            ayHoldW > 0.02 && g.palanquinHoldPhysics.active
              ? clamp(
                  (g.palanquinHoldPhysics.dy - g.palanquinHoldPhysics.poleSide * 72 * g.palanquinHoldPhysics.rot) *
                    0.68 *
                    ayHoldW,
                  -2.4,
                  3.2,
                )
              : 0;
          drawArticulatedCharacter(ctx, gradedImg, metrics, effCx, effCy, drawW, effDrawH, effRotation, correctedEffAlpha, {
            cid,
            fxTime: g.fxTime,
            livingClock: g.livingClock,
            worldX: renderWorldX,
            breeze: g.breeze,
            rainPhase: g.rainPhase,
            reducedMotion: g.reducedMotion,
            spirit: g.spirit,
            anim,
            react,
            isWorking: isWorking && wb < 0.12,
            isDancing: isXiaoyingLeadingDance && wb < 0.12,
            idleGazeX: idleGazeHeadX,
            idleGazeY: idleGazeHeadY,
            idleTorsoDx: idlePerlinTorsoDx,
            idleBreathModY: idlePerlinBreathLiftY,
            holdPoleCoupledDx: ayCoupledDx,
            holdPoleCoupledDy: ayCoupledDy,
            walkSheet,
          });
        }
        if (hasStopMassSettle) {
          ctx.restore();
        }
      }

      // Item 5: Continuous directional warm Character Rim/Key Light (zero discrete step jumps as characters walk past lights)
      if (!adiBuried && !g.spirit && g.fxQuality !== 'low' && lightSample.smoothTotal > 0.04) {
        const rimAlpha = clamp(lightSample.smoothTotal * 0.28 * alpha * (1 - g.spiritMix), 0, 0.22);
        if (rimAlpha > 0.012) {
          const figTopY = cy + (metrics.topY - 0.5) * drawH;
          const figBotY = cy + (metrics.bottomY - 0.5) * drawH;
          const figH = Math.max(24, figBotY - figTopY);
          const halfBodyW = Math.max(12, metrics.footWidth * drawW * 0.62);
          const rimX = cx + lightSample.smoothDir * halfBodyW * 0.68;
          const rimMidY = figTopY + figH * 0.42;
          const rx = Math.max(12, halfBodyW * 0.62);
          const ry = figH * 0.44;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(rimX, rimMidY);
          ctx.scale(1, ry / Math.max(1, rx));
          drawCachedRadialGlow(ctx, 0, 0, rx, 1.0, 0.74, 0.36, rimAlpha, 0.5, 0.35);
          ctx.restore();
        }
      }
    },
  });
}

function getSpiritAchengWorldPos(g: YexunEngine): {
  x: number;
  y: number;
  depthY: number;
  tilt: number;
} {
  const cur = g.npos(g.current);
  const useSpring = !g.reducedMotion && (g.achengPos.x !== 0 || g.achengPos.y !== 0);
  if (useSpring) {
    const velTilt = clamp(g.achengVel.x * 0.00015, -0.055, 0.055);
    const swayWarp = perlin1D(g.fxTime * 0.24 + 9.2) * 0.85;
    const gentleSway =
      Math.sin(g.fxTime * 0.78 + swayWarp) * 0.0028 + perlin1D(g.fxTime * 0.35 + 41.6) * 0.0026;
    return {
      x: g.achengPos.x,
      y: g.achengPos.y,
      depthY: cur.y - 6,
      tilt: velTilt + gentleSway,
    };
  }
  const bobWarp = g.reducedMotion ? 0 : perlin1D(g.fxTime * 0.25 + 14.8) * 1.1;
  const bob = g.reducedMotion
    ? 0
    : Math.sin(g.fxTime * 1.05 + bobWarp) * 3.8 + perlin1D(g.fxTime * 0.38 + 53.2) * 1.5;
  return {
    x: cur.x - 78,
    y: cur.y - 95 + bob,
    depthY: cur.y - 6,
    tilt: 0,
  };
}

interface AchengSpiritSpriteCache {
  orb: HTMLCanvasElement;
  streak: HTMLCanvasElement;
  spark: HTMLCanvasElement;
  mist: HTMLCanvasElement;
}

let cachedAchengSpiritSprites: AchengSpiritSpriteCache | null = null;

/**
 * Pre-bakes translucent cyan spirit-glow sprites ONCE onto offscreen canvases so particle & mist
 * rendering performs zero per-frame CanvasGradient allocations and stays 60fps across mobile & desktop GPUs.
 */
function getAchengSpiritSprites(): AchengSpiritSpriteCache | null {
  if (cachedAchengSpiritSprites) return cachedAchengSpiritSprites;
  if (typeof document === 'undefined') return null;

  // 1. Luminous radial cyan spirit orb (64x64)
  const orb = document.createElement('canvas');
  orb.width = 64;
  orb.height = 64;
  const octx = orb.getContext('2d');
  if (octx) {
    const g = octx.createRadialGradient(32, 32, 0, 32, 32, 31);
    g.addColorStop(0, 'rgba(224, 255, 253, 0.96)');
    g.addColorStop(0.28, 'rgba(104, 245, 238, 0.64)');
    g.addColorStop(0.64, 'rgba(52, 204, 214, 0.22)');
    g.addColorStop(1, 'rgba(38, 174, 198, 0)');
    octx.fillStyle = g;
    octx.fillRect(0, 0, 64, 64);
  }

  // 2. Tapered horizontal cyan light filament for distance-stretched high-speed trails (128x24)
  const streak = document.createElement('canvas');
  streak.width = 128;
  streak.height = 24;
  const sctx = streak.getContext('2d');
  if (sctx) {
    // Soft outer luminous cyan sheath
    const outer = sctx.createLinearGradient(0, 12, 126, 12);
    outer.addColorStop(0, 'rgba(52, 210, 220, 0)');
    outer.addColorStop(0.45, 'rgba(92, 242, 236, 0.36)');
    outer.addColorStop(0.84, 'rgba(176, 255, 250, 0.62)');
    outer.addColorStop(1, 'rgba(220, 255, 254, 0)');
    sctx.fillStyle = outer;
    sctx.beginPath();
    sctx.ellipse(68, 12, 58, 9.5, 0, 0, TAU);
    sctx.fill();

    // Slender high-luminance pearl-cyan core filament
    const core = sctx.createLinearGradient(16, 12, 122, 12);
    core.addColorStop(0, 'rgba(112, 246, 242, 0)');
    core.addColorStop(0.55, 'rgba(176, 255, 252, 0.78)');
    core.addColorStop(0.88, 'rgba(238, 255, 255, 0.98)');
    core.addColorStop(1, 'rgba(238, 255, 255, 0)');
    sctx.fillStyle = core;
    sctx.beginPath();
    sctx.ellipse(76, 12, 46, 3.2, 0, 0, TAU);
    sctx.fill();
  }

  // 3. Delicate 4-point cyan diamond starlight spark (32x32)
  const spark = document.createElement('canvas');
  spark.width = 32;
  spark.height = 32;
  const kctx = spark.getContext('2d');
  if (kctx) {
    const sg = kctx.createRadialGradient(16, 16, 0, 16, 16, 15);
    sg.addColorStop(0, 'rgba(224, 255, 254, 0.75)');
    sg.addColorStop(0.45, 'rgba(104, 244, 238, 0.25)');
    sg.addColorStop(1, 'rgba(54, 200, 214, 0)');
    kctx.fillStyle = sg;
    kctx.fillRect(0, 0, 32, 32);

    kctx.fillStyle = 'rgba(226, 255, 253, 0.96)';
    kctx.beginPath();
    kctx.moveTo(16, 4);
    kctx.lineTo(19.2, 16);
    kctx.lineTo(16, 28);
    kctx.lineTo(12.8, 16);
    kctx.closePath();
    kctx.fill();
  }

  // 4. Soft celadon incense-mist puff for ankle trail (64x64)
  const mist = document.createElement('canvas');
  mist.width = 64;
  mist.height = 64;
  const mctx = mist.getContext('2d');
  if (mctx) {
    const mg = mctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    mg.addColorStop(0, 'rgba(158, 245, 240, 0.92)');
    mg.addColorStop(0.55, 'rgba(97, 204, 209, 0.44)');
    mg.addColorStop(1, 'rgba(76, 173, 184, 0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 64, 64);
  }

  cachedAchengSpiritSprites = { orb, streak, spark, mist };
  return cachedAchengSpiritSprites;
}

function pushFloatingAchengItem(items: SceneRenderItem[], g: YexunEngine): void {
  if (!g.spirit || !g.nodes[g.current]) return;
  const spec = ALL_CHAR_ART.acheng;
  if (!spec) return;
  const file = spec[0];
  const rawImg = g.assets.get(file);
  if (!rawImg) return;

  // Preserve Ah Cheng's rich Chaoshan gouache palette (deep indigo, vermilion sash, glowing lotus lantern) with subtle Spirit Realm integration
  const grade: SceneGradeSpec = {
    r: 0.92,
    g: 0.98,
    b: 1.0,
    veilColor: [38, 122, 134],
    veilAlpha: 0.06,
    bottomAo: 0,
    bottomFade: 0.16,
    topRimAlpha: 0.2,
    warmth: 0,
    lightSide: 0,
  };
  const rawGradedAcheng = g.assets.getSceneGraded(file, grade);
  if (!rawGradedAcheng) return;
  const img = preprocessCharSoftEdgeSprite(rawGradedAcheng, g.fxQuality !== 'low');

  // Cached luminous cyan-celadon spirit-phantom sprite for translucent movement & possession afterimages
  const ghostGrade: SceneGradeSpec = {
    r: 0.42,
    g: 1.0,
    b: 1.0,
    veilColor: [84, 240, 232],
    veilAlpha: 0.56,
    bottomAo: 0,
    bottomFade: 0.36,
    topRimAlpha: 0.5,
    warmth: 0,
    lightSide: 0,
  };
  const trailImg = g.assets.getSceneGraded(file, ghostGrade) ?? img;

  const soul = getSpiritAchengWorldPos(g);
  const curNode = g.npos(g.current);
  const nodeScreenX = curNode.x - g.camX;
  const nodeScreenY = curNode.y;
  const targetH = spec[1];
  const hfrac = spec[2];
  const pivotY = spec[3];
  const s = targetH / (rawImg.naturalHeight * hfrac);
  const cx = soul.x - g.camX;
  const cy = soul.y + targetH * (0.5 - pivotY);
  const drawW = rawImg.naturalWidth * s;
  const drawH = rawImg.naturalHeight * s;

  const metrics = g.assets.getMetrics(file);
  const hemY = cy + (metrics.bottomY - 0.5) * drawH;
  const depthY = soul.depthY;

  const speed = Math.hypot(g.achengVel.x, g.achengVel.y);
  const speedNorm = clamp(speed / 460, 0, 1);
  const isUrgent = g.phase === 'playing' && g.remaining > 0 && g.remaining <= 30;
  const urgency = isUrgent ? clamp(1 - g.remaining / 30, 0, 1) : 0;

  // Ethereal translucency: briefly thins into luminous smoke when dashing between vessels, flickers softly when incense runs low
  const urgencyFlicker =
    urgency > 0 && !g.reducedMotion
      ? Math.sin(g.fxTime * 15.5) * 0.055 * urgency + Math.sin(g.fxTime * 27.3) * 0.03 * urgency
      : 0;
  const bodyAlpha = clamp(0.84 - speedNorm * 0.16 - urgency * 0.12 + urgencyFlicker, 0.52, 0.88);

  const sprites = getAchengSpiritSprites();
  const remStretchGlobal = g.achengTrailStretch;

  const drawSpiritParticleLayer = (
    ctx: CanvasRenderingContext2D,
    targetLayer: 'back' | 'front',
    time: number,
  ) => {
    const list = g.achengSpiritParticles;
    if (!list || list.length === 0 || !sprites) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const layerAlphaMult = targetLayer === 'back' ? 0.72 : 0.94;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.layer !== targetLayer) continue;
      const life = clamp(p.age / Math.max(0.05, p.maxAge), 0, 1);
      // Smooth fade-in then misty fade-out; trail filaments gently attenuate as Ah Cheng settles into idle hover
      const env = Math.sin(life * Math.PI);
      const pulse = 0.84 + 0.16 * Math.sin(time * 5.2 + p.phase);
      const effectiveStretch = p.isTrail
        ? clamp(p.stretch * 0.72 + remStretchGlobal * 0.28, 0, 1)
        : p.stretch;
      const hoverFade = p.isTrail ? 0.34 + 0.66 * Math.pow(effectiveStretch, 0.55) : 1.0;
      const a = env * p.alpha * pulse * layerAlphaMult * hoverFade;
      if (a <= 0.014) continue;

      const px = p.x - g.camX;
      const py = p.y;
      if (px < -100 || px > 1380 || py < -100 || py > 820) continue;

      ctx.globalAlpha = clamp(a, 0, 1);

      if (p.kind === 'wisp' || (p.isTrail && effectiveStretch > 0.22)) {
        // Distance-driven trail scaling: longer & slimmer at high speed / large remaining distance, contracts smoothly at rest
        const spd = Math.hypot(p.vx, p.vy);
        const ang = spd > 3 ? Math.atan2(p.vy, p.vx) : -Math.PI * 0.5;
        const lifeTaper = 1 - life * 0.38;
        const speedBoost = clamp(spd / 95, 0, 1.35);
        const lenScale = 1.0 + effectiveStretch * 2.55 + speedBoost * 0.65;
        const widthScale = Math.max(0.4, 1.0 - effectiveStretch * 0.56);
        const drawLen = p.size * 5.2 * lenScale * lifeTaper;
        const drawThick = Math.max(2.2, p.size * 2.15 * widthScale * (1 - life * 0.3));

        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.drawImage(sprites.streak, -drawLen * 0.76, -drawThick * 0.5, drawLen, drawThick);
        ctx.rotate(-ang);
        ctx.translate(-px, -py);
      } else if (p.kind === 'orb') {
        // Pure axis-aligned GPU blit (zero matrix rotation, zero gradient allocation)
        const r = p.size * (0.85 + (1 - life) * 0.5) * 2.75;
        ctx.drawImage(sprites.orb, px - r, py - r, r * 2, r * 2);
      } else {
        const sr = p.size * (1.35 - life * 0.45) * 2.3;
        ctx.drawImage(sprites.spark, px - sr, py - sr, sr * 2, sr * 2);
      }
    }
    ctx.restore();
  };

  items.push({
    kind: 'acheng',
    id: '__spirit_acheng',
    file,
    img,
    metrics,
    grade,
    worldX: soul.x,
    cx,
    cy,
    drawW,
    drawH,
    footX: cx,
    footY: depthY,
    footW: drawW * 0.45,
    zIndex: g.computeZIndex(depthY, { layer: 'spirit', anchorY: depthY }),
    rotation: soul.tilt,
    alpha: bodyAlpha,
    scale: 1,
    hasShadow: false,
    shadowStrength: 0,
    hasReflection: false,
    isWater: false,
    customDraw: (ctx) => {
      const t = g.fxTime;
      const flipSign = g.achengFacingVisual >= 0 ? 1 : -1;
      const cosT = Math.cos(soul.tilt);
      const sinT = Math.sin(soul.tilt);
      const toWorldOffset = (lx: number, ly: number) => ({
        x: cx + lx * flipSign * cosT - ly * sinT,
        y: cy + lx * flipSign * sinT + ly * cosT,
      });

      // 1. Delicate celadon-and-gold incense spirit tether linking floating ankle mist to the possessed vessel core
      if (g.fxQuality !== 'low') {
        const tailAnchor = toWorldOffset(-drawW * 0.06, drawH * 0.38);
        const dxN = nodeScreenX - tailAnchor.x;
        const dyN = nodeScreenY - tailAnchor.y;
        const tetherDist = Math.hypot(dxN, dyN);
        if (tetherDist > 12 && tetherDist < 520) {
          const waveA = g.reducedMotion ? 0 : Math.sin(t * 2.3) * 14;
          const waveB = g.reducedMotion ? 0 : Math.cos(t * 1.85 + 1.1) * 11;
          const mid1X = lerp(tailAnchor.x, nodeScreenX, 0.34) + waveA;
          const mid1Y = lerp(tailAnchor.y, nodeScreenY, 0.34) + 12 + waveB * 0.4;
          const mid2X = lerp(tailAnchor.x, nodeScreenX, 0.7) - waveB;
          const mid2Y = lerp(tailAnchor.y, nodeScreenY, 0.7) - 6 - waveA * 0.35;

          ctx.save();
          const tetherGrad = ctx.createLinearGradient(
            tailAnchor.x,
            tailAnchor.y,
            nodeScreenX,
            nodeScreenY,
          );
          tetherGrad.addColorStop(0, rgba(0.56, 0.94, 0.92, 0.34));
          tetherGrad.addColorStop(0.55, rgba(0.46, 0.9, 0.88, 0.24));
          tetherGrad.addColorStop(1, rgba(0.96, 0.78, 0.44, 0.3));

          ctx.strokeStyle = tetherGrad;
          ctx.lineWidth = 2.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailAnchor.x, tailAnchor.y);
          ctx.bezierCurveTo(mid1X, mid1Y, mid2X, mid2Y, nodeScreenX, nodeScreenY);
          ctx.stroke();

          // Secondary whisper-thin amber living-breath filament
          ctx.strokeStyle = rgba(0.98, 0.82, 0.48, 0.17);
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(tailAnchor.x, tailAnchor.y - 4);
          ctx.bezierCurveTo(
            mid1X - waveB * 0.55,
            mid1Y - 6,
            mid2X + waveA * 0.45,
            mid2Y + 5,
            nodeScreenX,
            nodeScreenY,
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Luminous cyan-celadon motion wake ribbon + ethereal silhouette afterimages during movement & possession
      if (!g.reducedMotion && g.achengTrail.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 2a. Silky translucent cyan spirit-wake ribbon connecting afterimage trail samples
        if (g.achengTrail.length >= 2 && g.fxQuality !== 'low') {
          for (let ti = 0; ti < g.achengTrail.length - 1; ti++) {
            const aPt = g.achengTrail[ti];
            const bPt = g.achengTrail[ti + 1];
            const avgAge = (aPt.age + bPt.age) * 0.5;
            const ribAlpha = Math.pow(1 - clamp(avgAge, 0, 1), 1.8) * 0.24;
            if (ribAlpha <= 0.01) continue;
            const ax = aPt.x - g.camX;
            const ay = aPt.y + targetH * (0.5 - pivotY) + drawH * 0.06 - aPt.age * 8;
            const bx = bPt.x - g.camX;
            const by = bPt.y + targetH * (0.5 - pivotY) + drawH * 0.06 - bPt.age * 8;
            ctx.strokeStyle = rgba(0.42, 0.94, 0.92, ribAlpha);
            ctx.lineWidth = Math.max(2, (1 - avgAge) * 26);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // 2b. Additive luminous cyan-celadon phantom silhouette afterimages
        for (let ti = 0; ti < g.achengTrail.length; ti++) {
          const tr = g.achengTrail[ti];
          const age = clamp(tr.age, 0, 1);
          const strength = tr.strength ?? 1.0;
          const fade = Math.pow(1 - age, 1.75) * (0.34 + speedNorm * 0.14) * clamp(strength, 0.55, 1.25);
          if (fade <= 0.014) continue;
          const ghostScale = (tr.scale ?? 1.0) * (1.0 - age * 0.075);
          const tcx = tr.x - g.camX;
          const tcy = tr.y + targetH * (0.5 - pivotY) - age * 10;

          // Subtle cyan halo centered behind each fading afterimage phantom
          if (g.fxQuality !== 'low') {
            drawGlow(ctx, tcx, tcy + drawH * 0.04, 42 * ghostScale, 0.36, 0.94, 0.92, fade * 0.24);
          }

          drawFluidSpiritCharacter(
            ctx,
            trailImg,
            metrics,
            tcx,
            tcy,
            drawW * ghostScale,
            drawH * ghostScale,
            tr.tilt,
            tr.facing,
            fade,
            t - age * 0.26,
            g.achengVel.x,
            g.achengVel.y,
            true,
            false,
          );
        }
        ctx.restore();
      }

      // 3. Soft translucent cyan spirit-realm body halo + rising celadon incense-smoke pool behind Ah Cheng
      const breathHalo = g.reducedMotion ? 0 : Math.sin(t * 1.9) * 5;
      drawGlow(ctx, cx, cy - drawH * 0.04, 66 + breathHalo, 0.34, 0.92, 0.9, 0.14 + speedNorm * 0.05);
      const tailAuraR = 54 + (g.reducedMotion ? 0 : Math.sin(t * 1.9) * 4);
      drawGlow(ctx, cx, hemY - 18, tailAuraR, 0.36, 0.9, 0.88, 0.17);

      if (!g.reducedMotion && g.fxQuality !== 'low' && sprites) {
        ctx.save();
        const puffCount = g.fxQuality === 'high' ? 5 : 3;
        for (let pi = 0; pi < puffCount; pi++) {
          const phase = (t * (0.28 + pi * 0.04) + pi * 0.37) % 1;
          const puffAlpha = Math.sin(phase * Math.PI) * (0.16 + speedNorm * 0.06);
          if (puffAlpha <= 0.008) continue;
          const px =
            cx +
            Math.sin(t * 1.4 + pi * 2.1) * (10 + phase * 12) -
            g.achengVel.x * 0.015 * phase;
          const py = hemY - 10 - phase * 58;
          const pr = 11 + phase * 18;
          ctx.globalAlpha = puffAlpha;
          ctx.drawImage(sprites.mist, px - pr, py - pr, pr * 2, pr * 2);
        }
        ctx.restore();
      }

      // 3b. Back-layer translucent cyan spirit-glow particles floating softly behind Ah Cheng
      if (!g.reducedMotion) {
        drawSpiritParticleLayer(ctx, 'back', t);
      }

      // 4. Main fluid floating spirit body (slight spectral horizontal shimmer when incense < 30s)
      const jitterX =
        urgency > 0 && !g.reducedMotion
          ? Math.sin(t * 31.0) * 1.4 * urgency
          : 0;
      drawFluidSpiritCharacter(
        ctx,
        img,
        metrics,
        cx + jitterX,
        cy,
        drawW,
        drawH,
        soul.tilt,
        g.achengFacingVisual,
        bodyAlpha,
        t,
        g.achengVel.x,
        g.achengVel.y,
        g.reducedMotion,
        true,
      );

      // 5. Chaoshan Lotus Paper Lantern warm living-breath glow (荷花油纸提灯暖金烛光) + chest life-ember pulse
      const heartbeat = g.reducedMotion
        ? 0.5
        : 0.5 + 0.35 * Math.sin(t * 2.4) + 0.15 * Math.sin(t * 4.8 + 0.6);
      const lanternPos = toWorldOffset(drawW * 0.305, drawH * 0.11);
      const lanternR = 38 + heartbeat * 9;
      drawGlow(
        ctx,
        lanternPos.x,
        lanternPos.y,
        lanternR,
        1.0,
        0.74,
        0.34,
        0.24 + heartbeat * 0.1,
      );
      drawGlow(
        ctx,
        lanternPos.x,
        lanternPos.y,
        14 + heartbeat * 3.5,
        1.0,
        0.92,
        0.64,
        0.32 + heartbeat * 0.12,
      );

      // Subtle warm living-breath ember over his heart (foreshadows his living body sustained by the Ever-Burning Lamp)
      const heartPos = toWorldOffset(-drawW * 0.02, -drawH * 0.18);
      drawGlow(
        ctx,
        heartPos.x,
        heartPos.y,
        20 + heartbeat * 4.5,
        1.0,
        0.76,
        0.42,
        0.08 + heartbeat * 0.04 + urgency * 0.04,
      );

      // 6. Front-layer translucent cyan spirit-glow particles (orbs, wisps & diamond sparks) drifting over Ah Cheng
      if (!g.reducedMotion) {
        drawSpiritParticleLayer(ctx, 'front', t);
      }

      // 6b. Rising celadon soul-sparks & warm lantern motes curling off the lotus lantern and ankles
      if (!g.reducedMotion && g.fxQuality !== 'low') {
        ctx.save();
        const moteCount = g.fxQuality === 'high' ? 8 : 4;
        for (let mi = 0; mi < moteCount; mi++) {
          const speedRate = 0.32 + (mi % 3) * 0.1 + urgency * 0.18;
          const phase = (t * speedRate + mi * 0.213) % 1;
          const alpha = Math.sin(phase * Math.PI) * (0.68 - phase * 0.25);
          if (alpha <= 0.02) continue;
          const fromLantern = mi < 2;
          const base = fromLantern
            ? lanternPos
            : toWorldOffset(
                ((mi % 5) - 2) * drawW * 0.09,
                drawH * (0.14 + (mi % 3) * 0.11),
              );
          const driftX =
            Math.sin(t * 2.1 + mi * 1.9) * (fromLantern ? 6 : 11) -
            g.achengVel.x * 0.018 * phase;
          const riseY = -phase * (fromLantern ? 38 : 68);
          const mx = base.x + driftX;
          const my = base.y + riseY;
          const mr = (fromLantern ? 1.55 : 1.35) * (1 - phase * 0.45);
          const isWarmEmber = fromLantern || mi % 3 === 0 || (urgency > 0.35 && mi % 2 === 0);
          ctx.fillStyle = isWarmEmber
            ? urgency > 0.4 && !fromLantern
              ? rgba(1.0, 0.56, 0.38, alpha * 0.85)
              : rgba(1.0, 0.84, 0.48, alpha * 0.82)
            : rgba(0.62, 0.96, 0.94, alpha * 0.78);
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  });
}

function drawSceneSprites(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const inGame =
    g.phase !== 'title' &&
    g.phase !== 'opening' &&
    g.phase !== 'interlude' &&
    g.phase !== 'epilogue' &&
    !(g.phase === 'ending' && g.endingT >= g.endingDuration);

  if (!inGame) return;

  // Advance renderer-side character Lerp & waypoint timing for this frame
  beginRenderCharMotionFrame(g);

  // 1. Background painting + Perlin trembling wall-cast candlelight & Xuan-ink shadow projection + ground mist & living water glints
  drawBackground(ctx, g);
  drawPerlinWallLightProjection(ctx, g);
  drawGroundHorizonMist(ctx, g);
  drawLivingWaterGlints(ctx, g);

  // Ch8 water reflection of new sedan (distant river plane)
  if (
    g.chapter === 8 &&
    g.flags.update1 &&
    (g.seg6 === 5 || (g.seg6 === 6 && g.camX > 1400))
  ) {
    const reflImg = g.assets.getSoftReflection('obj4_sedannew.webp', 0.78, 0.87, 0.96);
    if (reflImg) {
      const w = reflImg.width * 2;
      const h = reflImg.height * 2;
      if (w > 0 && h > 0) {
        const rs = 100.0 / (h * 0.907);
        drawCenteredImage(
          ctx,
          reflImg,
          2958 - g.camX,
          602,
          w * rs,
          h * rs * 0.42,
          0,
          0.46,
          true,
        );
      }
    }
  }

  // 2. Collect architectural supports, interactive objects, special props, characters, and spirit Acheng
  // into one unified dynamic z-index render queue
  const lights = collectSceneLights(g);
  const items: SceneRenderItem[] = [];

  pushSupportItems(items, g);

  const objArt = getObjArtForChapter(g.chapter);
  for (const id of Object.keys(objArt)) {
    pushObjectItem(items, g, lights, id, objArt[id]);
  }

  // Ch4 new sedan crafted by Xishu
  if (g.chapter === 4 && g.flags.newsedan_done) {
    const rawSn = g.assets.get('obj4_sedannew.webp');
    if (rawSn && rawSn.naturalWidth > 0 && rawSn.naturalHeight > 0) {
      const s = SEDAN_NEW_SPEC[0] / (rawSn.naturalHeight * SEDAN_NEW_SPEC[1]);
      const cx = SEDAN_NEW_POS.x - g.camX;
      const cy =
        SEDAN_NEW_POS.y +
        SEDAN_NEW_SPEC[3] +
        SEDAN_NEW_SPEC[0] * (0.5 - SEDAN_NEW_SPEC[2]);
      const drawW = rawSn.naturalWidth * s;
      const drawH = rawSn.naturalHeight * s;
      const metrics = g.assets.getMetrics('obj4_sedannew.webp');
      const lightSample =
        g.fxQuality !== 'low'
          ? sampleWarmLight(lights, SEDAN_NEW_POS.x, SEDAN_NEW_POS.y)
          : { warmth: 0 as const, lightSide: 0 as const };
      const grade = buildSceneGrade(g, {
        warmth: lightSample.warmth,
        lightSide: lightSample.lightSide,
        worldX: SEDAN_NEW_POS.x,
      });
      const snImg = g.assets.getSceneGraded('obj4_sedannew.webp', grade);
      if (snImg) {
        const footX = cx + (metrics.footCenterX - 0.5) * drawW;
        const footY = cy + (metrics.bottomY - 0.5) * drawH;
        items.push({
          kind: 'special',
          id: 'sedannew',
          file: 'obj4_sedannew.webp',
          img: snImg,
          metrics,
          grade,
          worldX: SEDAN_NEW_POS.x,
          cx,
          cy,
          drawW,
          drawH,
          footX,
          footY,
          footW: Math.max(24, metrics.footWidth * drawW),
          groundY: footY,
          depthLayer: 'object',
          zIndex: g.computeZIndex(footY, { layer: 'object' }),
          rotation: 0,
          alpha: 1,
          scale: 1,
          hasShadow: true,
          shadowStrength: 0.92,
          hasReflection: true,
          isWater: false,
        });
      }
    }
  }

  // Ch8 Zhizao apparition in spirit realm
  if (
    g.chapter === 8 &&
    g.spirit &&
    (g.seg6 === 5 || (g.seg6 === 6 && Boolean(g.flags.update1) && g.camX > 1400))
  ) {
    const rawZ = g.assets.get('char6_zhizao.webp');
    if (rawZ && rawZ.naturalWidth > 0 && rawZ.naturalHeight > 0) {
      const s = 190.0 / (rawZ.naturalHeight * 0.978);
      const cx = 2958 - g.camX;
      const cy = 480 + 190.0 * (0.5 - 0.495);
      const drawW = rawZ.naturalWidth * s;
      const drawH = rawZ.naturalHeight * s;
      const metrics = g.assets.getMetrics('char6_zhizao.webp');
      const grade = buildSceneGrade(g, {
        isSpiritApparition: true,
        noBottomAo: true,
      });
      const zImg = g.assets.getSceneGraded('char6_zhizao.webp', grade);
      if (zImg) {
        const zBob = g.reducedMotion ? 0 : Math.sin(g.fxTime * 1.15 + 0.8) * 3.0;
        const zAlpha = g.flags.update1 ? 0.92 : 0.62;
        const footX = cx + (metrics.footCenterX - 0.5) * drawW;
        const footY = cy + (metrics.bottomY - 0.5) * drawH;
        items.push({
          kind: 'special',
          id: 'zhizao',
          file: 'char6_zhizao.webp',
          img: zImg,
          metrics,
          grade,
          worldX: 2958,
          cx,
          cy: cy + zBob,
          drawW,
          drawH,
          footX,
          footY,
          footW: Math.max(26, metrics.footWidth * drawW),
          groundY: footY,
          zIndex: g.computeZIndex(footY, { layer: 'spirit' }),
          rotation: 0,
          alpha: zAlpha,
          scale: 1,
          facingX: -1,
          hasShadow: false,
          shadowStrength: 0,
          hasReflection: true,
          isWater: false,
          charDraw: (ctx) => {
            drawFluidSpiritCharacter(
              ctx,
              zImg,
              metrics,
              cx,
              cy + zBob,
              drawW,
              drawH,
              0,
              -1,
              zAlpha,
              g.fxTime,
              0,
              0,
              g.reducedMotion,
              false,
            );
          },
        });
      }
    }
  }

  // Characters by chapter (articulated 2-bone walking + curved-spine living idle)
  if (g.chapter === 1) {
    const adiDef = g.adiCenter();
    const adiBase = g.npcPos.adi ?? adiDef;
    const adiWorking = !g.npcWalking.adi && adiDef.x === 1055 && adiDef.y === 470;
    pushCharItem(
      items,
      g,
      lights,
      'adi',
      { x: adiBase.x - g.camX, y: adiBase.y },
      adiBase.x,
      null,
      1,
      0,
      1,
      adiWorking,
    );

    const mzBase = g.npcPos.miaozhu ?? { x: 264, y: 450 };
    pushCharItem(items, g, lights, 'miaozhu', { x: mzBase.x - g.camX, y: mzBase.y }, mzBase.x, null, 1, 0, 1);

    const ayBase = g.npcPos.ayong ?? { x: 608, y: 466 };
    pushCharItem(items, g, lights, 'ayong', { x: ayBase.x - g.camX, y: ayBase.y }, ayBase.x, null, 1, 0, 1);

    const xyBase = g.npcPos.xiaoying ?? { x: 545, y: 465 };
    pushCharItem(items, g, lights, 'xiaoying', { x: xyBase.x - g.camX, y: xyBase.y }, xyBase.x, null, 1, 0, 1);
  } else if (g.chapter === 2) {
    const ch2Defaults: Record<string, Vec2> = {
      adi: { x: 1606, y: 455 },
      miaozhu: { x: 136, y: 468 },
      xiaoying: { x: 715, y: 466 },
      lianshen: { x: 878, y: 462 },
      ayong: { x: 1825, y: 455 },
      xishu: { x: 1122, y: 465 },
    };
    for (const cid of ['adi', 'miaozhu', 'xiaoying', 'lianshen', 'ayong', 'xishu']) {
      const base = g.npcPos[cid] ?? ch2Defaults[cid];
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, null, 1, 0, 1);
    }
    if (g.phase === 'ending' && g.endingT >= 2.05 && g.endingT < 3.55) {
      const baEnter = clamp((g.endingT - 2.05) / 0.45, 0, 1);
      const baExit = clamp((3.55 - g.endingT) / 0.40, 0, 1);
      const ba = 0.92 * Math.min(baEnter, baExit);
      pushCharItem(
        items,
        g,
        lights,
        'backview',
        { x: 1505 - g.camX, y: 472 },
        1505,
        [0.08, 0.1, 0.14],
        clamp(ba, 0, 0.92),
      );
    }
  } else if (g.chapter === 3) {
    const ch3Defaults: Record<string, Vec2> = {
      liushu: { x: 846, y: 472 },
      keeper: { x: 580, y: 472 },
      shuisheng: { x: 1226, y: 472 },
      xiaoying: { x: 948, y: 478 },
      ayong: { x: 1118, y: 474 },
      adi: { x: 644, y: 480 },
      member_a: { x: 138, y: 472 },
      member_b: { x: 898, y: 470 },
    };
    for (const cid of Object.keys(ch3Defaults)) {
      const base = g.npcPos[cid] ?? ch3Defaults[cid];
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, null, 1, 0, 1);
    }
  } else if (g.chapter === 4) {
    const ch4Defaults: Record<string, Vec2> = {
      miaozhu: { x: 285, y: 360 },
      dengjiang: { x: 345, y: 364 },
      ayong: { x: 578, y: 360 },
      liushu: { x: 718, y: 358 },
      xiaoying: { x: 782, y: 360 },
      adi: { x: 1135, y: 326 },
      shuisheng: { x: 1230, y: 324 },
      xishu: { x: 2128, y: 336 },
      ferryman: { x: 2362, y: 348 },
    };
    for (const cid of Object.keys(ch4Defaults)) {
      const base = g.npcPos[cid] ?? ch4Defaults[cid];
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, null, 1, 0, 1);
    }
  } else if (g.chapter === 5) {
    // Chapter 5 (Night Vigil — 长明续命灯)
    const ch5Defaults: Record<string, Vec2> = {
      miaozhu: { x: 315, y: 492 },
      xiaoying: { x: 760, y: 492 },
      shuisheng: { x: 1295, y: 474 },
      lianshen: { x: 1715, y: 482 },
      adi: { x: 2055, y: 484 },
      ayong: { x: 2135, y: 474 },
      laobo: { x: 2358, y: 482 },
      liushu: { x: 2445, y: 472 },
      xishu: { x: 2872, y: 482 },
    };
    for (const cid of Object.keys(ch5Defaults)) {
      if (cid === 'shuisheng' && !g.flags.verse_done) continue;
      if ((cid === 'liushu' || cid === 'xishu') && g.seg5 !== 3) continue;
      const base = g.npcPos[cid] ?? ch5Defaults[cid];
      const customTint: [number, number, number] | null =
        cid === 'liushu' ? (g.spirit ? [0.3, 0.42, 0.55] : [0.3, 0.36, 0.46]) : null;
      const alpha = cid === 'liushu' ? 0.92 : 1.0;
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, customTint, alpha, 0, 1);
    }
  } else if (g.chapter === 6) {
    // Chapter 6 (Dual-Spirit Lamp Defense — 双魂守灯): Stalking Keeper + Temple Guardians
    const ch6Defaults: Record<string, Vec2> = {
      keeper: { x: 1420, y: 484 },
      miaozhu: { x: 290, y: 492 },
      xiaoying: { x: 840, y: 492 },
      adi: { x: 1960, y: 484 },
      ayong: { x: 2110, y: 474 },
      shuisheng: { x: 1255, y: 476 },
      xishu: { x: 2790, y: 482 },
    };
    for (const cid of Object.keys(ch6Defaults)) {
      const base = g.npcPos[cid] ?? ch6Defaults[cid];
      const customTint: [number, number, number] | null =
        cid === 'keeper' ? (g.spirit ? [0.46, 0.28, 0.34] : [0.42, 0.3, 0.32]) : null;
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, customTint, 1, 0, 1);
    }
  } else if (g.chapter === 7) {
    // Chapter 7 (63-Years-Ago Storm Bridge Climax — 雨桥未响锣): Young Sixth Uncle, Temple Elder, Lantern Artisan & Ferryman
    const ch7FbDefaults: Record<string, Vec2> = {
      liushu: { x: 1180, y: 326 },
      miaozhu: { x: 295, y: 360 },
      dengjiang: { x: 430, y: 364 },
      ferryman: { x: 2295, y: 348 },
    };
    for (const cid of Object.keys(ch7FbDefaults)) {
      const base = g.npcPos[cid] ?? ch7FbDefaults[cid];
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, null, 1, 0, 1);
    }
  } else if (g.chapter === 8) {
    const ch6Defaults = g.ch6NpcDefaults();
    for (const cid of Object.keys(ch6Defaults)) {
      const base = g.npcPos[cid] ?? ch6Defaults[cid];
      pushCharItem(items, g, lights, cid, { x: base.x - g.camX, y: base.y }, base.x, null, 1, 0, 1);
    }
  }

  // Ch1 ending hook sedan silhouette participates in Y-sorted depth queue (enters cleanly on Beat 3 at endingT >= 2.05s)
  if (g.chapter === 1 && g.phase === 'ending' && g.endingT >= 2.05 && g.endingT < 3.6) {
    const ha =
      g.endingT < 2.55
        ? (0.86 * (g.endingT - 2.05)) / 0.5
        : (0.86 * (3.6 - g.endingT)) / 0.95;
    const hsImg = g.assets.getTinted('obj_sedan.webp', 0.1, 0.13, 0.18);
    if (hsImg) {
      const w = hsImg instanceof HTMLImageElement ? hsImg.naturalWidth : hsImg.width;
      const h = hsImg instanceof HTMLImageElement ? hsImg.naturalHeight : hsImg.height;
      const s = 128.0 / (h * 0.968);
      const drawW = w * s;
      const drawH = h * s;
      const footY = 514;
      items.push({
        kind: 'special',
        id: '__ch1_ending_sedan',
        file: 'obj_sedan.webp',
        img: hsImg,
        worldX: 1148,
        cx: 1148 - g.camX,
        cy: 452,
        drawW,
        drawH,
        footX: 1148 - g.camX,
        footY,
        footW: drawW * 0.65,
        groundY: footY,
        zIndex: g.computeZIndex(footY, { layer: 'grounded' }),
        rotation: 0,
        alpha: clamp(ha, 0, 0.86),
        scale: 1,
        hasShadow: true,
        shadowStrength: 0.7,
        hasReflection: false,
        isWater: false,
      });
    }
  }

  // Ch1 '摇签' rim bamboo-slip rattle + motion arcs overlay (unmistakably visible shake BEFORE stick pops out at t=0.72)
  if (
    g.chapter === 1 &&
    g.ch1SticksShake.active &&
    !g.reducedMotion &&
    g.nodes.sticks &&
    g.ch1SticksShake.t >= 0.03 &&
    g.ch1SticksShake.t <= 0.80
  ) {
    const sp = g.npos('sticks');
    const u = g.ch1SticksShake.t;
    const p = clamp(u / 0.72, 0, 1);
    const rattleEnv = Math.sin(clamp((u - 0.03) / 0.77, 0, 1) * Math.PI);
    const shakeShiftX = Math.sin(p * Math.PI * 10.0) * rattleEnv * 5.2;
    const shakeShiftY = -Math.abs(Math.sin(p * Math.PI * 5.0)) * rattleEnv * 3.8;
    const rx = sp.x - g.camX + shakeShiftX;
    const ry = sp.y - 26 + shakeShiftY;
    items.push({
      kind: 'special',
      id: 'ch1_sticks_rattle',
      file: '',
      worldX: sp.x,
      cx: rx,
      cy: ry,
      drawW: 54,
      drawH: 38,
      footX: rx,
      footY: sp.y + 8,
      footW: 24,
      groundY: sp.y + 8,
      zIndex: g.computeZIndex(sp.y + 8, { layer: 'midground', bias: 16 }),
      rotation: 0,
      alpha: rattleEnv,
      scale: 1,
      hasShadow: false,
      shadowStrength: 0,
      hasReflection: false,
      isWater: false,
      customDraw: (c) => {
        c.save();
        // 5 bobbing bamboo fortune slips rattling up and down at the tube rim
        for (let k = 0; k < 5; k++) {
          const offset = (k - 2) * 4.8;
          const hop = Math.abs(Math.sin(u * Math.PI * 14.0 + k * 1.25)) * 14.5 * rattleEnv;
          const tilt = (k - 2) * 0.14 + Math.sin(u * Math.PI * 10.0 + k) * 0.22;
          c.save();
          c.translate(rx + offset, ry - hop);
          c.rotate(tilt);
          c.globalAlpha = 0.92 * rattleEnv;
          c.fillStyle = '#f2d99e';
          c.strokeStyle = '#3d2814';
          c.lineWidth = 1.05;
          c.fillRect(-2.0, -14, 4.0, 16);
          c.strokeRect(-2.0, -14, 4.0, 16);
          c.fillStyle = '#ca3b2b';
          c.fillRect(-2.0, -14, 4.0, 3.8);
          c.restore();
        }
        // Crisp warm golden kinetic shake arcs flanking the rattling bamboo tube
        c.globalAlpha = 0.72 * rattleEnv;
        c.strokeStyle = '#f6dca0';
        c.lineWidth = 1.8;
        c.lineCap = 'round';
        for (const side of [-1, 1] as const) {
          for (let ring = 0; ring < 2; ring++) {
            const rad = 18 + ring * 6.5;
            const arcPulse = Math.sin(u * Math.PI * 10.0 + ring * 0.9) * 0.14;
            c.beginPath();
            if (side < 0) {
              c.arc(rx - 6, ry + 12, rad, Math.PI * 0.78 + arcPulse, Math.PI * 1.22 + arcPulse);
            } else {
              c.arc(rx + 6, ry + 12, rad, -Math.PI * 0.22 + arcPulse, Math.PI * 0.22 + arcPulse);
            }
            c.stroke();
          }
        }
        c.restore();
      },
    });
  }

  // Item 3: Ch1 ejected bamboo divination slip tumbling & resting on the courtyard flagstones
  if (g.chapter === 1 && g.fallingStick.active && g.fallingStick.alpha > 0.01) {
    const fs = g.fallingStick;
    const sx = fs.x - g.camX;
    const sy = fs.y;
    const gy = fs.groundY;
    const lift = Math.max(0, gy - sy);
    const airborne = lift > 4 || fs.bounces < 2;
    const pickupReady = !airborne && g.canTriggerCh1StickPickup();
    const isHovered = pickupReady && g.ch1StickHovered;
    items.push({
      kind: 'special',
      id: 'ch1_falling_stick',
      file: '',
      worldX: fs.x,
      cx: sx,
      cy: sy,
      drawW: 52,
      drawH: 14,
      footX: sx,
      footY: gy,
      footW: 36,
      groundY: gy,
      zIndex: g.computeZIndex(gy, { layer: airborne ? 'midground' : 'grounded', bias: airborne ? 16 : 8 }),
      rotation: fs.rot,
      alpha: fs.alpha,
      scale: 1,
      hasShadow: false,
      shadowStrength: 0,
      hasReflection: false,
      isWater: false,
      customDraw: (c) => {
        const sm = clamp(g.spiritMix, 0, 1);
        const shadowScale = clamp(1 - lift / 210, 0.36, 1.0);
        const shadowAlpha = clamp(0.52 * shadowScale * fs.alpha, 0, 0.56);
        c.save();
        // Ground contact shadow beneath the falling/resting bamboo slip
        c.fillStyle = `rgba(8, 12, 20, ${shadowAlpha.toFixed(3)})`;
        c.beginPath();
        c.ellipse(sx, gy + 2.5, 22 * shadowScale, 4.2 * shadowScale, 0, 0, TAU);
        c.fill();

        // Subtle airborne motion arc trail so the player unmistakably sees the stick drop out of the tube
        if (airborne && !g.reducedMotion && Math.hypot(fs.vx, fs.vy) > 45) {
          c.globalAlpha = fs.alpha * 0.34;
          c.strokeStyle = sm > 0.5 ? 'rgba(154, 232, 224, 0.72)' : 'rgba(245, 214, 146, 0.76)';
          c.lineWidth = 3.2;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(sx - fs.vx * 0.055, sy - fs.vy * 0.055);
          c.stroke();
        } else if (!airborne && fs.settledT < 90 && sm < 0.5) {
          // Warm wet-flagstone glint around the landed bamboo slip (brightens once pickup interaction is unlocked)
          const pulse = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(g.livingClock * (pickupReady ? 5.2 : 4.0)));
          const haloBoost = isHovered ? 1.45 : pickupReady ? 1.15 : 0.85;
          const haloR = isHovered ? 36 : pickupReady ? 32 : 26;
          c.globalAlpha = clamp(fs.alpha * 0.46 * pulse * haloBoost, 0, 0.88);
          const hg = c.createRadialGradient(sx, gy, 2, sx, gy, haloR);
          hg.addColorStop(0, 'rgba(255, 236, 174, 0.92)');
          hg.addColorStop(0.55, 'rgba(232, 182, 98, 0.36)');
          hg.addColorStop(1, 'rgba(232, 182, 98, 0)');
          c.fillStyle = hg;
          c.beginPath();
          c.ellipse(sx, gy, haloR, haloR * 0.36, 0, 0, TAU);
          c.fill();
        }

        // Tapered calligraphic bamboo divination slip (crisp readable 48x7px silhouette)
        c.save();
        c.globalAlpha = fs.alpha;
        c.translate(sx, sy);
        c.rotate(fs.rot);
        if (isHovered) c.scale(1.08, 1.08);
        c.fillStyle = sm > 0.5 ? '#c4eae6' : isHovered ? '#fae3ac' : '#eed499';
        c.strokeStyle = sm > 0.5 ? '#1c3a42' : '#3a2612';
        c.lineWidth = isHovered ? 1.7 : 1.45;
        c.beginPath();
        c.moveTo(-23, -3.0);
        c.lineTo(17, -3.8);
        c.quadraticCurveTo(25, 0, 17, 3.8);
        c.lineTo(-23, 3.0);
        c.closePath();
        c.fill();
        c.stroke();

        // Vermilion lacquer tip & crisp Xuan-ink fortune glyphs along the bamboo slip
        c.fillStyle = sm > 0.5 ? 'rgba(92, 224, 214, 0.92)' : 'rgba(202, 56, 40, 0.94)';
        c.fillRect(13.5, -2.9, 6.2, 5.8);
        c.fillStyle = sm > 0.5 ? 'rgba(22, 44, 52, 0.82)' : 'rgba(38, 24, 12, 0.84)';
        c.fillRect(-15, -1.0, 6.5, 2.0);
        c.fillRect(-5, -1.0, 6.0, 2.0);
        c.fillRect(4, -1.0, 5.5, 2.0);
        c.restore();

        // Diegetic Xuan-ink interaction tag once stick has popped out & landed (strictly gated on pickupReady)
        if (pickupReady && sm < 0.5 && fs.alpha > 0.4) {
          const label = '拾签';
          const bobY = g.reducedMotion ? 0 : Math.sin(g.livingClock * 4.2) * 2.2;
          const tagY = gy - 26 + bobY;
          const tagW = 54;
          const tagH = 22;
          const tagX = sx - tagW * 0.5;
          c.globalAlpha = clamp(fs.alpha * (isHovered ? 0.98 : 0.88), 0, 1);
          c.fillStyle = isHovered ? 'rgba(42, 29, 16, 0.94)' : 'rgba(18, 16, 14, 0.86)';
          c.fillRect(tagX, tagY - tagH * 0.5, tagW, tagH);
          c.strokeStyle = isHovered ? 'rgba(248, 218, 144, 0.95)' : 'rgba(208, 174, 108, 0.72)';
          c.lineWidth = isHovered ? 1.4 : 1.0;
          c.strokeRect(tagX + 0.5, tagY - tagH * 0.5 + 0.5, tagW - 1, tagH - 1);
          // Tiny downward pointer diamond
          c.fillStyle = isHovered ? 'rgba(248, 218, 144, 0.92)' : 'rgba(208, 174, 108, 0.75)';
          c.beginPath();
          c.moveTo(sx - 4, tagY + tagH * 0.5);
          c.lineTo(sx + 4, tagY + tagH * 0.5);
          c.lineTo(sx, tagY + tagH * 0.5 + 4.5);
          c.closePath();
          c.fill();
          c.font = '600 12px "Noto Serif SC", "Songti SC", serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillStyle = isHovered ? '#fff6dc' : '#f2d99d';
          c.fillText(label, sx, tagY + 0.5);
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
        }
        c.restore();
      },
    });
  }

  // Floating Spirit Acheng enters the unified Y-sorted queue so foreground props naturally occlude her hem
  pushFloatingAchengItem(items, g);

  // Automatically resolve real-time character Z-indices against all grounded scene obstacles
  // and overlapping characters (with Y-axis hysteresis) and sort back-to-front in painter's order.
  g.updateSceneCharacterZIndices(items);

  // 3. Floor reflection & wet-stone footstep ripple pass (strictly on the wet-stone / river plane, underneath all shadows & sprites)
  if (g.fxQuality !== 'low') {
    if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase)) {
      ctx.save();
      ctx.translate(-g.camX, 0);
      drawWetLanternReflections(ctx, g);
      ctx.restore();
    }
    for (let i = 0; i < items.length; i++) {
      drawGroundReflection(ctx, g, items[i]);
    }
    drawFootstepRipples(ctx, g.footstepRipples, g.camX, g.spirit, g.fxQuality);
  }

  // Optional high-contrast backdrop when engine.layerDebugMode is active so 1px white/alpha fringes pop out immediately
  if (g.layerDebugMode && !g.photoModeHideHud && g.layerDebugBackdrop !== 'none') {
    ctx.save();
    ctx.fillStyle =
      g.layerDebugBackdrop === 'magenta'
        ? 'rgba(196, 28, 136, 0.78)'
        : 'rgba(16, 19, 24, 0.86)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  // 4. Depth-ordered occlusion-aware elliptical light-and-shadow + scene-graded sprites + base seam glaze
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.customDraw) {
      item.customDraw(ctx);
      continue;
    }

    let groundState: GroundLightShadowState | null = null;
    if (item.hasShadow) {
      groundState = computeGroundLightShadowState(g, items, i);
      drawEllipticalFloorLight(ctx, g, item, groundState);
      drawDynamicGroundShadow(ctx, g, item, groundState);
    } else if (item.id === 'zhizao') {
      drawGlow(ctx, item.footX, item.footY - 12, 42, 0.32, 0.84, 0.82, 0.1 * item.alpha);
    }

    // Ch2 shallow rain puddle directly beneath the bone-dry paper sedan (`minisedan`) + unseen straw-sandal ripples
    if (g.chapter === 2 && item.id === 'minisedan' && g.fxQuality !== 'low') {
      const smSedan = clamp(g.spiritMix, 0, 1);
      const px = item.footX + 4;
      const py = item.footY + 3;
      const cornered = Boolean(g.flags.spirit_cornered);
      const unveiled = Boolean(g.flags.sedan_unveiled);
      const pudGrad = ctx.createRadialGradient(px, py, 5, px, py, 58);
      if (smSedan > 0.5) {
        pudGrad.addColorStop(0, 'rgba(66, 168, 184, 0.30)');
        pudGrad.addColorStop(0.68, 'rgba(28, 88, 108, 0.20)');
        pudGrad.addColorStop(1, 'rgba(16, 48, 64, 0)');
      } else {
        pudGrad.addColorStop(0, 'rgba(118, 158, 186, 0.30)');
        pudGrad.addColorStop(0.68, 'rgba(24, 38, 56, 0.24)');
        pudGrad.addColorStop(1, 'rgba(12, 20, 32, 0)');
      }
      ctx.save();
      ctx.fillStyle = pudGrad;
      ctx.beginPath();
      ctx.ellipse(px, py, 54, 8.8, 0.01, 0, TAU);
      ctx.fill();

      // Rhythmic unseen straw-sandal footstep ripples beside the sedan pole before the spirit returns
      if (!unveiled) {
        const phaseA = g.reducedMotion ? 0.35 : posMod(g.livingClock * (cornered ? 0.45 : 0.92), 1.0);
        const phaseB = g.reducedMotion ? 0.72 : posMod(g.livingClock * (cornered ? 0.45 : 0.92) + 0.5, 1.0);
        const stepA = Math.sin(phaseA * Math.PI);
        const stepB = Math.sin(phaseB * Math.PI);
        const colBase = smSedan > 0.5 ? '138, 240, 232' : cornered ? '244, 206, 134' : '206, 224, 238';
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = `rgba(${colBase}, ${(0.34 * stepA).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(px + 20, py + 0.8, 6 + phaseA * 18, 1.6 + phaseA * 3.4, 0, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${colBase}, ${(0.28 * stepB).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(px + 32, py - 0.6, 5 + phaseB * 15, 1.4 + phaseB * 2.8, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (item.charDraw) {
      const hasOverlapMask = Boolean(item.maskRelation && item.maskRelation.proximity > 0.05);
      item.charDraw(ctx, hasOverlapMask);
      // Perspective "入画" occlusion shading: when tucked behind a foreground table/stool/cabinet,
      // softly cast the furniture's ambient shadow across the occluded lower-leg / robe overlap zone.
      const rel = item.maskRelation;
      if (rel && rel.relation === 'behind' && rel.behindShadowAlpha > 0.015 && g.fxQuality !== 'low') {
        const occAlpha = clamp(rel.behindShadowAlpha * item.alpha, 0, 0.28);
        const occRx = clamp(rel.overlapW * 0.62, 16, 48);
        const occSpanH = clamp(item.footY - rel.occluderTopY, 18, item.drawH * 0.45);
        const occRy = clamp(occSpanH * 0.55, 10, 34);
        const occCy = item.footY - occRy * 0.65;
        ctx.save();
        ctx.translate(rel.overlapCx, occCy);
        ctx.scale(1, occRy / Math.max(1, occRx));
        const occGrad = ctx.createRadialGradient(0, 0, occRx * 0.08, 0, 0, occRx);
        const sr = g.spirit ? 10 : 18;
        const sg = g.spirit ? 22 : 16;
        const sb = g.spirit ? 30 : 18;
        occGrad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${occAlpha})`);
        occGrad.addColorStop(0.62, `rgba(${sr}, ${sg}, ${sb}, ${occAlpha * 0.42})`);
        occGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
        ctx.fillStyle = occGrad;
        ctx.beginPath();
        ctx.arc(0, 0, occRx, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    } else if (item.img && drawLocalizedPropSprite(ctx, g, item)) {
      // Rendered with stationary rigid body + localized animated smoke/flame/cloth/rope/bell/gong/drum part
    } else if (item.img) {
      const sx = item.propScaleX ?? 1;
      const sy = item.propScaleY ?? 1;
      const sk = item.propSkewX ?? 0;
      const pfy = item.propPivotFracY;
      const hasKinetic =
        pfy !== undefined &&
        (Math.abs(item.rotation) > 0.0004 ||
          Math.abs(sx - 1) > 0.0005 ||
          Math.abs(sy - 1) > 0.0005 ||
          Math.abs(sk) > 0.0005);
      if (hasKinetic) {
        // Pivot-accurate Ghost Trick spring transform (top hook for hanging props, base for grounded props)
        const pivLocalY = (pfy - 0.5) * item.drawH;
        ctx.save();
        if (item.alpha < 0.999) ctx.globalAlpha = clamp(item.alpha, 0, 1);
        ctx.translate(item.cx, item.cy + pivLocalY);
        if (item.rotation !== 0) ctx.rotate(item.rotation);
        if (Math.abs(sk) > 0.0005) ctx.transform(1, 0, sk, 1, 0, 0);
        if (Math.abs(sx - 1) > 0.0005 || Math.abs(sy - 1) > 0.0005) ctx.scale(sx, sy);
        ctx.drawImage(
          item.img,
          -item.drawW * 0.5,
          -item.drawH * 0.5 - pivLocalY,
          item.drawW,
          item.drawH,
        );
        ctx.restore();
      } else {
        drawCenteredImage(
          ctx,
          item.img,
          item.cx,
          item.cy,
          item.drawW,
          item.drawH,
          item.rotation,
          item.alpha,
        );
      }
    }

    if (item.paperHead) {
      ctx.save();
      ctx.translate(item.cx, item.cy);
      if (item.rotation !== 0) ctx.rotate(item.rotation);
      ctx.scale(item.scale, item.scale);
      ctx.translate(PAPER_NECK_X, PAPER_NECK_Y);
      ctx.rotate(item.paperHead.tilt);
      ctx.drawImage(
        item.paperHead.img,
        PAPER_HEAD_CX - PAPER_HEAD_W * 0.5,
        PAPER_HEAD_CY - PAPER_HEAD_H * 0.5,
        PAPER_HEAD_W,
        PAPER_HEAD_H,
      );
      ctx.restore();
    }

    if (groundState) {
      drawBaseIntegrationGlaze(ctx, g, item, groundState);
    }
    if (item.persistentCue) {
      drawPersistentPropCues(ctx, g, item);
    }
  }

  if (g.layerDebugMode && !g.photoModeHideHud) {
    drawLayerDebugOverlay(ctx, g, items);
  }

  // 2b. Subtle foreground room air & volumetric moonbeam veil OVER sprites so objects sit inside the room's atmosphere
  drawForegroundRoomAtmosphere(ctx, g);

  // 3. Continuous living candle/ever-lamp flames, swaying lantern glows, incense smoke & warm steam
  drawLivingStageFlamesAndSmoke(ctx, g);
  // 4. Swaying Chaoshan temple banyan / riverside bamboo foliage boughs driven by the Global Breeze Field
  drawLivingBreezeFoliage(ctx, g);
}

/**
 * Developer diagnostic overlay controlled by `YexunEngine.layerDebugMode` (F9) and
 * `YexunEngine.layerDebugBackdrop` (F8). Draws sorted Z-index bounding boxes, tight opaque
 * sprite bounds, foot baselines, perspective mask lines, and live Z-conflict alerts.
 */
function drawLayerDebugOverlay(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  items: readonly SceneRenderItem[],
): void {
  const { snapshots, conflicts } = g.analyzeLayerDebugItems(items);
  ctx.save();
  ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const placedLabels: Array<{ x: number; y: number; w: number; h: number }> = [];

  for (let i = 0; i < snapshots.length; i++) {
    const snap = snapshots[i];
    const item = items[i];
    if (snap.width < 2 || snap.height < 2) continue;
    if (snap.left + snap.width < -24 || snap.left > VIEW_W + 24) continue;

    const isConflict = Boolean(snap.conflictReason);
    const isSelected = g.layerDebugSelectedId === snap.id;
    const color = isSelected
      ? '#ffffff'
      : isConflict
        ? '#ff4d5a'
        : snap.kind === 'char'
          ? '#38e8ff'
          : snap.kind === 'acheng'
            ? '#c084fc'
            : snap.kind === 'obj'
              ? '#fbbf24'
              : '#a3e635';

    // 1. Outer drawW x drawH Z-index bounding box
    ctx.save();
    if (isSelected) {
      ctx.fillStyle = 'rgba(255, 245, 190, 0.10)';
      ctx.fillRect(snap.left + 0.5, snap.top + 0.5, snap.width, snap.height);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = 0.72;
      ctx.strokeRect(snap.left - 1.5, snap.top - 1.5, snap.width + 4, snap.height + 4);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected
      ? 2.2
      : isConflict
        ? 2.0
        : snap.kind === 'char' || snap.kind === 'acheng'
          ? 1.5
          : 1.15;
    ctx.globalAlpha = isSelected ? 1.0 : isConflict ? 0.96 : 0.82;
    ctx.strokeRect(snap.left + 0.5, snap.top + 0.5, snap.width, snap.height);

    // 2. Inner dashed tight opaque-pixel bounds from SpriteMetrics (reveals padding & fringe zone)
    if (item.metrics) {
      const m = item.metrics;
      const ox = snap.left + m.leftX * snap.width;
      const oy = snap.top + m.topY * snap.height;
      const ow = Math.max(2, (m.rightX - m.leftX) * snap.width);
      const oh = Math.max(2, (m.bottomY - m.topY) * snap.height);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.58;
      ctx.strokeRect(ox + 0.5, oy + 0.5, ow, oh);
      ctx.setLineDash([]);
    }

    // 3. Foot baseline anchor bar & crosshair (verifies shared ground plane alignment)
    const fw = Math.max(12, snap.footW);
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(snap.footX - fw * 0.5, snap.footY);
    ctx.lineTo(snap.footX + fw * 0.5, snap.footY);
    ctx.moveTo(snap.footX, snap.footY - 4);
    ctx.lineTo(snap.footX, snap.footY + 4);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(snap.footX, snap.footY, 2.5, 0, TAU);
    ctx.fill();

    // 4. Active furniture perspective mask line (behind / in-front override)
    if (snap.maskRelation) {
      const mr = snap.maskRelation;
      ctx.strokeStyle = mr.relation === 'behind' ? '#ff9f43' : '#2ed573';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(mr.overlapCx - Math.max(18, mr.overlapW * 0.5), mr.maskLineY);
      ctx.lineTo(mr.overlapCx + Math.max(18, mr.overlapW * 0.5), mr.maskLineY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 5. Monospace Z-index label badge with simple vertical collision avoidance
    const maskSuffix = snap.maskRelation
      ? ` ${snap.maskRelation.relation === 'behind' ? '后' : '前'}:${snap.maskRelation.occluderId}`
      : '';
    const conflictSuffix = snap.conflictReason
      ? snap.conflictReason === 'tie'
        ? ' ⚠Z同值'
        : ' ⚠Z倒置'
      : '';
    const label = `#${snap.order} ${snap.id} Z:${Math.round(snap.zIndex)} Y:${Math.round(snap.footY)}${maskSuffix}${conflictSuffix}`;
    const textW = ctx.measureText(label).width;
    const padX = 4;
    const boxW = textW + padX * 2;
    const boxH = 15;
    let lx = clamp(snap.left, 6, VIEW_W - boxW - 6);
    let ly = snap.top - boxH - 2;
    if (ly < 64) ly = snap.top + 2;

    for (let tries = 0; tries < 6; tries++) {
      let overlaps = false;
      for (let p = 0; p < placedLabels.length; p++) {
        const pl = placedLabels[p];
        if (
          lx < pl.x + pl.w + 2 &&
          lx + boxW + 2 > pl.x &&
          ly < pl.y + pl.h + 1 &&
          ly + boxH + 1 > pl.y
        ) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) break;
      ly = clamp(ly + boxH + 2, 64, VIEW_H - boxH - 6);
    }
    placedLabels.push({ x: lx, y: ly, w: boxW, h: boxH });

    ctx.globalAlpha = 0.88;
    ctx.fillStyle = isConflict ? 'rgba(64, 12, 18, 0.92)' : 'rgba(10, 14, 20, 0.84)';
    ctx.fillRect(lx, ly, boxW, boxH);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx + 0.5, ly + 0.5, boxW, boxH);

    ctx.globalAlpha = 1;
    ctx.fillStyle = isConflict ? '#ffd0d4' : color;
    ctx.fillText(label, lx + padX, ly + 2);
    ctx.restore();
  }

  // 6. Top-left compact layer debug header & live conflict summary
  let charCount = 0;
  let objCount = 0;
  for (let i = 0; i < snapshots.length; i++) {
    if (snapshots[i].kind === 'char' || snapshots[i].kind === 'acheng') charCount++;
    else if (snapshots[i].kind === 'obj') objCount++;
  }
  const backdropLabel =
    g.layerDebugBackdrop === 'dark'
      ? '深灰'
      : g.layerDebugBackdrop === 'magenta'
        ? '品红'
        : '关';
  const lines: Array<{ text: string; color: string }> = [
    {
      text: `LAYER DEBUG  [F9 开关 | F8 白边底色:${backdropLabel} | 点击边界框→控制台详情]`,
      color: '#f1f5f9',
    },
    {
      text: `总计:${snapshots.length}  角色(青):${charCount}  物体(黄):${objCount}  层级冲突:${conflicts.length}`,
      color: conflicts.length > 0 ? '#ff6b78' : '#7bed9f',
    },
  ];
  if (g.lastLayerDebugInspect) {
    const sel = g.lastLayerDebugInspect;
    const selMask = sel.maskLogic.primaryRelation
      ? `${sel.maskLogic.primaryRelation.relation === 'behind' ? '后于' : '前于'}:${sel.maskLogic.primaryRelation.occluderId}`
      : sel.maskLogic.obstacleProfile
        ? `遮罩源:${sel.maskLogic.obstacleProfile.source}`
        : '无遮罩';
    lines.push({
      text: `已选[${sel.stackPosition}]: ${sel.id}(${sel.kind}) Z:${sel.zIndex} worldX:${sel.coordinates.worldX} footY:${sel.coordinates.footAnchor.y} ${selMask}`,
      color: '#ffe08a',
    });
  }
  for (let i = 0; i < Math.min(4, conflicts.length); i++) {
    const c = conflicts[i];
    lines.push({
      text: `⚠ ${c.idA}(Z:${Math.round(c.zA)},Y:${Math.round(c.footYA)}) ↔ ${c.idB}(Z:${Math.round(c.zB)},Y:${Math.round(c.footYB)}) [${c.reason === 'tie' ? '同Z' : '景深倒置'}]`,
      color: '#ffb4ba',
    });
  }

  let panelW = 280;
  for (let i = 0; i < lines.length; i++) {
    panelW = Math.max(panelW, ctx.measureText(lines[i].text).width + 18);
  }
  const panelH = lines.length * 16 + 12;
  ctx.fillStyle = 'rgba(8, 12, 18, 0.88)';
  ctx.fillRect(10, 10, panelW, panelH);
  ctx.strokeStyle = conflicts.length > 0 ? 'rgba(255, 77, 90, 0.85)' : 'rgba(56, 232, 255, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(10.5, 10.5, panelW, panelH);

  for (let i = 0; i < lines.length; i++) {
    ctx.fillStyle = lines[i].color;
    ctx.fillText(lines[i].text, 18, 16 + i * 16);
  }
  ctx.restore();
}

/**
 * Renders persistent stage-prop state mutations directly onto the stage:
 * - truthBeam: warm antique-gold downward searchlight cone revealing clues under Ch1 lantern / Ch2 lampstand
 * - frayedRope: cut/snapped dangling hemp strands on Ch1 armed beam & Ch2 loosened tea signboard
 * - wetPuddle: glistening wet stone splash pool around Ch2 tipped water vat
 */
function drawPersistentPropCues(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
): void {
  const cue = item.persistentCue;
  if (!cue || g.fxQuality === 'low') return;
  const sm = clamp(g.spiritMix, 0, 1);
  const pulse = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.livingClock * 2.4);

  ctx.save();
  if (cue.truthBeam) {
    // Volumetric warm downward searchlight cone illuminating the floor below the revealed lamp
    const topX = item.cx;
    const topY = item.cy + item.drawH * 0.16;
    const coneH = clamp(560 - topY, 120, 260);
    const botHalfW = 72 + pulse * 10;
    const beamGrad = ctx.createLinearGradient(topX, topY, topX, topY + coneH);
    if (sm > 0.5) {
      beamGrad.addColorStop(0, `rgba(110, 232, 224, ${(0.22 + pulse * 0.05).toFixed(3)})`);
      beamGrad.addColorStop(0.55, `rgba(82, 198, 196, ${(0.10 + pulse * 0.03).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(64, 168, 174, 0)');
    } else {
      beamGrad.addColorStop(0, `rgba(255, 218, 134, ${(0.26 + pulse * 0.06).toFixed(3)})`);
      beamGrad.addColorStop(0.55, `rgba(244, 186, 94, ${(0.12 + pulse * 0.03).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(220, 152, 64, 0)');
    }
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(topX - 16, topY);
    ctx.lineTo(topX + 16, topY);
    ctx.lineTo(topX + botHalfW, topY + coneH);
    ctx.lineTo(topX - botHalfW, topY + coneH);
    ctx.closePath();
    ctx.fill();

    // Soft illuminated floor pool right where the beam touches stone
    const poolGrad = ctx.createRadialGradient(
      topX,
      topY + coneH - 8,
      4,
      topX,
      topY + coneH - 8,
      botHalfW * 0.9,
    );
    poolGrad.addColorStop(
      0,
      sm > 0.5 ? 'rgba(128, 236, 226, 0.22)' : 'rgba(255, 216, 138, 0.24)',
    );
    poolGrad.addColorStop(1, 'rgba(255, 216, 138, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(topX, topY + coneH - 8, botHalfW * 0.85, 16, 0, 0, TAU);
    ctx.fill();
  }

  if (cue.frayedRope) {
    // Dangling severed hemp-rope strands fluttering softly from the top edge of armed beam / loosened sign
    const rx = item.cx + (item.id === 'beam' ? 14 : -12);
    const ry = item.cy - item.drawH * 0.36;
    const sway = g.reducedMotion ? 0 : Math.sin(g.livingClock * 3.4 + item.worldX * 0.02) * 5.2;
    ctx.strokeStyle = sm > 0.5 ? 'rgba(136, 214, 218, 0.78)' : 'rgba(218, 182, 126, 0.86)';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + sway * 0.55, ry + 15, rx + sway, ry + 28);
    ctx.stroke();

    // Split frayed hemp tips
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rx + sway, ry + 28);
    ctx.lineTo(rx + sway - 4.5, ry + 35);
    ctx.moveTo(rx + sway, ry + 28);
    ctx.lineTo(rx + sway + 4.0, ry + 34);
    ctx.moveTo(rx + sway, ry + 28);
    ctx.lineTo(rx + sway + 0.8, ry + 37);
    ctx.stroke();
  }

  if (cue.wetPuddle) {
    // Spilled Chaoshan pomegranate-flower & banyan-leaf ritual water puddle (`石榴花榕叶净水浅水洼`) beside Ch2 vat
    const px = item.footX + 26;
    const py = item.footY + 3;
    const shimmer = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.livingClock * 2.1);
    const pudGrad = ctx.createRadialGradient(px, py, 6, px, py, 56);
    if (sm > 0.5) {
      pudGrad.addColorStop(0, 'rgba(72, 174, 188, 0.34)');
      pudGrad.addColorStop(0.65, 'rgba(34, 96, 114, 0.22)');
      pudGrad.addColorStop(1, 'rgba(20, 56, 72, 0)');
    } else {
      pudGrad.addColorStop(0, 'rgba(128, 168, 194, 0.34)');
      pudGrad.addColorStop(0.65, 'rgba(28, 44, 62, 0.28)');
      pudGrad.addColorStop(1, 'rgba(14, 22, 34, 0)');
    }
    ctx.fillStyle = pudGrad;
    ctx.beginPath();
    ctx.ellipse(px, py, 52, 9.2, -0.02, 0, TAU);
    ctx.fill();

    // Subtle animated surface ripple glint + eastward unseen straw-sandal ring
    ctx.strokeStyle =
      sm > 0.5
        ? `rgba(142, 238, 232, ${(0.22 + shimmer * 0.16).toFixed(3)})`
        : `rgba(214, 228, 240, ${(0.20 + shimmer * 0.16).toFixed(3)})`;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(px - 6, py - 0.8, 22 + shimmer * 8, 3.2 + shimmer * 1.0, 0, 0.15, Math.PI * 0.88);
    ctx.stroke();

    if (!g.flags.spirit_cornered) {
      const stepU = g.reducedMotion ? 0.45 : posMod(g.livingClock * 0.82, 1.0);
      const stepFade = Math.sin(stepU * Math.PI);
      ctx.strokeStyle =
        sm > 0.5
          ? `rgba(142, 244, 236, ${(0.28 * stepFade).toFixed(3)})`
          : `rgba(220, 234, 244, ${(0.24 * stepFade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px + 22 + stepU * 14, py + 0.6, 6 + stepU * 11, 1.4 + stepU * 2.2, 0, 0, TAU);
      ctx.stroke();
    }

    // Floating banyan leaves (`青翠榕叶`) & pomegranate flower flecks (`石榴花瓣`) on the spilled ritual water
    const drift = g.reducedMotion ? 0 : Math.sin(g.livingClock * 1.7) * 1.6;
    ctx.fillStyle = sm > 0.5 ? 'rgba(96, 214, 186, 0.72)' : 'rgba(74, 148, 92, 0.78)';
    ctx.beginPath();
    ctx.ellipse(px - 14 + drift, py - 1.4, 3.8, 1.5, -0.28, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px + 9 - drift * 0.7, py + 1.8, 3.3, 1.3, 0.34, 0, TAU);
    ctx.fill();

    ctx.fillStyle = sm > 0.5 ? 'rgba(242, 138, 118, 0.74)' : 'rgba(218, 76, 58, 0.82)';
    ctx.beginPath();
    ctx.arc(px - 3 + drift * 0.5, py + 0.8, 1.5, 0, TAU);
    ctx.arc(px + 16, py - 1.1, 1.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws a delicate foreground atmospheric air veil (low floor dust/mist + Ch3b diagonal moonbeam shaft)
 * OVER depth-sorted sprites so grounded props and characters share the exact same air volume as the background.
 */
function drawForegroundRoomAtmosphere(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.fxQuality === 'low') return;
  const dawn = isDawnScene(g);
  const strength = g.fxQuality === 'high' ? 1.0 : 0.72;

  ctx.save();
  // 1. Subtle low floor dust-mist tie-in unifying sprite bases with the painted stone floor
  const mistTop = 475;
  const mistBot = 605;
  const floorGrad = ctx.createLinearGradient(0, mistTop, 0, mistBot);
  if (g.spirit) {
    floorGrad.addColorStop(0, 'rgba(30, 82, 94, 0)');
    floorGrad.addColorStop(0.55, `rgba(34, 92, 104, ${0.075 * strength})`);
    floorGrad.addColorStop(1, `rgba(20, 56, 68, ${0.04 * strength})`);
  } else if (dawn) {
    floorGrad.addColorStop(0, 'rgba(148, 154, 160, 0)');
    floorGrad.addColorStop(0.55, `rgba(140, 146, 152, ${0.055 * strength})`);
    floorGrad.addColorStop(1, 'rgba(128, 134, 142, 0)');
  } else {
    const stAtm = g.visualStage();
    const isCh3BackVisible = stAtm === 3 && 1280 - g.camX < VIEW_W;
    const roomBoost = isCh3BackVisible ? 1.35 : stAtm === 3 ? 0.42 : stAtm === 4 ? 1.25 : 0.85;
    floorGrad.addColorStop(0, 'rgba(54, 70, 82, 0)');
    floorGrad.addColorStop(0.52, `rgba(54, 70, 82, ${0.075 * strength * roomBoost})`);
    floorGrad.addColorStop(1, `rgba(40, 54, 66, ${0.045 * strength * roomBoost})`);
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, mistTop, VIEW_W, mistBot - mistTop);

  // 2. Ch3 back storeroom diagonal moonlight shaft passing softly in front of the altar censer & center floor
  if (g.chapter === 3 && !dawn) {
    const winX = 1280 + 1040 - g.camX;
    if (winX > -260 && winX < VIEW_W + 420) {
      const beamCx = winX - 215;
      const beamCy = 355;
      const beamLen = 360;
      const beamHalfW = 115;
      ctx.save();
      ctx.translate(beamCx, beamCy);
      ctx.rotate(-0.82);
      ctx.scale(1, beamHalfW / beamLen);
      const beamGrad = ctx.createRadialGradient(0, 0, beamLen * 0.05, 0, 0, beamLen);
      if (g.spirit) {
        beamGrad.addColorStop(0, `rgba(92, 198, 208, ${0.085 * strength})`);
        beamGrad.addColorStop(0.55, `rgba(74, 168, 180, ${0.042 * strength})`);
        beamGrad.addColorStop(1, 'rgba(54, 138, 152, 0)');
      } else {
        beamGrad.addColorStop(0, `rgba(154, 188, 212, ${0.095 * strength})`);
        beamGrad.addColorStop(0.55, `rgba(136, 170, 194, ${0.045 * strength})`);
        beamGrad.addColorStop(1, 'rgba(110, 142, 164, 0)');
      }
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.arc(0, 0, beamLen, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawStaticSubRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  imgW: number,
  imgH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  const sx = x0 * imgW;
  const sy = y0 * imgH;
  const sw = (x1 - x0) * imgW;
  const sh = (y1 - y0) * imgH;
  if (sw <= 0.5 || sh <= 0.5) return;
  ctx.drawImage(
    img,
    sx,
    sy,
    sw,
    sh,
    drawX + x0 * drawW,
    drawY + y0 * drawH,
    (x1 - x0) * drawW,
    (y1 - y0) * drawH,
  );
}

/**
 * Draws a localized painted smoke/steam region (`[x0..x1] × [y0..y1]`) using horizontal ribbons
 * anchored strictly at `y1` (`u = 0 -> dx = 0, dy = 0`) that curl and drift with the Global Breeze
 * Field and surge upward on actuation `excite`, freezing smoothly in Spirit Realm via `livingClock`.
 */
function drawLocalizedSmokeStrips(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  imgW: number,
  imgH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  g: YexunEngine,
  item: SceneRenderItem,
  seed: number,
  ampScale = 1.0,
  isReflection = false,
): void {
  const t = g.livingClock;
  const excite = clamp(g.propKinetics[item.id]?.excite ?? 0, 0, 1.35);
  const breeze = g.sampleBreeze(item.worldX, drawY + (y0 + y1) * 0.5 * drawH, seed);
  const slices = isReflection
    ? g.fxQuality === 'high'
      ? 8
      : 6
    : g.fxQuality === 'low'
      ? 7
      : g.fxQuality === 'medium'
        ? 10
        : 13;
  const regSrcX = x0 * imgW;
  const regSrcW = (x1 - x0) * imgW;
  const regSrcY = y0 * imgH;
  const regSrcH = (y1 - y0) * imgH;
  const regDstW = (x1 - x0) * drawW;
  const regDstY = drawY + y0 * drawH;
  const regDstH = (y1 - y0) * drawH;
  const regCenterX = drawX + (x0 + x1) * 0.5 * drawW;
  const srcSliceH = regSrcH / slices;
  const dstSliceH = regDstH / slices;
  const exciteBoost = 1 + excite * 0.52;

  for (let s = 0; s < slices; s++) {
    // s = 0 is top of plume (u = 1), s = slices - 1 is anchored base at stick/spout tip (u -> 0)
    const uMid = clamp(1 - (s + 0.5) / slices, 0, 1);
    const uAnchor = uMid * uMid;
    const uWave = Math.pow(uMid, 1.18);

    const waveA = Math.sin(uMid * 4.5 - t * 2.1 + seed) * (2.5 + breeze.gust * 1.3) * ampScale;
    const waveB = Math.sin(uMid * 7.9 - t * 3.35 + seed * 1.9) * 1.05 * ampScale;
    const windDrift = breeze.x * 5.2 * ampScale * uAnchor;
    const dx = (windDrift + (waveA + waveB) * uWave) * exciteBoost;
    const dy = -(Math.sin(t * 1.65 - uMid * 2.4 + seed) * 0.42 + excite * 2.0) * uMid * ampScale;
    const stretchX = 1 + Math.sin(uMid * 3.6 - t * 1.8 + seed) * 0.032 * uMid;

    const sy = regSrcY + s * srcSliceH;
    const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 1.0;
    const dh = (sh / regSrcH) * regDstH;
    const dw = regDstW * stretchX;
    const sxDst = regCenterX - dw * 0.5 + dx;
    const syDst = regDstY + s * dstSliceH + dy;

    ctx.drawImage(img, regSrcX, sy, regSrcW, sh, sxDst, syDst, dw, dh);
  }
}

/**
 * Draws a localized painted flame region (`[x0..x1] × [y0..y1]`) anchored at the wick base (`y1`),
 * flickering organically via Perlin flame noise and slanting dramatically on wind gusts & actuation.
 */
function drawLocalizedFlameStrips(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  imgW: number,
  imgH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  g: YexunEngine,
  item: SceneRenderItem,
  seed: number,
  flameKind: FlameFlickerKind,
  slantBoost = 1.0,
  isReflection = false,
): void {
  const t = g.livingClock;
  const excite = clamp(g.propKinetics[item.id]?.excite ?? 0, 0, 1.35);
  const breeze = g.sampleBreeze(item.worldX, drawY + y1 * drawH, seed);
  const pf = sampleFlamePerlinFlicker(seed, t, flameKind, breeze.x, excite, false);

  const slices = isReflection
    ? 5
    : g.fxQuality === 'low'
      ? 6
      : g.fxQuality === 'medium'
        ? 7
        : 9;
  const regSrcX = x0 * imgW;
  const regSrcW = (x1 - x0) * imgW;
  const regSrcY = y0 * imgH;
  const regSrcH = (y1 - y0) * imgH;
  const regDstW = (x1 - x0) * drawW;
  const regDstY = drawY + y0 * drawH;
  const regDstH = (y1 - y0) * drawH;
  const regCenterX = drawX + (x0 + x1) * 0.5 * drawW;
  const srcSliceH = regSrcH / slices;
  const dstSliceH = regDstH / slices;

  // On actuation (e.g. Ch1 candle "焰斜→燎金纸"), lean strongly toward the wind direction
  const slantDir = breeze.x >= 0 ? 1 : -1;
  const tipLeanPx =
    (pf.leanX * 1.4 + breeze.x * 2.4 + slantDir * excite * 6.8 * slantBoost) *
    clamp(drawH / 92, 0.7, 1.35);
  const stretchY = 1 + (pf.intensity - 1.0) * 0.14 + excite * 0.18;

  for (let s = 0; s < slices; s++) {
    const uMid = clamp(1 - (s + 0.5) / slices, 0, 1);
    const uCurve = uMid * uMid;
    const dx = tipLeanPx * uCurve + Math.sin(t * 14.0 + uMid * 5.2 + seed) * (0.45 + excite * 0.9) * uMid;
    const dy = -(stretchY - 1) * regDstH * uMid;
    const dw = regDstW * (1 + (pf.breath * 0.035 - uMid * 0.025));

    const sy = regSrcY + s * srcSliceH;
    const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 0.85;
    const dh = (sh / regSrcH) * regDstH * stretchY;
    const sxDst = regCenterX - dw * 0.5 + dx;
    const syDst = regDstY + s * dstSliceH + dy;

    ctx.drawImage(img, regSrcX, sy, regSrcW, sh, sxDst, syDst, dw, dh);
  }
}

/**
 * Draws an inner suspended percussion body (bell, gong, deepgong, gengbang) pivoting cleanly
 * inside an immovable outer wooden frame, activating ONLY when struck (`excite > 0.005`).
 */
function drawFramedSuspendedPercussion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  imgW: number,
  imgH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  pivotXFrac: number,
  g: YexunEngine,
  item: SceneRenderItem,
  swingGain: number,
  tremorGain: number,
): void {
  // 1. Draw the 4 immovable outer frame borders cleanly around the suspended cavity
  drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, x0, 1);
  drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x1, 0, 1, 1);
  drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, 0, x1, y0);
  if (y1 < 0.999) {
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, y1, x1, 1);
  }

  // 2. Draw the suspended bronze/wood percussion body pivoting from its top suspension point
  const excite = clamp(g.propKinetics[item.id]?.excite ?? 0, 0, 1.35);
  const t = g.livingClock;
  const seed = (stringHash(item.id) % 97) * 0.13;
  const pivX = drawX + pivotXFrac * drawW;
  const pivY = drawY + y0 * drawH;
  const regX = drawX + x0 * drawW;
  const regY = drawY + y0 * drawH;
  const regW = (x1 - x0) * drawW;
  const regH = (y1 - y0) * drawH;

  const swingAngle =
    excite > 0.004 ? Math.sin(t * 11.5 + seed) * excite * swingGain : 0;
  const tremorDx =
    excite > 0.004 ? Math.sin(t * 44.0 + seed) * excite * excite * tremorGain : 0;
  const pulseScale =
    excite > 0.004 ? 1 + Math.sin(t * 38.0 + seed) * excite * excite * 0.018 : 1;

  ctx.save();
  ctx.translate(pivX + tremorDx, pivY);
  if (Math.abs(swingAngle) > 0.0002) ctx.rotate(swingAngle);
  if (Math.abs(pulseScale - 1) > 0.0003) ctx.scale(pulseScale, 1 / pulseScale);
  ctx.drawImage(
    img,
    x0 * imgW,
    y0 * imgH,
    (x1 - x0) * imgW,
    (y1 - y0) * imgH,
    regX - pivX,
    regY - pivY,
    regW,
    regH,
  );
  ctx.restore();
}

/**
 * Unified localized multi-part prop renderer across all 6 chapters.
 * Keeps every rigid structural base (bronze cauldrons, stone censers, wooden altar tables,
 * candlesticks, oil-lamp stools, bamboo flagpoles, bridge pilings, bell/gong/drum/gengbang frames,
 * wooden archive cabinets, porridge carts, bamboo sedan frames) 100% grounded and immovable,
 * while animating ONLY the physically flexible/dynamic regions (painted smoke, candle flames,
 * silk banners, sagging hemp ropes, suspended bells/gongs/clappers, drumheads, ledger pages,
 * awning flaps, and sedan curtains).
 */
function drawLocalizedPropSprite(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  item: SceneRenderItem,
  overrideImg?: HTMLImageElement | HTMLCanvasElement,
  isReflection = false,
  overrideDrawX?: number,
  overrideDrawY?: number,
): boolean {
  const id = item.id;
  const isHandled =
    id === 'incense' ||
    id === 'censer' ||
    id === 'hallcenser' ||
    id === 'teatable' ||
    id === 'candle' ||
    id === 'everlamp' ||
    id === 'flag' ||
    id === 'bridgerope' ||
    id === 'bell' ||
    id === 'gong' ||
    id === 'deepgong' ||
    id === 'gengbang' ||
    id === 'drum' ||
    id === 'roster' ||
    id === 'porridge' ||
    id === 'minisedan' ||
    id === 'horse' ||
    id === 'sedanrem' ||
    id === 'palanquin';
  if (!isHandled) return false;

  const img = overrideImg ?? item.img;
  if (!img) return false;
  const imgW = 'naturalWidth' in img ? img.naturalWidth : img.width;
  const imgH = 'naturalHeight' in img ? img.naturalHeight : img.height;
  if (imgW <= 0 || imgH <= 0) return false;

  const drawX = overrideDrawX ?? (item.cx - item.drawW * 0.5);
  const drawY = overrideDrawY ?? (item.cy - item.drawH * 0.5);
  const drawW = item.drawW;
  const drawH = item.drawH;
  const alpha = isReflection ? 1 : clamp(item.alpha, 0, 1);

  ctx.save();
  if (!isReflection && alpha < 0.999) ctx.globalAlpha = alpha;

  // Under reduced motion, draw every localized multi-part prop cleanly in one static pass
  if (g.reducedMotion) {
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
    return true;
  }

  const t = g.livingClock;
  const excite = clamp(g.propKinetics[id]?.excite ?? 0, 0, 1.35);

  if (id === 'incense') {
    // Ch1 heavy bronze dragon cauldron & sticks (y >= 0.338) stationary; painted smoke above tips curls
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.338, 1, 1);
    drawLocalizedSmokeStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 1, 0.338, g, item, 1.37, 1.0, isReflection);
  } else if (id === 'censer') {
    // Ch2/Ch6 stone slab, stone incense bowl & 3 sticks (y >= 0.345) stationary; top smoke wisp curls
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.345, 1, 1);
    drawLocalizedSmokeStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 1, 0.345, g, item, 2.61, 0.92, isReflection);
  } else if (id === 'hallcenser') {
    // Ch3 carved ancestral altar table, offerings, censer & candle shafts stationary; center smoke + both flames animate
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.245, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 0.34, 0.168);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.66, 0, 1, 0.168);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.168, 0.12, 0.245);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.88, 0.168, 1, 0.245);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.34, 0.168, 0.66, 0.245);
    drawLocalizedSmokeStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.34, 0, 0.66, 0.168, g, item, 3.17, 0.82, isReflection);
    drawLocalizedFlameStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.12, 0.168, 0.34, 0.245, g, item, 3.81, 'candle', 0.45, isReflection);
    drawLocalizedFlameStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.66, 0.168, 0.88, 0.245, g, item, 5.19, 'candle', 0.45, isReflection);
  } else if (id === 'teatable') {
    // Ch3 4-legged wooden Gongfu tea table & kettle stationary; teapot spout steam curls + subtle lid tremor on actuation
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.285, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 0.34, 0.285);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.52, 0, 1, 0.285);
    drawLocalizedSmokeStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.34, 0, 0.52, 0.285, g, item, 4.13, 0.85, isReflection);
    if (!isReflection && excite > 0.02) {
      // Crisp tiny teapot lid clink right above the clay teapot without moving the wooden table
      const lidDy = -Math.abs(Math.sin(t * 28.0)) * excite * 1.4;
      const lidDx = Math.sin(t * 36.0) * excite * 0.7;
      ctx.drawImage(
        img,
        0.27 * imgW,
        0.245 * imgH,
        0.105 * imgW,
        0.065 * imgH,
        drawX + 0.27 * drawW + lidDx,
        drawY + 0.245 * drawH + lidDy,
        0.105 * drawW,
        0.065 * drawH,
      );
    }
  } else if (id === 'candle') {
    // Ch1/Ch5 pair of heavy bronze candlesticks & wax bodies stationary; top flames flicker & slant sharply on "焰斜"
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.175, 1, 1);
    drawLocalizedFlameStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 0.5, 0.175, g, item, 1.91, 'candle', 1.15, isReflection);
    drawLocalizedFlameStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.5, 0, 1, 0.175, g, item, 4.27, 'candle', 1.15, isReflection);

    // Item 4: Ch1 candle flame slant -> golden joss-paper scorch curl & curling blue-gray smoke beside the candle
    if (!isReflection && g.chapter === 1 && g.candleScorchT >= 0) {
      const st = g.candleScorchT;
      const curlProg = clamp(st / 1.4, 0, 1);
      const emberFade = clamp(1 - st / 3.8, 0, 1);
      const smokeFade = clamp(1 - Math.max(0, st - 5.5) / 6.0, 0, 1);
      const px = drawX + drawW * 0.86;
      const py = drawY + drawH * 0.78;
      // Curled joss-paper sheet with charred dark-umber edge and fading ember line
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.18 - curlProg * 0.22);
      ctx.fillStyle = g.spirit ? 'rgba(170, 206, 200, 0.75)' : 'rgba(222, 184, 108, 0.88)';
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.quadraticCurveTo(-2, -4 - curlProg * 4, 10, -2 - curlProg * 5);
      ctx.quadraticCurveTo(6, 5, -10, 8);
      ctx.closePath();
      ctx.fill();
      // Charred scorch curl lip
      ctx.strokeStyle = `rgba(38, 26, 20, ${(0.78 * curlProg).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2, -3 - curlProg * 3);
      ctx.quadraticCurveTo(8, -2 - curlProg * 5, 10, -1 - curlProg * 4);
      ctx.stroke();
      if (emberFade > 0.03 && !g.spirit) {
        ctx.strokeStyle = `rgba(255, 138, 48, ${(0.92 * emberFade).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(4, -3 - curlProg * 3.5);
        ctx.lineTo(9.5, -2 - curlProg * 4.5);
        ctx.stroke();
      }
      ctx.restore();

      // Delicate curling blue-gray scorch smoke wisps rising from the joss paper
      if (smokeFade > 0.02 && g.fxQuality !== 'low') {
        const wispCount = g.fxQuality === 'high' ? 3 : 2;
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 0; k < wispCount; k++) {
          const ph = ((t * 0.55 + k * 0.34) % 1 + 1) % 1;
          const wy0 = py - 4 - ph * 18;
          const wy1 = wy0 - 24 - ph * 14;
          const sway = Math.sin(t * 2.2 + k * 2.1 + ph * 4.0) * (5 + ph * 6);
          const wa = Math.sin(ph * Math.PI) * 0.28 * smokeFade;
          ctx.strokeStyle = g.spirit
            ? `rgba(148, 212, 216, ${wa.toFixed(3)})`
            : `rgba(164, 178, 192, ${wa.toFixed(3)})`;
          ctx.lineWidth = 2.4 + ph * 2.6;
          ctx.beginPath();
          ctx.moveTo(px + 4, wy0);
          ctx.quadraticCurveTo(px + 4 + sway, (wy0 + wy1) * 0.5, px + 4 + sway * 1.4, wy1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  } else if (id === 'everlamp') {
    // Ch5/Ch6 4-legged wooden stool + bronze oil bowl stationary across all 3 variants; only flame/wisp above rim flickers
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.308, 1, 1);
    drawLocalizedFlameStrips(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 1, 0.308, g, item, 5.43, 'everlamp', 0.65, isReflection);
  } else if (id === 'flag') {
    // Upright bamboo flagpole (x < 0.405) & top crossbar (y < 0.145) stay dead straight; right silk banner billows
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 0.405, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.405, 0, 1, 0.145);

    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.45, 2.13);
    const slices = isReflection
      ? g.fxQuality === 'high'
        ? 9
        : 6
      : g.fxQuality === 'low'
        ? 9
        : g.fxQuality === 'medium'
          ? 12
          : 16;
    const x0 = 0.405;
    const y0 = 0.145;
    const regSrcX = x0 * imgW;
    const regSrcW = (1 - x0) * imgW;
    const regSrcY = y0 * imgH;
    const regSrcH = (1 - y0) * imgH;
    const regDstX = drawX + x0 * drawW;
    const regDstW = (1 - x0) * drawW;
    const regDstY = drawY + y0 * drawH;
    const regDstH = (1 - y0) * drawH;
    const srcSliceH = regSrcH / slices;
    const dstSliceH = regDstH / slices;

    for (let s = 0; s < slices; s++) {
      // s = 0 is top edge pinned to horizontal bamboo crossbar (u = 0 -> dx = 0); s = slices - 1 is hanging tassel (u = 1)
      const u = clamp((s + 0.5) / slices, 0, 1);
      const uAnchor = u * u;
      const windPush = breeze.x * (5.6 + breeze.gust * 3.8) * uAnchor;
      const silkWave =
        Math.sin(u * 5.4 - t * 3.1 + item.worldX * 0.01) * (1.8 + breeze.gust * 1.6) * u +
        Math.sin(u * 9.2 - t * 5.2 + 1.4) * 0.75 * uAnchor;
      const snapRipple =
        excite > 0.005
          ? Math.sin(u * 8.5 - t * 18.0) * excite * 5.8 * Math.pow(u, 0.85)
          : 0;
      const dx = windPush + silkWave + snapRipple;
      const dy = -Math.abs(dx) * 0.08 * u;
      const stretchX = 1 + Math.sin(u * 4.8 - t * 3.6) * 0.035 * u + excite * 0.04 * u;

      const sy = regSrcY + s * srcSliceH;
      const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 1.0;
      const dh = (sh / regSrcH) * regDstH;
      ctx.drawImage(img, regSrcX, sy, regSrcW, sh, regDstX + dx, regDstY + s * dstSliceH + dy, regDstW * stretchX, dh);
    }
  } else if (id === 'bridgerope') {
    // Ch4 left & right wooden bridge pilings planted firmly; only the sagging middle hemp rope span sways/twangs
    const x0 = 0.115;
    const x1 = 0.885;
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, x0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x1, 0, 1, 1);

    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.5, 4.71);
    const slices = isReflection
      ? 7
      : g.fxQuality === 'low'
        ? 9
        : g.fxQuality === 'medium'
          ? 11
          : 14;
    const regSrcX = x0 * imgW;
    const regSrcW = (x1 - x0) * imgW;
    const regDstX = drawX + x0 * drawW;
    const regDstW = (x1 - x0) * drawW;
    const srcSliceW = regSrcW / slices;
    const dstSliceW = regDstW / slices;

    for (let s = 0; s < slices; s++) {
      // Pinned strictly at both piling knots (s = 0 and s = 1 -> arch = 0)
      const u = clamp((s + 0.5) / slices, 0, 1);
      const arch = Math.sin(u * Math.PI);
      const breezeSag =
        Math.sin(t * 1.9 + u * 2.4) * (1.1 + breeze.gust * 1.1) * arch;
      const twang =
        excite > 0.005 ? Math.sin(t * 24.0 + u * 3.1) * excite * 4.4 * arch : 0;
      const dy = breezeSag + twang;

      const sx = regSrcX + s * srcSliceW;
      const sw = s === slices - 1 ? regSrcX + regSrcW - sx : srcSliceW + 1.0;
      const dw = (sw / regSrcW) * regDstW;
      ctx.drawImage(img, sx, 0, sw, imgH, regDstX + s * dstSliceW, drawY + dy, dw, drawH);
    }
  } else if (id === 'bell') {
    // Ch3 floor-standing 2-pillar wooden bell rack & stone pedestals stay immovable; only inner bronze bell swings when rung
    drawFramedSuspendedPercussion(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.255, 0.22, 0.63, 0.94, 0.44, g, item, 0.095, 1.4);
  } else if (id === 'gong') {
    // Floor-standing gong frame stays immovable; inner suspended bronze gong disc resonates when struck
    drawFramedSuspendedPercussion(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.255, 0.21, 0.725, 0.84, 0.49, g, item, 0.068, 1.9);
  } else if (id === 'deepgong') {
    // Ch6 floor-standing deep gong frame stays immovable; inner rippled bronze gong disc resonates when struck
    drawFramedSuspendedPercussion(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.23, 0.18, 0.77, 0.84, 0.5, g, item, 0.064, 2.0);
  } else if (id === 'gengbang') {
    // Ch5 tiled-roof 2-pillar wooden pavilion frame stays immovable; suspended hollow wooden clapper & striker swing when struck
    drawFramedSuspendedPercussion(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.255, 0.31, 0.7, 0.86, 0.48, g, item, 0.072, 1.6);
  } else if (id === 'drum') {
    // 4-legged wooden drum stand (y >= 0.46) stays planted; upper red drum barrel gives crisp damped acoustic thump on strike
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.46, 1, 1);
    const drumPivotY = drawY + 0.46 * drawH;
    const thump = excite > 0.005 ? Math.sin(t * 36.0) * excite * excite : 0;
    const tremorDx = excite > 0.005 ? Math.sin(t * 48.0) * excite * excite * 1.5 : 0;
    const sxDrum = 1 + thump * 0.032;
    const syDrum = 1 - thump * 0.024;
    ctx.save();
    ctx.translate(item.cx + tremorDx, drumPivotY);
    if (Math.abs(sxDrum - 1) > 0.0003) ctx.scale(sxDrum, syDrum);
    ctx.drawImage(img, 0, 0, imgW, 0.46 * imgH, -drawW * 0.5, -0.46 * drawH, drawW, 0.46 * drawH);
    ctx.restore();
  } else if (id === 'roster') {
    // Ch3 straight-on wooden archive cabinet (y >= 0.265) stays immovable; top open ledger book gives crisp page-flip ripple on actuation
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.265, 1, 1);
    if (excite <= 0.005) {
      drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, 1, 0.265);
    } else {
      const slices = 7;
      const regSrcH = 0.265 * imgH;
      const regDstH = 0.265 * drawH;
      const srcSliceH = regSrcH / slices;
      const dstSliceH = regDstH / slices;
      for (let s = 0; s < slices; s++) {
        const u = clamp(1 - (s + 0.5) / slices, 0, 1);
        const pageLift = -Math.abs(Math.sin(t * 16.0 - u * 2.2)) * excite * 2.4 * u;
        const pageSkew = Math.sin(t * 14.0 - u * 2.6) * excite * 1.9 * u;
        const sy = s * srcSliceH;
        const sh = s === slices - 1 ? regSrcH - sy : srcSliceH + 0.85;
        const dh = (sh / regSrcH) * regDstH;
        ctx.drawImage(img, 0, sy, imgW, sh, drawX + pageSkew, drawY + s * dstSliceH + pageLift, drawW, dh);
      }
    }
  } else if (id === 'porridge') {
    // Ch5 wheeled wooden porridge cart, posts, cauldron & bowls stay grounded; overhanging awning flaps flutter softly
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0.31, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0.18, 0, 0.72, 0.31);
    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.16, 5.77);
    const drawFlap = (fx0: number, fx1: number, fSeed: number) => {
      const slices = 6;
      const regSrcX = fx0 * imgW;
      const regSrcW = (fx1 - fx0) * imgW;
      const regSrcH = 0.31 * imgH;
      const regDstX = drawX + fx0 * drawW;
      const regDstW = (fx1 - fx0) * drawW;
      const regDstH = 0.31 * drawH;
      const srcSliceH = regSrcH / slices;
      const dstSliceH = regDstH / slices;
      for (let s = 0; s < slices; s++) {
        const u = clamp((s + 0.5) / slices, 0, 1);
        const dx =
          (breeze.x * 2.2 + Math.sin(u * 4.5 - t * 2.8 + fSeed) * (0.9 + breeze.gust * 0.8)) * u * u;
        const sy = s * srcSliceH;
        const sh = s === slices - 1 ? regSrcH - sy : srcSliceH + 0.85;
        const dh = (sh / regSrcH) * regDstH;
        ctx.drawImage(img, regSrcX, sy, regSrcW, sh, regDstX + dx, drawY + s * dstSliceH, regDstW, dh);
      }
    };
    drawFlap(0, 0.18, 1.2);
    drawFlap(0.72, 1, 3.4);
  } else if (id === 'minisedan') {
    // Ch2 bamboo paper sedan frame stays planted; center white cloth curtains gently flutter and lift on "掀帘"
    const x0 = 0.4;
    const x1 = 0.6;
    const y0 = 0.27;
    const y1 = 0.76;
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, x0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x1, 0, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, 0, x1, y0);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, y1, x1, 1);

    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.5, 2.91);
    const slices = isReflection ? 5 : g.fxQuality === 'low' ? 6 : 8;
    const regSrcX = x0 * imgW;
    const regSrcW = (x1 - x0) * imgW;
    const regSrcY = y0 * imgH;
    const regSrcH = (y1 - y0) * imgH;
    const regDstX = drawX + x0 * drawW;
    const regDstW = (x1 - x0) * drawW;
    const regDstY = drawY + y0 * drawH;
    const regDstH = (y1 - y0) * drawH;
    const srcSliceH = regSrcH / slices;
    const dstSliceH = regDstH / slices;

    for (let s = 0; s < slices; s++) {
      const u = clamp((s + 0.5) / slices, 0, 1);
      const wave =
        (breeze.x * 1.8 + Math.sin(u * 4.2 - t * 2.5) * (0.85 + breeze.gust * 0.7)) * u * u;
      const lift = excite > 0.005 ? -excite * 3.8 * u * u : 0;
      const spread = excite > 0.005 ? excite * 3.2 * u * Math.sin(t * 11.0 + u * 2.5) : 0;
      const sy = regSrcY + s * srcSliceH;
      const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 0.85;
      const dh = (sh / regSrcH) * regDstH;
      ctx.drawImage(img, regSrcX, sy, regSrcW, sh, regDstX + wave + spread, regDstY + s * dstSliceH + lift, regDstW, dh);
    }
  } else if (id === 'horse') {
    // Item 1: Paper Horse — 4 rigid bamboo legs & torso planted 100% still; ONLY neck/head pivot around shoulder + paper tail ribbons flutter!
    const neckX1 = 0.39;
    const neckY1 = 0.58;
    const tailX0 = 0.725;
    const tailY0 = 0.24;
    // Planted legs & mid-body (strictly immovable)
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, neckY1, neckX1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, neckX1, 0, tailX0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, tailX0, 0, 1, tailY0);

    // Localized neck & head pivot around shoulder joint (0.38, 0.44)
    const radarTilt =
      g.chapter === 3 ? g.horse3Rot : g.chapter === 5 || g.chapter === 6 ? g.horse5Tilt : 0;
    const actTurn = excite > 0.005 ? Math.sin(t * 8.2) * excite * 0.14 : 0;
    const headAngle = clamp(radarTilt * 1.15 + actTurn, -0.24, 0.24);
    const pivX = drawX + 0.38 * drawW;
    const pivY = drawY + 0.44 * drawH;
    ctx.save();
    ctx.translate(pivX, pivY);
    if (Math.abs(headAngle) > 0.0004) ctx.rotate(headAngle);
    ctx.drawImage(
      img,
      0,
      0,
      neckX1 * imgW,
      neckY1 * imgH,
      drawX - pivX,
      drawY - pivY,
      neckX1 * drawW,
      neckY1 * drawH,
    );
    ctx.restore();

    // Hanging paper tail ribbons fluttering softly in the courtyard breeze
    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.5, 3.31);
    const slices = isReflection ? 5 : g.fxQuality === 'low' ? 5 : 8;
    const regSrcX = tailX0 * imgW;
    const regSrcW = (1 - tailX0) * imgW;
    const regSrcY = tailY0 * imgH;
    const regSrcH = (1 - tailY0) * imgH;
    const regDstX = drawX + tailX0 * drawW;
    const regDstW = (1 - tailX0) * drawW;
    const regDstY = drawY + tailY0 * drawH;
    const regDstH = (1 - tailY0) * drawH;
    const srcSliceH = regSrcH / slices;
    const dstSliceH = regDstH / slices;
    for (let s = 0; s < slices; s++) {
      const u = clamp((s + 0.5) / slices, 0, 1);
      const flutter =
        (breeze.x * 2.8 + Math.sin(u * 5.0 - t * 3.1 + 1.1) * (1.1 + breeze.gust * 0.9) + Math.sin(t * 11.0 + u * 3.0) * excite * 2.2) *
        u *
        u;
      const sy = regSrcY + s * srcSliceH;
      const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 0.85;
      const dh = (sh / regSrcH) * regDstH;
      ctx.drawImage(img, regSrcX, sy, regSrcW, sh, regDstX + flutter, regDstY + s * dstSliceH, regDstW, dh);
    }
  } else if (id === 'sedanrem') {
    // Item 4: Ch3/Ch5 collapsed paper sedan remains — bamboo skeleton stationary; tattered cloth peels back on lift to reveal Xuan-ink fragment
    const cx0 = 0.16;
    const cx1 = 0.74;
    const cy0 = 0.04;
    const cy1 = 0.56;
    const lift = clamp(g.sedanRemLifted, 0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, cx0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, cx1, 0, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, cx0, cy1, cx1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, cx0, 0, cx1, cy0);

    // Faint weathered Xuan-ink inscription ("灶 / 西巷") revealed cleanly beneath the lifted cloth
    if (!isReflection && lift > 0.05) {
      const rx = drawX + 0.28 * drawW;
      const ry = drawY + 0.26 * drawH;
      const rw = 0.34 * drawW;
      const rh = 0.24 * drawH;
      ctx.save();
      ctx.globalAlpha = clamp(lift * 0.86, 0, 0.86) * alpha;
      ctx.fillStyle = g.spirit ? 'rgba(138, 184, 186, 0.34)' : 'rgba(210, 192, 152, 0.42)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = g.spirit ? 'rgba(24, 52, 60, 0.58)' : 'rgba(46, 36, 26, 0.58)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(rx + 1.5, ry + 1.5, rw - 3, rh - 3);
      // Faint water-stained Xuan-ink glyph strokes
      ctx.fillStyle = g.spirit ? 'rgba(24, 56, 64, 0.72)' : 'rgba(38, 28, 20, 0.72)';
      ctx.font = `${Math.max(10, Math.round(rh * 0.46))}px ${FONT_FAMILY}`;
      ctx.fillText('灶·西巷', rx + rw * 0.14, ry + rh * 0.66);
      ctx.restore();
    }

    // Draped tattered cloth peeling back cleanly as `sedanRemLifted` rises 0 -> 1
    const clothScaleY = Math.max(0.28, 1 - lift * 0.68);
    const clothShiftX = -lift * drawW * 0.08;
    const clothShiftY = -lift * drawH * 0.05;
    const clothShear = -lift * 0.24;
    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.3, 6.13);
    const flutter = Math.sin(t * 2.6 + item.worldX * 0.01) * (0.6 + breeze.gust * 0.6) * (0.4 + lift * 0.6);
    ctx.save();
    ctx.translate(drawX + cx0 * drawW + clothShiftX, drawY + cy0 * drawH + clothShiftY);
    ctx.transform(1, 0, clothShear, clothScaleY, 0, 0);
    ctx.drawImage(
      img,
      cx0 * imgW,
      cy0 * imgH,
      (cx1 - cx0) * imgW,
      (cy1 - cy0) * imgH,
      flutter,
      0,
      (cx1 - cx0) * drawW,
      (cy1 - cy0) * drawH,
    );
    ctx.restore();
  } else if (id === 'palanquin') {
    // Item 4: Heavy carved palanquin wood frame rigid; center yellow silk curtains sway ONLY with Ch6 bearer march inertia, bell actuation, or breeze!
    const x0 = 0.33;
    const x1 = 0.67;
    const y0 = 0.32;
    const y1 = 0.72;
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, 0, 0, x0, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x1, 0, 1, 1);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, 0, x1, y0);
    drawStaticSubRect(ctx, img, imgW, imgH, drawX, drawY, drawW, drawH, x0, y1, x1, 1);

    const breeze = g.sampleBreeze(item.worldX, drawY + drawH * 0.52, 7.21);
    const marchSway =
      g.chapter === 8 && g.ch6MarchSpeed > 0.01
        ? Math.sin(g.ch6MarchCycle - 0.55) * 4.2 * g.ch6MarchSpeed
        : 0;
    const slices = isReflection ? 5 : g.fxQuality === 'low' ? 6 : 8;
    const regSrcX = x0 * imgW;
    const regSrcW = (x1 - x0) * imgW;
    const regSrcY = y0 * imgH;
    const regSrcH = (y1 - y0) * imgH;
    const regDstX = drawX + x0 * drawW;
    const regDstW = (x1 - x0) * drawW;
    const regDstY = drawY + y0 * drawH;
    const regDstH = (y1 - y0) * drawH;
    const srcSliceH = regSrcH / slices;
    const dstSliceH = regDstH / slices;

    for (let s = 0; s < slices; s++) {
      const u = clamp((s + 0.5) / slices, 0, 1);
      const u2 = u * u;
      const windWave = (breeze.x * 1.4 + Math.sin(u * 4.0 - t * 2.3) * (0.6 + breeze.gust * 0.6)) * u2;
      const bellTremor = excite > 0.005 ? Math.sin(t * 14.0 + u * 2.8) * excite * 2.6 * u : 0;
      const dx = windWave + marchSway * u2 + bellTremor;
      const sy = regSrcY + s * srcSliceH;
      const sh = s === slices - 1 ? regSrcY + regSrcH - sy : srcSliceH + 0.85;
      const dh = (sh / regSrcH) * regDstH;
      ctx.drawImage(img, regSrcX, sy, regSrcW, sh, regDstX + dx, regDstY + s * dstSliceH, regDstW, dh);
    }
  }

  ctx.restore();
  return true;
}

function drawSparks(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.sparkT < 0) return;
  const col = rgba(1.0, 0.72, 0.3, 0.9 * (1.0 - g.sparkT));
  for (let k = 0; k < 10; k++) {
    const ang = k * 2.4 + g.fxTime * 3.0;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const len = 10.0 + 9.0 * Math.sin(g.fxTime * 31.0 + k);
    drawLine(
      ctx,
      g.sparkPos.x + dx * 4.0,
      g.sparkPos.y + dy * 4.0,
      g.sparkPos.x + dx * len,
      g.sparkPos.y + dy * len,
      col,
      2.0,
    );
  }
}

function drawTopButtons(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (
    g.useExternalTouchBar &&
    ['tutorial', 'explore', 'playing', 'failure'].includes(g.phase) &&
    !g.paused
  ) {
    return;
  }

  // Minimal understated fullscreen button (matches calm antique palette, zero glowing cyan ring)
  const fr = g.fsBtnRect();
  const fcx = fr.x + fr.w * 0.5;
  const fcy = fr.y + fr.h * 0.5;
  drawCircleFill(ctx, fcx, fcy, 17, rgba(0.04, 0.07, 0.13, 0.42));
  drawArcStroke(ctx, fcx, fcy, 17, 0, TAU, rgba(0.82, 0.7, 0.48, 0.28), 1.0);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      drawLine(ctx, fcx + sx * 4.5, fcy + sy * 8.5, fcx + sx * 8.5, fcy + sy * 8.5, 'rgba(226, 234, 240, 0.82)', 1.5);
      drawLine(ctx, fcx + sx * 8.5, fcy + sy * 4.5, fcx + sx * 8.5, fcy + sy * 8.5, 'rgba(226, 234, 240, 0.82)', 1.5);
    }
  }

  // Minimal understated pause button
  if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase) && !g.paused) {
    const pr = g.pauseBtnRect();
    const pcx = pr.x + pr.w * 0.5;
    const pcy = pr.y + pr.h * 0.5;
    drawCircleFill(ctx, pcx, pcy, 17, rgba(0.04, 0.07, 0.13, 0.42));
    drawArcStroke(ctx, pcx, pcy, 17, 0, TAU, rgba(0.82, 0.7, 0.48, 0.28), 1.0);
    ctx.fillStyle = 'rgba(234, 224, 200, 0.84)';
    ctx.fillRect(pcx - 5.2, pcy - 7, 3.4, 14);
    ctx.fillRect(pcx + 1.8, pcy - 7, 3.4, 14);
  }
}

function drawPauseButton(ctx: CanvasRenderingContext2D, r: Rect, label: string): void {
  ctx.fillStyle = rgba(0.1, 0.16, 0.26, 0.9);
  ctx.fillRect(r.x, r.y, r.w, r.h);
  drawStrokeRect(ctx, r.x, r.y, r.w, r.h, '#c9a86a', 1.5);
  ctx.font = `21px ${FONT_FAMILY}`;
  const w = ctx.measureText(label).width;
  textAt(ctx, r.x + (r.w - w) * 0.5, r.y + 33, label, 21, '#e8ecf2');
}

function drawSliderRow(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  kind: 'amb' | 'fx',
  label: string,
  v: number,
): void {
  const tr = g.sliderTrack(kind);
  textAt(ctx, 440, tr.y + 12, label, 19, '#d7dee8');
  ctx.fillStyle = rgba(0.16, 0.22, 0.32, 0.9);
  ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
  if (v > 0) {
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(tr.x, tr.y, tr.w * v, tr.h);
  }
  const kx = tr.x + tr.w * v;
  const ky = tr.y + 6;
  drawCircleFill(ctx, kx, ky, 10, '#ffd98a');
  drawArcStroke(ctx, kx, ky, 10, 0, TAU, rgba(0.05, 0.08, 0.14, 0.8), 2.0);
  textAt(ctx, 856, tr.y + 12, `${Math.round(v * 100)}%`, 17, '#93a7bd');
}

function drawPauseMenu(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  ctx.fillStyle = rgba(0.02, 0.04, 0.08, 0.62);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = g.pausePanel();
  ctx.fillStyle = rgba(0.05, 0.08, 0.15, 0.96);
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  drawStrokeRect(ctx, panel.x, panel.y, panel.w, panel.h, '#c9a86a', 2.0);
  textAt(ctx, 594, 182, '暂 停', 34, '#a8eeeb');
  drawPauseButton(ctx, g.pauseBtnRow(215), '继续');
  drawPauseButton(ctx, g.pauseBtnRow(280), '重新开始本章');
  drawPauseButton(ctx, g.pauseBtnRow(345), '回标题');
  drawSliderRow(ctx, g, 'amb', '环境音', g.audio.volAmb);
  drawSliderRow(ctx, g, 'fx', '效果音', g.audio.volFx);
  const mx = 440;
  const my = 528;
  ctx.fillStyle = rgba(0.1, 0.16, 0.26, 0.9);
  ctx.fillRect(mx, my, 24, 24);
  drawStrokeRect(ctx, mx, my, 24, 24, '#c9a86a', 1.5);
  if (g.audio.volMute) {
    drawLine(ctx, mx + 5, my + 5, mx + 19, my + 19, '#ffd98a', 2.5);
    drawLine(ctx, mx + 19, my + 5, mx + 5, my + 19, '#ffd98a', 2.5);
  }
  textAt(ctx, 478, 548, '静音', 20, '#d7dee8');
  textAt(ctx, 548, 592, 'Esc 继续 · 设置会自动保存', 15, '#93a7bd');
}

function drawFinale6(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const bgNext = g.assets.get('bg6_nextyear.webp');
  if (bgNext) {
    ctx.drawImage(bgNext, 0, 0, VIEW_W, VIEW_H);

    // Strong-Fork Dawn Lighting:
    // Orthodox Awakening: warm golden-peach morning radiance; Dispel Smoke Farewell: cooler pale mist-amber dawn
    const dawnSun = ctx.createRadialGradient(VIEW_W * 0.86, VIEW_H * 0.12, 30, VIEW_W * 0.76, VIEW_H * 0.24, VIEW_W * 0.85);
    if (g.branch6) {
      dawnSun.addColorStop(0, 'rgba(218, 224, 232, 0.22)');
      dawnSun.addColorStop(0.45, 'rgba(148, 174, 190, 0.12)');
      dawnSun.addColorStop(1, 'rgba(8, 14, 24, 0.56)');
    } else {
      dawnSun.addColorStop(0, 'rgba(255, 222, 164, 0.26)');
      dawnSun.addColorStop(0.45, 'rgba(240, 186, 128, 0.12)');
      dawnSun.addColorStop(1, 'rgba(12, 18, 28, 0.42)');
    }
    ctx.fillStyle = dawnSun;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Soft diagonal dawn sunbeams (warm gold for Orthodox, pale fading mist-smoke for Dispel)
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      ctx.save();
      const beamBreath = 0.72 + 0.28 * Math.sin(g.fxTime * 0.65);
      for (let b = 0; b < 3; b++) {
        const bx = VIEW_W * (0.64 + b * 0.14);
        const beamGrad = ctx.createLinearGradient(bx, 0, bx - 260, VIEW_H * 0.85);
        if (g.branch6) {
          beamGrad.addColorStop(0, `rgba(186, 214, 224, ${(0.065 * beamBreath).toFixed(3)})`);
          beamGrad.addColorStop(0.6, `rgba(154, 192, 206, ${(0.025 * beamBreath).toFixed(3)})`);
          beamGrad.addColorStop(1, 'rgba(154, 192, 206, 0)');
        } else {
          beamGrad.addColorStop(0, `rgba(255, 224, 166, ${(0.095 * beamBreath).toFixed(3)})`);
          beamGrad.addColorStop(0.6, `rgba(255, 212, 148, ${(0.036 * beamBreath).toFixed(3)})`);
          beamGrad.addColorStop(1, 'rgba(255, 212, 148, 0)');
        }
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 30, 0);
        ctx.lineTo(bx + 75, 0);
        ctx.lineTo(bx - 160, VIEW_H * 0.88);
        ctx.lineTo(bx - 295, VIEW_H * 0.88);
        ctx.closePath();
        ctx.fill();
      }
      if (g.branch6) {
        // Dispel branch: faint rising celadon-silver farewell smoke wisps dissolving into morning air
        for (let s = 0; s < 8; s++) {
          const sd = s * 71.3;
          const sx = 360 + posMod(sd * 5.1 + Math.sin(g.fxTime * 0.4 + s) * 32, 560);
          const sy = 560 - posMod(g.fxTime * (16 + (s % 3) * 6) + sd * 3.2, 460);
          const sa = Math.sin(clamp((560 - sy) / 460, 0, 1) * Math.PI) * 0.14;
          drawGlow(ctx, sx, sy, 28 + (s % 3) * 10, 0.58, 0.88, 0.9, sa);
        }
      }
      ctx.restore();
    }

    // Soft feathered ink reading scrim keeping epilogue typography effortless to read
    const readScrim = ctx.createLinearGradient(0, 75, 0, 680);
    readScrim.addColorStop(0, 'rgba(8, 13, 22, 0.14)');
    readScrim.addColorStop(0.22, g.useExternalEndingUi && g.phase === 'epilogue' ? 'rgba(8, 13, 22, 0.34)' : 'rgba(8, 13, 22, 0.46)');
    readScrim.addColorStop(0.76, g.useExternalEndingUi && g.phase === 'epilogue' ? 'rgba(8, 13, 22, 0.42)' : 'rgba(8, 13, 22, 0.56)');
    readScrim.addColorStop(1, 'rgba(6, 11, 18, 0.54)');
    ctx.fillStyle = readScrim;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const rawHorse = g.assets.get('obj_horse.webp');
    const horse = g.assets.getSceneGraded('obj_horse.webp', {
      r: 0.84,
      g: 0.83,
      b: 0.84,
      veilColor: [78, 84, 96],
      veilAlpha: 0.14,
      bottomAo: 0.26,
      topRimAlpha: 0.08,
      warmth: 1,
      lightSide: 1,
    });
    if (rawHorse && horse) {
      const hh6 = 172.0;
      const hw6 = (hh6 * HORSE_EPI_RECT.w) / HORSE_EPI_RECT.h;
      const sx = (HORSE_EPI_RECT.x / 640) * rawHorse.naturalWidth;
      const sy = (HORSE_EPI_RECT.y / 427) * rawHorse.naturalHeight;
      const sw = (HORSE_EPI_RECT.w / 640) * rawHorse.naturalWidth;
      const sh = (HORSE_EPI_RECT.h / 427) * rawHorse.naturalHeight;
      const hgy = g.branch6 ? 570 : 564;
      drawContactShadow(ctx, 215, hgy - 4, hw6 * 0.72, 0.72, false, false, 1);
      drawContactShadow(ctx, 215 - hw6 * 0.25, hgy, 22, 0.96, false, false, 1);
      drawContactShadow(ctx, 215 - hw6 * 0.14, hgy - 3, 18, 0.85, false, false, 1);
      drawContactShadow(ctx, 215 + hw6 * 0.14, hgy, 22, 0.96, false, false, 1);
      drawContactShadow(ctx, 215 + hw6 * 0.24, hgy - 3, 18, 0.85, false, false, 1);
      if (g.branch6) {
        // Dispel branch: paper horse stands bowed & utterly still (垂头静立)
        ctx.save();
        ctx.translate(215, 572);
        ctx.rotate(0.055);
        ctx.drawImage(horse, sx, sy, sw, sh, -hw6 * 0.5, -hh6, hw6, hh6);
        ctx.restore();
      } else {
        // Orthodox ending: gentle, deeply moving head nod (头轻轻点了一下) + subtle jade-dawn aura
        let nodAngle = 0.0;
        let nodDropY = 0.0;
        let auraAlpha = 0.0;
        if (g.epilogueNodT >= 0.0 && g.epilogueNodT < 3.2) {
          const nt = g.epilogueNodT;
          if (!g.reducedMotion) {
            if (nt < 1.15) {
              // Gentle bow down & rise back (primary nod)
              const u = nt / 1.15;
              const curve = Math.sin(u * Math.PI);
              nodAngle = 0.072 * curve;
              nodDropY = 3.8 * curve;
            } else if (nt < 2.25) {
              // Subtle reassuring secondary after-nod
              const u = (nt - 1.15) / 1.1;
              const curve = Math.sin(u * Math.PI);
              nodAngle = 0.028 * curve;
              nodDropY = 1.4 * curve;
            }
          }
          auraAlpha = Math.sin(clamp(nt / 3.0, 0, 1) * Math.PI);
        }

        if (auraAlpha > 0.01) {
          // Warm dawn-celadon shimmer rising softly around the paper horse's head
          drawGlow(ctx, 232, 438, 86.0 + auraAlpha * 28.0, 0.62, 0.96, 0.9, 0.19 * auraAlpha);
          drawGlow(ctx, 228, 444, 48.0, 1.0, 0.88, 0.62, 0.22 * auraAlpha);
          if (!g.reducedMotion) {
            for (let m = 0; m < 6; m++) {
              const rise = clamp(g.epilogueNodT / 2.6, 0, 1);
              const mx = 220 + Math.sin(m * 2.1 + g.fxTime * 1.4) * (16 + m * 4);
              const my = 445 - rise * (32 + m * 9);
              drawCircleFill(ctx, mx, my, 1.8 + (m % 2) * 0.7, rgba(0.68, 0.98, 0.92, 0.48 * auraAlpha));
            }
          }
        }

        ctx.save();
        // Pivot cleanly from lower-chest/base so the head inclines gracefully forward
        ctx.translate(215, 566 + nodDropY);
        ctx.rotate(nodAngle);
        ctx.drawImage(horse, sx, sy, sw, sh, -hw6 * 0.5, -hh6, hw6, hh6);
        ctx.restore();
      }
    }

    // Gentle sunlit morning dust motes drifting in the dawn warmth
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      for (let i = 0; i < 20; i++) {
        const sd = i * 83.7;
        const mx = posMod(sd * 11.3 + g.fxTime * (7 + (i % 4) * 2.5), VIEW_W);
        const my = posMod(sd * 6.1 - g.fxTime * (6 + (i % 3) * 2.0), VIEW_H * 0.88);
        const ma = 0.18 + 0.14 * Math.sin(g.fxTime * 1.4 + i);
        drawCircleFill(ctx, mx, my, 1.5 + (i % 3) * 0.65, rgba(1.0, 0.9, 0.68, ma));
      }
    }
  }

  // When EpilogueOverlay owns epilogue typography, keep the canvas pure living dawn artwork
  if (g.useExternalEndingUi && g.phase === 'epilogue') {
    return;
  }

  textAt(ctx, 150, 150, '小英把英歌槌收好，说年要教村里的女孩子打头槌。', 20, '#c6d4e0');
  textAt(
    ctx,
    150,
    195,
    '细叔把新引路轿供进宫里，与长明灯并列；莲婶回茶铺开火烧水，招牌在晨光里稳稳的。',
    20,
    '#c6d4e0',
  );
  textAt(
    ctx,
    150,
    240,
    '莲婶拉住阿弟，替他理了理衣领：「明年你就十五了，该出花园了——老爷保号，平平安安，是大人了。」',
    20,
    '#c6d4e0',
  );
  textAt(ctx, 150, 285, '庙祝公把长明灯擦亮，对水生说：明天起，你跟我守宫。', 20, '#c6d4e0');
  textAt(
    ctx,
    150,
    330,
    '要去深圳打工的队员把英歌槌擦了又擦——明年还回不回来，他没说。',
    20,
    '#c6d4e0',
  );
  drawLine(ctx, 360, 368, 920, 368, rgba(0.85, 0.72, 0.46, 0.42), 1.1);
  textAt(ctx, 400, 415, '第二年正月十五，阿弟站上了哥哥的轿夫位。', 24, '#a2f0e8');
  textAt(
    ctx,
    316,
    460,
    '队伍出发前，他冲着宫门口的空气说了一句「哥，走了」——',
    24,
    '#a2f0e8',
  );
  if (g.branch6) {
    textAt(ctx, 448, 505, '宫门口的纸扎马，垂着头，静静的，没有动。', 24, '#a2f0e8');
  } else {
    textAt(ctx, 448, 505, '宫门口的纸扎马，头轻轻点了一下。', 24, '#a2f0e8');
  }
  textAt(ctx, 526, 575, '全卷完 · 夜巡', 30, '#e2c384');
  drawVermilionSeal(ctx, 744, 565, 28, '完', 0.92, 1.0);
  if (!g.useExternalEndingUi) {
    textAt(ctx, 565, 625, 'Enter 返回标题', 20, '#eef4f8');
  }
}

function drawPossessionInkTether(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (!g.spirit || !g.nodes[g.current]) return;

  const liveSoul = getSpiritAchengWorldPos(g);
  const liveOriginX = liveSoul.x + 8;
  const liveOriginY = liveSoul.y + 4;

  // 1. Delicate hover anticipation ink filament when hovering an adjacent reachable node
  if (
    g.possessTetherT < 0 &&
    g.hoverId !== '' &&
    g.hoverId !== g.current &&
    g.nodes[g.hoverId] &&
    (g.graph[g.current] ?? []).includes(g.hoverId)
  ) {
    const targetPos = g.npos(g.hoverId);
    const tx = targetPos.x;
    const ty = targetPos.y - 14;
    const dist = Math.hypot(tx - liveOriginX, ty - liveOriginY);
    const ctrlX = (liveOriginX + tx) * 0.5;
    const ctrlY = (liveOriginY + ty) * 0.5 - clamp(dist * 0.22, 28, 86);
    const pulse = g.reducedMotion ? 0.85 : 0.72 + 0.28 * Math.sin(g.fxTime * 3.4);

    ctx.save();
    ctx.lineCap = 'round';
    // Soft ink bleed underlay
    ctx.beginPath();
    ctx.moveTo(liveOriginX, liveOriginY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
    ctx.strokeStyle = `rgba(16, 56, 66, ${(0.18 * pulse).toFixed(3)})`;
    ctx.lineWidth = 5.5;
    ctx.stroke();

    // Wispy dry-brush preview thread
    ctx.beginPath();
    ctx.moveTo(liveOriginX, liveOriginY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
    ctx.setLineDash([12, 9, 4, 8]);
    ctx.lineDashOffset = g.reducedMotion ? 0 : -g.fxTime * 32;
    ctx.strokeStyle = `rgba(134, 232, 224, ${(0.36 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Active calligraphic ink-brushstroke tether on possession click / recoil
  if (g.possessTetherT >= 0) {
    const t = clamp(g.possessTetherT, 0, 1);
    const blocked = g.possessBlocked;
    const seed = g.possessSeed;

    const sx = blocked ? liveOriginX : lerp(g.possessSoulFrom.x + 8, liveOriginX, 0.42);
    const sy = blocked ? liveOriginY : lerp(g.possessSoulFrom.y + 4, liveOriginY, 0.42);
    const tx = g.possessTargetPos.x;
    const ty = g.possessTargetPos.y - 14;

    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy) || 1;
    const midX = (sx + tx) * 0.5;
    const midY = (sy + ty) * 0.5;
    const archH = clamp(dist * 0.24, 34, 96);
    const sway = Math.sin(seed * 1.7) * 16;
    const ctrlX = midX + sway;
    const ctrlY = midY - archH;

    let headU = 1;
    let tailU = 0;
    if (g.reducedMotion) {
      headU = blocked ? 0.78 : 1.0;
      tailU = 0.0;
    } else if (blocked) {
      const surge = clamp(t / 0.55, 0, 1);
      headU = Math.sin(surge * Math.PI) * 0.82;
      tailU = clamp((t - 0.28) / 0.72, 0, 0.65);
    } else {
      const hRaw = clamp(t / 0.34, 0, 1);
      headU = 1 - Math.pow(1 - hRaw, 3);
      const tRaw = clamp((t - 0.22) / 0.78, 0, 1);
      tailU = tRaw * tRaw;
    }

    const fadeEnv = g.reducedMotion
      ? Math.sin(t * Math.PI)
      : clamp(1 - Math.max(0, (t - 0.58) / 0.42), 0, 1) * clamp(t / 0.08, 0, 1);

    if (headU - tailU > 0.015 && fadeEnv > 0.01) {
      const segs = g.fxQuality === 'low' ? 14 : 24;
      const pts: Array<{ x: number; y: number; nx: number; ny: number; u: number; w: number }> = [];

      const evalQuad = (u: number): { x: number; y: number; nx: number; ny: number } => {
        const omt = 1 - u;
        const px = omt * omt * sx + 2 * omt * u * ctrlX + u * u * tx;
        const py = omt * omt * sy + 2 * omt * u * ctrlY + u * u * ty;
        const dux = 2 * omt * (ctrlX - sx) + 2 * u * (tx - ctrlX);
        const duy = 2 * omt * (ctrlY - sy) + 2 * u * (ty - ctrlY);
        const dlen = Math.hypot(dux, duy) || 1;
        return { x: px, y: py, nx: -duy / dlen, ny: dux / dlen };
      };

      const maxThick = blocked ? 5.6 : 6.6;
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const u = lerp(tailU, headU, f);
        const q = evalQuad(u);
        // Organic brush-belly width profile: fine entry/lift tips, full ink belly with bristle pressure ripple
        const taper = Math.pow(Math.sin(f * Math.PI), 0.72);
        const tipBias = 0.72 + 0.36 * f;
        const bristleMod =
          1.0 +
          0.22 * Math.sin(u * 16.0 + seed) +
          0.14 * Math.cos(u * 29.0 - seed * 0.7);
        const w = Math.max(0.35, maxThick * taper * tipBias * bristleMod * (0.45 + 0.55 * fadeEnv));
        pts.push({ x: q.x, y: q.y, nx: q.nx, ny: q.ny, u, w });
      }

      const traceRibbon = (widthScale: number, normalShift = 0): void => {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const off = p.w * widthScale + normalShift;
          const x = p.x + p.nx * off;
          const y = p.y + p.ny * off;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = pts.length - 1; i >= 0; i--) {
          const p = pts[i];
          const off = -p.w * widthScale + normalShift;
          ctx.lineTo(p.x + p.nx * off, p.y + p.ny * off);
        }
        ctx.closePath();
      };

      ctx.save();

      // Layer 1: Wet Xuan-paper ink bleed halo (墨晕)
      traceRibbon(2.15, 0);
      ctx.fillStyle = blocked
        ? `rgba(88, 22, 24, ${(0.28 * fadeEnv).toFixed(3)})`
        : `rgba(12, 44, 54, ${(0.32 * fadeEnv).toFixed(3)})`;
      ctx.fill();

      // Layer 2: Calligraphic main brush belly (浓墨主笔)
      const grad = ctx.createLinearGradient(sx, sy, tx, ty);
      if (blocked) {
        grad.addColorStop(0, `rgba(68, 18, 20, ${(0.82 * fadeEnv).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(154, 48, 44, ${(0.86 * fadeEnv).toFixed(3)})`);
        grad.addColorStop(1, `rgba(232, 128, 108, ${(0.92 * fadeEnv).toFixed(3)})`);
      } else {
        grad.addColorStop(0, `rgba(16, 52, 62, ${(0.82 * fadeEnv).toFixed(3)})`);
        grad.addColorStop(0.52, `rgba(42, 140, 146, ${(0.88 * fadeEnv).toFixed(3)})`);
        grad.addColorStop(1, `rgba(164, 248, 240, ${(0.94 * fadeEnv).toFixed(3)})`);
      }
      traceRibbon(1.0, 0);
      ctx.fillStyle = grad;
      ctx.fill();

      // Layer 3: Inner luminous spirit-vein core (灵脉细骨)
      traceRibbon(0.34, 0);
      ctx.fillStyle = blocked
        ? `rgba(255, 198, 182, ${(0.56 * fadeEnv).toFixed(3)})`
        : `rgba(220, 255, 250, ${(0.68 * fadeEnv).toFixed(3)})`;
      ctx.fill();

      // Layer 4: Split dry-brush filaments (飞白游丝) & drifting ink droplets (墨点)
      if (g.fxQuality !== 'low') {
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const drift = side * (p.w * 1.25 + 1.8 + Math.sin(p.u * 12 + seed) * 1.4);
            const fx = p.x + p.nx * drift;
            const fy = p.y + p.ny * drift;
            if (i === 0) ctx.moveTo(fx, fy);
            else ctx.lineTo(fx, fy);
          }
          ctx.setLineDash(side > 0 ? [9, 7, 3, 9] : [6, 10, 4, 7]);
          ctx.strokeStyle = blocked
            ? `rgba(210, 102, 88, ${(0.42 * fadeEnv).toFixed(3)})`
            : `rgba(128, 224, 218, ${(0.44 * fadeEnv).toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Scattered drifting ink droplets along the brushstroke
        const dropCount = g.fxQuality === 'high' ? 7 : 4;
        for (let k = 0; k < dropCount; k++) {
          const du = clamp(0.16 + k * 0.12 + Math.sin(seed + k * 3.1) * 0.04, 0.08, 0.94);
          if (du > headU || du < tailU * 0.65) continue;
          const q = evalQuad(du);
          const side = k % 2 === 0 ? 1 : -1;
          const spread = (6.0 + ((k * 7) % 11)) * (0.4 + 0.9 * t);
          const lift = -t * (8.0 + (k % 3) * 4.0);
          const dxp = q.x + q.nx * side * spread;
          const dyp = q.y + q.ny * side * spread + lift;
          const dr = (1.35 + (k % 3) * 0.7) * (1 - t * 0.45);
          const da = fadeEnv * (0.58 - (k % 3) * 0.1);
          if (da <= 0.02) continue;
          ctx.fillStyle = blocked
            ? `rgba(148, 42, 40, ${da.toFixed(3)})`
            : k % 2 === 0
              ? `rgba(24, 74, 82, ${da.toFixed(3)})`
              : `rgba(156, 242, 234, ${(da * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(dxp, dyp, dr * 1.25, dr * 0.85, seed + k * 1.3, 0, TAU);
          ctx.fill();
        }
      }

      // Layer 5: Soul-origin soft ink knot & leading brush-tip luminous bead
      if (tailU < 0.35) {
        const originA = (1 - tailU / 0.35) * fadeEnv * 0.36;
        drawGlow(
          ctx,
          sx,
          sy,
          20,
          blocked ? 0.85 : 0.34,
          blocked ? 0.32 : 0.86,
          blocked ? 0.28 : 0.84,
          originA,
        );
      }

      const tip = pts[pts.length - 1];
      const tipStrength = blocked ? fadeEnv * 0.85 : clamp(1.0 - Math.max(0, (t - 0.36) / 0.32), 0, 1);
      if (tip && tipStrength > 0.03) {
        drawGlow(
          ctx,
          tip.x,
          tip.y,
          24.0 * (0.7 + 0.3 * tipStrength),
          blocked ? 0.92 : 0.44,
          blocked ? 0.38 : 0.98,
          blocked ? 0.32 : 0.94,
          0.48 * tipStrength,
        );
        drawCircleFill(
          ctx,
          tip.x,
          tip.y,
          4.2 * tipStrength + 1.4,
          blocked
            ? `rgba(255, 206, 192, ${(0.88 * tipStrength).toFixed(3)})`
            : `rgba(212, 255, 250, ${(0.92 * tipStrength).toFixed(3)})`,
        );
      }

      ctx.restore();
    }
  }
}

type ActFxCategory = 'sound_heavy' | 'sound_light' | 'fire' | 'water' | 'paper' | 'rope' | 'wind';

function getActFxCategory(id: string): ActFxCategory {
  if (['drum', 'gong', 'deepgong', 'bell', 'palanquin'].includes(id)) return 'sound_heavy';
  if (
    [
      'bridgebell',
      'templebell',
      'gengbang',
      'doorring',
      'loudspeaker',
      'teatable',
      'oilpot',
      'chest',
    ].includes(id)
  ) {
    return 'sound_light';
  }
  if (['sticks', 'book', 'register', 'archive', 'scroll', 'paperfig'].includes(id)) {
    return 'paper';
  }
  if (['bridgerope', 'rope', 'beam', 'teasign'].includes(id)) {
    return 'rope';
  }
  if (
    [
      'incense',
      'censer',
      'hallcenser',
      'oldcenser',
      'shrine',
      'candle',
      'lantern',
      'lampstand',
      'riverlamp',
      'everlamp',
      'crackers',
      'porridge',
    ].includes(id)
  ) {
    return 'fire';
  }
  if (['vat', 'boat'].includes(id)) return 'water';
  return 'wind';
}

function drawObjectActionFx(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const bursts =
    g.activeActFx.length > 0
      ? g.activeActFx
      : g.objAnimT >= 0 && g.objAnimId !== '' && g.nodes[g.objAnimId]
        ? [
            {
              id: g.objAnimId,
              t: clamp(g.objAnimT, 0, 1),
              seed: g.actSeed,
              pos: g.chapter === 1 && g.objAnimId === 'crackers' ? g.crackersVis : g.npos(g.objAnimId),
            },
          ]
        : [];
  if (bursts.length === 0) return;

  for (let bIdx = 0; bIdx < bursts.length; bIdx++) {
    const burst = bursts[bIdx];
    drawSingleObjectActionFx(ctx, g, burst.id, clamp(burst.t, 0, 1), burst.seed, burst.pos);
  }
}

function drawSingleObjectActionFx(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  id: string,
  t: number,
  seed: number,
  rawPos: Vec2,
): void {
  const pos = g.chapter === 1 && id === 'crackers' ? g.crackersVis : g.nodes[id] ? g.npos(id) : rawPos;
  const cx = pos.x;
  const cy = pos.y - 14;
  const cat = getActFxCategory(id);

  ctx.save();
  if (cat === 'sound_heavy' || cat === 'sound_light') {
    const heavy = cat === 'sound_heavy';
    const rings = heavy ? (g.fxQuality === 'low' ? 2 : 3) : 2;
    const maxR = heavy ? 114 : 66;

    // Brief warm bronze acoustic flash at strike impact
    if (t < 0.34) {
      const fEnv = Math.sin((t / 0.34) * Math.PI);
      drawGlow(ctx, cx, cy, heavy ? 54 : 34, 1.0, 0.82, 0.44, (heavy ? 0.36 : 0.24) * fEnv);
    }

    for (let k = 0; k < rings; k++) {
      const lt = clamp((t - k * 0.14) / (1.0 - k * 0.14), 0, 1);
      if (lt <= 0) continue;
      const eased = 1 - Math.pow(1 - lt, 2.2);
      const r = lerp(heavy ? 18 : 12, maxR - k * 14, eased);
      const env = (1 - lt) * (1 - lt * 0.25);

      // Soft outer dark-ink resonance halo
      drawArcStroke(
        ctx,
        cx,
        cy,
        r,
        0,
        TAU,
        rgba(0.12, 0.1, 0.08, (heavy ? 0.34 : 0.24) * env),
        (heavy ? 5.2 : 3.4) * (1 - lt * 0.4),
      );
      // Broken calligraphic bronze-gold soundwave arcs
      const spin = g.reducedMotion ? k * 0.7 : k * 0.9 + lt * (k % 2 === 0 ? 0.45 : -0.35);
      drawArcStroke(
        ctx,
        cx,
        cy,
        r,
        spin + 0.18,
        spin + Math.PI * 1.15,
        rgba(0.96, 0.82, 0.48, (heavy ? 0.78 : 0.64) * env),
        (heavy ? 2.6 : 1.9) * (1 - lt * 0.35),
      );
      drawArcStroke(
        ctx,
        cx,
        cy,
        r + 2.2,
        spin + Math.PI * 1.26,
        spin + TAU - 0.14,
        rgba(0.84, 0.68, 0.38, (heavy ? 0.52 : 0.42) * env),
        1.5 * (1 - lt * 0.35),
      );
    }
  } else if (cat === 'fire') {
    const surge = Math.sin(t * Math.PI);
    const isIncenseLike = ['incense', 'censer', 'hallcenser', 'oldcenser', 'shrine', 'porridge'].includes(id);

    // Warm golden-amber flare bloom
    drawGlow(ctx, cx, cy - 10, (isIncenseLike ? 58 : 74) * (0.75 + 0.45 * surge), 1.0, 0.72, 0.3, 0.34 * surge);
    drawGlow(ctx, cx, cy - 12, 26 * (0.8 + 0.35 * surge), 1.0, 0.92, 0.62, 0.38 * surge);

    if (g.fxQuality !== 'low') {
      // Rising glowing embers (火星上窜)
      const emberCount = g.fxQuality === 'high' ? 8 : 5;
      for (let k = 0; k < emberCount; k++) {
        const delay = k * 0.045;
        const et = clamp((t - delay) / (1.0 - delay), 0, 1);
        if (et <= 0) continue;
        const spread = Math.sin(seed + k * 2.4) * (18 + k * 3.5);
        const sway = g.reducedMotion ? 0 : Math.sin(et * 6.5 + k * 1.7) * 7.0;
        const ex = cx + spread * et + sway;
        const ey = cy - 12 - et * (46 + (k % 3) * 18);
        const ea = Math.sin(et * Math.PI) * 0.92;
        const er = (2.3 - (k % 3) * 0.45) * (1 - et * 0.38);
        ctx.fillStyle =
          k % 2 === 0
            ? `rgba(255, 224, 134, ${ea.toFixed(3)})`
            : `rgba(255, 146, 62, ${(ea * 0.92).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(ex, ey, er * 0.85, er * 1.4, -0.15 * Math.cos(et * 5 + k), 0, TAU);
        ctx.fill();
      }

      // Soft rising incense / porridge steam curls
      if (isIncenseLike) {
        for (let k = 0; k < 3; k++) {
          const st = clamp((t - k * 0.09) / (1 - k * 0.09), 0, 1);
          if (st <= 0) continue;
          const sx = cx + Math.sin(seed + k * 2.1 + st * 4.2) * (10 + k * 4);
          const sy = cy - 26 - st * (42 + k * 16);
          const sr = 9 + st * 14 + k * 3;
          const sa = Math.sin(st * Math.PI) * 0.16;
          drawCircleFill(ctx, sx, sy, sr, rgba(0.86, 0.84, 0.78, sa));
        }
      }
    }
  } else if (cat === 'water') {
    const wy = pos.y + 8;
    const rings = g.fxQuality === 'low' ? 2 : 3;
    for (let k = 0; k < rings; k++) {
      const lt = clamp((t - k * 0.15) / (1.0 - k * 0.15), 0, 1);
      if (lt <= 0) continue;
      const eased = 1 - Math.pow(1 - lt, 2.0);
      const rx = lerp(16, 74 - k * 10, eased);
      const ry = rx * 0.27;
      const env = (1 - lt) * (1 - lt * 0.25);

      ctx.strokeStyle = rgba(0.08, 0.18, 0.24, 0.34 * env);
      ctx.lineWidth = 3.6 * (1 - lt * 0.35);
      ctx.beginPath();
      ctx.ellipse(cx, wy, rx, ry, 0, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = rgba(0.76, 0.92, 0.94, 0.62 * env);
      ctx.lineWidth = 1.6 * (1 - lt * 0.3);
      ctx.beginPath();
      ctx.ellipse(cx, wy, rx - 1.5, ry - 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
    // Delicate silver-jade water splash droplets arcing upward from the ripple crest
    if (g.fxQuality !== 'low' && !g.reducedMotion) {
      const drops = g.fxQuality === 'high' ? 7 : 4;
      for (let k = 0; k < drops; k++) {
        const dt = clamp((t - k * 0.04) / (1 - k * 0.04), 0, 1);
        if (dt <= 0) continue;
        const spread = ((k / Math.max(1, drops - 1)) - 0.5) * 68 + Math.sin(seed + k * 2.1) * 10;
        const dx = cx + spread * dt;
        const peakH = 26 + (k % 3) * 12;
        const dy = wy - 4 * peakH * dt * (1 - dt);
        const da = Math.sin(dt * Math.PI) * 0.78;
        drawCircleFill(ctx, dx, dy, 1.9 * (1 - dt * 0.35), rgba(0.84, 0.96, 0.98, da));
      }
    }
  } else if (cat === 'paper') {
    // Fluttering Xuan-paper slips & bamboo fortune-stick arcs
    const isSticks = id === 'sticks';
    const pieces = g.fxQuality === 'low' ? 3 : g.fxQuality === 'high' ? 7 : 5;
    drawGlow(ctx, cx, cy - 8, 38 * Math.sin(t * Math.PI), 0.96, 0.86, 0.62, 0.18 * Math.sin(t * Math.PI));
    for (let k = 0; k < pieces; k++) {
      const delay = k * 0.055;
      const pt = clamp((t - delay) / (1 - delay), 0, 1);
      if (pt <= 0) continue;
      const dir = k % 2 === 0 ? 1 : -1;
      const arch = Math.sin(pt * Math.PI);
      const px = cx + dir * (16 + k * 9.5) * pt + Math.sin(pt * 7.5 + seed + k) * (isSticks ? 2.5 : 7.5);
      const py = cy - 10 - arch * (26 + (k % 3) * 11) + pt * 18;
      const rot = dir * (0.4 + pt * (isSticks ? 2.6 : 1.9)) + Math.sin(seed + k * 1.7) * 0.4;
      const pa = Math.sin(pt * Math.PI) * 0.88;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      if (isSticks) {
        ctx.fillStyle = rgba(0.92, 0.78, 0.48, pa);
        ctx.fillRect(-1.4, -8.5, 2.8, 17);
        ctx.fillStyle = rgba(0.76, 0.24, 0.18, pa * 0.9);
        ctx.fillRect(-1.4, -8.5, 2.8, 3.2);
      } else {
        ctx.fillStyle = rgba(0.95, 0.91, 0.8, pa);
        ctx.fillRect(-6, -4, 12, 8);
        ctx.strokeStyle = rgba(0.45, 0.36, 0.24, pa * 0.65);
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-6, -4, 12, 8);
      }
      ctx.restore();
    }
  } else if (cat === 'rope') {
    // Taut hemp tension-snap vibrations & shaken timber dust motes
    const snapEnv = Math.sin(t * Math.PI);
    const lines = g.fxQuality === 'low' ? 2 : 3;
    ctx.lineCap = 'round';
    for (let k = 0; k < lines; k++) {
      const side = k % 2 === 0 ? 1 : -1;
      const span = 28 + k * 12;
      const amp = (1 - t) * (10 + k * 3) * Math.sin(t * Math.PI * 5.0 + k);
      ctx.strokeStyle = rgba(0.9, 0.78, 0.54, 0.55 * snapEnv);
      ctx.lineWidth = 1.6 - k * 0.25;
      ctx.beginPath();
      ctx.moveTo(cx - span * 0.5, cy - 6 + k * 5);
      ctx.quadraticCurveTo(cx, cy - 6 + k * 5 + amp * side, cx + span * 0.5, cy - 6 + k * 5);
      ctx.stroke();
    }
    if (g.fxQuality !== 'low') {
      const motes = g.fxQuality === 'high' ? 8 : 5;
      for (let k = 0; k < motes; k++) {
        const mt = clamp((t - k * 0.04) / (1 - k * 0.04), 0, 1);
        if (mt <= 0) continue;
        const mx = cx + Math.sin(seed + k * 2.5) * (22 + k * 4) * mt;
        const my = cy - 4 + mt * (24 + (k % 3) * 10);
        const ma = Math.sin(mt * Math.PI) * 0.55;
        drawCircleFill(ctx, mx, my, 1.8 * (1 - mt * 0.4), rgba(0.84, 0.78, 0.64, ma));
      }
    }
  } else {
    // Wind, cloth, paper, and talisman gust ribbons (拂风气浪)
    const isSign = id === 'sign';
    const gusts = g.fxQuality === 'low' ? 2 : 3;
    ctx.lineCap = 'round';
    for (let k = 0; k < gusts; k++) {
      const lt = clamp((t - k * 0.08) / (1.0 - k * 0.08), 0, 1);
      if (lt <= 0) continue;
      const head = 1 - Math.pow(1 - clamp(lt / 0.55, 0, 1), 2.2);
      const tail = clamp((lt - 0.25) / 0.75, 0, 1);
      const env = Math.sin(lt * Math.PI) * (isSign ? 0.78 : 0.56);
      const dir = k % 2 === 0 ? 1 : -1;
      const yOff = -22 + k * 16;
      const span = (48 + k * 14) * dir;

      const x0 = cx - span * 0.25;
      const y0 = cy + yOff;
      const x1 = cx + span * 0.45;
      const y1 = cy + yOff - 18 - (k % 2) * 8;
      const x2 = cx + span;
      const y2 = cy + yOff - 6 + Math.sin(seed + k) * 10;

      const segs = 12;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = lerp(tail, head, i / segs);
        const omt = 1 - u;
        const px = omt * omt * x0 + 2 * omt * u * x1 + u * u * x2;
        const py = omt * omt * y0 + 2 * omt * u * y1 + u * u * y2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = isSign
        ? rgba(0.62, 0.96, 0.9, env)
        : rgba(0.78, 0.88, 0.92, env);
      ctx.lineWidth = (2.4 - k * 0.35) * (1 - lt * 0.3);
      ctx.stroke();
    }
    if (isSign) {
      drawGlow(ctx, cx, cy, 48 * Math.sin(t * Math.PI), 0.56, 0.96, 0.9, 0.32 * Math.sin(t * Math.PI));
    }
  }
  ctx.restore();
}

/**
 * Draws world-space causal resonance arcs linking an acted object to alerted or redirected NPCs,
 * plus restrained Xuan-paper perception seals (「！」「？」 + directional chevron) above reacting NPCs.
 */
function drawCausalFeedback(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (!['tutorial', 'explore', 'playing'].includes(g.phase)) return;

  // 1. Delicate tapered causal resonance arcs from acted object -> affected NPCs
  if (g.causalPulses.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < g.causalPulses.length; i++) {
      const cp = g.causalPulses[i];
      const t = clamp(cp.t, 0, 1);
      const isStrong = cp.kind === 'move' || cp.kind === 'causal';
      const head = g.reducedMotion ? 1.0 : 1 - Math.pow(1 - clamp(t / 0.42, 0, 1), 2.4);
      const tail = g.reducedMotion ? 0.0 : clamp((t - 0.28) / 0.72, 0, 1);
      const fade =
        t < 0.14
          ? t / 0.14
          : Math.pow(clamp(1 - (t - 0.14) / 0.86, 0, 1), 1.35);
      if (fade <= 0.02 || head <= tail + 0.01) continue;

      const sx = cp.from.x;
      const sy = cp.from.y;
      const tx = cp.to.x;
      const ty = cp.to.y;
      const span = Math.hypot(tx - sx, ty - sy);
      const arcLift = clamp(span * 0.22, 26, 92);
      const ctrlX = (sx + tx) * 0.5;
      const ctrlY = Math.min(sy, ty) - arcLift;

      const segs = g.fxQuality === 'low' ? 10 : 18;
      ctx.beginPath();
      let tipX = tx;
      let tipY = ty;
      for (let s = 0; s <= segs; s++) {
        const u = lerp(tail, head, s / segs);
        const omt = 1 - u;
        const px = omt * omt * sx + 2 * omt * u * ctrlX + u * u * tx;
        const py = omt * omt * sy + 2 * omt * u * ctrlY + u * u * ty;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        if (s === segs) {
          tipX = px;
          tipY = py;
        }
      }

      if (g.fxQuality !== 'low') {
        ctx.strokeStyle = isStrong
          ? rgba(0.14, 0.1, 0.05, 0.34 * fade)
          : rgba(0.12, 0.12, 0.14, 0.22 * fade);
        ctx.lineWidth = isStrong ? 4.6 : 3.2;
        ctx.stroke();
      }

      ctx.setLineDash(isStrong ? [10, 6] : [5, 7]);
      ctx.lineDashOffset = g.reducedMotion ? 0 : -g.fxTime * 28;
      ctx.strokeStyle = isStrong
        ? rgba(0.98, 0.84, 0.48, 0.72 * fade)
        : rgba(0.86, 0.82, 0.7, 0.46 * fade);
      ctx.lineWidth = isStrong ? 1.85 : 1.3;
      ctx.stroke();
      ctx.setLineDash([]);

      // Gliding warm golden causal bead along the arc
      if (!g.reducedMotion && t < 0.78) {
        const beadA = fade * (isStrong ? 0.9 : 0.58);
        drawGlow(ctx, tipX, tipY, isStrong ? 16 : 11, 1.0, 0.84, 0.46, 0.34 * beadA);
        drawCircleFill(
          ctx,
          tipX,
          tipY,
          isStrong ? 2.8 : 2.1,
          rgba(1.0, 0.94, 0.76, beadA),
        );
      }
    }
    ctx.restore();
  }

  // 2. Above-head Xuan-paper perception seals & directional sightline chevrons on reacting NPCs
  const reactIds = Object.keys(g.npcReact);
  if (reactIds.length === 0) return;

  ctx.save();
  for (const cid of reactIds) {
    const react = g.npcReact[cid];
    const rawBase = g.npcPos[cid];
    if (!react || !rawBase) continue;
    const base = getRenderCharWorldPos(g, cid, rawBase);
    const t = clamp(react.t, 0, 1);
    const inEnv = clamp(t / 0.14, 0, 1);
    const outEnv = t > 0.68 ? clamp(1 - (t - 0.68) / 0.32, 0, 1) : 1;
    const alpha = inEnv * outEnv;
    if (alpha <= 0.02) continue;

    const spec = ALL_CHAR_ART[cid];
    const charH = spec ? spec[1] : 168;
    const popScale = g.reducedMotion
      ? 1.0
      : t < 0.18
        ? lerp(0.72, 1.08, t / 0.18)
        : t < 0.32
          ? lerp(1.08, 1.0, (t - 0.18) / 0.14)
          : 1.0;
    const floatY = g.reducedMotion ? 0 : -t * 10;
    const bx = base.x;
    const by = base.y - charH * 0.68 - 22 + floatY;
    const isMove = react.kind === 'move';
    const isShout = react.kind === 'shout';
    const isCausal = react.kind === 'causal';
    const symbol = isMove || isCausal || isShout ? '！' : '？';

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = alpha;

    // Ghost Trick-inspired Xuan-ink shock rays, startled sweat-drops & shout rings
    drawGhostTrickReactionBurst(ctx, t, react.kind, alpha, g.reducedMotion, g.fxQuality);

    // Subtle warm halo behind strong causal / movement / shout reactions
    if ((isMove || isCausal || isShout) && g.fxQuality !== 'low') {
      drawGlow(ctx, 0, 0, 24, 0.98, 0.8, 0.42, 0.28 * alpha);
    }

    // Diamond Xuan-ink seal frame
    const rad = isMove || isShout ? 14.0 : 12.2;
    ctx.beginPath();
    ctx.moveTo(0, -rad);
    ctx.lineTo(rad, 0);
    ctx.lineTo(0, rad);
    ctx.lineTo(-rad, 0);
    ctx.closePath();
    ctx.fillStyle = isMove || isShout
      ? 'rgba(138, 34, 28, 0.94)'
      : isCausal
        ? 'rgba(22, 34, 52, 0.92)'
        : 'rgba(14, 24, 38, 0.86)';
    ctx.fill();
    ctx.strokeStyle = isMove || isShout
      ? 'rgba(246, 206, 128, 0.94)'
      : isCausal
        ? 'rgba(232, 194, 114, 0.88)'
        : 'rgba(182, 206, 220, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Calligraphic glyph centered inside seal
    ctx.font = `600 14px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isMove || isShout ? '#fff0d2' : isCausal ? '#ffe4a6' : '#dce8f2';
    ctx.fillText(symbol, 0.5, 0.5);

    // Directional sightline / walk-redirect chevron pointing left or right
    const dir = react.dirX >= 0 ? 1 : -1;
    const chevX = dir * (rad + 7);
    ctx.strokeStyle = isMove ? 'rgba(250, 214, 136, 0.95)' : 'rgba(216, 200, 160, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(chevX - dir * 3.5, -4);
    ctx.lineTo(chevX + dir * 2.5, 0);
    ctx.lineTo(chevX - dir * 3.5, 4);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}

function drawOpponentPresence(ctx: CanvasRenderingContext2D, g: YexunEngine, occPos: string): void {
  const sm = clamp(g.spiritMix, 0, 1);

  // 1. Occupied node dark-ink seepage, counter-rotating crimson seal arcs & rising tendrils
  if (occPos !== '' && g.nodes[occPos]) {
    const op = g.npos(occPos);
    const pulse = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.fxTime * 2.4);

    ctx.save();
    // Subtle dark-ink chill pool even in Living Realm, intensifying deeply in Spirit Realm
    const poolR = 38 + 8 * pulse;
    const poolA = lerp(0.18, 0.42, sm) * (0.82 + 0.18 * pulse);
    const poolGrad = ctx.createRadialGradient(op.x, op.y - 4, 4, op.x, op.y - 4, poolR);
    poolGrad.addColorStop(0, `rgba(18, 4, 8, ${poolA.toFixed(3)})`);
    poolGrad.addColorStop(0.55, `rgba(72, 14, 18, ${(poolA * 0.62).toFixed(3)})`);
    poolGrad.addColorStop(1, 'rgba(18, 4, 8, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(op.x, op.y - 4, poolR, 0, TAU);
    ctx.fill();

    if (sm > 0.08) {
      const spin = g.reducedMotion ? 0 : g.fxTime * 0.72;
      const r1 = 25.0 + 3.5 * pulse;
      const r2 = 33.0 + 4.5 * (1 - pulse);

      // Inner broken calligraphic crimson-ink seal arcs
      drawArcStroke(
        ctx,
        op.x,
        op.y,
        r1,
        spin + 0.2,
        spin + Math.PI * 1.1,
        rgba(0.82, 0.18, 0.16, 0.8 * sm),
        2.8,
      );
      drawArcStroke(
        ctx,
        op.x,
        op.y,
        r1 + 1.5,
        spin + Math.PI * 1.24,
        spin + TAU - 0.15,
        rgba(0.52, 0.08, 0.1, 0.62 * sm),
        2.0,
      );
      // Outer counter-rotating warning ink arc
      drawArcStroke(
        ctx,
        op.x,
        op.y,
        r2,
        -spin * 0.7 + 0.4,
        -spin * 0.7 + Math.PI * 0.85,
        rgba(0.74, 0.14, 0.14, 0.46 * sm),
        1.6,
      );
      drawArcStroke(
        ctx,
        op.x,
        op.y,
        r2,
        -spin * 0.7 + Math.PI + 0.5,
        -spin * 0.7 + TAU - 0.2,
        rgba(0.32, 0.06, 0.09, 0.4 * sm),
        1.4,
      );

      // Rising sinuous dark-ink tendrils (阴墨暗丝)
      if (g.fxQuality !== 'low') {
        const tendrilCount = g.fxQuality === 'high' ? 6 : 4;
        ctx.lineCap = 'round';
        for (let k = 0; k < tendrilCount; k++) {
          const ph = posMod(g.fxTime * 0.42 + k * (1 / tendrilCount), 1.0);
          const baseAng = (k / tendrilCount) * TAU + 0.4;
          const bx = op.x + Math.cos(baseAng) * 16;
          const by = op.y + 4 + Math.sin(baseAng) * 6;
          const h = 28 + ph * 34;
          const sway = g.reducedMotion ? 0 : Math.sin(g.fxTime * 2.2 + k * 2.1) * 8;
          const ta = Math.sin(ph * Math.PI) * 0.46 * sm;
          if (ta <= 0.02) continue;

          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + sway, by - h * 0.55, bx - sway * 0.4, by - h);
          ctx.strokeStyle = `rgba(34, 8, 12, ${ta.toFixed(3)})`;
          ctx.lineWidth = 2.6 * (1 - ph * 0.45);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + sway, by - h * 0.55, bx - sway * 0.4, by - h);
          ctx.strokeStyle = `rgba(176, 42, 38, ${(ta * 0.55).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 2. Chapter 8 Fog-Lock (雾锢) churning slate-ink mist coils around locked node
  if (g.chapter === 8 && g.fog6 !== '' && g.nodes[g.fog6]) {
    const fp = g.npos(g.fog6);
    const puffCount = g.fxQuality === 'low' ? 3 : 6;
    ctx.save();
    for (let k = 0; k < puffCount; k++) {
      const ang = (k / puffCount) * TAU + (g.reducedMotion ? 0 : g.fxTime * (0.48 + (k % 2) * 0.16));
      const orbitX = Math.cos(ang) * (20 + (k % 3) * 8);
      const orbitY = Math.sin(ang) * (10 + (k % 2) * 6) - 8;
      const mx = fp.x + orbitX;
      const my = fp.y + orbitY;
      const mr = 24 + (k % 3) * 9;
      const ma = lerp(0.24, 0.34, sm) * (0.75 + 0.25 * Math.sin(g.fxTime * 1.7 + k));
      const mg = ctx.createRadialGradient(mx, my, 3, mx, my, mr);
      mg.addColorStop(0, `rgba(128, 146, 156, ${ma.toFixed(3)})`);
      mg.addColorStop(0.55, `rgba(54, 68, 78, ${(ma * 0.65).toFixed(3)})`);
      mg.addColorStop(1, 'rgba(26, 36, 44, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, my, mr * 1.25, mr * 0.78, ang * 0.2, 0, TAU);
      ctx.fill();
    }
    if (sm > 0.1) {
      const fSpin = g.reducedMotion ? 0 : -g.fxTime * 0.55;
      drawArcStroke(
        ctx,
        fp.x,
        fp.y - 6,
        29,
        fSpin,
        fSpin + Math.PI * 1.25,
        rgba(0.68, 0.78, 0.84, 0.45 * sm),
        2.0,
      );
    }
    ctx.restore();
  }
}

function drawVermilionSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  char: string,
  alpha: number,
  stampScale = 1.0,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(cx, cy);
  ctx.scale(stampScale, stampScale);
  ctx.rotate(-0.045);

  const half = size * 0.5;
  // Soft vermilion ink-bleed backing
  ctx.fillStyle = 'rgba(156, 36, 30, 0.18)';
  ctx.fillRect(-half - 2, -half - 2, size + 4, size + 4);

  // Carved cinnabar seal body
  ctx.fillStyle = 'rgba(166, 38, 30, 0.92)';
  ctx.fillRect(-half, -half, size, size);

  // Inner pale parchment cutout border
  ctx.strokeStyle = 'rgba(245, 232, 212, 0.78)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(-half + 2.8, -half + 2.8, size - 5.6, size - 5.6);

  // Seal glyph
  ctx.fillStyle = '#f6e8d2';
  ctx.font = `700 ${Math.round(size * 0.54)}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 0, 1);
  ctx.restore();
}

interface SpiritCursorSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  tone: 0 | 1 | 2;
  glint: boolean;
}

const spiritCursorFx = {
  sparks: [] as SpiritCursorSpark[],
  lastX: -999,
  lastY: -999,
  hasLast: false,
  distCarry: 0,
  lastNow: 0,
  moveGlow: 0,
};

/**
 * Subtle pointer-triggered celadon spirit spark trail active when moving the mouse
 * inside the Spirit Realm. Respects reducedMotion and fxQuality settings.
 */
function drawSpiritCursorSparks(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const dt =
    spiritCursorFx.lastNow > 0
      ? clamp((now - spiritCursorFx.lastNow) / 1000, 0, 0.05)
      : 0.016;
  spiritCursorFx.lastNow = now;

  if (g.reducedMotion) {
    if (spiritCursorFx.sparks.length > 0) spiritCursorFx.sparks.length = 0;
    spiritCursorFx.hasLast = false;
    spiritCursorFx.distCarry = 0;
    spiritCursorFx.moveGlow = 0;
    return;
  }

  const inPlayable =
    g.phase === 'tutorial' || g.phase === 'explore' || g.phase === 'playing';
  const spiritActive = g.spirit && inPlayable && !g.paused;
  const mx = g.mousePos.x;
  const my = g.mousePos.y;
  const inside = mx >= 0 && mx <= VIEW_W && my >= 0 && my <= VIEW_H;

  if (spiritActive && inside) {
    if (!spiritCursorFx.hasLast) {
      spiritCursorFx.lastX = mx;
      spiritCursorFx.lastY = my;
      spiritCursorFx.hasLast = true;
      spiritCursorFx.distCarry = 0;
    } else {
      const dx = mx - spiritCursorFx.lastX;
      const dy = my - spiritCursorFx.lastY;
      const dist = Math.hypot(dx, dy);

      if (dist > 280) {
        // Pointer teleported or re-entered canvas: re-anchor cleanly without streaking
        spiritCursorFx.lastX = mx;
        spiritCursorFx.lastY = my;
        spiritCursorFx.distCarry = 0;
      } else if (dist > 1.2) {
        spiritCursorFx.moveGlow = Math.min(1, spiritCursorFx.moveGlow + dist * 0.015);
        const spacing = g.fxQuality === 'low' ? 22 : g.fxQuality === 'high' ? 10 : 14;
        const maxSparks = g.fxQuality === 'low' ? 14 : g.fxQuality === 'high' ? 38 : 26;
        const ux = dx / dist;
        const uy = dy / dist;
        const px = -uy;
        const py = ux;

        spiritCursorFx.distCarry += dist;
        let spawned = 0;
        const maxPerFrame = 5;
        while (spiritCursorFx.distCarry >= spacing && spawned < maxPerFrame) {
          spiritCursorFx.distCarry -= spacing;
          const back = spiritCursorFx.distCarry;
          const t = clamp(1 - back / dist, 0, 1);
          const jitter = (Math.random() - 0.5) * 5.6;
          const sx = lerp(spiritCursorFx.lastX, mx, t) + px * jitter;
          const sy = lerp(spiritCursorFx.lastY, my, t) + py * jitter;

          const toneRoll = Math.random();
          const tone: 0 | 1 | 2 = toneRoll < 0.62 ? 0 : toneRoll < 0.86 ? 1 : 2;
          const driftBack = 7 + Math.random() * 14;

          if (spiritCursorFx.sparks.length >= maxSparks) {
            spiritCursorFx.sparks.shift();
          }
          spiritCursorFx.sparks.push({
            x: sx,
            y: sy,
            vx: -ux * driftBack + (Math.random() - 0.5) * 16,
            vy: -uy * (driftBack * 0.45) - (15 + Math.random() * 22),
            age: 0,
            life: 0.42 + Math.random() * 0.36,
            size: 1.2 + Math.random() * 1.4,
            phase: Math.random() * TAU,
            swayAmp: 6 + Math.random() * 10,
            swayFreq: 4.5 + Math.random() * 4.0,
            tone,
            glint: Math.random() < 0.26,
          });
          spawned++;
        }
        if (spiritCursorFx.distCarry > spacing * 2) {
          spiritCursorFx.distCarry = 0;
        }
        spiritCursorFx.lastX = mx;
        spiritCursorFx.lastY = my;
      }
    }
  } else {
    spiritCursorFx.hasLast = false;
    spiritCursorFx.distCarry = 0;
  }

  spiritCursorFx.moveGlow = Math.max(0, spiritCursorFx.moveGlow - dt * 3.4);

  // Advance & compact living sparks
  if (!g.paused && spiritCursorFx.sparks.length > 0) {
    const drag = Math.pow(0.28, dt);
    const vyLerp = clamp(dt * 2.2, 0, 1);
    let writeIdx = 0;
    for (let i = 0; i < spiritCursorFx.sparks.length; i++) {
      const s = spiritCursorFx.sparks[i];
      s.age += dt;
      if (s.age >= s.life) continue;
      s.vx *= drag;
      s.vy = lerp(s.vy, -24, vyLerp);
      s.x += (s.vx + Math.sin(s.age * s.swayFreq + s.phase) * s.swayAmp) * dt;
      s.y += s.vy * dt;
      spiritCursorFx.sparks[writeIdx++] = s;
    }
    spiritCursorFx.sparks.length = writeIdx;
  }

  const realmWeight = g.spirit ? 1.0 : clamp(g.spiritMix, 0, 1);
  if (realmWeight <= 0.01) {
    if (spiritCursorFx.sparks.length > 0) spiritCursorFx.sparks.length = 0;
    return;
  }

  const hasHalo =
    spiritActive && inside && spiritCursorFx.moveGlow > 0.02 && g.fxQuality !== 'low';
  if (spiritCursorFx.sparks.length === 0 && !hasHalo) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Whisper-soft spirit wisp halo under the moving cursor tip
  if (hasHalo) {
    const auraA = 0.13 * spiritCursorFx.moveGlow * realmWeight;
    const aura = ctx.createRadialGradient(mx, my, 0, mx, my, 17);
    aura.addColorStop(0, `rgba(175, 250, 244, ${auraA.toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(104, 218, 226, ${(auraA * 0.42).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(104, 218, 226, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(mx, my, 17, 0, TAU);
    ctx.fill();
  }

  const highDetail = g.fxQuality !== 'low';
  for (let i = 0; i < spiritCursorFx.sparks.length; i++) {
    const s = spiritCursorFx.sparks[i];
    const u = clamp(s.age / s.life, 0, 1);
    const fadeIn = clamp(u / 0.18, 0, 1);
    const fadeOut = Math.pow(1 - u, 1.75);
    const alpha = fadeIn * fadeOut * 0.72 * realmWeight;
    if (alpha <= 0.015) continue;

    const r = s.size * (0.42 + 0.58 * (1 - u));
    const haloColor =
      s.tone === 0
        ? `rgba(110, 238, 230, ${(alpha * 0.24).toFixed(3)})`
        : s.tone === 1
          ? `rgba(88, 194, 224, ${(alpha * 0.22).toFixed(3)})`
          : `rgba(232, 206, 148, ${(alpha * 0.2).toFixed(3)})`;
    const coreColor =
      s.tone === 0
        ? `rgba(218, 255, 252, ${(alpha * 0.62).toFixed(3)})`
        : s.tone === 1
          ? `rgba(196, 240, 255, ${(alpha * 0.54).toFixed(3)})`
          : `rgba(255, 244, 214, ${(alpha * 0.52).toFixed(3)})`;

    if (highDetail) {
      ctx.fillStyle = haloColor;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 2.7, 0, TAU);
      ctx.fill();
    }

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(s.x, s.y, highDetail ? r : r * 1.15, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

const spiritHoverFx = {
  activeId: '',
  blend: 0,
  x: 0,
  y: 0,
  lastTriggeredId: '',
  lastNow: 0,
};

/**
 * Renders a restrained breathing celadon-jade halo around a possessable object
 * hovered in Spirit Mode, and edge-triggers a low-frequency spirit echo SFX.
 */
function drawSpiritHoverResonance(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  occPos: string,
): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const dt =
    spiritHoverFx.lastNow > 0
      ? clamp((now - spiritHoverFx.lastNow) / 1000, 0, 0.05)
      : 0.016;
  spiritHoverFx.lastNow = now;

  const inPlayable =
    g.phase === 'tutorial' || g.phase === 'explore' || g.phase === 'playing';
  const hovered = g.hoverId;
  const isBlocked =
    hovered !== '' &&
    ((occPos !== '' && hovered === occPos) ||
      (g.chapter === 8 && g.fog6 !== '' && hovered === g.fog6));
  const isPossessable =
    g.spirit &&
    !g.paused &&
    inPlayable &&
    hovered !== '' &&
    hovered !== g.current &&
    Boolean(g.nodes[hovered]) &&
    (g.graph[g.current] ?? []).includes(hovered) &&
    !isBlocked;

  const targetId = isPossessable ? hovered : '';

  // Edge-triggered camera-relative spatial spirit echo on entering a possessable object (Item 6)
  if (targetId !== spiritHoverFx.lastTriggeredId) {
    if (targetId !== '') {
      const pos = g.npos(targetId);
      const sp = g.computeSpatialAudio(pos.x);
      g.audio.playSpiritHoverResonance(stringHash(targetId), sp.pan, sp.atten);
    }
    spiritHoverFx.lastTriggeredId = targetId;
  }

  if (targetId !== '') {
    const pos = g.npos(targetId);
    spiritHoverFx.activeId = targetId;
    spiritHoverFx.x = pos.x;
    spiritHoverFx.y = pos.y;
    const inRate = g.reducedMotion ? 18.0 : 6.2;
    spiritHoverFx.blend = Math.min(1, spiritHoverFx.blend + dt * inRate);
  } else {
    const outRate = g.reducedMotion ? 18.0 : 4.4;
    spiritHoverFx.blend = Math.max(0, spiritHoverFx.blend - dt * outRate);
    if (spiritHoverFx.blend <= 0.005) {
      spiritHoverFx.activeId = '';
      spiritHoverFx.blend = 0;
    } else if (spiritHoverFx.activeId && g.nodes[spiritHoverFx.activeId]) {
      const pos = g.npos(spiritHoverFx.activeId);
      spiritHoverFx.x = pos.x;
      spiritHoverFx.y = pos.y;
    }
  }

  const realmWeight = g.spirit ? 1.0 : clamp(g.spiritMix, 0, 1);
  const strength = spiritHoverFx.blend * realmWeight;
  if (strength <= 0.01 || spiritHoverFx.activeId === '') return;

  const px = spiritHoverFx.x;
  const py = spiritHoverFx.y;
  // Calm rhythmic breath wave (~2.65s period); Stage 1 possessionCharge subtly tightens & brightens the aura
  const charge = g.reducedMotion ? 0 : clamp(g.possessionCharge, 0, 1);
  const breath = g.reducedMotion ? 0.55 : 0.5 + 0.5 * Math.sin(g.fxTime * 2.38);
  const outerR = (44.0 + 13.0 * breath) * (1 - charge * 0.08);
  const innerR = (19.0 + 5.0 * breath) * (1 + charge * 0.14);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Diffused outer spirit-jade breathing aura (Item 8: cached offscreen glow blit)
  drawCachedRadialGlow(
    ctx,
    px,
    py,
    outerR,
    0.42,
    0.92,
    0.88,
    0.22 * (0.75 + 0.25 * breath + charge * 0.24) * strength,
    0.46,
    0.45,
  );

  // 2. Soft inner core bloom hugging the vessel node (Item 8: cached offscreen glow blit)
  drawCachedRadialGlow(
    ctx,
    px,
    py,
    innerR,
    0.84,
    0.99,
    0.97,
    0.24 * (1 + charge * 0.22) * strength,
    0.58,
    0.40,
  );

  // 3. Delicate breathing resonance rings & Stage-1 tension arc (omitted on low quality for crispness/perf)
  if (g.fxQuality !== 'low') {
    const ringR = (25.0 + 8.5 * breath) * (1 - charge * 0.11);
    const ringA = (0.22 + 0.16 * breath + charge * 0.14) * strength;
    ctx.strokeStyle = `rgba(142, 246, 238, ${ringA.toFixed(3)})`;
    ctx.lineWidth = 1.25 + charge * 0.45;
    ctx.beginPath();
    ctx.arc(px, py, ringR, 0, TAU);
    ctx.stroke();

    if (!g.reducedMotion) {
      const ripplePhase = posMod(g.fxTime * 0.42, 1.0);
      const rippleR = lerp(22.0, 54.0, ripplePhase);
      const rippleA = Math.sin(ripplePhase * Math.PI) * 0.16 * strength;
      if (rippleA > 0.01) {
        ctx.strokeStyle = `rgba(110, 224, 226, ${rippleA.toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(px, py, rippleR, 0, TAU);
        ctx.stroke();
      }
    }

    // 4. Item 5: Subtle Spirit-Realm causal echo arcs whispering toward nearby living witnesses
    const echoes = g.getCausalEchoTargets(spiritHoverFx.activeId);
    if (echoes.length > 0) {
      const echoAlpha = (0.14 + 0.10 * charge) * strength;
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.15;
      for (let eIdx = 0; eIdx < echoes.length; eIdx++) {
        const tgt = echoes[eIdx];
        const midX = (px + tgt.x) * 0.5;
        const archLift = clamp(Math.hypot(tgt.x - px, tgt.y - py) * 0.18, 18, 52);
        const midY = Math.min(py, tgt.y) - archLift;
        ctx.strokeStyle = `rgba(164, 236, 228, ${echoAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(midX, midY, tgt.x, tgt.y);
        ctx.stroke();

        // Single soft vermilion-celadon breath bead drifting along the causal arc
        if (!g.reducedMotion) {
          const u = posMod(g.fxTime * 0.58 + eIdx * 0.42, 1.0);
          const inv = 1 - u;
          const bx = inv * inv * px + 2 * inv * u * midX + u * u * tgt.x;
          const by = inv * inv * py + 2 * inv * u * midY + u * u * tgt.y;
          const beadA = Math.sin(u * Math.PI) * (0.28 + 0.18 * charge) * strength;
          if (beadA > 0.015) {
            drawCachedRadialGlow(ctx, bx, by, 7.5, 0.88, 0.72, 0.58, beadA, 0.5, 0.45);
          }
        }
      }
      ctx.restore();
    }
  }

  ctx.restore();
}



/**
 * Ch1 & Ch2 Flagship: Spirit-Realm mechanical prop-chain preview arcs, Ch1 opening onboarding silk,
 * and Ch2 Red Paper Figure occupied-node warning seal.
 */
function drawFlagshipPropChainPreview(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  occPos: string,
): void {
  if (
    g.chapter > 2 ||
    g.paused ||
    !['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    return;
  }
  const sm = clamp(g.spiritMix, 0, 1);
  if (sm <= 0.08) return;

  // 1. Mechanical downstream prop-chain preview arcs across ALL 8 chapters when inspecting or drag-snapping in Spirit Realm
  const dragAimId = g.soulDragging && g.soulDragSnapId !== '' ? g.soulDragSnapId : '';
  const focusId =
    dragAimId !== '' && Boolean(g.nodes[dragAimId])
      ? dragAimId
      : g.hoverId !== '' &&
          Boolean(g.nodes[g.hoverId]) &&
          (g.hoverId === g.current || (g.graph[g.current] ?? []).includes(g.hoverId))
        ? g.hoverId
        : g.current;
  const isActivelyInspecting = focusId === dragAimId || focusId === g.hoverId;
  const targets = g.getPropChainPreviewTargets(focusId);
  if (targets.length > 0 && g.nodes[focusId]) {
    const src =
      g.chapter === 1 && focusId === 'crackers'
        ? g.crackersVis
        : g.npos(focusId);
    const arcAlpha = (isActivelyInspecting ? 0.68 : 0.34) * sm;
    ctx.save();
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const midX = (src.x + tgt.pos.x) * 0.5;
      const lift = clamp(Math.hypot(tgt.pos.x - src.x, tgt.pos.y - src.y) * 0.2, 24, 68);
      const midY = Math.min(src.y, tgt.pos.y) - lift;

      ctx.strokeStyle = `rgba(242, 206, 128, ${arcAlpha.toFixed(3)})`;
      ctx.lineWidth = isActivelyInspecting ? 1.7 : 1.45;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.quadraticCurveTo(midX, midY, tgt.pos.x, tgt.pos.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target mechanical resonance ring
      const ringR = g.reducedMotion ? 17 : 15 + 3 * Math.sin(g.fxTime * 3.4 + i);
      ctx.strokeStyle = `rgba(245, 212, 138, ${(arcAlpha * 0.92).toFixed(3)})`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(tgt.pos.x, tgt.pos.y, ringR, 0, TAU);
      ctx.stroke();

      // Single drifting gold-celadon domino bead along the mechanical arc
      if (!g.reducedMotion && g.fxQuality !== 'low') {
        const u = posMod(g.fxTime * 0.82 + i * 0.38, 1.0);
        const inv = 1 - u;
        const bx = inv * inv * src.x + 2 * inv * u * midX + u * u * tgt.pos.x;
        const by = inv * inv * src.y + 2 * inv * u * midY + u * u * tgt.pos.y;
        const ba = Math.sin(u * Math.PI) * arcAlpha;
        if (ba > 0.02) {
          drawCircleFill(ctx, bx, by, 3.0, `rgba(255, 232, 168, ${ba.toFixed(3)})`);
        }
      }

      // Diegetic Xuan-paper causal tag at arc apex when hovering or drag-snapping
      if (isActivelyInspecting && tgt.label) {
        const apexX = 0.25 * src.x + 0.5 * midX + 0.25 * tgt.pos.x;
        const apexY = 0.25 * src.y + 0.5 * midY + 0.25 * tgt.pos.y - 10;
        ctx.font = `600 11px ${FONT_FAMILY}`;
        const tw = ctx.measureText(tgt.label).width + 12;
        const tx = apexX - tw * 0.5;
        const ty = apexY - 10;
        ctx.fillStyle = `rgba(18, 14, 10, ${(0.88 * sm).toFixed(3)})`;
        ctx.fillRect(tx, ty, tw, 18);
        drawStrokeRect(ctx, tx, ty, tw, 18, `rgba(244, 204, 122, ${(0.76 * sm).toFixed(3)})`, 0.9);
        textAt(ctx, tx + 6, ty + 13, tgt.label, 11, `rgba(255, 240, 204, ${(0.95 * sm).toFixed(3)})`);
      }
    }
    ctx.restore();
  }

  // 2. Ch1 Tutorial/Explore: Subtle diegetic onboarding guide on recommended adjacent core
  if (
    g.chapter === 1 &&
    (g.phase === 'tutorial' || g.phase === 'explore') &&
    g.spirit &&
    g.guideNodeId === ''
  ) {
    const recId = g.recommendedNodeId();
    if (recId && recId !== g.current && (g.graph[g.current] ?? []).includes(recId) && g.nodes[recId]) {
      const rp = g.npos(recId);
      const gp = g.reducedMotion ? 0.92 : 0.85 + 0.15 * Math.sin(g.fxTime * 3.6);
      ctx.save();
      ctx.strokeStyle = `rgba(116, 246, 234, ${(0.62 * gp * sm).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 28 * gp, 0, TAU);
      ctx.stroke();
      const hintTxt = '点击附身';
      ctx.font = `12px ${FONT_FAMILY}`;
      const hw = ctx.measureText(hintTxt).width + 14;
      const hx = rp.x - hw * 0.5;
      const hy = rp.y - 54;
      ctx.fillStyle = `rgba(6, 14, 24, ${(0.78 * sm).toFixed(3)})`;
      ctx.fillRect(hx, hy, hw, 20);
      drawStrokeRect(ctx, hx, hy, hw, 20, `rgba(116, 246, 234, ${(0.55 * sm).toFixed(3)})`, 0.9);
      textAt(ctx, hx + 7, hy + 14, hintTxt, 12, `rgba(182, 250, 244, ${(0.95 * sm).toFixed(3)})`);
      ctx.restore();
    }
  }

  // 3. Ch2 Rival Spirit (Red Paper Figure): Crisp vermilion warning seal ring around occupied node
  if (g.chapter === 2 && occPos !== '' && g.nodes[occPos]) {
    const op = g.npos(occPos);
    const pulse = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 4.4);
    ctx.save();
    ctx.strokeStyle = `rgba(226, 76, 66, ${(0.78 * pulse * sm).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(op.x, op.y, 31 + (g.reducedMotion ? 0 : 3.5 * pulse), 0, TAU);
    ctx.stroke();

    // Non-hue-only miniature vermilion seal ('阻') beside the blocked core
    const sx = op.x + 26;
    const sy = op.y - 26;
    ctx.fillStyle = `rgba(162, 32, 26, ${(0.9 * sm).toFixed(3)})`;
    ctx.fillRect(sx - 9, sy - 9, 18, 18);
    drawStrokeRect(ctx, sx - 9, sy - 9, 18, 18, `rgba(246, 152, 136, ${(0.82 * sm).toFixed(3)})`, 1.0);
    textAt(ctx, sx - 5.5, sy + 4.5, '阻', 11, `rgba(255, 242, 236, ${(0.96 * sm).toFixed(3)})`);
    ctx.restore();
  }
}

/**
 * Ch2 Flagship: Screen-edge directional Xuan-ink radar pointing toward the off-screen Red Paper Figure
 * in the 2560px night-market street while in Spirit Realm.
 */
function drawCh2RivalEdgeRadar(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (
    g.chapter !== 2 ||
    g.paused ||
    !['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    return;
  }
  const sm = clamp(g.spiritMix, 0, 1);
  if (sm <= 0.12) return;
  const radar = g.getCh2RivalRadar();
  if (!radar || !radar.offScreen) return;

  const isLeft = radar.offScreen === 'left';
  const label = isLeft
    ? `◀ 红纸人 · ${radar.zoneLabel}`
    : `红纸人 · ${radar.zoneLabel} ▶`;
  const pulse = g.reducedMotion ? 0.9 : 0.76 + 0.24 * Math.sin(g.fxTime * 3.8);
  const alpha = sm * pulse;

  ctx.save();
  ctx.font = `13px ${FONT_FAMILY}`;
  const tw = ctx.measureText(label).width;
  const bw = tw + 24;
  const bh = 28;
  const bx = isLeft ? 18 : VIEW_W - 18 - bw;
  const by = 248;

  ctx.fillStyle = `rgba(16, 8, 11, ${(0.86 * alpha).toFixed(3)})`;
  ctx.fillRect(bx, by, bw, bh);
  drawStrokeRect(
    ctx,
    bx,
    by,
    bw,
    bh,
    `rgba(224, 92, 80, ${(0.76 * alpha).toFixed(3)})`,
    1.0,
  );
  // Subtle top gold hairline accent
  drawLine(
    ctx,
    bx + 1,
    by + 1,
    bx + bw - 1,
    by + 1,
    `rgba(232, 186, 120, ${(0.35 * alpha).toFixed(3)})`,
    1.0,
  );
  textAt(ctx, bx + 12, by + 19, label, 13, `rgba(252, 212, 202, ${(0.96 * alpha).toFixed(3)})`);
  ctx.restore();
}

/**
 * Ch1 & Ch2 Flagship: Ghost Trick-style Xuan-paper corner witness cut-in vignette triggered on
 * key Fate Updates and dramatic turns. Automatically docks opposite the active focus.
 */
function drawWitnessCutInVignette(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const cut = g.witnessCutIn;
  if (!cut || g.paused || !['tutorial', 'explore', 'playing'].includes(g.phase)) return;

  const t = clamp(cut.t, 0, 1);
  const enter = clamp(t / 0.16, 0, 1);
  const exit = clamp((1.0 - t) / 0.22, 0, 1);
  const alpha = Math.min(enter, exit);
  if (alpha <= 0.01) return;

  const easeEnter = 1 - Math.pow(1 - enter, 3);
  const boxW = 286;
  const boxH = 82;
  const isLeft = cut.side === 'left';
  const slideOffset = g.reducedMotion ? 0 : (1 - easeEnter) * (isLeft ? -26 : 26);
  const bx = (isLeft ? 28 : VIEW_W - boxW - 28) + slideOffset;
  const by = isLeft ? 124 : 138;

  const sealChar = cut.mood === 'urgent' ? '急' : cut.mood === 'startled' ? '惊' : '安';
  const sealBg =
    cut.mood === 'urgent'
      ? '#b33026'
      : cut.mood === 'startled'
        ? '#b87624'
        : '#2b7d72';
  const borderCol =
    cut.mood === 'urgent'
      ? `rgba(228, 102, 86, ${(0.72 * alpha).toFixed(3)})`
      : cut.mood === 'startled'
        ? `rgba(224, 186, 106, ${(0.72 * alpha).toFixed(3)})`
        : `rgba(112, 224, 212, ${(0.7 * alpha).toFixed(3)})`;

  ctx.save();
  // Slanted Xuan-ink backing panel
  const slant = isLeft ? 8 : -8;
  ctx.beginPath();
  ctx.moveTo(bx + (isLeft ? 0 : 8), by);
  ctx.lineTo(bx + boxW - (isLeft ? 8 : 0), by);
  ctx.lineTo(bx + boxW - (isLeft ? 0 : 8), by + boxH);
  ctx.lineTo(bx + (isLeft ? 8 : 0), by + boxH);
  ctx.closePath();
  const bgGrad = ctx.createLinearGradient(bx, by, bx + boxW, by + boxH);
  bgGrad.addColorStop(0, `rgba(10, 16, 28, ${(0.92 * alpha).toFixed(3)})`);
  bgGrad.addColorStop(1, `rgba(18, 14, 14, ${(0.88 * alpha).toFixed(3)})`);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Subtle gold top hairline inside the cut-in
  drawLine(
    ctx,
    bx + 12,
    by + 3,
    bx + boxW - 12,
    by + 3,
    `rgba(226, 194, 132, ${(0.34 * alpha).toFixed(3)})`,
    0.9,
  );

  // Portrait frame on the inner side of the cut-in
  const px = bx + 14;
  const py = by + 11;
  const pSize = 60;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pSize, pSize);
  ctx.clip();
  ctx.fillStyle = `rgba(14, 22, 34, ${(0.9 * alpha).toFixed(3)})`;
  ctx.fillRect(px, py, pSize, pSize);

  const pFile = resolvePortraitFile(cut.name);
  const pImg = pFile ? g.assets.get(pFile) : null;
  if (pImg && pImg.naturalWidth > 0 && pImg.naturalHeight > 0) {
    const sw = pImg.naturalWidth;
    const sh = pImg.naturalHeight * 0.48;
    ctx.globalAlpha = alpha;
    ctx.drawImage(pImg, 0, pImg.naturalHeight * 0.02, sw, sh, px - 2, py, pSize + 4, pSize + 4);
    ctx.globalAlpha = 1;
  } else {
    textAt(ctx, px + 18, py + 41, cut.name.slice(0, 1), 24, `rgba(232, 214, 178, ${(0.88 * alpha).toFixed(3)})`);
  }
  ctx.restore();
  drawStrokeRect(ctx, px, py, pSize, pSize, `rgba(218, 184, 120, ${(0.55 * alpha).toFixed(3)})`, 1.0);

  // Speaker row with compact folk seal + name
  const tx = px + pSize + 12;
  const ty = by + 27;
  ctx.fillStyle = sealBg;
  ctx.globalAlpha = alpha;
  ctx.fillRect(tx, ty - 13, 17, 17);
  drawStrokeRect(ctx, tx, ty - 13, 17, 17, 'rgba(255, 236, 220, 0.55)', 0.8);
  textAt(ctx, tx + 3, ty - 0.5, sealChar, 11, '#fff6ee');
  textAt(ctx, tx + 24, ty, cut.name, 14, '#f0d8a2');

  // Crisp reaction line (2-line safe wrap if needed, max ~12 chars/line)
  const line = cut.line;
  if (line.length <= 13) {
    textAt(ctx, tx, by + 56, line, 14, '#eef6f4');
  } else {
    textAt(ctx, tx, by + 50, line.slice(0, 12), 13, '#eef6f4');
    textAt(ctx, tx, by + 68, line.slice(12, 24), 13, '#eef6f4');
  }
  void slant;
  ctx.restore();
}

/**
 * 1. Acting Pools & Theatrical Spotlight + Opera "Liangxiang" Rim Burst + Stage Flash:
 * Gives every chapter lit diorama chiaroscuro pools and crisp Ghost-Trick stage direction
 * whenever a key clue, mechanism, or Fate Update triggers.
 */
function drawActingPoolsAndSpotlight(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const playable = ['tutorial', 'explore', 'playing'].includes(g.phase);
  if (!playable) return;
  const dawn = isDawnScene(g);
  const sm = clamp(g.spiritMix, 0, 1);

  ctx.save();
  // A. Passive Living-Realm Acting Pools (warm/cool chiaroscuro zones across the stage)
  if (g.fxQuality !== 'low' && !dawn && sm < 0.85) {
    const liveWeight = (1 - sm) * (g.fxQuality === 'high' ? 1.0 : 0.72);
    const pools = getChapterActingPools(g.chapter);
    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      const sx = p.x - g.camX;
      if (sx < -p.rx * 1.2 || sx > VIEW_W + p.rx * 1.2) continue;
      const a = p.strength * liveWeight;
      ctx.save();
      ctx.translate(sx, p.y);
      ctx.scale(1, p.ry / Math.max(1, p.rx));
      const grad = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      if (p.tint === 'warm') {
        grad.addColorStop(0, `rgba(255, 204, 124, ${(a * 0.85).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(232, 166, 86, ${(a * 0.34).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(232, 166, 86, 0)');
      } else if (p.tint === 'crimson') {
        grad.addColorStop(0, `rgba(226, 98, 82, ${(a * 0.72).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(176, 66, 58, ${(a * 0.28).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(176, 66, 58, 0)');
      } else {
        grad.addColorStop(0, `rgba(116, 162, 206, ${(a * 0.68).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(68, 108, 152, ${(a * 0.26).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(68, 108, 152, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // B. Active Theatrical Spotlight (gently dims non-focus stage + casts oblique beam onto focal clue)
  const sp = g.stageDirector.spotlight;
  if (sp && sp.active) {
    const env = evalTheaterEnvelope(sp.t, 0.14, 0.3);
    if (env > 0.01) {
      const sx = sp.worldX - g.camX;
      const sy = sp.worldY;
      const rad = sp.radius * (g.reducedMotion ? 1.0 : 0.92 + 0.08 * env);

      // Subtle outer stage dim around the focal acting pool (max ~22% so scene never goes muddy)
      const dimAlpha = clamp(sp.intensity * 0.56 * env, 0, 0.24);
      const maskGrad = ctx.createRadialGradient(sx, sy, rad * 0.32, sx, sy, Math.max(rad * 2.4, 520));
      maskGrad.addColorStop(0, 'rgba(4, 8, 16, 0)');
      maskGrad.addColorStop(0.52, `rgba(4, 8, 16, ${(dimAlpha * 0.42).toFixed(3)})`);
      maskGrad.addColorStop(1, `rgba(4, 8, 16, ${dimAlpha.toFixed(3)})`);
      ctx.fillStyle = maskGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Oblique theatrical light cone dropping from upper stage flies onto the focal point
      const topX = sx + (sx > VIEW_W * 0.5 ? -84 : 84);
      const beamGrad = ctx.createLinearGradient(topX, 0, sx, sy + rad * 0.65);
      const col =
        sp.warmth === 'truth'
          ? [255, 226, 148]
          : sp.warmth === 'crimson'
            ? [242, 114, 96]
            : sp.warmth === 'spirit'
              ? [112, 234, 224]
              : [255, 202, 128];
      const beamA = clamp(sp.intensity * 0.44 * env, 0, 0.22);
      beamGrad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(beamA * 0.28).toFixed(3)})`);
      beamGrad.addColorStop(0.55, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${beamA.toFixed(3)})`);
      beamGrad.addColorStop(1, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0)`);
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(topX - 28, 0);
      ctx.lineTo(topX + 28, 0);
      ctx.lineTo(sx + rad * 0.72, sy + rad * 0.58);
      ctx.lineTo(sx - rad * 0.72, sy + rad * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  }

  // C. Chaoshan Opera "Liangxiang" Expanding Rim Flash at dramatic discovery beat
  if (g.stageDirector.liangxiangT >= 0 && !g.reducedMotion) {
    const lt = clamp(g.stageDirector.liangxiangT, 0, 1);
    const fade = (1 - lt) * (1 - lt);
    const lx = g.stageDirector.liangxiangX - g.camX;
    const ly = g.stageDirector.liangxiangY;
    const ringR = 26 + Math.pow(lt, 0.55) * 142;
    const isCrimson = g.stageDirector.liangxiangWarmth === 'crimson';
    const isSpirit = g.stageDirector.liangxiangWarmth === 'spirit';
    const strokeCol = isCrimson
      ? `rgba(238, 108, 86, ${(0.82 * fade).toFixed(3)})`
      : isSpirit
        ? `rgba(116, 238, 228, ${(0.82 * fade).toFixed(3)})`
        : `rgba(248, 214, 134, ${(0.86 * fade).toFixed(3)})`;
    drawArcStroke(ctx, lx, ly, ringR, 0, TAU, strokeCol, 2.6 * fade + 0.6);
    drawArcStroke(
      ctx,
      lx,
      ly,
      ringR * 0.72,
      0,
      TAU,
      isCrimson
        ? `rgba(255, 224, 186, ${(0.5 * fade).toFixed(3)})`
        : `rgba(255, 244, 206, ${(0.52 * fade).toFixed(3)})`,
      1.2,
    );
    // Crisp 4-point opera glint rays
    const rayIn = ringR * 0.28;
    const rayOut = ringR * 0.92;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.4 * fade + 0.4;
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(lx + Math.cos(ang) * rayIn, ly + Math.sin(ang) * rayIn);
      ctx.lineTo(lx + Math.cos(ang) * rayOut, ly + Math.sin(ang) * rayOut);
      ctx.stroke();
    }
  }

  // D. Brief 120ms Theatrical Stage Flash on major revelation
  if (g.stageDirector.stageFlashT >= 0 && !g.reducedMotion) {
    const ft = clamp(g.stageDirector.stageFlashT, 0, 1);
    const fa = (1 - ft) * (1 - ft) * 0.16;
    const fc = g.stageDirector.stageFlashColor;
    ctx.fillStyle =
      fc === 'crimson'
        ? `rgba(218, 86, 68, ${fa.toFixed(3)})`
        : fc === 'celadon'
          ? `rgba(112, 228, 220, ${fa.toFixed(3)})`
          : `rgba(255, 232, 178, ${fa.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}

/**
 * 2. Diegetic Stage Bark Bubbles:
 * Compact Xuan-paper dark-ink stage callouts floating directly above speaking/reacting NPCs
 * in the Living Realm (strictly paused in Spirit Realm, zero pill styling, zero HUD overlap).
 */
function drawStageBarkBubbles(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (
    g.paused ||
    g.spirit ||
    !['tutorial', 'explore', 'playing', 'failure', 'ending'].includes(g.phase) ||
    (g.phase === 'ending' && g.endingT >= g.endingDuration) ||
    g.stageDirector.barks.length === 0
  ) {
    return;
  }

  ctx.save();
  ctx.font = `600 13px ${FONT_FAMILY}`;
  for (let i = 0; i < g.stageDirector.barks.length; i++) {
    const b = g.stageDirector.barks[i];
    const pos = g.npcPos[b.cid];
    if (!pos) continue;
    const rawSx = pos.x - g.camX;
    if (rawSx < -60 || rawSx > VIEW_W + 60) continue;

    const env = evalTheaterEnvelope(b.t, 0.14, 0.26);
    if (env <= 0.02) continue;

    const textW = Math.ceil(ctx.measureText(b.text).width);
    const boxW = clamp(textW + 24, 68, 240);
    const boxH = 29;
    const popY = g.reducedMotion ? 0 : (1 - clamp(b.t / 0.14, 0, 1)) * 7;
    const cx = clamp(rawSx, boxW * 0.5 + 18, VIEW_W - boxW * 0.5 - 18);
    const tipY = clamp(pos.y - 122 + popY, 74 + boxH, VIEW_H - 188);
    const bx = cx - boxW * 0.5;
    const by = tipY - boxH;
    const pointerX = clamp(rawSx, bx + 14, bx + boxW - 14);

    const accentCol =
      b.mood === 'startled'
        ? `rgba(228, 98, 82, ${(0.92 * env).toFixed(3)})`
        : b.mood === 'relieved'
          ? `rgba(116, 224, 212, ${(0.88 * env).toFixed(3)})`
          : b.mood === 'callout'
            ? `rgba(232, 192, 114, ${(0.9 * env).toFixed(3)})`
            : `rgba(196, 184, 158, ${(0.62 * env).toFixed(3)})`;

    // Crisp Xuan-ink chamfered rectangular bubble with downward pointer
    ctx.beginPath();
    ctx.moveTo(bx + 3, by);
    ctx.lineTo(bx + boxW - 3, by);
    ctx.lineTo(bx + boxW, by + 3);
    ctx.lineTo(bx + boxW, by + boxH - 3);
    ctx.lineTo(bx + boxW - 3, by + boxH);
    ctx.lineTo(pointerX + 5, by + boxH);
    ctx.lineTo(pointerX, by + boxH + 6);
    ctx.lineTo(pointerX - 5, by + boxH);
    ctx.lineTo(bx + 3, by + boxH);
    ctx.lineTo(bx, by + boxH - 3);
    ctx.lineTo(bx, by + 3);
    ctx.closePath();
    ctx.fillStyle = `rgba(10, 16, 26, ${(0.88 * env).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(218, 188, 128, ${(0.44 * env).toFixed(3)})`;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Subtle mood top hairline (replaces pill/thick left border)
    drawLine(ctx, bx + 4, by + 1.5, bx + boxW - 4, by + 1.5, accentCol, 1.8);

    // Crisp calligraphy line
    const txtCol =
      b.mood === 'startled'
        ? `rgba(255, 232, 214, ${(0.98 * env).toFixed(3)})`
        : b.mood === 'idle'
          ? `rgba(226, 222, 208, ${(0.9 * env).toFixed(3)})`
          : `rgba(246, 240, 222, ${(0.96 * env).toFixed(3)})`;
    textAt(ctx, bx + 12, by + 19.5, b.text, 13, txtCol);
  }
  ctx.restore();
}

/**
 * 3. Live Off-Screen Stage Picture-in-Picture (PiP):
 * When a wide-street Trick causes a remote consequence off-screen (rival fleeing, Xiaoying turning,
 * mini-sedan ringing), opens a live clipped Xuan-ink miniature stage window rendering the actual
 * background slice, nearby props, and live NPCs at (pip.worldX, pip.worldY).
 */
function drawLiveStagePiP(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const pip = g.stageDirector.pip;
  if (
    !pip ||
    g.paused ||
    g.fxQuality === 'low' ||
    !['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    return;
  }

  const env = evalTheaterEnvelope(pip.t, 0.14, 0.24);
  if (env <= 0.02) return;

  const isLeft = pip.side === 'left';
  const boxW = 242;
  const boxH = 136;
  const slide = g.reducedMotion ? 0 : (1 - clamp(pip.t / 0.14, 0, 1)) * (isLeft ? -24 : 24);
  const bx = (isLeft ? 28 : VIEW_W - boxW - 28) + slide;
  // Dock cleanly below witnessCutIn (y=124..220) and well above bottom dialogue box (y>=568)
  const by = 398;

  ctx.save();
  ctx.globalAlpha = env;

  // Outer Xuan-ink stage frame backdrop
  ctx.fillStyle = 'rgba(8, 14, 24, 0.94)';
  ctx.fillRect(bx, by, boxW, boxH);

  // Live clipped miniature viewport (upper 108px shows live world stage, bottom 28px shows caption)
  const viewH = boxH - 28;
  const zoom = 0.56;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 2, by + 2, boxW - 4, viewH - 2);
  ctx.clip();

  ctx.translate(bx + boxW * 0.5, by + viewH * 0.54);
  ctx.scale(zoom, zoom);
  ctx.translate(-pip.worldX, -pip.worldY);

  // A. Render actual chapter background image at true world coordinates
  const ch = g.chapter;
  const stPip = g.visualStage();
  const sp = g.spirit;
  if (stPip === 3) {
    const f1 = sp ? 'bg3a_spirit.webp' : 'bg3a_realm.webp';
    const f2 = sp ? 'bg3b_spirit.webp' : 'bg3b_realm.webp';
    const img1 = g.assets.get(f1);
    const img2 = g.assets.get(f2);
    if (img1 && img1.naturalWidth > 0) {
      const s = Math.max(1280 / img1.naturalWidth, VIEW_H / img1.naturalHeight);
      drawCenteredImage(ctx, img1, 640, 360, img1.naturalWidth * s, img1.naturalHeight * s);
    }
    if (img2 && img2.naturalWidth > 0) {
      const s = Math.max(1280 / img2.naturalWidth, VIEW_H / img2.naturalHeight);
      drawCenteredImage(ctx, img2, 1920, 360, img2.naturalWidth * s, img2.naturalHeight * s);
    }
  } else {
    const bgFile =
      stPip === 2
        ? sp
          ? 'bg2_spirit.webp'
          : 'bg2_realm.webp'
        : stPip === 4
          ? sp
            ? 'bg4_spirit.webp'
            : 'bg4_realm.webp'
          : stPip === 5
            ? sp
              ? 'bg5_spirit.webp'
              : 'bg5_realm.webp'
            : stPip === 6
              ? sp
                ? 'bg6_spirit.webp'
                : 'bg6_realm.webp'
              : sp
                ? 'bg_spirit.webp'
                : 'bg_realm.webp';
    const bgW = stPip === 1 ? 1280 : stPip === 5 || stPip === 6 ? 3200 : 2560;
    const bgImg = g.assets.get(bgFile);
    if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
      const s = Math.max(bgW / bgImg.naturalWidth, VIEW_H / bgImg.naturalHeight);
      drawCenteredImage(ctx, bgImg, bgW * 0.5, 360, bgImg.naturalWidth * s, bgImg.naturalHeight * s);
    }
  }

  // B. Render live nearby props inside the PiP viewport
  const objArt = getObjArtForChapter(ch);
  for (const [id, spec] of Object.entries(objArt)) {
    const np = g.npos(id);
    if (Math.abs(np.x - pip.worldX) > 280) continue;
    const img = g.assets.get(spec[0]);
    if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) continue;
    const pScale = g.nodePerspectiveScale(id, np.x);
    const targetH = spec[1] * pScale;
    const s = targetH / (img.naturalHeight * spec[2]);
    const cy = np.y + spec[4] * pScale + targetH * (0.5 - spec[3]);
    drawCenteredImage(ctx, img, np.x, cy, img.naturalWidth * s, img.naturalHeight * s);
  }

  // C. Render live nearby NPCs inside the PiP viewport
  for (const [cid, npos] of Object.entries(g.npcPos)) {
    if (!npos || Math.abs(npos.x - pip.worldX) > 260) continue;
    const spec = ALL_CHAR_ART[cid];
    if (!spec) continue;
    const img = g.assets.get(spec[0]);
    if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) continue;
    const targetH = spec[1];
    const s = targetH / (img.naturalHeight * spec[2]);
    const cy = npos.y + targetH * (0.5 - spec[3]);
    drawCenteredImage(ctx, img, npos.x, cy, img.naturalWidth * s, img.naturalHeight * s);
  }

  // D. Ch2 rival red-paper silhouette if inside PiP focal window
  if (ch === 2 && g.oppPos !== '') {
    const op = g.npos(g.oppPos);
    if (Math.abs(op.x - pip.worldX) < 260) {
      const pulse = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.fxTime * 7.0);
      drawGlow(ctx, op.x, op.y - 42, 68 + pulse * 14, 0.92, 0.24, 0.2, 0.42);
      const pfImg = g.assets.get('obj_paperfig.webp');
      if (pfImg && pfImg.naturalWidth > 0) {
        const s = 112 / pfImg.naturalHeight;
        drawCenteredImage(ctx, pfImg, op.x, op.y - 48, pfImg.naturalWidth * s, pfImg.naturalHeight * s);
      }
    }
  }

  // E. Live golden focal spotlight & pulsing reticle right on the PiP target
  const ringPulse = g.reducedMotion ? 0 : Math.sin(g.fxTime * 6.5) * 5;
  drawGlow(ctx, pip.worldX, pip.worldY, 96, 0.96, 0.78, 0.44, 0.26);
  drawArcStroke(
    ctx,
    pip.worldX,
    pip.worldY,
    38 + ringPulse,
    0,
    TAU,
    'rgba(246, 206, 126, 0.86)',
    2.4,
  );
  ctx.restore();

  // Bottom Xuan-ink caption bar with folk seal square + concise label
  ctx.fillStyle = 'rgba(10, 16, 26, 0.96)';
  ctx.fillRect(bx + 1, by + viewH, boxW - 2, boxH - viewH - 1);
  drawLine(ctx, bx + 2, by + viewH, bx + boxW - 2, by + viewH, 'rgba(218, 184, 120, 0.45)', 0.9);

  // Folk seal tag block (non-pill sharp square)
  ctx.fillStyle = '#a83428';
  ctx.fillRect(bx + 8, by + viewH + 5, 36, 18);
  drawStrokeRect(ctx, bx + 8, by + viewH + 5, 36, 18, 'rgba(255, 232, 204, 0.55)', 0.7);
  textAt(ctx, bx + 14, by + viewH + 18, pip.tag.slice(0, 2), 11, '#fff6ee');
  textAt(ctx, bx + 52, by + viewH + 18.5, pip.label.slice(0, 14), 12.5, '#f2e4c4');

  // Outer antique-gold double corner frame
  drawStrokeRect(ctx, bx, by, boxW, boxH, 'rgba(224, 192, 126, 0.72)', 1.2);
  drawStrokeRect(ctx, bx + 3, by + 3, boxW - 6, boxH - 6, 'rgba(224, 192, 126, 0.24)', 0.7);
  ctx.restore();
}

/**
 * 4. Subtle 2.35:1 Theatrical Letterbox Breath:
 * Thin Xuan-ink top/bottom curtain strips (max 24px) during Fate Updates & Truth Revelations
 * that frame high-drama moments without covering HUD badges or the dialogue box.
 */
function drawTheatricalLetterbox(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (g.reducedMotion || g.stageDirector.letterboxT < 0) return;
  const env = evalTheaterEnvelope(g.stageDirector.letterboxT, 0.16, 0.34);
  if (env <= 0.01) return;
  const barH = Math.round(24 * env);
  if (barH < 1) return;

  ctx.save();
  ctx.fillStyle = `rgba(5, 8, 14, ${(0.88 * env).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, barH);
  ctx.fillRect(0, VIEW_H - barH, VIEW_W, barH);
  const ruleCol = `rgba(218, 184, 120, ${(0.42 * env).toFixed(3)})`;
  drawLine(ctx, 0, barH, VIEW_W, barH, ruleCol, 0.9);
  drawLine(ctx, 0, VIEW_H - barH, VIEW_W, VIEW_H - barH, ruleCol, 0.9);
  ctx.restore();
}

/**
 * Minimalist Xuan-ink wide-street patrol scroll ruler shown in Spirit Mode on Chapters 2-6.
 * Displays street landmarks, live camera window, current vessel, adjacent nodes, key target,
 * and opponent/fog anomalies, supporting direct click & drag-scrub camera focusing.
 */
function drawWideStreetRuler(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  if (
    g.chapter < 2 ||
    g.paused ||
    !['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    return;
  }
  const sm = clamp(g.spiritMix, 0, 1);
  if (sm <= 0.04) return;

  const r = g.spiritRulerRect();
  const trackX = r.x + 62;
  const trackW = r.w - 124;
  const axisY = r.y + 15;
  const worldW = g.wideStreetWorldWidth();
  const toScreenX = (wx: number) => trackX + clamp(wx / worldW, 0, 1) * trackW;

  const isPanned = Math.abs(g.panOffsetX) > 20;
  const mp = g.mousePos;
  const hoveredRuler =
    g.spirit && mp.x >= r.x && mp.x <= r.x + r.w && mp.y >= r.y && mp.y <= r.y + r.h;
  const hoveredTrack =
    hoveredRuler && mp.x >= trackX - 6 && mp.x <= trackX + trackW + 6;
  const hoveredRecenter =
    hoveredRuler && isPanned && mp.x >= r.x + r.w - 58;

  ctx.save();
  ctx.globalAlpha = sm;

  // Nocturnal frosted Xuan-scroll strip backdrop
  const bg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  bg.addColorStop(0, 'rgba(8, 17, 28, 0.86)');
  bg.addColorStop(1, 'rgba(4, 10, 18, 0.91)');
  ctx.fillStyle = bg;
  ctx.fillRect(r.x, r.y, r.w, r.h);

  // Subtle top highlight & antique-gold hairline border
  drawLine(ctx, r.x + 1, r.y + 1, r.x + r.w - 1, r.y + 1, 'rgba(148, 240, 232, 0.14)', 1.0);
  drawStrokeRect(
    ctx,
    r.x,
    r.y,
    r.w,
    r.h,
    hoveredRuler ? 'rgba(130, 236, 228, 0.62)' : 'rgba(201, 168, 106, 0.46)',
    1.0,
  );

  // Antique scroll end-roller finials on left and right edges
  ctx.fillStyle = 'rgba(208, 176, 114, 0.78)';
  ctx.fillRect(r.x - 2, r.y + 3, 2.5, r.h - 6);
  ctx.fillRect(r.x + r.w - 0.5, r.y + 3, 2.5, r.h - 6);

  // Left vertical scroll caption
  ctx.font = `12px ${FONT_FAMILY}`;
  ctx.fillStyle = '#9ce6df';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('巡 境', r.x + 31, r.y + r.h * 0.5 + 0.5);
  drawLine(ctx, r.x + 54, r.y + 7, r.x + 54, r.y + r.h - 7, 'rgba(201, 168, 106, 0.28)', 1.0);

  // Right recenter button ("归位") when panned, or calm street indicator when centered
  drawLine(
    ctx,
    r.x + r.w - 56,
    r.y + 7,
    r.x + r.w - 56,
    r.y + r.h - 7,
    'rgba(201, 168, 106, 0.28)',
    1.0,
  );
  if (isPanned) {
    if (hoveredRecenter) {
      ctx.fillStyle = 'rgba(201, 168, 106, 0.2)';
      ctx.fillRect(r.x + r.w - 54, r.y + 3, 51, r.h - 6);
    }
    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.fillStyle = hoveredRecenter ? '#fff0c8' : '#e6c580';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('归位', r.x + r.w - 28, r.y + r.h * 0.5 + 0.5);
  } else {
    ctx.font = `11px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(154, 182, 198, 0.65)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('全街', r.x + r.w - 28, r.y + r.h * 0.5 + 0.5);
  }

  // Horizontal ink street axis & landmark ticks
  drawLine(ctx, trackX, axisY, trackX + trackW, axisY, 'rgba(142, 196, 206, 0.32)', 1.2);
  const zones = g.wideStreetZones();
  ctx.font = `10px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const z of zones) {
    const zx = toScreenX(z.x);
    drawLine(ctx, zx, axisY - 2.5, zx, axisY + 2.5, 'rgba(201, 168, 106, 0.4)', 1.0);
    ctx.fillStyle = 'rgba(176, 198, 212, 0.64)';
    ctx.fillText(z.label, zx, r.y + r.h - 4.5);
  }

  // Active camera viewport bracket sliding cleanly along the scroll axis
  const winX = toScreenX(g.camX);
  const winW = (VIEW_W / worldW) * trackW;
  ctx.fillStyle = 'rgba(83, 247, 235, 0.13)';
  ctx.fillRect(winX, r.y + 4, winW, 20);
  drawStrokeRect(ctx, winX, r.y + 4, winW, 20, 'rgba(130, 242, 234, 0.62)', 1.1);
  // Small top & bottom center notches on viewport frame
  drawLine(ctx, winX + winW * 0.5, r.y + 4, winX + winW * 0.5, r.y + 7, 'rgba(182, 252, 246, 0.85)', 1.1);

  // Key target / recommended objective zone highlight
  const targetId = g.guideNodeId !== '' && g.nodes[g.guideNodeId]
    ? g.guideNodeId
    : g.recommendedNodeId();
  const targetPos = targetId && g.nodes[targetId] ? g.npos(targetId) : null;
  if (targetPos && targetId !== g.current) {
    const tx = toScreenX(targetPos.x);
    const tPulse = g.reducedMotion ? 0.85 : 0.68 + 0.32 * Math.sin(g.fxTime * 3.0);
    const zoneGlow = ctx.createRadialGradient(tx, axisY, 1, tx, axisY, 18);
    zoneGlow.addColorStop(0, `rgba(255, 217, 138, ${(0.34 * tPulse).toFixed(3)})`);
    zoneGlow.addColorStop(1, 'rgba(255, 217, 138, 0)');
    ctx.fillStyle = zoneGlow;
    ctx.beginPath();
    ctx.arc(tx, axisY, 18, 0, TAU);
    ctx.fill();
  }

  // Scene node pips + delicate celadon 1-jump link arcs from current vessel & reacting NPC amber ticks
  const neighbors = new Set(g.graph[g.current] ?? []);
  if (g.nodes[g.current]) {
    const curX = toScreenX(g.npos(g.current).x);
    ctx.save();
    ctx.strokeStyle = 'rgba(116, 238, 230, 0.42)';
    ctx.lineWidth = 1.0;
    for (const nb of neighbors) {
      if (!g.nodes[nb]) continue;
      const nbx = toScreenX(g.npos(nb).x);
      const midX = (curX + nbx) * 0.5;
      const lift = clamp(Math.abs(nbx - curX) * 0.16, 4.5, 11.0);
      ctx.beginPath();
      ctx.moveTo(curX, axisY);
      ctx.quadraticCurveTo(midX, axisY - lift, nbx, axisY);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Reacting / alerted NPC micro-ticks in warm amber along the street axis
  for (const cid of Object.keys(g.npcReact)) {
    const react = g.npcReact[cid];
    const pos = g.npcPos[cid];
    if (!react || !pos || react.t <= 0.08) continue;
    const rx = toScreenX(pos.x);
    const ra = clamp(react.t, 0, 1) * 0.78;
    drawLine(ctx, rx, axisY - 6, rx, axisY + 3, `rgba(255, 206, 126, ${ra.toFixed(3)})`, 1.4);
  }

  let nearestHoverName = '';
  let nearestHoverX = 0;
  let nearestHoverDist = 14;
  for (const id of Object.keys(g.nodes)) {
    const nx = toScreenX(g.npos(id).x);
    if (hoveredTrack) {
      const d = Math.abs(mp.x - nx);
      if (d < nearestHoverDist) {
        nearestHoverDist = d;
        nearestHoverName = g.nodes[id].name;
        nearestHoverX = nx;
      }
    }
    if (id === g.current) continue;
    const isAdj = neighbors.has(id);
    drawCircleFill(
      ctx,
      nx,
      axisY,
      isAdj ? 2.8 : 1.9,
      isAdj ? 'rgba(128, 244, 236, 0.82)' : 'rgba(154, 184, 200, 0.42)',
    );
  }

  // Recommended / guided objective diamond marker
  if (targetPos && targetId !== g.current) {
    const tx = toScreenX(targetPos.x);
    const tr = 4.2;
    ctx.beginPath();
    ctx.moveTo(tx, axisY - tr);
    ctx.lineTo(tx + tr, axisY);
    ctx.lineTo(tx, axisY + tr);
    ctx.lineTo(tx - tr, axisY);
    ctx.closePath();
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 28, 12, 0.85)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Opponent / fog threat anomaly marker (pulsing vermilion ring)
  const threatX = g.wideStreetThreatX();
  if (threatX !== null) {
    const rx = toScreenX(threatX);
    const pulse = g.reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(g.fxTime * 4.2);
    drawArcStroke(ctx, rx, axisY, 6.2 + pulse * 1.6, 0, TAU, `rgba(244, 102, 92, ${(0.58 * pulse).toFixed(3)})`, 1.3);
    drawCircleFill(ctx, rx, axisY, 3.2, '#ff6d62');
  }

  // Current possessed vessel anchor (bright celadon-white diamond + pin)
  if (g.nodes[g.current]) {
    const cx = toScreenX(g.npos(g.current).x);
    drawGlow(ctx, cx, axisY, 12, 0.45, 0.98, 0.94, 0.32);
    const cr = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, axisY - cr);
    ctx.lineTo(cx + cr, axisY);
    ctx.lineTo(cx, axisY + cr);
    ctx.lineTo(cx - cr, axisY);
    ctx.closePath();
    ctx.fillStyle = '#9cfcf4';
    ctx.fill();
    ctx.strokeStyle = '#062028';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }

  // Interactive hover hairline & miniature node tooltip when scrubbing along the ruler
  if (hoveredTrack) {
    const hx = clamp(mp.x, trackX, trackX + trackW);
    drawLine(ctx, hx, r.y + 4, hx, r.y + 24, 'rgba(246, 224, 174, 0.55)', 1.0);
    if (nearestHoverName) {
      ctx.font = `12px ${FONT_FAMILY}`;
      const tw = ctx.measureText(nearestHoverName).width + 16;
      const tipX = clamp(nearestHoverX - tw * 0.5, r.x + 8, r.x + r.w - tw - 8);
      const tipY = r.y - 24;
      ctx.fillStyle = 'rgba(7, 14, 24, 0.92)';
      ctx.fillRect(tipX, tipY, tw, 20);
      drawStrokeRect(ctx, tipX, tipY, tw, 20, 'rgba(201, 168, 106, 0.58)', 1.0);
      ctx.fillStyle = '#eef8f6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nearestHoverName, tipX + tw * 0.5, tipY + 10.5);
    }
  }

  ctx.restore();
}

/**
 * Renders world-space nocturnal Chaoshan patrol insect light-spots (飞虫光影循环光斑):
 * - lanternInsect: slow-drifting, semi-transparent breathing bokeh light-spots computed in engine.ts
 * - lanternEmber: short-lived soft warm motes emitted on explicit fire/crackers Trick actuation
 */
function drawFestivalParticles(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  const list = g.festivalParticles;
  if (!list || list.length === 0) return;

  const sm = clamp(g.spiritMix, 0, 1);
  const lowFx = g.fxQuality === 'low';
  const highFx = g.fxQuality === 'high';
  const viewLeft = g.camX - 56;
  const viewRight = g.camX + VIEW_W + 56;

  ctx.save();
  ctx.lineCap = 'round';

  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.x < viewLeft || p.x > viewRight || p.y < -24 || p.y > VIEW_H + 24) continue;

    // Velocity-aligned gentle drift wake (freezes cleanly in Spirit Realm)
    const dx = clamp((p.x - p.prevX) * 5.2, -9, 9);
    const dy = clamp((p.y - p.prevY) * 5.2, -9, 9);

    if (p.kind === 'lanternInsect') {
      const realmVis = lerp(1.0, 0.34, sm);
      const breathAlpha = clamp((p.breathAlpha ?? p.alpha * 0.5) * realmVis * (highFx ? 1.06 : 0.96), 0, 0.42);
      if (breathAlpha < 0.012) continue;

      const lightCatch = clamp(p.lightCatch ?? 0.55, 0, 1);
      const bScale = p.breathScale ?? 1.0;
      const spotR = p.size * bScale * (lowFx ? 0.85 : 1.0);

      // Warm lantern-amber <-> misty chartreuse-ochre nocturnal insect palette; hushed jade-mist in Spirit Realm
      const liveR = lerp(lerp(0.84, 1.0, lightCatch), 0.92, p.warmth * 0.45);
      const liveG = lerp(lerp(0.80, 0.85, lightCatch), 0.74, p.warmth * 0.55);
      const liveB = lerp(lerp(0.62, 0.50, lightCatch), 0.42, p.warmth * 0.50);
      const colR = lerp(liveR, 0.56, sm * 0.65);
      const colG = lerp(liveG, 0.88, sm * 0.65);
      const colB = lerp(liveB, 0.84, sm * 0.65);

      // 1. Wide, whisper-soft translucent outer atmospheric bokeh veil
      if (!lowFx) {
        const outerR = spotR * (1.85 + lightCatch * 0.55);
        const og = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, outerR);
        og.addColorStop(0, rgba(colR, colG, colB, breathAlpha * 0.34));
        og.addColorStop(0.5, rgba(colR, colG, colB, breathAlpha * 0.14));
        og.addColorStop(1, rgba(colR, colG, colB, 0));
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(p.x, p.y, outerR, 0, TAU);
        ctx.fill();
      }

      // 2. Delicate soft motion-shadow trail along the slow curved loop
      if (dx * dx + dy * dy > 0.08) {
        ctx.strokeStyle = rgba(colR, colG, colB, breathAlpha * 0.24);
        ctx.lineWidth = Math.max(1.2, spotR * 0.38);
        ctx.beginPath();
        ctx.moveTo(p.x - dx, p.y - dy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      // 3. Soft feathered semi-transparent core light-spot (zero sharp pinpoint dot or star glint)
      const coreGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, spotR);
      coreGrad.addColorStop(0, rgba(clamp(colR + 0.06, 0, 1), clamp(colG + 0.06, 0, 1), clamp(colB + 0.06, 0, 1), breathAlpha * 0.82));
      coreGrad.addColorStop(0.42, rgba(colR, colG, colB, breathAlpha * 0.42));
      coreGrad.addColorStop(0.78, rgba(colR, colG, colB, breathAlpha * 0.12));
      coreGrad.addColorStop(1, rgba(colR, colG, colB, 0));
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, spotR, 0, TAU);
      ctx.fill();
    } else {
      const u = clamp(p.age / p.maxAge, 0, 1);
      const env = u < 0.18 ? u / 0.18 : u > 0.68 ? (1.0 - u) / 0.32 : 1.0;
      const breathe = g.reducedMotion
        ? 0.85
        : 0.78 + 0.22 * Math.sin(g.livingClock * p.twinkleFreq + p.swayPhase);
      const alpha = clamp(p.alpha * env * breathe * lerp(1.0, 0.32, sm), 0, 0.48);
      if (alpha < 0.015) continue;

      const r = lerp(246, 156, sm * 0.62) / 255;
      const gr = lerp(lerp(182, 128, p.warmth), 222, sm * 0.62) / 255;
      const b = lerp(lerp(92, 62, p.warmth), 208, sm * 0.62) / 255;

      const haloR = p.size * (lowFx ? 2.4 : 3.4);
      const eg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
      eg.addColorStop(0, rgba(r, clamp(gr + 0.06, 0, 1), clamp(b + 0.06, 0, 1), alpha * 0.66));
      eg.addColorStop(0.48, rgba(r, gr, b, alpha * 0.26));
      eg.addColorStop(1, rgba(r, gr, b, 0));
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, TAU);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function renderGame(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Screen shake offset (dramatic shake + possession micro-vibration + resonant action thump)
  let shakeX = 0;
  let shakeY = 0;
  if (g.shakeT >= 0 && !g.reducedMotion) {
    const kk = 1.0 - g.shakeT;
    shakeX += Math.sin(g.fxTime * 140.0) * 3.0 * kk;
    shakeY += Math.cos(g.fxTime * 173.0) * 3.0 * kk;
  }
  if (g.possessShakeT >= 0 && !g.reducedMotion) {
    const pk = (1.0 - g.possessShakeT) * (1.0 - g.possessShakeT);
    const ampX = g.possessBlocked ? 2.4 : 1.85;
    const ampY = g.possessBlocked ? 1.2 : 1.0;
    shakeX += Math.sin(g.possessShakeT * Math.PI * 6.5) * ampX * pk;
    shakeY += Math.cos(g.possessShakeT * Math.PI * 5.2) * ampY * pk;
  }
  if (g.actShakeT >= 0 && !g.reducedMotion) {
    const ak = (1.0 - g.actShakeT) * (1.0 - g.actShakeT);
    shakeX += Math.sin(g.actShakeT * Math.PI * 5.0) * g.actShakeAmp * 0.72 * ak;
    shakeY += Math.cos(g.actShakeT * Math.PI * 4.2) * g.actShakeAmp * 0.85 * ak;
  }
  if (!g.reducedMotion && (g.ch1ShakeX !== 0 || g.ch1ShakeY !== 0)) {
    shakeX += g.ch1ShakeX;
    shakeY += g.ch1ShakeY;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Solid backdrop for title / epilogue / ending text card
  if (
    g.phase === 'title' ||
    g.phase === 'epilogue' ||
    (g.phase === 'ending' && g.endingT >= g.endingDuration)
  ) {
    ctx.fillStyle = g.spirit ? '#060c17' : '#201a20';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Opening storyboard (5 atmospheric panels with gentle Ken Burns drift & ink-wash caption band)
  if (g.phase === 'opening') {
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const panel = OPENING_PANELS[g.cardIdx];
    const fadeIn = g.reducedMotion ? 1 : clamp(g.cardT / 0.65, 0, 1);
    const subFade = g.reducedMotion ? 1 : clamp((g.cardT - 0.22) / 0.55, 0, 1);
    const driftT = g.reducedMotion ? 0 : clamp(g.cardT / 7.5, 0, 1);
    const zoom = g.reducedMotion ? 1.0 : 1.0 + 0.044 * driftT;
    const panX = g.reducedMotion ? 0 : (g.cardIdx % 2 === 0 ? 1 : -1) * 14.0 * driftT;
    const panY = g.reducedMotion ? 0 : -6.0 * driftT;

    if (panel) {
      const img = panel.tint
        ? g.assets.getTinted(panel.image, panel.tint[0], panel.tint[1], panel.tint[2])
        : g.assets.get(panel.image);
      if (img) {
        const bw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
        const bh = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
        if (bw > 0 && bh > 0) {
          ctx.save();
          ctx.globalAlpha = fadeIn;
          if (panel.crop) {
            const [cx0, cy0, cw0, ch0] = panel.crop;
            const sx = (cx0 / 1600) * bw;
            const sy = (cy0 / 900) * bh;
            const sw = (cw0 / 1600) * bw;
            const sh = (ch0 / 900) * bh;
            ctx.translate(VIEW_W * 0.5 + panX, VIEW_H * 0.5 + panY);
            ctx.scale(zoom, zoom);
            ctx.drawImage(img, sx, sy, sw, sh, -VIEW_W * 0.5, -VIEW_H * 0.5, VIEW_W, VIEW_H);
          } else {
            drawCenteredImage(
              ctx,
              img,
              VIEW_W * 0.5 + panX,
              VIEW_H * 0.5 + panY,
              VIEW_W * zoom,
              VIEW_H * zoom,
            );
          }
          ctx.restore();
        }
      }
    }

    // Layered ink vignette for crisp legibility
    const scrim = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    scrim.addColorStop(0, 'rgba(4, 8, 16, 0.56)');
    scrim.addColorStop(0.46, 'rgba(4, 8, 16, 0.34)');
    scrim.addColorStop(1, 'rgba(4, 8, 16, 0.82)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Subtle drifting rain/mist threads
    if (!g.reducedMotion) {
      ctx.strokeStyle = rgba(0.75, 0.88, 0.96, 0.16 * fadeIn);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < 45; i++) {
        const sd = i * 173.3;
        const rx = posMod(sd * 5.7, VIEW_W);
        const ry = posMod(sd * 3.1 + g.fxTime * 460.0, 760.0) - 20.0;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2.5, ry + 11.0);
      }
      ctx.stroke();
    }

    // Slow-drifting translucent breathing insect/lantern light-spots on opening storyboard
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      for (let i = 0; i < 8; i++) {
        const sd = i * 119.3 + 23;
        const ex = posMod(sd * 9.7 + Math.sin(g.fxTime * 0.28 + i) * 34, VIEW_W);
        const ey = 165 + posMod(sd * 5.9 + Math.cos(g.fxTime * 0.22 + i * 1.4) * 26, VIEW_H - 250);
        const breath = 0.5 - 0.5 * Math.cos(g.fxTime * (0.65 + (i % 3) * 0.18) + i * 1.7);
        const ea = (0.08 + 0.22 * breath) * fadeIn;
        const isSpiritPanel = g.cardIdx === 3;
        drawGlow(
          ctx,
          ex,
          ey,
          11.0 + (i % 3) * 3.0,
          isSpiritPanel ? 0.36 : 0.96,
          isSpiritPanel ? 0.92 : 0.76,
          isSpiritPanel ? 0.88 : 0.42,
          ea,
        );
      }
    }

    // When external cinema OpeningOverlay is active, render pure atmospheric storyboard canvas
    if (g.useExternalEndingUi) {
      g.particles.render(ctx, g);
      ctx.restore();
      ctx.restore();
      return;
    }

    // Feathered horizontal ink-wash band behind storyboard caption
    const bandGrad = ctx.createLinearGradient(220, 392, 1060, 392);
    bandGrad.addColorStop(0, 'rgba(5, 10, 18, 0)');
    bandGrad.addColorStop(0.2, `rgba(5, 10, 18, ${(0.52 * fadeIn).toFixed(3)})`);
    bandGrad.addColorStop(0.5, `rgba(7, 15, 24, ${(0.62 * fadeIn).toFixed(3)})`);
    bandGrad.addColorStop(0.8, `rgba(5, 10, 18, ${(0.52 * fadeIn).toFixed(3)})`);
    bandGrad.addColorStop(1, 'rgba(5, 10, 18, 0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(220, 326, 840, 126);

    const ct = panel?.text ?? CARD_TEXTS[g.cardIdx] ?? '';
    const sub = panel?.subtext ?? '';
    ctx.save();
    ctx.globalAlpha = fadeIn;
    ctx.font = `36px ${FONT_FAMILY}`;
    const cw = ctx.measureText(ct).width;
    const capY = 370 + (g.reducedMotion ? 0 : (1 - fadeIn) * 6);
    textAt(ctx, (VIEW_W - cw) * 0.5 + 2, capY + 2, ct, 36, 'rgba(3, 7, 14, 0.72)');
    textAt(ctx, (VIEW_W - cw) * 0.5, capY, ct, 36, '#eef6f3');
    if (sub) {
      ctx.globalAlpha = subFade;
      ctx.font = `20px ${FONT_FAMILY}`;
      const swText = ctx.measureText(sub).width;
      const subY = 422 + (g.reducedMotion ? 0 : (1 - subFade) * 4);
      textAt(ctx, (VIEW_W - swText) * 0.5, subY, sub, 20, '#c2d3e2');
    }
    ctx.globalAlpha = fadeIn;
    const divGrad = ctx.createLinearGradient(520, 456, 760, 456);
    divGrad.addColorStop(0, 'rgba(202, 168, 108, 0)');
    divGrad.addColorStop(0.5, 'rgba(202, 168, 108, 0.65)');
    divGrad.addColorStop(1, 'rgba(202, 168, 108, 0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(520, 456);
    ctx.lineTo(760, 456);
    ctx.stroke();
    ctx.restore();

    g.particles.render(ctx, g);
    // Crisp 5-panel progress pips above continue hint
    const totalP = OPENING_PANELS.length;
    const pipGap = 18;
    const pipStartX = VIEW_W * 0.5 - ((totalP - 1) * pipGap) * 0.5;
    for (let pi = 0; pi < totalP; pi++) {
      const active = pi === g.cardIdx;
      drawCircleFill(
        ctx,
        pipStartX + pi * pipGap,
        604,
        active ? 4.2 : 2.6,
        active ? '#8dded7' : 'rgba(147, 167, 189, 0.45)',
      );
    }
    textAt(ctx, 560, 646, '点击 / Enter 继续', 18, '#a4b7ca');
    textAt(ctx, 1172, 48, '跳过', 19, '#93a7bd');
    ctx.restore();
    ctx.restore();
    return;
  }

  // Water-ink Storyboard Interlude Theater (纯叙事点击推进过场背景)
  if (g.phase === 'interlude') {
    ctx.fillStyle = '#050a13';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const def = g.interludeId ? INTERLUDES[g.interludeId] : null;
    const panel = def?.panels[g.interludePanel] ?? null;
    const fadeIn = g.reducedMotion ? 1 : clamp(g.interludeT / 0.55, 0, 1);
    const driftT = g.reducedMotion ? 0 : clamp(g.interludeT / 8.0, 0, 1);
    const zoom = g.reducedMotion ? 1.0 : 1.0 + 0.042 * driftT;
    const panX = g.reducedMotion ? 0 : (g.interludePanel % 2 === 0 ? 1 : -1) * 14.0 * driftT;
    const panY = g.reducedMotion ? 0 : -5.0 * driftT;

    if (panel) {
      const img = g.assets.getExternal(panel.storyboardImage);
      const baseScale = panel.baseScale ?? 1.07;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        ctx.save();
        ctx.globalAlpha = fadeIn;
        const scale =
          Math.max(VIEW_W / img.naturalWidth, VIEW_H / img.naturalHeight) *
          Math.max(baseScale, zoom);
        drawCenteredImage(
          ctx,
          img,
          VIEW_W * 0.5 + panX,
          VIEW_H * 0.5 + panY,
          img.naturalWidth * scale,
          img.naturalHeight * scale,
        );
        ctx.restore();
      } else {
        // Xuan-ink atmospheric scroll wash when headless or while bespoke storyboard decodes
        const inkBg = ctx.createRadialGradient(
          VIEW_W * 0.5,
          VIEW_H * 0.44,
          40,
          VIEW_W * 0.5,
          VIEW_H * 0.5,
          VIEW_W * 0.65,
        );
        if (def?.accent === 'amber') {
          inkBg.addColorStop(0, `rgba(38, 28, 16, ${(0.88 * fadeIn).toFixed(3)})`);
          inkBg.addColorStop(1, 'rgba(5, 9, 18, 0.98)');
        } else if (def?.accent === 'vermilion') {
          inkBg.addColorStop(0, `rgba(40, 18, 20, ${(0.88 * fadeIn).toFixed(3)})`);
          inkBg.addColorStop(1, 'rgba(5, 8, 16, 0.98)');
        } else {
          inkBg.addColorStop(0, `rgba(14, 34, 42, ${(0.88 * fadeIn).toFixed(3)})`);
          inkBg.addColorStop(1, 'rgba(5, 9, 18, 0.98)');
        }
        ctx.fillStyle = inkBg;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      ctx.save();
      ctx.fillStyle = panel.tint || `rgba(6, 12, 22, ${(0.18 * fadeIn).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }

    const scrim = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    scrim.addColorStop(0, 'rgba(4, 8, 16, 0.46)');
    scrim.addColorStop(0.45, 'rgba(4, 8, 16, 0.18)');
    scrim.addColorStop(1, 'rgba(4, 8, 16, 0.84)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    if (!g.reducedMotion && g.fxQuality !== 'low') {
      ctx.strokeStyle = rgba(0.75, 0.86, 0.94, 0.14 * fadeIn);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < 38; i++) {
        const sd = i * 167.9;
        const rx = posMod(sd * 5.9, VIEW_W);
        const ry = posMod(sd * 3.3 + g.fxTime * 420.0, 760.0) - 20.0;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2.4, ry + 11.0);
      }
      ctx.stroke();
    }

    g.particles.render(ctx, g);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Epilogue
  if (g.phase === 'epilogue') {
    drawFinale6(ctx, g);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Title screen — living nocturnal Chaoshan procession painting with 3-layer parallax, lantern flicker & incense embers
  if (g.phase === 'title') {
    const titleKv = g.assets.get('opening_kv.webp');
    // Smooth normalized cursor offset in [-1, 1] for subtle 3-layer cinema parallax
    const rawNx = clamp((g.mousePos.x - VIEW_W * 0.5) / (VIEW_W * 0.5), -1, 1);
    const rawNy = clamp((g.mousePos.y - VIEW_H * 0.5) / (VIEW_H * 0.5), -1, 1);
    const pTargetX = g.reducedMotion ? 0 : rawNx;
    const pTargetY = g.reducedMotion ? 0 : rawNy;
    const smoothPrev = (g as unknown as { _titlePx?: number; _titlePy?: number });
    const px = lerp(smoothPrev._titlePx ?? 0, pTargetX, 0.045);
    const py = lerp(smoothPrev._titlePy ?? 0, pTargetY, 0.045);
    smoothPrev._titlePx = px;
    smoothPrev._titlePy = py;

    if (titleKv) {
      const swayX = g.reducedMotion ? 0 : Math.sin(g.fxTime * 0.14) * 7.0 - px * 11.0;
      const swayY = g.reducedMotion ? 0 : Math.cos(g.fxTime * 0.11) * 3.0 - py * 6.0;
      const kvScale =
        Math.max(VIEW_W / titleKv.naturalWidth, VIEW_H / titleKv.naturalHeight) *
        (1.045 + (g.reducedMotion ? 0 : 0.012 * Math.sin(g.fxTime * 0.18)));
      drawCenteredImage(
        ctx,
        titleKv,
        VIEW_W * 0.5 + swayX,
        VIEW_H * 0.5 + swayY,
        titleKv.naturalWidth * kvScale,
        titleKv.naturalHeight * kvScale,
        0,
        0.94,
      );

      // Localized organic lantern & palanquin interior warmth anchored to artwork geometry
      const flickerBase = (phase: number, spd: number) =>
        g.reducedMotion
          ? 0.9
          : 0.78 + 0.14 * Math.sin(g.fxTime * spd + phase) + 0.08 * Math.sin(g.fxTime * (spd * 2.13) + phase * 1.7);

      // Deity palanquin shrine warm core + crimson-amber aura (center-right hero)
      const palX = VIEW_W * 0.625 + swayX * 1.05;
      const palY = VIEW_H * 0.515 + swayY * 1.05;
      const palPulse = flickerBase(0.4, 2.3);
      drawGlow(ctx, palX, palY, 170.0, 1.0, 0.64, 0.28, 0.2 * palPulse);
      drawGlow(ctx, palX + 4, palY - 10, 82.0, 1.0, 0.8, 0.44, 0.22 * palPulse);

      // Procession lanterns sweeping across the lower-right street
      const lanternPoints: Array<[number, number, number, number]> = [
        [0.495, 0.64, 58, 1.2],
        [0.545, 0.615, 62, 2.4],
        [0.695, 0.61, 66, 3.7],
        [0.748, 0.625, 60, 4.9],
        [0.805, 0.64, 54, 0.9],
        [0.865, 0.655, 50, 2.8],
        [0.935, 0.56, 74, 5.2], // Rear smaller sedan lantern glow
        [0.805, 0.305, 64, 1.9], // Distant upper village window warmth
      ];
      for (let i = 0; i < lanternPoints.length; i++) {
        const [lxRatio, lyRatio, rad, ph] = lanternPoints[i];
        const fl = flickerBase(ph, 2.6 + (i % 3) * 0.45);
        drawGlow(
          ctx,
          VIEW_W * lxRatio + swayX * 1.06,
          VIEW_H * lyRatio + swayY * 1.06,
          rad,
          1.0,
          0.7,
          0.34,
          0.16 * fl,
        );
      }

      // Cool pale moonlit atmosphere near upper-right crescent moon
      drawGlow(
        ctx,
        VIEW_W * 0.875 + swayX * 0.6,
        VIEW_H * 0.13 + swayY * 0.6,
        155.0,
        0.72,
        0.86,
        0.96,
        0.11,
      );

      // Balanced nocturnal cinema vignette: symmetrical soft ink framing on both edges while keeping center palanquin radiant
      const horizScrim = ctx.createLinearGradient(0, 0, VIEW_W, 0);
      horizScrim.addColorStop(0, 'rgba(3, 7, 15, 0.50)');
      horizScrim.addColorStop(0.22, 'rgba(4, 9, 18, 0.18)');
      horizScrim.addColorStop(0.5, 'rgba(5, 11, 20, 0.02)');
      horizScrim.addColorStop(0.76, 'rgba(4, 9, 18, 0.18)');
      horizScrim.addColorStop(1, 'rgba(3, 7, 15, 0.52)');
      ctx.fillStyle = horizScrim;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Gentle feathered top & bottom ink vignette (preserves wet road reflections while anchoring bottom typography)
      const vertScrim = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      vertScrim.addColorStop(0, 'rgba(3, 7, 14, 0.34)');
      vertScrim.addColorStop(0.18, 'rgba(3, 7, 14, 0.01)');
      vertScrim.addColorStop(0.72, 'rgba(3, 7, 14, 0.08)');
      vertScrim.addColorStop(1, 'rgba(3, 7, 14, 0.62)');
      ctx.fillStyle = vertScrim;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Mid-layer drifting nocturnal Xuan-paper ink-mist wisps (墨岚) with gentle parallax
    for (let i = 0; i < 5; i++) {
      const mx =
        posMod((g.reducedMotion ? 0 : g.fxTime * (4.8 + i * 1.3)) + i * 290.0, 1620.0) -
        170.0 -
        px * (14.0 + i * 2.5);
      const my =
        130.0 +
        i * 110.0 +
        (g.reducedMotion ? 0 : Math.sin(g.fxTime * 0.28 + i * 1.7) * 12.0) -
        py * 8.0;
      const mr = 140.0 + i * 20.0;
      const mg = ctx.createRadialGradient(mx, my, 12, mx, my, mr);
      mg.addColorStop(0, i % 2 === 0 ? 'rgba(96, 178, 190, 0.055)' : 'rgba(222, 166, 92, 0.04)');
      mg.addColorStop(1, 'rgba(96, 178, 190, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, my, mr * 1.5, mr * 0.58, 0, 0, TAU);
      ctx.fill();
    }

    // Subtle cool diagonal nocturnal rain threads catching distant moonlight
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      const rainCount = g.fxQuality === 'high' ? 46 : 30;
      ctx.save();
      ctx.strokeStyle = 'rgba(182, 214, 232, 0.13)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < rainCount; i++) {
        const sd = i * 197.3;
        const rx = posMod(sd * 7.1 - g.fxTime * 72.0 - px * 20.0, VIEW_W + 120) - 60;
        const ry = posMod(sd * 4.3 + g.fxTime * (390.0 + (i % 4) * 45.0), VIEW_H + 80) - 40;
        const len = 11.0 + (i % 3) * 4.5;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * 0.22, ry + len);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Foreground slow-moving translucent breathing night-insect light-spots around procession lanterns
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      const moteCount = g.fxQuality === 'high' ? 14 : 9;
      for (let i = 0; i < moteCount; i++) {
        const sd = i * 131.7 + 19.3;
        const depth = 0.65 + (i % 4) * 0.22;
        const loopPh = g.fxTime * (0.24 + (i % 4) * 0.06) + i * 1.9;
        const ex =
          posMod(
            sd * 13.7 + Math.sin(loopPh) * 46.0 + Math.cos(loopPh * 0.5) * 18.0 - px * (22.0 * depth),
            VIEW_W + 80,
          ) - 40;
        const ey =
          185 +
          posMod(
            sd * 8.9 + Math.sin(loopPh * 1.5 + i) * 28.0 - py * (12.0 * depth),
            VIEW_H - 245,
          );
        const breath = 0.5 - 0.5 * Math.cos(g.fxTime * (0.62 + (i % 3) * 0.2) + i * 2.3);
        const spotR = (7.5 + (i % 3) * 3.2) * depth * (0.85 + 0.28 * breath);
        drawGlow(ctx, ex, ey, spotR * 1.9, 0.98, 0.76, 0.40, 0.08 + 0.16 * breath);
        drawGlow(ctx, ex, ey, spotR * 0.75, 1.0, 0.86, 0.56, 0.06 + 0.18 * breath);
      }
    }

    // Subtle left jade-spirit breath behind the vertical calligraphy corridor
    drawGlow(ctx, 210 - px * 8, 290 - py * 5, 210.0, 0.28, 0.8, 0.78, 0.065);

    g.particles.render(ctx, g);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Subtle Ghost Trick world-only cinematic micro-zoom pulse (restored before HUD & ending screens)
  const applyWorldZoom =
    !g.reducedMotion &&
    g.phase !== 'ending' &&
    Math.abs(g.camZoom - 1.0) > 0.0005;
  if (applyWorldZoom) {
    ctx.save();
    ctx.translate(g.camZoomAnchor.x, g.camZoomAnchor.y);
    ctx.scale(g.camZoom, g.camZoom);
    ctx.translate(-g.camZoomAnchor.x, -g.camZoomAnchor.y);
  }

  // Draw world sprites (background + objects + characters)
  drawSceneSprites(ctx, g);
  // Theatrical Stage Lighting: passive Acting Pools + active Spotlight + Opera Liangxiang + Stage Flash
  drawActingPoolsAndSpotlight(ctx, g);

  // Ending sequence (full-screen Chapter Clear scroll begins once the live stage climax finishes)
  if (g.phase === 'ending' && g.endingT >= g.endingDuration) {

    if (g.chapter === 8) {
      drawFinale6(ctx, g);
    } else {
      // Ceremonial nocturnal ink-wash backdrop & tapered gold rules for Chapters 1-7 endings
      const endGrad = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.46, 40, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.68);
      endGrad.addColorStop(0, 'rgba(12, 22, 34, 0.96)');
      endGrad.addColorStop(1, 'rgba(4, 7, 14, 0.99)');
      ctx.fillStyle = endGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      if (g.useExternalEndingUi) {
        if (!g.reducedMotion) {
          for (let i = 0; i < 4; i++) {
            const mx2 = posMod(g.fxTime * (4.5 + i) + i * 320.0, 1520.0) - 120.0;
            drawCircleFill(ctx, mx2, 220.0 + i * 115.0, 145.0 + i * 24.0, rgba(0.45, 0.68, 0.76, 0.04));
          }
        }
        ctx.restore();
        ctx.restore();
        return;
      }

      drawLine(ctx, 260, 126, 1020, 126, rgba(0.82, 0.7, 0.46, 0.35), 1.1);
      drawLine(ctx, 260, 492, 1020, 492, rgba(0.82, 0.7, 0.46, 0.35), 1.1);

      if (g.chapter === 2) {
        textAt(ctx, 185, 180, '名册只排八名轿夫。小轿旁的浅水洼，却映出第九双湿草鞋。', 26, '#8dded7');
        textAt(ctx, 255, 245, '纸轿怀抱快刀断绳与旧号布，多出的背影静立雨中。', 23, '#a8b7c6');
        textAt(
          ctx,
          150,
          300,
          '小英压低声音：当夜名册在阿勇手里……可排班与换绳，全是宗祠定的。',
          20,
          '#a8b7c6',
        );
        textAt(ctx, 215, 375, '「点名的时候，多了一个。」', 42, '#ffffff');
        textAt(ctx, 525, 465, '第二章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '巡', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 返回标题', 20, '#e8eef4');
      } else if (g.chapter === 5) {
        textAt(
          ctx,
          150,
          180,
          '王爷宫后厢长明灯下，你看见了昏迷未死的自己——阿弟顶班扛轿、死揣竹签，是在替你招魂。',
          22,
          '#8dded7',
        );
        textAt(
          ctx,
          150,
          245,
          '宫门暗影晃动，疯魔的管事叔攥着割绳铁剪潜入正殿，企图剪灭长明灯断魂灭煞。',
          20,
          '#a8b7c6',
        );
        textAt(ctx, 300, 375, '今夜，后厢的吊命灯绝不能灭。', 42, '#ffffff');
        textAt(ctx, 525, 465, '第五章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '巡', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 继续', 20, '#e8eef4');
      } else if (g.chapter === 6) {
        textAt(ctx, 165, 195, '阿澄守东殿灯火，陈阿灶定西廊更鼓——管事叔供出怕破镇煞局反噬，慌乱撞翻铜灯油盏。', 21, '#8dded7');
        textAt(ctx, 235, 360, '将熄灯芯与引路纸轿轰然共振，香灰逆流回六十三年前雨夜。', 32, '#ffffff');
        textAt(ctx, 525, 465, '第六章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '灯', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 继续', 20, '#e8eef4');
      } else if (g.chapter === 7) {
        textAt(ctx, 165, 195, '全村拜了六十三年的大老爷显灵竟是你自己；青朱双魂合击重锣，救下五岁幼女莲婶。', 21, '#f0d8a8');
        textAt(ctx, 250, 360, '陈阿灶释怀走出死前循环，五更破晓，该进西巷把路走完了。', 32, '#ffffff');
        textAt(ctx, 525, 465, '第七章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '旧', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 继续', 20, '#e8eef4');
      } else if (g.chapter === 4) {
        textAt(
          ctx,
          150,
          180,
          '纸灶借着纸扎人的嘴，一字一顿：「洪水掘口……西巷十几户……求救锣没响成。」',
          24,
          '#8dded7',
        );
        textAt(
          ctx,
          150,
          245,
          '三更鼓响，管事叔借「连出三凶兆」传下急令，强逼全队撤回王爷宫守夜。',
          20,
          '#a8b7c6',
        );
        textAt(
          ctx,
          190,
          300,
          '新扎的红纸小轿随队折返老爷宫，后厢那盏吊命长明灯下，藏着另一重真相。',
          20,
          '#a8b7c6',
        );
        textAt(ctx, 300, 375, '金身过桥了，三更回宫守长明。', 42, '#ffffff');
        textAt(ctx, 525, 465, '第四章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '巡', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 返回标题', 20, '#e8eef4');
      } else if (g.chapter === 3) {
        textAt(
          ctx,
          175,
          180,
          '被撕走的宗族名册残页——「西巷十几户除名镇煞，纸扎陈阿灶户。」',
          24,
          '#8dded7',
        );
        textAt(
          ctx,
          150,
          245,
          '阿澄盯着库房的方向，听见自己在记忆里踩上竹棚的声音——上竹棚之前，他看见库房的灯，亮着。',
          20,
          '#a8b7c6',
        );
        textAt(ctx, 300, 375, '今夜，队伍没有散。', 42, '#ffffff');
        textAt(ctx, 525, 465, '第三章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '巡', 0.92, 1.0);
        textAt(ctx, 565, 532, 'Enter 返回标题', 20, '#e8eef4');
      } else {
        textAt(ctx, 230, 180, '花灯残骸照出绳结：整齐的割痕。', 28, '#8dded7');
        textAt(ctx, 300, 245, '远处，第二声轿铃又响了一次。', 24, '#a8b7c6');
        textAt(ctx, 230, 375, '今晚的巡境，多走了一条路。', 42, '#ffffff');
        textAt(ctx, 525, 465, '第一章完', 30, '#e0c080');
        drawVermilionSeal(ctx, 676, 454, 28, '巡', 0.92, 1.0);
        textAt(ctx, 545, 532, 'Enter 返回标题教学', 20, '#e8eef4');
      }
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // World-space overlays (spirit graph, glows, rain, sparks)
  ctx.save();
  ctx.translate(-g.camX, 0);

  const occPos =
    g.chapter === 2
      ? g.flags.spirit_cornered || g.oppPos === 'teasign' || g.oppPos === 'umbrella'
        ? ''
        : g.oppPos
      : g.chapter === 3
        ? g.opp3Pos
        : g.chapter === 4
          ? g.opp4Pos
          : g.chapter === 5
            ? g.opp5Pos
            : '';

  if (g.spirit && !g.reducedMotion) {
    // Restrained drifting incense wisps in spirit realm
    for (let i = 0; i < 14; i++) {
      const sd = i * 97.3;
      const wx = g.camX + posMod(sd * 9.1 + g.fxTime * (10.0 + (i % 4) * 3.0), VIEW_W);
      const wy = posMod(sd * 5.3 - g.fxTime * (14.0 + (i % 3) * 4.0), 540.0) + 40.0;
      const wa = 0.08 + 0.07 * Math.sin(g.fxTime * 1.4 + i);
      drawCircleFill(ctx, wx, wy, 2.2 + (i % 3) * 0.9, rgba(0.58, 0.96, 0.92, wa));
    }
  }

  const mobileSpec = getMobileVesselForChapter(g.chapter);
  if (mobileSpec && g.nodes[mobileSpec.id]) {
    const carrierPos = g.npcPos[mobileSpec.carrierCid];
    if (carrierPos) {
      const charOff = g.charGroundOffset(mobileSpec.carrierCid) ?? 0;
      const footY = Math.min(g.groundBaselineY(carrierPos.x) + charOff, 598);
      const facing = g.npcAnim[mobileSpec.carrierCid]?.turn.visualFacing ?? 1;
      drawCarriedMobileVessel(
        ctx,
        mobileSpec,
        g.npos(mobileSpec.id),
        footY,
        facing,
        g.fxTime,
        g.spirit,
        g.current === mobileSpec.id,
        g.mobileVesselState.swayT,
        g.reducedMotion,
      );
    }
    if (!g.spirit) {
      drawMobileAlignmentPulses(ctx, g.mobileVesselState.pulses, g.reducedMotion);
    }
  }

  // Opponent entity dark-ink seepage, rising tendrils & Chapter 8 churning fog-lock shroud
  const presencePos = g.chapter === 2 && !g.flags.sedan_unveiled ? g.oppPos : occPos;
  drawOpponentPresence(ctx, g, presencePos);

  const cleanMap =
    g.chapter === 4
      ? g.clean4
      : g.chapter === 3
        ? g.clean3
        : g.chapter === 5
          ? g.clean5
          : g.chapter === 8
            ? g.reportedNodes6
            : g.clean;


  // Breathing spirit-jade halo & synced low-frequency echo when hovering a possessable vessel
  drawSpiritHoverResonance(ctx, g, occPos);

  // Ch1 & Ch2 Flagship: Spirit-Realm mechanical prop-chain preview arcs, Ch1 onboarding & Ch2 rival warning seal
  drawFlagshipPropChainPreview(ctx, g, occPos);

  // Iconic Ghost Trick Spirit Realm Reach Aura, Curved Streaming Filaments, Swirling Soul Cores & Drag Ribbon
  drawGhostTrickSpiritWeb(ctx, g, occPos, cleanMap);

  // Ch6 & Ch7 Dual-Spirit Cooperative Visuals: distinct non-hue-only shapes for Acheng (solid celadon circle)
  // vs Chen Azao (dashed vermilion diamond), partner tether, wing badges, and Ch7 co-shared East Bank Gong split ring
  if (g.isDualSpiritChapter() && g.nodes[g.current]) {
    const curP = g.npos(g.current);
    const hasPartner = g.partnerNode !== '' && Boolean(g.nodes[g.partnerNode]);
    const partP = hasPartner ? g.npos(g.partnerNode) : null;
    const isAzaoActive = g.activeSpirit === 'azao';
    const pulse7 = g.reducedMotion ? 1.0 : 0.9 + 0.1 * Math.sin(g.fxTime * 4.2);
    const achengSet = g.chapter === 6 ? ACHENG_NODES_6 : ACHENG_NODES_7_FB;
    const azaoSet = g.chapter === 6 ? AZAO_NODES_6 : AZAO_NODES_7_FB;

    ctx.save();
    // Subtle wing ownership badges in Spirit Realm so player immediately reads Acheng (●) vs Azao (◆) or Co-Shared (◐)
    if (g.spirit) {
      for (const nid of Object.keys(g.nodes)) {
        const np = g.npos(nid);
        const inAcheng = achengSet.has(nid);
        const inAzao = azaoSet.has(nid);
        if (inAcheng && inAzao) {
          drawCircleFill(ctx, np.x - 4, np.y - 34, 3.6, 'rgba(111, 216, 198, 0.88)');
          drawCircleFill(ctx, np.x + 4, np.y - 34, 3.6, 'rgba(242, 130, 104, 0.88)');
        } else if (inAcheng) {
          drawCircleFill(ctx, np.x, np.y - 34, 4.0, 'rgba(111, 216, 198, 0.78)');
        } else if (inAzao) {
          ctx.fillStyle = 'rgba(232, 108, 82, 0.84)';
          ctx.beginPath();
          ctx.moveTo(np.x, np.y - 39);
          ctx.lineTo(np.x + 4.5, np.y - 34);
          ctx.lineTo(np.x, np.y - 29);
          ctx.lineTo(np.x - 4.5, np.y - 34);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Signature Visual Payoff #2: Ch7 Co-Shared East Bank Gong half-celadon / half-vermilion Resonance Ring
    if (g.chapter === 7 && g.nodes.gong) {
      const gp = g.npos('gong');
      const bothAtGong = g.current === 'gong' && g.partnerNode === 'gong';
      const armedA = Boolean(g.flags.fb_gong_armed_acheng);
      const armedZ = Boolean(g.flags.fb_gong_armed_azao);
      if (bothAtGong || armedA || armedZ || Boolean(g.flags.fb_bell)) {
        const rot = g.reducedMotion ? 0 : g.fxTime * 1.15;
        const ringR = 42 * pulse7;
        drawArcStroke(
          ctx,
          gp.x,
          gp.y - 4,
          ringR,
          rot,
          rot + Math.PI,
          armedA ? 'rgba(111, 248, 226, 0.96)' : 'rgba(111, 216, 198, 0.48)',
          armedA ? 3.2 : 1.8,
        );
        drawArcStroke(
          ctx,
          gp.x,
          gp.y - 4,
          ringR,
          rot + Math.PI,
          rot + TAU,
          armedZ ? 'rgba(255, 136, 102, 0.96)' : 'rgba(242, 130, 104, 0.48)',
          armedZ ? 3.2 : 1.8,
        );
      }
    }

    // Dual-spirit resonance tether linking Acheng <-> Chen Azao
    if (partP) {
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = g.spirit ? 'rgba(224, 190, 128, 0.42)' : 'rgba(224, 190, 128, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(curP.x, curP.y - 6);
      const midX = (curP.x + partP.x) * 0.5;
      const midY = Math.min(curP.y, partP.y) - 52;
      ctx.quadraticCurveTo(midX, midY, partP.x, partP.y - 6);
      ctx.stroke();
      ctx.restore();
    }

    // Active spirit ring at g.current (vermilion dashed diamond when Chen Azao is active; celadon solid circle for Acheng)
    if (isAzaoActive) {
      const r7 = 34 * pulse7;
      drawGlow(ctx, curP.x, curP.y - 4, 48 * pulse7, 0.92, 0.42, 0.32, 0.24);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#f28268';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(curP.x, curP.y - 4 - r7);
      ctx.lineTo(curP.x + r7, curP.y - 4);
      ctx.lineTo(curP.x, curP.y - 4 + r7);
      ctx.lineTo(curP.x - r7, curP.y - 4);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else {
      drawGlow(ctx, curP.x, curP.y - 4, 44 * pulse7, 0.44, 0.88, 0.82, 0.22);
      drawArcStroke(ctx, curP.x, curP.y - 4, 30 * pulse7, 0, TAU, 'rgba(111, 216, 198, 0.92)', 2.2);
    }

    // Partner spirit waiting marker at g.partnerNode (clickable or Q to swap)
    if (partP) {
      const partnerIsAzao = !isAzaoActive;
      if (partnerIsAzao) {
        const rp = 25 * pulse7;
        drawGlow(ctx, partP.x, partP.y - 4, 36, 0.92, 0.42, 0.32, 0.18);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(232, 108, 82, 0.88)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(partP.x, partP.y - 4 - rp);
        ctx.lineTo(partP.x + rp, partP.y - 4);
        ctx.lineTo(partP.x, partP.y - 4 + rp);
        ctx.lineTo(partP.x - rp, partP.y - 4);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      } else {
        drawGlow(ctx, partP.x, partP.y - 4, 34, 0.44, 0.88, 0.82, 0.18);
        drawArcStroke(ctx, partP.x, partP.y - 4, 23 * pulse7, 0, TAU, 'rgba(111, 216, 198, 0.85)', 1.8);
      }
      const pTag = partnerIsAzao ? '◆ 陈阿灶 · Q切换' : '● 阿澄 · Q切换';
      ctx.font = `12px ${FONT_FAMILY}`;
      const pw = ctx.measureText(pTag).width + 18;
      const px = partP.x - pw * 0.5;
      const py = partP.y - 60;
      ctx.fillStyle = partnerIsAzao ? 'rgba(34, 14, 14, 0.88)' : 'rgba(8, 28, 34, 0.88)';
      ctx.fillRect(px, py, pw, 22);
      drawStrokeRect(
        ctx,
        px,
        py,
        pw,
        22,
        partnerIsAzao ? 'rgba(232, 108, 82, 0.78)' : 'rgba(111, 216, 198, 0.78)',
        1.0,
      );
      textAt(ctx, px + 9, py + 15, pTag, 12, partnerIsAzao ? '#ffbaaa' : '#a8f2e8');
    }

    // Pillar 4: Ch7 Chen Azao Paper-Craft Transposition (`纸扎移形`) arc & swirling paper-ash animation
    if (g.nodes.paperfig && g.nodes.sedanrem) {
      const pf = g.npos('paperfig');
      const sr = g.npos('sedanrem');
      if (g.ch7SwapAnim && !g.reducedMotion) {
        const su = clamp(g.ch7SwapAnim.t, 0, 1);
        const fade = Math.sin(su * Math.PI);
        ctx.save();
        ctx.strokeStyle = `rgba(242, 126, 96, ${(0.72 * fade).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 5]);
        const fromA = g.ch7SwapAnim.fromA;
        const toA = g.ch7SwapAnim.fromB;
        ctx.beginPath();
        ctx.moveTo(fromA.x, fromA.y);
        ctx.quadraticCurveTo(
          (fromA.x + toA.x) * 0.5,
          Math.min(fromA.y, toA.y) - 64,
          toA.x,
          toA.y,
        );
        ctx.stroke();
        for (let k = 0; k < 7; k++) {
          const ang = su * 9.0 + k * 0.9;
          const ex = pf.x + Math.cos(ang) * (16 + k * 3);
          const ey = pf.y - 12 + Math.sin(ang * 1.3) * 14;
          drawCircleFill(ctx, ex, ey, 2.4, `rgba(255, 206, 152, ${(0.82 * fade).toFixed(3)})`);
          const sx2 = sr.x - Math.cos(ang) * (15 + k * 2.5);
          const sy2 = sr.y - 10 - Math.sin(ang * 1.2) * 12;
          drawCircleFill(ctx, sx2, sy2, 2.1, `rgba(238, 118, 88, ${(0.78 * fade).toFixed(3)})`);
        }
        ctx.restore();
      } else if (g.spirit && g.canTransposeCh7Paper()) {
        const midX = (pf.x + sr.x) * 0.5;
        const midY = Math.min(pf.y, sr.y) - 68;
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = 'rgba(244, 146, 112, 0.78)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(pf.x, pf.y - 10);
        ctx.quadraticCurveTo(midX, midY - 18, sr.x, sr.y - 10);
        ctx.stroke();
        ctx.setLineDash([]);
        const sLabel = g.ch7PaperSwapped ? '◆ 按 R · 纸扎归位' : '◆ 按 R · 纸扎移形';
        ctx.font = `12.5px ${FONT_FAMILY}`;
        const sw = ctx.measureText(sLabel).width + 20;
        const sx = midX - sw * 0.5;
        const sy = midY - 12;
        ctx.fillStyle = 'rgba(42, 14, 14, 0.92)';
        ctx.fillRect(sx, sy, sw, 24);
        drawStrokeRect(ctx, sx, sy, sw, 24, 'rgba(246, 178, 122, 0.86)', 1.1);
        textAt(ctx, sx + 10, sy + 16, sLabel, 12.5, '#ffe6c4');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Ghost Trick Drag-to-Possess: Elastic celadon-gold soul silk filament & magnetic neighbor catch rings
  if (g.spirit && g.nodes[g.current]) {
    if (g.soulDragging && g.soulDragMoved) {
      const origin = g.npos(g.current);
      const snapped = g.soulDragSnapId !== '' && Boolean(g.nodes[g.soulDragSnapId]);
      const tip = snapped ? g.npos(g.soulDragSnapId) : g.soulDragWorldPos;
      const segLen = Math.hypot(tip.x - origin.x, tip.y - origin.y);
      const midX = (origin.x + tip.x) * 0.5;
      const sag = snapped ? -clamp(segLen * 0.14, 14, 48) : clamp(segLen * 0.08, 8, 28) * Math.sin(g.fxTime * 5.2);
      const midY = (origin.y + tip.y) * 0.5 + sag;

      ctx.save();
      // Subtle catch rings on all reachable neighbors so players see valid drop cores at a glance
      const neighbors = g.graph[g.current] ?? [];
      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        if (!g.nodes[nb] || nb === g.soulDragSnapId) continue;
        const np = g.npos(nb);
        const nr = g.reducedMotion ? 26 : 24 + 3 * Math.sin(g.fxTime * 4.5 + i);
        drawArcStroke(ctx, np.x, np.y, nr, 0, TAU, 'rgba(118, 246, 236, 0.52)', 1.5);
      }

      // Outer luminous silk aura
      const silkGrad = ctx.createLinearGradient(origin.x, origin.y, tip.x, tip.y);
      if (snapped) {
        silkGrad.addColorStop(0, 'rgba(116, 248, 238, 0.88)');
        silkGrad.addColorStop(0.55, 'rgba(255, 232, 158, 0.94)');
        silkGrad.addColorStop(1, 'rgba(255, 224, 134, 0.96)');
      } else {
        silkGrad.addColorStop(0, 'rgba(116, 248, 238, 0.84)');
        silkGrad.addColorStop(1, 'rgba(168, 252, 244, 0.62)');
      }
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
      ctx.strokeStyle = snapped ? 'rgba(255, 224, 132, 0.30)' : 'rgba(104, 244, 236, 0.24)';
      ctx.lineWidth = snapped ? 9.0 : 7.0;
      ctx.stroke();

      // Core braided spirit silk line
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
      ctx.strokeStyle = silkGrad;
      ctx.lineWidth = snapped ? 2.8 : 2.2;
      ctx.stroke();

      // Flowing soul-spark bead riding along the stretched filament
      if (!g.reducedMotion) {
        const u = posMod(g.fxTime * 1.9, 1.0);
        const inv = 1 - u;
        const bx = inv * inv * origin.x + 2 * inv * u * midX + u * u * tip.x;
        const by = inv * inv * origin.y + 2 * inv * u * midY + u * u * tip.y;
        drawGlow(ctx, bx, by, 12, snapped ? 1.0 : 0.48, snapped ? 0.88 : 0.96, snapped ? 0.54 : 0.92, 0.55);
        drawCircleFill(ctx, bx, by, 3.2, snapped ? '#fff5d4' : '#dcfffa');
      }

      // Glowing tip orb
      drawGlow(
        ctx,
        tip.x,
        tip.y,
        snapped ? 36 : 22,
        snapped ? 1.0 : 0.45,
        snapped ? 0.86 : 0.96,
        snapped ? 0.48 : 0.92,
        snapped ? 0.42 : 0.34,
      );
      drawCircleFill(ctx, tip.x, tip.y, snapped ? 5.6 : 4.4, snapped ? '#fff2c4' : '#c6fff8');
      ctx.restore();
    } else if (g.soulDragRecoilT >= 0.0 && g.soulDragRecoilT < 1.0 && !g.reducedMotion) {
      // Crisp elastic silk recoil back into current vessel when dropped off-target
      const rt = g.soulDragRecoilT;
      const ease = 1 - Math.pow(1 - rt, 3);
      const rx = lerp(g.soulDragRecoilFrom.x, g.soulDragRecoilTo.x, ease);
      const ry = lerp(g.soulDragRecoilFrom.y, g.soulDragRecoilTo.y, ease);
      const fade = 1 - rt;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(g.soulDragRecoilTo.x, g.soulDragRecoilTo.y);
      ctx.lineTo(rx, ry);
      ctx.strokeStyle = `rgba(132, 246, 238, ${(0.65 * fade).toFixed(3)})`;
      ctx.lineWidth = 2.0 * fade + 0.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      drawCircleFill(ctx, rx, ry, 3.4 * fade + 0.8, `rgba(218, 255, 250, ${(0.8 * fade).toFixed(3)})`);
      ctx.restore();
    }
  }

  const activePlaqueAimId = g.soulDragging && g.soulDragSnapId !== '' ? g.soulDragSnapId : g.hoverId;
  for (const id of Object.keys(g.nodes)) {
    const p = g.npos(id);

    // Progressive hint target guide highlight (Tier 2 / Tier 3)
    if (g.guideNodeId !== '' && id === g.guideNodeId) {
      const gp = g.reducedMotion ? 1.0 : 0.88 + 0.16 * Math.sin(g.fxTime * 4.0);
      drawGlow(ctx, p.x, p.y, 42.0 * gp, 1.0, 0.82, 0.44, 0.22);
      drawArcStroke(ctx, p.x, p.y, 32.0 * gp, 0, TAU, rgba(1.0, 0.85, 0.54, 0.92), 2.5);
      drawArcStroke(ctx, p.x, p.y, 40.0 * gp, 0, TAU, rgba(1.0, 0.85, 0.54, 0.42), 1.5);
    }

    // Crisp lock-on halo around snapped target while dragging soul filament (mouse & touch)
    if (g.soulDragging && g.soulDragSnapId === id) {
      const tp = g.reducedMotion ? 1.0 : 0.92 + 0.1 * Math.sin(g.fxTime * 7.5);
      const baseR = g.lastPointerType === 'touch' ? 46.0 : 34.0;
      drawGlow(ctx, p.x, p.y, (baseR + 12) * tp, 1.0, 0.84, 0.48, 0.26);
      drawArcStroke(ctx, p.x, p.y, baseR * tp, 0, TAU, rgba(1.0, 0.9, 0.62, 0.88), 2.2);
    }

    if (g.phase !== 'ending' && (id === g.current || id === activePlaqueAimId)) {
      const node = g.nodes[id];
      const isBlockedNode =
        (occPos !== '' && id === occPos) || (g.chapter === 8 && g.fog6 !== '' && id === g.fog6);
      const isAdjacentNode =
        g.spirit && id !== g.current && (g.graph[g.current] ?? []).includes(id);

      let tagSuffix = '';
      let microSub = '';
      let accentCol = g.spirit ? '#53f7eb' : '#d2b070';
      let suffixCol = '#9ee8e0';
      if (isBlockedNode && g.spirit) {
        tagSuffix = ' · 受阻';
        accentCol = '#d8665e';
        suffixCol = '#f29f97';
      } else if (isAdjacentNode) {
        tagSuffix = ` · 附身 · ${node.action}`;
        accentCol = id === g.soulDragSnapId ? '#ffe596' : '#68f8ec';
        suffixCol = id === g.soulDragSnapId ? '#fff1bf' : '#8ff5ec';
      } else if (id === g.current) {
        const ms = g.getVesselMicroState(id);
        if (g.spirit) {
          tagSuffix = ` · 按 E ${ms.verb}`;
          microSub = ms.stateLine;
          accentCol = g.isDualSpiritChapter() && g.activeSpirit === 'azao' ? '#f28268' : '#53f7eb';
          suffixCol = g.isDualSpiritChapter() && g.activeSpirit === 'azao' ? '#ffcabd' : '#b2faf2';
        } else {
          tagSuffix = ` · E ${ms.verb}`;
          accentCol = '#e2be76';
          suffixCol = '#f0d598';
        }
      }

      ctx.font = `16px ${FONT_FAMILY}`;
      const mainW = ctx.measureText(node.name).width;
      ctx.font = `13px ${FONT_FAMILY}`;
      const sufW = tagSuffix ? ctx.measureText(tagSuffix).width : 0;
      const lw = mainW + sufW + 24.0;
      const lx = p.x - lw * 0.5;
      const ly = p.y - (microSub ? 96 : 82);

      // Soft nocturnal ink backing plate + refined top/bottom hairlines
      ctx.save();
      ctx.fillStyle = rgba(0.03, 0.06, 0.12, 0.88);
      ctx.fillRect(lx, ly, lw, 28);
      drawLine(ctx, lx, ly, lx + lw, ly, rgba(0.84, 0.72, 0.46, 0.38), 1.0);
      drawLine(ctx, lx, ly + 28, lx + lw, ly + 28, accentCol, 1.15);
      textAt(ctx, lx + 12, ly + 20, node.name, 16, '#eef8f6');
      if (tagSuffix) {
        textAt(ctx, lx + 12 + mainW, ly + 19, tagSuffix, 13, suffixCol);
      }
      if (microSub) {
        ctx.font = `11.5px ${FONT_FAMILY}`;
        const subW = ctx.measureText(microSub).width;
        const sx = p.x - subW * 0.5;
        textAt(ctx, sx + 1, ly + 43, microSub, 11.5, 'rgba(3, 8, 14, 0.92)');
        textAt(ctx, sx, ly + 42, microSub, 11.5, '#d6ece8');
      }
      ctx.restore();
    }
  }

  // Pillar 1A: Spirit-Realm Frozen Human Heart Seals (`心印`), Tab Unmasking Ripple & Xuan-Paper Heart Whisper Plaque
  if (g.spirit && ['tutorial', 'explore', 'playing'].includes(g.phase)) {
    const heartBeat = g.reducedMotion ? 1.0 : 0.84 + 0.16 * Math.sin(g.fxTime * 3.1);
    ctx.save();
    const visibleNpcEntries: Array<{
      cid: string;
      x: number;
      y: number;
      info: NonNullable<ReturnType<typeof g.getNpcSpiritHeartThought>>;
    }> = [];

    for (const [cid, np] of Object.entries(g.npcPos)) {
      if (np.x < g.camX - 80 || np.x > g.camX + VIEW_W + 80) continue;
      const info = g.getNpcSpiritHeartThought(cid);
      if (info) {
        visibleNpcEntries.push({ cid, x: np.x, y: np.y, info });
      }
      const tone = info?.tone ?? 'conflicted';
      const isHovered = g.hoveredHeartCid === cid || g.activeHeartWhisper?.cid === cid;
      const hx = np.x;
      const hy = np.y - 78;
      const r = (isHovered ? 6.4 : 4.6) * heartBeat;
      const glowR = isHovered ? 0.96 : tone === 'hypocrisy' ? 0.92 : tone === 'sincere' ? 0.56 : 0.52;
      const glowG = isHovered ? 0.86 : tone === 'hypocrisy' ? 0.54 : tone === 'sincere' ? 0.96 : 0.84;
      const glowB = isHovered ? 0.52 : tone === 'hypocrisy' ? 0.38 : tone === 'sincere' ? 0.88 : 0.88;
      drawGlow(ctx, hx, hy, isHovered ? 19 : 12, glowR, glowG, glowB, isHovered ? 0.44 : 0.25);

      ctx.beginPath();
      ctx.moveTo(hx, hy - r);
      ctx.lineTo(hx + r, hy);
      ctx.lineTo(hx, hy + r);
      ctx.lineTo(hx - r, hy);
      ctx.closePath();
      ctx.fillStyle = isHovered
        ? '#ffe7a4'
        : tone === 'hypocrisy'
          ? 'rgba(238, 152, 108, 0.86)'
          : tone === 'sincere'
            ? 'rgba(152, 248, 232, 0.9)'
            : 'rgba(168, 216, 226, 0.8)';
      ctx.fill();

      // Non-hue-only structural glyph inside the Heart Seal: split rift for two-faced hypocrisy vs pure core gem for sincerity
      if (tone === 'hypocrisy') {
        drawLine(
          ctx,
          hx - r * 0.72,
          hy + r * 0.52,
          hx + r * 0.72,
          hy - r * 0.52,
          'rgba(24, 10, 12, 0.88)',
          1.2,
        );
      } else if (tone === 'sincere') {
        const ir = r * 0.42;
        ctx.beginPath();
        ctx.moveTo(hx, hy - ir);
        ctx.lineTo(hx + ir, hy);
        ctx.lineTo(hx, hy + ir);
        ctx.lineTo(hx - ir, hy);
        ctx.closePath();
        ctx.fillStyle = '#fff3c4';
        ctx.fill();
      }
    }

    // Tab-entry Crowd Unmasking Ripple: briefly exposes spoken pleasantries vs inner thoughts across nearby frozen villagers
    if (g.realmT >= 0 && g.realmT < 3.0 && visibleNpcEntries.length > 0) {
      const rippleIn = g.reducedMotion ? 1.0 : clamp(g.realmT / 0.18, 0, 1);
      const rippleOut = clamp((3.0 - g.realmT) / 0.55, 0, 1);
      const rippleAlpha = rippleIn * rippleOut * 0.9;
      if (rippleAlpha > 0.03) {
        const activeCid = g.activeHeartWhisper?.cid ?? '';
        const activeX = activeCid && g.npcPos[activeCid] ? g.npcPos[activeCid].x : -9999;
        const ranked = visibleNpcEntries
          .filter((e) => e.cid !== activeCid && e.cid !== g.hoveredHeartCid)
          .sort((a, b) => {
            const pa = a.info.tone === 'hypocrisy' ? 0 : a.info.tone === 'sincere' ? 1 : 2;
            const pb = b.info.tone === 'hypocrisy' ? 0 : b.info.tone === 'sincere' ? 1 : 2;
            if (pa !== pb) return pa - pb;
            return a.x - b.x;
          });

        const placedXs: number[] = activeX > -9000 ? [activeX] : [];
        let shown = 0;
        ctx.save();
        ctx.globalAlpha = rippleAlpha;
        for (const item of ranked) {
          if (shown >= 3) break;
          if (item.x < g.camX + 60 || item.x > g.camX + VIEW_W - 60) continue;
          if (placedXs.some((px) => Math.abs(px - item.x) < 214)) continue;
          placedXs.push(item.x);
          shown++;

          const sw = 202;
          const sh = 38;
          const sx = clamp(item.x - sw * 0.5, g.camX + 14, g.camX + VIEW_W - sw - 14);
          const sy = Math.max(76, item.y - 92 - sh);
          const surfClip =
            item.info.surfaceLine.length > 12
              ? `${item.info.surfaceLine.slice(0, 11)}…`
              : item.info.surfaceLine;
          const truthClip =
            item.info.thought.length > 12 ? `${item.info.thought.slice(0, 11)}…` : item.info.thought;

          ctx.fillStyle = 'rgba(7, 16, 25, 0.88)';
          ctx.fillRect(sx, sy, sw, sh);
          const borderCol =
            item.info.tone === 'hypocrisy'
              ? 'rgba(232, 146, 104, 0.52)'
              : item.info.tone === 'sincere'
                ? 'rgba(138, 240, 224, 0.52)'
                : 'rgba(156, 198, 212, 0.42)';
          drawStrokeRect(ctx, sx, sy, sw, sh, borderCol, 1.0);

          const topLine = `嘴上：${surfClip}`;
          textAt(ctx, sx + 8, sy + 15, topLine, 10.5, 'rgba(166, 176, 184, 0.84)');
          if (item.info.tone === 'hypocrisy') {
            ctx.font = '10.5px "Noto Serif SC", serif';
            const prefixW = ctx.measureText('嘴上：').width;
            const fullW = Math.min(sw - 16, ctx.measureText(topLine).width);
            drawLine(
              ctx,
              sx + 8 + prefixW,
              sy + 11.5,
              sx + 8 + fullW,
              sy + 11.5,
              'rgba(232, 112, 90, 0.82)',
              1.15,
            );
          }
          const botCol =
            item.info.tone === 'hypocrisy'
              ? '#ffd6b0'
              : item.info.tone === 'sincere'
                ? '#c4f7ea'
                : '#dde8ee';
          textAt(ctx, sx + 8, sy + 31, `心底：${truthClip}`, 11.2, botCol);
        }
        ctx.restore();
      }
    }

    if (g.activeHeartWhisper && g.npcPos[g.activeHeartWhisper.cid]) {
      const hw = g.activeHeartWhisper;
      const np = g.npcPos[hw.cid];
      const reveal = g.reducedMotion ? 1.0 : clamp(hw.t, 0, 1);
      const fadeOut = clamp(hw.holdLeft / 0.35, 0, 1);
      const alpha = reveal * fadeOut;
      if (alpha > 0.02) {
        const boxW = 342;
        const surfShort =
          hw.surfaceLine.length > 20 ? `${hw.surfaceLine.slice(0, 19)}…` : hw.surfaceLine;
        const thoughtLines = wrapLine(`心底：「${hw.thought}」`, 24).slice(0, 4);
        const boxH = 68 + thoughtLines.length * 18;
        const bx = clamp(np.x - boxW * 0.5, g.camX + 18, g.camX + VIEW_W - boxW - 18);
        const by = Math.max(74, np.y - 94 - boxH);

        const isHypocrisy = hw.tone === 'hypocrisy';
        const isSincere = hw.tone === 'sincere';
        const strokeCol = isHypocrisy
          ? 'rgba(234, 148, 106, 0.68)'
          : isSincere
            ? 'rgba(132, 242, 226, 0.68)'
            : 'rgba(154, 212, 224, 0.6)';
        const topRuleCol = isHypocrisy
          ? 'rgba(236, 132, 96, 0.86)'
          : 'rgba(232, 198, 130, 0.82)';
        const headerCol = isHypocrisy ? '#f6be9a' : isSincere ? '#9ef2e8' : '#c6e2ea';
        const toneLabel = isHypocrisy ? '口是心非' : isSincere ? '赤诚如一' : '暗藏隐衷';

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(7, 18, 28, 0.95)';
        ctx.fillRect(bx, by, boxW, boxH);
        drawStrokeRect(ctx, bx, by, boxW, boxH, strokeCol, 1.0);
        drawLine(ctx, bx, by, bx + boxW, by, topRuleCol, 1.2);

        // Downward pointer tick toward the frozen human's heart seal
        const tipX = clamp(np.x, bx + 18, bx + boxW - 18);
        ctx.beginPath();
        ctx.moveTo(tipX - 6, by + boxH);
        ctx.lineTo(tipX, by + boxH + 6);
        ctx.lineTo(tipX + 6, by + boxH);
        ctx.closePath();
        ctx.fillStyle = 'rgba(7, 18, 28, 0.95)';
        ctx.fill();

        textAt(ctx, bx + 12, by + 18, `${hw.name} · 灵域听心 · ${toneLabel}`, 12, headerCol);

        const surfLabel = `嘴上：「${surfShort}」`;
        textAt(ctx, bx + 12, by + 36, surfLabel, 11.5, 'rgba(176, 186, 194, 0.84)');
        if (isHypocrisy) {
          ctx.font = '11.5px "Noto Serif SC", serif';
          const prefixW = ctx.measureText('嘴上：').width;
          const surfW = Math.min(boxW - 24, ctx.measureText(surfLabel).width);
          drawLine(
            ctx,
            bx + 12 + prefixW,
            by + 32,
            bx + 12 + surfW,
            by + 32,
            'rgba(232, 112, 90, 0.82)',
            1.25,
          );
        }

        drawLine(ctx, bx + 12, by + 44, bx + boxW - 12, by + 44, 'rgba(148, 210, 206, 0.16)', 1.0);

        for (let li = 0; li < thoughtLines.length; li++) {
          textAt(ctx, bx + 12, by + 60 + li * 18, thoughtLines[li], 12.8, '#f6f1e4');
        }
        textAt(
          ctx,
          bx + 12,
          by + boxH - 8,
          hw.focusHint,
          11,
          'rgba(236, 204, 138, 0.92)',
        );
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Chapter warm light glows (breathe softly in Living Realm, hush cleanly in Spirit Realm)
  if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase)) {
    const smWarm = clamp(g.spiritMix, 0, 1);
    const dawnWarm = isDawnScene(g) ? 0.45 : 1.0;
    const warmAmt = lerp(1.14, 0.32, smWarm) * dawnWarm;
    const tFlame = g.livingClock;

    const drawPerlinBloom = (
      seed: number,
      kind: FlameFlickerKind,
      x: number,
      y: number,
      r: number,
      cr: number,
      cg: number,
      cb: number,
      al: number,
      ambient = false,
      excite = 0,
      fragility = 0,
    ): void => {
      const bBloom = g.sampleBreeze(x, y, seed);
      const pf = sampleFlamePerlinFlicker(
        seed + g.chapter * 1.73,
        tFlame,
        kind,
        bBloom.x,
        clamp(excite + bBloom.gust * 0.25, 0, 1.35),
        g.reducedMotion,
        fragility,
      );
      const jx = pf.jitterX * (1 - smWarm * 0.75);
      const jy = pf.jitterY * (1 - smWarm * 0.75);
      const radiusFactor = 1.0 + (pf.intensity - 1.0) * 0.75;
      const breatheR = r * radiusFactor;
      const breatheAl = al * pf.intensity * warmAmt;
      // Subtle Chaoshan beeswax-gold <-> cinnabar-ochre color temperature modulation
      const shift = (pf.warmthShift - 0.5) * 2 * (1 - smWarm * 0.75);
      const mr = clamp(cr + shift * 0.04, 0.75, 1.0);
      const mg = clamp(cg + shift * 0.11, 0.42, 0.94);
      const mb = clamp(cb + shift * 0.13, 0.16, 0.76);

      if (ambient && !g.spirit && g.fxQuality !== 'low') {
        drawGlow(ctx, x + jx * 1.45, y + 6 + jy * 1.35, breatheR * 2.1, mr, mg, mb, breatheAl * 0.35);
      }
      drawGlow(ctx, x + jx, y + jy, breatheR, mr, mg, mb, breatheAl);
    };

    const actionExcite = (id: string): number =>
      g.objAnimId === id && g.objAnimT >= 0 ? Math.sin(clamp(g.objAnimT, 0, 1) * Math.PI) : 0;

    const stGlow = g.visualStage();
    if (stGlow === 2) {
      const lp2 = g.npos('lampstand');
      const exL2 = actionExcite('lampstand');
      drawPerlinBloom(
        1.3,
        'lantern',
        lp2.x,
        lp2.y - 6,
        54.0 * (1.0 + 0.6 * exL2),
        1.0,
        0.78,
        0.45,
        0.16 * (1.0 + 0.35 * exL2),
        true,
        exL2,
      );
      const cp = g.npos('censer');
      drawPerlinBloom(2.4, 'ember', cp.x, cp.y - 10, 17.5, 1.0, 0.62, 0.25, 0.31, false, actionExcite('censer'));
    } else if (stGlow === 3) {
      const hc = g.npos('hallcenser');
      const oc = g.npos('oldcenser');
      drawPerlinBloom(1.4, 'ember', hc.x, hc.y - 36, 20.5, 1.0, 0.62, 0.25, 0.31, true, actionExcite('hallcenser'));
      drawPerlinBloom(2.8, 'ember', oc.x, oc.y - 36, 14.5, 1.0, 0.55, 0.25, 0.25, false, actionExcite('oldcenser'));
      // Warm ancestral hall lanterns breathing with Perlin candlelight in Living Realm
      drawPerlinBloom(3.9, 'lantern', 128, 175, 58.0, 1.0, 0.74, 0.4, 0.14, true);
      drawPerlinBloom(5.2, 'lantern', 652, 195, 62.0, 1.0, 0.74, 0.4, 0.15, true);
    } else if (stGlow === 4) {
      if (g.nodes.shrine) {
        const sh = g.npos('shrine');
        drawPerlinBloom(1.5, 'ember', sh.x + 8, sh.y + 16, 17.5, 1.0, 0.62, 0.25, 0.31, false, actionExcite('shrine'));
      }
      if (g.nodes.lampstand) {
        const lg4 = g.npos('lampstand');
        const exL4 = actionExcite('lampstand');
        drawPerlinBloom(
          2.8,
          'lantern',
          lg4.x,
          lg4.y - 6,
          48.0 * (1.0 + 0.6 * exL4),
          1.0,
          0.78,
          0.45,
          0.16 * (1.0 + 0.32 * exL4),
          true,
          exL4,
        );
      }
      if (g.nodes.riverlamp) {
        const rl = g.npos('riverlamp');
        const exRl = actionExcite('riverlamp');
        drawPerlinBloom(
          4.1,
          'lantern',
          rl.x,
          rl.y + 6,
          42.0 * (1.0 + 0.55 * exRl),
          1.0,
          0.78,
          0.45,
          0.17 * (1.0 + 0.35 * exRl),
          true,
          exRl,
        );
      }
      // Signature Visual Payoff #3: Ch7 Twist 3A (West-Bank kneeling villagers worshipping '大老爷显灵')
      // & Twist 3B (East-Bank 5-year-old little girl Lianshen scrambling uphill toward warm lantern doorway)
      if (g.chapter === 7) {
        if (g.flags.fb_bell) {
          const kneelXs = [565, 622, 682];
          ctx.save();
          for (let k = 0; k < kneelXs.length; k++) {
            const kx = kneelXs[k];
            const ky = 362 + (k % 2) * 4;
            const bow = g.reducedMotion ? 0 : Math.sin(g.fxTime * 2.2 + k) * 2.2;
            drawGlow(ctx, kx, ky - 22, 26, 0.96, 0.82, 0.5, 0.12);
            ctx.fillStyle = 'rgba(24, 30, 40, 0.82)';
            ctx.beginPath();
            ctx.ellipse(kx, ky - 14 + bow * 0.4, 11, 15, 0.22, 0, TAU);
            ctx.fill();
            drawCircleFill(ctx, kx + 5, ky - 31 + bow, 6.2, 'rgba(30, 36, 48, 0.86)');
          }
          ctx.restore();
        }
        if (g.flags.fb_gong) {
          const doorX = 2236;
          const doorY = 266;
          drawPerlinBloom(5.6, 'lantern', doorX, doorY, 44.0, 1.0, 0.78, 0.42, 0.34, true);
          ctx.save();
          ctx.fillStyle = 'rgba(255, 214, 136, 0.78)';
          ctx.fillRect(doorX - 5, doorY - 18, 10, 26);
          const climbP = g.reducedMotion ? 0.7 : 0.45 + 0.35 * Math.sin(g.fxTime * 1.6);
          const gx = lerp(2168, 2224, climbP);
          const gy = lerp(318, 274, climbP);
          drawGlow(ctx, gx, gy - 12, 22, 1.0, 0.76, 0.46, 0.22);
          ctx.fillStyle = 'rgba(36, 24, 26, 0.9)';
          ctx.beginPath();
          ctx.ellipse(gx, gy - 9, 5.5, 9.5, -0.18, 0, TAU);
          ctx.fill();
          drawCircleFill(ctx, gx + 1.5, gy - 21, 4.4, 'rgba(36, 24, 26, 0.92)');
          ctx.restore();
        }
      }
    } else if (stGlow === 5) {
      const lampFrac5 =
        g.chapter === 5 ? clamp(g.remaining / CH5_SEG_DUR[g.seg5 - 1], 0, 1) : 0.92;
      const oilFragility = g.chapter === 5 ? clamp((0.65 - lampFrac5) / 0.43, 0, 1) : 0.1;
      if (lampFrac5 > 0.22 && g.nodes.everlamp) {
        const el = g.npos('everlamp');
        drawPerlinBloom(
          1.3,
          'everlamp',
          el.x,
          el.y - 16,
          lerp(11.0, 33.0, lampFrac5),
          1.0,
          0.72,
          0.38,
          0.34 * lampFrac5,
          true,
          actionExcite('everlamp'),
          oilFragility,
        );
      }
      if (g.nodes.candle) {
        const cd = g.npos('candle');
        const exCd5 = actionExcite('candle');
        drawPerlinBloom(2.4, 'candle', cd.x - 23, cd.y - 35, 17.5, 1.0, 0.66, 0.26, 0.36, true, exCd5);
        drawPerlinBloom(3.7, 'candle', cd.x + 18, cd.y - 35, 16.5, 1.0, 0.66, 0.26, 0.33, false, exCd5);
      }
      if ((g.chapter === 6 || g.seg5 === 3) && g.nodes.porridge) {
        const pr = g.npos('porridge');
        drawPerlinBloom(4.9, 'ember', pr.x - 36, pr.y + 8, 36.0, 1.0, 0.66, 0.34, 0.19, true, actionExcite('porridge'));
      }
      if (g.chapter === 5 && g.yield5Left > 0) {
        drawCircleFill(ctx, CH5_YIELD_POS.x, CH5_YIELD_POS.y, 7.0, rgba(0.45, 0.08, 0.1, 1));
        drawArcStroke(
          ctx,
          CH5_YIELD_POS.x,
          CH5_YIELD_POS.y,
          16.0,
          0,
          TAU,
          rgba(0.75, 0.16, 0.14, 0.5),
          2.0,
        );
      }
      // Signature Visual Payoff #1: Ch5 Seg 3 Chen Azao Father-Daughter Silent Gaze at white-haired Lianshen
      if (g.chapter === 5 && g.seg5 === 3 && g.flags.cake_done && g.spirit) {
        const lsPos = g.npcPos.lianshen ?? { x: 1715, y: 482 };
        const azX = lsPos.x + 92;
        const azY = lsPos.y - 2;
        const breatheAz = g.reducedMotion ? 0.85 : 0.72 + 0.18 * Math.sin(g.fxTime * 1.9);
        drawGlow(ctx, azX, azY - 48, 52, 0.94, 0.44, 0.32, 0.22 * breatheAz);
        ctx.save();
        ctx.fillStyle = `rgba(232, 104, 78, ${(0.34 * breatheAz).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(azX, azY - 40, 14, 34, -0.06, 0, TAU);
        ctx.fill();
        drawCircleFill(ctx, azX - 2, azY - 82, 9.5, `rgba(242, 134, 104, ${(0.42 * breatheAz).toFixed(3)})`);
        for (let m = 0; m < 5; m++) {
          const u = posMod(g.fxTime * 0.28 + m * 0.2, 1.0);
          const mx = lerp(azX - 10, lsPos.x + 14, u);
          const my = lerp(azY - 62, lsPos.y - 56, u) - Math.sin(u * Math.PI) * 18;
          drawCircleFill(ctx, mx, my, 2.2, `rgba(255, 186, 132, ${((1 - u) * 0.52).toFixed(3)})`);
        }
        ctx.restore();
      }
    } else if (stGlow === 6) {
      if (g.nodes.everlamp) {
        const el = g.npos('everlamp');
        drawPerlinBloom(1.3, 'everlamp', el.x, el.y - 16, 32.5, 1.0, 0.72, 0.38, 0.33, true, actionExcite('everlamp'));
      }
      if (g.nodes.lampstand) {
        const ls6 = g.npos('lampstand');
        drawPerlinBloom(2.7, 'lantern', ls6.x, ls6.y - 8, 46.0, 1.0, 0.78, 0.45, 0.15, true, actionExcite('lampstand'));
      }
      if (g.seg6 === 2 && g.nodes.censer) {
        const cn = g.npos('censer');
        drawPerlinBloom(4.1, 'ember', cn.x, cn.y - 26, 15.5, 1.0, 0.62, 0.25, 0.33, false, actionExcite('censer'));
      }
      // Signature Visual Payoff #4: Ch8 Seg 5 West Alley 6 Receding Chaoshan Red Lanterns Awakening
      if (g.chapter === 8 && g.ch8AlleyLanternsT > 0.01) {
        const prog = clamp(g.ch8AlleyLanternsT, 0, 1);
        const alleyXs = [2668, 2746, 2828, 2912, 2996, 3082];
        const alleyYs = [266, 254, 243, 233, 224, 216];
        ctx.save();
        for (let i = 0; i < alleyXs.length; i++) {
          const localT = clamp((prog - i * 0.13) / 0.28, 0, 1);
          if (localT <= 0.01) continue;
          const lx = alleyXs[i];
          const ly = alleyYs[i];
          const sc = lerp(1.0, 0.72, i / 5);
          const sway = g.reducedMotion ? 0 : Math.sin(g.fxTime * 1.8 + i * 0.9) * 2.2 * sc;
          drawPerlinBloom(6.1 + i * 0.7, 'lantern', lx + sway, ly, 38.0 * sc * localT, 1.0, 0.48, 0.26, 0.32 * localT, true);
          // Hanging cord + Chaoshan red lantern body + gold cap/tassel
          ctx.strokeStyle = `rgba(52, 34, 26, ${(0.75 * localT).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 22 * sc);
          ctx.lineTo(lx + sway, ly - 10 * sc);
          ctx.stroke();
          ctx.fillStyle = `rgba(226, 58, 42, ${(0.92 * localT).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(lx + sway, ly, 10.5 * sc, 13.5 * sc, 0, 0, TAU);
          ctx.fill();
          drawCircleFill(ctx, lx + sway, ly, 5.2 * sc, `rgba(255, 224, 152, ${(0.78 * localT).toFixed(3)})`);
          // Warm crimson-gold reflection on wet West Alley cobblestones below
          const groundY = 486 - i * 5;
          drawGlow(ctx, lx + sway * 0.5, groundY, 28 * sc, 0.96, 0.42, 0.24, 0.16 * localT);
        }
        ctx.restore();
      }
    } else {
      const lan = g.npos('lantern');
      const exLan = actionExcite('lantern');
      drawPerlinBloom(
        1.2,
        'lantern',
        lan.x,
        lan.y - 6,
        52.0 * (1.0 + 0.6 * exLan),
        1.0,
        0.78,
        0.45,
        0.16 * (1.0 + 0.8 * exLan),
        true,
        exLan,
      );
      drawPerlinBloom(2.9, 'lantern', 152, 205, 42.0, 1.0, 0.74, 0.4, 0.13, true);
      const cp2 = g.npos('candle');
      const exCd1 = actionExcite('candle');
      const fl = 1.0 + 0.9 * exCd1;
      drawPerlinBloom(3.8, 'candle', cp2.x - 23, cp2.y - 35, 19.5 * fl, 1.0, 0.68, 0.26, 0.39, true, exCd1);
      drawPerlinBloom(5.1, 'candle', cp2.x + 18, cp2.y - 35, 18.5 * fl, 1.0, 0.68, 0.26, 0.36, false, exCd1);
      if (g.objAnimId === 'loudspeaker' && g.objAnimT >= 0) {
        const ls = g.npos('loudspeaker');
        for (let k = 0; k < 2; k++) {
          const rr = 14.0 + (g.objAnimT + k * 0.3) * 40.0;
          drawArcStroke(
            ctx,
            ls.x - 32,
            ls.y - 6,
            rr,
            Math.PI * 0.55,
            Math.PI * 1.45,
            rgba(0.8, 0.9, 1.0, 0.4 * (1.0 - g.objAnimT)),
            2.0,
          );
        }
      }
    }
  }

  // Unified typed Living-Realm object action micro-choreography (sound / fire / water / paper / rope / wind)
  drawObjectActionFx(ctx, g);
  // Multi-stage compound Trick actuation choreography (sparks, dust plumes, gunpowder smoke, wall light shockwaves)
  drawStageCompoundFx(ctx, g);

  // World-space causal resonance arcs & above-head NPC perception seals
  drawCausalFeedback(ctx, g);

  // Rube Goldberg physical domino carriers, dropped rigid-body props (iron scissors, rope wraps), & Xuan-paper step tags
  drawDominoContraptions(ctx, g, g.dominoState);

  const midAirSpec = getMidAirVesselForChapter(g.chapter);
  if (!g.spirit && midAirSpec && g.midAirState.active && g.nodes[midAirSpec.id]) {
    drawMidAirLivingCatchCue(
      ctx,
      g.npos(midAirSpec.id),
      g.midAirState.lastVel,
      g.current === midAirSpec.id,
      g.midAirState.boosted,
      g.fxTime,
      g.reducedMotion,
    );
  }

  // Iconic Ghost Trick calligraphic "TRICK! / 操纵！" stamps popping cleanly above actuated vessels
  drawTrickCalloutStamps(ctx, g);

  drawSparks(ctx, g);

  if (g.spirit) {
    ctx.fillStyle = rgba(0.25, 0.5, 0.85, 0.08);
    ctx.fillRect(g.camX, 0, VIEW_W, VIEW_H);
  }

  // Fading Xuan-ink soul afterimages trailing along vessel possession arcs
  if (!g.reducedMotion && g.spiritAfterimages.length > 0) {
    ctx.save();
    for (let i = 0; i < g.spiritAfterimages.length; i++) {
      const ghost = g.spiritAfterimages[i];
      if (ghost.age < 0) continue;
      const u = clamp(ghost.age / ghost.maxAge, 0, 1);
      const env = Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5) * Math.pow(1 - u, 1.45);
      if (env <= 0.015) continue;
      const rad = (13.0 + u * 10.0) * ghost.scale;
      const grad = ctx.createRadialGradient(ghost.x, ghost.y, 1, ghost.x, ghost.y, rad);
      if (ghost.isAzao) {
        grad.addColorStop(0, `rgba(255, 224, 182, ${(0.44 * env).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(222, 118, 86, ${(0.28 * env).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(64, 22, 18, 0)');
      } else {
        grad.addColorStop(0, `rgba(214, 255, 249, ${(0.48 * env).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(74, 206, 202, ${(0.28 * env).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(12, 46, 56, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(ghost.x, ghost.y, rad * 0.85, rad * 1.18, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Calligraphic ink-brushstroke possession tether & hover anticipation thread
  drawPossessionInkTether(ctx, g);

  // Drifting incense-ember & celadon spirit sparks emitted on realm switches and possession lock-in
  if (!g.reducedMotion && g.possessEmbers.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < g.possessEmbers.length; i++) {
      const e = g.possessEmbers[i];
      const u = clamp(e.age / e.maxAge, 0, 1);
      const env = (1 - u) * (1 - u * 0.35);
      if (env <= 0.02) continue;
      const isIncense = e.hue === 'incense';
      // Subtle tapered motion tail
      ctx.strokeStyle = isIncense
        ? `rgba(246, 176, 92, ${(0.42 * env).toFixed(3)})`
        : `rgba(116, 240, 232, ${(0.44 * env).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, e.size * 0.55 * env);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - e.vx * 0.045, e.y - e.vy * 0.045);
      ctx.stroke();

      // Luminous ember core
      ctx.fillStyle = isIncense
        ? `rgba(255, 230, 168, ${(0.88 * env).toFixed(3)})`
        : `rgba(218, 255, 250, ${(0.88 * env).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(0.8, e.size * 0.65 * (0.45 + 0.55 * env)), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Item 4 & Item 7: Material-coded expanding Xuan-ink causal ripple rings on vessel lock-in & prop actuations
  if (!g.reducedMotion && g.possessionInkRings.length > 0) {
    ctx.save();
    for (let i = 0; i < g.possessionInkRings.length; i++) {
      const ring = g.possessionInkRings[i];
      const u = clamp(ring.age / ring.maxAge, 0, 1);
      const easeOut = 1 - Math.pow(1 - u, 2.4);
      const fade = (1 - u) * (1 - u * 0.25) * ring.strength;
      if (fade <= 0.015) continue;
      const pal = getPropMaterialRingPalette(ring.propId, ring.spirit);
      const rMain = 12 + easeOut * (ring.spirit ? 52 : 66) * (0.85 + ring.strength * 0.22);
      const rInner = 8 + easeOut * (ring.spirit ? 34 : 44);
      ctx.strokeStyle = `rgba(${pal.outer[0]}, ${pal.outer[1]}, ${pal.outer[2]}, ${(0.36 * fade).toFixed(3)})`;
      ctx.lineWidth = lerp(2.5, 0.75, easeOut);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y - 6, rMain, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${pal.inner[0]}, ${pal.inner[1]}, ${pal.inner[2]}, ${(0.30 * fade).toFixed(3)})`;
      ctx.lineWidth = lerp(1.6, 0.5, easeOut);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y - 6, rInner, 0, TAU);
      ctx.stroke();

      // Bronze percussion & water vessels get a delicate third harmonic resonance echo ring
      if (g.fxQuality !== 'low' && (pal.kind === 'bronze' || pal.kind === 'water')) {
        const rHarm = 6 + easeOut * (ring.spirit ? 22 : 28);
        ctx.strokeStyle = `rgba(${pal.outer[0]}, ${pal.outer[1]}, ${pal.outer[2]}, ${(0.22 * fade).toFixed(3)})`;
        ctx.lineWidth = lerp(1.1, 0.4, easeOut);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y - 6, rHarm, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Double-ring ink-wash arrival ripple on target object
  if (g.rippleT >= 0) {
    const rt = clamp(g.rippleT, 0, 1);
    const env = (1.0 - rt) * (1.0 - rt * 0.35);
    const rOuter = 14.0 + 44.0 * rt;
    const rInner = 10.0 + 30.0 * rt;
    // Outer soft wet-ink halo ring
    drawArcStroke(
      ctx,
      g.ripplePos.x,
      g.ripplePos.y - 8,
      rOuter,
      0,
      TAU,
      rgba(0.08, 0.28, 0.34, 0.42 * env),
      5.5 * (1.0 - rt * 0.45),
    );
    // Inner broken calligraphic celadon brushstroke ring
    const spin = g.reducedMotion ? 0 : rt * 0.65;
    drawArcStroke(
      ctx,
      g.ripplePos.x,
      g.ripplePos.y - 8,
      rInner,
      spin + 0.15,
      spin + Math.PI * 1.18,
      rgba(0.54, 0.98, 0.94, 0.78 * env),
      2.6 * (1.0 - rt * 0.35),
    );
    drawArcStroke(
      ctx,
      g.ripplePos.x,
      g.ripplePos.y - 8,
      rInner + 2.5,
      spin + Math.PI * 1.28,
      spin + TAU - 0.12,
      rgba(0.32, 0.84, 0.84, 0.54 * env),
      1.7 * (1.0 - rt * 0.35),
    );
  }

  if (g.spirit && g.chapter === 3 && g.fakeT >= 0) {
    const fa2 = 1.0 - g.fakeT;
    drawLine(
      ctx,
      g.fakeFrom.x,
      g.fakeFrom.y,
      g.fakeTo.x,
      g.fakeTo.y,
      rgba(0.45, 1.0, 0.95, 0.38 * fa2),
      3.0,
    );
    drawArcStroke(
      ctx,
      g.fakeTo.x,
      g.fakeTo.y,
      10.0 + 26.0 * g.fakeT,
      0,
      TAU,
      rgba(0.35, 0.45, 0.5, 0.55 * fa2),
      2.5,
    );
  }

  if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase) && g.chapter === 1) {
    drawGlow(
      ctx,
      263 + Math.sin(g.fxTime * 0.8) * 4.0,
      488,
      20.0,
      1.0,
      0.72,
      0.38,
      0.1 + 0.03 * Math.sin(g.fxTime * 1.6),
    );

    // Subtle wordless warm breathing halo on 大香炉 during Ch1 pre-incense onboarding
    if ((g.phase === 'tutorial' || g.phase === 'explore') && g.nodes.incense) {
      const inc = g.npos('incense');
      const breath = g.reducedMotion ? 0.65 : 0.48 + 0.52 * Math.sin(g.fxTime * 2.1);
      const ringPhase = g.reducedMotion ? 0.35 : posMod(g.fxTime * 0.42, 1.0);
      const ringR = lerp(34, 72, ringPhase);
      const ringA = Math.sin(ringPhase * Math.PI) * (g.spirit ? 0.24 : 0.34);
      drawGlow(
        ctx,
        inc.x,
        inc.y - 26,
        56 + breath * 14,
        g.spirit ? 0.48 : 1.0,
        g.spirit ? 0.94 : 0.78,
        g.spirit ? 0.88 : 0.42,
        (g.spirit ? 0.14 : 0.19) * (0.75 + 0.25 * breath),
      );
      if (!g.reducedMotion && ringA > 0.015) {
        ctx.save();
        ctx.strokeStyle = g.spirit
          ? rgba(0.54, 0.95, 0.90, ringA)
          : rgba(0.95, 0.78, 0.46, ringA);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(inc.x, inc.y - 8, ringR, ringR * 0.34, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Chapter climax / river / dawn atmospheric set-pieces (wet lantern floor reflections now render strictly beneath sprites)
  if (['tutorial', 'explore', 'playing', 'failure', 'ending'].includes(g.phase)) {
    drawChapterClimaxAndAtmosphereFx(ctx, g);
  }

  // Rain, umbrella/roof splashes & wet-surface elliptical ripples coupled to the Global Breeze Field
  if (!isDawnScene(g)) {
    const sm = clamp(g.spiritMix, 0, 1);
    const livingAmt = 1.0 - sm;
    const isLow = g.fxQuality === 'low';
    if ((!isLow || livingAmt > 0.08) && g.visualStage() !== 3) {
      const stormBoost = g.isFlashback63() ? 1.45 : 1.0;
      const baseCount = Math.round((isLow ? 40 : g.fxQuality === 'high' ? 112 : 88) * stormBoost);
      const rainCount = Math.round(lerp(baseCount, baseCount * 0.55, sm));
      const windX = g.reducedMotion ? 0 : g.sampleBreeze(g.camX + 640, 260).x;
      const streakDx = lerp((-2.2 - (g.isFlashback63() ? 1.6 : 0)) + windX * 3.8, -0.5 + windX * 0.4, sm);
      const streakDy = lerp(g.isFlashback63() ? 16.5 : 13.0, 2.8, sm);
      const rCol = lerp(g.isFlashback63() ? 0.84 : 0.76, 0.58, sm);
      const gCol = lerp(g.isFlashback63() ? 0.82 : 0.86, 0.94, sm);
      const bCol = lerp(g.isFlashback63() ? 0.76 : 0.96, 0.92, sm);
      const alpha = lerp(g.isFlashback63() ? 0.32 : 0.26, 0.14, sm);

      ctx.strokeStyle = rgba(rCol, gCol, bCol, alpha);
      ctx.lineWidth = lerp(1.0, 1.35, sm);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < rainCount; i++) {
        const sd = i * 137.13;
        const rx = g.camX + posMod(sd * 7.31, VIEW_W);
        const ry = posMod(sd * 3.7 + g.rainPhase * (620.0 + posMod(sd, 180.0)), 780.0) - 30.0;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + streakDx, ry + streakDy);
      }
      ctx.stroke();
    }

    drawRainSurfaceInteractions(ctx, g);
  }

  // Lantern Festival (正月十五 · 营老爷庙埕) wind-swept firework glints & lantern embers
  drawFestivalParticles(ctx, g);

  ctx.restore(); // End camera translate
  if (applyWorldZoom) {
    ctx.restore(); // End world-only cinematic zoom pulse before HUD
  }

  // Global atmospheric particle system (dust, moths, lantern embers, celadon wisps)
  g.particles.render(ctx, g);

  // Ch5 63-Years-Ago Flashback: Warm antique sepia-ink grading wash (softens smoothly in Spirit Realm)
  if (g.isFlashback63()) {
    const sepiaAmt = lerp(0.18, 0.06, clamp(g.spiritMix, 0, 1));
    ctx.save();
    ctx.fillStyle = `rgba(62, 42, 22, ${sepiaAmt.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  // Proscenium stage wings & foreground ink parallax across Chapters 1–6
  drawForegroundInkParallax(ctx, g);
  // Subtle 2.35:1 theatrical letterbox breath during Fate Updates & Truth Revelations
  drawTheatricalLetterbox(ctx, g);

  // Continuous dual-realm painted-edge ink vignette (offscreen cached for zero per-frame gradient allocations)
  {
    const sm = clamp(g.spiritMix, 0, 1);
    const dawn = isDawnScene(g);
    const breathe = g.reducedMotion ? 0 : Math.sin(g.fxTime * 1.15) * 0.05 * sm;

    const prevAlpha = ctx.globalAlpha;
    if (dawn) {
      const vDawn = getVignetteCanvas('dawn');
      if (vDawn) ctx.drawImage(vDawn, 0, 0, VIEW_W, VIEW_H);
    } else {
      const vLive = getVignetteCanvas('living');
      const vSpirit = getVignetteCanvas('spirit');
      if (vLive && sm < 0.99) {
        ctx.globalAlpha = prevAlpha * (1 - sm);
        ctx.drawImage(vLive, 0, 0, VIEW_W, VIEW_H);
      }
      if (vSpirit && sm > 0.01) {
        ctx.globalAlpha = prevAlpha * clamp(sm + breathe, 0, 1);
        ctx.drawImage(vSpirit, 0, 0, VIEW_W, VIEW_H);
      }
      ctx.globalAlpha = prevAlpha;
    }

    // Restrained crimson-ink proximity heartbeat edge vignette when opponent/fog threat is nearby
    if (g.threatMix > 0.02 && !dawn) {
      const hb = g.reducedMotion
        ? 0.55
        : 0.34 + 0.66 * Math.pow(Math.max(0, Math.sin(g.fxTime * 2.75)), 3);
      const tAlpha = clamp(g.threatMix * hb * 0.25, 0, 0.28);
      const vThreat = getVignetteCanvas('threat');
      if (vThreat) {
        ctx.globalAlpha = prevAlpha * tAlpha;
        ctx.drawImage(vThreat, 0, 0, VIEW_W, VIEW_H);
        ctx.globalAlpha = prevAlpha;
      }
    }

    // Restrained warm crimson-ember edge breathing + dusk-edge tightening when incense countdown <= 30s
    if (g.incenseUrgency > 0.01 && !dawn) {
      const pulse = g.reducedMotion
        ? 0.62
        : 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(g.fxTime * (2.6 + g.incenseUrgency * 3.1)));
      const eAlpha = clamp(g.incenseUrgency * pulse * 0.25, 0, 0.26);
      if (!g.spirit) {
        const vMist = getVignetteCanvas('spirit');
        if (vMist) {
          ctx.globalAlpha = prevAlpha * clamp(g.incenseUrgency * 0.11, 0, 0.12);
          ctx.drawImage(vMist, 0, 0, VIEW_W, VIEW_H);
          ctx.globalAlpha = prevAlpha;
        }
      }
      const vEmber = getVignetteCanvas('ember');
      if (vEmber) {
        ctx.globalAlpha = prevAlpha * eAlpha;
        ctx.drawImage(vEmber, 0, 0, VIEW_W, VIEW_H);
        ctx.globalAlpha = prevAlpha;
      }
    }
  }

  // Subtle spirit-realm pointer spark trail (lives inside world atmosphere, below HUD)
  if (!g.photoModeHideHud) {
    drawSpiritCursorSparks(ctx, g);
  } else {
    // Pure HUD-free stage frame for commemorative Xuan-paper postcard capture
    return;
  }

  // ================= Screen-space HUD =================
  // Feathered top night-ink scrim ensuring crisp readability over bright lanterns or dawn sky
  {
    const scrim = getTopScrimCanvas();
    if (scrim) {
      ctx.drawImage(scrim, 0, 0);
    } else {
      const topScrim = ctx.createLinearGradient(0, 0, 0, 158);
      topScrim.addColorStop(0, 'rgba(4, 9, 17, 0.84)');
      topScrim.addColorStop(0.6, 'rgba(4, 9, 17, 0.46)');
      topScrim.addColorStop(1, 'rgba(4, 9, 17, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, VIEW_W, 158);
    }
  }

  const headerTitles = [
    '一炷香前',
    '多出的那顶轿',
    '名册上少了一个',
    '轿里人借嘴说话',
    '长明续命灯',
    '双魂守灯',
    '六十三年前',
    '把路走完',
  ];
  const headerTitle = headerTitles[g.chapter - 1] ?? headerTitles[0];
  ctx.font = `19px ${FONT_FAMILY}`;
  const titleWidth = ctx.measureText(headerTitle).width;
  textAt(ctx, 28, 34, headerTitle, 19, '#eee8dc');

  // Ch7 63-Years-Ago Flashback Era Colophon Badge (top center, unboxed whisper)
  if (g.isFlashback63() && ['tutorial', 'explore', 'playing', 'failure'].includes(g.phase)) {
    const colTxt =
      g.flags.fb_gong_armed_acheng || g.flags.fb_gong_armed_azao
        ? '青朱合击窗口 · 速按 Q 切伴魂赴东岸开道锣合击！'
        : '旧历 · 六十三年前正月十五山洪夜';
    ctx.font = `13px ${FONT_FAMILY}`;
    const cw = ctx.measureText(colTxt).width;
    textAt(ctx, (VIEW_W - cw) * 0.5, 32, colTxt, 13, 'rgba(240, 215, 160, 0.9)');
  }

  // Ch6 Dual-Spirit Active Combo Window Indicator (top center)
  if (g.chapter === 6 && ['tutorial', 'explore', 'playing'].includes(g.phase)) {
    let winTxt = '';
    let winLeft = 0;
    if (g.d7DistractLeft > 0) {
      winTxt = '引敌窗口 · 切回阿澄倾倒灯油';
      winLeft = g.d7DistractLeft;
    } else if (g.d7PointLeft > 0) {
      winTxt = '直指窗口 · 切回阿澄敲锣或掀锅';
      winLeft = g.d7PointLeft;
    } else if (g.d7WestCallLeft > 0) {
      winTxt = '定场窗口 · 切回阿澄摇神轿或敲锣';
      winLeft = g.d7WestCallLeft;
    }
    if (winTxt) {
      const fullTxt = `${winTxt} · ${winLeft.toFixed(1)}s`;
      ctx.font = `13.5px ${FONT_FAMILY}`;
      const ww = ctx.measureText(fullTxt).width + 24;
      const wx0 = (VIEW_W - ww) * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(34, 15, 12, 0.78)';
      ctx.fillRect(wx0, 14, ww, 26);
      drawLine(ctx, wx0, 40, wx0 + ww, 40, 'rgba(246, 178, 98, 0.72)', 1.2);
      textAt(ctx, wx0 + 12, 32, fullTxt, 13.5, '#ffe2a6');
      ctx.restore();
    }
  }

  // Minimal unboxed dual-realm status whisper beside chapter title (zero boxy badge)
  const realmLabel = g.spirit ? '灵域 · 凝止' : '现世';
  const sepX = 28 + titleWidth + 14;
  drawLine(ctx, sepX, 20, sepX, 34, 'rgba(210, 178, 120, 0.36)', 1.0);
  // Tiny diamond polarity mark
  const dmX = sepX + 12;
  const dmY = 27;
  ctx.fillStyle = g.spirit ? '#6ef2e6' : '#e4bc72';
  ctx.beginPath();
  ctx.moveTo(dmX, dmY - 3.2);
  ctx.lineTo(dmX + 3.2, dmY);
  ctx.lineTo(dmX, dmY + 3.2);
  ctx.lineTo(dmX - 3.2, dmY);
  ctx.closePath();
  ctx.fill();
  textAt(ctx, dmX + 9, 32.5, realmLabel, 13.5, g.spirit ? '#8ef5ec' : '#ebd09a');

  // Single concise understated objective whisper (eliminates redundant vessel-status duplication & sky clutter)
  if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase)) {
    textAt(ctx, 28, 57, g.objectiveText(), 13.5, 'rgba(238, 218, 174, 0.86)');
  }

  // Visual Burning Incense Countdown: only shown on Canvas once incense is actively burning (playing / failure)
  // During tutorial/explore, keep upper-right sky unobstructed — incense readiness & controls live in the Scroll Sidebar.
  if (g.phase === 'playing' || g.phase === 'failure') {
    const maxDur = Math.max(1, g.maxIncenseDuration());
    const frac = clamp(g.remaining / maxDur, 0, 1);
    const secStr = String(Math.floor(Math.max(0, g.remaining))).padStart(3, '0');
    const isUrgent = g.phase === 'playing' && !g.spirit && g.remaining <= 30.0 && g.remaining > 0.0;
    const speedTag = g.timeScale > 1.5 ? ` ×${Math.round(g.timeScale)}` : '';

    const barX = 842;
    const barY = 47;
    const barW = 286;
    const tipX = barX + barW * frac;
    const urgPulse = g.reducedMotion ? 0.85 : 0.72 + 0.28 * Math.sin(g.fxTime * 6.5);

    if (isUrgent) {
      ctx.fillStyle = rgba(0.24, 0.05, 0.06, 0.48 * urgPulse);
      ctx.fillRect(barX - 10, 14, barW + 20, 44);
      drawLine(ctx, barX - 10, 58, barX + barW + 10, 58, rgba(0.96, 0.44, 0.38, 0.72 * urgPulse), 1.2);
      textAt(
        ctx,
        barX,
        34,
        `香期 ${secStr} 秒${speedTag} · 香将燃尽`,
        15.5,
        '#ffa296',
      );
    } else {
      textAt(
        ctx,
        barX,
        34,
        `香期 ${secStr} 秒${speedTag}${g.spirit ? ' · 凝止' : ''}`,
        15.5,
        g.spirit ? '#9cece5' : 'rgba(242, 234, 218, 0.92)',
      );
    }

    // Spent ash trail (right of burning tip)
    ctx.fillStyle = 'rgba(150, 158, 168, 0.22)';
    ctx.fillRect(barX, barY, barW, 4);

    // Remaining unburned incense stick (sandalwood umber)
    if (frac > 0.005) {
      const stickGrad = ctx.createLinearGradient(barX, barY, tipX, barY);
      stickGrad.addColorStop(0, '#6a4931');
      stickGrad.addColorStop(0.82, '#9a7048');
      stickGrad.addColorStop(1, '#c88c52');
      ctx.fillStyle = stickGrad;
      ctx.fillRect(barX, barY - 0.5, barW * frac, 5);
    }
    // Slender bronze incense base nub (left, frac=0) & clickable incense start ring (right, frac=1)
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(barX - 4, barY - 2, 4, 8);
    if (g.phase === 'playing') {
      const startX = barX + barW;
      const startY = barY + 2;
      const startHot =
        g.hoveredTimelineNodeId === 'incense_start' || g.pendingTimelineRewindId === 'incense_start';
      if (startHot) {
        drawGlow(ctx, startX, startY, 15, 1.0, 0.84, 0.46, 0.45);
      }
      drawArcStroke(
        ctx,
        startX,
        startY,
        startHot ? 6.2 : 4.6,
        0,
        TAU,
        startHot ? '#ffe8a4' : 'rgba(226, 194, 132, 0.75)',
        startHot ? 1.6 : 1.1,
      );
    }

    // Glowing live ember cherry + subtle rising pale smoke curl at burning tip
    if (frac > 0.005) {
      const emberPulse = g.reducedMotion ? 1.0 : 0.82 + 0.18 * Math.sin(g.fxTime * (isUrgent ? 9.0 : 3.2));
      drawGlow(
        ctx,
        tipX,
        barY + 2,
        (isUrgent ? 17 : 11) * emberPulse,
        1.0,
        isUrgent ? 0.32 : 0.48,
        0.18,
        (g.spirit ? 0.32 : 0.62) * emberPulse,
      );
      drawCircleFill(ctx, tipX, barY + 2, isUrgent ? 3.3 : 2.7, isUrgent ? '#ff7456' : '#ff9a52');
      drawCircleFill(ctx, tipX, barY + 2, 1.4, '#fff0c8');

      // Delicate rising incense smoke wisps (pause smoothly in Spirit Realm)
      if (g.fxQuality !== 'low') {
        const smokeCount = isUrgent ? 4 : 3;
        const smokeRate = isUrgent ? 0.68 : 0.48;
        for (let sk = 0; sk < smokeCount; sk++) {
          const ph = posMod(g.rainPhase * smokeRate + sk * (1 / smokeCount), 1.0);
          const sx = tipX + Math.sin(ph * 5.2 + sk * 2.1) * (3.6 + ph * 4.8);
          const sy = barY - 2 - ph * (isUrgent ? 23.0 : 20.0);
          const sr = 1.8 + ph * 3.4;
          const sa = Math.sin(ph * Math.PI) * (g.spirit ? 0.12 : isUrgent ? 0.3 : 0.24);
          drawCircleFill(ctx, sx, sy, sr, rgba(0.84, 0.88, 0.92, sa));
        }
      }

      // Falling glowing incense embers & curled pale ash specks during final 30s urgency
      if (!g.reducedMotion && g.incenseAshMotes.length > 0) {
        for (let ai = 0; ai < g.incenseAshMotes.length; ai++) {
          const m = g.incenseAshMotes[ai];
          const life = clamp(1 - m.age / m.maxAge, 0, 1);
          const fade = Math.min(1, m.age / 0.12) * Math.pow(life, 1.25);
          const realmDim = g.spirit ? 0.55 : 1.0;
          if (m.ember) {
            if (g.fxQuality !== 'low') {
              drawGlow(ctx, m.x, m.y, m.size * 4.2, 1.0, 0.38, 0.16, fade * 0.38 * realmDim);
            }
            drawCircleFill(ctx, m.x, m.y, m.size * 0.92, rgba(1.0, 0.54, 0.26, fade * 0.92 * realmDim));
            drawCircleFill(ctx, m.x, m.y, m.size * 0.42, rgba(1.0, 0.94, 0.78, fade * 0.85 * realmDim));
          } else {
            drawCircleFill(ctx, m.x, m.y, m.size, rgba(0.76, 0.78, 0.8, fade * 0.56 * realmDim));
          }
        }
      }
    }

    // All-8-Chapter Unified Ghost Trick Burning Incense Fate-Timeline markers directly on the incense stick
    if (['tutorial', 'explore', 'playing', 'failure'].includes(g.phase)) {
      const timelineNodes = g.getFateTimelineNodes();
      if (timelineNodes.length > 0) {
        ctx.save();
        for (const tn of timelineNodes) {
          const nx = barX + barW * tn.frac;
          const ny = barY + 2;

          if (tn.kind === 'danger') {
            const dCol = tn.achieved ? '#6fe6d8' : '#e05246';
            ctx.fillStyle = tn.achieved ? 'rgba(28, 72, 68, 0.95)' : 'rgba(156, 30, 24, 0.95)';
            ctx.beginPath();
            ctx.moveTo(nx, ny - 6.5);
            ctx.lineTo(nx + 6.5, ny);
            ctx.lineTo(nx, ny + 6.5);
            ctx.lineTo(nx - 6.5, ny);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = dCol;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          } else if (tn.kind === 'window') {
            const wp = g.reducedMotion ? 0.9 : 0.7 + 0.3 * Math.sin(g.fxTime * 7.0);
            drawGlow(ctx, nx, ny, 12 * wp, 1.0, 0.78, 0.34, 0.45 * wp);
            drawCircleFill(ctx, nx, ny, 3.8, '#ffcf6b');
            drawCircleFill(ctx, nx, ny, 1.8, '#fff7dc');
          } else {
            // Milestone diamond / stamped vermilion-gold seal directly on the stick
            if (tn.achieved) {
              const isHot =
                g.hoveredTimelineNodeId === tn.id || g.pendingTimelineRewindId === tn.id;
              if (tn.pulseT >= 0 && !g.reducedMotion) {
                const pt = clamp(tn.pulseT, 0, 1);
                const r = lerp(7, 22, 1 - Math.pow(1 - pt, 3));
                drawArcStroke(ctx, nx, ny, r, 0, TAU, rgba(0.95, 0.78, 0.44, (1 - pt) * 0.8), 1.6);
              }
              if (isHot) {
                drawGlow(ctx, nx, ny, 16, 1.0, 0.84, 0.44, 0.48);
              }
              const hs = isHot ? 6.6 : 5.5;
              ctx.fillStyle = isHot ? '#c83428' : '#a82820';
              ctx.fillRect(nx - hs, ny - hs, hs * 2, hs * 2);
              drawStrokeRect(ctx, nx - hs, ny - hs, hs * 2, hs * 2, isHot ? '#fff0b8' : '#f0d08a', 1.2);
              drawCircleFill(ctx, nx, ny, 1.9, '#fff2d2');
            } else {
              ctx.fillStyle = 'rgba(12, 18, 28, 0.92)';
              ctx.beginPath();
              ctx.moveTo(nx, ny - 5.2);
              ctx.lineTo(nx + 5.2, ny);
              ctx.lineTo(nx, ny + 5.2);
              ctx.lineTo(nx - 5.2, ny);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = 'rgba(214, 184, 126, 0.68)';
              ctx.lineWidth = 1.0;
              ctx.stroke();
            }
          }
        }

        // 2-Step Checkpoint Rewind Confirmation Plaque OR Compact Unboxed Typographic Timeline Strip
        if (g.pendingTimelineRewindId !== '' && g.pendingTimelineRewindLeft > 0) {
          const rx = 828;
          const ry = 65;
          const rw = 314;
          const rh = 26;
          ctx.fillStyle = 'rgba(18, 12, 14, 0.95)';
          ctx.fillRect(rx, ry, rw, rh);
          drawStrokeRect(ctx, rx, ry, rw, rh, 'rgba(242, 198, 122, 0.88)', 1.1);
          textAt(
            ctx,
            rx + 10,
            ry + 17,
            `逆香回溯至 · ${g.pendingTimelineRewindLabel}（再点确认）`,
            12,
            '#ffe8ad',
          );
        } else if (g.hoveredTimelineNodeId !== '') {
          const hTarget = g
            .getClickableTimelineTargets()
            .find((t) => t.id === g.hoveredTimelineNodeId);
          if (hTarget) {
            textAt(ctx, barX, barY + 19, `点击回溯至 · ${hTarget.label}`, 11.5, '#ffe59e');
          }
        } else {
          const activeWin = timelineNodes.find((n) => n.activeWindow);
          if (activeWin) {
            textAt(ctx, barX, barY + 19, `命轨 · ${activeWin.label}`, 12, '#ffd984');
          } else {
            const ms = timelineNodes.filter((n) => n.kind === 'milestone').reverse();
            let cursorX = barX;
            for (let i = 0; i < ms.length; i++) {
              const m = ms[i];
              const txt = `${m.achieved ? '◆' : '◇'}${m.label}`;
              ctx.font = `11px ${FONT_FAMILY}`;
              textAt(ctx, cursorX, barY + 19, txt, 11, m.achieved ? '#f3d79b' : 'rgba(196, 206, 214, 0.62)');
              cursorX += ctx.measureText(txt).width + 8;
              if (i < ms.length - 1) {
                textAt(ctx, cursorX - 5, barY + 19, '·', 11, 'rgba(176, 186, 198, 0.45)');
                cursorX += 5;
              }
            }
          }
        }
        ctx.restore();
      }
    }
  }

  // Chapter 5 Vigil gong & Chapter 8 six-station progression tokens
  {

    if (g.chapter === 5 && (g.phase === 'playing' || g.phase === 'failure')) {
      const gx0 = 668;
      const gy0 = 120;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 16, 24, 0.82)';
      ctx.fillRect(gx0, gy0, 160, 22);
      drawStrokeRect(ctx, gx0, gy0, 160, 22, 'rgba(206, 172, 108, 0.45)', 1.0);
      textAt(ctx, gx0 + 8, gy0 + 15, '报到锣记', 13, '#d9bf88');
      for (let pi5 = 0; pi5 < 3; pi5++) {
        const cx = gx0 + 84 + pi5 * 24;
        const cy = gy0 + 11;
        const active = pi5 >= g.trade5Used;
        if (active) {
          drawGlow(ctx, cx, cy, 10, 1.0, 0.78, 0.4, 0.25);
          drawCircleFill(ctx, cx, cy, 5.4, '#e6bd6c');
          drawCircleFill(ctx, cx, cy, 2.2, '#fff2cf');
        } else {
          drawArcStroke(ctx, cx, cy, 4.8, 0, TAU, 'rgba(148, 164, 180, 0.48)', 1.3);
        }
      }
      ctx.restore();
    }

    if (g.chapter === 8 && (g.phase === 'playing' || g.phase === 'failure')) {
      const rx0 = 30;
      const ry0 = 138;
      const barW6 = 508;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 16, 26, 0.82)';
      ctx.fillRect(rx0, ry0, barW6, 26);
      drawStrokeRect(ctx, rx0, ry0, barW6, 26, 'rgba(206, 172, 108, 0.42)', 1.0);
      textAt(ctx, rx0 + 10, ry0 + 17, '六站', 13, '#cbb27c');
      // Connecting thread behind station beads
      drawLine(ctx, rx0 + 58, ry0 + 13, rx0 + 470, ry0 + 13, 'rgba(202, 168, 108, 0.28)', 1.0);
      for (let si6 = 0; si6 < 6; si6++) {
        const stName = CH6_STATIONS[si6];
        const done = Boolean(g.reported6[stName]);
        const sx = rx0 + 58 + si6 * 74;
        const sy = ry0 + 13;
        if (done) {
          drawGlow(ctx, sx, sy, 9, 0.42, 0.94, 0.88, 0.26);
          drawCircleFill(ctx, sx, sy, 4.4, '#7cf2e8');
          drawCircleFill(ctx, sx, sy, 1.8, '#ffffff');
        } else {
          drawCircleFill(ctx, sx, sy, 4.2, '#0d1726');
          drawArcStroke(ctx, sx, sy, 4.2, 0, TAU, 'rgba(182, 158, 114, 0.6)', 1.2);
        }
        textAt(ctx, sx + 9, ry0 + 17, stName, 13, done ? '#b8f7f0' : '#aebfcc');
      }

      // Ch6 Trade Gong medallion token
      const tx0 = rx0 + barW6 + 10;
      const hasTrade = g.trade6Left > 0;
      ctx.fillStyle = hasTrade ? 'rgba(24, 19, 12, 0.86)' : 'rgba(10, 16, 26, 0.78)';
      ctx.fillRect(tx0, ry0, 152, 26);
      drawStrokeRect(
        ctx,
        tx0,
        ry0,
        152,
        26,
        hasTrade ? 'rgba(226, 186, 112, 0.62)' : 'rgba(148, 164, 180, 0.32)',
        1.0,
      );
      if (hasTrade) {
        drawGlow(ctx, tx0 + 16, ry0 + 13, 10, 1.0, 0.76, 0.38, 0.28);
        drawCircleFill(ctx, tx0 + 16, ry0 + 13, 5.0, '#ebbf6c');
        drawCircleFill(ctx, tx0 + 16, ry0 + 13, 2.0, '#fff3d1');
      } else {
        drawArcStroke(ctx, tx0 + 16, ry0 + 13, 4.5, 0, TAU, 'rgba(148, 164, 180, 0.48)', 1.2);
      }
      textAt(
        ctx,
        tx0 + 28,
        ry0 + 17,
        hasTrade ? '交易锣 · 待兑现' : '交易锣 · 已兑现',
        13,
        hasTrade ? '#f7dfa8' : '#8ea3b8',
      );
      ctx.restore();
    }
  }

  // Live Multi-Beat Stage Climax Overlays (Ch1-Ch7 3.6s, Ch8 Dual-Branch 4.6s) & smooth dusk/dawn curtain
  if (g.phase === 'ending' && g.endingT >= 0.0 && g.endingT < g.endingDuration) {
    const et = g.endingT;
    const endDur = Math.max(1.0, g.endingDuration);
    const lowFx = g.fxQuality === 'low';
    const drawCalloutCard = (
      sx: number,
      sy: number,
      txt: string,
      tone: 'gold' | 'celadon' | 'crimson' | 'dawn',
      alpha: number,
      offsetY = -56,
    ): void => {
      if (alpha <= 0.02) return;
      ctx.font = `600 12px ${FONT_FAMILY}`;
      const w = ctx.measureText(txt).width + 16;
      const bx = clamp(sx - w * 0.5, 18, VIEW_W - w - 18);
      const by = clamp(sy + offsetY, 48, 514);
      const bg =
        tone === 'celadon'
          ? `rgba(10, 22, 28, ${(0.88 * alpha).toFixed(3)})`
          : tone === 'crimson'
            ? `rgba(34, 10, 12, ${(0.9 * alpha).toFixed(3)})`
            : tone === 'dawn'
              ? `rgba(34, 24, 14, ${(0.88 * alpha).toFixed(3)})`
              : `rgba(24, 18, 12, ${(0.88 * alpha).toFixed(3)})`;
      const border =
        tone === 'celadon'
          ? `rgba(126, 236, 228, ${(0.78 * alpha).toFixed(3)})`
          : tone === 'crimson'
            ? `rgba(232, 92, 86, ${(0.84 * alpha).toFixed(3)})`
            : tone === 'dawn'
              ? `rgba(255, 226, 152, ${(0.86 * alpha).toFixed(3)})`
              : `rgba(244, 198, 114, ${(0.78 * alpha).toFixed(3)})`;
      const ink =
        tone === 'celadon'
          ? `rgba(212, 252, 248, ${alpha.toFixed(3)})`
          : tone === 'crimson'
            ? `rgba(255, 220, 214, ${alpha.toFixed(3)})`
            : tone === 'dawn'
              ? `rgba(255, 248, 224, ${alpha.toFixed(3)})`
              : `rgba(255, 240, 202, ${alpha.toFixed(3)})`;
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, w, 22);
      drawStrokeRect(ctx, bx, by, w, 22, border, 1.0);
      textAt(ctx, bx + 8, by + 15, txt, 12, ink);
    };

    const drawEchoRipples = (
      sx: number,
      sy: number,
      phaseBase: number,
      alpha: number,
      rMin: number,
      rMax: number,
      rgb: string,
      speed = 0.92,
      count = 2,
    ): void => {
      if (g.reducedMotion || alpha <= 0.02) return;
      for (let k = 0; k < count; k++) {
        const ph = posMod(phaseBase * speed + k / count, 1.0);
        const rr = lerp(rMin, rMax, ph);
        const ra = Math.sin(ph * Math.PI) * 0.56 * alpha;
        drawArcStroke(ctx, sx, sy, rr, 0, TAU, `rgba(${rgb}, ${ra.toFixed(3)})`, 1.35);
      }
    };

    ctx.save();
    if (g.chapter === 1) {
      // Beat 2 (et >= 1.10s): Fallen lantern remnant illuminates the cleanly knife-cut main rope on the empty courtyard stones
      if (et >= 1.10) {
        const rAlpha = Math.min(clamp((et - 1.10) / 0.3, 0, 1), clamp((endDur - 0.08 - et) / 0.42, 0, 1));
        if (rAlpha > 0.02) {
          const rx = 988 - g.camX;
          const ry = 496;
          drawGlow(ctx, rx, ry, 72, 1.0, 0.78, 0.42, 0.3 * rAlpha);
          drawArcStroke(ctx, rx, ry, 22, 0, TAU, `rgba(248, 206, 122, ${(0.78 * rAlpha).toFixed(3)})`, 1.4);
          drawCalloutCard(rx, ry, '花灯残光 · 主绳齐整刀割痕', 'gold', rAlpha, -52);
        }
      }

      // Beat 3 (et >= 2.15s): Eerie second sedan bell ripples radiating from the shadowy extra sedan silhouette at x=1148
      if (et >= 2.15) {
        const bAlpha = Math.min(clamp((et - 2.15) / 0.28, 0, 1), clamp((endDur - 0.06 - et) / 0.38, 0, 1));
        if (bAlpha > 0.02) {
          const sx = 1148 - g.camX;
          const sy = 426;
          drawGlow(ctx, sx, sy, 68, 0.48, 0.88, 0.86, 0.25 * bAlpha);
          drawEchoRipples(sx, sy, et - 2.15, bAlpha, 18, 76, '142, 238, 232', 0.95, 2);
          drawCalloutCard(sx, sy, '宫门暗影 · 慢半拍第二声急铃', 'celadon', bAlpha, -58);
        }
      }
    } else if (g.chapter === 2) {
      // Beat 1 (0.20s <= et < 2.10s): Unveiled dry mini-sedan over the shallow puddle holding the cut rope & old bearer badge
      if (et >= 0.20 && et < 2.10) {
        const rAlpha = Math.min(clamp((et - 0.20) / 0.26, 0, 1), clamp((2.10 - et) / 0.26, 0, 1));
        if (rAlpha > 0.02) {
          const rx = 1445 - g.camX;
          const ry = 456;
          drawGlow(ctx, rx, ry, 76, 1.0, 0.78, 0.42, 0.3 * rAlpha);
          drawArcStroke(ctx, rx, ry, 24, 0, TAU, `rgba(248, 206, 122, ${(0.8 * rAlpha).toFixed(3)})`, 1.45);
          drawCalloutCard(rx, ry, '旧纸小轿揭帘 · 断绳与旧轿班号布', 'gold', rAlpha, -56);
        }
      }

      // Beat 2 (et >= 2.02s): Shallow puddle reflects soaked straw sandals beside the 9th shadow
      if (et >= 2.02) {
        const bAlpha = Math.min(clamp((et - 2.02) / 0.30, 0, 1), clamp((endDur - 0.06 - et) / 0.38, 0, 1));
        if (bAlpha > 0.02) {
          const sx = 1505 - g.camX;
          const sy = 422;
          drawGlow(ctx, sx, sy, 74, 0.48, 0.88, 0.86, 0.25 * bAlpha);
          drawEchoRipples(sx, sy, et - 2.02, bAlpha, 18, 78, '142, 238, 232', 0.92, 2);
          ctx.save();
          ctx.strokeStyle = `rgba(142, 238, 232, ${(0.55 * bAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(sx, 474, 24, 4.6, 0, 0, TAU);
          ctx.stroke();
          ctx.restore();
          drawCalloutCard(sx, sy, '浅洼映出湿草鞋 · 名册外第九个背影', 'celadon', bAlpha, -64);
        }
      }
    } else if (g.chapter === 3) {
      // Beat 1: Ancestral hall bell resonance securing the living troupe
      if (et >= 0.08 && et < 1.32) {
        const a1 = Math.min(clamp((et - 0.08) / 0.22, 0, 1), clamp((1.32 - et) / 0.24, 0, 1));
        const bx = 1034 - g.camX;
        const by = 468;
        drawGlow(ctx, bx, by, 78, 1.0, 0.78, 0.42, 0.28 * a1);
        drawEchoRipples(bx, by, et - 0.08, a1, 20, 86, '248, 206, 122', 1.05, 2);
        drawCalloutCard(bx, by, '祠堂钟声定局 · 护住活人平安', 'gold', a1, -60);
      }
      // Beat 2: Mimic paper spirit silhouette & clean scraps beside horse/teatable
      if (et >= 1.15 && et < 2.40) {
        const a2 = Math.min(clamp((et - 1.15) / 0.24, 0, 1), clamp((2.40 - et) / 0.24, 0, 1));
        const mx = 1220 - g.camX;
        const my = 472;
        drawGlow(ctx, mx, my, 76, 0.46, 0.88, 0.86, 0.26 * a2);
        drawArcStroke(ctx, mx, my, 24, 0, TAU, `rgba(142, 238, 232, ${(0.76 * a2).toFixed(3)})`, 1.35);
        if (!lowFx) {
          // Subtle ghost-step footprints arcing from teatable toward the paper horse
          for (let k = 0; k < 4; k++) {
            const fx = mx - 68 + k * 44;
            const fy = my + 12 + (k % 2 === 0 ? -4 : 4);
            drawGlow(ctx, fx, fy, 16, 0.52, 0.92, 0.88, 0.22 * a2);
          }
        }
        drawCalloutCard(mx, my, '学步借形淡影 · 齐整残纸寻路', 'celadon', a2, -56);
      }
      // Beat 3: East hall gate mist & lone distant creek-bridge bronze bell
      if (et >= 2.25) {
        const a3 = Math.min(clamp((et - 2.25) / 0.26, 0, 1), clamp((endDur - 0.06 - et) / 0.36, 0, 1));
        const ex = 1480 - g.camX;
        const ey = 442;
        drawGlow(ctx, ex, ey, 94, 0.46, 0.84, 0.86, 0.24 * a3);
        drawEchoRipples(ex, ey, et - 2.25, a3, 22, 92, '142, 238, 232', 0.86, 2);
        drawCalloutCard(ex, ey, '祠堂东门浓雾 · 远溪一声孤铃', 'celadon', a3, -60);
      }
    } else if (g.chapter === 4) {
      // Beat 1: Chen Azao's voice through paperfig revealing the 63-year vow
      if (et >= 0.08 && et < 1.32) {
        const a1 = Math.min(clamp((et - 0.08) / 0.22, 0, 1), clamp((1.32 - et) / 0.24, 0, 1));
        const px = 2042 - g.camX;
        const py = 324;
        drawGlow(ctx, px, py, 78, 0.52, 0.92, 0.86, 0.28 * a1);
        drawEchoRipples(px, py, et - 0.08, a1, 18, 76, '142, 238, 232', 0.95, 2);
        drawCalloutCard(px, py, '陈阿灶借口明冤 · 六十三年旧约', 'celadon', a1, -56);
      }
      // Beat 2: Twist 1 — Liushu's airtight alibi clears him of the 3 severed ropes
      if (et >= 1.15 && et < 2.40) {
        const a2 = Math.min(clamp((et - 1.15) / 0.24, 0, 1), clamp((2.40 - et) / 0.24, 0, 1));
        const rx = 1380 - g.camX;
        const ry = 352;
        drawGlow(ctx, rx, ry, 82, 1.0, 0.78, 0.42, 0.3 * a2);
        drawArcStroke(ctx, rx, ry, 26, 0, TAU, `rgba(248, 206, 122, ${(0.82 * a2).toFixed(3)})`, 1.45);
        drawCalloutCard(rx, ry, '案情翻案 · 六叔公彼时在祠堂', 'gold', a2, -56);
      }
      // Beat 3: Three-watch false '三凶兆' halt order calling the procession back to Wangye Temple
      if (et >= 2.25) {
        const a3 = Math.min(clamp((et - 2.25) / 0.26, 0, 1), clamp((endDur - 0.06 - et) / 0.36, 0, 1));
        const s1x = 2160 - g.camX;
        const s1y = 352;
        drawGlow(ctx, s1x, s1y, 84, 0.96, 0.72, 0.38, 0.3 * a3);
        drawEchoRipples(s1x, s1y, et - 2.25, a3, 20, 88, '248, 202, 118', 0.92, 2);
        drawCalloutCard(s1x, s1y, '三更急令逼退 · 回王爷宫守长明灯', 'gold', a3, -58);
      }
    } else if (g.chapter === 5) {
      // Beat 1: Longevity lamp relit in Main Hall
      if (et >= 0.08 && et < 1.32) {
        const a1 = Math.min(clamp((et - 0.08) / 0.22, 0, 1), clamp((1.32 - et) / 0.24, 0, 1));
        const ex = 528 - g.camX;
        const ey = 399;
        drawGlow(ctx, ex, ey, 94, 1.0, 0.8, 0.42, 0.36 * a1);
        drawEchoRipples(ex, ey, et - 0.08, a1, 20, 88, '252, 212, 134', 0.96, 2);
        drawCalloutCard(ex, ey, '长明灯焰复明 · 后厢肉身吊魂未死', 'gold', a1, -60);
      }
      // Beat 2: Twist 2 — Adi's soul-calling bamboo slip reveals he was calling his brother's soul home
      if (et >= 1.15 && et < 2.40) {
        const a2 = Math.min(clamp((et - 1.15) / 0.24, 0, 1), clamp((2.40 - et) / 0.24, 0, 1));
        const ax = 1512 - g.camX;
        const ay = 462;
        drawGlow(ctx, ax, ay, 82, 0.48, 0.92, 0.88, 0.3 * a2);
        drawArcStroke(ctx, ax, ay, 24, 0, TAU, `rgba(142, 238, 232, ${(0.84 * a2).toFixed(3)})`, 1.45);
        drawCalloutCard(ax, ay, '阿弟顶杠揣签 · 原是替哥招魂', 'celadon', a2, -62);
      }
      // Beat 3: Crimson-ink threat — Keeper creeps through temple gate with iron shears toward everlamp
      if (et >= 2.25) {
        const a3 = Math.min(clamp((et - 2.25) / 0.24, 0, 1), clamp((endDur - 0.06 - et) / 0.36, 0, 1));
        const kx = 760 - g.camX;
        const ky = 446;
        const crimGrad = ctx.createRadialGradient(kx, ky, 48, kx, ky, 420);
        crimGrad.addColorStop(0, `rgba(210, 56, 52, ${(0.18 * a3).toFixed(3)})`);
        crimGrad.addColorStop(1, 'rgba(60, 8, 12, 0)');
        ctx.fillStyle = crimGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        drawGlow(ctx, kx, ky, 72, 0.94, 0.32, 0.28, 0.32 * a3);
        drawEchoRipples(kx, ky, et - 2.25, a3, 18, 80, '236, 98, 92', 1.12, 2);
        drawCalloutCard(kx, ky, '宫门暗影掠过 · 管事叔持剪断魂', 'crimson', a3, -60);
      }
    } else if (g.chapter === 6) {
      // Beat 1: Dual-spirit convergence arc (Acheng + Chen Azao striking East & West wings in unison)
      if (et >= 0.08 && et < 1.32) {
        const a1 = Math.min(clamp((et - 0.08) / 0.22, 0, 1), clamp((1.32 - et) / 0.24, 0, 1));
        const x1 = 1215 - g.camX;
        const y1 = 496;
        const x2 = 1405 - g.camX;
        const y2 = 486;
        const mx = (x1 + x2) * 0.5;
        const my = 446;
        drawGlow(ctx, x1, y1, 68, 1.0, 0.78, 0.42, 0.28 * a1);
        drawGlow(ctx, x2, y2, 68, 0.48, 0.92, 0.88, 0.28 * a1);
        const twinGrad = ctx.createLinearGradient(x1, y1, x2, y2);
        twinGrad.addColorStop(0, `rgba(248, 206, 122, ${(0.84 * a1).toFixed(3)})`);
        twinGrad.addColorStop(1, `rgba(136, 240, 232, ${(0.84 * a1).toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my - 34, x2, y2);
        ctx.strokeStyle = twinGrad;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        drawCalloutCard(mx, my, '双魂东西合击 · 宫灯惊醒满殿', 'gold', a1, -44);
      }
      // Beat 2: Main Hall encirclement & Keeper confesses fear of breaking the 63-year curse barrier
      if (et >= 1.15 && et < 2.40) {
        const a2 = Math.min(clamp((et - 1.15) / 0.24, 0, 1), clamp((2.40 - et) / 0.24, 0, 1));
        const cx = 1060 - g.camX;
        const cy = 468;
        drawGlow(ctx, cx, cy, 86, 1.0, 0.78, 0.42, 0.3 * a2);
        drawArcStroke(ctx, cx, cy, 32, 0, TAU, `rgba(248, 206, 122, ${(0.82 * a2).toFixed(3)})`, 1.5);
        drawCalloutCard(cx, cy, '人赃并获吐实 · 怕破镇煞局反噬', 'gold', a2, -62);
      }
      // Beat 3: Keeper knocks over Everlamp tray spilling oil -> dying wick + paper sedan reverse-ash resonance
      if (et >= 2.25) {
        const a3 = Math.min(clamp((et - 2.25) / 0.26, 0, 1), clamp((endDur - 0.06 - et) / 0.36, 0, 1));
        const ex = 320 - g.camX;
        const ey = 438;
        drawGlow(ctx, ex, ey, 96, 1.0, 0.74, 0.36, 0.38 * a3);
        drawEchoRipples(ex, ey, et - 2.25, a3, 20, 96, '255, 212, 128', 1.1, 3);
        if (!g.reducedMotion && !lowFx) {
          const ashCount = g.fxQuality === 'high' ? 18 : 11;
          for (let k = 0; k < ashCount; k++) {
            const ph = posMod((et - 2.25) * 0.72 + k * 0.137, 1.0);
            const ax = clamp(ex + Math.sin(k * 2.41) * 260 + Math.sin(et * 2.2 + k) * 14, 24, VIEW_W - 24);
            const ay = lerp(520, 74, ph);
            const aa = Math.sin(ph * Math.PI) * 0.76 * a3;
            ctx.fillStyle = `rgba(252, 214, 146, ${aa.toFixed(3)})`;
            ctx.fillRect(ax - 1.4, ay - 2.4, 2.8, 4.8);
          }
        }
        drawCalloutCard(ex, ey, '铜盏倾翻油洒 · 香灰逆流六十三载', 'gold', a3, -58);
      }
    } else if (g.chapter === 7) {
      // Beat 1: Dual-spirit co-strike East-Bank gong soundwave splitting the 63Y rainstorm
      if (et >= 0.08 && et < 1.32) {
        const a1 = Math.min(clamp((et - 0.08) / 0.22, 0, 1), clamp((1.32 - et) / 0.24, 0, 1));
        const gx = 1980 - g.camX;
        const gy = 342;
        drawGlow(ctx, gx, gy, 96, 1.0, 0.8, 0.44, 0.36 * a1);
        drawEchoRipples(gx, gy, et - 0.08, a1, 22, 114, '252, 212, 134', 1.15, 3);
        const beamGrad = ctx.createLinearGradient(gx, 24, gx, 520);
        beamGrad.addColorStop(0, `rgba(255, 226, 154, ${(0.04 * a1).toFixed(3)})`);
        beamGrad.addColorStop(0.5, `rgba(255, 226, 154, ${(0.18 * a1).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(255, 226, 154, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(gx - 34, 24, 68, 496);
        drawCalloutCard(gx, gy, '青朱双魂合击 · 救命重锣震雨幕', 'gold', a1, -60);
      }
      // Beat 2: Twist 3A + 3B — Acheng is '大老爷显灵', 5yo Lianshen saved on high slope
      if (et >= 1.15 && et < 2.40) {
        const a2 = Math.min(clamp((et - 1.15) / 0.24, 0, 1), clamp((2.40 - et) / 0.24, 0, 1));
        const sx = 1060 - g.camX;
        const sy = 358;
        drawGlow(ctx, sx, sy, 88, 1.0, 0.78, 0.44, 0.32 * a2);
        drawArcStroke(ctx, sx, sy, 28, 0, TAU, `rgba(248, 206, 122, ${(0.82 * a2).toFixed(3)})`, 1.45);
        drawCalloutCard(sx, sy, '大老爷竟是自己 · 重锣救下幼年莲婶', 'gold', a2, -62);
      }
      // Beat 3: Dawn horizon wash as 80yo Liushu shoulders the front palanquin pole
      if (et >= 2.25) {
        const a3 = Math.min(clamp((et - 2.25) / 0.26, 0, 1), clamp((endDur - 0.06 - et) / 0.36, 0, 1));
        const lx = 1980 - g.camX;
        const ly = 346;
        const skyGrad = ctx.createLinearGradient(0, 0, 0, 240);
        skyGrad.addColorStop(0, `rgba(246, 214, 152, ${(0.22 * a3).toFixed(3)})`);
        skyGrad.addColorStop(1, 'rgba(246, 214, 152, 0)');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, VIEW_W, 240);
        drawGlow(ctx, lx, ly, 84, 1.0, 0.84, 0.52, 0.32 * a3);
        drawEchoRipples(lx, ly, et - 2.25, a3, 20, 82, '255, 226, 152', 0.9, 2);
        drawCalloutCard(lx, ly, '五更破晓起轿 · 六叔公亲扛前杠', 'dawn', a3, -62);
      }
    } else if (g.chapter === 8) {
      // Beat 1 (0.08s..1.65s): Damp bamboo fortune stick closes the Möbius night loop
      if (et >= 0.08 && et < 1.65) {
        const a1 = Math.min(clamp((et - 0.08) / 0.26, 0, 1), clamp((1.65 - et) / 0.26, 0, 1));
        const sx = (g.nodes.sign ? g.npos('sign').x : 587) - g.camX;
        const sy = 486;
        drawGlow(ctx, sx, sy, 84, 0.62, 0.92, 0.82, 0.3 * a1);
        drawArcStroke(ctx, sx, sy, 26, 0, TAU, `rgba(248, 220, 146, ${(0.82 * a1).toFixed(3)})`, 1.45);
        drawEchoRipples(sx, sy, et - 0.08, a1, 20, 82, '146, 240, 232', 0.88, 2);
        drawCalloutCard(sx, sy, '潮湿竹签闭合 · 一夜因果终圆', 'gold', a1, -60);
      }
      // Beat 2 (1.55s..3.15s): Branching climax — Chen Azao holding ember (Orthodox) vs celadon fireflies dispersing (Dispel)
      if (et >= 1.55 && et < 3.18) {
        const a2 = Math.min(clamp((et - 1.55) / 0.28, 0, 1), clamp((3.18 - et) / 0.28, 0, 1));
        if (g.branch6) {
          const cx = 640 - g.camX;
          const cy = 436;
          drawGlow(ctx, cx, cy, 92, 0.56, 0.88, 0.92, 0.26 * a2);
          if (!g.reducedMotion && !lowFx) {
            const count = g.fxQuality === 'high' ? 16 : 10;
            for (let k = 0; k < count; k++) {
              const ph = posMod((et - 1.55) * 0.58 + k * 0.173, 1.0);
              const px = cx + Math.sin(k * 2.1 + ph * 3.2) * (60 + ph * 140);
              const py = lerp(cy + 40, cy - 170, ph);
              const pa = Math.sin(ph * Math.PI) * 0.72 * a2;
              drawGlow(ctx, px, py, 9, 0.64, 0.94, 0.96, pa);
            }
          }
          drawCalloutCard(cx, cy, '余烬渐凉化萤 · 独赴清晓风中', 'celadon', a2, -64);
        } else {
          const ex = (g.nodes.everlamp ? g.npos('everlamp').x : 255) - g.camX;
          const ey = 436;
          const px = (g.nodes.paperfig ? g.npos('paperfig').x : 825) - g.camX;
          const py = 430;
          const mx = (ex + px) * 0.5;
          drawGlow(ctx, ex, ey, 94, 1.0, 0.82, 0.44, 0.36 * a2);
          drawGlow(ctx, px, py, 80, 1.0, 0.78, 0.42, 0.3 * a2);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(mx, 344, ex, ey);
          ctx.strokeStyle = `rgba(255, 224, 146, ${(0.78 * a2).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          drawCalloutCard(mx, 396, '陈阿灶纸火托香 · 路补全了，回去吧', 'dawn', a2, -32);
        }
      }
      // Beat 3 (et >= 3.05s): Dawn sunrise shafts (Orthodox) vs Pale silver celadon morning parting (Dispel)
      if (et >= 3.05) {
        const a3 = Math.min(clamp((et - 3.05) / 0.32, 0, 1), clamp((endDur - 0.05 - et) / 0.34, 0, 1));
        const cx = 640 - g.camX;
        const cy = 408;
        if (g.branch6) {
          // Pale silver-celadon morning shafts + rising celadon farewell ribbon
          const mistGrad = ctx.createLinearGradient(VIEW_W, 0, 0, VIEW_H);
          mistGrad.addColorStop(0, `rgba(196, 232, 240, ${(0.30 * a3).toFixed(3)})`);
          mistGrad.addColorStop(0.55, `rgba(148, 210, 224, ${(0.12 * a3).toFixed(3)})`);
          mistGrad.addColorStop(1, 'rgba(148, 210, 224, 0)');
          ctx.fillStyle = mistGrad;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          drawGlow(ctx, cx, cy, 110, 0.68, 0.92, 0.96, 0.28 * a3);
          drawCalloutCard(cx, cy, '清晓青烟挥别 · 愿你岁岁见元宵', 'celadon', a3, -64);
        } else {
          // Warm golden dawn rays streaming diagonally across the courtyard
          const sunGrad = ctx.createLinearGradient(VIEW_W * 0.88, 0, VIEW_W * 0.18, VIEW_H * 0.85);
          sunGrad.addColorStop(0, `rgba(255, 228, 152, ${(0.38 * a3).toFixed(3)})`);
          sunGrad.addColorStop(0.5, `rgba(255, 206, 118, ${(0.18 * a3).toFixed(3)})`);
          sunGrad.addColorStop(1, 'rgba(255, 206, 118, 0)');
          ctx.fillStyle = sunGrad;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          drawGlow(ctx, cx, cy, 128, 1.0, 0.86, 0.52, 0.34 * a3);
          drawEchoRipples(cx, cy, et - 3.05, a3, 28, 118, '255, 230, 156', 0.82, 2);
          drawCalloutCard(cx, cy, '破晓金光漫殿 · 归魂睁眼苏醒', 'dawn', a3, -64);
        }
      }
    }

    // Gentle twilight / dawn cross-fade during final 0.95s before Chapter Clear scroll opens
    const veilStart = endDur - 0.95;
    if (et > veilStart) {
      const vt = clamp((et - veilStart) / 0.95, 0, 1);
      if (g.chapter === 8 && !g.branch6) {
        ctx.fillStyle = rgba(0.96, 0.80, 0.46, 0.42 * vt);
      } else if (g.chapter === 8 && g.branch6) {
        ctx.fillStyle = rgba(0.76, 0.88, 0.94, 0.44 * vt);
      } else {
        ctx.fillStyle = rgba(0.02, 0.04, 0.08, 0.68 * vt);
      }
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  // Ch3-Ch8 Ghost Trick Catastrophe Freeze-Frame Overlay & click-to-rewind prompt
  if (g.phase === 'failure' && g.chapter >= 3 && g.failureDramaT >= 0.0) {
    const ft = g.failureDramaT;
    const enter = clamp(ft / 0.28, 0, 1);
    const isCrimson = g.failureTone === 'crimson';
    const fx = clamp(g.failureFocusPos.x - g.camX, 80, VIEW_W - 80);
    const fy = clamp(g.failureFocusPos.y, 120, 480);

    ctx.save();
    // Dramatic crisis vignette focusing the eye onto the catastrophe focal point
    const vig = ctx.createRadialGradient(fx, fy, 74, fx, fy, 680);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(
      1,
      isCrimson
        ? `rgba(48, 8, 12, ${(0.56 * enter).toFixed(3)})`
        : `rgba(8, 22, 30, ${(0.54 * enter).toFixed(3)})`,
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Focal pulse ring around the crisis landmark
    drawGlow(
      ctx,
      fx,
      fy,
      82,
      isCrimson ? 0.94 : 0.44,
      isCrimson ? 0.28 : 0.86,
      isCrimson ? 0.24 : 0.88,
      0.26 * enter,
    );
    if (!g.reducedMotion) {
      for (let k = 0; k < 2; k++) {
        const ph = posMod(ft * 0.88 + k * 0.5, 1.0);
        const rr = lerp(20, 82, ph);
        const ra = Math.sin(ph * Math.PI) * 0.55 * enter;
        drawArcStroke(
          ctx,
          fx,
          fy,
          rr,
          0,
          TAU,
          isCrimson ? `rgba(238, 98, 92, ${ra.toFixed(3)})` : `rgba(138, 236, 232, ${ra.toFixed(3)})`,
          1.45,
        );
      }
    }

    // Crisp zero-pill Xuan-paper catastrophe callout plaque
    if (g.failureCallout) {
      ctx.font = `600 13px ${FONT_FAMILY}`;
      const cw = ctx.measureText(g.failureCallout).width + 20;
      const cbx = clamp(fx - cw * 0.5, 18, VIEW_W - cw - 18);
      const cby = clamp(fy - 64, 52, 488);
      ctx.fillStyle = isCrimson
        ? `rgba(34, 10, 12, ${(0.92 * enter).toFixed(3)})`
        : `rgba(10, 22, 28, ${(0.92 * enter).toFixed(3)})`;
      ctx.fillRect(cbx, cby, cw, 24);
      drawStrokeRect(
        ctx,
        cbx,
        cby,
        cw,
        24,
        isCrimson
          ? `rgba(236, 98, 92, ${(0.86 * enter).toFixed(3)})`
          : `rgba(134, 236, 230, ${(0.84 * enter).toFixed(3)})`,
        1.1,
      );
      textAt(
        ctx,
        cbx + 10,
        cby + 16,
        g.failureCallout,
        13,
        isCrimson ? `rgba(255, 224, 218, ${enter.toFixed(3)})` : `rgba(218, 252, 248, ${enter.toFixed(3)})`,
      );
    }

    // Subtle click-to-rewind prompt once catastrophe freeze settles (>= 0.68s)
    if (ft >= 0.68) {
      const pAlpha = clamp((ft - 0.68) / 0.28, 0, 1);
      const pTxt = '轻点画面 · 逆香回溯至命运节点';
      ctx.font = `600 12px ${FONT_FAMILY}`;
      const pw = ctx.measureText(pTxt).width + 20;
      const px = (VIEW_W - pw) * 0.5;
      const py = 516;
      ctx.fillStyle = `rgba(18, 14, 10, ${(0.88 * pAlpha).toFixed(3)})`;
      ctx.fillRect(px, py, pw, 22);
      drawStrokeRect(ctx, px, py, pw, 22, `rgba(244, 204, 122, ${(0.76 * pAlpha).toFixed(3)})`, 1.0);
      textAt(ctx, px + 10, py + 15, pTxt, 12, `rgba(255, 238, 198, ${pAlpha.toFixed(3)})`);
    }
    ctx.restore();
  }

  // Feathered cinema ink-wash dialogue band (eliminates hard 4-sided RPG dialog box & nested speaker borders)
  {
    const smDlg = clamp(g.spiritMix, 0, 1);
    const hc = g.highContrastSpirit;
    const bandTop = 556;
    const dlgGrad = ctx.createLinearGradient(0, bandTop, 0, VIEW_H);
    dlgGrad.addColorStop(0, 'rgba(4, 8, 15, 0)');
    dlgGrad.addColorStop(
      0.16,
      hc
        ? `rgba(${Math.round(lerp(9, 4, smDlg))}, ${Math.round(lerp(11, 13, smDlg))}, ${Math.round(lerp(17, 21, smDlg))}, 0.94)`
        : `rgba(${Math.round(lerp(13, 6, smDlg))}, ${Math.round(lerp(14, 18, smDlg))}, ${Math.round(lerp(20, 28, smDlg))}, 0.78)`,
    );
    dlgGrad.addColorStop(
      0.42,
      hc
        ? 'rgba(4, 7, 13, 0.97)'
        : `rgba(${Math.round(lerp(10, 5, smDlg))}, ${Math.round(lerp(12, 15, smDlg))}, ${Math.round(lerp(18, 24, smDlg))}, 0.90)`,
    );
    dlgGrad.addColorStop(1, 'rgba(3, 6, 12, 0.96)');
    ctx.fillStyle = dlgGrad;
    ctx.fillRect(0, bandTop, VIEW_W, VIEW_H - bandTop);

    // Single whisper-delicate tapered antique-gold horizon hairline across top of subtitle zone
    const topLine = ctx.createLinearGradient(28, 574, 1252, 574);
    topLine.addColorStop(0, 'rgba(216, 182, 118, 0)');
    topLine.addColorStop(
      0.12,
      hc
        ? smDlg > 0.5
          ? 'rgba(136, 250, 242, 0.82)'
          : 'rgba(244, 212, 138, 0.82)'
        : smDlg > 0.5
          ? 'rgba(116, 224, 216, 0.36)'
          : 'rgba(216, 182, 118, 0.36)',
    );
    topLine.addColorStop(
      0.88,
      hc
        ? smDlg > 0.5
          ? 'rgba(136, 250, 242, 0.82)'
          : 'rgba(244, 212, 138, 0.82)'
        : smDlg > 0.5
          ? 'rgba(116, 224, 216, 0.28)'
          : 'rgba(216, 182, 118, 0.28)',
    );
    topLine.addColorStop(1, 'rgba(216, 182, 118, 0)');
    ctx.fillStyle = topLine;
    ctx.fillRect(28, 574, 1224, hc ? 1.5 : 1.0);
  }

  const portraitFile = resolvePortraitFile(g.speaker);
  const portraitImg = portraitFile ? g.assets.get(portraitFile) : null;
  let contentLeft = 38;

  if (portraitImg && portraitImg.naturalWidth > 0 && portraitImg.naturalHeight > 0) {
    const px = 36;
    const py = 588;
    const pw = 76;
    const ph = 102;
    const isAchengPortrait = (g.speaker || '').includes('阿澄');
    ctx.save();
    ctx.fillStyle =
      g.spirit || isAchengPortrait ? rgba(0.05, 0.12, 0.19, 0.88) : rgba(0.09, 0.08, 0.12, 0.88);
    ctx.fillRect(px, py, pw, ph);
    ctx.beginPath();
    ctx.rect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.clip();

    // Subtle realm halo behind portrait (Ah Cheng gets dual celadon-spirit + warm rising lantern-light reflection)
    if (isAchengPortrait) {
      const pulse = g.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(g.fxTime * 2.1);
      drawGlow(ctx, px + pw * 0.44, py + ph * 0.42, 48, 0.34, 0.9, 0.88, 0.16 + pulse * 0.05);
      drawGlow(ctx, px + pw * 0.82, py + ph * 0.78, 32, 1.0, 0.76, 0.38, 0.17 + pulse * 0.07);
    } else {
      drawGlow(
        ctx,
        px + pw * 0.5,
        py + ph * 0.45,
        44,
        g.spirit ? 0.35 : 0.95,
        g.spirit ? 0.92 : 0.72,
        g.spirit ? 0.88 : 0.38,
        0.14,
      );
    }

    const sw = isAchengPortrait ? portraitImg.naturalWidth * 0.56 : portraitImg.naturalWidth;
    const sx = isAchengPortrait ? portraitImg.naturalWidth * 0.17 : 0;
    const sh = portraitImg.naturalHeight * (isAchengPortrait ? 0.38 : 0.54);
    const sy = portraitImg.naturalHeight * (isAchengPortrait ? 0.04 : 0.02);
    const breathY = g.reducedMotion ? 0 : Math.sin(g.fxTime * 1.8) * 1.6;
    const scale = Math.max(pw / sw, ph / sh) * (isAchengPortrait ? 1.04 : 1.08);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.drawImage(
      portraitImg,
      sx,
      sy,
      sw,
      sh,
      px + (pw - dw) * 0.5,
      py + 2 + breathY,
      dw,
      dh,
    );

    // Whisper-soft rising celadon incense haze & floating golden lantern mote inside Ah Cheng's portrait card
    if (isAchengPortrait && !g.reducedMotion) {
      const mistGrad = ctx.createLinearGradient(px, py + ph * 0.68, px, py + ph);
      mistGrad.addColorStop(0, rgba(0.42, 0.86, 0.84, 0));
      mistGrad.addColorStop(1, rgba(0.32, 0.78, 0.80, 0.24));
      ctx.fillStyle = mistGrad;
      ctx.fillRect(px, py + ph * 0.68, pw, ph * 0.32);

      for (let mi = 0; mi < 3; mi++) {
        const mPhase = ((g.fxTime * (0.34 + mi * 0.08) + mi * 0.37) % 1);
        const mAlpha = Math.sin(mPhase * Math.PI) * 0.55;
        const mx = px + pw * (0.25 + mi * 0.28) + Math.sin(g.fxTime * 1.9 + mi * 2.1) * 4;
        const my = py + ph - 8 - mPhase * (ph * 0.72);
        ctx.fillStyle =
          mi === 2 ? rgba(1.0, 0.84, 0.48, mAlpha) : rgba(0.66, 0.96, 0.94, mAlpha * 0.85);
        ctx.beginPath();
        ctx.arc(mx, my, mi === 2 ? 1.35 : 1.1, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
    // Understated hairline mat border instead of thick gold box
    drawStrokeRect(
      ctx,
      px,
      py,
      pw,
      ph,
      g.spirit || isAchengPortrait ? rgba(0.45, 0.92, 0.88, 0.42) : rgba(0.82, 0.68, 0.44, 0.36),
      1.0,
    );
    contentLeft = 130;
  }

  // Unboxed editorial speaker byline with miniature carved role chop (eliminates loud cyan rectangle)
  const spName = g.speaker || '夜巡';
  const isGhostSpeaker = spName.includes('阿澄') || spName.includes('亡魂');
  const isAnomalySpeaker =
    spName.includes('纸灶') ||
    spName.includes('纸扎') ||
    spName.includes('轿里') ||
    spName.includes('异动') ||
    spName.includes('陈阿灶');
  const isNarrator = spName.includes('提示') || spName.includes('旁白') || spName.includes('夜巡');

  const sealGlyph = isAnomalySpeaker ? '灶' : isGhostSpeaker ? '魂' : isNarrator ? '记' : '人';
  const sealBg = isAnomalySpeaker
    ? 'rgba(148, 34, 28, 0.86)'
    : isGhostSpeaker
      ? 'rgba(18, 80, 88, 0.86)'
      : isNarrator
        ? 'rgba(60, 52, 42, 0.84)'
        : 'rgba(116, 82, 34, 0.86)';
  const sealStroke = isAnomalySpeaker
    ? 'rgba(235, 118, 102, 0.55)'
    : isGhostSpeaker
      ? 'rgba(110, 240, 232, 0.52)'
      : 'rgba(226, 192, 126, 0.52)';
  const nameCol = isAnomalySpeaker
    ? '#ffb4a8'
    : isGhostSpeaker
      ? '#98f7ee'
      : isNarrator
        ? '#d9ccb4'
        : '#f6dda3';

  ctx.font = `18px ${FONT_FAMILY}`;
  const nameW = ctx.measureText(spName).width;

  // Miniature carved identity chop beside unboxed speaker name
  ctx.fillStyle = sealBg;
  ctx.fillRect(contentLeft, 589, 17, 17);
  drawStrokeRect(ctx, contentLeft, 589, 17, 17, sealStroke, 0.8);
  textAt(ctx, contentLeft + 3.2, 601.5, sealGlyph, 11, '#fdf4ea');

  textAt(ctx, contentLeft + 25, 604, spName, 18, nameCol);

  let lineStart = contentLeft + 25 + nameW + 14;
  if (g.textSpeed === 'immersive') {
    const slowLabel = `沉浸慢读 · ${Math.max(8, g.textAppearSpeed)} 字/秒`;
    ctx.font = `12px ${FONT_FAMILY}`;
    textAt(ctx, lineStart, 602, slowLabel, 12, 'rgba(201, 168, 106, 0.78)');
    lineStart += ctx.measureText(slowLabel).width + 14;
  }
  if (lineStart < 1180) {
    const lineGrad = ctx.createLinearGradient(lineStart, 598, 1236, 598);
    lineGrad.addColorStop(0, g.spirit ? 'rgba(98, 235, 224, 0.22)' : 'rgba(216, 180, 110, 0.22)');
    lineGrad.addColorStop(1, 'rgba(216, 180, 110, 0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(lineStart, 598);
    ctx.lineTo(1236, 598);
    ctx.stroke();
  }

  const isLargeFont = g.fontScale === 'large';
  const fontSize = isLargeFont ? 21 : 18;
  const lineStep = isLargeFont ? 27 : 25;
  const wrapCols = portraitImg ? (isLargeFont ? 46 : 56) : isLargeFont ? 51 : 61;
  const shownInt = Math.max(0, Math.floor(g.dialogueShown));
  const shownFrac = clamp(g.dialogueShown - shownInt, 0, 1);
  const visibleText = g.dialogue.slice(0, shownInt);
  const lines = wrapLine(visibleText, wrapCols);

  // Subtle《乌合之众》-style emotional micro-jolt on urgent/twist dialogue beats
  let emoJoltX = 0;
  let emoJoltY = 0;
  if (
    !g.reducedMotion &&
    g.dialoguePulseT >= 0 &&
    g.dialoguePulseT < 0.72 &&
    (g.dialogueEmotion === 'urgent' || g.dialogueEmotion === 'twist')
  ) {
    const decay = 1 - g.dialoguePulseT / 0.72;
    const amp = g.dialogueEmotion === 'twist' ? 2.4 : 1.75;
    emoJoltX = Math.sin(g.dialoguePulseT * 46) * amp * decay;
    emoJoltY = Math.cos(g.dialoguePulseT * 38) * (amp * 0.55) * decay;
  }

  // Inline semantic accenting: 「spoken quote」 & 【key causal cue】 render with breathing tonal tint
  // Also underline clickable Chaoshan folklore terms and record their screen-space hit rects.
  g.dialogueTermHits.length = 0;
  const activeTermStrings =
    g.dialogue && ['tutorial', 'explore', 'playing', 'failure'].includes(g.phase) && !g.paused
      ? SORTED_FOLKLORE_TERMS.filter((term) => g.dialogue.includes(term))
      : [];

  let inQuote = false;
  let inBracket = false;
  const quoteColor = g.spirit ? '#b4faf4' : '#fde7b2';
  const bracketColor = g.spirit ? '#92f4ea' : '#f2cf84';
  const baseTextColor = g.dialogueEmotion === 'twist' ? '#fff7e8' : '#f8fafc';
  ctx.font = `${fontSize}px ${FONT_FAMILY}`;
  for (let i = 0; i < Math.min(lines.length, 3); i++) {
    const lineStr = lines[i];
    const lineStartX = contentLeft + 2 + emoJoltX;
    let runX = lineStartX;
    const runY = 636 + i * lineStep + emoJoltY;
    let seg = '';
    let segColor = inBracket ? bracketColor : inQuote ? quoteColor : baseTextColor;
    const flushSeg = () => {
      if (!seg) return;
      textAt(ctx, runX, runY, seg, fontSize, segColor);
      ctx.font = `${fontSize}px ${FONT_FAMILY}`;
      runX += ctx.measureText(seg).width;
      seg = '';
    };
    for (let ci = 0; ci < lineStr.length; ci++) {
      const ch = lineStr[ci];
      if (ch === '「') {
        flushSeg();
        inQuote = true;
        segColor = inBracket ? bracketColor : quoteColor;
        seg += ch;
      } else if (ch === '」') {
        seg += ch;
        flushSeg();
        inQuote = false;
        segColor = inBracket ? bracketColor : baseTextColor;
      } else if (ch === '【') {
        flushSeg();
        inBracket = true;
        segColor = bracketColor;
        seg += ch;
      } else if (ch === '】') {
        seg += ch;
        flushSeg();
        inBracket = false;
        segColor = inQuote ? quoteColor : baseTextColor;
      } else {
        seg += ch;
      }
    }
    flushSeg();

    // Subtle antique-gold dotted underlines & hit-boxes for Chaoshan folklore terms in this visible line
    if (activeTermStrings.length > 0 && lineStr.length > 0) {
      ctx.font = `${fontSize}px ${FONT_FAMILY}`;
      const claimedRanges: Array<[number, number]> = [];
      for (const term of activeTermStrings) {
        let searchFrom = 0;
        while (searchFrom < lineStr.length) {
          const idx = lineStr.indexOf(term, searchFrom);
          if (idx === -1) break;
          const endIdx = idx + term.length;
          searchFrom = endIdx;
          const overlaps = claimedRanges.some(([s, e]) => idx < e && endIdx > s);
          if (overlaps) continue;
          claimedRanges.push([idx, endIdx]);

          const prefixW = ctx.measureText(lineStr.slice(0, idx)).width;
          const termW = ctx.measureText(term).width;
          const tx = lineStartX + prefixW;
          const isHovered = g.hoveredDialogueTerm === term;

          g.dialogueTermHits.push({
            term,
            x: tx - 3,
            y: runY - fontSize + 1,
            w: termW + 6,
            h: fontSize + 8,
          });

          ctx.save();
          if (isHovered) {
            ctx.fillStyle = g.spirit
              ? 'rgba(116, 240, 232, 0.14)'
              : 'rgba(226, 188, 114, 0.16)';
            ctx.fillRect(tx - 2, runY - fontSize + 3, termW + 4, fontSize + 3);
          }
          ctx.strokeStyle = isHovered
            ? g.spirit
              ? 'rgba(164, 252, 246, 0.96)'
              : 'rgba(255, 224, 152, 0.96)'
            : g.spirit
              ? 'rgba(134, 236, 228, 0.62)'
              : 'rgba(226, 190, 120, 0.68)';
          ctx.lineWidth = isHovered ? 1.35 : 1.05;
          if (!isHovered) ctx.setLineDash([2.5, 2.5]);
          ctx.beginPath();
          ctx.moveTo(tx, runY + 4.5);
          ctx.lineTo(tx + termW, runY + 4.5);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  // Ink-bloom soft fade-in for the currently emerging character during immersive / slow reading
  if (
    g.isDialogueTyping() &&
    (g.textSpeed === 'immersive' || g.textSpeed === 'slow') &&
    shownFrac > 0.05 &&
    shownInt < g.dialogue.length
  ) {
    const nextChar = g.dialogue[shownInt];
    const lineIdx = Math.floor(shownInt / wrapCols);
    if (nextChar && lineIdx < 3) {
      const prefix = lines[lineIdx] ?? '';
      ctx.font = `${fontSize}px ${FONT_FAMILY}`;
      const pxOffset = ctx.measureText(prefix).width;
      const inkAlpha = clamp(shownFrac * 1.15, 0.12, 0.96);
      textAt(
        ctx,
        contentLeft + 2 + pxOffset,
        636 + lineIdx * lineStep,
        nextChar,
        fontSize,
        g.textSpeed === 'immersive'
          ? rgba(0.86, 0.97, 0.95, inkAlpha)
          : rgba(0.97, 0.98, 0.99, inkAlpha),
      );
    }
  }

  if (g.isDialogueTyping()) {
    textAt(ctx, 1134, 696, '点击 / 空格 补全 ▸', 13, '#9fb5c9');
  } else if (g.dialogue.length > 0) {
    const caretDy = g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.4) * 2.2;
    const caretGlow = g.reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(g.fxTime * 3.4);
    textAt(ctx, 1234, 695 + caretDy, '◆', 13, rgba(0.88, 0.74, 0.46, caretGlow));
  }

  // Ch1 Ghost-Trick Tragedy Aftermath Cues (灯架已塌残局标注 + 香炉点香回溯导引)
  if (g.isCh1Aftermath() && g.nodes.incense) {
    const inc = g.npos('incense');
    const incX = inc.x - g.camX;
    const incY = inc.y;
    const pulse = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 3.4);
    const bob = g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.2) * 2.5;
    ctx.save();
    // 1. Quiet aftermath marker above the collapsed bamboo frame & buried Adi
    const wrX = 1020 - g.camX;
    const wrY = 468;
    const wrText = '灯架已塌 · 阿弟被压';
    ctx.font = `12px ${FONT_FAMILY}`;
    const wrW = ctx.measureText(wrText).width + 18;
    ctx.fillStyle = 'rgba(18, 12, 16, 0.78)';
    ctx.fillRect(wrX - wrW * 0.5, wrY - 11, wrW, 22);
    drawStrokeRect(ctx, wrX - wrW * 0.5, wrY - 11, wrW, 22, 'rgba(224, 134, 118, 0.58)', 1.0);
    textAt(ctx, wrX - wrW * 0.5 + 9, wrY + 4, wrText, 12, 'rgba(248, 212, 198, 0.92)');

    // 1b. Frozen-in-time rescue voice echoes anchored tightly above Miaozhu, Ayong & Xiaoying's rendered heads
    const frozenEchoes: Array<{
      cid: 'xiaoying' | 'ayong' | 'miaozhu';
      text: string;
      headOffsetY: number;
      dx: number;
    }> = [
      { cid: 'miaozhu', text: '庙祝：「阿弟！莫慌，阿伯来了！」', headOffsetY: 204, dx: -44 },
      { cid: 'ayong', text: '阿勇：「扛住横竹！把人先拖出来！」', headOffsetY: 228, dx: 2 },
      { cid: 'xiaoying', text: '小英：「快搭把手！架子压太死了！」', headOffsetY: 166, dx: 44 },
    ];
    ctx.font = `600 11.5px ${FONT_FAMILY}`;
    for (let i = 0; i < frozenEchoes.length; i++) {
      const fe = frozenEchoes[i];
      const p = g.npcPos[fe.cid];
      if (!p) continue;
      const sx = p.x - g.camX + fe.dx;
      const charOff = g.charGroundOffset(fe.cid) ?? 0;
      const footY = Math.min(g.groundBaselineY(p.x) + charOff, 598);
      const sy = footY - fe.headOffsetY;
      if (sx < -80 || sx > VIEW_W + 80) continue;
      const ew = ctx.measureText(fe.text).width + 18;
      const ex = clamp(sx - ew * 0.5, 16, VIEW_W - ew - 16);
      const ey = clamp(sy - 12, 68, 435);
      const ptrX = clamp(
        p.x - g.camX + (fe.cid === 'xiaoying' ? 18 : fe.cid === 'ayong' ? 12 : 10),
        ex + 12,
        ex + ew - 12,
      );
      ctx.fillStyle = 'rgba(12, 19, 28, 0.84)';
      ctx.fillRect(ex, ey, ew, 23);
      drawStrokeRect(ctx, ex, ey, ew, 23, 'rgba(148, 214, 218, 0.46)', 1.0);
      drawLine(ctx, ex + 3, ey + 1.5, ex + ew - 3, ey + 1.5, 'rgba(232, 132, 112, 0.78)', 1.6);
      ctx.fillStyle = 'rgba(12, 19, 28, 0.84)';
      ctx.beginPath();
      ctx.moveTo(ptrX - 4, ey + 23);
      ctx.lineTo(ptrX + 4, ey + 23);
      ctx.lineTo(ptrX, ey + 28);
      ctx.closePath();
      ctx.fill();
      textAt(ctx, ex + 9, ey + 15.5, fe.text, 11.5, 'rgba(238, 242, 238, 0.92)');
    }

    // 1c. Warm-amber return silk arc when an aftermath clue has been recorded (1-hop return to incense censer)
    if (
      g.phase === 'explore' &&
      g.spirit &&
      g.nodes.lantern &&
      Boolean(g.ch1AftermathMemory.lantern || g.ch1AftermathMemory.horse || g.ch1AftermathMemory.palanquin)
    ) {
      const lp = g.npos('lantern');
      const lx = lp.x - g.camX;
      const ly = lp.y - 16;
      const midX = (lx + incX) * 0.5;
      const midY = Math.min(ly, incY) - 118;
      const silkGrad = ctx.createLinearGradient(lx, ly, incX, incY - 18);
      silkGrad.addColorStop(0, `rgba(246, 210, 132, ${(0.28 * pulse).toFixed(3)})`);
      silkGrad.addColorStop(0.5, `rgba(255, 224, 152, ${(0.52 * pulse).toFixed(3)})`);
      silkGrad.addColorStop(1, `rgba(126, 242, 232, ${(0.62 * pulse).toFixed(3)})`);
      ctx.strokeStyle = silkGrad;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(midX, midY, incX, incY - 18);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Two-step censer visual progression: Step 1 ('按 E 试探香炉') -> Step 2 (vermilion '溯' seal + reverse smoke wisps)
    if (g.phase === 'tutorial') {
      const tagText = '按 E · 试探香炉火星';
      ctx.font = `600 12.5px ${FONT_FAMILY}`;
      const tw = ctx.measureText(tagText).width + 20;
      const tx = clamp(incX - tw * 0.5, 22, VIEW_W - tw - 22);
      const ty = incY - 74 + bob;
      drawGlow(ctx, incX, incY - 22, 38 * pulse, 0.46, 0.94, 0.88, 0.2 * pulse);
      ctx.fillStyle = 'rgba(12, 22, 28, 0.88)';
      ctx.fillRect(tx, ty - 12, tw, 24);
      drawStrokeRect(ctx, tx, ty - 12, tw, 24, `rgba(126, 238, 228, ${(0.64 + 0.24 * pulse).toFixed(3)})`, 1.15);
      ctx.fillStyle = `rgba(126, 238, 228, ${(0.82 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(incX - 4.5, ty + 12);
      ctx.lineTo(incX + 4.5, ty + 12);
      ctx.lineTo(incX, ty + 17.5);
      ctx.closePath();
      ctx.fill();
      textAt(ctx, tx + 10, ty + 4.5, tagText, 12.5, '#d6fcf7');
    } else if (g.phase === 'explore') {
      const tagText = '再按 E / F · 逆香回溯一炷香前';
      ctx.font = `600 13px ${FONT_FAMILY}`;
      const tw = ctx.measureText(tagText).width + 44;
      const tx = clamp(incX - tw * 0.5, 22, VIEW_W - tw - 22);
      const ty = incY - 78 + bob;
      drawGlow(ctx, incX, incY - 22, 50 * pulse, 1.0, 0.78, 0.36, 0.26 * pulse);
      if (!g.reducedMotion && g.fxQuality !== 'low') {
        for (let sk = 0; sk < 3; sk++) {
          const ph = posMod(g.fxTime * 0.55 + sk * 0.33, 1.0);
          const sx = incX + Math.sin(ph * 6.0 + sk * 2.1) * (8 - ph * 5);
          const sy = incY - 56 + ph * 34;
          const sa = Math.sin(ph * Math.PI) * 0.42;
          drawCircleFill(ctx, sx, sy, 2.0 + (1 - ph) * 1.4, rgba(1.0, 0.88, 0.56, sa));
        }
      }
      ctx.fillStyle = 'rgba(30, 21, 11, 0.92)';
      ctx.fillRect(tx, ty - 14, tw, 28);
      drawStrokeRect(ctx, tx, ty - 14, tw, 28, `rgba(246, 210, 132, ${(0.74 + 0.22 * pulse).toFixed(3)})`, 1.3);
      drawVermilionSeal(ctx, tx + 16, ty, 19, '溯', 0.95, 1.0);
      ctx.fillStyle = `rgba(246, 210, 132, ${(0.85 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(incX - 5, ty + 14);
      ctx.lineTo(incX + 5, ty + 14);
      ctx.lineTo(incX, ty + 20);
      ctx.closePath();
      ctx.fill();
      textAt(ctx, tx + 32, ty + 5, tagText, 13, '#fff3cf');
    }
    ctx.restore();
  }

  // Ch2 Onboarding & Earth-God Censer Ignition Cues ('轻晃轿铃' -> '点第二炷香')
  if (g.chapter === 2 && (g.phase === 'tutorial' || g.phase === 'explore')) {
    const pulse2 = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 3.4);
    const bob2 = g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.2) * 2.5;
    if (g.phase === 'tutorial' && g.nodes.palanquin && g.current === 'palanquin') {
      const pal = g.npos('palanquin');
      const px = pal.x - g.camX;
      const py = pal.y;
      if (px > -120 && px < VIEW_W + 120) {
        ctx.save();
        const tagText = '按 E · 轻晃轿铃试探回音';
        ctx.font = `600 12.5px ${FONT_FAMILY}`;
        const tw = ctx.measureText(tagText).width + 20;
        const tx = clamp(px - tw * 0.5, 22, VIEW_W - tw - 22);
        const ty = py - 88 + bob2;
        drawGlow(ctx, px, py - 24, 38 * pulse2, 0.46, 0.94, 0.88, 0.2 * pulse2);
        ctx.fillStyle = 'rgba(12, 22, 28, 0.88)';
        ctx.fillRect(tx, ty - 12, tw, 24);
        drawStrokeRect(ctx, tx, ty - 12, tw, 24, `rgba(126, 238, 228, ${(0.64 + 0.24 * pulse2).toFixed(3)})`, 1.15);
        textAt(ctx, tx + 10, ty + 4.5, tagText, 12.5, '#d6fcf7');
        ctx.restore();
      }
    } else if (g.phase === 'explore' && g.nodes.censer) {
      const cen = g.npos('censer');
      const cx = cen.x - g.camX;
      const cy = cen.y;
      if (cx > -140 && cx < VIEW_W + 140) {
        ctx.save();
        const tagText = '按 E 或 F · 点第二炷香';
        ctx.font = `600 13px ${FONT_FAMILY}`;
        const tw = ctx.measureText(tagText).width + 44;
        const tx = clamp(cx - tw * 0.5, 22, VIEW_W - tw - 22);
        const ty = cy - 74 + bob2;
        drawGlow(ctx, cx, cy - 20, 48 * pulse2, 1.0, 0.78, 0.36, 0.24 * pulse2);
        ctx.fillStyle = 'rgba(30, 21, 11, 0.92)';
        ctx.fillRect(tx, ty - 14, tw, 28);
        drawStrokeRect(ctx, tx, ty - 14, tw, 28, `rgba(246, 210, 132, ${(0.74 + 0.22 * pulse2).toFixed(3)})`, 1.3);
        drawVermilionSeal(ctx, tx + 16, ty, 19, '香', 0.95, 1.0);
        ctx.fillStyle = `rgba(246, 210, 132, ${(0.85 * pulse2).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(cx - 5, ty + 14);
        ctx.lineTo(cx + 5, ty + 14);
        ctx.lineTo(cx, ty + 20);
        ctx.closePath();
        ctx.fill();
        textAt(ctx, tx + 32, ty + 5, tagText, 13, '#fff3cf');
        ctx.restore();
      }
    }
  }

  // Ch3-Ch8 Explore-Phase Incense / Lamp Ignition Floating Badges
  if (g.chapter >= 3 && g.phase === 'explore') {
    const exploreBadgeSpec: Record<number, { id: string; text: string; seal: string }> = {
      3: { id: 'hallcenser', text: '按 E 或 F · 点第三炷香', seal: '香' },
      4: { id: 'shrine', text: '按 E 或 F · 点过桥香', seal: '香' },
      5: { id: 'minisedan', text: '按 E 或 F · 逆燃溯影香', seal: '溯' },
      6: { id: 'everlamp', text: '按 E 或 F · 点守宫香', seal: '灯' },
      7: { id: 'candle', text: '按 E 或 F · 点双魂香', seal: '魂' },
      8: { id: 'everlamp', text: '按 E 或 F · 点破晓香', seal: '晓' },
    };
    const spec = exploreBadgeSpec[g.chapter];
    if (spec && g.nodes[spec.id]) {
      const pulseN = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 3.4);
      const bobN = g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.2) * 2.5;
      const vp = g.npos(spec.id);
      const vx = vp.x - g.camX;
      const vy = vp.y;
      if (vx > -160 && vx < VIEW_W + 160) {
        ctx.save();
        ctx.font = `600 13px ${FONT_FAMILY}`;
        const tw = ctx.measureText(spec.text).width + 44;
        const tx = clamp(vx - tw * 0.5, 22, VIEW_W - tw - 22);
        const ty = vy - 74 + bobN;
        drawGlow(ctx, vx, vy - 20, 48 * pulseN, 1.0, 0.78, 0.36, 0.24 * pulseN);
        ctx.fillStyle = 'rgba(30, 21, 11, 0.92)';
        ctx.fillRect(tx, ty - 14, tw, 28);
        drawStrokeRect(ctx, tx, ty - 14, tw, 28, `rgba(246, 210, 132, ${(0.74 + 0.22 * pulseN).toFixed(3)})`, 1.3);
        drawVermilionSeal(ctx, tx + 16, ty, 19, spec.seal, 0.95, 1.0);
        ctx.fillStyle = `rgba(246, 210, 132, ${(0.85 * pulseN).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(vx - 5, ty + 14);
        ctx.lineTo(vx + 5, ty + 14);
        ctx.lineTo(vx, ty + 20);
        ctx.closePath();
        ctx.fill();
        textAt(ctx, tx + 32, ty + 5, spec.text, 13, '#fff3cf');
        ctx.restore();
      }
    }
  }

  // Ch1 Dramatic Reverse-Time Rewind Spectacle ('逆香回溯 · 一炷香前')
  if (g.chapter === 1 && g.ch1RewindT >= 0.0 && g.ch1RewindT < 1.0) {
    const rt = g.ch1RewindT;
    const env = Math.sin(rt * Math.PI);
    const enter = clamp(rt / 0.2, 0, 1);
    const exit = clamp((1 - rt) / 0.28, 0, 1);
    const bannerA = Math.min(enter, exit);
    const inc = g.nodes.incense ? g.npos('incense') : { x: 190, y: 490 };
    const ix = inc.x - g.camX;
    const iy = inc.y - 26;
    ctx.save();
    // 1. Subtle golden-indigo time-reversal rim & sweeping incense smoke ribbon from censer to bamboo frame
    const revVig = ctx.createRadialGradient(ix, iy, 60, VIEW_W * 0.55, 340, VIEW_W * 0.85);
    revVig.addColorStop(0, `rgba(255, 220, 132, ${(0.18 * env).toFixed(3)})`);
    revVig.addColorStop(0.55, `rgba(74, 198, 196, ${(0.14 * env).toFixed(3)})`);
    revVig.addColorStop(1, `rgba(10, 16, 26, ${(0.42 * env).toFixed(3)})`);
    ctx.fillStyle = revVig;
    ctx.fillRect(0, 0, VIEW_W, 568);

    // Reverse incense ribbon sweeping from collapsed archway back into the censer
    ctx.strokeStyle = `rgba(255, 224, 146, ${(0.62 * env).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.bezierCurveTo(
      ix + 240,
      iy - 160 - rt * 40,
      780,
      240 + Math.sin(rt * Math.PI * 2) * 32,
      1035 - g.camX,
      360 + (1 - rt) * 140,
    );
    ctx.stroke();

    // Reverse-rising golden incense sparks across the courtyard
    if (!g.reducedMotion && g.fxQuality !== 'low') {
      for (let i = 0; i < 18; i++) {
        const px = posMod(ix + i * 64 + Math.sin(rt * 7 + i * 1.9) * 26, VIEW_W);
        const py = posMod(540 - (rt * 380 + i * 31), 540);
        const pa = (0.35 + 0.45 * Math.sin(rt * Math.PI + i)) * env;
        drawCircleFill(ctx, px, py, 1.8 + (i % 3) * 0.8, `rgba(255, 232, 164, ${clamp(pa, 0, 1).toFixed(3)})`);
      }
    }

    // 2. Xuan-ink & gold calligraphic rewind stamp
    if (bannerA > 0.02) {
      const bandY = 236;
      const bandH = 104;
      const bg = ctx.createLinearGradient(0, bandY - bandH * 0.5, 0, bandY + bandH * 0.5);
      bg.addColorStop(0, 'rgba(12, 14, 22, 0)');
      bg.addColorStop(0.24, `rgba(14, 16, 24, ${(0.76 * bannerA).toFixed(3)})`);
      bg.addColorStop(0.76, `rgba(14, 16, 24, ${(0.76 * bannerA).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(12, 14, 22, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, bandY - bandH * 0.5, VIEW_W, bandH);

      const title = '逆 香 回 溯';
      ctx.font = `34px ${FONT_FAMILY}`;
      const tw = ctx.measureText(title).width;
      const hx = (VIEW_W - tw) * 0.5 - 20;
      const hy = bandY - 4;
      textAt(ctx, hx + 2, hy + 2, title, 34, `rgba(4, 6, 10, ${(0.72 * bannerA).toFixed(3)})`);
      textAt(ctx, hx, hy, title, 34, rgba(1.0, 0.93, 0.74, bannerA));
      drawVermilionSeal(ctx, hx + tw + 28, hy - 12, 28, '溯', bannerA, lerp(1.22, 1.0, enter));

      const sub = '香烟倒卷 · 回到「一炷香前」，灯架尚未倒塌';
      ctx.font = `15px ${FONT_FAMILY}`;
      const sw = ctx.measureText(sub).width;
      textAt(ctx, (VIEW_W - sw) * 0.5, bandY + 28, sub, 15, rgba(0.68, 0.95, 0.92, bannerA));
    }
    ctx.restore();
  }

  // Ch1 Oil-Paper Umbrella Charge-Up + Magnetic Spirit-Light Interference + Wind-Glide Wake & Shelter Callouts
  if (g.chapter === 1 && g.nodes.umbrella && g.nodes.loudspeaker && g.ch1RewindT < 0) {
    const up = g.npos('umbrella');
    const lp = g.npos('loudspeaker');
    const ux = up.x - g.camX;
    const uy = up.y;
    const lx = lp.x - g.camX;
    const ly = lp.y;
    const inter = clamp(g.ch1LoudspeakerInterference, 0, 1);
    const charge = clamp(g.ch1UmbrellaChargeT, 0, 1);

    // 1. Subtle Magnetic Spirit-Light Interference around Loudspeaker & Courtyard Flux Arcs
    if (inter > 0.03 && g.phase !== 'failure') {
      ctx.save();
      const waveT = g.reducedMotion ? 0.5 : g.fxTime;
      const hornX = lx + 4;
      const hornY = ly - 10;

      // (a) Soft celadon-indigo spirit interference aura around the megaphone coil
      drawGlow(ctx, hornX, hornY, 26 + inter * 30, 0.38, 0.92, 0.90, 0.16 * inter);

      // (b) Fine concentric oscillating spirit-light interference ripples around loudspeaker
      const ringCount = g.fxQuality === 'low' ? 2 : 3;
      for (let ri = 0; ri < ringCount; ri++) {
        const phase = g.reducedMotion ? (ri + 0.5) / ringCount : (waveT * (0.95 + inter * 0.9) + ri / ringCount) % 1;
        const rr = 14 + phase * (28 + inter * 26);
        const ra = Math.sin(phase * Math.PI) * (0.26 + inter * 0.42);
        const jitter = g.reducedMotion ? 0 : Math.sin(waveT * 24 + ri * 2.1) * inter * 2.2;
        ctx.strokeStyle =
          ri === 0
            ? `rgba(128, 248, 240, ${ra.toFixed(3)})`
            : `rgba(176, 224, 255, ${(ra * 0.78).toFixed(3)})`;
        ctx.lineWidth = 1.0 + inter * 0.8;
        ctx.setLineDash(ri % 2 === 0 ? [5, 4] : [3, 5]);
        ctx.beginPath();
        ctx.ellipse(hornX + jitter, hornY, rr, rr * 0.64, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // (c) Delicate fine static interference ticks flickering tight around the horn mouth
      if (!g.reducedMotion) {
        const tickCount = g.fxQuality === 'low' ? 3 : 6;
        for (let ti = 0; ti < tickCount; ti++) {
          const ang = (ti / tickCount) * Math.PI * 2 + waveT * (2.6 + inter * 3.4);
          const blink = 0.5 + 0.5 * Math.sin(waveT * 19.0 + ti * 2.7);
          const r0 = 10 + (ti % 2) * 4;
          const r1 = r0 + 5 + inter * 11 * blink;
          ctx.strokeStyle =
            ti % 2 === 0
              ? `rgba(146, 252, 244, ${(0.28 + 0.54 * inter * blink).toFixed(3)})`
              : `rgba(255, 228, 158, ${(0.22 + 0.48 * inter * blink).toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(hornX + Math.cos(ang) * r0, hornY + Math.sin(ang) * r0 * 0.75);
          ctx.lineTo(hornX + Math.cos(ang) * r1, hornY + Math.sin(ang) * r1 * 0.75);
          ctx.stroke();
        }
      }

      // (d) Delicate curved magnetic flux lines bridging umbrella <-> loudspeaker during possession & charge-up
      if (!g.flags.umbrella && (g.current === 'umbrella' || charge > 0.02)) {
        const fluxAlpha = clamp(0.14 + inter * 0.46 + charge * 0.25, 0, 0.78);
        const arcCount = g.fxQuality === 'low' ? 1 : 2;
        ctx.lineCap = 'round';
        for (let ai = 0; ai < arcCount; ai++) {
          const bow = (ai === 0 ? -34 : 20) - charge * 12;
          const midX = (ux + hornX) * 0.5;
          const midY = (uy + hornY) * 0.5 + bow;
          const fluxGrad = ctx.createLinearGradient(ux, uy, hornX, hornY);
          fluxGrad.addColorStop(0, `rgba(255, 214, 134, ${(fluxAlpha * 0.85).toFixed(3)})`);
          fluxGrad.addColorStop(0.5, `rgba(116, 246, 238, ${fluxAlpha.toFixed(3)})`);
          fluxGrad.addColorStop(1, `rgba(168, 230, 255, ${(fluxAlpha * 0.95).toFixed(3)})`);
          ctx.strokeStyle = fluxGrad;
          ctx.lineWidth = 1.15 + charge * 1.15;
          ctx.setLineDash([4, 7]);
          ctx.beginPath();
          ctx.moveTo(ux + 12, uy - 12);
          ctx.quadraticCurveTo(midX, midY, hornX - 10, hornY);
          ctx.stroke();

          // Tiny travelling spirit-light magnetic motes along the field line
          if (!g.reducedMotion) {
            const moteCount = charge > 0.05 ? 3 : 2;
            for (let mi = 0; mi < moteCount; mi++) {
              const u = (((waveT * (0.65 + charge * 1.35) + mi / moteCount + ai * 0.37) % 1) + 1) % 1;
              const omt = 1 - u;
              const mx = omt * omt * (ux + 12) + 2 * omt * u * midX + u * u * (hornX - 10);
              const my = omt * omt * (uy - 12) + 2 * omt * u * midY + u * u * hornY;
              const mAlpha = Math.sin(u * Math.PI) * (0.45 + charge * 0.55);
              ctx.fillStyle = `rgba(176, 255, 248, ${mAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(mx, my, 1.8 + charge * 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.setLineDash([]);
      }

      // (e) Crisp expanding magnetic discharge ring right when full charge snaps the umbrella open
      if (g.ch1MagneticDischargeT >= 0.0 && !g.reducedMotion) {
        const dtNorm = clamp(g.ch1MagneticDischargeT, 0, 1);
        const burstR = 16 + dtNorm * 78;
        const burstA = (1 - dtNorm) * (1 - dtNorm) * 0.85;
        ctx.strokeStyle = `rgba(154, 255, 244, ${burstA.toFixed(3)})`;
        ctx.lineWidth = 2.6 * (1 - dtNorm * 0.6);
        ctx.beginPath();
        ctx.arc(hornX, hornY, burstR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Umbrella Charge-Up Radial Ring & Converging Wind-Spirit Filaments
    if (charge > 0.01 && !g.flags.umbrella && g.phase !== 'failure') {
      ctx.save();
      const ringY = uy - 12;
      const ringR = 34 + Math.sin(charge * Math.PI) * 5;
      drawGlow(ctx, ux, ringY, 44 + charge * 22, 0.45, 0.94, 0.90, 0.14 + charge * 0.22);

      // Subtle background track
      ctx.strokeStyle = 'rgba(20, 38, 44, 0.65)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(ux, ringY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Active celadon-to-gold charge arc
      const startAng = -Math.PI * 0.5;
      const endAng = startAng + charge * Math.PI * 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = charge > 0.78 ? 'rgba(255, 224, 138, 0.96)' : 'rgba(118, 248, 238, 0.94)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ux, ringY, ringR, startAng, endAng);
      ctx.stroke();

      // Converging inward wind-spirit wisps while charging
      if (!g.reducedMotion) {
        for (let si = 0; si < 4; si++) {
          const sp = ((g.fxTime * 1.9 + si * 0.25) % 1);
          const ang = si * Math.PI * 0.5 + g.fxTime * (2.2 + charge * 2.4);
          const rOuter = ringR + 22 * (1 - sp);
          const rInner = ringR - 6 * sp;
          ctx.strokeStyle = `rgba(176, 252, 244, ${(Math.sin(sp * Math.PI) * (0.45 + charge * 0.45)).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ux + Math.cos(ang) * rOuter, ringY + Math.sin(ang) * rOuter);
          ctx.lineTo(ux + Math.cos(ang + 0.35) * rInner, ringY + Math.sin(ang + 0.35) * rInner);
          ctx.stroke();
        }
      }

      // Crisp charge percentage badge above umbrella
      const pct = Math.min(100, Math.round(charge * 100));
      const cTxt = `蓄力聚风 · ${pct}%`;
      ctx.font = `600 12px ${FONT_FAMILY}`;
      const cw = ctx.measureText(cTxt).width + 16;
      const cTagX = clamp(ux - cw * 0.5, 18, VIEW_W - cw - 18);
      const cTagY = uy - 62;
      ctx.fillStyle = 'rgba(14, 30, 34, 0.90)';
      ctx.fillRect(cTagX, cTagY - 10, cw, 21);
      drawStrokeRect(
        ctx,
        cTagX,
        cTagY - 10,
        cw,
        21,
        charge > 0.78 ? 'rgba(255, 218, 128, 0.92)' : 'rgba(126, 244, 234, 0.86)',
        1.25,
      );
      textAt(ctx, cTagX + 8, cTagY + 4, cTxt, 12, charge > 0.78 ? '#fff0c2' : '#d2fcf6');
      ctx.restore();
    }

    // 3. Breezy wind-gust ribbons trailing behind the umbrella while it glides across the wet courtyard
    if (g.ch1UmbrellaGlideT >= 0.0 && !g.reducedMotion) {
      const u = clamp(g.ch1UmbrellaGlideT, 0, 1);
      const env = Math.sin(u * Math.PI);
      const liftY = env * 26.0;
      ctx.save();
      ctx.lineCap = 'round';
      for (let wi = 0; wi < 4; wi++) {
        const yOff = -26 + wi * 16;
        const trailLen = (58 + wi * 20) * (0.55 + 0.45 * env);
        const sx = ux - 18 - wi * 8;
        const sy = uy - liftY + yOff;
        const grad = ctx.createLinearGradient(sx, sy, sx - trailLen, sy + 6);
        grad.addColorStop(0, `rgba(186, 242, 238, ${(0.52 * env).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(186, 242, 238, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = wi === 1 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx - trailLen * 0.5, sy - 6 + Math.sin(u * 12 + wi) * 4, sx - trailLen, sy + 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Exposed megaphone damp rain-sputter sparks before the umbrella shelters it
    if (!g.flags.umbrella && !g.spirit && !g.reducedMotion && g.phase !== 'failure') {
      const cycle = (g.livingClock * 1.45) % 1.0;
      if (cycle < 0.22) {
        const spAlpha = Math.sin((cycle / 0.22) * Math.PI);
        ctx.save();
        drawGlow(ctx, lx + 4, ly - 12, 18, 0.55, 0.85, 1.0, 0.24 * spAlpha);
        ctx.strokeStyle = `rgba(176, 234, 255, ${(0.82 * spAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        for (let si = 0; si < 3; si++) {
          const ang = -2.3 + si * 0.75 + Math.sin(g.livingClock * 9 + si) * 0.25;
          const r0 = 5;
          const r1 = 12 + (si % 2) * 5;
          ctx.beginPath();
          ctx.moveTo(lx + 4 + Math.cos(ang) * r0, ly - 12 + Math.sin(ang) * r0);
          ctx.lineTo(lx + 4 + Math.cos(ang) * r1, ly - 12 + Math.sin(ang) * r1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 5. Contextual diegetic callouts when focusing on the umbrella <-> loudspeaker interaction
    if (g.phase === 'playing') {
      const inspectGap =
        !g.flags.umbrella &&
        (g.current === 'umbrella' ||
          (g.spirit && (g.hoverId === 'umbrella' || g.hoverId === 'loudspeaker')));
      if (inspectGap) {
        ctx.save();
        const dampTxt =
          charge > 0.02
            ? '灵光磁感共振中…'
            : inter > 0.16 && g.current === 'umbrella'
              ? '淋雨受潮 · 灵光微感'
              : '淋雨受潮 · 距远';
        ctx.font = `12px ${FONT_FAMILY}`;
        const dw = ctx.measureText(dampTxt).width + 16;
        const dTagX = clamp(lx - dw * 0.5, 18, VIEW_W - dw - 18);
        const dTagY = ly - 48;
        ctx.fillStyle = charge > 0.02 ? 'rgba(12, 30, 36, 0.90)' : 'rgba(14, 22, 30, 0.86)';
        ctx.fillRect(dTagX, dTagY - 10, dw, 20);
        drawStrokeRect(
          ctx,
          dTagX,
          dTagY - 10,
          dw,
          20,
          charge > 0.02 ? 'rgba(126, 246, 238, 0.86)' : 'rgba(136, 198, 236, 0.72)',
          1.05,
        );
        textAt(ctx, dTagX + 8, dTagY + 4, dampTxt, 12, charge > 0.02 ? '#cefef8' : '#c8e9ff');

        if (g.current === 'umbrella' && charge <= 0.01) {
          const pulse = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 4.0);
          const uTxt = '按 E 或点按油纸伞 · 聚风撑伞';
          ctx.font = `600 12px ${FONT_FAMILY}`;
          const uw = ctx.measureText(uTxt).width + 16;
          const uTagX = clamp(ux - uw * 0.5, 18, VIEW_W - uw - 18);
          const uTagY = uy - 62 + (g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.6) * 2.0);
          ctx.fillStyle = 'rgba(34, 18, 14, 0.88)';
          ctx.fillRect(uTagX, uTagY - 10, uw, 21);
          drawStrokeRect(ctx, uTagX, uTagY - 10, uw, 21, `rgba(255, 196, 118, ${(0.72 + 0.24 * pulse).toFixed(3)})`, 1.2);
          textAt(ctx, uTagX + 8, uTagY + 4, uTxt, 12, '#ffebc4');
        }
        ctx.restore();
      } else if (
        g.flags.umbrella &&
        !g.flags.cleared &&
        g.ch1UmbrellaGlideT < 0.0 &&
        g.current === 'umbrella'
      ) {
        ctx.save();
        const readyTxt = '已遮夜雨 · 跳往大声公播音';
        ctx.font = `600 12px ${FONT_FAMILY}`;
        const rw = ctx.measureText(readyTxt).width + 16;
        const rTagX = clamp(lx - rw * 0.5, 18, VIEW_W - rw - 18);
        const rTagY = ly - 50;
        ctx.fillStyle = 'rgba(14, 28, 24, 0.88)';
        ctx.fillRect(rTagX, rTagY - 10, rw, 21);
        drawStrokeRect(ctx, rTagX, rTagY - 10, rw, 21, 'rgba(130, 236, 196, 0.82)', 1.15);
        textAt(ctx, rTagX + 8, rTagY + 4, readyTxt, 12, '#cef8e4');
        ctx.restore();
      }

      // Subtle celadon resonance arc bridging loudspeaker <-> beam once umbrella opens the 1-hop shortcut
      if (
        g.flags.umbrella &&
        !g.flags.armed &&
        g.spirit &&
        g.nodes.beam &&
        (g.current === 'loudspeaker' || g.hoverId === 'beam')
      ) {
        const bp = g.npos('beam');
        const bx = bp.x - g.camX;
        const by = bp.y;
        const pulse = g.reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(g.fxTime * 3.4);
        ctx.save();
        ctx.strokeStyle = `rgba(126, 246, 238, ${(0.44 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.45;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(lx + 4, ly - 16);
        ctx.quadraticCurveTo((lx + bx) * 0.5 - 18, (ly + by) * 0.5 - 22, bx, by + 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
  }

  // Ch4 & Ch7 Bridge-Rope <-> Bridge-Bell <-> Upstream Gong Causal Resonance Filaments
  if (
    (g.chapter === 4 || g.chapter === 7) &&
    g.phase === 'playing' &&
    g.nodes.bridgebell &&
    g.nodes.bridgerope
  ) {
    const waveT = g.reducedMotion ? 0.5 : g.fxTime;
    const focusedBridge = ['minisedan', 'lampstand', 'sedanrope', 'bridgebell', 'bridgerope', 'gong'].includes(
      g.current,
    );
    const drawResonanceArc = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      c0: string,
      c1: string,
      bow: number,
      alpha: number,
      moteColor: string,
    ) => {
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5 + bow;
      const grad = ctx.createLinearGradient(ax, ay, bx, by);
      grad.addColorStop(0, c0);
      grad.addColorStop(1, c1);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = grad;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(mx, my, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!g.reducedMotion) {
        const count = g.fxQuality === 'low' ? 2 : 3;
        for (let mi = 0; mi < count; mi++) {
          const u = (((waveT * 0.72 + mi / count) % 1) + 1) % 1;
          const omt = 1 - u;
          const px = omt * omt * ax + 2 * omt * u * mx + u * u * bx;
          const py = omt * omt * ay + 2 * omt * u * my + u * u * by;
          ctx.fillStyle = moteColor;
          ctx.globalAlpha = clamp(Math.sin(u * Math.PI) * alpha * 1.15, 0, 0.95);
          ctx.beginPath();
          ctx.arc(px, py, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const bellP = g.npos('bridgebell');
    const ropeP = g.npos('bridgerope');
    const bx = bellP.x - g.camX;
    const by = bellP.y - 12;
    const rx = ropeP.x - g.camX;
    const ry = ropeP.y - 8;

    // 1. Frayed bridge-rope tension flicker & bell acoustic ripples when inspecting bridge chain
    if (focusedBridge && !g.flags.fb_bell) {
      ctx.save();
      const pulse = g.reducedMotion ? 0.8 : 0.6 + 0.4 * Math.sin(waveT * 5.2);
      drawGlow(ctx, rx, ry, 28 + pulse * 10, 0.96, 0.68, 0.36, 0.16 * pulse);
      for (let ri = 0; ri < 2; ri++) {
        const ph = g.reducedMotion ? (ri + 0.5) * 0.5 : (waveT * 0.85 + ri * 0.5) % 1;
        const rr = 14 + ph * 34;
        const ra = Math.sin(ph * Math.PI) * 0.42;
        ctx.strokeStyle = `rgba(148, 246, 236, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(bx, by, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      drawResonanceArc(
        rx,
        ry,
        bx,
        by,
        'rgba(246, 198, 122, 0.78)',
        'rgba(128, 246, 238, 0.82)',
        -26,
        0.58,
        'rgba(255, 232, 168, 0.92)',
      );
    }

    // 2. Ch7 Dual-Spirit 63Y Storm Bridge Step Guidance Filaments: minisedan -> lampstand -> sedanrope -> bridgebell -> gong
    if (g.chapter === 7) {
      if (!g.flags.fb_lamp && g.flags.fb_sedan && g.nodes.minisedan && g.nodes.lampstand) {
        const p0 = g.npos('minisedan');
        const p1 = g.npos('lampstand');
        drawResonanceArc(
          p0.x - g.camX,
          p0.y - 16,
          p1.x - g.camX,
          p1.y - 18,
          'rgba(248, 148, 118, 0.84)',
          'rgba(130, 246, 238, 0.88)',
          -36,
          0.62,
          'rgba(255, 236, 178, 0.95)',
        );
      } else if (g.flags.fb_lamp && !g.flags.fb_banner && g.nodes.lampstand && g.nodes.sedanrope) {
        const p0 = g.npos('lampstand');
        const p1 = g.npos('sedanrope');
        drawResonanceArc(
          p0.x - g.camX,
          p0.y - 18,
          p1.x - g.camX,
          p1.y - 16,
          'rgba(130, 246, 238, 0.84)',
          'rgba(248, 148, 118, 0.88)',
          -38,
          0.66,
          'rgba(255, 224, 168, 0.95)',
        );
      } else if (g.flags.fb_banner && !g.flags.fb_bell && g.nodes.sedanrope) {
        const p0 = g.npos('sedanrope');
        drawResonanceArc(
          p0.x - g.camX,
          p0.y - 16,
          bx,
          by,
          'rgba(248, 148, 118, 0.86)',
          'rgba(130, 246, 238, 0.9)',
          -42,
          0.7,
          'rgba(176, 255, 246, 0.95)',
        );
      } else if (g.flags.fb_bell && !g.flags.fb_gong && g.nodes.gong) {
        const gp = g.npos('gong');
        const gx = gp.x - g.camX;
        const gy = gp.y - 18;
        drawResonanceArc(
          bx,
          by,
          gx,
          gy,
          'rgba(136, 246, 238, 0.86)',
          'rgba(255, 212, 126, 0.94)',
          -62,
          0.8,
          'rgba(255, 234, 168, 0.98)',
        );
        drawGlow(ctx, gx, gy, 44, 0.98, 0.78, 0.38, 0.24);
      }
    }
  }

  // Ch6 & Ch7 Dual-Spirit Cooperative Tether (青灵×朱火), Q-Switch Comet Leap & Tag-Team Countdown Beam
  if (
    g.isDualSpiritChapter() &&
    ['tutorial', 'explore', 'playing'].includes(g.phase) &&
    g.nodes[g.current] &&
    g.nodes[g.partnerNode]
  ) {
    const waveT = g.reducedMotion ? 0.5 : g.fxTime;
    const curP = g.npos(g.current);
    const parP = g.npos(g.partnerNode);
    const cx = curP.x - g.camX;
    const cy = curP.y - 18;
    const px = parP.x - g.camX;
    const py = parP.y - 18;

    // 1. Subtle braided celadon <-> vermilion dual-spirit resonance tether across the hall
    ctx.save();
    const midX = (cx + px) * 0.5;
    const midY = Math.min(cy, py) - 58;
    const tetherGrad = ctx.createLinearGradient(cx, cy, px, py);
    if (g.activeSpirit === 'acheng') {
      tetherGrad.addColorStop(0, 'rgba(116, 246, 238, 0.34)');
      tetherGrad.addColorStop(0.5, 'rgba(246, 206, 134, 0.22)');
      tetherGrad.addColorStop(1, 'rgba(244, 132, 108, 0.34)');
    } else {
      tetherGrad.addColorStop(0, 'rgba(244, 132, 108, 0.34)');
      tetherGrad.addColorStop(0.5, 'rgba(246, 206, 134, 0.22)');
      tetherGrad.addColorStop(1, 'rgba(116, 246, 238, 0.34)');
    }
    ctx.strokeStyle = tetherGrad;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(midX, midY, px, py);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Blazing Q-Switch Dual-Spirit Leap Comet Arc
    if (g.ch7SwitchArcT >= 0.0 && !g.reducedMotion) {
      const t = clamp(g.ch7SwitchArcT, 0, 1);
      const fx = g.ch7SwitchFrom.x - g.camX;
      const fy = g.ch7SwitchFrom.y - 18;
      const tx = g.ch7SwitchTo.x - g.camX;
      const ty = g.ch7SwitchTo.y - 18;
      const lmx = (fx + tx) * 0.5;
      const lmy = Math.min(fy, ty) - 82;
      const headU = clamp(t * 1.15, 0, 1);
      const tailU = clamp(t * 1.15 - 0.38, 0, 1);
      const fade = 1 - t * t;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle =
        g.activeSpirit === 'acheng'
          ? `rgba(128, 250, 242, ${(0.88 * fade).toFixed(3)})`
          : `rgba(255, 166, 126, ${(0.88 * fade).toFixed(3)})`;
      ctx.lineWidth = 3.2 * (1 - t * 0.4);
      ctx.beginPath();
      const steps = 14;
      for (let si = 0; si <= steps; si++) {
        const u = lerp(tailU, headU, si / steps);
        const omt = 1 - u;
        const sx = omt * omt * fx + 2 * omt * u * lmx + u * u * tx;
        const sy = omt * omt * fy + 2 * omt * u * lmy + u * u * ty;
        if (si === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      const omtH = 1 - headU;
      const hx = omtH * omtH * fx + 2 * omtH * headU * lmx + headU * headU * tx;
      const hy = omtH * omtH * fy + 2 * omtH * headU * lmy + headU * headU * ty;
      drawGlow(
        ctx,
        hx,
        hy,
        28 * fade,
        g.activeSpirit === 'acheng' ? 0.42 : 0.98,
        g.activeSpirit === 'acheng' ? 0.96 : 0.64,
        g.activeSpirit === 'acheng' ? 0.92 : 0.42,
        0.55 * fade,
      );
      ctx.restore();
    }

    // 3. Active 6-Second Cooperative Tag-Team Window Flux Beam + Target Countdown Halo
    let winLeft = 0;
    let srcId = '';
    let dstId = '';
    let winLabel = '';
    if (g.chapter === 6 && g.phase === 'playing') {
      if (!g.flags.d6_s1 && g.d7DistractLeft > 0) {
        winLeft = g.d7DistractLeft;
        srcId = 'horse';
        dstId = 'oilpot';
        winLabel = '速切阿澄 · 倾壶续油';
      } else if (g.flags.d6_s1 && !g.flags.d6_s2 && g.d7PointLeft > 0) {
        winLeft = g.d7PointLeft;
        srcId = 'paperfig';
        dstId = 'gong';
        winLabel = '速切阿澄 · 敲锣震剪';
      } else if (g.flags.d6_s2 && !g.flags.d6_s3 && g.d7WestCallLeft > 0) {
        winLeft = g.d7WestCallLeft;
        srcId = g.nodes.gengbang ? 'gengbang' : 'drum';
        dstId = 'palanquin';
        winLabel = '速切阿澄 · 东殿合鸣';
      }
    }
    if (winLeft > 0 && g.nodes[srcId] && g.nodes[dstId]) {
      const sp = g.npos(srcId);
      const dp = g.npos(dstId);
      const sx = sp.x - g.camX;
      const sy = sp.y - 16;
      const dx = dp.x - g.camX;
      const dy = dp.y - 18;
      const ratio = clamp(winLeft / 6.5, 0, 1);

      ctx.save();
      const bmx = (sx + dx) * 0.5;
      const bmy = Math.min(sy, dy) - 70;
      const bGrad = ctx.createLinearGradient(sx, sy, dx, dy);
      bGrad.addColorStop(0, 'rgba(255, 146, 114, 0.84)');
      bGrad.addColorStop(0.5, 'rgba(255, 224, 140, 0.9)');
      bGrad.addColorStop(1, 'rgba(124, 248, 240, 0.92)');
      ctx.strokeStyle = bGrad;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(bmx, bmy, dx, dy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Circular countdown ring directly around the East-Wing target object
      const ringR = 34;
      drawGlow(ctx, dx, dy, 46, 0.98, 0.82, 0.44, 0.24);
      ctx.strokeStyle = 'rgba(18, 26, 38, 0.72)';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.arc(dx, dy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ratio < 0.3 ? 'rgba(255, 134, 110, 0.96)' : 'rgba(255, 222, 138, 0.96)';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(dx, dy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + ratio * Math.PI * 2);
      ctx.stroke();

      // Travelling harmonic spark along the tag-team beam
      if (!g.reducedMotion) {
        for (let mi = 0; mi < 3; mi++) {
          const u = (((waveT * 1.15 + mi / 3) % 1) + 1) % 1;
          const omt = 1 - u;
          const kx = omt * omt * sx + 2 * omt * u * bmx + u * u * dx;
          const ky = omt * omt * sy + 2 * omt * u * bmy + u * u * dy;
          ctx.fillStyle = `rgba(255, 244, 198, ${(Math.sin(u * Math.PI) * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(kx, ky, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp diegetic callout above East-Wing target
      const tag = `${winLabel} · ${winLeft.toFixed(1)}s`;
      ctx.font = `600 12px ${FONT_FAMILY}`;
      const tw = ctx.measureText(tag).width + 16;
      const tx = clamp(dx - tw * 0.5, 18, VIEW_W - tw - 18);
      const ty = dy - 52;
      ctx.fillStyle = 'rgba(26, 18, 12, 0.9)';
      ctx.fillRect(tx, ty - 10, tw, 21);
      drawStrokeRect(ctx, tx, ty - 10, tw, 21, 'rgba(248, 210, 126, 0.9)', 1.2);
      textAt(ctx, tx + 8, ty + 4, tag, 12, '#fff0c8');
      ctx.restore();
    }
  }

  // Shared helper for Ch2, Ch3, Ch6, Ch8 restrained Chaoshan causal filaments & acoustic ripples
  if (
    [2, 3, 6, 8].includes(g.chapter) &&
    ['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    const waveT = g.reducedMotion ? 0.45 : g.fxTime;
    const drawSilkArc = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      c0: string,
      c1: string,
      lift = -44,
      alpha = 0.62,
      moteColor = 'rgba(255, 232, 168, 0.9)',
    ) => {
      if (Math.max(ax, bx) < -90 || Math.min(ax, bx) > VIEW_W + 90) return;
      ctx.save();
      const mx = (ax + bx) * 0.5;
      const my = Math.min(ay, by) + lift;
      const grad = ctx.createLinearGradient(ax, ay, bx, by);
      grad.addColorStop(0, c0);
      grad.addColorStop(1, c1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.65;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(mx, my, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!g.reducedMotion) {
        for (let mi = 0; mi < 2; mi++) {
          const u = (((waveT * 0.52 + mi * 0.5) % 1) + 1) % 1;
          const omt = 1 - u;
          const kx = omt * omt * ax + 2 * omt * u * mx + u * u * bx;
          const ky = omt * omt * ay + 2 * omt * u * my + u * u * by;
          ctx.fillStyle = moteColor;
          ctx.globalAlpha = Math.sin(u * Math.PI) * alpha * 1.15;
          ctx.beginPath();
          ctx.arc(kx, ky, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const drawPulseRing = (x: number, y: number, colorRgb: string, maxR = 38, speed = 0.78) => {
      if (x < -60 || x > VIEW_W + 60) return;
      ctx.save();
      for (let ri = 0; ri < 2; ri++) {
        const ph = g.reducedMotion ? (ri + 0.45) * 0.5 : (waveT * speed + ri * 0.5) % 1;
        const rr = 12 + ph * maxR;
        const ra = Math.sin(ph * Math.PI) * 0.42;
        ctx.strokeStyle = `rgba(${colorRgb}, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Chapter 2: Lantern <-> Signboard spotlight sightline, Vat 9th-shadow ripple, Drum/Gong Yingge soundwaves
    if (g.chapter === 2) {
      const focusLampSign =
        g.current === 'lampstand' ||
        g.current === 'teasign' ||
        g.hoverId === 'lampstand' ||
        g.hoverId === 'teasign';
      if (!g.flags.sign_seen && focusLampSign && g.nodes.lampstand && g.nodes.teasign) {
        const lp = g.npos('lampstand');
        const tp = g.npos('teasign');
        drawSilkArc(
          lp.x - g.camX,
          lp.y - 24,
          tp.x - g.camX,
          tp.y - 10,
          'rgba(255, 214, 126, 0.85)',
          'rgba(246, 132, 98, 0.88)',
          -28,
          0.7,
          'rgba(255, 236, 178, 0.96)',
        );
        drawGlow(ctx, tp.x - g.camX, tp.y - 12, 34, 0.98, 0.68, 0.34, 0.2);
      }

      if (g.nodes.vat && (g.current === 'vat' || g.hoverId === 'vat')) {
        const vp = g.npos('vat');
        drawPulseRing(vp.x - g.camX, vp.y - 14, '126, 240, 234', 34, 0.62);
        const ls = g.npcPos.lianshen;
        if (ls && !g.flags.lianshen_safe) {
          drawSilkArc(
            vp.x - g.camX,
            vp.y - 16,
            ls.x - g.camX,
            ls.y - 54,
            'rgba(124, 240, 234, 0.72)',
            'rgba(248, 206, 122, 0.72)',
            -38,
            0.46,
            'rgba(182, 255, 248, 0.9)',
          );
        }
      }

      // Rhythmic Chaoshan drum/gong percussion resonance rings when focused
      if (g.nodes.drum && (g.current === 'drum' || g.hoverId === 'drum')) {
        const dp = g.npos('drum');
        drawPulseRing(dp.x - g.camX, dp.y - 16, '252, 206, 124', 44, 1.05);
      }
      if (g.nodes.gong && (g.current === 'gong' || g.hoverId === 'gong')) {
        const gp = g.npos('gong');
        drawPulseRing(gp.x - g.camX, gp.y - 18, '255, 214, 132', 48, 0.92);
      }

      // Spirit-realm cross-street incense passage linking palanquin <-> Earth-God censer
      if (
        g.spirit &&
        g.nodes.censer &&
        g.nodes.palanquin &&
        (g.phase === 'explore' || g.current === 'censer' || g.current === 'palanquin' || g.hoverId === 'censer')
      ) {
        const cp = g.npos('censer');
        const pp = g.npos('palanquin');
        drawSilkArc(
          pp.x - g.camX,
          pp.y - 24,
          cp.x - g.camX,
          cp.y - 20,
          'rgba(246, 210, 132, 0.72)',
          'rgba(126, 242, 232, 0.78)',
          -72,
          0.54,
          'rgba(255, 236, 178, 0.95)',
        );
      }

      // Spirit-realm shortcut when oil-paper umbrella seals the west arcade (umbrella <-> minisedan)
      if (
        g.spirit &&
        g.flags.umbrella &&
        g.nodes.umbrella &&
        g.nodes.minisedan &&
        (g.current === 'umbrella' || g.hoverId === 'umbrella' || (g.current === 'minisedan' && g.hoverId === 'umbrella'))
      ) {
        const up = g.npos('umbrella');
        const mp = g.npos('minisedan');
        drawSilkArc(
          up.x - g.camX,
          up.y - 22,
          mp.x - g.camX,
          mp.y - 20,
          'rgba(132, 236, 228, 0.76)',
          'rgba(246, 214, 142, 0.78)',
          -52,
          0.56,
          'rgba(218, 252, 246, 0.94)',
        );
      }

      // Cornered spirit beacon on minisedan before curtain unveiling
      if (g.flags.spirit_cornered && !g.flags.sedan_unveiled && g.nodes.minisedan) {
        const mp = g.npos('minisedan');
        drawPulseRing(mp.x - g.camX, mp.y - 18, '255, 208, 122', 46, 1.1);
      }

      // Roll-call climax tether once minisedan curtain is unveiled (minisedan <-> drum)
      if (
        g.spirit &&
        g.flags.sedan_unveiled &&
        g.nodes.minisedan &&
        g.nodes.drum &&
        (g.current === 'minisedan' || g.current === 'drum' || g.hoverId === 'drum')
      ) {
        const mp = g.npos('minisedan');
        const dp = g.npos('drum');
        drawSilkArc(
          mp.x - g.camX,
          mp.y - 18,
          dp.x - g.camX,
          dp.y - 16,
          'rgba(246, 132, 98, 0.84)',
          'rgba(255, 214, 126, 0.88)',
          -48,
          0.68,
          'rgba(255, 234, 168, 0.96)',
        );
      }
    }

    // Chapter 3: Roster inspection resonance, Hall Censer <-> Back Old Censer spirit bridge, Backroom memory threads
    if (g.chapter === 3) {
      if (
        (!g.flags.roster_tonight || !g.flags.torn_seen) &&
        g.nodes.roster &&
        (g.current === 'roster' || g.current === 'bell' || g.current === 'teatable' || g.hoverId === 'roster')
      ) {
        const rp = g.npos('roster');
        drawGlow(ctx, rp.x - g.camX, rp.y - 16, 36, 0.96, 0.78, 0.42, 0.18);
        if (g.nodes.bell) {
          const bp = g.npos('bell');
          drawSilkArc(
            bp.x - g.camX,
            bp.y - 20,
            rp.x - g.camX,
            rp.y - 16,
            'rgba(246, 206, 128, 0.72)',
            'rgba(130, 244, 236, 0.76)',
            -44,
            0.52,
          );
        }
      }

      // Spirit-realm censer incense passage linking front ancestral hall to rear storeroom once ember_seen is lit
      if (g.spirit && g.flags.ember_seen && g.nodes.hallcenser && g.nodes.oldcenser) {
        const hp = g.npos('hallcenser');
        const op = g.npos('oldcenser');
        if (g.current === 'hallcenser' || g.current === 'oldcenser') {
          drawPulseRing(hp.x - g.camX, hp.y - 22, '132, 246, 238', 36, 0.68);
          drawPulseRing(op.x - g.camX, op.y - 18, '132, 246, 238', 36, 0.68);
        }
      }

      // Spirit paper-trail shortcut linking torn roster straight to backroom paper-sedan remains (or pulsing Shuisheng's storm lamp before backhall_reached)
      if (
        g.spirit &&
        g.flags.roster_tonight &&
        g.flags.torn_seen &&
        !g.flags.remains_seen
      ) {
        if (g.flags.backhall_reached && g.nodes.roster && g.nodes.sedanrem) {
          const rp = g.npos('roster');
          const sp = g.npos('sedanrem');
          drawSilkArc(
            rp.x - g.camX,
            rp.y - 16,
            sp.x - g.camX,
            sp.y - 18,
            'rgba(246, 206, 128, 0.84)',
            'rgba(128, 246, 238, 0.88)',
            -56,
            0.68,
            'rgba(255, 238, 186, 0.94)',
          );
        } else if (!g.flags.backhall_reached && g.nodes.carry_lamp3) {
          const mp = g.npos('carry_lamp3');
          drawPulseRing(mp.x - g.camX, mp.y, '132, 246, 238', 34, 0.78);
        }
      }

      // Backroom soul-memory silk threads between paper-sedan remains & old bamboo craft
      if (g.nodes.sedanrem && g.nodes.bamboo) {
        const sp = g.npos('sedanrem');
        const bp = g.npos('bamboo');
        const nearBack =
          g.current === 'sedanrem' ||
          g.current === 'bamboo' ||
          g.current === 'chest' ||
          g.hoverId === 'sedanrem' ||
          g.hoverId === 'bamboo';
        if (nearBack || (g.flags.remains_seen && !g.flags.memory_seen)) {
          drawSilkArc(
            sp.x - g.camX,
            sp.y - 18,
            bp.x - g.camX,
            bp.y - 22,
            'rgba(128, 246, 238, 0.82)',
            'rgba(246, 204, 134, 0.84)',
            -38,
            0.66,
            'rgba(186, 255, 248, 0.94)',
          );
        }
      }

      // 1-hop Spirit return shortcut from backroom evidence (bamboo/sedanrem) straight to front hall teatable
      if (
        g.spirit &&
        g.flags.remains_seen &&
        g.flags.memory_seen &&
        !g.flags.lie_heard &&
        g.nodes.teatable
      ) {
        const tp = g.npos('teatable');
        const fromId = g.current === 'sedanrem' && g.nodes.sedanrem ? 'sedanrem' : 'bamboo';
        if (g.nodes[fromId]) {
          const fp = g.npos(fromId);
          drawSilkArc(
            fp.x - g.camX,
            fp.y - 20,
            tp.x - g.camX,
            tp.y - 18,
            'rgba(255, 216, 136, 0.84)',
            'rgba(130, 246, 238, 0.88)',
            -58,
            0.66,
            'rgba(255, 240, 192, 0.94)',
          );
        }
      }
    }

    // Chapter 4: Post-crossing Spirit silk corridor & Twist 1 paperfig/gong <-> lampstand <-> papercargo shortcut
    if (g.chapter === 4 && g.spirit && g.flags.crossed && g.nodes.palanquin) {
      if (!g.flags.eastbank_reached && g.nodes.carry_lantern4) {
        const mp = g.npos('carry_lantern4');
        drawPulseRing(mp.x - g.camX, mp.y, '132, 246, 238', 34, 0.8);
      }
      if (g.flags.bridge_return_lit || g.flags.update2) {
        const pp = g.npos('palanquin');
        if (g.nodes.lampstand && (!g.flags.memory_seen || g.current === 'lampstand' || g.current === 'palanquin')) {
          const lp = g.npos('lampstand');
          drawSilkArc(
            lp.x - g.camX,
            lp.y - 22,
            pp.x - g.camX,
            pp.y - 24,
            'rgba(255, 214, 132, 0.78)',
            'rgba(130, 244, 236, 0.84)',
            -54,
            0.64,
            'rgba(255, 238, 188, 0.92)',
          );
        }
        if (g.nodes.sedanrope && (g.current === 'sedanrope' || g.current === 'palanquin' || g.hoverId === 'sedanrope')) {
          const sr = g.npos('sedanrope');
          drawSilkArc(
            sr.x - g.camX,
            sr.y - 16,
            pp.x - g.camX,
            pp.y - 24,
            'rgba(130, 244, 236, 0.74)',
            'rgba(255, 214, 132, 0.76)',
            -44,
            0.56,
          );
        }
      }
      if (
        g.flags.update2 &&
        (!g.flags.memory_seen || !g.flags.newsedan_done) &&
        g.nodes.lampstand &&
        g.nodes.papercargo
      ) {
        const lp = g.npos('lampstand');
        const cp = g.npos('papercargo');
        const eastId = g.current === 'gong' && g.nodes.gong ? 'gong' : 'paperfig';
        if (g.nodes[eastId] && !g.flags.memory_seen) {
          const ep = g.npos(eastId);
          drawSilkArc(
            ep.x - g.camX,
            ep.y - 22,
            lp.x - g.camX,
            lp.y - 22,
            'rgba(255, 214, 132, 0.82)',
            'rgba(130, 244, 236, 0.86)',
            -56,
            0.66,
            'rgba(255, 238, 188, 0.94)',
          );
        }
        if (!g.flags.newsedan_done) {
          drawSilkArc(
            lp.x - g.camX,
            lp.y - 22,
            cp.x - g.camX,
            cp.y - 20,
            'rgba(130, 244, 236, 0.84)',
            'rgba(255, 214, 132, 0.88)',
            -60,
            0.68,
            'rgba(255, 240, 192, 0.94)',
          );
        }
      }
    }

    // Chapter 7 (63Y Storm Bridge Climax): Flood-crossing Spirit silk arc from West bridgebell straight to East ferry gong
    if (
      g.chapter === 7 &&
      g.spirit &&
      g.flags.fb_bell &&
      !g.flags.fb_gong &&
      g.nodes.bridgebell &&
      g.nodes.gong
    ) {
      const bp = g.npos('bridgebell');
      const gp = g.npos('gong');
      drawSilkArc(
        bp.x - g.camX,
        bp.y - 20,
        gp.x - g.camX,
        gp.y - 20,
        'rgba(130, 246, 238, 0.86)',
        'rgba(255, 216, 136, 0.9)',
        -62,
        0.7,
        'rgba(255, 240, 194, 0.95)',
      );
    }

    // Chapter 5: Longevity-lamp oil resonance (Seg 1), Dual-flame guard/dispel standoff (Seg 2), Night-watch hearth warmth (Seg 3)
    if (g.chapter === 5) {
      if (g.seg5 === 1 && g.nodes.everlamp && g.nodes.oilpot) {
        const ep = g.npos('everlamp');
        const op = g.npos('oilpot');
        drawGlow(ctx, ep.x - g.camX, ep.y - 22, 42, 0.98, 0.74, 0.34, 0.22);
        if (
          g.current === 'everlamp' ||
          g.current === 'oilpot' ||
          g.current === 'candle' ||
          g.flags.lamp_seen
        ) {
          drawSilkArc(
            op.x - g.camX,
            op.y - 14,
            ep.x - g.camX,
            ep.y - 22,
            'rgba(255, 198, 108, 0.84)',
            'rgba(255, 232, 164, 0.9)',
            -30,
            0.66,
          );
        }
      } else if (g.seg5 === 2 && g.nodes.paperfig) {
        // Celadon vs Vermilion atmospheric dual-flame standoff around paper figure & watch clapper
        const pf = g.npos('paperfig');
        drawPulseRing(pf.x - g.camX, pf.y - 24, '126, 242, 234', 36, 0.72);
        drawPulseRing(pf.x - g.camX, pf.y - 24, '244, 132, 108', 46, 0.56);
        if (g.nodes.gengbang) {
          const gp = g.npos('gengbang');
          drawSilkArc(
            pf.x - g.camX,
            pf.y - 22,
            gp.x - g.camX,
            gp.y - 18,
            'rgba(126, 242, 234, 0.78)',
            'rgba(244, 132, 108, 0.82)',
            -46,
            0.62,
            'rgba(255, 224, 178, 0.92)',
          );
        }
      } else if (g.seg5 === 3 && g.nodes.porridge && g.nodes.cake) {
        // Warm hearth-steam connection weaving between night porridge & red peach kueh
        const pp = g.npos('porridge');
        const cp = g.npos('cake');
        if (!g.flags.porridge_done || !g.flags.cake_done) {
          drawSilkArc(
            cp.x - g.camX,
            cp.y - 14,
            pp.x - g.camX,
            pp.y - 18,
            'rgba(255, 186, 128, 0.8)',
            'rgba(255, 226, 152, 0.86)',
            -44,
            0.58,
          );
        } else if (g.spirit && g.flags.people_ready && !g.flags.verse_done && g.nodes.everlamp) {
          const ep = g.npos('everlamp');
          const hp = g.current === 'porridge' ? pp : cp;
          drawSilkArc(
            hp.x - g.camX,
            hp.y - 16,
            ep.x - g.camX,
            ep.y - 22,
            'rgba(255, 214, 136, 0.86)',
            'rgba(130, 246, 238, 0.88)',
            -56,
            0.68,
            'rgba(255, 240, 192, 0.94)',
          );
        }
      }
    }

    // Chapter 8: Whole-village procession lantern ribbon, West Alley three-strike harmonic halo, & damp bamboo stick shimmer
    if (g.chapter === 8) {
      if (g.nodes.palanquin && g.nodes.lampstand && g.nodes.drum && g.nodes.gong) {
        const pa = g.npos('palanquin');
        const la = g.npos('lampstand');
        const dr = g.npos('drum');
        const go = g.npos('gong');
        drawSilkArc(
          la.x - g.camX,
          la.y - 22,
          pa.x - g.camX,
          pa.y - 26,
          'rgba(255, 212, 126, 0.56)',
          'rgba(244, 134, 96, 0.56)',
          -22,
          0.42,
        );
        drawSilkArc(
          pa.x - g.camX,
          pa.y - 24,
          dr.x - g.camX,
          dr.y - 18,
          'rgba(244, 134, 96, 0.56)',
          'rgba(255, 216, 134, 0.56)',
          -20,
          0.42,
        );
        drawSilkArc(
          dr.x - g.camX,
          dr.y - 18,
          go.x - g.camX,
          go.y - 20,
          'rgba(255, 216, 134, 0.56)',
          'rgba(255, 232, 168, 0.64)',
          -18,
          0.44,
        );
      }

      // West Alley gate resonance between flag, deepgong, and doorring (+ 1-hop doorring <-> lampstand once knock1 is true)
      if (g.nodes.doorring && g.nodes.deepgong) {
        const dp = g.npos('doorring');
        const gp = g.npos('deepgong');
        const nearGate =
          g.current === 'doorring' ||
          g.current === 'deepgong' ||
          g.current === 'flag' ||
          g.seg6 >= 4;
        if (nearGate) {
          drawPulseRing(dp.x - g.camX, dp.y - 12, '255, 212, 134', 42, 0.85);
          drawSilkArc(
            gp.x - g.camX,
            gp.y - 18,
            dp.x - g.camX,
            dp.y - 12,
            'rgba(255, 216, 134, 0.82)',
            'rgba(242, 126, 102, 0.86)',
            -28,
            0.66,
          );
        }
        if (g.spirit && g.seg6 === 5 && g.flags.knock1 && !g.flags.knocked && g.nodes.lampstand) {
          const lp = g.npos('lampstand');
          drawSilkArc(
            dp.x - g.camX,
            dp.y - 14,
            lp.x - g.camX,
            lp.y - 22,
            'rgba(255, 216, 136, 0.86)',
            'rgba(130, 246, 238, 0.88)',
            -52,
            0.68,
            'rgba(255, 240, 192, 0.94)',
          );
        }
      }

      // Final Möbius celadon-gold shimmer over the damp bamboo fortune stick
      if (g.seg6 === 6 && g.nodes.sign && !g.flags.sign_done) {
        const sp = g.npos('sign');
        drawPulseRing(sp.x - g.camX, sp.y - 12, '132, 248, 240', 38, 0.9);
        drawGlow(ctx, sp.x - g.camX, sp.y - 12, 40, 0.48, 0.94, 0.9, 0.26);
      }
    }
  }

  // Ch1 Armed-Beam -> Crackers Final Step Diegetic Callouts (横木已松 ✓ -> 燃放鞭炮放倒灯架)
  if (
    g.chapter === 1 &&
    g.phase === 'playing' &&
    g.ch1RewindT < 0 &&
    Boolean(g.flags.armed) &&
    Boolean(g.flags.fuse) &&
    g.nodes.beam &&
    g.nodes.crackers
  ) {
    const bp = g.npos('beam');
    const cp = g.npos('crackers');
    const bx = bp.x - g.camX;
    const by = bp.y - 44;
    const cx = cp.x - g.camX;
    const cy = cp.y - 54 + (g.reducedMotion ? 0 : Math.sin(g.fxTime * 4.0) * 2.5);
    const pulse = g.reducedMotion ? 0.9 : 0.78 + 0.22 * Math.sin(g.fxTime * 4.2);
    ctx.save();
    // Subtle confirmed status tag on beam
    const bTxt = '横木已晃松 ✓';
    ctx.font = `12px ${FONT_FAMILY}`;
    const bw = ctx.measureText(bTxt).width + 16;
    ctx.fillStyle = 'rgba(14, 24, 20, 0.82)';
    ctx.fillRect(bx - bw * 0.5, by - 10, bw, 20);
    drawStrokeRect(ctx, bx - bw * 0.5, by - 10, bw, 20, 'rgba(130, 232, 186, 0.72)', 1.0);
    textAt(ctx, bx - bw * 0.5 + 8, by + 4, bTxt, 12, '#c8f8e0');

    // Pulsing warm-gold final action cue over firecrackers
    const cTxt = g.current === 'crackers' ? '按 E 燃放鞭炮！' : '跳至鞭炮燃放！';
    ctx.font = `600 13px ${FONT_FAMILY}`;
    const cw = ctx.measureText(cTxt).width + 18;
    const cTagX = clamp(cx - cw * 0.5, 18, VIEW_W - cw - 18);
    drawGlow(ctx, cx, cp.y - 12, 38 * pulse, 1.0, 0.62, 0.24, 0.26 * pulse);
    ctx.fillStyle = 'rgba(38, 18, 12, 0.92)';
    ctx.fillRect(cTagX, cy - 12, cw, 24);
    drawStrokeRect(ctx, cTagX, cy - 12, cw, 24, `rgba(255, 194, 108, ${(0.75 + 0.22 * pulse).toFixed(3)})`, 1.3);
    textAt(ctx, cTagX + 9, cy + 4.5, cTxt, 13, '#ffe9b8');
    ctx.restore();
  }

  // Ch1 Adi Fortune-Slip Window Callout (阿弟暂离灯架看签 -> 趁机摇神轿留人)
  if (
    g.chapter === 1 &&
    g.phase === 'playing' &&
    g.ch1RewindT < 0 &&
    Boolean(g.flags.pickup) &&
    !g.flags.safe &&
    g.pickupLeft > 0 &&
    g.ch1StickPickupLock === 'none' &&
    g.npcPos.adi
  ) {
    const adiP = g.npcPos.adi;
    const ax = adiP.x - g.camX;
    const charOff = g.charGroundOffset('adi') ?? 0;
    const footY = Math.min(g.groundBaselineY(adiP.x) + charOff, 598);
    const ay = clamp(footY - 176 + (g.reducedMotion ? 0 : Math.sin(g.fxTime * 3.5) * 1.8), 64, 420);
    const frac = clamp(g.pickupLeft / 18.0, 0, 1);
    const urgent = !g.spirit && g.pickupLeft <= 5.5;
    const winTxt = g.spirit
      ? '暂离灯架 · 附神轿摇铃留人'
      : `暂离看签 · ${Math.ceil(g.pickupLeft)}s`;
    ctx.save();
    ctx.font = `600 11.5px ${FONT_FAMILY}`;
    const ww = ctx.measureText(winTxt).width + 16;
    const wx = clamp(ax - ww * 0.5, 16, VIEW_W - ww - 16);
    ctx.fillStyle = urgent
      ? 'rgba(38, 16, 14, 0.90)'
      : g.spirit
        ? 'rgba(12, 26, 32, 0.88)'
        : 'rgba(26, 20, 12, 0.88)';
    ctx.fillRect(wx, ay - 11, ww, 23);
    drawStrokeRect(
      ctx,
      wx,
      ay - 11,
      ww,
      23,
      urgent
        ? 'rgba(244, 134, 112, 0.88)'
        : g.spirit
          ? 'rgba(126, 244, 234, 0.82)'
          : 'rgba(242, 204, 124, 0.82)',
      1.1,
    );
    // Subtle bottom time-remaining hairline bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(wx + 2, ay + 9.5, ww - 4, 1.8);
    ctx.fillStyle = urgent
      ? 'rgba(255, 142, 116, 0.92)'
      : g.spirit
        ? 'rgba(126, 246, 236, 0.88)'
        : 'rgba(248, 212, 132, 0.90)';
    ctx.fillRect(wx + 2, ay + 9.5, (ww - 4) * frac, 1.8);
    textAt(
      ctx,
      wx + 8,
      ay + 3.5,
      winTxt,
      11.5,
      urgent ? '#ffd8cc' : g.spirit ? '#d4fcf6' : '#fff1cd',
    );
    ctx.restore();
  }

  // Ceremonial Incense-Out Failure Overlay (香尽未改 · 夜墨烟灰滤镜 + 宣纸横幅 + 朱砂劫印 + 自动重燃进度条)
  if (g.phase === 'failure') {
    const isCh1Collapse = g.chapter === 1 && g.ch1CollapseT >= 0;
    const isCh2Collapse = g.chapter === 2 && g.ch2CollapseT >= 0;
    const isPhysicalCollapse = isCh1Collapse || isCh2Collapse;
    const totalWait = Math.max(1.0, g.failureDuration || (isPhysicalCollapse ? 4.6 : 5.0));
    const elapsed = clamp(totalWait - g.failureWait, 0, totalWait);
    // Let the player witness the full archway/signboard crash unobstructed before fading the banner in!
    const bannerDelay = isPhysicalCollapse && !g.reducedMotion ? 1.0 : 0.0;
    const bannerElapsed = Math.max(0, elapsed - bannerDelay);
    const enter = g.reducedMotion ? 1.0 : clamp(bannerElapsed / 0.48, 0, 1);
    const ease = 1 - Math.pow(1 - enter, 3);
    const vigEase = isPhysicalCollapse
      ? g.reducedMotion
        ? 1.0
        : clamp((elapsed - 0.45) / 0.65, 0, 1)
      : ease;
    const remainFrac = clamp(g.failureWait / totalWait, 0, 1);
    const remainSec = Math.max(1, Math.ceil(g.failureWait));
    const canInstantRetry =
      (!isCh1Collapse || g.ch1CollapseT >= 0.72) &&
      (!isCh2Collapse || g.ch2CollapseT >= 0.68);

    ctx.save();
    // 1. Nocturnal ash-crimson radial veil (centered over the crash zone in Ch1/Ch2 so the fallen wreck stays crisp!)
    const vigCx = isCh1Collapse ? 1010 - g.camX : isCh2Collapse ? 890 - g.camX : VIEW_W * 0.5;
    const vigCy = isCh1Collapse ? 492 : isCh2Collapse ? 474 : 360;
    const ashVig = ctx.createRadialGradient(
      vigCx,
      vigCy,
      isPhysicalCollapse ? 210 : 140,
      vigCx,
      vigCy,
      VIEW_W * 0.72,
    );
    ashVig.addColorStop(0, `rgba(12, 8, 12, ${((isPhysicalCollapse ? 0.06 : 0.24) * vigEase).toFixed(3)})`);
    ashVig.addColorStop(0.58, `rgba(18, 10, 14, ${((isPhysicalCollapse ? 0.34 : 0.52) * vigEase).toFixed(3)})`);
    ashVig.addColorStop(1, `rgba(14, 5, 8, ${((isPhysicalCollapse ? 0.64 : 0.76) * vigEase).toFixed(3)})`);
    ctx.fillStyle = ashVig;
    ctx.fillRect(0, 0, VIEW_W, 568);

    // 2. Subtle drifting burnt incense-ash flakes across upper/mid canvas
    if (g.fxQuality !== 'low' && !g.reducedMotion && ease > 0.02) {
      for (let ai = 0; ai < 14; ai++) {
        const ax = posMod(ai * 97.3 + Math.sin(g.fxTime * 0.9 + ai * 1.7) * 24.0, VIEW_W);
        const ay = posMod(ai * 43.1 + g.fxTime * (16.0 + (ai % 4) * 5.0), 545.0);
        const ar = 1.1 + (ai % 3) * 0.65;
        const aa = (0.14 + 0.14 * Math.sin(g.fxTime * 2.1 + ai)) * ease;
        drawCircleFill(ctx, ax, ay, ar, rgba(0.76, 0.72, 0.7, aa));
      }
    }

    if (ease > 0.01) {
      // 3. Xuan-paper nocturnal failure ribbon (raised higher in Ch1 at y=206 so the crashed archway & buried Adi remain 100% unobstructed!)
      const bandY = isCh1Collapse ? 206 : 342;
      const bandH = isCh1Collapse ? 136 : 148;
      const bandGrad = ctx.createLinearGradient(160, bandY, VIEW_W - 160, bandY);
      bandGrad.addColorStop(0, 'rgba(10, 8, 14, 0)');
      bandGrad.addColorStop(0.18, `rgba(16, 12, 18, ${(0.82 * ease).toFixed(3)})`);
      bandGrad.addColorStop(0.5, `rgba(24, 14, 18, ${(0.88 * ease).toFixed(3)})`);
      bandGrad.addColorStop(0.82, `rgba(16, 12, 18, ${(0.82 * ease).toFixed(3)})`);
      bandGrad.addColorStop(1, 'rgba(10, 8, 14, 0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(160, bandY - bandH * 0.5, VIEW_W - 320, bandH);

      // Expanding tapered crimson-gold top & bottom hairlines
      const ruleHalf = 278 * ease;
      const topRule = ctx.createLinearGradient(VIEW_W * 0.5 - ruleHalf, 0, VIEW_W * 0.5 + ruleHalf, 0);
      topRule.addColorStop(0, 'rgba(210, 146, 114, 0)');
      topRule.addColorStop(0.5, `rgba(218, 152, 116, ${(0.76 * ease).toFixed(3)})`);
      topRule.addColorStop(1, 'rgba(210, 146, 114, 0)');
      ctx.strokeStyle = topRule;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5 - ruleHalf, bandY - bandH * 0.5 + 1);
      ctx.lineTo(VIEW_W * 0.5 + ruleHalf, bandY - bandH * 0.5 + 1);
      ctx.moveTo(VIEW_W * 0.5 - ruleHalf * 0.9, bandY + bandH * 0.5 - 1);
      ctx.lineTo(VIEW_W * 0.5 + ruleHalf * 0.9, bandY + bandH * 0.5 - 1);
      ctx.stroke();

      // Calligraphic heading + carved Vermilion Seal (劫)
      const headText = '香 尽 未 改';
      ctx.font = `36px ${FONT_FAMILY}`;
      const hw = ctx.measureText(headText).width;
      const hx = (VIEW_W - hw) * 0.5 - 22;
      const hy = bandY - 10 + (g.reducedMotion ? 0 : (1 - ease) * 6);
      textAt(ctx, hx + 2, hy + 2, headText, 36, `rgba(4, 2, 6, ${(0.75 * ease).toFixed(3)})`);
      textAt(ctx, hx, hy, headText, 36, rgba(0.97, 0.89, 0.86, ease));

      const stampT = g.reducedMotion ? 1.0 : clamp((bannerElapsed - 0.12) / 0.24, 0, 1);
      if (stampT > 0) {
        const stampScale = g.reducedMotion ? 1.0 : lerp(1.36, 1.0, 1 - Math.pow(1 - stampT, 3));
        drawVermilionSeal(ctx, hx + hw + 30, hy - 12, 30, '劫', ease * stampT, stampScale);
      }

      // Reassuring folk subcaption + live countdown + instant retry prompt
      const subText = canInstantRetry
        ? `${remainSec} 秒后自动重回香点 · 按 R 或点按画面立即重燃`
        : `亡魂话音落处，香火自会重燃 · ${remainSec} 秒后自动重回香点`;
      ctx.font = `15.5px ${FONT_FAMILY}`;
      const sw = ctx.measureText(subText).width;
      textAt(ctx, (VIEW_W - sw) * 0.5, bandY + 26, subText, 15.5, rgba(0.89, 0.77, 0.6, ease));

      // Slender incense-ash auto-retry countdown bar
      const barW = 280;
      const barX = (VIEW_W - barW) * 0.5;
      const barY = bandY + 46;
      ctx.fillStyle = `rgba(180, 164, 156, ${(0.22 * ease).toFixed(3)})`;
      ctx.fillRect(barX, barY, barW, 3);
      if (remainFrac > 0.005) {
        const fillW = barW * remainFrac;
        const fg = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
        fg.addColorStop(0, `rgba(176, 108, 76, ${(0.85 * ease).toFixed(3)})`);
        fg.addColorStop(1, `rgba(255, 134, 104, ${(0.95 * ease).toFixed(3)})`);
        ctx.fillStyle = fg;
        ctx.fillRect(barX, barY, fillW, 3);
        drawGlow(ctx, barX + fillW, barY + 1.5, 10, 1.0, 0.42, 0.26, 0.55 * ease);
        drawCircleFill(ctx, barX + fillW, barY + 1.5, 2.2, '#ffd8b0');
      }
    }
    ctx.restore();
  }

  // Ghost Trick Reverse-Incense Rewind glow & rising golden incense-ash rewind motes on every retry
  if (g.rekindleT >= 0.0 && g.rekindleT < 1.0 && !g.reducedMotion) {
    const rt = g.rekindleT;
    const fade = Math.sin(rt * Math.PI);
    ctx.save();
    // Radiate warm ember aura & crisp reverse-time ring from the newly lit top-right incense tip
    drawGlow(ctx, 1126, 49, 46 + rt * 130, 1.0, 0.78, 0.40, 0.36 * fade);
    drawArcStroke(ctx, 1126, 49, 14 + rt * 88, 0, TAU, `rgba(252, 214, 134, ${(0.58 * fade).toFixed(3)})`, 1.6);

    // Rising golden reverse-time incense ash motes drifting upward across the restored checkpoint
    if (g.fxQuality !== 'low') {
      const moteCount = g.fxQuality === 'high' ? 16 : 10;
      for (let k = 0; k < moteCount; k++) {
        const ph = clamp(rt * 1.15 - (k % 4) * 0.06, 0, 1);
        const mx = 120 + ((k * 173) % (VIEW_W - 240)) + Math.sin(k * 1.9 + rt * 5.0) * 18;
        const my = lerp(540, 88, ph);
        const ma = Math.sin(ph * Math.PI) * 0.68 * fade;
        if (ma > 0.02) {
          ctx.fillStyle = `rgba(255, 224, 150, ${ma.toFixed(3)})`;
          ctx.fillRect(mx - 1.3, my - 2.6, 2.6, 5.2);
        }
      }
    }

    // Gentle warm parchment rim pulse across viewport
    const rim = ctx.createRadialGradient(
      VIEW_W * 0.5,
      VIEW_H * 0.48,
      260,
      VIEW_W * 0.5,
      VIEW_H * 0.5,
      VIEW_W * 0.7,
    );
    rim.addColorStop(0, 'rgba(255, 214, 138, 0)');
    rim.addColorStop(1, `rgba(224, 164, 86, ${(0.22 * fade).toFixed(3)})`);
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  // Synchronized foreground ink-water refractive ripple crest on realm switch
  if (g.realmWaveT >= 0.0 && !g.reducedMotion) {
    const { ox, oy, r, wt, fade } = getRealmWaveRadius(g);
    const toSp = g.realmWaveToSpirit;

    // Gentle momentary origin bloom fading swiftly as wave departs the possessed object
    if (wt < 0.45) {
      const originA = (1.0 - wt / 0.45) * 0.32;
      drawGlow(
        ctx,
        ox,
        oy,
        78.0 + 44.0 * wt,
        toSp ? 0.36 : 1.0,
        toSp ? 0.94 : 0.78,
        toSp ? 0.9 : 0.42,
        originA,
      );
    }

    // Crisp leading ink-water ripple ring synchronized pixel-exact with background reveal radius
    drawArcStroke(
      ctx,
      ox,
      oy,
      r,
      0,
      TAU,
      toSp ? rgba(0.52, 0.97, 0.93, 0.62 * fade) : rgba(1.0, 0.84, 0.5, 0.56 * fade),
      3.4 * fade + 0.8,
    );
    if (r > 52) {
      drawArcStroke(
        ctx,
        ox,
        oy,
        r * 0.84,
        0,
        TAU,
        toSp ? rgba(0.32, 0.8, 0.84, 0.28 * fade) : rgba(0.9, 0.68, 0.38, 0.26 * fade),
        1.6,
      );
      // Broken calligraphic dry-brush arc segments riding the wave crest
      const spin = wt * (toSp ? 0.85 : -0.75);
      for (let k = 0; k < 3; k++) {
        const a0 = spin + k * (TAU / 3) + 0.22;
        const a1 = a0 + 0.72 + (k % 2) * 0.24;
        drawArcStroke(
          ctx,
          ox,
          oy,
          r * 0.94,
          a0,
          a1,
          toSp ? rgba(0.76, 0.99, 0.96, 0.44 * fade) : rgba(1.0, 0.9, 0.64, 0.42 * fade),
          2.2 * fade + 0.5,
        );
      }
    }

    // Brief aged-Xuan sepia/celadon outer vignette pulse framing the boundary crossing
    const vigPulse = Math.sin(wt * Math.PI);
    if (vigPulse > 0.02) {
      ctx.save();
      const vGrad = ctx.createRadialGradient(
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_W * 0.24,
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_W * 0.68,
      );
      vGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vGrad.addColorStop(
        1,
        toSp
          ? `rgba(18, 66, 74, ${(0.24 * vigPulse).toFixed(3)})`
          : `rgba(116, 78, 34, ${(0.22 * vigPulse).toFixed(3)})`,
      );
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }
  } else if (g.realmT >= 0 && !g.reducedMotion) {
    ctx.fillStyle = rgba(0.62, 0.74, 0.86, Math.sin(g.realmT * Math.PI) * 0.16);
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Diegetic Xuan-paper stage bark bubbles above living-realm characters
  drawStageBarkBubbles(ctx, g);

  // Ch2 Flagship: Off-screen Red Paper Figure directional radar in Spirit Realm
  drawCh2RivalEdgeRadar(ctx, g);

  // Ch1 & Ch2 Flagship: Ghost Trick corner witness reaction cut-in vignette
  drawWitnessCutInVignette(ctx, g);

  // Wide-street Live Off-Screen Stage Picture-in-Picture (PiP) viewport
  drawLiveStagePiP(ctx, g);

  // Calligraphic Fate Update inscription banner with Xuan-paper ink wash & vermilion seal
  if (g.fateT >= 0) {
    const ft = clamp(g.fateT, 0, 1);
    const enter = clamp(ft / 0.16, 0, 1);
    const exit = clamp((1.0 - ft) / 0.28, 0, 1);
    const fa = Math.min(enter, exit);
    const expand = g.reducedMotion ? 1.0 : 1 - Math.pow(1 - clamp(ft / 0.26, 0, 1), 3);

    ctx.save();
    // Subtle antique-gold corner brackets framing the moment
    const bLen = 28 * expand;
    const bCol = rgba(0.84, 0.72, 0.46, 0.62 * fa);
    const corners: Array<[number, number, number, number]> = [
      [18, 18, 1, 1],
      [VIEW_W - 18, 18, -1, 1],
      [18, VIEW_H - 18, 1, -1],
      [VIEW_W - 18, VIEW_H - 18, -1, -1],
    ];
    for (const [cx0, cy0, sx, sy] of corners) {
      drawLine(ctx, cx0, cy0, cx0 + sx * bLen, cy0, bCol, 1.8);
      drawLine(ctx, cx0, cy0, cx0, cy0 + sy * bLen, bCol, 1.8);
    }

    // Sweeping horizontal dark-ink Xuan-paper banner wash
    const bandHalfW = 290 * expand;
    const bandY = 196;
    const bandH = 74;
    if (bandHalfW > 1) {
      const inkGrad = ctx.createLinearGradient(
        VIEW_W * 0.5 - bandHalfW,
        bandY,
        VIEW_W * 0.5 + bandHalfW,
        bandY,
      );
      inkGrad.addColorStop(0, 'rgba(6, 14, 22, 0)');
      inkGrad.addColorStop(0.18, `rgba(6, 14, 22, ${(0.74 * fa).toFixed(3)})`);
      inkGrad.addColorStop(0.5, `rgba(8, 22, 30, ${(0.84 * fa).toFixed(3)})`);
      inkGrad.addColorStop(0.82, `rgba(6, 14, 22, ${(0.74 * fa).toFixed(3)})`);
      inkGrad.addColorStop(1, 'rgba(6, 14, 22, 0)');
      ctx.fillStyle = inkGrad;
      ctx.fillRect(VIEW_W * 0.5 - bandHalfW, bandY - bandH * 0.5, bandHalfW * 2, bandH);
    }

    // Expanding antique-gold & celadon hairline rules
    const ruleHalf = 225 * expand;
    drawLine(
      ctx,
      VIEW_W * 0.5 - ruleHalf,
      bandY - 31,
      VIEW_W * 0.5 + ruleHalf,
      bandY - 31,
      rgba(0.84, 0.72, 0.46, 0.68 * fa),
      1.3,
    );
    drawLine(
      ctx,
      VIEW_W * 0.5 - ruleHalf * 0.88,
      bandY + 31,
      VIEW_W * 0.5 + ruleHalf * 0.88,
      bandY + 31,
      rgba(0.46, 0.92, 0.88, 0.46 * fa),
      1.1,
    );

    // Crisp centered Fate inscription
    ctx.font = `34px ${FONT_FAMILY}`;
    const fw = ctx.measureText(g.fateText).width;
    const tx = (VIEW_W - fw) * 0.5 - 16;
    const ty = bandY + 12 + (g.reducedMotion ? 0 : (1 - expand) * 5);
    textAt(ctx, tx + 2, ty + 2, g.fateText, 34, `rgba(4, 10, 16, ${(0.65 * fa).toFixed(3)})`);
    textAt(ctx, tx, ty, g.fateText, 34, rgba(0.82, 0.98, 0.94, fa));

    // Stamped Vermilion Folk Seal (朱砂方印 · 命)
    const stampT = clamp((ft - 0.1) / 0.16, 0, 1);
    if (stampT > 0) {
      const stampScale = g.reducedMotion ? 1.0 : lerp(1.32, 1.0, 1 - Math.pow(1 - stampT, 3));
      drawVermilionSeal(ctx, tx + fw + 28, bandY + 1, 30, '命', fa * stampT, stampScale);
    }
    ctx.restore();
  }

  // Pillar 2A: Ghost Trick "FATE UPDATED! / 命运已改写！" Shatter-and-Seal Ceremony
  if (g.fateRewriteCeremony) {
    const fc = g.fateRewriteCeremony;
    const ct = clamp(fc.t, 0, 1);
    ctx.save();

    // Brief theatrical stage dim during initial shatter beat
    if (ct < 0.36) {
      const dimA = Math.sin((ct / 0.36) * Math.PI) * 0.24;
      ctx.fillStyle = `rgba(4, 10, 18, ${dimA.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Radial shattered old-fate dark-crimson & gold glass/paper shards
    if (!g.reducedMotion && ct < 0.56) {
      const st = clamp(ct / 0.56, 0, 1);
      const sa = 1 - st;
      const cx = VIEW_W * 0.5;
      const cy = 196;
      for (let s = 0; s < 10; s++) {
        const ang = (s / 10) * TAU + 0.19;
        const distR = 26 + Math.pow(st, 0.68) * (135 + (s % 3) * 32);
        const sx = cx + Math.cos(ang) * distR;
        const sy = cy + Math.sin(ang) * distR * 0.54;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + st * (s % 2 === 0 ? 1.4 : -1.2));
        ctx.fillStyle =
          s % 2 === 0
            ? `rgba(182, 46, 36, ${(0.78 * sa).toFixed(3)})`
            : `rgba(238, 198, 122, ${(0.72 * sa).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(-7, -3);
        ctx.lineTo(8, -1);
        ctx.lineTo(3, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Crisp unboxed rewrite subtitle directly under the Fate banner (`y = 248`)
    if (fc.sub && ct < 0.88) {
      const subA = clamp(ct / 0.14, 0, 1) * clamp((0.88 - ct) / 0.22, 0, 1);
      if (subA > 0.02) {
        ctx.font = `14px ${FONT_FAMILY}`;
        const sw = ctx.measureText(fc.sub).width;
        const sx = (VIEW_W - sw) * 0.5;
        textAt(ctx, sx + 1, 250, fc.sub, 14, `rgba(4, 10, 16, ${(0.85 * subA).toFixed(3)})`);
        textAt(ctx, sx, 249, fc.sub, 14, `rgba(255, 230, 168, ${subA.toFixed(3)})`);
      }
    }

    // Flying Vermilion-Gold Seal arcing from center banner into the Burning Incense node (`842 + 286 * frac, 49`)
    if (ct >= 0.42 && g.phase === 'playing') {
      const ft = clamp((ct - 0.42) / 0.54, 0, 1);
      const ease = g.reducedMotion ? 1.0 : 1 - Math.pow(1 - ft, 3);
      const startX = VIEW_W * 0.5 + 88;
      const startY = 196;
      const endX = 842 + 286 * fc.targetFrac;
      const endY = 49;
      const ctrlX = (startX + endX) * 0.5 + 36;
      const ctrlY = Math.min(startY, endY) - 44;
      const inv = 1 - ease;
      const fx = inv * inv * startX + 2 * inv * ease * ctrlX + ease * ease * endX;
      const fy = inv * inv * startY + 2 * inv * ease * ctrlY + ease * ease * endY;

      if (!g.reducedMotion && ft < 0.96) {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, fx, fy);
        ctx.strokeStyle = `rgba(255, 214, 132, ${(0.55 * (1 - ft)).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }

      const sealSize = lerp(26, 12, ease);
      drawGlow(ctx, fx, fy, sealSize * 1.4, 1.0, 0.78, 0.36, 0.45 * (1 - ft * 0.35));
      drawVermilionSeal(ctx, fx, fy, sealSize, '定', 1 - ft * 0.15, 1.0);

      if (ft >= 0.88 && !g.reducedMotion) {
        const ringU = clamp((ft - 0.88) / 0.12, 0, 1);
        drawArcStroke(
          ctx,
          endX,
          endY,
          8 + ringU * 20,
          0,
          TAU,
          `rgba(255, 228, 148, ${(0.9 * (1 - ringU)).toFixed(3)})`,
          1.8,
        );
      }
    }
    ctx.restore();
  }

  // Touch buttons
  if (
    g.touchUi() &&
    !g.paused &&
    ['tutorial', 'explore', 'playing'].includes(g.phase)
  ) {
    const labels = ['域', 'E', 'F', 'H'];
    const btns = g.touchButtons();
    for (let b = 0; b < btns.length; b++) {
      drawCircleFill(ctx, btns[b].x, btns[b].y, 36, rgba(0.05, 0.1, 0.18, 0.55));
      drawArcStroke(ctx, btns[b].x, btns[b].y, 36, 0, TAU, rgba(0.45, 0.9, 0.85, 0.8), 2.0);
      textAt(ctx, btns[b].x - 11, btns[b].y + 8, labels[b], 22, '#d7f5f0');
    }
  }

  // Wide-street off-screen nocturnal ink-edge guidance (Chapters 2-6)
  if (g.chapter >= 2 && !g.paused && ['tutorial', 'explore', 'playing'].includes(g.phase)) {
    const hints = g.wideStreetOffscreenHint();
    const pulse = g.reducedMotion ? 0.82 : 0.64 + 0.36 * Math.sin(g.fxTime * 2.4);
    const sway = g.reducedMotion ? 0 : Math.sin(g.fxTime * 2.4) * 3.0;
    const cy = 342;

    const drawSideGuide = (side: 'left' | 'right', kind: 'node' | 'alert' | 'threat') => {
      const isLeft = side === 'left';
      const isThreat = kind === 'threat';
      const isAlert = kind === 'alert';
      const xEdge = isLeft ? 0 : VIEW_W;
      const dir = isLeft ? 1 : -1;

      const veil = ctx.createLinearGradient(xEdge, cy, xEdge + dir * 56, cy);
      if (isThreat) {
        veil.addColorStop(0, `rgba(178, 52, 44, ${(0.28 * pulse).toFixed(3)})`);
        veil.addColorStop(1, 'rgba(178, 52, 44, 0)');
      } else if (isAlert) {
        veil.addColorStop(0, `rgba(232, 172, 82, ${(0.26 * pulse).toFixed(3)})`);
        veil.addColorStop(1, 'rgba(232, 172, 82, 0)');
      } else if (g.spirit) {
        veil.addColorStop(0, `rgba(74, 214, 206, ${(0.22 * pulse).toFixed(3)})`);
        veil.addColorStop(1, 'rgba(74, 214, 206, 0)');
      } else {
        veil.addColorStop(0, `rgba(208, 174, 112, ${(0.2 * pulse).toFixed(3)})`);
        veil.addColorStop(1, 'rgba(208, 174, 112, 0)');
      }
      ctx.fillStyle = veil;
      ctx.fillRect(isLeft ? 0 : VIEW_W - 56, cy - 78, 56, 156);

      const cx = (isLeft ? 22 : VIEW_W - 22) - dir * sway;
      const strokeCol = isThreat
        ? `rgba(255, 142, 132, ${(0.88 * pulse).toFixed(3)})`
        : isAlert
          ? `rgba(255, 216, 132, ${(0.9 * pulse).toFixed(3)})`
          : g.spirit
            ? `rgba(138, 244, 236, ${(0.84 * pulse).toFixed(3)})`
            : `rgba(232, 200, 136, ${(0.84 * pulse).toFixed(3)})`;

      ctx.save();
      if (g.highContrastSpirit) {
        const bx = isLeft ? 4 : VIEW_W - 42;
        ctx.fillStyle = 'rgba(4, 9, 16, 0.88)';
        ctx.fillRect(bx, cy - 22, 38, 60);
        drawStrokeRect(ctx, bx, cy - 22, 38, 60, strokeCol, 1.4);
      }
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = g.highContrastSpirit ? 2.6 : 2.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + dir * 5, cy - 10);
      ctx.lineTo(cx - dir * 5, cy);
      ctx.lineTo(cx + dir * 5, cy + 10);
      ctx.stroke();

      // Quiet compact 2-char label stacked below chevron
      const lbl = isThreat ? '异动' : isAlert ? '响动' : isLeft ? '左观' : '右观';
      ctx.font = `12px ${FONT_FAMILY}`;
      const lw = ctx.measureText(lbl).width;
      textAt(ctx, (isLeft ? 22 : VIEW_W - 22) - lw * 0.5, cy + 28, lbl, 12, strokeCol);
      ctx.restore();
    };

    if (hints.left !== 'none') drawSideGuide('left', hints.left);
    if (hints.right !== 'none') drawSideGuide('right', hints.right);
  }

  // Spirit-Realm wide-street patrol scroll ruler (Chapters 2-6)
  drawWideStreetRuler(ctx, g);

  drawTopButtons(ctx, g);
  if (g.paused && !g.useExternalPauseUi) drawPauseMenu(ctx, g);

  // Calligraphic ink-wash curtain chapter transition overlay with vermilion seal
  if (g.transitionT >= 0.0 && g.transitionT < 1.0) {
    const t = g.transitionT;
    const alpha =
      t < 0.18 ? t / 0.18 : t > 0.74 ? clamp((1.0 - t) / 0.26, 0, 1) : 1.0;
    const lineProg = g.reducedMotion ? 1.0 : 1 - Math.pow(1 - clamp((t - 0.06) / 0.28, 0, 1), 3);
    const titleProg = clamp((t - 0.1) / 0.22, 0, 1);
    const subProg = clamp((t - 0.2) / 0.22, 0, 1);

    ctx.save();
    // Layered nocturnal Xuan-paper ink-wash backdrop
    const bgGrad = ctx.createRadialGradient(
      VIEW_W * 0.5,
      VIEW_H * 0.48,
      40,
      VIEW_W * 0.5,
      VIEW_H * 0.5,
      VIEW_W * 0.66,
    );
    bgGrad.addColorStop(0, `rgba(12, 24, 34, ${(0.92 * alpha).toFixed(3)})`);
    bgGrad.addColorStop(0.62, `rgba(6, 12, 20, ${(0.95 * alpha).toFixed(3)})`);
    bgGrad.addColorStop(1, `rgba(3, 6, 12, ${(0.97 * alpha).toFixed(3)})`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Soft drifting Xuan-paper ink-mist bands
    if (g.fxQuality !== 'low') {
      const drift = g.reducedMotion ? 0 : (t - 0.5) * 44;
      for (let k = 0; k < 2; k++) {
        const my = k === 0 ? 278 : 464;
        const mg = ctx.createLinearGradient(220 + drift, my, 1060 + drift, my);
        mg.addColorStop(0, 'rgba(38, 86, 94, 0)');
        mg.addColorStop(0.5, `rgba(38, 86, 94, ${(0.1 * alpha).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(38, 86, 94, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(180, my - 22, 920, 44);
      }
    }

    // Animated tapered gold-ink horizontal brush dividers
    const halfSpan = 220 * lineProg;
    const drawDivider = (yPos: number) => {
      if (halfSpan <= 1) return;
      const dg = ctx.createLinearGradient(VIEW_W * 0.5 - halfSpan, yPos, VIEW_W * 0.5 + halfSpan, yPos);
      dg.addColorStop(0, 'rgba(202, 168, 108, 0)');
      dg.addColorStop(0.2, `rgba(202, 168, 108, ${(0.62 * alpha).toFixed(3)})`);
      dg.addColorStop(0.5, `rgba(226, 198, 140, ${(0.82 * alpha).toFixed(3)})`);
      dg.addColorStop(0.8, `rgba(202, 168, 108, ${(0.62 * alpha).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(202, 168, 108, 0)');
      ctx.strokeStyle = dg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5 - halfSpan, yPos);
      ctx.lineTo(VIEW_W * 0.5 + halfSpan, yPos);
      ctx.stroke();
    };
    drawDivider(302);
    drawDivider(448);

    // Chapter title with gentle upward settle + vermilion square seal (巡)
    ctx.globalAlpha = alpha * titleProg;
    ctx.font = `40px ${FONT_FAMILY}`;
    const tw = ctx.measureText(g.transitionTitle).width;
    const titleX = (VIEW_W - tw) * 0.5 - 14;
    const titleY = 368 + (g.reducedMotion ? 0 : (1 - titleProg) * 7);
    textAt(ctx, titleX + 2, titleY + 2, g.transitionTitle, 40, 'rgba(3, 8, 14, 0.72)');
    textAt(ctx, titleX, titleY, g.transitionTitle, 40, '#bcefed');

    const sealProg = clamp((t - 0.16) / 0.18, 0, 1);
    if (sealProg > 0) {
      const sealScale = g.reducedMotion ? 1.0 : lerp(1.28, 1.0, 1 - Math.pow(1 - sealProg, 3));
      drawVermilionSeal(ctx, titleX + tw + 30, titleY - 14, 32, '巡', alpha * sealProg, sealScale);
    }

    if (g.transitionSub) {
      ctx.globalAlpha = alpha * subProg;
      ctx.font = `20px ${FONT_FAMILY}`;
      const sw = ctx.measureText(g.transitionSub).width;
      const subY = 418 + (g.reducedMotion ? 0 : (1 - subProg) * 5);
      textAt(ctx, (VIEW_W - sw) * 0.5, subY, g.transitionSub, 20, '#decba4');
    }

    ctx.globalAlpha = alpha * subProg * 0.85;
    ctx.font = `15px ${FONT_FAMILY}`;
    const skipTxt = '点击画面略过';
    const skW = ctx.measureText(skipTxt).width;
    textAt(ctx, (VIEW_W - skW) * 0.5, 512, skipTxt, 15, '#93a7bd');
    ctx.restore();
  }

  ctx.restore(); // End shake translate
  ctx.restore();
}

// Keep DRAW_OFF referenced for Chapter 1 consistency if needed elsewhere
export { DRAW_OFF };
