import { VIEW_W } from './data';
import type { YexunEngine } from './engine';
import { drawCachedRadialGlow } from './livingStage';
import { clamp, lerp, Vec2 } from './types';

const TAU = Math.PI * 2;
const SERIF_STACK = '"Noto Serif SC", "Songti SC", "STSong", serif';
const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥'] as const;
const GRAVITY = 960;
export const MAX_DOMINO_CHAIN_DEPTH = 6;

export type DominoCarrierKind = 'ember' | 'splash' | 'rope' | 'acoustic' | 'beam' | 'paper';
export type DroppedPropKind =
  | 'scissors'
  | 'rope_coil'
  | 'torn_slip'
  | 'burnt_gold'
  | 'bamboo_stick'
  | 'brass_lid';

export type DominoMotionMode = 'throw' | 'roll' | 'bounce' | 'wave';
export type DominoHandoffTrigger = 'impact' | 'bounce' | 'roll_contact' | 'settle';

export interface DroppedPropSpawnSpec {
  kind: DroppedPropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  vRot: number;
  groundY: number;
  groundOffset?: number;
  restitution?: number;
  friction?: number;
  rollingFriction?: number;
  wheelRadius?: number;
  maxBounces?: number;
  rollTargetX?: number;
  persistProp?: boolean;
}

export interface DominoChainEvent {
  chainId: string;
  fromId: string;
  targetId: string;
  stepIndex: number;
  totalSteps: number;
  motion: DominoMotionMode;
  handoffTrigger: DominoHandoffTrigger;
  contactPos: Vec2;
  contactVel: Vec2;
  bounceCount: number;
  remDt: number;
  vermilion: boolean;
}

export interface DominoRuleContext {
  engine: YexunEngine;
  chapter: number;
  actNodeId: string;
  activeSpirit: 'acheng' | 'azao';
  beforeFlags: Record<string, unknown>;
  beforeOpp2: string;
  groundYAt: (x: number) => number;
  nodePos: (id: string, dy?: number) => Vec2 | null;
  npcPos: (cid: string, dy?: number) => Vec2 | null;
}

export interface DominoTransferSpec {
  /** Source evidence / witness ID */
  fromId: string;
  /** Target evidence node ID — automatically invokes matching rule's `onChain` upon physical arrival */
  toNodeId?: string;
  /** Target witness NPC ID — startles/engages NPC at exact physical arrival */
  toNpcId?: string;
  from: Vec2;
  to: Vec2;
  /** Physical regime: throw (抛掷), bounce (反弹), roll (滚落), or wave (介质传导) */
  motion: DominoMotionMode;
  carrier?: DominoCarrierKind;
  propKind?: DroppedPropKind;
  /** Exact physical event that fires the `onChain` handoff */
  handoffOn?: DominoHandoffTrigger;
  /** Which bounce (1-based) fires `onChain` when `motion === 'bounce'` (default 1) */
  bounceTriggerCount?: number;
  /** Optional launch delay (0 for immediate sub-frame handoff) */
  delay?: number;
  /** Flight/travel duration for `throw` / `wave`, or max roll cap for `roll` */
  duration?: number;
  arcHeight?: number;
  vx?: number;
  vy?: number;
  vRot?: number;
  restitution?: number;
  friction?: number;
  rollingFriction?: number;
  groundOffset?: number;
  impulse?: number;
  dir?: 1 | -1;
  /** Concise Chinese label rendered as `连环 ① · ${stepLabel}` (zero brackets/slashes/arrows) */
  stepLabel?: string;
  /** Keep rigid-body prop grounded on stage after settling (default true when `propKind` is set) */
  persistProp?: boolean;
  dropProp?: DroppedPropSpawnSpec;
  pipOnArrive?: {
    label: string;
    tag: string;
    focusNodeId?: string;
    duration?: number;
  };
  terminalHitStop?: boolean;
  vermilion?: boolean;
  /** Optional inline continuation invoked right at physical contact (before/alongside target node's `onChain`) */
  onArriveChain?: (
    event: DominoChainEvent,
    ctx: DominoRuleContext,
  ) => DominoTransferSpec | DominoTransferSpec[] | null | void;
}

export interface DominoEvidenceRule {
  /** Chapter number (1..8), or 0 / undefined for chapter-agnostic rule */
  chapter?: number;
  /** Evidence / vessel node ID */
  nodeId: string;
  /** Optional guard condition evaluated against live puzzle state */
  canTrigger?: (ctx: DominoRuleContext) => boolean;
  /**
   * Fired when the player actuates `nodeId`: emits one or more physical transfers (`throw` / `bounce` / `roll` / `wave`).
   */
  onTrigger?: (
    ctx: DominoRuleContext,
  ) => DominoTransferSpec | DominoTransferSpec[] | null | void;
  /**
   * Fired at the exact sub-frame instant an upstream physical prop/medium collides with, rebounds into,
   * or rolls onto `nodeId`. Can trigger engine mutations and/or return downstream transfers!
   */
  onChain?: (
    event: DominoChainEvent,
    ctx: DominoRuleContext,
  ) => DominoTransferSpec | DominoTransferSpec[] | null | void;
}

/** Legacy beat spec kept compatible for callers constructing explicit beats */
export interface DominoBeatSpec {
  delay: number;
  duration: number;
  carrier: DominoCarrierKind;
  from: Vec2;
  to: Vec2;
  motion?: DominoMotionMode;
  arcHeight?: number;
  targetPropId?: string;
  targetNpcId?: string;
  impulse?: number;
  dir?: 1 | -1;
  stepLabel?: string;
  dropProp?: DroppedPropSpawnSpec;
  pipOnArrive?: {
    label: string;
    tag: string;
    focusNodeId?: string;
    duration?: number;
  };
  terminalHitStop?: boolean;
  vermilion?: boolean;
}

export interface DominoChainContinuation {
  chainId: string;
  fromId: string;
  toNodeId?: string;
  toNpcId?: string;
  stepIndex: number;
  totalSteps: number;
  handoffOn: DominoHandoffTrigger;
  impulse: number;
  dir: 1 | -1;
  stepLabel?: string;
  pipOnArrive?: {
    label: string;
    tag: string;
    focusNodeId?: string;
    duration?: number;
  };
  terminalHitStop?: boolean;
  vermilion?: boolean;
  ruleCtx?: DominoRuleContext;
  onArriveChain?: (
    event: DominoChainEvent,
    ctx: DominoRuleContext,
  ) => DominoTransferSpec | DominoTransferSpec[] | null | void;
}

export interface PendingDominoBeat {
  chainId: string;
  stepIndex: number;
  totalSteps: number;
  waitLeft: number;
  spec: DominoTransferSpec;
  ruleCtx?: DominoRuleContext;
}

