import { NodeDef, Vec2, clamp, vec2 } from './types';

export type MobileVesselStyle =
  | 'bamboo_lantern'
  | 'storm_lamp'
  | 'procession_lantern'
  | 'vigil_lantern';

export interface MobileVesselSpec {
  id: string;
  chapter: number;
  name: string;
  action: string;
  carrierCid: string;
  carrierName: string;
  role: 'main_puzzle' | 'shortcut';
  style: MobileVesselStyle;
  reachRadius: number;
  handOffsetX: number;
  handOffsetY: number;
  fallbackNodeId: string;
  westZoneNodes: ReadonlySet<string>;
  eastZoneNodes: ReadonlySet<string>;
}

export interface MobileAlignmentPulse {
  fromId: string;
  toId: string;
  from: Vec2;
  to: Vec2;
  t: number;
  duration: number;
  priority: boolean;
}

export interface MobileVesselRuntimeState {
  prevConnected: Set<string>;
  initialized: boolean;
  chimeCooldown: number;
  swayT: number;
  pulses: MobileAlignmentPulse[];
  connectedIds: string[];
  hasWest: boolean;
  hasEast: boolean;
  isBridgingZones: boolean;
  carrierMoveDir: 1 | -1;
}

const TAU = Math.PI * 2;

export const CHAPTER_MOBILE_VESSELS: Record<number, MobileVesselSpec> = {
  2: {
    id: 'carry_lamp2',
    chapter: 2,
    name: '细叔验轿竹灯',
    action: '轻晃竹灯',
    carrierCid: 'xishu',
    carrierName: '细叔',
    role: 'shortcut',
    style: 'bamboo_lantern',
    reachRadius: 270,
    handOffsetX: 25,
    handOffsetY: -102,
    fallbackNodeId: 'paperfig',
    westZoneNodes: new Set(['vat', 'umbrella', 'teasign', 'paperfig']),
    eastZoneNodes: new Set(['minisedan', 'palanquin']),
  },
  3: {
    id: 'carry_lamp3',
    chapter: 3,
    name: '水生巡廊风灯',
    action: '挑晃风灯',
    carrierCid: 'shuisheng',
    carrierName: '水生',
    role: 'main_puzzle',
    style: 'storm_lamp',
    reachRadius: 255,
    handOffsetX: 25,
    handOffsetY: -104,
    fallbackNodeId: 'hallcenser',
    westZoneNodes: new Set(['bell', 'drum', 'flag', 'teatable']),
    eastZoneNodes: new Set(['crackers', 'horse', 'chest']),
  },
  4: {
    id: 'carry_lantern4',
    chapter: 4,
    name: '阿勇巡桥引路灯',
    action: '高挑引路灯',
    carrierCid: 'ayong',
    carrierName: '阿勇',
    role: 'main_puzzle',
    style: 'procession_lantern',
    reachRadius: 265,
    handOffsetX: 27,
    handOffsetY: -96,
    fallbackNodeId: 'shrine',
    westZoneNodes: new Set(['lampstand', 'sedanrope', 'drum', 'bridgerope', 'bridgebell']),
    eastZoneNodes: new Set(['palanquin', 'gong', 'riverlamp']),
  },
  5: {
    id: 'carry_lantern5',
    chapter: 5,
    name: '小英守夜巡宫灯',
    action: '拨亮巡宫灯',
    carrierCid: 'xiaoying',
    carrierName: '小英',
    role: 'shortcut',
    style: 'vigil_lantern',
    reachRadius: 295,
    handOffsetX: 25,
    handOffsetY: -100,
    fallbackNodeId: 'everlamp',
    westZoneNodes: new Set(['oilpot', 'everlamp', 'candle']),
    eastZoneNodes: new Set(['drum', 'palanquin', 'cake', 'gong']),
  },
};

const MOBILE_VESSEL_IDS = new Set<string>(
  Object.values(CHAPTER_MOBILE_VESSELS).map((s) => s.id),
);

export function getMobileVesselForChapter(chapter: number): MobileVesselSpec | null {
  return CHAPTER_MOBILE_VESSELS[chapter] ?? null;
}

export function isMobileVesselNode(id: string): boolean {
  return MOBILE_VESSEL_IDS.has(id);
}

