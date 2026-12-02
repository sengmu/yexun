import {
  ActiveDominoCarrier,
  DominoContraptionState,
  DroppedPropKind,
  StageDroppedProp,
  evalCarrierWorldPos,
  evalCarrierWorldVel,
} from './dominoStage';
import { isMobileVesselNode } from './mobileVessels';
import { NodeDef, Vec2, clamp, vec2 } from './types';

export interface MidAirVesselSpec {
  id: string;
  chapter: number;
  name: string;
  action: string;
  propKind?: DroppedPropKind;
  carrierKinds?: ReadonlyArray<'ember' | 'paper' | 'splash' | 'rope'>;
  useCh1FallingStick?: boolean;
  reachRadius: number;
  arcReachRadius: number;
  arcLinkNodes: ReadonlyArray<string>;
  boostedLinkNodes: ReadonlyArray<string>;
  westFallbackNodeId: string;
  eastFallbackNodeId: string;
  eastThresholdX: number;
}

export interface MidAirLiveSnapshot {
  pos: Vec2;
  vel: Vec2;
  rot: number;
  sourceKind: 'falling_stick' | 'dropped_prop' | 'carrier';
  propRef?: StageDroppedProp;
  carrierRef?: ActiveDominoCarrier;
}

export interface MidAirRuntimeState {
  active: boolean;
  boosted: boolean;
  lastPos: Vec2;
  lastVel: Vec2;
  lastRot: number;
  connectedIds: string[];
  launchCueCooldown: number;
  wasActiveLastTick: boolean;
  redirectFlashT: number;
}

const TAU = Math.PI * 2;

export const CHAPTER_MIDAIR_VESSELS: Record<number, MidAirVesselSpec> = {
  1: {
    id: 'midair_stick1',
    chapter: 1,
    name: '腾空灵签',
    action: '半空拨签',
    propKind: 'bamboo_stick',
    useCh1FallingStick: true,
    reachRadius: 420,
    arcReachRadius: 540,
    arcLinkNodes: ['sticks', 'incense', 'candle', 'flag', 'drum', 'palanquin', 'horse'],
    boostedLinkNodes: ['palanquin', 'drum', 'horse', 'lantern'],
    westFallbackNodeId: 'sticks',
    eastFallbackNodeId: 'palanquin',
    eastThresholdX: 465,
  },
  2: {
    id: 'midair_lid2',
    chapter: 2,
    name: '飞旋水缸盖',
    action: '半空旋盖',
    propKind: 'brass_lid',
    reachRadius: 440,
    arcReachRadius: 560,
    arcLinkNodes: ['vat', 'censer', 'lampstand', 'teasign', 'umbrella', 'paperfig'],
    boostedLinkNodes: ['paperfig', 'drum', 'minisedan', 'teasign'],
    westFallbackNodeId: 'vat',
    eastFallbackNodeId: 'paperfig',
    eastThresholdX: 820,
  },
  6: {
    id: 'midair_shears6',
    chapter: 6,
    name: '脱手铁剪',
    action: '半空踢剪',
    propKind: 'scissors',
    reachRadius: 470,
    arcReachRadius: 650,
    arcLinkNodes: ['gong', 'porridge', 'palanquin', 'cake', 'paperfig', 'sedanrem', 'gengbang', 'drum'],
    boostedLinkNodes: ['gengbang', 'drum', 'horse', 'paperfig', 'palanquin', 'gong'],
    westFallbackNodeId: 'gong',
    eastFallbackNodeId: 'gengbang',
    eastThresholdX: 2050,
  },
  7: {
    id: 'midair_ember7',
    chapter: 7,
    name: '跨溪飞火',
    action: '半空催火渡溪',
    propKind: 'burnt_gold',
    carrierKinds: ['ember', 'paper'],
    reachRadius: 480,
    arcReachRadius: 700,
    arcLinkNodes: ['minisedan', 'sedanrope', 'lampstand', 'bridgerope', 'bridgebell', 'drum', 'gong', 'riverlamp', 'boat'],
    boostedLinkNodes: ['gong', 'riverlamp', 'boat', 'bridgebell', 'drum'],
    westFallbackNodeId: 'bridgebell',
    eastFallbackNodeId: 'gong',
    eastThresholdX: 1410,
  },
};