export interface ActiveDominoCarrier {
  chainId: string;
  fromId: string;
  stepIndex: number;
  totalSteps: number;
  motion: 'throw' | 'wave';
  carrier: DominoCarrierKind;
  propKind?: DroppedPropKind;
  from: Vec2;
  to: Vec2;
  arcHeight: number;
  u: number;
  elapsed: number;
  duration: number;
  rot: number;
  vRot: number;
  targetPropId?: string;
  targetNpcId?: string;
  impulse: number;
  dir: 1 | -1;
  stepLabel?: string;
  dropProp?: DroppedPropSpawnSpec;
  pipOnArrive?: {
    label: string;
    tag: string;
    focusNodeId?: string;
    duration?: number;
  };
  terminalHitStop?: boolean;
  vermilion?: boolean;
  continuation?: DominoChainContinuation;
}

export interface DominoStepTag {
  stepIndex: number;
  text: string;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  vermilion: boolean;
}

export interface StageDroppedProp {
  kind: DroppedPropKind;
  motionMode: 'bounce' | 'roll';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  groundY: number;
  groundOffset: number;
  restitution: number;
  friction: number;
  rollingFriction: number;
  wheelRadius: number;
  bounces: number;
  maxBounces: number;
  bounceTriggerCount: number;
  rollTargetX?: number;
  rollElapsed: number;
  maxRollTime: number;
  persistProp: boolean;
  removeNow: boolean;
  settled: boolean;
  age: number;
  chainFired: boolean;
  continuation?: DominoChainContinuation;
}

export interface DominoChainLogEntry {
  chainId: string;
  stepIndex: number;
  phase: 'onTrigger' | 'onChain';
  fromId: string;
  targetId: string;
  motion: DominoMotionMode;
  handoffTrigger: DominoHandoffTrigger;
  contactPos: Vec2;
  bounceCount: number;
  remDtMs: number;
}

export interface DominoContraptionState {
  pendingBeats: PendingDominoBeat[];
  carriers: ActiveDominoCarrier[];
  tags: DominoStepTag[];
  droppedProps: StageDroppedProp[];
  chainLog: DominoChainLogEntry[];
  /** Live world X of the primary short-range (< 680px) active carrier/rolling prop for smooth camera follow */
  focusWorldX: number | null;
  chainSpanX: number;
  stats: {
    totalChainsLaunched: number;
    totalBeatsArrived: number;
    totalChainHandoffs: number;
    lastChainId: string;
  };
}

export interface DominoStepCallbacks {
  groundYAt?: (x: number) => number;
  resolveNodeRule?: (chapter: number, nodeId: string) => DominoEvidenceRule | undefined;
  onBeatLaunch?: (carrier: ActiveDominoCarrier) => void;
  onBeatArrive?: (
    info: {
      chainId: string;
      stepIndex: number;
      totalSteps: number;
      targetPropId?: string;
      targetNpcId?: string;
      from: Vec2;
      impulse: number;
      dir: 1 | -1;
      stepLabel?: string;
      pipOnArrive?: {
        label: string;
        tag: string;
        focusNodeId?: string;
        duration?: number;
      };
      terminalHitStop?: boolean;
      vermilion?: boolean;
    },
    impactPos: Vec2,
  ) => void;
  onDroppedPropBounce?: (prop: StageDroppedProp, bounceIdx: number) => void;
}

export function createDominoContraptionState(): DominoContraptionState {
  return {
    pendingBeats: [],
    carriers: [],
    tags: [],
    droppedProps: [],
    chainLog: [],
    focusWorldX: null,
    chainSpanX: 0,
    stats: {
      totalChainsLaunched: 0,
      totalBeatsArrived: 0,
      totalChainHandoffs: 0,
      lastChainId: '',
    },
  };
}

export function resetDominoContraptionState(
  state: DominoContraptionState,
  keepDroppedProps = false,
): void {
  state.pendingBeats.length = 0;
  state.carriers.length = 0;
  state.tags.length = 0;
  state.chainLog.length = 0;
  if (!keepDroppedProps) {
    state.droppedProps.length = 0;
  }
  state.focusWorldX = null;
  state.chainSpanX = 0;
}

function pushChainLog(state: DominoContraptionState, entry: DominoChainLogEntry): void {
  state.chainLog.push(entry);
  if (state.chainLog.length > 48) {
    state.chainLog.splice(0, state.chainLog.length - 48);
  }
}

export function evalCarrierWorldPos(c: ActiveDominoCarrier, uRaw = c.u): Vec2 {
  const u = clamp(uRaw, 0, 1);
  if (c.motion === 'throw') {
    // True constant-gravity ballistic parabola: y(u) = lerp(y0, y1, u) - 4 * H * u * (1 - u)
    const x = lerp(c.from.x, c.to.x, u);
    const y = lerp(c.from.y, c.to.y, u) - 4 * c.arcHeight * u * (1 - u);
    return { x, y };
  }
  const ease = c.carrier === 'acoustic' || c.carrier === 'beam' ? 1 - Math.pow(1 - u, 1.65) : u;
  const x = lerp(c.from.x, c.to.x, ease);
  const baseY = lerp(c.from.y, c.to.y, ease);
  const lift = -c.arcHeight * Math.sin(u * Math.PI);
  return { x, y: baseY + lift };
}

export function evalCarrierWorldVel(c: ActiveDominoCarrier, uRaw = c.u): Vec2 {
  const u = clamp(uRaw, 0, 1);
  const T = Math.max(0.06, c.duration);
  const vx = (c.to.x - c.from.x) / T;
  const vy = (c.to.y - c.from.y - 4 * c.arcHeight * (1 - 2 * u)) / T;
  return { x: vx, y: vy };
}

function pushStepTag(
  state: DominoContraptionState,
  stepIndex: number,
  label: string,
  x: number,
  y: number,
  vermilion: boolean,
): void {
  const numGlyph = CIRCLED_NUMS[Math.max(0, Math.min(CIRCLED_NUMS.length - 1, stepIndex - 1))];
  let targetY = y - 54;
  for (let i = 0; i < state.tags.length; i++) {
    const other = state.tags[i];
    if (Math.abs(other.x - x) < 128 && Math.abs(other.y - targetY) < 26) {
      targetY = other.y - 28;
    }
  }
  state.tags.push({
    stepIndex,
    text: `连环 ${numGlyph} · ${label}`,
    x,
    y: Math.max(82, targetY),
    age: 0,
    maxAge: 1.25,
    vermilion,
  });
  if (state.tags.length > 6) {
    state.tags.splice(0, state.tags.length - 6);
  }
}

