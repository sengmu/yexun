/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Ceremonial Chaoshan vertical brush-calligraphy Canvas renderer (毛笔动态书写 · 笔锋停顿 · 离屏宣纸墨迹晕染).
 * Purely deterministic with respect to `progress` in [0, 1], so both automatic playback
 * and manual drag scrubbing smoothly paint/rewind strokes and ink-edge diffusion without flicker.
 */

export const CHAPTER_CALLIGRAPHY_INSCRIPTIONS: Record<number, string> = {
  0: '正月十五·夜巡',
  1: '正月十五·夜巡',
  2: '正月十五·辨轿',
  3: '正月十五·稽名',
  4: '正月十五·借语',
  5: '正月十五·溯旧',
  6: '正月十五·守宫',
  7: '正月十五·双灯',
  8: '正月十五·还途',
};

export type CalligraphyBrushCueKind = 'stroke' | 'pause' | 'cinnabar';

/**
 * Computes the latest discrete brushwork cue milestone reached for `writeProgress` in [0, 1],
 * allowing AntiqueScrollCurtain to trigger subtle Xuan-paper brush glides & ink-press dabs
 * without duplicate firing during frame-by-frame playback.
 */
export function evalCalligraphyBrushCue(
  text: string,
  writeProgress: number,
): { key: string; kind: CalligraphyBrushCueKind } | null {
  const p = Math.max(0, Math.min(1, writeProgress));
  if (p <= 0.005) return null;
  const chars = Array.from(text);
  const count = chars.length;
  if (count === 0) return null;

  const strokeTimelineEnd = 0.82;
  const glyphSlot = strokeTimelineEnd / count;
  const glyphWriteSpan = glyphSlot * 0.88;

  let latest: { key: string; kind: CalligraphyBrushCueKind } | null = null;
  for (let i = 0; i < count; i++) {
    const startP = i * glyphSlot;
    if (p <= startP) break;
    const localT = Math.max(0, Math.min(1, (p - startP) / glyphWriteSpan));
    if (chars[i] === '·') {
      if (localT >= 0.08) {
        latest = { key: `${i}-cinnabar`, kind: 'cinnabar' };
      }
      continue;
    }
    if (localT >= 0.05) {
      latest = { key: `${i}-start`, kind: 'pause' };
    }
    if (localT >= 0.22) {
      latest = { key: `${i}-glide`, kind: 'stroke' };
    }
    if (localT >= 0.81) {
      latest = { key: `${i}-end`, kind: 'pause' };
    }
  }
  return latest;
}

interface OffscreenBleedCache {
  /** Offscreen canvas holding the exact brushed glyph writing paths */
  strokeCanvas: HTMLCanvasElement;
  /** Low-opacity offscreen mask canvas shaped via globalCompositeOperation for edge-only capillary bleed */
  bleedMaskCanvas: HTMLCanvasElement;
  /** Reusable tiled Xuan-paper fiber absorption pattern (breaks Gaussian edges into organic paper-fiber bleed) */
  fiberPattern: CanvasPattern | null;
}

const OFFSCREEN_CACHE = new WeakMap<HTMLCanvasElement, OffscreenBleedCache>();