const MIDAIR_VESSEL_IDS = new Set<string>(
  Object.values(CHAPTER_MIDAIR_VESSELS).map((s) => s.id),
);

export function getMidAirVesselForChapter(chapter: number): MidAirVesselSpec | null {
  return CHAPTER_MIDAIR_VESSELS[chapter] ?? null;
}

export function isMidAirVesselNode(id: string): boolean {
  return MIDAIR_VESSEL_IDS.has(id);
}

export function createMidAirRuntimeState(): MidAirRuntimeState {
  return {
    active: false,
    boosted: false,
    lastPos: vec2(0, 0),
    lastVel: vec2(0, 0),
    lastRot: 0,
    connectedIds: [],
    launchCueCooldown: 0,
    wasActiveLastTick: false,
    redirectFlashT: -1,
  };
}

export function resetMidAirRuntimeState(state: MidAirRuntimeState): void {
  state.active = false;
  state.boosted = false;
  state.lastPos = vec2(0, 0);
  state.lastVel = vec2(0, 0);
  state.lastRot = 0;
  state.connectedIds = [];
  state.launchCueCooldown = 0;
  state.wasActiveLastTick = false;
  state.redirectFlashT = -1;
}

export function sampleMidAirLiveSnapshot(
  spec: MidAirVesselSpec,
  dominoState: DominoContraptionState,
  ch1FallingStick?: {
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    groundY: number;
    bounces: number;
    settledT: number;
  },
): MidAirLiveSnapshot | null {
  // 1. Ch1 dedicated falling fortune stick parabola (when still airborne or mid-bounce)
  if (spec.useCh1FallingStick && ch1FallingStick && ch1FallingStick.active) {
    const airborne =
      ch1FallingStick.settledT <= 0.001 &&
      (ch1FallingStick.bounces < 2 ||
        ch1FallingStick.y < ch1FallingStick.groundY - 1.0 ||
        Math.abs(ch1FallingStick.vy) > 12 ||
        Math.abs(ch1FallingStick.vx) > 12);
    if (airborne && Number.isFinite(ch1FallingStick.x) && Number.isFinite(ch1FallingStick.y)) {
      return {
        pos: vec2(ch1FallingStick.x, ch1FallingStick.y - 6),
        vel: vec2(ch1FallingStick.vx, ch1FallingStick.vy),
        rot: ch1FallingStick.rot,
        sourceKind: 'falling_stick',
      };
    }
  }

  // 2. Active bouncing / rolling rigid-body prop in dominoState.droppedProps
  if (spec.propKind) {
    for (let i = dominoState.droppedProps.length - 1; i >= 0; i--) {
      const p = dominoState.droppedProps[i];
      if (p.kind === spec.propKind && !p.settled && !p.removeNow) {
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
          return {
            pos: vec2(p.x, p.y - 8),
            vel: vec2(p.vx, p.vy),
            rot: p.rot,
            sourceKind: 'dropped_prop',
            propRef: p,
          };
        }
      }
    }
  }

  // 3. Active parabolic throw carrier in dominoState.carriers
  if (spec.carrierKinds && spec.carrierKinds.length > 0) {
    for (let i = dominoState.carriers.length - 1; i >= 0; i--) {
      const c = dominoState.carriers[i];
      if (
        c.motion === 'throw' &&
        c.u > 0.01 &&
        c.u < 0.99 &&
        (spec.carrierKinds as ReadonlyArray<string>).includes(c.carrier)
      ) {
        const cPos = evalCarrierWorldPos(c);
        const cVel = evalCarrierWorldVel(c);
        if (Number.isFinite(cPos.x) && Number.isFinite(cPos.y)) {
          return {
            pos: cPos,
            vel: cVel,
            rot: c.rot,
            sourceKind: 'carrier',
            carrierRef: c,
          };
        }
      }
    }
  }

  return null;
}