export function spawnStageDroppedProp(
  state: DominoContraptionState,
  spec: DroppedPropSpawnSpec,
  instantSettle = false,
  continuation?: DominoChainContinuation,
  motionMode: 'bounce' | 'roll' = 'bounce',
  bounceTriggerCount = 1,
): StageDroppedProp {
  // Replace existing settled prop of the same kind so repeated runs never clutter the floor
  for (let i = state.droppedProps.length - 1; i >= 0; i--) {
    if (state.droppedProps[i].kind === spec.kind && state.droppedProps[i].settled) {
      state.droppedProps.splice(i, 1);
    }
  }

  const defaultRestitution =
    spec.kind === 'scissors'
      ? 0.38
      : spec.kind === 'brass_lid'
        ? 0.44
        : spec.kind === 'bamboo_stick'
          ? 0.34
          : 0.22;

  const terminalX =
    spec.rollTargetX !== undefined ? spec.rollTargetX : spec.x + spec.vx * 0.28;

  if (instantSettle) {
    const prop: StageDroppedProp = {
      kind: spec.kind,
      motionMode,
      x: terminalX,
      y: spec.groundY,
      vx: 0,
      vy: 0,
      rot: spec.kind === 'scissors' ? 0.38 : 0.12,
      vRot: 0,
      groundY: spec.groundY,
      groundOffset: spec.groundOffset ?? 6,
      restitution: spec.restitution ?? defaultRestitution,
      friction: spec.friction ?? 0.6,
      rollingFriction: spec.rollingFriction ?? 110,
      wheelRadius: spec.wheelRadius ?? 8,
      bounces: motionMode === 'bounce' ? 2 : 0,
      maxBounces: spec.maxBounces ?? 2,
      bounceTriggerCount,
      rollTargetX: spec.rollTargetX,
      rollElapsed: 0,
      maxRollTime: 0.75,
      persistProp: spec.persistProp ?? true,
      removeNow: spec.persistProp === false,
      settled: true,
      age: 1.0,
      chainFired: true,
      continuation: undefined,
    };
    if (prop.persistProp) {
      state.droppedProps.push(prop);
    }
    return prop;
  }

  const prop: StageDroppedProp = {
    kind: spec.kind,
    motionMode,
    x: spec.x,
    y: motionMode === 'roll' ? spec.groundY : spec.y,
    vx: spec.vx,
    vy: motionMode === 'roll' ? 0 : spec.vy,
    rot: 0,
    vRot: spec.vRot,
    groundY: spec.groundY,
    groundOffset: spec.groundOffset ?? 6,
    restitution: spec.restitution ?? defaultRestitution,
    friction: spec.friction ?? 0.6,
    rollingFriction: spec.rollingFriction ?? 110,
    wheelRadius: spec.wheelRadius ?? 8,
    bounces: 0,
    maxBounces: spec.maxBounces ?? 2,
    bounceTriggerCount: Math.max(1, bounceTriggerCount),
    rollTargetX: spec.rollTargetX,
    rollElapsed: 0,
    maxRollTime: 0.78,
    persistProp: spec.persistProp ?? true,
    removeNow: false,
    settled: false,
    age: 0,
    chainFired: false,
    continuation,
  };
  state.droppedProps.push(prop);
  return prop;
}