export function createMobileVesselRuntimeState(): MobileVesselRuntimeState {
  return {
    prevConnected: new Set<string>(),
    initialized: false,
    chimeCooldown: 0,
    swayT: -1,
    pulses: [],
    connectedIds: [],
    hasWest: false,
    hasEast: false,
    isBridgingZones: false,
    carrierMoveDir: 1,
  };
}

export function resetMobileVesselRuntimeState(state: MobileVesselRuntimeState): void {
  state.prevConnected.clear();
  state.initialized = false;
  state.chimeCooldown = 0;
  state.swayT = -1;
  state.pulses = [];
  state.connectedIds = [];
  state.hasWest = false;
  state.hasEast = false;
  state.isBridgingZones = false;
  state.carrierMoveDir = 1;
}

export function computeMobileVesselWorldPos(
  spec: MobileVesselSpec,
  carrierFootAnchor: Vec2,
  visualFacing: number,
  stridePhase: number,
  walkBlend: number,
  swayT: number,
  reducedMotion: boolean,
): Vec2 {
  const smoothFacing = clamp(Number.isFinite(visualFacing) ? visualFacing : 1, -1, 1);
  const strideBobY = reducedMotion ? 0 : Math.sin(stridePhase) * 2.2 * clamp(walkBlend, 0, 1);
  const strideSwingX = reducedMotion ? 0 : Math.cos(stridePhase * 0.5) * 1.8 * clamp(walkBlend, 0, 1);
  let actSwingX = 0;
  let actLiftY = 0;
  if (!reducedMotion && swayT >= 0 && swayT < 1) {
    const env = Math.pow(1 - swayT, 1.6);
    actSwingX = Math.sin(swayT * Math.PI * 5) * 7.5 * env;
    actLiftY = -Math.sin(swayT * Math.PI) * 8.0;
  }
  return vec2(
    carrierFootAnchor.x + spec.handOffsetX * smoothFacing + strideSwingX + actSwingX,
    carrierFootAnchor.y + spec.handOffsetY + strideBobY + actLiftY,
  );
}

export function evaluateMobileVesselLinks(
  spec: MobileVesselSpec,
  vesselPos: Vec2,
  nodes: Record<string, NodeDef>,
  resolveStaticPos: (id: string) => Vec2,
): {
  connectedIds: string[];
  hasWest: boolean;
  hasEast: boolean;
  isBridgingZones: boolean;
} {
  const scored: Array<{ id: string; d: number }> = [];
  for (const id of Object.keys(nodes)) {
    if (id === spec.id || isMobileVesselNode(id)) continue;
    const p = resolveStaticPos(id);
    const d = Math.hypot(p.x - vesselPos.x, p.y - vesselPos.y);
    if (d <= spec.reachRadius) {
      scored.push({ id, d });
    }
  }
  scored.sort((a, b) => a.d - b.d);
  const connectedIds = scored.map((item) => item.id);
  const hasWest = connectedIds.some((id) => spec.westZoneNodes.has(id));
  const hasEast = connectedIds.some((id) => spec.eastZoneNodes.has(id));
  return {
    connectedIds,
    hasWest,
    hasEast,
    isBridgingZones: hasWest && hasEast,
  };
}