export function evaluateMidAirVesselLinks(
  spec: MidAirVesselSpec,
  pos: Vec2,
  boosted: boolean,
  nodes: Record<string, NodeDef>,
  resolveStaticPos: (id: string) => Vec2,
): string[] {
  const scored: Array<{ id: string; d: number }> = [];
  const arcSet = new Set(spec.arcLinkNodes);
  const boostSet = new Set(spec.boostedLinkNodes);

  for (const id of Object.keys(nodes)) {
    if (id === spec.id || isMidAirVesselNode(id)) continue;
    // Allow mid-air relay to link with carried mobile vessels too if close!
    const p = resolveStaticPos(id);
    const d = Math.hypot(p.x - pos.x, p.y - pos.y);
    const maxR =
      boosted && boostSet.has(id)
        ? Math.max(spec.arcReachRadius + 360, 960)
        : arcSet.has(id)
          ? spec.arcReachRadius
          : isMobileVesselNode(id)
            ? spec.reachRadius + 40
            : spec.reachRadius;
    if (d <= maxR) {
      scored.push({ id, d });
    }
  }

  scored.sort((a, b) => a.d - b.d);
  return scored.map((s) => s.id);
}

export function resolveMidAirLandingFallback(
  spec: MidAirVesselSpec,
  lastX: number,
  activeSpirit: 'acheng' | 'azao',
  nodes: Record<string, NodeDef>,
): string {
  if (spec.chapter === 6) {
    if (activeSpirit === 'azao') {
      if (nodes.gengbang) return 'gengbang';
      if (nodes.paperfig) return 'paperfig';
    } else {
      if (nodes.gong) return 'gong';
      if (nodes.palanquin) return 'palanquin';
    }
  }
  if (spec.chapter === 7) {
    if (lastX >= spec.eastThresholdX && nodes.gong) return 'gong';
    if (activeSpirit === 'azao') {
      if (nodes.drum) return 'drum';
      if (nodes.minisedan) return 'minisedan';
    } else {
      if (nodes.bridgebell) return 'bridgebell';
      if (nodes.lampstand) return 'lampstand';
    }
  }
  const preferred =
    lastX >= spec.eastThresholdX ? spec.eastFallbackNodeId : spec.westFallbackNodeId;
  if (nodes[preferred]) return preferred;
  if (nodes[spec.westFallbackNodeId]) return spec.westFallbackNodeId;
  if (nodes[spec.eastFallbackNodeId]) return spec.eastFallbackNodeId;
  const firstStatic = Object.keys(nodes).find(
    (k) => !isMidAirVesselNode(k) && !isMobileVesselNode(k),
  );
  return firstStatic ?? 'incense';
}

/**
 * Living-Realm catch-window telegraph: crisp celadon wind-ring & ink slipstream around
 * catchable airborne projectiles so players immediately spot the Spirit-stasis window.
 */