function normalizeTransfers(
  raw: DominoTransferSpec | DominoTransferSpec[] | null | void,
): DominoTransferSpec[] {
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

function defaultCarrierForSpec(spec: DominoTransferSpec): DominoCarrierKind {
  if (spec.carrier) return spec.carrier;
  if (spec.propKind === 'burnt_gold') return 'ember';
  if (spec.propKind === 'torn_slip' || spec.propKind === 'bamboo_stick') return 'paper';
  if (spec.propKind === 'rope_coil') return 'rope';
  return spec.motion === 'throw' ? 'paper' : 'acoustic';
}

function instantiateTransfer(
  state: DominoContraptionState,
  chainId: string,
  stepIndex: number,
  totalSteps: number,
  spec: DominoTransferSpec,
  reducedMotion: boolean,
  ruleCtx?: DominoRuleContext,
  callbacks?: DominoStepCallbacks,
  carryRemDt = 0,
): void {
  if (stepIndex > MAX_DOMINO_CHAIN_DEPTH) return;

  state.chainSpanX = Math.max(
    state.chainSpanX,
    Math.abs(spec.to.x - spec.from.x),
  );

  const dir: 1 | -1 = spec.dir ?? (spec.to.x >= spec.from.x ? 1 : -1);
  const handoffOn: DominoHandoffTrigger =
    spec.handoffOn ??
    (spec.motion === 'bounce'
      ? 'bounce'
      : spec.motion === 'roll'
        ? 'roll_contact'
        : 'impact');

  const continuation: DominoChainContinuation = {
    chainId,
    fromId: spec.fromId,
    toNodeId: spec.toNodeId,
    toNpcId: spec.toNpcId,
    stepIndex,
    totalSteps: Math.max(totalSteps, stepIndex),
    handoffOn,
    impulse: spec.impulse ?? 0.68,
    dir,
    stepLabel: spec.stepLabel,
    pipOnArrive: spec.pipOnArrive,
    terminalHitStop: spec.terminalHitStop,
    vermilion: spec.vermilion,
    ruleCtx,
    onArriveChain: spec.onArriveChain,
  };

  if (!reducedMotion && (spec.delay ?? 0) > 0.001) {
    state.pendingBeats.push({
      chainId,
      stepIndex,
      totalSteps: Math.max(totalSteps, stepIndex),
      waitLeft: Math.max(0, (spec.delay ?? 0) - carryRemDt),
      spec: { ...spec, delay: 0 },
      ruleCtx,
    });
    return;
  }

  if (reducedMotion) {
    const contactPos = { ...spec.to };
    if (spec.propKind) {
      const groundY = callbacks?.groundYAt
        ? Math.min(callbacks.groundYAt(spec.to.x) + (spec.groundOffset ?? 6), 562)
        : spec.to.y;
      spawnStageDroppedProp(
        state,
        {
          kind: spec.propKind,
          x: spec.from.x,
          y: spec.from.y,
          vx: spec.vx ?? dir * 90,
          vy: spec.vy ?? -180,
          vRot: spec.vRot ?? 10,
          groundY,
          groundOffset: spec.groundOffset ?? 6,
          rollTargetX: spec.motion === 'roll' ? spec.to.x : undefined,
          persistProp: spec.persistProp ?? true,
        },
        true,
        continuation,
        spec.motion === 'roll' ? 'roll' : 'bounce',
        spec.bounceTriggerCount ?? 1,
      );
      contactPos.y = groundY;
    } else if (spec.dropProp) {
      spawnStageDroppedProp(state, spec.dropProp, true);
    }

    fireChainHandoff(
      state,
      continuation,
      spec.motion,
      handoffOn,
      contactPos,
      { x: 0, y: 0 },
      spec.motion === 'bounce' ? 1 : 0,
      0,
      true,
      callbacks,
    );
    return;
  }

  // Live physical regimes:
  if (spec.motion === 'bounce' || spec.motion === 'roll') {
    const propKind: DroppedPropKind = spec.propKind ?? 'bamboo_stick';
    const groundOffset = spec.groundOffset ?? 6;
    const gStart = callbacks?.groundYAt
      ? Math.min(callbacks.groundYAt(spec.from.x) + groundOffset, 562)
      : Math.max(spec.from.y, spec.to.y);
    const gTarget = callbacks?.groundYAt
      ? Math.min(callbacks.groundYAt(spec.to.x) + groundOffset, 562)
      : spec.to.y;

    const dx = spec.to.x - spec.from.x;
    const defaultBounceDur = clamp(spec.duration ?? 0.34, 0.16, 0.65);
    // Solve initial (vx, vy) using exact constant-gravity time-to-floor so Bounce #1 lands right at `spec.to.x`
    const solvedVy =
      spec.vy ??
      clamp(
        (gTarget - spec.from.y - 0.5 * GRAVITY * defaultBounceDur * defaultBounceDur) /
          defaultBounceDur,
        -260,
        -75,
      );
    const dyDrop = Math.max(4, gTarget - spec.from.y);
    const tImpact =
      (-solvedVy + Math.sqrt(Math.max(0, solvedVy * solvedVy + 2 * GRAVITY * dyDrop))) / GRAVITY;
    const solvedVx =
      spec.vx ??
      (spec.motion === 'roll'
        ? (dx >= 0 ? 1 : -1) * clamp(Math.abs(dx) / Math.max(0.14, spec.duration ?? 0.24), 85, 340)
        : dx / Math.max(0.08, tImpact));

    const spawned = spawnStageDroppedProp(
      state,
      {
        kind: propKind,
        x: spec.from.x,
        y: spec.motion === 'roll' ? gStart : spec.from.y,
        vx: solvedVx,
        vy: spec.motion === 'roll' ? 0 : solvedVy,
        vRot: spec.vRot ?? (propKind === 'scissors' ? 15.4 : dir * 11.5),
        groundY: spec.motion === 'roll' ? gStart : gTarget,
        groundOffset,
        restitution: spec.restitution,
        friction: spec.friction,
        rollingFriction: spec.rollingFriction,
        rollTargetX: spec.motion === 'roll' ? spec.to.x : undefined,
        persistProp: spec.persistProp ?? true,
      },
      false,
      continuation,
      spec.motion,
      spec.bounceTriggerCount ?? 1,
    );

    if (carryRemDt > 1e-5) {
      stepSingleDroppedProp(state, spawned, carryRemDt, false, callbacks);
    }
    return;
  }

  // 'throw' or 'wave' carrier flight
  const carrierKind = defaultCarrierForSpec(spec);
  const defaultArc =
    spec.motion === 'throw'
      ? 52
      : carrierKind === 'ember'
        ? 46
        : carrierKind === 'splash'
          ? 50
          : carrierKind === 'paper'
            ? 34
            : carrierKind === 'rope'
              ? 10
              : 0;
  const duration = Math.max(0.08, spec.duration ?? 0.2);
  const carrier: ActiveDominoCarrier = {
    chainId,
    fromId: spec.fromId,
    stepIndex,
    totalSteps: Math.max(totalSteps, stepIndex),
    motion: spec.motion === 'throw' ? 'throw' : 'wave',
    carrier: carrierKind,
    propKind: spec.propKind,
    from: { ...spec.from },
    to: { ...spec.to },
    arcHeight: spec.arcHeight ?? defaultArc,
    u: 0,
    elapsed: 0,
    duration,
    rot: 0,
    vRot: spec.vRot ?? dir * 12.0,
    targetPropId: spec.toNodeId,
    targetNpcId: spec.toNpcId,
    impulse: spec.impulse ?? 0.68,
    dir,
    stepLabel: spec.stepLabel,
    dropProp: spec.dropProp,
    pipOnArrive: spec.pipOnArrive,
    terminalHitStop: spec.terminalHitStop,
    vermilion: spec.vermilion,
    continuation,
  };
  state.carriers.push(carrier);
  callbacks?.onBeatLaunch?.(carrier);

  if (carryRemDt > 1e-5) {
    stepSingleCarrier(state, carrier, carryRemDt, false, callbacks);
    if (carrier.u >= 1.0) {
      const idx = state.carriers.indexOf(carrier);
      if (idx >= 0) state.carriers.splice(idx, 1);
    }
  }
}

function fireChainHandoff(
  state: DominoContraptionState,
  cont: DominoChainContinuation,
  motion: DominoMotionMode,
  triggerKind: DominoHandoffTrigger,
  contactPos: Vec2,
  contactVel: Vec2,
  bounceCount: number,
  remDt: number,
  reducedMotion: boolean,
  callbacks?: DominoStepCallbacks,
): void {
  if (cont.stepLabel) {
    pushStepTag(
      state,
      cont.stepIndex,
      cont.stepLabel,
      contactPos.x,
      contactPos.y,
      Boolean(cont.vermilion),
    );
  }
  state.stats.totalBeatsArrived += 1;

  const targetId = cont.toNodeId ?? cont.toNpcId ?? 'stage';
  pushChainLog(state, {
    chainId: cont.chainId,
    stepIndex: cont.stepIndex,
    phase: cont.stepIndex === 1 ? 'onTrigger' : 'onChain',
    fromId: cont.fromId,
    targetId,
    motion,
    handoffTrigger: triggerKind,
    contactPos: { x: contactPos.x, y: contactPos.y },
    bounceCount,
    remDtMs: Math.round(remDt * 10000) / 10,
  });

  callbacks?.onBeatArrive?.(
    {
      chainId: cont.chainId,
      stepIndex: cont.stepIndex,
      totalSteps: cont.totalSteps,
      targetPropId: cont.toNodeId,
      targetNpcId: cont.toNpcId,
      from: contactPos,
      impulse: cont.impulse,
      dir: cont.dir,
      stepLabel: cont.stepLabel,
      pipOnArrive: cont.pipOnArrive,
      terminalHitStop: cont.terminalHitStop,
      vermilion: cont.vermilion,
    },
    contactPos,
  );

  if (cont.stepIndex >= MAX_DOMINO_CHAIN_DEPTH || !cont.ruleCtx) {
    return;
  }

  const event: DominoChainEvent = {
    chainId: cont.chainId,
    fromId: cont.fromId,
    targetId,
    stepIndex: cont.stepIndex,
    totalSteps: cont.totalSteps,
    motion,
    handoffTrigger: triggerKind,
    contactPos: { x: contactPos.x, y: contactPos.y },
    contactVel: { x: contactVel.x, y: contactVel.y },
    bounceCount,
    remDt,
    vermilion: Boolean(cont.vermilion),
  };

  const nextSpecs: DominoTransferSpec[] = [];
  if (cont.onArriveChain) {
    nextSpecs.push(...normalizeTransfers(cont.onArriveChain(event, cont.ruleCtx)));
  }
  if (cont.toNodeId && callbacks?.resolveNodeRule) {
    const targetRule = callbacks.resolveNodeRule(cont.ruleCtx.chapter, cont.toNodeId);
    if (targetRule?.onChain) {
      nextSpecs.push(...normalizeTransfers(targetRule.onChain(event, cont.ruleCtx)));
    }
  }

  if (nextSpecs.length > 0) {
    state.stats.totalChainHandoffs += nextSpecs.length;
    const nextStepIdx = cont.stepIndex + 1;
    const estTotal = Math.max(cont.totalSteps, nextStepIdx);
    for (let i = 0; i < nextSpecs.length; i++) {
      instantiateTransfer(
        state,
        cont.chainId,
        nextStepIdx,
        estTotal,
        nextSpecs[i],
        reducedMotion,
        cont.ruleCtx,
        callbacks,
        remDt,
      );
    }
  }
}

/**
 * Launches a declarative `onTrigger -> onChain` physical domino cascade from transfer specs.
 */
export function launchDominoTransfers(
  state: DominoContraptionState,
  chainId: string,
  transfers: DominoTransferSpec[],
  reducedMotion: boolean,
  ruleCtx?: DominoRuleContext,
  callbacks?: DominoStepCallbacks,
  plannedStepsHint = 2,
): void {
  if (transfers.length === 0) return;
  state.stats.totalChainsLaunched += 1;
  state.stats.lastChainId = chainId;

  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < transfers.length; i++) {
    minX = Math.min(minX, transfers[i].from.x, transfers[i].to.x);
    maxX = Math.max(maxX, transfers[i].from.x, transfers[i].to.x);
  }
  state.chainSpanX = Math.max(0, maxX - minX);

  const totalSteps = Math.max(plannedStepsHint, transfers.length);
  for (let i = 0; i < transfers.length; i++) {
    instantiateTransfer(
      state,
      chainId,
      1,
      totalSteps,
      transfers[i],
      reducedMotion,
      ruleCtx,
      callbacks,
      0,
    );
  }
}