export function stepMobileVesselAlignment(
  state: MobileVesselRuntimeState,
  dt: number,
  opts: {
    spec: MobileVesselSpec | null;
    spirit: boolean;
    phase: string;
    currentId: string;
    vesselPos: Vec2 | null;
    connectedIds: string[];
    hasWest: boolean;
    hasEast: boolean;
    isBridgingZones: boolean;
    resolveNodePos: (id: string) => Vec2;
  },
): { chimeTargetX: number | null; priority: boolean } {
  if (state.swayT >= 0) {
    state.swayT += dt / 0.82;
    if (state.swayT >= 1) state.swayT = -1;
  }
  if (state.chimeCooldown > 0) {
    state.chimeCooldown = Math.max(0, state.chimeCooldown - dt);
  }
  if (state.pulses.length > 0) {
    let writeIdx = 0;
    for (let i = 0; i < state.pulses.length; i++) {
      const p = state.pulses[i];
      p.t += dt;
      if (p.t < p.duration) {
        if (opts.spec && p.fromId === opts.spec.id && opts.vesselPos) {
          p.from = { ...opts.vesselPos };
        }
        p.to = opts.resolveNodePos(p.toId);
        state.pulses[writeIdx++] = p;
      }
    }
    state.pulses.length = writeIdx;
  }

  state.connectedIds = opts.connectedIds;
  state.hasWest = opts.hasWest;
  state.hasEast = opts.hasEast;
  state.isBridgingZones = opts.isBridgingZones;

  if (!opts.spec || !opts.vesselPos || !['tutorial', 'explore', 'playing'].includes(opts.phase)) {
    return { chimeTargetX: null, priority: false };
  }

  if (!state.initialized) {
    state.prevConnected = new Set(opts.connectedIds);
    state.initialized = true;
    return { chimeTargetX: null, priority: false };
  }

  let chimeTargetX: number | null = null;
  let priority = false;

  if (!opts.spirit && ['explore', 'playing'].includes(opts.phase)) {
    const newlyEntered = opts.connectedIds.filter((id) => !state.prevConnected.has(id));
    if (newlyEntered.length > 0) {
      const involvesCurrent =
        opts.currentId === opts.spec.id || newlyEntered.includes(opts.currentId);
      const frontierNode =
        newlyEntered.find((id) => id === opts.currentId) ??
        newlyEntered.find(
          (id) => opts.spec!.westZoneNodes.has(id) || opts.spec!.eastZoneNodes.has(id),
        ) ??
        newlyEntered[0];

      const canEmit = involvesCurrent ? state.chimeCooldown <= 2.6 : state.chimeCooldown <= 0;
      if (frontierNode && canEmit) {
        const targetPos = opts.resolveNodePos(frontierNode);
        state.pulses.push({
          fromId: opts.spec.id,
          toId: frontierNode,
          from: { ...opts.vesselPos },
          to: { ...targetPos },
          t: 0,
          duration: 0.96,
          priority: involvesCurrent,
        });
        if (state.pulses.length > 3) {
          state.pulses.shift();
        }
        state.chimeCooldown = involvesCurrent ? 2.4 : 4.2;
        chimeTargetX = (opts.vesselPos.x + targetPos.x) * 0.5;
        priority = involvesCurrent;
      }
    }
  }

  state.prevConnected = new Set(opts.connectedIds);
  return { chimeTargetX, priority };
}

/**
 * Hand-crafted Chaoshan bamboo/storm lantern carried in the patrolling NPC's hand.
 */