/** Deterministic PRNG (Mulberry32) so Xuan-paper fiber absorption & ink spots never shimmer between frames */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pre-bakes a small deterministic Xuan-paper capillary absorption texture once per offscreen cache */
function createXuanFiberTile(): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tctx = tile.getContext('2d');
  if (!tctx) return tile;

  const rand = seededRandom(7331);
  // Base low-opacity absorption floor so bleed remains softly continuous
  tctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  tctx.fillRect(0, 0, 96, 96);

  // Horizontal laid-paper bamboo-screen fiber channels (竹帘纹导墨脉)
  for (let y = 0; y < 96; y += 3) {
    const a = 0.16 + rand() * 0.24;
    tctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
    tctx.fillRect(0, y, 96, 1.2);
  }

  // Irregular porous capillary absorption pores that pull wet ink unevenly outward
  for (let i = 0; i < 64; i++) {
    const x = rand() * 96;
    const y = rand() * 96;
    const r = 1.4 + rand() * 4.2;
    const bright = rand() > 0.35;
    const grad = tctx.createRadialGradient(x, y, 0, x, y, r);
    if (bright) {
      tctx.globalCompositeOperation = 'source-over';
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.24 + rand() * 0.32).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      // Tiny dry-fiber resist specks carved out of absorption alpha
      tctx.globalCompositeOperation = 'destination-out';
      grad.addColorStop(0, `rgba(0, 0, 0, ${(0.24 + rand() * 0.28).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    tctx.fillStyle = grad;
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }
  tctx.globalCompositeOperation = 'source-over';

  return tile;
}

function getOffscreenBleedCache(
  mainCanvas: HTMLCanvasElement,
  targetW: number,
  targetH: number,
): OffscreenBleedCache {
  let cache = OFFSCREEN_CACHE.get(mainCanvas);
  if (!cache) {
    const strokeCanvas = document.createElement('canvas');
    const bleedMaskCanvas = document.createElement('canvas');
    const bctx = bleedMaskCanvas.getContext('2d');
    const fiberTile = createXuanFiberTile();
    const fiberPattern = bctx ? bctx.createPattern(fiberTile, 'repeat') : null;
    cache = { strokeCanvas, bleedMaskCanvas, fiberPattern };
    OFFSCREEN_CACHE.set(mainCanvas, cache);
  }

  if (cache.strokeCanvas.width !== targetW || cache.strokeCanvas.height !== targetH) {
    cache.strokeCanvas.width = targetW;
    cache.strokeCanvas.height = targetH;
  }
  if (cache.bleedMaskCanvas.width !== targetW || cache.bleedMaskCanvas.height !== targetH) {
    cache.bleedMaskCanvas.width = targetW;
    cache.bleedMaskCanvas.height = targetH;
  }

  return cache;
}

/**
 * Models authentic Chinese brushwork cadence for a single character:
 * - [0.00 -> 0.16]: 起笔顿锋 (initial brush press & wet ink dwell)
 * - [0.16 -> 0.46]: 行笔起势 (fluid downward sweep)
 * - [0.46 -> 0.56]: 折笔顿挫 (subtle mid-glyph inflection pause)
 * - [0.56 -> 0.80]: 行笔收势 (continued stroke flow)
 * - [0.80 -> 1.00]: 收笔回锋 (terminal pause & gentle lift)
 */
function evalBrushCadence(localT: number): { strokeRatio: number; pressure: number } {
  const t = Math.max(0, Math.min(1, localT));

  if (t < 0.16) {
    const u = t / 0.16;
    const strokeRatio = 0.13 * (u * u * (3 - 2 * u));
    const pressure = 0.65 + 0.35 * Math.sin(u * Math.PI);
    return { strokeRatio, pressure };
  }

  if (t < 0.46) {
    const u = (t - 0.16) / 0.3;
    const strokeRatio = 0.13 + 0.42 * (1 - Math.pow(1 - u, 1.8));
    const pressure = 0.58 - 0.14 * Math.sin(u * Math.PI);
    return { strokeRatio, pressure };
  }

  if (t < 0.56) {
    const u = (t - 0.46) / 0.1;
    const strokeRatio = 0.55 + 0.05 * u;
    const pressure = 0.62 + 0.28 * Math.sin(u * Math.PI);
    return { strokeRatio, pressure };
  }

  if (t < 0.8) {
    const u = (t - 0.56) / 0.24;
    const strokeRatio = 0.6 + 0.31 * (u * (2 - u));
    const pressure = 0.54 + 0.08 * u;
    return { strokeRatio, pressure };
  }

  const u = (t - 0.8) / 0.2;
  const strokeRatio = 0.91 + 0.09 * (1 - Math.pow(1 - u, 3));
  const pressure = 0.85 * (1 - u * 0.88);
  return { strokeRatio, pressure };
}

interface GlyphLayoutFrame {
  index: number;
  ch: string;
  gx: number;
  gy: number;
  tiltRad: number;
  fontSize: number;
  startP: number;
  localT: number;
  bleedEase: number;
  strokeRatio: number;
  pressure: number;
}

interface BrushPauseBeat {
  /** Normalized glyph localT when the brush presses/pauses */
  triggerLocalT: number;
  /** Vertical stroke progression at that pause beat */
  strokeRatio: number;
  /** Number of discrete ink droplets emitted */
  dropletCount: number;
  /** Radial dispersion multiplier (heavier on 起笔顿锋 & 收笔回锋) */
  spreadScale: number;
  /** Seed offset so each pause beat has unique organic geometry */
  seedOffset: number;
}

const BRUSH_PAUSE_BEATS: readonly BrushPauseBeat[] = [
  // 起笔顿锋 — forceful initial brush press onto Xuan paper
  { triggerLocalT: 0.05, strokeRatio: 0.09, dropletCount: 6, spreadScale: 1.05, seedOffset: 17 },
  // 折笔顿挫 — crisp mid-stroke inflection pause
  { triggerLocalT: 0.48, strokeRatio: 0.56, dropletCount: 4, spreadScale: 0.82, seedOffset: 43 },
  // 收笔回锋 — terminal press & swift brush lift flick
  { triggerLocalT: 0.81, strokeRatio: 0.92, dropletCount: 5, spreadScale: 0.96, seedOffset: 89 },
];

/**
 * Renders discrete wet-ink splatter particles (墨点飞溅) radiating outward from the brush tip
 * whenever the brush pauses/presses down (起笔顿锋 / 折笔顿挫 / 收笔回锋).
 * Draws crisp ink cores onto `sctx` and expanding capillary wet-halos onto `bctx` so Pass 2's
 * Xuan-paper fiber mask integrates every settled ink speck organically into the scroll surface.
 */
function drawBrushPauseInkSplatter(
  sctx: CanvasRenderingContext2D,
  bctx: CanvasRenderingContext2D,
  g: GlyphLayoutFrame,
  effectiveP: number,
  glyphSlot: number,
  glyphWriteSpan: number,
  reducedMotion: boolean,
  isCinnabar: boolean,
): void {
  const halfBox = g.fontSize * 0.64;
  const glyphBox = halfBox * 2;
  const sizeScale = g.fontSize / 16;
  const beats: readonly BrushPauseBeat[] = isCinnabar
    ? [{ triggerLocalT: 0.08, strokeRatio: 0.5, dropletCount: 4, spreadScale: 0.72, seedOffset: 29 }]
    : BRUSH_PAUSE_BEATS;

  for (let bIdx = 0; bIdx < beats.length; bIdx++) {
    const beat = beats[bIdx];
    const burstStartP = g.startP + beat.triggerLocalT * glyphWriteSpan;
    if (effectiveP <= burstStartP) continue;

    const ageNorm = reducedMotion
      ? 1
      : Math.max(0, Math.min(1, (effectiveP - burstStartP) / (glyphSlot * 1.45)));
    if (ageNorm <= 0.004) continue;

    const originX = isCinnabar
      ? 0
      : Math.sin(beat.triggerLocalT * Math.PI * 2.4) * (g.fontSize * 0.16);
    const originY = isCinnabar
      ? 0
      : Math.max(-halfBox * 0.72, Math.min(halfBox * 0.72, -halfBox + glyphBox * beat.strokeRatio - 1.2));

    const rand = seededRandom(509 + g.index * 97 + beat.seedOffset);

    sctx.save();
    sctx.translate(g.gx, g.gy);
    sctx.rotate(g.tiltRad);

    bctx.save();
    bctx.translate(g.gx, g.gy);
    bctx.rotate(g.tiltRad);

    for (let k = 0; k < beat.dropletCount; k++) {
      // Distribute around the nib with organic angular jitter & slight downward-right brush momentum
      const baseAngle = (k / beat.dropletCount) * Math.PI * 2 + (rand() - 0.5) * 0.95;
      const maxDist = (3.4 + rand() * 9.8) * beat.spreadScale * sizeScale;
      const baseRadius = (0.44 + Math.pow(rand(), 1.55) * 0.96) * sizeScale;
      const flightWindow = 0.24 + rand() * 0.18;
      const isFineMist = k >= Math.ceil(beat.dropletCount * 0.55);

      // In reducedMotion, skip transient mist and show only subtle settled droplets
      if (reducedMotion && isFineMist) continue;

      const rawFlight = Math.min(1, ageNorm / flightWindow);
      // Fast initial flick deceleration as droplets catch on textured Xuan paper fibers
      const travelU = 1 - Math.pow(1 - rawFlight, 3.3);
      const settleU = Math.max(0, Math.min(1, (ageNorm - flightWindow * 0.5) / (1 - flightWindow * 0.5)));

      const dx = originX + Math.cos(baseAngle) * maxDist * travelU;
      const dy = originY + Math.sin(baseAngle) * maxDist * travelU + travelU * 1.15 * sizeScale;

      // Elongate slightly along launch trajectory while airborne, then relax into organic paper dot
      const velocityStretch = (1 - travelU) * 1.15;
      const rx = baseRadius * (1 + velocityStretch) * (1 + settleU * 0.16);
      const ry = baseRadius * Math.max(0.55, 1 - velocityStretch * 0.24) * (1 + settleU * 0.12);

      // Fine outer spray mist fades softly as it dries; primary specks soak permanently into the paper
      const dryAlpha = isFineMist
        ? (0.58 - settleU * 0.34) * Math.min(1, ageNorm * 7)
        : (0.86 - settleU * 0.24) * Math.min(1, ageNorm * 8);
      if (dryAlpha <= 0.02) continue;

      const coreColor = isCinnabar
        ? `rgba(130, 34, 24, ${dryAlpha.toFixed(3)})`
        : `rgba(${Math.round(22 + settleU * 16)}, ${Math.round(13 + settleU * 10)}, ${Math.round(7 + settleU * 6)}, ${dryAlpha.toFixed(3)})`;

      sctx.save();
      sctx.translate(dx, dy);
      sctx.rotate(baseAngle);
      sctx.fillStyle = coreColor;
      sctx.beginPath();
      sctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();

      // Expanding wet capillary halo on `bleedMaskCanvas` once droplet touches Xuan fibers
      const wetBleedR = baseRadius * (1.85 + settleU * 2.1);
      const haloAlpha = (isFineMist ? 0.18 : 0.32) * (0.35 + 0.65 * settleU) * Math.min(1, ageNorm * 6);
      const haloGrad = bctx.createRadialGradient(dx, dy, baseRadius * 0.25, dx, dy, wetBleedR);
      if (isCinnabar) {
        haloGrad.addColorStop(0, `rgba(134, 34, 24, ${haloAlpha.toFixed(3)})`);
        haloGrad.addColorStop(0.6, `rgba(122, 32, 22, ${(haloAlpha * 0.42).toFixed(3)})`);
        haloGrad.addColorStop(1, 'rgba(122, 32, 22, 0)');
      } else {
        haloGrad.addColorStop(0, `rgba(38, 22, 10, ${haloAlpha.toFixed(3)})`);
        haloGrad.addColorStop(0.58, `rgba(56, 35, 17, ${(haloAlpha * 0.42).toFixed(3)})`);
        haloGrad.addColorStop(1, 'rgba(56, 35, 17, 0)');
      }
      bctx.fillStyle = haloGrad;
      bctx.beginPath();
      bctx.arc(dx, dy, wetBleedR, 0, Math.PI * 2);
      bctx.fill();
    }

    sctx.restore();
    bctx.restore();
  }
}

/** Clips the current local glyph space along a slanted 15deg organic brush-nib front */
function clipBrushWritingPath(
  ctx: CanvasRenderingContext2D,
  fontSize: number,
  strokeRatio: number,
  localT: number,
): number {
  const glyphBox = fontSize * 1.28;
  const halfBox = glyphBox * 0.5;
  const revealY = -halfBox + glyphBox * strokeRatio;
  const slant = fontSize * 0.22;
  const wave = Math.sin(localT * Math.PI * 4) * 1.5;

  ctx.beginPath();
  ctx.moveTo(-halfBox - 8, -halfBox - 8);
  ctx.lineTo(halfBox + 8, -halfBox - 8);
  ctx.lineTo(halfBox + 8, revealY - slant + wave);
  ctx.quadraticCurveTo(0, revealY + 3.2 - wave * 0.6, -halfBox - 8, revealY + slant);
  ctx.closePath();
  ctx.clip();
  return revealY;
}

export interface CalligraphyCanvasParams {
  canvas: HTMLCanvasElement;
  text: string;
  /** Normalized writing progress in [0, 1]; 0 = blank, 1 = fully written & ink-edge bleed settled */
  writeProgress: number;
  reducedMotion: boolean;
}

export function renderWendieCalligraphyCanvas({
  canvas,
  text,
  writeProgress,
  reducedMotion,
}: CalligraphyCanvasParams): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Use untransformed layout dimensions (offsetWidth/offsetHeight) so 3D rotateY unfolding never shrinks or flickers the Canvas buffer
  const cssW = Math.max(1, Math.round(canvas.offsetWidth || canvas.clientWidth));
  const cssH = Math.max(1, Math.round(canvas.offsetHeight || canvas.clientHeight));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const effectiveP = reducedMotion
    ? writeProgress > 0.01
      ? 1
      : 0
    : Math.max(0, Math.min(1, writeProgress));
  if (effectiveP <= 0.002) {
    ctx.restore();
    return;
  }

  const chars = Array.from(text);
  const count = chars.length;
  if (count === 0) {
    ctx.restore();
    return;
  }

  // Positioned cleanly in the open right ceremonial colophon margin beneath the top-right「夜巡·溪尾」crest
  const colX = cssW * 0.855;
  const topY = cssH * 0.275;
  const bottomY = cssH * 0.82;
  const spanH = Math.max(96, bottomY - topY);
  const stepY = spanH / Math.max(1, count - 0.15);
  const fontSize = Math.max(13, Math.min(20, Math.round(stepY * 0.66)));

  // Reserve the final 18% of timeline for lingering capillary ink-edge diffusion after the last brush lift
  const strokeTimelineEnd = 0.82;
  const glyphSlot = strokeTimelineEnd / count;
  const glyphWriteSpan = glyphSlot * 0.88;

  const activeGlyphs: GlyphLayoutFrame[] = [];
  for (let i = 0; i < count; i++) {
    const startP = i * glyphSlot;
    if (effectiveP <= startP) break;

    const rawLocalT = (effectiveP - startP) / glyphWriteSpan;
    const localT = Math.max(0, Math.min(1, rawLocalT));
    const bleedAge = Math.max(0, Math.min(1, (effectiveP - startP) / (glyphSlot * 2.4)));
    const bleedEase = 1 - Math.pow(1 - bleedAge, 2.2);

    const rand = seededRandom(101 + i * 53);
    const jitterX = (rand() - 0.5) * 2.4;
    const tiltRad = (rand() - 0.5) * 0.075;
    const { strokeRatio, pressure } = evalBrushCadence(localT);

    activeGlyphs.push({
      index: i,
      ch: chars[i],
      gx: colX + jitterX,
      gy: topY + i * stepY,
      tiltRad,
      fontSize,
      startP,
      localT,
      bleedEase,
      strokeRatio,
      pressure,
    });
  }

  if (activeGlyphs.length === 0) {
    ctx.restore();
    return;
  }

  const { strokeCanvas, bleedMaskCanvas, fiberPattern } = getOffscreenBleedCache(
    canvas,
    targetW,
    targetH,
  );
  const sctx = strokeCanvas.getContext('2d');
  const bctx = bleedMaskCanvas.getContext('2d');
  if (!sctx || !bctx) {
    ctx.restore();
    return;
  }

  // ---------------------------------------------------------------------------
  // PASS 1: Render exact brushed glyph writing paths onto offscreen `strokeCanvas`
  //         + expanding soft ink-edge bleed silhouette onto low-opacity `bleedMaskCanvas`
  // ---------------------------------------------------------------------------
  sctx.save();
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.clearRect(0, 0, cssW, cssH);
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';

  bctx.save();
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bctx.clearRect(0, 0, cssW, cssH);
  bctx.globalCompositeOperation = 'source-over';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';

  for (let i = 0; i < activeGlyphs.length; i++) {
    const g = activeGlyphs[i];

    // Special ceremonial mineral-cinnabar interpunct dot (朱砂顿点)
    if (g.ch === '·') {
      const dotR = Math.max(2.1, g.fontSize * 0.145) * (0.45 + 0.55 * Math.min(1, g.localT * 1.4));
      // Core cinnabar dot on strokeCanvas
      sctx.fillStyle = `rgba(130, 34, 25, ${(0.88 * Math.min(1, g.localT * 1.6)).toFixed(3)})`;
      sctx.beginPath();
      sctx.ellipse(g.gx, g.gy, dotR * 1.12, dotR * 0.92, -0.35, 0, Math.PI * 2);
      sctx.fill();

      // Expanding cinnabar capillary bleed onto bleedMaskCanvas
      const bleedR = dotR * (1.7 + g.bleedEase * 1.9);
      const redGrad = bctx.createRadialGradient(g.gx, g.gy, dotR * 0.4, g.gx, g.gy, bleedR);
      redGrad.addColorStop(0, `rgba(134, 34, 24, ${(0.44 * g.bleedEase).toFixed(3)})`);
      redGrad.addColorStop(0.62, `rgba(126, 34, 24, ${(0.18 * g.bleedEase).toFixed(3)})`);
      redGrad.addColorStop(1, 'rgba(126, 34, 24, 0)');
      bctx.fillStyle = redGrad;
      bctx.beginPath();
      bctx.arc(g.gx, g.gy, bleedR, 0, Math.PI * 2);
      bctx.fill();

      // Tiny cinnabar ink micro-splatter upon interpunct brush stamp
      drawBrushPauseInkSplatter(
        sctx,
        bctx,
        g,
        effectiveP,
        glyphSlot,
        glyphWriteSpan,
        reducedMotion,
        true,
      );
      continue;
    }

    const fontSpec = `600 ${g.fontSize}px "LXGWWenKai", "STKaiti", "Kaiti SC", serif`;

    // 1A. Crisp brushed glyph writing path on `strokeCanvas`
    sctx.save();
    sctx.translate(g.gx, g.gy);
    sctx.rotate(g.tiltRad);
    sctx.font = fontSpec;
    const revealY = clipBrushWritingPath(sctx, g.fontSize, g.strokeRatio, g.localT);

    // Wet glossy dark sumi while writing -> slightly warmer settled charcoal as ink dries
    const inkR = Math.round(21 + g.bleedEase * 17);
    const inkG = Math.round(13 + g.bleedEase * 11);
    const inkB = Math.round(7 + g.bleedEase * 7);
    const inkAlpha = 0.92 - g.bleedEase * 0.05;
    sctx.fillStyle = `rgba(${inkR}, ${inkG}, ${inkB}, ${inkAlpha.toFixed(3)})`;
    sctx.fillText(g.ch, 0, 0);

    // Subtle dry-bristle micro-offset for tactile hand-brushed stroke weight
    sctx.fillStyle = `rgba(34, 20, 10, ${(0.22 * (1 - g.bleedEase * 0.3)).toFixed(3)})`;
    sctx.fillText(g.ch, -0.42, 0.32);
    sctx.restore();

    // 1B. Time-evolving outward capillary bleed perimeter on low-opacity `bleedMaskCanvas`
    bctx.save();
    bctx.translate(g.gx, g.gy);
    bctx.rotate(g.tiltRad);
    bctx.font = fontSpec;
    clipBrushWritingPath(bctx, g.fontSize, g.strokeRatio, g.localT);

    // Progressive stroke expansion (0.6px -> 3.4px) + feathered paper-wicking blur as ink ages on Xuan paper
    const bleedSpread = 0.65 + g.bleedEase * 2.85;
    const bleedAlpha = 0.14 + g.bleedEase * 0.28;
    bctx.lineJoin = 'round';
    bctx.lineCap = 'round';
    bctx.lineWidth = bleedSpread * 1.45;
    bctx.strokeStyle = `rgba(54, 34, 16, ${bleedAlpha.toFixed(3)})`;
    bctx.shadowColor = `rgba(48, 29, 13, ${(bleedAlpha * 1.35).toFixed(3)})`;
    bctx.shadowBlur = 1.4 + g.bleedEase * 5.2;
    bctx.strokeText(g.ch, 0, 0);

    // Subtle asymmetric capillary wicking pull (slightly wider horizontally along laid Xuan bamboo fibers)
    bctx.shadowBlur = 2.2 + g.bleedEase * 4.4;
    bctx.fillStyle = `rgba(62, 39, 19, ${(bleedAlpha * 0.72).toFixed(3)})`;
    bctx.fillText(g.ch, 0.55 * g.bleedEase, 0.25 * g.bleedEase);
    bctx.fillText(g.ch, -0.55 * g.bleedEase, -0.15 * g.bleedEase);
    bctx.restore();

    // 1C. Live active brush-tip wet ink pool right along the writing front during顿锋/停顿
    if (!reducedMotion && g.localT > 0.01 && g.localT < 0.95) {
      const halfBox = g.fontSize * 0.64;
      const tipX = Math.sin(g.localT * Math.PI * 2.4) * (g.fontSize * 0.16);
      const tipY = Math.max(-halfBox * 0.72, Math.min(halfBox * 0.72, revealY - 1.5));
      const tipR = (2.2 + g.pressure * 3.2) * (g.fontSize / 16);
      bctx.save();
      bctx.translate(g.gx, g.gy);
      bctx.rotate(g.tiltRad);
      const tipGrad = bctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, tipR * 1.85);
      tipGrad.addColorStop(0, `rgba(24, 13, 6, ${(0.44 * g.pressure).toFixed(3)})`);
      tipGrad.addColorStop(0.55, `rgba(52, 31, 14, ${(0.2 * g.pressure).toFixed(3)})`);
      tipGrad.addColorStop(1, 'rgba(52, 31, 14, 0)');
      bctx.fillStyle = tipGrad;
      bctx.beginPath();
      bctx.arc(tipX, tipY, tipR * 1.85, 0, Math.PI * 2);
      bctx.fill();
      bctx.restore();
    }

    // 1D. Discrete brush-tip ink splatter bursts (墨点飞溅) triggered at 起笔顿锋 / 折笔顿挫 / 收笔回锋 pauses
    drawBrushPauseInkSplatter(
      sctx,
      bctx,
      g,
      effectiveP,
      glyphSlot,
      glyphWriteSpan,
      reducedMotion,
      false,
    );
  }

  // ---------------------------------------------------------------------------
  // PASS 2: Shape the low-opacity offscreen `bleedMaskCanvas` via `globalCompositeOperation`
  //   (1) `destination-in`: modulate bleed halo by raw Xuan-paper fiber pores (organic uneven wicking)
  //   (2) `destination-out`: carve out inner core slightly so the mask isolates the delicate bleeding EDGE
  // ---------------------------------------------------------------------------
  if (fiberPattern) {
    bctx.globalCompositeOperation = 'destination-in';
    bctx.fillStyle = fiberPattern;
    bctx.fillRect(0, 0, cssW, cssH);
  }

  bctx.globalCompositeOperation = 'destination-out';
  bctx.globalAlpha = 0.58;
  bctx.drawImage(strokeCanvas, 0, 0, cssW, cssH);

  sctx.restore();
  bctx.restore();

  // ---------------------------------------------------------------------------
  // PASS 3: Composite the brushed paths + low-opacity edge-bleed mask onto the main canvas
  //         using `globalCompositeOperation` ('source-over' -> 'multiply' -> 'destination-over')
  // ---------------------------------------------------------------------------
  // 3A. Draw primary crisp brush calligraphy strokes
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(strokeCanvas, 0, 0, cssW, cssH);

  // 3B. Multiply the low-opacity offscreen bleed mask so the ink edge subtly deepens & spreads into paper fibers
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.62;
  ctx.drawImage(bleedMaskCanvas, 0, 0, cssW, cssH);

  // 3C. Soft capillary under-stain behind the strokes (`destination-over`) for authentic translucent Xuan soaking
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalAlpha = 0.34;
  ctx.drawImage(bleedMaskCanvas, 0, 0, cssW, cssH);

  ctx.restore();
}