/**
 * Backward-compatible helper that converts multi-beat `DominoBeatSpec[]` into chained physical transfers.
 */
export function launchDominoChain(
  state: DominoContraptionState,
  chainId: string,
  beats: DominoBeatSpec[],
  reducedMotion: boolean,
  callbacks?: DominoStepCallbacks,
  ruleCtx?: DominoRuleContext,
): void {
  if (beats.length === 0) return;
  // Convert sequential beats into a true `onArriveChain` linked chain so Beat i+1 only fires when Beat i physically arrives!
  const buildSpecAt = (idx: number): DominoTransferSpec => {
    const b = beats[idx];
    return {
      fromId: idx === 0 ? (ruleCtx?.actNodeId ?? 'origin') : (beats[idx - 1].targetPropId ?? beats[idx - 1].targetNpcId ?? `step_${idx}`),
      toNodeId: b.targetPropId,
      toNpcId: b.targetNpcId,
      from: { ...b.from },
      to: { ...b.to },
      motion: b.motion ?? (b.carrier === 'ember' || b.carrier === 'splash' ? 'throw' : 'wave'),
      carrier: b.carrier,
      delay: idx === 0 ? b.delay : 0,
      duration: b.duration,
      arcHeight: b.arcHeight,
      impulse: b.impulse,
      dir: b.dir,
      stepLabel: b.stepLabel,
      dropProp: b.dropProp,
      pipOnArrive: b.pipOnArrive,
      terminalHitStop: b.terminalHitStop,
      vermilion: b.vermilion,
      onArriveChain:
        idx + 1 < beats.length
          ? () => buildSpecAt(idx + 1)
          : undefined,
    };
  };

  const dummyCtx: DominoRuleContext = ruleCtx ?? {
    engine: null as unknown as YexunEngine,
    chapter: 0,
    actNodeId: 'origin',
    activeSpirit: 'acheng',
    beforeFlags: {},
    beforeOpp2: '',
    groundYAt: (x) => 540 + x * 0,
    nodePos: () => null,
    npcPos: () => null,
  };

  launchDominoTransfers(
    state,
    chainId,
    [buildSpecAt(0)],
    reducedMotion,
    dummyCtx,
    callbacks,
    beats.length,
  );
}

function stepSingleCarrier(
  state: DominoContraptionState,
  c: ActiveDominoCarrier,
  dt: number,
  reducedMotion: boolean,
  callbacks?: DominoStepCallbacks,
): void {
  const prevElapsed = c.elapsed;
  c.elapsed += dt;
  c.rot += c.vRot * dt;
  c.u = clamp(c.elapsed / c.duration, 0, 1);

  if (c.elapsed >= c.duration) {
    const timeToImpact = Math.max(0, c.duration - prevElapsed);
    const remDt = Math.max(0, dt - timeToImpact);
    c.u = 1.0;
    const impactPos = { ...c.to };
    const impactVel = evalCarrierWorldVel(c, 1.0);

    if (c.dropProp) {
      spawnStageDroppedProp(state, c.dropProp, reducedMotion);
    }

    if (c.continuation) {
      fireChainHandoff(
        state,
        c.continuation,
        c.motion,
        'impact',
        impactPos,
        impactVel,
        0,
        remDt,
        reducedMotion,
        callbacks,
      );
    }
  }
}