export function drawCarriedMobileVessel(
  ctx: CanvasRenderingContext2D,
  spec: MobileVesselSpec,
  pos: Vec2,
  groundY: number,
  facing: number,
  fxTime: number,
  spirit: boolean,
  isPossessed: boolean,
  swayT: number,
  reducedMotion: boolean,
): void {
  const dir = facing >= 0 ? 1 : -1;
  const flicker = reducedMotion
    ? 0.5
    : 0.5 + 0.32 * Math.sin(fxTime * 6.4 + pos.x * 0.03) + 0.18 * Math.cos(fxTime * 11.2);
  const swingAngle =
    reducedMotion
      ? 0
      : Math.sin(fxTime * 2.8 + pos.x * 0.02) * 0.045 +
        (swayT >= 0 && swayT < 1 ? Math.sin(swayT * Math.PI * 5) * 0.16 * (1 - swayT) : 0);

  ctx.save();

  // 1. Subtle wet-stone ground reflection pool beneath the carried lantern
  const groundDist = clamp(groundY - pos.y, 24, 120);
  const groundAlpha = spirit ? (isPossessed ? 0.16 : 0.08) : 0.14 + 0.04 * flicker;
  const poolGrad = ctx.createRadialGradient(pos.x, groundY + 2, 2, pos.x, groundY + 2, 38);
  if (isPossessed || spirit) {
    poolGrad.addColorStop(0, `rgba(116, 238, 224, ${groundAlpha.toFixed(3)})`);
    poolGrad.addColorStop(1, 'rgba(116, 238, 224, 0)');
  } else {
    poolGrad.addColorStop(0, `rgba(255, 198, 108, ${(groundAlpha * (80 / groundDist)).toFixed(3)})`);
    poolGrad.addColorStop(1, 'rgba(255, 174, 82, 0)');
  }
  ctx.fillStyle = poolGrad;
  ctx.save();
  ctx.translate(pos.x, groundY + 2);
  ctx.scale(1.35, 0.34);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 2. Volumetric lantern halo
  const haloR = isPossessed ? 46 : spirit ? 34 : 42;
  const haloGrad = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, haloR);
  if (isPossessed) {
    haloGrad.addColorStop(0, 'rgba(182, 255, 246, 0.46)');
    haloGrad.addColorStop(0.45, 'rgba(92, 232, 218, 0.18)');
    haloGrad.addColorStop(1, 'rgba(64, 212, 198, 0)');
  } else if (spirit) {
    haloGrad.addColorStop(0, 'rgba(142, 244, 234, 0.28)');
    haloGrad.addColorStop(1, 'rgba(72, 204, 196, 0)');
  } else {
    haloGrad.addColorStop(0, `rgba(255, 224, 148, ${(0.34 + 0.08 * flicker).toFixed(3)})`);
    haloGrad.addColorStop(0.5, `rgba(244, 168, 78, ${(0.14 + 0.04 * flicker).toFixed(3)})`);
    haloGrad.addColorStop(1, 'rgba(232, 142, 58, 0)');
  }
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, haloR, 0, TAU);
  ctx.fill();

  // 3. Bamboo carry-rod & hanging lantern body
  ctx.translate(pos.x, pos.y - 14);
  // Short bamboo handle extending from NPC's hand
  ctx.strokeStyle = spirit ? 'rgba(136, 176, 182, 0.85)' : 'rgba(98, 72, 44, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-dir * 16, 2);
  ctx.lineTo(dir * 3, -3);
  ctx.stroke();

  // Pivot from hook tip
  ctx.translate(dir * 2, -2);
  ctx.rotate(swingAngle);

  // Hanging wire / cord
  ctx.strokeStyle = spirit ? 'rgba(164, 224, 220, 0.78)' : 'rgba(62, 48, 36, 0.88)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 6);
  ctx.stroke();

  const w = spec.style === 'procession_lantern' ? 9.5 : spec.style === 'storm_lamp' ? 8.0 : 8.8;
  const h = spec.style === 'procession_lantern' ? 13.5 : spec.style === 'storm_lamp' ? 12.5 : 12.0;
  const cy = 6 + h;

  // Lantern paper / glass belly
  const bodyGrad = ctx.createRadialGradient(0, cy, 1.5, 0, cy, Math.max(w, h));
  if (isPossessed) {
    bodyGrad.addColorStop(0, 'rgba(238, 255, 252, 0.98)');
    bodyGrad.addColorStop(0.65, 'rgba(106, 238, 224, 0.92)');
    bodyGrad.addColorStop(1, 'rgba(38, 128, 126, 0.90)');
  } else if (spirit) {
    bodyGrad.addColorStop(0, 'rgba(208, 246, 240, 0.88)');
    bodyGrad.addColorStop(0.7, 'rgba(84, 178, 176, 0.80)');
    bodyGrad.addColorStop(1, 'rgba(36, 84, 92, 0.86)');
  } else {
    bodyGrad.addColorStop(0, 'rgba(255, 246, 204, 0.97)');
    bodyGrad.addColorStop(0.62, 'rgba(244, 186, 96, 0.92)');
    bodyGrad.addColorStop(1, spec.style === 'procession_lantern' ? 'rgba(168, 68, 44, 0.90)' : 'rgba(128, 78, 38, 0.90)');
  }

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = spirit ? 'rgba(42, 92, 98, 0.92)' : 'rgba(46, 30, 20, 0.92)';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.ellipse(0, cy, w, h, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Traditional bamboo ribs / storm-lamp brass cage bars
  ctx.strokeStyle = spirit ? 'rgba(64, 140, 146, 0.55)' : 'rgba(78, 46, 26, 0.48)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, cy, w * 0.52, h * 0.96, 0, 0, TAU);
  ctx.stroke();

  // Top & bottom lacquer caps
  ctx.fillStyle = spirit ? 'rgba(32, 66, 74, 0.95)' : 'rgba(44, 28, 18, 0.95)';
  ctx.fillRect(-w * 0.62, cy - h - 1.6, w * 1.24, 2.8);
  ctx.fillRect(-w * 0.56, cy + h - 1.2, w * 1.12, 2.6);

  // Subtle crimson / celadon tassel underneath
  ctx.strokeStyle = isPossessed || spirit ? 'rgba(116, 238, 226, 0.82)' : 'rgba(188, 64, 52, 0.84)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, cy + h + 1.4);
  ctx.lineTo(-swingAngle * 14, cy + h + 8.5);
  ctx.stroke();

  ctx.restore();
}