export function drawMidAirLivingCatchCue(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  vel: Vec2,
  isPossessed: boolean,
  boosted: boolean,
  fxTime: number,
  reducedMotion: boolean,
): void {
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
  const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(fxTime * 14.0);
  const ringR = (isPossessed ? 26 : 20) + (reducedMotion ? 0 : pulse * 4.5);

  ctx.save();

  // Soft celadon stasis-window aura
  const grad = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, ringR + 12);
  if (boosted || isPossessed) {
    grad.addColorStop(0, 'rgba(210, 255, 248, 0.56)');
    grad.addColorStop(0.55, 'rgba(96, 238, 224, 0.24)');
    grad.addColorStop(1, 'rgba(64, 208, 196, 0)');
  } else {
    grad.addColorStop(0, `rgba(164, 252, 242, ${(0.36 + 0.14 * pulse).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(72, 216, 206, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, ringR + 12, 0, TAU);
  ctx.fill();

  // Crisp segmented catch-ring brackets
  ctx.strokeStyle =
    boosted || isPossessed
      ? 'rgba(224, 255, 248, 0.92)'
      : `rgba(132, 248, 236, ${(0.68 + 0.22 * pulse).toFixed(3)})`;
  ctx.lineWidth = isPossessed ? 2.0 : 1.5;
  ctx.lineCap = 'round';
  const rot = reducedMotion ? 0 : fxTime * 4.2;
  for (let k = 0; k < 3; k++) {
    const a0 = rot + (k * TAU) / 3;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, ringR, a0, a0 + 1.15);
    ctx.stroke();
  }

  // Subtle trailing ink slipstream opposite velocity vector
  const speed = Math.hypot(vel.x, vel.y);
  if (!reducedMotion && speed > 24) {
    const ux = vel.x / speed;
    const uy = vel.y / speed;
    const tailLen = clamp(speed * 0.11, 14, 34);
    ctx.strokeStyle = 'rgba(176, 252, 244, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pos.x - ux * 8, pos.y - uy * 8);
    ctx.lineTo(pos.x - ux * (8 + tailLen), pos.y - uy * (8 + tailLen));
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Spirit-Realm stasis reticle around a mid-air caught projectile:
 * frozen time-dial ticks + ballistic momentum vector arrow indicating resume direction.
 */
export function drawMidAirSpiritStasisOverlay(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  vel: Vec2,
  boosted: boolean,
  isPossessed: boolean,
  fxTime: number,
  reducedMotion: boolean,
  highContrast: boolean,
): void {
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
  const breathe = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(fxTime * 3.6);
  const outerR = isPossessed ? 29 : 24;

  ctx.save();

  // Frozen time-stasis outer ring
  ctx.strokeStyle = boosted
    ? `rgba(255, 236, 168, ${(highContrast ? 0.96 : 0.88).toFixed(3)})`
    : `rgba(164, 252, 242, ${(highContrast ? 0.94 : 0.76 + 0.14 * breathe).toFixed(3)})`;
  ctx.lineWidth = isPossessed ? 2.1 : 1.6;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, outerR, 0, TAU);
  ctx.stroke();

  // 8 crisp frozen sundial stasis ticks around the rim
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const ang = (i * TAU) / 8;
    const r0 = outerR - 3.2;
    const r1 = outerR + (i % 2 === 0 ? 4.2 : 2.2);
    ctx.beginPath();
    ctx.moveTo(pos.x + Math.cos(ang) * r0, pos.y + Math.sin(ang) * r0);
    ctx.lineTo(pos.x + Math.cos(ang) * r1, pos.y + Math.sin(ang) * r1);
    ctx.stroke();
  }

  // Ballistic momentum vector arrow on the leading edge (shows frozen flight direction)
  const speed = Math.hypot(vel.x, vel.y);
  if (speed > 8) {
    const ux = vel.x / speed;
    const uy = vel.y / speed;
    const startR = outerR + 5;
    const tipR = outerR + 15;
    const sx = pos.x + ux * startR;
    const sy = pos.y + uy * startR;
    const tx = pos.x + ux * tipR;
    const ty = pos.y + uy * tipR;
    const px = -uy;
    const py = ux;

    ctx.strokeStyle = boosted ? 'rgba(255, 240, 176, 0.95)' : 'rgba(210, 255, 248, 0.90)';
    ctx.lineWidth = 1.85;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.moveTo(tx - ux * 5.2 + px * 3.8, ty - uy * 5.2 + py * 3.8);
    ctx.lineTo(tx, ty);
    ctx.lineTo(tx - ux * 5.2 - px * 3.8, ty - uy * 5.2 - py * 3.8);
    ctx.stroke();
  }

  ctx.restore();
}