function stepSingleDroppedProp(
  state: DominoContraptionState,
  p: StageDroppedProp,
  dt: number,
  reducedMotion: boolean,
  callbacks?: DominoStepCallbacks,
): void {
  p.age += dt;
  if (p.settled) return;

  if (p.kind === 'rope_coil') {
    if (p.age >= 0.26) {
      p.settled = true;
      if (p.continuation && !p.chainFired) {
        const cont = p.continuation;
        p.chainFired = true;
        p.continuation = undefined;
        fireChainHandoff(
          state,
          cont,
          'bounce',
          'settle',
          { x: p.x, y: p.y },
          { x: 0, y: 0 },
          1,
          0,
          reducedMotion,
          callbacks,
        );
      } else {
        p.continuation = undefined;
      }
    }
    return;
  }

  if (p.motionMode === 'roll') {
    const prevX = p.x;
    p.rollElapsed += dt;
    const gAt = callbacks?.groundYAt;
    const slope = gAt ? (gAt(p.x + 8) - gAt(p.x - 8)) / 16 : 0;
    const dirSign: 1 | -1 =
      p.rollTargetX !== undefined
        ? p.rollTargetX >= p.x
          ? 1
          : -1
        : p.vx >= 0
          ? 1
          : -1;

    // Decelerate with rolling friction + slope gravity while preserving minimum approach speed to rollTargetX
    const nextSpeed = Math.abs(p.vx) + (slope * dirSign * 320 - p.rollingFriction) * dt;
    p.vx = dirSign * (p.rollTargetX !== undefined ? Math.max(72, nextSpeed) : Math.max(0, nextSpeed));
    p.x += p.vx * dt;
    p.groundY = gAt ? Math.min(gAt(p.x) + p.groundOffset, 562) : p.groundY;
    p.y = p.groundY;
    p.rot += (p.vx / Math.max(4, p.wheelRadius)) * dt;

    const reachedTarget =
      p.rollTargetX !== undefined
        ? (prevX - p.rollTargetX) * (p.x - p.rollTargetX) <= 0 ||
          Math.abs(p.x - p.rollTargetX) <= 2.5 ||
          p.rollElapsed >= p.maxRollTime
        : Math.abs(p.vx) <= 6 || p.rollElapsed >= p.maxRollTime;

    if (reachedTarget) {
      const stepDx = Math.abs(p.x - prevX);
      const alpha =
        p.rollTargetX !== undefined && stepDx > 1e-4
          ? clamp(Math.abs(p.rollTargetX - prevX) / stepDx, 0, 1)
          : 1;
      const remDt = Math.max(0, (1 - alpha) * dt);
      if (p.rollTargetX !== undefined) {
        p.x = p.rollTargetX;
        p.groundY = gAt ? Math.min(gAt(p.x) + p.groundOffset, 562) : p.groundY;
        p.y = p.groundY;
      }
      const arrivalVx = p.vx;
      p.vx = 0;
      p.vy = 0;
      p.vRot = 0;
      p.settled = true;
      if (!p.persistProp) {
        p.removeNow = true;
      }
      if (p.continuation && !p.chainFired) {
        const cont = p.continuation;
        p.chainFired = true;
        p.continuation = undefined;
        fireChainHandoff(
          state,
          cont,
          'roll',
          'roll_contact',
          { x: p.x, y: p.y },
          { x: arrivalVx, y: 0 },
          p.bounces,
          remDt,
          reducedMotion,
          callbacks,
        );
      } else {
        p.continuation = undefined;
      }
    }
    return;
  }

  // 'bounce' rigid-body gravity + restitution rebound
  const prevX = p.x;
  const prevY = p.y;
  const gravityScale = p.kind === 'torn_slip' || p.kind === 'burnt_gold' ? 0.28 : 1.0;
  p.vy += GRAVITY * gravityScale * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.rot += p.vRot * dt;
  if (p.kind === 'torn_slip' || p.kind === 'burnt_gold') {
    p.x += Math.sin(p.age * 9.5) * 26 * dt;
  }
  if (callbacks?.groundYAt && p.kind !== 'scissors') {
    // Follow ground contour dynamically while falling
    p.groundY = Math.min(callbacks.groundYAt(p.x) + p.groundOffset, 562);
  }

  if (p.y >= p.groundY) {
    const dyStep = p.y - prevY;
    const alpha = dyStep > 1e-4 ? clamp((p.groundY - prevY) / dyStep, 0, 1) : 1;
    const remDt = Math.max(0, (1 - alpha) * dt);
    const contactX = lerp(prevX, p.x, alpha);
    p.x = contactX;
    p.y = p.groundY;

    const canRebound =
      p.bounces < p.maxBounces &&
      Math.abs(p.vy) > 58 &&
      (p.kind === 'scissors' || p.kind === 'bamboo_stick' || p.kind === 'brass_lid');

    if (canRebound) {
      p.vy = -Math.abs(p.vy) * p.restitution;
      p.vx *= p.friction;
      p.vRot *= 0.48;
      p.bounces += 1;
      callbacks?.onDroppedPropBounce?.(p, p.bounces);
      const reboundVel = { x: p.vx, y: p.vy };
      if (remDt > 1e-5) {
        p.vy += GRAVITY * gravityScale * remDt;
        p.x += p.vx * remDt;
        p.y = Math.min(p.groundY, p.groundY + p.vy * remDt);
        p.rot += p.vRot * remDt;
      }

      if (
        p.continuation &&
        !p.chainFired &&
        p.continuation.handoffOn === 'bounce' &&
        p.bounces >= p.bounceTriggerCount
      ) {
        const cont = p.continuation;
        p.chainFired = true;
        p.continuation = undefined;
        fireChainHandoff(
          state,
          cont,
          'bounce',
          'bounce',
          { x: contactX, y: p.groundY },
          reboundVel,
          p.bounces,
          remDt,
          reducedMotion,
          callbacks,
        );
      }
    } else {
      // Transition to ground roll if `rollTargetX` was requested, otherwise settle
      if (p.rollTargetX !== undefined && Math.abs(p.x - p.rollTargetX) > 3.5) {
        p.motionMode = 'roll';
        p.vy = 0;
        const dirToRoll: 1 | -1 = p.rollTargetX >= p.x ? 1 : -1;
        p.vx = dirToRoll * Math.max(Math.abs(p.vx), 96);
        if (p.bounces === 0) {
          p.bounces = 1;
          callbacks?.onDroppedPropBounce?.(p, 1);
        }
        if (remDt > 1e-5) {
          stepSingleDroppedProp(state, p, remDt, reducedMotion, callbacks);
        }
        return;
      }

      p.vy = 0;
      p.vx = 0;
      p.vRot = 0;
      p.rot = p.kind === 'scissors' ? 0.34 : 0.12;
      p.settled = true;
      if (!p.persistProp) {
        p.removeNow = true;
      }
      if (p.kind === 'scissors' && p.bounces === 0) {
        p.bounces = 1;
        callbacks?.onDroppedPropBounce?.(p, 1);
      }
      if (p.continuation && !p.chainFired) {
        const cont = p.continuation;
        p.chainFired = true;
        p.continuation = undefined;
        fireChainHandoff(
          state,
          cont,
          'bounce',
          cont.handoffOn === 'bounce' ? 'bounce' : 'settle',
          { x: p.x, y: p.groundY },
          { x: 0, y: 0 },
          Math.max(1, p.bounces),
          remDt,
          reducedMotion,
          callbacks,
        );
      } else {
        p.continuation = undefined;
      }
    }
  }
}

/**
 * Advances all queued domino beats, flying physical carriers, and bouncing/rolling rigid-body props.
 * Strictly freezes 100% of physical motion while in Spirit Realm (`spiritFrozen === true`).
 */
export function stepDominoContraptions(
  state: DominoContraptionState,
  dt: number,
  spiritFrozen: boolean,
  reducedMotion: boolean,
  callbacks?: DominoStepCallbacks,
): void {
  if (dt <= 0) return;

  if (!spiritFrozen) {
    let tw = 0;
    for (let i = 0; i < state.tags.length; i++) {
      const tag = state.tags[i];
      tag.age += dt;
      if (tag.age < tag.maxAge) {
        state.tags[tw++] = tag;
      }
    }
    state.tags.length = tw;
  }

  // CRITICAL GHOST TRICK RULE: Spirit Realm freezes time 100% — thrown projectiles, bouncing iron scissors,
  // and rolling bamboo fortune sticks hang motionless in space!
  if (spiritFrozen) {
    return;
  }

  // 1. Dispatch any delayed beats
  if (state.pendingBeats.length > 0) {
    const snapshot = state.pendingBeats.splice(0, state.pendingBeats.length);
    for (let i = 0; i < snapshot.length; i++) {
      const pb = snapshot[i];
      pb.waitLeft -= dt;
      if (pb.waitLeft <= 0) {
        instantiateTransfer(
          state,
          pb.chainId,
          pb.stepIndex,
          pb.totalSteps,
          pb.spec,
          reducedMotion,
          pb.ruleCtx,
          callbacks,
          Math.max(0, -pb.waitLeft),
        );
      } else {
        state.pendingBeats.push(pb);
      }
    }
  }

  // 2. Advance active flying carriers (`throw` / `wave`); snapshot length so `onChain` spawns aren't double-stepped
  let trackedX: number | null = null;
  const initialCarriers = state.carriers.slice();
  for (let i = 0; i < initialCarriers.length; i++) {
    const c = initialCarriers[i];
    if (!state.carriers.includes(c)) continue;
    stepSingleCarrier(state, c, dt, reducedMotion, callbacks);
    if (c.u >= 1.0) {
      const idx = state.carriers.indexOf(c);
      if (idx >= 0) state.carriers.splice(idx, 1);
    } else if (!reducedMotion && state.chainSpanX > 40 && state.chainSpanX < 680) {
      trackedX = evalCarrierWorldPos(c).x;
    }
  }

  // 3. Advance rigid-body bouncing & rolling props
  const initialProps = state.droppedProps.slice();
  for (let i = 0; i < initialProps.length; i++) {
    const p = initialProps[i];
    if (!state.droppedProps.includes(p)) continue;
    stepSingleDroppedProp(state, p, dt, reducedMotion, callbacks);
    if (p.removeNow) {
      const idx = state.droppedProps.indexOf(p);
      if (idx >= 0) state.droppedProps.splice(idx, 1);
    } else if (!p.settled && trackedX === null && !reducedMotion && state.chainSpanX > 40 && state.chainSpanX < 680) {
      trackedX = p.x;
    }
  }

  // Also check if an `onChain` handoff just spawned a fresh carrier during this frame
  if (trackedX === null && !reducedMotion && state.chainSpanX > 40 && state.chainSpanX < 680) {
    if (state.carriers.length > 0) {
      trackedX = evalCarrierWorldPos(state.carriers[state.carriers.length - 1]).x;
    }
  }
  state.focusWorldX = trackedX;
}

function drawCutCornerRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut = 4,
): void {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawRigidPropGlyph(
  ctx: CanvasRenderingContext2D,
  kind: DroppedPropKind,
  rot: number,
  spirit: boolean,
  settled: boolean,
  age: number,
  fxTime: number,
): void {
  if (kind === 'scissors') {
    ctx.rotate(rot);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = spirit ? '#a4f4ea' : '#cfd8e3';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(18, 3);
    ctx.stroke();

    ctx.strokeStyle = spirit ? '#7be0d6' : '#9aa8b8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.lineTo(17, -4);
    ctx.stroke();

    ctx.strokeStyle = spirit ? '#5ed4c8' : '#3a434e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-18, -6, 6.2, 4.4, -0.25, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-18, 6, 6.2, 4.4, 0.25, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = '#f0c978';
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, TAU);
    ctx.fill();
    if (!settled || Math.sin(fxTime * 2.8) > 0.65) {
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(9, -5);
      ctx.lineTo(15, 3);
      ctx.stroke();
    }
  } else if (kind === 'bamboo_stick') {
    ctx.rotate(settled ? 0.08 : rot);
    // Warm aged bamboo fortune slip + vermilion tip
    ctx.fillStyle = spirit ? '#a4f4ea' : '#dfc184';
    ctx.fillRect(-13, -2.2, 26, 4.4);
    ctx.fillStyle = '#d84a3a';
    ctx.fillRect(8, -2.2, 5, 4.4);
  } else if (kind === 'brass_lid') {
    ctx.rotate(rot);
    ctx.fillStyle = spirit ? '#8eece0' : '#deb462';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 4.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff0c2';
    ctx.beginPath();
    ctx.arc(0, -3.5, 2.1, 0, TAU);
    ctx.fill();
  } else if (kind === 'rope_coil') {
    const tighten = clamp(age / 0.26, 0, 1);
    const spread = lerp(9, 4.5, tighten);
    ctx.strokeStyle = spirit ? '#9ef2e8' : '#d8ae68';
    ctx.lineWidth = 3.2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * spread - 2, -9);
      ctx.lineTo(k * spread + 2, 9);
      ctx.stroke();
    }
  } else if (kind === 'torn_slip') {
    ctx.rotate(rot);
    ctx.fillStyle = spirit ? 'rgba(182, 244, 236, 0.88)' : 'rgba(238, 226, 198, 0.92)';
    ctx.fillRect(-9, -5, 18, 10);
    ctx.strokeStyle = 'rgba(168, 72, 54, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(5, -1);
    ctx.moveTo(-6, 2);
    ctx.lineTo(3, 2);
    ctx.stroke();
  } else {
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(218, 146, 56, 0.86)';
    ctx.fillRect(-7, -4, 14, 8);
    ctx.fillStyle = 'rgba(42, 24, 18, 0.82)';
    ctx.fillRect(2, -4, 5, 8);
  }
}