/**
 * Living-Realm alignment cue: brief, poetic celadon resonance arc + twin water-ink rings
 * when a patrolling lantern enters Spirit reach of a key vessel.
 */
export function drawMobileAlignmentPulses(
  ctx: CanvasRenderingContext2D,
  pulses: ReadonlyArray<MobileAlignmentPulse>,
  reducedMotion: boolean,
): void {
  if (pulses.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';

  for (let i = 0; i < pulses.length; i++) {
    const p = pulses[i];
    const u = clamp(p.t / Math.max(0.01, p.duration), 0, 1);
    const env = Math.sin(u * Math.PI);
    const alpha = (p.priority ? 0.62 : 0.40) * env;
    if (alpha <= 0.01) continue;

    const span = Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y);
    const bow = clamp(span * 0.09, 10, 28);
    const midX = (p.from.x + p.to.x) * 0.5;
    const midY = (p.from.y + p.to.y) * 0.5 - bow;

    // Soft outer celadon glow arc
    ctx.strokeStyle = `rgba(112, 236, 224, ${(alpha * 0.42).toFixed(3)})`;
    ctx.lineWidth = p.priority ? 5.2 : 3.6;
    ctx.beginPath();
    ctx.moveTo(p.from.x, p.from.y);
    ctx.quadraticCurveTo(midX, midY, p.to.x, p.to.y);
    ctx.stroke();

    // Delicate inner porcelain thread
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = `rgba(196, 255, 248, ${alpha.toFixed(3)})`;
    ctx.lineWidth = p.priority ? 1.85 : 1.35;
    ctx.beginPath();
    ctx.moveTo(p.from.x, p.from.y);
    ctx.quadraticCurveTo(midX, midY, p.to.x, p.to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Expanding celadon ink-ring on the mobile lantern
    const ringR = reducedMotion ? 20 : 12 + u * 24;
    ctx.strokeStyle = `rgba(148, 248, 236, ${(alpha * (1 - u * 0.45)).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.from.x, p.from.y, ringR, 0, TAU);
    ctx.stroke();

    // Gentle answering glint on the aligned static vessel
    const dstR = reducedMotion ? 15 : 9 + u * 16;
    ctx.strokeStyle = `rgba(148, 248, 236, ${(alpha * 0.78).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(p.to.x, p.to.y, dstR, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Spirit-Realm overlay distinguishing mobile vessels with a double-silk tidal ring,
 * subtle stride direction indicator, and simultaneous-relay resonance highlight.
 */
export function drawMobileVesselSpiritOverlay(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  moveDir: 1 | -1,
  isBridgingZones: boolean,
  isPossessed: boolean,
  fxTime: number,
  reducedMotion: boolean,
  highContrast: boolean,
): void {
  const spin = reducedMotion ? 0 : fxTime * 0.85 * moveDir;
  const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(fxTime * 3.1);

  ctx.save();

  // Outer flowing double-silk tidal ring around mobile soul core
  const outerR = isPossessed ? 27 : 22;
  ctx.strokeStyle = isBridgingZones
    ? `rgba(210, 255, 246, ${(highContrast ? 0.95 : 0.82).toFixed(3)})`
    : `rgba(126, 244, 234, ${(highContrast ? 0.88 : 0.66 + 0.14 * pulse).toFixed(3)})`;
  ctx.lineWidth = isBridgingZones ? 2.0 : 1.5;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, outerR, spin, spin + TAU);
  ctx.stroke();

  ctx.strokeStyle = `rgba(92, 220, 212, ${(0.38 + 0.16 * pulse).toFixed(3)})`;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, outerR + 5, -spin * 0.7, -spin * 0.7 + TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle frozen-stride direction chevron on the leading side of the ring (pure geometry, zero text clutter)
  const tipX = pos.x + moveDir * (outerR + 10);
  const tipY = pos.y;
  ctx.strokeStyle = isBridgingZones
    ? 'rgba(232, 255, 248, 0.92)'
    : 'rgba(148, 246, 236, 0.78)';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tipX - moveDir * 4.5, tipY - 4.2);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tipX - moveDir * 4.5, tipY + 4.2);
  ctx.stroke();

  ctx.restore();
}