function drawDroppedProp(
  ctx: CanvasRenderingContext2D,
  p: StageDroppedProp,
  spirit: boolean,
  fxTime: number,
): void {
  ctx.save();
  const heightAboveGround = Math.max(0, p.groundY - p.y);
  const shadowScale = clamp(1 - heightAboveGround / 180, 0.35, 1.0);
  if (p.kind !== 'rope_coil') {
    ctx.fillStyle = `rgba(6, 10, 16, ${(0.38 * shadowScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.groundY + 3, 15 * shadowScale, 3.8 * shadowScale, 0, 0, TAU);
    ctx.fill();
  }

  ctx.translate(p.x, p.y);
  drawRigidPropGlyph(ctx, p.kind, p.rot, spirit, p.settled, p.age, fxTime);

  if (spirit && !p.settled) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(132, 246, 236, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * Renders all active Rube Goldberg physical domino carriers, bouncing/rolling rigid-body stage props,
 * Spirit-Realm frozen mid-air/mid-roll trajectory halos, and cut-corner Xuan-paper step tags in world space.
 */
export function drawDominoContraptions(
  ctx: CanvasRenderingContext2D,
  g: YexunEngine,
  state: DominoContraptionState,
): void {
  if (
    state.droppedProps.length === 0 &&
    state.carriers.length === 0 &&
    state.tags.length === 0
  ) {
    return;
  }

  const minVisX = g.camX - 180;
  const maxVisX = g.camX + VIEW_W + 180;

  // 1. Render grounded, bouncing, or rolling rigid-body stage props
  for (let i = 0; i < state.droppedProps.length; i++) {
    const dp = state.droppedProps[i];
    if (dp.x < minVisX || dp.x > maxVisX) continue;
    drawDroppedProp(ctx, dp, g.spirit, g.fxTime);
    if (g.spirit && !dp.settled) {
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(132, 246, 236, 0.68)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (dp.motionMode === 'roll' && dp.rollTargetX !== undefined) {
        ctx.moveTo(dp.x, dp.y);
        ctx.lineTo(dp.rollTargetX, dp.groundY);
      } else {
        ctx.moveTo(dp.x, dp.y + 12);
        ctx.lineTo(dp.x + dp.vx * 0.18, dp.groundY);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2. Render active physical carriers (`throw` projectiles & `wave` mediums)
  for (let i = 0; i < state.carriers.length; i++) {
    const c = state.carriers[i];
    const head = evalCarrierWorldPos(c, c.u);
    if (
      Math.max(c.from.x, c.to.x, head.x) < minVisX ||
      Math.min(c.from.x, c.to.x, head.x) > maxVisX
    ) {
      continue;
    }

    ctx.save();
    ctx.lineCap = 'round';

    if (c.propKind) {
      // Thrown rigid-body prop riding exact parabolic trajectory + trailing motion arc
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const su = clamp(c.u - (1 - s / 6) * 0.22, 0, c.u);
        const pt = evalCarrierWorldPos(c, su);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = c.vermilion ? 'rgba(244, 112, 84, 0.55)' : 'rgba(242, 212, 148, 0.52)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.save();
      ctx.translate(head.x, head.y);
      drawRigidPropGlyph(ctx, c.propKind, c.rot, g.spirit, false, c.elapsed, g.fxTime);
      ctx.restore();
    } else if (c.carrier === 'ember') {
      drawCachedRadialGlow(ctx, head.x, head.y, 34, 1.0, 0.56, 0.18, 0.58);
      const segs = 9;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const su = clamp(c.u - (1 - s / segs) * 0.26, 0, c.u);
        const pt = evalCarrierWorldPos(c, su);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = c.vermilion ? 'rgba(244, 96, 68, 0.78)' : 'rgba(255, 142, 48, 0.82)';
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 238, 182, 0.96)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(head.x, head.y, 4.4, 0, TAU);
      ctx.fill();
    } else if (c.carrier === 'splash') {
      drawCachedRadialGlow(ctx, head.x, head.y, 28, 0.62, 0.92, 0.96, 0.36);
      for (let d = 0; d < 5; d++) {
        const du = clamp(c.u - d * 0.055, 0, 1);
        const pt = evalCarrierWorldPos(c, du);
        const offY = Math.sin(d * 2.1 + c.u * 10) * 5;
        const rad = 3.8 - d * 0.5;
        ctx.fillStyle = `rgba(186, 242, 248, ${(0.9 - d * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + offY, rad * 1.25, rad * 0.85, 0.3, 0, TAU);
        ctx.fill();
      }
    } else if (c.carrier === 'rope') {
      const segs = 16;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const bx = lerp(c.from.x, c.to.x, f);
        const by = lerp(c.from.y, c.to.y, f);
        const distFromWave = Math.abs(f - c.u);
        const packet = Math.max(0, 1 - distFromWave / 0.28);
        const amp = Math.sin((f - c.u) * 26) * 9.5 * packet * (1 - c.u * 0.35);
        if (s === 0) ctx.moveTo(bx, by + amp);
        else ctx.lineTo(bx, by + amp);
      }
      ctx.strokeStyle = 'rgba(232, 192, 118, 0.88)';
      ctx.lineWidth = 3.0;
      ctx.stroke();
      drawCachedRadialGlow(ctx, head.x, head.y, 22, 0.95, 0.78, 0.42, 0.44);
    } else if (c.carrier === 'acoustic') {
      const ang = Math.atan2(c.to.y - c.from.y, c.to.x - c.from.x);
      const distTotal = Math.max(40, Math.hypot(c.to.x - c.from.x, c.to.y - c.from.y));
      const frontR = Math.max(18, distTotal * clamp(c.u, 0.08, 1.0));
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rr = Math.max(10, frontR - rIdx * 22);
        const alpha = (1 - c.u * 0.55) * (0.76 - rIdx * 0.2);
        if (alpha <= 0.03) continue;
        ctx.strokeStyle = c.vermilion
          ? `rgba(244, 114, 86, ${alpha.toFixed(3)})`
          : `rgba(246, 206, 116, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.8 - rIdx * 0.6;
        ctx.beginPath();
        ctx.arc(c.from.x, c.from.y, rr, ang - 0.52, ang + 0.52);
        ctx.stroke();
      }
    } else if (c.carrier === 'beam') {
      const reachX = lerp(c.from.x, c.to.x, clamp(c.u * 1.25, 0, 1));
      const reachY = lerp(c.from.y, c.to.y, clamp(c.u * 1.25, 0, 1));
      const spread = 28 * clamp(c.u * 1.3, 0.2, 1);
      const perpAngle = Math.atan2(reachY - c.from.y, reachX - c.from.x) + Math.PI * 0.5;
      const px = Math.cos(perpAngle) * spread;
      const py = Math.sin(perpAngle) * spread;

      const grad = ctx.createLinearGradient(c.from.x, c.from.y, reachX, reachY);
      grad.addColorStop(0, 'rgba(255, 224, 146, 0.46)');
      grad.addColorStop(1, 'rgba(255, 208, 116, 0.08)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(c.from.x, c.from.y);
      ctx.lineTo(reachX + px, reachY + py);
      ctx.lineTo(reachX - px, reachY - py);
      ctx.closePath();
      ctx.fill();
      drawCachedRadialGlow(ctx, reachX, reachY, 38, 1.0, 0.84, 0.46, 0.42);
    } else {
      for (let k = 0; k < 4; k++) {
        const ku = clamp(c.u - k * 0.07, 0, 1);
        const pt = evalCarrierWorldPos(c, ku);
        const swirlX = Math.cos(ku * 12 + k * 1.7) * 8;
        const swirlY = Math.sin(ku * 12 + k * 1.7) * 6;
        ctx.save();
        ctx.translate(pt.x + swirlX, pt.y + swirlY);
        ctx.rotate(ku * 7 + k);
        ctx.fillStyle = c.vermilion ? 'rgba(236, 92, 68, 0.88)' : 'rgba(232, 216, 174, 0.86)';
        ctx.fillRect(-5.5, -3, 11, 6);
        ctx.restore();
      }
    }

    if (g.spirit) {
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(136, 248, 238, 0.82)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const remSegs = 8;
      for (let s = 0; s <= remSegs; s++) {
        const ru = lerp(c.u, 1.0, s / remSegs);
        const pt = evalCarrierWorldPos(c, ru);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(176, 255, 248, 0.94)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 14, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c.to.x, c.to.y, 7, 0, TAU);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 3. Render cut-corner rectangular Xuan-paper Domino Step Tags (`连环 ① · ...`)
  for (let i = 0; i < state.tags.length; i++) {
    const tag = state.tags[i];
    if (tag.x < minVisX || tag.x > maxVisX) continue;
    const u = clamp(tag.age / tag.maxAge, 0, 1);
    const fadeIn = clamp(u / 0.12, 0, 1);
    const fadeOut = clamp((1 - u) / 0.24, 0, 1);
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.02) continue;

    const liftY = (1 - Math.pow(1 - clamp(u / 0.22, 0, 1), 2)) * 8;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 12.5px ${SERIF_STACK}`;
    const textW = ctx.measureText(tag.text).width;
    const boxW = Math.ceil(textW + 22);
    const boxH = 24;
    const bx = clamp(tag.x - boxW * 0.5, g.camX + 14, g.camX + VIEW_W - boxW - 14);
    const by = tag.y - liftY;

    drawCutCornerRect(ctx, bx, by, boxW, boxH, 4);
    ctx.fillStyle = tag.vermilion ? 'rgba(38, 14, 14, 0.92)' : 'rgba(14, 20, 28, 0.92)';
    ctx.fill();
    ctx.strokeStyle = tag.vermilion
      ? 'rgba(242, 148, 112, 0.78)'
      : 'rgba(232, 198, 130, 0.74)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.fillStyle = tag.vermilion ? '#ffd8be' : '#f6ecd6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag.text, bx + boxW * 0.5, by + boxH * 0.5 + 0.5);
    ctx.restore();
  }
}
