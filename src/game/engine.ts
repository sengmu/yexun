import { AssetStore } from './assets';
import { YexunAudio } from './audio';
import { rumbleActiveGamepads } from './gamepad';
import {
  type PersistentPropDeform,
  type StageBarkItem,
  type StageDirectorState,
  type StageSpotlightWarmth,
  computePersistentPropDeform,
  createStageDirectorState,
  pushStageBark as pushDirectorBark,
  resetStageDirectorState,
  stepStageDirector,
  triggerStagePiP as triggerDirectorPiP,
  triggerStageSpotlight as triggerDirectorSpotlight,
} from './stageTheater';
import {
  type StageRoutineDirectorState,
  createStageRoutineDirectorState,
  resetStageRoutineDirectorState,
  stepStageRoutineDirector,
} from './stageRoutines';
import {
  type DominoChainEvent,
  type DominoContraptionState,
  type DominoEvidenceRule,
  type DominoRuleContext,
  type DominoStepCallbacks,
  type DominoTransferSpec,
  createDominoContraptionState,
  launchDominoTransfers,
  resetDominoContraptionState,
  spawnStageDroppedProp,
  stepDominoContraptions,
} from './dominoStage';
import {
  CHAR_WALK_SHEETS,
  type CharCogCompensationState,
  type CharDramaticOverrideKind,
  type CharExpressionKind,
  type CharExpressionState,
  type CharGaitRigState,
  type CharGazeTargetKind,
  type CharGazeTrackState,
  type CharHeadShoulderConstraintState,
  type CharIdleMicroKind,
  type CharInteractReachKind,
  type CharInteractReachState,
  type CharKinematicsState,
  type CharMicroActionState,
  type CharPhysiologyState,
  type CharSocialGazeState,
  type CharFootAdhesionState,
  type CharFootPelvisIKState,
  type CharTurnState,
  FootstepRipple,
  type GroundPerspectiveSample,
  type GroundSurfaceMaterial,
  NpcAnimState,
  SpiritTrailSample,
  advanceCharExpressionFrame,
  createNpcAnimState,
  enterCharCrouchPickup,
  getCharRigProfile,
  getStartNeutralWalkPhase,
  getStopSettleWalkPhase,
  nextMicroRand,
  requestCharFacing,
  resetCharCogCompensation,
  resetCharCrouchPickupState,
  resetCharGaitRig,
  resetCharGazeTrack,
  resetCharHeadShoulderConstraint,
  resetCharInteractReach,
  resolveSpeakerCid,
  sampleCharIdlePerlinOffset,
  stepCharCrouchPickup,
  stepCharGazeTrack,
  stepCharKinematics,
  triggerCharInteractReach,
} from './charAnim';
import { CHAPTER_SUBTITLES, EndingBranch, OPENING_PANELS } from './codex';
import {
  type BreezeFieldConfig,
  type BreezeFieldState,
  type BreezeSample,
  CHAPTER_BREEZE_PRESETS,
  PropKineticState,
  type RainSurfaceFxState,
  type StageCompoundFxState,
  type WakeTurbulenceField,
  createBreezeFieldState,
  createRainSurfaceFxState,
  createStageCompoundFxState,
  createWakeTurbulenceField,
  evaluatePropKineticTransform,
  impulsePropKinetic,
  injectRainSurfaceRippleBurst,
  injectWakePulse,
  perlin1D,
  perlin2D,
  resetRainSurfaceFx,
  resetStageCompoundFx,
  resetWakeTurbulenceField,
  sampleActLightBoost,
  sampleBreezeField,
  setBreezeFieldConfig,
  spawnCompoundActFx,
  stepBreezeField,
  stepPropKinetics,
  stepRainSurfaceFx,
  stepStageCompoundFx,
  stepWakeTurbulenceField,
  triggerBreezeFieldGust,
} from './livingStage';
import {
  type MidAirRuntimeState,
  createMidAirRuntimeState,
  evaluateMidAirVesselLinks,
  getMidAirVesselForChapter,
  isMidAirVesselNode,
  resetMidAirRuntimeState,
  resolveMidAirLandingFallback,
  sampleMidAirLiveSnapshot,
} from './midAirVessels';
import {
  type MobileVesselRuntimeState,
  computeMobileVesselWorldPos,
  createMobileVesselRuntimeState,
  evaluateMobileVesselLinks,
  getMobileVesselForChapter,
  isMobileVesselNode,
  resetMobileVesselRuntimeState,
  stepMobileVesselAlignment,
} from './mobileVessels';
import { AmbientParticleSystem } from './particles';
import {
  ALL_CHAR_ART,
  BEHAVIOR_KEY,
  BM_FRAGS,
  CARD_TEXTS,
  CH1_GRAPH,
  CH1_NODES,
  CHAPTER_TITLES,
  CH2_GRAPH,
  CH2_NODES,
  CH3_GRAPH,
  CH3_NODES,
  CH4_GRAPH,
  CH4_NODES,
  CH5_GRAPH,
  CH5_NODES,
  CH5_SEG_DUR,
  CH5_SEG_OPEN,
  CH5_YIELD_POS,
  CH6_NODES,
  CH6_SEG_ANCHOR,
  CH6_STATIONS,
  CH6_TEAM_OFF,
  CLEAR_KEY,
  DRAW_OFF,
  FX_DB,
  OBJ_ART,
  OBJ_ART2,
  OBJ_ART3,
  OBJ_ART4,
  OBJ_ART5,
  OBJ_ART6,
  SAVE_KEY,
  SAVE_KEY2,
  VIEW_H,
  VIEW_W,
  SAVE_KEY3,
  SAVE_KEY4,
  SAVE_KEY5,
  SAVE_KEY6,
  SAVE_KEY7,
  SAVE_KEY8,
  SETTINGS_KEY,
  WALK_SPEED,
  getObjArtForChapter,
} from './data';
import {
  ACHENG_NODES_6,
  ACHENG_NODES_7_FB,
  AZAO_NODES_6,
  AZAO_NODES_7_FB,
  CH6_ACHENG_START,
  CH6_AZAO_START,
  CH6_DUAL_DUR,
  CH6_DUAL_GRAPH,
  CH6_DUAL_NODES,
  CH7_FB_ACHENG_START,
  CH7_FB_AZAO_START,
  CH7_FB_DUR,
  CH7_FB_GRAPH,
  CH7_FB_NODES,
  INTERLUDES,
  InterludeId,
  OBJ_ART_DUAL6,
  OBJ_ART_FB7,
  getVisualStageForChapter,
  migrateLegacy6To8Storage,
} from './expandedStory';
import {
  ActiveSpirit,
  BoolMap,
  FlagsMap,
  GraphMap,
  NodeMap,
  Phase,
  Rect,
  Vec2,
  clamp,
  cloneGraph,
  cloneNodes,
  deepClone,
  dist,
  growRect,
  lerp,
  moveToward,
  moveTowardVec,
  rectHasPoint,
  vec2,
} from './types';

function readLS(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLS(key: string, val: string): void {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function removeLS(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function parseJSON<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export type DepthLayer =
  | 'background'
  | 'midground'
  | 'object'
  | 'foreground'
  | 'bg-prop'
  | 'grounded'
  | 'overhead'
  | 'spirit';

/**
 * Base logical height offset (in screen-Y pixels, scaled x10 into zIndex) for each scene layer.
 * Ensures clean separation of background / midground / object / foreground planes while allowing
 * midground characters and object-layer furniture to interleave dynamically via perspective mask lines.
 */
export const SCENE_LAYER_HEIGHT_OFFSETS: Record<DepthLayer, number> = {
  background: -200,
  'bg-prop': -200,
  midground: 0,
  grounded: 0,
  object: 0,
  overhead: 0,
  spirit: 0,
  foreground: 200,
};

/**
 * Perspective mask footprint profile for fixed furniture & grounded props (tables, stools, cabinets,
 * altars, drums, carts, sedans) used to dynamically resolve whether a nearby character sits behind
 * or in front of the object's 3D perspective plane.
 */
export interface FixedPropMaskProfile {
  /** Half-width (px) of the prop's horizontal perspective occlusion envelope */
  halfSpanX: number;
  /** Vertical offset (px) from prop footY defining the front-vs-back perspective mask split line */
  maskOffsetY: number;
  /** Rear depth band (px behind maskLineY) where a tucked character receives ambient furniture occlusion */
  depthBandY: number;
  /** Minimum zIndex separation enforced between character and prop to eliminate depth-tie flicker */
  frontZBias: number;
  /** Subtle ambient occlusion shadow strength cast onto a character standing tucked behind the prop */
  behindShadowAlpha: number;
}

export const FIXED_PROP_MASK_PROFILES: Record<string, FixedPropMaskProfile> = {
  // Tables, altars & cabinets
  teatable: { halfSpanX: 90, maskOffsetY: -2, depthBandY: 18, frontZBias: 4, behindShadowAlpha: 0.24 },
  hallcenser: { halfSpanX: 100, maskOffsetY: -2, depthBandY: 20, frontZBias: 4, behindShadowAlpha: 0.26 },
  roster: { halfSpanX: 70, maskOffsetY: -2, depthBandY: 16, frontZBias: 4, behindShadowAlpha: 0.24 },
  // Stools, drum stands, lamp stools & frames
  drum: { halfSpanX: 44, maskOffsetY: -1, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.20 },
  everlamp: { halfSpanX: 38, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.18 },
  bell: { halfSpanX: 56, maskOffsetY: -2, depthBandY: 16, frontZBias: 3, behindShadowAlpha: 0.22 },
  gong: { halfSpanX: 50, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.20 },
  deepgong: { halfSpanX: 52, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.20 },
  gengbang: { halfSpanX: 46, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.18 },
  // Heavy floor props, carts, chests, sedans & vats
  incense: { halfSpanX: 56, maskOffsetY: -2, depthBandY: 16, frontZBias: 3, behindShadowAlpha: 0.24 },
  vat: { halfSpanX: 48, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.22 },
  chest: { halfSpanX: 60, maskOffsetY: -3, depthBandY: 16, frontZBias: 3, behindShadowAlpha: 0.24 },
  palanquin: { halfSpanX: 82, maskOffsetY: -4, depthBandY: 20, frontZBias: 4, behindShadowAlpha: 0.28 },
  minisedan: { halfSpanX: 68, maskOffsetY: -3, depthBandY: 16, frontZBias: 4, behindShadowAlpha: 0.24 },
  porridge: { halfSpanX: 84, maskOffsetY: -3, depthBandY: 18, frontZBias: 4, behindShadowAlpha: 0.26 },
  sedanrem: { halfSpanX: 74, maskOffsetY: -3, depthBandY: 16, frontZBias: 3, behindShadowAlpha: 0.22 },
  bamboo: { halfSpanX: 58, maskOffsetY: -3, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.20 },
  horse: { halfSpanX: 64, maskOffsetY: -2, depthBandY: 16, frontZBias: 3, behindShadowAlpha: 0.22 },
  sedanrope: { halfSpanX: 48, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.16 },
  papercargo: { halfSpanX: 50, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.16 },
  paperfig: { halfSpanX: 42, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.22 },
  umbrella: { halfSpanX: 46, maskOffsetY: -2, depthBandY: 14, frontZBias: 3, behindShadowAlpha: 0.18 },
  flag: { halfSpanX: 30, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.14 },
  loudspeaker: { halfSpanX: 36, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.14 },
  sign: { halfSpanX: 24, maskOffsetY: -1, depthBandY: 12, frontZBias: 3, behindShadowAlpha: 0.14 },
};

export interface PropMaskRelation {
  occluderId: string;
  relation: 'behind' | 'in-front';
  /** Normalized horizontal & depth proximity [0..1] to the fixed prop */
  proximity: number;
  /** Screen-space X center of overlap with the fixed prop */
  overlapCx: number;
  /** Screen-space horizontal width of overlap with the fixed prop */
  overlapW: number;
  /** Perspective mask line Y (screen px) of the fixed prop */
  maskLineY: number;
  /** Approximate top Y (screen px) of the fixed prop occluding the character */
  occluderTopY: number;
  /** Ambient depth shadow intensity cast by the foreground prop onto the occluded lower body */
  behindShadowAlpha: number;
}

export interface DepthSortable {
  id: string;
  zIndex: number;
  footY: number;
  cx: number;
}

export type LayerDebugBackdrop = 'none' | 'dark' | 'magenta';

export interface LayerDebugItemInput {
  kind: 'obj' | 'char' | 'special' | 'support' | 'acheng';
  id: string;
  file: string;
  worldX?: number;
  cx: number;
  cy: number;
  drawW: number;
  drawH: number;
  footX: number;
  footY: number;
  footW: number;
  groundY?: number;
  zIndex: number;
  depthLayer?: DepthLayer;
  maskOffsetY?: number;
  isElevated?: boolean;
  maskRelation?: PropMaskRelation;
}

export interface LayerDebugBoxSnapshot {
  order: number;
  kind: LayerDebugItemInput['kind'];
  id: string;
  file: string;
  worldX: number;
  cx: number;
  cy: number;
  left: number;
  top: number;
  width: number;
  height: number;
  footX: number;
  footY: number;
  footW: number;
  groundY: number;
  zIndex: number;
  depthLayer: string;
  maskOffsetY?: number;
  isElevated: boolean;
  maskRelation?: PropMaskRelation;
  conflictReason?: 'tie' | 'inversion';
}

export interface LayerDebugConflict {
  idA: string;
  idB: string;
  zA: number;
  zB: number;
  footYA: number;
  footYB: number;
  reason: 'tie' | 'inversion';
}

export interface LayerDebugInspectReport {
  id: string;
  kind: LayerDebugBoxSnapshot['kind'];
  file: string;
  drawOrder: number;
  zIndex: number;
  depthLayer: string;
  stackPosition: string;
  coordinates: {
    clickScreen: { x: number; y: number };
    worldX: number;
    screenCenter: { x: number; y: number };
    footAnchor: { x: number; y: number; width: number };
    groundY: number;
    boundingBox: { left: number; top: number; width: number; height: number };
  };
  maskLogic: {
    isElevated: boolean;
    maskOffsetY: number | null;
    computedMaskLineY: number | null;
    primaryRelation: PropMaskRelation | null;
    obstacleProfile:
      | (FixedPropMaskProfile & { source: 'custom' | 'fixed-preset' | 'auto-synthesized' })
      | null;
    characterZState: CharacterZIndexState | null;
    affectedCharacters: Array<{
      id: string;
      relation: 'behind' | 'in-front';
      zIndex: number;
      footY: number;
      proximity: number;
    }>;
  };
  conflicts: LayerDebugConflict[];
  overlappingStack: Array<{
    id: string;
    kind: string;
    order: number;
    zIndex: number;
    footY: number;
    depthLayer: string;
    selected: boolean;
  }>;
}

export type FestivalParticleKind = 'lanternInsect' | 'lanternEmber';

/**
 * Nocturnal Chaoshan patrol particle driven by seamless looping & breathing curves in engine.ts:
 * - lanternInsect: slow-moving, semi-transparent breathing insect light-spots (飞虫光影循环光斑)
 * - lanternEmber: short-lived soft warm motes emitted only on fire/crackers Trick actuation
 */
export interface FestivalParticle {
  kind: FestivalParticleKind;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  /** Soft bokeh light-spot radius in world px */
  size: number;
  /** Peak semi-transparent opacity [0.16..0.38] */
  alpha: number;
  swayPhase: number;
  /** Continuous orbital loop angular velocity (rad/s, slow 0.18..0.42) */
  twinkleFreq: number;
  /** Color palette variant [0..1]: warm lantern amber -> pale chartreuse-gold -> misty ochre */
  warmth: number;
  /** Depth parallax / breeze coupling factor [0.75..1.2] */
  depth: number;
  /** Home world coordinate & prop id for seamless figure-8 loop */
  anchorX?: number;
  anchorY?: number;
  anchorNodeId?: string;
  anchorDy?: number;
  orbitR?: number;
  orbitRy?: number;
  /** Continuous wrapped loop phase [0..2π) for infinite seamless flight */
  loopPhase?: number;
  /** Continuous wrapped breathing phase [0..2π) & speed (rad/s) */
  breathPhase?: number;
  breathSpeed?: number;
  /** Live engine-computed semi-transparent breathing opacity & radius scale */
  breathAlpha?: number;
  breathScale?: number;
  /** Live engine-computed lantern proximity [0..1] (1 = bathed in warm lamp glow, 0 = cool night mist) */
  lightCatch?: number;
  /** True for persistent seamless-looping ambient insect light-spots */
  persistentLoop?: boolean;
}

/** Distant warm night-sky & temple-eave flash synced with Lantern Festival firework clusters */
export interface FestivalSkyFlash {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  radius: number;
  warmth: number;
  intensity: number;
}

/** Screen-space hit-box for clickable Chaoshan folklore terms underlined in the bottom Canvas subtitle */
export interface DialogueTermHit {
  term: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MaskDepthSortable extends DepthSortable {
  kind: string;
  worldX: number;
  cy: number;
  drawW: number;
  drawH: number;
  footX: number;
  footW: number;
  alpha: number;
  groundY?: number;
  isElevated?: boolean;
  depthLayer?: DepthLayer;
  maskOffsetY?: number;
  maskRelation?: PropMaskRelation;
}

export interface CharacterZIndexState {
  id: string;
  baseFootY: number;
  baseZIndex: number;
  resolvedZIndex: number;
  depthLayer: DepthLayer;
  behindObstacles: string[];
  inFrontObstacles: string[];
  primaryRelation: PropMaskRelation | null;
}

/**
 * Automated real-time Character Z-Index Manager:
 * Dynamically resolves character sprite drawing layers every frame against both calibrated
 * and unprofiled grounded scene obstacles as well as other overlapping characters using Y-axis
 * depth, directional hysteresis (anti-flicker deadbands), and bracket-preserving monotonic
 * separation.
 */
export class CharacterZIndexManager {
  private static readonly OBSTACLE_Y_HYSTERESIS = 3.0;
  private static readonly CHAR_Y_HYSTERESIS = 2.5;
  private static readonly MIN_CHAR_Z_GAP = 2;

  private activeSceneKey = '';
  private readonly customProfiles = new Map<string, FixedPropMaskProfile>();
  private readonly pairSideMemory = new Map<string, 'behind' | 'in-front'>();
  private readonly charPairMemory = new Map<string, -1 | 1>();
  private readonly states = new Map<string, CharacterZIndexState>();

  /** Clears transient directional hysteresis caches and live state snapshots. */
  public reset(): void {
    this.activeSceneKey = '';
    this.pairSideMemory.clear();
    this.charPairMemory.clear();
    this.states.clear();
  }

  /** Registers or overrides a fixed obstacle depth profile at runtime. */
  public registerObstacleProfile(propId: string, profile: FixedPropMaskProfile): void {
    this.customProfiles.set(propId, profile);
  }

  /** Resolves an obstacle's depth profile together with its provenance source for debug inspection. */
  public resolveObstacleProfileWithSource(item: {
    id: string;
    kind: string;
    drawW: number;
    drawH: number;
    footW: number;
    isElevated?: boolean;
    depthLayer?: string;
    maskOffsetY?: number;
  }): { profile: FixedPropMaskProfile; source: 'custom' | 'fixed-preset' | 'auto-synthesized' } | null {
    if (item.isElevated) return null;
    if (item.kind !== 'obj' && item.kind !== 'special') return null;
    if (
      item.depthLayer === 'background' ||
      item.depthLayer === 'bg-prop' ||
      item.depthLayer === 'overhead'
    ) {
      return null;
    }

    const custom = this.customProfiles.get(item.id);
    if (custom) return { profile: custom, source: 'custom' };
    const preset = FIXED_PROP_MASK_PROFILES[item.id];
    if (preset) return { profile: preset, source: 'fixed-preset' };

    // Auto-synthesize a footprint occlusion profile for grounded scene obstacles without a manual entry
    if (item.drawW < 18 || item.drawH < 18) return null;
    const halfSpanX = clamp(Math.max(item.footW * 0.62, item.drawW * 0.38), 18, 96);
    const depthBandY = clamp(Math.round(item.drawH * 0.14), 12, 22);
    return {
      source: 'auto-synthesized',
      profile: {
        halfSpanX,
        maskOffsetY: item.maskOffsetY ?? -2,
        depthBandY,
        frontZBias: 3,
        behindShadowAlpha: 0.18,
      },
    };
  }

  /** Resolves an obstacle's depth profile, synthesizing one automatically for unprofiled grounded props. */
  public resolveObstacleProfile<T extends MaskDepthSortable>(item: T): FixedPropMaskProfile | null {
    return this.resolveObstacleProfileWithSource(item)?.profile ?? null;
  }

  /** Returns the latest resolved Z-index state snapshot for a character id. */
  public getState(cid: string): CharacterZIndexState | undefined {
    return this.states.get(cid);
  }

  /** Returns the latest resolved numeric zIndex for a character id. */
  public getResolvedZIndex(cid: string): number | undefined {
    return this.states.get(cid)?.resolvedZIndex;
  }

  /** Returns a shallow snapshot map of all character Z-index states from the current frame. */
  public getAllStates(): ReadonlyMap<string, CharacterZIndexState> {
    return this.states;
  }

  /**
   * Executes the full per-frame automated character Z-index pipeline:
   * 1) Synchronizes character base Y-depth Z-indices (preserving intentional overrides).
   * 2) Resolves character-vs-obstacle depth ordering with directional Y-hysteresis.
   * 3) Enforces monotonic Z separation across overlapping character pairs without breaking obstacle brackets.
   * 4) Performs deterministic back-to-front painter's sorting and updates queryable character Z snapshots.
   */
  public updateSceneOrder<T extends MaskDepthSortable>(
    items: T[],
    sceneKey: string,
    computeBaseZ: (footY: number, layer: DepthLayer, maskOffsetY?: number) => number,
    options: { sortItems?: boolean } = {},
  ): Map<string, PropMaskRelation> {
    const shouldSort = options.sortItems !== false;
    if (sceneKey && sceneKey !== this.activeSceneKey) {
      this.activeSceneKey = sceneKey;
      this.pairSideMemory.clear();
      this.charPairMemory.clear();
    }

    const relations = new Map<string, PropMaskRelation>();
    this.states.clear();

    if (items.length === 0) return relations;

    interface CharWorkNode {
      item: T;
      depthY: number;
      depthLayer: DepthLayer;
      baseZ: number;
      behindCap: number;
      frontFloor: number;
      behindObstacles: string[];
      inFrontObstacles: string[];
      primaryRelation: PropMaskRelation | null;
    }

    const obstacles: Array<{ item: T; profile: FixedPropMaskProfile }> = [];
    const charNodes: CharWorkNode[] = [];

    // Pass 1: Partition visible obstacles & characters and validate baseline Y-depth zIndex
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.alpha <= 0.04) continue;
      if (it.kind === 'char' || it.kind === 'acheng') {
        const depthLayer: DepthLayer =
          it.depthLayer ?? (it.kind === 'acheng' ? 'spirit' : 'midground');
        const depthY =
          typeof it.groundY === 'number' && Number.isFinite(it.groundY) ? it.groundY : it.footY;
        const expectedBaseZ = computeBaseZ(depthY, depthLayer, it.maskOffsetY);
        if (!Number.isFinite(it.zIndex)) {
          it.zIndex = expectedBaseZ;
        }
        it.maskRelation = undefined;
        charNodes.push({
          item: it,
          depthY,
          depthLayer,
          baseZ: it.zIndex,
          behindCap: Number.POSITIVE_INFINITY,
          frontFloor: Number.NEGATIVE_INFINITY,
          behindObstacles: [],
          inFrontObstacles: [],
          primaryRelation: null,
        });
      } else {
        const profile = this.resolveObstacleProfile(it);
        if (profile) {
          obstacles.push({ item: it, profile });
        }
      }
    }

    // Pass 2: Automated character-vs-obstacle depth resolution with Y-axis hysteresis
    const activeObstaclePairKeys = new Set<string>();
    if (obstacles.length > 0 && charNodes.length > 0) {
      for (let ci = 0; ci < charNodes.length; ci++) {
        const node = charNodes[ci];
        const ch = node.item;
        const charHalfW = Math.max(18, ch.footW * 0.65);
        const charTopY = ch.cy - ch.drawH * 0.5;
        const charBottomY = ch.cy + ch.drawH * 0.5;
        let bestBehind: PropMaskRelation | null = null;
        let bestFront: PropMaskRelation | null = null;

        for (let pi = 0; pi < obstacles.length; pi++) {
          const { item: prop, profile } = obstacles[pi];
          const propHalfW = Math.max(profile.halfSpanX, prop.drawW * 0.44);
          const horizSpan = propHalfW + charHalfW;
          const dx = Math.abs(ch.worldX - prop.worldX);
          if (dx > horizSpan) continue;

          const maskLineY = prop.footY + (prop.maskOffsetY ?? profile.maskOffsetY);
          const dy = node.depthY - maskLineY;
          const propTopY = prop.cy - prop.drawH * 0.5;
          const propBottomY = prop.cy + prop.drawH * 0.5;
          const bboxVertOverlap = charTopY < propBottomY && charBottomY > propTopY;
          const maxVertRange = profile.depthBandY + 34;
          if (Math.abs(dy) > maxVertRange && !bboxVertOverlap) continue;

          const pairKey = `${ch.id}|${prop.id}`;
          activeObstaclePairKeys.add(pairKey);

          let side: 'behind' | 'in-front';
          if (dy <= -CharacterZIndexManager.OBSTACLE_Y_HYSTERESIS) {
            side = 'behind';
          } else if (dy >= CharacterZIndexManager.OBSTACLE_Y_HYSTERESIS) {
            side = 'in-front';
          } else {
            side = this.pairSideMemory.get(pairKey) ?? (dy <= 0 ? 'behind' : 'in-front');
          }
          this.pairSideMemory.set(pairKey, side);

          const hProx = clamp(1 - dx / Math.max(1, horizSpan), 0, 1);
          const propLeft = prop.cx - propHalfW;
          const propRight = prop.cx + propHalfW;
          const charLeft = ch.footX - charHalfW;
          const charRight = ch.footX + charHalfW;
          const ovLeft = Math.max(propLeft, charLeft);
          const ovRight = Math.min(propRight, charRight);
          const overlapW = Math.max(12, ovRight - ovLeft);
          const overlapCx = ovRight > ovLeft ? (ovLeft + ovRight) * 0.5 : ch.footX;
          const occluderTopY = prop.cy - prop.drawH * 0.36;

          if (side === 'behind') {
            const targetZ = prop.zIndex - profile.frontZBias - 2;
            if (targetZ < node.behindCap) node.behindCap = targetZ;
            node.behindObstacles.push(prop.id);

            const depthProx = clamp(
              1 - Math.abs(dy) / Math.max(1, profile.depthBandY + 14),
              0,
              1,
            );
            const proximity = hProx * (0.35 + 0.65 * depthProx);
            const rel: PropMaskRelation = {
              occluderId: prop.id,
              relation: 'behind',
              proximity,
              overlapCx,
              overlapW,
              maskLineY,
              occluderTopY,
              behindShadowAlpha: profile.behindShadowAlpha * proximity,
            };
            if (!bestBehind || rel.proximity > bestBehind.proximity) {
              bestBehind = rel;
            }
          } else {
            const targetZ = prop.zIndex + profile.frontZBias + 2;
            if (targetZ > node.frontFloor) node.frontFloor = targetZ;
            node.inFrontObstacles.push(prop.id);

            const frontProx = clamp(1 - Math.max(0, dy) / 26, 0, 1);
            const proximity = hProx * frontProx;
            const rel: PropMaskRelation = {
              occluderId: prop.id,
              relation: 'in-front',
              proximity,
              overlapCx,
              overlapW,
              maskLineY,
              occluderTopY,
              behindShadowAlpha: 0,
            };
            if (!bestFront || rel.proximity > bestFront.proximity) {
              bestFront = rel;
            }
          }
        }

        if (bestBehind && bestFront) {
          if (node.frontFloor <= node.behindCap) {
            ch.zIndex = clamp(ch.zIndex, node.frontFloor, node.behindCap);
          } else if (bestBehind.proximity >= bestFront.proximity) {
            if (ch.zIndex >= node.behindCap) ch.zIndex = node.behindCap;
          } else if (ch.zIndex <= node.frontFloor) {
            ch.zIndex = node.frontFloor;
          }
        } else if (bestBehind) {
          if (ch.zIndex >= node.behindCap) ch.zIndex = node.behindCap;
        } else if (bestFront) {
          if (ch.zIndex <= node.frontFloor) ch.zIndex = node.frontFloor;
        }

        const primary = bestBehind ?? bestFront;
        if (primary) {
          node.primaryRelation = primary;
          ch.maskRelation = primary;
          relations.set(ch.id, primary);
        }
      }
    }

    // Prune obstacle pair hysteresis keys no longer overlapping this frame
    for (const key of this.pairSideMemory.keys()) {
      if (!activeObstaclePairKeys.has(key)) {
        this.pairSideMemory.delete(key);
      }
    }

    // Pass 3: Monotonic character-vs-character Z separation for overlapping characters
    // Prevents Z-ties or inversions when multiple characters share the same obstacle bracket or cross paths.
    const activeCharPairKeys = new Set<string>();
    const groundedChars = charNodes.filter((n) => n.item.kind === 'char');
    if (groundedChars.length >= 2) {
      for (let pass = 0; pass < 2; pass++) {
        let adjusted = false;
        for (let i = 0; i < groundedChars.length; i++) {
          const a = groundedChars[i];
          const aL = a.item.cx - a.item.drawW * 0.5;
          const aR = a.item.cx + a.item.drawW * 0.5;
          const aT = a.item.cy - a.item.drawH * 0.5;
          const aB = a.item.cy + a.item.drawH * 0.5;

          for (let j = i + 1; j < groundedChars.length; j++) {
            const b = groundedChars[j];
            if (a.item.id === b.item.id) continue;
            const bL = b.item.cx - b.item.drawW * 0.5;
            const bR = b.item.cx + b.item.drawW * 0.5;
            const bT = b.item.cy - b.item.drawH * 0.5;
            const bB = b.item.cy + b.item.drawH * 0.5;

            const ovW = Math.min(aR, bR) - Math.max(aL, bL);
            const ovH = Math.min(aB, bB) - Math.max(aT, bT);
            if (ovW < 6 || ovH < 6) continue;

            // Canonical key ordering so hysteresis memory is order-independent
            const firstIsA = a.item.id < b.item.id;
            const first = firstIsA ? a : b;
            const second = firstIsA ? b : a;
            const pairKey = `${first.item.id}|${second.item.id}`;
            activeCharPairKeys.add(pairKey);

            const dy = first.depthY - second.depthY;
            let cmp: -1 | 1;
            if (dy <= -CharacterZIndexManager.CHAR_Y_HYSTERESIS) {
              cmp = -1; // first is strictly behind second
            } else if (dy >= CharacterZIndexManager.CHAR_Y_HYSTERESIS) {
              cmp = 1; // first is strictly in front of second
            } else {
              const prev = this.charPairMemory.get(pairKey);
              if (prev !== undefined) {
                cmp = prev;
              } else if (Math.abs(dy) > 0.05) {
                cmp = dy < 0 ? -1 : 1;
              } else if (first.item.cx !== second.item.cx) {
                cmp = first.item.cx < second.item.cx ? -1 : 1;
              } else {
                cmp = -1;
              }
            }
            this.charPairMemory.set(pairKey, cmp);

            const rear = cmp < 0 ? first : second;
            const front = cmp < 0 ? second : first;
            const minGap = CharacterZIndexManager.MIN_CHAR_Z_GAP;

            if (rear.item.zIndex >= front.item.zIndex) {
              const pushedFront = rear.item.zIndex + minGap;
              const pulledRear = front.item.zIndex - minGap;
              if (pushedFront <= front.behindCap) {
                front.item.zIndex = pushedFront;
              } else if (pulledRear >= rear.frontFloor) {
                rear.item.zIndex = pulledRear;
              } else {
                // Both brackets are tight (e.g., two characters tucked directly behind the same table):
                // step the rear character further behind so neither pops ahead of the occluding obstacle.
                rear.item.zIndex = Math.min(rear.item.zIndex, pulledRear);
              }
              adjusted = true;
            }
          }
        }
        if (!adjusted) break;
      }
    }

    for (const key of this.charPairMemory.keys()) {
      if (!activeCharPairKeys.has(key)) {
        this.charPairMemory.delete(key);
      }
    }

    // Pass 4: Record live queryable character Z-index snapshots & sort deterministically back-to-front
    for (let i = 0; i < charNodes.length; i++) {
      const n = charNodes[i];
      this.states.set(n.item.id, {
        id: n.item.id,
        baseFootY: n.depthY,
        baseZIndex: n.baseZ,
        resolvedZIndex: n.item.zIndex,
        depthLayer: n.depthLayer,
        behindObstacles: n.behindObstacles,
        inFrontObstacles: n.inFrontObstacles,
        primaryRelation: n.primaryRelation,
      });
    }

    if (shouldSort) {
      items.sort((a, b) => {
        if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
        if (a.footY !== b.footY) return a.footY - b.footY;
        if (a.cx !== b.cx) return a.cx - b.cx;
        return a.id.localeCompare(b.id);
      });
    }

    return relations;
  }
}

export interface Seg5Snap {
  trade?: number;
  clean?: BoolMap;
  flags?: FlagsMap;
}

export interface Seg6Snap {
  flags?: FlagsMap;
  reported?: BoolMap;
  rnodes?: BoolMap;
  trio?: BoolMap;
  remaining?: number;
  trade?: number;
}

export type TextSpeed = 'immersive' | 'slow' | 'normal' | 'instant';
export type AutoPlayPace = 'fast' | 'normal' | 'relaxed';
export type FontScale = 'normal' | 'large';
export type FxQuality = 'low' | 'medium' | 'high';

export const TEXT_SPEED_CPS: Record<TextSpeed, number> = {
  immersive: 14,
  slow: 24,
  normal: 46,
  instant: 0,
};

export const AUTO_PLAY_OPENING_SEC: Record<AutoPlayPace, number> = {
  fast: 4.2,
  normal: 6.0,
  relaxed: 8.2,
};

export interface Ch1BambooShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  len: number;
  thick: number;
  kind: 'bamboo' | 'splinter' | 'cloth' | 'hemp';
  bounces: number;
  floorY: number;
  alpha: number;
}

export interface Ch1DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  maxR: number;
  age: number;
  life: number;
  baseAlpha: number;
  warm: boolean;
}

export class YexunEngine {
  public audio = new YexunAudio();
  public assets = new AssetStore();
  public particles = new AmbientParticleSystem();

  public phase: Phase = 'title';
  public chapter = 1;
  public current = 'incense';
  public prevCurrent = 'incense';
  public spirit = true;
  public flags: FlagsMap = {};
  public remaining = 240.0;
  public timeScale = 1.0;
  public failureWait = 0.0;
  public failureDuration = 5.0;
  public rekindleT = -1.0;
  public ch1CollapseT = -1.0;
  public ch1CollapseBuriesAdi = false;
  private ch1CollapseImpactDone = false;
  private ch1CollapseStage = 0;
  /** Ch1 Ghost-Trick reverse-time rewind animation (0..1) when lighting incense to return to '一炷香前' */
  public ch1RewindT = -1.0;
  public ch1RetryFastRewind = false;
  private ch1RewindFromMiaozhu: Vec2 = vec2(802, 484);
  private ch1RewindFromAyong: Vec2 = vec2(864, 486);
  private ch1RewindFromXiaoying: Vec2 = vec2(924, 488);
  public ch1Shards: Ch1BambooShard[] = [];
  public ch1DustPuffs: Ch1DustPuff[] = [];
  public ch1ShakeX = 0.0;
  public ch1ShakeY = 0.0;
  private ch1ShakeAmp = 0.0;
  private ch1ShakeDecay = 6.0;
  private ch1ShakePhase = 0.0;
  public pickupLeft = 0.0;
  private ch1PickupReturnWarned = false;
  public ch1AdiReturningToRack = false;
  /** Ch1 Adi crouch-pickup ('俯身捡拾') interaction trigger lock & deferred fortune-slip reveal */
  public ch1StickPickupLock: 'none' | 'shaking' | 'falling' | 'ready' | 'approaching' | 'crouching' = 'none';
  public ch1StickRevealPending = false;
  private ch1StickRevealFirstUpdate = false;
  /** Ch1 fortune-stick tube 'isShaking' animation state: stays true across the full forced '签条弹出' cycle */
  public isShaking = false;
  /** Ch1 fortune-stick 'canInteract' flag: strictly false until the full '签条弹出' animation cycle finishes */
  public canInteract = false;
  /** Ch1 fortune-stick tube one-shot '摇签' shake animation (triggered on hover/touch/act before ejecting the stick) */
  public ch1SticksShake: {
    active: boolean;
    t: number;
    duration: number;
    ejected: boolean;
    midSoundPlayed: boolean;
    completed: boolean;
    trigger: 'none' | 'hover' | 'touch' | 'act';
  } = {
    active: false,
    t: 0,
    duration: 1.18,
    ejected: false,
    midSoundPlayed: false,
    completed: false,
    trigger: 'none',
  };
  public ch1StickHovered = false;
  public ch1SticksHoverDwell = 0.0;
  private ch1SticksHoverParked = false;
  private ch1SticksHoverOnTube = false;
  private ch1StickAutoPickupT = -1.0;
  public dialogue = '';
  public dialogueShown = 0;
  public dialogueEmotion: 'calm' | 'urgent' | 'twist' = 'calm';
  public dialoguePulseT = -1.0;
  private dialogueTickCd = 0;
  private dialoguePauseLeft = 0;
  private dialogueSoundBudget = 0;
  public speaker = '阿澄';
  public history: string[] = [];
  public seenTips: BoolMap = {};

  public nodes: NodeMap = cloneNodes(CH1_NODES);
  public graph: GraphMap = cloneGraph(CH1_GRAPH);

  public hoverId = '';
  public mousePos: Vec2 = vec2(-999, -999);
  public mouseDown = false;
  public forceTouch = false;
  public viewportW = 1280;

  public npcPos: Record<string, Vec2> = {};
  public npcWalking: BoolMap = {};
  public npcAnim: Record<string, NpcAnimState> = {};
  public footstepRipples: FootstepRipple[] = [];
  public achengPos: Vec2 = vec2(0, 0);
  public achengVel: Vec2 = vec2(0, 0);
  public achengFacing: 1 | -1 = 1;
  public achengFacingVisual = 1;
  public achengTrail: SpiritTrailSample[] = [];
  private achengTrailCd = 0;
  private achengInited = false;
  /** Remaining world distance (px) from Ah Cheng to his current hover/possession destination */
  public achengRemainingDist = 0;
  /** Smoothed [0..1] trajectory stretch factor driven by remaining distance & glide speed (decays to 0 when stationary) */
  public achengTrailStretch = 0;
  /** Translucent cyan spirit-glow particles drifting around Ah Cheng in ghost state and streaming during movement/possession */
  public achengSpiritParticles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    maxAge: number;
    size: number;
    phase: number;
    kind: 'orb' | 'wisp' | 'spark';
    alpha: number;
    layer: 'back' | 'front';
    isTrail: boolean;
    stretch: number;
  }> = [];
  private achengSpiritPartCd = 0;
  public npcReact: Record<
    string,
    { t: number; kind: 'alert' | 'causal' | 'move' | 'shout'; focusX: number; dirX: number }
  > = {};
  public causalPulses: Array<{
    from: Vec2;
    to: Vec2;
    t: number;
    kind: 'alert' | 'causal' | 'move' | 'shout';
  }> = [];
  /** Living-realm kinetic clock: runs at 1.0x in Reality, smoothly freezes to ~0.03x in Spirit Realm */
  public livingClock = 0.0;
  /** Deterministic Ghost Trick clockwork NPC patrol & acting routine state */
  public stageRoutineState: StageRoutineDirectorState = createStageRoutineDirectorState();
  /** Tracks whether Ch3 window was opened via teatable so Six Uncle walks to boil/refill tea water */
  public ch3TeaLured = false;
  /** Global non-periodic Chaoshan Breeze Field driving flags, flames, incense smoke, foliage & leaves */
  public breeze: BreezeFieldState = createBreezeFieldState(1);
  /** Local character-motion air wake pockets perturbing nearby smoke, candle flames, and water glints (Item 1) */
  public wakeField: WakeTurbulenceField = createWakeTurbulenceField();
  private wakeEmitCd: Record<string, number> = {};
  /** Pooled compound Trick actuation VFX (sparks, dust plumes, gunpowder smoke, dynamic wall light pulses) */
  public compoundFx: StageCompoundFxState = createStageCompoundFxState();
  /** Nocturnal rain-surface & water-ripple interaction state (umbrella canopy, sedan roof, wet flagstones, river) */
  public rainFx: RainSurfaceFxState = createRainSurfaceFxState();
  /** Tactile 3-stage possession tension charge [0..1] while hovering/focusing a possessable vessel (Item 4) */
  public possessionCharge = 0.0;
  /** Expanding Xuan-ink causal ripple rings spawned upon possession & prop actuation (Item 4) */
  public possessionInkRings: Array<{
    x: number;
    y: number;
    age: number;
    maxAge: number;
    strength: number;
    spirit: boolean;
    propId?: string;
  }> = [];
  /** Fading Xuan-ink soul afterimages spawned along vessel possession arcs */
  public spiritAfterimages: Array<{
    x: number;
    y: number;
    age: number;
    maxAge: number;
    scale: number;
    isAzao: boolean;
  }> = [];
  /** Drifting incense-ember & celadon spirit motes emitted on realm switches and vessel lock-in */
  public possessEmbers: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    maxAge: number;
    size: number;
    hue: 'celadon' | 'incense';
  }> = [];
  /** Screen-space falling ash & glowing ember specks shed from the HUD incense tip during final 30s urgency */
  public incenseAshMotes: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    maxAge: number;
    size: number;
    ember: boolean;
    sway: number;
  }> = [];
  private incenseAshSpawnCd = 0.0;
  /** World-space Lantern Festival (正月十五营老爷庙埕) wind-drifted firework glints & lantern embers */
  public festivalParticles: FestivalParticle[] = [];
  public festivalSkyFlashes: FestivalSkyFlash[] = [];
  private festivalFireworkCd = 0.0;
  private festivalFireworkAudioCd = 0.0;
  private festivalEmberCd = 0.0;
  private lastFestivalSceneKey = '';
  /** Interactive Canvas subtitle hit-boxes for direct Chaoshan folklore glossary lookup */
  public dialogueTermHits: DialogueTermHit[] = [];
  public hoveredDialogueTerm = '';
  /** Distance-staggered ensemble reaction wave queue triggered on Trick actuations */
  private pendingReactionWaves: Array<{
    cid: string;
    delay: number;
    kind: 'causal' | 'alert';
    focusX: number;
    dirX: 1 | -1;
    poseKind: CharDramaticOverrideKind;
    intensity: number;
    duration: number;
    sourcePos: Vec2;
  }> = [];
  /** Distance-staggered & causal-link prop chain reaction propagation queue (paused strictly in Spirit Realm) */
  private pendingPropChains: Array<{
    propId: string;
    delay: number;
    totalDelay: number;
    impulse: number;
    dir: 1 | -1;
    sourcePos: Vec2;
    isExplicitLink: boolean;
    spawnRipple?: boolean;
  }> = [];
  /** Terrain-aware 2.5D waypoint pathfinding caches per NPC */
  private npcPaths: Record<string, Vec2[]> = {};
  private npcPathDest: Record<string, Vec2> = {};
  private npcRoutineWalking: Record<string, boolean> = {};
  private camCausalNpcOffsetX = 0.0;
  /** Asymmetric Ghost Trick realm-return & wide-scene camera recenter state */
  private realmFastSnap = false;
  public camSnapBoostT = 0.0;
  private realmReturnActive = false;
  private realmReturnElapsed = 0.0;
  public lastRealmReturnMs = 0;
  public lastPropChainStats: {
    actId: string;
    explicitCount: number;
    sympatheticCount: number;
    minDelayMs: number;
    maxDelayMs: number;
  } | null = null;
  /** Flagship Ch1-Ch2 Ghost Trick corner witness reaction cut-in vignette */
  public witnessCutIn: {
    cid: string;
    name: string;
    line: string;
    mood: 'startled' | 'relieved' | 'urgent';
    side: 'left' | 'right';
    t: number;
    duration: number;
  } | null = null;
  /** Stamp-in animation progress (0..1) for newly achieved Burning Incense Fate Timeline seals */
  public fateTimelineStampT: Record<string, number> = {};
  private seenTimelineMarks: Record<string, boolean> = {};
  /** Unified Ch3-Ch8 Catastrophe Freeze-Frame failure drama state (-1 when inactive) */
  public failureDramaT = -1.0;
  public failureFocusPos: Vec2 = vec2(640, 420);
  public failureCallout = '';
  public failureTone: 'crimson' | 'celadon' | 'gold' = 'crimson';
  /** Ch2 interruptible 1.15s wide-street establishing camera glide (-1 when inactive) */
  public ch2IntroPanT = -1.0;
  private ch2IntroPanFromX = 120.0;
  /** Ghost Trick-inspired theatrical stage director (spotlights, Opera Liangxiang, barks, Live PiP) */
  public stageDirector: StageDirectorState = createStageDirectorState();
  /** Crisp micro hit-stop timer (seconds) on heavy percussion/drop triggers */
  public hitStopT = 0.0;
  /** Persistent multi-object spring-damper physics bank (allows concurrent chain-reaction prop sway & bounce) */
  public propKinetics: Record<string, PropKineticState> = {};
  /** Ghost Trick-caliber Rube Goldberg physical domino contraption cascades & rigid-body dropped props */
  public dominoState: DominoContraptionState = createDominoContraptionState();
  private customDominoRules: Map<string, DominoEvidenceRule> = new Map();
  private builtinDominoRules: Map<string, DominoEvidenceRule> | null = null;
  /** Concurrent actuation VFX bursts so consecutive chained tricks overlap cleanly */
  public activeActFx: Array<{ id: string; t: number; seed: number; pos: Vec2 }> = [];
  /** Ghost Trick-inspired calligraphic "TRICK! / 操纵！" action callout stamps */
  public trickStamps: Array<{
    text: string;
    x: number;
    y: number;
    t: number;
    heavy: boolean;
    fromSpirit?: boolean;
    vermilion?: boolean;
  }> = [];
  private lastActFromSpirit = false;
  /** Pillar 1: Spirit-Realm frozen human inner-heart whisper inspection */
  public hoveredHeartCid = '';
  public activeHeartWhisper: {
    cid: string;
    name: string;
    surfaceLine: string;
    thought: string;
    focusHint: string;
    tone: 'hypocrisy' | 'conflicted' | 'sincere';
    t: number;
    holdLeft: number;
  } | null = null;
  private seenHeartHistoryKeys: Record<string, boolean> = {};
  /** Pillar 2: '命运已改写！' Shatter-and-Seal ceremony + clickable Burning Incense checkpoint rewind */
  public fateRewriteCeremony: {
    title: string;
    sub: string;
    targetFrac: number;
    t: number;
    duration: number;
  } | null = null;
  public hoveredTimelineNodeId = '';
  public pendingTimelineRewindId = '';
  public pendingTimelineRewindLabel = '';
  public pendingTimelineRewindLeft = 0.0;
  /** Pillar 4: Ch7 Chen Azao Paper-Craft Transposition ('纸扎移形') state */
  public ch7PaperSwapped = false;
  public ch7SwapAnim: {
    idA: string;
    idB: string;
    fromA: Vec2;
    fromB: Vec2;
    t: number;
  } | null = null;
  /** Interactive Ghost Trick Drag-to-Possess elastic soul ribbon state */
  public soulDragging = false;
  public soulDragMoved = false;
  public soulDragWorldPos: Vec2 = vec2(0, 0);
  public soulDragSnapId = '';
  public soulDragRecoilT = -1.0;
  public soulDragRecoilFrom: Vec2 = vec2(0, 0);
  public soulDragRecoilTo: Vec2 = vec2(0, 0);
  public lastPointerType: 'mouse' | 'touch' | 'pen' = 'mouse';
  private soulDragStart: Vec2 = vec2(0, 0);
  private soulHoldTimer = 0.0;
  /** Subtle spring-damped cinematic world zoom pulse (disabled under reducedMotion) */
  public camZoom = 1.0;
  public camZoomVel = 0.0;
  public camZoomAnchor: Vec2 = vec2(640, 360);
  /** Restrained cinematic causal-focus zoom boost (0..0.042) + hold timer */
  public camFocusZoom = 0.0;
  private camFocusTimer = 0.0;
  /** Smooth Spirit-Realm time-stasis scale: 1.0 in Living Realm, ramps to 0.0 over 120ms in Spirit Realm */
  public spiritTimeScale = 1.0;
  /** Gentle wide-street camera bias toward off-center reacting NPCs after a Trick */
  public camDramaX = 0.0;
  private camDramaTargetX = 0.0;
  private camDramaTimer = 0.0;
  private lastShoutKey = '';
  private lastDialogueOverrideKey = '';
  private lastPossessNudgeId = '';
  private lastActPos: Vec2 = vec2(0, 0);
  private lastActAge = 99.0;
  private lastReactChapter = 0;
  private lastReactPhase = '';
  public mzQueue: Array<{ target: Vec2; wait: number; speedScale?: number }> = [];
  public mzTripStarted = false;
  public ch1CrackersCarryStage: 'idle' | 'to_altar' | 'pat_altar' | 'to_rack' | 'carrying' | 'placed' = 'idle';
  private ch1MiaozhuActWait = 0.0;
  /** Persistent player-discovered evidence memory from Ch1's collapsed aftermath across time rewind */
  public ch1AftermathMemory: { lantern?: boolean; horse?: boolean; palanquin?: boolean } = {};
  /** Ch1 3-beat cinematic ending stage (0=inactive, 1=empty-courtyard crash, 2=lantern cut-rope reveal, 3=distant second bell) */
  public ch1EndingBeat: 0 | 1 | 2 | 3 = 0;

  public crackersVis: Vec2 = vec2(874, 356);
  public crackersSnap = true;
  /** Ch1 oil-paper umbrella wind-glide across wet courtyard to shelter the megaphone */
  public ch1UmbrellaGlideT = -1.0;
  public ch1UmbrellaFrom: Vec2 = vec2(618, 526);
  public ch1UmbrellaTo: Vec2 = vec2(906, 524);
  public ch1UmbrellaVis: Vec2 = vec2(618, 526);
  private ch1UmbrellaRipplesDone = 0;
  /** Ch1 umbrella charge-up opening & loudspeaker magnetic spirit-light interference */
  public ch1UmbrellaCharging = false;
  public ch1UmbrellaChargeT = 0.0;
  public ch1UmbrellaChargeMode: 'none' | 'hold' | 'auto' = 'none';
  private ch1UmbrellaHoldElapsed = 0.0;
  public ch1LoudspeakerInterference = 0.0;
  public ch1MagneticDischargeT = -1.0;
  private ch1UmbrellaChargePulseStep = 0;
  /** Ch1 firecracker gravity drop & damped bounce state (Item 2) */
  public crackersVy = 0.0;
  public crackersFallActive = false;
  public crackersBounces = 0;
  public crackersLandDustT = -1.0;
  /** Ch1 divination tube ejected bamboo slip parabola & settle state (Item 3) */
  public fallingStick: {
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    rotVel: number;
    groundY: number;
    bounces: number;
    settledT: number;
    alpha: number;
  } = {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    rotVel: 0,
    groundY: 540,
    bounces: 0,
    settledT: 0,
    alpha: 0,
  };
  /** Ch1 candle flame slant -> golden joss-paper scorch curl & blue-gray smoke timer (Item 4) */
  public candleScorchT = -1.0;
  /** Ch3/Ch5 sedanrem cloth lift reveal blend [0..1] (Item 4) */
  public sedanRemLifted = 0.0;
  /** Ch6 procession marching cadence phase & normalized speed [0..1] (Item 4) */
  public ch6MarchCycle = 0.0;
  public ch6MarchSpeed = 0.0;
  private ch6PrevPalX = 555.0;
  /** Two-way physical spring-damper coupling between Adi ('扶轿子') and the deity palanquin's wooden carrying poles */
  public palanquinHoldPhysics: {
    active: boolean;
    blend: number;
    dx: number;
    vx: number;
    dy: number;
    vy: number;
    rot: number;
    vrot: number;
    gripDx: number;
    gripDy: number;
    poleSide: 1 | -1;
    poleDir: 1 | -1;
    lastEngaged: boolean;
    lastPressSubStep: number;
  } = {
    active: false,
    blend: 0,
    dx: 0,
    vx: 0,
    dy: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    gripDx: 0,
    gripDy: 0,
    poleSide: 1,
    poleDir: -1,
    lastEngaged: false,
    lastPressSubStep: 0,
  };
  /** Exact world X coordinate of the sound/actuation source per alerted NPC (Item 9) */
  public npcAlertSourceX: Record<string, number> = {};
  /** Low-incense urgency intensity [0..1] during the final 30s in Living Realm */
  public incenseUrgency = 0.0;
  /** Ch1 firecracker climax confetti + warm wall flash + gunpowder haze timer [0..1], -1 inactive */
  public ch1ConfettiBurstT = -1.0;
  public ch1ConfettiPos: Vec2 = vec2(1092, 474);
  /** Ch5 everlamp rekindling golden warmth bloom wave timer [0..1], -1 inactive */
  public ch5LampBloomT = -1.0;
  public ch5LampBloomPos: Vec2 = vec2(0, 0);
  /** Ch6/Ch8 West Alley iron door-ring falling rust flakes & stone dust timer [0..1], -1 inactive */
  public ch6RustDustT = -1.0;
  public ch6RustDustPos: Vec2 = vec2(0, 0);
  /** Ch8 Seg 5 West Alley sequential red lantern lighting animation [0..1], -1 inactive */
  public ch8AlleyLanternsT = -1.0;
  public objAnimId = '';
  public objAnimT = -1.0;
  public sparkT = -1.0;
  public sparkPos: Vec2 = vec2(0, 0);
  public cardIdx = 0;
  public cardT = 0.0;
  public storyBeat: 0 | 1 = 0;
  public endingT = -1.0;
  public endingDuration = 3.6;
  public endingBeat: 0 | 1 | 2 | 3 = 0;
  public epilogueT = 0.0;
  public epilogueNodT = -1.0;
  public epilogueFullReveal = false;
  private epilogueNodPlayed = false;
  public hookBellDone = false;

  public paused = false;
  public uiPaused = false;
  public dragSlider: '' | 'amb' | 'fx' = '';
  public camX = 0.0;
  /** Critically-damped horizontal camera tracking velocity (px/s), auto-zeroed at scene edges */
  private camVelX = 0.0;
  /** Smooth velocity-coupled directional look-ahead offset (px), tapered to 0 near scene boundaries */
  private camLookAheadX = 0.0;
  public panOffsetX = 0.0;
  private panDragging = false;
  private panStartX = 0.0;
  private panLastX = 0.0;
  private panLastTime = 0.0;
  private panVelocity = 0.0;
  private panOriginOffset = 0.0;
  private panMoved = false;
  private pendingTapNodeId = '';
  private lastEmptyTapMs = 0;
  private lastPreloadedChapter = 0;
  private rulerDragging = false;
  private panKeyLeft = false;
  private panKeyRight = false;
  public fxTime = 0.0;
  public saveTick = 0.0;
  public useExternalTouchBar = false;
  public useExternalPauseUi = false;
  public useExternalEndingUi = false;
  public reducedMotion = false;
  public hapticsEnabled = true;
  public highContrastSpirit = false;
  /** Transient flag set during HUD-free commemorative stage postcard capture */
  public photoModeHideHud = false;
  /** Automated per-frame character Z-index & obstacle occlusion manager */
  public readonly zIndexManager = new CharacterZIndexManager();
  /** Developer overlay: renders Z-index bounding boxes, foot baselines, and depth conflict diagnostics (toggle: F9) */
  public layerDebugMode = false;
  /** Optional high-contrast backdrop behind sprites while layerDebugMode is active to spot white/alpha fringes (cycle: F8) */
  public layerDebugBackdrop: LayerDebugBackdrop = 'none';
  /** Snapshot of the last rendered frame's sorted layer boxes for live inspection */
  public lastLayerDebugItems: LayerDebugBoxSnapshot[] = [];
  /** Detected overlapping Z-index ties or footY-vs-Z inversions from the last rendered frame */
  public lastLayerDebugConflicts: LayerDebugConflict[] = [];
  /** Currently clicked/selected render item id in layerDebugMode */
  public layerDebugSelectedId: string | null = null;
  /** Most recent click-inspection diagnostic report logged to console */
  public lastLayerDebugInspect: LayerDebugInspectReport | null = null;
  private layerDebugLastClickPos: Vec2 | null = null;
  private layerDebugCycleIndex = 0;
  public runRetries = 0;
  public runHints = 0;
  public runActs = 0;
  public runElapsedSec = 0.0;
  public runIncenseMax = 240.0;
  public hasStoredReducedMotion = false;
  public textSpeed: TextSpeed = 'normal';
  /** Character reveal rate in chars/sec (0 means instant reveal) */
  public textAppearSpeed: number = TEXT_SPEED_CPS.normal;
  /** Auto-advance storyboard panels and adjust staged epilogue pacing */
  public autoPlayStory = false;
  public autoPlayPace: AutoPlayPace = 'normal';
  public fontScale: FontScale = 'normal';
  public fxQuality: FxQuality = 'medium';

  // Chapter transition curtain & 3-tier progressive hints
  public transitionTitle = '';
  public transitionSub = '';
  public transitionT = -1.0;
  public hintTier = 0;
  public guideNodeId = '';
  private lastObjKey = '';
  /** Ghost Trick-inspired 2-strike delayed environmental audio + visual vessel guidance */
  public misfireStreak = 0;
  public misfireStepKey = '';
  public misfireCueFiredForStep = '';
  public lastEnvAudioCueNode = '';
  public pendingEnvCueDelay = -1.0;
  public pendingEnvCueTarget = '';

  // VFX timers
  public jumpFrom: Vec2 = vec2(0, 0);
  public jumpToPos: Vec2 = vec2(0, 0);
  public jumpT = -1.0;
  public possessTetherT = -1.0;
  public possessTargetId = '';
  public possessTargetPos: Vec2 = vec2(0, 0);
  public possessSoulFrom: Vec2 = vec2(0, 0);
  public possessVibT = -1.0;
  public possessShakeT = -1.0;
  public possessBlocked = false;
  public possessSeed = 0.0;
  public actShakeT = -1.0;
  public actShakeAmp = 1.5;
  public actSeed = 0.0;
  public threatMix = 0.0;
  public ripplePos: Vec2 = vec2(0, 0);
  public rippleT = -1.0;
  public realmT = -1.0;
  public realmWaveT = -1.0;
  public realmWaveOrigin: Vec2 = vec2(640, 360);
  public realmWaveToSpirit = true;
  public spiritMix = 1.0;
  public rainPhase = 0.0;
  private urgencyCd = 0.0;
  public shakeT = -1.0;
  public fateT = -1.0;
  public fateText = '';
  public flashId = '';
  public flashT = -1.0;
  public seenUpdate1 = false;
  public seenUpdate2 = false;
  public seenUpdate3 = false;

  // Chapter 2
  public paperHeadTilt = 0.0;
  public oppSeq = ['palanquin', 'gong', 'drum', 'minisedan'];
  public oppIdx = 0;
  public oppPos = '';
  public oppTimer = 45.0;
  public clean: BoolMap = {};
  public windowLeft = 0.0;
  public sedanStay = 0.0;
  public sedanAttempts = 0;
  public failKind = '';
  public ch2CollapseT = -1.0;
  public ch2CollapseKind: '' | 'safe' | 'xy_dead' | 'ls_hurt' | 'timeout' = '';
  public ch2FlagReturnWarned = false;
  public ch2XiaoyingReturning = false;
  public ch2EndingBeat = 0;

  // Chapter 3
  public opp3Seq = ['horse', 'bamboo', 'drum', 'bell', 'teatable'];
  public opp3Idx = 0;
  public opp3Pos = '';
  public opp3Timer = 45.0;
  public clean3: BoolMap = {};
  public squeezed3: BoolMap = {};
  public jumpCount = 0;
  public lastSkill = '';
  public window3Left = 0.0;
  public keeperOut = false;
  public lastAdvMode = '';
  public fakeFrom: Vec2 = vec2(0, 0);
  public fakeTo: Vec2 = vec2(0, 0);
  public fakeT = -1.0;
  public horse3Rot = 0.0;
  public amb3StoreOn = false;

  // Chapter 4
  public paperHead4Tilt = 0.0;
  public opp4Seq = ['paperfig', 'lampstand', 'bridgebell', 'gong', 'drum'];
  public opp4Idx = 0;
  public opp4Pos = '';
  public opp4Timer = 45.0;
  public clean4: BoolMap = {};
  public squeezed4: BoolMap = {};
  public bmActive = false;
  public bmRound = 0;
  public bmWindowOpen = false;
  public bmWindow = 0.0;
  public bmGap = 0.0;
  public bmTeachUsed = false;
  public bmFirstDone = false;

  // Chapter 5
  public paperHead5Tilt = 0.0;
  public horse5Tilt = 0.0;
  public opp5Seq = ['paperfig', 'candle', 'gong', 'drum'];
  public opp5Idx = 0;
  public opp5Pos = '';
  public opp5Timer = 45.0;
  public wait5 = false;
  public wait5Left = 0.0;
  public yield5Left = 0.0;
  public yield5From = '';
  public clean5: BoolMap = {};
  public squeezed5: BoolMap = {};
  public seg5 = 1;
  public trade5Used = 0;
  public adi5Left = 0.0;
  public adi5Pause = 0.0;
  public bang5Used = false;
  public teach5Done = false;
  public teach5Scare = false;
  public beat5Done = false;
  public seg5Snap: Seg5Snap = {};

  // Chapter 6
  public paperHead6Tilt = 0.0;
  public seg6 = 1;
  public fog6 = '';
  public reported6: BoolMap = {};
  public reportedNodes6: BoolMap = {};
  public trio6: BoolMap = {};
  public trade6Left = 1;
  public acct6Drive = 0;
  public acct6Answer = 1;
  public acct6sDrive = 0;
  public acct6sAnswer = 1;
  public branch6 = false;
  public scareTried6 = false;
  public seg6Snap: Seg6Snap = {};
  public allClear = false;
  public clearVariant = '';

  // Interlude Storyboard Theater (3 water-ink narrative interludes)
  public interludeId: InterludeId | null = null;
  public interludePanel = 0;
  public interludeT = 0.0;

  // Chapter 7 (63-Years-Ago Dual-Spirit Storm Bridge Flashback)
  public fbTimer = 0.0;

  // Chapters 6 & 7 (Dual-Spirit Cooperative Mode: Acheng Celadon Soul + Chen Azao Vermilion Soul)
  public activeSpirit: ActiveSpirit = 'acheng';
  public partnerNode = CH6_AZAO_START;
  public d7DistractLeft = 0.0;
  public d7PointLeft = 0.0;
  public d7WestCallLeft = 0.0;
  public d7KeeperStage = 1;
  public d7SabotageT = 0.0;
  public ch7SwitchArcT = -1.0;
  public ch7SwitchFrom: Vec2 = vec2(0, 0);
  public ch7SwitchTo: Vec2 = vec2(0, 0);
  public mobileVesselState: MobileVesselRuntimeState = createMobileVesselRuntimeState();
  public midAirState: MidAirRuntimeState = createMidAirRuntimeState();

  // Save meta (Chapters 1..8)
  public hasSave = false;
  public saveData: Record<string, unknown> = {};
  public hasSave2 = false;
  public saveData2: Record<string, unknown> = {};
  public hasSave3 = false;
  public saveData3: Record<string, unknown> = {};
  public hasSave4 = false;
  public saveData4: Record<string, unknown> = {};
  public hasSave5 = false;
  public saveData5: Record<string, unknown> = {};
  public hasSave6 = false;
  public saveData6: Record<string, unknown> = {};
  public hasSave7 = false;
  public saveData7: Record<string, unknown> = {};
  public hasSave8 = false;
  public saveData8: Record<string, unknown> = {};

  private delayedTimers: number[] = [];
  public onStateChange?: () => void;
  public onHintUsed?: (chapter: number) => void;
  public onRetryUsed?: (chapter: number) => void;
  public onPlayTimeTick?: (chapter: number, dtSec: number) => void;

  /** Canonical 6-stage visual stage index (1..6) for any 8-chapter index (1..8) */
  public visualStage(ch = this.chapter): 1 | 2 | 3 | 4 | 5 | 6 {
    return getVisualStageForChapter(ch);
  }

  /** True when currently in Chapter 7 (63-Years-Ago Dual-Spirit Storm Bridge Flashback) */
  public isFlashback63(): boolean {
    return this.chapter === 7;
  }

  /** True when currently in Chapters 6 or 7 (Dual-Spirit Cooperative Mode) */
  public isDualSpiritChapter(): boolean {
    return this.chapter === 6 || this.chapter === 7;
  }

  constructor() {
    this.npcPos = {
      adi: this.adiCenter(),
      miaozhu: vec2(264, 450),
      xiaoying: vec2(545, 465),
    };
    migrateLegacy6To8Storage({
      k5: SAVE_KEY5,
      k6: SAVE_KEY6,
      k7: SAVE_KEY7,
      k8: SAVE_KEY8,
      clearKey: CLEAR_KEY,
    });
    this.loadSaveMeta();
    this.loadSettings();
    this.audio.applyVolumes();
    this.assets.preload(this.getChapterArtFiles(1));
  }

  public dispose(): void {
    this.clearTimers();
    this.audio.dispose();
    this.assets.dispose();
  }

  private schedule(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      this.delayedTimers = this.delayedTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.delayedTimers.push(id);
  }

  private clearTimers(): void {
    for (const id of this.delayedTimers) {
      window.clearTimeout(id);
    }
    this.delayedTimers = [];
    this.pendingEnvCueDelay = -1.0;
    this.pendingEnvCueTarget = '';
    resetStageRoutineDirectorState(this.stageRoutineState);
    resetMobileVesselRuntimeState(this.mobileVesselState);
    resetMidAirRuntimeState(this.midAirState);
  }

  private notify(): void {
    if (this.onStateChange) this.onStateChange();
  }

  public getChapterArtFiles(ch: number): string[] {
    const files: string[] = [];
    const pushCharWithWalk = (cid: string) => {
      const spec = ALL_CHAR_ART[cid];
      if (spec) files.push(spec[0]);
      const ws = CHAR_WALK_SHEETS[cid];
      if (ws) files.push(ws.file);
      if (cid === 'adi') files.push('char_adi_hold_sedan.webp');
    };
    if (ch === 1) {
      files.push('bg_realm.webp', 'bg_spirit.webp', 'opening_kv.webp', 'char_adi_crouch.webp');
      for (const s of Object.values(OBJ_ART)) files.push(s[0]);
      for (const k of ['acheng', 'adi', 'xiaoying', 'miaozhu', 'ayong']) pushCharWithWalk(k);
    } else if (ch === 2) {
      files.push(
        'bg2_realm.webp',
        'bg2_spirit.webp',
        'obj_minisedan_spirit.webp',
        'obj_paperfig_head.webp',
        'char_xiaoying_dance.webp',
      );
      for (const s of Object.values(OBJ_ART2)) files.push(s[0]);
      for (const k of ['acheng', 'adi', 'miaozhu', 'xiaoying', 'lianshen', 'ayong', 'xishu', 'backview']) {
        pushCharWithWalk(k);
      }
    } else if (ch === 3) {
      files.push('bg3a_realm.webp', 'bg3a_spirit.webp', 'bg3b_realm.webp', 'bg3b_spirit.webp');
      for (const s of Object.values(OBJ_ART3)) files.push(s[0]);
      for (const k of ['acheng', 'liushu', 'keeper', 'shuisheng', 'xiaoying', 'ayong', 'adi', 'member_a', 'member_b']) {
        pushCharWithWalk(k);
      }
    } else if (ch === 4 || ch === 7) {
      files.push(
        'bg4_realm.webp',
        'bg4_spirit.webp',
        'obj4_rope_fixed.webp',
        'obj4_sedannew.webp',
        'obj_paperfig_head.webp',
        'obj_minisedan.webp',
        'obj_minisedan_spirit.webp',
      );
      const art = ch === 7 ? OBJ_ART_FB7 : OBJ_ART4;
      for (const s of Object.values(art)) files.push(s[0]);
      for (const k of ['acheng', 'miaozhu', 'dengjiang', 'liushu', 'ayong', 'xiaoying', 'adi', 'shuisheng', 'xishu', 'ferryman']) {
        pushCharWithWalk(k);
      }
    } else if (ch === 5 || ch === 6) {
      files.push('bg5_realm.webp', 'bg5_spirit.webp', 'obj5_everlamp_low.webp', 'obj5_everlamp_dying.webp', 'obj_paperfig_head.webp', 'char6_zhizao.webp');
      const art = ch === 6 ? OBJ_ART_DUAL6 : OBJ_ART5;
      for (const s of Object.values(art)) files.push(s[0]);
      for (const k of ['acheng', 'miaozhu', 'xiaoying', 'ayong', 'adi', 'lianshen', 'shuisheng', 'liushu', 'xishu', 'laobo', 'keeper']) {
        pushCharWithWalk(k);
      }
    } else if (ch === 8) {
      files.push(
        'bg6_realm.webp',
        'bg6_spirit.webp',
        'bg6_dawn.webp',
        'bg6_nextyear.webp',
        'obj6_ring_clear.webp',
        'char6_zhizao.webp',
        'obj4_sedannew.webp',
        'obj_horse.webp',
        'obj_paperfig_head.webp',
      );
      for (const s of Object.values(OBJ_ART6)) files.push(s[0]);
      for (const k of Object.keys(ALL_CHAR_ART)) pushCharWithWalk(k);
    }
    return Array.from(new Set(files.map((f) => f.replace(/\.png$/i, '.webp'))));
  }

  public preloadChapter(ch: number): void {
    const files = this.getChapterArtFiles(ch);
    if (this.lastPreloadedChapter !== 0 && this.lastPreloadedChapter !== ch) {
      const keep = new Set(files);
      this.assets.pruneOffscreenCaches(keep);
    }
    this.lastPreloadedChapter = ch;
    this.assets.preload(files);

    const chapterAudio: Record<number, string[]> = {
      1: ['bgm_00_title', 'bgm_ch1_temple', 'vo_open_1', 'vo_open_2', 'vo_open_3', 'vo_open_4', 'vo_open_5', 'vo_ch1_adi_wet', 'vo_ch1_ayong_pole', 'vo_ch1_miaozhu_fire', 'vo_ch1_xiaoying_pa', 'amb_realm', 'amb_spirit', 'jump', 'land', 'rewind', 'boom', 'fate', 'incense', 'sticks', 'palanquin', 'candle', 'flag', 'lantern', 'beam', 'crackers', 'loudspeaker', 'horse', 'umbrella', 'gong', 'bell', 'answer_bell'],
      2: ['bgm_00_interlude', 'bgm_ch2_street', 'vo_interlude_1', 'vo_interlude_1_liushu', 'vo_ch2_xishu_ripple', 'vo_ch2_acheng_eaves', 'vo_ch2_acheng_steady', 'vo_ch2_lianshen_vat', 'vo_ch2_xishu_rope', 'amb2_realm', 'amb2_spirit', 'jump', 'land', 'rewind', 'boom', 'incense', 'lantern', 'vat_splash', 'teasign_hook', 'umbrella', 'paper_rustle', 'crackers', 'palanquin', 'flag', 'drum', 'gong', 'bell', 'answer_bell', 'answer_drum', 'answer_gong'],
      3: ['bgm_ch3_clan', 'vo_ch3_shuisheng_lie', 'amb3_realm', 'amb3_spirit', 'amb3_store', 'jump', 'land', 'rewind', 'boom', 'incense', 'book_flip', 'kettle_boil', 'camphor_chest', 'paper_rustle', 'horse', 'bell', 'drum', 'flag', 'crackers', 'borrowmouth', 'answer_bell', 'answer_drum'],
      4: ['bgm_ch4_bridge', 'vo_ch4_azao_truth', 'amb4_realm', 'amb4_spirit', 'jump', 'land', 'rewind', 'boom', 'shrine', 'bridgerope', 'bridgebell', 'lantern', 'sedanrope', 'palanquin', 'paper_rustle', 'papercargo', 'riverlamp', 'boat', 'gong', 'drum', 'bell', 'borrowmouth', 'trade', 'waitstill', 'yieldcue', 'answer_bell', 'answer_drum', 'answer_gong'],
      5: ['bgm_ch5_vigil', 'vo_ch5_acheng_twist', 'amb5_realm', 'amb5_spirit', 'jump', 'land', 'rewind', 'boom', 'everlamp', 'incense', 'candle', 'oilpot', 'palanquin', 'paper_rustle', 'horse', 'gong', 'drum', 'bang', 'porridge', 'kueh', 'answer_bell', 'answer_drum', 'answer_gong'],
      6: ['bgm_00_interlude', 'bgm_ch6_dual', 'vo_interlude_2', 'vo_interlude_2_keeper', 'vo_interlude_2_azao', 'vo_ch6_keeper_horse', 'vo_ch6_keeper_fig', 'vo_ch6_keeper_burn', 'amb5_realm', 'amb5_spirit', 'jump', 'land', 'rewind', 'boom', 'everlamp', 'candle', 'oilpot', 'palanquin', 'paper_rustle', 'horse', 'gong', 'drum', 'bang', 'bell', 'porridge', 'kueh'],
      7: ['bgm_00_interlude', 'bgm_ch7_storm63', 'vo_interlude_3', 'vo_interlude_3_azao', 'vo_ch7_liushu_bell', 'vo_ch7_liushu_bridge', 'amb4_realm', 'amb4_spirit', 'jump', 'land', 'rewind', 'boom', 'shrine', 'bridgerope', 'bridgebell', 'lantern', 'sedanrope', 'riverlamp', 'boat', 'gong', 'drum', 'bell'],
      8: ['bgm_08_orthodox', 'bgm_08_dispel', 'vo_ch8_mobius_sign', 'amb6_alley', 'amb6_dawn', 'jump', 'land', 'rewind', 'boom', 'everlamp', 'incense', 'shrine', 'palanquin', 'lantern', 'paper_rustle', 'templebell', 'deepgong', 'sugong', 'suona', 'report_full', 'report_half', 'doorring_rust', 'doorring_clear', 'flag', 'sign', 'gong', 'drum', 'bell', 'answer_bell', 'answer_drum', 'answer_gong'],
    };
    this.audio.preloadSounds(chapterAudio[ch] ?? ['jump', 'land']);

    // Warm next chapter's backgrounds & key sprites quietly during idle frames once current chapter loads
    if (ch >= 1 && ch < 8) {
      const nextFiles = this.getChapterArtFiles(ch + 1).filter((f) => !files.includes(f));
      nextFiles.sort((a, b) => {
        const aBg = a.startsWith('bg') ? 0 : 1;
        const bBg = b.startsWith('bg') ? 0 : 1;
        return aBg - bBg;
      });
      this.assets.prefetch(nextFiles);
    }
  }

  /**
   * Scene ground baseline Y (screen pixels) at a given world X and chapter.
   * Grounded objects (incense, palanquin, horse, drum, etc.) sink their opaque
   * bottom foot pixel onto `groundBaselineY(x) + groundOffset` automatically.
   */
  public groundBaselineY(x: number, chapter = this.chapter): number {
    const stage = getVisualStageForChapter(chapter);
    const smoothRamp = (a: number, b: number, tRaw: number): number => {
      const t = clamp(tRaw, 0, 1);
      const u = t * t * (3 - 2 * t);
      return a + (b - a) * u;
    };
    if (stage === 1) {
      // Left raised temple porch floor (544) -> smooth stone steps ramp -> main courtyard wet flagstones (554)
      if (x < 290) return 544;
      if (x < 355) return smoothRamp(544, 554, (x - 290) / 65);
      return 554;
    }
    if (stage === 2) {
      // Wet market street flagstones: temple apron (572) -> tea shop street (568) -> right plaza & bridgehead (562)
      if (x < 340) return 572;
      if (x < 1260) return 568;
      if (x < 1340) return smoothRamp(568, 562, (x - 1260) / 80);
      return 562;
    }
    if (stage === 3) {
      // Front ancestral hall wet flagstones (562) -> C1-smooth threshold transition -> back storage hall floor (556)
      if (x < 1245) return 562;
      if (x < 1335) return smoothRamp(562, 556, (x - 1245) / 90);
      return 556;
    }
    if (stage === 4) {
      // Left riverside bank (444) -> smooth stone abutment ramp -> wooden/stone bridge deck (408) -> smooth pier descent -> right river pier & boat-shed apron (428)
      if (x < 755) return 444;
      if (x < 865) return smoothRamp(444, 408, (x - 755) / 110);
      if (x <= 1915) return 408;
      if (x < 2010) return smoothRamp(408, 428, (x - 1915) / 95);
      return 428;
    }
    if (stage === 5) {
      // Raised temple porch floor (564) -> smooth porch step -> wet courtyard flagstones (572) -> 1-point perspective covered veranda slope (572..594)
      if (x < 910) return 564;
      if (x < 1010) return smoothRamp(564, 572, (x - 910) / 100);
      if (x < 2460) return 572;
      if (x < 3120) return smoothRamp(572, 594, (x - 2460) / 660);
      return 594;
    }
    // Stage 6 (Ch8 3200px 5-panel procession route: Palace Gate 558 -> Shrine/Market Street 568 -> Stone Bridge 526 -> West Alley 572)
    if (x < 920) return 558;
    if (x < 990) return smoothRamp(558, 568, (x - 920) / 70);
    if (x < 1920) return 568;
    if (x < 2025) return smoothRamp(568, 526, (x - 1920) / 105);
    if (x <= 2310) return 526;
    if (x < 2425) return smoothRamp(526, 572, (x - 2310) / 115);
    return 572;
  }

  /**
   * Engine-level perspective depth scale remapping across Stages 3-6 (Ch3-Ch8) scenes:
   * continuously adapts character & depth-coupled prop scale to recessed porches, elevated
   * river/stone bridges, and 1-point perspective veranda slopes so silhouettes stay spatially true.
   */
  public samplePerspectiveScale(
    worldX: number,
    footY?: number,
    chapter = this.chapter,
  ): number {
    const stage = getVisualStageForChapter(chapter);
    const baseY = this.groundBaselineY(worldX, chapter);
    if (stage === 3) {
      if (worldX >= 930 && worldX <= 1220 && footY !== undefined && footY < 552) {
        const depthT = clamp((552 - footY) / 36, 0, 1);
        return lerp(1.0, 0.93, depthT);
      }
      return 1.0;
    }
    if (stage === 4) {
      const tBridge = clamp((444 - baseY) / 36, 0, 1);
      return lerp(0.94, 0.875, tBridge);
    }
    if (stage === 5) {
      if (baseY <= 572) {
        const tPorch = clamp((572 - baseY) / 8, 0, 1);
        return lerp(1.0, 0.965, tPorch);
      }
      const tVeranda = clamp((baseY - 572) / 22, 0, 1);
      return lerp(1.0, 1.055, tVeranda);
    }
    if (stage === 6) {
      if (baseY < 564) {
        const tBridge = clamp((568 - baseY) / 42, 0, 1);
        return lerp(1.0, 0.915, tBridge);
      }
      const tAlley = clamp((baseY - 568) / 4, 0, 1);
      return lerp(1.0, 1.01, tAlley);
    }
    return 1.0;
  }

  /**
   * Returns perspective scale remapping for grounded props that traverse depth zones
   * (e.g. Stage 5 right veranda slope & Stage 6 procession team crossing the stone bridge).
   */
  public nodePerspectiveScale(id: string, worldX?: number): number {
    const n = this.nodes[id];
    const x = worldX ?? n?.pos.x ?? 0;
    const stage = this.visualStage();
    if (stage === 5 && (id === 'gengbang' || id === 'horse' || id === 'sedanrem')) {
      const baseY = this.groundBaselineY(x, this.chapter);
      const tVeranda = clamp((baseY - 572) / 22, 0, 1);
      return lerp(1.0, 1.045, tVeranda);
    }
    if (
      stage === 6 &&
      (id === 'palanquin' || id === 'drum' || id === 'gong' || id === 'paperfig' || id === 'sign' || id === 'lampstand')
    ) {
      const baseY = this.groundBaselineY(x, this.chapter);
      if (baseY < 562) {
        const tBridge = clamp((568 - baseY) / 42, 0, 1);
        return lerp(1.0, 0.92, tBridge);
      }
    }
    return 1.0;
  }

  /**
   * Samples the scene's local ground perspective preset at a character's foot-landing coordinate:
   * combines the chapter floor baseline, C1-smooth stride-span ramp/threshold slope, floor-material
   * sole compression, and smooth proximity blending across nearby grounded prop placement zones
   * (tables, stools, cabinets, altars, drums, chests, carts) for "脚踏实地" Pelvis IK-Height-Compensation.
   */
  public sampleGroundPerspectivePreset(
    worldX: number,
    charBaseGroundY?: number,
    chapter = this.chapter,
  ): GroundPerspectiveSample {
    const baseY = this.groundBaselineY(worldX, chapter);
    // Stride-span central difference (±16px) captures true ramp curvature cleanly across bridge & veranda transitions
    const yLeft = this.groundBaselineY(worldX - 16, chapter);
    const yRight = this.groundBaselineY(worldX + 16, chapter);
    const slopeDyPerPx = (yRight - yLeft) / 32;

    const surface = this.resolveGroundSurface(worldX, baseY);
    const surfaceCompressPx =
      surface === 'mud-bank'
        ? 0.85
        : surface === 'wet-stone'
          ? 0.52
          : surface === 'wood-plank'
            ? 0.40
            : 0.34;

    const refCharY = charBaseGroundY ?? baseY;
    let weightedDelta = 0;
    let weightSum = 0;
    let nearestZoneId: string | undefined;
    let bestWeight = 0;

    if (chapter === this.chapter) {
      for (const id of Object.keys(this.nodes)) {
        const n = this.nodes[id];
        if (!n) continue;
        const propGroundOff = this.nodeGroundOffset(id);
        if (propGroundOff === null) continue;
        const maskProf = FIXED_PROP_MASK_PROFILES[id];
        const zoneRadius = (maskProf ? maskProf.halfSpanX : 62) + 76;
        const dx = Math.abs(worldX - n.pos.x);
        if (dx >= zoneRadius) continue;

        // Smooth C1 cosine falloff over the prop placement zone
        const w = 0.5 * (1 + Math.cos(Math.PI * (dx / zoneRadius)));
        const propFloorY = Math.min(this.groundBaselineY(n.pos.x, chapter) + propGroundOff, 598);
        // Subtle seating bias: gently pulls foot-plane perspective toward the furniture zone's floor plane
        // plus a modest +0.65px grounded weight-seating cue so characters visibly step "into" the room.
        const rawDelta = (propFloorY - refCharY) * 0.32 + 0.65;
        weightedDelta += rawDelta * w;
        weightSum += w;
        if (w > bestWeight) {
          bestWeight = w;
          nearestZoneId = id;
        }
      }
    }

    const blendedZoneSink =
      weightSum > 0.001
        ? (weightedDelta / Math.max(1, weightSum)) * clamp(weightSum, 0, 1)
        : 0.35;
    // Gently attenuate prop-zone sink on steep ramps so slope IK owns elevation smoothly
    const slopeAtten = 1 - clamp(Math.abs(slopeDyPerPx) * 1.4, 0, 0.55);
    const perspectiveSinkPx = clamp(blendedZoneSink * slopeAtten, -1.8, 2.6);
    const effGroundY = Math.min(refCharY + perspectiveSinkPx * 0.45, 598);

    return {
      groundY: effGroundY,
      perspectiveSinkPx,
      slopeDyPerPx,
      surfaceCompressPx,
      zoneId: nearestZoneId,
    };
  }

  /**
   * Returns the vertical offset relative to `groundBaselineY(x)` for grounded props,
   * or `null` for hanging, elevated, tabletop, or water-borne props.
   */
  public nodeGroundOffset(id: string): number | null {
    const n = this.nodes[id];
    if (n && n.groundOffset !== undefined) return n.groundOffset;
    const defaults: Record<string, number> = {
      incense: 7,
      palanquin: 6,
      drum: 8,
      horse: 24,
      umbrella: 28,
      loudspeaker: 15,
      flag: -18,
      gong: 4,
      deepgong: 6,
      vat: 4,
      paperfig: 6,
      minisedan: 10,
      hallcenser: 8,
      roster: 4,
      bell: -6,
      teatable: 14,
      chest: 4,
      sedanrem: 16,
      bamboo: 8,
      sedanrope: 10,
      papercargo: 4,
      porridge: 14,
      gengbang: 4,
    };
    return id in defaults ? defaults[id] : null;
  }

  /**
   * Returns calibrated character foot offset relative to `groundBaselineY(x)` for chapters
   * whose NPCs are ground-snapped, ensuring feet sit flush on cobblestones/bridges without clipping.
   */
  public charGroundOffset(cid: string, chapter = this.chapter): number | null {
    if (chapter === 1) {
      const ch1Offsets: Record<string, number> = {
        miaozhu: 4,
        ayong: 12,
        xiaoying: 18,
        adi: 22,
      };
      return cid in ch1Offsets ? ch1Offsets[cid] : 16;
    }
    if (chapter === 2) {
      const ch2Offsets: Record<string, number> = {
        miaozhu: 10,
        xiaoying: 2,
        lianshen: -4,
        xishu: 4,
        adi: 8,
        ayong: 6,
        backview: 4,
      };
      return cid in ch2Offsets ? ch2Offsets[cid] : 6;
    }
    if (chapter === 3) {
      const ch3Offsets: Record<string, number> = {
        keeper: 8,
        liushu: 11,
        member_a: 10,
        member_b: 12,
        xiaoying: 11,
        ayong: -20,
        shuisheng: 12,
        adi: 11,
      };
      return cid in ch3Offsets ? ch3Offsets[cid] : 11;
    }
    if (chapter === 4 || chapter === 7) {
      const ch4Offsets: Record<string, number> = {
        miaozhu: -4,
        dengjiang: 2,
        ayong: -2,
        liushu: -4,
        xiaoying: -2,
        adi: 4,
        shuisheng: 2,
        xishu: -10,
        ferryman: 2,
      };
      return cid in ch4Offsets ? ch4Offsets[cid] : 0;
    }
    if (chapter === 5 || chapter === 6) {
      const ch5Offsets: Record<string, number> = {
        miaozhu: -4,
        xiaoying: 0,
        shuisheng: -4,
        lianshen: 4,
        adi: 4,
        ayong: 0,
        laobo: 4,
        liushu: -4,
        xishu: 4,
        keeper: 6,
      };
      return cid in ch5Offsets ? ch5Offsets[cid] : 2;
    }
    if (chapter === 8) {
      const ch6Offsets: Record<string, number> = {
        miaozhu: 0,
        liushu: -2,
        ayong: -2,
        adi: 6,
        xiaoying: 2,
        laobo: 4,
        lianshen: 2,
        member_a: 0,
        member_b: 0,
        dengjiang: 2,
        ferryman: 2,
        xishu: 4,
        shuisheng: 0,
      };
      return cid in ch6Offsets ? ch6Offsets[cid] : 2;
    }
    return null;
  }

  /**
   * Exact vertical distance from a node's anchor `pos.y` down to the sprite's
   * opaque bottom foot pixel, matching `pushObjectItem` in renderer.ts.
   */
  public objectFootSpan(id: string, worldX?: number): number {
    const spec = getObjArtForChapter(this.chapter)[id];
    if (!spec) return 0;
    const [file, targetH, hfrac, pivotY, yOff] = spec;
    const pScale = this.nodePerspectiveScale(id, worldX);
    const effTargetH = targetH * pScale;
    const drawH = effTargetH / hfrac;
    const rawImg = this.assets.get(file);
    const bottomY =
      rawImg && rawImg.naturalHeight > 0
        ? this.assets.getMetrics(file).bottomY
        : Math.min(1, 0.5 + 0.5 * hfrac);
    return yOff * pScale + effTargetH * (0.5 - pivotY) + (bottomY - 0.5) * drawH;
  }

  public npos(id: string): Vec2 {
    if (isMobileVesselNode(id)) {
      const spec = getMobileVesselForChapter(this.chapter);
      if (spec && spec.id === id) {
        const carrierPos = this.npcPos[spec.carrierCid];
        if (carrierPos) {
          const charOff = this.charGroundOffset(spec.carrierCid) ?? 0;
          const footY = Math.min(this.groundBaselineY(carrierPos.x) + charOff, 598);
          const anim = this.npcAnim[spec.carrierCid];
          const livePos = computeMobileVesselWorldPos(
            spec,
            vec2(carrierPos.x, footY),
            anim ? anim.turn.visualFacing : 1,
            anim ? anim.stridePhase : 0,
            anim ? anim.walkBlend : 0,
            this.mobileVesselState.swayT,
            this.reducedMotion,
          );
          if (this.nodes[id]) {
            this.nodes[id].pos = livePos;
          }
          return livePos;
        }
      }
    }
    if (isMidAirVesselNode(id)) {
      const maSpec = getMidAirVesselForChapter(this.chapter);
      if (maSpec && maSpec.id === id) {
        const snap = sampleMidAirLiveSnapshot(
          maSpec,
          this.dominoState,
          this.chapter === 1 ? this.fallingStick : undefined,
        );
        const livePos = snap ? snap.pos : this.midAirState.lastPos;
        if (this.nodes[id]) {
          this.nodes[id].pos = livePos;
        }
        return livePos;
      }
    }
    const n = this.nodes[id];
    if (!n) return vec2(0, 0);
    if (this.chapter === 1 && id === 'umbrella' && this.ch1UmbrellaGlideT >= 0.0) {
      return vec2(this.ch1UmbrellaVis.x, this.ch1UmbrellaVis.y);
    }
    if (this.chapter === 1 && id === 'crackers' && !this.crackersSnap && !this.reducedMotion) {
      return vec2(this.crackersVis.x, this.crackersVis.y);
    }
    const off = this.chapter === 1 ? DRAW_OFF[id] : undefined;
    const x = off ? n.pos.x + off.x : n.pos.x;
    let y = off ? n.pos.y + off.y : n.pos.y;

    const groundOffset = this.nodeGroundOffset(id);
    if (groundOffset !== null) {
      // Automatically seat the sprite's opaque foot pixel onto the scene ground baseline
      // while staying cleanly above the bottom dialogue bar (y = 602).
      const targetFootY = Math.min(this.groundBaselineY(x) + groundOffset, 598);
      y = targetFootY - this.objectFootSpan(id, x);
    }
    if (
      this.chapter === 6 &&
      this.ch7SwapAnim &&
      !this.reducedMotion &&
      (id === 'paperfig' || id === 'sedanrem')
    ) {
      const u = clamp(this.ch7SwapAnim.t, 0, 1);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) * 0.5;
      const from = id === 'paperfig' ? this.ch7SwapAnim.fromA : this.ch7SwapAnim.fromB;
      const arcLift = (id === 'paperfig' ? -56 : 34) * Math.sin(u * Math.PI);
      return vec2(lerp(from.x, x, ease), lerp(from.y, y, ease) + arcLift);
    }
    return vec2(x, y);
  }

  public injectMobileVesselNode(): void {
    const spec = getMobileVesselForChapter(this.chapter);
    if (!spec) return;
    const carrierPos = this.npcPos[spec.carrierCid] ?? vec2(1000, 460);
    const charOff = this.charGroundOffset(spec.carrierCid) ?? 0;
    const footY = Math.min(this.groundBaselineY(carrierPos.x) + charOff, 598);
    const anim = this.npcAnim[spec.carrierCid];
    const pos = computeMobileVesselWorldPos(
      spec,
      vec2(carrierPos.x, footY),
      anim ? anim.turn.visualFacing : 1,
      anim ? anim.stridePhase : 0,
      anim ? anim.walkBlend : 0,
      this.mobileVesselState.swayT,
      this.reducedMotion,
    );
    this.nodes[spec.id] = {
      name: spec.name,
      action: spec.action,
      pos,
    };
  }

  public syncMobileVesselGraphLinks(): void {
    const spec = getMobileVesselForChapter(this.chapter);
    if (!spec) return;
    if (!this.nodes[spec.id]) {
      this.injectMobileVesselNode();
    }
    delete this.graph[spec.id];
    for (const k of Object.keys(this.graph)) {
      const arr = this.graph[k];
      if (arr && arr.includes(spec.id)) {
        this.graph[k] = arr.filter((x) => x !== spec.id);
      }
    }
    const vesselPos = this.npos(spec.id);
    const anim = this.npcAnim[spec.carrierCid];
    if (anim) {
      this.mobileVesselState.carrierMoveDir = anim.turn.targetFacing >= 0 ? 1 : -1;
    }
    const evalRes = evaluateMobileVesselLinks(
      spec,
      vesselPos,
      this.nodes,
      (sid) => this.npos(sid),
    );
    this.mobileVesselState.connectedIds = evalRes.connectedIds;
    this.mobileVesselState.hasWest = evalRes.hasWest;
    this.mobileVesselState.hasEast = evalRes.hasEast;
    this.mobileVesselState.isBridgingZones = evalRes.isBridgingZones;
    this.graph[spec.id] = [...evalRes.connectedIds];
    for (const sid of evalRes.connectedIds) {
      if (!this.graph[sid]) this.graph[sid] = [];
      if (!this.graph[sid].includes(spec.id)) {
        this.graph[sid].push(spec.id);
      }
    }
  }

  public canAcousticReach(fromId: string, targetId: string): boolean {
    if ((this.graph[fromId] ?? []).includes(targetId)) return true;
    const baseGraph =
      this.chapter === 2
        ? CH2_GRAPH
        : this.chapter === 3
          ? CH3_GRAPH
          : this.chapter === 4
            ? CH4_GRAPH
            : this.chapter === 5
              ? CH5_GRAPH
              : null;
    return Boolean(baseGraph && (baseGraph[fromId] ?? []).includes(targetId));
  }

  private actMobileVessel(): boolean {
    if (!isMobileVesselNode(this.current)) return false;
    const spec = getMobileVesselForChapter(this.chapter);
    if (!spec || spec.id !== this.current) return false;
    this.mobileVesselState.swayT = 0.0;
    this.playNodeFx('lantern');
    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;

    if (this.chapter === 2) {
      this.pushStageBark('xishu', '咦？手头竹灯怎自己晃了一下？', 'startled', 2.0);
      this.say(
        '阿澄',
        '竹骨提灯在细叔手里轻轻一晃，暖光掠过湿青石板——留在灯芯里随细叔来回查街，等他走近街西茶铺或街东小轿再切入灵域，便能借灯搭桥直越中街。',
      );
    } else if (this.chapter === 3) {
      this.pushStageBark('shuisheng', '穿堂风这么邪……风灯火苗怎直往库房偏？', 'startled', 2.1);
      this.say(
        '阿澄',
        '水生手里的巡廊风灯微微一颤，灯火照亮幽暗穿堂廊——留在现世随他提灯踱向后殿廊门，待青瓷灵光轻响交汇时切入灵域，即可落进杂物间取证。',
      );
    } else if (this.chapter === 4) {
      this.pushStageBark('ayong', '江风急，引路灯可得挑稳了！', 'callout', 2.0);
      this.say(
        '阿澄',
        this.flags.crossed
          ? '阿勇高挑引路灯巡护在石桥拱心，灯穗迎着溪雾轻摆——随他一步步走过石桥拱顶靠近东岸神轿，再切入灵域便能顺灯渡溪。'
          : '阿勇提着引路灯在西岸桥头来回查探，暖光串起备具坪与桥栏——随灯而行，一念之间便能借光换位。',
      );
    } else if (this.chapter === 5) {
      this.pushStageBark('xiaoying', '宫灯火苗跳了跳，像是有人替我挡了风。', 'idle', 2.1);
      this.say(
        '阿澄',
        '小英提着守夜巡宫灯往来于正殿门阶与宫埕之间，灯纱温润——附在灯上随她巡夜移步，长殿与外埕便能一灯相通。',
      );
    }
    this.saveGame();
    return true;
  }

  private stepMobileVesselSystem(dt: number): void {
    const spec = getMobileVesselForChapter(this.chapter);
    if (!spec || !['tutorial', 'explore', 'playing'].includes(this.phase)) {
      return;
    }
    this.syncMobileVesselGraphLinks();
    const vesselPos = this.nodes[spec.id] ? this.npos(spec.id) : null;
    const res = stepMobileVesselAlignment(this.mobileVesselState, dt, {
      spec,
      spirit: this.spirit,
      phase: this.phase,
      currentId: this.current,
      vesselPos,
      connectedIds: this.mobileVesselState.connectedIds,
      hasWest: this.mobileVesselState.hasWest,
      hasEast: this.mobileVesselState.hasEast,
      isBridgingZones: this.mobileVesselState.isBridgingZones,
      resolveNodePos: (sid) => this.npos(sid),
    });
    if (res.chimeTargetX !== null) {
      const sp = this.computeSpatialAudio(res.chimeTargetX);
      if (sp.atten >= 0.32 || res.priority) {
        this.audio.playMobileVesselAlignChime(sp.pan, sp.atten, res.priority);
      }
    }
  }

  private scrubMidAirNodeFromGraph(id: string): void {
    delete this.graph[id];
    for (const k of Object.keys(this.graph)) {
      const arr = this.graph[k];
      if (arr && arr.includes(id)) {
        this.graph[k] = arr.filter((x) => x !== id);
      }
    }
  }

  public syncMidAirVesselGraphLinks(): void {
    const spec = getMidAirVesselForChapter(this.chapter);
    if (!spec) return;
    if (!this.midAirState.active || !this.nodes[spec.id]) {
      this.scrubMidAirNodeFromGraph(spec.id);
      return;
    }
    this.scrubMidAirNodeFromGraph(spec.id);
    const pos = this.npos(spec.id);
    const connectedIds = evaluateMidAirVesselLinks(
      spec,
      pos,
      this.midAirState.boosted,
      this.nodes,
      (sid) => this.npos(sid),
    );
    this.midAirState.connectedIds = connectedIds;
    this.graph[spec.id] = [...connectedIds];
    for (const sid of connectedIds) {
      if (!this.graph[sid]) this.graph[sid] = [];
      if (!this.graph[sid].includes(spec.id)) {
        this.graph[sid].push(spec.id);
      }
    }
  }

  public stepMidAirVesselSystem(dt: number): void {
    if (this.midAirState.launchCueCooldown > 0) {
      this.midAirState.launchCueCooldown = Math.max(0, this.midAirState.launchCueCooldown - dt);
    }
    if (this.midAirState.redirectFlashT >= 0) {
      this.midAirState.redirectFlashT += dt / 0.65;
      if (this.midAirState.redirectFlashT >= 1) this.midAirState.redirectFlashT = -1;
    }

    const spec = getMidAirVesselForChapter(this.chapter);
    if (!spec || !['tutorial', 'explore', 'playing'].includes(this.phase)) {
      if (spec && this.nodes[spec.id]) {
        delete this.nodes[spec.id];
        this.scrubMidAirNodeFromGraph(spec.id);
      }
      this.midAirState.active = false;
      this.midAirState.wasActiveLastTick = false;
      return;
    }

    const snap = sampleMidAirLiveSnapshot(
      spec,
      this.dominoState,
      this.chapter === 1 ? this.fallingStick : undefined,
    );

    if (snap) {
      this.midAirState.active = true;
      this.midAirState.lastPos = snap.pos;
      this.midAirState.lastVel = snap.vel;
      this.midAirState.lastRot = snap.rot;

      if (!this.midAirState.wasActiveLastTick) {
        this.midAirState.boosted = false;
        if (!this.spirit && this.midAirState.launchCueCooldown <= 0) {
          const sp = this.computeSpatialAudio(snap.pos.x);
          if (sp.atten >= 0.25) {
            this.audio.playMidAirLaunchGlint(sp.pan, sp.atten);
          }
          this.midAirState.launchCueCooldown = 1.05;
        }
      }

      this.nodes[spec.id] = {
        name: spec.name,
        action: spec.action,
        pos: snap.pos,
      };
      this.syncMidAirVesselGraphLinks();
      this.midAirState.wasActiveLastTick = true;
    } else if (this.midAirState.active || this.nodes[spec.id]) {
      // Safe auto-dismount when an airborne vessel settles onto the ground in Living Realm
      if (this.current === spec.id) {
        let fallbackId = resolveMidAirLandingFallback(
          spec,
          this.midAirState.lastPos.x,
          this.activeSpirit,
          this.nodes,
        );
        if (this.isDualSpiritChapter() && fallbackId === this.partnerNode) {
          if (this.chapter === 6) {
            fallbackId = this.activeSpirit === 'acheng' ? 'palanquin' : 'drum';
          } else if (fallbackId !== 'gong') {
            fallbackId = this.activeSpirit === 'acheng' ? 'shrine' : 'minisedan';
          }
        }
        this.prevCurrent = fallbackId;
        this.current = fallbackId;
        if (this.nodes[fallbackId] && !this.reducedMotion) {
          const fp = this.npos(fallbackId);
          this.spawnPossessionInkRing(fp.x, fp.y, 0.76, this.spirit, fallbackId);
        }
      }
      if (this.isDualSpiritChapter() && this.partnerNode === spec.id) {
        const partnerWho = this.activeSpirit === 'acheng' ? 'azao' : 'acheng';
        let pFallback = resolveMidAirLandingFallback(
          spec,
          this.midAirState.lastPos.x,
          partnerWho,
          this.nodes,
        );
        if (pFallback === this.current) {
          if (this.chapter === 6) {
            pFallback = partnerWho === 'acheng' ? 'palanquin' : 'drum';
          } else if (pFallback !== 'gong') {
            pFallback = partnerWho === 'acheng' ? 'shrine' : 'minisedan';
          }
        }
        this.partnerNode = pFallback;
      }
      if (this.hoverId === spec.id) this.hoverId = '';
      if (this.soulDragSnapId === spec.id) this.soulDragSnapId = '';
      delete this.nodes[spec.id];
      this.scrubMidAirNodeFromGraph(spec.id);
      this.midAirState.active = false;
      this.midAirState.boosted = false;
      this.midAirState.connectedIds = [];
      this.midAirState.wasActiveLastTick = false;
    }
  }

  private actMidAirVessel(midAirNodeId: string): boolean {
    const spec = getMidAirVesselForChapter(this.chapter);
    if (!spec || spec.id !== midAirNodeId) return false;
    const snap = sampleMidAirLiveSnapshot(
      spec,
      this.dominoState,
      this.chapter === 1 ? this.fallingStick : undefined,
    );
    const pos = snap ? snap.pos : this.midAirState.lastPos;
    const sp = this.computeSpatialAudio(pos.x);
    this.midAirState.boosted = true;
    this.midAirState.redirectFlashT = 0.0;
    this.audio.playMidAirStasisCatch(sp.pan, true);
    this.triggerHaptic([10, 16, 12]);
    if (!this.reducedMotion) {
      this.spawnPossessEmberBurst(pos.x, pos.y, 'celadon', 14);
      this.spawnPossessionInkRing(pos.x, pos.y, 0.95, false, midAirNodeId);
    }

    if (this.chapter === 1) {
      if (this.fallingStick.active) {
        this.fallingStick.vx = Math.max(this.fallingStick.vx, 185);
        this.fallingStick.vy = Math.min(this.fallingStick.vy, -130);
        this.fallingStick.bounces = 0;
        this.fallingStick.rotVel = 7.2;
      }
      if (snap?.propRef) {
        snap.propRef.vx = Math.max(snap.propRef.vx, 195);
        snap.propRef.vy = Math.min(snap.propRef.vy, -135);
        snap.propRef.bounces = 0;
        snap.propRef.motionMode = 'bounce';
      }
      this.flags.midair_flick1 = true;
      if (this.phase === 'playing' && !this.flags.safe && !this.flags.pickup) {
        this.flags.pickup = true;
        this.pickupLeft = 14.0;
        if (!this.flags.update1) {
          this.flags.update1 = true;
          this.fateTimelineStampT.ch1_u1 = 0.0;
        }
        this.pushStageBark('adi', '咦？竹签怎么斜飞到神轿边去了？！', 'startled', 2.3);
      }
      this.say(
        '阿澄',
        '趁灵签腾空悬停的一瞬发力轻拨，竹签挟着夜风斜掠过供桌直奔神轿石阶！阿弟闻声被吸引过去——此刻再切入灵域，更可借半空竹签一步跨到神轿！',
      );
    } else if (this.chapter === 2) {
      if (snap?.propRef) {
        snap.propRef.vx = Math.max(snap.propRef.vx, 235);
        snap.propRef.vy = Math.min(snap.propRef.vy, -138);
        snap.propRef.bounces = 0;
        snap.propRef.motionMode = 'bounce';
        snap.propRef.rollTargetX = 960;
        snap.propRef.maxRollTime = Math.max(snap.propRef.maxRollTime, 0.52);
      }
      this.flags.midair_spin2 = true;
      this.pushStageBark('xishu', '哐当一声——水缸盖怎旋到街心水洼边来了？！', 'startled', 2.3);
      this.say(
        '阿澄',
        '半空一记旋拨，水缸盖打着旋儿擦过湿石板飞向中街浅水洼！细叔与莲婶齐齐惊望——半空灵丝已贯通顺兴茶幌与纸扎铺外的引路小轿！',
      );
    } else if (this.chapter === 7) {
      if (snap?.carrierRef) {
        snap.carrierRef.arcHeight = Math.max(snap.carrierRef.arcHeight, 108);
        snap.carrierRef.u = Math.min(snap.carrierRef.u, 0.56);
      }
      if (snap?.propRef) {
        snap.propRef.vx = Math.max(snap.propRef.vx, 240);
        snap.propRef.vy = Math.min(snap.propRef.vy, -150);
      }
      this.flags.midair_flare7 = true;
      this.flags.fb_creek_bridged = true;
      this.syncCh7FbDynamicGraph();
      this.triggerStageBeat(pos.x, pos.y, 'warm', {
        radius: 230,
        flash: 'warm',
        duration: 1.15,
      });
      this.say(
        this.activeSpirit === 'azao' ? '陈阿灶' : '阿澄',
        '悬在断桥洪峰之上的残火迎风暴涨，赤金火星映亮翻涌的浑浊急流——趁火星尚未落水切入灵域，青朱双魂皆可踩着这粒跨溪飞火直落东岸西巷重锣！',
      );
    } else if (this.chapter === 6) {
      if (snap?.propRef) {
        snap.propRef.vx = Math.max(snap.propRef.vx, 285);
        snap.propRef.vy = Math.min(snap.propRef.vy, -165);
        snap.propRef.bounces = 0;
        snap.propRef.motionMode = 'bounce';
        snap.propRef.vRot = 22.0;
      }
      this.audio.playMetalDropBounce(0, sp.pan);
      this.flags.midair_kick6 = true;
      this.pushStageBark('keeper', '见鬼！剪刀怎么自己飞去西廊砸响更梆了？！', 'startled', 2.4);
      if (this.phase === 'playing' && this.flags.d6_s2 && !this.flags.d6_s3) {
        this.d7WestCallLeft = 9.5;
        this.guideNodeId = 'palanquin';
        this.pushStageBark('ayong', '西廊更梆响了！快往正殿赶！', 'callout', 2.3);
        this.say(
          this.activeSpirit === 'azao' ? '陈阿灶' : '阿澄',
          '半空一记猛踢，管事叔脱手的铁剪呼啸撞向西廊更梆，沉亮梆音当场封死后殿退路！趁宫外众人合围过来，东殿只需再鸣一记神轿铃或开道锣即可擒住管事叔！',
        );
      } else {
        this.say(
          this.activeSpirit === 'azao' ? '陈阿灶' : '阿澄',
          '脱手铁剪在半空被重重踢向西廊石阶，铮然铁音震得管事叔魂飞魄散——趁铁剪尚在半空，双魂皆可借它横跨正殿！',
        );
      }
    }

    this.stepMidAirVesselSystem(0);
    this.saveGame();
    this.notify();
    return true;
  }

  /**
   * Returns the base logical height offset (in screen-Y pixels) for a given scene depth layer
   * (`background`, `midground`, `object`, `foreground`, plus legacy aliases).
   */
  public getSceneLayerHeightOffset(layer: DepthLayer): number {
    return SCENE_LAYER_HEIGHT_OFFSETS[layer] ?? 0;
  }

  /**
   * Returns the calibrated 3D perspective mask footprint profile for fixed furniture & grounded
   * objects (tables, stools, cabinets, altars, carts, sedans), or null if non-occluding.
   */
  public getPropMaskProfile(propId: string): FixedPropMaskProfile | null {
    return FIXED_PROP_MASK_PROFILES[propId] ?? null;
  }

  /**
   * Computes a dynamic numeric z-index combining:
   * 1) Scene-layer base height offset (`background` / `midground` / `object` / `foreground`)
   * 2) Entity ground-contact Y (`footY` or structural `anchorY`)
   * 3) Perspective mask offset (`maskOffsetY`) for 3D furniture occlusion planes
   * 4) Fine deterministic tie-break `bias`
   */
  public computeZIndex(
    footY: number,
    opts: { layer?: DepthLayer; bias?: number; anchorY?: number; maskOffsetY?: number } = {},
  ): number {
    const layer = opts.layer ?? 'midground';
    const bias = opts.bias ?? 0;
    const refY = opts.anchorY ?? footY;
    const layerHeightOffset = this.getSceneLayerHeightOffset(layer);
    const maskOffsetY = opts.maskOffsetY ?? 0;
    return Math.round((refY + layerHeightOffset + maskOffsetY) * 10) + bias;
  }

  /**
   * Automated Character Z-Index Manager entry point:
   * Dynamically updates all character sprite Z-indices in real time based on Y-axis depth
   * against calibrated and unprofiled grounded scene obstacles as well as overlapping characters,
   * attaches primary PropMaskRelation data directly onto each character item, and sorts items
   * back-to-front in painter's order.
   */
  public updateSceneCharacterZIndices<T extends MaskDepthSortable>(
    items: T[],
  ): Map<string, PropMaskRelation> {
    const sceneKey = `${this.chapter}:${this.visualStage()}:${this.phase}`;
    return this.zIndexManager.updateSceneOrder(
      items,
      sceneKey,
      (footY, layer, maskOffsetY) => this.computeZIndex(footY, { layer, maskOffsetY }),
      { sortItems: true },
    );
  }

  /** Returns the latest automatically resolved draw Z-index for a character sprite. */
  public getCharacterZIndex(cid: string): number | undefined {
    return this.zIndexManager.getResolvedZIndex(cid);
  }

  /** Returns the latest full Z-index & obstacle occlusion snapshot for a character sprite. */
  public getCharacterZState(cid: string): CharacterZIndexState | undefined {
    return this.zIndexManager.getState(cid);
  }

  /**
   * Dynamic Z-Index Perspective Mask Offset Resolver (backward-compatible wrapper):
   * Delegates to CharacterZIndexManager without re-sorting `items` in place.
   */
  public resolvePerspectiveMaskOrder<T extends MaskDepthSortable>(
    items: T[],
  ): Map<string, PropMaskRelation> {
    const sceneKey = `${this.chapter}:${this.visualStage()}:${this.phase}`;
    return this.zIndexManager.updateSceneOrder(
      items,
      sceneKey,
      (footY, layer, maskOffsetY) => this.computeZIndex(footY, { layer, maskOffsetY }),
      { sortItems: false },
    );
  }

  /**
   * Deterministic back-to-front painter's sort by dynamic z-index,
   * breaking ties by footY, horizontal position, and id to prevent flicker.
   */
  public sortByZIndex<T extends DepthSortable>(items: T[]): T[] {
    return items.sort((a, b) => {
      if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
      if (a.footY !== b.footY) return a.footY - b.footY;
      if (a.cx !== b.cx) return a.cx - b.cx;
      return a.id.localeCompare(b.id);
    });
  }

  /** Toggles the renderer's character/prop Z-index bounding-box & fringe debug overlay (hotkey: F9). */
  public toggleLayerDebugMode(force?: boolean): boolean {
    const next = force !== undefined ? Boolean(force) : !this.layerDebugMode;
    this.layerDebugMode = next;
    if (!next) {
      this.lastLayerDebugItems = [];
      this.lastLayerDebugConflicts = [];
      this.layerDebugSelectedId = null;
      this.lastLayerDebugInspect = null;
      this.layerDebugLastClickPos = null;
      this.layerDebugCycleIndex = 0;
    }
    this.notify();
    return this.layerDebugMode;
  }

  /** Sets the high-contrast backdrop drawn behind sprites during layerDebugMode to reveal edge/white fringes. */
  public setLayerDebugBackdrop(backdrop: LayerDebugBackdrop): void {
    this.layerDebugBackdrop = backdrop;
    this.notify();
  }

  /** Cycles the white-fringe inspection backdrop (none -> dark -> magenta -> none) while debugging layers (hotkey: F8). */
  public cycleLayerDebugBackdrop(): LayerDebugBackdrop {
    const order: readonly LayerDebugBackdrop[] = ['none', 'dark', 'magenta'];
    const idx = order.indexOf(this.layerDebugBackdrop);
    this.layerDebugBackdrop = order[(idx + 1) % order.length];
    this.notify();
    return this.layerDebugBackdrop;
  }

  /**
   * Click-to-inspect handler for layerDebugMode:
   * Hit-tests rendered bounding boxes at screen point `p` (topmost-first, cycling through stacked
   * boxes on repeated clicks at the same spot) and outputs the target's Z-index, coordinates,
   * associated mask logic, and any detected conflicts to the browser console in real time.
   */
  public inspectLayerDebugAtPoint(p: Vec2): LayerDebugInspectReport | null {
    const hits: LayerDebugBoxSnapshot[] = [];
    for (let i = this.lastLayerDebugItems.length - 1; i >= 0; i--) {
      const snap = this.lastLayerDebugItems[i];
      if (snap.width < 2 || snap.height < 2) continue;
      if (
        p.x >= snap.left &&
        p.x <= snap.left + snap.width &&
        p.y >= snap.top &&
        p.y <= snap.top + snap.height
      ) {
        hits.push(snap);
      }
    }

    if (hits.length === 0) {
      this.layerDebugSelectedId = null;
      this.lastLayerDebugInspect = null;
      this.layerDebugLastClickPos = null;
      this.layerDebugCycleIndex = 0;
      console.log(
        `[LayerDebug] 点击坐标 (${Math.round(p.x)}, ${Math.round(p.y)}) 未命中渲染边界框`,
      );
      this.notify();
      return null;
    }

    const sameSpot =
      this.layerDebugLastClickPos !== null &&
      Math.hypot(p.x - this.layerDebugLastClickPos.x, p.y - this.layerDebugLastClickPos.y) <= 6;
    if (sameSpot && hits.length > 1) {
      this.layerDebugCycleIndex = (this.layerDebugCycleIndex + 1) % hits.length;
    } else {
      this.layerDebugCycleIndex = 0;
    }
    this.layerDebugLastClickPos = vec2(p.x, p.y);

    const target = hits[this.layerDebugCycleIndex] ?? hits[0];
    this.layerDebugSelectedId = target.id;

    const round1 = (n: number): number => Math.round(n * 10) / 10;
    const obstacleResolved = this.zIndexManager.resolveObstacleProfileWithSource({
      id: target.id,
      kind: target.kind,
      drawW: target.width,
      drawH: target.height,
      footW: target.footW,
      isElevated: target.isElevated,
      depthLayer: target.depthLayer,
      maskOffsetY: target.maskOffsetY,
    });
    const charZState =
      target.kind === 'char' || target.kind === 'acheng'
        ? this.zIndexManager.getState(target.id) ?? null
        : null;

    const affectedCharacters: LayerDebugInspectReport['maskLogic']['affectedCharacters'] = [];
    if (target.kind === 'obj' || target.kind === 'special') {
      for (let i = 0; i < this.lastLayerDebugItems.length; i++) {
        const it = this.lastLayerDebugItems[i];
        if (it.maskRelation && it.maskRelation.occluderId === target.id) {
          affectedCharacters.push({
            id: it.id,
            relation: it.maskRelation.relation,
            zIndex: round1(it.zIndex),
            footY: round1(it.footY),
            proximity: round1(it.maskRelation.proximity),
          });
        }
      }
    }

    const computedMaskLineY = obstacleResolved
      ? round1(target.footY + (target.maskOffsetY ?? obstacleResolved.profile.maskOffsetY))
      : target.maskRelation
        ? round1(target.maskRelation.maskLineY)
        : null;

    const relatedConflicts = this.lastLayerDebugConflicts.filter(
      (c) => c.idA === target.id || c.idB === target.id,
    );

    const report: LayerDebugInspectReport = {
      id: target.id,
      kind: target.kind,
      file: target.file,
      drawOrder: target.order,
      zIndex: round1(target.zIndex),
      depthLayer: target.depthLayer,
      stackPosition: `${this.layerDebugCycleIndex + 1}/${hits.length}`,
      coordinates: {
        clickScreen: { x: round1(p.x), y: round1(p.y) },
        worldX: round1(target.worldX),
        screenCenter: { x: round1(target.cx), y: round1(target.cy) },
        footAnchor: {
          x: round1(target.footX),
          y: round1(target.footY),
          width: round1(target.footW),
        },
        groundY: round1(target.groundY),
        boundingBox: {
          left: round1(target.left),
          top: round1(target.top),
          width: round1(target.width),
          height: round1(target.height),
        },
      },
      maskLogic: {
        isElevated: target.isElevated,
        maskOffsetY: target.maskOffsetY !== undefined ? round1(target.maskOffsetY) : null,
        computedMaskLineY,
        primaryRelation: target.maskRelation ?? null,
        obstacleProfile: obstacleResolved
          ? { ...obstacleResolved.profile, source: obstacleResolved.source }
          : null,
        characterZState: charZState,
        affectedCharacters,
      },
      conflicts: relatedConflicts,
      overlappingStack: hits.map((h) => ({
        id: h.id,
        kind: h.kind,
        order: h.order,
        zIndex: round1(h.zIndex),
        footY: round1(h.footY),
        depthLayer: h.depthLayer,
        selected: h.id === target.id,
      })),
    };

    this.lastLayerDebugInspect = report;

    const relationSummary = target.maskRelation
      ? `${target.maskRelation.relation === 'behind' ? '后于' : '前于'} ${target.maskRelation.occluderId} (maskLineY=${round1(target.maskRelation.maskLineY)})`
      : obstacleResolved
        ? `障碍物遮罩 [${obstacleResolved.source}] maskLineY=${computedMaskLineY} 影响角色:${affectedCharacters.length}`
        : '无活动遮罩';
    const conflictSummary =
      relatedConflicts.length > 0 ? ` | ⚠冲突:${relatedConflicts.length}` : '';

    console.group(
      `%c[LayerDebug] #${target.order} ${target.id} (${target.kind}) | Z=${report.zIndex} | foot=(${report.coordinates.footAnchor.x}, ${report.coordinates.footAnchor.y}) | ${relationSummary}${conflictSummary} [${report.stackPosition}]`,
      relatedConflicts.length > 0
        ? 'color:#ff6b78;font-weight:bold'
        : 'color:#38e8ff;font-weight:bold',
    );
    console.log('基础信息 & Z-Index:', {
      id: report.id,
      kind: report.kind,
      file: report.file,
      drawOrder: report.drawOrder,
      zIndex: report.zIndex,
      depthLayer: report.depthLayer,
      scene: `Ch${this.chapter} / stage:${this.visualStage()} / phase:${this.phase}`,
    });
    console.log('坐标信息:', report.coordinates);
    console.log('遮罩与层级逻辑:', report.maskLogic);
    if (relatedConflicts.length > 0) {
      console.warn('检测到的层级冲突:', relatedConflicts);
    }
    if (hits.length > 1) {
      console.log('当前点击位置重叠栈（重复点击同位置可逐层切换）:');
      console.table(report.overlappingStack);
    }
    console.groupEnd();

    this.notify();
    return report;
  }

  /**
   * Builds per-frame Z-index bounding-box snapshots and flags overlapping Z-index ties or
   * footY-vs-Z depth inversions for the renderer's character layer debug overlay.
   */
  public analyzeLayerDebugItems(items: readonly LayerDebugItemInput[]): {
    snapshots: LayerDebugBoxSnapshot[];
    conflicts: LayerDebugConflict[];
  } {
    const snapshots: LayerDebugBoxSnapshot[] = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const width = Math.max(0, it.drawW);
      const height = Math.max(0, it.drawH);
      snapshots.push({
        order: i,
        kind: it.kind,
        id: it.id,
        file: it.file,
        worldX: it.worldX ?? it.cx + this.camX,
        cx: it.cx,
        cy: it.cy,
        left: it.cx - width * 0.5,
        top: it.cy - height * 0.5,
        width,
        height,
        footX: it.footX,
        footY: it.footY,
        footW: it.footW,
        groundY: it.groundY ?? it.footY,
        zIndex: it.zIndex,
        depthLayer: it.depthLayer ?? (it.kind === 'char' ? 'midground' : it.kind),
        maskOffsetY: it.maskOffsetY,
        isElevated: Boolean(it.isElevated),
        maskRelation: it.maskRelation,
      });
    }

    const conflicts: LayerDebugConflict[] = [];
    const isGroundedComparable = (s: LayerDebugBoxSnapshot): boolean =>
      s.kind !== 'support' &&
      s.kind !== 'special' &&
      s.kind !== 'acheng' &&
      s.depthLayer !== 'overhead' &&
      s.depthLayer !== 'spirit';

    for (let i = 0; i < snapshots.length; i++) {
      const a = snapshots[i];
      if (a.width < 4 || a.height < 4) continue;
      for (let j = i + 1; j < snapshots.length; j++) {
        const b = snapshots[j];
        if (b.width < 4 || b.height < 4 || a.id === b.id) continue;

        const overlapW = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
        const overlapH = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
        if (overlapW < 8 || overlapH < 8) continue;

        if (Math.abs(a.zIndex - b.zIndex) < 1) {
          a.conflictReason = a.conflictReason ?? 'tie';
          b.conflictReason = b.conflictReason ?? 'tie';
          conflicts.push({
            idA: a.id,
            idB: b.id,
            zA: a.zIndex,
            zB: b.zIndex,
            footYA: a.footY,
            footYB: b.footY,
            reason: 'tie',
          });
          continue;
        }

        if (!isGroundedComparable(a) || !isGroundedComparable(b)) continue;
        // Skip pairs intentionally reordered by perspective furniture mask rules
        const maskedPair =
          a.maskRelation?.occluderId === b.id || b.maskRelation?.occluderId === a.id;
        if (maskedPair) continue;

        // Since snapshots are sorted back-to-front (a.zIndex <= b.zIndex),
        // an inversion occurs when item a stands noticeably closer to camera (footY > b.footY + 6) yet draws behind b.
        if (a.footY > b.footY + 6 && a.zIndex < b.zIndex) {
          a.conflictReason = 'inversion';
          b.conflictReason = 'inversion';
          conflicts.push({
            idA: a.id,
            idB: b.id,
            zA: a.zIndex,
            zB: b.zIndex,
            footYA: a.footY,
            footYB: b.footY,
            reason: 'inversion',
          });
        }
      }
    }

    this.lastLayerDebugItems = snapshots;
    this.lastLayerDebugConflicts = conflicts;
    return { snapshots, conflicts };
  }

  public adiCenter(): Vec2 {
    if (this.flags.safe) return vec2(796, 470);
    if (this.flags.pickup) {
      if (this.fallingStick.settledT >= 90 && this.npcPos.adi && Math.abs(this.npcPos.adi.x - 340) < 60) {
        return vec2(Math.round(this.npcPos.adi.x), 465);
      }
      if (this.fallingStick.x > 0) {
        return vec2(Math.round(clamp(this.fallingStick.x + 48, 306, 368)), 465);
      }
      return vec2(334, 465);
    }
    return vec2(1055, 470);
  }

  private resetPalanquinHoldPhysics(): void {
    const hp = this.palanquinHoldPhysics;
    hp.active = false;
    hp.blend = 0;
    hp.dx = 0;
    hp.vx = 0;
    hp.dy = 0;
    hp.vy = 0;
    hp.rot = 0;
    hp.vrot = 0;
    hp.gripDx = 0;
    hp.gripDy = 0;
    hp.poleSide = 1;
    hp.poleDir = -1;
    hp.lastEngaged = false;
    hp.lastPressSubStep = 0;
  }

  /** Immediately seats Adi in his palanquin-holding stance facing the wooden carrying pole (safe across Spirit stasis) */
  private snapAdiHoldPalanquinPose(poleDir: 1 | -1): void {
    const p = this.npcPos.adi;
    if (!p) return;
    const anim = this.getNpcAnim('adi', p.x, p.y);
    anim.lastX = p.x;
    anim.lastY = p.y;
    anim.facing = poleDir;
    anim.facingVisual = poleDir;
    anim.turn.visualFacing = poleDir;
    anim.turn.targetFacing = poleDir;
    anim.turn.phase = 'none';
    anim.walkBlend = 0;
    anim.speed = 0;
    anim.holdPalanquinDir = poleDir;
    anim.holdPalanquinBlend = 1.0;
    anim.holdPalanquinBrace = 0;
    const hp = this.palanquinHoldPhysics;
    hp.active = true;
    hp.blend = 1.0;
    hp.poleDir = poleDir;
    hp.poleSide = poleDir === 1 ? -1 : 1;
    hp.lastEngaged = true;
  }

  /** Returns whether Adi is stationed cleanly beside the deity palanquin's horizontal wooden carrying pole ('扶轿子') */
  public isAdiAtPalanquinPole(posOverride?: Vec2): {
    active: boolean;
    poleDir: 1 | -1;
    poleSide: 1 | -1;
  } {
    const palNode = this.nodes.palanquin;
    const adiPos = posOverride ?? this.npcPos.adi;
    if (!palNode || !adiPos) {
      return { active: false, poleDir: -1, poleSide: 1 };
    }
    const palPos = this.npos('palanquin');
    const dx = adiPos.x - palPos.x;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(adiPos.y - palPos.y);
    const poleDir: 1 | -1 = palPos.x >= adiPos.x ? 1 : -1;
    const poleSide: 1 | -1 = dx >= 0 ? 1 : -1;
    if (
      this.isCh1Aftermath() ||
      (this.chapter === 1 && this.ch1CollapseBuriesAdi && this.ch1CollapseT >= 0) ||
      this.npcWalking.adi
    ) {
      return { active: false, poleDir, poleSide };
    }
    const anim = this.npcAnim.adi;
    if (anim && (anim.locomotionState === 'crouch-pickup' || anim.walkBlend > 0.24)) {
      return { active: false, poleDir, poleSide };
    }
    const inPoleZone = absDx >= 68 && absDx <= 156 && absDy <= 72;
    return { active: inPoleZone, poleDir, poleSide };
  }

  /** Returns true only after the Ch1 bamboo fortune stick has visibly dropped and settled on the courtyard floor */
  public isCh1StickLanded(): boolean {
    const fs = this.fallingStick;
    return Boolean(
      this.chapter === 1 &&
        fs.active &&
        fs.alpha > 0.15 &&
        fs.bounces >= 2 &&
        Math.abs(fs.vy) < 2 &&
        fs.y >= fs.groundY - 1.0 &&
        fs.settledT < 90,
    );
  }

  /** True during Chapter 1 pre-rewind tragedy aftermath (bamboo frame already collapsed, Adi buried) */
  public isCh1Aftermath(): boolean {
    return this.chapter === 1 && (this.phase === 'tutorial' || this.phase === 'explore');
  }

  /**
   * Returns [0..1] urgent rescue-distress posture intensity for Chapter 1 bystanders (`xiaoying` / `miaozhu`)
   * whenever Adi is crushed under the collapsed bamboo archway (frozen aftermath, live failure sprint/rescue,
   * or smoothly unwinding back to calm stance during `ch1RewindT`).
   */
  public getCh1RescuePostureWeight(cid: string): number {
    if (this.chapter !== 1) return 0;
    if (cid !== 'xiaoying' && cid !== 'miaozhu' && cid !== 'ayong') return 0;
    if (this.ch1RewindT >= 0.0) {
      return clamp(1 - Math.pow(clamp(this.ch1RewindT, 0, 1), 1.55), 0, 1);
    }
    if (this.isCh1Aftermath()) {
      return 1.0;
    }
    if (this.phase === 'failure' && this.ch1CollapseBuriesAdi && this.ch1CollapseT >= 0.22) {
      // Never bend/crouch characters while they are still sprinting across the courtyard;
      // ramp rescue posture smoothly ONLY once each rescuer arrives at the fallen archway and settles!
      if (this.npcWalking[cid]) return 0;
      const pos = this.npcPos[cid];
      if (!pos) return 0;
      const target =
        cid === 'xiaoying'
          ? vec2(924, 488)
          : cid === 'ayong'
            ? vec2(864, 486)
            : vec2(802, 484);
      const d = dist(pos, target);
      if (d > 28) return 0;
      const anim = this.npcAnim[cid];
      const settleFactor = anim ? 1 - clamp(anim.walkBlend, 0, 1) : 1.0;
      return clamp(1 - d / 28, 0, 1) * settleFactor;
    }
    return 0;
  }

  /** Places Ch1 bystanders into their urgent post-collapse rescue tableau beside buried Adi */
  private applyCh1AftermathNpcStaging(): void {
    const mzPos = vec2(802, 484);
    const ayPos = vec2(864, 486);
    const xyPos = vec2(924, 488);
    this.npcPos.miaozhu = mzPos;
    this.npcPos.ayong = ayPos;
    this.npcPos.xiaoying = xyPos;
    this.npcWalking.miaozhu = false;
    this.npcWalking.ayong = false;
    this.npcWalking.xiaoying = false;
    delete this.npcPaths.miaozhu;
    delete this.npcPathDest.miaozhu;
    delete this.npcPaths.ayong;
    delete this.npcPathDest.ayong;
    delete this.npcPaths.xiaoying;
    delete this.npcPathDest.xiaoying;
    for (const [cid, p] of [
      ['miaozhu', mzPos],
      ['ayong', ayPos],
      ['xiaoying', xyPos],
    ] as const) {
      const anim = this.getNpcAnim(cid, p.x, p.y);
      anim.lastX = p.x;
      anim.lastY = p.y;
      anim.facing = 1;
      anim.facingVisual = 1;
      anim.turn.visualFacing = 1;
      anim.turn.targetFacing = 1;
      anim.turn.phase = 'none';
      anim.walkBlend = 0;
      anim.speed = 0;
    }
  }

  /** Restores Ch1 bystanders to their calm pre-accident positions ('一炷香前') */
  private applyCh1PreAccidentNpcStaging(): void {
    const mzPos = vec2(264, 450);
    const xyPos = vec2(545, 465);
    const ayPos = vec2(608, 466);
    this.npcPos.miaozhu = mzPos;
    this.npcPos.xiaoying = xyPos;
    this.npcPos.ayong = ayPos;
    this.npcWalking.miaozhu = false;
    this.npcWalking.xiaoying = false;
    this.npcWalking.ayong = false;
    delete this.npcPaths.miaozhu;
    delete this.npcPathDest.miaozhu;
    delete this.npcPaths.xiaoying;
    delete this.npcPathDest.xiaoying;
    delete this.npcPaths.ayong;
    delete this.npcPathDest.ayong;
    for (const [cid, p] of [
      ['miaozhu', mzPos],
      ['xiaoying', xyPos],
      ['ayong', ayPos],
    ] as const) {
      const anim = this.getNpcAnim(cid, p.x, p.y);
      anim.lastX = p.x;
      anim.lastY = p.y;
      anim.facing = 1;
      anim.facingVisual = 1;
      anim.turn.visualFacing = 1;
      anim.turn.targetFacing = 1;
      anim.turn.phase = 'none';
      anim.walkBlend = 0;
      anim.speed = 0;
    }
  }

  /** Synchronizes Chapter 1 dynamic Spirit-Realm shortcuts without bypassing any puzzle prerequisites */
  public syncCh1DynamicGraph(): void {
    if (this.chapter !== 1) return;
    const beamEdges = ['palanquin', 'lantern'];
    if (this.flags.moved || this.flags.fuse) {
      beamEdges.push('crackers');
      this.graph.crackers = ['lantern', 'beam'];
    } else {
      this.graph.crackers = ['lantern'];
    }
    const lsEdges = ['umbrella'];
    if (this.flags.umbrella) {
      if (!beamEdges.includes('loudspeaker')) beamEdges.push('loudspeaker');
      lsEdges.push('beam');
    }
    this.graph.beam = beamEdges;
    this.graph.loudspeaker = lsEdges;

    const aftermathReturnOpen =
      this.isCh1Aftermath() && Boolean(this.ch1AftermathMemory.lantern);
    this.graph.incense = aftermathReturnOpen ? ['sticks', 'lantern'] : ['sticks'];
    this.graph.lantern = aftermathReturnOpen
      ? ['beam', 'crackers', 'incense']
      : ['beam', 'crackers'];
    this.syncMidAirVesselGraphLinks();
  }

  /** Returns true only after the full '签条弹出' animation cycle completes (isShaking === false && canInteract === true) */
  public canTriggerCh1StickPickup(): boolean {
    return Boolean(
      this.chapter === 1 &&
        this.phase === 'playing' &&
        this.ch1RewindT < 0 &&
        !this.isShaking &&
        this.canInteract &&
        !this.flags.safe &&
        !this.flags.pickup &&
        this.ch1StickPickupLock === 'ready' &&
        this.isCh1StickLanded(),
    );
  }

  /** Dynamic action hint text for HUD / diegetic tooltips (de-symbolized Chaoshan vessel verbs) */
  public getNodeActionLabel(id: string): string {
    if (isMidAirVesselNode(id)) {
      if (id === 'midair_stick1') {
        return this.flags.midair_flick1
          ? '半空拨签 · 竹签已斜向神轿'
          : '半空拨签 · 改道惊动阿弟';
      }
      if (id === 'midair_lid2') {
        return this.flags.midair_spin2
          ? '半空旋盖 · 铜响已贯东街'
          : '半空旋盖 · 抛响惊动喜叔';
      }
      if (id === 'midair_shears6') {
        return this.flags.midair_kick6
          ? '半空踢剪 · 铁剪已奔西梆'
          : '半空踢剪 · 飞撞西廊更梆';
      }
      if (id === 'midair_ember7') {
        return this.flags.midair_flare7
          ? '半空催火 · 跨溪灵丝已旺'
          : '半空催火 · 借风贯通东岸';
      }
    }
    if (isMobileVesselNode(id)) {
      const spec = getMobileVesselForChapter(this.chapter);
      if (spec && spec.id === id) {
        if (this.mobileVesselState.isBridgingZones) {
          return `${spec.action} · 两端灵丝正通`;
        }
        return `${spec.action} · 随${spec.carrierName}巡行搭桥`;
      }
    }
    if (this.chapter === 1 && id === 'incense') {
      if (this.phase === 'tutorial') return '试探香火 · 惊飞梁燕';
      if (this.phase === 'explore') return '点香回溯 · 一炷香前';
      return '催旺香火 · 查验香期';
    }
    if (this.chapter === 1 && id === 'sticks') {
      if (this.isCh1Aftermath()) return '残局已成 · 先回炉点香';
      if (this.canInteract && this.canTriggerCh1StickPickup()) return '拾看湿签 · 引阿弟离架';
      if (this.isShaking || this.ch1StickPickupLock === 'shaking' || this.ch1StickPickupLock === 'falling') {
        return '竹签弹出中 · 稍候落地';
      }
      if (this.ch1StickPickupLock === 'approaching' || this.ch1StickPickupLock === 'crouching') {
        return '阿弟拾签中 · 待看签文';
      }
      return '摇落灵签';
    }
    if (this.chapter === 1 && id === 'beam') {
      if (this.isCh1Aftermath()) return '灯架已塌 · 先回炉点香';
      if (this.flags.armed) return '横木已松 · 往架脚引炮';
      if (this.flags.safe && this.flags.moved && (this.flags.flag || this.flags.cleared)) {
        return '晃松横木 · 备妥放倒';
      }
      if (this.flags.candle_lit && !this.flags.moved) {
        return '待鞭炮落礅 · 庙祝赶来中';
      }
      return '晃松横木 · 尚缺前置';
    }
    if (this.chapter === 1 && id === 'candle') {
      if (this.isCh1Aftermath()) return '残局已成 · 先回炉点香';
      if (this.flags.moved) return '已引庙祝挪炮落礅';
      if (this.flags.candle_lit) return '金纸已燃 · 庙祝挪炮中';
      return '斜焰燎金纸';
    }
    if (this.chapter === 1 && id === 'crackers') {
      if (this.flags.armed && this.flags.fuse) return '引燃鞭炮 · 空埕放倒';
      if (this.flags.fuse) return '鞭炮已落礅 · 先晃横木';
      if (this.flags.candle_lit) return '挪炮在途 · 待搁上石礅';
      return '引燃鞭炮';
    }
    if (this.chapter === 1 && id === 'umbrella') {
      if (this.flags.umbrella) {
        return this.flags.cleared ? '已遮夜雨' : '已遮夜雨 · 往大声公播音';
      }
      if (this.ch1UmbrellaCharging) {
        return `聚风撑伞中 ${Math.round(this.ch1UmbrellaChargeT * 100)}%`;
      }
      return '撑伞遮夜雨';
    }
    if (this.chapter === 1 && id === 'loudspeaker') {
      if (!this.flags.umbrella) {
        return this.ch1LoudspeakerInterference > 0.35
          ? '灵光共振中 · 蓄满撑伞'
          : '淋雨受潮 · 先附油纸伞挡雨';
      }
      return this.flags.cleared ? '已播收埕录音' : '播收埕录音';
    }
    if (this.chapter === 2) {
      if (id === 'censer') {
        if (this.phase === 'tutorial' || this.phase === 'explore') return '点第二炷香 · 起老街局';
        return '催旺香火 · 土地庇佑';
      }
      if (id === 'lampstand') {
        return this.flags.sign_seen ? '花灯已照 · 断口如裁' : '高举花灯 · 照验悬绳';
      }
      if (id === 'vat') {
        return this.flags.vat_mirror ? '木盖已拾 · 莲婶已避险' : '震落缸盖 · 引开莲婶';
      }
      if (id === 'teasign') {
        if (this.phase !== 'playing') return '待点香后稳檐';
        if (this.flags.west_sealed) return '茶幌已落 · 危檐已稳';
        return this.flags.lianshen_safe ? '垂幌稳檐 · 验明割口' : '莲婶在檐下 · 先震缸盖引开';
      }
      if (id === 'umbrella') {
        if (this.phase !== 'playing') return '待点香后挡风';
        return this.flags.umbrella ? '纸伞已撑 · 廊风已止' : '撑伞挡风 · 稳住悬绳';
      }
      if (id === 'paperfig') {
        if (this.flags.sedan_unveiled) return '纸首低垂 · 真情已白';
        if (this.flags.spirit_cornered) return '纸首直指 · 残魂归轿';
        return this.oppPos !== '' ? '转首窥影 · 辨明魂踪' : '纸首低垂 · 街面已宁';
      }
      if (id === 'crackers') {
        if (this.flags.crackers_used) return '红纸满街 · 余响未散';
        if (!this.flags.spirit_cornered && this.oppPos !== '' && (this.graph.crackers ?? []).includes(this.oppPos)) {
          return '引燃鞭炮 · 点醒残魂';
        }
        return '引燃醒魂';
      }
      if (id === 'minisedan') {
        if (this.flags.sedan_unveiled) return '已亮断绳 · 速擂停轿鼓';
        if (this.flags.spirit_cornered) return '残魂归轿 · 掀帘验看';
        return this.flags.sedan_checked ? '死帘紧封 · 待魂归轿' : '掀帘验轿 · 查探虚实';
      }
      if (id === 'palanquin') {
        if (this.phase === 'tutorial') return '轻晃轿铃 · 试探回音';
        return '轻晃响铃 · 街尾回音';
      }
      if (id === 'flag') {
        if (!this.flags.spirit_cornered && this.oppPos !== '' && (this.graph.flag ?? []).includes(this.oppPos)) {
          return '抖旗生风 · 唤退残魂';
        }
        return '抖旗惊风';
      }
      if (id === 'drum') {
        if (this.flags.sedan_unveiled) return '擂鼓停轿 · 清点人数';
        if (!this.flags.spirit_cornered && this.oppPos !== '' && (this.graph.drum ?? []).includes(this.oppPos)) {
          return '擂鼓震音 · 点醒残魂';
        }
        return '擂响潮鼓';
      }
      if (id === 'gong') {
        if (this.flags.sedan_unveiled) return '鸣锣停轿 · 清点人数';
        if (!this.flags.spirit_cornered && this.oppPos !== '' && (this.graph.gong ?? []).includes(this.oppPos)) {
          return '鸣锣震音 · 点醒残魂';
        }
        return '敲响开道锣';
      }
    }
    if (this.chapter === 3) {
      if (id === 'hallcenser') {
        if (this.phase === 'tutorial') return '催旺香火 · 惊起梁燕';
        if (this.phase === 'explore') return '点第三炷香 · 查祠堂册';
        return !this.flags.archive_taken && !this.keeperOut ? '催旺香火 · 暂引管事' : '催旺香火 · 烟通后殿';
      }
      if (id === 'teatable') {
        if (!this.flags.archive_taken && !this.keeperOut) return '轻叩茶盖 · 支开管事';
        if (this.keeperOut && !this.flags.archive_taken) return '管事已离 · 速查名册';
        if (this.flags.roster_tonight && !this.flags.lie_heard) {
          return this.lastSkill === 'teatable' ? '已叩茶盖 · 移步诱影入桌' : '轻叩茶盖 · 设饵诈水生';
        }
        return '轻叩茶盖';
      }
      if (id === 'roster') {
        if (!this.keeperOut && !this.flags.archive_taken) return '管事守柜 · 先支开他';
        if (!this.flags.roster_tonight) return '翻查今夜排班册';
        if (!this.flags.torn_seen) return '翻查历年旧档缺页';
        return '名册已核 · 直通残件';
      }
      if (id === 'horse') {
        if (this.opp3Pos !== '' && this.nodes[this.opp3Pos]) {
          return `转首寻踪 · 直指${this.nodes[this.opp3Pos].name}`;
        }
        return '纸马垂首 · 红影已净';
      }
      if (id === 'sedanrem') {
        if (this.flags.remains_seen && this.flags.memory_seen && !this.flags.lie_heard) return '残字已验 · 直返茶桌对质';
        return this.flags.remains_seen ? '残字已验 · 西巷陈公' : '掀布验残 · 对照除名页';
      }
      if (id === 'bamboo') {
        if (this.flags.remains_seen && this.flags.memory_seen && !this.flags.lie_heard) return '灯忆已明 · 直返茶桌对质';
        return this.flags.memory_seen ? '库房灯影已现' : '轻晃竹器 · 触醒残忆';
      }
      if (id === 'crackers') {
        if (this.opp3Pos !== '' && (this.graph.crackers ?? []).includes(this.opp3Pos)) {
          return '引燃鞭炮 · 惊走学步影';
        }
        return this.flags.crackers_used ? '红纸满地 · 鞭炮已放' : '引燃鞭炮';
      }
      if (id === 'flag') {
        const preAll3 = Boolean(
          this.flags.remains_seen &&
            this.flags.account_found &&
            this.flags.memory_seen &&
            this.flags.roster_tonight &&
            this.flags.torn_seen &&
            this.flags.lie_heard,
        );
        if (this.flags.flag_raised) return '全场聚目 · 待钟定局';
        return preAll3 ? '抖响标旗 · 聚拢众目' : '抖响标旗';
      }
      if (id === 'bell' || id === 'drum') {
        if (this.flags.flag_raised) return id === 'bell' ? '撞钟定局 · 整队起轿' : '擂鼓定局 · 整队起轿';
        if (this.opp3Pos !== '' && (this.graph[id] ?? []).includes(this.opp3Pos)) {
          return id === 'bell' ? '撞钟惊走学步影' : '擂鼓惊走学步影';
        }
      }
    }
    if (this.chapter === 4) {
      if (id === 'shrine') {
        if (this.phase === 'tutorial') return '催旺香火 · 敬告土地';
        if (this.phase === 'explore') return '点过桥香 · 护轿过溪';
        return '催旺香火 · 土地庇佑';
      }
      if (id === 'bridgerope') {
        if (!this.flags.rope_seen) return '试探栏绳 · 查验断口';
        return this.flags.reinforced ? '栏绳已缠三层' : '割口未固 · 莫再猛晃';
      }
      if (id === 'bridgebell') return !this.flags.warn_bell ? '摇铃示警 · 唤众抬头' : '摇响铜铃';
      if (id === 'lampstand') {
        if (this.flags.crossed && !this.flags.memory_seen) return '轻触竹骨 · 唤醒全忆';
        if (this.flags.warn_bell && !this.flags.warn_lit) return '高举花灯 · 照出割口';
        return '高举花灯';
      }
      if (id === 'drum') return this.flags.warn_lit && !this.flags.warn_done ? '重音停轿 · 喝止过桥' : '擂响潮鼓';
      if (id === 'sedanrope') return this.flags.reinforced ? '备用轿绳已缠固' : '抖响轿绳 · 取绳固栏';
      if (id === 'gong' || id === 'palanquin') {
        if (this.bmActive) {
          if (this.bmWindowOpen) return id === 'gong' ? '轻点铜锣 · 应答遗言' : '轻摇轿铃 · 应答遗言';
          return '静待纸唇吐字 · 勿急敲';
        }
        if (this.opp4Pos !== '' && (this.graph[id] ?? []).includes(this.opp4Pos)) {
          return id === 'gong' ? '鸣锣驱影 · 赶回纸扎人' : '晃铃驱影 · 赶回纸扎人';
        }
      }
      if (id === 'paperfig') {
        if (this.bmActive) return this.bmWindowOpen ? '纸唇微张 · 速鸣锣铃应答' : '纸唇攒气 · 待吐半截话';
        if (this.opp4Pos !== '' && this.nodes[this.opp4Pos]) return `转首寻踪 · 直指${this.nodes[this.opp4Pos].name}`;
        return '纸首低垂 · 静候归途';
      }
      if (id === 'riverlamp' && this.bmActive && !this.flags.bm_lit) return '举亮马灯 · 看清纸唇';
      if (id === 'papercargo' && this.flags.update2 && !this.flags.newsedan_done) {
        return '翻动纸料 · 扎新引路轿';
      }
    }
    if (this.chapter === 5) {
      if (id === 'everlamp') {
        if (this.phase === 'tutorial') return '拨亮灯芯 · 试探油面';
        if (this.phase === 'explore') return '点守宫香 · 护灯吊魂';
        if (this.seg5 === 1 && this.flags.oil_ready && this.yield5Left > 0 && this.yield5From === 'candle') {
          return '添油拨芯 · 稳住命火';
        }
        if (this.seg5 === 1 && !this.flags.lamp_seen) return '拨芯验油 · 查探灯座';
        if (this.seg5 === 3 && this.flags.people_ready && !this.flags.verse_done) return '聚齐守夜人 · 听庙祝吐实';
        if (this.seg5 === 3 && this.flags.rope_done && this.beat5Done) return '凝望灯火 · 收束守夜';
      }
      if (id === 'oilpot') return this.seg5 === 1 && !this.flags.oil_ready ? '碰响壶盖 · 唤小英拎油' : '新油已备供桌';
      if (id === 'gengbang') {
        if (this.seg5 === 2 && !this.flags.update2 && !this.bang5Used) return '敲梆点名 · 暂留阿弟';
        return '敲响巡更梆';
      }
      if (id === 'porridge') return this.seg5 === 3 && !this.flags.porridge_done ? '掀盖散糜香 · 聚拢队员' : '热粥暖埕';
      if (id === 'cake') {
        if (this.seg5 === 3 && !this.flags.cake_done) return '分食红桃粿 · 父女无言对望';
        return this.flags.cake_done && !this.flags.qiaopi_seen ? '细听旧侨批往事' : '粿盘余温';
      }
      if (id === 'palanquin' || id === 'drum' || id === 'gong') {
        if (this.seg5 === 3 && this.flags.people_ready && !this.flags.verse_done) return '聚齐守夜人 · 听庙祝吐实';
        if (this.seg5 === 3 && id === 'palanquin' && this.flags.verse_done && !this.flags.rope_done) {
          return '轻晃轿铃 · 唤水生认错';
        }
        if (this.wait5 && this.opp5Pos !== '' && (this.graph[id] ?? []).includes(this.opp5Pos)) {
          return this.seg5 === 3 && this.opp5Pos === 'paperfig' && !this.beat5Done
            ? '轻鸣响器 · 许下西巷诺'
            : '轻鸣响器 · 替它报到';
        }
        if (!this.wait5 && this.yield5Left <= 0 && this.opp5Pos !== '' && (this.graph[id] ?? []).includes(this.opp5Pos)) {
          return '鸣器惊影 · 催它移步';
        }
      }
      if (id === 'paperfig' || id === 'horse') {
        if (this.wait5 && (this.graph[id] ?? []).includes(this.opp5Pos)) return '环纹静候 · 邻器鸣音报到';
        if (this.opp5Pos !== '' && this.nodes[this.opp5Pos]) return `转首互证 · 直指${this.nodes[this.opp5Pos].name}`;
        return '纸首微颔 · 暂退小轿';
      }
    }
    if (this.chapter === 6) {
      if ((id === 'candle' || id === 'everlamp') && this.phase === 'explore') {
        return '点双魂香 · 东西合守';
      }
      if (id === 'horse') return !this.flags.d6_s1 ? '嘶铃引敌 · 诱管事回头' : '嘶铃镇守西廊';
      if (id === 'paperfig') {
        if (!this.flags.d6_s1) return '待护油后再转首';
        return !this.flags.d6_s2 ? '转首直指 · 吓僵铁剪手' : '红纸盯守退路';
      }
      if (id === 'gengbang' || id === 'drum') {
        if (!this.flags.d6_s2) return '待落剪后再封门';
        return !this.flags.d6_s3 ? '鼓梆封路 · 唤众合围' : '鼓梆镇守后门';
      }
      if (id === 'oilpot') {
        if (!this.flags.d6_s1) return this.d7DistractLeft > 0 ? '趁隙倾壶 · 续满清油' : '待西廊引敌 · 莫惊油壶';
        return '清油已续满';
      }
      if (id === 'gong' || id === 'porridge') {
        if (this.flags.d6_s1 && !this.flags.d6_s2) {
          return this.d7PointLeft > 0 ? '趁僵震响 · 震落铁剪' : '待纸人直指后再震剪';
        }
        if (id === 'gong' && this.flags.d6_s2 && !this.flags.d6_s3) {
          return this.d7WestCallLeft > 0 ? '东西合鸣 · 护灯擒凶' : '待西廊封门后再合鸣';
        }
      }
      if (id === 'palanquin' && this.flags.d6_s2 && !this.flags.d6_s3) {
        return this.d7WestCallLeft > 0 ? '东西合鸣 · 护灯擒凶' : '待西廊封门后再合鸣';
      }
    }
    if (this.chapter === 7) {
      if (id === 'shrine') {
        if (this.phase === 'tutorial') return '催燃炉火 · 试探双魂';
        if (this.phase === 'explore') return '逆燃溯影香 · 跨溪救人';
        return '催旺雨夜炉火';
      }
      if (id === 'minisedan') {
        if (this.phase === 'explore') return '逆燃溯影香 · 救桥上人';
        return this.flags.fb_sedan ? '已唤停年轻六叔公' : '急摇纸轿铃 · 唤停踏桥';
      }
      if (id === 'bridgerope') return this.flags.fb_rope_seen ? '洪木卡拱 · 断绳已验' : '探看洪流卡拱绳';
      if (id === 'lampstand') return this.flags.fb_lamp ? '生魂火光已照断绳' : '高举浸水花灯 · 照破雨幕';
      if (id === 'sedanrope') return this.flags.fb_banner ? '纸幡已展 · 风路已通' : '迎风展纸幡 · 破开风障';
      if (id === 'bridgebell') return this.flags.fb_bell ? '已救六叔 · 跨溪灵丝已通' : '疾摇系桥铜铃 · 救下六叔';
      if (id === 'gong') {
        if (this.flags.fb_gong) return '重锣已响 · 幼女得救';
        if (this.flags.fb_gong_armed_acheng || this.flags.fb_gong_armed_azao) {
          return '一魂已蓄 · 切伴魂合击重锣';
        }
        return this.flags.fb_bell ? '双魂聚此 · 青朱合击重锣' : '东岸未响的求救锣';
      }
    }
    if (this.chapter === 8) {
      if (id === 'everlamp' && this.phase === 'explore') return '点破晓香 · 七站补路';
      if (this.phase === 'playing') {
        if (this.seg6 === 1 && id === 'palanquin') return '轻晃轿铃 · 起轿出宫门';
        if (this.seg6 === 2) {
          if (id === 'censer' && this.fog6 === 'templebell') return '催起火星 · 续香化铃雾';
          if (id === 'templebell' && this.fog6 === '') return '敲响铜铃 · 土地庙报到';
        }
        if (this.seg6 === 3) {
          if (id === 'lampstand' && !this.flags.street_ready) return '高举花灯 · 迎莲婶出门';
          if (id === 'drum' && this.fog6 === 'gong') return '轻敲潮鼓 · 应答化锣雾';
          if (id === 'gong' && this.fog6 === '' && this.flags.street_ready) return '堂堂鸣锣 · 溪尾街报到';
        }
        if (this.seg6 === 4) {
          if ((id === 'palanquin' || id === 'drum') && this.fog6 === 'lampstand') return '轻鸣应答 · 化开花灯雾';
          if (id === 'lampstand' && this.fog6 === '' && !this.flags.bridge_lit) return '高举花灯 · 照亮老石桥';
          if (id === 'palanquin' && this.flags.bridge_lit && !this.flags.rollcall) return '轻晃轿铃 · 过桥点齐名';
          if (id === 'drum' && this.flags.bridge_lit && this.flags.rollcall) return '重擂潮鼓 · 桥头报到';
        }
        if (this.seg6 === 5) {
          if (id === 'flag' && !this.flags.flag_open) return '展开标旗 · 领队入西巷';
          if (id === 'doorring' && this.flags.flag_open && !this.flags.knock1) return '轻叩门环 · 第一声问门';
          if (id === 'lampstand' && this.flags.knock1 && !this.flags.door_lit) return '移灯照门 · 映清旧门环';
          if (id === 'doorring' && this.flags.door_lit && !this.flags.knocked) return '再叩门环 · 清音入旧宅';
          if ((id === 'deepgong' || id === 'gong' || id === 'drum') && this.flags.knocked) {
            return this.trio6[id] ? '此器已鸣' : '三器合鸣 · 亲手报到';
          }
        }
        if (this.seg6 === 6) {
          if (id !== 'sign' && !this.flags.pages_done) return '驻足静听 · 祠堂补名页';
          if (id === 'sign' && this.flags.pages_done) return '凝露归魂 · 最后一附';
        }
      }
    }
    return this.nodes[id]?.action ?? '';
  }

  /**
   * Computes live proximity & magnetic spirit-light resonance between the possessed Ch1 oil-paper
   * umbrella, nearby stage characters, and the rain-soaked loudspeaker.
   */
  public getCh1UmbrellaMagnetism(): {
    possessed: boolean;
    nearLoudspeaker: boolean;
    nearestCharId: string;
    nearestCharDist: number;
    umbrellaDist: number;
    resonance: number;
    charging: boolean;
    chargeT: number;
  } {
    if (
      this.chapter !== 1 ||
      !this.nodes.umbrella ||
      !this.nodes.loudspeaker ||
      !['tutorial', 'explore', 'playing'].includes(this.phase)
    ) {
      return {
        possessed: false,
        nearLoudspeaker: false,
        nearestCharId: '',
        nearestCharDist: 9999,
        umbrellaDist: 9999,
        resonance: 0,
        charging: false,
        chargeT: 0,
      };
    }
    const lp = this.npos('loudspeaker');
    const up = this.npos('umbrella');
    const umbrellaDist = dist(up, lp);
    let nearestCharId = '';
    let nearestCharDist = 9999;
    for (const cid of ['adi', 'miaozhu', 'xiaoying', 'ayong'] as const) {
      const cp = this.npcPos[cid];
      if (!cp) continue;
      const d = dist(cp, lp);
      if (d < nearestCharDist) {
        nearestCharDist = d;
        nearestCharId = cid;
      }
    }
    const possessed = this.current === 'umbrella';
    const charNear = nearestCharDist <= 280;
    const umbrellaNear = umbrellaDist <= 420;
    const nearLoudspeaker = charNear || umbrellaNear;

    let resonance = 0;
    if (!this.flags.umbrella && !this.isCh1Aftermath() && this.ch1RewindT < 0) {
      if (possessed && nearLoudspeaker) {
        const charBoost = charNear ? clamp(1 - nearestCharDist / 280, 0, 1) * 0.14 : 0;
        const proxBase = 0.22 + charBoost;
        resonance = Math.max(resonance, proxBase);
      }
      if (this.ch1UmbrellaChargeT > 0) {
        resonance = Math.max(resonance, 0.26 + this.ch1UmbrellaChargeT * 0.74);
      }
    }
    if (this.ch1MagneticDischargeT >= 0) {
      resonance = Math.max(resonance, (1 - clamp(this.ch1MagneticDischargeT, 0, 1)) * 0.95);
    } else if (this.ch1UmbrellaGlideT >= 0) {
      resonance = Math.max(resonance, Math.sin(clamp(this.ch1UmbrellaGlideT, 0, 1) * Math.PI) * 0.55);
    }

    return {
      possessed,
      nearLoudspeaker,
      nearestCharId,
      nearestCharDist,
      umbrellaDist,
      resonance: clamp(resonance, 0, 1),
      charging: this.ch1UmbrellaCharging,
      chargeT: this.ch1UmbrellaChargeT,
    };
  }

  /** True when Ch1 umbrella is ready to enter the magnetic charge-up opening flow */
  public shouldUseCh1UmbrellaCharge(): boolean {
    return (
      this.chapter === 1 &&
      this.current === 'umbrella' &&
      !this.flags.umbrella &&
      this.phase === 'playing' &&
      !this.isCh1Aftermath() &&
      this.ch1RewindT < 0
    );
  }

  /** Starts holding/charging the Ch1 oil-paper umbrella to resonate with the loudspeaker */
  public beginCh1UmbrellaCharge(mode: 'hold' | 'auto' = 'hold'): boolean {
    if (!this.shouldUseCh1UmbrellaCharge()) return false;
    if (this.ch1UmbrellaCharging && this.ch1UmbrellaChargeMode === 'hold' && mode === 'hold') {
      return true;
    }
    this.cancelIntroPan();
    if (this.spirit) {
      this.setSpirit(false, { fastSnap: true, snapCamera: true });
    }
    const freshStart = !this.ch1UmbrellaCharging && this.ch1UmbrellaChargeT < 0.08;
    this.ch1UmbrellaCharging = true;
    this.ch1UmbrellaChargeMode = mode;
    if (mode === 'hold') {
      this.ch1UmbrellaHoldElapsed = 0.0;
    }
    if (freshStart) {
      this.ch1UmbrellaChargePulseStep = 0;
      this.audio.playUiTick(true, { speedRatio: 0.78, emphasis: 0.65 });
      impulsePropKinetic(this.propKinetics, 'umbrella', 0.45, 1);
      const mag = this.getCh1UmbrellaMagnetism();
      const nearHint =
        mag.nearestCharDist <= 280
          ? '人影近着大声公，伞骨聚风震颤，戏台口的大声公泛起细碎灵光共振……'
          : '油纸伞聚风蓄势，与戏台口的大声公泛起细碎灵光共振……';
      this.say('阿澄', nearHint);
    }
    this.notify();
    return true;
  }

  /** Releases hold-to-charge on Ch1 umbrella; quick taps (< 0.22s) smoothly auto-complete opening, while longer partial holds decay */
  public releaseCh1UmbrellaCharge(): void {
    if (!this.ch1UmbrellaCharging || this.ch1UmbrellaChargeMode !== 'hold') return;
    if (!this.flags.umbrella && this.ch1UmbrellaChargeT < 1.0 && this.ch1UmbrellaHoldElapsed < 0.22) {
      // Quick tap / single click compatibility: smoothly promote into 'auto' completion so tapping E/mouse never feels broken!
      this.ch1UmbrellaChargeMode = 'auto';
      this.notify();
      return;
    }
    this.ch1UmbrellaCharging = false;
    this.ch1UmbrellaChargeMode = 'none';
    this.ch1UmbrellaHoldElapsed = 0.0;
    if (!this.flags.umbrella && this.ch1UmbrellaChargeT < 1.0) {
      impulsePropKinetic(this.propKinetics, 'umbrella', -0.35, -1);
      this.say(
        '阿澄',
        '灵光共振还未聚满便松了手——轻点一下或按住 E 聚满风势，油纸伞便能迎风滑过去替大声公挡雨！',
      );
      this.notify();
    }
  }

  /** Executes the Ch1 umbrella snap-open, magnetic discharge wave, and courtyard wind-glide */
  private completeCh1UmbrellaOpen(): void {
    this.ch1UmbrellaCharging = false;
    this.ch1UmbrellaChargeMode = 'none';
    this.ch1UmbrellaHoldElapsed = 0.0;
    this.ch1UmbrellaChargeT = 0.0;
    this.ch1UmbrellaChargePulseStep = 0;
    this.ch1MagneticDischargeT = this.reducedMotion ? -1.0 : 0.0;
    this.ch1LoudspeakerInterference = 1.0;

    this.playNodeFx('umbrella');
    const fromPos = this.npos('umbrella');
    this.flags.umbrella = true;
    this.nodes.umbrella.pos = vec2(906, 524);
    this.syncCh1DynamicGraph();
    const toPos = this.npos('umbrella');
    this.ch1UmbrellaFrom = fromPos;
    this.ch1UmbrellaTo = toPos;
    this.ch1UmbrellaRipplesDone = 0;
    if (this.reducedMotion) {
      this.ch1UmbrellaVis = { x: toPos.x, y: toPos.y };
      this.ch1UmbrellaGlideT = -1.0;
    } else {
      this.ch1UmbrellaVis = { x: fromPos.x, y: fromPos.y };
      this.ch1UmbrellaGlideT = 0.0;
      if (this.nodes.loudspeaker && this.nodes.beam) {
        this.causalPulses.push({
          from: { ...this.npos('loudspeaker') },
          to: { ...this.npos('beam') },
          t: 0,
          kind: 'causal',
        });
      }
    }
    impulsePropKinetic(this.propKinetics, 'umbrella', 1.15, 1);
    impulsePropKinetic(this.propKinetics, 'loudspeaker', 0.72, 1);
    injectRainSurfaceRippleBurst(
      this.rainFx,
      fromPos.x + 18,
      clamp(fromPos.y + 38, 500, 566),
      this.fxQuality === 'low' ? 2 : 5,
      0.65,
      'ground',
    );
    this.flashId = 'umbrella';
    this.flashT = 0.0;
    this.objAnimId = 'umbrella';
    this.objAnimT = 0.0;
    this.say(
      '阿澄',
      '灵光共振满格！油纸伞迎风撑开，贴着湿埕滑向戏台口，斜斜罩在大声公上方替它挡住夜雨！现在可跳往大声公播音，播完更能直通上方灯架横木。',
    );
    this.appendTip('act', '对，就是这么用物件的本事：先在灵域选好物件，Tab 回现实，按 E 动手。');
    this.saveGame();
    this.notify();
  }

  /** Plays the one-shot '摇签' -> '签条弹出' animation cycle (sets isShaking=true, canInteract=false until fully ejected) */
  public triggerCh1SticksShake(trigger: 'hover' | 'touch' | 'act'): boolean {
    if (
      this.chapter !== 1 ||
      this.phase !== 'playing' ||
      this.ch1RewindT >= 0 ||
      this.spirit ||
      this.flags.safe ||
      this.flags.pickup ||
      this.isShaking ||
      this.canInteract ||
      this.ch1SticksShake.active ||
      this.fallingStick.active ||
      this.ch1StickPickupLock !== 'none'
    ) {
      return false;
    }

    this.isShaking = true;
    this.canInteract = false;
    this.ch1SticksHoverDwell = 0.0;
    this.ch1SticksHoverParked = true;
    this.ch1SticksShake = {
      active: true,
      t: 0,
      duration: this.reducedMotion ? 0.24 : 1.18,
      ejected: false,
      midSoundPlayed: false,
      completed: false,
      trigger,
    };
    this.ch1StickPickupLock = 'shaking';
    this.playNodeFx('sticks', 'sticks');
    impulsePropKinetic(this.propKinetics, 'sticks', 1.05, 1);

    const adiPos = this.npcPos.adi;
    if (adiPos) {
      const adiAnim = this.getNpcAnim('adi', adiPos.x, adiPos.y);
      requestCharFacing(adiAnim, -1, { urgent: true, reducedMotion: this.reducedMotion });
    }
    this.say('阿澄', '签筒摇晃作响，正在晃签……');
    this.notify();
    return true;
  }

  /** Executes the Ch1 fortune-stick pickup interaction — strictly gated on !isShaking && canInteract */
  public triggerCh1StickPickup(): boolean {
    if (this.isShaking || !this.canInteract || !this.canTriggerCh1StickPickup()) return false;

    this.canInteract = false;
    this.ch1AdiReturningToRack = false;
    this.ch1StickAutoPickupT = -1.0;
    this.ch1StickPickupLock = 'approaching';
    this.ch1StickRevealPending = true;
    this.ch1StickRevealFirstUpdate = this.phase === 'playing' && !this.flags.update1;
    this.flags.pickup = true;
    this.pickupLeft = this.phase === 'playing' ? 18.0 : 0.0;
    this.ch1StickHovered = false;
    this.audio.playUiTick(true, { speedRatio: 1.06, emphasis: 0.72 });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(520, 468, 0.018, 0.9);
    }
    this.pushStageBark('adi', '咦？签掉埕边了！', 'startled', 2.2);
    this.say('阿弟', '咦？怎有支竹签掉在埕边了，我过去捡起来瞧瞧。');
    this.notify();
    return true;
  }

  /** Returns true while Adi is actively locked inside the Ch1 'crouch-pickup' ('俯身捡拾') animation node */
  public isAdiPickupLocked(): boolean {
    if (this.chapter !== 1 || !['tutorial', 'explore', 'playing'].includes(this.phase)) return false;
    if (this.ch1StickPickupLock === 'crouching') return true;
    const anim = this.npcAnim.adi;
    return Boolean(anim && anim.locomotionState === 'crouch-pickup' && anim.pickup.active);
  }

  private resetCh1StickPickupState(): void {
    this.isShaking = false;
    this.canInteract = false;
    this.ch1PickupReturnWarned = false;
    this.ch1StickAutoPickupT = -1.0;
    this.ch1StickPickupLock = 'none';
    this.ch1StickRevealPending = false;
    this.ch1StickRevealFirstUpdate = false;
    this.ch1SticksShake = {
      active: false,
      t: 0,
      duration: 1.18,
      ejected: false,
      midSoundPlayed: false,
      completed: false,
      trigger: 'none',
    };
    this.ch1StickHovered = false;
    this.ch1SticksHoverDwell = 0.0;
    this.ch1SticksHoverParked = false;
    this.ch1SticksHoverOnTube = false;
    const adiAnim = this.npcAnim.adi;
    if (adiAnim) {
      resetCharCrouchPickupState(adiAnim.pickup);
      if (adiAnim.locomotionState === 'crouch-pickup') {
        adiAnim.locomotionState = 'idle';
        adiAnim.locomotionT = 0;
      }
    }
  }

  /** Automatically fires after Adi completes the 'crouch-pickup' ('俯身捡拾') node to reveal the acquired fortune slip */
  private completeCh1StickPickupReveal(): void {
    if (!this.ch1StickRevealPending) return;
    this.ch1StickRevealPending = false;
    if (this.chapter !== 1 || !['tutorial', 'explore', 'playing'].includes(this.phase) || this.flags.safe) return;

    const adiPos = this.npcPos.adi ?? this.adiCenter();

    // In explore/tutorial preview before '一炷香前', Adi still completes the full crouch-pickup & inspects the slip, then returns
    if (this.phase !== 'playing') {
      if (this.phase === 'tutorial') this.phase = 'explore';
      this.flags.pickup = false;
      this.pushStageBark('adi', '「逢冲则避」……签背竟是湿的！', 'startled', 2.4);
      this.say('阿弟', '签文写着「逢冲则避」，背面还湿漉漉的……现在还在自由探看阶段，点上方「点香·一炷香前」或按 F 正式点香计时，方能借这一步改命。');
      this.notify();
      return;
    }

    const firstUpdate = this.ch1StickRevealFirstUpdate || !this.flags.update1;
    this.ch1StickRevealFirstUpdate = false;
    this.flags.update1 = true;
    // Grant a full 18s palanquin-call window AFTER Adi finishes picking up and reading the fortune slip
    this.pickupLeft = 18.0;
    this.ch1PickupReturnWarned = false;

    if (firstUpdate) {
      this.fateTimelineStampT.ch1_u1 = 0.0;
      this.triggerWitnessCutIn('adi', '阿弟', '「逢冲则避」……这签背面怎么湿漉漉的？', 'startled', adiPos.x, 'vo_ch1_adi_wet');
      this.pushStageBark('adi', '「逢冲则避」……签背竟是湿的！', 'startled', 2.4);
      this.triggerStageBeat(adiPos.x, adiPos.y - 38, 'truth', {
        letterbox: true,
        liangxiang: true,
        flash: 'warm',
        duration: 1.35,
      });
    } else {
      this.pushStageBark('adi', '签捡好了，这就回去！', 'callout', 1.9);
    }
    this.say(
      firstUpdate ? '命运更新①' : '阿弟',
      '签文：逢冲则避——竹签背面沾着一层莫名潮湿的水汽。阿弟离架两步捡签，但很快会回来。趁现在叫他扶轿！',
    );
    this.saveGame();
    this.notify();
  }

  public say(who: string, line: string): void {
    this.speaker = who;
    this.dialogue = line;
    const isTwist =
      who.includes('命运更新') ||
      who.includes('真相') ||
      line.includes('原来') ||
      line.includes('竟然') ||
      line.includes('不是六叔公') ||
      line.includes('还没断气') ||
      line.includes('割');
    const isUrgent =
      !isTwist &&
      (line.includes('！') ||
        line.includes('!') ||
        line.includes('快') ||
        line.includes('剪刀') ||
        line.includes('着火') ||
        line.includes('危'));
    this.dialogueEmotion = isTwist ? 'twist' : isUrgent ? 'urgent' : 'calm';
    this.dialoguePulseT =
      !this.reducedMotion && (isTwist || isUrgent) ? 0.0 : -1.0;
    if (isTwist && !this.paused) {
      this.audio.playEditorialCutIn('twist');
    }
    const instant =
      this.textSpeed === 'instant' || this.textAppearSpeed <= 0 || this.reducedMotion;
    this.dialogueShown = instant ? line.length : 0;
    this.dialogueTickCd = 0;
    this.dialoguePauseLeft = 0;
    this.dialogueSoundBudget = 0.85;
    this.history.push(`${who}：${line}`);
    if (this.history.length > 120) this.history.shift();

    // Immediately override speaker's character micro-action layer with a dramatic dialogue pose frame
    const speakerCid = resolveSpeakerCid(who);
    if (speakerCid && this.npcPos[speakerCid]) {
      const emphatic = line.includes('！') || line.includes('!') || line.includes('啊') || line.includes('快');
      const questioning = line.includes('？') || line.includes('?');
      const kind: CharDramaticOverrideKind = emphatic ? 'dialogue-shout' : 'dialogue-declamation';
      const duration = clamp(1.05 + line.length * 0.038, 1.15, 2.25);
      const intensity = emphatic ? 1.18 : questioning ? 1.06 : 0.94;
      this.lastDialogueOverrideKey = `${this.chapter}|${speakerCid}|${line.slice(0, 22)}`;
      this.triggerCharDramaticPose(speakerCid, kind, { intensity, duration });
    }

    this.notify();
  }

  public isDialogueTyping(): boolean {
    return this.dialogueShown < this.dialogue.length;
  }

  public completeDialogue(): void {
    this.dialogueShown = this.dialogue.length;
    this.dialoguePauseLeft = 0;
  }

  public appendTip(key: string, line: string): void {
    if (this.seenTips[key]) return;
    this.seenTips[key] = true;
    this.history.push(`提示：${line}`);
    this.notify();
  }

  public answerKindFor(id: string): string {
    if (id === 'gong') return 'gong';
    if (id === 'drum') return 'drum';
    return 'bell';
  }

  /** Plays a one-shot SFX spatially positioned at a world node with subtle organic pitch jitter. */
  public playNodeFx(
    kind: string,
    nodeId: string = this.current,
    db: number = FX_DB,
    pitchJitter = 0.025,
    basePitch = 1.0,
  ): void {
    const pos = this.nodes[nodeId] ? this.npos(nodeId) : vec2(this.camX + 640, 360);
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playSpatialFx(kind, db, sp.pan, sp.atten, pitchJitter, basePitch);
    if (kind !== 'jump' && kind !== 'land') {
      const heavy =
        kind === 'crackers' ||
        kind === 'drum' ||
        kind === 'deepgong' ||
        kind === 'templebell' ||
        kind === 'boom' ||
        kind === 'sugong' ||
        kind === 'report_full' ||
        kind === 'fate';
      this.triggerHaptic(heavy ? [24, 20, 14] : 11);
    }
  }

  /** Plays a gong strike spatially positioned at a world node. */
  public playNodeGong(nodeId: string = this.current, db: number = FX_DB, pitch = 1.0): void {
    const pos = this.nodes[nodeId] ? this.npos(nodeId) : vec2(this.camX + 640, 360);
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playGong(db, pitch, sp.pan, sp.atten);
    this.triggerHaptic([20, 18, 12]);
  }

  /** Plays a gentle Spirit/Living answer chime spatially positioned at a world node. */
  public playNodeAnswer(kind: string, nodeId: string = this.current): void {
    const pos = this.nodes[nodeId] ? this.npos(nodeId) : vec2(this.camX + 640, 360);
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playAnswer(kind, sp.pan, sp.atten);
    this.triggerHaptic(14);
  }

  public playSound(kind: string, nodeId: string = this.current): void {
    const pos = this.nodes[nodeId] ? this.npos(nodeId) : vec2(this.camX + 640, 360);
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playSpatialFx(kind, FX_DB, sp.pan, sp.atten, 0.025);
    if (kind === 'crackers') {
      this.startShake();
      this.audio.playBoom(sp.pan, sp.atten);
      if (this.chapter === 1) {
        this.ch1ConfettiPos = { x: this.crackersVis.x, y: this.crackersVis.y };
        this.ch1ConfettiBurstT = 0.0;
      }
    }
  }

  public startShake(): void {
    this.shakeT = 0.0;
    this.triggerHaptic([26, 22, 18]);
  }

  public playBellLow(nodeId = 'palanquin'): void {
    this.playNodeAnswer('bell', this.nodes[nodeId] ? nodeId : this.current);
  }

  public startAmbience(): void {
    let r = 'amb_realm';
    let s = 'amb_spirit';
    const stage = this.visualStage();
    if (stage === 2) {
      r = 'amb2_realm';
      s = 'amb2_spirit';
    } else if (stage === 3) {
      this.amb3StoreOn = false;
      r = 'amb3_realm';
      s = 'amb3_spirit';
    } else if (stage === 4) {
      r = 'amb4_realm';
      s = 'amb4_spirit';
    } else if (stage === 5) {
      r = 'amb5_realm';
      s = 'amb5_spirit';
    }
    this.audio.startAmbience(r, s, this.spirit);
  }

  public ch3StoreCheck(): void {
    const inStore = ['oldcenser', 'chest', 'sedanrem', 'bamboo', 'crackers'].includes(this.current);
    if (inStore === this.amb3StoreOn) return;
    this.amb3StoreOn = inStore;
    if (inStore) this.audio.setAmbiencePair('amb3_store', 'amb3_store');
    else this.audio.setAmbiencePair('amb3_realm', 'amb3_spirit');
  }

  // ================= Settings & Pause =================
  public saveSettings(): void {
    writeLS(
      SETTINGS_KEY,
      JSON.stringify({
        mus: this.audio.volMus,
        amb: this.audio.volAmb,
        fx: this.audio.volFx,
        mute: this.audio.volMute,
        dialogueVoice: this.audio.dialogueVoiceEnabled,
        textSpeed: this.textSpeed,
        textAppearSpeed: this.textAppearSpeed,
        autoPlayStory: this.autoPlayStory,
        autoPlayPace: this.autoPlayPace,
        fontScale: this.fontScale,
        fxQuality: this.fxQuality,
        reducedMotion: this.reducedMotion,
        reducedMotionUserSet: this.hasStoredReducedMotion,
        hapticsEnabled: this.hapticsEnabled,
        highContrastSpirit: this.highContrastSpirit,
      }),
    );
  }

  public loadSettings(): void {
    const parsed = parseJSON<{
      mus?: number;
      amb?: number;
      fx?: number;
      mute?: boolean;
      dialogueVoice?: boolean;
      textSpeed?: string;
      textAppearSpeed?: number;
      autoPlayStory?: boolean;
      autoPlayPace?: string;
      fontScale?: string;
      fxQuality?: string;
      reducedMotion?: boolean;
      reducedMotionUserSet?: boolean;
      hapticsEnabled?: boolean;
      highContrastSpirit?: boolean;
    }>(readLS(SETTINGS_KEY));
    if (parsed && typeof parsed === 'object') {
      this.audio.volMus = clamp(Number(parsed.mus ?? this.audio.volMus), 0, 1);
      this.audio.volAmb = clamp(Number(parsed.amb ?? this.audio.volAmb), 0, 1);
      this.audio.volFx = clamp(Number(parsed.fx ?? this.audio.volFx), 0, 1);
      this.audio.volMute = Boolean(parsed.mute ?? false);
      if (typeof parsed.dialogueVoice === 'boolean') {
        this.audio.dialogueVoiceEnabled = parsed.dialogueVoice;
      }
      if (
        parsed.textSpeed === 'immersive' ||
        parsed.textSpeed === 'slow' ||
        parsed.textSpeed === 'normal' ||
        parsed.textSpeed === 'instant'
      ) {
        this.textSpeed = parsed.textSpeed;
        this.textAppearSpeed = TEXT_SPEED_CPS[parsed.textSpeed];
      }
      if (typeof parsed.textAppearSpeed === 'number' && Number.isFinite(parsed.textAppearSpeed)) {
        if (parsed.textAppearSpeed <= 0) {
          this.textAppearSpeed = 0;
          this.textSpeed = 'instant';
        } else {
          this.textAppearSpeed = clamp(Math.round(parsed.textAppearSpeed), 8, 72);
        }
      }
      if (typeof parsed.autoPlayStory === 'boolean') {
        this.autoPlayStory = parsed.autoPlayStory;
      }
      if (
        parsed.autoPlayPace === 'fast' ||
        parsed.autoPlayPace === 'normal' ||
        parsed.autoPlayPace === 'relaxed'
      ) {
        this.autoPlayPace = parsed.autoPlayPace;
      }
      if (parsed.fontScale === 'normal' || parsed.fontScale === 'large') {
        this.fontScale = parsed.fontScale;
      }
      if (parsed.fxQuality === 'low' || parsed.fxQuality === 'medium' || parsed.fxQuality === 'high') {
        this.fxQuality = parsed.fxQuality;
      }
      if (parsed.reducedMotionUserSet === true && typeof parsed.reducedMotion === 'boolean') {
        this.reducedMotion = parsed.reducedMotion;
        this.hasStoredReducedMotion = true;
      } else {
        this.reducedMotion = false;
        this.hasStoredReducedMotion = false;
      }
      if (typeof parsed.hapticsEnabled === 'boolean') {
        this.hapticsEnabled = parsed.hapticsEnabled;
      }
      if (typeof parsed.highContrastSpirit === 'boolean') {
        this.highContrastSpirit = parsed.highContrastSpirit;
      }
    }
  }

  public setAutoPlayStory(v: boolean): void {
    this.autoPlayStory = v;
    if (v) {
      if (this.phase === 'opening') this.cardT = 0.0;
      if (this.phase === 'interlude') this.interludeT = 0.0;
    }
    this.saveSettings();
    this.notify();
  }

  public setAutoPlayPace(v: AutoPlayPace): void {
    this.autoPlayPace = v;
    this.saveSettings();
    this.notify();
  }

  public setDialogueVoiceEnabled(v: boolean): void {
    this.audio.dialogueVoiceEnabled = v;
    this.saveSettings();
    this.notify();
  }

  public setReducedMotion(v: boolean): void {
    this.reducedMotion = v;
    this.hasStoredReducedMotion = true;
    this.saveSettings();
    this.notify();
  }

  public setHapticsEnabled(v: boolean): void {
    this.hapticsEnabled = v;
    this.saveSettings();
    if (v) this.triggerHaptic(12);
    this.notify();
  }

  public setHighContrastSpirit(v: boolean): void {
    this.highContrastSpirit = v;
    this.saveSettings();
    this.notify();
  }

  public setTextSpeed(v: TextSpeed): void {
    this.textSpeed = v;
    this.textAppearSpeed = TEXT_SPEED_CPS[v];
    if (v === 'instant') this.completeDialogue();
    this.saveSettings();
    this.notify();
  }

  public setTextAppearSpeed(cps: number): void {
    if (!Number.isFinite(cps) || cps <= 0) {
      this.textAppearSpeed = 0;
      this.textSpeed = 'instant';
      this.completeDialogue();
    } else {
      const clamped = clamp(Math.round(cps), 8, 72);
      this.textAppearSpeed = clamped;
      if (clamped <= 17) this.textSpeed = 'immersive';
      else if (clamped <= 32) this.textSpeed = 'slow';
      else this.textSpeed = 'normal';
    }
    this.saveSettings();
    this.notify();
  }

  public setFontScale(v: FontScale): void {
    this.fontScale = v;
    this.saveSettings();
    this.notify();
  }

  public setFxQuality(v: FxQuality): void {
    this.fxQuality = v;
    this.saveSettings();
    this.notify();
  }

  public reloadAllFromStorage(): void {
    this.hasSave = false;
    this.saveData = {};
    this.hasSave2 = false;
    this.saveData2 = {};
    this.hasSave3 = false;
    this.saveData3 = {};
    this.hasSave4 = false;
    this.saveData4 = {};
    this.hasSave5 = false;
    this.saveData5 = {};
    this.hasSave6 = false;
    this.saveData6 = {};
    this.hasSave7 = false;
    this.saveData7 = {};
    this.hasSave8 = false;
    this.saveData8 = {};
    this.allClear = false;
    this.clearVariant = '';
    this.loadSaveMeta();
    this.loadSettings();
    this.audio.applyVolumes();
    this.notify();
  }

  public setPaused(v: boolean): void {
    if (v === this.paused) return;
    if (v && !['tutorial', 'explore', 'playing', 'failure'].includes(this.phase)) return;
    this.paused = v;
    this.dragSlider = '';
    this.audio.setPaused(v || this.uiPaused);
    this.notify();
  }

  public setUiPaused(v: boolean): void {
    if (v === this.uiPaused) return;
    this.uiPaused = v;
    this.audio.setPaused(this.paused || this.uiPaused);
    this.notify();
  }

  /** Applies a chapter's preset Chaoshan wind direction & micro-climate to the Global Breeze Field. */
  public setBreezePreset(chapter: number, immediate = false): void {
    const stage = getVisualStageForChapter(chapter);
    const preset = CHAPTER_BREEZE_PRESETS[stage] ?? CHAPTER_BREEZE_PRESETS[1];
    this.breeze.seed = (chapter * 17.31 + 3.7) % 97;
    setBreezeFieldConfig(this.breeze, preset, immediate);
    if (immediate) {
      this.breeze.gustEnergy = 0;
      this.breeze.gustDirX = preset.dirX >= 0 ? 1 : -1;
    }
  }

  /** Dynamically updates the Global Breeze Field direction/strength parameters with smooth interpolation. */
  public setBreezeDirection(
    dirX: number,
    baseStrength?: number,
    gustiness?: number,
    immediate = false,
  ): void {
    const patch: Partial<BreezeFieldConfig> = { dirX };
    if (baseStrength !== undefined) patch.baseStrength = baseStrength;
    if (gustiness !== undefined) patch.gustiness = gustiness;
    setBreezeFieldConfig(this.breeze, patch, immediate);
  }

  /** Injects a transient, organically decaying wind gust pulse across the courtyard stage. */
  public triggerBreezeGust(strength = 0.6, dirX?: number, decayRate = 1.45): void {
    if (this.reducedMotion) return;
    triggerBreezeFieldGust(this.breeze, strength, dirX, decayRate);
  }

  /** Samples the Global Breeze Field vector & non-periodic turbulence at any world position. */
  public sampleBreeze(worldX: number, worldY = 360, localSeed = 0): BreezeSample {
    return sampleBreezeField(this.breeze, worldX, worldY, localSeed, this.reducedMotion);
  }

  public triggerChapterTransition(ch: number, preserveRunStats = false): void {
    const idx = clamp(ch - 1, 0, CHAPTER_TITLES.length - 1);
    this.setBreezePreset(ch, true);
    resetStageCompoundFx(this.compoundFx);
    resetRainSurfaceFx(this.rainFx);
    resetWakeTurbulenceField(this.wakeField);
    this.wakeEmitCd = {};
    this.possessionCharge = 0;
    this.possessionInkRings.length = 0;
    this.spiritAfterimages.length = 0;
    this.possessEmbers.length = 0;
    this.incenseAshMotes.length = 0;
    this.incenseAshSpawnCd = 0.0;
    this.festivalParticles.length = 0;
    this.festivalSkyFlashes.length = 0;
    this.festivalFireworkCd = 0.0;
    this.festivalFireworkAudioCd = 0.0;
    this.festivalEmberCd = 0.0;
    this.lastFestivalSceneKey = '';
    this.dialogueTermHits.length = 0;
    this.hoveredDialogueTerm = '';
    this.pendingReactionWaves.length = 0;
    this.pendingPropChains.length = 0;
    resetDominoContraptionState(this.dominoState, false);
    this.npcPaths = {};
    this.npcPathDest = {};
    this.realmFastSnap = false;
    this.camSnapBoostT = 0.0;
    this.realmReturnActive = false;
    this.realmReturnElapsed = 0.0;
    this.witnessCutIn = null;
    this.fateTimelineStampT = {};
    this.seenTimelineMarks = {};
    this.failureDramaT = -1.0;
    this.failureCallout = '';
    this.soulDragRecoilT = -1.0;
    this.hoveredHeartCid = '';
    this.activeHeartWhisper = null;
    this.fateRewriteCeremony = null;
    this.hoveredTimelineNodeId = '';
    this.pendingTimelineRewindId = '';
    this.pendingTimelineRewindLabel = '';
    this.pendingTimelineRewindLeft = 0.0;
    this.ch7SwapAnim = null;
    this.lastActFromSpirit = false;
    this.ch2IntroPanT = -1.0;
    this.endingBeat = 0;
    this.endingDuration = 3.6;
    this.ch1EndingBeat = 0;
    this.ch2EndingBeat = 0;
    resetStageDirectorState(this.stageDirector);
    this.npcAlertSourceX = {};
    this.crackersVy = 0.0;
    this.crackersFallActive = false;
    this.crackersBounces = 0;
    this.crackersLandDustT = -1.0;
    this.fallingStick.active = false;
    this.resetCh1StickPickupState();
    this.candleScorchT = -1.0;
    this.sedanRemLifted = 0.0;
    this.ch6MarchCycle = 0.0;
    this.ch6MarchSpeed = 0.0;
    this.incenseUrgency = 0.0;
    this.ch1ConfettiBurstT = -1.0;
    this.ch5LampBloomT = -1.0;
    this.ch6RustDustT = -1.0;
    this.transitionTitle = CHAPTER_TITLES[idx] ?? `第 ${ch} 章`;
    this.transitionSub = CHAPTER_SUBTITLES[idx] ?? '';
    this.transitionT = preserveRunStats || this.reducedMotion ? -1.0 : 0.0;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camVelX = 0.0;
    this.camLookAheadX = 0.0;
    this.hintTier = 0;
    this.guideNodeId = '';
    this.lastObjKey = '';
    this.misfireStreak = 0;
    this.misfireStepKey = '';
    this.misfireCueFiredForStep = '';
    this.lastEnvAudioCueNode = '';
    this.pendingEnvCueDelay = -1.0;
    this.pendingEnvCueTarget = '';
    if (!preserveRunStats) {
      this.runRetries = 0;
      this.runHints = 0;
      this.runActs = 0;
      this.runElapsedSec = 0.0;
    }
    this.runIncenseMax = [240.0, 300.0, 330.0, 360.0, 120.0, 180.0, 150.0, 360.0][idx] ?? 240.0;
  }

  public dismissTransition(): void {
    if (this.transitionT >= 0.0) {
      this.transitionT = -1.0;
    }
  }

  public pauseRestart(): void {
    this.setPaused(false);
    if (this.chapter === 8) {
      this.clearSave8();
      this.startChapter8();
    } else if (this.chapter === 7) {
      this.clearSave7();
      this.startChapter7();
    } else if (this.chapter === 6) {
      this.clearSave6();
      this.startChapter6();
    } else if (this.chapter === 5) {
      this.clearSave5();
      this.startChapter5();
    } else if (this.chapter === 4) {
      this.clearSave4();
      this.startChapter4();
    } else if (this.chapter === 3) {
      this.clearSave3();
      this.startChapter3();
    } else if (this.chapter === 2) {
      this.clearSave2();
      this.startChapter2();
    } else {
      this.clearSave();
      this.startOpening();
    }
  }

  public pauseToTitle(): void {
    this.setPaused(false);
    this.clearTimers();
    this.audio.stopAmbience();
    this.phase = 'title';
    this.notify();
  }

  public toggleFullscreen(): void {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  public pauseBtnRect(): Rect {
    return { x: 1214, y: 14, w: 44, h: 44 };
  }

  public fsBtnRect(): Rect {
    return { x: 1166, y: 14, w: 44, h: 44 };
  }

  public pausePanel(): Rect {
    return { x: 365, y: 125, w: 550, h: 480 };
  }

  public pauseBtnRow(y: number): Rect {
    return { x: 440, y, w: 400, h: 50 };
  }

  public sliderTrack(kind: 'amb' | 'fx'): Rect {
    return { x: 532, y: kind === 'amb' ? 436 : 486, w: 308, h: 12 };
  }

  public setVolFromX(kind: 'amb' | 'fx', mx: number): void {
    const tr = this.sliderTrack(kind);
    const v = clamp((mx - tr.x) / tr.w, 0, 1);
    if (kind === 'amb') this.audio.volAmb = v;
    else this.audio.volFx = v;
    this.audio.applyVolumes();
    this.saveSettings();
  }

  public handlePauseClick(p: Vec2): void {
    if (rectHasPoint(this.pauseBtnRow(215), p)) {
      this.setPaused(false);
    } else if (rectHasPoint(this.pauseBtnRow(280), p)) {
      this.pauseRestart();
    } else if (rectHasPoint(this.pauseBtnRow(345), p)) {
      this.pauseToTitle();
    } else if (rectHasPoint({ x: 440, y: 524, w: 200, h: 34 }, p)) {
      this.audio.volMute = !this.audio.volMute;
      this.audio.applyVolumes();
      this.saveSettings();
    } else if (rectHasPoint(growRect(this.sliderTrack('amb'), 8), p)) {
      this.dragSlider = 'amb';
      this.setVolFromX('amb', p.x);
    } else if (rectHasPoint(growRect(this.sliderTrack('fx'), 8), p)) {
      this.dragSlider = 'fx';
      this.setVolFromX('fx', p.x);
    }
  }

  public touchUi(): boolean {
    if (this.useExternalTouchBar) return false;
    if (this.forceTouch) return true;
    if (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      if (this.viewportW < 1024) return true;
    }
    return this.viewportW < 900;
  }

  public touchButtons(): Vec2[] {
    return [vec2(1214, 512), vec2(1122, 512), vec2(1030, 512), vec2(938, 512)];
  }

  public currentStoryBeatDuration(): number {
    const base = AUTO_PLAY_OPENING_SEC[this.autoPlayPace];
    return this.storyBeat === 0 ? Math.max(2.2, base * 0.46) : Math.max(2.8, base * 0.64);
  }

  private playOpeningPanelCue(idx: number): void {
    this.audio.tryPlayOptionalVoiceCue(`vo_open_${idx + 1}`, 0, -1.8, false);
    if (idx === 0) {
      this.audio.playGong(-22, 0.92);
    } else if (idx === 1) {
      this.audio.playPageTurn(1);
    } else if (idx === 2) {
      this.audio.playPageTurn(1);
    } else if (idx === 3) {
      this.audio.playRealmShift(true);
    } else if (idx === 4) {
      this.audio.playPageTurn(1);
    }
  }

  private playOpeningBeatCue(idx: number): void {
    if (idx === 0) {
      this.audio.playObjectFoley('sedan');
    } else if (idx === 1) {
      this.audio.playObjectFoley('rope');
      this.audio.playBoom(0, 0.55);
    } else if (idx === 2) {
      this.audio.playObjectFoley('sedan');
    } else if (idx === 3) {
      this.audio.playClueChime();
    } else if (idx === 4) {
      this.audio.playIncenseRekindle();
    }
  }

  private playInterludePanelCue(id: InterludeId, panelIdx: number): void {
    const interludeVoiceMap: Record<string, string> = {
      '1:0': 'vo_interlude_1',
      '1:2': 'vo_interlude_1_liushu',
      '2:0': 'vo_interlude_2',
      '2:1': 'vo_interlude_2_keeper',
      '2:3': 'vo_interlude_2_azao',
      '3:0': 'vo_interlude_3',
      '3:2': 'vo_interlude_3_azao',
    };
    const voiceKey = interludeVoiceMap[`${id}:${panelIdx}`];
    if (voiceKey) {
      this.audio.tryPlayOptionalVoiceCue(voiceKey, 0, -1.8, false);
    } else {
      this.audio.stopVoiceCue();
    }
    if (id === 1) {
      if (panelIdx === 0) {
        this.audio.playObjectFoley('rope');
      } else if (panelIdx === 1) {
        this.audio.playPageTurn(1);
      } else if (panelIdx === 2) {
        this.audio.playRealmShift(true);
      } else if (panelIdx === 3) {
        this.audio.playPageTurn(1);
        this.playBellLow('minisedan');
      }
      return;
    }
    if (id === 2) {
      if (panelIdx === 0) {
        this.audio.playObjectFoley('sedan');
        this.playBellLow('minisedan');
      } else if (panelIdx === 1) {
        this.audio.playPageTurn(1);
        this.audio.playObjectFoley('incense');
      } else if (panelIdx === 2) {
        this.audio.playRealmShift(true);
      } else if (panelIdx === 3) {
        this.audio.playPageTurn(1);
        this.audio.playObjectFoley('lantern');
      }
      return;
    }
    if (id === 3) {
      if (panelIdx === 0) {
        this.audio.playObjectFoley('incense');
      } else if (panelIdx === 1) {
        this.audio.playPageTurn(1);
        this.audio.playObjectFoley('rope');
      } else if (panelIdx === 2) {
        this.audio.playPageTurn(1);
        this.audio.playObjectFoley('everlamp');
      } else if (panelIdx === 3) {
        this.audio.playRealmShift(true);
        this.audio.playIncenseRekindle();
      }
      return;
    }
    this.audio.playPageTurn(1);
  }

  private playInterludeBeatCue(id: InterludeId, panelIdx: number): void {
    const def = INTERLUDES[id];
    const isLast = def ? panelIdx >= def.panels.length - 1 : false;
    if (id === 1) {
      if (panelIdx === 0) {
        this.audio.playObjectFoley('rope');
        this.audio.playClueChime();
        return;
      }
      if (panelIdx === 1) {
        this.audio.playBoom(0.12, 0.42);
        this.audio.playClueChime();
        return;
      }
      if (panelIdx === 2) {
        this.audio.playIncenseRekindle();
        return;
      }
      if (panelIdx === 3) {
        this.playBellLow('minisedan');
        this.audio.playGong(-20, 0.96);
        return;
      }
    }
    if (id === 2) {
      if (panelIdx === 0) {
        this.audio.playObjectFoley('sedan');
        this.audio.playClueChime();
        return;
      }
      if (panelIdx === 1) {
        this.audio.playIncenseRekindle();
        return;
      }
      if (panelIdx === 2) {
        this.audio.playRealmShift(true);
        this.audio.playIncenseRekindle();
        return;
      }
      if (panelIdx === 3) {
        this.audio.playObjectFoley('bridgebell');
        this.audio.playGong(-18, 0.96);
        return;
      }
    }
    if (id === 3) {
      if (panelIdx === 0) {
        this.audio.playIncenseRekindle();
        this.audio.playClueChime();
        return;
      }
      if (panelIdx === 1) {
        this.audio.playObjectFoley('rope');
        this.audio.playBoom(0.15, 0.48);
        return;
      }
      if (panelIdx === 2) {
        this.audio.playObjectFoley('everlamp');
        this.audio.playBoom(0.08, 0.34);
        return;
      }
      if (panelIdx === 3) {
        this.audio.playIncenseRekindle();
        this.audio.playGong(-20, 0.88);
        return;
      }
    }
    if (isLast) {
      this.audio.playGong(-20, id === 3 ? 0.86 : 0.96);
    } else {
      this.audio.playClueChime();
    }
  }

  // ================= Opening & Chapter 1 =================
  public startOpening(): void {
    this.audio.unlock();
    this.preloadChapter(1);
    this.phase = 'opening';
    this.cardIdx = 0;
    this.storyBeat = 0;
    this.cardT = 0.0;
    this.audio.startAmbience('amb_realm', 'amb_spirit', false);
    this.playOpeningPanelCue(0);
    this.notify();
  }

  public advanceOpening(): void {
    if (this.storyBeat === 0) {
      this.storyBeat = 1;
      this.cardT = 0.0;
      this.playOpeningBeatCue(this.cardIdx);
      this.notify();
      return;
    }
    this.cardIdx += 1;
    this.storyBeat = 0;
    this.cardT = 0.0;
    if (this.cardIdx >= Math.max(OPENING_PANELS.length, CARD_TEXTS.length)) {
      this.startGame();
    } else {
      this.playOpeningPanelCue(this.cardIdx);
      this.notify();
    }
  }

  public prevOpening(): void {
    if (this.phase !== 'opening' || (this.cardIdx <= 0 && this.storyBeat === 0)) return;
    if (this.storyBeat === 1) {
      this.storyBeat = 0;
      this.cardT = 0.0;
      this.audio.playPageTurn(-1);
      this.notify();
      return;
    }
    this.cardIdx -= 1;
    this.storyBeat = 0;
    this.cardT = 0.0;
    this.playOpeningPanelCue(this.cardIdx);
    this.notify();
  }

  public jumpOpening(idx: number): void {
    if (this.phase !== 'opening') return;
    const total = Math.max(OPENING_PANELS.length, CARD_TEXTS.length);
    const nextIdx = clamp(idx, 0, total - 1);
    if (nextIdx === this.cardIdx && this.storyBeat === 0) return;
    this.cardIdx = nextIdx;
    this.storyBeat = 0;
    this.cardT = 0.0;
    this.playOpeningPanelCue(nextIdx);
    this.notify();
  }

  public startGame(preserveRunStats = false): void {
    this.audio.unlock();
    this.audio.stopVoiceCue();
    this.clearTimers();
    this.clearSave();
    this.chapter = 1;
    this.preloadChapter(1);
    this.triggerChapterTransition(1, preserveRunStats);
    this.nodes = cloneNodes(CH1_NODES);
    this.graph = cloneGraph(CH1_GRAPH);
    this.camX = 0.0;
    this.oppPos = '';
    this.phase = 'tutorial';
    this.current = 'incense';
    this.prevCurrent = 'incense';
    this.spirit = true;
    this.flags = {};
    this.mzTripStarted = false;
    this.mzQueue = [];
    this.ch1CrackersCarryStage = 'idle';
    this.ch1MiaozhuActWait = 0.0;
    if (!preserveRunStats) {
      this.ch1AftermathMemory = {};
    }
    this.ch1EndingBeat = 0;
    this.crackersVis = vec2(874, 356);
    this.crackersSnap = true;
    this.ch1UmbrellaGlideT = -1.0;
    this.ch1UmbrellaFrom = vec2(618, 526);
    this.ch1UmbrellaTo = vec2(906, 524);
    this.ch1UmbrellaVis = vec2(618, 526);
    this.ch1UmbrellaRipplesDone = 0;
    this.ch1UmbrellaCharging = false;
    this.ch1UmbrellaChargeT = 0.0;
    this.ch1UmbrellaChargeMode = 'none';
    this.ch1UmbrellaHoldElapsed = 0.0;
    this.ch1LoudspeakerInterference = 0.0;
    this.ch1MagneticDischargeT = -1.0;
    this.ch1UmbrellaChargePulseStep = 0;
    this.crackersVy = 0.0;
    this.crackersFallActive = false;
    this.crackersBounces = 0;
    this.crackersLandDustT = -1.0;
    this.fallingStick.active = false;
    this.candleScorchT = -1.0;
    this.endingT = -1.0;
    this.ch1RewindT = -1.0;
    this.ch1RetryFastRewind = false;
    this.seedCh1AftermathScene();
    this.hookBellDone = false;
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.seenUpdate3 = false;
    this.remaining = 240.0;
    this.pickupLeft = 0.0;
    this.ch1AdiReturningToRack = false;
    this.resetCh1StickPickupState();
    this.npcPos = {
      adi: this.adiCenter(),
      miaozhu: vec2(802, 484),
      ayong: vec2(864, 486),
      xiaoying: vec2(924, 488),
    };
    this.npcWalking = {};
    this.applyCh1AftermathNpcStaging();
    this.syncCh1DynamicGraph();
    this.say(
      '阿澄',
      '傍晚从竹棚坠落那刻，我撞散记忆只当自己已经没命了……再睁眼竟化作孤魂凝在宫埕大香炉里，而替我留在灯架下的阿弟已被塌架压住！按 E 试探香炉火星（或按 Tab 切换灵域与现世）。',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的物件可四处探看，附在香炉上可点香回溯。');
    this.startAmbience();
  }

  // ================= Water-Ink Storyboard Interludes (6+2 Expanded Arc) =================
  public startInterlude(id: InterludeId): void {
    this.audio.unlock();
    this.clearTimers();
    const def = INTERLUDES[id];
    if (!def) return;
    this.interludeId = id;
    this.interludePanel = 0;
    this.storyBeat = 0;
    this.interludeT = 0.0;
    this.phase = 'interlude';
    this.paused = false;
    for (const p of def.panels) {
      this.assets.getExternal(p.storyboardImage);
    }
    this.preloadChapter(def.nextChapter);
    this.audio.startAmbience('amb_realm', 'amb_spirit', false);
    this.playInterludePanelCue(id, 0);
    this.notify();
  }

  public advanceInterlude(): void {
    if (this.phase !== 'interlude' || !this.interludeId) return;
    if (this.storyBeat === 0) {
      this.storyBeat = 1;
      this.interludeT = 0.0;
      this.playInterludeBeatCue(this.interludeId, this.interludePanel);
      this.notify();
      return;
    }
    const def = INTERLUDES[this.interludeId];
    if (this.interludePanel < def.panels.length - 1) {
      this.interludePanel += 1;
      this.storyBeat = 0;
      this.interludeT = 0.0;
      this.playInterludePanelCue(this.interludeId, this.interludePanel);
      this.notify();
    } else {
      this.storyBeat = 0;
      this.skipInterlude();
    }
  }

  public prevInterlude(): void {
    if (this.phase !== 'interlude' || !this.interludeId) return;
    if (this.storyBeat === 1) {
      this.storyBeat = 0;
      this.interludeT = 0.0;
      this.audio.playPageTurn(-1);
      this.notify();
      return;
    }
    if (this.interludePanel > 0) {
      this.interludePanel -= 1;
      this.storyBeat = 0;
      this.interludeT = 0.0;
      this.playInterludePanelCue(this.interludeId, this.interludePanel);
      this.notify();
    }
  }

  public jumpInterlude(idx: number): void {
    if (this.phase !== 'interlude' || !this.interludeId) return;
    const def = INTERLUDES[this.interludeId];
    this.interludePanel = clamp(idx, 0, def.panels.length - 1);
    this.storyBeat = 0;
    this.interludeT = 0.0;
    this.playInterludePanelCue(this.interludeId, this.interludePanel);
    this.notify();
  }

  public skipInterlude(): void {
    if (!this.interludeId) return;
    this.audio.stopVoiceCue();
    const target = INTERLUDES[this.interludeId].nextChapter;
    this.interludeId = null;
    this.interludePanel = 0;
    this.interludeT = 0.0;
    this.startChapterByNumber(target, true, false);
  }

  public startChapterByNumber(ch: number, restart = true, playPrelogue = true): void {
    if (ch === 1) {
      if (restart) {
        this.clearSave();
        if (playPrelogue) this.startOpening();
        else this.startGame();
      } else if (this.hasSave) {
        this.continueGame();
      } else if (playPrelogue) {
        this.startOpening();
      } else {
        this.startGame();
      }
    } else if (ch === 2) {
      if (restart) this.clearSave2();
      if (!restart && this.hasSave2) this.continueGame2();
      else if (playPrelogue) this.startInterlude(1);
      else this.startChapter2();
    } else if (ch === 3) {
      if (restart) this.clearSave3();
      if (!restart && this.hasSave3) this.continueGame3();
      else this.startChapter3();
    } else if (ch === 4) {
      if (restart) this.clearSave4();
      if (!restart && this.hasSave4) this.continueGame4();
      else this.startChapter4();
    } else if (ch === 5) {
      if (restart) this.clearSave5();
      if (!restart && this.hasSave5) this.continueGame5();
      else this.startChapter5();
    } else if (ch === 6) {
      if (restart) this.clearSave6();
      if (!restart && this.hasSave6) this.continueGame6();
      else if (playPrelogue) this.startInterlude(2);
      else this.startChapter6();
    } else if (ch === 7) {
      if (restart) this.clearSave7();
      if (!restart && this.hasSave7) this.continueGame7();
      else if (playPrelogue) this.startInterlude(3);
      else this.startChapter7();
    } else {
      if (restart) this.clearSave8();
      if (!restart && this.hasSave8) this.continueGame8();
      else this.startChapter8();
    }
  }

  /** Advances from any chapter's Clear Card into the next Interlude or Chapter seamlessly */
  public advanceToNextChapter(): void {
    if (this.chapter === 1) this.startInterlude(1);
    else if (this.chapter === 2) this.startChapter3();
    else if (this.chapter === 3) this.startChapter4();
    else if (this.chapter === 4) this.startChapter5();
    else if (this.chapter === 5) this.startInterlude(2);
    else if (this.chapter === 6) this.startInterlude(3);
    else if (this.chapter === 7) this.startChapter8();
    else this.enterEpilogue();
  }

  public startIncense(): void {
    if (this.phase !== 'explore' && this.phase !== 'tutorial') return;
    resetStageRoutineDirectorState(this.stageRoutineState);
    if (this.chapter === 8) {
      this.startIncense6();
      return;
    }
    if (this.chapter === 7) {
      this.startIncense7Fb();
      return;
    }
    if (this.chapter === 6) {
      this.startIncense6Dual();
      return;
    }
    if (this.chapter === 5) {
      this.startIncense5();
      return;
    }
    if (this.chapter === 4) {
      this.startIncense4();
      return;
    }
    if (this.chapter === 3) {
      this.startIncense3();
      return;
    }
    if (this.chapter === 2) {
      this.startIncense2();
      return;
    }
    this.phase = 'playing';
    this.current = 'incense';
    this.prevCurrent = 'incense';
    this.spirit = false;
    this.nodes.crackers.pos = vec2(874, 356);
    this.nodes.umbrella.pos = vec2(618, 526);
    this.ch1UmbrellaGlideT = -1.0;
    this.ch1UmbrellaFrom = vec2(618, 526);
    this.ch1UmbrellaTo = vec2(906, 524);
    this.ch1UmbrellaVis = vec2(618, 526);
    this.ch1UmbrellaRipplesDone = 0;
    this.ch1UmbrellaCharging = false;
    this.ch1UmbrellaChargeT = 0.0;
    this.ch1UmbrellaChargeMode = 'none';
    this.ch1UmbrellaHoldElapsed = 0.0;
    this.ch1LoudspeakerInterference = 0.0;
    this.ch1MagneticDischargeT = -1.0;
    this.ch1UmbrellaChargePulseStep = 0;
    this.crackersVis = vec2(874, 356);
    this.crackersSnap = true;
    this.crackersVy = 0.0;
    this.crackersFallActive = false;
    this.crackersBounces = 0;
    this.crackersLandDustT = -1.0;
    this.fallingStick.active = false;
    this.candleScorchT = -1.0;
    this.remaining = 240.0;
    this.flags = {};
    this.syncCh1DynamicGraph();
    this.mzTripStarted = false;
    this.mzQueue = [];
    this.ch1CrackersCarryStage = 'idle';
    this.ch1MiaozhuActWait = 0.0;
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.pickupLeft = 0.0;
    this.ch1AdiReturningToRack = false;
    this.ch1RetryFastRewind = false;
    this.resetCh1StickPickupState();
    this.npcPos.adi = this.adiCenter();
    this.npcWalking.adi = false;
    delete this.npcPaths.adi;
    delete this.npcPathDest.adi;
    if (this.reducedMotion) {
      this.ch1RewindT = -1.0;
      this.resetCh1CollapsePhysics();
      this.applyCh1PreAccidentNpcStaging();
    } else {
      // Dramatic Ghost-Trick time rewind: reverse the collapsed bamboo wreckage, buried Adi,
      // and rushing bystanders smoothly back into '一炷香前'!
      if (this.ch1CollapseT < 0) {
        this.seedCh1AftermathScene();
      }
      this.ch1RewindFromMiaozhu = { ...(this.npcPos.miaozhu ?? vec2(802, 484)) };
      this.ch1RewindFromAyong = { ...(this.npcPos.ayong ?? vec2(864, 486)) };
      this.ch1RewindFromXiaoying = { ...(this.npcPos.xiaoying ?? vec2(924, 488)) };
      this.npcWalking.miaozhu = false;
      this.npcWalking.ayong = false;
      this.npcWalking.xiaoying = false;
      delete this.npcPaths.miaozhu;
      delete this.npcPathDest.miaozhu;
      delete this.npcPaths.ayong;
      delete this.npcPathDest.ayong;
      delete this.npcPaths.xiaoying;
      delete this.npcPathDest.xiaoying;
      this.ch1CollapseT = 1.15;
      this.ch1CollapseBuriesAdi = true;
      this.ch1CollapseImpactDone = true;
      this.ch1CollapseStage = 4;
      this.ch1RewindT = 0.0;
      this.triggerStageBeat(this.npos('incense').x, this.npos('incense').y - 24, 'truth', {
        letterbox: true,
        flash: 'warm',
        duration: 1.4,
      });
    }
    this.say(
      '一炷香前',
      this.ch1AftermathMemory.lantern
        ? '香烟倒卷，时间退回一炷香前——阿弟仍在灯架下绑绳，浑然不知头顶主绳已被人割开一半！快借签筒与神轿救他离开。'
        : '香烟倒卷，时间退回一炷香前——阿弟仍在灯架下绑绳！现实时间流动，灵域时间停顿，快用签筒与神轿救他离开。',
    );
    this.audio.playFx('rewind', -5.5);
    this.audio.playClueChime();
    this.saveGame();
    this.notify();
  }

  public maxIncenseDuration(): number {
    if (this.chapter === 1) return 240.0;
    if (this.chapter === 2) return 300.0;
    if (this.chapter === 3) return 330.0;
    if (this.chapter === 4) return 360.0;
    if (this.chapter === 5) {
      return CH5_SEG_DUR[Math.max(0, Math.min(CH5_SEG_DUR.length - 1, this.seg5 - 1))] ?? 180.0;
    }
    if (this.chapter === 6) return CH6_DUAL_DUR;
    if (this.chapter === 7) return CH7_FB_DUR;
    return 360.0;
  }

  public triggerHaptic(pattern: number | number[]): void {
    if (!this.hapticsEnabled || this.reducedMotion) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browser haptic errors
      }
    }
    rumbleActiveGamepads(pattern);
  }

  public setSpirit(
    value: boolean,
    opts?: { fastSnap?: boolean; snapCamera?: boolean },
  ): void {
    // Trigger lock: prevent switching into Spirit Realm mid-crouch while Adi is actively picking up the fortune slip
    if (value && this.isAdiPickupLocked()) return;
    this.cancelIntroPan();
    const changed = this.spirit !== value;
    this.spirit = value;
    if (value && this.witnessCutIn) {
      // Smoothly dismiss active living-realm witness cut-in when diving back into Spirit Realm
      this.witnessCutIn.t = Math.max(this.witnessCutIn.t, 0.84);
    }
    this.soulDragging = false;
    this.soulDragMoved = false;
    this.soulDragSnapId = '';
    if (!value) {
      this.hoveredHeartCid = '';
      this.activeHeartWhisper = null;
    } else {
      this.syncMobileVesselGraphLinks();
      this.stepMidAirVesselSystem(0);
      if (changed && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
        const liveBark = this.stageDirector.barks.find((b) => {
          const p = this.npcPos[b.cid];
          return Boolean(p && p.x >= this.camX - 40 && p.x <= this.camX + VIEW_W + 40);
        });
        if (liveBark) {
          const info = this.getNpcSpiritHeartThought(liveBark.cid);
          if (info) {
            const cleanLiveLine = liveBark.text.replace(/[【】／→]/g, '').trim();
            this.activeHeartWhisper = {
              cid: liveBark.cid,
              name: info.name,
              surfaceLine: cleanLiveLine || info.surfaceLine,
              thought: info.thought,
              focusHint: info.focusHint,
              tone: info.tone,
              t: 0.0,
              holdLeft: 3.4,
            };
          }
        }
      }
    }
    this.realmT = 0.0;
    const cur = this.nodes[this.current] ? this.npos(this.current) : vec2(640 + this.camX, 360);
    let expectedCamX = this.camX;
    if (!value) {
      const fastSnap = Boolean(opts?.fastSnap);
      this.realmFastSnap = fastSnap;
      const shouldRecenter =
        this.chapter >= 2 &&
        (opts?.snapCamera ?? (fastSnap || Math.abs(this.panOffsetX) > 24));
      if (shouldRecenter) {
        const { minX, maxX } = this.getCameraBoundsX();
        expectedCamX = clamp(cur.x - VIEW_W * 0.5, minX, maxX);
        this.panOffsetX = 0.0;
        this.panVelocity = 0.0;
        this.camDramaTargetX = 0.0;
        this.camDramaTimer = 0.0;
        this.camSnapBoostT = fastSnap ? 0.46 : 0.34;
        // Smoothly boost spring responsiveness on direct Trick without single-frame hard teleport
        if (this.reducedMotion) {
          this.camX = expectedCamX;
          this.camVelX = 0.0;
        }
      }
      if (changed) {
        this.realmReturnActive = true;
        this.realmReturnElapsed = 0.0;
        // If cursor is already parked on Ch1 sticks when exiting Spirit Realm, don't auto-eject behind the player's back
        if (this.chapter === 1 && this.nodes.sticks) {
          const sp = this.npos('sticks');
          const mp = vec2(this.mousePos.x + this.camX, this.mousePos.y);
          if (Math.abs(mp.x - sp.x) <= 32 && mp.y >= sp.y - 42 && mp.y <= sp.y + 38) {
            this.ch1SticksHoverParked = true;
            this.ch1SticksHoverDwell = 0.0;
          }
        }
      }
    } else {
      this.realmFastSnap = false;
      this.realmReturnActive = false;
      this.realmReturnElapsed = 0.0;
    }
    this.realmWaveOrigin = vec2(
      clamp(cur.x - expectedCamX, 64, 1216),
      clamp(cur.y, 44, 676),
    );
    this.realmWaveToSpirit = value;
    this.realmWaveT = this.reducedMotion ? -1.0 : 0.0;
    this.audio.setSpiritTarget(value);
    if (changed && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      this.audio.playRealmShift(value);
      this.triggerHaptic(12);
      if (!this.reducedMotion) {
        this.camZoomAnchor = { ...this.realmWaveOrigin };
        this.camZoomVel += value ? 0.16 : this.realmFastSnap ? -0.15 : -0.11;
        this.spawnPossessEmberBurst(cur.x, cur.y - 12, value ? 'celadon' : 'incense', 12);
      }
    }
    if (value && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的物件，就能附过去。');
    } else {
      this.possessTetherT = -1.0;
    }
    this.notify();
  }

  private spawnPossessEmberBurst(
    x: number,
    y: number,
    primaryHue: 'celadon' | 'incense',
    count: number,
  ): void {
    if (this.reducedMotion) return;
    const cap = 48;
    const n = this.fxQuality === 'low' ? Math.max(4, Math.floor(count * 0.5)) : count;
    for (let i = 0; i < n; i++) {
      if (this.possessEmbers.length >= cap) this.possessEmbers.shift();
      const ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 24 + Math.random() * 68;
      const hue: 'celadon' | 'incense' =
        i % 3 === 0 ? (primaryHue === 'celadon' ? 'incense' : 'celadon') : primaryHue;
      this.possessEmbers.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.7 - (24 + Math.random() * 34),
        age: 0,
        maxAge: 0.52 + Math.random() * 0.42,
        size: 1.8 + Math.random() * 2.4,
        hue,
      });
    }
  }

  private triggerPossessVfx(id: string, blocked: boolean): void {
    const curPos = this.npos(this.current);
    const targetPos = this.npos(id);
    this.possessSoulFrom = vec2(curPos.x - 78, curPos.y - 95);
    this.possessTargetId = id;
    this.possessTargetPos = targetPos;
    this.possessBlocked = blocked;
    this.possessTetherT = 0.0;
    this.possessVibT = 0.0;
    this.possessSeed = (this.fxTime * 17.3 + id.length * 2.7 + targetPos.x * 0.03) % 100.0;
    const sp = this.computeSpatialAudio(targetPos.x);
    this.audio.playInkTether(blocked, sp.pan);
    this.triggerHaptic(blocked ? [18, 28, 18] : 16);
    if (!blocked && !this.reducedMotion) {
      // Stage 2: Tactile material-coded ink ripple bloom + fading Xuan-ink soul afterimages + incense embers
      this.spawnPossessionInkRing(targetPos.x, targetPos.y, 0.72, true, id);
      this.possessionCharge = 0;
      const isAzao = this.isDualSpiritChapter() && this.activeSpirit === 'azao';
      const steps = this.fxQuality === 'low' ? 3 : 5;
      const ctrlX = (curPos.x + targetPos.x) * 0.5;
      const ctrlY = Math.min(curPos.y, targetPos.y) - 48;
      for (let i = 0; i < steps; i++) {
        if (this.spiritAfterimages.length >= 16) this.spiritAfterimages.shift();
        const u = (i + 0.5) / steps;
        const omt = 1 - u;
        const ax = omt * omt * curPos.x + 2 * omt * u * ctrlX + u * u * targetPos.x;
        const ay = omt * omt * (curPos.y - 16) + 2 * omt * u * ctrlY + u * u * (targetPos.y - 16);
        this.spiritAfterimages.push({
          x: ax,
          y: ay,
          age: -i * 0.035,
          maxAge: 0.48 + u * 0.14,
          scale: 0.76 + u * 0.36,
          isAzao,
        });
      }
      this.spawnPossessEmberBurst(targetPos.x, targetPos.y - 12, isAzao ? 'incense' : 'celadon', 11);

      // Seed luminous silhouette afterimages + translucent cyan spirit-glow burst along Ah Cheng's possession flight arc
      if (!isAzao) {
        const fromX = this.achengInited ? this.achengPos.x : curPos.x - 78;
        const fromY = this.achengInited ? this.achengPos.y : curPos.y - 95;
        const toX = targetPos.x - 78;
        const toY = targetPos.y - 95;
        const dxArc = toX - fromX;
        const dyArc = toY - fromY;
        const arcDist = Math.hypot(dxArc, dyArc);
        const facingArc: 1 | -1 = Math.abs(dxArc) > 8 ? (dxArc >= 0 ? 1 : -1) : this.achengFacing;
        const bankTilt = clamp(dxArc * 0.00018, -0.055, 0.055);
        const ghostCount = this.fxQuality === 'low' ? 3 : 5;
        for (let gi = 0; gi < ghostCount; gi++) {
          const u = gi / Math.max(1, ghostCount);
          const lift = -Math.sin(u * Math.PI) * Math.min(34, 14 + arcDist * 0.06);
          const gx = lerp(fromX, toX, u);
          const gy = lerp(fromY, toY, u) + lift;
          this.achengTrail.push({
            x: gx,
            y: gy,
            tilt: bankTilt * (1 - u * 0.35),
            facing: facingArc,
            age: (ghostCount - 1 - gi) * 0.06,
            maxAge: 0.68,
            strength: 1.15 - u * 0.18,
            scale: 0.96 + u * 0.05,
          });
          if (this.achengTrail.length > 12) this.achengTrail.shift();
        }
        const invDist = arcDist > 1 ? 1 / arcDist : 0;
        const burstCount = this.fxQuality === 'low' ? 8 : 16;
        const arcStretchBase = clamp(arcDist / 260, 0.35, 1.0);
        this.achengRemainingDist = Math.max(this.achengRemainingDist, arcDist);
        this.achengTrailStretch = Math.max(this.achengTrailStretch, arcStretchBase);
        for (let bi = 0; bi < burstCount; bi++) {
          const u = bi / burstCount;
          const lift = -Math.sin(u * Math.PI) * Math.min(34, 14 + arcDist * 0.06);
          const px = lerp(fromX, toX, u) + (Math.random() - 0.5) * 34;
          const py = lerp(fromY, toY, u) + lift + (Math.random() - 0.5) * 56;
          // Remaining distance decreases along the arc (longer/slimmer filaments where travel distance is greatest)
          const remStretch = clamp(arcStretchBase * (1.12 - u * 0.52), 0.25, 1.0);
          this.spawnAchengSpiritParticles(
            px,
            py,
            1,
            22 + Math.random() * 28,
            -dxArc * invDist * (52 + remStretch * 46),
            -dyArc * invDist * (34 + remStretch * 28) - 14,
            true,
            remStretch,
          );
        }
      }
    }
    if (blocked && !this.reducedMotion) {
      this.possessShakeT = 0.0;
    }
  }

  /** Spawns delicate translucent cyan spirit-glow particles around Ah Cheng's ghost body or movement wake (in-place pooled) */
  private spawnAchengSpiritParticles(
    wx: number,
    wy: number,
    count: number,
    burstSpeed = 14,
    driftVx = 0,
    driftVy = -18,
    isTrail = false,
    stretch = 0,
  ): void {
    if (this.reducedMotion) return;
    const cap = this.fxQuality === 'low' ? 20 : this.fxQuality === 'medium' ? 38 : 56;
    const list = this.achengSpiritParticles;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * burstSpeed;
      const roll = Math.random();
      const kind: 'orb' | 'wisp' | 'spark' = isTrail
        ? roll < 0.64
          ? 'wisp'
          : roll < 0.86
            ? 'orb'
            : 'spark'
        : roll < 0.54
          ? 'orb'
          : roll < 0.82
            ? 'wisp'
            : 'spark';
      const vx = Math.cos(ang) * spd + driftVx + (Math.random() - 0.5) * (isTrail ? 10 : 14);
      const vy = Math.sin(ang) * spd * 0.65 + driftVy - Math.random() * (isTrail ? 12 : 18);
      const maxAge =
        kind === 'orb'
          ? 1.05 + Math.random() * 0.85
          : kind === 'wisp'
            ? (isTrail ? 0.52 : 0.72) + Math.random() * 0.45
            : 0.56 + Math.random() * 0.42;
      const size =
        kind === 'orb'
          ? 2.2 + Math.random() * 3.4
          : kind === 'wisp'
            ? 2.8 + Math.random() * 3.8
            : 1.4 + Math.random() * 1.8;
      const phase = Math.random() * Math.PI * 2;
      const alpha =
        kind === 'orb'
          ? 0.46 + Math.random() * 0.34
          : (isTrail ? 0.62 : 0.52) + Math.random() * 0.3;
      const layer: 'back' | 'front' = Math.random() < 0.42 ? 'back' : 'front';
      const clampedStretch = clamp(stretch, 0, 1);

      if (list.length >= cap) {
        // Reuse the oldest / nearest-to-expiring particle slot in-place (zero shift / zero GC churn)
        let oldestIdx = 0;
        let maxRatio = -1;
        for (let k = 0; k < list.length; k++) {
          const r = list[k].age / list[k].maxAge;
          if (r > maxRatio) {
            maxRatio = r;
            oldestIdx = k;
          }
        }
        const slot = list[oldestIdx];
        slot.x = wx;
        slot.y = wy;
        slot.vx = vx;
        slot.vy = vy;
        slot.age = 0;
        slot.maxAge = maxAge;
        slot.size = size;
        slot.phase = phase;
        slot.kind = kind;
        slot.alpha = alpha;
        slot.layer = layer;
        slot.isTrail = isTrail;
        slot.stretch = clampedStretch;
      } else {
        list.push({
          x: wx,
          y: wy,
          vx,
          vy,
          age: 0,
          maxAge,
          size,
          phase,
          kind,
          alpha,
          layer,
          isTrail,
          stretch: clampedStretch,
        });
      }
    }
  }

  /**
   * Computes camera-relative stereo panning [-0.78..+0.78] and gentle distance attenuation [0.34..1.0]
   * for any world X position so all foley, footsteps, bells, hover echoes, and voices occupy a cohesive 3D stage (Item 6).
   */
  public computeSpatialAudio(worldX: number): { pan: number; atten: number } {
    const camCenterX = this.camX + 640;
    const dx = worldX - camCenterX;
    const pan = clamp(dx / 560, -0.78, 0.78);
    const atten = clamp(1 - Math.abs(dx) / 1480, 0.34, 1.0);
    return { pan, atten };
  }

  /** Spawns a restrained material-coded Xuan-ink causal ripple ring at a world coordinate (Item 4 / Item 7) */
  public spawnPossessionInkRing(
    x: number,
    y: number,
    strength = 0.85,
    spirit = this.spirit,
    propId?: string,
  ): void {
    if (this.reducedMotion) return;
    if (this.possessionInkRings.length >= 12) this.possessionInkRings.shift();
    this.possessionInkRings.push({
      x,
      y,
      age: 0,
      maxAge: spirit ? 0.68 : 0.78,
      strength: clamp(strength, 0.25, 1.2),
      spirit,
      propId,
    });
  }

  /** Launches a physical parabolic bamboo divination slip out of Ch1 sticks tube (Item 3) */
  public launchCh1FallingStick(): void {
    const p = this.npos('sticks');
    // Land cleanly on the open courtyard porch stones (well above bottom dialogue HUD & aligned with Adi's hand)
    const groundY = Math.min(this.groundBaselineY(p.x + 80, 1) + 14, 566);
    this.fallingStick = {
      active: true,
      x: p.x + 8,
      y: p.y - 38,
      vx: 76,
      vy: -245,
      rot: -0.42,
      rotVel: 7.2,
      groundY,
      bounces: 0,
      settledT: 0,
      alpha: 1,
    };
  }

  /**
   * Resolves subtle Spirit-Realm causal echo targets for a hovered possessable prop (Item 5):
   * highlights nearby living witnesses/recipients who will react when this vessel is triggered,
   * without spoiling puzzle answers.
   */
  public getCausalEchoTargets(
    propId: string,
  ): Array<{ x: number; y: number; kind: 'npc' | 'node'; cid?: string }> {
    if (!propId || !this.nodes[propId]) return [];
    const propPos = this.npos(propId);
    const candidates: Array<{ x: number; y: number; dist: number; kind: 'npc' | 'node'; cid?: string }> = [];

    for (const [cid, np] of Object.entries(this.npcPos)) {
      const d = dist(propPos, np);
      if (d >= 26 && d <= 360) {
        candidates.push({ x: np.x, y: np.y - 44, dist: d, kind: 'npc', cid });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates.slice(0, 2).map(({ x, y, kind, cid }) => ({ x, y, kind, cid }));
  }

  public jumpTo(id: string): boolean {
    if (this.isAdiPickupLocked()) return false;
    this.cancelIntroPan();
    if (!this.spirit || !['tutorial', 'explore', 'playing'].includes(this.phase)) return false;
    this.panOffsetX = 0.0;

    if (
      this.chapter === 2 &&
      this.oppPos !== '' &&
      id === this.oppPos &&
      !(
        (id === 'minisedan' && Boolean(this.flags.spirit_cornered)) ||
        id === 'teasign' ||
        id === 'umbrella'
      )
    ) {
      this.triggerPossessVfx(id, true);
      if (id === 'minisedan' && this.phase === 'playing') {
        this.sedanAttempts += 1;
        this.remaining = Math.max(0.0, this.remaining - 5.0);
        this.say(
          '阿澄',
          '小轿里那缕残魂心神未定，纸帘内伸出一只冰凉纸手把你挡开——先稳住街西茶铺危檐、再用响器一步步点醒它归位，死封的轿帘方能掀开！',
        );
      } else if (!this.flags.scare_done) {
        this.say(
          '阿澄',
          '器物灵核被一缕混沌的红纸残魂死死抱住，它急着压住响器拦路，硬附不进去——去相邻的标旗、鞭炮、潮鼓或开道锣按 E 震响点醒它！',
        );
      } else {
        this.say('阿澄', '里面正缠着那缕急欲拦轿的红纸残魂，附不进去——借相邻的标旗、鞭炮或锣鼓按 E 唤醒它归入旧纸小轿。');
      }
      return false;
    }
    if (this.chapter === 3 && this.opp3Pos !== '' && id === this.opp3Pos) {
      this.triggerPossessVfx(id, true);
      this.say('阿澄', '里面……有东西了。');
      return false;
    }
    if (this.chapter === 4 && this.opp4Pos !== '' && id === this.opp4Pos) {
      this.triggerPossessVfx(id, true);
      this.say('阿澄', '里面……有东西了。');
      return false;
    }
    if (this.chapter === 5 && this.opp5Pos !== '' && id === this.opp5Pos) {
      this.triggerPossessVfx(id, true);
      this.say('阿澄', '里面……有东西了。');
      return false;
    }
    if (this.chapter === 6) {
      if (id === this.partnerNode) {
        // Clicking the partner spirit's occupied vessel swaps cleanly to that spirit!
        this.switchActiveSpirit();
        return true;
      }
      const allowedSet = this.activeSpirit === 'acheng' ? ACHENG_NODES_6 : AZAO_NODES_6;
      if (!allowedSet.has(id) && !isMidAirVesselNode(id)) {
        this.triggerPossessVfx(id, true);
        const who = this.activeSpirit === 'acheng' ? '陈阿灶（西廊）' : '阿澄（东殿）';
        this.say('陈阿灶', `那件器物在另一翼——按 Q 切换至${who}即可附身。`);
        return false;
      }
      if (
        this.activeSpirit === 'acheng' &&
        this.flags.d6_s1 &&
        !this.flags.d6_s2 &&
        !this.ch7PaperSwapped &&
        ['everlamp', 'candle', 'oilpot'].includes(this.current) &&
        ['palanquin', 'cake', 'gong', 'porridge'].includes(id)
      ) {
        this.triggerPossessVfx(id, true);
        this.say(
          '阿澄',
          '管事叔正攥着铁剪守在殿心过道，青灵丝越不过那股偏执怨煞——按 Q 切陈阿灶发动 R 纸扎移形，把红纸人换到殿柱旁搭通灵路！',
        );
        return false;
      }
    }
    if (this.chapter === 7) {
      if (id === this.partnerNode && id !== 'gong') {
        this.switchActiveSpirit();
        return true;
      }
      const allowedSet = this.activeSpirit === 'acheng' ? ACHENG_NODES_7_FB : AZAO_NODES_7_FB;
      if (!allowedSet.has(id) && !isMidAirVesselNode(id)) {
        this.triggerPossessVfx(id, true);
        const who = this.activeSpirit === 'acheng' ? '陈阿灶（朱纸火·亡魂）' : '阿澄（青灵火·生魂）';
        this.say(
          this.activeSpirit === 'acheng' ? '阿澄' : '陈阿灶',
          `那件器物唯${who}可引动——按 Q 切换青朱双魂即可附身。`,
        );
        return false;
      }
    }
    if (this.chapter === 8 && id === 'sign') {
      if (this.seg6 === 6 && this.flags.update1 && this.flags.pages_done && !this.flags.sign_done) {
        if (!['palanquin', 'everlamp'].includes(this.current)) {
          this.triggerPossessVfx(id, true);
          this.say('阿澄', '最后一附，得从队伍领头的神轿或长明灯落过去，暖意才送得到阿弟怀里。');
          return false;
        }
        this.lastAttach6();
        return true;
      }
      this.triggerPossessVfx(id, true);
      this.say('阿澄', '阿弟把竹签攥得发紧，像怕它凉了——等七站补路报全、名册补页写完，才轮到这归魂一附。');
      return false;
    }
    if (this.chapter === 8 && this.fog6 !== '' && id === this.fog6) {
      this.triggerPossessVfx(id, true);
      if (this.fog6 === 'templebell') {
        this.say('阿澄', '铜铃像蒙着一层冷雾，附不进去——这一站欠的是庙里断了的香火，先借土地公小香炉把新香引燃，雾自会退开。');
      } else if (this.fog6 === 'gong') {
        this.say('阿澄', '开道锣覆着水渍冷雾，附不进去——先在旁的潮鼓上轻敲一声应答它，雾才肯散。');
      } else {
        this.say('阿澄', '花灯担被桥头冷雾压得发闷，附不进去——先借神轿铜铃或潮鼓应它一声，雾才会退开。');
      }
      return false;
    }

    const isAftermathReturnCenser =
      this.chapter === 1 &&
      this.isCh1Aftermath() &&
      id === 'incense' &&
      Boolean(
        this.ch1AftermathMemory.lantern ||
          this.ch1AftermathMemory.horse ||
          this.ch1AftermathMemory.palanquin,
      );
    const neighbors = this.graph[this.current] ?? [];
    if (!neighbors.includes(id) && !isAftermathReturnCenser) return false;

    if (
      this.chapter === 1 &&
      ((this.current === 'umbrella' && id === 'loudspeaker') ||
        (this.current === 'loudspeaker' && id === 'umbrella'))
    ) {
      if (!this.flags.umbrella) {
        this.triggerPossessVfx(id, true);
        this.say(
          '阿澄',
          '油纸伞合在标旗旁，距戏台口的大声公太远且大声公淋着夜雨——先按 E 撑开伞，借夜风滑过去替它挡雨！',
        );
        return false;
      }
    }

    const beforeJump = this.dialogue;
    this.triggerPossessVfx(id, false);
    this.jumpFrom = this.npos(this.current);
    this.jumpToPos = this.npos(id);
    this.jumpT = 0.0;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.prevCurrent = this.current;
    this.current = id;
    if (isMidAirVesselNode(id)) {
      const sp = this.computeSpatialAudio(this.jumpToPos.x);
      this.audio.playMidAirStasisCatch(sp.pan, false);
    } else {
      this.playNodeFx('jump', id, -7.0, 0.03);
    }

    if (this.chapter === 3 && this.phase === 'playing') {
      if (!this.flags.beat1) {
        this.flags.beat1 = true;
        this.dialogue += ' 灵域边缘忽有另一道暗影跟着动了一下——只留下一闪即逝的轨迹。';
      }
      this.jumpCount += 1;
      const mimicThresh =
        this.lastSkill === 'teatable' && this.flags.roster_tonight && !this.flags.lie_heard ? 2 : 3;
      if (this.jumpCount >= mimicThresh) this.opp3AdvanceMimic();
    }
    if (this.chapter === 1 && id === 'sticks' && !this.flags.heard) {
      this.flags.heard = true;
      this.pushStageBark('xiaoying', '灯架今晚的绳是新换的……', 'idle', 2.0);
      this.say(
        '庙祝公',
        '外头山洪冲断了出镇公路，阿澄只能先安顿在宫里后头……六叔公说了，他在起轿前遭了冲煞，今晚必须由亲弟弟顶上他的轿夫位把香火路走完，偏偏灯架那根主绳又是刚换的新绳。',
      );
    }
    if (this.chapter === 2 && id === 'vat' && !this.flags.inv_vat) {
      this.flags.inv_vat = true;
      this.say(
        '阿澄',
        '顺兴茶铺门前摆着营老爷夜涤秽祈安的石榴花榕叶净水缸，木盖虚掩在缸沿——震落木盖泼出花水，最敬神明的莲婶定会离开危檐过来护水拾盖。',
      );
    }
    if (this.chapter === 2 && id === 'minisedan') {
      this.sedanStay = 0.0;
    }
    if (this.chapter === 4 && id === 'lampstand' && this.flags.crossed && !this.flags.memory_seen) {
      this.flags.memory_seen = true;
      this.triggerStageBeat(this.npos('lampstand').x, this.npos('lampstand').y, 'truth', {
        letterbox: true,
        liangxiang: true,
        flash: 'warm',
        duration: 1.55,
      });
      this.say(
        '阿澄（记忆）',
        '花灯担受潮的竹骨猛地刺醒记忆——傍晚我发现灯架主绳齐整如裁的割口，去问庙祝公却只换来支吾；我独自爬上竹棚查验，坠落前最后一眼，正撞见水生站在祠堂库房门口一言不发地望着我！四桩旧疑，终于在这一瞬严丝合缝地对上了。',
      );
      if (this.opp4Pos === 'paperfig') this.bmMaybeEnter();
    }
    if (this.chapter === 3) {
      if (
        !this.flags.backhall_reached &&
        ['crackers', 'horse', 'chest', 'oldcenser', 'sedanrem', 'bamboo'].includes(id)
      ) {
        this.flags.backhall_reached = true;
        this.syncCh3DynamicGraph();
      }
      this.ch3StoreCheck();
    }
    if (
      this.chapter === 4 &&
      this.flags.crossed &&
      !this.flags.eastbank_reached &&
      ['palanquin', 'gong', 'riverlamp', 'paperfig', 'papercargo', 'boat'].includes(id)
    ) {
      this.flags.eastbank_reached = true;
      this.syncCh4DynamicGraph();
    }
    if (this.dialogue === beforeJump) {
      this.appendTip('possess', '附上了！按 Tab 回到现实，再按 E，就能用这个物件的本事。');
    }
    this.saveGame();
    this.notify();
    return true;
  }

  /**
   * Pure keyboard directional possession jump in Spirit Realm (WASD / Arrow keys).
   * Selects the best directionally-aligned reachable neighbor in the current soul graph.
   */
  public jumpDirectionally(dx: number, dy: number): boolean {
    if (this.isAdiPickupLocked()) return false;
    if (!this.spirit || !['tutorial', 'explore', 'playing'].includes(this.phase)) return false;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) return false;
    const ndx = dx / len;
    const ndy = dy / len;
    const neighbors = this.graph[this.current] ?? [];
    if (neighbors.length === 0) return false;
    const origin = this.npos(this.current);

    let bestId = '';
    let bestScore = -Infinity;

    for (const id of neighbors) {
      if (!this.nodes[id]) continue;
      const target = this.npos(id);
      const vx = target.x - origin.x;
      const vy = target.y - origin.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 1.0) continue;
      const dot = (vx * ndx + vy * ndy) / dist;
      // Require candidate to lie within a ~68-degree cone of the requested direction
      if (dot < 0.36) continue;
      // Strongly prefer clear directional alignment, gently break ties by proximity,
      // and slightly deprioritize currently blocked/occupied nodes if an open path exists.
      const blocked =
        (this.chapter === 2 &&
          id === this.oppPos &&
          !(
            (id === 'minisedan' && Boolean(this.flags.spirit_cornered)) ||
            id === 'teasign' ||
            id === 'umbrella'
          )) ||
        (this.chapter === 3 && id === this.opp3Pos) ||
        (this.chapter === 4 && id === this.opp4Pos) ||
        (this.chapter === 5 && id === this.opp5Pos) ||
        (this.chapter === 6 &&
          !isMidAirVesselNode(id) &&
          !(this.activeSpirit === 'acheng' ? ACHENG_NODES_6 : AZAO_NODES_6).has(id)) ||
        (this.chapter === 7 &&
          !isMidAirVesselNode(id) &&
          !(this.activeSpirit === 'acheng' ? ACHENG_NODES_7_FB : AZAO_NODES_7_FB).has(id)) ||
        (this.chapter === 8 && id === this.fog6) ||
        (this.chapter === 1 &&
          !this.flags.umbrella &&
          ((this.current === 'umbrella' && id === 'loudspeaker') ||
            (this.current === 'loudspeaker' && id === 'umbrella')));
      const score = dot * 1.45 - Math.min(dist, 900) / 1800.0 - (blocked ? 0.55 : 0.0);
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    if (!bestId) return false;
    return this.jumpTo(bestId);
  }

  private captureProgressSignature(): string {
    const cleanFlags: Record<string, unknown> = {};
    const penaltyKeys = new Set([
      'rhythm_shakes',
      'sign_shakes',
      'bridge_noise',
      'rope_shakes4',
      'drums',
    ]);
    for (const [k, v] of Object.entries(this.flags)) {
      if (!penaltyKeys.has(k) && v) cleanFlags[k] = v;
    }
    const cleanCount =
      Object.keys(this.clean).length +
      Object.keys(this.clean3).length +
      Object.keys(this.clean4).length +
      Object.keys(this.clean5).length +
      Object.keys(this.reported6).length +
      Object.keys(this.trio6).length;
    const winKey = [
      this.windowLeft > 0 ? 1 : 0,
      this.keeperOut ? 1 : 0,
      this.bmWindowOpen ? 1 : 0,
      this.yield5Left > 0 ? 1 : 0,
      this.adi5Pause > 0 ? 1 : 0,
      this.d7DistractLeft > 0 ? 1 : 0,
      this.d7PointLeft > 0 ? 1 : 0,
      this.d7WestCallLeft > 0 ? 1 : 0,
    ].join('');
    return `${this.chapter}|${this.seg5}|${this.seg6}|${this.bmRound}|${this.fog6}|${this.beat5Done ? 1 : 0}|${cleanCount}|${winKey}|${JSON.stringify(cleanFlags)}`;
  }

  private resolveEnvCueTarget(): string {
    const f = this.flags;
    if (this.chapter === 2) {
      if (!f.vat_mirror) return 'vat';
      if (!f.west_sealed) return 'teasign';
      if (!f.spirit_cornered) {
        const sc = this.findCh2ScareNode();
        return sc && sc !== 'paperfig' ? sc : 'flag';
      }
      if (!f.sedan_unveiled) return 'minisedan';
      return 'drum';
    }
    return this.recommendedNodeId();
  }

  private recordMisfireAttempt(overrideTarget?: string): void {
    if (this.phase !== 'playing' || this.chapter < 2) return;
    const target = overrideTarget || this.resolveEnvCueTarget();
    if (!target || !this.nodes[target]) return;
    const stepKey = `${this.chapter}:${target}:${this.seg5}:${this.seg6}`;
    if (this.misfireStepKey !== stepKey) {
      this.misfireStepKey = stepKey;
      this.misfireStreak = 1;
      return;
    }
    this.misfireStreak += 1;
    if (this.misfireStreak >= 2 && this.misfireCueFiredForStep !== stepKey) {
      this.misfireCueFiredForStep = stepKey;
      this.misfireStreak = 0;
      this.pendingEnvCueTarget = target;
      this.pendingEnvCueDelay = 0.65;
    }
  }

  private fireDelayedEnvCue(targetId: string): void {
    if (this.phase !== 'playing' || !this.nodes[targetId]) return;
    const pos = this.npos(targetId);
    const sp = this.computeSpatialAudio(pos.x);
    // Play authentic spatial environmental sound matched to the target Chaoshan vessel
    if (targetId === 'vat') {
      this.playNodeFx('vat_splash', 'vat', -3.5, 0.02, 0.96);
      this.audio.playClueChime();
    } else if (targetId === 'flag') {
      this.playNodeFx('flag', 'flag', -3.5);
    } else if (targetId === 'palanquin' || targetId === 'minisedan') {
      this.playBellLow(targetId);
    } else if (targetId === 'bell' || targetId === 'bridgebell' || targetId === 'templebell') {
      this.playNodeFx('bridgebell', targetId, -4.0);
    } else if (targetId === 'drum') {
      this.playNodeAnswer('drum', 'drum');
    } else if (targetId === 'gong' || targetId === 'deepgong') {
      this.playNodeAnswer('gong', targetId);
    } else if (targetId === 'teatable') {
      this.playNodeFx('kettle_boil', 'teatable', -4.0);
    } else if (targetId === 'roster') {
      this.playNodeFx('book_flip', 'roster', -4.0);
    } else if (targetId === 'teasign') {
      this.playNodeFx('teasign_hook', 'teasign', -4.0);
    } else if (targetId === 'chest') {
      this.playNodeFx('camphor_chest', 'chest', -4.0);
    } else if (targetId === 'oilpot') {
      this.playNodeFx('oilpot', 'oilpot', -4.0);
    } else if (targetId === 'everlamp' || targetId === 'censer' || targetId === 'hallcenser' || targetId === 'shrine') {
      this.playNodeFx('incense', targetId, -4.5);
    } else if (targetId === 'horse') {
      this.playNodeFx('horse', targetId, -4.0);
      this.audio.playSpiritHoverResonance(1, sp.pan, sp.atten);
    } else if (targetId === 'paperfig' || targetId === 'sedanrem' || targetId === 'papercargo') {
      this.playNodeFx(targetId === 'papercargo' ? 'papercargo' : 'paper_rustle', targetId, -4.0);
      this.audio.playSpiritHoverResonance(1, sp.pan, sp.atten);
    } else {
      this.playNodeFx('beam', targetId, -4.5);
      this.audio.playClueChime();
    }

    this.guideNodeId = targetId;
    this.lastEnvAudioCueNode = targetId;
    this.spawnPossessionInkRing(pos.x, pos.y, 0.88, this.spirit, targetId);

    const viewCenterX = this.camX + 640.0;
    if (Math.abs(pos.x - viewCenterX) > 420.0) {
      this.triggerOffscreenPiP(
        pos.x,
        pos.y,
        `远处异响 · ${this.nodes[targetId].name}`,
        '环境回响',
        { duration: 1.65, focusNodeId: targetId },
      );
    }

    const cueLines: Record<string, string> = {
      vat: '……夜风掠过街西，顺兴茶铺外候神涤秽的花水大缸木盖咔嗒轻晃，莲婶正站在不远处的危檐下。',
      flag: '……街东巷口忽起一阵穿堂夜风，潮绣标旗猎猎一颤，正压向暗影藏身之处。',
      palanquin: '……神轿檐角的铜铃随夜风轻轻一颤，清越余音顺着湿石板荡开。',
      teasign: '……骑楼穿堂西风掠过茶铺檐口，顺兴布幌与割伤过半的悬绳发出一声紧绷裂响。',
      crackers: '……纸扎店檐下的鞭炮串随夜风轻擦作响，引线在灯影里微微晃动。',
      drum: '……不远处的潮鼓鼓皮随夜气轻轻一震，低沉余音正压向暗影藏身之处。',
      gong: '……铜锣在夜风里发出一丝幽微嗡鸣，声波贴着地面轻轻荡开。',
      teatable: '……祠堂前厅的工夫茶桌上传来一声清脆瓷响，热气正从盖碗边袅袅漫出。',
      roster: '……册柜上的排班名册被穿堂风掀动一角，纸页沙沙轻响。',
      sedanrem: '……后殿杂物间的旧牌位布随阴风微微掀起，底下漏出一声陈年竹纸的轻响。',
      bamboo: '……墙角的旧竹器在夜气里轻轻一颤，干裂竹篾发出细碎回音。',
      bell: '……祠堂檐下的铜钟随风轻吟，沉厚余韵在梁柱间回荡。',
      bridgerope: '……石桥中段的栏绳在河风里绷出一声涩响，麻丝正微微发颤。',
      bridgebell: '……桥头的系桥铜铃被江风吹得叮当一颤，脆音掠过水面。',
      lampstand: '……旁侧花灯担的竹骨轻轻一响，暖黄灯火在夜雾里摇曳生辉。',
      sedanrope: '……备具坪里的备用轿绳轻轻磨擦作响，整捆新麻绳码得结结实实。',
      papercargo: '……河埠棚下的纸料担被江风吹得沙沙轻响，竹篾色纸正待人取用。',
      minisedan: '……纸扎铺外浅水洼无风泛起草鞋踏水纹，底篾干爽的旧纸小轿传出一记细碎冷铃。',
      oilpot: '……侧间房门口的添油壶盖轻轻一跳，壶中清油漾出细微声响。',
      everlamp: '……正殿长明灯的灯芯啪地爆出一粒灯花，火苗在夜风中微微晃动。',
      horse: '……西廊下的纸扎马颈铃无风自颤，马首隐隐朝向殿内暗影。',
      paperfig: '……廊边纸扎人的衣袖随风沙沙轻响，纸面折痕发出细微脆音。',
      gengbang: '……西廊更梆在夜色里轻轻磕碰一声，木音沉实悠长。',
    };
    const whisper =
      cueLines[targetId] ??
      `……夜风掠过，「${this.nodes[targetId].name}」忽然传出一声幽微异响。`;
    this.dialogue = `${this.dialogue} ${whisper}`;
    if (this.textSpeed === 'instant' || this.textAppearSpeed <= 0 || this.reducedMotion) {
      this.dialogueShown = this.dialogue.length;
    }
    this.history.push(`环境回响：${whisper}`);
    this.notify();
  }

  public act(): void {
    if (!['tutorial', 'explore', 'playing'].includes(this.phase)) return;
    this.cancelIntroPan();
    this.pendingTimelineRewindId = '';
    this.pendingTimelineRewindLeft = 0.0;
    this.lastActFromSpirit = this.spirit;
    if (this.spirit) {
      // Ghost Trick ergonomics: triggering Trick in Spirit Realm snaps cleanly back to Living Realm & recenters camera
      this.setSpirit(false, { fastSnap: true, snapCamera: true });
    }
    const wasPlaying = this.phase === 'playing' && this.chapter >= 2;
    const wasAnyPlaying = this.phase === 'playing';
    const actNodeId = this.current;
    if (isMidAirVesselNode(actNodeId)) {
      if (this.phase === 'playing') {
        this.runActs += 1;
      }
      this.actMidAirVessel(actNodeId);
      return;
    }
    const actSpiritWho = this.activeSpirit;
    const beforeOpp2 = this.oppPos;
    const beforeFlagsSnap: Record<string, unknown> = wasAnyPlaying ? { ...this.flags } : {};
    const beforeSig = wasPlaying ? this.captureProgressSignature() : '';
    const prevGuide = this.guideNodeId;
    if (this.phase === 'playing') {
      this.runActs += 1;
    }
    const runChapterAct = () => {
      if (this.chapter === 8) {
        this.act6();
        return true;
      }
      if (this.chapter === 7) {
        this.act7Fb();
        return true;
      }
      if (this.chapter === 6) {
        this.act6Dual();
        return true;
      }
      if (this.chapter === 5) {
        this.act5();
        return true;
      }
      if (this.chapter === 4) {
        this.act4();
        return true;
      }
      if (this.chapter === 3) {
        this.act3();
        return true;
      }
      if (this.chapter === 2) {
        this.act2();
        return true;
      }
      return false;
    };
    if (runChapterAct()) {
      if (wasPlaying && this.phase === 'playing') {
        const afterSig = this.captureProgressSignature();
        if (afterSig !== beforeSig) {
          this.misfireStreak = 0;
          this.pendingEnvCueDelay = -1.0;
          if (this.guideNodeId !== '' && this.guideNodeId === prevGuide && this.hintTier === 0) {
            this.guideNodeId = '';
          }
        } else {
          this.recordMisfireAttempt();
          this.triggerMisfirePhysicalFeedback();
        }
      }
      if (wasAnyPlaying && (this.phase === 'playing' || this.phase === 'ending')) {
        this.dispatchChapterDominoContraption(actNodeId, actSpiritWho, beforeFlagsSnap, beforeOpp2);
      }
      return;
    }

    switch (this.current) {
      case 'incense':
        if (this.phase === 'explore') {
          this.playNodeFx('incense');
          this.startIncense();
          break;
        }
        this.playNodeFx('incense');
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.say(
            '阿澄',
            '火星窜起，梁上春燕惊飞——我真的能借器物惊动现世！可阿弟仍压在塌架下……再对香炉按一次 E（或按 F）就能逆香回到「一炷香前」救他，也可按 Tab 入灵域探看现场。',
          );
        } else {
          this.say('阿澄', '火星上窜，香火未断。抓紧这一炷香的时间改命！');
        }
        break;
      case 'sticks':
        if (this.isCh1Aftermath()) {
          this.playNodeFx('sticks', 'sticks', -14.0);
          this.say('阿澄', '灯架已塌，此刻摇签也唤不回压在架下的阿弟——附回香炉按 E，或按 F 点香回到「一炷香前」。');
          break;
        }
        if (this.ch1RewindT >= 0) {
          this.say('阿澄', '香烟正在逆流回溯，稍待一瞬……');
          break;
        }
        if (this.ch1StickPickupLock === 'crouching' || this.ch1StickPickupLock === 'approaching') {
          this.say(
            '阿弟',
            this.ch1StickPickupLock === 'crouching'
              ? '阿弟正俯身捡签，待他起身后便能看见签文。'
              : '阿弟正快步走向落签处，莫再惊动。',
          );
          break;
        }
        if (this.isShaking || this.ch1StickPickupLock === 'shaking' || this.ch1StickPickupLock === 'falling') {
          this.say('阿澄', '签筒正摇签落签，待竹签完全弹出落地后再执行拾签。');
          break;
        }
        if (this.canInteract && this.canTriggerCh1StickPickup()) {
          this.triggerCh1StickPickup();
          break;
        }
        if (this.flags.safe || this.flags.pickup) {
          this.playNodeFx('sticks');
          this.say('阿澄', this.flags.safe ? '阿弟已安全离了灯架下，签筒静静立在案上。' : '阿弟已经在埕边拾签，快借神轿铃声喊他过来。');
          break;
        }
        this.triggerCh1SticksShake('act');
        break;
      case 'palanquin':
        if (this.isAdiPickupLocked()) {
          this.say('阿弟', '阿弟正俯身捡签，稍等他起身后便能听见唤声。');
          break;
        }
        this.playNodeFx('palanquin');
        this.playSound('bell');
        if (this.isCh1Aftermath()) {
          this.ch1AftermathMemory.palanquin = true;
          this.syncCh1DynamicGraph();
          this.schedule(450, () => this.playSound('bell', 'palanquin'));
          this.say(
            '阿澄',
            '轿铃轻颤，宫门深处竟慢半拍传出第二记暗铃回声……可阿弟此刻已压在塌落的竹架下，得先回香炉点香回到「一炷香前」。',
          );
          break;
        }
        this.flags.second_bell = true;
        this.schedule(450, () => this.playSound('bell', 'palanquin'));
        {
          const canRecallReturning =
            this.ch1AdiReturningToRack && (this.npcPos.adi?.x ?? 1055) < 980;
          if (this.phase === 'playing' && (this.flags.pickup || canRecallReturning)) {
            const wasReturning = canRecallReturning && !this.flags.pickup;
            this.ch1AdiReturningToRack = false;
            this.flags.pickup = true;
            this.pickupLeft = 0.0;
            // If called over to the palanquin while approaching the fallen stick, Adi snatches the wet slip in stride so foreshadowing is never lost
            const snatchedWetSlip =
              !this.flags.update1 && (this.ch1StickPickupLock !== 'none' || this.ch1StickRevealPending);
            if (this.ch1StickPickupLock !== 'none' || this.ch1StickRevealPending) {
              this.resetCh1StickPickupState();
              if (!this.flags.update1) {
                this.flags.update1 = true;
                this.fateTimelineStampT.ch1_u1 = 0.0;
              }
              if (snatchedWetSlip) {
                this.pushStageBark('adi', '签背怎湿着……「逢冲则避」？来了勇哥！', 'startled', 2.4);
              }
            } else if (wasReturning) {
              this.pushStageBark('adi', '勇哥喊扶轿？好，这就过来！', 'relieved', 2.2);
            }
            this.flags.safe = true;
            const firstUpdate = !this.flags.update2;
            this.flags.update2 = true;
            const ayPos = this.npcPos.ayong;
            if (ayPos) {
              requestCharFacing(this.getNpcAnim('ayong', ayPos.x, ayPos.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
              this.triggerCharInteractReach('ayong', 760, 442, 'offer', 0.72);
            }
            if (firstUpdate) {
              this.fateTimelineStampT.ch1_u2 = 0.0;
              this.triggerWitnessCutIn('ayong', '阿勇', '阿弟！轿杠沉，快过来扶一把！', 'relieved', this.npos('palanquin').x, 'vo_ch1_ayong_pole');
              this.pushStageBark('ayong', '阿弟，快过来扶轿！', 'callout', 2.2);
              this.pushStageBark('xiaoying', '宫里怎又响一铃？', 'startled', 2.1);
              this.triggerStageBeat(this.npos('palanquin').x, this.npos('palanquin').y, 'truth', {
                letterbox: true,
                liangxiang: true,
                flash: 'warm',
                duration: 1.45,
              });
            }
            const prepReadyNote = this.checkCh1PrepMilestone();
            if (snatchedWetSlip) {
              this.say(
                '命运更新② · 阿勇',
                `「阿弟！快过来顶上你哥的轿夫位！」阿弟顺手捞起地上的湿竹签，瞥见「逢冲则避」四字忙贴进心口，咬牙奔来扶住前杠；我只当他是在替死去的我尽孝还愿，宫门深处却慢半拍又传出一记暗铃。${prepReadyNote}`,
              );
            } else if (wasReturning) {
              this.say(
                firstUpdate ? '命运更新② · 阿勇' : '阿勇',
                `「阿弟！先别回架下，过来顶上你哥的轿夫位！」刚往回走的阿弟闻声折返，揣紧竹签咬牙托住轿杠；宫门深处却慢半拍又传出一记暗铃。${prepReadyNote}`,
              );
            } else if (this.ch1AftermathMemory.palanquin && firstUpdate) {
              this.say(
                '命运更新② · 阿勇',
                `「阿弟！快过来顶上你哥的轿夫位！」阿弟把湿签贴进心口奔来扶轿，我见他神色凝重只当在替亡兄还愿；轿铃方歇，宫门深处果然又慢半拍传出那记暗铃。${prepReadyNote}`,
              );
            } else {
              this.say(
                firstUpdate ? '命运更新② · 阿勇' : '阿勇',
                `「阿弟！快过来顶上你哥的轿夫位！」阿弟揣紧竹签应声离开灯架落点，咬牙扶住我的旧轿位；轿铃余音里，宫门深处却慢半拍又响了一记冷铃。${prepReadyNote}`,
              );
            }
          } else {
            this.pushStageBark('xiaoying', '宫内慢半拍又响一铃？', 'startled', 2.0);
            this.say('小英', '轿铃刚落，宫里怎又慢半拍响了一铃……阿弟还在灯架下绑绳，得先借签筒引他离开落点。');
          }
        }
        break;
      case 'candle':
        this.playNodeFx('candle');
        this.candleScorchT = 0.0;
        if (this.phase === 'playing') {
          const firstLight = !this.flags.candle_lit && !this.flags.moved;
          this.flags.candle_lit = true;
          if (this.reducedMotion) {
            this.finalizeCh1MiaozhuCrackerPlacement(false);
          } else if (firstLight && this.ch1CrackersCarryStage === 'idle') {
            this.mzTripStarted = true;
            this.mzQueue = [];
            this.ch1CrackersCarryStage = 'to_altar';
            this.ch1MiaozhuActWait = 0.0;
          }
          if (firstLight) {
            this.triggerWitnessCutIn('miaozhu', '庙祝公', '金纸烧着了！快把鞭炮挪开！', 'urgent', this.npos('candle').x, 'vo_ch1_miaozhu_fire');
            this.pushStageBark('miaozhu', '唉哟，金纸着火了！', 'startled', 1.8);
            this.triggerStageBeat(this.npos('candle').x, this.npos('candle').y, 'warm', {
              flash: 'warm',
              radius: 240,
              duration: 1.25,
            });
          }
          if (this.flags.moved) {
            const prepReadyNote = this.checkCh1PrepMilestone();
            this.say(
              '庙祝公',
              `「唉哟，金纸差点又燎着！」鞭炮已挪去灯架底座石礅，烘暖的引线纸随时能燃放。${prepReadyNote}`,
            );
          } else {
            this.say(
              '庙祝公',
              '「唉哟，金纸烧起来了！挂架上的鞭炮离火太近，老汉这就摘去灯架石礅放远些！」',
            );
          }
        } else {
          this.say('阿澄', '烛焰斜向金纸，庙祝公此刻正跪在塌架旁救阿弟——先回香炉点香回到「一炷香前」。');
        }
        break;
      case 'drum':
        this.playSound('drum');
        if (this.phase === 'playing') {
          const d = Number(this.flags.drums ?? 0) + 1;
          this.flags.drums = d;
          if (d >= 3) this.fail('三下潮鼓震松主绳，原命运提前到来。');
          else this.say('阿澄', `鼓震传到灯架，主绳又松了一分——再乱敲怕要提前塌架了（已震 ${d} 记）。`);
        } else {
          this.say('阿澄', '夜雨打湿鼓面，闷响滚过坍塌的庙埕——先回香炉点香回到「一炷香前」。');
        }
        break;
      case 'flag':
        this.playNodeFx('flag');
        if (this.isCh1Aftermath()) {
          this.say('阿澄', '夜风卷着湿标旗猎猎作响，可灯架已经塌了——先回香炉点香回到「一炷香前」，方能借旗声拖住出发锣。');
          break;
        }
        this.flags.flag = true;
        {
          const ayPos = this.npcPos.ayong;
          if (ayPos) {
            requestCharFacing(this.getNpcAnim('ayong', ayPos.x, ayPos.y), -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
            this.triggerCharInteractReach('ayong', 526, 418, 'touch', 0.65);
          }
          const xyPos = this.npcPos.xiaoying;
          if (xyPos) {
            requestCharFacing(this.getNpcAnim('xiaoying', xyPos.x, xyPos.y), -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
        }
        this.pushStageBark('xiaoying', '埕西什么动静？', 'startled', 2.0);
        this.pushStageBark('ayong', '先压一压出发锣！', 'callout', 2.0);
        {
          const prepReadyNote = this.checkCh1PrepMilestone();
          this.say(
            '阿勇',
            `西侧标旗迎风猎猎，小英闻声回望埕西，神轿旁的阿勇抬手按住锣槌：「西边风紧，出发锣先缓一缓！」${prepReadyNote}`,
          );
        }
        break;
      case 'lantern': {
        const firstLantern = !this.flags.lantern;
        this.playNodeFx('lantern');
        this.flags.lantern = true;
        if (firstLantern) {
          this.audio.playClueChime();
        }
        if (this.isCh1Aftermath()) {
          this.ch1AftermathMemory.lantern = true;
          this.syncCh1DynamicGraph();
          this.say(
            '阿澄',
            '摔在湿石板上的花灯残骸微亮，刚好照见断落的主绳——断口齐整如利刃裁开，绝不是磨断的！西侧大香炉已泛起归魂微光，可直跳回香炉点香救阿弟！',
          );
          break;
        }
        this.triggerStageBeat(this.npos('lantern').x, this.npos('lantern').y, 'truth', {
          radius: 250,
          intensity: 0.42,
          letterbox: true,
          liangxiang: true,
          duration: 1.65,
        });
        if (this.ch1AftermathMemory.lantern) {
          this.say(
            '阿澄',
            '花灯亮起轻旋，暖光照清了尚未崩断的主绳——果然和坍塌残局里见到的一样，绳股早被人用利刃齐整割开大半，只剩几缕虚挂着！',
          );
        } else {
          this.say(
            '阿澄',
            '花灯亮起、缓缓旋转。灯光照清了主绳的绳结——断口齐整，纤维是被利刃齐齐割开的，绝不是磨断的。这绳……早被人割过大半。',
          );
        }
        break;
      }
      case 'beam':
        this.playNodeFx('beam');
        if (this.phase !== 'playing') {
          this.say('阿澄', '灯架已经倒塌，先附回香炉按 E 或按 F 回到「一炷香前」。');
        } else if (this.flags.armed) {
          this.guideNodeId = 'crackers';
          this.say('阿澄', '横木已经晃松到极限，不必再晃！切入灵域跳到架脚的「鞭炮串」燃放，即可安全放倒灯架。');
        } else if (this.flags.safe && this.flags.moved && (this.flags.flag || this.flags.cleared)) {
          this.flags.armed = true;
          this.guideNodeId = 'crackers';
          this.triggerStageBeat(this.npos('beam').x, this.npos('beam').y, 'crimson', {
            radius: 240,
            flash: 'crimson',
            liangxiang: true,
            duration: 1.3,
          });
          this.say('阿澄', '横木已经晃松！趁停锣清场的空隙，切入灵域跳向架脚「鞭炮串」燃放，便可受控放倒灯架。');
        } else if (this.flags.safe && this.flags.candle_lit && !this.flags.moved && (this.flags.flag || this.flags.cleared)) {
          this.say('阿澄', '庙祝公正在摘下鞭炮挪往灯架石礅——留在现实片刻等鞭炮落定，便可晃松横木！');
        } else {
          const missing: string[] = [];
          if (!this.flags.safe) missing.push('先摇签再晃神轿让阿弟离架扶轿');
          if (!this.flags.moved) {
            missing.push(
              this.flags.candle_lit
                ? '稍候庙祝公把鞭炮放到架脚石礅'
                : '去供桌烛台燎金纸让庙祝公挪鞭炮到架脚',
            );
          }
          if (!(this.flags.flag || this.flags.cleared)) missing.push('去标旗抖响停锣（或开伞借大声公清场）');
          this.remaining = Math.max(0.0, this.remaining - 15.0);
          const sh = Number(this.flags.shakes ?? 0) + 1;
          this.flags.shakes = sh;
          const nextRec = this.recommendedNodeId();
          if (nextRec && this.nodes[nextRec]) this.guideNodeId = nextRec;
          this.say('阿澄', `横木尚不能强晃（香期减十五秒）——还差：${missing.join('；')}。`);
          if (sh >= 4 || this.remaining <= 0) this.fail('反复强晃未备齐前置，灯架提前倒下。');
        }
        break;
      case 'crackers':
        if (this.isCh1Aftermath()) {
          this.playNodeFx('crackers', 'crackers', -12.0);
          this.say('阿澄', '鞭炮随塌落的竹架散在湿泥里，引线浸透夜雨——先回香炉点香回到「一炷香前」。');
          break;
        }
        if (!this.flags.fuse) {
          if (this.flags.candle_lit && this.ch1CrackersCarryStage !== 'placed') {
            this.say('阿澄', '庙祝公正在扑火摘炮挪往灯架石礅——留在现实稍候片刻，等鞭炮落定即可燃放。');
          } else {
            this.say('阿澄', '鞭炮还挂在竹架半空，引线纸也未烘暖——先借供桌烛台的火引庙祝公过来挪炮。');
          }
        } else {
          if (this.ch1CrackersCarryStage !== 'placed') {
            this.finalizeCh1MiaozhuCrackerPlacement(false);
          }
          this.playSound('crackers');
          if (this.phase === 'playing' && this.flags.armed) this.finish();
          else this.say('阿澄', '鞭炮炸响，但灯架横木尚未晃松，未能顺势放倒灯架。');
        }
        break;
      case 'loudspeaker':
        if (this.isCh1Aftermath()) {
          this.playNodeFx('loudspeaker', 'loudspeaker', -11.0);
          this.say('阿澄', '大声公浸在夜雨里滋啦嘶响——先回香炉点香回到「一炷香前」。');
          break;
        }
        if (!this.flags.umbrella) {
          this.playNodeFx('loudspeaker', 'loudspeaker', -10.0);
          this.say('阿澄', '大声公淋着夜雨受潮，滋啦作响播不出完整录音……先借油纸伞撑开替它挡雨！');
        } else {
          const firstClear = !this.flags.cleared;
          this.playNodeFx('loudspeaker');
          this.flags.cleared = true;
          if (firstClear) {
            this.triggerWitnessCutIn('xiaoying', '小英', '戏台口播起「收埕」了！先缓一缓起轿！', 'relieved', this.npos('loudspeaker').x, 'vo_ch1_xiaoying_pa');
            this.pushStageBark('xiaoying', '收埕广播响了！先缓起轿！', 'callout', 2.3);
            this.pushStageBark('miaozhu', '咦，怎播起我的收埕录音了？', 'startled', 2.2);
            this.triggerStageBeat(this.npos('loudspeaker').x, this.npos('loudspeaker').y, 'truth', {
              radius: 230,
              flash: 'celadon',
              duration: 1.25,
            });
          }
          const prepReadyNote = this.checkCh1PrepMilestone();
          let statusNote = '';
          if (prepReadyNote) {
            statusNote = prepReadyNote;
          } else if (this.flags.armed) {
            statusNote = ' 清场已妥且横木已松，跳去架脚「鞭炮串」燃放即可！';
          } else {
            const rem: string[] = [];
            if (!this.flags.safe) rem.push('阿弟离架扶轿');
            if (!this.flags.moved) rem.push(this.flags.candle_lit ? '庙祝公把鞭炮落定石礅' : '烛台引庙祝挪鞭炮');
            statusNote =
              rem.length > 0
                ? ` 埕心已暂缓清场，等备妥${rem.join('与')}便可晃松横木。`
                : ' 埕心已暂缓清场，现在去晃松「灯架横木」再燃放鞭炮即可。';
          }
          this.say(
            '庙祝公录音',
            `「收埕！闲人离埕心，夜巡暂缓！」油纸伞挡住落雨，大声公清晰放出旧录音。${statusNote}`,
          );
        }
        break;
      case 'horse': {
        const firstHorse = !this.flags.horse;
        this.playNodeFx('horse');
        this.flags.horse = true;
        if (this.isCh1Aftermath()) {
          this.ch1AftermathMemory.horse = true;
          this.syncCh1DynamicGraph();
        }
        if (firstHorse) {
          this.audio.playClueChime();
          this.triggerStageBeat(this.npos('horse').x, this.npos('horse').y - 16, 'truth', {
            radius: 195,
            flash: 'celadon',
            duration: 1.05,
          });
        }
        if (!this.isCh1Aftermath() && this.ch1AftermathMemory.horse) {
          this.say('阿澄', '就算回到了「一炷香前」，纸扎马头一松手仍执拗地转回老爷宫门……宫门后头今夜到底藏着什么？');
        } else {
          this.say('阿澄', '纸扎马头刚拨偏一寸，一松手，它竟又自己缓缓转回了老爷宫门……那里有什么？');
        }
        break;
      }
      case 'umbrella':
        if (this.isCh1Aftermath()) {
          this.playNodeFx('umbrella', 'umbrella', -12.0);
          this.say('阿澄', '灯架已塌，此刻撑伞也救不回压在架下的阿弟——先附回香炉点香回到「一炷香前」。');
          return;
        }
        if (!this.flags.umbrella) {
          this.beginCh1UmbrellaCharge('auto');
          return;
        }
        this.playNodeFx('umbrella');
        this.say('阿澄', '油纸伞已斜罩在大声公上方替它挡住夜雨——切灵域（Tab）就能跳到大声公播录音。');
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    if (this.current === 'crackers' && this.flags.fuse) {
      this.sparkPos = this.npos('crackers');
      this.sparkT = 0.0;
    }
    if (wasAnyPlaying && (this.phase === 'playing' || this.phase === 'ending')) {
      this.dispatchChapterDominoContraption(actNodeId, actSpiritWho, beforeFlagsSnap, beforeOpp2);
    }
    this.appendTip('act', '对，就是这么用物件的本事：先在灵域选好物件，Tab 回现实，按 E 动手。');
    this.saveGame();
  }

  /** Commits Miaozhu's firecracker placement onto the lamp-rack stone plinth and unlocks the Spirit-Realm tether */
  private finalizeCh1MiaozhuCrackerPlacement(playStageCue = true): void {
    if (!this.nodes.crackers) return;
    const firstPlaced = !this.flags.moved;
    this.flags.candle_lit = true;
    this.flags.moved = true;
    this.flags.fuse = true;
    this.syncCh1DynamicGraph();
    this.nodes.crackers.pos = vec2(1092, 474);
    this.ch1CrackersCarryStage = 'placed';
    this.ch1MiaozhuActWait = 0.0;
    this.mzTripStarted = true;
    if (!playStageCue || this.reducedMotion) {
      this.crackersVis = vec2(1092, 474);
      this.crackersVy = 0.0;
      this.crackersFallActive = false;
      this.crackersBounces = 0;
      this.crackersSnap = true;
      if (this.npcPos.miaozhu && this.npcPos.miaozhu.x > 820) {
        this.npcPos.miaozhu = vec2(742, 456);
      }
      this.mzQueue = [{ target: vec2(300, 450), wait: 0.0, speedScale: 1.35 }];
    } else if (firstPlaced && this.phase === 'playing') {
      const sp = this.computeSpatialAudio(1092);
      this.audio.playSpatialFx('land', -9.5, sp.pan, sp.atten, 0.03);
      this.shakeT = Math.max(this.shakeT, 0.16);
      this.pushStageBark('miaozhu', '鞭炮放石礅上了，离供火远些！', 'relieved', 2.2);
      const prepReadyNote = this.checkCh1PrepMilestone();
      if (!prepReadyNote) {
        this.fateText = '鞭炮已落架脚 · 连线贯通';
        this.fateT = 0.0;
      }
      if (this.current === 'beam' || this.current === 'candle') {
        this.say(
          '庙祝公',
          `「放这石礅上稳妥，离供桌火头远些！」鞭炮已落定灯架底座，烘暖的引线随时可燃。${prepReadyNote}`,
        );
      }
    }
  }

  /** Marks Chapter 1's 3-part safety preparation milestone (Adi safe + crackers moved + gong/courtyard held) */
  private checkCh1PrepMilestone(): string {
    if (
      this.chapter === 1 &&
      this.phase === 'playing' &&
      this.flags.safe &&
      this.flags.moved &&
      (this.flags.flag || this.flags.cleared) &&
      !this.flags.armed &&
      !this.flags.ch1_prep_noted
    ) {
      this.flags.ch1_prep_noted = true;
      this.fateTimelineStampT.ch1_prep = 0.0;
      this.fateText = '三项备齐 · 可晃横木';
      this.fateT = 0.0;
      this.guideNodeId = 'beam';
      this.audio.playClueChime();
      return ' 阿弟离了险地、鞭炮到了架脚、埕心也已暂缓清场——三项皆妥，去晃松「灯架横木」吧！';
    }
    return '';
  }

  private resetCh1CollapsePhysics(): void {
    this.ch1CollapseT = -1.0;
    this.ch1CollapseBuriesAdi = false;
    this.ch1CollapseImpactDone = false;
    this.ch1CollapseStage = 0;
    this.ch1Shards = [];
    this.ch1DustPuffs = [];
    this.ch1ShakeX = 0.0;
    this.ch1ShakeY = 0.0;
    this.ch1ShakeAmp = 0.0;
    this.ch1ShakeDecay = 6.0;
    this.ch1ShakePhase = 0.0;
  }

  /** Pre-seeds the settled collapsed bamboo wreckage & buried Adi for Ch1's Ghost-Trick aftermath before lighting incense */
  private seedCh1AftermathScene(): void {
    this.resetCh1CollapsePhysics();
    this.ch1CollapseT = 1.85;
    this.ch1CollapseBuriesAdi = true;
    this.ch1CollapseImpactDone = true;
    this.ch1CollapseStage = 4;
    const hash = (i: number, salt: number) => {
      const s = Math.sin(i * 127.1 + salt * 311.7 + 19.3) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < 14; i++) {
      const r1 = hash(i, 1);
      const r2 = hash(i, 2);
      const kind: Ch1BambooShard['kind'] =
        i < 5 ? 'bamboo' : i < 10 ? 'splinter' : i < 12 ? 'cloth' : 'hemp';
      const floorY = 562 + r2 * 14;
      this.ch1Shards.push({
        x: 896 + r1 * 246,
        y: floorY,
        vx: 0,
        vy: 0,
        rot: (r2 - 0.5) * 0.58,
        vr: 0,
        len: kind === 'bamboo' ? 28 + r1 * 26 : kind === 'cloth' ? 20 + r1 * 14 : 11 + r2 * 10,
        thick: kind === 'bamboo' ? 5.0 + r2 * 2.0 : kind === 'cloth' ? 8.0 + r2 * 3.5 : 2.0 + r1 * 1.1,
        kind,
        bounces: 3,
        floorY,
        alpha: 0.92,
      });
    }
  }

  private triggerCh1ShakeImpulse(amp: number, decay: number): void {
    if (this.reducedMotion) return;
    this.ch1ShakeAmp = Math.min(22.0, Math.max(this.ch1ShakeAmp * 0.55 + amp, amp));
    this.ch1ShakeDecay = decay;
  }

  private spawnCh1CollapseWave(stage: 1 | 2 | 3 | 4): void {
    const hash = (i: number, salt: number) => {
      const s = Math.sin(i * 127.1 + salt * 311.7 + stage * 73.3) * 43758.5453;
      return s - Math.floor(s);
    };
    if (stage === 1) {
      // Wave 1: Sabotaged hemp sling snaps at the right stone pillar
      this.triggerCh1ShakeImpulse(4.4, 13.0);
      for (let i = 0; i < 6; i++) {
        const r1 = hash(i, 1);
        const r2 = hash(i, 2);
        this.ch1Shards.push({
          x: 1114 + (r1 - 0.5) * 14,
          y: 282 + (r2 - 0.5) * 26,
          vx: -65 - r1 * 135,
          vy: -40 + r2 * 95,
          rot: r1 * Math.PI,
          vr: (r2 - 0.5) * 15,
          len: i % 2 === 0 ? 18 + r1 * 12 : 10 + r2 * 8,
          thick: i % 2 === 0 ? 2.2 : 1.7,
          kind: i % 3 === 0 ? 'splinter' : 'hemp',
          bounces: 0,
          floorY: 564 + r2 * 12,
          alpha: 1.0,
        });
      }
      for (let i = 0; i < 4; i++) {
        const r1 = hash(i, 5);
        this.ch1DustPuffs.push({
          x: 1112 + (r1 - 0.5) * 16,
          y: 288 + i * 7,
          vx: -24 - r1 * 38,
          vy: 10 + r1 * 18,
          r: 8,
          maxR: 26 + r1 * 14,
          age: 0,
          life: 0.72 + r1 * 0.28,
          baseAlpha: 0.24,
          warm: false,
        });
      }
    } else if (stage === 2) {
      // Wave 2: Left 3D bamboo scaffolding pier buckles & shatters mid-air
      this.triggerCh1ShakeImpulse(7.8, 10.5);
      this.playSound('beam');
      for (let i = 0; i < 11; i++) {
        const r1 = hash(i, 11);
        const r2 = hash(i, 12);
        const isPole = i < 5;
        this.ch1Shards.push({
          x: 882 + (r1 - 0.5) * 44,
          y: 448 + r2 * 64,
          vx: (r1 - 0.35) * 250,
          vy: -135 - r2 * 145,
          rot: r1 * Math.PI,
          vr: (r2 - 0.5) * 16,
          len: isPole ? 30 + r1 * 26 : 11 + r2 * 12,
          thick: isPole ? 5.2 + r2 * 2.0 : 2.1 + r1 * 1.2,
          kind: isPole ? 'bamboo' : 'splinter',
          bounces: 0,
          floorY: 563 + r2 * 14,
          alpha: 1.0,
        });
      }
      for (let i = 0; i < 6; i++) {
        const r1 = hash(i, 16);
        this.ch1DustPuffs.push({
          x: 892 + (r1 - 0.5) * 34,
          y: 492 + (hash(i, 17) - 0.5) * 22,
          vx: (r1 - 0.5) * 95,
          vy: -18 - r1 * 32,
          r: 12,
          maxR: 36 + r1 * 18,
          age: 0,
          life: 0.92 + r1 * 0.34,
          baseAlpha: 0.28,
          warm: false,
        });
      }
    } else if (stage === 3) {
      // Wave 3: Heavy lower bamboo truss slams onto the courtyard / pins Adi
      this.ch1CollapseImpactDone = true;
      this.triggerCh1ShakeImpulse(16.5, 5.2);
      this.startShake();
      this.audio.playBoom(0.42, 1.0);
      this.triggerHaptic([42, 18, 30, 14, 18]);
      if (this.phase === 'failure') {
        this.audio.playFx('rewind', -6.0);
      }
      for (let i = 0; i < 16; i++) {
        const r1 = hash(i, 21);
        const r2 = hash(i, 22);
        const dir = i % 2 === 0 ? -1 : 1;
        const kind: Ch1BambooShard['kind'] =
          i < 6 ? 'bamboo' : i < 11 ? 'splinter' : i < 14 ? 'cloth' : 'hemp';
        this.ch1Shards.push({
          x: 1018 + (r1 - 0.5) * 210,
          y: 540 + (r2 - 0.5) * 24,
          vx: dir * (70 + r1 * 195),
          vy: -(115 + r2 * 205),
          rot: r1 * Math.PI,
          vr: dir * (5.5 + r2 * 11),
          len:
            kind === 'bamboo'
              ? 28 + r1 * 30
              : kind === 'cloth'
                ? 22 + r1 * 16
                : 10 + r2 * 12,
          thick:
            kind === 'bamboo'
              ? 5.0 + r2 * 2.2
              : kind === 'cloth'
                ? 8.5 + r2 * 4.0
                : 2.0 + r1 * 1.1,
          kind,
          bounces: 0,
          floorY: 562 + r2 * 15,
          alpha: 1.0,
        });
      }
      // Dense radial billowing impact dust wave rolling outward along the wet flagstones
      for (let i = 0; i < 20; i++) {
        const r1 = hash(i, 27);
        const r2 = hash(i, 28);
        const dir = i % 2 === 0 ? -1 : 1;
        this.ch1DustPuffs.push({
          x: 1016 + (r1 - 0.5) * 185,
          y: 560 + (r2 - 0.5) * 12,
          vx: dir * (65 + r1 * 185),
          vy: -(22 + r2 * 64),
          r: 14 + r2 * 10,
          maxR: 46 + r1 * 34,
          age: 0,
          life: 1.35 + r2 * 0.75,
          baseAlpha: 0.34 + r1 * 0.14,
          warm: i % 5 === 0,
        });
      }
    } else if (stage === 4) {
      // Wave 4: Upper three-peak scalloped flower-plaque crest crashes down as secondary layer
      this.triggerCh1ShakeImpulse(8.4, 7.2);
      this.audio.playBoom(0.26, 0.55);
      for (let i = 0; i < 8; i++) {
        const r1 = hash(i, 31);
        const r2 = hash(i, 32);
        const dir = i % 2 === 0 ? -1 : 1;
        const isCloth = i % 3 === 0;
        this.ch1Shards.push({
          x: 1022 + (r1 - 0.5) * 170,
          y: 518 + (r2 - 0.5) * 20,
          vx: dir * (45 + r1 * 125),
          vy: -(70 + r2 * 125),
          rot: r1 * Math.PI,
          vr: dir * (4.0 + r2 * 8.5),
          len: isCloth ? 24 + r1 * 14 : 14 + r2 * 16,
          thick: isCloth ? 9.0 + r2 * 3.5 : 3.2 + r1 * 1.6,
          kind: isCloth ? 'cloth' : 'splinter',
          bounces: 0,
          floorY: 564 + r2 * 13,
          alpha: 1.0,
        });
      }
      for (let i = 0; i < 12; i++) {
        const r1 = hash(i, 37);
        const r2 = hash(i, 38);
        const dir = i % 2 === 0 ? -1 : 1;
        this.ch1DustPuffs.push({
          x: 1020 + (r1 - 0.5) * 160,
          y: 546 + (r2 - 0.5) * 18,
          vx: dir * (35 + r1 * 105),
          vy: -(32 + r2 * 48),
          r: 16 + r2 * 8,
          maxR: 48 + r1 * 28,
          age: 0,
          life: 1.55 + r2 * 0.75,
          baseAlpha: 0.28 + r1 * 0.1,
          warm: i % 4 === 0,
        });
      }
    }
  }

  private seedCh1ReducedMotionDebris(): void {
    this.ch1Shards = [
      { x: 938, y: 569, vx: 0, vy: 0, rot: -0.18, vr: 0, len: 42, thick: 6.2, kind: 'bamboo', bounces: 2, floorY: 569, alpha: 1 },
      { x: 1068, y: 572, vx: 0, vy: 0, rot: 0.22, vr: 0, len: 38, thick: 5.8, kind: 'bamboo', bounces: 2, floorY: 572, alpha: 1 },
      { x: 992, y: 566, vx: 0, vy: 0, rot: 0.42, vr: 0, len: 26, thick: 9.5, kind: 'cloth', bounces: 2, floorY: 566, alpha: 1 },
      { x: 1118, y: 571, vx: 0, vy: 0, rot: -0.35, vr: 0, len: 18, thick: 2.6, kind: 'splinter', bounces: 2, floorY: 571, alpha: 1 },
    ];
    this.ch1DustPuffs = [];
  }

  private stepCh1CollapsePhysics(dt: number): void {
    if (this.reducedMotion) {
      this.ch1CollapseT = Math.max(this.ch1CollapseT, 1.45);
      this.ch1ShakeX = 0;
      this.ch1ShakeY = 0;
      this.ch1ShakeAmp = 0;
      return;
    }

    this.ch1CollapseT += dt;
    if (this.ch1CollapseStage < 1 && this.ch1CollapseT >= 0.0) {
      this.ch1CollapseStage = 1;
      this.spawnCh1CollapseWave(1);
    }
    if (this.ch1CollapseStage < 2 && this.ch1CollapseT >= 0.22) {
      this.ch1CollapseStage = 2;
      this.spawnCh1CollapseWave(2);
    }
    if (this.ch1CollapseStage < 3 && this.ch1CollapseT >= 0.45) {
      this.ch1CollapseStage = 3;
      this.spawnCh1CollapseWave(3);
    }
    if (this.ch1CollapseStage < 4 && this.ch1CollapseT >= 0.6) {
      this.ch1CollapseStage = 4;
      this.spawnCh1CollapseWave(4);
    }

    // Damped harmonic seismic camera shake (`抖动衰减`)
    if (this.ch1ShakeAmp > 0.05) {
      this.ch1ShakePhase += dt * 52.0;
      this.ch1ShakeAmp *= Math.exp(-this.ch1ShakeDecay * dt);
      if (this.ch1ShakeAmp < 0.05) {
        this.ch1ShakeAmp = 0;
        this.ch1ShakeX = 0;
        this.ch1ShakeY = 0;
      } else {
        this.ch1ShakeX = Math.sin(this.ch1ShakePhase * 1.13) * this.ch1ShakeAmp * 0.76;
        this.ch1ShakeY = Math.cos(this.ch1ShakePhase * 0.91) * this.ch1ShakeAmp;
      }
    } else {
      this.ch1ShakeX = 0;
      this.ch1ShakeY = 0;
    }

    // Rigid-body shard physics with gravity, drag, floor bounce restitution, and sliding settlement
    for (const s of this.ch1Shards) {
      if (s.bounces >= 2 && Math.abs(s.vy) < 28 && s.y >= s.floorY - 0.5) {
        s.y = s.floorY;
        s.vy = 0;
        s.vx *= Math.exp(-9.0 * dt);
        s.vr *= Math.exp(-10.0 * dt);
        s.x += s.vx * dt;
        s.rot += s.vr * dt;
        continue;
      }
      const grav = s.kind === 'cloth' ? 430 : s.kind === 'hemp' ? 700 : 1260;
      const drag = s.kind === 'cloth' ? 2.4 : s.kind === 'hemp' ? 1.2 : 0.35;
      s.vy += grav * dt;
      s.vx *= Math.exp(-drag * dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      if (s.y >= s.floorY) {
        s.y = s.floorY;
        const rest =
          s.kind === 'bamboo' ? 0.31 : s.kind === 'splinter' ? 0.38 : s.kind === 'hemp' ? 0.14 : 0.08;
        s.vy = -Math.abs(s.vy) * rest;
        s.vx *= 0.62;
        s.vr *= 0.45;
        s.bounces += 1;
      }
    }

    // Aerodynamic billowing dust plumes with radial drag & gentle updraft curl
    for (let i = this.ch1DustPuffs.length - 1; i >= 0; i--) {
      const p = this.ch1DustPuffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.ch1DustPuffs.splice(i, 1);
        continue;
      }
      p.vx *= Math.exp(-2.65 * dt);
      p.vy = lerp(p.vy, -18.0, 1 - Math.exp(-2.2 * dt));
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r = lerp(p.r, p.maxR, 1 - Math.exp(-3.4 * dt));
    }
  }

  public fail(reason: string): void {
    this.phase = 'failure';
    if (this.chapter === 1) {
      if (this.ch1RewindT >= 0.0) {
        this.ch1RewindT = -1.0;
        this.ch1RetryFastRewind = false;
        this.applyCh1PreAccidentNpcStaging();
      }
      this.spirit = false;
      this.ch1AdiReturningToRack = false;
      this.failureDuration = 4.6;
      this.failureWait = 4.6;
      this.resetCh1CollapsePhysics();
      this.ch1CollapseBuriesAdi = !Boolean(this.flags.safe);
      this.ch1CollapseT = this.reducedMotion ? 1.45 : 0.0;
      this.ch1CollapseImpactDone = this.reducedMotion;
      this.stageDirector.barks = [];
      this.audio.playObjectFoley('rope');
      this.playSound('beam');
      this.mzQueue = [];
      for (const cid of ['xiaoying', 'ayong', 'miaozhu'] as const) {
        this.npcWalking[cid] = false;
        delete this.npcPaths[cid];
        delete this.npcPathDest[cid];
        const p = this.npcPos[cid];
        if (p) {
          const crashDir: 1 | -1 = 1055 >= p.x ? 1 : -1;
          requestCharFacing(this.getNpcAnim(cid, p.x, p.y), crashDir, {
            urgent: true,
            reducedMotion: this.reducedMotion,
          });
        }
      }
      if (this.ch1CollapseBuriesAdi) {
        this.triggerCharDramaticPose('xiaoying', 'startle-recoil', {
          intensity: 1.25,
          duration: 0.72,
          dir: 1,
        });
        this.triggerCharDramaticPose('ayong', 'startle-recoil', {
          intensity: 1.18,
          duration: 0.76,
          dir: 1,
        });
        this.triggerCharDramaticPose('miaozhu', 'startle-recoil', {
          intensity: 1.15,
          duration: 0.85,
          dir: 1,
        });
        this.pushStageBark('xiaoying', '阿弟！！快搭把手抬竹架！', 'startled', 4.0);
        this.pushStageBark('ayong', '阿弟！撑住，我来抬横梁！', 'startled', 4.0);
        this.pushStageBark('miaozhu', '阿弟！莫慌，阿伯来了！', 'startled', 4.0);
      } else if (!this.reducedMotion) {
        this.triggerCharDramaticPose('xiaoying', 'startle-recoil', {
          intensity: 0.88,
          duration: 0.68,
          dir: 1,
        });
        this.triggerCharDramaticPose('ayong', 'startle-recoil', {
          intensity: 0.82,
          duration: 0.68,
          dir: 1,
        });
        this.triggerCharDramaticPose('miaozhu', 'startle-recoil', {
          intensity: 0.82,
          duration: 0.72,
          dir: 1,
        });
        const ayFailAnim = this.npcAnim.ayong;
        if (ayFailAnim) {
          ayFailAnim.holdPalanquinBrace = Math.max(ayFailAnim.holdPalanquinBrace ?? 0, 0.72);
        }
      }
      if (this.reducedMotion) {
        this.ch1CollapseStage = 4;
        this.seedCh1ReducedMotionDebris();
        if (this.ch1CollapseBuriesAdi) {
          this.applyCh1AftermathNpcStaging();
        }
        this.audio.playBoom(0.42, 1.0);
        this.audio.playFx('rewind', -6.0);
      } else {
        this.ch1CollapseStage = 1;
        this.spawnCh1CollapseWave(1);
      }
      this.triggerHaptic([14, 18, 14]);
      this.notify();
    } else {
      this.failureDuration = 5.0;
      this.failureWait = 5.0;
      this.audio.playFx('rewind');
    }
    if (this.flags.safe) {
      this.say('阿澄', `${reason} 阿弟已经扶轿离开落点，但未能完成安全放倒的闭环。回到香点，仍需烛台、停锣或清场，再晃横木燃放。`);
    } else {
      this.say('阿弟的亡魂', `${reason} 哥，签筒能叫我离架，神轿能留住我。烛台会让爷爷挪鞭炮。再来一次吧……`);
    }
  }

  public retry(): void {
    this.runRetries += 1;
    this.onRetryUsed?.(this.chapter);
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.npcReact = {};
    this.pendingReactionWaves.length = 0;
    this.pendingPropChains.length = 0;
    resetDominoContraptionState(this.dominoState, false);
    this.failureDramaT = -1.0;
    this.failureCallout = '';
    this.pendingTimelineRewindId = '';
    this.pendingTimelineRewindLeft = 0.0;
    this.activeHeartWhisper = null;
    this.fateRewriteCeremony = null;
    this.rekindleT = this.reducedMotion ? -1.0 : 0.0;
    this.audio.playIncenseRekindle();
    this.triggerHaptic([12, 24, 14]);
    if (this.chapter === 8) {
      this.retry6();
      return;
    }
    if (this.chapter === 7) {
      this.retry7Fb();
      return;
    }
    if (this.chapter === 6) {
      this.retry6Dual();
      return;
    }
    if (this.chapter === 5) {
      this.retry5();
      return;
    }
    if (this.chapter === 4) {
      this.retry4();
      return;
    }
    if (this.chapter === 3) {
      this.retry3();
      return;
    }
    if (this.chapter === 2) {
      this.retry2();
      return;
    }
    const wasSafe = Boolean(this.flags.safe);
    this.startGame(true);
    this.phase = 'explore';
    this.startIncense();
    this.spirit = true;
    if (wasSafe) {
      this.ch1RewindT = -1.0;
      this.ch1RetryFastRewind = false;
      this.resetCh1CollapsePhysics();
      this.flags.pickup = true;
      this.flags.update1 = true;
      this.flags.safe = true;
      this.flags.update2 = true;
      this.flags.second_bell = true;
      this.seenUpdate1 = true;
      this.seenUpdate2 = true;
      this.pickupLeft = 0.0;
      this.ch1AdiReturningToRack = false;
      this.current = 'palanquin';
      this.prevCurrent = 'palanquin';
      this.remaining = 180.0;
      this.npcPos.adi = this.adiCenter();
      this.applyCh1PreAccidentNpcStaging();
      this.snapAdiHoldPalanquinPose(-1);
      this.saveGame();
      this.say('阿澄', '回到「命运更新②」之后——阿弟已安全扶轿，不必重救。只需烛台挪鞭炮、标旗或大声公清场，再晃横木燃放。');
    } else {
      if (!this.reducedMotion) {
        this.ch1RetryFastRewind = true;
      }
      this.say('阿澄', '香刚点燃，时间退回一炷香前。先看签筒，再听轿铃；架脚的鞭炮，要等烛台引来庙祝公。');
    }
  }

  public finish(): void {
    if (this.chapter === 1 && this.ch1RewindT >= 0.0) {
      this.ch1RewindT = -1.0;
      this.ch1RetryFastRewind = false;
    }
    this.spirit = false;
    this.ch1AdiReturningToRack = false;
    this.clearSave();
    this.endingT = 0.0;
    this.resetCh1CollapsePhysics();
    this.ch1CollapseBuriesAdi = false;
    this.ch1CollapseT = this.reducedMotion ? 1.45 : 0.0;
    this.ch1CollapseImpactDone = this.reducedMotion;
    this.stageDirector.barks = [];
    this.audio.playObjectFoley('rope');
    this.mzQueue = [];
    for (const cid of ['xiaoying', 'ayong', 'miaozhu'] as const) {
      this.npcWalking[cid] = false;
      delete this.npcPaths[cid];
      delete this.npcPathDest[cid];
      const p = this.npcPos[cid];
      if (p) {
        const crashDir: 1 | -1 = 1055 >= p.x ? 1 : -1;
        requestCharFacing(this.getNpcAnim(cid, p.x, p.y), crashDir, {
          urgent: true,
          reducedMotion: this.reducedMotion,
        });
      }
    }
    if (!this.reducedMotion) {
      this.triggerCharDramaticPose('xiaoying', 'startle-recoil', {
        intensity: 0.85,
        duration: 0.65,
        dir: 1,
      });
      this.triggerCharDramaticPose('ayong', 'startle-recoil', {
        intensity: 0.78,
        duration: 0.64,
        dir: 1,
      });
      this.triggerCharDramaticPose('miaozhu', 'startle-recoil', {
        intensity: 0.8,
        duration: 0.7,
        dir: 1,
      });
      const ayEndAnim = this.npcAnim.ayong;
      if (ayEndAnim) {
        ayEndAnim.holdPalanquinBrace = Math.max(ayEndAnim.holdPalanquinBrace ?? 0, 0.72);
      }
      this.pushStageBark('adi', '若我还在下头……', 'startled', 3.2);
      this.pushStageBark('ayong', '阿弟扶稳轿杠！整座竹架全塌了！', 'startled', 3.2);
      this.pushStageBark('xiaoying', '空埕落架！幸好没人站底下！', 'relieved', 3.2);
    }
    if (this.reducedMotion) {
      this.ch1CollapseStage = 4;
      this.seedCh1ReducedMotionDebris();
      this.startShake();
      this.audio.playBoom(0.42, 1.0);
    } else {
      this.ch1CollapseStage = 1;
      this.spawnCh1CollapseWave(1);
    }
    this.hookBellDone = false;
    this.ch1EndingBeat = 1;
    this.endingBeat = 1;
    this.endingDuration = 3.6;
    this.phase = 'ending';
    this.current = 'lantern';
    this.flags.ending = true;
    if (!this.reducedMotion) {
      this.triggerCameraFocus(1018, 490, 0.032, 1.15);
    }
    this.say(
      '阿澄',
      '鞭炮炸响，整座竹灯架轰然砸进空无一人的石埕积水里——阿弟把湿竹签死死贴在心口，顶在我的前杠位上倒吸一口凉气：「方才若我还在下头……」阿勇拍稳轿杠沉声高喝：「埕心无伤，莫误了替阿澄走通老路的吉时——起轿出宫门，进溪尾老街！」我望着弟弟紧绷的肩膀只当他在替亡兄尽孝，忙随神轿一并飘出宫门。',
    );
    this.completeDialogue();
    this.playSound('bell');
  }

  // ================= Chapter 2 =================
  private resetCh2CollapsePhysics(): void {
    this.ch2CollapseT = -1.0;
    this.ch2CollapseKind = '';
    this.ch2FlagReturnWarned = false;
    this.ch2XiaoyingReturning = false;
    this.ch2EndingBeat = 0;
  }

  private syncCh2DynamicGraph(): void {
    if (this.chapter !== 2) return;
    this.graph = cloneGraph(CH2_GRAPH);
    const link = (a: string, b: string) => {
      if (!this.nodes[a] || !this.nodes[b]) return;
      this.graph[a] = this.graph[a] ?? [];
      if (!this.graph[a].includes(b)) this.graph[a].push(b);
      this.graph[b] = this.graph[b] ?? [];
      if (!this.graph[b].includes(a)) this.graph[b].push(a);
    };
    if (this.flags.umbrella) {
      link('umbrella', 'minisedan');
    }
    if (this.flags.spirit_cornered || this.flags.sedan_unveiled) {
      link('minisedan', 'drum');
      link('minisedan', 'gong');
    }
    this.syncMobileVesselGraphLinks();
    this.syncMidAirVesselGraphLinks();
  }

  private findCh2ScareNode(): string {
    if (this.oppPos === '' || this.flags.spirit_cornered) return '';
    const adj = this.graph[this.oppPos] ?? [];
    const soundOrder = this.flags.crackers_used
      ? ['flag', 'gong', 'drum']
      : ['crackers', 'flag', 'gong', 'drum'];
    for (const sid of soundOrder) {
      if (adj.includes(sid) && sid !== this.oppPos) return sid;
    }
    return 'paperfig';
  }

  public startChapter2(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 2;
    this.preloadChapter(2);
    this.triggerChapterTransition(2);
    this.nodes = cloneNodes(CH2_NODES);
    this.graph = cloneGraph(CH2_GRAPH);
    this.phase = 'tutorial';
    this.current = 'palanquin';
    this.prevCurrent = 'palanquin';
    this.spirit = true;
    this.flags = {};
    this.remaining = 300.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.resetCh1CollapsePhysics();
    this.resetCh2CollapsePhysics();
    this.hookBellDone = false;
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.clean = {};
    this.oppPos = 'gong';
    this.oppIdx = 1;
    this.oppTimer = 45.0;
    this.windowLeft = 0.0;
    this.sedanStay = 0.0;
    this.sedanAttempts = 0;
    resetStageRoutineDirectorState(this.stageRoutineState);
    this.npcPos = {
      adi: vec2(1606, 455),
      miaozhu: vec2(136, 468),
      xiaoying: vec2(715, 466),
      lianshen: vec2(878, 462),
      ayong: vec2(1825, 455),
      xishu: vec2(1122, 465),
    };
    this.npcWalking = {};
    this.npcRoutineWalking = {};
    this.injectMobileVesselNode();
    this.syncCh2DynamicGraph();
    this.resetPalanquinHoldPhysics();
    this.snapAdiHoldPalanquinPose(1);
    const goalCam2 = clamp(this.npos('palanquin').x - 640.0, 0.0, 1280.0);
    if (this.reducedMotion) {
      this.camX = goalCam2;
      this.ch2IntroPanT = -1.0;
    } else {
      this.ch2IntroPanFromX = 120.0;
      this.camX = this.ch2IntroPanFromX;
      this.ch2IntroPanT = 0.0;
    }
    this.say(
      '阿勇',
      '宫埕虽虚惊一场，今晚重走老路过桥入西巷的香火路可耽搁不得！前头大老爷神轿已抵东头石桥口候着三通起轿鼓，阿弟揣紧竹签咬牙顶在他哥的前杠位上，后阵小英还在街西顺兴茶铺前领英歌——邪了，中街纸扎铺外的浅水洼上怎凭空停着一顶底篾不湿、死帘紧封的旧纸小轿，廊边纸扎人的头还直勾勾扭向街东？',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的物件，就能附过去。');
    this.startAmbience();
  }

  private cornerSpiritInSedan(viaSealFlush = false): void {
    this.oppPos = 'minisedan';
    this.oppTimer = 999.0;
    this.flags.spirit_cornered = true;
    this.flags.update2 = true;
    this.seenUpdate2 = true;
    this.fateTimelineStampT.ch2_u2 = 0.0;
    this.guideNodeId = 'minisedan';
    this.syncCh2DynamicGraph();
    this.audio.playClueChime();
    if (this.nodes.minisedan) {
      const ms = this.npos('minisedan');
      this.triggerOffscreenPiP(
        ms.x,
        ms.y,
        '浅洼急步归位 · 投回旧纸小轿',
        '执念归轿',
        { duration: 1.75, focusNodeId: 'minisedan' },
      );
    }
    this.triggerWitnessCutIn(
      'xishu',
      '细叔',
      '邪门了！浅水洼里一串急水纹蹿进轿底，死封的纸轿帘自己松开乱颤了！',
      'startled',
      this.npos('minisedan').x,
      'vo_ch2_xishu_ripple',
    );
    this.pushStageBark('xishu', '咦？！浅水洼水纹一收，死封的纸轿帘自己松开了！', 'startled', 2.3);
    this.triggerStageBeat(this.npos(this.current).x, this.npos(this.current).y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'crimson',
      duration: 1.5,
    });
    this.say(
      '阿澄',
      viaSealFlush
        ? '茶铺危檐既安，街东惊音已过——青石板浅水洼里忽见一串急促草鞋水纹逆雨奔回，一头钻进那顶干爽的旧纸小轿！死封的轿帘随之松动轻颤，快顺灵丝附进小轿掀帘验看它究竟护着什么！'
        : '西边危檐既稳、东头响器再唤，青石板浅水洼里一串无形草鞋水纹急奔而回，缠着器物拦队的红纸残魂终于清醒归入旧纸小轿！死封的轿帘已经松开，快顺灵丝附进小轿掀帘验看真情！',
    );
  }

  private sealCh2WestArcade(via: 'teasign' | 'umbrella'): void {
    const newlySpottedCut = !this.flags.sign_seen;
    this.flags.sign_seen = true;
    if (newlySpottedCut) this.audio.playClueChime();
    const firstSeal = !this.flags.west_sealed;
    this.flags.west_sealed = true;
    this.flags.xiaoying_safe = true;
    if (via === 'umbrella') {
      this.flags.umbrella = true;
    }
    if (firstSeal) {
      this.fateTimelineStampT.ch2_u1 = 0.0;
    }
    this.syncCh2DynamicGraph();
    this.pushStageBark('xiaoying', '茶幌绳有快刀割口！我去前头给勇哥报信！', 'startled', 2.2);

    // If the protective spirit had rushed to the hazardous teahouse eaves earlier, stabilizing the eaves lets it return east!
    if (this.oppPos === 'teasign' || this.oppPos === 'umbrella') {
      if (Number(this.flags.east_drives ?? 0) >= 1 || Number(this.flags.scare_count ?? 0) >= 2) {
        this.cornerSpiritInSedan(true);
        return;
      }
      this.oppPos = 'gong';
      this.oppIdx = 1;
      this.oppTimer = 45.0;
      this.flags.east_drives = 1;
      const gp = this.npos('gong');
      this.triggerOffscreenPiP(gp.x, gp.y, '危檐已稳 · 残魂折返开道锣', '稳檐定魂', {
        duration: 1.65,
        focusNodeId: 'gong',
      });
      this.say(
        '阿澄',
        via === 'teasign'
          ? '顺兴厚布茶幌沉沉放落挂稳下沿铁钩，卸去了断绳受力；小英惊见悬绳上的快刀割口，赶忙跑去街东报信！方才扑来护檐的红纸残魂见险情已除，踏过石板浅水洼折返街东开道锣继续拦队——再借响器唤醒它一记，就能引它归入旧纸小轿！'
          : '油纸伞在廊口迎风撑开挡住穿堂急风，小英闻声抬头瞥见茶幌悬绳上的快刀割口，连忙顺手将茶幌下索扣稳廊柱铁环卸力，转身奔去街东报信！扑来护檐的红纸残魂见茶铺已安，折返街东开道锣——再借响器唤醒它一记，就能引它归入旧纸小轿！',
      );
      return;
    }

    this.triggerStageBeat(this.npos(via).x, this.npos(via).y, 'warm', {
      radius: 235,
      liangxiang: firstSeal,
      duration: 1.3,
    });
    this.say(
      '阿澄',
      via === 'teasign'
        ? '顺手放落厚布茶幌挂稳下沿铁钩卸力——悬绳上赫然留着快刀新裁的齐整割口，小英瞧见异状连忙赶去街东神轿旁报信。如今茶铺危檐已稳，不再发出裂麻声牵动残魂分神；顺着纸扎人目光东进，借鞭炮、标旗或锣鼓唤醒红纸残魂归入旧纸小轿吧！'
        : '油纸伞在廊口迎风撑开挡住吹晃招牌的穿堂急风，小英闻声抬头瞥见茶幌悬绳上的快刀割口，当即把茶幌下索扣死在廊柱铁环上稳住危檐，急忙赶去神轿旁报信。如今茶铺悬绳已稳、不再牵动残魂分神；顺灵丝东进，借鞭炮、标旗或锣鼓唤醒红纸残魂归入旧纸小轿吧！',
    );
  }

  public startIncense2(): void {
    const keepSignSeen = Boolean(this.flags.sign_seen);
    const keepSedanChecked = Boolean(this.flags.sedan_checked);
    this.cancelIntroPan();
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.phase = 'playing';
    this.spirit = false;
    this.current = 'censer';
    this.prevCurrent = 'censer';
    this.nodes = cloneNodes(CH2_NODES);
    this.graph = cloneGraph(CH2_GRAPH);
    this.remaining = 300.0;
    this.flags = {};
    if (keepSignSeen) this.flags.sign_seen = true;
    if (keepSedanChecked) this.flags.sedan_checked = true;
    this.clean = {};
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.resetCh2CollapsePhysics();
    resetStageRoutineDirectorState(this.stageRoutineState);
    this.oppPos = 'palanquin';
    this.oppIdx = 0;
    this.oppTimer = 45.0;
    this.windowLeft = 0.0;
    this.sedanStay = 0.0;
    this.sedanAttempts = 0;
    this.npcPos = {
      adi: vec2(1606, 455),
      miaozhu: vec2(136, 468),
      xiaoying: vec2(715, 466),
      lianshen: vec2(878, 462),
      ayong: vec2(1825, 455),
      xishu: vec2(1122, 465),
    };
    this.npcWalking = {};
    this.npcRoutineWalking = {};
    resetMobileVesselRuntimeState(this.mobileVesselState);
    this.injectMobileVesselNode();
    this.syncCh2DynamicGraph();
    this.guideNodeId = 'vat';
    this.say(
      '庙祝公',
      '今晚营老爷重开老路过街上桥，老汉赶在街西土地公炉续上这第二炷过境接火香；前头神轿已在东头石桥口候着三通起轿鼓……糟了，顺兴茶铺招牌的悬绳在穿堂风里吱呀欲断，莲婶却还站在危檐正底下守铺迎神；街东响器似被一缕急切旧魂死死缠着，纸扎铺外浅水洼上那顶干爽死封的小轿更透着蹊跷——先借茶铺外的石榴花净水缸把莲婶引离危檐，莫让队伍不明不白起轿上桥！',
    );
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private oppAdvance(): void {
    if (this.flags.spirit_cornered) {
      this.oppPos = 'minisedan';
      return;
    }
    for (let step = 0; step < this.oppSeq.length; step++) {
      this.oppIdx = (this.oppIdx + 1) % this.oppSeq.length;
      const st = this.oppSeq[this.oppIdx];
      if (this.clean[st] || st === 'minisedan') continue;
      this.oppPos = st;
      this.oppTimer = 45.0;
      if (st === this.current && this.phase === 'playing') this.squeezeOut();
      return;
    }
    if (this.flags.west_sealed) {
      this.cornerSpiritInSedan();
    } else {
      this.oppPos = 'teasign';
      this.oppTimer = 45.0;
    }
  }

  private squeezeOut(): void {
    let dest = this.prevCurrent;
    if (dest === this.oppPos || dest === '' || dest === this.current) dest = 'paperfig';
    this.current = dest;
    this.remaining = Math.max(0.0, this.remaining - 10.0);
    this.sedanStay = 0.0;
    this.audio.playFx('rewind', -9.0);
    this.say(
      '阿澄',
      '器物里猛地一震——那缕急着压住响器阻拦上桥的红纸残魂神智混沌、不分敌我，一股执念将我震了出来，香火也矮了一截。顺着纸扎人目光找准它，借相邻标旗、鞭炮或锣鼓唤醒它归入旧纸小轿！',
    );
    this.saveGame();
  }

  private tryScare(): boolean {
    if (
      this.flags.spirit_cornered ||
      this.oppPos === '' ||
      !this.canAcousticReach(this.current, this.oppPos)
    ) {
      return false;
    }
    const from = this.oppPos;
    const prevScares = Number(this.flags.scare_count ?? 0);
    this.flags.scare_count = prevScares + 1;
    this.flags.update1 = true;
    this.flags.scare_done = true;
    this.seenUpdate1 = true;
    this.bumpBehavior('drive');

    // If the teahouse hazardous eave is NOT stabilized yet, the startled protective spirit hears the fraying rope and rushes west to guard it!
    if (!this.flags.west_sealed) {
      const westHide = this.current === 'teasign' ? 'umbrella' : 'teasign';
      this.oppPos = westHide;
      this.oppTimer = 45.0;
      this.guideNodeId = this.flags.lianshen_safe ? 'teasign' : 'vat';
      const wp = this.npos(westHide);
      this.triggerOffscreenPiP(
        wp.x,
        wp.y,
        `闻裂绳声西扑 · ${this.nodes[westHide].name}`,
        '护檐分神',
        { duration: 1.65, focusNodeId: westHide },
      );
      this.triggerWitnessCutIn('acheng', '阿澄', '茶铺悬绳在风里吱呀欲断，它听见动静扑去檐下护人了！', 'startled', this.npos(this.current).x, 'vo_ch2_acheng_eaves');
      this.say(
        '阿澄',
        this.flags.lianshen_safe
          ? '惊响震开，那缕混沌的红纸残魂刚清醒半分，却听见街西顺兴茶铺的断绳在风里吱呀欲裂，竟踏着石板浅水洼转身扑去危檐下想拽绳护人了！先去顺兴招牌放落布幌挂钩卸力（或撑开油纸伞挡风）稳住危檐，再引它归轿！'
          : '惊响震开，红纸残魂听见街西顺兴茶铺悬绳吱呀欲裂，竟转身扑去危檐下想护住檐底的莲婶！先震落门前花水大缸木盖引开莲婶，再去顺兴招牌垂幌稳住危檐！',
      );
      return true;
    }

    // Teahouse hazardous eave IS stabilized: 2-step awakening guides the spirit back into minisedan!
    this.clean[from] = true;
    const eastDrives = Number(this.flags.east_drives ?? 0) + 1;
    this.flags.east_drives = eastDrives;
    if (eastDrives >= 2 || (this.clean.palanquin && (this.clean.gong || this.clean.drum))) {
      this.cornerSpiritInSedan(false);
      return true;
    }

    const nextEast = from === 'gong' ? 'drum' : 'gong';
    this.oppPos = nextEast;
    this.oppIdx = nextEast === 'gong' ? 1 : 2;
    this.oppTimer = 45.0;
    const nextPos = this.npos(nextEast);
    this.triggerOffscreenPiP(
      nextPos.x,
      nextPos.y,
      `残魂移缠街东 · ${this.nodes[nextEast].name}`,
      '震音唤魂',
      { duration: 1.65, focusNodeId: nextEast },
    );
    this.triggerWitnessCutIn('acheng', '阿澄', '西边危檐已稳！再唤它一记就能引回旧纸小轿了！', 'urgent', this.npos(this.current).x, 'vo_ch2_acheng_steady');
    this.triggerStageBeat(this.npos(this.current).x, this.npos(this.current).y, 'crimson', {
      flash: 'warm',
      duration: 1.15,
    });
    this.say(
      '阿澄',
      `震松了！西边茶铺危檐已稳，它不再往西分神，踏过雨水退去抱住了街东的「${this.nodes[nextEast].name}」——再借相邻的标旗或锣鼓唤醒它一记，就能引这缕迷失残魂归入它自己的旧纸小轿！`,
    );
    return true;
  }

  private rhythmHit(_id: string): void {
    if (this.flags.spirit_cornered && !this.flags.sedan_unveiled) {
      this.guideNodeId = 'minisedan';
      this.say(
        '阿澄',
        '红纸残魂已经踏过浅水洼归入旧纸小轿，死封的轿帘已经松动！先顺灵丝附进小轿按 E 掀开轿帘亮出里头信物，再擂鼓鸣锣喝停队伍清点人数！',
      );
      return;
    }
    const n = Number(this.flags.rhythm_shakes ?? 0) + 1;
    this.flags.rhythm_shakes = n;
    if (n >= 3) {
      this.fail2(
        '三通起轿锣鼓在查明暗算前便被乱敲响——队伍仓促拔步上桥，沿途被割伤的悬绳应声崩断，整条老街乱作一团！',
        'premature_march',
      );
    } else if (n === 1) {
      this.say(
        '阿澄',
        '起轿锣鼓一震，前头八名轿夫齐齐压肩欲行——小轿死帘未开、割绳铁证未显，别空敲三通起轿响催队伍贸然踏向石桥！',
      );
    } else {
      this.say(
        '阿澄',
        '第二通起轿响已出！再空敲一记锣鼓，营老爷队伍就要顶着沿途割绳暗算强行起轿上桥了！',
      );
    }
  }

  private actSound2(id: string): void {
    if (id === 'drum') this.playSound('drum');
    else this.playNodeGong();
    if (this.flags.sedan_unveiled) {
      this.finish2();
      return;
    }
    if (this.tryScare()) return;
    this.rhythmHit(id);
  }

  private act2(): void {
    if (this.actMobileVessel()) return;
    if (this.current === 'censer') {
      this.playNodeFx('incense');
      if (this.phase === 'tutorial' || this.phase === 'explore') {
        this.startIncense2();
        return;
      }
      this.say('阿澄', '火星窜起，土地公的香烟温厚绵长，稳稳护住老街西头。');
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }

    if (
      this.phase !== 'playing' &&
      ['vat', 'teasign', 'umbrella', 'crackers', 'flag', 'drum', 'gong'].includes(this.current)
    ) {
      this.playNodeFx(
        this.current === 'vat'
          ? 'vat_splash'
          : this.current === 'teasign'
            ? 'teasign_hook'
            : this.current === 'umbrella'
              ? 'umbrella'
              : this.current === 'flag'
                ? 'flag'
                : 'incense',
      );
      if (this.phase === 'tutorial') {
        this.phase = 'explore';
      }
      this.guideNodeId = 'censer';
      this.say(
        '阿澄',
        '此刻香火尚未引动时序，惊动不了老街众人——先顺着香烟去街西土地公小香炉按 E（或按 F）点燃第二炷香！',
      );
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }

    switch (this.current) {
      case 'lampstand': {
        this.playNodeFx('lantern');
        const firstSign = !this.flags.sign_seen;
        this.flags.sign_seen = true;
        if (firstSign) this.audio.playClueChime();
        this.triggerStageBeat(this.npos('lampstand').x, this.npos('lampstand').y, 'truth', {
          radius: 250,
          intensity: 0.4,
          letterbox: true,
          liangxiang: true,
          duration: 1.45,
        });
        if (this.phase !== 'playing') {
          this.phase = 'explore';
          this.guideNodeId = 'censer';
          this.say(
            '阿澄',
            '花灯举高，暖光照亮紧邻檐口的顺兴茶幌悬绳——断口齐整如快刀新裁！有人正顺着营老爷巡境路一路割绳暗算，快去街西土地公小香炉按 E（或按 F）点燃第二炷香彻查！',
          );
        } else {
          if (!this.flags.west_sealed) this.guideNodeId = 'teasign';
          this.say(
            '阿澄',
            '花灯照清了茶铺檐下那根顺兴茶幌悬绳——断口齐整如裁，与宫埕灯架如出一辙！先借门前花水大缸引开危檐下的莲婶，再放落布幌挂稳铁钩（或撑开油纸伞挡风），既消除坠物险情，也不再让裂麻声牵动那缕残魂分神！',
          );
        }
        break;
      }
      case 'vat':
        this.playNodeFx('vat_splash');
        if (this.flags.vat_mirror) {
          this.say(
            '阿澄',
            '石榴花净水缸木盖已被莲婶拾起盖严，漫在青石板上的浅水洼还浮着几片青翠榕叶；顺兴招牌下已空出地方，快垂幌稳住危檐、再引红纸残魂归入旧纸小轿吧。',
          );
        } else {
          this.flags.vat_mirror = true;
          this.flags.lianshen_safe = true;
          this.flags.inv_vat = true;
          this.fateTimelineStampT.ch2_ls = 0.0;
          this.audio.playClueChime();
          if (!this.flags.west_sealed) {
            this.guideNodeId = 'teasign';
          }
          this.triggerWitnessCutIn(
            'lianshen',
            '莲婶',
            '哎哟！候大老爷过门的石榴花净水怎泼了，可别让脏檐水污了神水！',
            'startled',
            this.npos('vat').x,
            'vo_ch2_lianshen_vat',
          );
          this.pushStageBark('lianshen', '哎哟，敬老爷的花水缸盖滑掉了！快护住净水！', 'startled', 2.3);
          this.pushStageBark('xishu', '奇了…浅水洼自己起水纹，这顶干纸轿帘却封死了？', 'idle', 2.6);
          this.triggerStageBeat(this.npos('vat').x, this.npos('vat').y, 'truth', {
            radius: 230,
            letterbox: true,
            liangxiang: true,
            duration: 1.4,
          });
          this.say(
            '阿澄',
            this.flags.sign_seen
              ? '哐当一声，大水缸木盖弹落石阶，浸着石榴花与榕叶的迎神净水漫在青石板上聚成一汪浅水洼！原本站在茶幌死角下的莲婶生怕脏檐水污了净水，急忙奔出危檐到缸边俯身拾盖，发髻边那枚褪色的红布小花簪在花灯影里轻轻一晃；她回头望见照亮的半断幌绳，顿时惊出一身冷汗！更蹊跷的是，漫开的浅水洼里竟无风泛起一串无形草鞋踏水纹，逆雨直奔中街纸扎铺外——细叔正盯着积水洼上那顶底篾不湿、死帘紧封的引路旧纸小轿发怔……趁莲婶已退到安全处，快附顺兴招牌垂幌稳住危檐，再引拦路的红纸残魂归轿开帘！'
              : '哐当一声，大水缸木盖弹落石阶，浸着石榴花与榕叶的迎神净水漫在青石板上聚成一汪浅水洼！原本站在茶铺檐底死角候神的莲婶生怕脏檐水污了净水，急忙离开危檐奔到缸边俯身拾盖护水，发髻边那枚褪色的红布小花簪在夜灯里轻轻一晃，正好避开了摇摇欲坠的顺兴招牌！更蹊跷的是，漫开的浅水洼里竟无风泛起一串无形草鞋踏水纹，逆雨直奔中街纸扎铺外——细叔正盯着积水洼上那顶底篾不湿、死帘紧封的引路旧纸小轿发怔……趁招牌下已清空，快附顺兴招牌垂幌稳住危檐验看悬绳，再引拦路的红纸残魂归轿开帘！',
          );
        }
        break;
      case 'teasign':
        this.playNodeFx('teasign_hook');
        if (this.flags.west_sealed) {
          this.say('阿澄', '顺兴厚布茶幌已稳稳挂死在下沿铁钩上卸去受力，茶铺危檐再无坠落之虞，红纸残魂也不会再往街西分神了。');
        } else if (!this.flags.lianshen_safe) {
          this.guideNodeId = 'vat';
          this.pushStageBark('lianshen', '咦？头顶茶幌怎么晃得这么厉害…', 'startled', 2.0);
          this.say(
            '阿澄',
            '莲婶正站在顺兴茶铺正门口候神，贸然放落沉重布幌怕会惊着碰伤她！先附门前大水缸按 E 震落木盖泼出花水，把莲婶引去缸边护水拾盖，再回来垂幌稳檐！',
          );
        } else {
          this.sealCh2WestArcade('teasign');
        }
        break;
      case 'umbrella':
        this.playNodeFx('umbrella');
        if (this.flags.umbrella && this.flags.west_sealed) {
          this.say('阿澄', '油纸伞已稳稳挡住骑楼廊口急风，小英亦将茶幌下索扣牢廊柱铁环，从伞面还可借风一跳直达街尾小轿。');
        } else if (!this.flags.lianshen_safe) {
          this.guideNodeId = 'vat';
          this.pushStageBark('lianshen', '哎呀，廊口风怎么这么急，吹得头顶直响…', 'startled', 2.0);
          this.say(
            '阿澄',
            '莲婶还站在顺兴招牌正底下候神，贸然在廊口弹开油纸伞恐惊得她在危檐下乱退！先附门前大水缸按 E 震落木盖泼出花水，把莲婶引去缸边护水拾盖，再来撑伞挡风稳檐！',
          );
        } else {
          this.flags.umbrella = true;
          this.sealCh2WestArcade('umbrella');
        }
        break;
      case 'paperfig':
        this.playNodeFx('paper_rustle');
        if (this.phase !== 'playing') {
          if (this.phase === 'tutorial') {
            this.phase = 'explore';
          }
          this.guideNodeId = 'censer';
          const targetName =
            this.oppPos !== '' && this.nodes[this.oppPos] ? this.nodes[this.oppPos].name : '街东器物';
          this.say(
            '阿澄',
            `纸扎人的脖颈咯吱偏转，目光直勾勾锁向「${targetName}」——那缕离轿拦队的红纸残魂正缠在那里！只是此刻香火尚未引动时序，先顺香烟去街西土地公小香炉按 E（或按 F）点燃第二炷香，再来借响器点醒它！`,
          );
        } else if (this.flags.sedan_unveiled) {
          this.say('阿澄', '纸扎人缓缓垂首面向街尾小轿——断绳与旧轿班号布均已亮出，只差街东一记停轿鼓声了。');
        } else if (this.flags.spirit_cornered) {
          this.guideNodeId = 'minisedan';
          this.say('阿澄', '纸扎人的头静静定在街尾小轿上——红纸残魂已经踏过浅水洼归轿，死封的轿帘已松，快附进小轿掀帘验看！');
        } else if (this.oppPos !== '' && this.nodes[this.oppPos]) {
          const targetName = this.nodes[this.oppPos].name;
          const sc = this.findCh2ScareNode();
          const scHint =
            sc && sc !== 'paperfig' && this.nodes[sc]
              ? `附相邻的「${this.nodes[sc].name}」按 E 就能震响点醒它！`
              : '借相邻响器或标旗就能震响点醒它！';
          this.say(
            '阿澄',
            `纸扎人的脖颈咯吱偏转，目光直勾勾锁向「${targetName}」——那缕离轿拦队的红纸残魂正缠在那里，${scHint}`,
          );
        } else {
          this.say('阿澄', '纸扎人的头低垂下来，静静听着青石板上的夜雨声。');
        }
        break;
      case 'crackers':
        if (this.flags.crackers_used) {
          this.say('阿澄', '鞭炮已经燃过了，微辛青烟还萦绕在纸扎铺门前。');
        } else {
          this.flags.crackers_used = true;
          this.playSound('crackers');
          this.sparkPos = this.npos('crackers');
          this.sparkT = 0.0;
          const scared = this.tryScare();
          this.clean.paperfig = true;
          if (!scared) {
            this.say('阿澄', '鞭炮在纸扎铺门前脆响炸开——余音震醒中街阴气，迷途残魂再不会滞留在铺门前了。');
          }
        }
        break;
      case 'minisedan': {
        this.playNodeFx('paper_rustle');
        if (this.phase !== 'playing') {
          const firstCheck = !this.flags.sedan_checked;
          this.flags.sedan_checked = true;
          if (firstCheck) this.audio.playClueChime();
          this.phase = 'explore';
          this.guideNodeId = 'censer';
          this.triggerStageBeat(this.npos('minisedan').x, this.npos('minisedan').y, 'truth', {
            radius: 240,
            intensity: 0.4,
            letterbox: true,
            liangxiang: true,
            duration: 1.5,
          });
          this.say(
            '阿澄',
            '伸手去掀轿帘——这顶搁在地面浅水洼上的旧纸小轿底篾竟滴水不沾，纸帘被一股阴冷执念从里头死死吸住，只见轿杠旁的浅水洼一圈圈泛着无形草鞋踏水纹！轿主残魂早已离轿冲去前头拦队了，先去街西土地公小香炉按 E（或按 F）点燃第二炷香，引轿主归轿开帘！',
          );
        } else if (this.flags.spirit_cornered) {
          const firstRope = !this.flags.rope_seen;
          this.flags.rope_seen = true;
          this.flags.sedan_checked = true;
          this.flags.sedan_unveiled = true;
          this.flags.ch2_prep_ready = true;
          if (firstRope) this.audio.playClueChime();
          this.guideNodeId = 'drum';
          this.syncCh2DynamicGraph();
          this.triggerWitnessCutIn(
            'xishu',
            '细叔',
            '天爷！死封的纸轿帘自己掀开了——里头怎抱着桥头断绳和老辈轿班号布？！',
            'startled',
            this.npos('minisedan').x,
            'vo_ch2_xishu_rope',
          );
          this.pushStageBark('xishu', '天爷！纸轿里头抱着快刀断绳，还有旧轿班号布！', 'startled', 2.3);
          this.triggerStageBeat(this.npos('minisedan').x, this.npos('minisedan').y, 'truth', {
            radius: 250,
            intensity: 0.45,
            letterbox: true,
            liangxiang: true,
            flash: 'warm',
            duration: 1.65,
          });
          this.say(
            '阿澄',
            '原本死封的纸帘应声掀开，轿底浅水洼的急促水纹随之平息——归位的红纸残魂静静垂首，素白纸人怀里竟死死抱着半截从前头桥口拾来的快刀断麻绳，腰间还系着半片褪色的旧轿班号布！它根本不是冲撞神轿的邪祟，而是老辈引路轿班的残魂一路拾绳拦轿示警！趁铁证在目，快顺灵丝一跳附向街东潮鼓（或开道锣）重擂停轿鼓，叫阿勇当场喝停队伍清点人数、彻查暗算！',
          );
        } else {
          const firstCheck = !this.flags.sedan_checked;
          this.flags.sedan_checked = true;
          if (firstCheck) this.audio.playClueChime();
          this.say(
            '阿澄',
            '纸小轿底篾滴水不沾，轿帘像被浸骨寒气从里头死死封住；低头只见轿杠旁的地面浅水洼随远处冷铃一圈圈泛着无形草鞋水纹——轿主残魂还在街东器物间苦苦缠轿拦路！先稳住西边顺兴茶铺危檐，再借标旗、鞭炮或锣鼓唤醒它归入小轿，死封的纸帘才会松开！',
          );
        }
        break;
      }
      case 'palanquin':
        this.playNodeFx('palanquin');
        this.playSound('bell');
        this.schedule(500, () => {
          this.playBellLow('minisedan');
          if (this.chapter === 2 && this.nodes.minisedan) {
            const ms = this.npos('minisedan');
            this.triggerOffscreenPiP(ms.x, ms.y, '浅洼小轿 · 慢半拍回铃', '实景回响', {
              duration: 1.55,
              focusNodeId: 'minisedan',
            });
          }
        });
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.guideNodeId = 'censer';
          this.say('阿澄', '顺着神轿一路护送阿弟行至溪尾老街东头，轿杠边的阿弟安然无恙；可神轿铜铃刚响，中街浅水洼上那顶死帘紧封的旧纸小轿竟慢半拍回了一声急促冷铃——和方才宫门外那声一模一样！顺着香烟路去街西土地公小香炉按 E（或按 F），点燃第二炷香查个水落石出！');
        } else {
          this.say('阿澄', '神轿铜铃轻响，中街浅水洼上那顶底篾不湿的旧纸小轿又慢半拍回了一声急铃——像是在死命呼应前轿莫要踏上石桥。');
        }
        break;
      case 'flag':
        this.playNodeFx('flag');
        if (!this.tryScare()) {
          this.say(
            '阿澄',
            this.flags.spirit_cornered
              ? '潮绣标旗迎风猎猎，红纸残魂已踏过浅水洼安然归入旧纸小轿——快去小轿掀帘或擂鼓停轿清点人数！'
              : '潮绣标旗猎猎生风——若红纸残魂正缠在相邻的神轿、潮鼓或开道锣里，抖响标旗便能唤醒它移步归轿。',
          );
        }
        break;
      case 'drum':
        this.actSound2('drum');
        break;
      case 'gong':
        this.actSound2('gong');
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    if (
      this.phase === 'playing' &&
      !this.flags.spirit_cornered &&
      this.oppPos !== '' &&
      !['drum', 'gong', 'crackers', 'flag'].includes(this.current) &&
      (this.graph[this.current] ?? []).includes(this.oppPos)
    ) {
      this.dialogue += ' 旁边器物里的红纸残魂仍死死抱着灵核不撒手——寻常微动点不醒它，得借标旗、鞭炮或锣鼓震响唤它归轿。';
    }
    this.appendTip('act', '对，就是这么用物件的本事：先在灵域选好物件，Tab 回现实，按 E 动手。');
    this.saveGame();
  }

  private tickCh2(delta: number): void {
    const step = delta * this.timeScale;
    if (this.oppPos !== '' && !this.flags.spirit_cornered) {
      this.oppTimer -= step;
      if (this.oppTimer <= 0.0) this.oppAdvance();
    }
    if (this.current === 'minisedan' && !this.flags.spirit_cornered && this.oppPos !== 'minisedan') {
      const prevStay = this.sedanStay;
      this.sedanStay += step;
      if (prevStay < 7.0 && this.sedanStay >= 7.0) {
        this.audio.playUiTick(false, { speedRatio: 0.88, emphasis: 0.5 });
        this.say('阿澄', '小轿内寒气渐重，轿底浅水洼无形水纹急颤，轿主残魂还在街上未曾归轿——先抽身稳住茶铺危檐、引它归轿！');
      }
      if (this.sedanStay >= 12.0) {
        this.sedanStay = 0.0;
        let dest2 = this.prevCurrent;
        if (dest2 === 'minisedan' || dest2 === '') dest2 = 'paperfig';
        this.current = dest2;
        this.say('阿澄', '紧闭的纸帘透出一股浸骨冷意，把你轻轻推回了邻近器物——须先引轿主残魂归入小轿，方能掀帘验看。');
      }
    } else {
      this.sedanStay = 0.0;
    }
  }

  private fail2(reason: string, kind: string): void {
    if (this.spirit) {
      this.setSpirit(false, { fastSnap: true });
    }
    this.phase = 'failure';
    this.failureDuration = 4.2;
    this.failureWait = 4.2;
    this.failKind = kind;
    this.ch2CollapseT = this.flags.west_sealed ? -1.0 : 0.0;
    this.ch2CollapseKind = 'timeout';
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.startShake();
    this.audio.playBoom();
    this.audio.playFx('rewind');
    this.pushStageBark('ayong', '糟了！还没查清暗算怎就乱了阵脚！', 'startled', 2.4);
    this.say(
      '阿澄',
      `${reason} 先震落门前花水大缸木盖引开危檐下的莲婶、于顺兴招牌垂幌稳住危檐，再借标旗鞭炮锣鼓引红纸残魂归入旧纸小轿掀帘亮证，最后擂鼓停轿清点人数！`,
    );
  }

  private retry2(): void {
    const wasVat = Boolean(this.flags.vat_mirror || this.flags.lianshen_safe);
    const wasSign = Boolean(this.flags.sign_seen);
    const wasSedanChecked = Boolean(this.flags.sedan_checked);
    const wasRope = Boolean(this.flags.rope_seen);
    const wasWest = Boolean(this.flags.west_sealed);
    const wasCornered = Boolean(this.flags.spirit_cornered);
    const wasUnveiled = Boolean(this.flags.sedan_unveiled);
    const prevClean = deepClone(this.clean);
    this.clearSave2();
    this.startChapter2();
    this.transitionT = -1.0;
    this.ch2IntroPanT = -1.0;
    this.phase = 'explore';
    this.startIncense2();
    if (wasSign || wasWest) this.flags.sign_seen = true;
    if (wasSedanChecked || wasUnveiled) this.flags.sedan_checked = true;
    if (wasRope || wasUnveiled) this.flags.rope_seen = true;
    if (wasVat) {
      this.flags.vat_mirror = true;
      this.flags.lianshen_safe = true;
      this.flags.inv_vat = true;
      this.npcPos.lianshen = vec2(548, 472);
    }
    if (wasWest) {
      this.flags.west_sealed = true;
      this.flags.xiaoying_safe = true;
      this.npcPos.xiaoying = vec2(1664, 466);
    }
    if (wasCornered || wasUnveiled) {
      this.clean = prevClean;
      this.flags.update1 = true;
      this.flags.update2 = true;
      this.flags.scare_done = true;
      this.flags.spirit_cornered = true;
      this.seenUpdate1 = true;
      this.seenUpdate2 = true;
      this.oppPos = 'minisedan';
      this.oppTimer = 999.0;
      if (wasUnveiled) {
        this.flags.sedan_unveiled = true;
        this.flags.ch2_prep_ready = true;
        this.current = 'minisedan';
        this.guideNodeId = 'drum';
        this.remaining = 220.0;
      } else {
        this.current = 'flag';
        this.guideNodeId = 'minisedan';
        this.remaining = 230.0;
      }
    } else if (wasWest) {
      this.current = 'teasign';
      this.guideNodeId = 'paperfig';
      this.remaining = 245.0;
    } else if (wasVat) {
      this.current = 'vat';
      this.guideNodeId = 'teasign';
      this.remaining = 260.0;
    }
    this.prevCurrent = this.current;
    this.syncCh2DynamicGraph();
    this.camX = clamp(this.npos(this.current).x - 640.0, 0.0, 1280.0);
    this.camVelX = 0.0;
    this.saveGame();
    if (wasUnveiled) {
      this.say('阿澄', '回到掀帘验绳之后——顺灵丝附街东潮鼓或开道锣重擂一记停轿鼓，即可喝停队伍清点轿班！');
    } else if (wasCornered) {
      this.say('阿澄', '回到红纸残魂归轿之后——死封的轿帘已松，直接附进旧纸小轿掀帘验看，再去街东擂鼓停轿！');
    } else if (wasWest) {
      this.say('阿澄', '回到稳住顺兴危檐之后——顺着纸扎人目光东进，用鞭炮、标旗或锣鼓唤醒红纸残魂归入旧纸小轿！');
    } else if (wasVat) {
      this.say('阿澄', '回到花水引开莲婶之后——先在顺兴招牌垂幌（或撑开油纸伞）稳住危檐，再东进唤醒红纸残魂归轿！');
    } else {
      this.say('阿澄', '第二炷香重燃。先震落街西花水大缸木盖引开危檐下的莲婶，再垂幌稳住茶铺危檐、引红纸残魂归入旧纸小轿开帘亮证，最后擂鼓停轿清点人数。');
    }
  }

  private finish2(): void {
    if (this.spirit) {
      this.setSpirit(false, { fastSnap: true });
    }
    this.startShake();
    this.audio.playBoom();
    this.clearSave2();
    this.endingT = 0.0;
    this.ch2CollapseT = -1.0;
    this.ch2CollapseKind = '';
    this.ch2EndingBeat = 1;
    this.endingBeat = 1;
    this.endingDuration = 3.6;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.flags.sign_seen = true;
    this.flags.sedan_checked = true;
    this.flags.rope_seen = true;
    this.pushStageBark('xishu', '旧纸小轿里抱着桥头断绳和老辈轿班号布！', 'startled', 2.3);
    this.pushStageBark('lianshen', '阿弥陀佛！连我家檐口茶幌绳也是同一把快刀割的！', 'startled', 2.3);
    this.say(
      '细叔',
      '鼓声喝停全队！大伙快看——这顶搁在浅水洼上滴水不沾的旧纸小轿自个儿掀帘了，素白纸人怀里竟抱着半截从桥口捡回的快刀断麻绳，腰上还拴着半片老辈巡境轿班的旧号布！小英也验出顺兴茶幌悬绳是被同一把快刀割开的！',
    );
    this.completeDialogue();
  }

  private snapCameraToCurrentWithoutCurtain(): void {
    this.transitionT = -1.0;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    const maxCam = Math.max(0.0, this.wideStreetWorldWidth() - VIEW_W);
    if (this.nodes[this.current]) {
      this.camX = clamp(this.npos(this.current).x - VIEW_W * 0.5, 0.0, maxCam);
    }
    this.camVelX = 0.0;
  }

  // ================= Chapter 3 =================
  public syncCh3DynamicGraph(): void {
    this.graph = cloneGraph(CH3_GRAPH);
    const link = (a: string, b: string) => {
      if (!this.nodes[a] || !this.nodes[b]) return;
      if (!this.graph[a]) this.graph[a] = [];
      if (!this.graph[b]) this.graph[b] = [];
      if (!this.graph[a].includes(b)) this.graph[a].push(b);
      if (!this.graph[b].includes(a)) this.graph[b].push(a);
    };
    const unlink = (a: string, b: string) => {
      if (this.graph[a]) this.graph[a] = this.graph[a].filter((x) => x !== b);
      if (this.graph[b]) this.graph[b] = this.graph[b].filter((x) => x !== a);
    };
    // Front Ancestral Hall & Back Storeroom start severed across the dark corridor:
    // player must ride or relay via Shuisheng's patrolling corridor storm-lamp (carry_lamp3) first!
    unlink('hallcenser', 'oldcenser');
    unlink('flag', 'horse');
    unlink('drum', 'horse');

    if (this.flags.backhall_reached) {
      link('flag', 'horse');
      link('drum', 'horse');
    }
    if (this.flags.ember_seen || (this.flags.remains_seen && this.flags.memory_seen)) {
      link('hallcenser', 'oldcenser');
    }
    if (this.flags.roster_tonight && this.flags.torn_seen && this.flags.backhall_reached) {
      link('roster', 'sedanrem');
    }
    if (this.flags.remains_seen && this.flags.memory_seen) {
      link('bamboo', 'teatable');
      link('sedanrem', 'teatable');
    }
    this.syncMobileVesselGraphLinks();
  }

  public startChapter3(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 3;
    this.preloadChapter(3);
    this.triggerChapterTransition(3);
    this.nodes = cloneNodes(CH3_NODES);
    this.graph = cloneGraph(CH3_GRAPH);
    this.phase = 'tutorial';
    this.current = 'hallcenser';
    this.prevCurrent = 'hallcenser';
    this.spirit = true;
    this.flags = {};
    this.remaining = 330.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.clean3 = {};
    this.squeezed3 = {};
    this.opp3Pos = 'horse';
    this.opp3Idx = 0;
    this.opp3Timer = 20.0;
    this.jumpCount = 0;
    this.lastSkill = '';
    this.window3Left = 0.0;
    this.keeperOut = false;
    this.ch3TeaLured = false;
    this.lastAdvMode = '';
    this.fakeT = -1.0;
    this.npcPos = {
      liushu: vec2(846, 472),
      keeper: vec2(580, 472),
      shuisheng: vec2(1226, 472),
      xiaoying: vec2(948, 478),
      ayong: vec2(1118, 474),
      adi: vec2(644, 480),
      member_a: vec2(138, 472),
      member_b: vec2(898, 470),
    };
    this.npcWalking = {};
    this.injectMobileVesselNode();
    this.syncCh3DynamicGraph();
    this.camX = clamp(this.npos('hallcenser').x - 640.0, 0.0, 1280.0);
    this.pushStageBark('member_a', '临停查册，这站还欠着呢……', 'idle', 2.4);
    this.say(
      '阿勇',
      '溪尾老街清点八名轿夫，地面浅水洼竟映出第九双湿草鞋与披旧号衣的背影，纸轿里又翻出旧轿班号布与快刀断绳——队伍不敢贸然上桥，退回陈氏宗祠临停核查排班与换绳名册。前坪有人小声念着老爷保号，廊下纸扎马的头却无声偏了半分。',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的物件，就能附过去。');
    this.startAmbience();
  }

  public startIncense3(): void {
    this.phase = 'playing';
    this.spirit = false;
    this.current = 'hallcenser';
    this.prevCurrent = 'hallcenser';
    this.nodes = cloneNodes(CH3_NODES);
    this.graph = cloneGraph(CH3_GRAPH);
    this.remaining = 330.0;
    const keepArchiveSeen = Boolean(this.flags.ember_seen);
    this.flags = {};
    if (keepArchiveSeen) this.flags.ember_seen = true;
    this.clean3 = {};
    this.squeezed3 = {};
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.opp3Pos = 'horse';
    this.opp3Idx = 0;
    this.opp3Timer = 20.0;
    this.jumpCount = 0;
    this.lastSkill = '';
    this.window3Left = 0.0;
    this.keeperOut = false;
    this.ch3TeaLured = false;
    this.lastAdvMode = '';
    resetStageRoutineDirectorState(this.stageRoutineState);
    this.fakeT = -1.0;
    this.npcPos = {
      liushu: vec2(846, 472),
      keeper: vec2(580, 472),
      shuisheng: vec2(1226, 472),
      xiaoying: vec2(948, 478),
      ayong: vec2(1118, 474),
      adi: vec2(644, 480),
      member_a: vec2(138, 472),
      member_b: vec2(898, 470),
    };
    this.npcWalking = {};
    resetMobileVesselRuntimeState(this.mobileVesselState);
    this.injectMobileVesselNode();
    this.syncCh3DynamicGraph();
    this.say('阿澄', '神轿临停祠堂前，第三炷香点起——趁这一柱香烧完前，把名册缺页、麻绳来路与那句假话查个水落石出，保住整支队伍。');
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private opp3MoveTo(st: string, mode: string): void {
    const fromPos = this.opp3Pos;
    this.opp3Pos = st;
    this.opp3Idx = this.opp3Seq.indexOf(st);
    this.opp3Timer = 20.0;
    this.jumpCount = 0;
    this.lastAdvMode = mode;
    if (mode === 'mimic') {
      this.fakeFrom = fromPos !== '' ? this.npos(fromPos) : this.npos(st);
      this.fakeTo = this.npos(st);
      this.fakeT = 0.0;
      if (this.nodes[st]) {
        const tp = this.npos(st);
        const sx = tp.x - this.camX;
        if (sx < 84 || sx > 1196) {
          this.triggerOffscreenPiP(tp.x, tp.y, `红影学步 · 潜入${this.nodes[st].name}`, '异动窥影', {
            duration: 1.85,
          });
        } else if (st === 'teatable' && this.flags.roster_tonight && !this.flags.lie_heard) {
          this.pushStageBark('shuisheng', '茶桌边怎忽地一阵冷风……', 'startled', 2.0);
        }
        if (st === 'teatable' && this.flags.roster_tonight && !this.flags.lie_heard) {
          this.guideNodeId = 'bell';
        }
      }
    }
    if (st === this.current && this.phase === 'playing') {
      this.squeezeOut3(st);
    }
  }

  private opp3AdvanceSeq(mode: string): void {
    for (let step = 1; step < this.opp3Seq.length; step++) {
      const ni = (this.opp3Idx + step) % this.opp3Seq.length;
      const st = this.opp3Seq[ni];
      if (this.clean3[st]) continue;
      if (mode === 'mimic' && st === this.current) continue;
      if (st === this.current && this.squeezed3[st]) continue;
      this.opp3MoveTo(st, mode);
      return;
    }
    this.opp3Timer = 20.0;
    this.jumpCount = 0;
    this.lastAdvMode = mode;
  }

  private opp3RevealTip(): void {
    if (this.flags.mimic_revealed) return;
    this.flags.mimic_revealed = true;
    this.dialogue += ' 它在暗处学我落脚——轨迹虽能作假，廊下纸扎马的头却只认魂不认人，落下去不亮的地方才是它真身。';
    this.history.push('提示：它在学你走路。看纸扎马，它指的才是真的；它落下去的地方，不亮。');
  }

  private opp3AdvanceMimic(): void {
    const target = this.lastSkill;
    if (
      target !== '' &&
      target !== this.opp3Pos &&
      target !== this.current &&
      !this.clean3[target]
    ) {
      this.opp3MoveTo(target, 'mimic');
    } else {
      this.opp3AdvanceSeq('mimic');
    }
    this.opp3RevealTip();
  }

  private squeezeOut3(st: string): void {
    this.squeezed3[st] = true;
    let dest = this.prevCurrent;
    if (dest === st || dest === '' || dest === this.current) dest = 'hallcenser';
    this.current = dest;
    this.remaining = Math.max(0.0, this.remaining - 10.0);
    this.audio.playFx('rewind', -9.0);
    this.say('阿澄', '器物里猛地一沉——它顺着我刚使过的动静抢先占了进来，把我挤回邻近器物，香火也跟着矮了一截。得借相邻的钟鼓鞭炮把它惊走。');
    this.saveGame();
  }

  private scare3(): boolean {
    if (this.opp3Pos === '' || !this.canAcousticReach(this.current, this.opp3Pos)) return false;
    const from = this.opp3Pos;
    const keepClean3 = !(from === 'teatable' && !this.flags.roster_tonight && !this.flags.lie_heard);
    if (keepClean3) this.clean3[from] = true;
    this.jumpCount = 0;
    this.opp3AdvanceSeq('scare');
    if (from === 'teatable' && this.flags.roster_tonight && !this.flags.lie_heard) {
      this.flags.lie_heard = true;
      if (this.flags.remains_seen && this.flags.account_found && this.flags.memory_seen && this.flags.torn_seen) {
        this.guideNodeId = 'flag';
      }
      this.triggerWitnessCutIn('shuisheng', '水生', '没有！库房的灯一整晚没亮过！', 'startled', this.npos('teatable').x, 'vo_ch3_shuisheng_lie');
      this.pushStageBark('ayong', '问都没问灯，他慌什么？', 'callout', 2.3);
      this.triggerStageBeat(this.npos('teatable').x, this.npos('teatable').y, 'truth', {
        radius: 230,
        letterbox: true,
        flash: 'warm',
        duration: 1.35,
      });
      this.say(
        '水生',
        '红影从工夫茶桌惊散的一瞬，小英拿着换绳栏去问水生，水生竟脱口抢答：「没有！库房灯一整晚没亮过！」——快得像背熟了词，旁边的阿勇当场皱紧了眉。',
      );
    } else if (from === 'teatable' && !keepClean3) {
      this.say('阿澄', '红影从茶桌惊散，半空里似有一句心虚的辩白擦耳而过——得先翻看过今晚的名册，才听得懂茶桌边藏着什么鬼胎。');
    } else {
      this.say('阿澄', '响声炸开，红影受惊逃往别处——这件器物它不敢再回，学步的节奏也断了。');
    }
    this.bumpBehavior('drive');
    return true;
  }

  private tickCh3(delta: number): void {
    const step = delta * this.timeScale;
    if (this.opp3Pos !== '') {
      this.opp3Timer -= step;
      if (this.opp3Timer <= 0.0) this.opp3AdvanceSeq('timer');
    }
    if (this.keeperOut && !this.flags.archive_taken) {
      this.window3Left -= step;
      if (this.window3Left <= 0.0) {
        this.keeperOut = false;
        this.ch3TeaLured = false;
        this.say('阿澄', '六叔公端着续好的水回座，管事叔也回了柜前。窗口过了——再想法子把人引开就是。');
      }
    }
  }

  private act3(): void {
    if (this.actMobileVessel()) return;
    if (this.phase === 'explore' && this.current === 'hallcenser') {
      this.playNodeFx('incense');
      this.startIncense3();
      return;
    }
    if (this.phase !== 'playing' && this.current !== 'hallcenser') {
      this.playNodeFx('incense');
      if (this.phase === 'tutorial') this.phase = 'explore';
      this.guideNodeId = 'hallcenser';
      this.say('阿澄', '祠堂里的时序尚未随香火流转——先附回前厅「祠堂香案」按 E（或按 F）点燃第三炷香，再引开管事查册！');
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    const preAll = Boolean(
      this.flags.remains_seen &&
        this.flags.account_found &&
        this.flags.memory_seen &&
        this.flags.roster_tonight &&
        this.flags.torn_seen &&
        this.flags.lie_heard,
    );
    switch (this.current) {
      case 'hallcenser':
        this.playNodeFx('incense');
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.say('阿澄', '火星上窜，惊起梁上栖燕。祠堂香案与后殿旧香炉香火同源，待后殿余烬拨亮便能穿堂入室——再对香案按一次 E（或按 F），即可点燃第三炷香。');
        } else if (!this.flags.archive_taken && !this.keeperOut) {
          this.keeperOut = true;
          this.ch3TeaLured = false;
          this.window3Left = 15.0;
          this.guideNodeId = 'roster';
          this.pushStageBark('keeper', '香案跳火了？我去添柱香。', 'startled', 2.0);
          this.say('阿澄', '香案火星骤窜，管事叔起身添香离开册柜——趁这十五秒空当，快去翻查祠堂名册！');
        } else {
          this.say('阿澄', '火星上窜，香烟笔直。祠堂的香，和后殿那炉同源。');
        }
        break;
      case 'roster':
        this.playNodeFx('book_flip');
        if (this.flags.archive_taken || this.keeperOut) {
          if (!this.flags.roster_tonight) {
            this.flags.roster_tonight = true;
            this.flags.archive_taken = true;
            this.keeperOut = false;
            this.ch3TeaLured = false;
            this.window3Left = 0.0;
            this.guideNodeId = 'roster';
            this.pushStageBark('xiaoying', '换绳栏写着：库房新绳，水生经手！', 'callout', 2.3);
            this.say('小英', '趁管事离柜，我把历年旧档与今晚排班册一并抱了出来——瞧这换绳栏写得明明白白：「库房新绳，水生经手。」割断的麻绳，全出自祠堂库房！');
          } else if (!this.flags.torn_seen) {
            this.flags.torn_seen = true;
            this.syncCh3DynamicGraph();
            this.guideNodeId = this.flags.backhall_reached ? 'sedanrem' : 'carry_lamp3';
            this.pushStageBark('keeper', '我阿公那辈镇煞的老规矩，谁敢乱翻！', 'startled', 2.2);
            this.say(
              '阿澄',
              this.flags.backhall_reached
                ? '再翻历年旧档——六十三年前那一年的西巷户籍与巡境页竟被人齐着装订线整页撕走了！纸口断茬与后殿隐隐共鸣，灵域里已牵起一条直通后殿纸轿残件的纸痕灵丝。'
                : '再翻历年旧档——六十三年前那一年的西巷户籍与巡境页竟被人齐着装订线整页撕走了！前厅与后殿隔着幽暗穿堂廊，灵丝够不过去；水生正提着风灯在廊口来回张望，切入灵域附向他的巡廊风灯随行过廊，便能潜入后殿查验残件！',
            );
          } else {
            this.say(
              '阿澄',
              this.flags.backhall_reached
                ? '两册都看全了：换绳出自库房，旧页整页被撕。顺着纸痕灵丝一跳，就能直抵后殿杂物间查残件。'
                : '两册都看全了：换绳出自库房，旧页整页被撕。去前厅东廊口借水生手里的巡廊风灯随行过廊，就能潜入后殿杂物间。',
            );
          }
        } else {
          this.say('阿澄', '管事叔守在柜前，寸步不离。当面翻册，等于当面翻脸——得先把人引开。（茶桌的茶盖、香案的火星，都能支开他。）');
        }
        break;
      case 'bell':
        this.lastSkill = 'bell';
        this.playSound('bell');
        if (preAll && this.flags.flag_raised) {
          this.finish3();
        } else if (this.scare3()) {
          // handled
        } else if (preAll) {
          this.guideNodeId = 'flag';
          this.say('阿澄', '钟声散在各自争执的人群里，没人听全——得先抖响前坪标旗把全场视线聚拢，再敲钟定局。');
        } else {
          this.say('阿澄', '钟声掠过前坪，人群只是抬了抬头又接着争执——证据还没凑齐，现在按不住场面。');
        }
        break;
      case 'drum':
        this.lastSkill = 'drum';
        this.playSound('drum');
        if (preAll && this.flags.flag_raised) {
          this.finish3();
        } else if (this.scare3()) {
          // handled
        } else if (preAll) {
          this.guideNodeId = 'flag';
          this.say('阿澄', '鼓声滚过前坪，可众人各吵各的还没看向一处——先抖响标旗聚拢视线，再以钟鼓定局。');
        } else {
          this.say('阿澄', '鼓声响过前坪。证据还没齐，场面按不住。');
        }
        break;
      case 'teatable':
        this.lastSkill = 'teatable';
        this.playNodeFx('kettle_boil');
        if (!this.flags.archive_taken && !this.keeperOut) {
          this.keeperOut = true;
          this.ch3TeaLured = true;
          this.window3Left = 25.0;
          this.guideNodeId = 'roster';
          this.pushStageBark('liushu', '水凉了，我去炉边续一壶滚水。', 'idle', 2.2);
          this.say('六叔公', '茶盖轻叩一声，六叔公端起茶铫起身续水，顺口把守柜的管事叔也支去扇炉烧水——册柜前空出整整二十五秒！');
        } else if (this.keeperOut) {
          this.say('阿澄', '茶盖又响了一声。六叔公还没回座——窗口还开着，快去名册柜。');
        } else if (this.flags.roster_tonight && !this.flags.lie_heard) {
          this.jumpCount = Math.max(this.jumpCount, 0);
          this.pushStageBark('shuisheng', '都看我干嘛……绳子又没问题……', 'startled', 2.1);
          this.say('阿澄', '茶盖轻叩，茶桌旁的水生眼神闪躲——那道学步红影专跟着我刚动过的器物跑，在灵域里往邻近器物移开两步引它落上茶桌，再敲铜钟惊它，定能诈出他的虚言！');
        } else {
          this.say('六叔公', '茶香袅袅。六叔公亲自冲的凤凰单丛，关公巡城，三只品杯一滴不洒：食茶，慢慢查。');
        }
        break;
      case 'flag':
        this.playNodeFx('flag');
        if (preAll) {
          if (!this.flags.flag_raised) {
            this.flags.flag_raised = true;
            this.guideNodeId = this.opp3Pos === 'bell' ? 'drum' : 'bell';
            this.pushStageBark('ayong', '都静一静！看前坪！', 'callout', 2.2);
            this.say('阿勇', '潮绣标旗猎猎抖响，一下子压过满坪嘈杂——全场目光齐刷刷聚向前坪，只差一记铜钟或潮鼓便能定住大局！');
          } else {
            this.say('阿澄', '全场还看着前坪。就差一声钟，把话说圆。');
          }
        } else {
          this.say('阿澄', '标旗空响一声，前坪的人抬头看了一眼又散开议论——证据还没查齐，现在按不住。');
        }
        break;
      case 'horse':
        this.lastSkill = 'horse';
        this.playNodeFx('horse');
        if (this.opp3Pos !== '') {
          const targetName = this.nodes[this.opp3Pos]?.name ?? '暗处器物';
          const ringers: string[] = [];
          for (const r of ['bell', 'drum', 'crackers'] as const) {
            if (this.canAcousticReach(r, this.opp3Pos) && !(r === 'crackers' && this.flags.crackers_used)) {
              ringers.push(this.nodes[r]?.name ?? r);
            }
          }
          const ringerHint = ringers.length > 0 ? `可借相邻的${ringers.join('或')}将它惊走。` : '等它靠近钟鼓再惊走它。';
          this.say('阿澄', `纸扎马的头缓缓转向，笔直朝向「${targetName}」——轨迹虽能作假，马头只认魂不认人。${ringerHint}`);
        } else {
          this.say('阿澄', '纸扎马的头垂着，一动不动。');
        }
        break;
      case 'bamboo':
        this.lastSkill = 'bamboo';
        this.playNodeFx('paper_rustle');
        if (!this.flags.memory_seen) {
          this.flags.memory_seen = true;
          this.syncCh3DynamicGraph();
          if (this.flags.remains_seen && !this.flags.lie_heard) {
            this.guideNodeId = 'teatable';
            const tp = this.npos('teatable');
            this.triggerOffscreenPiP(tp.x, tp.y, '前厅工夫茶桌 · 茶烟灵丝已通', '回前厅对质', {
              duration: 1.95,
            });
          } else if (this.flags.remains_seen && this.flags.lie_heard) {
            this.guideNodeId = 'flag';
          }
          this.say(
            '阿澄',
            '干燥竹篾擦过指尖，骤然裂开一段傍晚残影——我发现割痕后走向戏台竹棚时，余光里祠堂库房的灯明明亮着，灯影里正站着一个人！库房的灯亮过，前厅茶桌灵丝已通，正好回去诈出水生的虚言！',
          );
        } else {
          this.say('阿澄', '旧竹器轻晃，竹篾声干燥。库房的灯，在记忆里还亮着。');
        }
        break;
      case 'chest':
        this.playNodeFx('camphor_chest');
        if (!this.flags.chest_seen) {
          this.flags.chest_seen = true;
          this.say('阿澄', '箱盖轻响，箱底压着一张泛黄的封存清单，墨迹尚清：「纸轿一顶，拆存。」——当年封存拆轿确有实据。');
        } else {
          this.say('阿澄', '旧木箱里只有霉味和旧纸。清单看过了。');
        }
        break;
      case 'oldcenser':
        this.playNodeFx('incense');
        if (!this.flags.ember_seen) {
          this.flags.ember_seen = true;
          this.syncCh3DynamicGraph();
          this.say('阿澄', '余烬微光。炉底泛起一瞬旧火的残影——一盏曾经亮过的灯的形状，香烟路也随之与前厅香案一脉相通。');
        } else {
          this.say('阿澄', '后殿旧香炉，余烬早凉了。烟路那头，就是祠堂香案。');
        }
        break;
      case 'sedanrem':
        this.playNodeFx('paper_rustle');
        if (!this.flags.remains_seen) {
          this.flags.remains_seen = true;
          this.flags.account_found = true;
          this.syncCh3DynamicGraph();
          if (!this.flags.memory_seen) {
            this.guideNodeId = 'bamboo';
          } else if (!this.flags.lie_heard) {
            this.guideNodeId = 'teatable';
          } else {
            this.guideNodeId = 'flag';
          }
          this.pushStageBark('xiaoying', '夹层残页写着：西巷十几户，纸扎陈阿灶户！', 'callout', 2.4);
          this.say(
            '小英',
            '杂物间牌位布下露出半截「灶」字与「西巷」水渍，前厅旧档夹层里更滑出一张被齐根撕下的西巷十几户宗族户籍残页，页脚写着「西巷纸扎 · 陈阿灶户」——原来六十三年前山洪堵桥，长老掘口泄洪弃西巷、撕毁户籍布下了断路镇煞局！',
          );
        } else {
          this.say('阿澄', '残件静静躺着。「灶」字下半截，「西巷」二字——轿是他的，人也是他的。');
        }
        break;
      case 'crackers':
        if (this.flags.crackers_used) {
          if (this.opp3Pos !== '' && this.canAcousticReach('crackers', this.opp3Pos)) {
            this.playSound('crackers');
            this.sparkPos = this.npos('crackers');
            this.sparkT = 0.0;
            this.scare3();
          } else {
            this.say('阿澄', '鞭炮已经放过了，只剩一地红纸屑。');
          }
        } else {
          this.flags.crackers_used = true;
          this.playSound('crackers');
          this.sparkPos = this.npos('crackers');
          this.sparkT = 0.0;
          if (!this.scare3()) {
            this.say('阿澄', '鞭炮在杂物间门边炸响。后殿少了一挂鞭炮，好在前坪还有铜钟与潮鼓可借，不至于死局。');
          }
        }
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    if (
      this.phase === 'playing' &&
      this.opp3Pos !== '' &&
      !['bell', 'drum', 'crackers'].includes(this.current) &&
      this.canAcousticReach(this.current, this.opp3Pos)
    ) {
      this.dialogue += ' 旁边器物里的红影纹丝不动——寻常动静惊不走它，得借钟鼓或鞭炮。';
    }
    this.appendTip('act', '对，就是这么用物件的本事：先在灵域选好物件，Tab 回现实，按 E 动手。');
    this.saveGame();
  }

  private beginChapterFailureDrama(
    focusPos: Vec2,
    callout: string,
    tone: 'crimson' | 'celadon' | 'gold' = 'crimson',
    waitSec = 4.2,
  ): void {
    this.phase = 'failure';
    this.spirit = false;
    this.spiritMix = 0.0;
    this.failureWait = waitSec;
    this.failureDramaT = 0.0;
    this.failureFocusPos = { ...focusPos };
    this.failureCallout = callout;
    this.failureTone = tone;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.55;
    this.startShake();
    this.audio.playFx('rewind');
    this.triggerStageBeat(focusPos.x, focusPos.y, tone === 'crimson' ? 'crimson' : 'truth', {
      letterbox: true,
      flash: tone === 'crimson' ? 'crimson' : 'celadon',
      duration: 1.45,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(focusPos.x, focusPos.y, 0.028, 1.35);
    }
  }

  private fail3(): void {
    this.failKind = 'timeout';
    const fp = this.nodes.hallcenser ? this.npos('hallcenser') : vec2(1034, 468);
    this.beginChapterFailureDrama(fp, '祠堂香尽散场 · 质问失控', 'crimson', 4.2);
    this.pushStageBark('ayong', '都别吵了！人散了今晚还怎么巡境！', 'startled', 2.4);
    let hint = '证据既已齐备，先抖标旗聚拢视线，再敲铜钟定住大局。';
    if (!this.flags.roster_tonight || !this.flags.torn_seen) {
      hint = '名册柜还没看全——先以工夫茶桌或香案火星引开管事，翻查今晚排班册与历年旧档。';
    } else if (!this.flags.remains_seen) {
      hint = '后殿杂物间还没去——顺纸痕灵丝或香烟路过去，纸轿残件与被撕的西巷户籍残页都在那头。';
    }
    this.say('阿澄', `第三炷香烧到了头。质问在祠堂前当场炸开，队员撂了挑子，今夜巡境半途散了。${hint}`);
  }

  private retry3(): void {
    const wasRoster = Boolean(this.flags.roster_tonight && this.flags.torn_seen);
    const wasRemains = Boolean(this.flags.remains_seen);
    const wasAccount = Boolean(this.flags.account_found);
    const wasMemory = Boolean(this.flags.memory_seen);
    const wasLie = Boolean(this.flags.lie_heard);
    this.clearSave3();
    this.startChapter3();
    this.phase = 'explore';
    this.startIncense3();
    this.spirit = true;
    if (wasRoster) {
      this.flags.beat1 = true;
      this.flags.roster_tonight = true;
      this.flags.archive_taken = true;
      this.flags.torn_seen = true;
      if (wasRemains) {
        this.flags.remains_seen = true;
        this.flags.backhall_reached = true;
      }
      if (wasAccount) this.flags.account_found = true;
      if (wasMemory) this.flags.memory_seen = true;
      if (wasLie) this.flags.lie_heard = true;
      this.syncCh3DynamicGraph();
      this.current = wasRemains ? 'sedanrem' : 'roster';
      this.prevCurrent = this.current;
      if (this.opp3Pos === this.current) this.opp3Pos = 'horse';
      this.remaining = wasRemains ? 210.0 : 250.0;
      this.guideNodeId = this.recommendedNodeId();
      this.snapCameraToCurrentWithoutCurtain();
      this.saveGame();
      this.say(
        '阿澄',
        wasRemains
          ? '回到查证完成节点——名册缺页与纸轿残件皆已在手，只需补齐记忆与谎言，再抖标旗、敲铜钟定局。'
          : '回到名册查清节点——今晚排班册与历年缺页皆已查明，顺着纸痕灵丝一跳即可直赴后殿查残件。',
      );
    } else {
      this.guideNodeId = this.recommendedNodeId();
      this.snapCameraToCurrentWithoutCurtain();
      this.say('阿澄', '香刚点燃。它会学我走路——看纸扎马指的方向，落点不亮的是它。先引开管事查册，再去杂物间。');
    }
  }

  private finish3(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.clearSave3();
    this.endingT = 0.0;
    this.endingDuration = 3.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.flags.update1 = true;
    this.triggerStageBeat(this.npos('bell').x, this.npos('bell').y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'warm',
      duration: 1.55,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(this.npos('bell').x, this.npos('bell').y, 0.024, 1.05);
    }
    this.pushStageBark('ayong', '厝边头尾，有话天亮讲——先过桥！', 'callout', 2.4);
    this.pushStageBark('xiaoying', '这页西巷除名残页我先收着，桥头再对质！', 'relieved', 2.2);
    this.say(
      '阿勇',
      '祖钟沉鸣定住满坪喧哗！阿勇按住轿杠扬声喝道：「厝边头尾，有话天亮讲——先过桥！」小英攥紧西巷户籍残页退后收势，今夜队伍不散了。',
    );
    this.completeDialogue();
  }

  // ================= Chapter 4 =================
  public ch4NpcDefaults(): Record<string, Vec2> {
    return {
      miaozhu: vec2(285, 360),
      dengjiang: vec2(345, 364),
      ayong: vec2(578, 360),
      liushu: vec2(718, 358),
      xiaoying: vec2(782, 360),
      adi: vec2(1135, 326),
      shuisheng: vec2(1230, 324),
      xishu: vec2(2128, 336),
      ferryman: vec2(2362, 348),
    };
  }

  public ch4NpcCrossedPositions(): Record<string, Vec2> {
    return {
      ayong: vec2(1265, 326),
      liushu: vec2(1505, 330),
      shuisheng: vec2(1575, 330),
      xiaoying: vec2(1650, 326),
      miaozhu: vec2(1795, 336),
      dengjiang: vec2(1915, 338),
      adi: vec2(1995, 344),
      xishu: vec2(2128, 336),
      ferryman: vec2(2362, 348),
    };
  }

  public syncCh4DynamicGraph(): void {
    this.graph = cloneGraph(CH4_GRAPH);
    const link = (a: string, b: string) => {
      if (!this.nodes[a] || !this.nodes[b]) return;
      if (!this.graph[a]) this.graph[a] = [];
      if (!this.graph[b]) this.graph[b] = [];
      if (!this.graph[a].includes(b)) this.graph[a].push(b);
      if (!this.graph[b].includes(a)) this.graph[b].push(a);
    };
    const unlink = (a: string, b: string) => {
      if (this.graph[a]) this.graph[a] = this.graph[a].filter((x) => x !== b);
      if (this.graph[b]) this.graph[b] = this.graph[b].filter((x) => x !== a);
    };
    // West Bridgehead and East Bank start severed across the misty river span:
    // after reinforcing the bridge, player must ride/relay via Ayong's bridge-inspection lantern (carry_lantern4)
    // to reach the East Bank; lighting riverlamp or reaching update2 then opens permanent cross-bridge return filaments!
    unlink('bridgerope', 'palanquin');
    unlink('bridgerope', 'riverlamp');
    unlink('sedanrope', 'boat');

    if (this.flags.crossed && (this.flags.bridge_return_lit || this.flags.update2)) {
      link('sedanrope', 'palanquin');
      link('lampstand', 'palanquin');
      link('bridgerope', 'palanquin');
      link('riverlamp', 'bridgerope');
    }
    if (this.flags.update2) {
      link('paperfig', 'lampstand');
      link('gong', 'lampstand');
      link('lampstand', 'papercargo');
    }
    this.syncMobileVesselGraphLinks();
  }

  private ch4ResetState(): void {
    this.nodes = cloneNodes(CH4_NODES);
    this.graph = cloneGraph(CH4_GRAPH);
    this.flags = {};
    this.clean4 = {};
    this.squeezed4 = {};
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.opp4Pos = 'paperfig';
    this.opp4Idx = 0;
    this.opp4Timer = 45.0;
    this.bmActive = false;
    this.bmRound = 0;
    this.bmWindowOpen = false;
    this.bmWindow = 0.0;
    this.bmGap = 0.0;
    this.bmTeachUsed = false;
    this.bmFirstDone = false;
    this.npcPos = this.ch4NpcDefaults();
    this.npcWalking = {};
    resetMobileVesselRuntimeState(this.mobileVesselState);
    this.injectMobileVesselNode();
    this.syncCh4DynamicGraph();
  }

  public startChapter4(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 4;
    this.preloadChapter(4);
    this.triggerChapterTransition(4);
    this.ch4ResetState();
    this.phase = 'tutorial';
    this.current = 'shrine';
    this.prevCurrent = 'shrine';
    this.spirit = true;
    this.remaining = 360.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.pushStageBark('dengjiang', '今年这老木桥，不知稳不稳当……', 'idle', 2.3);
    this.say(
      '庙祝公',
      '过桥先敬土地，香过半才起轿。隔桥望去，东岸河埠棚边的纸扎人正缓缓转头望向桥头——它在等过桥的队伍。',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的物件，就能附过去。');
    this.startAmbience();
  }

  public startIncense4(): void {
    this.chapter = 4;
    const keepRopeSeen = Boolean(this.flags.rope_seen);
    this.ch4ResetState();
    if (keepRopeSeen) this.flags.rope_seen = true;
    this.phase = 'playing';
    this.current = 'shrine';
    this.prevCurrent = 'shrine';
    this.spirit = false;
    this.remaining = 360.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.say('庙祝公', '第四炷过桥香点上了——趁香过半起轿之前，先查清老桥栏绳的险情护住金身过桥，再去东岸河埠听清纸扎人嘴里的旧话。');
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private opp4MoveTo(st: string): void {
    this.opp4Pos = st;
    this.opp4Idx = this.opp4Seq.indexOf(st);
    this.opp4Timer = 45.0;
    if (st === this.current && this.phase === 'playing') {
      this.squeezeOut4(st);
      return;
    }
    if (st === 'paperfig') {
      this.bmMaybeEnter();
    }
  }

  private opp4Advance(): void {
    for (let step = 1; step < this.opp4Seq.length; step++) {
      const ni = (this.opp4Idx + step) % this.opp4Seq.length;
      const st = this.opp4Seq[ni];
      if (this.clean4[st]) continue;
      if (st === this.current && this.squeezed4[st]) continue;
      this.opp4MoveTo(st);
      return;
    }
    this.opp4Timer = 45.0;
  }

  private squeezeOut4(st: string): void {
    this.squeezed4[st] = true;
    let dest = this.prevCurrent;
    if (dest === st || dest === '' || dest === this.current) dest = 'shrine';
    this.current = dest;
    this.remaining = Math.max(0.0, this.remaining - 10.0);
    this.audio.playFx('rewind', -9.0);
    this.say('阿澄', '器物里猛地一沉——我被它挤回邻近器物，香火跟着矮了一截。寻常占位时，可借相邻响器将它惊走。');
    this.saveGame();
  }

  private scare4(): boolean {
    if (this.opp4Pos === '' || this.bmActive) return false;
    if (!this.canAcousticReach(this.current, this.opp4Pos)) return false;
    const from = this.opp4Pos;
    if (from !== 'paperfig') this.clean4[from] = true;
    this.opp4Advance();
    this.say('阿澄', '惊走了。它跳去了别处，这件物件它不敢再回。');
    this.bumpBehavior('drive');
    return true;
  }

  private bmMaybeEnter(): void {
    if (this.phase !== 'playing' || this.bmActive) return;
    if (this.opp4Pos !== 'paperfig') return;
    if (!this.flags.crossed) return;
    if (this.bmRound >= 3) return;
    if (this.bmRound === 2 && !this.flags.newsedan_done) return;
    if (this.bmRound === 2 && !this.flags.memory_seen) return;
    this.bmActive = true;
    this.bmWindowOpen = false;
    this.bmGap = 0.65;
    this.say('纸扎人', '河埠纸扎人的头蓦地定住，纸糊唇间沙沙漏出半截字音——它在借纸扎人的嘴说话，等一声应答。');
    this.audio.playFx('borrowmouth');
  }

  private bmOpenWindow(): void {
    this.bmWindowOpen = true;
    this.bmWindow = this.bmRound === 0 && !this.bmFirstDone ? 30.0 : 20.0;
    this.playNodeFx('paper_rustle', 'paperfig', -6.0);
    if (this.bmRound === 0 && !this.bmFirstDone) {
      this.guideNodeId = 'gong';
      this.say(
        '阿澄',
        `纸扎人沙哑吐出半句：「${BM_FRAGS[this.bmRound]}」——它开口说话时，响器不是驱赶而是回话！去它身旁的开道锣或神轿按 E 应它一声。`,
      );
    } else {
      this.say('纸扎人', `「${BM_FRAGS[this.bmRound]}」——纸唇微颤，正静静等着身旁的锣铃回话。`);
    }
  }

  private bmAnswer(): void {
    this.bmWindowOpen = false;
    this.bmFirstDone = true;
    this.audio.playAnswer(this.answerKindFor(this.current));
    const r = this.bmRound;
    this.bmRound += 1;
    this.bumpBehavior('answer');
    if (r === 0) {
      this.say('陈阿灶', '「把我的路……还给我。」——第一句终于连成了整话，活人耳里只听见一阵急促纸响和一个清晰的「路」字。');
      this.bmGap = 0.8;
    } else if (r === 1) {
      this.flags.update2 = true;
      this.bmActive = false;
      this.syncCh4DynamicGraph();
      this.guideNodeId = !this.flags.memory_seen ? 'lampstand' : 'papercargo';
      this.pushStageBark('miaozhu', '引路空轿过站要响锣报到……他要的是西巷那站！', 'startled', 2.6);
      this.pushStageBark('dengjiang', '那是西巷纸扎匠陈阿灶！当年泄洪弃了西巷啊！', 'callout', 2.8);
      this.triggerStageBeat(this.npos('paperfig').x, this.npos('paperfig').y, 'truth', {
        letterbox: true,
        liangxiang: true,
        flash: 'warm',
        duration: 1.6,
      });
      this.say(
        '老花灯匠',
        '「宫门……土地庙……溪尾街……桥头……西巷！」老花灯匠听见纸响里漏出的站名，眼眶骤红：「扎引路空轿的人叫陈阿灶！六十三年前山洪堵桥，长老掘口泄洪淹了西巷十几户人家，又撕页立规每年过桥即返镇住对岸，他抱着纸轿等补走西巷这一站，一等就是六十三年……」',
      );
      this.opp4Advance();
    } else {
      this.bmActive = false;
      this.finish4();
      return;
    }
    this.saveGame();
  }

  private bmScareAway(): void {
    this.bmActive = false;
    this.bmWindowOpen = false;
    this.bmGap = 0.0;
    this.say('阿澄', '响得太急把它惊走了……不过纸扎人没留下净记，它绕一圈还会回来把话说完。');
    this.bumpBehavior('drive');
    this.opp4Advance();
    this.saveGame();
  }

  private ringerPre4(): boolean {
    if (this.bmActive) {
      const adj = this.canAcousticReach(this.current, 'paperfig');
      if (this.bmWindowOpen) {
        if (adj) this.bmAnswer();
        else this.say('阿澄', '离它太远，它听不见。');
        return true;
      }
      if (adj) {
        if (!this.bmTeachUsed) {
          this.bmTeachUsed = true;
          this.say('阿澄', '它正在攒气续下一句——这时候猛敲是驱赶，等它把半截碎句吐出口再应答。');
        } else {
          this.bmScareAway();
        }
        return true;
      }
      return false;
    }
    if (this.scare4()) return true;
    return false;
  }

  private noise4(): void {
    if (this.flags.reinforced) {
      this.say('阿澄', '响声滚过桥头。桥栏缠固过了，震一震，不碍事。');
      return;
    }
    const n = Number(this.flags.bridge_noise ?? 0) + 1;
    this.flags.bridge_noise = n;
    if (n >= 3) {
      this.fail4('桥头的响器连敲三下，震动提前崩断了割伤的栏绳——队伍还没上桥，今夜却到此为止了。', 'early_break');
    } else if (n === 1) {
      this.say('阿澄', '声浪撞上老桥栏杆，割口麻丝跟着直颤——桥栏没缠固之前，桥头的响器千万别乱敲！');
    } else {
      this.say('阿澄', '割伤的桥栏绳已绷到极限！再乱敲一记响器，栏绳当场就要崩断了！');
    }
  }

  private tryCross4(): void {
    if (this.flags.crossed) return;
    if (!(this.flags.rope_seen && this.flags.warn_done && this.flags.reinforced)) return;
    this.flags.crossed = true;
    this.flags.update1 = true;
    // Advance the crossing procession over the bridge arch to the East bridgehead so they briskly step into their East Bank landing stations
    const bridgeExitStart: Record<string, Vec2> = {
      ayong: vec2(1155, 326),
      liushu: vec2(1325, 330),
      shuisheng: vec2(1400, 330),
      xiaoying: vec2(1475, 326),
      miaozhu: vec2(1615, 334),
      dengjiang: vec2(1735, 336),
      adi: vec2(1815, 340),
    };
    for (const [cid, pos] of Object.entries(bridgeExitStart)) {
      if ((this.npcPos[cid]?.x ?? 0) < pos.x) {
        this.npcPos[cid] = pos;
      }
    }
    this.syncCh4DynamicGraph();
    this.startShake();
    if (this.nodes.paperfig) {
      const pf = this.npos('paperfig');
      this.triggerOffscreenPiP(pf.x, pf.y, '东岸河埠 · 纸扎人欲借嘴传话', '过溪落轿', {
        duration: 2.1,
      });
    }
    this.guideNodeId = this.flags.eastbank_reached
      ? !this.flags.memory_seen
        ? 'lampstand'
        : 'gong'
      : 'carry_lantern4';
    this.pushStageBark('xiaoying', '大伙都瞧见了——祠堂换的绳，根根都是刀割的！', 'callout', 2.5);
    this.pushStageBark('ayong', '金身稳稳过桥了！我提引路灯在桥拱再巡护一遭！', 'callout', 2.4);
    this.say(
      '阿勇',
      '三层轿绳死死箍住割口，神轿稳稳当当过了老木桥！东岸河埠落轿，江面浓雾却隔断了直扑东岸的灵丝——阿勇正提着引路灯在石桥拱顶来回巡护，切入灵域附向引路灯随行过桥，便能落进东岸神轿！',
    );
    this.bmMaybeEnter();
    this.saveGame();
  }

  private act4(): void {
    if (this.actMobileVessel()) return;
    if (this.phase === 'explore' && this.current === 'shrine') {
      this.playNodeFx('shrine');
      this.startIncense4();
      return;
    }
    if (this.phase !== 'playing' && this.current !== 'shrine') {
      this.playNodeFx('shrine');
      if (this.phase === 'tutorial') this.phase = 'explore';
      this.guideNodeId = 'shrine';
      this.say('阿澄', '桥头风急，过桥香尚未点燃——先附回西岸「桥头土地龛」按 E（或按 F）点燃第四炷过桥香，再验绳拦轿！');
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    switch (this.current) {
      case 'shrine':
        this.playNodeFx('shrine');
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.say('阿澄', '火星上窜，土地龛的香烟打了个旋。土地公有主之地，那东西近不得这儿——再对土地龛按一次 E（或按 F），即可点燃第四炷过桥香。');
        } else {
          this.say('阿澄', '火星上窜，过桥香的烟笔直。香过半，才起轿。');
        }
        break;
      case 'bridgebell':
        if (!this.ringerPre4()) {
          this.playNodeFx('bridgebell');
          if (!this.flags.warn_bell) {
            this.flags.warn_bell = true;
            this.guideNodeId = 'lampstand';
            this.pushStageBark('ayong', '系桥铜铃怎响了？看桥栏那边！', 'startled', 2.1);
            this.say('阿澄', '系桥铜铃脆响一声，桥头众人齐齐抬头望向桥栏——趁他们看过来，快举高花灯把断口照出来！');
          } else {
            this.noise4();
          }
        }
        break;
      case 'bridgerope':
        this.playNodeFx('bridgerope');
        if (!this.flags.rope_seen) {
          this.flags.rope_seen = true;
          this.guideNodeId = 'bridgebell';
          this.say(
            '阿澄',
            '栏绳在手里一沉——新换的麻绳竟被人用利刃齐齐割断一半，跟灯架、顺兴茶匾如出一辙！重轿一上桥准会崩断，这座桥是被人动了手脚的！',
          );
        } else if (this.flags.reinforced) {
          this.say('阿澄', '缠固三层的栏绳沉甸甸的，割口被压在绳股里。这一段，稳了。');
        } else {
          this.remaining = Math.max(0.0, this.remaining - 20.0);
          const rs = Number(this.flags.rope_shakes4 ?? 0) + 1;
          this.flags.rope_shakes4 = rs;
          if (rs >= 2) {
            this.fail4('第二下盲晃，割伤的栏绳当场崩断——桥未断、人未上桥，可今夜过桥无望，半程中断。', 'early_break');
          } else {
            this.guideNodeId = !this.flags.warn_bell ? 'bridgebell' : 'sedanrope';
            this.say('阿澄', '栏绳猛晃，割口又崩开一线，香期折损二十秒。没加固之前别再晃它——先让活人看见并缠牢备用绳！');
          }
        }
        break;
      case 'lampstand':
        this.playNodeFx('lantern');
        if (this.flags.crossed && !this.flags.memory_seen) {
          this.flags.memory_seen = true;
          this.guideNodeId = this.flags.update2 && !this.flags.newsedan_done ? 'papercargo' : 'gong';
          this.triggerStageBeat(this.npos('lampstand').x, this.npos('lampstand').y, 'truth', {
            letterbox: true,
            flash: 'warm',
            duration: 1.45,
          });
          this.say(
            '阿澄',
            '花灯担受潮的竹骨刺痛指尖，坠落前的记忆彻底拼合——傍晚我攥着割绳去问庙祝公，他支吾不敢接；我独自爬上竹棚脚下脆响，坠落前最后一眼，分明看见水生站在祠堂库房门口一语不发！',
          );
          if (this.opp4Pos === 'paperfig') this.bmMaybeEnter();
        } else if (!this.flags.warn_bell) {
          this.guideNodeId = 'bridgebell';
          this.say('阿澄', '花灯举高扫过桥栏，可桥头众人正低头整装没人抬头——得先摇响系桥铜铃把人叫起来，再举灯照断口。');
        } else if (!this.flags.warn_lit) {
          this.flags.warn_lit = true;
          this.guideNodeId = 'drum';
          this.pushStageBark('xiaoying', '阿勇哥快看！桥栏主绳裂开一道口子！', 'startled', 2.3);
          this.say('小英', '花灯暖光稳稳打在桥栏割口上——阿勇和小英都看清那道刀痕了，只差一记重鼓喝停队伍！');
        } else {
          this.say('阿澄', '花灯举高，灯光稳稳压在桥栏上。断口在光里，清清楚楚。');
        }
        break;
      case 'drum':
        if (!this.ringerPre4()) {
          if (this.flags.warn_lit && !this.flags.warn_done) {
            this.flags.warn_done = true;
            this.guideNodeId = 'sedanrope';
            this.playSound('drum');
            this.pushStageBark('ayong', '停轿！！桥栏绳被人割了！', 'callout', 2.4);
            this.say('阿勇', '一记不合节拍的急鼓轰然砸落——阿勇听出警讯，当场扬手吼停整支神轿队伍！接下来去轿绳担取备用绳缠固桥栏。');
          } else {
            this.playSound('drum');
            this.noise4();
          }
        }
        break;
      case 'sedanrope':
        this.playNodeFx('sedanrope');
        if (!this.flags.reinforced) {
          this.flags.reinforced = true;
          this.pushStageBark('ayong', '取整捆备用轿绳，把桥栏缠死三层！', 'callout', 2.3);
          this.say('阿勇', '备具坪里麻绳轻响，阿勇一眼瞧见整捆备用轿绳，当即带人将桥栏割口缠固了结结实实三层！');
        } else {
          this.say('阿澄', '轿绳担上，整捆备用绳还码着。桥栏已经缠固，用不上了。');
        }
        break;
      case 'palanquin':
        if (!this.ringerPre4()) {
          this.playNodeFx('palanquin');
          this.playSound('bell');
          this.say('阿澄', '轿铃响。金身在座的轿——它坐不进去，只能在队尾一带打转。');
        }
        break;
      case 'gong':
        if (!this.ringerPre4()) {
          this.playNodeGong();
          this.say('阿澄', '锣声滚过河埠的水面，惊起一串涟漪。');
        }
        break;
      case 'paperfig':
        this.playNodeFx('paper_rustle');
        if (this.bmActive) {
          this.say('阿澄', '纸扎人的头停住了，嘴部纸响断续——它在借这张嘴说话。等它把碎句说出口，用相邻的响器回它的话。');
        } else if (this.opp4Pos !== '') {
          const targetName = this.nodes[this.opp4Pos]?.name ?? '暗处器物';
          this.say('阿澄', `纸扎人的头缓缓转着，笔直朝向「${targetName}」——纸扎物认魂不认人，可借相邻响器将它赶回河埠借嘴说话。`);
        } else {
          this.say('阿澄', '纸扎人的头垂着，一动不动。');
        }
        break;
      case 'papercargo':
        if (this.bmActive && this.bmWindowOpen) {
          this.say('阿澄', '它听不懂这个。');
        } else if (this.flags.update2 && !this.flags.newsedan_done) {
          this.flags.newsedan_done = true;
          this.guideNodeId = !this.flags.memory_seen ? 'lampstand' : 'gong';
          this.playNodeFx('papercargo');
          this.pushStageBark('xishu', '旧轿走了六十三年，我给它重扎一顶正经的。', 'idle', 2.5);
          this.say(
            '细叔',
            '纸料轻响，细叔当众摊开竹篾色纸，手稳如常地扎起一顶崭新的引路小轿，郑重供在河埠棚下：「旧的那顶走了六十三年，该歇了。胶己人的活，慢慢做。」',
          );
          this.bmMaybeEnter();
        } else if (!this.flags.paper_sample_seen) {
          this.flags.paper_sample_seen = true;
          this.playNodeFx('papercargo');
          this.say('阿澄', '纸料担底压着一张发黄的六十三年前引路轿旧纸样，边角还留着半个苍劲的「灶」字起笔。');
        } else {
          this.playNodeFx('papercargo');
          this.say('阿澄', '纸料担沙沙作响。细叔的行李，竹篾色纸码得整整齐齐。');
        }
        break;
      case 'riverlamp':
        this.playNodeFx('riverlamp');
        if (this.flags.crossed && !this.flags.bridge_return_lit) {
          this.flags.bridge_return_lit = true;
          this.syncCh4DynamicGraph();
          if (this.bmActive && !this.flags.bm_lit) {
            this.flags.bm_lit = true;
            this.say('阿澄', '马灯举高，一边照亮纸扎人微颤的纸唇，一边将回程桥面照得通明——东西两岸的灵丝已一脉贯通，随时可回望西岸花灯担！');
          } else {
            this.say('阿澄', '马灯举高，照亮回程的桥面，东西两岸的灵丝随之彻底贯通！水光在灯下碎成一片。');
          }
        } else if (this.bmActive && !this.flags.bm_lit) {
          this.flags.bm_lit = true;
          this.say('阿澄', '马灯举高照亮纸扎人的脸，纸唇翕动看得一清二楚——等它吐出碎句时，在身旁的开道锣或神轿回它一声。');
        } else {
          this.say('阿澄', '马灯举高，照亮回程的桥面，也照着棚边。水光在灯下碎成一片。');
        }
        break;
      case 'boat':
        this.playNodeFx('boat');
        if (!this.flags.boat_seen) {
          this.flags.boat_seen = true;
          this.say(
            '船工',
            '船身轻晃，老船工叹了口气：「俺爹那辈说，六十三年前涨水那夜，摆渡人一船一船往高处送西巷百姓——送到的都在，差的那几位，是没等到船。」',
          );
        } else {
          this.say('阿澄', '渡船在索上轻轻晃。溪雾散后，渡口灯影遥遥映着西岸备具坪。');
        }
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    if (
      this.phase === 'playing' &&
      !this.bmActive &&
      this.opp4Pos !== '' &&
      !['bridgebell', 'drum', 'gong', 'palanquin'].includes(this.current) &&
      this.canAcousticReach(this.current, this.opp4Pos)
    ) {
      this.dialogue += ' 旁边器物里的红影纹丝不动——寻常动静惊不走它。';
    }
    this.appendTip('act', '对，就是这么用物件的本事：先在灵域选好物件，Tab 回现实，按 E 动手。');
    this.tryCross4();
    this.saveGame();
  }

  private tickCh4(delta: number): void {
    const step = delta * this.timeScale;
    if (this.bmActive) {
      if (this.bmWindowOpen) {
        this.bmWindow -= step;
        if (this.bmWindow <= 0.0) {
          this.bmWindowOpen = false;
          this.bmGap = 0.65;
          this.say('纸扎人', `「${BM_FRAGS[this.bmRound]}」——纸唇轻轻合拢又微张，正等着再吐一遍碎句。`);
        }
      } else if (this.bmGap > 0.0) {
        this.bmGap -= step;
        if (this.bmGap <= 0.0) {
          this.bmOpenWindow();
        }
      }
    } else if (this.opp4Pos !== '') {
      this.opp4Timer -= step;
      if (this.opp4Timer <= 0.0) {
        this.opp4Advance();
      }
    }
  }

  private fail4(reason: string, kind: string): void {
    this.failKind = kind;
    const fp =
      kind === 'unfinished'
        ? this.nodes.paperfig
          ? this.npos('paperfig')
          : vec2(2042, 320)
        : this.nodes.bridgerope
          ? this.npos('bridgerope')
          : vec2(953, 363);
    const callout =
      kind === 'bridge_fall'
        ? '桥栏断绳惊魂 · 队伍受阻'
        : kind === 'unfinished'
          ? '借口未竟 · 雾合东岸'
          : '桥身剧震 · 巡境中断';
    this.beginChapterFailureDrama(fp, callout, kind === 'unfinished' ? 'celadon' : 'crimson', 4.2);
    this.pushStageBark('xiaoying', '小心桥栏！！快退回西岸！', 'startled', 2.4);
    if (kind === 'bridge_fall') {
      this.say(
        '阿澄',
        `${reason} 河岸小轿里漏出半声焦急的「栏」字纸响——它比谁都怕这座老桥再塌一次。先去桥栏绳验清割口，再以铜铃、花灯、潮鼓叫停队伍缠固桥栏。`,
      );
    } else if (kind === 'unfinished') {
      let hint = '纸扎人开口吐出碎句时，在身旁的开道锣或神轿应答它，别急着驱赶。';
      if (this.bmRound >= 1 && !this.flags.update2) {
        hint = '它数到桥头便停住了——在身旁响器应答它，接上它没走完的那一站。';
      }
      if (this.flags.update2) {
        hint = '回花灯担拾回坠落记忆，再让细叔在纸料担扎好新引路轿，它才肯把最后一句说完。';
      }
      this.say('阿澄', `${reason} ${hint}`);
    } else {
      this.say('阿澄', `${reason} 桥栏未缠固前禁不住乱晃与猛震——先让众人看清割口缠牢备用绳，再护送神轿过桥。`);
    }
  }

  private retry4(): void {
    const wasU1 = Boolean(this.flags.update1 || this.flags.crossed);
    const wasU2 = Boolean(this.flags.update2);
    const wasMem = Boolean(this.flags.memory_seen);
    const wasNewSedan = Boolean(this.flags.newsedan_done);
    this.clearSave4();
    this.startChapter4();
    this.phase = 'explore';
    this.startIncense4();
    this.spirit = true;
    if (wasU2) {
      this.flags.rope_seen = true;
      this.flags.warn_bell = true;
      this.flags.warn_lit = true;
      this.flags.warn_done = true;
      this.flags.reinforced = true;
      this.flags.crossed = true;
      this.flags.eastbank_reached = true;
      this.flags.bridge_return_lit = true;
      this.flags.update1 = true;
      this.flags.update2 = true;
      if (wasMem) this.flags.memory_seen = true;
      if (wasNewSedan) this.flags.newsedan_done = true;
      this.seenUpdate1 = true;
      this.seenUpdate2 = true;
      this.npcPos = this.ch4NpcCrossedPositions();
      this.syncCh4DynamicGraph();
      this.bmRound = 2;
      this.bmFirstDone = true;
      this.opp4Pos = 'paperfig';
      this.current = 'gong';
      this.prevCurrent = 'gong';
      this.remaining = 240.0;
      this.bmMaybeEnter();
      this.guideNodeId = this.recommendedNodeId();
      this.snapCameraToCurrentWithoutCurtain();
      this.saveGame();
      this.say('阿澄', '回到西巷旧事揭明之后——神轿已过桥，只需拾回花灯记忆、让细叔扎妥新轿，再听完最后一句应答。');
    } else if (wasU1) {
      this.flags.rope_seen = true;
      this.flags.warn_bell = true;
      this.flags.warn_lit = true;
      this.flags.warn_done = true;
      this.flags.reinforced = true;
      this.flags.crossed = true;
      this.flags.eastbank_reached = true;
      this.flags.bridge_return_lit = true;
      this.flags.update1 = true;
      this.seenUpdate1 = true;
      this.npcPos = this.ch4NpcCrossedPositions();
      this.syncCh4DynamicGraph();
      this.current = 'gong';
      this.prevCurrent = 'gong';
      this.remaining = 270.0;
      this.bmMaybeEnter();
      this.guideNodeId = this.recommendedNodeId();
      this.snapCameraToCurrentWithoutCurtain();
      this.saveGame();
      this.say('阿澄', '回到金身安然过桥之后——桥栏已缠固，接下来只需在东岸河埠以锣铃应答纸扎人的借嘴遗言。');
    } else {
      this.guideNodeId = this.recommendedNodeId();
      this.snapCameraToCurrentWithoutCurtain();
      this.say('阿澄', '香刚点燃。先看桥栏，再铃、光、鼓；它借纸扎人的嘴说话时，响器是回话，不是驱赶。');
    }
  }

  private finish4(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.clearSave4();
    this.endingT = 0.0;
    this.endingDuration = 3.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.triggerStageBeat(this.npos('paperfig').x, this.npos('paperfig').y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'warm',
      duration: 1.6,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(this.npos('paperfig').x, this.npos('paperfig').y, 0.026, 1.05);
    }
    this.pushStageBark('dengjiang', '原来宫埕急铃和老街压鼓……全是他在救人！', 'startled', 2.4);
    this.pushStageBark('miaozhu', '六十三年前欠他的那一声锣啊……', 'startled', 2.4);
    this.audio.tryPlayOptionalVoiceCue('vo_ch4_azao_truth', 0, -1.6, false);
    this.say(
      '陈阿灶',
      '「那年……他们没响锣。今晚我的急铃、敲鼓，都不是挡路——是救人！」三轮回话终成整句，河埠众人听得满场失声。',
    );
    this.completeDialogue();
  }

  // ================= Chapter 5: Wangye Temple Night Vigil (长明续命灯) =================
  public ch5NpcDefaults(): Record<string, Vec2> {
    return {
      miaozhu: vec2(315, 492),
      xiaoying: vec2(760, 492),
      shuisheng: vec2(1295, 474),
      lianshen: vec2(1715, 482),
      adi: vec2(2055, 484),
      ayong: vec2(2135, 474),
      laobo: vec2(2358, 482),
      liushu: vec2(2445, 472),
      xishu: vec2(2872, 482),
    };
  }

  public syncCh5VigilDynamicGraph(): void {
    this.graph = cloneGraph(CH5_GRAPH);
    if (this.seg5 === 3 && this.flags.people_ready) {
      const link = (a: string, b: string) => {
        if (!this.nodes[a] || !this.nodes[b]) return;
        if (!this.graph[a]) this.graph[a] = [];
        if (!this.graph[b]) this.graph[b] = [];
        if (!this.graph[a].includes(b)) this.graph[a].push(b);
        if (!this.graph[b].includes(a)) this.graph[b].push(a);
      };
      link('porridge', 'everlamp');
      link('cake', 'everlamp');
    }
    this.syncMobileVesselGraphLinks();
  }

  private ch5ResetState(): void {
    this.nodes = cloneNodes(CH5_NODES);
    this.flags = {};
    this.seg5 = 1;
    this.npcPos = this.ch5NpcDefaults();
    this.npcWalking = {};
    resetMobileVesselRuntimeState(this.mobileVesselState);
    this.injectMobileVesselNode();
    this.syncCh5VigilDynamicGraph();
    this.clean5 = {};
    this.squeezed5 = {};
    this.trade5Used = 0;
    this.seg5Snap = {};
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.seenUpdate3 = false;
    this.failKind = '';
    this.opp5Pos = 'candle';
    this.opp5Idx = 1;
    this.opp5Timer = 18.0;
    this.wait5 = false;
    this.wait5Left = 0.0;
    this.yield5Left = 0.0;
    this.yield5From = '';
    this.adi5Left = 0.0;
    this.adi5Pause = 0.0;
    this.bang5Used = false;
    this.teach5Done = false;
    this.teach5Scare = false;
    this.beat5Done = false;
  }

  public startChapter5(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 5;
    this.preloadChapter(5);
    this.triggerChapterTransition(5);
    this.ch5ResetState();
    this.phase = 'tutorial';
    this.current = 'everlamp';
    this.prevCurrent = 'everlamp';
    this.spirit = true;
    this.remaining = 180.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.say(
      '庙祝公',
      '队伍刚过石桥验明断绳，管事叔却借连出三道凶兆的老规矩假传宗祠急令把全队催回王爷宫，宫埕里不明就里的人正往外散。庙祝公守在六叔公与他轮班护了六十三年的长明灯前，攥着见底的旧油瓶红着眼朝帘幕低垂的后厢哑声道：「外头山洪冲断了去镇卫生院的路，后厢里那口气全指着这盏六十三年没灭过的长明灯吊着——今晚宫里的续命香，绝不能断！」我心头猛地一震：我自坠棚后一直随神轿在外奔走，后厢里吊着气的人是谁？',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的器物，就能附过去。');
    this.startAmbience();
  }

  public startIncense5(): void {
    this.chapter = 5;
    this.ch5ResetState();
    this.seg5Begin(1, true);
  }

  private seg5Begin(n: number, announce: boolean, resnap: boolean = true): void {
    this.seg5 = n;
    if (resnap) {
      this.seg5Snap = {
        trade: this.trade5Used,
        clean: deepClone(this.clean5),
        flags: deepClone(this.flags),
      };
    }
    this.remaining = CH5_SEG_DUR[n - 1];
    this.current = 'everlamp';
    this.prevCurrent = 'everlamp';
    if (n === 1) this.spirit = false;
    this.squeezed5 = {};
    this.yield5Left = 0.0;
    this.yield5From = '';
    this.adi5Pause = 0.0;
    this.adi5Left = n === 2 ? 120.0 : 0.0;
    this.npcPos = this.ch5NpcDefaults();
    this.npcWalking = {};
    resetStageRoutineDirectorState(this.stageRoutineState);
    resetMobileVesselRuntimeState(this.mobileVesselState);
    this.injectMobileVesselNode();
    this.syncCh5VigilDynamicGraph();
    const st = CH5_SEG_OPEN[n - 1];
    this.opp5Pos = st;
    this.opp5Idx = this.opp5Seq.indexOf(st);
    this.opp5Timer = 18.0;
    this.wait5 = true;
    this.wait5Left = n === 1 && !this.teach5Done ? 28.0 : 22.0;
    this.audio.playFx('waitstill');
    if (n === 1) this.teach5Done = true;
    this.phase = 'playing';
    if (announce) {
      if (n === 1) {
        this.pushStageBark('miaozhu', '灯盏里的陈油见底了，怕熬不到五更……', 'startled', 2.4);
        this.say(
          '庙祝公',
          '第一炷守宫香点上了，长明灯盏里的陈油已快熬干，先拨亮灯芯看清油面。灯旁烛台那道环纹红影正在静候——它静候时，相邻响器轻响便是替它报到开价，三次为限。',
        );
      } else if (n === 2) {
        this.pushStageBark('adi', '香火路半途停了……莫非这支签反克着我哥？', 'startled', 2.4);
        this.say('阿澄', '更梆响过一记，第二炷守宫香点起。阿弟攥着那支替我招魂的竹签坐在宫门边，自责半途停轿又信了外头凶签带煞的流言，正要咬牙往宫门外走。');
      } else {
        this.pushStageBark('ayong', '还没散的弟兄，都往宫埕拢一拢！', 'callout', 2.4);
        this.say('阿澄', '第三炷守宫香点起。埕角那几个年轻队员还没走远，也没站回来——今夜的话，要等人暖齐了才能说透。');
      }
    }
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private opp5MoveTo(st: string): void {
    this.opp5Pos = st;
    this.opp5Idx = this.opp5Seq.indexOf(st);
    this.opp5Timer = 18.0;
    this.wait5 = true;
    this.wait5Left = 22.0;
    this.audio.playFx('waitstill');
    if (st === this.current && this.phase === 'playing') {
      this.squeezeOut5(st);
    }
  }

  private opp5AdvanceFrom(from: string): void {
    const startI = this.opp5Seq.indexOf(from);
    for (let step = 1; step < this.opp5Seq.length; step++) {
      const ni = (startI + step) % this.opp5Seq.length;
      const st = this.opp5Seq[ni];
      const allowFinalPaperfig = this.seg5 === 3 && !this.beat5Done && st === 'paperfig';
      if (this.clean5[st] && !allowFinalPaperfig) continue;
      if (st === this.current && this.squeezed5[st]) continue;
      this.opp5MoveTo(st);
      return;
    }
    this.opp5MoveTo(from);
  }

  private opp5Advance(): void {
    this.opp5AdvanceFrom(this.opp5Pos);
  }

  private squeezeOut5(st: string): void {
    this.squeezed5[st] = true;
    let dest = this.prevCurrent;
    if (dest === st || dest === '' || dest === this.current) dest = 'everlamp';
    this.current = dest;
    this.remaining = Math.max(0.0, this.remaining - 10.0);
    this.audio.playFx('rewind', -9.0);
    this.say('阿澄', '那件器物里猛地一沉——我被硬生生挤了出来，香火跟着矮了一截。等它起环纹静候时，再用相邻响器替它报到开价。');
    this.saveGame();
  }

  private scare5(): boolean {
    if (this.opp5Pos === '' || this.wait5 || this.yield5Left > 0.0) return false;
    if (!this.canAcousticReach(this.current, this.opp5Pos)) return false;
    const from = this.opp5Pos;
    if (this.seg5 === 1 && from === 'candle' && !this.teach5Scare && !this.flags.trade1_done) {
      this.teach5Scare = true;
      this.say('阿澄', '惊走了……可硬赶不留净记，灯旁的位子它转一圈还会回来。得趁它静候时，替它报到买下这一站。');
    } else {
      this.say('阿澄', '惊走了。它绕去别处——硬赶不留净记，它早晚还会转回来。');
    }
    this.bumpBehavior('drive');
    this.opp5Advance();
    this.saveGame();
    return true;
  }

  private trade5Do(station: string): void {
    this.trade5Used += 1;
    this.bumpBehavior('answer');
    this.clean5[station] = true;
    this.wait5 = false;
    this.opp5Pos = '';
    this.yield5Left = 120.0;
    this.yield5From = station;
    this.audio.playAnswer(this.answerKindFor(this.current));
    this.audio.playFx('trade');
    this.audio.playFx('yieldcue', -6.0);
    if (station === 'candle' && this.seg5 === 1) {
      this.flags.trade1_done = true;
      this.say(
        '阿澄',
        '响器轻点，尾音悠长——替它在正殿报一声「回宫」。那团红雾退往宫埕边的小轿候着，灯旁的位子腾空了，小英随时能近前添油。',
      );
    } else if (station === 'paperfig' && this.seg5 === 2) {
      this.flags.update2 = true;
      this.seg5Begin(3, false);
      this.pushStageBark('adi', '那纸人……在拦我？这签是替哥引魂的，我不走了！', 'startled', 2.5);
      this.say(
        '阿澄',
        '响器轻点，尾音悠长——替它在宫埕报一声「宫门」。红雾自纸扎人退向宫门，纸扎人的头缓缓追着转过去，正对上门口的阿弟。阿弟浑身一震，将那支引魂竹签重新贴紧心口，退回埕心哥哥的轿杠旁坐定。更梆再响，第三炷香点起。',
      );
    } else {
      const report = station === 'candle' ? '回宫' : '宫门';
      this.say('阿澄', `响器轻点，尾音悠长——替它报一声「${report}」。它退去小轿旁候位，这一站今夜不再回来。`);
    }
    this.saveGame();
  }

  private tradePre5(): boolean {
    if (this.seg5 === 3 && this.flags.verse_done && !this.flags.rope_done && this.current === 'palanquin') return false;
    if (this.yield5Left > 0.0 || this.opp5Pos === '') return false;
    const isRinger = ['drum', 'gong', 'palanquin'].includes(this.current);
    const adj = this.canAcousticReach(this.current, this.opp5Pos);
    if (this.wait5) {
      if (isRinger) {
        if (!adj) {
          this.say('阿澄', '离它太远，它听不见。');
          return true;
        }
        if (this.seg5 === 3 && this.opp5Pos === 'paperfig') {
          if (!this.beat5Done) {
            this.beat5Done = true;
            this.wait5 = false;
            this.opp5Pos = '';
            this.yield5Left = 30.0;
            this.yield5From = 'beat';
            this.audio.playAnswer('bell');
            this.say('阿澄', '「最后一次，等你回家的时候，我亲手给你报到。」响器轻应一声，那团雾微微起伏如颔首，悄然退开；宫埕石板上浮起一线淡雾，笔直指向西巷。');
          } else {
            this.say('阿澄', '不用了。最后一次，留着——留到送它回家的那一站。');
          }
          return true;
        }
        if (this.trade5Used >= 2) {
          this.say('阿澄', '「最后一次，等你回家的时候，我亲手给你报到。」报到锣记只剩最后一枚，它听懂了，红雾轻轻晃了晃，没有再催。');
          return true;
        }
        this.trade5Do(this.opp5Pos);
        return true;
      }
      return false;
    }
    if (isRinger && adj) return this.scare5();
    return false;
  }

  private checkPeople5(): void {
    if (this.flags.porridge_done && this.flags.cake_done && !this.flags.people_ready) {
      this.flags.people_ready = true;
      this.syncCh5VigilDynamicGraph();
      this.guideNodeId = 'everlamp';
      if (this.nodes.everlamp) {
        const ep = this.npos('everlamp');
        this.triggerOffscreenPiP(ep.x, ep.y, '正殿长明灯 · 庙祝公起身吐实', '暖火直通', {
          duration: 2.0,
        });
      }
      this.pushStageBark('miaozhu', '人都齐了……有件事，我瞒不住了。', 'callout', 2.5);
      this.dialogue += ' 散在各处的人都聚回宫埕，手里端着热食。庙祝公慢慢站起身，走到正殿门阶前——灵域暖丝已一脉连通长明灯！';
      this.saveGame();
    }
  }

  private act5(): void {
    if (this.actMobileVessel()) return;
    if (this.phase === 'explore' && this.current === 'everlamp') {
      this.playNodeFx('everlamp');
      this.startIncense5();
      return;
    }
    if (this.phase !== 'playing' && this.current !== 'everlamp') {
      this.playNodeFx('everlamp');
      if (this.phase === 'tutorial') this.phase = 'explore';
      this.guideNodeId = 'everlamp';
      this.say('阿澄', '宫里守夜香尚未点燃——先附回正殿「长明灯」按 E（或按 F）点燃第一炷守宫香，再护灯续油！');
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    if (this.phase === 'playing' && this.tradePre5()) {
      if (this.seg5 === 1 && this.flags.trade1_done) {
        this.guideNodeId = this.flags.oil_ready ? 'everlamp' : 'oilpot';
      } else if (this.seg5 === 3 && this.beat5Done) {
        this.guideNodeId = 'everlamp';
      }
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    if (this.phase === 'playing' && this.seg5 === 3 && this.flags.people_ready && !this.flags.verse_done) {
      this.flags.verse_done = true;
      this.guideNodeId = 'palanquin';
      this.audio.playFx('incense');
      this.pushStageBark('miaozhu', '这辈子，我都让签替我说话……', 'startled', 2.8);
      this.say(
        '庙祝公',
        '「绳上的刀口我傍晚就验出来了。阿澄攥着绳头来问我，我畏惧管事叔搬出镇煞老忌讳没敢接话，他才自己爬上竹棚……那支逢冲则避也是我早年私塞进签筒的。」老人声音发颤，「至于六十三年前的陈阿灶，善堂施棺簿上写得明明白白：施棺一口，葬西巷尾。当年泄洪弃巷的事从来不是没人记，是全村怕破镇煞局没人敢提。」',
      );
      this.flashId = this.current;
      this.flashT = 0.0;
      this.saveGame();
      return;
    }

    switch (this.current) {
      case 'everlamp':
        this.playNodeFx('everlamp');
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.say('阿澄', '灯芯一拨，火苗微颤——这盏由六叔公与庙祝公轮流添油守了六十三年的长明灯，油底已快熬干了。再对长明灯按 E（或按 F），点燃第一炷守宫香。');
        } else if (
          this.phase === 'playing' &&
          this.seg5 === 1 &&
          !this.flags.update1 &&
          this.flags.oil_ready &&
          this.yield5Left > 0.0 &&
          this.yield5From === 'candle'
        ) {
          this.flags.lamp_seen = true;
          this.flags.update1 = true;
          this.ch5LampBloomPos = this.npos('everlamp');
          this.ch5LampBloomT = 0.0;
          this.seg5Begin(2, false);
          this.guideNodeId = 'gong';
          this.pushStageBark('xiaoying', '灯芯立稳了！陈大夫说过，灯暖魂就归！', 'callout', 2.8);
          this.audio.tryPlayOptionalVoiceCue('vo_ch5_acheng_twist', 0, -1.8, false);
          this.say(
            '阿澄',
            '灯旁寒气一退，小英忙上前添足新油、拨起灯芯——火苗轰然立稳！庙祝公对着推开一线的后厢木门长舒一口气：「卫生所陈大夫傍晚摸过脉，阿澄浑身没外伤、脉象也稳，只是坠棚受惊走魂唤不醒，山洪封死出镇公路才留在后厢借六十三年长明灯吊魂……」我如遭雷击，透过门缝骤然看见竹榻上胸口微弱起伏的人竟是我自己！原来我撞散记忆一直自认已死——这一路阿弟咬牙顶上我的轿位、死死把竹签捂在心口，根本不是替亡兄尽孝，而是在照替身还愿老例，一步步替我扛轿招魂！更梆响起，第二炷香点亮。',
          );
        } else if (this.phase === 'playing' && this.seg5 === 1 && !this.flags.lamp_seen) {
          this.flags.lamp_seen = true;
          this.guideNodeId = !this.flags.oil_ready ? 'oilpot' : 'palanquin';
          this.say(
            '阿澄',
            '拨芯细看：灯盏里的陈油正一点点见底，撑不到后半夜；供桌烛台里盘着一道环纹红影，冷气逼得庙祝公几次伸手又缩回。整壶新油还在侧间添油壶里，近灯前也得先请它把位子让出来。',
          );
        } else if (this.phase === 'playing' && this.seg5 === 1 && !this.flags.update1) {
          if (!this.flags.oil_ready && !this.clean5.candle) {
            this.guideNodeId = 'oilpot';
            this.say('庙祝公', '「灯旁冷得扎骨头……新油还在侧间房里没取来呢。」');
          } else if (!this.flags.oil_ready) {
            this.guideNodeId = 'oilpot';
            this.say('阿澄', '灯旁的位子腾空了，可新油还没取来——去侧间碰响添油壶，小英便会想起来。');
          } else {
            this.guideNodeId = 'palanquin';
            this.say('阿澄', '让位的时候过了，它又转回灯旁那一带——等它静候时，再用相邻响器替它报到。');
          }
        } else if (this.phase === 'playing' && this.seg5 === 3 && this.flags.rope_done && !this.beat5Done) {
          this.guideNodeId = 'palanquin';
          this.say('阿澄', '还差最后一句承诺——它正在纸扎人里静候，去相邻的鼓、锣或神轿轻响一声应下它。');
        } else if (this.phase === 'playing' && this.seg5 === 3 && this.flags.rope_done) {
          this.finish5();
          return;
        } else {
          this.say('阿澄', '长明灯亮稳了。火是活人的火——它近不得这盏灯。');
        }
        break;
      case 'candle':
        this.playNodeFx('candle');
        if (this.clean5.candle) {
          this.say('阿澄', '烛焰轻燎，灯旁这一站已经报过到，它今夜不会再回来了。');
        } else {
          this.say('阿澄', '烛焰轻燎，供桌上的金纸卷了边。长明灯旁，冷气还没退净。');
        }
        break;
      case 'oilpot':
        this.playNodeFx('oilpot');
        if (this.phase === 'playing' && this.seg5 === 1 && !this.flags.oil_ready) {
          this.flags.oil_ready = true;
          this.guideNodeId = this.yield5Left > 0.0 && this.yield5From === 'candle' ? 'everlamp' : 'palanquin';
          this.pushStageBark('xiaoying', '差点忘了侧间这整壶新油！', 'callout', 2.2);
          this.say('小英', '壶盖叮当一响——侧间里的小英听见动静，忙把那整壶新油拎出来搁在供桌边待用。');
        } else {
          this.say('阿澄', '添油壶沉甸甸的。守夜的油，都在这一壶里。');
        }
        break;
      case 'palanquin':
        this.playNodeFx('palanquin');
        this.playSound('bell');
        if (this.phase === 'playing' && this.seg5 === 3 && this.flags.verse_done && !this.flags.rope_done) {
          this.flags.rope_done = true;
          this.flags.update3 = true;
          if (!this.beat5Done && this.opp5Pos !== 'paperfig') {
            this.yield5Left = 0.0;
            this.yield5From = '';
            this.opp5MoveTo('paperfig');
          }
          this.guideNodeId = !this.beat5Done ? 'gong' : 'everlamp';
          this.pushStageBark('shuisheng', '绳……是我被管事叔镇煞的话吓住才割的，我认！', 'startled', 2.8);
          this.say(
            '水生',
            '轿铃轻响，水生独自从宫门外走进来，怀里抱着那截带刀口的旧绳搁在神轿前，扑通跪下：「绳是我听管事叔说破了断路镇煞局会克死全村才割的……扔了它，我良心一辈子不安。」埕角几个年轻队员一个接一个站回轿旁，阿勇翻开名册点齐人数，眼眶通红：「老爷保号，人齐了！」宫埕那尊纸扎人静了下来，正等我最后一句承诺。',
          );
        } else {
          this.say('阿澄', '轿铃响。金身在座的轿——它坐不进去，只能在宫里一带打转。');
        }
        break;
      case 'drum':
        this.playSound('drum');
        this.say('阿澄', '鼓声滚过宫埕，雾被震开一线。');
        break;
      case 'gong':
        this.playNodeGong();
        this.say('阿澄', '锣声贴着埕面过去，惊起一串回响。');
        break;
      case 'paperfig':
        this.playNodeFx('paper_rustle');
        if (this.wait5 && (this.graph[this.current] ?? []).includes(this.opp5Pos)) {
          this.say('阿澄', '它正在静候应答——它只认鼓、锣或神轿铃的回音。');
        } else if (this.opp5Pos !== '' && this.nodes[this.opp5Pos]) {
          this.say(
            '阿澄',
            `纸扎人的头缓缓转着，正笔直指向「${this.nodes[this.opp5Pos].name}」——与后殿纸扎马双读互证，趁它起环纹静候时可借相邻响器替它报到。`,
          );
        } else {
          this.say('阿澄', '纸扎人的头微垂，那团红雾已退去小轿旁候位。');
        }
        break;
      case 'porridge':
        this.playNodeFx('porridge');
        if (this.phase === 'playing' && this.seg5 === 3 && !this.flags.porridge_done) {
          this.flags.porridge_done = true;
          if (!this.flags.cake_done) this.guideNodeId = 'cake';
          this.say(
            '夜粥摊老阿伯',
            '木盖一掀，滚烫米香漫进宫埕。老阿伯把炉火拨旺，冲宫里喊：「守夜的人，出来食碗热糜再守——厝边一场，算我的！」冷风里缩着脖子的队员陆续围拢过来。',
          );
          this.checkPeople5();
        } else if (this.seg5 === 3) {
          this.say('阿澄', '粥锅温着，蒸汽不断。守夜的人手里，都有口热的了。');
        } else {
          this.say('阿澄', '宫门口空着，只有雾。夜粥摊还没支起来。');
        }
        break;
      case 'cake':
        this.playNodeFx('kueh');
        if (this.phase === 'playing' && this.seg5 === 3 && !this.flags.cake_done) {
          this.flags.cake_done = true;
          this.flags.azao_gaze_lianshen = true;
          if (!this.flags.porridge_done) this.guideNodeId = 'porridge';
          this.say(
            '莲婶',
            '竹匾轻响——发髻别着褪色红布小花簪、满头白发的莲婶端着热气腾腾的红桃粿挨个分过去：「胶己人，先垫垫肚子。」灵域冷光里，宫门小轿旁那道朱红纸影蓦地定住脚步，死死凝望着银丝满鬓的莲婶与她髻边那枚褪色红布小花簪，一动不动，像是隔着六十三年风雨认出了当年五岁的幼女。',
          );
          this.checkPeople5();
        } else if (this.flags.cake_done && !this.flags.qiaopi_seen) {
          this.flags.qiaopi_seen = true;
          this.say('莲婶', '分完红桃粿，莲婶低声说起茶铺柜底压着的一沓旧侨批——过番的人把话写在纸上托人漂洋过海，「只要写了名字，话就一定要送到」。');
        } else {
          this.say('阿澄', '红桃粿盘空了大半，粿印的纹样还留着热气。');
        }
        break;
      case 'gengbang':
        this.playNodeFx('bang');
        if (this.phase === 'playing' && this.seg5 === 2 && !this.flags.update2 && !this.bang5Used) {
          this.bang5Used = true;
          this.adi5Pause = 45.0;
          this.pushStageBark('ayong', '阿弟！名册上还差你一个！', 'callout', 2.2);
          this.say('阿勇', '梆声一响，阿勇猛地想起巡更点名，扬声喊住正往外走的阿弟：「阿弟！名册上还差你一个！」阿弟脚步停在门边回望，暂且缓下大半炷香工夫。');
        } else if (this.seg5 === 3 && !this.flags.geng_seen) {
          this.flags.geng_seen = true;
          this.say('更夫', '竹梆轻敲，守夜的老更夫望着正殿火光轻叹：「六十三年前暴雨泄洪那晚，年轻的六叔公湿透半身跑回宫里点起这盏灯，一守就是一辈子。」');
        } else {
          this.say('阿澄', '梆声沉沉，报着更次。守夜的人听着，心里有数。');
        }
        break;
      case 'horse':
        this.playNodeFx('horse');
        if (this.wait5 && (this.graph[this.current] ?? []).includes(this.opp5Pos)) {
          this.say('阿澄', '它正在静候应答——它只认鼓、锣或神轿铃的回音。');
        } else if (this.opp5Pos !== '' && this.nodes[this.opp5Pos]) {
          this.say(
            '阿澄',
            `纸扎马的头缓缓转着，正笔直指向「${this.nodes[this.opp5Pos].name}」——与宫埕纸扎人双读互证，趁它起环纹静候时可借相邻响器替它报到。`,
          );
        } else {
          this.say('阿澄', '纸扎马的头微垂，那团红雾已退去小轿旁候位。');
        }
        break;
      case 'sedanrem':
        this.playNodeFx('paper_rustle');
        if (this.wait5 && (this.graph[this.current] ?? []).includes(this.opp5Pos)) {
          this.say('阿澄', '它正在静候应答——它只认鼓、锣或神轿铃的回音。');
        } else if (!this.flags.remains5_seen) {
          this.flags.remains5_seen = true;
          this.say('阿澄', '麻布轻掀——灵域石板上浮起一条淡淡雾径，自杂物间蜿蜒出宫门，拐向西巷深处，片刻才散。它惦记的从来不是这座宫。');
        } else {
          this.say('阿澄', '纸轿残件静静停在布下。里子不是轿身——它在上面停不住。');
        }
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    this.appendTip('act', '对，就是这么用器物的本事：先在灵域选好器物，Tab 回现世，按 E 动手。');
    this.saveGame();
  }

  private tickCh5(delta: number): void {
    const step = delta * this.timeScale;
    if (this.yield5Left > 0.0) {
      this.yield5Left -= step;
      if (this.yield5Left <= 0.0) {
        const from = this.yield5From;
        this.yield5From = '';
        if (from === 'beat') {
          this.opp5AdvanceFrom('paperfig');
        } else if (from !== '') {
          if (
            this.clean5[from] &&
            !((from === 'candle' && this.flags.update1) || (from === 'paperfig' && this.flags.update2))
          ) {
            delete this.clean5[from];
            this.trade5Used = Math.max(0, this.trade5Used - 1);
            if (from === 'candle') this.flags.trade1_done = false;
          }
          this.opp5AdvanceFrom(from);
        }
      }
    } else if (this.wait5) {
      this.wait5Left -= step;
      if (this.wait5Left <= 0.0) {
        this.wait5 = false;
        this.opp5Timer = 18.0;
      }
    } else if (this.opp5Pos !== '') {
      this.opp5Timer -= step;
      if (this.opp5Timer <= 0.0) {
        this.opp5Advance();
      }
    }

    if (this.seg5 === 2 && !this.flags.update2 && this.phase === 'playing') {
      if (this.adi5Pause > 0.0) {
        this.adi5Pause -= step;
      } else {
        this.adi5Left -= step;
        if (this.adi5Left <= 0.0) {
          this.adi5Left = 0.0;
          this.fail5('阿弟攥着签走出了宫门——去库房的路，夜里黑。他和水生的话，今夜要说岔了。', 'adi_left');
        }
      }
    }
  }

  private fail5(reason: string, kind: string): void {
    this.failKind = kind;
    const fp =
      kind === 'adi_left'
        ? this.npcPos.adi
          ? vec2(this.npcPos.adi.x, this.npcPos.adi.y - 36)
          : vec2(1512, 462)
        : this.nodes.everlamp
          ? this.npos('everlamp')
          : vec2(528, 399);
    const callout =
      kind === 'lamp_out'
        ? '长明灯焰熄灭 · 满殿漆黑'
        : kind === 'adi_left'
          ? '阿弟惊走殿外 · 守夜失散'
          : '人未聚齐 · 守夜香尽';
    this.beginChapterFailureDrama(fp, callout, 'crimson', 4.2);
    if (kind === 'lamp_out') {
      this.pushStageBark('miaozhu', '灯……长明灯熄了！', 'startled', 2.4);
      let hint = '先拨亮长明灯看清油面——新油在侧间添油壶里，灯旁烛台还盘着那道红影。';
      if (this.flags.oil_ready) {
        hint = '新油已拎到供桌边——等它在烛台静候时，从相邻响器替它报到让位，再拨芯添油。';
      } else if (this.flags.lamp_seen) {
        hint = '先去侧间碰响添油壶，让小英把整壶新油拎到供桌边。';
      }
      this.say('庙祝公', `${reason} 老人捧着冷透的灯盏站在黑里，喃喃道：「守了六十三年……今夜竟熄在我手里。」${hint} 回到本段香点重来，已守住的段落不回滚。`);
    } else if (kind === 'adi_left') {
      this.pushStageBark('ayong', '阿弟！别往外跑，回来！', 'startled', 2.4);
      this.say('阿勇', `${reason} 更梆虽能替阿勇喊住阿弟一次，可要让他真正安心留下，还得趁纸扎人静候时用相邻响器替它报到。回到本段香点重来。`);
    } else {
      this.say('阿澄', `${reason} 小轿方向漏出断续纸响，似在轻叹「人未齐」——夜粥摊揭盖、红桃粿分食，两样热食都到了，人心才聚得齐。回到本段香点重来。`);
    }
  }

  private retry5(): void {
    if (this.seg5Snap.trade !== undefined) {
      this.trade5Used = Number(this.seg5Snap.trade);
      this.clean5 = deepClone(this.seg5Snap.clean ?? {});
      this.flags = deepClone(this.seg5Snap.flags ?? {});
    }
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.seenUpdate3 = Boolean(this.flags.update3);
    this.seg5Begin(this.seg5, false, false);
    this.guideNodeId = this.recommendedNodeId();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香刚点燃——回到这一段的开头。已守住的段落、已落的命运更新，都不回滚。');
  }

  private finish5(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.clearSave5();
    this.endingT = 0.0;
    this.endingDuration = 3.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.ch5LampBloomT = 0.0;
    this.ch5LampBloomPos = this.npos('everlamp');
    this.triggerStageBeat(this.npos('everlamp').x, this.npos('everlamp').y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'warm',
      duration: 1.55,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(this.npos('everlamp').x, this.npos('everlamp').y, 0.024, 1.05);
    }
    this.pushStageBark('miaozhu', '长明灯稳住了！香火气色也转润了！', 'relieved', 2.4);
    this.say(
      '庙祝公',
      '三线皆守，续命长明灯骤然拔高转稳！暖金灯晕漫过正殿供桌，连夜风里的寒意都被压在门槛之外。',
    );
    this.completeDialogue();
  }

  // ================= Chapter 6: Dual-Spirit Lamp Defense (双魂守灯 · 青朱合鸣) =================
  public ch6DualNpcDefaults(): Record<string, Vec2> {
    return {
      miaozhu: vec2(260, 492),
      keeper: vec2(1580, 488),
      xiaoying: vec2(2360, 482),
      ayong: vec2(2460, 474),
      liushu: vec2(2610, 474),
      adi: vec2(1980, 486),
    };
  }

  private ch6DualResetState(): void {
    this.nodes = cloneNodes(CH6_DUAL_NODES);
    this.graph = cloneGraph(CH6_DUAL_GRAPH);
    this.flags = {};
    this.activeSpirit = 'acheng';
    this.current = CH6_ACHENG_START;
    this.prevCurrent = CH6_ACHENG_START;
    this.partnerNode = CH6_AZAO_START;
    this.d7DistractLeft = 0.0;
    this.d7PointLeft = 0.0;
    this.d7WestCallLeft = 0.0;
    this.d7KeeperStage = 1;
    this.d7SabotageT = 0.0;
    this.ch7PaperSwapped = false;
    this.ch7SwapAnim = null;
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.seenUpdate3 = false;
    this.failKind = '';
    this.npcPos = this.ch6DualNpcDefaults();
    this.npcWalking = {};
    this.syncCh6DualDynamicGraph();
  }

  /** Syncs Ch6 paper-craft positions ('paperfig' <-> 'sedanrem') and Acheng's cross-hall Spirit bridge */
  public syncCh6DualDynamicGraph(): void {
    if (this.chapter !== 6) return;
    if (this.nodes.paperfig && this.nodes.sedanrem) {
      if (this.ch7PaperSwapped) {
        this.nodes.paperfig.pos = vec2(1975, 470);
        this.nodes.sedanrem.pos = vec2(3015, 504);
      } else {
        this.nodes.paperfig.pos = vec2(3015, 504);
        this.nodes.sedanrem.pos = vec2(1975, 470);
      }
    }
    const g = cloneGraph(CH6_DUAL_GRAPH);
    if (this.ch7PaperSwapped) {
      g.drum = ['paperfig', 'gengbang'];
      g.paperfig = ['drum', 'gengbang', 'horse'];
      g.gengbang = ['drum', 'paperfig', 'horse', 'sedanrem'];
      g.horse = ['paperfig', 'gengbang', 'sedanrem'];
      g.sedanrem = ['gengbang', 'horse'];
    } else {
      g.drum = ['sedanrem', 'gengbang'];
      g.sedanrem = ['drum', 'gengbang', 'horse'];
      g.gengbang = ['drum', 'sedanrem', 'horse', 'paperfig'];
      g.horse = ['sedanrem', 'gengbang', 'paperfig'];
      g.paperfig = ['gengbang', 'horse'];
    }
    const aisleBlocked = Boolean(this.flags.d6_s1 && !this.flags.d6_s2 && !this.ch7PaperSwapped);
    if (aisleBlocked) {
      g.everlamp = ['candle', 'oilpot'];
      g.candle = ['everlamp', 'oilpot'];
      g.palanquin = ['cake', 'gong'];
      g.cake = ['palanquin', 'gong', 'porridge'];
    }
    this.graph = g;
    this.syncMidAirVesselGraphLinks();
  }

  public canTransposeCh7Paper(): boolean {
    return (
      this.chapter === 6 &&
      ['tutorial', 'explore', 'playing'].includes(this.phase) &&
      this.activeSpirit === 'azao' &&
      ['paperfig', 'sedanrem', 'horse'].includes(this.current)
    );
  }

  public getCh7PaperSwapPartner(id = this.current): string {
    if (this.chapter !== 6) return '';
    if (id === 'paperfig') return 'sedanrem';
    if (id === 'sedanrem') return 'paperfig';
    if (id === 'horse') return this.ch7PaperSwapped ? 'sedanrem' : 'paperfig';
    return '';
  }

  /** Orthogonal Ability: Chen Azao transposes Hall-Pillar & West-Archive paper effigies across space in Ch6 */
  public transposeCh7PaperCraft(): boolean {
    if (!this.canTransposeCh7Paper() || !this.nodes.paperfig || !this.nodes.sedanrem) return false;
    this.cancelIntroPan();
    this.ch7SwapAnim = null;
    const fromA = this.npos('paperfig');
    const fromB = this.npos('sedanrem');
    const panA = this.computeSpatialAudio(fromA.x).pan;
    const panB = this.computeSpatialAudio(fromB.x).pan;

    this.ch7PaperSwapped = !this.ch7PaperSwapped;
    this.syncCh6DualDynamicGraph();

    if (!this.reducedMotion) {
      this.ch7SwapAnim = {
        idA: 'paperfig',
        idB: 'sedanrem',
        fromA,
        fromB,
        t: 0.0,
      };
      this.spawnPossessionInkRing(this.nodes.paperfig.pos.x, this.nodes.paperfig.pos.y, 1.0, this.spirit, 'paperfig');
      this.spawnPossessionInkRing(this.nodes.sedanrem.pos.x, this.nodes.sedanrem.pos.y, 0.9, this.spirit, 'sedanrem');
    }

    if (this.ch7PaperSwapped && (this.current === 'sedanrem' || this.current === 'horse')) {
      this.prevCurrent = this.current;
      this.current = 'paperfig';
    }
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.42;
    this.audio.playPaperTransposeWhoosh(panA, panB);
    this.triggerHaptic([10, 18, 12]);

    if (this.ch7PaperSwapped) {
      if (this.flags.d6_s1 && !this.flags.d6_s2) {
        this.guideNodeId = 'paperfig';
        this.say(
          '陈阿灶',
          '朱红纸灰旋卷而过——红纸人与廊柱旁的纸轿残件瞬间隔空换位！纸人直逼管事叔鼻尖，更为东殿阿澄架通了跨殿灵路——快按 E 转首直指他的铁剪！',
        );
      } else {
        this.say(
          '陈阿灶',
          '纸火腾挪，红纸人与纸轿残件隔空对调方位，殿柱与后廊纸媒彼此呼应。',
        );
      }
    } else {
      this.say('陈阿灶', '纸灰回旋，红纸人退回西廊深处，纸轿残件重镇殿柱之侧。');
    }
    this.saveGame();
    this.notify();
    return true;
  }

  public startChapter6(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 6;
    this.preloadChapter(6);
    this.triggerChapterTransition(6);
    this.ch6DualResetState();
    this.phase = 'tutorial';
    this.spirit = true;
    this.remaining = CH6_DUAL_DUR;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.say(
      '陈阿灶',
      '管事叔见三道凶兆都拦不住六叔公的三圣杯，彻底疯魔，认定后厢走魂的阿澄撞了西巷的邪、成了引煞破局的媒介，竟趁夜揣着割绳铁剪摸进正殿，企图剪灭长明灯「断魂灭煞」！一缕朱红纸火在我身侧燃起，陈阿灶沉声开口：「东殿护灯归你，西廊牵制与纸扎移形归我！」按 Q 可切换双魂，先在供桌烛台按 E 试试手。',
    );
    this.appendTip('spirit', '本章按 Q 在阿澄（东殿）与陈阿灶（西廊）间切换；陈阿灶附纸扎物按 R 可发动纸扎移形！');
    this.startAmbience();
  }

  public startIncense6Dual(): void {
    this.chapter = 6;
    this.ch6DualResetState();
    this.phase = 'playing';
    this.spirit = false;
    this.remaining = CH6_DUAL_DUR;
    this.pushStageBark('keeper', '绝不能让西巷煞气借这小子破局进村……先把油壶掀了！', 'startled', 2.5);
    this.say(
      '陈阿灶',
      '管事叔已逼近灯座，手掌正探向供桌旁的添油壶！他做贼心虚最怕后殿纸扎异动——得先从西廊引他回头，东殿才有空当把清油续进灯盏！',
    );
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  /** Instant Q-key / button toggle between Acheng (Celadon Living Soul) and Chen Azao (Vermilion Paper Soul) */
  public switchActiveSpirit(): void {
    if (!this.isDualSpiritChapter() || !['tutorial', 'explore', 'playing'].includes(this.phase)) return;
    this.cancelIntroPan();
    const nextSpirit: ActiveSpirit = this.activeSpirit === 'acheng' ? 'azao' : 'acheng';
    const nextNode = this.partnerNode;
    const prevNode = this.current;
    const fromPos = this.nodes[prevNode] ? this.npos(prevNode) : null;
    const toPos = this.nodes[nextNode] ? this.npos(nextNode) : null;
    this.activeSpirit = nextSpirit;
    this.current = nextNode;
    this.prevCurrent = nextNode;
    this.partnerNode = prevNode;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.36;
    if (fromPos && toPos && prevNode !== nextNode) {
      this.ch7SwitchFrom = vec2(fromPos.x, fromPos.y);
      this.ch7SwitchTo = vec2(toPos.x, toPos.y);
      this.ch7SwitchArcT = this.reducedMotion ? -1.0 : 0.0;
    } else {
      this.ch7SwitchArcT = -1.0;
    }
    if (toPos) {
      this.spawnPossessionInkRing(toPos.x, toPos.y, 0.92, this.spirit, nextNode);
      const sp = this.computeSpatialAudio(toPos.x);
      this.audio.playInkTether(false, sp.pan);
      this.audio.playSpiritHoverResonance(nextSpirit === 'acheng' ? 1 : 2, sp.pan, sp.atten);
    }
    this.triggerHaptic(14);
    this.notify();
  }

  private act6Dual(): void {
    if (this.phase === 'tutorial') {
      this.playNodeFx(this.current === 'candle' ? 'candle' : 'horse');
      this.phase = 'explore';
      this.say(
        '陈阿灶',
        '青灵与纸火隔殿呼应：阿澄镇守东殿灯座与供案，陈阿灶控住西廊纸马、纸扎人与鼓梆，更能以 R 键纸扎移形隔空换位。再对供桌烛台或长明灯按 E（或按 F），点燃守灯香。',
      );
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }

    if (this.phase === 'explore') {
      if (this.current === 'candle' || this.current === 'everlamp') {
        this.playNodeFx(this.current === 'everlamp' ? 'everlamp' : 'candle');
        this.startIncense6Dual();
        return;
      }
      this.playNodeFx(this.current === 'gong' ? 'gong' : 'candle');
      this.say('陈阿灶', '管事叔已摸进正殿门槛——回东殿烛台或长明灯按 E（或直接按 F）点香迎敌！');
      return;
    }

    if (this.activeSpirit === 'azao') {
      switch (this.current) {
        case 'horse':
          this.playNodeFx('horse');
          this.playSound('bell');
          if (!this.flags.d6_s1) {
            this.d7DistractLeft = 9.5;
            this.guideNodeId = 'oilpot';
            if (this.nodes.oilpot) {
              const op = this.npos('oilpot');
              this.triggerOffscreenPiP(op.x, op.y, '东殿供桌 · 添油壶空当已现', '按 Q 切回阿澄', {
                duration: 2.2,
              });
            }
            this.triggerWitnessCutIn('keeper', '管事叔', '谁在后殿廊下牵纸马？！', 'startled', this.npos('horse').x, 'vo_ch6_keeper_horse');
            this.pushStageBark('keeper', '后廊怎么有铃声？！', 'startled', 2.4);
            this.say(
              '陈阿灶',
              '纸扎马猛然昂首嘶铃！管事叔骇得扭头望向西廊暗影，护着供桌添油壶的手彻底空了出来——按 Q 切回东殿阿澄续油！',
            );
          } else {
            this.say('陈阿灶', '纸扎马守着西廊退路——若需将红纸人换至殿柱前，可按 R 发动纸扎移形。');
          }
          break;
        case 'paperfig':
          this.playNodeFx('paper_rustle');
          if (!this.flags.d6_s1) {
            this.guideNodeId = 'horse';
            this.say('陈阿灶', '管事叔正盯着供桌油壶——后廊那匹纸扎马的铜铃，才够把他引得背过身去。');
          } else if (!this.flags.d6_s2) {
            if (!this.ch7PaperSwapped) {
              this.guideNodeId = 'paperfig';
              this.pushStageBark('keeper', '暗角风吹纸响罢了，先铰断灯芯断煞要紧……', 'idle', 2.2);
              this.say(
                '陈阿灶',
                '红纸人缩在西廊最深处，管事叔背对着根本瞧不见！按 R（或点纸扎移形）与殿柱旁的纸轿残件隔空换位，贴到他眼前再指！',
              );
              break;
            }
            this.d7PointLeft = 9.5;
            this.guideNodeId = 'gong';
            if (this.nodes.gong) {
              const gp = this.npos('gong');
              this.triggerOffscreenPiP(gp.x, gp.y, '东殿开道锣 · 趁僵震落铁剪', '按 Q 切回阿澄', {
                duration: 2.2,
              });
            }
            this.triggerWitnessCutIn('keeper', '管事叔', '这、这纸人怎么突然窜到柱子边指着我的剪刀？！', 'startled', this.npos('paperfig').x, 'vo_ch6_keeper_fig');
            this.pushStageBark('keeper', '纸人怎么移过来了？！', 'startled', 2.4);
            this.say(
              '陈阿灶',
              '换位至殿柱旁的红纸人咯吱转首，枯指笔直戳向管事叔手里的割绳铁剪！他双腿筛糠、手腕僵在半空——按 Q 切回东殿阿澄鸣锣或掀粥震落铁剪！',
            );
          } else {
            this.say('陈阿灶', '红纸人正死死盯住管事叔退路。');
          }
          break;
        case 'gengbang':
        case 'drum':
          if (this.current === 'drum') this.playSound('drum');
          else this.playNodeFx('bang');
          if (!this.flags.d6_s2) {
            this.guideNodeId = !this.flags.d6_s1 ? 'horse' : this.ch7PaperSwapped ? 'paperfig' : 'sedanrem';
            this.say(
              '陈阿灶',
              !this.flags.d6_s1
                ? '他正守着供桌油壶——先借纸扎马铜铃引他回头！'
                : !this.ch7PaperSwapped
                  ? '他手里攥着割绳铁剪挡住殿心——先附纸轿残件或纸扎人按 R 纸扎移形把红纸人换到殿柱旁！'
                  : '红纸人已贴近殿柱——快附纸扎人按 E 指破他的心虚！',
            );
          } else if (!this.flags.d6_s3) {
            this.d7WestCallLeft = 9.5;
            this.guideNodeId = 'palanquin';
            if (this.nodes.palanquin) {
              const pp = this.npos('palanquin');
              this.triggerOffscreenPiP(pp.x, pp.y, '东殿神轿 · 东西合鸣擒凶', '按 Q 切回阿澄', {
                duration: 2.2,
              });
            }
            this.pushStageBark('ayong', '正殿有动静！抄家伙过去！', 'callout', 2.4);
            this.say(
              '陈阿灶',
              '西廊鼓梆齐鸣，将后殿退路封得严严实实！宫门外的阿勇、小英与六叔公齐声往回赶——按 Q 切回东殿起一记轿铃或锣声合鸣瓮中捉鳖！',
            );
          } else {
            this.say('陈阿灶', '西廊鼓梆稳稳压场。');
          }
          break;
        case 'sedanrem':
          this.playNodeFx('paper_rustle');
          if (this.flags.d6_s1 && !this.flags.d6_s2 && !this.ch7PaperSwapped) {
            this.say(
              '陈阿灶',
              '纸轿残件就在殿柱旁，紧挨着管事叔！按 R（或点纸扎移形），就能把西廊深处的红纸扎人隔空换位到这里！',
            );
          } else {
            this.say('陈阿灶', '六十三年前的纸轿残件——今夜，换我替你守这一盏续命灯。');
          }
          break;
      }
    } else {
      switch (this.current) {
        case 'oilpot':
          this.playNodeFx('oilpot');
          if (!this.flags.d6_s1) {
            if (this.d7DistractLeft > 0.0) {
              this.flags.d6_s1 = true;
              this.flags.update1 = true;
              this.d7KeeperStage = 2;
              this.d7DistractLeft = 0.0;
              this.syncCh6DualDynamicGraph();
              this.guideNodeId = this.ch7PaperSwapped ? 'paperfig' : 'sedanrem';
              this.ch5LampBloomPos = this.npos('everlamp');
              this.ch5LampBloomT = 0.0;
              this.triggerStageBeat(this.npos('oilpot').x, this.npos('oilpot').y, 'truth', {
                letterbox: true,
                liangxiang: true,
                flash: 'warm',
                duration: 1.45,
              });
              this.pushStageBark('keeper', '谁添的油？！我堵死过道一剪子铰断灯芯灭煞！', 'startled', 2.5);
              this.say(
                '命运更新① · 护油壶成功',
                '趁管事叔扭头张望西廊的空当，我倾壶将清油稳稳注入长明灯，火苗轰然拔高！管事叔红了眼抽出割绳铁剪堵住殿心过道，截断了我通向正殿的灵丝——按 Q 切陈阿灶发动 R 纸扎移形，把红纸人换到殿柱旁搭桥破防！',
              );
            } else {
              this.guideNodeId = 'horse';
              this.say('阿澄', '管事叔正死死盯着油壶，贸然动手只会被他一把掀翻——按 Q 切去西廊陈阿灶借纸扎马引他回头。');
            }
          } else {
            this.say('阿澄', '清油已经灌足，长明灯烧得正旺。');
          }
          break;
        case 'gong':
        case 'porridge':
          if (this.current === 'gong') this.playNodeGong();
          else this.playNodeFx('porridge');
          if (!this.flags.d6_s1) {
            this.guideNodeId = this.d7DistractLeft > 0 ? 'oilpot' : 'horse';
            this.say('阿澄', '灯盏里的油快见底了——先与西廊的陈阿灶联手把新油续进长明灯里。');
          } else if (!this.flags.d6_s2) {
            if (this.d7PointLeft > 0.0) {
              this.flags.d6_s2 = true;
              this.flags.update2 = true;
              this.d7KeeperStage = 3;
              this.d7PointLeft = 0.0;
              this.syncCh6DualDynamicGraph();
              this.guideNodeId = 'gengbang';
              this.triggerWitnessCutIn('keeper', '管事叔', '哎哟！烫——我的剪刀！', 'startled', this.npos(this.current).x, 'vo_ch6_keeper_burn');
              this.triggerStageBeat(this.npos(this.current).x, this.npos(this.current).y, 'truth', {
                letterbox: true,
                liangxiang: true,
                flash: 'warm',
                duration: 1.5,
              });
              this.pushStageBark('keeper', '不好，得赶紧往西廊溜！', 'startled', 2.5);
              this.say(
                '命运更新② · 铁剪落地',
                '锣震粥翻！手腕僵直的管事叔脚下一滑，那把割绳铁剪咣当摔在正殿石阶上！他慌忙想往西廊后门溜走——只要东西两翼鼓梆与轿锣齐鸣，宫外众人立刻就能堵住他！',
              );
            } else {
              this.guideNodeId = this.ch7PaperSwapped ? 'paperfig' : 'sedanrem';
              this.say('阿澄', '管事叔的铁剪正贴着灯盏，硬震怕撞翻续命灯——按 Q 切去西廊用纸扎移形让红纸人贴脸吓僵他的手腕。');
            }
          } else if (this.current === 'gong' && !this.flags.d6_s3) {
            if (this.d7WestCallLeft > 0.0) {
              this.flags.d6_s3 = true;
              this.flags.update3 = true;
              this.finish6Dual();
              return;
            }
            this.guideNodeId = 'gengbang';
            this.say('阿澄', '单靠东殿一记锣响拦不住他往后门溜——先让陈阿灶在西廊敲响鼓梆封死退路！');
          } else {
            this.say('阿澄', '热粥洒了一地，铁剪孤零零躺在砖缝间。');
          }
          break;
        case 'palanquin':
          this.playNodeFx('palanquin');
          this.playSound('bell');
          if (this.flags.d6_s2 && !this.flags.d6_s3) {
            if (this.d7WestCallLeft > 0.0) {
              this.flags.d6_s3 = true;
              this.flags.update3 = true;
              this.finish6Dual();
              return;
            }
            this.guideNodeId = 'gengbang';
            this.say('阿澄', '轿铃虽响，西廊后门却还空着——先让陈阿灶在西廊敲响鼓梆封住退路，再东西合鸣！');
          } else {
            this.say('阿澄', '神轿稳稳镇在殿心。等卸下管事叔手里的铁剪，再与陈阿灶东西合鸣定局！');
          }
          break;
        case 'everlamp':
          this.playNodeFx('everlamp');
          this.say('阿澄', '这盏长明灯连着后厢里我的呼吸——绝不能让管事叔剪断它！');
          break;
        case 'candle':
          this.playNodeFx('candle');
          this.say(
            '阿澄',
            this.flags.d6_s1 && !this.flags.d6_s2 && !this.ch7PaperSwapped
              ? '管事叔持剪堵死了殿心过道——按 Q 切陈阿灶发动 R 纸扎移形将红纸人换至殿柱旁，即可搭通跨殿灵丝！'
              : '烛火微微跳动，照亮供桌旁的添油壶。',
          );
          break;
        case 'cake':
          this.playNodeFx('kueh');
          this.say('阿澄', '红桃粿盘还留着余温，莲婶和众人就在宫外歇息。');
          break;
      }
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    this.saveGame();
  }

  private tickCh6Dual(delta: number): void {
    const step = delta * this.timeScale;
    if (this.d7DistractLeft > 0.0) {
      this.d7DistractLeft = Math.max(0.0, this.d7DistractLeft - step);
    }
    if (this.d7PointLeft > 0.0) {
      this.d7PointLeft = Math.max(0.0, this.d7PointLeft - step);
    }
    if (this.d7WestCallLeft > 0.0) {
      this.d7WestCallLeft = Math.max(0.0, this.d7WestCallLeft - step);
    }
    this.d7SabotageT += step;
  }

  private fail6Dual(): void {
    this.failKind = 'keeper_extinguish';
    const fp = this.npcPos.keeper
      ? vec2(this.npcPos.keeper.x, this.npcPos.keeper.y - 36)
      : vec2(1040, 446);
    this.beginChapterFailureDrama(fp, '铁剪逼灭长明灯 · 魂火将断', 'crimson', 4.2);
    this.pushStageBark('adi', '哥的长明灯暗了！！是谁在供桌旁？！', 'startled', 2.4);
    this.say(
      '阿澄',
      '管事叔的铁剪终究扑向了长明灯芯……西廊陈阿灶引出破绽与纸扎移形，东殿阿澄紧随其后护油、震剪、合鸣，双魂呼应方能破局。回到香点重来。',
    );
  }

  private retry6Dual(): void {
    const keepS1 = Boolean(this.flags.d6_s1);
    const keepS2 = Boolean(this.flags.d6_s2);
    this.startChapter6();
    this.phase = 'explore';
    this.startIncense6Dual();
    if (keepS1) {
      this.flags.d6_s1 = true;
      this.flags.update1 = true;
      this.seenUpdate1 = true;
      this.d7KeeperStage = 2;
    }
    if (keepS2) {
      this.flags.d6_s2 = true;
      this.flags.update2 = true;
      this.seenUpdate2 = true;
      this.d7KeeperStage = 3;
      this.ch7PaperSwapped = true;
    }
    this.syncCh6DualDynamicGraph();
    this.guideNodeId = this.recommendedNodeId();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('陈阿灶', '灯火重燃——已守住的回合不回滚，按 Q 切换双魂继续接力！');
  }

  private finish6Dual(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.audio.playBoom();
    this.clearSave6();
    this.endingT = 0.0;
    this.endingDuration = 3.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.bumpBehavior('answer');
    this.triggerStageBeat(this.npos('palanquin').x, this.npos('palanquin').y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'warm',
      duration: 1.6,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(1310, 480, 0.024, 1.05);
    }
    this.pushStageBark('ayong', '正殿有人动灯！快围住他！', 'callout', 2.4);
    this.say(
      '陈阿灶',
      '东殿神轿青光与西廊鼓梆金浪横跨整座老爷宫同时震响！两股声波在正殿轰然合击，管事叔骇极踉跄撞翻灯盘，灯油泼洒而出——将熄灯苗与红纸小轿蓦然爆出耀眼共鸣！',
    );
    this.completeDialogue();
  }

  // ================= Chapter 7: 63-Years-Ago Dual-Spirit Storm Bridge Climax (六十三年前 · 雨桥未响锣) =================
  public syncCh7FbDynamicGraph(): void {
    this.graph = cloneGraph(CH7_FB_GRAPH);
    if ((this.flags.fb_bell || this.flags.fb_creek_bridged) && this.nodes.gong) {
      const linkToGong = (src: string) => {
        if (!this.nodes[src]) return;
        if (!this.graph[src]) this.graph[src] = [];
        if (!this.graph.gong) this.graph.gong = [];
        if (!this.graph[src].includes('gong')) this.graph[src].push('gong');
        if (!this.graph.gong.includes(src)) this.graph.gong.push(src);
      };
      linkToGong('bridgebell');
      linkToGong('drum');
      linkToGong('sedanrope');
    }
    this.syncMidAirVesselGraphLinks();
  }

  public ch7FbNpcDefaults(): Record<string, Vec2> {
    return {
      liushu: vec2(840, 344),
      ferryman: vec2(2180, 368),
      miaozhu: vec2(430, 368),
    };
  }

  private ch7FbResetState(): void {
    this.nodes = cloneNodes(CH7_FB_NODES);
    this.flags = {};
    this.activeSpirit = 'acheng';
    this.current = CH7_FB_ACHENG_START;
    this.prevCurrent = CH7_FB_ACHENG_START;
    this.partnerNode = CH7_FB_AZAO_START;
    this.syncCh7FbDynamicGraph();
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.seenUpdate3 = false;
    this.failKind = '';
    this.fbTimer = 0.0;
    this.npcPos = this.ch7FbNpcDefaults();
    this.npcWalking = {};
  }

  public startChapter7(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 7;
    this.preloadChapter(7);
    this.triggerChapterTransition(7);
    this.ch7FbResetState();
    this.phase = 'tutorial';
    this.spirit = true;
    this.remaining = CH7_FB_DUR;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.say(
      '阿澄',
      '长明灯将熄的火苗与红纸小轿轰然共振，把我的生魂直拽进六十三年前陈阿灶困守的死前暴雨循环！上游山洪堵死石桥桥洞，长老掘口泄洪弃了西巷，年轻的六叔公提着竹灯正往暗遭割绳的塌桥迈去；桥头抱轿的陈阿灶亡魂微弱，六十三年来无数次想举重灯、敲重锣却力不从心——按 Q 可切换阿澄（青灵生魂）与陈阿灶（朱纸亡魂），先在桥头土地龛或旧引路小轿按 E 试试手。',
    );
    this.appendTip('spirit', '本章按 Q 在阿澄（生魂·可举重器）与陈阿灶（亡魂·可驭纸媒）间切换，终局双魂共赴东岸合击重锣！');
    this.startAmbience();
  }

  public startIncense7Fb(): void {
    this.chapter = 7;
    this.ch7FbResetState();
    this.phase = 'playing';
    this.spirit = false;
    this.remaining = CH7_FB_DUR;
    this.guideNodeId = 'minisedan';
    this.pushStageBark('liushu', '西巷水势不对……我得过桥去看一眼！', 'callout', 2.4);
    this.say(
      '陈阿灶',
      '溯影香逆燃而起！年轻的六叔公顶着暴雨正往桥心断板迈去——先按 Q 切陈阿灶摇响旧引路小轿唤住他，再由生魂阿澄举起浸水重灯、陈阿灶展纸幡破风引路，救下桥上人后双魂渡溪合击西巷重锣！',
    );
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private act7Fb(): void {
    if (this.phase === 'tutorial') {
      this.playNodeFx(this.current === 'minisedan' ? 'bell' : 'shrine');
      this.phase = 'explore';
      this.say(
        '陈阿灶',
        '亡魂轻灵可摇纸轿、展纸幡，生魂沉实可举重灯、拽铜铃；再对土地龛或旧引路小轿按一次 E（或直接按 F），即可逆燃溯影香救人！',
      );
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    if (this.phase === 'explore') {
      if (this.current === 'minisedan' || this.current === 'shrine') {
        this.playNodeFx(this.current === 'minisedan' ? 'bell' : 'shrine');
        this.startIncense7Fb();
        return;
      }
      this.playNodeFx('bell');
      this.guideNodeId = 'minisedan';
      this.say('阿澄', '雨夜残影尚未随香灰流转——先附回土地龛或旧引路小轿按 E（或按 F）逆燃溯影香！');
      return;
    }

    switch (this.current) {
      case 'minisedan':
        this.playNodeFx('bell');
        this.playSound('bell');
        if (!this.flags.fb_sedan) {
          this.flags.fb_sedan = true;
          this.guideNodeId = 'lampstand';
          this.npcWalking.liushu = false;
          if (this.npcPos.liushu) {
            requestCharFacing(this.getNpcAnim('liushu', this.npcPos.liushu.x, this.npcPos.liushu.y), -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
          this.triggerWitnessCutIn('liushu', '年轻六叔公', '谁在桥那头摇纸轿铃？这雨这么大……', 'startled', this.npos('minisedan').x, 'vo_ch7_liushu_bell');
          this.pushStageBark('liushu', '桥头谁在摇铃？', 'startled', 2.2);
          this.say(
            '陈阿灶',
            '急促轿铃穿透雨幕，年轻的六叔公脚步猛地顿在湿滑桥板上！可暴雨如注，浸满洪水的花灯担沉得亡魂根本抬不动——按 Q 切回生魂阿澄附花灯担，借生魂分量高举花灯照清断桥！',
          );
        } else {
          this.say('陈阿灶', '旧引路小轿在雨夜里轻颤——快按 Q 切生魂阿澄去举花灯担照桥！');
        }
        break;
      case 'lampstand':
        this.playNodeFx('lantern');
        if (!this.flags.fb_sedan) {
          this.guideNodeId = 'minisedan';
          this.say('阿澄', '桥上的人正顶雨疾走根本没抬头——先按 Q 切陈阿灶摇响旧引路小轿唤住他的脚步！');
        } else if (!this.flags.fb_lamp) {
          this.flags.fb_lamp = true;
          this.guideNodeId = 'sedanrope';
          this.triggerStageBeat(this.npos('lampstand').x, this.npos('lampstand').y, 'truth', {
            radius: 260,
            letterbox: true,
            liangxiang: true,
            flash: 'warm',
            duration: 1.5,
          });
          this.pushStageBark('liushu', '天爷！掘口泄洪冲塌了桥板，绳子也是割断的！', 'startled', 2.4);
          this.say(
            '阿澄',
            '生魂沉力猛然托起浸水花灯担！暖黄光柱劈开雨帘，照出桥心斜割半股的断绳与泄洪巨浪下悬空的桥板！但狂风暴雨迷住桥头视线，系桥铜铃拉绳被风死死吹偏——按 Q 切陈阿灶附引路纸幡担展幡破风引向铜铃！',
          );
        } else {
          this.say('阿澄', '花灯光柱稳稳压在断绳与塌板上——快按 Q 切陈阿灶展起引路纸幡担，或赴桥头拉响系桥铜铃！');
        }
        break;
      case 'sedanrope':
        this.playNodeFx('sedanrope');
        if (!this.flags.fb_lamp) {
          this.guideNodeId = !this.flags.fb_sedan ? 'minisedan' : 'lampstand';
          this.say(
            '陈阿灶',
            !this.flags.fb_sedan
              ? '先去旧引路小轿摇铃唤住年轻六叔公，免得他一脚踏空！'
              : '桥面一片漆黑——先按 Q 切生魂阿澄举高花灯担把塌板照亮！',
          );
        } else if (!this.flags.fb_banner) {
          this.flags.fb_banner = true;
          this.guideNodeId = 'bridgebell';
          this.pushStageBark('liushu', '红纸幡迎风指着桥头系桥铜铃！', 'startled', 2.3);
          this.say(
            '陈阿灶',
            '朱红纸火灌入竹骨，引路纸幡迎着狂飙猎猎展开，在倾盆雨幕中硬生生劈开一道直指系桥铜铃的风隙！按 Q 切回生魂阿澄附系桥铜铃，发力猛拽救下年轻六叔公！',
          );
        } else {
          this.say('陈阿灶', '引路纸幡正顶着狂风指向桥头铜铃——快按 Q 切阿澄拉响系桥铜铃，或顺过溪灵丝赴东岸重锣！');
        }
        break;
      case 'bridgebell':
        this.playNodeFx('bridgebell');
        if (!this.flags.fb_lamp) {
          this.guideNodeId = !this.flags.fb_sedan ? 'minisedan' : 'lampstand';
          this.say('阿澄', '桥心一片漆黑，单靠铃声他瞧不见塌陷的断板在哪——先唤住他并借生魂之力举高花灯担！');
        } else if (!this.flags.fb_banner) {
          this.guideNodeId = 'sedanrope';
          this.say('阿澄', '山洪狂风把铜铃拉索吹得死死缠在石柱上，雨幕也遮住了年轻六叔公退路——按 Q 切陈阿灶附引路纸幡担展幡破风引路！');
        } else if (!this.flags.fb_bell) {
          this.flags.fb_bell = true;
          this.flags.update1 = true;
          this.flags.fb_creek_bridged = true;
          this.syncCh7FbDynamicGraph();
          this.guideNodeId = 'gong';
          if (this.nodes.gong) {
            const gp = this.npos('gong');
            this.triggerOffscreenPiP(gp.x, gp.y, '东岸西巷重锣 · 青朱双魂渡溪合击', '显灵真相', {
              duration: 2.2,
            });
          }
          this.triggerWitnessCutIn('liushu', '年轻六叔公', '桥塌了！无人举灯摇铃拉住我……是大老爷显灵啊！', 'relieved', this.npos('bridgebell').x, 'vo_ch7_liushu_bridge');
          this.pushStageBark('miaozhu', '大老爷显灵了！老爷显灵保佑主村啊！', 'callout', 2.8);
          this.triggerStageBeat(this.npos('bridgebell').x, this.npos('bridgebell').y, 'truth', {
            letterbox: true,
            liangxiang: true,
            flash: 'warm',
            duration: 1.65,
          });
          this.say(
            '阿澄',
            '生魂全力猛拽系桥铜铃！年轻的六叔公顺着纸幡与铃声跌退回西岸石阶，身前木桥轰然塌入泄洪巨浪！西岸避水村民望见无人自举的花灯与疾响铜铃，竟齐刷刷跪倒在泥水里哭喊：「大老爷显灵了！老爷保佑主村！」——原来全村拜了六十三年的大老爷显灵，竟是穿越回来的我自己！跨溪飞火与过溪灵丝已贯通东岸，快让阿澄与陈阿灶先后渡溪合击西巷重锣！',
          );
        } else {
          this.say('阿澄', '系桥铜铃余音未绝，过溪灵丝已直通东岸西巷重锣——快渡溪与陈阿灶双魂合击重锣！');
        }
        break;
      case 'gong':
        this.playNodeGong();
        if (!this.flags.fb_bell) {
          this.guideNodeId = !this.flags.fb_sedan
            ? 'minisedan'
            : !this.flags.fb_lamp
              ? 'lampstand'
              : !this.flags.fb_banner
                ? 'sedanrope'
                : 'bridgebell';
          this.say(
            this.activeSpirit === 'azao' ? '陈阿灶' : '阿澄',
            '桥西年轻六叔公尚未脱险，先联手救下桥上人，再渡溪合击西巷重锣！',
          );
        } else if (!this.flags.fb_gong) {
          if (this.activeSpirit === 'acheng') {
            this.flags.fb_gong_armed_acheng = true;
            if (this.flags.fb_gong_armed_azao) {
              this.flags.fb_gong = true;
              this.flags.update2 = true;
              this.finish7Fb();
              return;
            }
            this.guideNodeId = 'gong';
            const gp = this.npos('gong');
            this.spawnPossessionInkRing(gp.x, gp.y, 0.95, false, 'gong');
            this.say(
              '阿澄',
              '生魂倾尽全力震响铜锣青音，但浸透暴雨的西巷重锣太沉，单魂一击只荡开半圈闷响——青色生魂火已凝在锣心！快按 Q 切陈阿灶顺过溪灵丝同附东岸西巷重锣，双魂共振合击敲彻雨夜！',
            );
          } else {
            this.flags.fb_gong_armed_azao = true;
            if (this.flags.fb_gong_armed_acheng) {
              this.flags.fb_gong = true;
              this.flags.update2 = true;
              this.finish7Fb();
              return;
            }
            this.guideNodeId = 'gong';
            const gp = this.npos('gong');
            this.spawnPossessionInkRing(gp.x, gp.y, 0.95, false, 'gong');
            this.say(
              '陈阿灶',
              '我倾尽六十三年执念扑向锣心，亡魂力微只激起一声沙哑闷颤——朱红纸火已烙在锣面！快按 Q 切生魂阿澄顺过溪灵丝同附东岸西巷重锣，青朱双魂合击把这一锣敲响！',
            );
          }
        } else {
          this.say('阿澄', '青朱双魂合击的西巷重锣，已经穿透六十三年的暴雨夜。');
        }
        break;
      case 'bridgerope':
        this.playNodeFx('bridgerope');
        this.flags.fb_rope_seen = true;
        this.say(
          '陈阿灶',
          '桥栏麻绳浸满浑水，断茬露出齐整斜割刀口——上游山洪堵死石桥桥洞，主村长老掘口泄洪淹向西巷十几户人家，更暗割桥绳断绝来路！',
        );
        break;
      case 'shrine':
        this.playNodeFx('shrine');
        this.say('阿澄', '六十三年前的土地龛香灰湿透——东岸西巷十几户人家还在睡梦里，全靠对岸那面重锣救命。');
        break;
      case 'riverlamp':
        this.playNodeFx('riverlamp');
        this.say('阿澄', '河灯在泄洪急流里打转，映出岸边孤零零的红纸小轿。');
        break;
      case 'drum':
        this.playSound('drum');
        if (this.flags.fb_bell && !this.flags.fb_creek_bridged) {
          this.flags.fb_creek_bridged = true;
          this.syncCh7FbDynamicGraph();
        }
        this.say(
          '陈阿灶',
          this.flags.fb_bell
            ? '雨夜潮鼓震起一粒跨溪飞火掠向东岸！切入灵域顺着飞火或过溪灵丝直扑东岸西巷重锣，与阿澄双魂合击！'
            : '雨夜潮鼓受潮发闷，压不住泄洪咆哮——先把桥上年轻六叔公救下来，再渡溪合击对岸重锣！',
        );
        break;
      case 'boat':
        this.playNodeFx('boat');
        this.say('船工', '「长老掘口泄洪了，祠堂发死令停渡……这滔天洪峰，船过不去咯！」乌篷船死死拴在岸桩上。');
        break;
    }

    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    this.saveGame();
  }

  private tickCh7Fb(delta: number): void {
    const step = delta * this.timeScale;
    this.fbTimer += step;
    if (this.phase === 'playing' && !this.spirit && !this.flags.fb_sedan && this.npcPos.liushu) {
      this.npcWalking.liushu = true;
      requestCharFacing(this.getNpcAnim('liushu', this.npcPos.liushu.x, this.npcPos.liushu.y), 1, {
        urgent: true,
        reducedMotion: this.reducedMotion,
      });
      this.npcPos.liushu.x += 9.6 * step;
      if (!this.flags.fb_slip_warned && this.npcPos.liushu.x >= 955) {
        this.flags.fb_slip_warned = true;
        this.pushStageBark('liushu', '咦？脚下桥板怎么在往下沉？！', 'startled', 2.3);
        const lp = this.npcPos.liushu;
        const sx = lp.x - this.camX;
        if (sx < 84 || sx > 1196) {
          this.triggerOffscreenPiP(lp.x, lp.y, '年轻六叔公 · 逼近桥心断板', '危桥险情', {
            duration: 2.0,
          });
        }
      }
      if (this.npcPos.liushu.x >= 1052) {
        this.npcWalking.liushu = false;
        this.fail7Fb('年轻的六叔公一脚踏空在泄洪冲松的桥心断板上，急流瞬间吞没了竹灯……');
      }
    } else if (this.npcWalking.liushu) {
      this.npcWalking.liushu = false;
    }
  }

  private fail7Fb(reason?: string): void {
    this.failKind = reason ? 'fb_fall' : 'fb_timeout';
    const fp = this.npcPos.liushu
      ? vec2(this.npcPos.liushu.x, this.npcPos.liushu.y - 36)
      : vec2(1180, 360);
    this.beginChapterFailureDrama(
      fp,
      reason ? '断板失足落水 · 暴雨吞桥' : '溯影香燃尽 · 循环重陷雨夜',
      'crimson',
      4.2,
    );
    this.pushStageBark('liushu', '桥板断了——！', 'startled', 2.4);
    this.say(
      '阿澄',
      `${reason ?? '溯影香烧到了尽头，死前循环的雨幕重新吞没老石桥。'} 按 Q 切换双魂：先让陈阿灶摇旧引路小轿唤住年轻六叔公，阿澄举重灯照桥，陈阿灶展引路纸幡破风，阿澄拽响系桥铜铃救人，最后双魂渡溪合击东岸西巷重锣！`,
    );
  }

  private retry7Fb(): void {
    const wasSedan = Boolean(this.flags.fb_sedan);
    const wasLamp = Boolean(this.flags.fb_lamp);
    const wasBanner = Boolean(this.flags.fb_banner);
    const wasBell = Boolean(this.flags.fb_bell);
    this.startChapter7();
    this.phase = 'explore';
    this.startIncense7Fb();
    if (wasSedan) {
      this.flags.fb_sedan = true;
      this.npcWalking.liushu = false;
      if (wasLamp) this.flags.fb_lamp = true;
      if (wasBanner) this.flags.fb_banner = true;
      if (wasBell) {
        this.flags.fb_bell = true;
        this.flags.update1 = true;
        this.flags.fb_creek_bridged = true;
        this.seenUpdate1 = true;
        this.syncCh7FbDynamicGraph();
        this.activeSpirit = 'acheng';
        this.current = 'bridgebell';
        this.prevCurrent = 'bridgebell';
        this.partnerNode = 'sedanrope';
      }
      this.spirit = true;
    }
    this.guideNodeId = this.recommendedNodeId();
    this.snapCameraToCurrentWithoutCurtain();
    this.saveGame();
    this.say(
      '阿澄',
      wasBell
        ? '香灰重聚在救下年轻六叔公之后——顺着过溪灵丝让阿澄与陈阿灶先后赴东岸合击西巷重锣吧！'
        : '香灰再次逆流——按 Q 配合青朱双魂：陈阿灶摇轿铃唤人，阿澄举灯照桥，陈阿灶展纸幡破风，阿澄拽铜铃救人，再双魂合击东岸重锣！',
    );
  }

  private finish7Fb(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.audio.playBoom();
    this.clearSave7();
    this.endingT = 0.0;
    this.endingDuration = 3.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    this.bumpBehavior('answer');
    this.triggerStageBeat(this.npos('gong').x, this.npos('gong').y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'warm',
      duration: 1.65,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(this.npos('gong').x, this.npos('gong').y, 0.025, 1.05);
    }
    this.pushStageBark('ferryman', '西巷重锣响了！门后有女娃哭声，快拉上高坡！', 'callout', 2.6);
    this.say(
      '阿澄',
      '青灵生魂与朱红纸火在锣心轰然合击！一声震彻云霄的西巷重锣劈开六十三年前的滔天暴雨——东岸低矮木门后，五岁的小女孩（幼年莲婶）被锣声猛然惊醒，手里死死攥着一枚崭新的红布小花簪，哭喊着爬上高处石阶逃过灭顶洪峰！而陈阿灶望见洪流中自己冰凉的遗体，六十三年来头一回惊觉自己早已死去，望着获救的女儿流下释然热泪。',
    );
    this.completeDialogue();
  }

  // ================= Chapter 8: West Alley Finale (formerly Ch6) =================
  public bumpBehavior(kind: 'drive' | 'answer'): void {
    const parsed = parseJSON<Record<string, number>>(readLS(BEHAVIOR_KEY)) ?? {};
    parsed[kind] = Number(parsed[kind] ?? 0) + 1;
    writeLS(BEHAVIOR_KEY, JSON.stringify(parsed));
  }

  private readBehavior6(): void {
    this.acct6Drive = 0;
    this.acct6Answer = 1;
    const parsed = parseJSON<Record<string, number>>(readLS(BEHAVIOR_KEY));
    if (parsed && typeof parsed === 'object') {
      this.acct6Drive = Number(parsed.drive ?? 0);
      this.acct6Answer = Number(parsed.answer ?? 0);
    }
  }

  public ch6GraphFor(seg: number): GraphMap {
    const g: GraphMap = {
      palanquin: ['lampstand', 'drum', 'paperfig'],
      lampstand: ['palanquin', 'drum'],
      drum: ['palanquin', 'lampstand', 'gong'],
      gong: ['drum', 'paperfig'],
      paperfig: ['gong', 'palanquin'],
      everlamp: [],
      censer: [],
      templebell: [],
      flag: [],
      deepgong: [],
      doorring: [],
      sign: [],
    };
    if (seg === 1 || seg === 6) {
      g.everlamp = ['palanquin', 'lampstand'];
      g.palanquin.push('everlamp');
      g.lampstand.push('everlamp');
    } else if (seg === 2) {
      g.censer = ['palanquin', 'templebell'];
      g.templebell = ['censer', 'lampstand'];
      g.palanquin.push('censer');
      g.lampstand.push('templebell');
    } else if (seg === 5) {
      g.flag = ['palanquin', 'gong', 'doorring'];
      g.deepgong = ['gong', 'drum', 'doorring'];
      g.doorring = ['flag', 'deepgong'];
      g.palanquin.push('flag');
      g.gong.push('flag', 'deepgong');
      g.drum.push('deepgong');
      if (this.flags?.knock1) {
        if (!g.doorring.includes('lampstand')) g.doorring.push('lampstand');
        if (!g.lampstand.includes('doorring')) g.lampstand.push('doorring');
      }
    }
    return g;
  }

  private ch6PlaceTeam(): void {
    const ax = CH6_SEG_ANCHOR[this.seg6 - 1];
    if (this.seg6 === 5) {
      // West Alley (Panel 5): arrange procession cleanly around flag (2445), deepgong (2868), and double doors (2958)
      const lampX = 2365;
      this.nodes.lampstand.pos = vec2(lampX, Math.round(this.groundBaselineY(lampX, this.chapter) - 168));
      this.nodes.gong.pos = vec2(2535, 446);
      this.nodes.palanquin.pos = vec2(2665, 434);
      this.nodes.drum.pos = vec2(2765, 456);
      this.nodes.sign.pos = vec2(2600, 502);
      this.nodes.paperfig.pos = vec2(3120, 430);
      return;
    }
    for (const id of Object.keys(CH6_TEAM_OFF)) {
      const off = CH6_TEAM_OFF[id];
      const wx = ax + off.x;
      if (id === 'lampstand') {
        this.nodes[id].pos = vec2(wx, Math.round(this.groundBaselineY(wx, this.chapter) - 188));
      } else {
        this.nodes[id].pos = vec2(wx, off.y);
      }
    }
    this.nodes.sign.pos = vec2(ax + 72.0, 502);
  }

  public ch6NpcDefaults(): Record<string, Vec2> {
    switch (this.seg6) {
      case 1:
        return {
          laobo: vec2(170, 480),
          miaozhu: vec2(325, 470),
          xiaoying: vec2(448, 480),
          liushu: vec2(655, 478),
          ayong: vec2(760, 460),
          adi: vec2(905, 485),
        };
      case 2:
        return {
          miaozhu: vec2(995, 472),
          ayong: vec2(1345, 460),
          xiaoying: vec2(1448, 480),
          adi: vec2(1595, 485),
        };
      case 3:
        return {
          xiaoying: vec2(1330, 478),
          member_a: vec2(1460, 485),
          lianshen: vec2(1655, 482),
          ayong: vec2(1790, 460),
          adi: vec2(2015, 452),
          member_b: vec2(2085, 452),
        };
      case 4:
        return {
          xiaoying: vec2(1775, 480),
          dengjiang: vec2(1938, 468),
          ayong: vec2(2095, 452),
          ferryman: vec2(2205, 452),
          adi: vec2(2335, 458),
        };
      case 5:
        return {
          xishu: vec2(2472, 488),
          xiaoying: vec2(2595, 472),
          ayong: vec2(2755, 460),
          liushu: vec2(2858, 472),
          adi: vec2(3030, 488),
          lianshen: vec2(3092, 488),
        };
      default:
        return {
          xishu: vec2(185, 485),
          miaozhu: vec2(325, 470),
          adi: vec2(412, 485),
          liushu: vec2(655, 478),
          shuisheng: vec2(760, 482),
          ayong: vec2(902, 460),
        };
    }
  }

  private ch6ResetState(): void {
    this.nodes = cloneNodes(CH6_NODES);
    this.seg6 = 1;
    this.graph = this.ch6GraphFor(1);
    this.ch6PlaceTeam();
    this.flags = {};
    this.reported6 = {};
    this.reportedNodes6 = {};
    this.trio6 = {};
    this.fog6 = '';
    this.trade6Left = 1;
    this.branch6 = false;
    this.scareTried6 = false;
    this.seg6Snap = {};
    this.seenUpdate1 = false;
    this.seenUpdate2 = false;
    this.failKind = '';
    this.npcPos = this.ch6NpcDefaults();
    this.npcWalking = {};
    this.ch6MarchCycle = 0.0;
    this.ch6MarchSpeed = 0.0;
    this.ch6PrevPalX = this.nodes.palanquin?.pos.x ?? 515.0;
  }

  public startChapter8(): void {
    this.audio.unlock();
    this.clearTimers();
    this.chapter = 8;
    this.preloadChapter(8);
    this.triggerChapterTransition(8);
    this.ch6ResetState();
    this.readBehavior6();
    this.phase = 'tutorial';
    this.current = 'everlamp';
    this.prevCurrent = 'everlamp';
    this.spirit = true;
    this.remaining = 360.0;
    this.pickupLeft = 0.0;
    this.endingT = -1.0;
    this.hookBellDone = false;
    this.camX = 0.0;
    this.say(
      '庙祝公',
      '管事叔失手撞翻灯盘已被众人按住，庙祝公抢步扶正长明灯续满清油，灯火重燃如昼。八十多岁的六叔公手握日间连掷的三个圣杯，脱去外褂露出一身老骨，亲自扛起第一程前杠：「六十三年前那声西巷锣救了我一命，我守灯六十三年活不到明年元宵了——今夜天亮前，我亲手抬大老爷过桥替西巷复籍！」破晓前最后一炷香，把西巷那站亲手报全，再随引魂签归窍醒来。',
    );
    this.appendTip('spirit', '这里是灵域，时间是停的。点旁边发青光的器物，就能附过去。');
    this.startAmbience();
  }

  public startIncense6(): void {
    this.chapter = 8;
    this.ch6ResetState();
    this.readBehavior6();
    this.acct6sDrive = this.acct6Drive;
    this.acct6sAnswer = this.acct6Answer;
    this.remaining = 360.0;
    this.seg6Begin(1, true);
  }

  private seg6Begin(n: number, announce: boolean, resnap: boolean = true): void {
    this.seg6 = n;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    if (n === 5) this.audio.setAmbiencePair('amb6_alley', 'amb6_alley');
    else if (n === 6 && this.flags.update1) this.audio.setAmbiencePair('amb6_dawn', 'amb6_dawn');
    else if (n === 1) this.audio.setAmbiencePair('amb_realm', 'amb_spirit');
    this.graph = this.ch6GraphFor(n);
    this.ch6PlaceTeam();
    // Procession arrival cadence: bearers heave & settle the palanquin smoothly when arriving at stations 2..5
    this.ch6MarchSpeed = n >= 2 && n <= 5 && !this.reducedMotion ? 1.0 : 0.0;
    this.ch6PrevPalX = this.nodes.palanquin?.pos.x ?? 555.0;
    this.fog6 = n === 2 ? 'templebell' : n === 3 ? 'gong' : n === 4 ? 'lampstand' : '';
    if (n === 5) {
      this.branch6 = this.acct6sDrive > 0 && this.acct6sAnswer === 0;
    }
    if (['everlamp', 'censer', 'templebell', 'flag', 'deepgong', 'doorring', 'sign'].includes(this.current)) {
      this.current = 'palanquin';
      this.prevCurrent = 'palanquin';
    }
    if (n === 1) this.spirit = false;
    this.npcPos = this.ch6NpcDefaults();
    this.npcWalking = {};
    resetStageRoutineDirectorState(this.stageRoutineState);
    if (resnap) {
      this.seg6Snap = {
        flags: deepClone(this.flags),
        reported: deepClone(this.reported6),
        rnodes: deepClone(this.reportedNodes6),
        trio: deepClone(this.trio6),
        remaining: this.remaining,
        trade: this.trade6Left,
      };
    }
    this.phase = 'playing';
    if (announce) {
      if (n === 1) {
        this.pushStageBark('ayong', '列队！从宫门一路抬进西巷，一站不少！', 'callout', 2.4);
        this.say('庙祝公', '最后一炷香点上了。自宫门经土地庙、溪尾街、桥头入西巷，再经祠堂返宫，一站不少——轻晃神轿铜铃，起轿出发。');
      } else if (n === 2) {
        this.say('阿澄', '土地庙到了。檐下铜铃的灵核暗红发沉，覆着一层湿冷雾锢——这一站欠的是庙里断了的香火，先催起小香炉火星重燃庙香。');
      } else if (n === 3) {
        this.say('阿澄', '溪尾街到了。莲婶站在换好新绳的顺兴招牌下迎候——先举高花灯担，把整条老街照亮。');
      } else if (n === 4) {
        this.say('阿澄', '桥头到了。河面夜雾比往年更浓，花灯担被水雾闷住了光——先用轿铃或潮鼓轻应它一声化开水雾，再照桥点名。');
      } else if (n === 5) {
        this.say('阿澄', '西巷口到了。浓雾在巷口静静分列，等整支队伍进去——先展标旗领队入巷，到旧宅门前叩响门环，再三器合鸣报到。');
      } else {
        this.say('阿澄', '祠堂前到了。这一站的话，是活人说给活人听的——在任一器物旁驻足静听，看他们把旧债结清。');
      }
    }
    this.audio.playFx('rewind', -7.0);
    this.saveGame();
  }

  private report6(station: string, node: string): void {
    this.reported6[station] = true;
    if (node !== '') this.reportedNodes6[node] = true;
    this.bumpBehavior('answer');
    this.saveGame();
  }

  private playReport6(): void {
    this.audio.playFx('report_full');
  }

  private mistTry6(): void {
    this.playSound('bell');
    if (!this.scareTried6) {
      this.scareTried6 = true;
      this.say('阿澄', '轿铃重响掠过，那层水雾纹丝不动——硬赶是赶不走的，它没占着什么，只是在等这一站欠下的礼数补全。');
    } else {
      this.say('阿澄', '雾还是不动。这一站欠的东西补上，它才肯让开。');
    }
  }

  private trioHit6(id: string): void {
    if (
      !(this.reported6['土地庙'] && this.reported6['溪尾街'] && this.reported6['桥头']) ||
      !this.flags.knocked ||
      !this.flags.flag_open
    ) {
      this.audio.playGong(-6.0, 0.8);
      this.say('阿澄', '锣声闷在巷雾里传不远——得先让标旗领队入巷、把旧宅门环叩清，三器合鸣才算到家。');
      return;
    }
    if (this.trio6[id]) {
      this.audio.playGong(-6.0, 0.8);
      this.say('阿澄', '这一件，已经响过了。');
      return;
    }
    const first = Object.keys(this.trio6).length === 0;
    this.trio6[id] = true;
    if (id === 'deepgong') {
      this.audio.playFx('deepgong');
    } else if (id === 'gong') {
      this.audio.playGong();
      this.audio.playFx('sugong', -6.0);
    } else {
      this.playSound('drum');
    }

    const sz = Object.keys(this.trio6).length;
    if (first) {
      this.trade6Left = 0;
      this.flags.trade_redeemed = true;
      this.bumpBehavior('answer');
      this.say('阿澄', '「最后一次——我亲手给你报到。」守宫夜留下的最后一枚锣记应声化入晨雾，三件响器还余两件待鸣。');
    } else if (sz < 3) {
      this.say('阿澄', `报到三件，已响 ${sz} 件——还差 ${3 - sz} 件。`);
    }
    if (sz >= 3) {
      this.audio.playFx('report_half');
      this.audio.playFx('suona', -6.0);
      this.schedule(2400, () => this.audio.playFx('report_half'));
      this.flags.update1 = true;
      this.flags.alley_lanterns_lit = true;
      if (this.ch8AlleyLanternsT < 0) this.ch8AlleyLanternsT = 0.0;
      this.reported6['西巷'] = true;
      this.reportedNodes6.deepgong = true;
      const cold = this.branch6;
      this.seg6Begin(6, false);
      this.pushStageBark('ayong', '阿弟，这补路头一槌，你来敲！', 'callout', 2.6);
      if (cold) {
        this.say(
          '命运更新① · 西巷',
          '三器齐鸣，整套报到落定！阿勇把锣槌递进阿弟手里，阿弟双手发力敲响补路头一锣，潮鼓、轿铃、深波锣与唢呐层层拔起。小轿旁的红雾悄然散开，将纸轿轻轻搁在旧宅门前，未再回头便化入晨光；门前水洼第一次映出纸轿完整的倒影。细叔上前扶正旧轿：「厝边的物件，厝边的人送到。」天色泛白，回程祠堂前还有最后一站。',
        );
      } else {
        this.say(
          '命运更新① · 西巷',
          '三器齐鸣，整套报到落定！阿勇把锣槌递进阿弟手里：「这一声，你来。」阿弟双手握槌敲响补路头一锣，潮鼓、轿铃、深波锣与唢呐层层拔起，把六十三年前没响成的那一声补得完完整整。小轿旁雾气散尽，陈阿灶显出一瞬真容——衣角还带着当年溪水的中年匠人将纸轿轻放门前，朝队伍温和颔首；门前水洼第一次映出纸轿完整的倒影。细叔上前扶正旧轿：「厝边的物件，厝边的人送到。」天色泛白，回程祠堂前还有最后一站。',
        );
      }
    }
    this.saveGame();
  }

  private branchInsert6(): void {
    this.pushStageBark('miaozhu', '响器不是赶人的——到人家门口，先报到才进门。', 'callout', 2.6);
    this.say(
      '庙祝公',
      '西巷口浓雾如墙，我下意识重敲一记响器——雾墙被撕开一线又瞬间合拢，纸扎人的头猛地低垂。现世里庙祝公恰在此时沉声开口：「响器不是赶人的，是报到的——走到人家门口，先报到，才进门。」我默然收手，再展标旗领队入巷。',
    );
  }

  private lastAttach6(): void {
    this.triggerPossessVfx('sign', false);
    this.jumpFrom = this.npos(this.current);
    this.jumpToPos = this.npos('sign');
    this.jumpT = 0.0;
    this.flags.sign_done = true;
    this.flags.update2 = true;
    this.prevCurrent = this.current;
    this.current = 'sign';
    this.audio.playFx('sign');
    this.finish6();
  }

  private act6(): void {
    if (this.phase === 'explore' && this.current === 'everlamp') {
      this.playNodeFx('everlamp');
      this.startIncense6();
      return;
    }
    if (this.phase !== 'playing' && this.current !== 'everlamp') {
      this.playNodeFx('everlamp');
      if (this.phase === 'tutorial') this.phase = 'explore';
      this.guideNodeId = 'everlamp';
      this.say('阿澄', '破晓前最后一炷香尚未点燃——先附回宫门前「长明灯」按 E（或按 F）点起破晓香，再列队出发！');
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }
    if (this.phase === 'playing' && this.seg6 === 6 && !this.flags.pages_done) {
      this.flags.pages_done = true;
      this.reported6['祠堂前'] = true;
      this.guideNodeId = 'sign';
      this.audio.playFx('incense');
      this.pushStageBark('liushu', '这页撕毁六十三年的西巷户籍，今日我亲手复籍归宗！', 'callout', 2.8);
      this.say(
        '六叔公',
        '神轿在祠堂前停轿行礼。因惧破镇煞局而连割三绳、持剪逼灯的管事叔已被扭送公所；八十多岁的六叔公当众捧出那页被撕毁六十三年的西巷户籍残页，向西巷旧人深深一揖，将当年长老掘口泄洪弃西巷、借大老爷显灵布下断路镇煞局的旧案一字不落地公之于众，提笔把陈阿灶与西巷十几户人家的名字堂堂正正重新写回宗族名册，正式复籍归宗！阿勇扬声点名：「胶己人，一个不少！」队伍回宫，续命香只剩最后一寸——切入灵域，附向阿弟怀里的引魂签归位吧。',
      );
      this.flashId = this.current;
      this.flashT = 0.0;
      this.objAnimId = this.current;
      this.objAnimT = 0.0;
      this.saveGame();
      return;
    }

    switch (this.current) {
      case 'everlamp':
        this.playNodeFx('everlamp');
        if (this.phase === 'tutorial') {
          this.phase = 'explore';
          this.say(
            '庙祝公',
            '出发前，庙祝公给长明灯添满清油、剪齐灯芯，火苗稳稳当当。六叔公换上轿夫短打站到轿杠旁，夜粥摊老阿伯在宫门口收摊相送。再对长明灯按 E（或按 F），点燃破晓前最后一炷香。',
          );
        } else if (this.seg6 === 1) {
          this.say('阿澄', '灯油满满、灯芯齐整。宫里的灯守住了，队伍才出得了门——这一程，是守宫那一夜的结果。');
        } else if (this.seg6 === 6 && !this.flags.lamp_lit6) {
          this.flags.lamp_lit6 = true;
          this.say('阿澄', '灯油满满、灯芯齐整，灯旁特意腾出一块空位——那是留给新引路轿供奉的地方。');
        } else {
          this.say('阿澄', '长明灯亮着。隔着一夜的路，它还亮着。');
        }
        break;
      case 'palanquin':
        this.playNodeFx('palanquin');
        this.playSound('bell');
        if (this.phase === 'playing' && this.seg6 === 1 && !this.reported6['宫门']) {
          this.reported6['宫门'] = true;
          this.bumpBehavior('answer');
          this.seg6Begin(2, false);
          this.say(
            '阿澄',
            '轿铃清响，队伍起轿出宫门！小轿方向传来一声应答铃，第一次分毫不慢，稳稳融进队伍节拍里。行至土地庙停轿，檐下铜铃覆着水渍雾锢——先催起小香炉火星，把庙里断了的香火续上。',
          );
        } else if (this.phase === 'playing' && this.seg6 === 4 && this.fog6 === 'lampstand') {
          this.playNodeAnswer('bell');
          this.fog6 = '';
          this.bumpBehavior('answer');
          this.say('阿澄', '轿铃轻柔应答一声——缠在花灯担上的水雾静静退开，暖光重现。举高花灯担，把桥面照亮吧。');
        } else if (this.phase === 'playing' && this.seg6 === 4 && !this.flags.bridge_lit) {
          this.say('阿澄', '先让花灯把桥面照开——去花灯担举高灯火。');
        } else if (this.phase === 'playing' && this.seg6 === 4 && !this.flags.rollcall) {
          this.flags.rollcall = true;
          this.pushStageBark('ayong', '引路轿，跟上！', 'callout', 2.4);
          this.say('阿勇', '轿铃轻响，阿勇就着灯光逐个点名，数到队尾时顿了顿，扬声喊：「引路轿，跟上！」小轿铜铃同拍清脆应了一声。再敲响潮鼓，替桥头报到。');
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 3 && this.fog6 === 'gong') {
          this.mistTry6();
        } else {
          this.say('阿澄', '轿铃响。队伍的节拍，稳稳的。');
        }
        break;
      case 'lampstand':
        this.playNodeFx('lantern');
        if (this.phase === 'playing' && this.seg6 === 3 && !this.flags.street_ready) {
          this.flags.street_ready = true;
          this.pushStageBark('lianshen', '走到我门口，锣要响大声点！', 'callout', 2.4);
          this.say(
            '莲婶',
            '花灯扫过街面，开道锣面覆着一层湿冷雾锢。莲婶迎出两步站到新招牌正下方，眼圈泛红：「六十三年前我父辈就在这门口等——今年锣要响大声点，让我爹在天上也听听！」先借潮鼓轻应一声化开锣上雾锢，再敲响开道锣报到。',
          );
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 4 && !this.flags.bridge_lit) {
          this.flags.bridge_lit = true;
          this.say(
            '阿澄',
            '花灯高举，干爽桥面与缠固三层的桥栏绳在暖光里一览无余。桥头摆渡人的后生执桨目送：「当年不是河过不去，是没人想起西巷还有人——今年我跟队走一趟西巷！」再去神轿轻晃铜铃，让阿勇点齐过桥人数。',
          );
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 5 && this.flags.knock1 && !this.flags.door_lit) {
          this.flags.door_lit = true;
          this.say('阿澄', '花灯高举，暖光移到旧宅门前，铜门环上的陈年浮锈照得清清楚楚——顺着灯影灵丝直返门环轻叩第二声吧。');
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 5) {
          this.say('阿澄', '花灯的光照进多年没人走的巷子——下山虎旧宅群连排，门窗黑着，只有巷底纸灶旧宅的门牌还在。替父上阵的队员在巷口轻声说，他爹年轻时给纸扎店送过纸。');
        } else {
          this.say('阿澄', '花灯亮着。队伍的灯火，是整条路上唯一移动的暖光带。');
        }
        break;
      case 'drum':
        if (this.phase === 'playing' && this.seg6 === 3 && this.fog6 === 'gong') {
          this.playNodeAnswer('drum');
          this.fog6 = '';
          this.bumpBehavior('answer');
          this.say('阿澄', '潮鼓在开道锣旁轻柔应答一声——缠在锣面的水雾徐徐散开。这一站欠的是一声回应，如今可以敲响开道锣报到了。');
        } else if (this.phase === 'playing' && this.seg6 === 4 && this.fog6 === 'lampstand') {
          this.playNodeAnswer('drum');
          this.fog6 = '';
          this.bumpBehavior('answer');
          this.say('阿澄', '潮鼓在花灯担旁轻柔应答一声——水雾散开，花灯重放暖光。举高花灯担照亮桥面吧。');
        } else if (this.phase === 'playing' && this.seg6 === 4 && !this.reported6['桥头']) {
          if (!this.flags.bridge_lit || !this.flags.rollcall) {
            this.playSound('drum');
            this.say('阿澄', '河雾未透，鼓声传不到桥心——先举花灯照开桥面，再晃轿铃让阿勇把名字点齐。');
          } else {
            this.report6('桥头', 'drum');
            this.playReport6();
            this.seg6Begin(5, false);
            this.say(
              '阿澄',
              '潮鼓重音落定桥心，声浪过溪，整支队伍稳稳踏过老石桥！桥西便是西巷口，浓雾分列两侧静候——先展标旗领队入巷，到旧宅门前叩响门环，再三器合鸣报到。',
            );
          }
        } else if (this.phase === 'playing' && this.seg6 === 5) {
          this.trioHit6('drum');
        } else {
          this.playSound('drum');
          this.say('阿澄', '鼓声滚过，雾被震开一线。');
        }
        break;
      case 'gong':
        if (this.phase === 'playing' && this.seg6 === 3 && !this.reported6['溪尾街']) {
          if (!this.flags.street_ready) {
            this.playNodeGong();
            this.say('阿澄', '锣声虽响，顺兴招牌下却还暗着——先举高花灯担照亮街面，请莲婶迎出门口再报到。');
          } else {
            this.report6('溪尾街', 'gong');
            this.playReport6();
            this.seg6Begin(4, false);
            this.say(
              '阿澄',
              '开道锣堂堂正正响彻溪尾街，锣手同拍把这一锤敲得又亮又稳，兑现了莲婶那句「响大声点」！队伍行至老石桥头，花灯担被河面水雾锢住——先借神轿铃或潮鼓轻应一声化开水雾。',
            );
          }
        } else if (this.phase === 'playing' && this.seg6 === 5) {
          this.trioHit6('gong');
        } else {
          this.playNodeGong();
          this.say('阿澄', '锣声贴着地面过去，惊起一串回响。');
        }
        break;
      case 'paperfig':
        this.playNodeFx('paper_rustle');
        if (this.flags.update1) {
          this.say('阿澄', '纸扎人的头垂着，正对前方——近旁只剩我一个亡魂了。它指了一整夜，今夜，它歇了。');
        } else {
          this.say('阿澄', '纸扎人的头缓缓转着，指向队伍中段的小轿旁——它一路跟着队伍走，就在那里。不领先，不掉队。');
        }
        break;
      case 'censer':
        this.playNodeFx('incense');
        if (this.phase === 'playing' && this.seg6 === 2 && this.fog6 === 'templebell') {
          this.fog6 = '';
          this.playNodeFx('shrine');
          this.bumpBehavior('answer');
          this.say(
            '庙祝公',
            '小香炉火星蹿起，引燃庙祝公刚续上的新香——庙香一旺，檐下铜铃的湿冷雾锢顿时散净。庙祝公拱手行礼，回望远处宫门不灭的灯火，眼底一暖。去敲响铜铃，替土地庙报到吧。',
          );
          this.saveGame();
        } else {
          this.say('阿澄', '火星上窜。土地公的小香炉，有主的香火——它近不得。');
        }
        break;
      case 'templebell':
        this.playNodeFx('templebell');
        if (this.phase === 'playing' && this.seg6 === 2 && this.fog6 === '' && !this.reported6['土地庙']) {
          this.report6('土地庙', 'templebell');
          this.playReport6();
          this.seg6Begin(3, false);
          this.say(
            '阿澄',
            '铜铃清越长鸣，土地庙一站稳稳报到，队伍锣鼓同拍跟上半套！转入溪尾街，莲婶已站在换好新绳的茶铺招牌下迎候——先举高花灯担，照亮整条老街。',
          );
        } else {
          this.say('阿澄', '铜铃轻响，庙前的风跟着动了一下。');
        }
        break;
      case 'flag':
        this.playNodeFx('flag');
        if (this.phase === 'playing' && this.seg6 === 5 && this.branch6 && !this.flags.branch_seen) {
          this.flags.branch_seen = true;
          this.branchInsert6();
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 5 && !this.flags.flag_open) {
          this.flags.flag_open = true;
          this.pushStageBark('xiaoying', '起槌！进西巷！', 'callout', 2.2);
          this.say(
            '小英',
            '潮绣标旗在巷口猎猎展开，小英双槌起势领舞入巷！花灯掠过连排下山虎旧厝，几扇门环上仍缠着褪色红绳——当年搬走的人家从没落锁，一直在等队伍进来。神轿停在巷底旧宅门前，先去轻叩铜门环吧。',
          );
          this.saveGame();
        } else if (this.phase === 'playing' && this.seg6 === 5) {
          this.say('阿澄', '标旗立在巷口，旗面在晨风里轻轻响。');
        } else {
          this.say('阿澄', '旗面抖响。');
        }
        break;
      case 'doorring':
        if (this.phase === 'playing' && this.seg6 === 5) {
          if (!this.flags.flag_open) {
            this.say('阿澄', '巷口的队伍还没进来——先展标旗领队入巷。');
          } else if (!this.flags.knock1) {
            this.flags.knock1 = true;
            this.graph = this.ch6GraphFor(5);
            this.playNodeFx('doorring_rust');
            this.ch6RustDustPos = this.npos('doorring');
            this.ch6RustDustT = 0.0;
            this.say('六叔公', '神轿停在旧宅门前，六叔公放下轿杠深深弯腰。铜门环轻叩第一声，锈涩发哑——门环与花灯担的灯影灵丝已通，移来暖光照清门环再叩第二声！');
            this.saveGame();
          } else if (!this.flags.door_lit) {
            this.playNodeFx('doorring_rust');
            this.ch6RustDustPos = this.npos('doorring');
            this.ch6RustDustT = 0.0;
            this.say('阿澄', '门环仍是锈涩闷响——先举高花灯担把光移到旧宅门口。');
          } else if (!this.flags.knocked) {
            this.flags.knocked = true;
            this.flags.alley_lanterns_lit = true;
            if (this.ch8AlleyLanternsT < 0) this.ch8AlleyLanternsT = 0.0;
            this.playNodeFx('doorring_clear');
            this.ch6RustDustPos = this.npos('doorring');
            this.ch6RustDustT = 0.0;
            this.pushStageBark('lianshen', '爹……西巷的灯，女儿替您点亮了！', 'relieved', 2.8);
            this.say(
              '莲婶',
              '第二叩落下，浮锈簌簌剥落，铜音清亮入宅！满头白发的莲婶含泪走到西巷口，亲手点亮了巷口第一盏红灯笼——紧接着幽暗死寂了六十三年的西巷深处，一盏接一盏次第亮起温暖的红灯火！接下来让开道锣、潮鼓与深波锣各响一次，亲手替它报到。',
            );
            this.saveGame();
          } else {
            this.playNodeFx('doorring_clear');
            this.say('阿澄', '门环声清。门里的人，听得见了。');
          }
        } else {
          this.playNodeFx('doorring_rust');
          this.say('阿澄', '锈死的门环，叩声由涩转清。');
        }
        break;
      case 'deepgong':
        if (this.phase === 'playing' && this.seg6 === 5) {
          this.trioHit6('deepgong');
        } else {
          this.playNodeGong();
          this.say('阿澄', '深波锣的低音，贴着巷子走。');
        }
        break;
    }

    if (this.phase === 'playing') {
      this.guideNodeId = this.recommendedNodeId();
    }
    this.flashId = this.current;
    this.flashT = 0.0;
    this.objAnimId = this.current;
    this.objAnimT = 0.0;
    this.appendTip('act', '对，就是这么用器物的本事：先在灵域选好器物，Tab 回现世，按 E 动手。');
    this.saveGame();
  }

  private fail6(): void {
    this.failKind = 'incense_out';
    const focusKey =
      this.seg6 === 1
        ? 'everlamp'
        : this.seg6 === 2
          ? 'templebell'
          : this.seg6 === 3
            ? 'gong'
            : this.seg6 === 4
              ? 'palanquin'
              : this.seg6 === 5
                ? 'doorring'
                : 'sign';
    const fp = this.nodes[focusKey] ? this.npos(focusKey) : vec2(640, 440);
    this.beginChapterFailureDrama(fp, '晨雾合拢前路 · 续命香断', 'celadon', 4.2);
    switch (this.seg6) {
      case 1:
        this.say('庙祝公', '香在长明灯前燃尽，庙祝公稳稳续上一支新香：「心不齐，路走不远——列队起轿，再来。」');
        break;
      case 2:
        if (this.fog6 === '') {
          this.say('阿澄', '庙香渐弱，铜铃在晨雾里只剩轮廓——雾锢既已退开，敲响檐下铜铃便能报到过站。回到土地庙起点重来。');
        } else {
          this.say('阿澄', '庙香渐弱，铜铃仍覆着湿冷雾锢——先催起土地公小香炉火星续燃庙香，再响铃报到。回到土地庙起点重来。');
        }
        break;
      case 3:
        this.say('莲婶', '茶铺灯火渐暗，莲婶仍站在招牌下盼着那声响锣——先举花灯照街，借潮鼓轻应化雾，再敲开道锣报到。回到溪尾街起点重来。');
        break;
      case 4:
        this.say('阿勇', '河雾重新漫上石桥，阿勇的点名声停在岸边——先应答化开花灯水雾，举灯照桥、晃铃点名，最后击鼓过桥。回到桥头起点重来。');
        break;
      case 5:
        this.say('阿澄', '巷底晨雾合拢，纸扎人的目光仍静静望着旧宅门环——展旗入巷、移灯叩门、三器齐鸣，一步不少方能到家。回到西巷口重来。');
        break;
      default:
        this.say('阿澄', '天边鱼肚白微微敛住，祠堂案上的名册墨迹未干——听完祠堂认错补页，再回灵域附向阿弟怀里的引魂签。回到归程段重来。');
        break;
    }
  }

  private retry6(): void {
    if (this.seg6Snap.flags) {
      this.flags = deepClone(this.seg6Snap.flags);
      this.reported6 = deepClone(this.seg6Snap.reported ?? {});
      this.reportedNodes6 = deepClone(this.seg6Snap.rnodes ?? {});
      this.trio6 = deepClone(this.seg6Snap.trio ?? {});
      this.trade6Left = Number(this.seg6Snap.trade ?? 1);
      this.remaining = Number(this.seg6Snap.remaining ?? 360.0);
    }
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.seg6Begin(this.seg6, false, false);
    this.guideNodeId = this.recommendedNodeId();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香刚点燃——回到这一段的开头。已报到的站、已落的命运更新，都不回滚。');
  }

  public enterEpilogue(): void {
    this.preloadChapter(8);
    this.branch6 = this.clearVariant === 'branch';
    this.phase = 'epilogue';
    this.epilogueT = 0.0;
    this.epilogueNodT = -1.0;
    this.epilogueFullReveal = this.reducedMotion;
    this.epilogueNodPlayed = false;
    this.audio.playClueChime();
    this.notify();
  }

  public reviewEnding(branch: EndingBranch): void {
    this.clearTimers();
    this.audio.stopAmbience();
    this.chapter = 8;
    this.preloadChapter(8);
    this.branch6 = branch === 'dispel';
    this.phase = 'epilogue';
    this.epilogueT = 0.0;
    this.epilogueNodT = -1.0;
    this.epilogueFullReveal = this.reducedMotion;
    this.epilogueNodPlayed = false;
    this.audio.playClueChime();
    this.notify();
  }

  public switchEpilogueBranch(branch: EndingBranch): void {
    if (this.phase !== 'epilogue') return;
    this.branch6 = branch === 'dispel';
    this.epilogueNodT = -1.0;
    this.epilogueNodPlayed = false;
    this.audio.playPageTurn();
    if (!this.branch6) {
      // Immediately cue a fresh gentle paper-horse nod when switching to orthodox view
      this.epilogueNodT = 0.0;
      this.epilogueNodPlayed = true;
    }
    this.notify();
  }

  public replayHorseNod(): void {
    if (this.phase !== 'epilogue' || this.branch6) return;
    this.epilogueNodT = 0.0;
    this.epilogueNodPlayed = true;
    this.audio.playClueChime();
    this.notify();
  }

  public revealAllEpilogue(): void {
    if (this.phase !== 'epilogue') return;
    if (!this.epilogueFullReveal) {
      this.epilogueFullReveal = true;
      if (!this.branch6 && !this.epilogueNodPlayed) {
        this.epilogueNodT = 0.0;
        this.epilogueNodPlayed = true;
        this.audio.playClueChime();
      }
      this.notify();
    }
  }

  private finish6(): void {
    if (this.spirit) this.setSpirit(false, { fastSnap: true });
    this.startShake();
    this.clearSave8();
    this.clearVariant = this.branch6 ? 'branch' : 'canon';
    writeLS(CLEAR_KEY, this.clearVariant);
    this.allClear = true;
    this.endingT = 0.0;
    this.endingDuration = 4.6;
    this.endingBeat = 1;
    this.hookBellDone = false;
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
    this.camSnapBoostT = 0.45;
    this.phase = 'ending';
    this.flags.ending = true;
    const sp = this.nodes.sign ? this.npos('sign') : vec2(587, 502);
    this.triggerStageBeat(sp.x, sp.y, 'truth', {
      letterbox: true,
      liangxiang: true,
      flash: 'celadon',
      duration: 1.65,
    });
    if (!this.reducedMotion) {
      this.triggerCameraFocus(sp.x, sp.y, 0.028, 1.35);
    }
    this.audio.playClueChime();
    this.audio.tryPlayOptionalVoiceCue('vo_ch8_mobius_sign', 0, -1.8, false);
    this.pushStageBark('adi', '这支签……怎么又湿了？', 'startled', 2.4);
    this.say(
      '阿澄 · 莫比乌斯湿签',
      '最后一附——我落进阿弟整夜贴在心口替我招魂的竹签，温润青瓷水汽在签面缓缓洇出「逢冲则避」四字。原来第一章开篇那支潮湿灵签，正是此刻穿越香火回到起点救下阿弟的我！',
    );
    this.completeDialogue();
  }

  // ================= Frame Update =================
  private triggerActCausalReactions(actId: string): void {
    const pos =
      this.chapter === 1 && actId === 'crackers'
        ? this.crackersVis
        : this.nodes[actId]
          ? this.npos(actId)
          : null;
    if (!pos) return;

    this.lastActPos = { x: pos.x, y: pos.y - 12 };
    this.lastActAge = 0.0;
    // Note: each chapter's act() handler already fires the exact spatialized prop SFX;
    // only synthesize fallback micro-foley if no audio buffer has loaded yet.
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playObjectFoley(actId, sp.pan, sp.atten, true);

    const npcNames: Record<string, string> = {
      adi: '阿弟',
      miaozhu: '庙祝',
      xiaoying: '小英',
      ayong: '阿勇',
      lianshen: '莲婶',
      xishu: '细叔',
      liushu: '六叔',
      keeper: '守祠',
      shuisheng: '水生',
      dengjiang: '灯匠',
      ferryman: '渡夫',
      laobo: '老伯',
    };

    const heavySound = [
      'gong',
      'deepgong',
      'drum',
      'bell',
      'crackers',
      'loudspeaker',
      'bridgebell',
      'templebell',
    ].includes(actId);
    const hearRadius = heavySound ? 500 : 320;
    const mentionText = `${this.speaker} ${this.dialogue.slice(0, 34)}`;
    const alerted = new Set<string>();
    const waveWitnesses: Array<{ cid: string; npos: Vec2 }> = [];

    const dispatchWitness = (
      cid: string,
      npos: Vec2,
      kind: 'causal' | 'alert',
      poseKind: CharDramaticOverrideKind,
      intensity: number,
      duration: number,
      sourcePos: Vec2,
    ) => {
      const dirX: 1 | -1 = sourcePos.x >= npos.x ? 1 : -1;
      this.npcReact[cid] = {
        t: 0,
        kind,
        focusX: sourcePos.x,
        dirX,
      };
      this.npcAlertSourceX[cid] = sourcePos.x;
      this.triggerCharDramaticPose(cid, poseKind, {
        intensity,
        duration,
        dir: dirX,
      });
      this.causalPulses.push({
        from: { x: sourcePos.x, y: sourcePos.y - 16 },
        to: { x: npos.x, y: npos.y - 72 },
        t: 0,
        kind,
      });
      if (this.causalPulses.length > 6) {
        this.causalPulses = this.causalPulses.slice(-6);
      }
      // Theatrical Stage Bark: startled witness emits a crisp diegetic reaction above their head
      // (skip if an explicit scripted bark is already active for this character)
      if (!this.spirit && !this.stageDirector.barks.some((b) => b.cid === cid)) {
        const overheadTrigger = ['lantern', 'beam', 'teasign', 'signboard', 'lampstand'].includes(actId);
        const barkLine =
          kind === 'causal'
            ? overheadTrigger
              ? '头顶怎么动了？！'
              : heavySound
                ? '什么声响？！'
                : '咦，哪来的动静？'
            : overheadTrigger
              ? '上面晃了？'
              : heavySound
                ? '谁敲的？！'
                : '嗯？';
        this.pushStageBark(cid, barkLine, kind === 'causal' ? 'startled' : 'callout', kind === 'causal' ? 1.85 : 1.45);
      }
    };

    // 1. Tier 1 — Prioritize NPCs explicitly mentioned in the immediate causal dialogue
    //    Near witnesses recoil immediately; distant wide-street witnesses snap gaze at t=0 then recoil on a crisp 2-beat cadence
    for (const [cid, npos] of Object.entries(this.npcPos)) {
      const label = npcNames[cid];
      if (!label || !mentionText.includes(label)) continue;
      alerted.add(cid);
      waveWitnesses.push({ cid, npos });
      const d = dist(pos, npos);
      const intensity = heavySound ? 1.24 : 1.06;
      const duration = heavySound ? 1.28 : 1.12;
      if (this.reducedMotion || d <= 150) {
        dispatchWitness(cid, npos, 'causal', 'startle-recoil', intensity, duration, pos);
      } else {
        // Beat 1 (t = 0): instantaneous gaze lock toward the triggered vessel
        const dirX: 1 | -1 = pos.x >= npos.x ? 1 : -1;
        this.npcAlertSourceX[cid] = pos.x;
        const anim = this.getNpcAnim(cid, npos.x, npos.y);
        anim.social.alertLift = Math.max(anim.social.alertLift, 0.82);
        // Beat 2 (55–130ms): distance-staggered full body causal recoil & resonance arc
        const delay = clamp(d / 1600, 0.055, 0.13);
        this.pendingReactionWaves.push({
          cid,
          delay,
          kind: 'causal',
          focusX: pos.x,
          dirX,
          poseKind: 'startle-recoil',
          intensity,
          duration,
          sourcePos: { x: pos.x, y: pos.y },
        });
      }
    }

    // 2. Tier 1/2 — Distance-staggered witnesses within hearing/sight range
    const nearby = Object.entries(this.npcPos)
      .filter(([cid]) => !alerted.has(cid))
      .map(([cid, npos]) => ({ cid, npos, d: dist(pos, npos) }))
      .filter((entry) => entry.d <= hearRadius)
      .sort((a, b) => a.d - b.d)
      .slice(0, alerted.size > 0 ? 2 : 3);

    for (const { cid, npos, d } of nearby) {
      alerted.add(cid);
      waveWitnesses.push({ cid, npos });
      const dirX: 1 | -1 = pos.x >= npos.x ? 1 : -1;
      const poseKind: CharDramaticOverrideKind =
        heavySound || d < 215 ? 'startle-recoil' : 'startle-freeze';
      const intensity = heavySound ? clamp(1.04 - d / 1600, 0.82, 1.04) : clamp(0.9 - d / 1600, 0.72, 0.9);
      const duration = heavySound ? 1.08 : 0.96;

      if (this.reducedMotion || d <= 135) {
        dispatchWitness(cid, npos, 'alert', poseKind, intensity, duration, pos);
      } else {
        const delay = clamp(d / 1120, 0.06, 0.22);
        this.pendingReactionWaves.push({
          cid,
          delay,
          kind: 'alert',
          focusX: pos.x,
          dirX,
          poseKind,
          intensity,
          duration,
          sourcePos: { x: pos.x, y: pos.y },
        });
      }
    }

    // 3. Tier 3 — Farther visible ensemble peers glance at a startled companion first, then snap toward the prop!
    if (!this.reducedMotion && waveWitnesses.length > 0) {
      const farRadius = Math.min(760, hearRadius + 240);
      const farPeers = Object.entries(this.npcPos)
        .filter(([cid]) => !alerted.has(cid))
        .map(([cid, npos]) => ({ cid, npos, d: dist(pos, npos) }))
        .filter((entry) => entry.d > hearRadius && entry.d <= farRadius)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);

      for (const { cid, npos, d } of farPeers) {
        let closestWitness = waveWitnesses[0];
        let bestWd = dist(npos, closestWitness.npos);
        for (let i = 1; i < waveWitnesses.length; i++) {
          const wd = dist(npos, waveWitnesses[i].npos);
          if (wd < bestWd) {
            bestWd = wd;
            closestWitness = waveWitnesses[i];
          }
        }
        const anim = this.getNpcAnim(cid, npos.x, npos.y);
        const worldDirToPeer: 1 | -1 = closestWitness.npos.x >= npos.x ? 1 : -1;
        anim.social.mode = 'wave-peer';
        anim.social.targetCid = closestWitness.cid;
        anim.social.dir = worldDirToPeer === anim.facing ? 1 : -1;
        anim.social.peerHoldLeft = 0.34;
        anim.social.weight = Math.max(anim.social.weight, 0.58);
        anim.social.alertLift = 0.72;

        const dirX: 1 | -1 = pos.x >= npos.x ? 1 : -1;
        const delay = clamp(d / 1080, 0.20, 0.32);
        this.pendingReactionWaves.push({
          cid,
          delay,
          kind: 'alert',
          focusX: pos.x,
          dirX,
          poseKind: 'startle-freeze',
          intensity: 0.76,
          duration: 0.9,
          sourcePos: { x: pos.x, y: pos.y },
        });
      }
    }

    if (this.pendingReactionWaves.length > 10) {
      this.pendingReactionWaves = this.pendingReactionWaves.slice(-10);
    }
  }

  /** Returns number of queued distance-staggered ensemble reaction beats awaiting dispatch */
  public getPendingReactionWaveCount(): number {
    return this.pendingReactionWaves.length;
  }

  /** Returns number of queued causal/sympathetic prop chain impulses awaiting dispatch */
  public getPendingPropChainCount(): number {
    return this.pendingPropChains.length;
  }

  /** Immediately yields the Ch2 establishing wide-street camera glide on any player input */
  public cancelIntroPan(): void {
    if (this.ch2IntroPanT >= 0.0) {
      this.ch2IntroPanT = -1.0;
      this.camSnapBoostT = Math.max(this.camSnapBoostT, 0.28);
    }
  }

  /** Triggers a Ghost Trick-inspired corner witness cut-in vignette on the screen half opposite the active focus */
  public triggerWitnessCutIn(
    cid: string,
    name: string,
    line: string,
    mood: 'startled' | 'relieved' | 'urgent',
    focusWorldX?: number,
    voiceCue?: string,
  ): void {
    const fx = focusWorldX ?? (this.nodes[this.current] ? this.npos(this.current).x : 640 + this.camX);
    const screenX = fx - this.camX;
    // Always dock on the opposite half of the stage so the cut-in never covers the acted vessel or witness
    const side: 'left' | 'right' = screenX >= 640 ? 'left' : 'right';
    const cutPan = side === 'left' ? -0.36 : 0.36;
    this.audio.playWitnessCutInSting(mood, cutPan);
    if (voiceCue) {
      this.audio.tryPlayOptionalVoiceCue(voiceCue, cutPan, -2.0, true);
    }
    this.witnessCutIn = {
      cid,
      name,
      line,
      mood,
      side,
      t: 0.0,
      duration: this.reducedMotion ? 1.05 : 1.25,
    };
  }

  /** Pushes a diegetic stage speech bubble above a character on the canvas */
  public pushStageBark(
    cid: string,
    text: string,
    mood: StageBarkItem['mood'] = 'callout',
    duration = 2.05,
  ): void {
    if (!this.npcPos[cid]) return;
    pushDirectorBark(this.stageDirector, cid, text, mood, duration);
  }

  /** Triggers a theatrical spotlight, optional 2.35:1 letterbox breath, and Chaoshan Opera Liangxiang punch */
  public triggerStageBeat(
    worldX: number,
    worldY: number,
    warmth: StageSpotlightWarmth,
    opts?: {
      radius?: number;
      intensity?: number;
      duration?: number;
      letterbox?: boolean;
      liangxiang?: boolean;
      flash?: 'warm' | 'crimson' | 'celadon';
    },
  ): void {
    triggerDirectorSpotlight(this.stageDirector, worldX, worldY, warmth, {
      ...opts,
      letterbox: this.reducedMotion ? false : opts?.letterbox,
      liangxiang: this.reducedMotion ? false : opts?.liangxiang,
      flash: this.reducedMotion ? undefined : opts?.flash,
    });
    if (opts?.liangxiang && !this.reducedMotion) {
      // Crisp 45ms Chaoshan Opera Liangxiang freeze-frame accent
      this.hitStopT = Math.max(this.hitStopT, 0.045);
    }
  }

  /** Opens a live off-screen Stage Picture-in-Picture window when a causal effect happens outside the current view */
  public triggerOffscreenPiP(
    worldX: number,
    worldY: number,
    label: string,
    tag: string,
    opts?: { duration?: number; focusNodeId?: string; force?: boolean },
  ): void {
    if (this.chapter < 2) return;
    const screenX = worldX - this.camX;
    const isOffscreen = screenX < 96 || screenX > VIEW_W - 96;
    if (!isOffscreen && !opts?.force) return;
    triggerDirectorPiP(this.stageDirector, worldX, worldY, label, tag, this.camX, {
      duration: opts?.duration ?? 1.55,
      focusNodeId: opts?.focusNodeId,
      avoidSide: this.witnessCutIn?.side,
    });
  }

  /** Returns live persistent prop state deformation & theatrical squash-stretch for any prop id */
  public getPersistentPropDeform(id: string): PersistentPropDeform {
    return computePersistentPropDeform(
      this.chapter,
      id,
      this.flags,
      this.fxTime,
      this.objAnimId,
      this.objAnimT,
      this.reducedMotion,
    );
  }

  /**
   * Returns live Burning Incense Fate-Timeline markers for flagship Chapters 1 & 2.
   * Coordinates (`frac` in 0..1) map directly onto the top-right burning incense stick
   * (1.0 = freshly lit right end, 0.0 = calamity end on the left).
   */
  public getFateTimelineNodes(): Array<{
    id: string;
    frac: number;
    label: string;
    kind: 'danger' | 'window' | 'milestone';
    achieved: boolean;
    pulseT: number;
    activeWindow?: boolean;
  }> {
    if (this.chapter === 1) {
      const prepReady = Boolean(
        this.flags.safe && this.flags.moved && (this.flags.flag || this.flags.cleared),
      );
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch1_danger',
          frac: 0.0,
          label: this.flags.ending
            ? '空埕落架'
            : this.flags.armed
              ? '待燃鞭炮'
              : '三锣落架',
          kind: 'danger',
          achieved: Boolean(this.flags.armed || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch1_prep',
          frac: 0.24,
          label: '备局·挪炮清场',
          kind: 'milestone',
          achieved: prepReady,
          pulseT: this.fateTimelineStampT.ch1_prep ?? -1,
        },
        {
          id: 'ch1_u2',
          frac: 0.5,
          label: '命运二·扶轿',
          kind: 'milestone',
          achieved: Boolean(this.flags.update2),
          pulseT: this.fateTimelineStampT.ch1_u2 ?? -1,
        },
        {
          id: 'ch1_u1',
          frac: 0.74,
          label: '命运一·落签',
          kind: 'milestone',
          achieved: Boolean(this.flags.update1),
          pulseT: this.fateTimelineStampT.ch1_u1 ?? -1,
        },
      ];
      if (this.flags.pickup && !this.flags.safe && this.pickupLeft > 0) {
        nodes.push({
          id: 'ch1_window',
          frac: clamp(0.52 + (this.pickupLeft / 18.0) * 0.2, 0.52, 0.72),
          label: `扶轿时窗 ${Math.ceil(this.pickupLeft)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      }
      return nodes;
    }
    if (this.chapter === 2) {
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch2_danger',
          frac: 0.0,
          label: this.flags.ending
            ? '九影现身'
            : this.flags.sedan_unveiled
              ? '待擂停轿鼓'
              : '贸然起轿',
          kind: 'danger',
          achieved: Boolean(this.flags.sedan_unveiled || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch2_u2',
          frac: 0.28,
          label: this.flags.sedan_unveiled ? '归轿·已亮断绳' : '命运二·残魂归轿',
          kind: 'milestone',
          achieved: Boolean(this.flags.spirit_cornered || this.flags.sedan_unveiled),
          pulseT: this.fateTimelineStampT.ch2_u2 ?? -1,
        },
        {
          id: 'ch2_u1',
          frac: 0.54,
          label: '稳住茶铺危檐',
          kind: 'milestone',
          achieved: Boolean(this.flags.west_sealed),
          pulseT: this.fateTimelineStampT.ch2_u1 ?? -1,
        },
        {
          id: 'ch2_ls',
          frac: 0.78,
          label: '引开莲婶',
          kind: 'milestone',
          achieved: Boolean(this.flags.vat_mirror || this.flags.lianshen_safe),
          pulseT: this.fateTimelineStampT.ch2_ls ?? -1,
        },
      ];
      return nodes;
    }
    if (this.chapter === 3) {
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch3_danger',
          frac: 0.0,
          label: this.flags.ending ? '钟声定局' : this.flags.lie_heard ? '待敲定局钟' : '祠堂散场',
          kind: 'danger',
          achieved: Boolean(this.flags.flag_done && this.flags.lie_heard),
          pulseT: -1,
        },
        {
          id: 'ch3_lie',
          frac: 0.26,
          label: '识破谎言',
          kind: 'milestone',
          achieved: Boolean(this.flags.lie_heard),
          pulseT: this.fateTimelineStampT.ch3_lie ?? -1,
        },
        {
          id: 'ch3_rem',
          frac: 0.52,
          label: '旧轿残件',
          kind: 'milestone',
          achieved: Boolean(this.flags.remains_seen && this.flags.memory_seen),
          pulseT: this.fateTimelineStampT.ch3_rem ?? -1,
        },
        {
          id: 'ch3_roster',
          frac: 0.78,
          label: '名册缺页',
          kind: 'milestone',
          achieved: Boolean(this.flags.roster_tonight && this.flags.torn_seen),
          pulseT: this.fateTimelineStampT.ch3_roster ?? -1,
        },
      ];
      if (this.keeperOut && this.window3Left > 0) {
        nodes.push({
          id: 'ch3_window',
          frac: clamp(0.58 + (this.window3Left / 25.0) * 0.18, 0.56, 0.76),
          label: `管事离案 ${Math.ceil(this.window3Left)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      }
      return nodes;
    }
    if (this.chapter === 4) {
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch4_danger',
          frac: 0.0,
          label: this.flags.ending ? '借嘴明冤' : this.flags.newsedan_done ? '待答第三句' : '断桥惊魂',
          kind: 'danger',
          achieved: Boolean(this.flags.newsedan_done || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch4_new',
          frac: 0.24,
          label: '新轿扎成',
          kind: 'milestone',
          achieved: Boolean(this.flags.newsedan_done),
          pulseT: this.fateTimelineStampT.ch4_new ?? -1,
        },
        {
          id: 'ch4_u2',
          frac: 0.5,
          label: '命运二·借口明冤',
          kind: 'milestone',
          achieved: Boolean(this.flags.update2),
          pulseT: this.fateTimelineStampT.ch4_u2 ?? -1,
        },
        {
          id: 'ch4_u1',
          frac: 0.76,
          label: '命运一·稳桥过河',
          kind: 'milestone',
          achieved: Boolean(this.flags.crossed || this.flags.update1),
          pulseT: this.fateTimelineStampT.ch4_u1 ?? -1,
        },
      ];
      if (this.bmActive && this.bmWindowOpen && this.bmWindow > 0) {
        nodes.push({
          id: 'ch4_window',
          frac: clamp(0.30 + (this.bmWindow / 12.0) * 0.18, 0.28, 0.48),
          label: `借口答问 ${Math.ceil(this.bmWindow)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      }
      return nodes;
    }
    if (this.chapter === 5) {
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch5_danger',
          frac: 0.0,
          label: this.beat5Done ? '待拨长明灯' : this.seg5 === 1 ? '长明灯将暗' : this.seg5 === 2 ? '阿弟出殿' : '人未齐难守',
          kind: 'danger',
          achieved: Boolean(this.beat5Done || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch5_u3',
          frac: 0.24,
          label: '三段·粥粿聚心',
          kind: 'milestone',
          achieved: Boolean(this.flags.people_ready && this.flags.verse_done && this.flags.rope_done),
          pulseT: this.fateTimelineStampT.ch5_u3 ?? -1,
        },
        {
          id: 'ch5_u2',
          frac: 0.52,
          label: '二段·稳住阿弟',
          kind: 'milestone',
          achieved: Boolean(this.seg5 >= 3 || this.flags.update2),
          pulseT: this.fateTimelineStampT.ch5_u2 ?? -1,
        },
        {
          id: 'ch5_u1',
          frac: 0.78,
          label: '一段·添油护灯',
          kind: 'milestone',
          achieved: Boolean(this.seg5 >= 2 || this.flags.update1),
          pulseT: this.fateTimelineStampT.ch5_u1 ?? -1,
        },
      ];
      if (this.wait5 && this.wait5Left > 0) {
        nodes.push({
          id: 'ch5_window',
          frac: clamp(0.32 + (this.wait5Left / 24.0) * 0.18, 0.30, 0.50),
          label: `红影静候 ${Math.ceil(this.wait5Left)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      } else if (this.seg5 === 2 && this.adi5Left > 0) {
        nodes.push({
          id: 'ch5_adi_window',
          frac: clamp(0.38 + (this.adi5Left / 60.0) * 0.16, 0.36, 0.54),
          label: `留住阿弟 ${Math.ceil(this.adi5Left)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      }
      return nodes;
    }
    if (this.chapter === 6) {
      const nodes: Array<{
        id: string;
        frac: number;
        label: string;
        kind: 'danger' | 'window' | 'milestone';
        achieved: boolean;
        pulseT: number;
        activeWindow?: boolean;
      }> = [
        {
          id: 'ch6_danger',
          frac: 0.0,
          label: this.flags.ending ? '合击收网' : this.flags.d6_s2 ? '待响神轿铃' : '铁剪逼灯',
          kind: 'danger',
          achieved: Boolean(this.flags.d6_s2 || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch6_s3',
          frac: 0.24,
          label: '三合·合鸣收网',
          kind: 'milestone',
          achieved: Boolean(this.flags.ending || this.flags.d6_s3),
          pulseT: this.fateTimelineStampT.ch6_s3 ?? -1,
        },
        {
          id: 'ch6_s2',
          frac: 0.52,
          label: '二合·指证震剪',
          kind: 'milestone',
          achieved: Boolean(this.flags.d6_s2),
          pulseT: this.fateTimelineStampT.ch6_s2 ?? -1,
        },
        {
          id: 'ch6_s1',
          frac: 0.78,
          label: '一合·惊马护油',
          kind: 'milestone',
          achieved: Boolean(this.flags.d6_s1),
          pulseT: this.fateTimelineStampT.ch6_s1 ?? -1,
        },
      ];
      const d6Win = Math.max(this.d7DistractLeft, this.d7PointLeft, this.d7WestCallLeft);
      if (d6Win > 0) {
        nodes.push({
          id: 'ch6_window',
          frac: clamp(0.32 + (d6Win / 9.5) * 0.22, 0.30, 0.56),
          label: `双魂破绽 ${Math.ceil(d6Win)}s`,
          kind: 'window',
          achieved: false,
          pulseT: -1,
          activeWindow: true,
        });
      }
      return nodes;
    }
    if (this.chapter === 7) {
      return [
        {
          id: 'ch7_danger',
          frac: 0.0,
          label: this.flags.ending ? '双魂合鸣' : this.flags.fb_bell ? '双魂合击重锣' : '断板洪峰',
          kind: 'danger',
          achieved: Boolean(this.flags.fb_bell || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch7_bell',
          frac: 0.22,
          label: '铜铃救六叔',
          kind: 'milestone',
          achieved: Boolean(this.flags.fb_bell),
          pulseT: this.fateTimelineStampT.ch7_bell ?? -1,
        },
        {
          id: 'ch7_banner',
          frac: 0.42,
          label: '纸幡引风路',
          kind: 'milestone',
          achieved: Boolean(this.flags.fb_banner),
          pulseT: this.fateTimelineStampT.ch7_banner ?? -1,
        },
        {
          id: 'ch7_lamp',
          frac: 0.62,
          label: '生魂举重灯',
          kind: 'milestone',
          achieved: Boolean(this.flags.fb_lamp),
          pulseT: this.fateTimelineStampT.ch7_lamp ?? -1,
        },
        {
          id: 'ch7_sedan',
          frac: 0.82,
          label: '纸轿唤止步',
          kind: 'milestone',
          achieved: Boolean(this.flags.fb_sedan),
          pulseT: this.fateTimelineStampT.ch7_sedan ?? -1,
        },
      ];
    }
    if (this.chapter === 8) {
      return [
        {
          id: 'ch8_danger',
          frac: 0.0,
          label: this.flags.pages_done ? '待归引魂签' : '晨光将至',
          kind: 'danger',
          achieved: Boolean(this.flags.pages_done || this.flags.ending),
          pulseT: -1,
        },
        {
          id: 'ch8_s6',
          frac: 0.2,
          label: '西巷复籍',
          kind: 'milestone',
          achieved: Boolean(this.flags.pages_done),
          pulseT: this.fateTimelineStampT.ch8_s6 ?? -1,
        },
        {
          id: 'ch8_s5',
          frac: 0.42,
          label: '西巷亮灯叩门',
          kind: 'milestone',
          achieved: Boolean(this.seg6 >= 6 || this.flags.knocked),
          pulseT: this.fateTimelineStampT.ch8_s5 ?? -1,
        },
        {
          id: 'ch8_s4',
          frac: 0.64,
          label: '过桥点名',
          kind: 'milestone',
          achieved: Boolean(this.seg6 >= 5 || this.flags.update2),
          pulseT: this.fateTimelineStampT.ch8_s4 ?? -1,
        },
        {
          id: 'ch8_s2',
          frac: 0.84,
          label: '起轿出街',
          kind: 'milestone',
          achieved: Boolean(this.seg6 >= 4 || this.flags.update1),
          pulseT: this.fateTimelineStampT.ch8_s2 ?? -1,
        },
      ];
    }
    return [];
  }

  /**
   * Returns explicit mechanical/puzzle downstream causal targets across ALL 8 chapters
   * for Spirit-Realm chain preview arcs so players can foresee domino causality before acting.
   */
  public getPropChainPreviewTargets(
    propId: string,
  ): Array<{ id: string; pos: Vec2; label: string }> {
    if (!propId || !this.nodes[propId]) return [];
    const out: Array<{ id: string; pos: Vec2; label: string }> = [];
    const addNode = (tid: string, label?: string): void => {
      if (!tid || tid === propId || !this.nodes[tid]) return;
      if (out.some((o) => o.id === tid)) return;
      const p =
        this.chapter === 1 && tid === 'crackers'
          ? { x: this.crackersVis.x, y: this.crackersVis.y }
          : this.npos(tid);
      out.push({ id: tid, pos: p, label: label ?? this.nodes[tid].name });
    };
    const addNpc = (cid: string, label: string): void => {
      const p = this.npcPos[cid];
      if (!p) return;
      if (out.some((o) => o.id === `npc_${cid}`)) return;
      out.push({ id: `npc_${cid}`, pos: vec2(p.x, p.y - 38), label });
    };

    if (this.chapter === 1) {
      if (propId === 'beam') {
        addNode('lantern', '晃动竹架');
        addNode('crackers', '引燃鞭炮');
      } else if (propId === 'crackers') {
        addNode('beam', '空埕落架');
      } else if (propId === 'candle') {
        addNode('crackers', '引爷爷挪炮');
      } else if (propId === 'sticks') {
        addNpc('adi', '引阿弟拾签');
      } else if (propId === 'palanquin') {
        addNpc('adi', '唤阿弟扶轿');
      } else if (propId === 'umbrella') {
        addNode('loudspeaker', '滑行遮雨');
      } else if (propId === 'loudspeaker' || propId === 'flag') {
        addNode('beam', '清空竹架下');
      } else if (propId === 'midair_stick1') {
        addNode('palanquin', '拨签越埕');
        addNpc('adi', '引阿弟视向');
      }
    } else if (this.chapter === 2) {
      if (propId === 'vat') {
        addNpc('lianshen', '震盖引婶');
        addNode('teasign', '清空危檐');
      } else if (propId === 'midair_lid2') {
        addNode('teasign', '借盖越危檐');
        addNode('minisedan', '旋盖贯中街');
      } else if (propId === 'teasign' || propId === 'umbrella') {
        addNode('minisedan', '稳檐定魂');
        addNpc('xiaoying', '报信刀割口');
      } else if (propId === 'paperfig' && this.oppPos) {
        addNode(this.oppPos, '转头指魂');
      } else if (propId === 'minisedan' && this.flags.spirit_cornered) {
        addNode('drum', '亮证停轿');
      } else if (['flag', 'drum', 'gong', 'crackers'].includes(propId)) {
        if (this.oppPos && (this.graph[propId] ?? []).includes(this.oppPos)) {
          addNode(this.oppPos, this.flags.west_sealed ? '唤归小轿' : '震响醒魂');
        } else if (this.flags.sedan_unveiled && (propId === 'drum' || propId === 'gong')) {
          addNode('minisedan', '擂鼓停轿');
        }
      }
    } else if (this.chapter === 3) {
      if (propId === 'teatable') {
        if (!this.flags.archive_taken) {
          addNpc('keeper', '引开管事');
          addNode('roster', '可查名册');
        } else if (this.flags.roster_tonight && !this.flags.lie_heard) {
          addNpc('shuisheng', '诱影诈词');
          addNode('bell', '惊影露馅');
        }
      } else if (propId === 'hallcenser') {
        if (!this.flags.archive_taken) {
          addNpc('keeper', '引开管事');
          addNode('roster', '可查名册');
        } else {
          addNode('oldcenser', '同源烟路');
        }
      } else if (propId === 'roster') {
        if (!this.flags.torn_seen) {
          addNpc('xiaoying', '核查名册');
        } else {
          addNode('sedanrem', '纸痕赴后殿');
        }
      } else if (propId === 'sedanrem') {
        if (!this.flags.memory_seen) {
          addNode('bamboo', '竹篾残忆');
        } else if (!this.flags.lie_heard) {
          addNode('teatable', '返厅对质');
        }
      } else if (propId === 'bamboo') {
        if (this.flags.remains_seen && !this.flags.lie_heard) {
          addNode('teatable', '返厅对质');
        } else if (!this.flags.remains_seen) {
          addNode('sedanrem', '互证残件');
        }
      } else if (propId === 'horse' && this.opp3Pos) {
        addNode(this.opp3Pos, '纸马指影');
      } else if (propId === 'flag') {
        addNode(this.opp3Pos === 'bell' ? 'drum' : 'bell', '聚众定局');
      } else if (['bell', 'drum', 'crackers'].includes(propId) && this.opp3Pos && (this.graph[propId] ?? []).includes(this.opp3Pos)) {
        addNode(
          this.opp3Pos,
          this.opp3Pos === 'teatable' && this.flags.roster_tonight && !this.flags.lie_heard ? '惊影诈词' : '惊动学步影',
        );
      }
    } else if (this.chapter === 4) {
      if (propId === 'bridgerope' && !this.flags.crossed) {
        addNode(!this.flags.warn_bell ? 'bridgebell' : 'sedanrope', !this.flags.warn_bell ? '铜铃示警' : '缠绳护栏');
      } else if (propId === 'bridgebell' && !this.flags.crossed) {
        addNode('lampstand', '举灯照口');
      } else if (propId === 'lampstand') {
        if (!this.flags.crossed) {
          addNode('drum', '擂鼓停队');
        } else if (!this.flags.memory_seen) {
          addNode(this.flags.update2 && !this.flags.newsedan_done ? 'papercargo' : 'paperfig', '拼合坠棚忆');
        }
      } else if (propId === 'drum' && !this.flags.crossed) {
        addNode('sedanrope', '叫停缠栏');
      } else if (propId === 'sedanrope' && !this.flags.crossed) {
        addNode('palanquin', '护轿过桥');
      } else if ((propId === 'gong' || propId === 'palanquin') && this.opp4Pos) {
        if (this.bmActive && this.bmWindowOpen) {
          addNode('paperfig', '应答借口');
        } else if ((this.graph[propId] ?? []).includes(this.opp4Pos)) {
          addNode(this.opp4Pos, '轻响引影');
        }
      } else if (propId === 'papercargo') {
        if (this.flags.update2 && !this.flags.newsedan_done) {
          addNode('paperfig', '扎新引路轿');
        } else if (this.flags.newsedan_done && !this.flags.memory_seen) {
          addNode('lampstand', '回探灯骨忆');
        } else {
          addNode('paperfig', '旧轿纸样');
        }
      }
    } else if (this.chapter === 5) {
      if (propId === 'oilpot') {
        addNode('everlamp', '拎油护灯');
      } else if (propId === 'everlamp' && this.seg5 === 1 && !this.flags.oil_ready) {
        addNode('oilpot', '侧间取油');
      } else if ((propId === 'porridge' || propId === 'cake') && this.seg5 === 3) {
        addNode(!this.flags.people_ready ? (propId === 'porridge' ? 'cake' : 'porridge') : 'everlamp', '热食聚心');
      } else if (propId === 'gengbang' && this.seg5 === 2 && !this.flags.update2) {
        addNpc('adi', '喊住阿弟');
      } else if (propId === 'palanquin' && this.seg5 === 3 && this.flags.verse_done && !this.flags.rope_done) {
        addNpc('shuisheng', '唤入认绳');
      } else if (['palanquin', 'drum', 'gong'].includes(propId) && this.opp5Pos && (this.graph[propId] ?? []).includes(this.opp5Pos)) {
        addNode(this.opp5Pos, this.wait5 ? '报到让位' : '惊动红影');
      } else if ((propId === 'paperfig' || propId === 'horse') && this.opp5Pos) {
        addNode(this.opp5Pos, '转首互证');
      }
    } else if (this.chapter === 6) {
      if (propId === 'horse') {
        if (!this.flags.d6_s1) {
          addNpc('keeper', '惊马引破绽');
          addNode('oilpot', '东殿护油');
        } else if (!this.ch7PaperSwapped && !this.flags.d6_s2) {
          addNode('paperfig', '按R驱纸移形');
        }
      } else if (propId === 'sedanrem' && !this.ch7PaperSwapped) {
        addNode('paperfig', '按R移形换位');
      } else if (propId === 'paperfig') {
        if (!this.ch7PaperSwapped) {
          addNode('sedanrem', '按R移至殿柱');
        } else if (!this.flags.d6_s2) {
          addNpc('keeper', '纸人指剪');
          addNode('gong', '东殿震剪');
        }
      } else if ((propId === 'gengbang' || propId === 'drum') && this.flags.d6_s2 && !this.flags.d6_s3) {
        addNpc('keeper', '封死西廊');
        addNode('palanquin', '东殿合鸣');
      } else if (propId === 'oilpot' && !this.flags.d6_s1) {
        addNode('everlamp', '续油稳焰');
        addNpc('keeper', '趁隙护油');
      } else if ((propId === 'gong' || propId === 'porridge') && this.flags.d6_s1 && !this.flags.d6_s2) {
        addNpc('keeper', '震落铁剪');
      } else if ((propId === 'palanquin' || propId === 'gong') && this.flags.d6_s2 && !this.flags.d6_s3) {
        addNpc('keeper', '东西合围');
      } else if (propId === 'midair_shears6') {
        addNode('gengbang', '踢剪砸更梆');
        addNpc('keeper', '惊退管事叔');
      }
    } else if (this.chapter === 7) {
      if (propId === 'minisedan') {
        addNpc('liushu', '摇铃止步');
        if (this.flags.fb_sedan && !this.flags.fb_lamp) {
          addNode('lampstand', '生魂举灯');
        }
      } else if (propId === 'lampstand') {
        addNode(!this.flags.fb_banner ? 'sedanrope' : 'bridgebell', !this.flags.fb_banner ? '纸幡破风' : '照清断板');
      } else if (propId === 'sedanrope') {
        addNode('bridgebell', '纸幡引风路');
      } else if (propId === 'bridgerope') {
        addNode('lampstand', '泄洪刀口');
      } else if (propId === 'bridgebell') {
        addNode('gong', '跨溪合击重锣');
      } else if (propId === 'midair_ember7') {
        addNode('gong', '踏火渡东岸');
      } else if (propId === 'gong') {
        addNode('minisedan', '双魂合鸣救幼女');
      }
    } else if (this.chapter === 8) {
      if (this.seg6 === 1 && (propId === 'everlamp' || propId === 'palanquin')) {
        addNode(propId === 'everlamp' ? 'palanquin' : 'censer', '起轿出庙');
      }
      if (this.fog6 !== '') {
        if (
          (propId === 'censer' && this.fog6 === 'templebell') ||
          (propId === 'drum' && this.fog6 === 'gong') ||
          ((propId === 'palanquin' || propId === 'drum') && this.fog6 === 'lampstand')
        ) {
          addNode(this.fog6, '化开晨雾');
        }
      }
      if (this.seg6 === 3 && propId === 'lampstand' && !this.flags.street_ready) {
        addNpc('lianshen', '照街迎神');
      } else if (this.seg6 === 4 && propId === 'lampstand' && this.fog6 === '' && !this.flags.bridge_lit) {
        addNode('palanquin', '照桥点名');
      } else if (this.seg6 === 4 && propId === 'palanquin' && this.flags.bridge_lit && !this.flags.rollcall) {
        addNode('drum', '点名擂鼓');
      } else if (this.seg6 === 5) {
        if (propId === 'flag' && !this.flags.flag_open) {
          addNode('doorring', '展旗入西巷');
        } else if (propId === 'doorring') {
          addNode(!this.flags.door_lit ? 'lampstand' : 'deepgong', !this.flags.door_lit ? '移灯照门' : '叩门备鸣');
        } else if (propId === 'lampstand' && this.flags.knock1 && !this.flags.door_lit) {
          addNode('doorring', '照门再叩');
        } else if (['deepgong', 'gong', 'drum'].includes(propId) && this.flags.flag_open && this.flags.knocked && !this.trio6[propId]) {
          addNode('doorring', '三器报到');
        }
      } else if (this.seg6 === 6) {
        if (!this.flags.pages_done) {
          addNpc('liushu', '补页归宗');
        } else if (propId !== 'sign') {
          addNode('sign', '引魂归窍');
        }
      }
    }
    return out;
  }

  /**
   * Pillar 1A: Spirit-Realm Frozen Heart Whispers (灵域倾听生者心声).
   * Returns stage-reactive inner monologue + sensory blind-spot hint for any human NPC in Spirit Realm.
   */
  public getNpcSpiritHeartThought(
    cid: string,
  ): {
    name: string;
    surfaceLine: string;
    thought: string;
    focusHint: string;
    tone: 'hypocrisy' | 'conflicted' | 'sincere';
  } | null {
    if (!cid || !this.npcPos[cid]) return null;
    const f = this.flags;
    const ch = this.chapter;

    const NAME_MAP: Record<string, string> = {
      adi: '阿弟',
      miaozhu: '庙祝公',
      ayong: '阿勇',
      xiaoying: '小英',
      lianshen: '莲婶',
      xishu: '细叔',
      liushu: ch === 7 ? '年轻六叔公' : '六叔公',
      keeper: '管事叔',
      shuisheng: '水生',
      member_a: '巡游队员',
      member_b: '执旗后生',
      dengjiang: '灯匠老伯',
      ferryman: '老船工',
      laobo: '夜粥老伯',
    };
    const name = NAME_MAP[cid] ?? '巡境乡亲';

    if (ch === 1) {
      if (cid === 'adi') {
        if (this.phase !== 'playing') {
          return {
            name,
            surfaceLine: '哥刚安顿在宫里后头，前埕灯架绳扣我替哥盯紧！',
            thought: '架顶竹篾咔嚓一声就砸下来了……哥还在宫里后头等着，那炷香还没烧尽。',
            focusHint: '残局凝滞 · 需借香炉逆香回溯至一炷香前',
            tone: 'sincere',
          };
        }
        if (!f.update1) {
          return {
            name,
            surfaceLine: '六叔公放心，我把架下绳扣绑牢就顶哥的轿位！',
            thought: '满埕大人嘴上都在催吉时嫌晦气，没人追问害哥摔昏的断绳……庙祝公说今晚必须由我顶上哥的轿位走完香火路，要是供桌掉支灵签给我个准信就好了。',
            focusHint: '全神盯绑绳 · 唯签筒落签脆响能引他离架',
            tone: 'sincere',
          };
        }
        if (!f.safe) {
          return {
            name,
            surfaceLine: '灵签我贴身揣好了，绝不耽误大伙起轿！',
            thought: '这支湿签写着逢冲则避？庙祝公说亲弟弟揣着灵签替哥顶杠才能化冲煞，可架下绳扣还没绑完……除非阿勇哥现在就喊我扶轿。',
            focusHint: '拾签暂离 · 速晃神轿铜铃让阿勇留住他',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '勇哥放心，前头轿杠我替哥顶稳了！',
          thought: '我站上哥的前杠位了，湿竹签贴在心口凉丝丝的……旁人都在看热闹喊合境平安，只有我知道哥还在宫里后头等我把魂带回来！',
          focusHint: '已替兄稳守神轿前杠 · 彻底脱离灯架落点',
          tone: 'sincere',
        };
      }
      if (cid === 'miaozhu') {
        if (!f.moved && !f.candle_lit) {
          return {
            name,
            surfaceLine: '老爷保号，头炉香莫断，合境平安！',
            thought: '卫生所陈伯刚瞧过阿澄，山洪封路只能先留在宫里后头点香护着……其实我瞧出阿澄攥来的绳头是快刀割的，可祠堂势大我哪敢多嘴，供桌烛火千万别燎着金纸。',
            focusHint: '眼角紧盯供桌烛火 · 燎金纸即引他过来挪炮',
            tone: 'conflicted',
          };
        }
        if (!f.moved) {
          return {
            name,
            surfaceLine: '罪过罪过，火烛小心，大老爷莫怪！',
            thought: '好险扑灭了金纸火星！赶紧把这串大鞭炮挪去灯架石礅避雨，只盼阿弟替他哥糊弄完今晚香火，别逼我这把老骨头得罪祠堂管事。',
            focusHint: '正捧鞭炮赴灯架石礅 · 回现世片刻即搁妥',
            tone: 'conflicted',
          };
        }
        return {
          name,
          surfaceLine: '炮竹归位，吉时将至，祈愿合社顺遂！',
          thought: '鞭炮搁在石礅下了，但愿阿弟替他哥顶杠这一路顺顺当当，莫在起锣时出乱子，更别把六十三年前那桩旧孽翻出来。',
          focusHint: '鞭炮已落石礅 · 随时可借横木与火星定局',
          tone: 'conflicted',
        };
      }
      if (cid === 'ayong') {
        if (!f.safe) {
          return {
            name,
            surfaceLine: '吉时要紧，八副轿肩都给我打起精神！',
            thought: '阿澄刚摔昏在后厢，按理早该停轿查绳，可祠堂发话催吉时谁敢罢抬？轿杠还缺个搭手的人……要是神轿铜铃自己响一声，我就顺势喊阿弟过来扶杠。',
            focusHint: '守在神轿旁 · 等阿弟离架后晃轿铃即可唤人',
            tone: 'conflicted',
          };
        }
        if (!(f.flag || f.cleared)) {
          return {
            name,
            surfaceLine: '各就各位，三通锣响即刻起轿出埕！',
            thought: '看热闹的乡亲嘴上喊着老爷保号，真要塌了架一个个跑得比谁都快……三通出发锣一响就得抬轿过埕心，除非标旗乱抖或大声公喊收埕暂缓。',
            focusHint: '紧盯头旗与广播 · 抖标旗或播收埕可清场',
            tone: 'conflicted',
          };
        }
        return {
          name,
          surfaceLine: '全体退入廊下候驾，莫冲了头炉香！',
          thought: '埕心已清出来了，弟兄们都在廊下候着，等前头险情排妥再稳稳起轿。',
          focusHint: '埕心空旷无人 · 灯架放倒亦不伤分毫',
          tone: 'sincere',
        };
      }
      if (cid === 'xiaoying') {
        return {
          name,
          surfaceLine: '待会儿起锣，大家按规矩候驾别挤！',
          thought: f.umbrella
            ? '油纸伞自己滑去罩住大声公了！这下喇叭不怕雨水连电，随时能放录音替阿弟他们清场。'
            : '满埕大人光顾着催吉时看热闹，没人留心头顶竹架都在晃……大声公淋着雨不敢乱开，要是廊边那把油纸伞能撑开遮住喇叭就好了。',
          focusHint: f.umbrella ? '大声公已遮雨就绪' : '留意油纸伞与大声公的避雨连线',
          tone: 'sincere',
        };
      }
    }

    if (ch === 2) {
      if (cid === 'lianshen') {
        return f.vat_mirror
          ? {
              name,
              surfaceLine: '老爷显灵保号，石榴花净水干干净净迎圣驾！',
              thought: f.sign_seen
                ? '老爷保号！幸亏出来拾盖护住石榴花净水，回头才瞧见刚才头顶茶幌悬绳竟被人割断一大半！奇怪，看着路边那顶红纸小轿，耳边怎么又响起五岁那个暴雨夜惊醒我的铜锣声了……'
                : '幸亏及时把木盖拾起掩严，没让脏檐水污了石榴花榕叶净水……奇怪，耳边怎么总回响着五岁那个暴雨夜惊醒我的铜锣声？东边茶幌还在风里吱呀响，莫砸着过路后生才好。',
              focusHint: '已退至花水缸边避险 · 顺兴招牌下已清空',
              tone: f.sign_seen ? 'sincere' : 'conflicted',
            }
          : {
              name,
              surfaceLine: '老爷保号！顺兴茶铺备好石榴花净水，祈愿合境平安！',
              thought: '嘴上求老爷保佑阿澄兄弟平安，可千万别在咱茶铺门口停轿闹出晦气，冲了我明早开张卖早茶的财运……奇怪，今夜听着雨声，耳边怎么又响起五岁那个暴雨夜惊醒我的铜锣声？门前花水缸木盖可别滑掉污了水。',
              focusHint: '站在危檐正下方 · 震落花水缸盖可引她过来护水',
              tone: 'hypocrisy',
            };
      }
      if (cid === 'xiaoying') {
        return f.west_sealed
          ? {
              name,
              surfaceLine: '街西茶幌已稳住了，大家留神脚下！',
              thought: '顺兴茶幌稳住后不再乱晃，可那悬绳断口分明是快刀齐裁的！前头石桥怕也有人动了手脚！',
              focusHint: '已赴街东报信 · 茶铺危檐已稳妥',
              tone: 'sincere',
            }
          : {
              name,
              surfaceLine: '街窄风急，大家靠廊边走莫挤！',
              thought: '街坊们光顾着拜老爷求财，都没瞧见头顶顺兴茶铺招牌悬绳吱呀欲裂，穿堂急风刮得人心里发毛……',
              focusHint: '站在廊口 · 垂幌挂钩或撑伞挡风可稳住悬绳并验割口',
              tone: 'sincere',
            };
      }
      if (cid === 'ayong') {
        return f.sedan_unveiled
          ? {
              name,
              surfaceLine: '前头压住阵脚，听鼓声号令行事！',
              thought: '引路纸小轿里翻出快刀断绳和老辈轿班号布了！只要街东大鼓重擂一记停轿响，我立刻喝停全队清点人数查内鬼！',
              focusHint: '只待街东潮鼓或开道锣一响停轿清点',
              tone: 'sincere',
            }
          : {
              name,
              surfaceLine: '营老爷过老街，八副轿肩都压稳了！',
              thought: '嘴上喝着八副轿肩压稳，可湿石板浅水洼里总像多了一串草鞋水声……没见着真凭实据前，当着满街乡亲不好贸然喝停队伍。',
              focusHint: '需先引残魂归入小轿开帘亮证，再擂鼓停轿清点',
              tone: 'conflicted',
            };
      }
      if (cid === 'xishu') {
        return {
          name,
          surfaceLine: '手艺人只管扎纸糊篾，旧年闲事少打听。',
          thought: '街坊们装瞎骂浅水洼这顶干爽引路纸轿是邪祟，其实老辈谁不晓得六十三年前长老掘口泄洪弃了西巷，又摆下断路镇煞局把陈阿灶他们整巷除名？纸帘死封、浅洼泛草鞋纹，廊边纸扎人脖子正朝那缕旧魂偏转呢。',
          focusHint: '识破浅洼引路干轿蹊跷 · 纸扎人朝向可辨残魂所在',
          tone: 'conflicted',
        };
      }
      if (cid === 'adi') {
        return f.sedan_unveiled
          ? {
              name,
              surfaceLine: '勇哥，小轿里藏着桥头断绳，快停轿！',
              thought: '引路纸小轿里竟翻出了桥头快刀断绳！满街大人嫌它晦气绕着走，结果这顶破纸轿一直在拼命拦桥救咱们！',
              focusHint: '紧扶神轿前杠 · 静候擂鼓停轿返祠彻查',
              tone: 'sincere',
            }
          : {
              name,
              surfaceLine: '勇哥放心，前头杠都绑牢了，我不累！',
              thought: '两旁铺户都在烧香求自家发财、嫌停轿沾晦气，没人管害哥出事的断绳……肩膀压出血印我也绝不卸肩，揣紧逢冲则避签替哥走稳每一步！',
              focusHint: '怀揣逢冲签替兄顶杠 · 尚不知前头石桥栏绳已被割伤',
              tone: 'sincere',
            };
      }
      if (cid === 'miaozhu') {
        return {
          name,
          surfaceLine: '过境接火香不断，老爷保佑溪尾街家家兴旺！',
          thought: '按老规矩在街口伯公炉续上过境接火香……街坊们拜得热热闹闹，唯独没人敢提过溪西巷那位扎纸轿的旧人，只盼阿弟替他哥顺顺当当走过老街。',
          focusHint: '守在街西土地公小香炉旁 · 护持第二炷过境接火香',
          tone: 'conflicted',
        };
      }
    }

    if (ch === 3) {
      const ch3All = Boolean(
        f.remains_seen && f.account_found && f.memory_seen && f.roster_tonight && f.torn_seen && f.lie_heard,
      );
      if (cid === 'keeper') {
        if (this.phase !== 'playing') {
          return {
            name,
            surfaceLine: '老爷保号，祖宗牌位跟前守老例为贵，旧册锁好莫乱动。',
            thought: '六叔公倚老卖老拿白天的三圣杯压我重走西巷，那不是亲手破了我阿公布下的断路镇煞局、引灭村大煞断我家香火吗？！只要把旧册死死锁在柜里，再用三桩凶兆逼停神轿就行……',
            focusHint: '先点起祠堂香案第三炷香 · 再设法支开他查册',
            tone: 'hypocrisy',
          };
        }
        if (this.keeperOut) {
          return {
            name,
            surfaceLine: '六叔公莫催，我这就去照看茶炉香火，合族体面要紧！',
            thought: '六叔公茶桌催着添水、香案又跳火星，偏挑这时候折腾人……册柜就离开这一小会儿，谅那帮怕沾西巷煞气的乡亲也不敢乱翻！',
            focusHint: '已离案空出窗口 · 速翻查巡境名册与历年旧档',
            tone: 'hypocrisy',
          };
        }
        if (f.torn_seen) {
          return {
            name,
            surfaceLine: '陈年旧册虫蛀脱页也是有的，大家莫违逆老祖宗定下的规矩！',
            thought: '糟了，六十三年前撕毁西巷户籍的整页撕口竟被小英翻出来了！幸好村里人都怕西巷冤魂过河索命，我一口咬死老例不可破……千万别让他们在后殿翻出那半页除名残籍！',
            focusHint: '撕页已败露仍强作镇定 · 顺纸痕灵丝查实后殿物证与换绳口风',
            tone: 'hypocrisy',
          };
        }
        if (f.archive_taken || f.roster_tonight) {
          return {
            name,
            surfaceLine: '今晚排班表核对清楚便是，莫翻旧纸堆惊动先灵。',
            thought: '小英这丫头怎么不识抬举把历年宗谱旧档也一并抱出去了？！但愿她只看今晚排班表，别翻到六十三年前我阿公带头撕掉的西巷除名页……',
            focusHint: '旧档已被抱出柜外 · 再翻一次名册即可查出旧年撕页',
            tone: 'hypocrisy',
          };
        }
        return {
          name,
          surfaceLine: '祖宗跟前莫动火气，六十三年的太平规矩动不得！',
          thought: '溪尾村六十三年风调雨顺全靠断路镇煞局把西巷煞气压在对岸，阿澄坠棚就是煞气克人的先兆！旧档撕页绝不能让人瞧见……除非茶桌催水或香案跳火，我一步也不离柜。',
          focusHint: '死守名册案 · 借工夫茶桌或祠堂香案异动可支开他',
          tone: 'hypocrisy',
        };
      }
      if (cid === 'shuisheng') {
        if (f.lie_heard) {
          return {
            name,
            surfaceLine: '各位叔伯饶命，我也是听管事叔吩咐挡煞办事的啊……',
            thought: '完了完了，人家还没问库房亮没亮灯，我自己倒把傍晚开库房换旧绳的事说漏嘴了……管事叔说只是做个凶兆逼老爷改道，这回全算我头上了！',
            focusHint: '不打自招已露铁证 · 证词已齐',
            tone: 'conflicted',
          };
        }
        if (f.roster_tonight) {
          return {
            name,
            surfaceLine: '老爷保号，库房锁得死死的，整晚压根没亮过灯！',
            thought: '小英查出换绳栏写着我的名字了！管事叔吓唬我说重开西巷会引大煞进村，拿铺租逼我换旧麻绳凑凶兆……多一事不如少一事我只能咬死库房没亮灯，可茶桌要是一闹邪门再撞上钟鼓炸响，我魂都要飞了！',
            focusHint:
              this.opp3Pos === 'teatable'
                ? '红影已落工夫茶桌 · 速敲祠堂铜钟或潮鼓诈出真言'
                : '做贼心虚 · 先叩茶桌再移步邻器诱红影落桌，鸣钟即露馅',
            tone: 'hypocrisy',
          };
        }
        return {
          name,
          surfaceLine: '老爷保号、合境平安，按老规矩走主村最稳妥……',
          thought: '管事叔神神叨叨怕西巷破局反噬，逼我傍晚在库房换旧麻绳做凶兆逼停神轿……多一事不如少一事谁敢吭声？只要名册柜没翻开，我缩在茶桌边装老实就行。',
          focusHint: '暗藏心虚 · 需先翻查巡境名册锁定换绳经手人',
          tone: 'hypocrisy',
        };
      }
      if (cid === 'liushu') {
        if (f.flag_raised) {
          return {
            name,
            surfaceLine: '合族老少静一静，六十三年前弃巷除名的孽债由我老头子认。',
            thought: '前坪标旗都竖起来了，我八十多岁熬不过明年元宵了，白天大老爷连赐我三个圣杯应允补走西巷——当年掘口泄洪弃西巷、摆断路镇煞局的亏心事，今日当众掀开！',
            focusHint: '全场瞩目 · 敲响祠堂铜钟或潮鼓即可定局',
            tone: 'sincere',
          };
        }
        if (ch3All) {
          return {
            name,
            surfaceLine: '茶凉了，也该把压了六十三年的实话端上台面了。',
            thought: '除名撕页、后殿残轿、库房换绳全查清了……外头有人惦记回家摸牌、有人怕西巷煞气，只有阿灶在冷雨里孤零零等了六十三年，阿勇只要抖起前坪标旗，我就拿三圣杯站出来说破！',
            focusHint: '人证物证俱全 · 先抖响前坪标旗聚拢众人视线',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '食茶，慢慢查，大老爷连赐三圣杯自有公道。',
          thought: '满祠堂嘴上都在喊老爷保号、合境平安，其实全怕西巷冤魂过河冲了自家运道……六十三年前我明明听出桥对岸那声锣是在拼命呼救，却怯懦守灯一辈子没敢掀桌，今晚死也得替西巷复籍啊。',
          focusHint: '心怀甲子旧愧 · 集齐前厅名册、后殿残件竹忆与水生口风后再抖旗鸣钟',
          tone: 'conflicted',
        };
      }
      if (cid === 'xiaoying') {
        if (f.remains_seen) {
          return {
            name,
            surfaceLine: '除名残页与纸轿墨迹俱在，请各位叔伯过目公断！',
            thought: f.lie_heard
              ? '后殿残轿夹缝里的西巷十几户除名残页、陈阿灶户墨字和水生的漏嘴全都严丝合缝！什么老爷显灵镇煞，分明是瞒了一甲子的弃巷旧案，该请阿勇哥抖旗聚众了！'
              : '后殿残轿夹缝里滑出的宗谱残页写着西巷十几户与陈阿灶户，跟旧档撕口严丝合缝对上了！再去工夫茶桌边把换绳底细诈出来！',
            focusHint: f.lie_heard ? '残籍物证与口供俱全 · 赴前坪抖响标旗' : '除名残页与残件已互证 · 尚需诈出水生换绳实情并验竹忆',
            tone: 'sincere',
          };
        }
        if (f.torn_seen) {
          return {
            name,
            surfaceLine: '这一页宗谱撕口齐整，绝不是虫蛀老损！',
            thought: '六十三年前西巷那一整页户籍被人齐根撕走了……满堂长辈一提西巷就变了脸色，后殿杂物间封存的旧物里定藏着当年被撕走的那页残籍！',
            focusHint: '已查见旧档撕页 · 顺纸痕灵丝赴后殿掀看纸轿残件',
            tone: 'sincere',
          };
        }
        if (f.roster_tonight) {
          return {
            name,
            surfaceLine: '今晚领绳经手人已经核出来了，我再核对旧册。',
            thought: '今晚排班册写明库房新绳由水生经手！怀里这摞历年宗谱旧档厚得很，趁大伙还在泡茶客套，赶紧再翻翻六十三年前那一册！',
            focusHint: '已查明换绳经手人 · 再翻一次巡境名册查验旧年记录',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '叔伯莫急，按规矩核对排班公册便是。',
          thought: '管事叔嘴上念着镇煞老规矩，手却把历年旧档和排班册捂在柜里不让人碰……只要他离案片刻，我就上去把两册一并抱出来细查！',
          focusHint: '守在册案旁候机 · 先借茶桌或香案支开管事叔',
          tone: 'sincere',
        };
      }
      if (cid === 'ayong') {
        if (f.flag_raised) {
          return {
            name,
            surfaceLine: '祠堂阶前肃静，听钟声请六叔公发话！',
            thought: '头旗猎猎立稳，刚才各怀鬼胎嘀咕散伙的人全安静下来盯着阶前了——只等一记铜钟或潮鼓压场，请六叔公把六十三年前的西巷实情说透！',
            focusHint: '视线已聚拢 · 速敲祠堂铜钟或潮鼓定场收束',
            tone: 'sincere',
          };
        }
        if (ch3All) {
          return {
            name,
            surfaceLine: '前坪弟兄听令，准备竖头旗议正事！',
            thought: '名册撕页、西巷除名残籍、库房亮灯实情和水生漏嘴全齐了！管他谁想和稀泥回家打牌，头旗一抖压住全场，再敲钟定局问个明白！',
            focusHint: '六项铁证俱全 · 抖响标旗聚拢视线后敲钟定场',
            tone: 'sincere',
          };
        }
        const missingParts: string[] = [];
        if (!f.roster_tonight || !f.torn_seen) missingParts.push('名册撕页');
        if (!f.remains_seen) missingParts.push('后殿残籍');
        if (!f.memory_seen) missingParts.push('竹器旧忆');
        if (!f.lie_heard) missingParts.push('水生口风');
        return {
          name,
          surfaceLine: '前坪各班原地候命，查清名册再起轿！',
          thought: f.lie_heard
            ? `水生果然说漏了库房换绳的事，可前坪那帮人正巴不得借凶兆散伙，还差${missingParts.join('与')}没查透前冒然抖旗压不住场。`
            : '前坪嘴上喊着合境平安，私底下全在忌讳西巷煞气想散伙……老街多出来的第九双草鞋定跟祠堂旧册有关，没凑齐铁证前绝不轻率起轿。',
          focusHint: `压住前坪躁动 · 尚需补齐${missingParts.join('、')}`,
          tone: 'sincere',
        };
      }
      if (cid === 'adi') {
        if (f.memory_seen) {
          return {
            name,
            surfaceLine: '水生哥，傍晚库房的灯明明亮着，你别瞒了！',
            thought: f.lie_heard
              ? '哥坠棚前明明瞧见祠堂库房亮着灯，水生哥偏偏嘴快喊库房没亮灯——满屋大人拿凶兆冲煞当幌子和稀泥，到底是谁在背后割绳害我哥？！'
              : '后殿旧竹器一颤，我心口这支替哥求的竹签烫了一下，仿佛瞧见哥傍晚走向戏台前，余光瞥见祠堂库房的灯明明亮着！哪怕全村人都嫌麻烦想散伙，我也要替哥查到底！',
            focusHint: f.lie_heard ? '库房亮灯旧忆已戳穿谎言 · 待抖旗鸣钟定局' : '已感应库房亮灯旧忆 · 可回前厅工夫茶桌诈问水生',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '各位叔伯，求大家查清断绳，我还要替哥走完香火路……',
          thought: f.archive_taken
            ? '满堂大人嘴上喊着老爷保号，背地里全怕去西巷沾煞气……小英姐把名册抱出来了，水生哥手抖得厉害，后殿杂物间那边似乎也有旧物在轻响。'
            : '满祠堂都在演戏喊合境平安，没人心疼昏在宫里后厢吊魂的哥，也没人念那顶破纸轿拦桥救命的情……管事叔把册柜捂得那么死，剩我一个人也要查清是谁割的绳！',
          focusHint: f.archive_taken ? '留意后殿旧竹器与茶桌边水生神色' : '留意册柜与茶桌边的神色破绽',
          tone: 'sincere',
        };
      }
      if (cid === 'member_a') {
        return {
          name,
          surfaceLine: f.flag_raised
            ? '头旗立稳了，大伙静一静听六叔公训话！'
            : '老爷保号、合境平安！咱们全听宗祠长辈发落！',
          thought: f.flag_raised
            ? '头旗抖响了！平日看管事叔拿镇煞老规矩吓唬后生，今儿个看六叔公捧着三圣杯敲钟怎么掀底，这出热闹可比摸麻将过瘾多了！'
            : ch3All
              ? '哟呵，前厅小英和阿勇脸色都变了，莫非六十三年前西巷那桩忌讳真被翻出来了？牌先不急着打了，等头旗一抖凑前头看戏去！'
              : '保什么号啊，村口麻将馆三缺一都催我八遍了！管他第九道湿草鞋影是人是鬼，赶紧烧柱香糊弄完散伙回家摸两圈牌才是正经……',
          focusHint: f.flag_raised ? '视线已随标旗聚向正厅' : ch3All ? '证据已齐 · 抖响标旗即可聚拢众人' : '前坪议论纷纷 · 集齐证据后需先抖标旗聚众',
          tone: 'hypocrisy',
        };
      }
      if (cid === 'member_b') {
        return {
          name,
          surfaceLine: f.flag_raised
            ? '头旗高举迎风，祈愿合族清正平安！'
            : '诚心举旗迎老爷，祈愿开春百业兴旺！',
          thought: f.flag_raised
            ? '标旗迎风立稳了，既然六叔公自己拿三圣杯站出来担下西巷旧事，咱们顺风举旗当好人便是，只等一记铜钟压住全场！'
            : ch3All
              ? '真查出有人假造凶兆换烂绳割桥栏啊？妈呀差点连我也摔进溪里！阿勇哥朝标旗递眼色了——只要旗杆一震，我立马立旗保命要紧！'
              : '可千万别改道去西巷！老辈传石桥是断路镇煞的阴阳界，万一过河破了局沾上西巷晦气冲了今年海味档口生意谁赔？管事叔暗里捣鬼大伙早晓得，多一事不如少一事呗。',
          focusHint: f.flag_raised ? '执旗肃立 · 敲响铜钟或潮鼓即可定场' : ch3All ? '证据俱全 · 附标旗抖响即可立旗聚众' : '守在前坪标旗旁候命',
          tone: 'hypocrisy',
        };
      }
    }

    if (ch === 4) {
      if (cid === 'ayong') {
        if (this.phase !== 'playing') {
          return {
            name,
            surfaceLine: '桥头列队肃立，先请土地龛过桥香！',
            thought: '老木桥面黑沉沉的，按老例得等桥头土地龛的过桥香点旺了，再稳稳探路起轿。',
            focusHint: '先回桥头土地龛点燃第四炷过桥香',
            tone: 'sincere',
          };
        }
        if (!f.crossed) {
          if (!f.rope_seen) {
            return {
              name,
              surfaceLine: '桥面湿滑，各班压稳脚步莫争抢！',
              thought: '雨夜桥面湿滑，祠堂里既然查出有人换绳割绳，上桥前可得先摸清石桥护栏麻绳结不结实！',
              focusHint: '先赴桥栏绳试探暗藏刀口，再依序铜铃、花灯、潮鼓示警缠绳',
              tone: 'sincere',
            };
          }
          if (!f.warn_done) {
            const nextStep = !f.warn_bell ? '摇响系桥铜铃唤众人抬头' : !f.warn_lit ? '举高花灯担照亮割口' : '擂响潮鼓喝停神轿';
            return {
              name,
              surfaceLine: '前头探路盯紧桥栏，听响器号令！',
              thought: f.reinforced
                ? '备用轿绳虽已缠上桥栏，可前头弟兄还没看清割口喝停脚步，千万别乱挤上桥！'
                : '雨夜水声太吵，没听见警铃、照清桥栏再击鼓喝停，弟兄们就要直接抬轿踏上危桥了！',
              focusHint: `示警未完 · 速${nextStep}`,
              tone: 'sincere',
            };
          }
          return {
            name,
            surfaceLine: '全队桥头止步，取备用大绳加固桥栏！',
            thought: '队伍已经紧急喝停在桥头了！快把备具坪那捆备用轿绳取来，把桥栏割口缠死三层才能过桥！',
            focusHint: '队伍已停 · 速赴轿绳担抖响备用绳缠固桥栏',
            tone: 'sincere',
          };
        }
        if (f.update2 && f.memory_seen && f.newsedan_done) {
          return {
            name,
            surfaceLine: '新引路轿备妥，全队恭敬应答前辈！',
            thought: '细叔扎好了新引路轿，桥头旧忆也清清楚楚——陈阿灶前辈孤零零护了咱们一路，再拿锣铃堂堂正正应他最后一声吧！',
            focusHint: '新轿与记忆俱全 · 待纸扎人环纹静候时用开道锣或轿铃应答收束',
            tone: 'sincere',
          };
        }
        if (f.update2) {
          return {
            name,
            surfaceLine: '前辈护桥有恩，快请细叔重扎新轿！',
            thought: '全村人嘴上忌讳了他一甲子，结果今晚割绳另有真凶，陈阿灶前辈一直在拦轿救人！得请细叔替他重扎新轿，也把桥西花灯旧忆拾全！',
            focusHint: !f.newsedan_done ? '赴东岸纸料担请细叔重扎新引路轿' : '顺跨河灵丝回西岸花灯担拾回坠棚记忆',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '大老爷金身安稳登岸，各班原地休整！',
          thought: '金身安稳过河了，可河埠这尊纸扎人嘴皮微颤，总像有憋了一甲子的真心话要借开道锣和轿铃说出来……',
          focusHint: '留意纸扎人灵核泛起环纹时用开道锣或神轿铜铃轻柔应答',
          tone: 'sincere',
        };
      }
      if (cid === 'xishu') {
        if (!f.crossed) {
          return {
            name,
            surfaceLine: '老爷保号，我在东岸河埠挑担迎驾！',
            thought: '我挑着红纸竹篾先在东岸河埠候着，西岸桥头水急风紧，盼阿勇他们验稳桥栏平平安安把金身抬过来。',
            focusHint: '挑担候于东岸河埠 · 需先护送神轿安然过桥',
            tone: 'sincere',
          };
        }
        if (f.newsedan_done) {
          return {
            name,
            surfaceLine: '红纸竹骨新引路轿扎妥了，请前辈安座！',
            thought: '新引路小轿扎好了！红纸竹骨一脉相承，陈阿灶前辈等了六十三年，总算有体面归处了。',
            focusHint: !f.memory_seen
              ? '新轿已成 · 先回西岸花灯担拾回坠棚记忆再应答纸人'
              : '新轿与记忆皆备 · 待纸扎人再开口时借锣铃应答收束',
            tone: 'sincere',
          };
        }
        if (f.update2) {
          return {
            name,
            surfaceLine: '同门手艺不敢忘本，我这就开担扎新轿！',
            thought: '听清了！旧纸轿在冷雨里走了六十三年早该歇了，担子里红纸青篾俱全，只要拍响纸料担我当场替前辈重扎新轿！',
            focusHint: '借嘴真言已明 · 速附纸料担请细叔重扎新引路轿',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '手艺人看纸骨便知深浅，大家莫吵着前辈。',
          thought: '河埠这尊纸扎人脖子直往神轿那边偏，嘴角纸纹一动一动的……先拿锣铃听听前辈到底想交待什么话吧。',
          focusHint: '守在东岸纸料担旁 · 先借锣铃应答纸扎人两轮碎句听明心愿',
          tone: 'sincere',
        };
      }
      if (cid === 'dengjiang') {
        if (f.memory_seen) {
          return {
            name,
            surfaceLine: '花灯竹骨透亮，邪祟奸人藏不住影！',
            thought: '这挑老花灯受潮竹骨一颤，连我都恍惚瞧见水生傍晚站在祠堂库房门口的影子……刚才我还计较两盏灯纸钱，真臊得慌！',
            focusHint: f.update2 && !f.newsedan_done
              ? '花灯记忆已现 · 速赴东岸纸料担请细叔重扎新轿'
              : '花灯竹骨记忆已现 · 回东岸河埠以锣铃应答纸扎人',
            tone: 'sincere',
          };
        }
        if (f.crossed) {
          return {
            name,
            surfaceLine: '莲灯平安过溪，老爷保佑一路光明！',
            thought: '花灯平平安安挑过老石桥了，可方才过桥前受潮的旧灯竹骨还在轻颤，像封着阿澄坠棚前最后一眼瞧见的人影……',
            focusHint: '过桥后可顺灵丝附花灯担拾回阿澄坠棚前记忆',
            tone: 'conflicted',
          };
        }
        if (f.warn_lit) {
          return {
            name,
            surfaceLine: '快看灯下！桥栏大麻绳让人割断了！',
            thought: '花灯光柱死死钉在桥栏那道齐整刀口上了！阿勇快擂鼓喊停后头抬轿的弟兄，真塌下去全完了！',
            focusHint: '割口已照清 · 速擂响潮鼓喝停队伍再取轿绳缠固',
            tone: 'sincere',
          };
        }
        if (f.warn_bell) {
          return {
            name,
            surfaceLine: '系桥铃响了，我挑高莲灯替大伙照桥！',
            thought: '系桥铜铃响了！大伙都往桥栏那边抬头看呢，只要花灯担一提劲，我立马把灯火高高挑起照亮断口！',
            focusHint: '众人已抬头望桥 · 速附花灯担高举照出割口',
            tone: 'conflicted',
          };
        }
        return {
          name,
          surfaceLine: '老爷过桥，莲灯照路，祈愿两岸风调雨顺！',
          thought: '嘴上喊着风调雨顺，这鬼暴雨淋坏我两盏新糊莲花灯，祠堂管事肯定又抠门不给报销工料钱！没听见系桥铜铃先响引众人抬头，我可犯不着白费劲挑高灯。',
          focusHint: '等系桥铜铃先响后举花灯照清割口',
          tone: 'hypocrisy',
        };
      }
      if (cid === 'ferryman') {
        return {
          name,
          surfaceLine: f.update2
            ? '阿灶老弟护桥一甲子，老汉给你赔不是了！'
            : '青莲溪水稳当，老爷保号两岸顺遂！',
          thought: f.update2
            ? '我在青莲溪撑了一辈子装睡的渡船，总算听见有人拿锣铃堂堂正正应答河埠那缕守桥魂了……阿灶比咱们满村活人都仗义！'
            : f.crossed
              ? '神轿稳稳落上东岸河埠了，棚边那尊纸扎人正借河风翕动纸唇，像在等身旁锣铃搭话呢。'
              : '当年祠堂发话封死渡口不接西巷人，我不也为碗安稳饭揣着明白装糊涂？多一事不如少一事熬到白头，可河埠那纸扎人每逢夜雨偏头望西巷，看得我老脸发烧啊。',
          focusHint: f.crossed ? '守在东岸乌篷船边见证锣铃应答' : '泊舟东岸河埠 · 静候巡境神轿安然过桥',
          tone: f.update2 ? 'sincere' : 'conflicted',
        };
      }
      if (cid === 'miaozhu') {
        return {
          name,
          surfaceLine: '过桥香火旺，老爷保佑十里水陆平安！',
          thought: f.crossed
            ? '大老爷金身总算安稳过了青莲溪……听这纸扎人借风吞吐的气音，倒像极了六十三年前没走完的那位引路后生。'
            : '嘴上念着水陆平安，心里直打鼓……桥头土地龛过桥香刚点起，石桥栏绳千万得先验仔细了再抬轿上去。',
          focusHint: f.crossed ? '于东岸河埠倾听陈阿灶借纸人吐露真言' : '守在桥头土地龛旁护持过桥香火',
          tone: f.crossed ? 'sincere' : 'conflicted',
        };
      }
      if (cid === 'liushu') {
        return {
          name,
          surfaceLine: f.update2 ? '阿灶，是我老头子迟了六十三年啊……' : '过桥稳着些，莫惊了河神水脉。',
          thought: f.update2
            ? '原来今晚桥栏被割时我人还在祠堂，而阿灶一直借急铃和压鼓拦着大伙别踏上断桥……满村人都在防他忌他，唯独他还在护着全村活人啊！'
            : '又走到这座老石桥头了……六十三年前那场正月暴雨，我就是听信祠堂体面话在这桥西停下了脚步。',
          focusHint: f.crossed ? '独立东岸河埠追忆甲子旧债' : '随队行至桥西 · 忧心老桥旧险重演',
          tone: f.update2 ? 'sincere' : 'conflicted',
        };
      }
      if (cid === 'xiaoying') {
        return {
          name,
          surfaceLine: '桥栏绳扣逐寸核验，绝不放过一处刀痕！',
          thought: f.crossed
            ? '算算时辰，桥栏这处新刀口落下时，六叔公明明还在宗祠前厅跟大家核查旧谱——冒雨抢前头割绳凑三凶兆的另有真凶！'
            : '老街茶幌和纸轿里都是快刀齐裁的新断绳，这桥栏麻绳定要先查验加固才行！',
          focusHint: f.crossed ? '已推算出六叔公不在场证明' : '紧盯桥栏麻绳与备用轿绳担',
          tone: 'sincere',
        };
      }
      if (cid === 'adi') {
        return {
          name,
          surfaceLine: f.crossed ? '哥，咱们顺顺当当抬过青莲石桥了！' : '桥口风再大我也把哥的前杠顶稳！',
          thought: f.crossed
            ? '神轿稳稳踏上东岸石阶了！心口这支逢冲则避签微微发烫，庙祝公说走通香火路老爷就会带哥回来——哥，你感应到了吗？'
            : '桥下暴涨的山洪把去镇上的公路都淹没了……旁人怕担责不敢上前，我顶紧哥的前杠位走到桥口，盼铜铃和花灯快些探明路况，替哥把金身稳稳抬过溪去！',
          focusHint: f.crossed ? '安然随轿登岸 · 留意河埠纸扎人动静' : '紧扶轿杠逼近桥口 · 速完成示警三连与缠绳',
          tone: 'sincere',
        };
      }
      if (cid === 'shuisheng') {
        return {
          name,
          surfaceLine: '老爷保号，平平安安过桥，合境顺遂……',
          thought: f.crossed
            ? '幸亏阿勇哥拿备用轿绳缠牢了桥栏……逼我换旧绳的管事叔，嘴上仁义道德，背地里到底拿铁剪割了多少处要命地方？'
            : '嘴上跟着喊老爷保号，腿肚子都在打转……我只听管事叔吩咐在库房换过旧麻绳，可真没拿刀割石桥栏杆啊，出了人命我可不背锅！',
          focusHint: f.crossed ? '随队过桥后暗自后怕' : '站在桥头神色惶恐 · 知晓麻绳并非自己所割',
          tone: f.crossed ? 'conflicted' : 'hypocrisy',
        };
      }
    }

    if (ch === 5) {
      if (cid === 'miaozhu') {
        if (this.phase !== 'playing' || this.seg5 === 1) {
          return {
            name,
            surfaceLine: '老爷保号，夜雨寒重，守稳正殿长明火！',
            thought: f.oil_ready
              ? '小英已把整壶新清油拎到供桌边了！只等供桌烛台那团冷气退开片刻，就能赶紧添油拨亮这盏燃了六十三年的长明灯！'
              : '外头村民一听管事叔假传三凶兆停轿令散得七七八八，殿里守了六十三年的长明灯只剩浅底清油，后厢阿澄还靠它吊着生魂呢，快让小英把侧间新油拎来！',
            focusHint:
              this.phase !== 'playing'
                ? '先对长明灯点起第一炷守宫香'
                : !f.lamp_seen
                  ? '先拨亮长明灯看清油面 · 再唤小英取油并借响器请红影让位'
                  : !f.oil_ready
                    ? '去侧间轻叩添油壶引小英送油'
                    : this.yield5Left > 0 && this.yield5From === 'candle'
                      ? '烛旁已腾空 · 速回长明灯拨芯续油'
                      : '新油已备 · 待烛台红影起环纹静候时用相邻响器请它让位',
            tone: 'conflicted',
          };
        }
        if (this.seg5 === 2 && !f.update2) {
          return {
            name,
            surfaceLine: '阿弟莫听外头闲碎语，安心在殿里替你哥守灯！',
            thought: '后厢里阿澄没外伤脉象稳、全靠这盏长明灯吊魂招归，外头散伙的村人竟迷信嚼舌根怪阿弟求了凶签引煞，这傻孩子千万别信流言走出宫门啊！',
            focusHint: '留住阿弟 · 敲更梆可暂缓脚步，待纸扎人静候时借相邻响器拦门',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '各位乡亲留步，老汉有桩瞒了六十三年的实话要认！',
          thought: f.verse_done
            ? '憋在心里六十三年的弃巷旧事总算当众吐出来了，这盏陪六叔公守了一甲子的续命长明灯今晚绝不会灭！'
            : f.people_ready
              ? '夜粥和红桃粿把大伙散掉的人心又聚拢回正殿前了——六十三年前掘口泄洪弃西巷、假托老爷显灵布断路镇煞局的真相，我今日全说出来！'
              : '只要宫埕里夜粥和红桃粿暖起人心把队伍聚拢，我就豁出这张老脸站到殿门前把六十三年前断路镇煞局的实情一五一十说破。',
          focusHint: !f.people_ready
            ? '借夜粥摊与红桃粿盘聚拢人心'
            : !f.verse_done
              ? '人心已齐 · 回长明灯听庙祝公讲明六十三年旧事'
              : !f.rope_done
                ? '旧事已明 · 轻晃神轿铜铃唤水生入宫认绳'
                : !this.beat5Done
                  ? '待纸扎人静候时借相邻响器许下西巷承诺'
                  : '承诺已定 · 回长明灯守至五更交界',
          tone: 'sincere',
        };
      }
      if (cid === 'adi') {
        if (this.phase !== 'playing' || this.seg5 === 1) {
          return {
            name,
            surfaceLine: '我不冷也不饿，替哥守着殿里的长明灯就行！',
            thought: '前半夜喊老爷保号的大人们一听三凶兆停办令全溜回家躲煞气了，后厢里哥还没醒，正殿长明灯火苗忽明忽暗，心口这支逢冲则避签像压了块铅……盼灯火快些添油稳住。',
            focusHint: '守在宫内替兄招魂 · 先护稳第一段长明灯',
            tone: 'sincere',
          };
        }
        if (this.seg5 === 2 && !f.update2) {
          return {
            name,
            surfaceLine: '勇哥别管我，我去门槛外透透气，不碍大家……',
            thought:
              this.adi5Pause > 0
                ? '阿勇哥敲梆喊住我点名……可半途停轿没替哥把招魂香火路走完，外头散伙的人又指点说我怀里这支签招了西巷煞气，我留在宫里怕反克着后厢昏睡的哥哥，不如走出宫门淋雨去吧？'
                : '半途停轿没替哥走完招魂香火路，外头村人又传言说我怀里这支签招了西巷冲煞……我留在这儿怕反克着后厢吊魂的哥哥，不如悄悄走出宫门吧。',
            focusHint: '正往宫门外走 · 趁纸扎人环纹静候时鸣锣或晃轿留住他，更梆可缓步',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '引魂签我贴心口捂热了，天亮一定替哥把魂接回来！',
          thought: f.rope_done
            ? '水生哥把管事叔连割三绳凑凶兆的实情全招了，心口这支引魂签暖融融的——等五更一过咱们全队过桥走通西巷，大老爷定把哥的魂平平安安带回后厢！'
            : '原来那纸扎人转头是在拦我别信外头的冲煞流言……满村大人都在怕煞避嫌，只有这位等了六十三年的陈阿灶前辈护着我们兄弟！哥还在后厢等我招魂，我哪儿也不去！',
          focusHint: '心神已定 · 稳守老爷宫内护持引魂竹签',
          tone: 'sincere',
        };
      }
      if (cid === 'shuisheng') {
        if (this.seg5 < 3) {
          return {
            name,
            surfaceLine: '雨太大了，管事叔既说连出三凶兆停办，大家早些歇吧……',
            thought: '嘴上顺着管事叔的三凶兆停轿令劝散伙，袖口里揣着换下来的半截割绳却烫得扎手……看阿弟替后厢昏迷的哥哥守灯还被流言冤得快哭了，我真是猪油蒙了心。',
            focusHint: '神色愧悔欲言又止 · 需先护稳长明灯并留住阿弟',
            tone: 'hypocrisy',
          };
        }
        if (f.rope_done) {
          return {
            name,
            surfaceLine: '旧麻绳全在这儿，要罚要打我水生认了！',
            thought: '把割换下来的旧麻绳交出来当众跪认了！管事叔魔怔了怕破断路镇煞局反噬自家香火，可别趁五更前溜进殿里对长明灯下黑手啊……',
            focusHint: !this.beat5Done ? '证词已齐 · 待纸扎人静候时以相邻响器许诺' : '跪认释怀 · 回长明灯迎候五更',
            tone: 'sincere',
          };
        }
        if (f.verse_done) {
          return {
            name,
            surfaceLine: '庙祝公莫说了，我这就进去把换绳造凶兆的实情交待清楚……',
            thought: '庙祝公把六十三年前弃巷泄洪和镇煞局的根底全挑明了……只要大老爷神轿铜铃响一声给我壮胆，我就抱出旧绳当众磕头认罪，再不替管事叔瞒了！',
            focusHint: '悔意已决 · 轻晃神轿铜铃唤水生交绳认罪',
            tone: 'conflicted',
          };
        }
        return {
          name,
          surfaceLine: '老爷保号，我在埕角避避风……',
          thought: '我也是被管事叔拿破局灭村的鬼话和铺租逼着换绳的……等夜粥红粿把人心聚拢、庙祝公把话挑明，我就进去认罪。',
          focusHint: '手抱旧绳候在埕角 · 先聚拢人心请庙祝公讲明旧事',
          tone: 'conflicted',
        };
      }
      if (cid === 'xiaoying') {
        return {
          name,
          surfaceLine: '灯油备足了，今晚谁也别想借凶兆灭灯散队！',
          thought: f.oil_ready
            ? '新清油已经拎到供桌边备好了！管事叔嘴上喊着连出三凶兆老爷不肯过溪，眼神却死死盯着正殿长明灯发抖，像是真把后厢的阿澄当成了引煞进村的祸根！'
            : '侧间油篓里还有一壶干净清油，只要油壶盖一响提醒我，我立马拎去正殿供桌给长明灯续上！',
          focusHint: f.oil_ready ? '清油已送抵供桌 · 留意宫埕众人聚散' : '守在侧间 · 碰响添油壶盖即可引她送油',
          tone: 'sincere',
        };
      }
      if (cid === 'lianshen') {
        return {
          name,
          surfaceLine: '大伙守夜辛苦，吃块热乎红桃粿讨个平安彩头！',
          thought: f.cake_done
            ? '刚出笼的红桃粿分到每个后生手里了……怪了，刚才揭开竹匾热气一腾，廊角那顶红纸小轿旁像站着个穿蓑衣的熟悉影子直直望着我的白发和髻边这枚褪色红布小花簪，看得我鼻头一酸，倒像五岁暴雨夜把我托上高处的那双手……'
            : this.seg5 < 3
              ? '前半夜在茶铺我还自私嫌停轿晦气，结果是纸扎前辈和阿澄兄弟救了我……竹匾里的红桃粿我用棉布捂得严实，下半夜给守宫孩子们暖胃！'
              : '我特地在竹匾里码满了滚热的红桃粿带回宫埕，等大伙聚过来分着垫肚子，守过五更堂堂正正过桥去西巷！',
          focusHint: this.seg5 === 3 && !f.cake_done ? '附红桃粿盘分食暖心聚众' : '守在宫埕竹匾旁温暖队伍 · 红影正隔雾凝望她鬓边白发与褪色红布小花簪',
          tone: 'sincere',
        };
      }
      if (cid === 'laobo') {
        return {
          name,
          surfaceLine: '老爷保号，慢火熬锅平安糜敬神明、暖乡亲！',
          thought: f.porridge_done
            ? '砂锅白粥配咸杂热气腾腾端上来了，几碗热糜下肚，刚才怕沾煞气想溜的后生们总算记起做人得讲良心咯。'
            : this.seg5 < 3
              ? '哼，前半夜喊老爷保号喊得震天响，一听假三凶兆停轿令跑得比兔子还快，临走还嚼舌根怪阿弟求了凶签！等下半夜米花熬稠了，还得靠我这锅滚粥揭盖把人香回来。'
              : '雨夜寒气往骨头缝里钻，我这锅潮汕夜粥在炉子上咕嘟滚着呢，一揭木盖准能把嘴硬心虚要散的人勾回来。',
          focusHint: this.seg5 === 3 && !f.porridge_done ? '附夜粥摊揭盖散香留住乡亲' : '手执木杓守着滚烫夜粥炉',
          tone: this.seg5 < 3 && !f.porridge_done ? 'conflicted' : 'sincere',
        };
      }
      if (cid === 'ayong') {
        return {
          name,
          surfaceLine: '轿班一个不准散，我阿勇守在宫埕点名！',
          thought:
            this.seg5 === 2 && !f.update2
              ? this.adi5Pause > 0
                ? '刚才听见梆响把阿弟喝住在门槛边了，这傻小子把全村冲煞闲话全往自己肩上揽，得让宫埕响器应住纸人才能彻底劝回他！'
                : '阿弟这实心眼傻小子怎么低着头往宫门外走？要是更梆响一声提醒我，我就先替他哥喝住他！'
              : f.rope_done
                ? '水生把连割三绳假造凶兆的实情全招了，魔怔迷信的管事叔果然是幕后黑手！等天边一亮咱们就起轿过桥补走西巷！'
                : '名册我贴身揣在怀里呢，管事叔那道三凶兆停办令骗得了怕事的人，今晚少一个弟兄我都不答应散队！',
          focusHint:
            this.seg5 === 2 && !f.update2
              ? this.bang5Used
                ? '更梆已喝停阿弟片刻 · 速趁纸扎人静候时借相邻响器留人'
                : '敲响更梆可让阿勇喝住阿弟四十五秒'
              : '怀揣名册镇守宫埕 · 护持队伍不散',
          tone: 'sincere',
        };
      }
      if (cid === 'liushu') {
        return {
          name,
          surfaceLine: '大老爷连赐三圣杯在先，今晚老头子陪你们守到底。',
          thought: f.verse_done
            ? '六十三年前我亲耳听见桥对岸那声锣是呼救，却怯懦替长老瞒了一甲子、守灯赎罪六十三年……我八十多岁活不到明年元宵了，破晓哪怕脱了外褂亲扛前杠，也要把大老爷抬进西巷复籍！'
            : '全村当年活下来的见证人只剩我这把老骨头了……白天大老爷连允我三个圣杯，今晚绝不能让管事那逆徒拿假凶兆断了西巷复籍的路。',
          focusHint: '独坐宫埕守灯赎罪 · 决意破晓亲扛神轿前杠入西巷复籍',
          tone: 'sincere',
        };
      }
      if (cid === 'xishu') {
        return {
          name,
          surfaceLine: '纸扎有灵，陈师兄这是跟着回宫护灯来了。',
          thought: this.beat5Done
            ? '纸扎人轻轻颔首应下约定了——陈阿灶前辈不计较满村人拿断路镇煞局封了他六十三年，答应陪咱们守到天亮一道去西巷报站呢。'
            : '宫埕这尊纸扎人眉眼低垂，分明是陈阿灶前辈跟着回宫替后厢的阿澄护灯来了，有话正等着响器轻声应答呢。',
          focusHint: '看顾宫埕纸扎器物 · 环纹静候时以相邻响器轻应',
          tone: 'sincere',
        };
      }
    }

    if (ch === 6) {
      if (cid === 'keeper') {
        if (this.phase !== 'playing') {
          return {
            name,
            surfaceLine: '半夜风急，我来正殿替合族巡看香火镇煞……',
            thought: '连割三绳造出三桩凶兆竟都没拦住六叔公，还招来红纸小轿进宫！后厢走魂的阿澄定是撞了西巷的邪、成了引灭村大煞进村的媒介——趁众人打盹剪灭这盏长明灯断魂灭煞，才能保住我阿公的镇煞局和自家香火！',
            focusHint: '管事叔已攥铁剪潜入正殿 · 先在供桌烛台或长明灯点燃守灯香',
            tone: 'hypocrisy',
          };
        }
        if (!f.d6_s1) {
          return this.d7DistractLeft > 0
            ? {
                name,
                surfaceLine: '老爷保号，西廊暗处是谁在摇马铃招魂？！',
                thought: '西廊后头谁在摇纸马铃？！莫非西巷索命的阴魂真跨过石桥跟进宫来了……我得先盯紧西廊暗角！',
                focusHint: '已被纸马惊得背身回望 · 速按 Q 切阿澄倾添油壶续满清油',
                tone: 'hypocrisy',
              }
            : {
                name,
                surfaceLine: '正殿风大油尽也是老爷示警，怨不得旁人……',
                thought: '阿澄坠棚就是西巷煞气克人的铁证！只要我打翻添油壶、拿铁剪剪断长明灯芯断魂灭煞，断路镇煞局就破不了！除非西廊有动静惊着我……',
                focusHint: '死盯东殿添油壶 · 按 Q 切陈阿灶摇响西廊纸扎马引他回头',
                tone: 'hypocrisy',
              };
        }
        if (!f.d6_s2) {
          if (this.d7PointLeft > 0) {
            return {
              name,
              surfaceLine: '莫过来！我也是为了保溪尾主村百户香火不断！',
              thought: '妈呀！殿柱边的红衣纸人竟咯吱转头指着我的割绳铁剪，西巷纸扎匠真来索命了，手腕麻得动弹不得了！',
              focusHint: '手腕吓僵露出破绽 · 速按 Q 切阿澄敲开道锣或掀夜粥震落铁剪',
              tone: 'hypocrisy',
            };
          }
          return {
            name,
            surfaceLine: '老爷跟前我替主村剪除引煞媒介，谁敢拦我！',
            thought: this.ch7PaperSwapped
              ? '殿柱边怎么突然立起一尊红衣纸扎人？！要是它转过头指着我手里的割绳铁剪，我手都要吓僵了！'
              : '清油续满了又如何？我横握割绳铁剪守死殿心过道，一剪子下去照样铰断灯芯灭煞！西廊纸人缩在深处够不着我！',
            focusHint: this.ch7PaperSwapped
              ? '纸人已逼近殿柱 · 附纸扎人转首直指再切阿澄鸣锣震剪'
              : '铁剪封死中轴 · 需陈阿灶按 R 施展纸扎移形将纸人换至殿柱',
            tone: 'hypocrisy',
          };
        }
        return this.d7WestCallLeft > 0
          ? {
              name,
              surfaceLine: '各位乡亲误会啊，我是进来拨灯护火的！',
              thought: '糟了！西廊鼓梆把后门退路堵死了，外头脚步声正往这儿冲，东殿神轿和铜锣千万别再响——',
              focusHint: '西廊退路已封 · 速按 Q 切阿澄晃神轿或敲开道锣合鸣擒凶',
              tone: 'hypocrisy',
            }
          : {
              name,
              surfaceLine: '老爷莫怪，我这就悄悄退下不惊扰圣驾……',
              thought: '割绳铁剪震落在地了！趁东殿神轿还没起威、外头人还没围拢，赶紧往西廊后门溜走……',
              focusHint: '企图从西廊潜逃 · 按 Q 切陈阿灶敲更梆或潮鼓封门，再切阿澄合鸣',
              tone: 'hypocrisy',
            };
      }
      if (cid === 'miaozhu') {
        return {
          name,
          surfaceLine: '大老爷与纸灶老弟显灵，护住这盏六十三年续命火！',
          thought: f.d6_s1
            ? '正殿长明灯火光猛地窜旺了一截！殿里怎么又有铁剪落地的脆响？老爷与纸灶老弟定要护住后厢的阿澄啊！'
            : '后厢里阿澄的生魂全靠正殿这盏燃了六十三年的长明灯牵着……殿里怎么有铁剪开合的冷风声？千万护住灯芯啊！',
          focusHint: '在偏殿照看阿澄肉身 · 正殿长明灯绝不可熄',
          tone: 'sincere',
        };
      }
      if (cid === 'adi') {
        return {
          name,
          surfaceLine: '哥你撑住，引魂签烫起来了，正殿定有神明护灯！',
          thought: f.d6_s2
            ? '引魂签烫得发亮！正殿割绳铁剪落地了，哥的青光和陈阿灶前辈的红纸火马上就能把剪灯恶贼困在殿心！'
            : '怀里的引魂签烫得厉害，正殿供桌那边好像有人举着铁剪扑向长明灯……哥的青光和陈阿灶前辈的红纸火一定正在并肩护灯！',
          focusHint: '守在偏殿榻前护持引魂签 · 双魂联手可破铁剪断魂之危',
          tone: 'sincere',
        };
      }
      if (cid === 'xiaoying') {
        return {
          name,
          surfaceLine: '廊外盯紧动静，正殿若有异响立刻合围！',
          thought: f.d6_s2
            ? this.d7WestCallLeft > 0
              ? '西廊鼓梆响起来封住后门了！东殿只要再合响一记轿铃或铜锣，我们立刻破门把剪灯真凶抓个人赃并获！'
              : '正殿石阶上怎么传来铁剪落地的脆响？！只要里头鼓梆和轿锣再合响一声，我立马带人冲进去抓贼！'
            : '刚眯了一会儿总觉得管事叔不见了踪影……那老迷信魔怔了怕破镇煞局，正殿要是有动静我们马上冲过去！',
          focusHint: f.d6_s2 ? '已在廊外警觉 · 东西鼓梆轿锣合鸣即可引众人合围' : '歇在偏殿廊外 · 待双魂卸下铁剪后合鸣唤人',
          tone: 'sincere',
        };
      }
      if (cid === 'ayong') {
        return {
          name,
          surfaceLine: '后厢与西侧门都盯死，别放半个人影溜走！',
          thought: f.d6_s2
            ? this.d7WestCallLeft > 0
              ? '西廊更梆警讯响了！弟兄们堵死西侧门，只等东殿神轿或开道锣一合音就冲进去拿贼！'
              : '正殿里一声巨响，还夹着铁剪砸地的脆音！弟兄们抄起轿杠准备，听见东西两廊响器齐鸣就把前后门堵死！'
            : '管事叔方才神色癫狂念叨着断魂镇煞往正殿溜了，我得竖起耳朵听着西廊更梆和东殿神轿的动静。',
          focusHint: f.d6_s2 ? '蓄势待发 · 西廊封路后东殿合鸣即刻瓮中捉鳖' : '在宫外暗自戒备正殿异动',
          tone: 'sincere',
        };
      }
      if (cid === 'liushu') {
        return {
          name,
          surfaceLine: '守紧宫廊，今夜绝不容逆徒剪灭六十三年长明火！',
          thought: f.d6_s2
            ? '正殿真有人敢拿铁剪动我守了六十三年的续命长明灯！阿灶的纸扎声在西廊响起来了，绝不能让管事那魔怔逆徒从后门溜走！'
            : '五更将近，愿正殿那盏守了一甲子的长明灯平平安安熬到破晓，莫再让人断了阿澄的归魂路。',
          focusHint: '守在廊外候命 · 闻声即随阿勇小英合围正殿',
          tone: 'sincere',
        };
      }
    }

    if (ch === 7) {
      if (cid === 'liushu') {
        if (this.phase !== 'playing') {
          return {
            name,
            surfaceLine: '溪口水势不对！我去桥对岸看看西巷乡亲撤出来没有！',
            thought: '祠堂长老刚在溪口掘堤泄洪保主村宗祠，可西巷十几户地势最洼，怎么连一声敲锣示警都没有？！暴雨黑得伸手不见五指，我得冒雨冲过石桥去报信！',
            focusHint: '六十三年前残影凝滞 · 先在桥头龛炉或旧纸轿点燃溯影香',
            tone: 'sincere',
          };
        }
        if (f.fb_bell) {
          return {
            name,
            surfaceLine: '天爷啊！桥塌了……对岸西巷还有十几户人家没听到信啊！',
            thought: '半空铜铃无风狂震硬把我拽回桥西石阶，后头村民全跪下磕头喊大老爷显灵保佑主村……可我明明看见桥下洪流里浮着纸灶叔的红纸轿！对岸那面开道锣快响啊，救救西巷的人！',
            focusHint: '年轻六叔公已获救 · 速令青朱双魂渡溪齐聚东岸合击重锣',
            tone: 'sincere',
          };
        }
        if (f.fb_banner) {
          return {
            name,
            surfaceLine: '风里红纸幡指向桥头铜铃……桥板底下已经塌空了！',
            thought: '引路纸幡迎着狂风指向系桥铜铃，桥心木板正在泄洪巨浪里往下塌！我脚底打滑抓不住栏杆——谁来拉响铜铃拽我一把！',
            focusHint: '风路已辟 · 速按 Q 切阿澄生魂猛拽系桥铜铃救回年轻六叔公',
            tone: 'sincere',
          };
        }
        if (f.fb_lamp) {
          return {
            name,
            surfaceLine: '老天爷！桥洞堵死了，桥心麻绳断口在洪峰里悬空了！',
            thought: '浸水花灯竟自己高高挑起，照见泄洪狂浪已经淘空了桥心断板！可横江暴风吹得人睁不开眼，根本摸不到桥栏铜铃……',
            focusHint: '断板已照清 · 按 Q 切陈阿灶展开引路纸幡破开横江狂风',
            tone: 'sincere',
          };
        }
        if (f.fb_sedan) {
          return {
            name,
            surfaceLine: '谁在桥头摇纸轿铃拦我？！前头桥面怎在发颤……',
            thought: '桥头这顶没人扶的红纸引路小轿竟自己急响拦步！前头雨幕漆黑如墨，泄洪水声震耳欲聋，要是廊下那挑沉甸甸的浸水花灯能亮起来照清桥面就好了……',
            focusHint: '已闻铃止步 · 按 Q 切阿澄生魂借重举起浸水花灯担照亮断板',
            tone: 'conflicted',
          };
        }
        return {
          name,
          surfaceLine: '西巷地势最低，我得赶紧冲过石桥去敲门叫人！',
          thought: '长老们掘口泄洪救了主村，可西巷十几户人家全蒙在鼓里睡死在低洼处！我低头顶雨冲过石桥去喊人，绝不能见死不救！',
          focusHint: '正冒雨冲向塌陷断板 · 按 Q 切陈阿灶摇响引路纸轿唤他止步',
          tone: 'sincere',
        };
      }
      if (cid === 'miaozhu') {
        return {
          name,
          surfaceLine: '大老爷显灵保号！泄洪浪头太猛，主村保住已是万幸啊……',
          thought: f.fb_bell
            ? '桥头花灯无手自举、铜铃自鸣救回后生，满岸乡亲都在跪拜大老爷显灵保佑主村……可长老们心里有鬼，怕对岸西巷十几户冤魂过河索命，已经在议着撕名册摆断路镇煞局了！'
            : f.fb_lamp
              ? '天爷，没人扶的浸水花灯竟自己挑起来照出了断桥！长老们掘口泄洪冲毁了桥基，千万别把桥上那后生也搭进去！'
              : '掌权长老们刚掘开溪口把山洪全泄往低洼西巷，桥洞早被断木堵死了……陈阿灶冲进洪峰后再没露头，谁也拦不住这场塌天大祸啊！',
          focusHint: f.fb_bell ? '目睹主村跪拜「大老爷显灵」 · 只待双魂东岸合击重锣救幼女' : '缩在西岸雨幕里目睹泄洪惨剧',
          tone: 'conflicted',
        };
      }
      if (cid === 'ferryman') {
        return {
          name,
          surfaceLine: f.fb_gong
            ? '东岸重锣劈开雨幕了！巷口老屋有孩子哭着往高处跑出来了！'
            : '洪峰把渡船缆桩都快拔起来了，谁敢下水都是死路一条……',
          thought: f.fb_gong
            ? '天爷！东岸那面几十斤重的大铜锣竟在没人处轰然炸响，惊醒了巷口陈阿灶家五岁的小女娃哭着爬上高坡！洪水里浮着陈阿灶抱纸轿的遗体，他到死都在救西巷啊！'
            : f.fb_bell
              ? '西岸乡亲光顾着跪拜大老爷显灵保主村，可泄洪浊浪已经漫进东岸西巷门槛了！陈阿灶家五岁的小女娃还在屋里睡着，快敲响东岸那面重锣惊醒西巷啊！'
              : '长老们掘堤把百年山洪全泄向东岸西巷，渡口封得死死的……陈阿灶方才顶着洪峰扑向桥心就没影了，对岸十几户人家今晚怕是要遭灭顶之灾啊！',
          focusHint: f.fb_bell ? '跨溪灵路已通 · 青朱双魂同聚东岸重锣先后蓄势合击' : '困守渡口目睹泄洪漫入西巷',
          tone: f.fb_gong ? 'sincere' : 'conflicted',
        };
      }
    }

    if (ch === 8) {
      if (cid === 'liushu') {
        return {
          name,
          surfaceLine: this.seg6 === 6
            ? '溪尾合族子孙听清，今日迎西巷十几户重归宗谱复籍！'
            : '老头子脱褂亲扛前杠，随大老爷堂堂正正过溪进西巷！',
          thought:
            this.seg6 < 6
              ? '六十三年前桥头那声救命铃和西巷求救锣让我苟活了一甲子，如今我八十多岁油尽灯枯、捧着三圣杯脱去外褂亲扛前杠，死前定要把大老爷神轿抬进西巷破了那断路镇煞局！'
              : f.pages_done
                ? '撕毁六十三年的西巷十几户与陈阿灶户一笔一画重归宗谱复籍了！阿澄孩子，快顺着阿弟怀里的引魂签回后厢醒来吧！'
                : '抬轿走通西巷回到宗祠阶前了……该当着合族老少，把当年被除名的西巷十几户堂堂正正补回宗谱复籍！',
          focusHint:
            this.seg6 === 6
              ? f.pages_done
                ? '西巷已复籍 · 切入灵域点选阿弟怀里的引魂签归窍'
                : '停轿宗祠阶前 · 触动任意器物请六叔公主持西巷复籍'
              : '脱褂亲扛神轿前杠 · 随队一站站化雾报到直抵西巷',
          tone: 'sincere',
        };
      }
      if (cid === 'adi') {
        return {
          name,
          surfaceLine: this.seg6 === 6 && f.pages_done
            ? '哥，香火路走完了，快跟我们回家吧！'
            : '引魂签暖融融的，哥就在前头跟着咱们！',
          thought:
            this.seg6 === 6 && f.pages_done
              ? '怀里这支引魂签烫得发亮……哥，天亮了，全村人这回都是真心实意接你和陈阿灶前辈回家，快顺着签光回来吧！'
              : this.seg6 === 5
                ? '西巷旧宅就在眼前了！阿勇哥说待会儿三器合鸣时让我敲补路头一槌，哥一定在看着我！'
                : '我把引魂签贴在心口护得紧紧的，每过一站签木就暖一分，哥一定就在咱们头顶跟着队伍走！',
          focusHint:
            this.seg6 === 6 && f.pages_done
              ? '引魂签已通灵发光 · 灵域点击引魂签即可归魂苏醒'
              : '紧护引魂签随队同行',
          tone: 'sincere',
        };
      }
      if (cid === 'miaozhu') {
        return {
          name,
          surfaceLine: '破晓清香敬天地，不讲虚套讲真心！',
          thought:
            this.phase !== 'playing'
              ? '长明灯清油添满、灯芯齐整，点起这最后一炷破晓香，咱们就起轿替旧人把西巷那站补全。'
              : this.seg6 === 2
                ? this.fog6 !== ''
                  ? '土地庙檐下铜铃结着寒雾，先把伯公小香炉的断香续燃起来，雾散了铃声自然清亮。'
                  : '伯公炉香火旺起来了，檐下水雾散尽，敲响铜铃替土地庙这一站诚心报个到吧。'
                : this.seg6 === 6
                  ? f.pages_done
                    ? '续命香只剩最后半寸余火了……宗祠已补正名，阿澄魂魄只要落进引魂签就能赶在破晓睁眼！'
                    : '七站将满，回到宗祠阶前了——等六叔公把撕掉的名字补回册上，阿澄的归魂路就彻底通了。'
                  : '长明灯油已添得满满当当，这一程不驱不赶、不演不瞒，一站站堂堂正正替旧人报到归乡。',
          focusHint:
            this.phase !== 'playing'
              ? '对宫门前长明灯点燃破晓香'
              : this.seg6 === 2 && this.fog6 !== ''
                ? '先催燃土地公小香炉化开铜铃雾锢'
                : this.seg6 === 2
                  ? '雾锢已散 · 摇响土地庙铜铃报到'
                  : '护持长明灯余温随队巡境',
          tone: 'sincere',
        };
      }
      if (cid === 'xiaoying') {
        if (this.seg6 === 5) {
          const trioCount = Object.keys(this.trio6).length;
          return {
            name,
            surfaceLine: '西巷陈家旧宅到了，按正礼叩门三器合鸣！',
            thought: !f.flag_open
              ? '西巷门楼到了！先展开头旗领队进巷，再借花灯照亮陈家旧宅门环叩门报到吧！'
              : !f.knocked
                ? !f.knock1
                  ? '头旗已领队入巷！先去旧宅门前轻叩铜门环，再移花灯照清门牌叩响第二声！'
                  : !f.door_lit
                    ? '门环响过第一声了，巷底太暗，快举高花灯担把陈家旧宅铜门环照亮！'
                    : '花灯已照亮旧宅门环，再轻叩第二声门环就能敲响三通锣鼓了！'
                : `旧宅门环已叩清，深波锣、开道锣与潮鼓已鸣 ${trioCount} 件，三器合鸣便算到家！`,
            focusHint: !f.flag_open
              ? '先附标旗展旗领队入西巷'
              : !f.knocked
                ? !f.knock1
                  ? '先轻叩西巷门环第一声'
                  : !f.door_lit
                    ? '举高花灯担照亮旧宅门环'
                    : '回西巷门环轻叩第二声'
                : '依次敲响深波锣、开道锣与潮鼓完成三器报到',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '七站巡境公册核准，西巷复籍一站不漏！',
          thought: '管事叔已伏法认错，今晚全队上下破除迷信旧忌，齐心把断绝六十三年的一站补齐，西巷十几户重归宗谱香火。',
          focusHint: '随队核站记册 · 见证七站贯通与西巷复籍',
          tone: 'sincere',
        };
      }
      if (cid === 'ayong') {
        return {
          name,
          surfaceLine: '胶己人齐心压稳轿杠，迎前辈归乡！',
          thought:
            this.seg6 === 1 && !this.reported6['宫门']
              ? '长明灯稳稳亮在背后，六叔公脱了外褂亲自顶在前杠——只要神轿铜铃一响，咱们即刻起轿出宫！'
              : this.seg6 === 4 && !f.rollcall
                ? !f.bridge_lit
                  ? '到了老石桥头，等水雾化开、花灯照亮桥面后，我就逐个点齐人数带引路轿一道过溪！'
                  : '桥面照得亮堂堂了！只要神轿铜铃一响，我就把陈阿灶前辈那顶新引路轿正式点进咱们轿班名册！'
                : this.seg6 === 4 && f.rollcall
                  ? '轿班八人加上引路纸轿一个不少！重擂一记潮鼓替桥头报完站，咱们就抬轿过桥进西巷！'
                  : this.seg6 === 6 && f.pages_done
                    ? '胶己人一个不少，西巷十几户也堂堂正正复籍归宗了！只等阿澄兄弟顺着引魂签平安醒过来！'
                    : '八名轿夫加上前头引路纸轿，整整齐齐一队真心实意的胶己人，天亮前定把每一站锣鼓报响！',
          focusHint:
            this.seg6 === 1 && !this.reported6['宫门']
              ? '轻晃神轿铜铃起轿出宫门'
              : this.seg6 === 4 && !f.rollcall
                ? this.fog6 === 'lampstand'
                  ? '先借神轿铃或潮鼓轻应化开花灯担水雾'
                  : !f.bridge_lit
                    ? '举高花灯担照亮石桥面'
                    : '轻晃神轿铜铃请阿勇点名'
                : this.seg6 === 4
                  ? '点名已毕 · 擂响潮鼓完成桥头报到过溪'
                  : '稳掌大老爷神轿领队前行',
          tone: 'sincere',
        };
      }
      if (cid === 'laobo') {
        return {
          name,
          surfaceLine: '早点补完西巷平安回来，热糜给大伙温在灶上！',
          thought: '大伙喝足了热粥浑身是劲，这回喊老爷保号可没半点掺假了，早点补完西巷平安回来吃早糜！',
          focusHint: '立于宫门外目送巡境起轿出发',
          tone: 'sincere',
        };
      }
      if (cid === 'lianshen') {
        if (this.seg6 === 3) {
          return {
            name,
            surfaceLine: '顺兴茶铺开门迎驾，石榴花净水敬引路前辈！',
            thought: !f.street_ready
              ? '听见队伍回溪尾街的脚步声了，再不计较什么早市财运了，只要外头花灯高高举起照亮湿街面，我就端着石榴花净水推门迎神！'
              : this.fog6 === 'gong'
                ? '我端着净水站到新招牌下了！开道锣面还蒙着一层湿雾，先拿潮鼓轻应一声散雾，再重重敲响开道锣迎前辈过街！'
                : '锣面水雾散干净了！快堂堂正正敲响这面开道锣，替溪尾街老少爷们报个响亮到！',
            focusHint: !f.street_ready
              ? '举高花灯担照街即可迎莲婶出门接驾'
              : this.fog6 === 'gong'
                ? '先轻敲潮鼓应答化开开道锣雾锢'
                : '敲响开道锣完成溪尾街报到',
            tone: 'sincere',
          };
        }
        return {
          name,
          surfaceLine: '老爷与引路前辈同进西巷，真正合境平安咯！',
          thought: '不知为何一踏进西巷陈家老屋门前眼泪就止不住，像回到五岁那场暴雨夜被铜锣声救回来的家……我流着泪点亮门廊头一盏红灯笼，整条西巷的灯火都跟着亮起来咯！',
          focusHint: '泪中点亮西巷门前红灯笼 · 见证整条长巷暖光重明',
          tone: 'sincere',
        };
      }
      if (cid === 'xishu') {
        return {
          name,
          surfaceLine: '新引路轿红纸鲜亮，护送陈师兄荣归西巷！',
          thought:
            this.seg6 === 5
              ? '我亲手扎的新引路小轿总算抬进西巷旧宅门前了……三通锣鼓一响，陈阿灶前辈这一甲子的执念就彻底圆满了。'
              : this.seg6 === 6
                ? '新引路小轿已稳稳安放在西巷陈家旧宅门前，水洼里映出完完整整的倒影——手艺人的活，今夜总算交妥了。'
                : '新引路小轿红纸鲜亮，稳稳当当走在大老爷神轿前头开道，再不用孤零零停在暗水洼里受人白眼了。',
          focusHint: this.seg6 === 6 ? '已将新引路轿安奉西巷旧宅 · 随队返祠见证补页' : '护送新引路小轿归返西巷旧宅',
          tone: 'sincere',
        };
      }
      if (cid === 'dengjiang') {
        return {
          name,
          surfaceLine: '莲灯高挑照彻青石桥，分文工料不计较！',
          thought:
            this.fog6 === 'lampstand'
              ? '桥头水雾湿重蒙住了灯纱，要是神轿铃或潮鼓先轻应一声散开寒雾，我就能把花灯高高挑亮桥面！'
              : !f.bridge_lit
                ? '缠在灯纱上的河雾散开了！只要花灯担一提劲，我立马把整座青石桥板照得通明透亮！'
                : '花灯暖光把青石桥板照得通透，昨晚我还小家子气算计灯纸钱，今夜替前辈一寸不落照个通明！',
          focusHint:
            this.fog6 === 'lampstand'
              ? '先借神轿铃或潮鼓轻应化开花灯担水雾'
              : !f.bridge_lit
                ? '水雾已散 · 速举高花灯担照亮石桥面'
                : '挑稳花灯担护送神轿点名过桥',
          tone: 'sincere',
        };
      }
      if (cid === 'ferryman') {
        return {
          name,
          surfaceLine: '解缆执桨随队过溪，迎西巷旧友归家！',
          thought: !f.bridge_lit
            ? '青莲溪面晨雾正浓，等桥头花灯一亮照彻青石桥板，今年我也执桨跟队伍堂堂正正走一趟西巷！'
            : '青莲溪面水雾散尽，晨星都映进河心了……撑了一辈子船，终于不用再装睡，亲眼看着神轿过桥进西巷咯！',
          focusHint: !f.bridge_lit ? '泊舟桥畔等候花灯照桥' : '立于桥畔见证神轿点名过溪',
          tone: 'sincere',
        };
      }
      if (cid === 'shuisheng') {
        return {
          name,
          surfaceLine: '我水生戴罪扶稳后杠，往后绝不再做亏心事！',
          thought: f.pages_done
            ? '六叔公当众把撕掉的旧页补上了，大伙也容我戴罪跟着扶杠……往后我一定堂堂正正做人，再不糊涂！'
            : '管事叔已经被扭送公所了，大伙还肯留我在队尾搭手扶杠……等六叔公把陈阿灶前辈的名字补回宗谱，我再磕个响头谢罪。',
          focusHint: f.pages_done ? '见证补页归宗 · 待阿澄借引魂签归窍' : '随队立于宗祠阶前候六叔公补页归宗',
          tone: 'sincere',
        };
      }
      if (cid === 'member_a') {
        return {
          name,
          surfaceLine: '开道锣备妥，响响亮亮迎陈阿灶前辈过街！',
          thought: !f.street_ready
            ? '昨晚在宗祠我还惦记溜回去摸麻将，想起陈阿灶前辈泡在冷溪里六十三年还护着咱们过断桥，真是臊得没脸见人……快等花灯举高照亮溪尾老街迎香火吧！'
            : this.fog6 === 'gong'
              ? '溪尾街家家户户都诚心开门接香火了！等潮鼓轻应化开锣上水雾、开道锣一响，咱们就直奔石桥过溪！'
              : '开道锣面水雾已散，这一锤报站锣我得使出吃奶的劲敲响，替昨晚偷奸耍滑赔个不是！',
          focusHint: !f.street_ready
            ? '先举高花灯担照亮溪尾老街'
            : this.fog6 === 'gong'
              ? '轻敲潮鼓化开开道锣水雾'
              : '敲响开道锣完成溪尾街报站',
          tone: 'sincere',
        };
      }
      if (cid === 'member_b') {
        return {
          name,
          surfaceLine: '头旗高举迎破晓，堂堂正正进西巷！',
          thought: '昨晚我还怕去西巷沾晦气冲了自家海味档口生意，其实人心黑了才真叫晦气！破晓夜风清爽，这杆头旗我举得笔直，堂堂正正把西巷那一站补上！',
          focusHint: '高举执旗护送队伍迈向石桥',
          tone: 'sincere',
        };
      }
    }

    return {
      name,
      surfaceLine: '老爷保号，祈愿雨夜巡境合境平安。',
      thought: '雨夜巡境关系全社平安，但愿这一程锣鼓顺遂、香火不断。',
      focusHint: '生者心念凝于当下 · 可借近旁器物声光牵引视线',
      tone: 'conflicted',
    };
  }

  /**
   * Activates the Spirit-Realm Heart Whisper plaque above `cid` and records unique thoughts once in `history`.
   */
  public listenToSpiritHeart(cid: string, fromClick = false): boolean {
    if (!this.spirit || !['tutorial', 'explore', 'playing'].includes(this.phase)) return false;
    const info = this.getNpcSpiritHeartThought(cid);
    if (!info || !this.npcPos[cid]) return false;

    const prevCid = this.activeHeartWhisper?.cid ?? '';
    const prevThought = this.activeHeartWhisper?.thought ?? '';
    const changed = prevCid !== cid || prevThought !== info.thought;

    this.activeHeartWhisper = {
      cid,
      name: info.name,
      surfaceLine: info.surfaceLine,
      thought: info.thought,
      focusHint: info.focusHint,
      tone: info.tone,
      t: changed ? 0.0 : this.activeHeartWhisper?.t ?? 1.0,
      holdLeft: fromClick ? 5.6 : 3.4,
    };

    if (changed || fromClick) {
      const sp = this.computeSpatialAudio(this.npcPos[cid].x);
      this.audio.playSpiritHeartWhisper(sp.pan);
    }

    const histKey = `${this.chapter}|${cid}|${info.thought}`;
    if (!this.seenHeartHistoryKeys[histKey]) {
      this.seenHeartHistoryKeys[histKey] = true;
      const contrastTag = info.tone === 'hypocrisy' ? '口是心非' : info.tone === 'sincere' ? '赤诚真心' : '暗藏隐衷';
      this.history.push(
        `${info.name} · ${contrastTag}（嘴上：「${info.surfaceLine}」；心底：${info.thought} · ${info.focusHint}）`,
      );
      if (this.history.length > 120) {
        this.history.shift();
      }
    }

    if (fromClick) {
      this.notify();
    }
    return true;
  }

  /**
   * Pillar 1B: Possessed Vessel Concrete Action Verb & Tactile Micro-State (器物具象动词＋微状态细字).
   */
  public getVesselMicroState(id: string): { verb: string; stateLine: string } {
    const node = this.nodes[id];
    if (!node) return { verb: '施展', stateLine: '' };
    const f = this.flags;
    const ch = this.chapter;
    const verb = node.action || '施展';

    if (isMobileVesselNode(id)) {
      const spec = getMobileVesselForChapter(ch);
      if (spec && spec.id === id) {
        const moveText = this.mobileVesselState.carrierMoveDir >= 0 ? '正提灯东行' : '正提灯西行';
        if (this.mobileVesselState.isBridgingZones) {
          return {
            verb,
            stateLine: `${spec.carrierName}${moveText} · 两端灵丝正同时贯通 · 可直接借灯中继过界`,
          };
        }
        const connNames = this.mobileVesselState.connectedIds
          .slice(0, 2)
          .map((cid) => this.nodes[cid]?.name)
          .filter(Boolean)
          .join('、');
        if (connNames) {
          return {
            verb,
            stateLine: `${spec.carrierName}${moveText} · 已牵通${connNames} · 回现世随行可搭桥过界`,
          };
        }
        return {
          verb,
          stateLine: `${spec.carrierName}${moveText} · 回现世随步巡行 · 待靠近器物即牵起灵丝`,
        };
      }
    }

    if (isMidAirVesselNode(id)) {
      if (id === 'midair_stick1') {
        return {
          verb,
          stateLine: this.midAirState.boosted
            ? '灵签半空借风斜掠 · 已牵通神轿与潮鼓 · 落地自归稳妥器物'
            : '竹签正腾空抛飞 · 灵域定格可借签越过供案 · 按 E 可半空拨签引向神轿',
        };
      }
      if (id === 'midair_lid2') {
        return {
          verb,
          stateLine: this.midAirState.boosted
            ? '水缸盖疾旋掠向中街 · 已牵通纸扎铺与引路小轿'
            : '水缸木盖正半空弹旋 · 灵域定格可直跳顺兴茶幌 · 按 E 可旋盖贯街',
        };
      }
      if (id === 'midair_shears6') {
        return {
          verb,
          stateLine: this.midAirState.boosted
            ? '脱手铁剪被一脚踢向西廊 · 咣当震响更梆惊退管事叔'
            : '管事叔脱手的铁剪正悬停殿心半空 · 双魂皆可借剪跨殿 · 按 E 可踢剪封死西廊',
        };
      }
      if (id === 'midair_ember7') {
        return {
          verb,
          stateLine: this.midAirState.boosted
            ? '残火迎暴风大炽 · 过溪灵丝已直抵东岸开道重锣'
            : '一星飞火正凌空越过泄洪断桥 · 青朱双魂皆可借火渡溪 · 按 E 可催旺火势',
        };
      }
    }

    if (ch === 1) {
      if (id === 'incense') {
        return {
          verb: this.phase === 'explore' ? '逆香回溯' : verb,
          stateLine:
            this.phase === 'explore'
              ? '炉心残香尚存余温 · 点燃即可退回一炷香前'
              : '三足铜炉青烟袅袅 · 香火凝住灵识',
        };
      }
      if (id === 'sticks') {
        return {
          verb,
          stateLine: f.update1
            ? '吉凶竹签已弹出落埕 · 阿弟曾离架拾看'
            : '老竹筒内签条松动 · 轻摇即弹落清脆竹签',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine: f.safe
            ? '阿弟已稳扶轿杠 · 远离灯架塌落区'
            : f.pickup
              ? '阿弟正低头拾签 · 速晃轿铃唤他过来扶杠'
              : '轿檐铜铃悬垂 · 阿弟离架时晃响可留人',
        };
      }
      if (id === 'candle') {
        return {
          verb,
          stateLine: f.moved
            ? '金纸火星已引来庙祝公挪妥鞭炮'
            : '烛焰紧贴叠金纸 · 轻拨即燎出火星引来庙祝公',
        };
      }
      if (id === 'umbrella') {
        return {
          verb,
          stateLine: f.umbrella
            ? '油纸伞已滑至大声公上方稳稳遮雨'
            : '竹骨收拢蓄着夜风 · 撑开可借风滑行替喇叭挡雨',
        };
      }
      if (id === 'loudspeaker') {
        return {
          verb,
          stateLine: f.cleared
            ? '收埕广播已响彻宫埕 · 人群退避廊下'
            : f.umbrella
              ? '油纸伞已遮住雨水 · 按下即可播放收埕清场录音'
              : '铁皮喇叭淋着夜雨受潮 · 需先借油纸伞遮雨',
        };
      }
      if (id === 'beam') {
        return {
          verb,
          stateLine: f.armed
            ? '榫头已松脱倾侧 · 只待石礅鞭炮一响放倒空埕'
            : f.safe && f.moved && (f.flag || f.cleared)
              ? '架下无人且石礅备炮 · 此刻晃松榫头恰到好处'
              : '竹架榫扣吃紧 · 未清场备炮前切勿轻晃',
        };
      }
      if (id === 'crackers') {
        return {
          verb,
          stateLine: f.moved
            ? f.armed
              ? '药捻干燥紧贴松榫 · 引燃即可轰然放倒竹架'
              : '红纸鞭炮已搁在灯架石礅 · 先晃松横木再引燃'
            : '鞭炮尚悬在湿廊挂钩 · 需借供桌烛火引庙祝公挪走',
        };
      }
    }

    if (ch === 2) {
      if (id === 'censer') {
        return {
          verb: this.phase === 'explore' ? '点第二炷香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '街西土地公石龛香火微凝 · 点燃第二炷香即可彻查老街暗算'
              : '石龛香烟稳稳护定街西 · 拦路残魂不敢越雷池半步',
        };
      }
      if (id === 'lampstand') {
        return {
          verb,
          stateLine: f.sign_seen
            ? '高灯暖光已映清顺兴茶幌悬绳上的快刀斜割口'
            : '竹担花灯悬于街西 · 高举灯火可照清茶铺檐下悬绳',
        };
      }
      if (id === 'vat') {
        return {
          verb,
          stateLine: f.vat_mirror
            ? '花水缸盖已拾 · 莲婶已退至缸边避开危檐'
            : '浸着石榴花榕叶的迎神净水缸 · 震落木盖泼出花水可引莲婶护水离檐',
        };
      }
      if (id === 'teasign') {
        return {
          verb,
          stateLine: f.west_sealed
            ? '粗布茶幌已挂稳下沿铁钩 · 悬绳卸力不再吱呀欲断'
            : f.lianshen_safe
              ? '檐下已清空 · 放落布幌挂钩可稳住危檐并验明快刀割口'
              : '莲婶正站在招牌下候神 · 需先借花水大缸将她引开',
        };
      }
      if (id === 'umbrella') {
        return {
          verb,
          stateLine: f.umbrella
            ? '桐油纸伞已迎风撑开挡住穿街斜风 · 风脉直通旧纸小轿'
            : f.lianshen_safe
              ? '竹骨收拢立在茶铺廊边 · 撑开可替危檐卸风并贯通小轿捷径'
              : '莲婶尚立在危檐下 · 先借花水大缸引开她再撑伞挡风',
        };
      }
      if (id === 'minisedan') {
        return {
          verb,
          stateLine: f.sedan_unveiled
            ? '轿帘已掀 · 快刀断麻绳与旧轿班号布赫然在目'
            : f.spirit_cornered
              ? '浅洼水纹归定 · 轿主已归位，死封纸帘松动可掀开验看'
              : '搁在浅水洼上却滴水不沾 · 轿旁泛无形踏水纹，轿主离轿致纸帘死封',
        };
      }
      if (id === 'paperfig') {
        return {
          verb,
          stateLine: this.oppPos && this.nodes[this.oppPos]
            ? `纸扎颈轴微偏 · 正暗指残魂所缠的「${this.nodes[this.oppPos].name}」`
            : '彩绘纸人静立廊柱 · 脖颈随旧魂方位微偏',
        };
      }
      if (id === 'crackers') {
        return {
          verb,
          stateLine: f.spirit_cornered
            ? '中街挂炮红纸微潮 · 残魂已归入旧纸小轿'
            : this.oppPos && this.canAcousticReach('crackers', this.oppPos)
              ? '药捻紧悬中街廊柱 · 引燃脆响可唤醒相邻器物里的迷途残魂'
              : '红纸挂炮悬于中街檐角 · 待残魂缠上相邻器物即可引燃醒魂',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine:
            this.phase === 'tutorial'
              ? '大老爷神轿驻在街口 · 轻晃轿檐铜铃可试探老街回音'
              : f.sedan_unveiled
                ? '轿班整肃待命 · 速擂街东潮鼓或敲开道锣停步点名'
                : '八抬神轿暂驻街东 · 轿檐铜铃与街心旧纸小轿遥相呼应',
        };
      }
      if (id === 'flag') {
        return {
          verb,
          stateLine: f.spirit_cornered
            ? '绣金头旗迎着夜雨猎猎生风 · 只待锣鼓重响收束全队'
            : this.oppPos && this.canAcousticReach('flag', this.oppPos)
              ? '竹竿标旗紧邻残魂所缠器物 · 抖旗惊风可引它退往旧纸小轿'
              : '巡境头旗高竖队首 · 残魂靠近街东锣鼓时抖旗可唤醒引路',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine: f.sedan_unveiled
            ? '断绳与旧号布已明 · 重擂潮鼓即可喝停全队清点轿班！'
            : f.spirit_cornered
              ? '残魂虽已归轿，仍需先掀开小轿纸帘验明断绳再擂鼓停队'
              : '牛皮潮鼓搁在街东队首 · 未稳住街西危檐前切勿连擂催队',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine: f.sedan_unveiled
            ? '断绳铁证已亮 · 敲响开道锣即可喝停全队揪出队尾黑影！'
            : f.spirit_cornered
              ? '先回旧纸小轿掀帘亮出断绳铁证，再鸣锣聚众清点人数'
              : '青铜开道锣悬于队首 · 可配合标旗潮鼓将残魂引归小轿',
        };
      }
    }

    if (ch === 3) {
      const ch3All = Boolean(
        f.remains_seen && f.account_found && f.memory_seen && f.roster_tonight && f.torn_seen && f.lie_heard,
      );
      if (id === 'hallcenser') {
        return {
          verb: this.phase === 'explore' ? '点第三炷香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '宗祠祖案香火微凝 · 点燃第三炷香即可核查宗谱旧册'
              : !f.archive_taken && !this.keeperOut
                ? '宗祠祖案香火升腾 · 催窜火星亦可引管事叔离柜添香'
                : f.ember_seen
                  ? '三炷清香笔直上窜 · 与后殿旧香炉烟脉同源贯通'
                  : '三炷清香笔直上窜 · 待拨亮后殿旧炉余烬即可烟脉相通',
        };
      }
      if (id === 'teatable') {
        return {
          verb,
          stateLine: this.keeperOut
            ? '盖碗余温尚在 · 管事叔已被支去后厨烧水'
            : !f.archive_taken
              ? '薄胎盖碗盛着半盏单丛 · 轻叩碗盖可催管事叔离柜续水'
              : f.roster_tonight && !f.lie_heard
                ? this.opp3Pos === 'teatable'
                  ? '学步红影正盘踞茶桌 · 速敲相邻铜钟或潮鼓诈出水生真言'
                  : '水生守在桌边心虚发抖 · 叩盖后移步邻器可诱学步红影落桌'
                : '凤凰单丛茶烟袅袅 · 水生换绳虚言已在桌前败露',
        };
      }
      if (id === 'roster') {
        return {
          verb,
          stateLine: f.torn_seen
            ? '换绳经手记录与六十三年前齐根撕页皆已查清 · 纸痕直通后殿残件'
            : f.roster_tonight
              ? '今晚排班换绳栏已验明 · 再翻一次可查历年旧档缺页'
              : this.keeperOut
                ? '案前无人看守 · 速翻阅今晚排班册与历年旧档'
                : '管事叔死死按着册柜 · 需先借工夫茶桌或祠堂香案支开他',
        };
      }
      if (id === 'bell') {
        return {
          verb,
          stateLine:
            ch3All && f.flag_raised
              ? '全场目光已随标旗聚拢 · 撞响铜钟即可压场定局'
              : this.opp3Pos && (this.graph.bell ?? []).includes(this.opp3Pos)
                ? `钟槌悬垂蓄势 · 撞响可惊散「${this.nodes[this.opp3Pos]?.name ?? '邻器'}」上的学步红影`
                : ch3All
                  ? '六项证据已齐 · 需先抖响前坪标旗聚众后再撞钟定局'
                  : '祠堂青铜老钟沉凝悬梁 · 可惊散邻近红影或在聚众后定场',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine:
            ch3All && f.flag_raised
              ? '满坪乡亲屏息注视阶前 · 擂响潮鼓即可一锤定音'
              : this.opp3Pos && (this.graph.drum ?? []).includes(this.opp3Pos)
                ? `牛皮鼓面紧绷 · 擂响可震走盘踞「${this.nodes[this.opp3Pos]?.name ?? '邻器'}」的红影`
                : '前坪大潮鼓蓄势待发 · 可配合标旗定场或震散邻近红影',
        };
      }
      if (id === 'flag') {
        return {
          verb,
          stateLine: f.flag_raised
            ? '潮绣头旗已迎风高竖 · 全场视线尽聚祠堂正厅'
            : ch3All
              ? '人证物证俱全 · 抖响标旗即可压下满坪嘈杂聚拢视线'
              : '绣金标旗斜倚廊前 · 集齐名册残件与口供后方可抖旗聚众',
        };
      }
      if (id === 'oldcenser') {
        return {
          verb,
          stateLine: f.ember_seen
            ? '冷灰底曾映出旧年残灯虚影 · 烟路直通前厅祠堂香案'
            : '后殿冷灰暗藏微红余烬 · 拨亮可窥旧火残影并穿堂返厅',
        };
      }
      if (id === 'chest') {
        return {
          verb,
          stateLine: f.chest_seen
            ? '箱底泛黄封存单已阅 · 载明旧纸轿拆存后殿实据'
            : '樟木旧箱锁扣松垂 · 掀盖可查验当年器物封存清单',
        };
      }
      if (id === 'sedanrem') {
        return {
          verb,
          stateLine: f.remains_seen
            ? '麻布下露半截灶字与西巷水渍 · 夹缝已翻出西巷十几户除名残页'
            : '粗麻布盖着半副旧纸轿竹骨 · 掀布可验陈年墨字与夹缝除名残页',
        };
      }
      if (id === 'bamboo') {
        return {
          verb,
          stateLine: f.memory_seen
            ? '干燥竹篾已唤回傍晚库房亮灯残忆 · 可戳穿水生谎言'
            : '堆叠旧竹篾刺手干脆 · 轻晃可触回阿澄坠棚前的库房残影',
        };
      }
      if (id === 'crackers') {
        return {
          verb,
          stateLine: f.crackers_used
            ? '红纸炮屑散落廊下 · 药捻已燃尽'
            : this.opp3Pos && (this.graph.crackers ?? []).includes(this.opp3Pos)
              ? `干燥引线微翘 · 引燃可惊退「${this.nodes[this.opp3Pos]?.name ?? '邻器'}」上的红影`
              : '廊檐挂着一串干爽鞭炮 · 红影逼近后殿时可引燃惊退',
        };
      }
      if (id === 'horse') {
        return {
          verb,
          stateLine:
            this.opp3Pos && this.nodes[this.opp3Pos]
              ? `纸扎马颈笔直偏转 · 正指向学步红影所占的「${this.nodes[this.opp3Pos].name}」`
              : '彩纸竹骨白马静立廊口 · 马首朝向可辨学步红影真身',
        };
      }
    }

    if (ch === 4) {
      if (id === 'shrine') {
        return {
          verb: this.phase === 'explore' ? '点过桥香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '石龛红烛避风微明 · 点燃第四炷过桥香方可验绳护轿'
              : '桥头伯公龛香烟笔直 · 有主香火镇守西岸桥口',
        };
      }
      if (id === 'bridgerope') {
        return {
          verb,
          stateLine: f.reinforced
            ? '三层备用轿绳已将刀割裂口死死缠固'
            : f.rope_seen
              ? '麻绳背面藏着齐整刀口 · 切勿再晃，速依序示警缠固'
              : '湿滑护栏麻绳紧绷 · 轻晃即可探清暗藏刀口',
        };
      }
      if (id === 'bridgebell') {
        return {
          verb,
          stateLine: f.crossed
            ? '桥头警示已毕 · 铜铃在夜雨河风里轻晃余音'
            : f.warn_bell
              ? '铜铃已唤起桥头众人望向护栏 · 速举高花灯照出割口'
              : '系在桥柱上的报讯铜铃 · 摇响可引桥头众人抬头望向桥栏',
        };
      }
      if (id === 'lampstand') {
        return {
          verb,
          stateLine: f.crossed
            ? f.memory_seen
              ? '受潮竹骨已唤醒坠棚前库房水生残忆 · 灵丝直通东岸'
              : '受潮竹骨残留阿澄坠棚前痛感 · 高举可拼合最后一段记忆'
            : f.warn_lit
              ? '暖黄灯光已死死钉住桥栏割口 · 速擂响潮鼓喝停神轿'
              : f.warn_bell
                ? '众人已闻铃抬头 · 此刻高举花灯即可照亮桥栏刀口'
                : '竹骨油纱花灯微晃 · 需先摇系桥铜铃引众人抬头再照桥',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine: f.crossed
            ? '急鼓已护送队伍安然过溪 · 鼓面余震沉稳'
            : f.warn_done
              ? '急鼓已喝停整支神轿队伍 · 速赴轿绳担取绳缠栏'
              : f.warn_lit
                ? '桥栏刀口已在灯光下毕现 · 重擂潮鼓即可喝停队伍'
                : '护栏未照清前切勿乱擂 · 否则声浪将提前震断伤绳',
        };
      }
      if (id === 'sedanrope') {
        return {
          verb,
          stateLine: f.reinforced
            ? '整捆备用麻绳已缠上桥栏 · 渡索灵丝贯通两岸'
            : f.warn_done
              ? '队伍已停在桥西 · 抖响备用轿绳即可缠固桥栏三层过桥'
              : '备具坪码着结实新麻绳 · 待示警停队后即可取去缠固桥栏',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine:
            this.bmActive && this.bmWindowOpen
              ? '纸扎人正吐露碎句 · 轻晃轿铃可温柔回话应答'
              : f.crossed
                ? '大老爷金身稳驻东岸河埠 · 轿铃可与身旁纸扎人轻声唱和'
                : '金身未过溪前悬铃静候 · 待桥栏缠固后稳步过桥',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine:
            this.bmActive && this.bmWindowOpen
              ? '纸扎人灵核泛起环纹 · 轻敲开道锣即可应答借嘴真言'
              : f.crossed
                ? '黄铜开道锣立于河埠棚前 · 可在纸扎人静候时轻声回话'
                : '东岸开道锣隔水相望 · 待神轿平安过桥后再行唱和',
        };
      }
      if (id === 'paperfig') {
        return {
          verb,
          stateLine:
            this.bmActive && this.bmWindowOpen
              ? '红影正借纸口吐露碎句 · 速用相邻开道锣或轿铃轻声应答'
              : f.update2 && (!f.memory_seen || !f.newsedan_done)
                ? '借嘴真言已吐露 · 待拾回灯骨记忆并扎妥新轿后再应末句'
                : '河埠引路纸人迎风微颤 · 留意灵核环纹静候时机',
        };
      }
      if (id === 'papercargo') {
        return {
          verb,
          stateLine: f.newsedan_done
            ? '崭新红纸引路小轿已供在河埠棚下 · 竹骨色纸一脉相承'
            : f.update2
              ? '细叔备齐上好青篾红纸 · 翻动纸料即可当场重扎新引路轿'
              : f.paper_sample_seen
                ? '担底压着六十三年前半张灶字旧纸样 · 待听明真言后重扎新轿'
                : '细叔的竹篾色纸担整洁干爽 · 担底似压着旧年引路轿纸样',
        };
      }
      if (id === 'riverlamp') {
        return {
          verb,
          stateLine: f.bm_lit
            ? '马灯暖光映亮纸扎人眉眼 · 纸唇开合一清二楚'
            : '河埠防风马灯悬在棚角 · 举高可照清纸扎人借嘴动静',
        };
      }
      if (id === 'boat') {
        return {
          verb,
          stateLine: f.boat_seen
            ? '乌篷渡船轻系岸桩 · 船工已道出当年洪夜渡人旧事'
            : '老渡船缆绳连通西岸备具坪 · 轻晃可听老船工讲甲子旧闻',
        };
      }
    }

    if (ch === 5) {
      const adjWait5 = this.wait5 && this.opp5Pos !== '' && (this.graph[id] ?? []).includes(this.opp5Pos);
      if (id === 'everlamp') {
        return {
          verb: this.phase === 'explore' ? '点守宫香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '守了六十三年的长明灯清油将尽 · 点起守宫香即可彻夜护灯替阿澄吊魂'
              : this.seg5 === 1
                ? !f.lamp_seen
                  ? '灯盏清油见底且烛旁寒气逼人 · 拨芯细看可查明缺油症结'
                  : f.oil_ready && this.yield5Left > 0 && this.yield5From === 'candle'
                    ? '新油已备且烛旁寒气暂退 · 速拨芯添油稳住续命灯火'
                    : !f.oil_ready
                      ? '浅底清油熬不过后半夜 · 需赴侧间轻叩添油壶请小英送油'
                      : '新油已在供桌候用 · 待烛台红影静候时借相邻响器请它让位'
                : this.seg5 === 3 && f.people_ready && !f.verse_done
                  ? '夜粥红粿已聚齐人心 · 拨亮灯芯即可听庙祝公讲明六十三年旧事'
                  : this.seg5 === 3 && f.rope_done && this.beat5Done
                    ? '人心齐聚且西巷之诺已定 · 拨芯即可稳守长明灯至五更'
                    : '六十三年不灭的续命灯苗稳稳跳动 · 吊住后厢榻上阿澄一缕生魂',
        };
      }
      if (id === 'candle') {
        return {
          verb,
          stateLine: this.clean5.candle
            ? '供桌烛台已替旧魂报过一站 · 灯旁寒气散尽暖意融融'
            : this.opp5Pos === 'candle'
              ? this.wait5
                ? '红影正在烛台泛起环纹静候 · 速去神轿或潮鼓轻鸣请它让位'
                : '红影盘踞供桌烛台逼退活人 · 等它泛起环纹时借相邻响器应答'
              : '供桌红烛映着金纸微卷 · 烛火与正殿长明灯相偎相护',
        };
      }
      if (id === 'oilpot') {
        return {
          verb,
          stateLine: f.oil_ready
            ? '整壶清亮新油已拎至正殿供桌旁待命'
            : '侧间搁着满满一壶守夜清油 · 轻叩壶盖即可提醒小英拎往供桌',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine:
            this.seg5 === 3 && f.verse_done && !f.rope_done
              ? '庙祝公已挑明旧事 · 轻晃轿铃即可唤宫门外的水生抱绳认罪'
              : adjWait5
                ? `「${this.nodes[this.opp5Pos]?.name ?? '邻器'}」红影正静候回音 · 轻晃轿铃即可替它报到让位`
                : '大老爷金身端坐正殿前 · 轿檐铜铃可温和应答守夜旧魂',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine: adjWait5
            ? `「${this.nodes[this.opp5Pos]?.name ?? '邻器'}」泛起静候环纹 · 轻擂潮鼓即可应答让位`
            : '宫埕大潮鼓沉稳镇场 · 趁红影环纹静候时轻擂可温柔指路',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine: adjWait5
            ? this.seg5 === 3 && this.opp5Pos === 'paperfig' && !this.beat5Done
              ? '纸扎人静候最后一句承诺 · 轻敲开道锣即可许下破晓西巷之约'
              : `「${this.nodes[this.opp5Pos]?.name ?? '邻器'}」正静候回音 · 轻敲铜锣可替它报到让位`
            : '黄铜开道锣静立宫埕 · 环纹浮现时轻敲可替守夜旧魂应声',
        };
      }
      if (id === 'paperfig') {
        return {
          verb,
          stateLine:
            this.opp5Pos === 'paperfig' && this.wait5
              ? '红影正在纸人中泛起静候环纹 · 速借相邻鼓、锣或轿铃轻声应答'
              : this.opp5Pos && this.nodes[this.opp5Pos]
                ? `纸扎脖颈缓缓偏转 · 正与后殿纸马同指「${this.nodes[this.opp5Pos].name}」`
                : '彩绘纸人垂首静立宫埕 · 默默陪众人彻夜护灯',
        };
      }
      if (id === 'porridge') {
        return {
          verb,
          stateLine:
            this.seg5 < 3
              ? '老阿伯正在宫门口生火慢煨砂锅白糜 · 下半夜方熟透开锅'
              : f.porridge_done
                ? '潮汕砂锅夜粥热气腾腾 · 滚烫米香已将守夜乡亲聚拢回宫'
                : '砂锅白糜在炭炉上咕嘟翻滚 · 揭开木盖散香即可留住动摇众人',
        };
      }
      if (id === 'cake') {
        return {
          verb,
          stateLine:
            this.seg5 < 3
              ? '竹匾红桃粿覆着厚棉布保温 · 待后半夜风寒时分食暖心'
              : f.cake_done
                ? f.qiaopi_seen
                  ? '红桃粿已分遍守夜后生 · 灵域可见陈阿灶隔雾静望白发莲婶'
                  : '温热红桃粿已分到众人手中 · 再触可听莲婶念起旧侨批家训'
                : '竹匾码满温热潮汕红桃粿 · 分盛众人可暖胃定心聚拢队伍',
        };
      }
      if (id === 'gengbang') {
        return {
          verb,
          stateLine:
            this.seg5 === 2 && !f.update2
              ? this.bang5Used
                ? '更梆已助阿勇喝停阿弟片刻 · 速借响器应答纸人留住他'
                : '阿弟正低头往宫门外走 · 敲响更梆可醒阿勇点名喝住他四十五秒'
              : '老竹更梆悬在廊柱 · 沉沉梆声记着老爷宫一整夜更次',
        };
      }
      if (id === 'horse') {
        return {
          verb,
          stateLine:
            this.opp5Pos && this.nodes[this.opp5Pos]
              ? `纸扎马首遥相呼应 · 正笔直指向「${this.nodes[this.opp5Pos].name}」互证魂踪`
              : '后殿廊下纸扎马垂首静立 · 与宫埕纸人隔廊相望',
        };
      }
      if (id === 'sedanrem') {
        return {
          verb,
          stateLine: '后殿廊角搁着祠堂带回的纸轿残件 · 半截灶字见证甲子守诺',
        };
      }
    }

    if (ch === 6) {
      if (id === 'everlamp') {
        return {
          verb: this.phase === 'explore' ? '点双魂香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '阿澄青灵与陈阿灶红纸火隔殿相望 · 点燃守灯香即刻迎击剪灯恶徒'
              : f.d6_s1
                ? '新油已灌足使灯焰拔高 · 管事叔正横握割绳铁剪妄图剪断灯芯灭煞'
                : '灯底清油即将熬干 · 需双魂配合趁隙倾入添油壶续命',
        };
      }
      if (id === 'candle') {
        return {
          verb: this.phase === 'explore' ? '点双魂香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '供桌烛火映出攥铁剪潜入正殿的管事叔黑影 · 按 E 点香联手护灯'
              : '供桌红烛稳映东殿灵网 · 为阿澄青灵锚定供案退路',
        };
      }
      if (id === 'oilpot') {
        return {
          verb,
          stateLine: f.d6_s1
            ? '清油已尽数倾入长明灯盏 · 六十三年续命灯火旺盛不灭'
            : this.d7DistractLeft > 0
              ? '管事叔已被西廊纸马惊得背过身去 · 速倾壶将清油注入长明灯'
              : '管事叔正死盯供桌油壶 · 需按 Q 切陈阿灶摇响纸扎马引开视线',
        };
      }
      if (id === 'paperfig' || id === 'sedanrem') {
        const swapHint = this.canTransposeCh7Paper() ? ' · 按 R 可纸扎移形换位' : '';
        return {
          verb,
          stateLine: this.ch7PaperSwapped
            ? id === 'paperfig'
              ? f.d6_s2
                ? '红纸人昂立殿柱旁死死盯住管事叔退路'
                : `已移形立于正殿柱旁 · 转首直指管事叔铁剪可吓僵其手腕${swapHint}`
              : `已换位退驻西廊尾 · 纸气仍与正殿柱旁一脉相连${swapHint}`
            : id === 'paperfig'
              ? `立在西廊深处鞭长莫及 · 需移形至殿柱方可指证管事叔${swapHint}`
              : `搁在正殿柱旁紧挨管事叔 · 可与西廊纸扎人移形换位${swapHint}`,
        };
      }
      if (id === 'horse') {
        return {
          verb,
          stateLine: !f.d6_s1
            ? '马颈铜铃蓄势 · 嘶鸣可引管事叔回头露出东殿护油破绽'
            : this.canTransposeCh7Paper()
              ? '纸马灵气贯通西廊 · 按 R 亦可驱动纸扎人与残件隔空移形'
              : '红鬃纸马昂首镇守西廊口',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine: !f.d6_s1
            ? '长明灯油尚未续满 · 需先联手护住添油壶'
            : !f.d6_s2
              ? this.d7PointLeft > 0
                ? '管事叔被红纸人指得手腕僵直 · 速震响开道锣震落割绳铁剪'
                : '管事叔横剪封死过道 · 需先请陈阿灶移形纸人直指其铁剪'
              : this.d7WestCallLeft > 0
                ? '西廊鼓梆已封死后门 · 震响开道锣即可与西廊合鸣擒凶'
                : '铁剪已落石阶 · 待西廊陈阿灶敲响鼓梆封门后再合鸣抓贼',
        };
      }
      if (id === 'porridge') {
        return {
          verb,
          stateLine:
            f.d6_s1 && !f.d6_s2
              ? this.d7PointLeft > 0
                ? '管事叔双腿筛糠手腕发僵 · 掀翻滚烫夜粥亦可惊落其铁剪'
                : '砂锅余温尚烫 · 待红纸人移形指僵管事叔后可掀盖惊落铁剪'
              : '宫门夜粥炉余热未散 · 守望正殿双魂破局',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine:
            f.d6_s2 && !f.d6_s3
              ? this.d7WestCallLeft > 0
                ? '西廊鼓梆已断绝退路 · 速晃动神轿铜铃完成东西合鸣瓮中捉鳖'
                : '管事叔正欲往西廊潜逃 · 先按 Q 切陈阿灶敲响更梆或潮鼓封门'
              : '大老爷神轿威严镇守东殿中庭 · 护持阿澄青灵灵网',
        };
      }
      if (id === 'cake') {
        return {
          verb,
          stateLine: '供案旁竹匾红粿凝着暖意 · 为阿澄连通前殿与神轿灵丝',
        };
      }
      if (id === 'gengbang' || id === 'drum') {
        return {
          verb,
          stateLine: !f.d6_s2
            ? '管事叔手中铁剪未除 · 先借纸马护油并移形纸人震落铁剪'
            : this.d7WestCallLeft > 0
              ? '西廊警讯已封死后门并惊醒廊外众人 · 速按 Q 切阿澄合鸣擒凶'
              : '管事叔失剪欲从西廊溜走 · 敲响即可封死后门唤起宫外众人',
        };
      }
    }

    if (ch === 7) {
      if (id === 'shrine') {
        return {
          verb: this.phase === 'explore' ? '逆燃溯影香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '六十三年前暴雨石龛余火将熄 · 逆燃溯影香即可开启双魂跨溪营救'
              : '桥头石龛青烟紧锁生魂 · 映照泄洪狂浪与对岸西巷危局',
        };
      }
      if (id === 'minisedan') {
        return {
          verb: this.phase === 'explore' ? '逆燃溯影香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '陈阿灶死前循环里的红纸引路小轿 · 逆燃溯影香即可联手改写洪夜'
              : f.fb_sedan
                ? '纸轿铜铃已唤停年轻六叔公脚步 · 速切阿澄生魂举高浸水花灯担'
                : '细碎轿铃悬在红纸檐角 · 陈阿灶疾摇即可穿透暴雨唤停年轻六叔公',
        };
      }
      if (id === 'lampstand') {
        return {
          verb,
          stateLine: f.fb_lamp
            ? '阿澄生魂已借重挑高花灯 · 泄洪淘空的桥心断板历历在目'
            : f.fb_sedan
              ? '年轻六叔公已闻铃止步 · 唯有阿澄生魂借供香之力方能举起浸水重灯'
              : '花灯竹担浸透江雨沉重异常 · 先让陈阿灶摇纸轿铃唤停赶路人',
        };
      }
      if (id === 'sedanrope') {
        return {
          verb,
          stateLine: f.fb_banner
            ? '红纸引路长幡已在狂风中猎猎展开 · 为生魂辟出通往系桥铜铃的风路'
            : f.fb_lamp
              ? '断板已照清但横江暴风封桥 · 切陈阿灶展开纸幡即可引风指路'
              : '扎着红纸引路幡的竹担搁在桥侧 · 待花灯照清断板后可展幡破风',
        };
      }
      if (id === 'bridgerope') {
        return {
          verb,
          stateLine: f.fb_rope_seen
            ? '掘口泄洪巨浪与斜割断绳铁证已明 · 当年绝非天灾而是弃巷旧案'
            : '浑水漫过的护栏麻绳歪斜崩裂 · 陈阿灶细探可辨当年泄洪断桥真相',
        };
      }
      if (id === 'bridgebell') {
        return {
          verb,
          stateLine: f.fb_bell
            ? '救命铜铃余音震彻西岸（村民误认大老爷显灵） · 跨溪灵丝已通东岸重锣'
            : f.fb_banner
              ? '红纸幡已破开横江狂风 · 阿澄生魂猛拽铜铃即可救回年轻六叔公'
              : '系桥铜铃悬在狂风暴雨中 · 需先举花灯照桥并展纸幡破风方可拉响',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine: f.fb_gong
            ? '青朱双魂合击重锣已劈开暴雨 · 惊醒西巷五岁幼女爬上高坡获救'
            : f.fb_gong_armed_acheng
              ? '阿澄青灵已在锣心蓄满生魂重劲 · 速按 Q 切陈阿灶合击敲响重锣！'
              : f.fb_gong_armed_azao
                ? '陈阿灶朱纸火已缠紧锣槌蓄势 · 速按 Q 切阿澄生魂合击敲响重锣！'
                : f.fb_bell
                  ? '跨溪灵路已通 · 需青朱双魂皆渡溪至此先后按 E 共振合击方能敲响'
                  : '几十斤重的东岸开道铜锣隔洪相望 · 需先救下桥西性命再双魂渡溪合击',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine: '雨夜牛皮潮鼓浸透洪水低闷无声 · 唯东岸重铜锣经双魂合击方能传进西巷',
        };
      }
      if (id === 'riverlamp') {
        return {
          verb,
          stateLine: '旧渡口防风马灯在泄洪狂浪边摇曳 · 为阿澄生魂锚定西岸灵丝',
        };
      }
      if (id === 'boat') {
        return {
          verb,
          stateLine: '东岸乌篷旧渡船死拴岸桩 · 为陈阿灶朱纸火锚定跨溪落点',
        };
      }
    }

    if (ch === 8) {
      if (this.fog6 === id) {
        return {
          verb,
          stateLine: '器物覆着湿冷雾锢 · 需先补上本站欠下的香火或轻声应答',
        };
      }
      if (id === 'everlamp') {
        return {
          verb: this.phase === 'explore' ? '点破晓香' : verb,
          stateLine:
            this.phase !== 'playing'
              ? '清油满盏且灯芯齐整 · 点燃破晓前最后一炷香即可起轿补路'
              : this.seg6 === 6
                ? '六十三年长明灯迎回队伍 · 灯旁已腾出供奉新引路轿之位'
                : '守宫一夜护住的不灭灯火 · 在背后稳稳照亮破晓巡境归途',
        };
      }
      if (id === 'palanquin') {
        return {
          verb,
          stateLine:
            this.seg6 === 1 && !this.reported6['宫门']
              ? '八旬六叔公脱去外褂亲扛前杠 · 轻晃轿铃即可起轿踏出老爷宫门'
              : this.seg6 === 4 && this.fog6 === 'lampstand'
                ? '花灯担蒙着河面寒雾 · 轻晃轿铃应答一声即可化开水雾'
                : this.seg6 === 4 && f.bridge_lit && !f.rollcall
                  ? '石桥已照得通明 · 轻晃轿铃请阿勇将引路轿正式点入名册'
                  : this.seg6 === 6 && !f.pages_done
                    ? '神轿停驻宗祠阶前 · 触动即可请六叔公主持西巷十几户复籍归宗'
                    : '大老爷神轿与新引路纸轿同拍同行 · 轿铃清越稳健',
        };
      }
      if (id === 'censer') {
        return {
          verb,
          stateLine:
            this.seg6 === 2 && this.fog6 === 'templebell'
              ? '土地庙断香待续 · 催起小香炉火星即可化开檐下铜铃寒雾'
              : '伯公小香炉青烟暖融 · 护佑巡境队伍平安过境',
        };
      }
      if (id === 'templebell') {
        return {
          verb,
          stateLine:
            this.seg6 === 2 && !this.reported6['土地庙']
              ? '檐下寒雾已随新香散净 · 摇响铜铃即可完成土地庙报到'
              : '土地庙檐角铜铃清亮 · 已替第二站稳稳报过吉音',
        };
      }
      if (id === 'lampstand') {
        return {
          verb,
          stateLine:
            this.seg6 === 3 && !f.street_ready
              ? '溪尾老街晨色微暗 · 高举花灯即可迎莲婶捧净水出门接驾'
              : this.seg6 === 4 && !f.bridge_lit
                ? '灯纱水雾已退 · 高举花灯即可将青石桥板与缠绳照得通透'
                : this.seg6 === 5 && f.knock1 && !f.door_lit
                  ? '旧宅门前幽暗 · 高举花灯移光即可照清陈家旧宅铜门环'
                  : '暖黄花灯一路领航 · 连缀成破晓前移动的温暖光带',
        };
      }
      if (id === 'drum') {
        return {
          verb,
          stateLine:
            this.seg6 === 3 && this.fog6 === 'gong'
              ? '开道锣面凝着水雾 · 轻敲潮鼓应答一声即可化开雾锢'
              : this.seg6 === 4 && this.fog6 === 'lampstand'
                ? '花灯担覆着河雾 · 轻敲潮鼓应答即可助灯纱散雾重明'
                : this.seg6 === 4 && f.bridge_lit && f.rollcall && !this.reported6['桥头']
                  ? '桥面通明且点名已毕 · 重擂潮鼓即可报站过桥直抵西巷'
                  : this.seg6 === 5 && f.flag_open && f.knocked && !this.trio6.drum
                    ? '旧宅门环已叩清 · 擂响潮鼓补上西巷三器合鸣之一音'
                    : '潮州大鼓节拍沉稳 · 随巡境步伐一路护送旧人归乡',
        };
      }
      if (id === 'gong') {
        return {
          verb,
          stateLine:
            this.seg6 === 3 && f.street_ready && !this.reported6['溪尾街']
              ? '莲婶已在顺兴招牌下迎候 · 堂堂敲响开道锣兑现响亮报站之诺'
              : this.seg6 === 5 && f.flag_open && f.knocked && !this.trio6.gong
                ? '旧宅门环已叩清 · 敲响开道锣补上迟了甲子的进巷锣音'
                : '黄铜开道锣光亮如新 · 不驱不赶只为堂堂正正报站开道',
        };
      }
      if (id === 'paperfig') {
        return {
          verb,
          stateLine: f.update1
            ? '陈阿灶已携纸轿安归西巷旧宅门前 · 纸扎人垂首安歇'
            : '引路纸人随队并行 · 脖颈温和朝向队中那顶新引路小轿',
        };
      }
      if (id === 'flag') {
        return {
          verb,
          stateLine:
            this.seg6 === 5 && !f.flag_open
              ? '西巷牌坊近在咫尺 · 展开潮绣头旗即可堂堂正正领队入巷'
              : '潮绣头旗迎着晨风舒展 · 引全队踏入阔别一甲子的西巷',
        };
      }
      if (id === 'doorring') {
        return {
          verb,
          stateLine:
            this.seg6 === 5 && !f.knock1
              ? '陈家旧宅木门紧闭 · 轻叩铜门环先向屋主报一声归来'
              : this.seg6 === 5 && !f.door_lit
                ? '巷底晨影幽深 · 需先借花灯担移光照清铜门环再叩第二声'
                : this.seg6 === 5 && !f.knocked
                  ? '暖光已映亮铜环浮锈 · 再轻叩一声即可点亮长巷红灯备齐合鸣'
                  : '旧宅门环余音清越 · 整条西巷红灯笼已随莲婶之手次第点亮',
        };
      }
      if (id === 'deepgong') {
        return {
          verb,
          stateLine:
            this.seg6 === 5 && f.flag_open && f.knocked && !this.trio6.deepgong
              ? '旧宅门环已叩响 · 敲响潮州深波锣奏起西巷三器合鸣重音'
              : '宽边深波锣悬架巷口 · 浑厚余韵回荡在西巷青石板间',
        };
      }
      if (id === 'sign') {
        return {
          verb: this.seg6 === 6 && f.pages_done ? '归魂入窍' : verb,
          stateLine:
            this.seg6 === 6 && f.pages_done
              ? '西巷已复籍且七站圆满 · 附入引魂签即可赶在破晓前归窍苏醒'
              : '阿弟贴身护在心口的逢冲则避签 · 正随每站锣鼓渐生暖意',
        };
      }
    }

    return {
      verb,
      stateLine: `${node.name}灵识澄明 · 回现世或直接按 E 即可${verb}`,
    };
  }

  /**
   * Pillar 3B: Physical Misfire Feedback — tactile rattle + nearby NPC glance when an action doesn't advance state.
   */
  private triggerMisfirePhysicalFeedback(): void {
    const id = this.current;
    if (!id || !this.nodes[id]) return;
    const pos = this.npos(id);
    if (!this.reducedMotion) {
      impulsePropKinetic(this.propKinetics, id, 0.34, this.fxTime % 2 > 1 ? 1 : -1);
    }
    const sp = this.computeSpatialAudio(pos.x);
    this.audio.playUiTick(false, { speedRatio: 0.76, emphasis: 0.55 });
    void sp;

    let nearCid = '';
    let nearDist = 260;
    for (const [cid, np] of Object.entries(this.npcPos)) {
      if (this.npcWalking[cid]) continue;
      const d = dist(np, pos);
      if (d < nearDist) {
        nearDist = d;
        nearCid = cid;
      }
    }
    if (nearCid && !this.npcReact[nearCid]) {
      const np = this.npcPos[nearCid];
      if (np) {
        requestCharFacing(
          this.getNpcAnim(nearCid, np.x, np.y),
          pos.x >= np.x ? 1 : -1,
          { urgent: false, reducedMotion: this.reducedMotion },
        );
      }
      this.pushStageBark(nearCid, '嗯？刚才是风吹响的么……', 'idle', 1.7);
    }
  }

  /**
   * Pillar 2A: Triggers the dramatic Ghost Trick "FATE UPDATED! / 命运已改写！" shatter-and-seal ceremony.
   */
  public triggerFateRewriteCeremony(title: string, sub: string, targetFrac: number): void {
    this.fateRewriteCeremony = {
      t: 0.0,
      duration: 1.18,
      title,
      sub,
      targetFrac: clamp(targetFrac, 0.0, 1.0),
    };
    if (!this.reducedMotion) {
      this.hitStopT = Math.max(this.hitStopT, 0.085);
    }
    this.audio.playFateUpdatedCeremony();
    this.triggerHaptic([18, 28, 36]);
  }

  /**
   * Pillar 2B: Returns clickable hit targets along the upper-right Burning Incense Fate Timeline
   * (`incense_start` at right tip + all achieved milestone diamonds).
   */
  public getClickableTimelineTargets(): Array<{
    id: string;
    x: number;
    y: number;
    frac: number;
    label: string;
  }> {
    if (this.phase !== 'playing') return [];
    const barX = 842;
    const barY = 47;
    const barW = 286;
    const ny = barY + 2;
    const out: Array<{ id: string; x: number; y: number; frac: number; label: string }> = [
      {
        id: 'incense_start',
        x: barX + barW,
        y: ny,
        frac: 1.0,
        label: '本段香头起点',
      },
    ];
    const tNodes = this.getFateTimelineNodes();
    for (let i = 0; i < tNodes.length; i++) {
      const tn = tNodes[i];
      if (tn.kind === 'milestone' && tn.achieved) {
        out.push({
          id: tn.id,
          x: barX + barW * tn.frac,
          y: ny,
          frac: tn.frac,
          label: tn.label,
        });
      }
    }
    return out;
  }

  /**
   * Pillar 2B: Rewinds the active chapter cleanly to a chosen achieved milestone or the start of the incense stick.
   */
  public rewindToTimelineNode(targetId: string): boolean {
    if (this.phase !== 'playing') return false;
    const targets = this.getClickableTimelineTargets();
    const matched = targets.find((t) => t.id === targetId);
    if (!matched) return false;

    this.pendingTimelineRewindId = '';
    this.pendingTimelineRewindLabel = '';
    this.pendingTimelineRewindLeft = 0.0;
    this.activeHeartWhisper = null;
    this.fateRewriteCeremony = null;
    resetDominoContraptionState(this.dominoState, false);
    this.rekindleT = this.reducedMotion ? -1.0 : 0.0;
    this.audio.playIncenseRekindle();
    this.triggerHaptic([14, 24, 18]);

    const ch = this.chapter;
    if (ch === 1) {
      if (targetId === 'incense_start') {
        this.flags = {};
        this.retry();
      } else if (targetId === 'ch1_u1') {
        this.flags = {};
        this.retry();
        this.ch1RewindT = -1.0;
        this.ch1RetryFastRewind = false;
        this.resetCh1CollapsePhysics();
        this.flags.pickup = true;
        this.flags.update1 = true;
        this.seenUpdate1 = true;
        this.pickupLeft = 16.0;
        this.current = 'sticks';
        this.prevCurrent = 'sticks';
        this.remaining = 215.0;
        this.npcPos.adi = vec2(604, 480);
        this.say('阿澄', '逆香回溯至「命运一 · 落签」——阿弟刚跑到签筒旁拾签，速附神轿晃铃留住他！');
        this.saveGame();
      } else if (targetId === 'ch1_u2') {
        this.flags = { safe: true, update1: true, update2: true, pickup: true };
        this.retry();
      } else if (targetId === 'ch1_prep') {
        this.flags = { safe: true, update1: true, update2: true, pickup: true };
        this.retry();
        this.flags.candle_lit = true;
        this.flags.moved = true;
        this.flags.fuse = true;
        this.flags.flag = true;
        this.flags.cleared = true;
        this.nodes.crackers.pos = vec2(1092, 474);
        this.crackersVis = vec2(1092, 474);
        this.crackersSnap = true;
        this.mzTripStarted = true;
        this.ch1CrackersCarryStage = 'placed';
        this.syncCh1DynamicGraph();
        this.current = 'beam';
        this.prevCurrent = 'beam';
        this.remaining = 150.0;
        this.say('阿澄', '逆香回溯至「备局 · 挪炮清场」——鞭炮已落石礅、埕心已清，只需晃松横木再引燃鞭炮！');
        this.saveGame();
      }
      this.notify();
      return true;
    }

    if (ch === 2) {
      if (targetId === 'incense_start') {
        this.flags = {};
        this.clean = {};
      } else if (targetId === 'ch2_ls') {
        this.flags = { vat_mirror: true, lianshen_safe: true, inv_vat: true };
        this.clean = {};
      } else if (targetId === 'ch2_u1') {
        this.flags = {
          vat_mirror: true,
          lianshen_safe: true,
          inv_vat: true,
          west_sealed: true,
          xiaoying_safe: true,
          sign_seen: true,
        };
        this.clean = {};
      } else if (targetId === 'ch2_u2') {
        const keepUnveiled = Boolean(this.flags.sedan_unveiled);
        this.flags = {
          vat_mirror: true,
          lianshen_safe: true,
          inv_vat: true,
          west_sealed: true,
          xiaoying_safe: true,
          sign_seen: true,
          spirit_cornered: true,
          update1: true,
          update2: true,
          ...(keepUnveiled ? { sedan_unveiled: true, rope_seen: true, ch2_prep_ready: true } : {}),
        };
      }
      this.retry2();
      this.notify();
      return true;
    }

    if (ch === 3) {
      if (targetId === 'incense_start') {
        this.flags = {};
      } else if (targetId === 'ch3_roster') {
        this.flags = { roster_tonight: true, torn_seen: true, archive_taken: true, beat1: true };
      } else if (targetId === 'ch3_rem') {
        this.flags = {
          roster_tonight: true,
          torn_seen: true,
          archive_taken: true,
          beat1: true,
          remains_seen: true,
          account_found: true,
          memory_seen: true,
        };
      } else if (targetId === 'ch3_lie') {
        this.flags = {
          roster_tonight: true,
          torn_seen: true,
          archive_taken: true,
          beat1: true,
          remains_seen: true,
          account_found: true,
          memory_seen: true,
          lie_heard: true,
        };
      }
      this.retry3();
      this.notify();
      return true;
    }

    if (ch === 4) {
      if (targetId === 'incense_start') {
        this.flags = {};
      } else if (targetId === 'ch4_u1') {
        this.flags = { crossed: true, update1: true };
      } else if (targetId === 'ch4_u2') {
        this.flags = { crossed: true, update1: true, update2: true };
      } else if (targetId === 'ch4_new') {
        this.flags = {
          crossed: true,
          update1: true,
          update2: true,
          memory_seen: true,
          newsedan_done: true,
        };
      }
      this.retry4();
      this.notify();
      return true;
    }

    if (ch === 5) {
      if (targetId === 'incense_start') {
        this.retry5();
      } else if (targetId === 'ch5_u1') {
        this.flags = { lamp_seen: true, oil_ready: true, update1: true };
        this.seenUpdate1 = true;
        this.seenUpdate2 = false;
        this.seenUpdate3 = false;
        this.beat5Done = false;
        this.seg5Begin(2, true, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
      } else if (targetId === 'ch5_u2') {
        this.flags = { lamp_seen: true, oil_ready: true, update1: true, update2: true };
        this.seenUpdate1 = true;
        this.seenUpdate2 = true;
        this.seenUpdate3 = false;
        this.beat5Done = false;
        this.seg5Begin(3, true, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
      } else if (targetId === 'ch5_u3') {
        this.flags = {
          lamp_seen: true,
          oil_ready: true,
          update1: true,
          update2: true,
          porridge_done: true,
          cake_done: true,
          azao_gaze_lianshen: true,
          people_ready: true,
          verse_done: true,
          rope_done: true,
        };
        this.seenUpdate1 = true;
        this.seenUpdate2 = true;
        this.seg5Begin(3, false, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
        this.say('阿澄', '逆香回溯至「粥粿聚心」——众人心齐且水生已交绳认罪，只需等纸扎人静候时应答定约！');
      }
      this.guideNodeId = this.recommendedNodeId();
      this.saveGame();
      this.notify();
      return true;
    }

    if (ch === 6) {
      if (targetId === 'incense_start') {
        this.flags = {};
        this.ch7PaperSwapped = false;
      } else if (targetId === 'ch6_s1') {
        this.flags = { d6_s1: true, update1: true };
        this.ch7PaperSwapped = false;
      } else if (targetId === 'ch6_s2') {
        this.flags = { d6_s1: true, d6_s2: true, update1: true, update2: true };
        this.ch7PaperSwapped = true;
      }
      this.retry6Dual();
      this.notify();
      return true;
    }

    if (ch === 7) {
      if (targetId === 'incense_start') {
        this.flags = {};
      } else if (targetId === 'ch7_sedan') {
        this.flags = { fb_sedan: true };
      } else if (targetId === 'ch7_lamp') {
        this.flags = { fb_sedan: true, fb_lamp: true };
      } else if (targetId === 'ch7_banner') {
        this.flags = { fb_sedan: true, fb_lamp: true, fb_banner: true };
      } else if (targetId === 'ch7_bell') {
        this.flags = {
          fb_sedan: true,
          fb_lamp: true,
          fb_banner: true,
          fb_bell: true,
          fb_creek_bridged: true,
          update1: true,
        };
      }
      this.retry7Fb();
      this.notify();
      return true;
    }

    if (ch === 8) {
      if (targetId === 'incense_start') {
        this.retry6();
      } else if (targetId === 'ch8_s2') {
        this.flags = { update1: true };
        this.seenUpdate1 = true;
        this.seenUpdate2 = false;
        this.seg6Begin(4, true, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
      } else if (targetId === 'ch8_s4') {
        this.flags = { update1: true, bridge_lit: true, rollcall: true, update2: true };
        this.seenUpdate1 = true;
        this.seenUpdate2 = true;
        this.seg6Begin(5, true, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
      } else if (targetId === 'ch8_s5') {
        this.flags = { update1: true, update2: true, flag_open: true, knocked: true, alley_lanterns_lit: true };
        this.ch8AlleyLanternsT = 1.0;
        this.seenUpdate1 = true;
        this.seenUpdate2 = true;
        this.seg6Begin(6, true, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
      } else if (targetId === 'ch8_s6') {
        this.flags = { update1: true, update2: true, alley_lanterns_lit: true, pages_done: true };
        this.ch8AlleyLanternsT = 1.0;
        this.seenUpdate1 = true;
        this.seenUpdate2 = true;
        this.seg6Begin(6, false, true);
        this.spirit = true;
        this.snapCameraToCurrentWithoutCurtain();
        this.say('阿澄', '逆香回溯至「西巷复籍」——六叔公已主持西巷十几户重归宗谱复籍，切入灵域点选引魂签即可归窍醒来！');
      }
      this.guideNodeId = this.recommendedNodeId();
      this.saveGame();
      this.notify();
      return true;
    }

    return false;
  }

  /**
   * Returns live spatial radar telemetry for the Ch2 Red Paper Figure rival spirit (`oppPos`),
   * powering the Spirit-Realm off-screen directional indicator and occupied-node warning seal.
   */
  public getCh2RivalRadar(): {
    nodeId: string;
    worldPos: Vec2;
    screenX: number;
    offScreen: 'left' | 'right' | null;
    distPx: number;
    adjacent: boolean;
    zoneLabel: string;
  } | null {
    if (
      this.chapter !== 2 ||
      this.oppPos === '' ||
      Boolean(this.flags.sedan_unveiled) ||
      !this.nodes[this.oppPos]
    ) {
      return null;
    }
    const wp = this.npos(this.oppPos);
    const sx = wp.x - this.camX;
    const offScreen: 'left' | 'right' | null =
      sx < 36 ? 'left' : sx > VIEW_W - 36 ? 'right' : null;
    const curPos = this.nodes[this.current] ? this.npos(this.current) : wp;
    const adjacent = (this.graph[this.current] ?? []).includes(this.oppPos);
    const zoneLabel = wp.x < 860 ? '街西茶坊' : wp.x < 1760 ? '老街中段' : '街东牌楼';
    return {
      nodeId: this.oppPos,
      worldPos: wp,
      screenX: sx,
      offScreen,
      distPx: Math.round(dist(curPos, wp)),
      adjacent,
      zoneLabel,
    };
  }

  /**
   * Queues Ghost Trick-style distance-staggered prop chain reactions after a Trick actuation:
   * explicit mechanical/puzzle causal links fire at calibrated 55–135ms beats, while nearby
   * hanging/flame/cloth vessels ripple outward monotonically with acoustic distance (48–240ms).
   */
  private queueActPropChains(actId: string, actDir: 1 | -1, fxPos: Vec2): void {
    const queued = new Set<string>([actId]);
    const stage = this.visualStage();
    const rainOutdoors =
      stage !== 3 &&
      !(this.chapter === 8 && this.seg6 === 6 && Boolean(this.flags.update1) && !this.spirit);
    let explicitCount = 0;
    let sympatheticCount = 0;
    let minDelayMs = Infinity;
    let maxDelayMs = 0;

    const enqueue = (
      propId: string,
      delaySec: number,
      impulse: number,
      dir: 1 | -1,
      isExplicitLink: boolean,
    ) => {
      if (queued.has(propId) || !this.nodes[propId]) return;
      queued.add(propId);
      const effDelay = this.reducedMotion ? 0 : delaySec;
      const ms = Math.round(effDelay * 1000);
      if (ms < minDelayMs) minDelayMs = ms;
      if (ms > maxDelayMs) maxDelayMs = ms;
      if (isExplicitLink) explicitCount++;
      else sympatheticCount++;

      if (effDelay <= 0) {
        impulsePropKinetic(this.propKinetics, propId, impulse * 0.72, dir);
        return;
      }
      this.pendingPropChains.push({
        propId,
        delay: effDelay,
        totalDelay: effDelay,
        impulse,
        dir,
        sourcePos: { x: fxPos.x, y: fxPos.y },
        isExplicitLink,
        spawnRipple:
          rainOutdoors &&
          ['umbrella', 'flag', 'palanquin', 'boat', 'vat', 'lantern', 'lampstand'].includes(propId),
      });
    };

    // 1. Explicit puzzle/mechanical causal-link domino chains per visual stage
    if (stage === 1) {
      if (actId === 'beam') {
        enqueue('lantern', 0.072, 0.85, actDir, true);
        enqueue('crackers', 0.115, 0.95, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'crackers') {
        enqueue('beam', 0.058, 0.55, actDir, true);
        enqueue('lantern', 0.092, 0.65, (actDir === 1 ? -1 : 1), true);
        enqueue('candle', 0.128, 0.42, actDir, true);
      } else if (actId === 'candle') {
        enqueue('crackers', 0.085, 0.48, actDir, true);
        enqueue('incense', 0.118, 0.36, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'sticks') {
        enqueue('palanquin', 0.105, 0.34, actDir, true);
      } else if (actId === 'gong' || actId === 'drum') {
        enqueue('lantern', 0.068, 0.50, actDir, true);
        enqueue('flag', 0.096, 0.44, actDir, true);
        enqueue('candle', 0.126, 0.36, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'loudspeaker') {
        enqueue('flag', 0.064, 0.52, 1, true);
        enqueue('teasign', 0.110, 0.46, 1, true);
      }
    } else if (stage === 2) {
      if (actId === 'flag') {
        enqueue('palanquin', 0.085, 0.42, actDir, true);
        enqueue('lampstand', 0.118, 0.34, actDir, true);
      } else if (actId === 'teasign') {
        enqueue('crackers', 0.078, 0.46, actDir, true);
        enqueue('gong', 0.120, 0.36, actDir, true);
      } else if (actId === 'crackers') {
        enqueue('lampstand', 0.074, 0.54, actDir, true);
        enqueue('flag', 0.106, 0.48, (actDir === 1 ? -1 : 1), true);
        enqueue('teasign', 0.132, 0.40, actDir, true);
      }
    } else if (stage === 3) {
      if (actId === 'teatable') {
        enqueue('roster', 0.072, 0.46, actDir, true);
        enqueue('hallcenser', 0.112, 0.34, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'bell' || actId === 'drum') {
        enqueue('flag', 0.082, 0.44, actDir, true);
        enqueue('horse', 0.118, 0.38, actDir, true);
      }
    } else if (stage === 4) {
      if (actId === 'bridgebell') {
        enqueue('bridgerope', 0.076, 0.52, actDir, true);
        enqueue('riverlamp', 0.118, 0.42, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'bridgerope') {
        enqueue('boat', 0.095, 0.48, actDir, true);
        enqueue('palanquin', 0.126, 0.36, actDir, true);
      } else if (actId === 'drum' || actId === 'gong') {
        enqueue('lampstand', 0.075, 0.42, actDir, true);
        enqueue('bridgebell', 0.112, 0.38, actDir, true);
      }
    } else if (stage === 5) {
      if (actId === 'oilpot') {
        enqueue('everlamp', 0.075, 0.58, actDir, true);
        enqueue('candle', 0.115, 0.40, (actDir === 1 ? -1 : 1), true);
      } else if (actId === 'everlamp') {
        enqueue('palanquin', 0.096, 0.38, actDir, true);
        enqueue('paperfig', 0.125, 0.36, actDir, true);
      } else if (actId === 'deepgong' || actId === 'gong') {
        enqueue('everlamp', 0.080, 0.46, actDir, true);
        enqueue('flag', 0.112, 0.42, actDir, true);
      }
    } else if (stage === 6) {
      if (actId === 'censer') {
        enqueue('templebell', 0.085, 0.44, actDir, true);
        enqueue('lampstand', 0.120, 0.36, actDir, true);
      } else if (actId === 'templebell' || actId === 'gong' || actId === 'drum') {
        enqueue('lampstand', 0.072, 0.44, actDir, true);
        enqueue('sign', 0.105, 0.40, actDir, true);
        enqueue('palanquin', 0.132, 0.35, actDir, true);
      }
    }

    // 2. Radial acoustic/shockwave sympathetic prop ripple (strictly distance-staggered)
    if (
      [
        'drum',
        'gong',
        'deepgong',
        'bell',
        'bridgebell',
        'templebell',
        'crackers',
        'loudspeaker',
        'flag',
        'beam',
      ].includes(actId)
    ) {
      const sympatheticSet = new Set([
        'lantern',
        'lampstand',
        'flag',
        'teasign',
        'sign',
        'crackers',
        'umbrella',
        'candle',
        'incense',
        'censer',
        'everlamp',
        'riverlamp',
        'bridgerope',
      ]);
      const candidates = Object.keys(this.nodes)
        .filter((otherId) => !queued.has(otherId) && sympatheticSet.has(otherId))
        .map((otherId) => {
          const op = this.npos(otherId);
          return { otherId, op, d: dist(fxPos, op) };
        })
        .filter((c) => c.d <= 420)
        .sort((a, b) => a.d - b.d);

      for (const { otherId, op, d } of candidates) {
        const atten = clamp(1 - d / 420, 0.16, 1.0);
        const pushDir: 1 | -1 = op.x >= fxPos.x ? 1 : -1;
        const propDelay = clamp(d / 1220, 0.048, 0.24);
        enqueue(otherId, propDelay, 0.44 * atten, pushDir, false);
      }
    }

    // Keep queue bounded cleanly under rapid chained tricks
    if (this.pendingPropChains.length > 24) {
      this.pendingPropChains = this.pendingPropChains.slice(-24);
    }

    this.lastPropChainStats = {
      actId,
      explicitCount,
      sympatheticCount,
      minDelayMs: Number.isFinite(minDelayMs) ? minDelayMs : 0,
      maxDelayMs,
    };
  }

  /** Advances queued prop chain reactions (strictly paused while time is frozen in Spirit Realm) */
  private updatePendingPropChains(dt: number): void {
    if (this.spirit || this.pendingPropChains.length === 0) return;
    let w = 0;
    for (let i = 0; i < this.pendingPropChains.length; i++) {
      const item = this.pendingPropChains[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        if (this.nodes[item.propId]) {
          impulsePropKinetic(this.propKinetics, item.propId, item.impulse, item.dir);
          const p = this.npos(item.propId);
          if (item.isExplicitLink && !this.reducedMotion) {
            this.spawnPossessionInkRing(p.x, p.y, 0.34, false, item.propId);
          }
          if (item.spawnRipple && !this.reducedMotion) {
            const isVat = item.propId === 'vat';
            const isWaterProp = isVat || item.propId === 'boat';
            const rippleY = isVat ? p.y - 44 : isWaterProp ? p.y - 8 : clamp(p.y + 40, 504, 566);
            const warmth = clamp(1.0 - this.sampleShadowFactor(p.x, rippleY) * 1.15, 0, 1);
            injectRainSurfaceRippleBurst(
              this.rainFx,
              p.x,
              rippleY,
              2,
              warmth,
              isWaterProp ? 'water' : 'ground',
              isVat ? { spanX: 24, spanY: 3, aspect: 0.14, maxRxBase: 11, splashScale: 0.62 } : undefined,
            );
          }
        }
      } else {
        this.pendingPropChains[w++] = item;
      }
    }
    this.pendingPropChains.length = w;
  }

  private getDominoCallbacks(): DominoStepCallbacks {
    return {
      groundYAt: (x) => this.groundBaselineY(x, this.chapter),
      resolveNodeRule: (chapter, nodeId) => this.resolveDominoRule(chapter, nodeId),
      onBeatLaunch: (carrier) => {
        if (carrier.carrier === 'splash') {
          const sp = this.computeSpatialAudio(carrier.from.x);
          this.audio.playSplashArcFoley(sp.pan);
        }
      },
      onBeatArrive: (carrier, impactPos) => {
        const sp = this.computeSpatialAudio(impactPos.x);
        this.audio.playDominoStepTick(carrier.stepIndex, carrier.totalSteps, sp.pan);

        if (carrier.targetPropId && this.nodes[carrier.targetPropId]) {
          impulsePropKinetic(this.propKinetics, carrier.targetPropId, carrier.impulse, carrier.dir);
          if (!this.reducedMotion) {
            this.spawnPossessionInkRing(
              impactPos.x,
              impactPos.y,
              0.44,
              Boolean(carrier.vermilion),
              carrier.targetPropId,
            );
          }
        }

        if (!this.reducedMotion) {
          injectWakePulse(
            this.wakeField,
            impactPos.x,
            impactPos.y,
            carrier.dir * 92,
            0.76,
            0.95,
          );
        }

        if (carrier.targetNpcId && this.npcPos[carrier.targetNpcId]) {
          const cid = carrier.targetNpcId;
          const np = this.npcPos[cid];
          this.npcReact[cid] = {
            t: 0,
            kind: 'causal',
            focusX: carrier.from.x,
            dirX: carrier.from.x >= np.x ? 1 : -1,
          };
          this.npcAlertSourceX[cid] = carrier.from.x;
          this.triggerCharDramaticPose(cid, 'startle-recoil', {
            intensity: 0.88,
            duration: 0.9,
            dir: carrier.from.x >= np.x ? 1 : -1,
          });
        }

        if (carrier.pipOnArrive) {
          this.triggerOffscreenPiP(
            impactPos.x,
            impactPos.y,
            carrier.pipOnArrive.label,
            carrier.pipOnArrive.tag,
            {
              duration: carrier.pipOnArrive.duration ?? 1.75,
              focusNodeId: carrier.pipOnArrive.focusNodeId,
            },
          );
        }

        if (carrier.terminalHitStop && !this.reducedMotion) {
          this.hitStopT = Math.max(this.hitStopT, 0.026);
        }
      },
      onDroppedPropBounce: (prop, bounceIdx) => {
        const sp = this.computeSpatialAudio(prop.x);
        this.audio.playMetalDropBounce(bounceIdx, sp.pan);
      },
    };
  }

  /** Registers or overrides a declarative `onTrigger -> onChain` physical domino contraption rule on `YexunEngine`. */
  public registerDominoRule(rule: DominoEvidenceRule): void {
    const key = `${rule.chapter ?? 0}:${rule.nodeId}`;
    this.customDominoRules.set(key, rule);
  }

  /** Clears runtime-registered custom domino rules while keeping the 8-chapter built-in rule table intact. */
  public clearCustomDominoRules(): void {
    this.customDominoRules.clear();
  }

  /** Resolves the active `DominoEvidenceRule` (`onTrigger` / `onChain`) for `(chapter, nodeId)`. */
  public resolveDominoRule(chapter: number, nodeId: string): DominoEvidenceRule | undefined {
    const rules = this.ensureBuiltinDominoRules();
    return (
      this.customDominoRules.get(`${chapter}:${nodeId}`) ??
      this.customDominoRules.get(`0:${nodeId}`) ??
      rules.get(`${chapter}:${nodeId}`) ??
      rules.get(`0:${nodeId}`)
    );
  }

  /** Lists all active `DominoEvidenceRule` definitions for a chapter (merging custom overrides). */
  public getDominoRulesForChapter(chapter = this.chapter): DominoEvidenceRule[] {
    const rules = this.ensureBuiltinDominoRules();
    const merged = new Map<string, DominoEvidenceRule>();
    for (const [k, r] of rules.entries()) {
      if ((r.chapter ?? 0) === 0 || r.chapter === chapter) {
        merged.set(r.nodeId, r);
      }
    }
    for (const [k, r] of this.customDominoRules.entries()) {
      if ((r.chapter ?? 0) === 0 || r.chapter === chapter) {
        merged.set(r.nodeId, r);
      }
      void k;
    }
    return Array.from(merged.values());
  }

  public buildDominoRuleContext(
    actNodeId: string,
    activeSpirit: 'acheng' | 'azao' = this.activeSpirit,
    beforeFlags: Record<string, unknown> = {},
    beforeOpp2 = this.oppPos,
  ): DominoRuleContext {
    return {
      engine: this,
      chapter: this.chapter,
      actNodeId,
      activeSpirit,
      beforeFlags,
      beforeOpp2,
      groundYAt: (x: number) => this.groundBaselineY(x, this.chapter),
      nodePos: (id: string, dy = -24): Vec2 | null => {
        if (this.chapter === 1 && id === 'crackers') {
          return { x: this.crackersVis.x, y: this.crackersVis.y + dy };
        }
        if (!this.nodes[id]) return null;
        const p = this.npos(id);
        return { x: p.x, y: p.y + dy };
      },
      npcPos: (cid: string, dy = -48): Vec2 | null => {
        const p = this.npcPos[cid];
        return p ? { x: p.x, y: p.y + dy } : null;
      },
    };
  }

  /**
   * Evaluates `canTrigger` + `onTrigger` on `actNodeId` and launches a physical `throw` / `bounce` / `roll` / `wave`
   * domino cascade that automatically invokes downstream `onChain` rules upon sub-frame contact.
   */
  public triggerDominoNode(
    actNodeId: string,
    opts?: {
      spiritWho?: 'acheng' | 'azao';
      beforeFlags?: Record<string, unknown>;
      beforeOpp2?: string;
    },
  ): boolean {
    const rule = this.resolveDominoRule(this.chapter, actNodeId);
    if (!rule || !rule.onTrigger) return false;
    const ctx = this.buildDominoRuleContext(
      actNodeId,
      opts?.spiritWho ?? this.activeSpirit,
      opts?.beforeFlags ?? {},
      opts?.beforeOpp2 ?? this.oppPos,
    );
    if (rule.canTrigger && !rule.canTrigger(ctx)) return false;
    const raw = rule.onTrigger(ctx);
    if (!raw) return false;
    const transfers = Array.isArray(raw) ? raw : [raw];
    if (transfers.length === 0) return false;

    launchDominoTransfers(
      this.dominoState,
      `ch${this.chapter}:${actNodeId}:${this.runActs}`,
      transfers,
      this.reducedMotion,
      ctx,
      this.getDominoCallbacks(),
      Math.max(2, transfers.length + 1),
    );
    return true;
  }

  private dispatchChapterDominoContraption(
    actNodeId: string,
    actSpiritWho: 'acheng' | 'azao',
    beforeFlags: Record<string, unknown>,
    beforeOpp2: string,
  ): void {
    this.triggerDominoNode(actNodeId, {
      spiritWho: actSpiritWho,
      beforeFlags,
      beforeOpp2,
    });
  }

  private ensureBuiltinDominoRules(): Map<string, DominoEvidenceRule> {
    if (this.builtinDominoRules) return this.builtinDominoRules;
    const map = new Map<string, DominoEvidenceRule>();
    const reg = (rule: DominoEvidenceRule) => {
      map.set(`${rule.chapter ?? 0}:${rule.nodeId}`, rule);
    };

    // =========================================================================
    // CHAPTER 1: Temple Courtyard Collapse Rescue
    // =========================================================================
    reg({
      chapter: 1,
      nodeId: 'sticks',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('sticks');
        if (!src) return null;
        const bounceX = Math.round(src.x + 42);
        const bounceY = Math.min(ctx.groundYAt(bounceX) + 6, 548);
        return {
          fromId: 'sticks',
          from: src,
          to: { x: bounceX, y: bounceY },
          motion: 'bounce',
          propKind: 'bamboo_stick',
          handoffOn: 'bounce',
          bounceTriggerCount: 1,
          vy: -55,
          duration: 0.24,
          restitution: 0.36,
          persistProp: false,
          stepLabel: '灵签弹落',
          onArriveChain: (ev, c) => {
            const rollToX = Math.round(src.x + 96);
            const rollToY = Math.min(c.groundYAt(rollToX) + 6, 548);
            return {
              fromId: 'sticks',
              from: ev.contactPos,
              to: { x: rollToX, y: rollToY },
              motion: 'roll',
              propKind: 'bamboo_stick',
              handoffOn: 'roll_contact',
              duration: 0.2,
              persistProp: true,
              stepLabel: '滚落埕边',
              onArriveChain: (rollEv, rc) => {
                const adi = rc.npcPos('adi');
                const pal = rc.nodePos('palanquin');
                const out: DominoTransferSpec[] = [];
                if (adi) {
                  out.push({
                    fromId: 'sticks',
                    toNpcId: 'adi',
                    from: rollEv.contactPos,
                    to: adi,
                    motion: 'wave',
                    carrier: 'acoustic',
                    duration: 0.16,
                    stepLabel: '惊动阿弟',
                    terminalHitStop: true,
                  });
                }
                if (pal) {
                  out.push({
                    fromId: 'sticks',
                    toNodeId: 'palanquin',
                    from: rollEv.contactPos,
                    to: pal,
                    motion: 'wave',
                    carrier: 'acoustic',
                    duration: 0.18,
                    impulse: 0.42,
                  });
                }
                return out;
              },
            };
          },
        };
      },
    });

    reg({
      chapter: 1,
      nodeId: 'palanquin',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('palanquin');
        const ayong = ctx.npcPos('ayong');
        if (!src || !ayong) return null;
        return {
          fromId: 'palanquin',
          toNpcId: 'ayong',
          from: src,
          to: ayong,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.16,
          stepLabel: '轿铃振杠',
          onArriveChain: (ev, c) => {
            const adi = c.npcPos('adi');
            if (!adi) return null;
            return {
              fromId: 'ayong',
              toNpcId: 'adi',
              from: ev.contactPos,
              to: adi,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.22,
              stepLabel: '唤弟扶轿',
              terminalHitStop: Boolean(!c.beforeFlags.safe && c.engine.flags.safe),
            };
          },
        };
      },
    });

    reg({
      chapter: 1,
      nodeId: 'candle',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('candle');
        if (!src) return null;
        const altarEdge = { x: src.x + 36, y: src.y + 8 };
        const floorY = Math.min(ctx.groundYAt(src.x + 26) + 6, 548);
        return {
          fromId: 'candle',
          from: src,
          to: altarEdge,
          motion: 'throw',
          carrier: 'ember',
          arcHeight: 34,
          duration: 0.19,
          stepLabel: '火借风势',
          dropProp: {
            kind: 'burnt_gold',
            x: src.x + 34,
            y: src.y + 4,
            vx: 22,
            vy: -38,
            vRot: 4.2,
            groundY: floorY,
          },
          onArriveChain: (ev, c) => {
            const mz = c.npcPos('miaozhu');
            if (!mz) return null;
            return {
              fromId: 'candle',
              toNpcId: 'miaozhu',
              from: ev.contactPos,
              to: mz,
              motion: 'throw',
              carrier: 'ember',
              arcHeight: 40,
              duration: 0.21,
              stepLabel: '火星燎纸',
              onArriveChain: (ev2, c2) => {
                const crk = c2.nodePos('crackers');
                if (!crk) return null;
                return {
                  fromId: 'miaozhu',
                  toNodeId: 'crackers',
                  from: ev2.contactPos,
                  to: crk,
                  motion: 'wave',
                  carrier: 'acoustic',
                  duration: 0.2,
                  impulse: 0.68,
                  stepLabel: '摘炮移位',
                  terminalHitStop: !c2.beforeFlags.candle_lit,
                };
              },
            };
          },
        };
      },
    });

    reg({
      chapter: 1,
      nodeId: 'flag',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('flag');
        const ay = ctx.npcPos('ayong');
        if (!src || !ay) return null;
        return {
          fromId: 'flag',
          toNpcId: 'ayong',
          from: src,
          to: ay,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.17,
          stepLabel: '烈旗破风',
          onArriveChain: (ev, c) => {
            const lnt = c.nodePos('lantern');
            if (!lnt) return null;
            return {
              fromId: 'ayong',
              toNodeId: 'lantern',
              from: ev.contactPos,
              to: lnt,
              motion: 'wave',
              carrier: 'rope',
              duration: 0.21,
              impulse: 0.62,
              stepLabel: '按槌缓锣',
            };
          },
        };
      },
    });

    reg({
      chapter: 1,
      nodeId: 'loudspeaker',
      canTrigger: (ctx) => Boolean(ctx.engine.flags.umbrella),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('loudspeaker');
        const xy = ctx.npcPos('xiaoying');
        if (!src || !xy) return null;
        return {
          fromId: 'loudspeaker',
          toNpcId: 'xiaoying',
          from: src,
          to: xy,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.18,
          stepLabel: '纸伞拢音',
          onArriveChain: (ev, c) => {
            const pal = c.nodePos('palanquin');
            if (!pal) return null;
            return {
              fromId: 'xiaoying',
              toNodeId: 'palanquin',
              from: ev.contactPos,
              to: pal,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.22,
              impulse: 0.56,
              stepLabel: '收埕缓轿',
              terminalHitStop: !c.beforeFlags.cleared,
            };
          },
        };
      },
    });

    reg({
      chapter: 1,
      nodeId: 'lantern',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('lantern');
        const bm = ctx.nodePos('beam');
        if (!src || !bm) return null;
        return {
          fromId: 'lantern',
          toNodeId: 'beam',
          from: src,
          to: bm,
          motion: 'wave',
          carrier: 'beam',
          duration: 0.22,
          impulse: 0.45,
          stepLabel: '暖光照绳',
        };
      },
      onChain: (ev, ctx) => {
        if (ev.fromId === 'beam' && ctx.actNodeId === 'beam') {
          const crk = ctx.nodePos('crackers');
          if (!crk) return null;
          return {
            fromId: 'lantern',
            toNodeId: 'crackers',
            from: ev.contactPos,
            to: crk,
            motion: 'wave',
            carrier: 'rope',
            duration: 0.2,
            impulse: 0.72,
            stepLabel: '主绳垂绷',
            terminalHitStop: !ctx.beforeFlags.armed,
          };
        }
        return null;
      },
    });

    reg({
      chapter: 1,
      nodeId: 'beam',
      canTrigger: (ctx) => Boolean(ctx.engine.flags.armed),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('beam');
        const lnt = ctx.nodePos('lantern');
        if (!src || !lnt) return null;
        return {
          fromId: 'beam',
          toNodeId: 'lantern',
          from: src,
          to: lnt,
          motion: 'wave',
          carrier: 'rope',
          duration: 0.17,
          impulse: 0.85,
          stepLabel: '横木松扣',
        };
      },
      onChain: (ev, ctx) => {
        if (ev.fromId === 'crackers') {
          const lnt = ctx.nodePos('lantern');
          if (!lnt) return null;
          return {
            fromId: 'beam',
            toNodeId: 'lantern',
            from: ev.contactPos,
            to: lnt,
            motion: 'wave',
            carrier: 'rope',
            duration: 0.18,
            impulse: 0.9,
            stepLabel: '断绳卸架',
            terminalHitStop: true,
          };
        }
        return null;
      },
    });

    reg({
      chapter: 1,
      nodeId: 'crackers',
      canTrigger: (ctx) => Boolean(ctx.engine.flags.fuse),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('crackers');
        const bm = ctx.nodePos('beam');
        if (!src || !bm) return null;
        return {
          fromId: 'crackers',
          toNodeId: 'beam',
          from: src,
          to: bm,
          motion: 'throw',
          carrier: 'ember',
          arcHeight: 44,
          duration: 0.16,
          impulse: 0.96,
          stepLabel: '硝火冲梁',
        };
      },
    });

    // =========================================================================
    // CHAPTER 2: Rain-Slicked Arcade Street (Mirror-and-Hunt)
    // =========================================================================
    reg({
      chapter: 2,
      nodeId: 'vat',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('vat', -38);
        const ls = ctx.npcPos('lianshen');
        if (!src || !ls) return null;
        const bounceX = Math.round(src.x + 44);
        const bounceY = Math.min(ctx.groundYAt(bounceX) + 6, 548);
        const splashDest = { x: Math.round(src.x + 54), y: bounceY - 4 };
        return [
          {
            fromId: 'vat',
            from: src,
            to: splashDest,
            motion: 'throw',
            carrier: 'splash',
            arcHeight: 38,
            duration: 0.18,
            stepLabel: '花水漫洼',
          },
          {
            fromId: 'vat',
            from: src,
            to: { x: bounceX, y: bounceY },
            motion: 'bounce',
            propKind: 'brass_lid',
            handoffOn: 'bounce',
            bounceTriggerCount: 1,
            vy: -142,
            duration: 0.28,
            restitution: 0.42,
            persistProp: false,
            stepLabel: '缸盖弹落',
            onArriveChain: (ev, c) => {
              const rollToX = Math.round(src.x + 96);
              const rollToY = Math.min(c.groundYAt(rollToX) + 6, 548);
              return {
                fromId: 'vat',
                from: ev.contactPos,
                to: { x: rollToX, y: rollToY },
                motion: 'roll',
                propKind: 'brass_lid',
                handoffOn: 'roll_contact',
                duration: 0.16,
                persistProp: false,
                stepLabel: '滚响石阶',
                onArriveChain: (rollEv, rc) => {
                  const lsNow = rc.npcPos('lianshen');
                  if (!lsNow) return null;
                  return {
                    fromId: 'vat',
                    toNpcId: 'lianshen',
                    from: rollEv.contactPos,
                    to: lsNow,
                    motion: 'wave',
                    carrier: 'acoustic',
                    duration: 0.16,
                    stepLabel: '引婶护水',
                    pipOnArrive: !rc.beforeFlags.vat_mirror
                      ? {
                          label: '纸扎铺外 · 细叔盯住浅水洼上的干爽纸轿',
                          tag: '细叔生疑',
                          focusNodeId: 'minisedan',
                          duration: 1.85,
                        }
                      : undefined,
                    terminalHitStop: !rc.beforeFlags.vat_mirror,
                  };
                },
              };
            },
          },
        ];
      },
    });

    reg({
      chapter: 2,
      nodeId: 'lampstand',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('lampstand');
        const ts = ctx.nodePos('teasign');
        if (!src || !ts) return null;
        return {
          fromId: 'lampstand',
          toNodeId: 'teasign',
          from: src,
          to: ts,
          motion: 'wave',
          carrier: 'beam',
          duration: 0.22,
          impulse: 0.52,
          stepLabel: '暖光照幌',
        };
      },
    });

    for (const westId of ['teasign', 'umbrella'] as const) {
      const partnerId = westId === 'teasign' ? 'umbrella' : 'teasign';
      reg({
        chapter: 2,
        nodeId: westId,
        canTrigger: (ctx) => Boolean(ctx.engine.flags.west_sealed),
        onTrigger: (ctx) => {
          const src = ctx.nodePos(westId);
          const otherP = ctx.nodePos(partnerId);
          if (!src || !otherP) return null;
          return {
            fromId: westId,
            toNodeId: partnerId,
            from: src,
            to: otherP,
            motion: westId === 'teasign' ? 'wave' : 'throw',
            carrier: westId === 'teasign' ? 'rope' : 'paper',
            duration: 0.18,
            impulse: 0.65,
            stepLabel: westId === 'teasign' ? '垂幌挂钩' : '撑伞止风',
          };
        },
        onChain: (ev, ctx) => {
          if (ev.fromId !== partnerId) return null;
          const out: DominoTransferSpec[] = [];
          const xy = ctx.npcPos('xiaoying');
          if (xy) {
            out.push({
              fromId: westId,
              toNpcId: 'xiaoying',
              from: ev.contactPos,
              to: xy,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.2,
              stepLabel: '稳住危檐',
              terminalHitStop: !ctx.beforeFlags.west_sealed,
            });
          }
          const curOpp = ctx.engine.oppPos;
          if (ctx.beforeOpp2 && ctx.beforeOpp2 !== curOpp && curOpp) {
            const opFrom = ctx.nodePos(ctx.beforeOpp2) ?? ev.contactPos;
            const opTo = ctx.nodePos(curOpp);
            if (opTo) {
              out.push({
                fromId: ctx.beforeOpp2,
                toNodeId: curOpp,
                from: opFrom,
                to: opTo,
                motion: 'throw',
                carrier: 'paper',
                arcHeight: 40,
                duration: 0.24,
                impulse: 0.75,
                vermilion: true,
                stepLabel: '残魂折返',
              });
            }
          }
          return out;
        },
      });
    }

    for (const scareId of ['drum', 'gong', 'flag', 'crackers'] as const) {
      reg({
        chapter: 2,
        nodeId: scareId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(scareId);
          if (!src) return null;
          const curOpp = ctx.engine.oppPos;
          if (ctx.beforeOpp2 && ctx.beforeOpp2 !== curOpp && curOpp) {
            const opFrom = ctx.nodePos(ctx.beforeOpp2);
            const opTo = ctx.nodePos(curOpp);
            if (opFrom && opTo) {
              return {
                fromId: scareId,
                toNodeId: ctx.beforeOpp2,
                from: src,
                to: opFrom,
                motion: 'wave',
                carrier: 'acoustic',
                duration: 0.16,
                impulse: 0.72,
                stepLabel: '金鼓唤魂',
                onArriveChain: (ev, c) => ({
                  fromId: c.beforeOpp2,
                  toNodeId: curOpp,
                  from: ev.contactPos,
                  to: opTo,
                  motion: 'throw',
                  carrier: 'paper',
                  arcHeight: 42,
                  duration: 0.24,
                  impulse: 0.84,
                  vermilion: true,
                  stepLabel: c.engine.flags.spirit_cornered ? '残魂归轿' : '震音移位',
                  terminalHitStop: Boolean(
                    !c.beforeFlags.spirit_cornered && c.engine.flags.spirit_cornered,
                  ),
                }),
              };
            }
          }
          if (ctx.engine.phase === 'ending') {
            const ms = ctx.nodePos('minisedan');
            if (ms) {
              return {
                fromId: scareId,
                toNodeId: 'minisedan',
                from: src,
                to: ms,
                motion: 'wave',
                carrier: 'acoustic',
                duration: 0.22,
                impulse: 0.92,
                stepLabel: '停轿清点',
                terminalHitStop: true,
              };
            }
          }
          return null;
        },
      });
    }

    reg({
      chapter: 2,
      nodeId: 'minisedan',
      canTrigger: (ctx) => Boolean(ctx.engine.flags.sedan_unveiled),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('minisedan');
        if (!src) return null;
        return {
          fromId: 'minisedan',
          from: src,
          to: { x: src.x - 42, y: src.y - 18 },
          motion: 'throw',
          carrier: 'paper',
          arcHeight: 28,
          duration: 0.17,
          vermilion: true,
          stepLabel: '风掀轿帘',
          onArriveChain: (ev, c) => {
            const drm = c.nodePos('drum');
            if (!drm) return null;
            return {
              fromId: 'minisedan',
              toNodeId: 'drum',
              from: ev.contactPos,
              to: drm,
              motion: 'wave',
              carrier: 'rope',
              duration: 0.23,
              impulse: 0.68,
              stepLabel: '断绳露底',
              terminalHitStop: !c.beforeFlags.sedan_unveiled,
            };
          },
        };
      },
    });

    // =========================================================================
    // CHAPTER 3: Ancestral Council Hall (Kung-Fu Tea & Torn Registry)
    // =========================================================================
    reg({
      chapter: 3,
      nodeId: 'teatable',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('teatable');
        const ls = ctx.npcPos('liushu');
        if (!src || !ls) return null;
        return {
          fromId: 'teatable',
          toNpcId: 'liushu',
          from: src,
          to: ls,
          motion: 'throw',
          carrier: 'splash',
          arcHeight: 42,
          duration: 0.18,
          stepLabel: '叩盖溅汤',
          onArriveChain: (ev, c) => {
            const kp = c.npcPos('keeper');
            if (!kp) return null;
            return {
              fromId: 'liushu',
              toNpcId: 'keeper',
              from: ev.contactPos,
              to: kp,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.21,
              stepLabel: '呼伴续水',
              onArriveChain: (ev2, c2) => {
                const rst = c2.nodePos('roster');
                if (!rst) return null;
                return {
                  fromId: 'keeper',
                  toNodeId: 'roster',
                  from: ev2.contactPos,
                  to: rst,
                  motion: 'throw',
                  carrier: 'paper',
                  arcHeight: 34,
                  duration: 0.23,
                  impulse: 0.58,
                  stepLabel: '册柜露隙',
                  pipOnArrive: {
                    label: '内堂册柜 · 管事叔离座添茶',
                    tag: '空当已开',
                    focusNodeId: 'roster',
                    duration: 1.8,
                  },
                  terminalHitStop: true,
                };
              },
            };
          },
        };
      },
    });

    reg({
      chapter: 3,
      nodeId: 'hallcenser',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('hallcenser');
        const kp = ctx.npcPos('keeper');
        if (!src || !kp) return null;
        return {
          fromId: 'hallcenser',
          toNpcId: 'keeper',
          from: src,
          to: kp,
          motion: 'throw',
          carrier: 'ember',
          arcHeight: 36,
          duration: 0.19,
          stepLabel: '香案爆星',
          onArriveChain: (ev, c) => {
            const rst = c.nodePos('roster');
            if (!rst) return null;
            return {
              fromId: 'keeper',
              toNodeId: 'roster',
              from: ev.contactPos,
              to: rst,
              motion: 'wave',
              carrier: 'paper',
              duration: 0.2,
              impulse: 0.52,
              stepLabel: '惊离册柜',
            };
          },
        };
      },
    });

    reg({
      chapter: 3,
      nodeId: 'roster',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('roster');
        if (!src) return null;
        const floorY = Math.min(ctx.groundYAt(src.x + 18) + 6, 548);
        return {
          fromId: 'roster',
          from: src,
          to: { x: src.x + 28, y: src.y + 6 },
          motion: 'throw',
          carrier: 'paper',
          arcHeight: 26,
          duration: 0.17,
          stepLabel: '翻册露茬',
          dropProp: {
            kind: 'torn_slip',
            x: src.x + 24,
            y: src.y,
            vx: 18,
            vy: -32,
            vRot: 3.6,
            groundY: floorY,
          },
          onArriveChain: (ev, c) => {
            if (!c.engine.flags.torn_seen) return null;
            const srem = c.nodePos('sedanrem');
            if (!srem) return null;
            return {
              fromId: 'roster',
              toNodeId: 'sedanrem',
              from: ev.contactPos,
              to: srem,
              motion: 'throw',
              carrier: 'paper',
              arcHeight: 44,
              duration: 0.25,
              impulse: 0.66,
              vermilion: true,
              stepLabel: '断页寻踪',
              pipOnArrive: !c.beforeFlags.torn_seen
                ? {
                    label: '后厢纸轿残件 · 断页灵丝贯通',
                    tag: '旧证共鸣',
                    focusNodeId: 'sedanrem',
                    duration: 1.75,
                  }
                : undefined,
              terminalHitStop: !c.beforeFlags.torn_seen,
            };
          },
        };
      },
    });

    for (const hallId of ['flag', 'bell', 'drum'] as const) {
      reg({
        chapter: 3,
        nodeId: hallId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(hallId);
          const witnessCid = ctx.engine.npcPos.shuisheng ? 'shuisheng' : 'liushu';
          const ss = ctx.npcPos(witnessCid);
          if (!src || !ss) return null;
          return {
            fromId: hallId,
            toNpcId: witnessCid,
            from: src,
            to: ss,
            motion: 'wave',
            carrier: 'acoustic',
            duration: 0.18,
            stepLabel: '钟鼓聚目',
            onArriveChain: (ev, c) => {
              const kp = c.npcPos('keeper');
              if (!kp) return null;
              return {
                fromId: witnessCid,
                toNpcId: 'keeper',
                from: ev.contactPos,
                to: kp,
                motion: 'wave',
                carrier: 'acoustic',
                duration: 0.21,
                stepLabel: '众目锁证',
                terminalHitStop: c.engine.phase === 'ending',
              };
            },
          };
        },
      });
    }

    // =========================================================================
    // CHAPTER 4: Stone Bridge Crossing & Borrow-Mouth Duel
    // =========================================================================
    reg({
      chapter: 4,
      nodeId: 'bridgerope',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('bridgerope');
        const bb = ctx.nodePos('bridgebell');
        if (!src || !bb) return null;
        return {
          fromId: 'bridgerope',
          toNodeId: 'bridgebell',
          from: src,
          to: bb,
          motion: 'wave',
          carrier: 'rope',
          duration: 0.18,
          impulse: 0.56,
          stepLabel: '绷索验痕',
        };
      },
      onChain: (ev, ctx) => {
        if (ev.fromId === 'sedanrope') {
          const newlyReinforced =
            !ctx.beforeFlags.reinforced && Boolean(ctx.engine.flags.reinforced);
          const pal = ctx.nodePos('palanquin');
          if (!newlyReinforced || !pal) return null;
          return {
            fromId: 'bridgerope',
            toNodeId: 'palanquin',
            from: ev.contactPos,
            to: pal,
            motion: 'wave',
            carrier: 'rope',
            duration: 0.22,
            impulse: 0.8,
            stepLabel: '三道缠固',
            terminalHitStop: true,
          };
        }
        if (ev.fromId === 'bridgebell') {
          const ay = ctx.npcPos('ayong');
          if (!ay) return null;
          return {
            fromId: 'bridgerope',
            toNpcId: 'ayong',
            from: ev.contactPos,
            to: ay,
            motion: 'wave',
            carrier: 'acoustic',
            duration: 0.2,
            stepLabel: '惊众驻足',
          };
        }
        if (ev.fromId === 'lampstand') {
          const cid = ctx.engine.npcPos.xiaoying ? 'xiaoying' : 'dengjiang';
          const xy = ctx.npcPos(cid);
          if (!xy) return null;
          return {
            fromId: 'bridgerope',
            toNpcId: cid,
            from: ev.contactPos,
            to: xy,
            motion: 'wave',
            carrier: 'beam',
            duration: 0.2,
            stepLabel: '照破刀口',
          };
        }
        return null;
      },
    });

    reg({
      chapter: 4,
      nodeId: 'bridgebell',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('bridgebell');
        const br = ctx.nodePos('bridgerope');
        if (!src || !br) return null;
        return {
          fromId: 'bridgebell',
          toNodeId: 'bridgerope',
          from: src,
          to: br,
          motion: 'wave',
          carrier: 'rope',
          duration: 0.17,
          impulse: 0.72,
          stepLabel: '铃索传震',
        };
      },
    });

    reg({
      chapter: 4,
      nodeId: 'lampstand',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('lampstand');
        const br = ctx.nodePos('bridgerope');
        if (!src || !br) return null;
        return {
          fromId: 'lampstand',
          toNodeId: 'bridgerope',
          from: src,
          to: br,
          motion: 'wave',
          carrier: 'beam',
          duration: 0.2,
          impulse: 0.54,
          stepLabel: '暖光劈雨',
        };
      },
    });

    reg({
      chapter: 4,
      nodeId: 'drum',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('drum');
        const pal = ctx.nodePos('palanquin');
        if (!src || !pal) return null;
        return {
          fromId: 'drum',
          toNodeId: 'palanquin',
          from: src,
          to: pal,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.17,
          impulse: 0.76,
          stepLabel: '急鼓横扫',
        };
      },
    });

    reg({
      chapter: 4,
      nodeId: 'sedanrope',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('sedanrope');
        const br = ctx.nodePos('bridgerope');
        if (!src || !br) return null;
        const newlyReinforced =
          !ctx.beforeFlags.reinforced && Boolean(ctx.engine.flags.reinforced);
        return {
          fromId: 'sedanrope',
          toNodeId: 'bridgerope',
          from: src,
          to: br,
          motion: 'throw',
          carrier: 'rope',
          arcHeight: 38,
          duration: 0.2,
          impulse: 0.88,
          stepLabel: '抽索飞渡',
          dropProp: newlyReinforced
            ? {
                kind: 'rope_coil',
                x: br.x,
                y: br.y + 8,
                vx: 0,
                vy: 0,
                vRot: 0,
                groundY: br.y + 8,
              }
            : undefined,
        };
      },
    });

    for (const eastId of ['papercargo', 'gong', 'palanquin'] as const) {
      reg({
        chapter: 4,
        nodeId: eastId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(eastId);
          const pf = ctx.nodePos('paperfig');
          if (!src || !pf) return null;
          return {
            fromId: eastId,
            toNodeId: 'paperfig',
            from: src,
            to: pf,
            motion: eastId === 'papercargo' ? 'throw' : 'wave',
            carrier: eastId === 'papercargo' ? 'paper' : 'acoustic',
            arcHeight: eastId === 'papercargo' ? 36 : 0,
            duration: 0.22,
            impulse: 0.74,
            vermilion: eastId === 'papercargo',
            stepLabel: eastId === 'papercargo' ? '新衣覆轿' : '金声应答',
            terminalHitStop: ctx.engine.phase === 'ending',
          };
        },
        onChain:
          eastId === 'palanquin'
            ? (ev, ctx) => {
                if (ev.fromId !== 'drum') return null;
                const ay = ctx.npcPos('ayong');
                if (!ay) return null;
                return {
                  fromId: 'palanquin',
                  toNpcId: 'ayong',
                  from: ev.contactPos,
                  to: ay,
                  motion: 'wave',
                  carrier: 'acoustic',
                  duration: 0.19,
                  stepLabel: '喝停全队',
                };
              }
            : undefined,
      });
    }

    // =========================================================================
    // CHAPTER 5: Night Vigil by the Ever-Bright Lamp
    // =========================================================================
    reg({
      chapter: 5,
      nodeId: 'oilpot',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('oilpot');
        const xy = ctx.npcPos('xiaoying');
        if (!src || !xy) return null;
        return {
          fromId: 'oilpot',
          toNpcId: 'xiaoying',
          from: src,
          to: xy,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.18,
          stepLabel: '壶盖轻响',
          onArriveChain: (ev, c) => {
            const evLamp = c.nodePos('everlamp');
            if (!evLamp) return null;
            return {
              fromId: 'xiaoying',
              toNodeId: 'everlamp',
              from: ev.contactPos,
              to: evLamp,
              motion: 'throw',
              carrier: 'splash',
              arcHeight: 38,
              duration: 0.22,
              impulse: 0.68,
              stepLabel: '拎油备灯',
            };
          },
        };
      },
    });

    for (const hearthId of ['porridge', 'soup', 'cake'] as const) {
      reg({
        chapter: 5,
        nodeId: hearthId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(hearthId);
          const cid = ctx.engine.npcPos.miaozhu ? 'miaozhu' : 'adi';
          const mz = ctx.npcPos(cid);
          if (!src || !mz) return null;
          return {
            fromId: hearthId,
            toNpcId: cid,
            from: src,
            to: mz,
            motion: 'throw',
            carrier: hearthId === 'cake' ? 'paper' : 'splash',
            arcHeight: 40,
            duration: 0.2,
            stepLabel: hearthId === 'cake' ? '粿香引目' : '掀盖腾雾',
            onArriveChain: (ev, c) => {
              const evLamp = c.nodePos('everlamp');
              if (!evLamp) return null;
              return {
                fromId: cid,
                toNodeId: 'everlamp',
                from: ev.contactPos,
                to: evLamp,
                motion: 'throw',
                carrier: 'ember',
                arcHeight: 36,
                duration: 0.22,
                impulse: 0.6,
                stepLabel: '暖意归灯',
              };
            },
          };
        },
      });
    }

    reg({
      chapter: 5,
      nodeId: 'everlamp',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('everlamp');
        const hasMz = Boolean(ctx.engine.npcPos.miaozhu);
        const dest = hasMz ? ctx.npcPos('miaozhu') : ctx.nodePos('palanquin');
        if (!src || !dest) return null;
        return {
          fromId: 'everlamp',
          toNpcId: hasMz ? 'miaozhu' : undefined,
          toNodeId: !hasMz ? 'palanquin' : undefined,
          from: src,
          to: dest,
          motion: 'wave',
          carrier: 'beam',
          duration: 0.22,
          stepLabel: '拔芯旺火',
          terminalHitStop: ctx.engine.phase === 'ending',
        };
      },
    });

    for (const chimeId of ['palanquin', 'drum', 'gong'] as const) {
      reg({
        chapter: 5,
        nodeId: chimeId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(chimeId);
          const stId = ctx.engine.opp5Pos || 'paperfig';
          const st = ctx.nodePos(stId);
          if (!src || !st || stId === chimeId) return null;
          return {
            fromId: chimeId,
            toNodeId: stId,
            from: src,
            to: st,
            motion: 'wave',
            carrier: 'acoustic',
            duration: 0.2,
            impulse: 0.66,
            vermilion: true,
            stepLabel: '金声相答',
          };
        },
      });
    }

    // =========================================================================
    // CHAPTER 6: Dual-Spirit Lamp Defense (Main Hall Defense & Dropped Iron Scissors)
    // =========================================================================
    reg({
      chapter: 6,
      nodeId: 'horse',
      canTrigger: (ctx) =>
        ctx.activeSpirit === 'azao' && !ctx.engine.flags.d6_s1 && ctx.engine.d7DistractLeft > 0,
      onTrigger: (ctx) => {
        const src = ctx.nodePos('horse');
        const kp = ctx.npcPos('keeper');
        if (!src || !kp) return null;
        return {
          fromId: 'horse',
          toNpcId: 'keeper',
          from: src,
          to: kp,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.2,
          vermilion: true,
          stepLabel: '纸马嘶铃',
          onArriveChain: (ev, c) => {
            const op = c.nodePos('oilpot');
            if (!op) return null;
            return {
              fromId: 'keeper',
              toNodeId: 'oilpot',
              from: ev.contactPos,
              to: op,
              motion: 'throw',
              carrier: 'paper',
              arcHeight: 42,
              duration: 0.24,
              impulse: 0.64,
              vermilion: true,
              stepLabel: '引敌露隙',
            };
          },
        };
      },
    });

    reg({
      chapter: 6,
      nodeId: 'oilpot',
      canTrigger: (ctx) =>
        ctx.activeSpirit === 'acheng' &&
        !ctx.beforeFlags.d6_s1 &&
        Boolean(ctx.engine.flags.d6_s1),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('oilpot');
        const evLamp = ctx.nodePos('everlamp');
        if (!src || !evLamp) return null;
        return {
          fromId: 'oilpot',
          toNodeId: 'everlamp',
          from: src,
          to: evLamp,
          motion: 'throw',
          carrier: 'splash',
          arcHeight: 44,
          duration: 0.2,
          impulse: 0.86,
          stepLabel: '倾壶注油',
        };
      },
    });

    reg({
      chapter: 6,
      nodeId: 'everlamp',
      onChain: (ev, ctx) => {
        if (ev.fromId !== 'oilpot') return null;
        const kp = ctx.npcPos('keeper');
        if (!kp) return null;
        return {
          fromId: 'everlamp',
          toNpcId: 'keeper',
          from: ev.contactPos,
          to: kp,
          motion: 'throw',
          carrier: 'ember',
          arcHeight: 36,
          duration: 0.22,
          stepLabel: '火旺逼退',
          terminalHitStop: true,
        };
      },
    });

    reg({
      chapter: 6,
      nodeId: 'paperfig',
      canTrigger: (ctx) =>
        ctx.activeSpirit === 'azao' &&
        !ctx.engine.flags.d6_s2 &&
        ctx.engine.ch7PaperSwapped &&
        ctx.engine.d7PointLeft > 0,
      onTrigger: (ctx) => {
        const src = ctx.nodePos('paperfig');
        const kp = ctx.npcPos('keeper');
        if (!src || !kp) return null;
        return {
          fromId: 'paperfig',
          toNpcId: 'keeper',
          from: src,
          to: kp,
          motion: 'throw',
          carrier: 'paper',
          arcHeight: 28,
          duration: 0.18,
          vermilion: true,
          stepLabel: '转首直指',
          onArriveChain: (ev, c) => {
            const gng = c.nodePos('gong');
            if (!gng) return null;
            return {
              fromId: 'keeper',
              toNodeId: 'gong',
              from: ev.contactPos,
              to: gng,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.23,
              impulse: 0.66,
              vermilion: true,
              stepLabel: '骇僵手腕',
            };
          },
        };
      },
    });

    for (const disarmId of ['gong', 'porridge'] as const) {
      reg({
        chapter: 6,
        nodeId: disarmId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(disarmId);
          if (!src) return null;

          if (
            ctx.activeSpirit === 'acheng' &&
            !ctx.beforeFlags.d6_s2 &&
            Boolean(ctx.engine.flags.d6_s2)
          ) {
            const kRaw = ctx.engine.npcPos.keeper ?? { x: 1860, y: 486 };
            const dropFloorY = Math.min(ctx.groundYAt(kRaw.x + 56) + 6, 548);
            const handPt = { x: kRaw.x + 14, y: kRaw.y - 52 };
            return {
              fromId: disarmId,
              toNpcId: 'keeper',
              from: src,
              to: handPt,
              motion: disarmId === 'porridge' ? 'throw' : 'wave',
              carrier: disarmId === 'gong' ? 'acoustic' : 'splash',
              arcHeight: disarmId === 'porridge' ? 46 : 0,
              duration: 0.19,
              stepLabel: disarmId === 'gong' ? '重锣震腕' : '热雾扑手',
              onArriveChain: (ev) => ({
                fromId: 'keeper',
                from: { x: ev.contactPos.x + 4, y: ev.contactPos.y },
                to: { x: kRaw.x + 56, y: dropFloorY },
                motion: 'bounce',
                propKind: 'scissors',
                handoffOn: 'bounce',
                bounceTriggerCount: 1,
                vx: 112,
                vy: -195,
                vRot: 15.4,
                restitution: 0.36,
                friction: 0.58,
                persistProp: true,
                stepLabel: '铁剪脱手',
                terminalHitStop: true,
                onArriveChain: (bounceEv, c2) => {
                  const gb = c2.nodePos('gengbang');
                  if (!gb) return null;
                  return {
                    fromId: 'scissors',
                    toNodeId: 'gengbang',
                    from: bounceEv.contactPos,
                    to: gb,
                    motion: 'wave',
                    carrier: 'acoustic',
                    duration: 0.24,
                    impulse: 0.64,
                    stepLabel: '惊退西廊',
                  };
                },
              }),
            };
          }

          if (
            disarmId === 'gong' &&
            ctx.activeSpirit === 'acheng' &&
            !ctx.beforeFlags.d6_s3 &&
            Boolean(ctx.engine.flags.d6_s3)
          ) {
            const kp = ctx.npcPos('keeper');
            if (!kp) return null;
            return {
              fromId: 'gong',
              toNpcId: 'keeper',
              from: src,
              to: kp,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.18,
              stepLabel: '东西合鸣',
              onArriveChain: (ev, c) => {
                const ay = c.npcPos('ayong');
                if (!ay) return null;
                return {
                  fromId: 'keeper',
                  toNpcId: 'ayong',
                  from: ev.contactPos,
                  to: ay,
                  motion: 'wave',
                  carrier: 'acoustic',
                  duration: 0.22,
                  stepLabel: '瓮中捉鳖',
                  terminalHitStop: true,
                };
              },
            };
          }

          if (
            ctx.activeSpirit === 'acheng' &&
            Boolean(ctx.engine.flags.d6_s2) &&
            !ctx.engine.flags.d6_s3 &&
            ctx.engine.d7WestCallLeft <= 0
          ) {
            const shearX = Math.round(src.x - 48);
            const shearY = Math.min(ctx.groundYAt(shearX) + 4, 540);
            return {
              fromId: disarmId,
              from: { x: shearX, y: shearY - 8 },
              to: { x: shearX + 104, y: shearY },
              motion: 'bounce',
              propKind: 'scissors',
              handoffOn: 'settle',
              vx: 96,
              vy: -175,
              vRot: 14.0,
              restitution: 0.38,
              persistProp: true,
              stepLabel: '震剪腾空',
            };
          }
          return null;
        },
      });
    }

    for (const westId of ['gengbang', 'drum'] as const) {
      reg({
        chapter: 6,
        nodeId: westId,
        canTrigger: (ctx) =>
          ctx.activeSpirit === 'azao' && !ctx.engine.flags.d6_s3 && ctx.engine.d7WestCallLeft > 0,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(westId);
          const kp = ctx.npcPos('keeper');
          if (!src || !kp) return null;
          return {
            fromId: westId,
            toNpcId: 'keeper',
            from: src,
            to: kp,
            motion: 'wave',
            carrier: 'acoustic',
            duration: 0.19,
            vermilion: true,
            stepLabel: '西廊封门',
            onArriveChain: (ev, c) => {
              const pal = c.nodePos('palanquin');
              if (!pal) return null;
              return {
                fromId: 'keeper',
                toNodeId: 'palanquin',
                from: ev.contactPos,
                to: pal,
                motion: 'wave',
                carrier: 'acoustic',
                duration: 0.24,
                impulse: 0.72,
                vermilion: true,
                stepLabel: '合围信号',
              };
            },
          };
        },
      });
    }

    reg({
      chapter: 6,
      nodeId: 'palanquin',
      canTrigger: (ctx) =>
        ctx.activeSpirit === 'acheng' &&
        !ctx.beforeFlags.d6_s3 &&
        Boolean(ctx.engine.flags.d6_s3),
      onTrigger: (ctx) => {
        const src = ctx.nodePos('palanquin');
        const kp = ctx.npcPos('keeper');
        if (!src || !kp) return null;
        return {
          fromId: 'palanquin',
          toNpcId: 'keeper',
          from: src,
          to: kp,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.18,
          stepLabel: '东西合鸣',
          onArriveChain: (ev, c) => {
            const ay = c.npcPos('ayong');
            if (!ay) return null;
            return {
              fromId: 'keeper',
              toNpcId: 'ayong',
              from: ev.contactPos,
              to: ay,
              motion: 'wave',
              carrier: 'acoustic',
              duration: 0.22,
              stepLabel: '瓮中捉鳖',
              terminalHitStop: true,
            };
          },
        };
      },
    });

    // =========================================================================
    // CHAPTER 7: Dual-Spirit 63-Year Rainstorm Climax (Broken Creek Bridge)
    // =========================================================================
    reg({
      chapter: 7,
      nodeId: 'minisedan',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('minisedan');
        const ls = ctx.npcPos('liushu');
        if (!src || !ls) return null;
        return {
          fromId: 'minisedan',
          toNpcId: 'liushu',
          from: src,
          to: ls,
          motion: 'wave',
          carrier: 'acoustic',
          duration: 0.22,
          vermilion: true,
          stepLabel: '碎铃穿雨',
          terminalHitStop: !ctx.beforeFlags.fb_sedan && Boolean(ctx.engine.flags.fb_sedan),
        };
      },
    });

    reg({
      chapter: 7,
      nodeId: 'lampstand',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('lampstand');
        if (!src) return null;
        const gapPt = { x: 1120, y: 448 };
        return {
          fromId: 'lampstand',
          from: src,
          to: gapPt,
          motion: 'wave',
          carrier: 'beam',
          duration: 0.2,
          stepLabel: '生魂挑灯',
          onArriveChain: (ev, c) => {
            const ls = c.npcPos('liushu');
            if (!ls) return null;
            return {
              fromId: 'lampstand',
              toNpcId: 'liushu',
              from: ev.contactPos,
              to: ls,
              motion: 'wave',
              carrier: 'beam',
              duration: 0.18,
              stepLabel: '照出断板',
              terminalHitStop: !c.beforeFlags.fb_lamp && Boolean(c.engine.flags.fb_lamp),
            };
          },
        };
      },
    });

    reg({
      chapter: 7,
      nodeId: 'sedanrope',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('sedanrope');
        const bb = ctx.nodePos('bridgebell');
        if (!src || !bb) return null;
        return {
          fromId: 'sedanrope',
          toNodeId: 'bridgebell',
          from: src,
          to: bb,
          motion: 'throw',
          carrier: 'paper',
          arcHeight: 44,
          duration: 0.22,
          impulse: 0.72,
          vermilion: true,
          stepLabel: '纸幡破风',
          terminalHitStop: !ctx.beforeFlags.fb_banner && Boolean(ctx.engine.flags.fb_banner),
        };
      },
    });

    reg({
      chapter: 7,
      nodeId: 'bridgebell',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('bridgebell');
        const ls = ctx.npcPos('liushu');
        if (!src || !ls) return null;
        return {
          fromId: 'bridgebell',
          toNpcId: 'liushu',
          from: src,
          to: ls,
          motion: 'wave',
          carrier: 'rope',
          duration: 0.18,
          stepLabel: '猛铃救人',
          onArriveChain: (_ev, c) => {
            if (!c.engine.flags.fb_bell) return null;
            const bellSrc = c.nodePos('bridgebell');
            const gng = c.nodePos('gong');
            if (!bellSrc || !gng) return null;
            return {
              fromId: 'bridgebell',
              toNodeId: 'gong',
              from: bellSrc,
              to: gng,
              motion: 'throw',
              carrier: 'ember',
              arcHeight: 88,
              duration: 0.58,
              impulse: 0.78,
              vermilion: true,
              stepLabel: '跨溪灵路',
              pipOnArrive: !c.beforeFlags.fb_bell
                ? {
                    label: '东岸开道重锣 · 待双魂渡溪合击',
                    tag: '青朱合击',
                    focusNodeId: 'gong',
                    duration: 1.8,
                  }
                : undefined,
              terminalHitStop: !c.beforeFlags.fb_bell,
            };
          },
        };
      },
    });

    for (const westSparkId of ['bridgerope', 'drum'] as const) {
      reg({
        chapter: 7,
        nodeId: westSparkId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(westSparkId);
          const gng = ctx.nodePos('gong');
          if (!src || !gng) return null;
          return {
            fromId: westSparkId,
            toNodeId: 'gong',
            from: src,
            to: { x: gng.x - 16, y: gng.y + 8 },
            motion: 'throw',
            carrier: 'ember',
            arcHeight: 92,
            duration: 0.62,
            impulse: 0.55,
            vermilion: true,
            stepLabel: '狂风卷火',
          };
        },
      });
    }

    reg({
      chapter: 7,
      nodeId: 'gong',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('gong');
        const ms = ctx.nodePos('minisedan');
        if (!src || !ms) return null;
        const fullStrike = Boolean(ctx.engine.flags.fb_gong);
        return {
          fromId: 'gong',
          toNodeId: 'minisedan',
          from: src,
          to: ms,
          motion: 'wave',
          carrier: 'acoustic',
          duration: fullStrike ? 0.28 : 0.18,
          impulse: fullStrike ? 0.96 : 0.48,
          vermilion: ctx.activeSpirit === 'azao' || fullStrike,
          stepLabel: fullStrike ? '青朱合鸣' : '蓄势待合',
          terminalHitStop: fullStrike,
        };
      },
    });

    // =========================================================================
    // CHAPTER 8: Dawn Procession Across Six Stations
    // =========================================================================
    reg({
      chapter: 8,
      nodeId: 'censer',
      onTrigger: (ctx) => {
        const src = ctx.nodePos('censer');
        const nextId = ctx.engine.nodes.templebell ? 'templebell' : 'lampstand';
        const tb = ctx.nodePos(nextId);
        if (!src || !tb) return null;
        return {
          fromId: 'censer',
          toNodeId: nextId,
          from: src,
          to: tb,
          motion: 'throw',
          carrier: 'ember',
          arcHeight: 42,
          duration: 0.24,
          impulse: 0.72,
          stepLabel: '续香破雾',
          terminalHitStop: true,
        };
      },
    });

    for (const alleyId of ['doorring', 'lampstand', 'flag'] as const) {
      reg({
        chapter: 8,
        nodeId: alleyId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(alleyId);
          const partnerId = alleyId === 'doorring' ? 'lampstand' : 'doorring';
          const fallbackId = ctx.engine.nodes[partnerId] ? partnerId : 'gong';
          const partner = ctx.nodePos(fallbackId);
          if (!src || !partner || fallbackId === alleyId) return null;
          return {
            fromId: alleyId,
            toNodeId: fallbackId,
            from: src,
            to: partner,
            motion: alleyId === 'flag' ? 'throw' : 'wave',
            carrier: alleyId === 'lampstand' ? 'beam' : alleyId === 'flag' ? 'paper' : 'rope',
            arcHeight: alleyId === 'flag' ? 32 : 0,
            duration: 0.2,
            impulse: 0.68,
            stepLabel:
              alleyId === 'lampstand' ? '暖光照环' : alleyId === 'flag' ? '展旗开道' : '叩环惊夜',
          };
        },
      });
    }

    for (const stationId of ['palanquin', 'templebell', 'gong', 'deepgong', 'drum'] as const) {
      reg({
        chapter: 8,
        nodeId: stationId,
        onTrigger: (ctx) => {
          const src = ctx.nodePos(stationId);
          const nextId =
            stationId === 'drum'
              ? 'gong'
              : stationId === 'palanquin' && ctx.engine.seg6 === 6
                ? 'sign'
                : stationId === 'palanquin'
                  ? 'lampstand'
                  : 'palanquin';
          const nxt = ctx.nodePos(nextId);
          if (!src || !nxt || nextId === stationId) return null;
          return {
            fromId: stationId,
            toNodeId: nextId,
            from: src,
            to: nxt,
            motion: 'wave',
            carrier: 'acoustic',
            duration: 0.22,
            impulse: 0.74,
            stepLabel: ctx.engine.seg6 === 6 ? '书页归牌' : '报站应答',
            terminalHitStop: ctx.engine.seg6 === 6,
          };
        },
      });
    }

    // Silence unused import warning for DominoChainEvent when inferred
    const _typeCheck: DominoChainEvent | null = null;
    void _typeCheck;

    this.builtinDominoRules = map;
    return map;
  }

  /**
   * Read-only Ghost Trick control parity telemetry snapshot for automated verification:
   * captures spirit time-freeze state, asymmetric realm-snap metrics, prop chain propagation queue,
   * and live 2.5D NPC waypoint pathfinding adherence.
   */
  public getGhostTrickParitySnapshot(): {
    chapter: number;
    phase: Phase;
    spiritTimeFreeze: {
      active: boolean;
      spiritMix: number;
      spiritTimeScale: number;
      pausedPropChains: number;
      pausedReactionWaves: number;
    };
    viewportTransition: {
      realmWaveT: number;
      realmWaveToSpirit: boolean;
      fastSnapActive: boolean;
      lastRealmReturnMs: number;
      camX: number;
      panOffsetX: number;
      camSnapBoostT: number;
      currentScreenPos: Vec2;
    };
    propChainPropagation: {
      pendingCount: number;
      nextDelayMs: number;
      lastStats: {
        actId: string;
        explicitCount: number;
        sympatheticCount: number;
        minDelayMs: number;
        maxDelayMs: number;
      } | null;
    };
    npcNavigation: {
      activeWalkers: number;
      paths: Record<string, { waypointCount: number; remainPx: number; groundBaselineY: number; slope: number }>;
    };
  } {
    const cur = this.nodes[this.current] ? this.npos(this.current) : vec2(640 + this.camX, 360);
    let nextDelayMs = 0;
    if (this.pendingPropChains.length > 0) {
      let minD = Infinity;
      for (const item of this.pendingPropChains) {
        if (item.delay < minD) minD = item.delay;
      }
      nextDelayMs = Math.max(0, Math.round(minD * 1000));
    }
    const paths: Record<
      string,
      { waypointCount: number; remainPx: number; groundBaselineY: number; slope: number }
    > = {};
    let activeWalkers = 0;
    for (const [cid, pos] of Object.entries(this.npcPos)) {
      if (this.npcWalking[cid]) activeWalkers++;
      const dest = this.npcPathDest[cid] ?? pos;
      const gY = this.groundBaselineY(pos.x, this.chapter);
      const slope =
        (this.groundBaselineY(pos.x + 16, this.chapter) -
          this.groundBaselineY(pos.x - 16, this.chapter)) /
        32;
      paths[cid] = {
        waypointCount: (this.npcPaths[cid] ?? []).length,
        remainPx: Math.round(dist(pos, dest) * 10) / 10,
        groundBaselineY: Math.round(gY * 10) / 10,
        slope: Math.round(slope * 1000) / 1000,
      };
    }
    return {
      chapter: this.chapter,
      phase: this.phase,
      spiritTimeFreeze: {
        active: this.spirit,
        spiritMix: Math.round(this.spiritMix * 1000) / 1000,
        spiritTimeScale: Math.round(this.spiritTimeScale * 1000) / 1000,
        pausedPropChains: this.spirit ? this.pendingPropChains.length : 0,
        pausedReactionWaves: this.spirit ? this.pendingReactionWaves.length : 0,
      },
      viewportTransition: {
        realmWaveT: Math.round(this.realmWaveT * 1000) / 1000,
        realmWaveToSpirit: this.realmWaveToSpirit,
        fastSnapActive: this.realmFastSnap,
        lastRealmReturnMs: this.lastRealmReturnMs,
        camX: Math.round(this.camX * 10) / 10,
        panOffsetX: Math.round(this.panOffsetX * 10) / 10,
        camSnapBoostT: Math.round(this.camSnapBoostT * 1000) / 1000,
        currentScreenPos: vec2(
          Math.round((cur.x - this.camX) * 10) / 10,
          Math.round(cur.y * 10) / 10,
        ),
      },
      propChainPropagation: {
        pendingCount: this.pendingPropChains.length,
        nextDelayMs,
        lastStats: this.lastPropChainStats ? { ...this.lastPropChainStats } : null,
      },
      npcNavigation: {
        activeWalkers,
        paths,
      },
    };
  }

  /** Advances distance-staggered ensemble reaction waves (paused cleanly in Spirit Realm) */
  private updatePendingReactionWaves(dt: number): void {
    if (this.spirit || this.pendingReactionWaves.length === 0) return;
    let w = 0;
    for (let i = 0; i < this.pendingReactionWaves.length; i++) {
      const wave = this.pendingReactionWaves[i];
      wave.delay -= dt;
      if (wave.delay <= 0) {
        const npos = this.npcPos[wave.cid];
        if (npos) {
          this.npcReact[wave.cid] = {
            t: 0,
            kind: wave.kind,
            focusX: wave.focusX,
            dirX: wave.dirX,
          };
          this.npcAlertSourceX[wave.cid] = wave.focusX;
          this.triggerCharDramaticPose(wave.cid, wave.poseKind, {
            intensity: wave.intensity,
            duration: wave.duration,
            dir: wave.dirX,
          });
          this.causalPulses.push({
            from: { x: wave.sourcePos.x, y: wave.sourcePos.y - 16 },
            to: { x: npos.x, y: npos.y - 72 },
            t: 0,
            kind: wave.kind,
          });
          if (this.causalPulses.length > 6) {
            this.causalPulses = this.causalPulses.slice(-6);
          }
        }
      } else {
        this.pendingReactionWaves[w++] = wave;
      }
    }
    this.pendingReactionWaves.length = w;
  }

  public getNpcAnim(cid: string, x?: number, y?: number): NpcAnimState {
    let st = this.npcAnim[cid];
    if (!st) {
      const p = this.npcPos[cid];
      const ix = x ?? p?.x ?? 640;
      const iy = y ?? p?.y ?? 470;
      st = createNpcAnimState(cid, ix, iy, this.chapter);
      this.npcAnim[cid] = st;
    }
    return st;
  }

  /**
   * Resolves the physical ground surface material at (worldX, worldY) for the active chapter
   * so footsteps couple realistic audio & tactile ground effects across stone, timber, mud, and hall floors.
   */
  public resolveGroundSurface(worldX: number, _worldY = 520): GroundSurfaceMaterial {
    const stage = this.visualStage();
    if (stage === 2) {
      return worldX >= 340 && worldX <= 940 ? 'wood-plank' : 'wet-stone';
    }
    if (stage === 3) {
      return worldX >= 920 && worldX <= 1280 ? 'wet-stone' : 'dry-hall';
    }
    if (stage === 4) {
      if (worldX < 800) return 'wet-stone';
      if (worldX <= 1950) return 'wood-plank';
      return 'mud-bank';
    }
    if (stage === 5) {
      return worldX >= 930 && worldX <= 2460 ? 'wet-stone' : 'dry-hall';
    }
    if (stage === 6) {
      return 'wet-stone';
    }
    return 'wet-stone';
  }

  private emitFootstep(cid: string, worldX: number, worldY: number, facing: 1 | -1, speedFrac: number): void {
    const profile = getCharRigProfile(cid);
    const anim = this.npcAnim[cid];
    const charOff = this.charGroundOffset(cid);
    const groundY =
      charOff !== null ? Math.min(this.groundBaselineY(worldX) + charOff, 598) : worldY + 72;
    const material = this.resolveGroundSurface(worldX, groundY);
    const isLeftFoot = ((anim?.prevStepHalf ?? 0) & 1) === 0;
    const adhesionLoad = clamp(anim?.gait?.adhesion?.weightBearingLoad ?? 1.0, 1.0, 1.24);
    const groundLoad = clamp((anim?.cogComp?.groundLoad ?? 1.0) * (0.65 + 0.35 * adhesionLoad), 0.85, 1.32);
    const cadenceNorm = anim?.cogComp?.cadenceNorm ?? speedFrac;

    if (!this.reducedMotion) {
      const strideReach = clamp(12 + speedFrac * 8, 8, 20) * (profile.isElder ? 0.72 : 1.0);
      const plantedFootX = worldX + facing * strideReach;
      const footPreset = this.sampleGroundPerspectivePreset(plantedFootX, groundY);
      this.footstepRipples.push({
        x: plantedFootX,
        y: footPreset.groundY,
        t: 0,
        strength: clamp((0.42 + speedFrac * 0.52) * groundLoad, 0.32, 1.18),
        facing,
        material,
        foot: isLeftFoot ? 'L' : 'R',
        groundLoad,
      });
      if (this.footstepRipples.length > 22) {
        this.footstepRipples.shift();
      }
    }

    // Play stereo-panned surface-material-aware footstep foley when in Living Realm & near viewport
    const activePlayPhase =
      this.phase !== 'title' &&
      this.phase !== 'opening' &&
      this.phase !== 'ending' &&
      this.phase !== 'epilogue';
    if (!this.spirit && activePlayPhase) {
      const screenX = worldX - this.camX;
      if (screenX >= -120 && screenX <= VIEW_W + 120) {
        const pan = clamp((screenX - VIEW_W * 0.5) / (VIEW_W * 0.55), -0.75, 0.75);
        const edgeFade =
          screenX < 0
            ? 1 + screenX / 120
            : screenX > VIEW_W
              ? 1 - (screenX - VIEW_W) / 120
              : 1;
        const loadGain = clamp(speedFrac * edgeFade * 0.82 * groundLoad, 0.12, 0.96);
        this.audio.playFootstep(loadGain, Boolean(profile.isElder), pan, material, isLeftFoot, cadenceNorm);
      }
    }
  }

  /** Returns the live ankle-ground adhesion detection & pelvis-lock state for a character */
  public getCharFootAdhesion(cid: string): CharFootAdhesionState | null {
    return this.npcAnim[cid]?.gait?.adhesion ?? null;
  }

  /** Returns the live 2-bone Pelvis–Foot analytical IK state for a character */
  public getCharFootPelvisIK(cid: string): CharFootPelvisIKState | null {
    return this.npcAnim[cid]?.cogComp?.ik ?? null;
  }

  /**
   * Returns static grounded prop clearance corridors so walking NPCs smoothly step around
   * hero stage props (palanquin, drums, hall censer, tea table) instead of slicing through them.
   */
  private getSceneNavObstacles(
    chapter = this.chapter,
  ): Array<{ id: string; x: number; y: number; rx: number; ry: number; detourY: number }> {
    const stage = getVisualStageForChapter(chapter);
    if (stage === 1) {
      return [
        { id: 'drum', x: 398, y: 486, rx: 46, ry: 28, detourY: 446 },
        { id: 'palanquin', x: 688, y: 472, rx: 74, ry: 34, detourY: 432 },
      ];
    }
    if (stage === 3) {
      return [
        { id: 'hallcenser', x: 274, y: 496, rx: 56, ry: 30, detourY: 454 },
        { id: 'teatable', x: 746, y: 514, rx: 54, ry: 30, detourY: 466 },
      ];
    }
    if (stage === 4) {
      return [{ id: 'palanquin', x: 1525, y: 330, rx: 64, ry: 24, detourY: 310 }];
    }
    return [];
  }

  /**
   * Computes a deterministic 2.5D terrain-aware & obstacle-avoiding waypoint path from `from` to `to`:
   * - Follows chapter elevation contours (`groundBaselineY` ramps across bridges, porches & verandas)
   * - Inserts clean rear-corridor detours around large static stage props
   * - Always terminates on exact `to` so scripted puzzle beats land pixel-accurately.
   */
  public planNpcPath(_cid: string, from: Vec2, to: Vec2): Vec2[] {
    if (dist(from, to) < 42) return [{ x: to.x, y: to.y }];
    const minX = Math.min(from.x, to.x);
    const maxX = Math.max(from.x, to.x);
    const spanX = maxX - minX;
    if (spanX < 36) return [{ x: to.x, y: to.y }];

    const dir = to.x >= from.x ? 1 : -1;
    const baseFrom = this.groundBaselineY(from.x, this.chapter);
    const baseTo = this.groundBaselineY(to.x, this.chapter);
    const offFrom = from.y - baseFrom;
    const offTo = to.y - baseTo;

    const chapterBreakpoints: Record<number, number[]> = {
      1: [322],
      2: [1260, 1340],
      3: [1245, 1335],
      4: [755, 815, 865, 1915, 1965, 2010],
      5: [910, 1010, 2460, 2790],
      6: [920, 990, 1920, 2025, 2310, 2425],
    };

    const candidates: Array<{ x: number; y: number; isObstacle: boolean }> = [];

    // 1. Terrain elevation transition contour waypoints
    const rawBreaks = chapterBreakpoints[this.visualStage()] ?? [];
    for (const bx of rawBreaks) {
      if (bx > minX + 30 && bx < maxX - 30) {
        const t = (bx - from.x) / (to.x - from.x);
        const contourY = this.groundBaselineY(bx, this.chapter) + lerp(offFrom, offTo, t);
        candidates.push({ x: bx, y: contourY, isObstacle: false });
      }
    }

    // 2. Hero-prop obstacle corridor detours
    const obstacles = this.getSceneNavObstacles(this.chapter);
    for (const obs of obstacles) {
      if (obs.x > minX + 34 && obs.x < maxX - 34) {
        const t = (obs.x - from.x) / (to.x - from.x);
        const baseLineY = this.groundBaselineY(obs.x, this.chapter) + lerp(offFrom, offTo, t);
        if (Math.abs(baseLineY - obs.y) <= obs.ry + 12) {
          candidates.push({ x: obs.x, y: obs.detourY, isObstacle: true });
        }
      }
    }

    if (candidates.length === 0) return [{ x: to.x, y: to.y }];

    // Sort along travel direction and merge overly close nodes (preferring obstacle detour heights)
    candidates.sort((a, b) => (a.x - b.x) * dir);
    const merged: Array<{ x: number; y: number; isObstacle: boolean }> = [];
    for (const c of candidates) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(c.x - prev.x) < 32) {
        if (c.isObstacle && !prev.isObstacle) {
          merged[merged.length - 1] = c;
        }
      } else {
        merged.push(c);
      }
    }

    const waypoints: Vec2[] = merged.map((m) => ({ x: m.x, y: m.y }));
    waypoints.push({ x: to.x, y: to.y });
    return waypoints;
  }

  private moveNpc(
    cid: string,
    target: Vec2,
    delta: number,
    opts?: { speedScale?: number; isRoutine?: boolean; urgent?: boolean },
  ): boolean {
    const cur = this.npcPos[cid] ?? target;
    const anim = this.getNpcAnim(cid, cur.x, cur.y);
    const profile = getCharRigProfile(cid);
    const wasWalking = Boolean(this.npcWalking[cid]);

    // Movement lock: freeze character strictly in place while inside the 'crouch-pickup' ('俯身捡拾') animation node
    if (anim.locomotionState === 'crouch-pickup' || (cid === 'adi' && this.isAdiPickupLocked())) {
      this.npcWalking[cid] = false;
      this.npcRoutineWalking[cid] = false;
      this.npcPaths[cid] = [];
      anim.vx = 0;
      anim.vy = 0;
      anim.ax = 0;
      anim.ay = 0;
      anim.speed = 0;
      anim.momentum = 0;
      anim.accelBias = 0;
      anim.isCoasting = false;
      return true;
    }

    // Freeze physical NPC locomotion cleanly in Spirit Realm (time stopped)
    if (this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      anim.ax = 0;
      anim.ay = 0;
      anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-8.0 * delta));
      return dist(cur, target) < 2.0;
    }

    // Refresh cached 2.5D waypoint path whenever destination changes meaningfully
    const cachedDest = this.npcPathDest[cid];
    if (!cachedDest || dist(cachedDest, target) > 6.0 || !this.npcPaths[cid] || this.npcPaths[cid].length === 0) {
      this.npcPaths[cid] = this.planNpcPath(cid, cur, target);
      this.npcPathDest[cid] = { x: target.x, y: target.y };
    }
    const path = this.npcPaths[cid];
    // Smooth corner advancement: roll seamlessly onto next waypoint before braking on intermediate corners
    while (path.length > 1 && dist(cur, path[0]) < 22) {
      path.shift();
    }
    const activeTarget = path[0] ?? target;
    const isFinalSegment = path.length <= 1;

    const dt = clamp(delta, 0.0001, 0.05);
    const dxFinal = target.x - cur.x;
    const dyFinal = target.y - cur.y;
    const remainFinal = Math.hypot(dxFinal, dyFinal);

    const mass = profile.mass ?? (profile.isElder ? 1.18 : 1.0);
    // Terrain slope-modulated cruise speed (uphill bridges/ramps slightly measured, downhill slightly brisk)
    const dirProbe: 1 | -1 = activeTarget.x >= cur.x ? 1 : -1;
    const groundSlope =
      (this.groundBaselineY(cur.x + 12 * dirProbe, this.chapter) -
        this.groundBaselineY(cur.x - 12 * dirProbe, this.chapter)) /
      24;
    const slopeSpeedMult = clamp(1.0 + groundSlope * 0.45, 0.86, 1.06);
    const maxSpeedScale = opts?.isRoutine ? 1.25 : opts?.urgent ? 2.95 : 2.25;
    const speedScale = clamp(opts?.speedScale ?? 1.0, 0.35, maxSpeedScale);
    const maxSpeed = WALK_SPEED * profile.speedMult * slopeSpeedMult * speedScale;
    const accelBoost = opts?.urgent ? 1.55 : 1.0;
    const maxAccel = ((profile.accelForce ?? (profile.isElder ? 265 : 390)) * accelBoost) / mass;
    const brakeDecel = ((profile.groundFriction ?? (profile.isElder ? 225 : 295)) * accelBoost) / mass;
    const curSpeed = Math.hypot(anim.vx, anim.vy);

    // Arrived & momentum dissipated: come cleanly to rest on exact target
    if (remainFinal < 1.6 && curSpeed < 16) {
      this.npcPos[cid] = { x: target.x, y: target.y };
      this.npcWalking[cid] = false;
      this.npcRoutineWalking[cid] = false;
      this.npcPaths[cid] = [];
      anim.isCoasting = false;
      anim.ax = 0;
      anim.ay = 0;
      const settleDrag = Math.exp(-12.0 * dt);
      anim.vx *= settleDrag;
      anim.vy *= settleDrag;
      anim.speed = Math.hypot(anim.vx, anim.vy);
      anim.momentum = clamp(anim.speed / maxSpeed, 0, 1);
      anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-10.0 * dt));
      return true;
    }

    // Damped lateral crowd-avoidance lane yield when passing another NPC in shared corridors
    let crowdYieldY = 0;
    if (remainFinal > 40) {
      const fadeNearDest = clamp((remainFinal - 40) / 56, 0, 1);
      for (const [otherCid, otherPos] of Object.entries(this.npcPos)) {
        if (otherCid === cid) continue;
        const odx = otherPos.x - cur.x;
        const ody = otherPos.y - cur.y;
        const od = Math.hypot(odx, ody);
        if (od < 56 && Math.abs(ody) < 26 && odx * dirProbe > -14) {
          const proximity = clamp(1 - od / 56, 0, 1);
          const yieldDir = cur.y <= otherPos.y ? -1 : 1;
          crowdYieldY += yieldDir * proximity * 14.0 * fadeNearDest;
        }
      }
      crowdYieldY = clamp(crowdYieldY, -16, 16);
    }

    const steerX = activeTarget.x;
    const steerY = activeTarget.y + crowdYieldY;
    const dx = steerX - cur.x;
    const dy = steerY - cur.y;
    const remain = Math.hypot(dx, dy);

    const nx = remain > 0.001 ? dx / remain : anim.facing;
    const ny = remain > 0.001 ? dy / remain : 0;

    // Exact kinematic stopping distance d_stop = v² / (2 * a_brake) determines when deceleration glide begins
    const kinematicStopDist = (curSpeed * curSpeed) / Math.max(80, 2 * brakeDecel);
    const glideRadius = isFinalSegment ? Math.max(30, kinematicStopDist * 1.28) : 0;
    const prevVx = anim.vx;
    const prevVy = anim.vy;

    if (!isFinalSegment || remain > glideRadius) {
      // Phase A: Physical momentum accumulation (gentle launch traction -> smooth build to cruise speed)
      anim.isCoasting = false;
      const launchTraction = lerp(0.56, 1.0, clamp(curSpeed / (maxSpeed * 0.48), 0, 1));
      const effAccel = maxAccel * launchTraction;
      const segCruise = !isFinalSegment && remain < 42 ? maxSpeed * 0.88 : maxSpeed;
      const desiredVx = nx * segCruise;
      const desiredVy = ny * segCruise;
      const errVx = desiredVx - anim.vx;
      const errVy = desiredVy - anim.vy;
      const errMag = Math.hypot(errVx, errVy);

      if (errMag > 0.001) {
        const dv = Math.min(errMag, effAccel * dt);
        anim.vx += (errVx / errMag) * dv;
        anim.vy += (errVy / errMag) * dv;
      }
      // Subtle aerodynamic/ground viscous resistance prevents hard clipping at cruise ceiling
      const vNow = Math.hypot(anim.vx, anim.vy);
      if (vNow > maxSpeed) {
        const cap = maxSpeed / vNow;
        anim.vx *= cap;
        anim.vy *= cap;
      }
    } else {
      // Phase B: Physical deceleration glide (parabolic braking curve + wet-stone viscous drag)
      anim.isCoasting = true;
      // Kinematic braking envelope: v_target = sqrt(2 * a_brake * remain), gently decaying to 0 at target
      const brakeSpeed = Math.min(maxSpeed, Math.sqrt(Math.max(0, 2 * brakeDecel * Math.max(0, remain - 0.6))));
      const desiredVx = nx * brakeSpeed;
      const desiredVy = ny * brakeSpeed;

      // Apply bounded braking friction force toward the parabolic braking envelope
      const errVx = desiredVx - anim.vx;
      const errVy = desiredVy - anim.vy;
      const errMag = Math.hypot(errVx, errVy);
      if (errMag > 0.001) {
        const decelBudget = (brakeDecel * 1.22) * dt;
        const dv = Math.min(errMag, decelBudget);
        anim.vx += (errVx / errMag) * dv;
        anim.vy += (errVy / errMag) * dv;
      }
      // Gentle viscous glide damping in the final 22px so residual momentum eases smoothly onto the mark
      if (remain < 22) {
        const viscous = Math.exp(-2.8 * dt);
        anim.vx *= viscous;
        anim.vy *= viscous;
      }
      // Ensure gentle forward glide bias if braking slightly under-shot with a few px still left
      const vAfter = Math.hypot(anim.vx, anim.vy);
      if (remain >= 1.2 && vAfter < 11) {
        const creep = Math.min(14, remain * 3.6);
        anim.vx = lerp(anim.vx, nx * creep, 1 - Math.exp(-8.0 * dt));
        anim.vy = lerp(anim.vy, ny * creep, 1 - Math.exp(-8.0 * dt));
      }
    }

    // Semi-implicit Euler position integration from momentum velocity
    anim.ax = (anim.vx - prevVx) / dt;
    anim.ay = (anim.vy - prevVy) / dt;
    anim.speed = Math.hypot(anim.vx, anim.vy);
    anim.momentum = clamp(anim.speed / maxSpeed, 0, 1);

    if (Math.abs(dx) > 2.5 && (!anim.isCoasting || remain > 8)) {
      requestCharFacing(anim, dx >= 0 ? 1 : -1, {
        urgent: true,
        reducedMotion: this.reducedMotion,
      });
    }

    // Smooth signed forward acceleration bias (+ launch lean, - braking counter-brace)
    const rawAccelAlongFacing = (anim.ax * anim.facing) / Math.max(80, maxAccel);
    anim.accelBias = lerp(anim.accelBias, clamp(rawAccelAlongFacing, -1, 1), 1 - Math.exp(-8.5 * dt));

    let nextX = cur.x + anim.vx * dt;
    let nextY = cur.y + anim.vy * dt;
    // Prevent overshooting past final target along target vector during final braking glide
    let projAfter = 1;
    if (isFinalSegment) {
      projAfter = (target.x - nextX) * nx + (target.y - nextY) * ny;
      if (projAfter <= 0 || (remainFinal < 1.6 && anim.speed < 16)) {
        nextX = target.x;
        nextY = target.y;
      }
    }

    const stepDist = Math.hypot(nextX - cur.x, nextY - cur.y);

    this.npcPos[cid] = { x: nextX, y: nextY };
    const arrivedNow =
      isFinalSegment &&
      Math.hypot(target.x - nextX, target.y - nextY) < 1.0 &&
      (projAfter <= 0 || anim.speed < 14);
    this.npcWalking[cid] = !arrivedNow;
    this.npcRoutineWalking[cid] = !arrivedNow && Boolean(opts?.isRoutine);
    if (arrivedNow) {
      anim.isCoasting = false;
      this.npcPaths[cid] = [];
    }

    // Advance stride phase strictly proportional to real physical distance displaced (zero foot skating)
    const strideLen = Math.max(36, profile.strideLen);
    if (stepDist > 0.02) {
      anim.stridePhase += (stepDist / strideLen) * Math.PI * 2;
      const stepHalf = Math.floor(anim.stridePhase / Math.PI);
      if (stepHalf !== anim.prevStepHalf) {
        anim.prevStepHalf = stepHalf;
        this.emitFootstep(cid, nextX, nextY, anim.facing, clamp(anim.momentum, 0.22, 1.0));
      }
    }

    if (
      !opts?.isRoutine &&
      !wasWalking &&
      !arrivedNow &&
      this.lastActAge <= 2.4 &&
      ['tutorial', 'explore', 'playing'].includes(this.phase)
    ) {
      const dirX: 1 | -1 = target.x >= cur.x ? 1 : -1;
      this.npcReact[cid] = {
        t: 0,
        kind: 'move',
        focusX: target.x,
        dirX,
      };
      this.triggerCharDramaticPose(cid, 'startle-recoil', {
        intensity: 1.15,
        duration: 0.92,
        dir: dirX,
      });
      this.causalPulses.push({
        from: { ...this.lastActPos },
        to: { x: cur.x, y: cur.y - 72 },
        t: 0,
        kind: 'move',
      });
      if (this.causalPulses.length > 6) {
        this.causalPulses = this.causalPulses.slice(-6);
      }
    }
    return arrivedNow;
  }

  private updateNpcs(delta: number): void {
    if (Object.keys(this.npcPos).length === 0) return;

    const scriptedHandled = new Set<string>();

    if (this.phase === 'failure' && this.chapter >= 3 && this.failureDramaT >= 0) {
      const focusX = this.failureFocusPos.x;
      for (const cid of Object.keys(this.npcPos)) {
        scriptedHandled.add(cid);
        this.npcWalking[cid] = false;
        this.npcRoutineWalking[cid] = false;
        const p = this.npcPos[cid];
        if (p) {
          const dir: 1 | -1 = focusX >= p.x ? 1 : -1;
          requestCharFacing(this.getNpcAnim(cid, p.x, p.y), dir, {
            urgent: true,
            reducedMotion: this.reducedMotion,
          });
        }
      }
      return;
    }

    if (this.phase === 'ending' && this.chapter >= 3) {
      const focusX = this.getEndingFocusWorldX();
      if (this.chapter === 6) {
        // Chapter 6 Climax: Ayong, Xiaoying & Liushu converge around the cornered Ledger Keeper in the Main Hall
        const keeperPos = this.npcPos.keeper ?? vec2(1040, 488);
        const holdX = clamp(keeperPos.x, 820, 1280);
        if (this.endingBeat >= 2) {
          this.moveNpc('keeper', vec2(holdX, 488), delta, { speedScale: 0.35 });
          this.moveNpc('ayong', vec2(holdX + 95, 474), delta, { speedScale: 2.35 });
          this.moveNpc('xiaoying', vec2(holdX - 92, 484), delta, { speedScale: 2.25 });
          this.moveNpc('liushu', vec2(holdX + 185, 474), delta, { speedScale: 1.95 });
        }
        for (const cid of Object.keys(this.npcPos)) {
          scriptedHandled.add(cid);
          if (this.endingBeat < 2 || !['keeper', 'ayong', 'xiaoying', 'liushu'].includes(cid)) {
            this.npcWalking[cid] = false;
            this.npcRoutineWalking[cid] = false;
          }
          const p = this.npcPos[cid];
          if (p && !this.npcWalking[cid]) {
            const targetX = cid === 'keeper' ? holdX + 95 : this.endingBeat >= 2 ? holdX : focusX;
            const dir: 1 | -1 = targetX >= p.x ? 1 : -1;
            requestCharFacing(this.getNpcAnim(cid, p.x, p.y), dir, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
        }
      } else {
        for (const cid of Object.keys(this.npcPos)) {
          scriptedHandled.add(cid);
          this.npcWalking[cid] = false;
          this.npcRoutineWalking[cid] = false;
          const p = this.npcPos[cid];
          if (p) {
            const dir: 1 | -1 = focusX >= p.x ? 1 : -1;
            requestCharFacing(this.getNpcAnim(cid, p.x, p.y), dir, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
        }
      }
    } else if (this.chapter === 6) {
      // Keeper stalks Everlamp, recoiling toward West Wing when Chen Azao distracts/points
      let keeperTarget = vec2(740, 488);
      if (this.d7DistractLeft > 0.0) keeperTarget = vec2(2150, 488);
      else if (this.d7PointLeft > 0.0) keeperTarget = vec2(1740, 488);
      else if (this.d7WestCallLeft > 0.0) keeperTarget = vec2(1420, 488);
      else if (this.d7KeeperStage === 1) keeperTarget = vec2(860, 488);
      else if (this.d7KeeperStage === 2) keeperTarget = vec2(620, 488);
      else keeperTarget = vec2(1180, 488);
      this.moveNpc('keeper', keeperTarget, delta);
      scriptedHandled.add('keeper');

      if (this.d7WestCallLeft > 0.0) {
        this.moveNpc('ayong', vec2(1860, 474), delta);
        this.moveNpc('xiaoying', vec2(1980, 482), delta);
        scriptedHandled.add('ayong');
        scriptedHandled.add('xiaoying');
      } else {
        if (Math.abs((this.npcPos.ayong?.x ?? 2110) - 2110) > 140) {
          this.moveNpc('ayong', vec2(2110, 474), delta);
          scriptedHandled.add('ayong');
        }
        if (Math.abs((this.npcPos.xiaoying?.x ?? 840) - 840) > 140) {
          this.moveNpc('xiaoying', vec2(840, 492), delta);
          scriptedHandled.add('xiaoying');
        }
      }
    } else if (this.chapter === 5) {
      if (this.seg5 === 2 && !this.flags.update2) {
        const prog5 = clamp(1.0 - this.adi5Left / 120.0, 0, 1);
        const target = vec2(lerp(1470, 2110, prog5), 484);
        const cur = this.npcPos.adi ?? target;
        const moving = !this.spirit && this.adi5Pause <= 0 && dist(cur, target) > 0.35;
        this.npcPos.adi = target;
        this.npcWalking.adi = moving;
        scriptedHandled.add('adi');
      } else if (this.flags.update2) {
        this.moveNpc('adi', vec2(1512, 484), delta);
        scriptedHandled.add('adi');
      }
    } else if (this.chapter === 7) {
      scriptedHandled.add('liushu');
      if (this.flags.fb_bell) {
        this.moveNpc('liushu', vec2(740, 354), delta);
      }
    } else if (this.chapter === 4) {
      const crossed4 = Boolean(this.flags.crossed);
      if (crossed4) {
        const ayongX = this.npcPos.ayong?.x ?? 1265;
        if (ayongX < 1095 || ayongX > 1480) {
          this.moveNpc('ayong', vec2(1265, 326), delta, { speedScale: 1.32 });
          scriptedHandled.add('ayong');
        }
        const eastTargets: Record<string, Vec2> = {
          liushu: vec2(1505, 330),
          shuisheng: vec2(1575, 330),
          xiaoying: vec2(1650, 326),
          miaozhu: vec2(1795, 336),
          dengjiang: vec2(1915, 338),
          adi: vec2(1995, 344),
        };
        for (const [cid, tgt] of Object.entries(eastTargets)) {
          if (Math.abs((this.npcPos[cid]?.x ?? tgt.x) - tgt.x) > 36) {
            this.moveNpc(cid, tgt, delta, { speedScale: 1.32 });
            scriptedHandled.add(cid);
          }
        }
      } else {
        const ayongTarget = vec2(578, 360);
        const xyTarget = vec2(782, 360);
        const adiTarget = vec2(1135, 326);
        if (Math.abs((this.npcPos.ayong?.x ?? ayongTarget.x) - ayongTarget.x) > 130) {
          this.moveNpc('ayong', ayongTarget, delta);
          scriptedHandled.add('ayong');
        }
        this.moveNpc('xiaoying', xyTarget, delta);
        scriptedHandled.add('xiaoying');
        this.moveNpc('adi', adiTarget, delta);
        scriptedHandled.add('adi');
      }
    } else if (this.chapter === 3) {
      const keeperTarget = this.keeperOut ? vec2(98, 472) : vec2(580, 472);
      const keeperThresh = this.keeperOut ? 36 : 42;
      if (Math.abs((this.npcPos.keeper?.x ?? keeperTarget.x) - keeperTarget.x) > keeperThresh) {
        this.moveNpc('keeper', keeperTarget, delta);
        scriptedHandled.add('keeper');
      }

      const liushuTarget = this.keeperOut && this.ch3TeaLured ? vec2(318, 472) : vec2(846, 472);
      if (Math.abs((this.npcPos.liushu?.x ?? liushuTarget.x) - liushuTarget.x) > 42) {
        this.moveNpc('liushu', liushuTarget, delta);
        scriptedHandled.add('liushu');
      }

      const xyTarget = this.flags.archive_taken ? vec2(422, 478) : vec2(948, 478);
      const xyThresh = this.flags.archive_taken ? 42 : 155;
      if (Math.abs((this.npcPos.xiaoying?.x ?? xyTarget.x) - xyTarget.x) > xyThresh) {
        this.moveNpc('xiaoying', xyTarget, delta);
        scriptedHandled.add('xiaoying');
      }
    } else if (this.chapter === 2) {
      if (this.phase === 'failure' && this.ch2CollapseT >= 0.0) {
        scriptedHandled.add('xiaoying');
        scriptedHandled.add('lianshen');
        scriptedHandled.add('xishu');
        if (this.ch2CollapseT < 0.22) {
          for (const cid of ['xiaoying', 'lianshen', 'xishu'] as const) {
            this.npcWalking[cid] = false;
            const p = this.npcPos[cid];
            if (p) {
              const dir: 1 | -1 = 890 >= p.x ? 1 : -1;
              requestCharFacing(this.getNpcAnim(cid, p.x, p.y), dir, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          }
        } else {
          const xsArrived = this.moveNpc('xishu', vec2(968, 468), delta, { speedScale: 1.52 });
          if (xsArrived) {
            const p = this.npcPos.xishu ?? vec2(968, 468);
            requestCharFacing(this.getNpcAnim('xishu', p.x, p.y), -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
          if (this.flags.lianshen_safe) {
            const lsArrived = this.moveNpc('lianshen', vec2(808, 468), delta, { speedScale: 1.38 });
            if (lsArrived) {
              const p = this.npcPos.lianshen ?? vec2(808, 468);
              requestCharFacing(this.getNpcAnim('lianshen', p.x, p.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          } else {
            this.npcWalking.lianshen = false;
          }
          this.npcWalking.xiaoying = false;
        }
      } else if (this.phase === 'ending') {
        scriptedHandled.add('xiaoying');
        scriptedHandled.add('lianshen');
        scriptedHandled.add('xishu');
        scriptedHandled.add('ayong');
        scriptedHandled.add('adi');
        const focusWorldX = this.endingT >= 2.05 ? 1505 : 1445;
        for (const cid of ['xiaoying', 'lianshen', 'xishu', 'ayong', 'adi'] as const) {
          this.npcWalking[cid] = false;
          this.npcRoutineWalking[cid] = false;
          const p = this.npcPos[cid];
          if (p) {
            const dir: 1 | -1 = focusWorldX >= p.x ? 1 : -1;
            requestCharFacing(this.getNpcAnim(cid, p.x, p.y), dir, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
        }
      } else {
        const xySafeTarget = vec2(1664, 466);
        if (this.flags.xiaoying_safe) {
          if (
            this.reducedMotion ||
            Math.hypot((this.npcPos.xiaoying?.x ?? 1664) - xySafeTarget.x, (this.npcPos.xiaoying?.y ?? 466) - xySafeTarget.y) > 2.5
          ) {
            scriptedHandled.add('xiaoying');
            const xyArrived = this.moveNpc('xiaoying', xySafeTarget, delta, { speedScale: 1.48 });
            if (xyArrived) {
              const p = this.npcPos.xiaoying ?? xySafeTarget;
              requestCharFacing(this.getNpcAnim('xiaoying', p.x, p.y), -1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          }
        } else if (this.ch2XiaoyingReturning && this.windowLeft <= 0) {
          scriptedHandled.add('xiaoying');
          const xyHome = vec2(715, 466);
          const xyArrived = this.moveNpc('xiaoying', xyHome, delta, { speedScale: 1.08 });
          if (xyArrived) {
            this.ch2XiaoyingReturning = false;
            const p = this.npcPos.xiaoying ?? xyHome;
            requestCharFacing(this.getNpcAnim('xiaoying', p.x, p.y), 1, {
              urgent: false,
              reducedMotion: this.reducedMotion,
            });
          }
        }

        const lsVatTarget = vec2(548, 472);
        if (this.flags.lianshen_safe) {
          if (
            Math.hypot((this.npcPos.lianshen?.x ?? 548) - lsVatTarget.x, (this.npcPos.lianshen?.y ?? 472) - lsVatTarget.y) > 2.5
          ) {
            scriptedHandled.add('lianshen');
            const lsArrived = this.moveNpc('lianshen', lsVatTarget, delta, { speedScale: 1.24 });
            if (lsArrived) {
              const p = this.npcPos.lianshen ?? lsVatTarget;
              requestCharFacing(this.getNpcAnim('lianshen', p.x, p.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          }
        }
      }
    } else if (this.chapter === 1) {
      if (this.ch1RewindT >= 0.0) {
        scriptedHandled.add('adi');
        scriptedHandled.add('miaozhu');
        scriptedHandled.add('ayong');
        scriptedHandled.add('xiaoying');
      } else {
        const adiTarget = this.adiCenter();
        const adiNeedsScripted =
          this.phase !== 'playing' ||
          this.ch1AdiReturningToRack ||
          (this.flags.pickup && !this.flags.safe) ||
          this.ch1StickPickupLock === 'approaching' ||
          this.ch1StickPickupLock === 'crouching' ||
          (Boolean(this.flags.safe) && Math.hypot((this.npcPos.adi?.x ?? 796) - adiTarget.x, (this.npcPos.adi?.y ?? 470) - adiTarget.y) > 2.5);

        if (adiNeedsScripted) {
          scriptedHandled.add('adi');
          const adiSpeedScale = this.flags.safe
            ? 1.42
            : this.ch1StickPickupLock === 'approaching'
              ? 1.18
              : this.ch1AdiReturningToRack
                ? 1.12
                : 1.05;
          const adiArrived = this.moveNpc('adi', adiTarget, delta, { speedScale: adiSpeedScale });
          if (adiArrived && this.flags.safe && this.phase === 'playing') {
            const p = this.npcPos.adi ?? adiTarget;
            requestCharFacing(this.getNpcAnim('adi', p.x, p.y), -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          } else if (adiArrived && this.ch1AdiReturningToRack && !this.flags.safe && !this.flags.pickup) {
            this.ch1AdiReturningToRack = false;
            const p = this.npcPos.adi ?? adiTarget;
            requestCharFacing(this.getNpcAnim('adi', p.x, p.y), -1, {
              urgent: false,
              reducedMotion: this.reducedMotion,
            });
          } else if (
            adiArrived &&
            !this.spirit &&
            ['tutorial', 'explore', 'playing'].includes(this.phase) &&
            this.flags.pickup &&
            !this.flags.safe &&
            this.ch1StickPickupLock === 'approaching' &&
            this.isCh1StickLanded()
          ) {
            const adiPos = this.npcPos.adi ?? adiTarget;
            const adiAnim = this.getNpcAnim('adi', adiPos.x, adiPos.y);
            const stickX = this.fallingStick.x;
            const stickY = this.fallingStick.groundY;
            requestCharFacing(adiAnim, -1, { urgent: true, reducedMotion: this.reducedMotion });
            enterCharCrouchPickup(adiAnim, stickX, stickY, this.reducedMotion ? 0.28 : 1.35);
            this.ch1StickPickupLock = 'crouching';
            this.npcWalking.adi = false;
            this.panKeyLeft = false;
            this.panKeyRight = false;
          }
        }

        if (this.isCh1Aftermath()) {
          // Tragedy aftermath: Miaozhu, Ayong & Xiaoying remain locked in their urgent rescue positions beside buried Adi
          scriptedHandled.add('miaozhu');
          scriptedHandled.add('ayong');
          scriptedHandled.add('xiaoying');
          this.npcPos.miaozhu = vec2(802, 484);
          this.npcPos.ayong = vec2(864, 486);
          this.npcPos.xiaoying = vec2(924, 488);
          this.npcWalking.miaozhu = false;
          this.npcWalking.ayong = false;
          this.npcWalking.xiaoying = false;
          const mzAnim = this.getNpcAnim('miaozhu', 802, 484);
          const ayAnim = this.getNpcAnim('ayong', 864, 486);
          const xyAnim = this.getNpcAnim('xiaoying', 924, 488);
          requestCharFacing(mzAnim, 1, { urgent: true, reducedMotion: true });
          requestCharFacing(ayAnim, 1, { urgent: true, reducedMotion: true });
          requestCharFacing(xyAnim, 1, { urgent: true, reducedMotion: true });
        } else if (this.phase === 'failure' && this.ch1CollapseBuriesAdi) {
          // Live collapse onto Adi: brief 0.22s rope-snap shock beat facing the crashing archway,
          // then clean, un-warped sprint to the fallen bamboo wreckage to heave the crossbeam!
          scriptedHandled.add('miaozhu');
          scriptedHandled.add('ayong');
          scriptedHandled.add('xiaoying');
          if (this.ch1CollapseT < 0.22) {
            for (const cid of ['xiaoying', 'ayong', 'miaozhu'] as const) {
              this.npcWalking[cid] = false;
              const p = this.npcPos[cid];
              if (p) {
                requestCharFacing(this.getNpcAnim(cid, p.x, p.y), 1, {
                  urgent: true,
                  reducedMotion: this.reducedMotion,
                });
              }
            }
          } else {
            const xyArrived = this.moveNpc('xiaoying', vec2(924, 488), delta, { speedScale: 1.62 });
            const ayArrived = this.moveNpc('ayong', vec2(864, 486), delta, { speedScale: 1.48 });
            const mzArrived = this.moveNpc('miaozhu', vec2(802, 484), delta, { speedScale: 1.38 });
            if (xyArrived) {
              const p = this.npcPos.xiaoying ?? vec2(924, 488);
              requestCharFacing(this.getNpcAnim('xiaoying', p.x, p.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
            if (ayArrived) {
              const p = this.npcPos.ayong ?? vec2(864, 486);
              requestCharFacing(this.getNpcAnim('ayong', p.x, p.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
            if (mzArrived) {
              const p = this.npcPos.miaozhu ?? vec2(802, 484);
              requestCharFacing(this.getNpcAnim('miaozhu', p.x, p.y), 1, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          }
        } else if (this.phase === 'ending' || (this.phase === 'failure' && this.ch1CollapseT >= 0)) {
          // Empty-courtyard collapse (safe ending or post-safe timeout): bystanders stay stationed and face the crashed archway
          scriptedHandled.add('miaozhu');
          scriptedHandled.add('ayong');
          scriptedHandled.add('xiaoying');
          scriptedHandled.add('adi');
          for (const cid of ['xiaoying', 'ayong', 'miaozhu'] as const) {
            this.npcWalking[cid] = false;
            const p = this.npcPos[cid];
            if (p) {
              const crashDir: 1 | -1 = 1055 >= p.x ? 1 : -1;
              requestCharFacing(this.getNpcAnim(cid, p.x, p.y), crashDir, {
                urgent: true,
                reducedMotion: this.reducedMotion,
              });
            }
          }
        } else {
          if (this.ch1CrackersCarryStage !== 'idle' && this.ch1CrackersCarryStage !== 'placed') {
            scriptedHandled.add('miaozhu');
            if (this.ch1CrackersCarryStage === 'to_altar') {
              if (this.moveNpc('miaozhu', vec2(214, 452), delta, { speedScale: 2.75, urgent: true })) {
                const p = this.npcPos.miaozhu ?? vec2(214, 452);
                requestCharFacing(this.getNpcAnim('miaozhu', p.x, p.y), -1, {
                  urgent: true,
                  reducedMotion: this.reducedMotion,
                });
                this.triggerCharInteractReach('miaozhu', 149, 382, 'touch', 0.48);
                if (this.candleScorchT >= 0 && this.candleScorchT < 3.4) {
                  this.candleScorchT = 3.4;
                }
                this.ch1CrackersCarryStage = 'pat_altar';
                this.ch1MiaozhuActWait = 0.18;
              }
            } else if (this.ch1CrackersCarryStage === 'pat_altar') {
              this.ch1MiaozhuActWait -= delta;
              if (this.ch1MiaozhuActWait <= 0) {
                this.ch1CrackersCarryStage = 'to_rack';
              }
            } else if (this.ch1CrackersCarryStage === 'to_rack') {
              // Steer toward plinth (1018, 464) and unhook the hanging firecrackers fluidly in stride as he passes x >= 868!
              this.moveNpc('miaozhu', vec2(1018, 464), delta, { speedScale: 3.05, urgent: true });
              const mzP = this.npcPos.miaozhu ?? vec2(214, 452);
              if (mzP.x >= 868) {
                this.triggerCharInteractReach('miaozhu', 874, 368, 'pull', 0.48);
                const sp = this.computeSpatialAudio(874);
                this.audio.playSpatialFx('flag', -13.0, sp.pan, sp.atten, 0.02);
                this.pushStageBark('miaozhu', '顺手把鞭炮摘去石礅！', 'callout', 1.8);
                this.ch1CrackersCarryStage = 'carrying';
              }
            } else if (this.ch1CrackersCarryStage === 'carrying') {
              const arrivedPlinth = this.moveNpc('miaozhu', vec2(1018, 464), delta, { speedScale: 2.75, urgent: true });
              const mzP = this.npcPos.miaozhu ?? vec2(1018, 464);
              this.crackersVis = { x: mzP.x + 26, y: mzP.y - 44 };
              this.crackersSnap = false;
              if (arrivedPlinth) {
                requestCharFacing(this.getNpcAnim('miaozhu', mzP.x, mzP.y), 1, {
                  urgent: true,
                  reducedMotion: this.reducedMotion,
                });
                this.triggerCharInteractReach('miaozhu', 1092, 468, 'offer', 0.6);
                this.crackersFallActive = true;
                this.crackersVy = -68.0;
                this.crackersBounces = 0;
                this.finalizeCh1MiaozhuCrackerPlacement(true);
                this.mzQueue = [
                  { target: vec2(1018, 464), wait: 0.48, speedScale: 1.0 },
                  { target: vec2(300, 450), wait: 0.0, speedScale: 1.25 },
                ];
              }
            }
          } else {
            if (this.flags.moved && !this.mzTripStarted) {
              this.mzTripStarted = true;
              this.finalizeCh1MiaozhuCrackerPlacement(false);
              this.mzQueue = [
                { target: vec2(985, 462), wait: 0.8 },
                { target: vec2(300, 450), wait: 0.0 },
              ];
            }
            if (this.mzQueue.length > 0) {
              scriptedHandled.add('miaozhu');
              const step = this.mzQueue[0];
              if (this.moveNpc('miaozhu', step.target, delta, { speedScale: step.speedScale ?? 1.0 })) {
                if (step.wait > 0.0) step.wait -= delta;
                else this.mzQueue.shift();
              }
            } else if (this.phase !== 'playing') {
              scriptedHandled.add('miaozhu');
              this.moveNpc('miaozhu', vec2(300, 450), delta);
            }
          }
        }
      }
    }

    const ch6Defaults = this.chapter === 8 ? this.ch6NpcDefaults() : {};
    const routineCids = Object.keys(this.npcPos).filter((cid) => {
      if (scriptedHandled.has(cid)) return false;
      if (this.chapter === 5) {
        if (cid === 'shuisheng' && !this.flags.verse_done) return false;
        if ((cid === 'liushu' || cid === 'xishu') && this.seg5 !== 3) return false;
      }
      return true;
    });

    stepStageRoutineDirector(
      this.stageRoutineState,
      delta * this.timeScale,
      routineCids,
      {
        chapter: this.chapter,
        phase: this.phase,
        spirit: this.spirit,
        reducedMotion: this.reducedMotion,
        flags: this.flags,
        camX: this.camX,
        isTalkingNow: this.dialogueShown < this.dialogue.length,
        windowLeft: this.windowLeft,
        keeperOut: this.keeperOut,
        ch3TeaLured: this.ch3TeaLured,
        seg5: this.seg5,
        seg6: this.seg6,
        d7WestCallLeft: this.d7WestCallLeft,
        ch1StickPickupLock: this.ch1StickPickupLock,
        ch1AdiReturningToRack: this.ch1AdiReturningToRack,
        ch1RewindActive: this.ch1RewindT >= 0,
        mzHasQueue:
          this.mzQueue.length > 0 ||
          (this.ch1CrackersCarryStage !== 'idle' && this.ch1CrackersCarryStage !== 'placed'),
        ch6Defaults,
        groundY: (x, ch) => this.groundBaselineY(x, ch),
      },
      {
        moveRoutineNpc: (cid, target, speedScale) =>
          this.moveNpc(cid, target, delta, { speedScale, isRoutine: true }),
        faceNpc: (cid, dir) => {
          const pos = this.npcPos[cid];
          if (!pos) return;
          const anim = this.getNpcAnim(cid, pos.x, pos.y);
          requestCharFacing(anim, dir, { urgent: false, reducedMotion: this.reducedMotion });
        },
        reachProp: (cid, targetX, targetY, kind, duration) =>
          this.triggerCharInteractReach(cid, targetX, targetY, kind, duration),
        microAct: (cid, kind) => {
          this.triggerCharIdleMicroAction(cid, kind);
        },
        bark: (cid, text, mood, duration) => {
          this.pushStageBark(cid, text, mood, duration);
        },
        getNpcPos: (cid) => this.npcPos[cid],
      },
    );
  }

  private updateNpcAnimStates(dt: number): void {
    const activeSpeakerCid = resolveSpeakerCid(this.speaker);
    const isTalkingNow = this.dialogueShown < this.dialogue.length;

    for (const [cid, pos] of Object.entries(this.npcPos)) {
      const anim = this.getNpcAnim(cid, pos.x, pos.y);
      const profile = getCharRigProfile(cid);
      const dx = pos.x - anim.lastX;
      const dy = pos.y - anim.lastY;
      const moved = Math.hypot(dx, dy);

      // Handle abrupt teleports (chapter restart / save load) without spurious walking blur
      if (moved > 130) {
        delete this.npcPaths[cid];
        delete this.npcPathDest[cid];
        const neutralPhase = getStartNeutralWalkPhase(anim.idleSeed, cid);
        anim.vx = 0;
        anim.vy = 0;
        anim.ax = 0;
        anim.ay = 0;
        anim.speed = 0;
        anim.momentum = 0;
        anim.accelBias = 0;
        anim.isCoasting = false;
        anim.locomotionState = 'idle';
        anim.locomotionT = 0;
        anim.settleTargetPhase = neutralPhase;
        anim.stridePhase = neutralPhase;
        anim.prevStepHalf = Math.floor(neutralPhase / Math.PI);
        anim.walkBlend = 0;
        anim.strideAmp = 0;
        anim.turn.visualFacing = anim.facing;
        anim.turn.targetFacing = anim.facing;
        anim.turn.phase = 'none';
        anim.turn.t = 0;
        anim.turn.impulse = 0;
        anim.turn.cooldown = 0;
        anim.turn.pivotOffsetX = 0;
        anim.turn.shoulderLagPx = 0;
        anim.turn.crossWindow = 0;
        anim.facingVisual = anim.facing;
        resetCharGaitRig(anim.gait);
        resetCharCogCompensation(anim.cogComp, neutralPhase);
        resetCharHeadShoulderConstraint(anim.headShoulder);
        resetCharGazeTrack(anim.gaze);
        resetCharInteractReach(anim.reach);
        resetCharCrouchPickupState(anim.pickup);
        anim.lastX = pos.x;
        anim.lastY = pos.y;
      } else {
        // Externally driven motion (e.g. Ch5 Adi steady progression) also accumulates distance-locked strides & momentum
        if (this.npcWalking[cid] && anim.speed < 8 && moved > 0.15) {
          if (Math.abs(dx) > 0.25) {
            requestCharFacing(anim, dx >= 0 ? 1 : -1, {
              urgent: true,
              reducedMotion: this.reducedMotion,
            });
          }
          const instVx = dx / Math.max(dt, 0.001);
          const instVy = dy / Math.max(dt, 0.001);
          const extAlpha = 1 - Math.exp(-8.0 * dt);
          anim.vx = lerp(anim.vx, instVx, extAlpha);
          anim.vy = lerp(anim.vy, instVy, extAlpha);
          anim.speed = Math.hypot(anim.vx, anim.vy);
          anim.momentum = clamp(anim.speed / Math.max(40, WALK_SPEED * profile.speedMult), 0, 1);
          anim.stridePhase += (moved / Math.max(36, profile.strideLen)) * Math.PI * 2;
          const stepHalf = Math.floor(anim.stridePhase / Math.PI);
          if (stepHalf !== anim.prevStepHalf) {
            anim.prevStepHalf = stepHalf;
            this.emitFootstep(cid, pos.x, pos.y, anim.facing, 0.55);
          }
        }
        anim.lastX = pos.x;
        anim.lastY = pos.y;
      }

      // Item 1: Inject subtle velocity-proportional air wake pocket when walking characters pass flames/smoke/water
      const prevWakeCd = this.wakeEmitCd[cid] ?? 0;
      const nextWakeCd = Math.max(0, prevWakeCd - dt);
      if (!this.spirit && !this.reducedMotion && Math.abs(anim.vx) > 22 && nextWakeCd <= 0) {
        const wakeStrength = clamp(Math.abs(anim.vx) / 135, 0.28, 1.05);
        injectWakePulse(this.wakeField, pos.x, pos.y - 34, anim.vx, wakeStrength, 1.05);
        this.wakeEmitCd[cid] = 0.16;
      } else {
        this.wakeEmitCd[cid] = nextWakeCd;
      }

      // Face toward startling / causal Living-Realm sounds when idle (26px deadzone prevents rapid flip oscillation)
      const react = this.npcReact[cid];
      if (react && react.t < 0.35 && !this.npcWalking[cid]) {
        if (Math.abs(react.focusX - pos.x) > 26) {
          requestCharFacing(anim, react.focusX >= pos.x ? 1 : -1, {
            urgent: react.kind === 'causal',
            reducedMotion: this.reducedMotion,
          });
        }
      }

      // Physics-Synchronized 4-State Locomotion State Machine ('idle' -> 'starting' -> 'walking' -> 'stopping' -> 'idle')
      // In Spirit Realm time is frozen, so hold the exact mid-stride frame cleanly.
      if (!this.spirit) {
        const isWalking = Boolean(this.npcWalking[cid]);
        const mass = profile.mass ?? (profile.isElder ? 1.18 : 1.0);
        const maxSpeed = Math.max(40, WALK_SPEED * profile.speedMult);
        const brakeDecel = (profile.groundFriction ?? (profile.isElder ? 225 : 295)) / mass;
        const speedRatio = isWalking
          ? anim.speed > 4
            ? clamp(anim.speed / maxSpeed, 0.14, 1.0)
            : 0.25
          : clamp(anim.speed / maxSpeed, 0, 1);
        anim.momentum = lerp(anim.momentum, speedRatio, 1 - Math.exp(-12.0 * dt));

        const startDur = (profile.isElder ? 0.30 : 0.22) * mass;
        const stopFadeDur = (profile.isElder ? 0.46 : 0.38) * mass;

        if (anim.locomotionState === 'idle') {
          if (isWalking) {
            // Align stride phase to a neutral feet-together Passing frame so start-up opens organically
            const startPhase = getStartNeutralWalkPhase(anim.stridePhase, cid);
            anim.stridePhase = startPhase;
            anim.prevStepHalf = Math.floor(startPhase / Math.PI);
            anim.settleTargetPhase = startPhase;
            anim.locomotionState = 'starting';
            anim.locomotionT = 0;
          } else {
            anim.walkBlend = 0;
            anim.strideAmp = 0;
            anim.speed = 0;
            anim.momentum = 0;
            anim.ax = 0;
            anim.ay = 0;
            anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-8.5 * dt));
            anim.stopSettle = lerp(anim.stopSettle, 0, 1 - Math.exp(-5.5 * dt));
            if (anim.stopSettle < 0.004) anim.stopSettle = 0;
            anim.isCoasting = false;
          }
        }

        if (anim.locomotionState === 'starting') {
          anim.stopSettle = lerp(anim.stopSettle, 0, 1 - Math.exp(-9.0 * dt));
          if (!isWalking) {
            anim.locomotionState = 'stopping';
            anim.locomotionT = 0;
            anim.settleTargetPhase = getStopSettleWalkPhase(anim.stridePhase, cid);
          } else {
            anim.locomotionT = clamp(anim.locomotionT + dt / startDur, 0, 1);
            const easeIn = anim.locomotionT * anim.locomotionT * (3 - 2 * anim.locomotionT);
            // Lock walkBlend & strideAmp progression to real accumulated physical momentum
            const momentumLift = clamp(anim.momentum * 1.25, 0, 1);
            const targetBlend = Math.max(easeIn * 0.65, momentumLift);
            anim.walkBlend = lerp(anim.walkBlend, clamp(targetBlend, 0.18, 1.0), 1 - Math.exp(-10.5 * dt));
            anim.strideAmp = lerp(anim.strideAmp, clamp(speedRatio * (0.38 + 0.62 * easeIn), 0.12, 1.0), 1 - Math.exp(-8.5 * dt));
            // Enter full 'walking' cruise once physical momentum has accumulated (or when braking glide starts on short hops)
            if ((anim.locomotionT >= 1 && anim.momentum >= 0.68 && anim.walkBlend >= 0.92) || anim.isCoasting) {
              anim.locomotionState = anim.isCoasting && anim.momentum < 0.56 ? 'stopping' : 'walking';
              anim.locomotionT = anim.locomotionState === 'walking' ? 1 : 0;
              if (anim.locomotionState === 'stopping') {
                anim.settleTargetPhase = getStopSettleWalkPhase(anim.stridePhase, cid);
              }
            }
          }
        } else if (anim.locomotionState === 'walking') {
          anim.stopSettle = lerp(anim.stopSettle, 0, 1 - Math.exp(-10.0 * dt));
          if (!isWalking || (anim.isCoasting && anim.momentum < 0.56)) {
            anim.locomotionState = 'stopping';
            anim.locomotionT = 0;
            anim.settleTargetPhase = getStopSettleWalkPhase(anim.stridePhase, cid);
            // Impart a subtle braking carry-through impulse into hanging lantern & ponytail pendulums
            const stopKick = clamp(anim.momentum * 0.55 + 0.18, 0.18, 0.72);
            if (anim.kinematics) {
              anim.kinematics.propAngle.vel += anim.facing * stopKick * 0.42;
              anim.kinematics.hairAngle.vel += anim.facing * stopKick * 0.48;
            }
          } else {
            anim.walkBlend = lerp(anim.walkBlend, 1.0, 1 - Math.exp(-10.5 * dt));
            anim.strideAmp = lerp(anim.strideAmp, speedRatio, 1 - Math.exp(-9.0 * dt));
          }
        } else if (anim.locomotionState === 'stopping') {
          if (isWalking && !anim.isCoasting) {
            // Seamlessly resume acceleration from current momentum & stride phase with zero frame pop
            anim.locomotionState = 'starting';
            anim.locomotionT = clamp(anim.walkBlend, 0, 1);
          } else if (isWalking && anim.isCoasting) {
            // Physical braking glide is actively carrying character to exact target:
            // taper walkBlend smoothly with real braking momentum so the transition begins while gliding,
            // never freezing at 1.0 until full stop!
            anim.settleTargetPhase = getStopSettleWalkPhase(anim.stridePhase, cid);
            const coastBlendTarget = Math.min(anim.walkBlend, clamp(0.42 + anim.momentum * 0.62, 0.42, 0.96));
            anim.strideAmp = lerp(anim.strideAmp, Math.min(anim.strideAmp, clamp(speedRatio * 0.9, 0.12, 0.62)), 1 - Math.exp(-7.5 * dt));
            anim.walkBlend = lerp(anim.walkBlend, coastBlendTarget, 1 - Math.exp(-6.2 * dt));
            const coastSettleTarget = clamp((0.56 - anim.momentum) / 0.56, 0, 1) * 0.36;
            anim.stopSettle = lerp(anim.stopSettle, coastSettleTarget, 1 - Math.exp(-6.5 * dt));
            anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-9.0 * dt));
            anim.social.peerCooldown = Math.max(anim.social.peerCooldown, 2.2);
            anim.micro.nextIdleCooldown = Math.max(anim.micro.nextIdleCooldown, 1.8);
          } else {
            // Post-arrival / abrupt-pause residual momentum friction & graceful step-completion settle
            anim.social.peerCooldown = Math.max(anim.social.peerCooldown, 2.2);
            anim.micro.nextIdleCooldown = Math.max(anim.micro.nextIdleCooldown, 1.8);
            const prevSpd = Math.hypot(anim.vx, anim.vy);
            if (prevSpd > 1.2) {
              // Apply physical Coulomb + viscous ground friction so residual speed glides smoothly to 0
              const decel = Math.min(prevSpd, brakeDecel * 1.1 * dt);
              const nextSpd = Math.max(0, prevSpd - decel) * Math.exp(-4.0 * dt);
              const scale = nextSpd / prevSpd;
              anim.vx *= scale;
              anim.vy *= scale;
              anim.ax = 0;
              anim.ay = 0;
              anim.speed = nextSpd;
              anim.momentum = clamp(nextSpd / maxSpeed, 0, 1);
              anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-10.0 * dt));
            } else {
              anim.vx = 0;
              anim.vy = 0;
              anim.ax = 0;
              anim.ay = 0;
              anim.speed = 0;
              anim.momentum = 0;
              anim.accelBias = lerp(anim.accelBias, 0, 1 - Math.exp(-10.0 * dt));
            }

            // Phase 1: Gently bring the trailing foot into the neutral Passing frame without snapping or marching in place
            const remPhase = anim.settleTargetPhase - anim.stridePhase;
            if (remPhase > 0.02) {
              const phaseLerp = remPhase * (1 - Math.exp(-6.8 * dt));
              const minCoast = (profile.isElder ? 2.1 : 2.6) * dt;
              anim.stridePhase += Math.min(remPhase, Math.max(phaseLerp, minCoast));
              const stepHalf = Math.floor(anim.stridePhase / Math.PI);
              if (stepHalf !== anim.prevStepHalf) {
                anim.prevStepHalf = stepHalf;
                this.emitFootstep(cid, pos.x, pos.y, anim.facing, 0.24);
              }
            } else {
              anim.stridePhase = anim.settleTargetPhase;
            }

            const postRem = Math.max(0, anim.settleTargetPhase - anim.stridePhase);
            // Begin dissolving smoothly as soon as the stride approaches the Passing window (postRem < 0.78)
            // while keeping walkBlend strictly non-increasing during stopping!
            if (postRem > 0.78) {
              anim.walkBlend = lerp(anim.walkBlend, Math.min(anim.walkBlend, 0.78), 1 - Math.exp(-5.0 * dt));
              anim.strideAmp = lerp(anim.strideAmp, Math.min(anim.strideAmp, Math.max(0.18, anim.momentum)), 1 - Math.exp(-5.5 * dt));
              anim.stopSettle = lerp(anim.stopSettle, 0.30, 1 - Math.exp(-6.0 * dt));
            } else {
              anim.locomotionT = clamp(anim.locomotionT + dt / stopFadeDur, 0, 1);
              const t = anim.locomotionT;
              const quint = t * t * t * (t * (t * 6 - 15) + 10);
              const settleEaseOut = 1 - quint;
              const targetBlend = settleEaseOut * 0.76;
              anim.walkBlend = lerp(anim.walkBlend, Math.min(targetBlend, anim.walkBlend), 1 - Math.exp(-6.8 * dt));
              anim.strideAmp = lerp(anim.strideAmp, 0, 1 - Math.exp(-6.5 * dt));
              // Gentle vertical knee-cushion settle into upright idle (strictly vertical, zero horizontal rocking)
              const settleBell = Math.sin(t * Math.PI) * 0.78 + (1 - quint) * 0.22;
              anim.stopSettle = lerp(anim.stopSettle, settleBell * 0.48, 1 - Math.exp(-7.5 * dt));
              if (anim.locomotionT >= 1 && anim.walkBlend <= 0.018 && postRem <= 0.04 && anim.speed < 2) {
                anim.locomotionState = 'idle';
                anim.locomotionT = 0;
                anim.walkBlend = 0;
                anim.strideAmp = 0;
                anim.speed = 0;
                anim.momentum = 0;
                anim.vx = 0;
                anim.vy = 0;
                anim.ax = 0;
                anim.ay = 0;
                anim.accelBias = 0;
                anim.isCoasting = false;
                anim.social.peerCooldown = Math.max(anim.social.peerCooldown, 2.4);
                anim.micro.nextIdleCooldown = Math.max(anim.micro.nextIdleCooldown, 2.0);
              }
            }
          }
        } else if (anim.locomotionState === 'crouch-pickup') {
          // Dedicated '俯身捡拾' animation state node: movement strictly locked until pickup finishes
          anim.vx = 0;
          anim.vy = 0;
          anim.ax = 0;
          anim.ay = 0;
          anim.speed = 0;
          anim.momentum = 0;
          anim.accelBias = 0;
          anim.walkBlend = 0;
          anim.strideAmp = 0;
          anim.isCoasting = false;
          this.npcWalking[cid] = false;

          const pickupStep = stepCharCrouchPickup(anim, dt);
          if (pickupStep.justGrasped && this.chapter === 1 && cid === 'adi') {
            const sp = this.computeSpatialAudio(pos.x);
            this.audio.playSpatialFx('sticks', -12.0, sp.pan, sp.atten, 0.04);
            this.triggerHaptic(10);
            if (this.fallingStick.active) {
              this.fallingStick.vy = -88;
              this.fallingStick.vx = (pos.x - 16 - this.fallingStick.x) * 1.45;
              this.fallingStick.rotVel = -2.4;
              this.fallingStick.settledT = 99;
            }
          }
          if (pickupStep.completed && this.chapter === 1 && cid === 'adi') {
            this.ch1StickPickupLock = 'none';
            this.completeCh1StickPickupReveal();
          }
        }
      }

      // Conversational animation energy when this character is speaking
      const isActiveSpeaker = cid === activeSpeakerCid;
      const targetTalk = isActiveSpeaker && (isTalkingNow || this.dialogue.length > 0)
        ? isTalkingNow
          ? 1.0
          : 0.28
        : 0.0;
      anim.talkEnergy = moveToward(anim.talkEnergy, targetTalk, (targetTalk > anim.talkEnergy ? 7.5 : 3.2) * dt);

      // Emphatic dialogue line with exclamation triggers a brief Ghost Trick 'shout' acting beat
      if (
        !this.spirit &&
        !this.reducedMotion &&
        isActiveSpeaker &&
        isTalkingNow &&
        this.dialogue.includes('！') &&
        !this.npcWalking[cid]
      ) {
        const shoutKey = `${this.chapter}|${cid}|${this.dialogue.slice(0, 18)}`;
        if (shoutKey !== this.lastShoutKey) {
          this.lastShoutKey = shoutKey;
          if (!this.npcReact[cid] || this.npcReact[cid].kind === 'alert') {
            this.npcReact[cid] = {
              t: 0,
              kind: 'shout',
              focusX: pos.x + anim.facing * 80,
              dirX: anim.facing,
            };
          }
          this.triggerCharDramaticPose(cid, 'dialogue-shout', {
            intensity: 1.22,
            duration: 1.25,
            dir: anim.facing,
          });
        }
      }

      // Advance the layered Character Micro-Action & Dramatic Pose Override state machine
      this.updateCharMicroActions(cid, anim, pos, dt, isActiveSpeaker, isTalkingNow);
      // Advance contextual subtle expression state switching (curious near props, wary/uneasy in shadow zones)
      this.updateCharExpressions(cid, anim, pos, dt, isActiveSpeaker && isTalkingNow);
    }

    // Coordinate ensemble speaker-listener gaze & quiet ambient peer eye-contact exchanges
    this.updateEnsembleSocialGaze(dt, activeSpeakerCid, isTalkingNow);

    // Smooth Spirit-Realm 120ms time-stasis damping & 140ms seamless inertia resume
    const stasisLocked = this.spirit && this.spiritTimeScale <= 0.001;
    const animDt = this.spirit ? dt * this.spiritTimeScale : dt * clamp(this.spiritTimeScale, 0.15, 1.0);

    // Proximity gaze tracking: head & eye bones automatically track nearby interactive points or NPCs
    // and smoothly perform a damped reset rotation back to neutral when leaving sightline/range
    if (!stasisLocked) {
      this.updateCharGazeTracking(animDt, activeSpeakerCid, isTalkingNow);
    }

    // Two-way physical coupling between Adi ('扶轿子') and the deity palanquin's wooden carrying poles
    this.updatePalanquinHoldCoupling(animDt, stasisLocked);

    // Step anatomical 2nd-order kinematic springs, 3-phase grounded turn pivot, & real-time Pelvis–Foot IK
    for (const [cid, pos] of Object.entries(this.npcPos)) {
      const anim = this.getNpcAnim(cid, pos.x, pos.y);
      // Calm baseline idle state: never overwrite `anim.gaze` springs with raw per-frame sine waves,
      // and keep `hemBreathFloat` at 0 unless an explicit 'hem-breathe' micro-action is active on a robed elder.
      const isIdleStage =
        !stasisLocked &&
        !this.reducedMotion &&
        !this.npcWalking[cid] &&
        anim.walkBlend < 0.12 &&
        !this.npcReact[cid] &&
        cid !== activeSpeakerCid;
      if (!stasisLocked && !this.reducedMotion) {
        // Non-linearly warped Perlin idle clock prevents uniform sinusoidal repetition across all characters
        const rateJitter = 1 + 0.14 * perlin1D((anim.idlePerlinClock ?? 0) * 0.21 + anim.idleSeed * 1.91);
        anim.idlePerlinClock = (anim.idlePerlinClock ?? 0) + animDt * clamp(rateJitter, 0.84, 1.16);
      }
      if (isIdleStage) {
        const profile = getCharRigProfile(cid);
        const idleNoise = sampleCharIdlePerlinOffset(
          anim.idlePerlinClock ?? this.livingClock,
          anim.idleSeed,
          anim.physiology?.breathWave ?? 0,
        );
        const idleSmooth = 1 - Math.exp(-3.6 * animDt);
        const styleAmp = profile.isElder ? 0.30 : 0.38;
        anim.idlePerlinTorsoX = lerp(anim.idlePerlinTorsoX ?? 0, idleNoise.torsoDriftX * styleAmp, idleSmooth);
        anim.idlePerlinHeadY = lerp(anim.idlePerlinHeadY ?? 0, idleNoise.headMicroY * 0.26, idleSmooth);
        anim.idlePerlinBreathMod = lerp(anim.idlePerlinBreathMod ?? 0, idleNoise.breathDepthMod, idleSmooth);
        if (anim.micro.idleKind === 'hem-breathe') {
          const targetHemFloat =
            profile.legStyle === 'long-robe'
              ? (0.44 + 0.10 * idleNoise.swell01) * clamp(anim.micro.idleBlend, 0, 1)
              : 0;
          anim.hemBreathFloat = lerp(anim.hemBreathFloat ?? 0, targetHemFloat, 1 - Math.exp(-4.5 * animDt));
        } else {
          anim.hemBreathFloat = lerp(anim.hemBreathFloat ?? 0, 0, 1 - Math.exp(-6.5 * animDt));
          if ((anim.hemBreathFloat ?? 0) < 0.005) anim.hemBreathFloat = 0;
        }
      } else if (!stasisLocked) {
        const decay = 1 - Math.exp(-6.5 * animDt);
        anim.idlePerlinTorsoX = lerp(anim.idlePerlinTorsoX ?? 0, 0, decay);
        anim.idlePerlinHeadY = lerp(anim.idlePerlinHeadY ?? 0, 0, decay);
        anim.idlePerlinBreathMod = lerp(anim.idlePerlinBreathMod ?? 0, 0, decay);
        anim.hemBreathFloat = lerp(anim.hemBreathFloat ?? 0, 0, decay);
        if ((anim.hemBreathFloat ?? 0) < 0.005) anim.hemBreathFloat = 0;
      }
      const b = this.sampleBreeze(pos.x, pos.y - 60, anim.idleSeed);
      const charOff = this.charGroundOffset(cid);
      const groundY =
        charOff !== null ? Math.min(this.groundBaselineY(pos.x) + charOff, 598) : pos.y + 72;
      const charBaseYAt = (fx: number) =>
        charOff !== null ? Math.min(this.groundBaselineY(fx) + charOff, 598) : pos.y + 72;
      stepCharKinematics(anim, cid, Math.max(0.0001, animDt), {
        spirit: stasisLocked,
        reducedMotion: this.reducedMotion,
        isActiveSpeaker: cid === activeSpeakerCid,
        isTalkingNow,
        dialogue: this.dialogue,
        dialogueShown: this.dialogueShown,
        react: this.npcReact[cid],
        breezeX: b.x,
        breezeTurb: b.turbulence,
        breezeFlutter: b.flutter,
        breezeGust: b.gust,
        worldX: pos.x,
        groundY,
        sampleGround: (footWorldX) => this.sampleGroundPerspectivePreset(footWorldX, charBaseYAt(footWorldX)),
        alertSourceX: this.npcAlertSourceX[cid],
      });
    }

    // Advance surface-material footstep ripples (stasis-damped cleanly when entering Spirit Realm)
    if (this.footstepRipples.length > 0) {
      const rippleRate = this.spirit ? lerp(0.18, 0.65, this.spiritTimeScale) : 1.0;
      let w = 0;
      for (let i = 0; i < this.footstepRipples.length; i++) {
        const r = this.footstepRipples[i];
        r.t += (dt * rippleRate) / 0.78;
        if (r.t < 1.0) this.footstepRipples[w++] = r;
      }
      this.footstepRipples.length = w;
    }
  }

  /**
   * Two-way physical coupling between Adi's palanquin-holding action ('扶轿子') and the deity palanquin:
   * - Enforces Adi's carrying-pole orientation toward the sedan immediately on arrival (including Spirit stasis).
   * - Drives a 2nd-order timber spring-damper (`palanquinHoldPhysics`) from Adi's arrival grip, `'steady-palanquin'`
   *   downward pole presses, living bearer breathing/weight-shift, and bell-shake excitation so the palanquin
   *   exhibits realistic vertical rise-and-fall (`起伏位移`) and subtle lever tilt.
   * - Feeds live pole heave & tilt at Adi's grip point back into Adi's upper-body/arm kinematics (`gripDy`/`gripDx`
   *   + `holdPalanquinBrace`) while Adi's soles stay 100% anchored on the ground.
   */
  private updatePalanquinHoldCoupling(dt: number, stasisLocked: boolean): void {
    const hp = this.palanquinHoldPhysics;
    const adiPos = this.npcPos.adi;
    const anim = adiPos ? this.getNpcAnim('adi', adiPos.x, adiPos.y) : null;
    const holdInfo = this.isAdiAtPalanquinPole(adiPos);
    const subDt = Math.min(Math.max(0.0001, dt), 0.033);

    // Couple Ayong's front carrying-pole bearer stance ('托稳前杠') when stationed beside the palanquin
    const ayPos = this.npcPos.ayong;
    const ayAnim = ayPos ? this.getNpcAnim('ayong', ayPos.x, ayPos.y) : null;
    if (ayPos && ayAnim && this.nodes.palanquin) {
      const palP = this.npos('palanquin');
      const ayDx = ayPos.x - palP.x;
      const ayAbsDx = Math.abs(ayDx);
      const ayAbsDy = Math.abs(ayPos.y - palP.y);
      const ayPoleDir: 1 | -1 = palP.x >= ayPos.x ? 1 : -1;
      const ayAtPole =
        !this.isCh1Aftermath() &&
        !(this.chapter === 1 && this.ch1CollapseBuriesAdi && this.ch1CollapseT >= 0) &&
        !this.npcWalking.ayong &&
        ayAnim.walkBlend < 0.22 &&
        ayAbsDx >= 66 &&
        ayAbsDx <= 156 &&
        ayAbsDy <= 72 &&
        ayAnim.turn.targetFacing === ayPoleDir;
      ayAnim.holdPalanquinDir = ayPoleDir;
      if (ayAtPole) {
        ayAnim.holdPalanquinBlend = stasisLocked || this.reducedMotion
          ? Math.max(ayAnim.holdPalanquinBlend ?? 0, 1.0)
          : lerp(ayAnim.holdPalanquinBlend ?? 0, 1.0, 1 - Math.exp(-7.5 * subDt));
        if (!stasisLocked && !this.reducedMotion) {
          const ayBraceTarget = clamp(Math.abs(hp.vy) * 0.018 + (hp.active ? hp.blend * 0.14 : 0), 0, 0.75);
          ayAnim.holdPalanquinBrace = lerp(ayAnim.holdPalanquinBrace ?? 0, ayBraceTarget, 1 - Math.exp(-8.5 * subDt));
        }
      } else if (!stasisLocked) {
        ayAnim.holdPalanquinBlend = lerp(ayAnim.holdPalanquinBlend ?? 0, 0, 1 - Math.exp(-8.5 * subDt));
        if ((ayAnim.holdPalanquinBlend ?? 0) < 0.008) ayAnim.holdPalanquinBlend = 0;
        ayAnim.holdPalanquinBrace = lerp(ayAnim.holdPalanquinBrace ?? 0, 0, 1 - Math.exp(-9.5 * subDt));
        if ((ayAnim.holdPalanquinBrace ?? 0) < 0.008) ayAnim.holdPalanquinBrace = 0;
      }
    }

    if (holdInfo.active && anim && adiPos && this.nodes.palanquin) {
      anim.holdPalanquinDir = holdInfo.poleDir;
      // Ensure Adi always faces the palanquin carrying pole rather than standing sideways or facing away
      if (stasisLocked || this.reducedMotion) {
        if (anim.turn.visualFacing !== holdInfo.poleDir || anim.facing !== holdInfo.poleDir) {
          anim.facing = holdInfo.poleDir;
          anim.facingVisual = holdInfo.poleDir;
          anim.turn.visualFacing = holdInfo.poleDir;
          anim.turn.targetFacing = holdInfo.poleDir;
          anim.turn.phase = 'none';
        }
        anim.holdPalanquinBlend = Math.max(anim.holdPalanquinBlend ?? 0, 1.0);
      } else {
        if (anim.turn.targetFacing !== holdInfo.poleDir) {
          requestCharFacing(anim, holdInfo.poleDir, { urgent: true, reducedMotion: this.reducedMotion });
        }
        anim.holdPalanquinBlend = lerp(anim.holdPalanquinBlend ?? 0, 1.0, 1 - Math.exp(-8.5 * subDt));
      }

      hp.active = true;
      hp.poleDir = holdInfo.poleDir;
      hp.poleSide = holdInfo.poleSide;
      hp.blend = clamp(anim.holdPalanquinBlend ?? 0, 0, 1);

      if (this.reducedMotion) {
        hp.dx = 0;
        hp.vx = 0;
        hp.dy = 0;
        hp.vy = 0;
        hp.rot = 0;
        hp.vrot = 0;
        hp.gripDx = 0;
        hp.gripDy = 0;
        anim.holdPalanquinBrace = 0;
        return;
      }

      const palPos = this.npos('palanquin');
      const isBellShaking = this.objAnimId === 'palanquin' && this.objAnimT >= 0 && this.objAnimT < 1;

      if (!stasisLocked) {
        // 1) Initial pole-grip engagement impulse when Adi takes hold of the carrying pole (vertical weight settle, zero horizontal sway kick)
        if (!hp.lastEngaged && hp.blend > 0.25) {
          hp.lastEngaged = true;
          hp.vy += 15.5;
          hp.vrot += hp.poleSide * 0.068;
          impulsePropKinetic(this.propKinetics, 'palanquin', 0.18, -hp.poleSide);
          if (anim.kinematics) {
            anim.kinematics.hipDrop.vel += 7.5;
            anim.kinematics.headNod.vel += 3.2;
          }
        }

        // 2) Continuous bearer breathing/weight-shift + active 'steady-palanquin' ('扶轿子') force coupling
        //    modulated by non-linear Perlin drift instead of uniform linear sine oscillation
        const stageT = (anim.idlePerlinClock ?? this.livingClock) + anim.idleSeed * 1.9;
        const poleWarp = perlin1D(stageT * 0.28 + 14.3) * 1.15;
        const polePerlin = perlin1D(stageT * 0.41 + 52.7);
        const breathWave = anim.physiology?.breathWave ?? Math.sin(stageT * 1.25 + poleWarp);
        let targetDy = (-0.50 * breathWave + 0.26 * (0.5 * Math.sin(stageT * 1.18 + poleWarp) + 0.5 * polePerlin)) * hp.blend;
        let targetRot = hp.poleSide * (-0.0032 * breathWave + 0.0020 * polePerlin) * hp.blend;
        let targetDx = -hp.poleSide * 0.04 * polePerlin * hp.blend;

        if (anim.micro.idleKind === 'steady-palanquin') {
          const it = clamp(anim.micro.idleT, 0, 1);
          const mb = clamp(anim.micro.idleBlend, 0, 1);
          if (it < 0.24) {
            const lift = Math.sin((it / 0.24) * Math.PI) * mb;
            targetDy -= 0.72 * lift;
            targetRot -= hp.poleSide * 0.0042 * lift;
          } else if (it < 0.76) {
            const pressU = (it - 0.24) / 0.52;
            const pressEnv = Math.sin(pressU * Math.PI) * mb;
            targetDy += 2.35 * pressEnv;
            targetRot += hp.poleSide * 0.0135 * pressEnv;
            targetDx += -hp.poleSide * 0.92 * pressEnv;
          }
          if (hp.lastPressSubStep === 0 && it >= 0.28) {
            hp.lastPressSubStep = 1;
            const impScale = Math.max(0.45, mb);
            hp.vy += 15.5 * impScale;
            hp.vrot += hp.poleSide * 0.072 * impScale;
            hp.vx += -hp.poleSide * 4.2 * impScale;
            impulsePropKinetic(this.propKinetics, 'palanquin', 0.18 * impScale, -hp.poleSide);
          } else if (hp.lastPressSubStep === 1 && it >= 0.58) {
            hp.lastPressSubStep = 2;
            const impScale = Math.max(0.4, mb);
            hp.vy -= 6.8 * impScale;
            hp.vrot -= hp.poleSide * 0.032 * impScale;
          }
        } else {
          hp.lastPressSubStep = 0;
        }

        // Sympathetic heave when the deity palanquin is shaken/rung while Adi steadies the pole
        if (isBellShaking) {
          const bellEnv = Math.max(0, 1 - this.objAnimT);
          hp.vy += Math.cos(this.objAnimT * Math.PI * 5.0) * 28.0 * bellEnv * subDt;
          hp.vrot += Math.sin(this.objAnimT * Math.PI * 4.0) * 0.14 * bellEnv * subDt;
        }

        // 3) Integrate 2nd-order timber spring-damper (natural rise-and-fall & lever rock)
        hp.vy += ((targetDy - hp.dy) * 70.56 - 8.4 * hp.vy) * subDt;
        hp.dy = clamp(hp.dy + hp.vy * subDt, -2.6, 3.4);

        hp.vrot += ((targetRot - hp.rot) * 60.84 - 7.8 * hp.vrot) * subDt;
        hp.rot = clamp(hp.rot + hp.vrot * subDt, -0.022, 0.022);

        hp.vx += ((targetDx - hp.dx) * 84.64 - 11.04 * hp.vx) * subDt;
        hp.dx = clamp(hp.dx + hp.vx * subDt, -1.8, 1.8);
      }

      // 4) Palanquin -> Adi reverse physical feedback at Adi's hand-grip coordinates
      const palKin = evaluatePropKineticTransform(
        'palanquin',
        palPos.x,
        this.livingClock,
        this.propKinetics.palanquin,
        this.reducedMotion,
        this.breeze,
        palPos.y,
      );
      const bellT = isBellShaking ? this.objAnimT : -1;
      const bellEnv = bellT >= 0 ? Math.max(0, 1 - bellT) : 0;
      const bellEnv2 = bellEnv * bellEnv;
      const legacyDx = bellT >= 0 ? Math.sin(bellT * Math.PI * 2.0) * bellEnv2 * 1.1 * 0.35 : 0;
      const legacyDy = bellT >= 0 ? Math.sin(bellT * Math.PI * 3.0) * bellEnv2 * 1.55 * 0.35 : 0;
      const legacyRot = bellT >= 0 ? Math.sin(bellT * Math.PI * 2.0) * bellEnv * 0.014 * 0.3 : 0;

      if (!stasisLocked) {
        const marchLoad = this.chapter === 8 ? this.ch6MarchSpeed * 0.45 : 0;
        const braceTarget = clamp(
          bellEnv * 0.92 + Math.abs(palKin.rot) * 26.0 + Math.abs(hp.vy) * 0.022 + marchLoad,
          0,
          1,
        );
        anim.holdPalanquinBrace = lerp(anim.holdPalanquinBrace ?? 0, braceTarget, 1 - Math.exp(-10.0 * subDt));
        if (anim.kinematics && (bellEnv > 0.1 || Math.abs(palKin.rot) > 0.004)) {
          anim.kinematics.hipDrop.vel += (bellEnv * 9.5 + Math.abs(palKin.rot) * 160.0) * subDt;
        }
      }

      hp.gripDy = clamp(
        hp.dy + palKin.dy + legacyDy + hp.poleSide * 88 * (hp.rot + palKin.rot + legacyRot),
        -3.0,
        4.2,
      );
      hp.gripDx = clamp((hp.dx + palKin.dx + legacyDx) * hp.poleDir, -2.2, 2.2);
    } else {
      hp.active = false;
      hp.lastEngaged = false;
      hp.lastPressSubStep = 0;
      if (anim && !stasisLocked) {
        anim.holdPalanquinBlend = lerp(anim.holdPalanquinBlend ?? 0, 0, 1 - Math.exp(-9.0 * subDt));
        if ((anim.holdPalanquinBlend ?? 0) < 0.008) anim.holdPalanquinBlend = 0;
        anim.holdPalanquinBrace = lerp(anim.holdPalanquinBrace ?? 0, 0, 1 - Math.exp(-10.0 * subDt));
        if ((anim.holdPalanquinBrace ?? 0) < 0.008) anim.holdPalanquinBrace = 0;
      }
      if (!stasisLocked) {
        const damp = Math.exp(-10.5 * subDt);
        hp.blend *= damp;
        hp.dx *= damp;
        hp.vx *= damp;
        hp.dy *= damp;
        hp.vy *= damp;
        hp.rot *= damp;
        hp.vrot *= damp;
        hp.gripDx *= damp;
        hp.gripDy *= damp;
        if (hp.blend < 0.004) this.resetPalanquinHoldPhysics();
      }
    }
  }

  /**
   * Coordinates ensemble social sightlines across all visible NPCs:
   * - Priority A: Wave-peer contagion glance (far witness looks at startled companion before snapping to prop)
   * - Priority B: Speaker-listener attentive gaze & subtle rhythmic nods during dialogue
   * - Priority C: Restrained ambient peer eye-contact exchange during calm exploration
   */
  private updateEnsembleSocialGaze(
    dt: number,
    activeSpeakerCid: string,
    isTalkingNow: boolean,
  ): void {
    const entries = Object.entries(this.npcPos);
    if (entries.length === 0) return;

    if (this.reducedMotion) {
      for (let i = 0; i < entries.length; i++) {
        const [cid, pos] = entries[i];
        const s = this.getNpcAnim(cid, pos.x, pos.y).social;
        s.mode = 'none';
        s.targetCid = '';
        s.weight = 0;
        s.nodAmp = 0;
        s.alertLift = 0;
        s.staggerDelay = 0;
        s.listenerEmpathy = 0;
        s.listenerBrace = 0;
        s.peerHoldLeft = 0;
      }
      return;
    }

    // Freeze exact gaze posture cleanly once Spirit-Realm stasis has settled
    if (this.spirit && this.spiritTimeScale <= 0.001) return;

    const speakerPos = activeSpeakerCid ? this.npcPos[activeSpeakerCid] : undefined;
    const speakerAnim = activeSpeakerCid ? this.npcAnim[activeSpeakerCid] : undefined;
    const hasExclaim = this.dialogue.includes('！') || this.dialogue.includes('!');
    const speakerExclaim = (isTalkingNow || this.dialogue.length > 0) && hasExclaim;
    const speakerQuestion = isTalkingNow && (this.dialogue.includes('？') || this.dialogue.includes('?'));
    const speakerEmphasis = speakerAnim ? clamp(speakerAnim.speech.emphasisPulse, 0, 1) : 0;
    const exploreActive =
      this.phase === 'explore' || this.phase === 'tutorial' || this.phase === 'playing';

    for (let i = 0; i < entries.length; i++) {
      const [cid, pos] = entries[i];
      const anim = this.getNpcAnim(cid, pos.x, pos.y);
      const s = anim.social;

      const isBusy =
        Boolean(this.npcWalking[cid]) ||
        anim.locomotionState === 'crouch-pickup' ||
        anim.walkBlend > 0.24 ||
        anim.micro.overrideKind !== 'none' ||
        cid === activeSpeakerCid;

      if (isBusy) {
        if (s.mode !== 'none') {
          s.mode = 'none';
          s.targetCid = '';
          s.peerHoldLeft = 0;
          s.staggerDelay = 0;
        }
        s.weight = lerp(s.weight, 0, 1 - Math.exp(-9.0 * dt));
        s.nodAmp = lerp(s.nodAmp, 0, 1 - Math.exp(-8.0 * dt));
        s.alertLift = lerp(s.alertLift, 0, 1 - Math.exp(-7.0 * dt));
        s.listenerEmpathy = lerp(s.listenerEmpathy, 0, 1 - Math.exp(-8.0 * dt));
        s.listenerBrace = lerp(s.listenerBrace, 0, 1 - Math.exp(-8.0 * dt));
        continue;
      }

      // Priority A: Active wave-peer contagion glance (short ~0.34s beat before snapping to prop)
      if (s.mode === 'wave-peer') {
        s.peerHoldLeft = Math.max(0, s.peerHoldLeft - dt);
        const targetPos = s.targetCid ? this.npcPos[s.targetCid] : undefined;
        if (s.peerHoldLeft > 0 && targetPos) {
          const worldDir: 1 | -1 = targetPos.x >= pos.x ? 1 : -1;
          s.dir = worldDir === anim.facing ? 1 : -1;
          s.weight = lerp(s.weight, 1.0, 1 - Math.exp(-13.0 * dt));
          s.nodAmp = lerp(s.nodAmp, 0, 1 - Math.exp(-9.0 * dt));
          s.alertLift = lerp(s.alertLift, 0.72, 1 - Math.exp(-10.0 * dt));
          s.listenerEmpathy = lerp(s.listenerEmpathy, 0, 1 - Math.exp(-9.0 * dt));
          s.listenerBrace = lerp(s.listenerBrace, 0.55, 1 - Math.exp(-9.0 * dt));
          continue;
        }
        s.mode = 'none';
        s.targetCid = '';
      }

      // Priority B: Distance-staggered speaker-listener gaze & punctuation-coupled empathetic micro-responses
      if (
        speakerPos &&
        activeSpeakerCid !== '' &&
        activeSpeakerCid !== cid &&
        (isTalkingNow || this.dialogue.length > 0)
      ) {
        const dSpeak = dist(pos, speakerPos);
        if (dSpeak >= 20 && dSpeak <= 580) {
          const enteringListen = s.mode !== 'listen' || s.targetCid !== activeSpeakerCid;
          if (enteringListen) {
            // Closer companions turn immediately; farther bystanders turn 0.10..0.34s later for natural ensemble rhythm
            s.staggerDelay = clamp((dSpeak - 85) / 1450, 0, 0.34);
          }
          s.mode = 'listen';
          s.targetCid = activeSpeakerCid;
          const worldDir: 1 | -1 = speakerPos.x >= pos.x ? 1 : -1;
          s.dir = worldDir === anim.facing ? 1 : -1;

          if (s.staggerDelay > 0) {
            s.staggerDelay = Math.max(0, s.staggerDelay - dt);
            continue;
          }

          const targetWeight = isTalkingNow ? 0.96 : 0.64;
          s.weight = lerp(s.weight, targetWeight, 1 - Math.exp(-6.0 * dt));
          if (isTalkingNow) {
            s.nodPhase += dt * (2.45 + (anim.idleSeed % 0.55));
            s.nodAmp = lerp(s.nodAmp, speakerExclaim ? 0.35 : 0.72, 1 - Math.exp(-4.2 * dt));
          } else {
            s.nodAmp = lerp(s.nodAmp, 0.08, 1 - Math.exp(-4.5 * dt));
          }
          s.alertLift = lerp(s.alertLift, speakerExclaim ? 0.85 : 0, 1 - Math.exp(-8.5 * dt));

          // Empathetic listener micro-nod on calm/inquisitive clause emphasis; guarded shoulder brace on exclamation/tension
          const isWaryListener = anim.expression.kind === 'wary' || anim.expression.kind === 'uneasy';
          const targetEmpathy =
            !speakerExclaim && isTalkingNow
              ? clamp(speakerEmphasis * (speakerQuestion ? 0.78 : 0.62), 0, 0.85)
              : 0;
          const targetBrace = speakerExclaim ? (isWaryListener ? 0.88 : 0.62) : isWaryListener ? 0.28 : 0;
          s.listenerEmpathy = lerp(s.listenerEmpathy, targetEmpathy, 1 - Math.exp(-5.5 * dt));
          s.listenerBrace = lerp(s.listenerBrace, targetBrace, 1 - Math.exp(-6.5 * dt));
          continue;
        }
      }

      // Exit listener mode gracefully if dialogue ended or speaker moved away
      if (s.mode === 'listen') {
        s.mode = 'none';
        s.targetCid = '';
        s.staggerDelay = 0;
        s.peerCooldown = Math.max(s.peerCooldown, 1.8);
      }

      // Priority C: Quiet ambient peer eye-contact exchange during calm exploration
      if (exploreActive && !this.npcReact[cid]) {
        if (s.mode === 'peer-glance') {
          s.peerHoldLeft = Math.max(0, s.peerHoldLeft - dt);
          const targetPos = s.targetCid ? this.npcPos[s.targetCid] : undefined;
          if (s.peerHoldLeft > 0 && targetPos && !this.npcWalking[s.targetCid]) {
            const worldDir: 1 | -1 = targetPos.x >= pos.x ? 1 : -1;
            s.dir = worldDir === anim.facing ? 1 : -1;
            s.weight = lerp(s.weight, 0.86, 1 - Math.exp(-5.0 * dt));
            s.nodAmp = lerp(s.nodAmp, 0, 1 - Math.exp(-6.0 * dt));
            s.alertLift = lerp(s.alertLift, 0, 1 - Math.exp(-7.0 * dt));
            continue;
          }
          s.mode = 'none';
          s.targetCid = '';
          s.peerCooldown = 4.4 + nextMicroRand(anim.micro) * 4.8;
        } else {
          s.peerCooldown -= dt;
          if (s.peerCooldown <= 0 && anim.expression.kind !== 'uneasy') {
            let bestPeer: { cid: string; pos: Vec2; d: number } | null = null;
            for (let j = 0; j < entries.length; j++) {
              const [otherCid, otherPos] = entries[j];
              if (otherCid === cid || this.npcWalking[otherCid]) continue;
              const otherAnim = this.getNpcAnim(otherCid, otherPos.x, otherPos.y);
              if (otherAnim.walkBlend > 0.24 || otherAnim.micro.overrideKind !== 'none') continue;
              const d = dist(pos, otherPos);
              if (d < 78 || d > 460) continue;
              if (!bestPeer || d < bestPeer.d) {
                bestPeer = { cid: otherCid, pos: otherPos, d };
              }
            }
            if (bestPeer) {
              const worldDir: 1 | -1 = bestPeer.pos.x >= pos.x ? 1 : -1;
              s.mode = 'peer-glance';
              s.targetCid = bestPeer.cid;
              s.dir = worldDir === anim.facing ? 1 : -1;
              s.peerHoldLeft = 1.9 + nextMicroRand(anim.micro) * 0.9;
              s.weight = Math.max(s.weight, 0.14);

              // Subtly cue the target peer to return a quiet glance if they are currently calm
              const targetAnim = this.getNpcAnim(bestPeer.cid, bestPeer.pos.x, bestPeer.pos.y);
              if (
                targetAnim.social.mode === 'none' &&
                !this.npcReact[bestPeer.cid] &&
                targetAnim.expression.kind !== 'uneasy'
              ) {
                const backDir: 1 | -1 = pos.x >= bestPeer.pos.x ? 1 : -1;
                targetAnim.social.mode = 'peer-glance';
                targetAnim.social.targetCid = cid;
                targetAnim.social.dir = backDir === targetAnim.facing ? 1 : -1;
                targetAnim.social.peerHoldLeft = 1.45 + nextMicroRand(targetAnim.micro) * 0.65;
                targetAnim.social.peerCooldown = 5.2;
              }
              continue;
            }
            s.peerCooldown = 2.6 + nextMicroRand(anim.micro) * 2.4;
          }
        }
      }

      // Smooth dissolve back to calm neutral when no social gaze mode is active
      s.weight = lerp(s.weight, 0, 1 - Math.exp(-6.5 * dt));
      s.nodAmp = lerp(s.nodAmp, 0, 1 - Math.exp(-6.5 * dt));
      s.alertLift = lerp(s.alertLift, 0, 1 - Math.exp(-7.0 * dt));
      s.listenerEmpathy = lerp(s.listenerEmpathy, 0, 1 - Math.exp(-7.0 * dt));
      s.listenerBrace = lerp(s.listenerBrace, 0, 1 - Math.exp(-7.0 * dt));
    }
  }

  /** Returns the character's layered micro-action & dramatic pose override state */
  public getCharMicroAction(cid: string): CharMicroActionState {
    return this.getNpcAnim(cid).micro;
  }

  /** Returns the character's contextual subtle expression & pose-frame sequence state */
  public getCharExpression(cid: string): CharExpressionState {
    return this.getNpcAnim(cid).expression;
  }

  /** Returns the character's ensemble social gaze & speaker-listener coordination state */
  public getCharSocialGaze(cid: string): CharSocialGazeState {
    return this.getNpcAnim(cid).social;
  }

  /** Returns the character's 2nd-order anatomical kinematic spring channels */
  public getCharKinematics(cid: string): CharKinematicsState {
    return this.getNpcAnim(cid).kinematics;
  }

  /** Returns the character's 3-phase grounded turn pivot state */
  public getCharTurnState(cid: string): CharTurnState {
    return this.getNpcAnim(cid).turn;
  }

  /** Returns the character's heartbeat-coupled cardiorespiratory physiology state */
  public getCharPhysiology(cid: string): CharPhysiologyState {
    return this.getNpcAnim(cid).physiology;
  }

  /** Returns the character's 3-layer biomechanical walking coordinates (Legs, Pelvis, Torso CoG) */
  public getCharGaitRig(cid: string): CharGaitRigState {
    return this.getNpcAnim(cid).gait;
  }

  /** Returns the character's cadence-coupled CoG sway-compensation state (upper-body tilt, pelvis height & Head->Ankle gravity chain) */
  public getCharCogCompensation(cid: string): CharCogCompensationState {
    return this.getNpcAnim(cid).cogComp;
  }

  /** Returns the character's directional upper-body/hand prop-reach state */
  public getCharInteractReach(cid: string): CharInteractReachState {
    return this.getNpcAnim(cid).reach;
  }

  /** Triggers a restrained directional upper-body reach & weight counterbalance toward a world prop */
  public triggerCharInteractReach(
    cid: string,
    targetX: number,
    targetY: number,
    kind: CharInteractReachKind = 'touch',
    duration = 0.78,
  ): void {
    if (this.reducedMotion) return;
    const pos = this.npcPos[cid];
    if (!pos) return;
    const anim = this.getNpcAnim(cid, pos.x, pos.y);
    const dx = targetX - pos.x;
    const dy = targetY - (pos.y - 54);
    const localDirX = dx === 0 ? 1 : Math.sign(dx) * anim.facing;
    const dirY = clamp(dy / 90, -1, 1);
    triggerCharInteractReach(anim.reach, localDirX, dirY, kind, duration);
  }

  /** Triggers a restrained, critically-damped cinematic camera push-in toward a causal focus point */
  public triggerCameraFocus(worldX: number, worldY: number, zoomBoost = 0.03, duration = 1.35): void {
    if (this.reducedMotion) return;
    this.camZoomAnchor = vec2(clamp(worldX - this.camX, 160, 1120), clamp(worldY, 140, 560));
    this.camFocusZoom = clamp(zoomBoost, 0.008, 0.042);
    this.camFocusTimer = clamp(duration, 0.4, 2.4);
  }

  /**
   * Proximity gaze-tracking controller for all visible characters in the scene:
   * - Continuously evaluates nearby interactive points (`this.nodes`) and peer NPCs (`this.npcPos`)
   *   with distance hysteresis, forward viewing-cone affinity, and ensemble salience weighting.
   * - Drives two-bone Eye-Leads-Head skeletal tracking (`anim.gaze`) toward the selected target.
   * - Smoothly disengages and performs a damped reset rotation back to neutral when leaving range/cone.
   */
  private updateCharGazeTracking(
    dt: number,
    activeSpeakerCid: string,
    isTalkingNow: boolean,
  ): void {
    const entries = Object.entries(this.npcPos);
    if (entries.length === 0) return;

    if (this.reducedMotion) {
      for (let i = 0; i < entries.length; i++) {
        const [cid, pos] = entries[i];
        resetCharGazeTrack(this.getNpcAnim(cid, pos.x, pos.y).gaze);
      }
      return;
    }

    // Freeze exact head & eye gaze posture cleanly in Spirit Realm (time stopped)
    if (this.spirit) return;

    const recentActIds = new Set<string>();
    for (let i = 0; i < this.activeActFx.length; i++) {
      recentActIds.add(this.activeActFx[i].id);
    }

    const nodeIds = Object.keys(this.nodes);
    const ritualIds = new Set<string>([
      'drum',
      'lot',
      'incense',
      'candle',
      'horse',
      'sedan',
      'umbrella',
      'flag',
      'bell',
      'ledger',
      'shrine',
      'riverlamp',
      'everlamp',
      'paperfig',
      'palanquin',
      'lantern',
    ]);

    for (let i = 0; i < entries.length; i++) {
      const [cid, pos] = entries[i];
      const anim = this.getNpcAnim(cid, pos.x, pos.y);
      const gaze = anim.gaze;
      const visualFacing: 1 | -1 = anim.turn ? anim.turn.visualFacing : anim.facing;
      const eyeY = pos.y - 102;
      const isWalking = Boolean(this.npcWalking[cid]) || anim.walkBlend > 0.20;
      const isStoppingOrTurning =
        anim.locomotionState === 'stopping' ||
        (anim.stopSettle ?? 0) > 0.08 ||
        (anim.turn && anim.turn.phase !== 'none');

      if (gaze.dwellTimer > 0) {
        gaze.dwellTimer = Math.max(0, gaze.dwellTimer - dt);
      }

      let chosen: {
        kind: CharGazeTargetKind;
        id: string;
        x: number;
        y: number;
        score: number;
      } | null = null;

      // Priority 0: Explicit manual / scripted gaze target override (if active and valid)
      if (gaze.manualKind !== 'none' && gaze.manualId !== '' && gaze.manualHoldLeft > 0) {
        gaze.manualHoldLeft = Math.max(0, gaze.manualHoldLeft - dt);
        if (gaze.manualKind === 'npc' && this.npcPos[gaze.manualId]) {
          const tp = this.npcPos[gaze.manualId];
          chosen = { kind: 'npc', id: gaze.manualId, x: tp.x, y: tp.y - 102, score: 10 };
        } else if (gaze.manualKind === 'node' && this.nodes[gaze.manualId]) {
          const tp = this.npos(gaze.manualId);
          chosen = { kind: 'node', id: gaze.manualId, x: tp.x, y: tp.y - 24, score: 10 };
        } else {
          gaze.manualKind = 'none';
          gaze.manualId = '';
          gaze.manualHoldLeft = 0;
        }
      } else if (gaze.manualKind !== 'none') {
        gaze.manualKind = 'none';
        gaze.manualId = '';
        gaze.manualHoldLeft = 0;
      }

      if (!chosen && !isStoppingOrTurning) {
        let bestCandidate: {
          kind: CharGazeTargetKind;
          id: string;
          x: number;
          y: number;
          score: number;
        } | null = null;

        // Candidate Pool A: Nearby peer NPCs (group realism, speaker attention, close companions)
        for (let j = 0; j < entries.length; j++) {
          const [otherCid, otherPos] = entries[j];
          if (otherCid === cid) continue;
          const dxWorld = otherPos.x - pos.x;
          const dyWorld = (otherPos.y - pos.y) * 0.65;
          const d = Math.hypot(dxWorld, dyWorld);
          if (d < 14) continue;

          const isSpeaker = otherCid === activeSpeakerCid && (isTalkingNow || this.dialogue.length > 0);
          const isSameTarget = gaze.active && gaze.targetKind === 'npc' && gaze.targetId === otherCid;
          const baseRadius = isSpeaker ? 360 : 255;
          const maxRadius = isSameTarget ? baseRadius + 45 : baseRadius;
          if (d > maxRadius) continue;

          const localDx = dxWorld * visualFacing;
          // Respect natural forward sightline (never twist head/shoulders backward toward peers behind the character's back)
          const rearCutoff = isSpeaker ? -180 : -12;
          if (localDx < rearCutoff) continue;

          const closeness = clamp(1 - d / maxRadius, 0, 1);
          const forwardAffinity = localDx >= 0 ? 0.24 : -0.14;
          const speakerBoost = isSpeaker ? (isTalkingNow ? 0.62 : 0.36) : 0;
          const socialBoost =
            anim.social.targetCid === otherCid && anim.social.mode !== 'none' ? 0.22 : 0;
          const stickyBoost = isSameTarget ? 0.14 : 0;
          const score = closeness * 0.88 + forwardAffinity + speakerBoost + socialBoost + stickyBoost;

          if (score > 0.22 && (!bestCandidate || score > bestCandidate.score)) {
            bestCandidate = {
              kind: 'npc',
              id: otherCid,
              x: otherPos.x,
              y: otherPos.y - 102,
              score,
            };
          }
        }

        // Candidate Pool B: Nearby specific interactive points (`this.nodes`)
        for (let j = 0; j < nodeIds.length; j++) {
          const id = nodeIds[j];
          if (!this.nodes[id]) continue;
          const p = this.npos(id);
          const dxWorld = p.x - pos.x;
          const dyWorld = (p.y - pos.y) * 0.62;
          const d = Math.hypot(dxWorld, dyWorld);
          if (d < 14) continue;

          // Living NPCs react to audible/visible world events (`isRecentAct`) and close ritual focal props,
          // NEVER to the player's invisible cursor hover (`this.hoverId`) or unseen spirit vessel (`this.current`)!
          const isRecentAct = recentActIds.has(id);
          const isSameTarget = gaze.active && gaze.targetKind === 'node' && gaze.targetId === id;
          const baseRadius = isRecentAct ? 265 : 185;
          const maxRadius = isSameTarget ? baseRadius + 35 : baseRadius;
          if (d > maxRadius) continue;

          const localDx = dxWorld * visualFacing;
          const rearCutoff = isRecentAct ? -140 : isWalking ? 0 : -12;
          if (localDx < rearCutoff) continue;

          const closeness = clamp(1 - d / maxRadius, 0, 1);
          const forwardAffinity = localDx >= 0 ? 0.20 : -0.14;
          const ritualBoost = ritualIds.has(id) ? 0.16 : 0.04;
          const activeBoost = isRecentAct ? 0.52 : 0;
          const stickyBoost = isSameTarget ? 0.14 : 0;
          const score = closeness * 0.80 + forwardAffinity + ritualBoost + activeBoost + stickyBoost;

          if (score > 0.38 && (!bestCandidate || score > bestCandidate.score)) {
            bestCandidate = {
              kind: 'node',
              id,
              x: p.x,
              y: p.y - 24,
              score,
            };
          }
        }

        // Dwell hysteresis prevents noisy ping-pong switching between nearly equidistant targets
        if (
          bestCandidate &&
          gaze.active &&
          (bestCandidate.kind !== gaze.targetKind || bestCandidate.id !== gaze.targetId) &&
          gaze.dwellTimer > 0 &&
          bestCandidate.score < 1.15
        ) {
          // Keep current target if it is still valid inside the release radius
          if (gaze.targetKind === 'npc' && this.npcPos[gaze.targetId]) {
            const tp = this.npcPos[gaze.targetId];
            if (Math.hypot(tp.x - pos.x, (tp.y - pos.y) * 0.65) <= 305) {
              chosen = { kind: 'npc', id: gaze.targetId, x: tp.x, y: tp.y - 102, score: bestCandidate.score };
            }
          } else if (gaze.targetKind === 'node' && this.nodes[gaze.targetId]) {
            const tp = this.npos(gaze.targetId);
            if (Math.hypot(tp.x - pos.x, (tp.y - pos.y) * 0.62) <= 285) {
              chosen = { kind: 'node', id: gaze.targetId, x: tp.x, y: tp.y - 24, score: bestCandidate.score };
            }
          }
        }

        if (!chosen) {
          chosen = bestCandidate;
        }
      }

      if (chosen) {
        const isSwitch = !gaze.active || gaze.targetKind !== chosen.kind || gaze.targetId !== chosen.id;
        if (isSwitch) {
          gaze.dwellTimer = 0.42;
        }
        gaze.active = true;
        gaze.targetKind = chosen.kind;
        gaze.targetId = chosen.id;
        gaze.targetX = chosen.x;
        gaze.targetY = chosen.y;
        gaze.releaseGrace = 0.16;

        // Convert world vector into character-local horizontal azimuth & vertical elevation
        const localDx = (chosen.x - pos.x) * visualFacing;
        const dy = chosen.y - eyeY;
        gaze.desiredYaw = clamp(Math.atan2(localDx, 185), -0.62, 0.62);
        gaze.desiredPitch = clamp(Math.atan2(dy, Math.hypot(localDx, 110)), -0.38, 0.42);
      } else if (gaze.active && gaze.releaseGrace > 0) {
        // Brief visual grace window before starting smooth return-to-neutral rotation
        gaze.releaseGrace = Math.max(0, gaze.releaseGrace - dt);
      } else {
        // Disengage cleanly -> stepCharGazeTrack smoothly rotates eyes & head back to neutral (0, 0)!
        gaze.active = false;
        gaze.targetKind = 'none';
        gaze.targetId = '';
        gaze.desiredYaw = 0;
        gaze.desiredPitch = 0;
        gaze.releaseGrace = 0;
      }

      const suppressWeight = clamp(
        anim.micro.overrideWeight * 0.85 + (anim.turn.phase === 'anticipate' ? 0.65 : 0),
        0,
        1,
      );
      stepCharGazeTrack(gaze, cid, dt, {
        spirit: this.spirit,
        reducedMotion: this.reducedMotion,
        suppressWeight,
      });
    }
  }

  /** Returns the character's head–shoulder skeletal constraint state (coupled shoulder rotation + cervical clamp) */
  public getCharHeadShoulderConstraint(cid: string): CharHeadShoulderConstraintState {
    return this.getNpcAnim(cid).headShoulder;
  }

  /** Returns the character's proximity gaze-tracking state (head & eye bone angles + tracked target) */
  public getCharGazeTrack(cid: string): CharGazeTrackState {
    return this.getNpcAnim(cid).gaze;
  }

  /**
   * Explicitly directs a character's head & eye gaze tracker toward a specific interactive point ('node')
   * or peer ('npc') for `holdDuration` seconds (defaults to 2.5s).
   */
  public setCharGazeTarget(
    cid: string,
    target: { kind: Exclude<CharGazeTargetKind, 'none'>; id: string; holdDuration?: number },
  ): void {
    const pos = this.npcPos[cid];
    const anim = this.getNpcAnim(cid, pos?.x, pos?.y);
    anim.gaze.manualKind = target.kind;
    anim.gaze.manualId = target.id;
    anim.gaze.manualHoldLeft = Math.max(0.15, target.holdDuration ?? 2.5);
  }

  /** Clears any manual gaze target override so the character smoothly returns to automatic tracking or neutral */
  public clearCharGazeTarget(cid: string): void {
    const pos = this.npcPos[cid];
    const anim = this.getNpcAnim(cid, pos?.x, pos?.y);
    anim.gaze.manualKind = 'none';
    anim.gaze.manualId = '';
    anim.gaze.manualHoldLeft = 0;
    anim.gaze.releaseGrace = 0;
  }

  /**
   * Explicitly switches a character's subtle expression state ('neutral' | 'curious' | 'wary' | 'uneasy')
   * and starts its multi-frame theatrical pose sequence from frame 0.
   */
  public setCharExpression(
    cid: string,
    kind: CharExpressionKind,
    opts: { focusNodeId?: string; focusDir?: 1 | -1; holdDuration?: number; shadowFactor?: number } = {},
  ): void {
    const pos = this.npcPos[cid];
    const anim = this.getNpcAnim(cid, pos?.x, pos?.y);
    const expr = anim.expression;
    if (expr.kind !== kind) {
      expr.prevKind = expr.kind;
      expr.kind = kind;
      expr.frameIndex = 0;
      expr.frameT = 0;
      expr.cycleCount = 0;
      expr.frameLabel = kind === 'neutral' ? 'neutral' : `${kind}-enter`;
      if (kind !== 'neutral') {
        expr.blend = Math.max(expr.blend, 0.18);
      }
    }
    if (opts.focusNodeId !== undefined) expr.focusNodeId = opts.focusNodeId;
    if (opts.focusDir !== undefined) expr.focusDir = opts.focusDir;
    if (opts.shadowFactor !== undefined) expr.shadowFactor = clamp(opts.shadowFactor, 0, 1);
    expr.holdTimer = 0.65;
    expr.manualHoldLeft = opts.holdDuration ?? (kind === 'neutral' ? 0 : 2.6);
  }

  /**
   * Evaluates nocturnal shadow immersion [0..1] at any world coordinate across Chapters 1-6,
   * combining warm scene lights (lanterns, candles, censers, shop windows, everlamp) with
   * architectural shadow pockets (eaves, dark alleys, misty reeds, active ghost fog).
   */
  public sampleShadowFactor(worldX: number, worldY = 470): number {
    // Dawn sunlight in Chapter 8 finale clears all night shadows
    if (this.chapter === 8 && this.seg6 === 6 && Boolean(this.flags.update1) && !this.spirit) {
      return 0;
    }

    const lights: Array<{ x: number; y: number; radius: number; power: number }> = [];
    const addNodeLight = (id: string, radius: number, power: number, dy = -20) => {
      if (!this.nodes[id]) return;
      const p = this.npos(id);
      lights.push({ x: p.x, y: p.y + dy, radius, power });
    };

    let pocketShadow = 0;
    const addShadowBand = (x0: number, x1: number, peak: number) => {
      const feather = 68;
      if (worldX <= x0 - feather || worldX >= x1 + feather) return;
      const inLeft = clamp((worldX - (x0 - feather)) / feather, 0, 1);
      const inRight = clamp((x1 + feather - worldX) / feather, 0, 1);
      const env = Math.min(inLeft, inRight);
      pocketShadow = Math.max(pocketShadow, peak * env * env * (3 - 2 * env));
    };

    const stage = this.visualStage();
    if (stage === 1) {
      addNodeLight('lantern', 330, 1.15, -20);
      addNodeLight('candle', 280, 1.02, -35);
      addNodeLight('incense', 215, 0.72, -45);
      lights.push({ x: 152, y: 205, radius: 280, power: 0.9 });
      lights.push({ x: 420, y: 310, radius: 290, power: 0.88 });
      addShadowBand(625, 835, 0.62);
      addShadowBand(1110, 1280, 0.72);
    } else if (stage === 2) {
      addNodeLight('lampstand', 310, 1.14, -24);
      addNodeLight('censer', 230, 0.8, -32);
      lights.push({ x: 540, y: 320, radius: 290, power: 0.88 });
      lights.push({ x: 860, y: 320, radius: 290, power: 0.88 });
      lights.push({ x: 1820, y: 230, radius: 265, power: 0.78 });
      lights.push({ x: 2050, y: 240, radius: 265, power: 0.78 });
      lights.push({ x: 2275, y: 205, radius: 265, power: 0.78 });
      addShadowBand(0, 260, 0.68);
      addShadowBand(1110, 1610, 0.78);
      addShadowBand(2370, 2720, 0.74);
    } else if (stage === 3) {
      addNodeLight('hallcenser', 265, 0.96, -36);
      addNodeLight('oldcenser', 195, 0.72, -35);
      lights.push({ x: 128, y: 175, radius: 330, power: 1.02 });
      lights.push({ x: 652, y: 195, radius: 345, power: 1.06 });
      lights.push({ x: 1205, y: 365, radius: 255, power: 0.76 });
      addShadowBand(320, 480, 0.66);
      addShadowBand(880, 1080, 0.74);
    } else if (stage === 4) {
      addNodeLight('shrine', 240, 0.88, 16);
      addNodeLight('lampstand', 295, 1.08, -18);
      addNodeLight('riverlamp', 285, 1.04, 6);
      lights.push({ x: 375, y: 382, radius: 210, power: 0.7 });
      addShadowBand(0, 240, 0.70);
      addShadowBand(520, 770, 0.66);
      addShadowBand(1040, 1340, 0.76);
      if (this.chapter === 4 && this.bmActive && this.nodes.paperfig) {
        const pf = this.npos('paperfig');
        const d = Math.hypot(worldX - pf.x, (worldY - pf.y) * 0.55);
        if (d < 220) {
          pocketShadow = Math.max(pocketShadow, (1 - d / 220) * 0.88);
        }
      }
    } else if (stage === 5) {
      const frac =
        this.chapter === 5
          ? clamp(this.remaining / CH5_SEG_DUR[Math.max(0, this.seg5 - 1)], 0.18, 1)
          : clamp(this.remaining / CH6_DUAL_DUR, 0.35, 1);
      addNodeLight('everlamp', 290, 0.44 + 0.78 * frac, -10);
      addNodeLight('candle', 250, 0.92, -16);
      addNodeLight('porridge', 265, this.chapter === 5 && this.seg5 === 3 ? 0.96 : 0.64, 4);
      const vigilDark = lerp(0.78, 0.46, frac);
      addShadowBand(0, 320, vigilDark);
      addShadowBand(760, 1280, vigilDark + 0.08);
      if (this.chapter === 5 && this.opp5Pos && this.nodes[this.opp5Pos]) {
        const op = this.npos(this.opp5Pos);
        const d = Math.hypot(worldX - op.x, (worldY - op.y) * 0.55);
        if (d < 195) {
          pocketShadow = Math.max(pocketShadow, (1 - d / 195) * 0.84);
        }
      }
    } else if (stage === 6) {
      addNodeLight('everlamp', 295, 1.04, -10);
      addNodeLight('lampstand', 295, 1.04, -24);
      addNodeLight('censer', 225, 0.78, -24);
      lights.push({ x: 1580, y: 260, radius: 295, power: 0.82 });
      lights.push({ x: 1745, y: 265, radius: 295, power: 0.80 });
      lights.push({ x: 1585, y: 415, radius: 245, power: 0.72 });
      addShadowBand(760, 1360, 0.74);
      addShadowBand(2040, 2720, 0.70);
      if (this.fog6 && this.nodes[this.fog6]) {
        const fp = this.npos(this.fog6);
        const d = Math.hypot(worldX - fp.x, (worldY - fp.y) * 0.55);
        if (d < 240) {
          pocketShadow = Math.max(pocketShadow, (1 - d / 240) * 0.94);
        }
      }
    }

    let warmLight = 0;
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      // Overhead lanterns project downward onto the courtyard/street walking plane
      const effR = l.radius * 1.18;
      const dx = l.x - worldX;
      const dy = (l.y - worldY) * 0.34;
      const d = Math.hypot(dx, dy);
      if (d >= effR) continue;
      const falloff = 1 - d / effR;
      warmLight += Math.pow(falloff, 1.55) * l.power;
    }

    // Dynamic transient illumination from compound Trick flashes (firecrackers, lanterns, candles)
    warmLight += sampleActLightBoost(this.compoundFx, worldX, worldY) * 1.15;

    // Darkness derived from distance to warm light pools, boosted by architectural shadow pockets
    const darknessFromLights = clamp(0.84 - warmLight * 1.12, 0, 0.84);
    return clamp(Math.max(darknessFromLights, pocketShadow * (1 - clamp(warmLight * 0.45, 0, 0.62))), 0, 1);
  }

  /**
   * Locates the most intriguing nearby scene prop around a character during exploration,
   * driving contextual 'curious' head-turn pose sequences (prioritizing ritual props and
   * recently possessed/hovered/disturbed objects).
   */
  public getCuriousPropForChar(
    cid: string,
    posOverride?: Vec2,
  ): { id: string; x: number; y: number; dist: number; curiosityLevel: number; uncanny: boolean } | null {
    const pos = posOverride ?? this.npcPos[cid];
    if (!pos) return null;

    const recentActIds = new Set<string>();
    for (let i = 0; i < this.activeActFx.length; i++) {
      recentActIds.add(this.activeActFx[i].id);
    }

    let best: { id: string; x: number; y: number; dist: number; curiosityLevel: number; uncanny: boolean; score: number } | null =
      null;

    for (const id of Object.keys(this.nodes)) {
      const n = this.nodes[id];
      if (!n) continue;
      const p = this.npos(id);
      const dx = p.x - pos.x;
      const dy = (p.y - pos.y) * 0.62;
      const dist = Math.hypot(dx, dy);
      // Avoid degenerate overlap right on top of the character's exact pivot
      if (dist < 14) continue;

      // Living NPCs notice real physical Trick disturbances (`isRecentAct`) or eerie nearby ritual figures,
      // never twitching when the player moves their mouse cursor across interactive nodes.
      const isRecentAct = recentActIds.has(id);
      const isUncannyProp =
        id === 'paperfig' ||
        id === 'horse' ||
        (this.chapter === 8 && id === this.fog6) ||
        isRecentAct;

      const maxRadius = isRecentAct ? 260 : isUncannyProp ? 145 : 0;
      if (maxRadius <= 0 || dist > maxRadius) continue;

      const closeness = 1 - dist / maxRadius;
      const ritualBoost =
        id === 'drum' ||
        id === 'lot' ||
        id === 'incense' ||
        id === 'candle' ||
        id === 'horse' ||
        id === 'sedan' ||
        id === 'umbrella' ||
        id === 'flag' ||
        id === 'bell' ||
        id === 'ledger' ||
        id === 'shrine' ||
        id === 'riverlamp' ||
        id === 'everlamp' ||
        id === 'paperfig'
          ? 0.18
          : 0.06;
      const activeBoost = isRecentAct ? 0.48 : 0.08;
      const curiosityLevel = clamp(closeness * 0.78 + ritualBoost + activeBoost, 0, 1);
      const score = curiosityLevel + (Math.abs(dx) > 24 ? 0.06 : 0);

      if (!best || score > best.score) {
        best = {
          id,
          x: p.x,
          y: p.y,
          dist,
          curiosityLevel,
          uncanny: isUncannyProp,
          score,
        };
      }
    }

    if (!best || best.curiosityLevel < 0.48) return null;
    return {
      id: best.id,
      x: best.x,
      y: best.y,
      dist: best.dist,
      curiosityLevel: best.curiosityLevel,
      uncanny: best.uncanny,
    };
  }

  private updateCharExpressions(
    cid: string,
    anim: NpcAnimState,
    pos: Vec2,
    dt: number,
    isTalkingNow: boolean,
  ): void {
    const expr = anim.expression;
    if (!expr) return;

    if (this.reducedMotion) {
      expr.kind = 'neutral';
      expr.blend = 0;
      expr.frameIndex = 0;
      expr.frameT = 0;
      expr.frameLabel = 'neutral';
      return;
    }

    // Freeze exact expression keyframe in Spirit Realm for crisp Ghost Trick time-stop contrast
    if (this.spirit) {
      return;
    }

    const rawShadow = this.sampleShadowFactor(pos.x, pos.y);
    // Smooth continuous shadow immersion so crossing a lantern boundary eases organically
    expr.shadowFactor = lerp(expr.shadowFactor, rawShadow, 1 - Math.exp(-5.5 * dt));

    const explorationActive =
      this.phase === 'explore' || this.phase === 'tutorial' || this.phase === 'playing';
    const curiousProp = explorationActive ? this.getCuriousPropForChar(cid, pos) : null;
    expr.curiosityLevel = lerp(
      expr.curiosityLevel,
      curiousProp ? curiousProp.curiosityLevel : 0,
      1 - Math.exp(-5.0 * dt),
    );

    if (expr.holdTimer > 0) {
      expr.holdTimer = Math.max(0, expr.holdTimer - dt);
    }

    // Manual/scripted expression hold takes priority until its timer elapses
    if (expr.manualHoldLeft > 0) {
      expr.manualHoldLeft = Math.max(0, expr.manualHoldLeft - dt);
      advanceCharExpressionFrame(expr, dt);
      return;
    }

    // High-priority dramatic overrides or active speech temporarily suppress automatic switching
    const highDramaBusy = anim.micro.overrideKind !== 'none' || isTalkingNow;

    let desiredKind: CharExpressionKind = expr.kind;
    if (highDramaBusy) {
      desiredKind = 'neutral';
    } else {
      const inShadow =
        expr.kind === 'wary' || expr.kind === 'uneasy'
          ? expr.shadowFactor >= 0.42
          : expr.shadowFactor >= 0.54;
      const inDeepShadow =
        expr.kind === 'uneasy' ? expr.shadowFactor >= 0.58 : expr.shadowFactor >= 0.68;

      if (inShadow) {
        if (inDeepShadow && (Boolean(curiousProp?.uncanny) || expr.shadowFactor >= 0.84)) {
          desiredKind = 'uneasy';
        } else {
          desiredKind = 'wary';
        }
        if (curiousProp && Math.abs(curiousProp.x - pos.x) > 16) {
          const worldDir: 1 | -1 = curiousProp.x >= pos.x ? 1 : -1;
          expr.focusNodeId = curiousProp.id;
          expr.focusDir = worldDir === anim.facing ? 1 : -1;
        }
      } else if (curiousProp && anim.walkBlend < 0.35 && !(expr.kind === 'curious' && expr.cycleCount >= 1 && expr.focusNodeId === curiousProp.id)) {
        desiredKind = 'curious';
        const worldDir: 1 | -1 = curiousProp.x >= pos.x ? 1 : -1;
        expr.focusNodeId = curiousProp.id;
        expr.focusDir = worldDir === anim.facing ? 1 : -1;
      } else {
        desiredKind = 'neutral';
        expr.focusNodeId = '';
      }
    }

    // Apply dwell hysteresis so characters commit cleanly to each theatrical pose sequence
    if (desiredKind !== expr.kind && (expr.holdTimer <= 0 || desiredKind === 'uneasy' || highDramaBusy)) {
      expr.prevKind = expr.kind;
      expr.kind = desiredKind;
      expr.frameIndex = 0;
      expr.frameT = 0;
      expr.cycleCount = 0;
      expr.frameLabel = desiredKind === 'neutral' ? 'neutral' : `${desiredKind}-enter`;
      expr.holdTimer = desiredKind === 'neutral' ? 0.35 : 0.72;
    }

    advanceCharExpressionFrame(expr, dt);
  }

  /**
   * Explicitly overrides the character's micro-action layer with a high-priority dramatic pose frame
   * (startle recoil/freeze or theatrical dialogue declamation/shout), immediately preempting idle actions.
   */
  public triggerCharDramaticPose(
    cid: string,
    kind: CharDramaticOverrideKind,
    opts: { intensity?: number; duration?: number; dir?: 1 | -1 } = {},
  ): void {
    const pos = this.npcPos[cid];
    const anim = this.getNpcAnim(cid, pos?.x, pos?.y);
    const micro = anim.micro;
    if (kind === 'none') {
      micro.overrideKind = 'none';
      micro.overrideT = 0;
      micro.poseStage = 'idle';
      return;
    }

    // Startle overrides take priority over weaker dialogue declamation if both fire on the same tick
    const isStartle = kind === 'startle-recoil' || kind === 'startle-freeze';
    if (
      !isStartle &&
      micro.overrideKind === 'startle-recoil' &&
      micro.overrideT < 0.48
    ) {
      return;
    }

    // Let updateCharMicroActions crossfade any active idle micro-action out smoothly via idleBlend
    micro.nextIdleCooldown = Math.max(micro.nextIdleCooldown, 2.4);

    micro.overrideKind = kind;
    micro.overrideT = 0;
    micro.overrideDuration = Math.max(
      0.55,
      opts.duration ??
        (kind === 'startle-recoil'
          ? 1.18
          : kind === 'startle-freeze'
            ? 0.98
            : kind === 'dialogue-shout'
              ? 1.24
              : 1.45),
    );
    micro.overrideIntensity = clamp(opts.intensity ?? 1.0, 0.55, 1.38);
    // Expressive direction expressed in character-local facing space
    const worldDir = opts.dir ?? anim.facing;
    micro.overrideDir = worldDir === anim.facing ? 1 : -1;
    micro.overrideWeight = Math.max(micro.overrideWeight, 0.35);
    micro.poseStage = 'anticipation';
  }

  /**
   * Triggers a specific or randomly weighted ambient idle micro-action
   * ('head-turn' | 'look-around' | 'lookup-scan' | 'foot-tap' | 'hem-breathe' | 'shoulder-stretch' | 'sigh' | 'adjust-attire')
   * when the character is standing idle and no dramatic pose override is active.
   */
  public triggerCharIdleMicroAction(
    cid: string,
    forcedKind?: Exclude<CharIdleMicroKind, 'none'>,
  ): boolean {
    if (this.reducedMotion) return false;
    const pos = this.npcPos[cid];
    const anim = this.getNpcAnim(cid, pos?.x, pos?.y);
    const micro = anim.micro;
    if (anim.locomotionState !== 'idle' || anim.walkBlend > 0.1 || micro.overrideKind !== 'none') {
      return false;
    }
    if (this.getCh1RescuePostureWeight(cid) > 0.05) {
      return false;
    }
    if (this.chapter === 1 && cid === 'adi' && this.ch1CollapseBuriesAdi && this.ch1CollapseT >= 0) {
      return false;
    }

    const profile = getCharRigProfile(cid);
    const style = profile.idleStyle ?? 'calm';

    let chosen: Exclude<CharIdleMicroKind, 'none'>;
    if (forcedKind) {
      chosen = forcedKind;
    } else {
      // Grounded human idle variety ("立如松、动静有度"):
      // Prioritizes subtle contrapposto weight shifts ('weight-shift'), gentle cervical glances ('head-turn'),
      // calm breaths, and occasional personality gestures — avoiding hyperactive stomping or bobbing.
      let wShift = 0.26;
      let wLook = 0.12;
      let wLookup = 0.10;
      let wTap = 0.03;
      let wHem = 0.08;
      let wStretch = 0.08;
      let wSteady = 0.0;
      let wHead = 0.18;
      let wSigh = 0.08;
      let wAttire = 0.07;

      if (cid === 'xiaoying') {
        wShift = 0.28;
        wHead = 0.22;
        wLook = 0.18;
        wStretch = 0.12;
        wHem = 0.10;
        wAttire = 0.06;
        wSigh = 0.04;
        wLookup = 0.0;
        wTap = 0.0;
      } else if (cid === 'adi' && (anim.holdPalanquinBlend ?? 0) > 0.35) {
        // Stationed at the deity palanquin pole ('扶轿子'): prioritize coupled pole-steadying presses & gentle scans
        wSteady = 0.46;
        wShift = 0.18;
        wHead = 0.16;
        wLookup = 0.12;
        wSigh = 0.08;
        wLook = 0.0;
        wTap = 0.0;
        wHem = 0.0;
        wStretch = 0.0;
        wAttire = 0.0;
      } else if (cid === 'adi') {
        wShift = 0.26;
        wLookup = 0.26;
        wHead = 0.16;
        wLook = 0.12;
        wStretch = 0.08;
        wTap = 0.06;
        wAttire = 0.06;
        wHem = 0.0;
        wSigh = 0.0;
      } else if (style === 'elder-lantern' || style === 'laobo-ladle') {
        wShift = 0.24;
        wSigh = 0.22;
        wHead = 0.20;
        wAttire = 0.14;
        wHem = 0.12;
        wLookup = 0.04;
        wLook = 0.04;
        wTap = 0.0;
        wStretch = 0.0;
      } else if (style === 'anxious-wait') {
        wShift = 0.24;
        wLook = 0.20;
        wSigh = 0.18;
        wHead = 0.14;
        wLookup = 0.10;
        wTap = 0.08;
        wAttire = 0.06;
        wHem = 0.0;
        wStretch = 0.0;
      } else if (style === 'youth-eager') {
        wShift = 0.26;
        wLookup = 0.22;
        wHead = 0.18;
        wLook = 0.14;
        wStretch = 0.08;
        wTap = 0.06;
        wAttire = 0.06;
        wHem = 0.0;
        wSigh = 0.0;
      } else if (cid === 'ayong' && (anim.holdPalanquinBlend ?? 0) > 0.35) {
        // Front palanquin-pole captain poise: steady pole presses, calm gaze checks, zero dead hem-breathe or sleepy sigh
        wSteady = 0.44;
        wShift = 0.22;
        wHead = 0.18;
        wLook = 0.10;
        wStretch = 0.06;
        wLookup = 0.0;
        wTap = 0.0;
        wHem = 0.0;
        wSigh = 0.0;
        wAttire = 0.0;
      } else if (style === 'procession-leader') {
        wShift = 0.28;
        wHead = 0.22;
        wLook = 0.18;
        wStretch = 0.14;
        wLookup = 0.10;
        wAttire = 0.08;
        wHem = 0.0;
        wSigh = 0.0;
        wTap = 0.0;
      } else if (style === 'martial-alert' || style === 'boatman') {
        wShift = 0.28;
        wLook = 0.20;
        wHead = 0.20;
        wStretch = 0.14;
        wAttire = 0.10;
        wLookup = 0.04;
        wSigh = 0.04;
        wHem = 0.0;
        wTap = 0.0;
      } else if (style === 'scholar-robe' || style === 'keeper-keys' || style === 'sturdy') {
        wShift = 0.26;
        wHead = 0.20;
        wAttire = 0.18;
        wSigh = 0.14;
        wHem = 0.12;
        wLookup = 0.06;
        wLook = 0.04;
        wStretch = 0.0;
        wTap = 0.0;
      }

      const totalW = wShift + wLook + wLookup + wTap + wHem + wStretch + wSteady + wHead + wSigh + wAttire;
      const pick = (): Exclude<CharIdleMicroKind, 'none'> => {
        let r = nextMicroRand(micro) * totalW;
        if ((r -= wSteady) < 0) return 'steady-palanquin';
        if ((r -= wShift) < 0) return 'weight-shift';
        if ((r -= wLook) < 0) return 'look-around';
        if ((r -= wLookup) < 0) return 'lookup-scan';
        if ((r -= wTap) < 0) return 'foot-tap';
        if ((r -= wHem) < 0) return 'hem-breathe';
        if ((r -= wStretch) < 0) return 'shoulder-stretch';
        if ((r -= wHead) < 0) return 'head-turn';
        if ((r -= wSigh) < 0) return 'sigh';
        return 'adjust-attire';
      };

      chosen = pick();
      if (chosen === micro.lastIdleKind && chosen !== 'steady-palanquin') {
        chosen = pick();
      }
    }

    const rDur = nextMicroRand(micro);
    const rDir = nextMicroRand(micro);
    micro.idleKind = chosen;
    micro.idleT = 0;
    micro.idleBlend = Math.min(micro.idleBlend, 0.08);
    micro.idleDir = rDir < 0.5 ? -1 : 1;
    micro.idleSubStep = 0;
    micro.idleOriginFacing = anim.facing;
    micro.idleDuration =
      chosen === 'weight-shift'
        ? 3.15 + rDur * 1.05
        : chosen === 'steady-palanquin'
          ? 2.55 + rDur * 0.70
          : chosen === 'lookup-scan'
            ? 2.95 + rDur * 0.85
            : chosen === 'hem-breathe'
              ? 3.10 + rDur * 0.90
              : chosen === 'look-around'
                ? 2.85 + rDur * 0.80
                : chosen === 'shoulder-stretch'
                  ? 2.45 + rDur * 0.70
                  : chosen === 'foot-tap'
                    ? 1.95 + rDur * 0.50
                    : chosen === 'head-turn'
                      ? 2.35 + rDur * 0.75
                      : chosen === 'sigh'
                        ? 2.75 + rDur * 0.80
                        : 2.45 + rDur * 0.70;
    micro.poseStage = 'anticipation';
    return true;
  }

  private updateCharMicroActions(
    cid: string,
    anim: NpcAnimState,
    pos: Vec2,
    dt: number,
    isActiveSpeaker: boolean,
    isTalkingNow: boolean,
  ): void {
    const micro = anim.micro;
    const isIdle =
      !this.reducedMotion &&
      anim.locomotionState === 'idle' &&
      anim.walkBlend < 0.08 &&
      !this.npcWalking[cid] &&
      this.getCh1RescuePostureWeight(cid) <= 0.05 &&
      !(this.chapter === 1 && cid === 'adi' && this.ch1CollapseBuriesAdi && this.ch1CollapseT >= 0);

    // Hold exact theatrical frame frozen when Spirit Realm pauses time (except smooth override decay if not speaking)
    if (this.spirit) {
      return;
    }

    // 1. High-Priority Dramatic Pose Override Layer (Startle & Dialogue)
    if (micro.overrideKind !== 'none') {
      micro.overrideWeight = lerp(micro.overrideWeight, 1.0, 1 - Math.exp(-26.0 * dt));
      micro.overrideT += dt / Math.max(0.45, micro.overrideDuration);

      // Update discrete theatrical pose stage for readability & diagnostics
      const ot = micro.overrideT;
      if (ot < 0.14) micro.poseStage = 'anticipation';
      else if (ot < 0.38) micro.poseStage = 'peak';
      else if (ot < 0.62) micro.poseStage = 'hold';
      else micro.poseStage = 'settle';

      if (micro.overrideT >= 1.0) {
        // Keep conversational declamation alive smoothly if this NPC is still mid-sentence on a long line
        if (
          isActiveSpeaker &&
          isTalkingNow &&
          (micro.overrideKind === 'dialogue-declamation' || micro.overrideKind === 'dialogue-shout')
        ) {
          micro.overrideKind = 'dialogue-declamation';
          micro.overrideT = 0.08;
          micro.overrideDuration = 1.35;
          micro.overrideIntensity = 0.88;
          micro.poseStage = 'peak';
        } else {
          micro.overrideKind = 'none';
          micro.overrideT = 0;
          micro.poseStage = 'idle';
        }
      }
    } else {
      // Smoothly release override blend back to 0 so idle layer resumes organically
      if (micro.overrideWeight > 0.005) {
        micro.overrideWeight = lerp(micro.overrideWeight, 0, 1 - Math.exp(-14.0 * dt));
        if (micro.overrideWeight < 0.01) micro.overrideWeight = 0;
      }

      // If dialogue started via direct state mutation or continuation without say(), ensure speaker still gets dramatic pose
      if (isActiveSpeaker && isTalkingNow && isIdle && this.dialogue.length > 0) {
        const dlgKey = `${this.chapter}|${cid}|${this.dialogue.slice(0, 22)}`;
        if (dlgKey !== this.lastDialogueOverrideKey) {
          this.lastDialogueOverrideKey = dlgKey;
          const emphatic = this.dialogue.includes('！') || this.dialogue.includes('!');
          this.triggerCharDramaticPose(cid, emphatic ? 'dialogue-shout' : 'dialogue-declamation', {
            intensity: emphatic ? 1.18 : 0.94,
            duration: clamp(1.05 + this.dialogue.length * 0.038, 1.15, 2.2),
          });
          return;
        }
      }
    }

    // 2. Ambient Idle Micro-Action Layer (runs ONLY when standing idle & no dramatic override is playing)
    if (!isIdle || micro.overrideKind !== 'none') {
      if (micro.idleKind !== 'none') {
        // Smoothly crossfade out instead of snapping instantly to zero on preemption
        micro.idleBlend = lerp(micro.idleBlend, 0, 1 - Math.exp(-9.0 * dt));
        if (micro.idleBlend < 0.012) {
          micro.idleKind = 'none';
          micro.idleT = 0;
          micro.idleBlend = 0;
          micro.idleSubStep = 0;
        }
      } else {
        micro.idleBlend = 0;
      }
      if (!isIdle) {
        // After finishing a walk, wait a short natural breather before next idle micro-action
        micro.nextIdleCooldown = Math.max(micro.nextIdleCooldown, 1.45);
      }
      return;
    }

    if (micro.idleKind !== 'none') {
      const prevT = micro.idleT;
      micro.idleT += dt / Math.max(1.0, micro.idleDuration);
      const it = clamp(micro.idleT, 0, 1);
      if (it < 0.24) micro.poseStage = 'anticipation';
      else if (it < 0.68) micro.poseStage = 'peak';
      else micro.poseStage = 'settle';

      // Beat-synchronized physical cues driven by engine logic:
      // NOTE: Never mirror-flip `facing` 180° during ambient 'look-around' / 'lookup-scan' — flipping a
      // 2D painted sprite back and forth while standing still looks like flipping a flat paper card!
      // 2a. 'lookup-scan' ('抬头轻望'): subtle neck/eye elevation without overarching body sway
      if (micro.idleKind === 'lookup-scan' && !isActiveSpeaker && !isTalkingNow) {
        const liftArch = Math.sin(it * Math.PI);
        const sweepYaw = Math.sin(it * Math.PI * 2) * micro.idleDir * 0.16 * liftArch;
        const targetPitch = -0.20 * liftArch;
        anim.gaze.headPitch = lerp(anim.gaze.headPitch, targetPitch, 1 - Math.exp(-5.2 * dt));
        anim.gaze.eyePitch = lerp(anim.gaze.eyePitch, targetPitch * 0.85, 1 - Math.exp(-7.0 * dt));
        anim.gaze.headYaw = lerp(anim.gaze.headYaw, sweepYaw, 1 - Math.exp(-5.0 * dt));
        anim.gaze.eyeYaw = lerp(anim.gaze.eyeYaw, sweepYaw * 0.90, 1 - Math.exp(-7.0 * dt));
      }

      // 2b. 'hem-breathe' ('深息微定'): gentle robe-hem settle for long-robed characters
      if (micro.idleKind === 'hem-breathe') {
        const profile = getCharRigProfile(cid);
        if (profile.legStyle === 'long-robe') {
          const swell = Math.sin(it * Math.PI);
          anim.hemBreathFloat = lerp(anim.hemBreathFloat ?? 0, clamp(0.45 * swell, 0, 0.55), 1 - Math.exp(-5.0 * dt));
        }
      }

      // 2c. 'foot-tap' ('轻点石阶'): restrained wet-stone ripple & subtle knee cushion
      if (micro.idleKind === 'foot-tap') {
        const beats = micro.idleDir > 0 ? [0.26, 0.60] : [0.34];
        if (micro.idleSubStep < beats.length) {
          const beatT = beats[micro.idleSubStep];
          if (prevT < beatT && it >= beatT) {
            const beatIdx = micro.idleSubStep;
            micro.idleSubStep++;
            const tapStrength = beatIdx === 0 ? 0.22 : 0.18;
            this.emitFootstep(cid, pos.x, pos.y, anim.facing, tapStrength);
            if (anim.kinematics) {
              anim.kinematics.hipDrop.vel += 4.8 * (1 - beatIdx * 0.15);
              anim.kinematics.headNod.vel += 2.2 * (1 - beatIdx * 0.15);
              anim.kinematics.propAngle.vel += anim.facing * 0.10;
            }
          }
        }
      }

      // C2 quintic entry/exit envelope smoothed exponentially so random idle sequences glide effortlessly
      let targetBlend = 1.0;
      if (it < 0.18) {
        const s = it / 0.18;
        targetBlend = s * s * s * (s * (s * 6 - 15) + 10);
      } else if (it > 0.76) {
        const s = (1 - it) / 0.24;
        targetBlend = s * s * s * (s * (s * 6 - 15) + 10);
      }
      micro.idleBlend = lerp(micro.idleBlend, clamp(targetBlend, 0, 1), 1 - Math.exp(-8.5 * dt));

      if (micro.idleT >= 1.0) {
        micro.lastIdleKind = micro.idleKind;
        micro.idleKind = 'none';
        micro.idleT = 0;
        micro.idleBlend = 0;
        micro.idleSubStep = 0;
        micro.poseStage = 'idle';
        // Natural unhurried human stillness intervals (~6..14s of calm breathing poise between micro-actions)
        const profile = getCharRigProfile(cid);
        const holdingSedan = cid === 'adi' && (anim.holdPalanquinBlend ?? 0) > 0.35;
        const minCd = holdingSedan ? 4.2 : cid === 'adi' || cid === 'xiaoying' ? 6.0 : profile.isElder ? 7.8 : 6.6;
        const spanCd = holdingSedan ? 3.0 : cid === 'adi' || cid === 'xiaoying' ? 5.2 : profile.isElder ? 6.4 : 5.6;
        micro.nextIdleCooldown = minCd + nextMicroRand(micro) * spanCd;
      }
    } else {
      micro.poseStage = 'idle';
      if (micro.idleBlend > 0.005) {
        micro.idleBlend = lerp(micro.idleBlend, 0, 1 - Math.exp(-7.5 * dt));
        if (micro.idleBlend < 0.008) micro.idleBlend = 0;
      }
      micro.nextIdleCooldown -= dt;
      if (micro.nextIdleCooldown <= 0) {
        this.triggerCharIdleMicroAction(cid);
      }
    }
  }

  private updateSpiritAcheng(dt: number): void {
    if (!this.nodes[this.current]) return;
    const cur = this.npos(this.current);
    const phaseWarp = this.reducedMotion ? 0 : perlin1D(this.fxTime * 0.24 + 19.7) * 1.25;
    const perlinSwell = this.reducedMotion ? 0 : perlin1D(this.fxTime * 0.36 + 61.3);
    const bob = this.reducedMotion
      ? 0
      : Math.sin(this.fxTime * 0.96 + phaseWarp) * (2.65 + perlinSwell * 0.65) + perlinSwell * 1.15;
    const hoverDriftX = this.reducedMotion
      ? 0
      : perlin2D(this.fxTime * 0.29 + 7.4, 3.1) * 2.15 + Math.sin(this.fxTime * 0.52 + phaseWarp) * 0.65;
    let anchorX = cur.x;
    let anchorY = cur.y;
    let liftY = 0;
    let jumpDir = 0;

    if (this.jumpT >= 0 && !this.reducedMotion) {
      const jt = this.jumpT * this.jumpT * (3.0 - 2.0 * this.jumpT);
      anchorX = lerp(this.jumpFrom.x, this.jumpToPos.x, jt);
      anchorY = lerp(this.jumpFrom.y, this.jumpToPos.y, jt);
      liftY = -Math.sin(jt * Math.PI) * 20.0;
      jumpDir = this.jumpToPos.x - this.jumpFrom.x;
    }

    const targetX = anchorX - 78 + hoverDriftX;
    const targetY = anchorY - 95 + bob + liftY;

    if (!this.achengInited || this.reducedMotion) {
      this.achengPos = vec2(targetX, targetY);
      this.achengVel = vec2(0, 0);
      this.achengFacing = 1;
      this.achengFacingVisual = 1;
      this.achengTrail = [];
      this.achengSpiritParticles = [];
      this.achengRemainingDist = 0;
      this.achengTrailStretch = 0;
      this.achengInited = true;
      return;
    }

    if (dist(this.achengPos, vec2(targetX, targetY)) > 520) {
      // Snap long-range teleports cleanly while preserving any seeded possession arc afterimages
      this.achengPos = vec2(targetX, targetY);
      this.achengVel = vec2(0, 0);
    }

    // Smooth critically-damped spring follow so Acheng glides with graceful ethereal weight
    const stiffness = this.jumpT >= 0 ? 115 : 42;
    const damping = this.jumpT >= 0 ? 16 : 10.5;
    const ax = (targetX - this.achengPos.x) * stiffness - this.achengVel.x * damping;
    const ay = (targetY - this.achengPos.y) * stiffness - this.achengVel.y * damping;
    this.achengVel.x += ax * dt;
    this.achengVel.y += ay * dt;
    this.achengPos.x += this.achengVel.x * dt;
    this.achengPos.y += this.achengVel.y * dt;

    // Clean facing orientation without flat paper-card horizontal squish flip
    if (Math.abs(jumpDir) > 18 && this.jumpT >= 0) {
      this.achengFacing = jumpDir >= 0 ? 1 : -1;
    } else if (Math.abs(this.achengVel.x) > 55) {
      this.achengFacing = this.achengVel.x >= 0 ? 1 : -1;
    } else {
      this.achengFacing = cur.x >= this.achengPos.x ? 1 : -1;
    }
    this.achengFacingVisual = this.achengFacing;

    // Compute exact remaining travel distance to Ah Cheng's final hover destination (drives dynamic trail elongation)
    const finalDestX = (this.jumpT >= 0 ? this.jumpToPos.x : cur.x) - 78;
    const finalDestY = (this.jumpT >= 0 ? this.jumpToPos.y : cur.y) - 95 + bob;
    const remDist = Math.hypot(finalDestX - this.achengPos.x, finalDestY - this.achengPos.y);
    this.achengRemainingDist = remDist;

    // Emit luminous celadon spirit afterimage silhouettes whenever gliding, drifting, or jumping between vessels
    const speed = Math.hypot(this.achengVel.x, this.achengVel.y);
    const remNorm = clamp((remDist - 12) / 240, 0, 1);
    const velNorm = clamp((speed - 18) / 360, 0, 1);
    const targetStretch = clamp(Math.max(remNorm * 0.82 + velNorm * 0.35, velNorm), 0, 1);
    const stretchLerp = targetStretch > this.achengTrailStretch ? Math.min(1, dt * 12.0) : Math.min(1, dt * 4.2);
    this.achengTrailStretch = lerp(this.achengTrailStretch, targetStretch, stretchLerp);
    if (this.achengTrailStretch < 0.008) this.achengTrailStretch = 0;

    this.achengTrailCd = Math.max(0, this.achengTrailCd - dt);
    const movingFast = speed > 28 || remDist > 26 || this.jumpT >= 0;
    if (this.spirit && movingFast && this.achengTrailCd <= 0) {
      const tilt = clamp(this.achengVel.x * 0.00015, -0.055, 0.055);
      const speedBoost = clamp(0.45 + this.achengTrailStretch * 0.8, 0.45, 1.25);
      this.achengTrail.push({
        x: this.achengPos.x,
        y: this.achengPos.y,
        tilt,
        facing: this.achengFacingVisual,
        age: 0,
        maxAge: this.jumpT >= 0 ? 0.66 : 0.52,
        strength: speedBoost,
        scale: 1.0,
      });
      if (this.achengTrail.length > 10) this.achengTrail.shift();
      this.achengTrailCd = this.jumpT >= 0 ? 0.026 : 0.036;
    }

    if (this.achengTrail.length > 0) {
      let w = 0;
      const hoverFadeBoost = 1 + (1 - this.achengTrailStretch) * 0.55;
      for (let i = 0; i < this.achengTrail.length; i++) {
        const s = this.achengTrail[i];
        const invLife = 1 / (s.maxAge ?? 0.54);
        s.age += dt * invLife * hoverFadeBoost;
        if (s.age < 1.0) this.achengTrail[w++] = s;
      }
      this.achengTrail.length = w;
    }

    // Emit translucent cyan spirit-glow particles scaled by remaining distance & velocity (dissolves cleanly when hovering)
    this.achengSpiritPartCd = Math.max(0, this.achengSpiritPartCd - dt);
    if (this.spirit && !this.reducedMotion && this.achengSpiritPartCd <= 0) {
      const rateMult = this.fxQuality === 'low' ? 1.8 : this.fxQuality === 'medium' ? 1.15 : 0.82;
      const isGliding = this.achengTrailStretch > 0.14 || speed > 36 || this.jumpT >= 0;
      const emitCount = isGliding
        ? this.fxQuality === 'low'
          ? 1
          : this.achengTrailStretch > 0.55
            ? 3
            : 2
        : 1;
      for (let ei = 0; ei < emitCount; ei++) {
        // Distribute organically from hovering ankles, waist sash, shoulders, and trailing headband
        const ox = (Math.random() - 0.5) * (isGliding ? 52 : 62);
        const oy = -34 + Math.random() * 122;
        const trailWakeMult = 0.18 + this.achengTrailStretch * 0.16;
        this.spawnAchengSpiritParticles(
          this.achengPos.x + ox,
          this.achengPos.y + oy,
          1,
          isGliding ? 16 : 8,
          -this.achengVel.x * trailWakeMult,
          -this.achengVel.y * trailWakeMult - (isGliding ? 16 : 14),
          isGliding,
          isGliding ? this.achengTrailStretch : 0,
        );
      }
      const baseCd = isGliding ? lerp(0.055, 0.026, this.achengTrailStretch) : 0.115;
      this.achengSpiritPartCd = baseCd * rateMult;
    }

    // Advance translucent cyan spirit-glow particles:
    // High remaining distance keeps filaments stretched & crisp; stationary hover gently contracts & dissolves trail particles
    if (this.achengSpiritParticles.length > 0) {
      const breezeVx = this.breeze.gustDirX * (0.35 + this.breeze.gustEnergy) * 9;
      const motionActivity = this.achengTrailStretch;
      const restDissolveBoost = 1 + (1 - motionActivity) * 1.15;
      let pw = 0;
      for (let i = 0; i < this.achengSpiritParticles.length; i++) {
        const p = this.achengSpiritParticles[i];
        p.age += dt * (p.isTrail ? restDissolveBoost : 1.0);
        if (p.age < p.maxAge) {
          // Smoothly couple each trail particle's elongation to current remaining-distance stretch (relaxes when hovering)
          if (p.isTrail) {
            const pTargetStretch = Math.min(p.stretch, motionActivity * 1.15);
            p.stretch = lerp(p.stretch, pTargetStretch, Math.min(1, dt * 4.8));
          } else if (p.stretch > 0.005) {
            p.stretch = Math.max(0, p.stretch - dt * 2.4);
          }
          const swayAmp = p.isTrail ? lerp(13, 4, p.stretch) : 14;
          const sway = Math.sin(this.fxTime * 2.4 + p.phase) * swayAmp;
          const drag = p.isTrail ? lerp(1.6, 0.72, p.stretch) : 1.15;
          p.vx += (breezeVx + sway - p.vx * drag) * dt;
          p.vy += (-13 - p.vy * 0.72) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          this.achengSpiritParticles[pw++] = p;
        }
      }
      this.achengSpiritParticles.length = pw;
    }
  }

  private advanceTime(delta: number): void {
    if (this.phase !== 'playing' || this.spirit || (this.chapter === 1 && this.ch1RewindT >= 0.0)) return;
    this.remaining -= delta * this.timeScale;
    if (this.remaining <= 30.0 && this.remaining > 0.0) {
      this.urgencyCd -= delta;
      if (this.urgencyCd <= 0.0) {
        this.audio.playUrgencyPulse();
        this.urgencyCd = this.remaining <= 12.0 ? 2.6 : 4.5;
      }
    } else {
      this.urgencyCd = 0.0;
    }
    if (this.chapter === 2) this.tickCh2(delta);
    if (this.chapter === 3) this.tickCh3(delta);
    if (this.chapter === 4) this.tickCh4(delta);
    if (this.chapter === 5) this.tickCh5(delta);
    if (this.chapter === 6) this.tickCh6Dual(delta);
    if (this.chapter === 7) this.tickCh7Fb(delta);
    if (
      this.pickupLeft > 0 &&
      !this.flags.safe &&
      this.ch1StickPickupLock !== 'approaching' &&
      this.ch1StickPickupLock !== 'crouching'
    ) {
      this.pickupLeft -= delta * this.timeScale;
      if (!this.ch1PickupReturnWarned && this.pickupLeft > 0 && this.pickupLeft <= 5.5) {
        this.ch1PickupReturnWarned = true;
        const adiP = this.npcPos.adi ?? vec2(334, 465);
        requestCharFacing(this.getNpcAnim('adi', adiP.x, adiP.y), 1, {
          urgent: false,
          reducedMotion: this.reducedMotion,
        });
        this.pushStageBark('adi', '签看完了，得赶紧回架下绑绳…', 'callout', 2.4);
        this.audio.playUiTick(false, { speedRatio: 0.92, emphasis: 0.55 });
      }
      if (this.pickupLeft <= 0) {
        this.flags.pickup = false;
        this.ch1AdiReturningToRack = true;
        this.fallingStick.active = false;
        this.resetCh1StickPickupState();
        this.pushStageBark('adi', '签收好了，回灯架下绑绳！', 'callout', 2.2);
        this.say('阿弟', '签看完了，雨越来越密，我得赶紧回灯架下把绳绑牢……');
      }
    }
    if (this.remaining <= 0) {
      if (this.chapter === 8) {
        if (this.phase === 'playing') this.fail6();
      } else if (this.chapter === 7) {
        if (this.phase === 'playing') this.fail7Fb();
      } else if (this.chapter === 6) {
        if (this.phase === 'playing') this.fail6Dual();
      } else if (this.chapter === 5) {
        if (this.phase === 'playing') {
          if (this.seg5 === 1) {
            this.fail5('第一炷香烧到了头。油尽了——长明灯的火苗矮下去，一点一点，灭了。', 'lamp_out');
          } else if (this.seg5 === 2) {
            this.fail5('第二炷香烧到了头。阿弟攥着签，到底还是往宫门外去了。', 'adi_left');
          } else {
            this.fail5('第三炷香烧到了头。人没齐，话没说完——守夜的人一个个起身，往宫门外走。', 'team_gone');
          }
        }
      } else if (this.chapter === 4) {
        if (this.flags.crossed) {
          this.fail4('第四炷香烧到了头。桥是过了，可它的话还没说完——管事叔假托三凶兆的停轿传话先一步抵达，队伍奉命回宫，河埠的灯一盏盏熄了。', 'unfinished');
        } else {
          this.fail4('第四炷香烧到了头。安全前置未齐，队伍照常起轿——行至桥面中段，割伤的栏绳崩断，神轿倾侧，金身受损，巡境当众半途而废。', 'bridge_fall');
        }
      } else if (this.chapter === 3) {
        this.fail3();
      } else if (this.chapter === 2) {
        this.fail2(
          '第二炷香烧到了头。起轿时辰一到，队伍在未察觉沿途割绳暗算与队尾异影的情况下贸然开拔……',
          'timeout',
        );
      } else {
        this.fail('一炷香燃尽，第三下出发锣响，灯架倒下。未完成改命。');
      }
    }
  }

  public updateHover(): void {
    this.hoverId = '';
    this.hoveredTimelineNodeId = '';
    const prevHeartCid = this.hoveredHeartCid;
    this.hoveredHeartCid = '';
    this.ch1StickHovered = false;
    this.ch1SticksHoverOnTube = false;
    if (['tutorial', 'explore', 'playing'].includes(this.phase)) {
      if (this.phase === 'playing') {
        const tTargets = this.getClickableTimelineTargets();
        for (let i = 0; i < tTargets.length; i++) {
          if (dist(this.mousePos, tTargets[i]) <= 18) {
            this.hoveredTimelineNodeId = tTargets[i].id;
            break;
          }
        }
        if (this.hoveredTimelineNodeId !== '') {
          this.ch1SticksHoverDwell = 0.0;
          this.ch1SticksHoverParked = false;
          return;
        }
      }
      if (this.spiritRulerVisible() && rectHasPoint(this.spiritRulerRect(), this.mousePos)) {
        this.ch1SticksHoverDwell = 0.0;
        this.ch1SticksHoverParked = false;
        return;
      }
      const mp = vec2(this.mousePos.x + this.camX, this.mousePos.y);
      let bestId = '';
      let bestDist = 60;
      for (const id of Object.keys(this.nodes)) {
        const d = dist(mp, this.npos(id));
        if (d < bestDist) {
          bestDist = d;
          bestId = id;
        }
      }
      if (bestId === '' && this.chapter === 1 && this.nodes.beam) {
        const bp = this.npos('beam');
        if (Math.abs(mp.x - bp.x) <= 112 && mp.y >= bp.y - 46 && mp.y <= bp.y + 30) {
          bestId = 'beam';
        }
      }
      this.hoverId = bestId;

      // Spirit-Realm Frozen Heart Whisper hover detection (>= 48x48px generous human silhouette hit-box)
      if (this.spirit && !this.soulDragging) {
        let bestCid = '';
        let bestNpcDist = 999;
        for (const [cid, np] of Object.entries(this.npcPos)) {
          if (Math.abs(mp.x - np.x) <= 30 && mp.y >= np.y - 104 && mp.y <= np.y + 10) {
            const d = Math.hypot(mp.x - np.x, mp.y - (np.y - 54));
            if (d < bestNpcDist) {
              bestNpcDist = d;
              bestCid = cid;
            }
          }
        }
        const spiritReachableHover = this.graph[this.current] ?? [];
        const nodeOverridesNpc =
          bestId !== '' &&
          (bestId === this.current || spiritReachableHover.includes(bestId)) &&
          (bestDist < bestNpcDist - 8 ||
            ((isMobileVesselNode(bestId) || isMidAirVesselNode(bestId)) && bestDist <= 38));
        if (bestCid !== '' && !nodeOverridesNpc) {
          this.hoverId = '';
          this.hoveredHeartCid = bestCid;
          if (bestCid !== prevHeartCid) {
            this.listenToSpiritHeart(bestCid, false);
          }
        }
      }

      if (this.chapter === 1 && !this.spirit) {
        if (this.canTriggerCh1StickPickup()) {
          const fs = this.fallingStick;
          if (
            Math.abs(mp.x - fs.x) <= 44 &&
            mp.y >= fs.groundY - 46 &&
            mp.y <= fs.groundY + 26
          ) {
            this.ch1StickHovered = true;
          }
        }
        // Tight sprite hitbox directly over the bamboo fortune-stick tube (only active in Ch1 playing phase after rewind!)
        if (this.nodes.sticks && this.phase === 'playing' && this.ch1RewindT < 0) {
          const sp = this.npos('sticks');
          const directlyOnTube =
            Math.abs(mp.x - sp.x) <= 26 && mp.y >= sp.y - 36 && mp.y <= sp.y + 32;
          if (directlyOnTube) {
            if (!this.ch1SticksHoverParked) {
              this.ch1SticksHoverOnTube = true;
            }
          } else {
            this.ch1SticksHoverParked = false;
            this.ch1SticksHoverDwell = 0.0;
          }
        } else {
          this.ch1SticksHoverDwell = 0.0;
        }
      } else {
        this.ch1SticksHoverDwell = 0.0;
      }
    } else {
      this.ch1SticksHoverDwell = 0.0;
      this.ch1SticksHoverParked = false;
    }
  }

  public tick(delta: number): void {
    const dt = Math.min(delta, 0.1);
    if (this.paused || this.uiPaused) {
      this.audio.tick(dt, this.spiritMix, 0.0, {
        chapter: this.chapter,
        phase: this.phase,
        endingT: this.endingT,
        dialogueTyping: false,
        incenseUrgency: 0.0,
        dispelBranch: this.branch6,
      });
      return;
    }

    if (this.pendingEnvCueDelay >= 0.0) {
      if (this.phase !== 'playing') {
        this.pendingEnvCueDelay = -1.0;
        this.pendingEnvCueTarget = '';
      } else {
        this.pendingEnvCueDelay -= dt;
        if (this.pendingEnvCueDelay <= 0.0) {
          const cueTarget = this.pendingEnvCueTarget;
          this.pendingEnvCueDelay = -1.0;
          this.pendingEnvCueTarget = '';
          if (cueTarget) this.fireDelayedEnvCue(cueTarget);
        }
      }
    }

    if (this.transitionT >= 0.0) {
      this.transitionT += dt / 1.75;
      if (this.transitionT >= 1.0) this.transitionT = -1.0;
    } else {
      this.advanceTime(dt);
    }
    this.fxTime += dt;
    if (this.phase === 'opening') {
      this.cardT += dt;
      if (this.autoPlayStory && this.cardT >= this.currentStoryBeatDuration()) {
        this.advanceOpening();
      }
    }
    if (this.phase === 'interlude') {
      this.interludeT += dt;
      if (this.autoPlayStory && this.interludeT >= this.currentStoryBeatDuration()) {
        this.advanceInterlude();
      }
    }
    if (this.phase === 'epilogue') {
      const prevEpi = this.epilogueT;
      const epiRate = this.autoPlayStory
        ? this.autoPlayPace === 'fast'
          ? 1.32
          : this.autoPlayPace === 'relaxed'
            ? 0.78
            : 1.0
        : 1.0;
      this.epilogueT += dt * epiRate;
      // Trigger the orthodox paper-horse nod right as the final line enters (at 9.4s)
      if (!this.branch6 && !this.epilogueNodPlayed && this.epilogueT >= 9.4) {
        this.epilogueNodPlayed = true;
        this.epilogueNodT = 0.0;
        this.audio.playClueChime();
      }
      if (this.epilogueNodT >= 0.0) {
        this.epilogueNodT += dt;
        if (this.epilogueNodT >= 3.2) {
          this.epilogueNodT = -1.0;
        }
      }
      if (!this.epilogueFullReveal && prevEpi < 10.6 && this.epilogueT >= 10.6) {
        this.epilogueFullReveal = true;
        this.notify();
      }
    }

    // Reset transient causal reactions & living-stage spring bank cleanly on chapter transitions or non-stage screens;
    // preserve full npcAnim / startle-recoil / stage-bark continuity across live stage climax phases ('failure' & 'ending')!
    const playablePhase = ['tutorial', 'explore', 'playing'].includes(this.phase);
    const liveStagePhase = playablePhase || this.phase === 'failure' || this.phase === 'ending';
    if (this.chapter !== this.lastReactChapter || (!liveStagePhase && this.lastReactPhase !== this.phase)) {
      this.npcReact = {};
      this.npcAlertSourceX = {};
      this.causalPulses = [];
      this.npcAnim = {};
      this.propKinetics = {};
      this.resetPalanquinHoldPhysics();
      this.activeActFx = [];
      this.trickStamps = [];
      this.crackersVy = 0.0;
      this.crackersFallActive = false;
      this.crackersBounces = 0;
      this.crackersLandDustT = -1.0;
      this.fallingStick.active = false;
      this.resetCh1StickPickupState();
      this.candleScorchT = -1.0;
      this.sedanRemLifted = 0.0;
      this.ch6MarchCycle = 0.0;
      this.ch6MarchSpeed = 0.0;
      this.ch8AlleyLanternsT = -1.0;
      resetStageCompoundFx(this.compoundFx);
      resetRainSurfaceFx(this.rainFx);
      resetWakeTurbulenceField(this.wakeField);
      this.wakeEmitCd = {};
      this.possessionCharge = 0;
      this.possessionInkRings.length = 0;
      this.spiritAfterimages.length = 0;
      this.possessEmbers.length = 0;
      this.incenseAshMotes.length = 0;
      this.incenseAshSpawnCd = 0.0;
      this.festivalParticles.length = 0;
      this.festivalSkyFlashes.length = 0;
      this.festivalFireworkCd = 0.0;
      this.festivalFireworkAudioCd = 0.0;
      this.festivalEmberCd = 0.0;
      this.lastFestivalSceneKey = '';
      this.dialogueTermHits.length = 0;
      this.hoveredDialogueTerm = '';
      this.pendingReactionWaves.length = 0;
      this.pendingPropChains.length = 0;
      resetDominoContraptionState(this.dominoState, false);
      resetMidAirRuntimeState(this.midAirState);
      this.npcPaths = {};
      this.npcPathDest = {};
      this.npcRoutineWalking = {};
      this.camCausalNpcOffsetX = 0.0;
      this.realmFastSnap = false;
      this.camSnapBoostT = 0.0;
      this.realmReturnActive = false;
      this.realmReturnElapsed = 0.0;
      this.witnessCutIn = null;
      this.fateTimelineStampT = {};
      if (!liveStagePhase) {
        this.ch2IntroPanT = -1.0;
        resetStageDirectorState(this.stageDirector);
      }
      this.soulDragging = false;
      this.soulDragMoved = false;
      this.soulDragSnapId = '';
      this.soulHoldTimer = 0.0;
      this.camZoom = 1.0;
      this.camZoomVel = 0.0;
      this.camDramaX = 0.0;
      this.camDramaTargetX = 0.0;
      this.camDramaTimer = 0.0;
      this.hitStopT = 0;
      this.lastShoutKey = '';
      this.lastDialogueOverrideKey = '';
      this.footstepRipples = [];
      this.achengTrail = [];
      this.achengSpiritParticles = [];
      this.achengRemainingDist = 0;
      this.achengTrailStretch = 0;
      this.achengInited = false;
      this.lastActAge = 99.0;
      this.lastReactChapter = this.chapter;
    }
    this.lastReactPhase = this.phase;

    // Gentle tactile spring rustle when Acheng's soul lands inside a possessed prop
    if (this.possessVibT >= 0 && this.possessVibT < 0.06 && this.possessTargetId !== '') {
      const nudgeKey = `${this.possessTargetId}|${this.possessSeed.toFixed(2)}`;
      if (nudgeKey !== this.lastPossessNudgeId && !this.reducedMotion) {
        this.lastPossessNudgeId = nudgeKey;
        impulsePropKinetic(
          this.propKinetics,
          this.possessTargetId,
          this.possessBlocked ? 0.42 : 0.28,
          this.possessSeed % 2 > 1 ? 1 : -1,
        );
      }
    }

    // Trigger object foley, concurrent spring impulses, sympathy chain kicks & causal NPC alertness
    if (this.objAnimT === 0.0 && this.objAnimId !== '') {
      this.actSeed = (this.fxTime * 19.1 + this.objAnimId.length * 3.1) % 100.0;
      const actDir: 1 | -1 = Math.sin(this.actSeed * 1.7) >= 0 ? 1 : -1;
      const prof = impulsePropKinetic(this.propKinetics, this.objAnimId, 1.0, actDir);

      // Wind-stirring / shockwave props send a subtle non-periodic breeze ripple through flags, flames, smoke & leaves
      if (['flag', 'umbrella', 'crackers', 'drum', 'gong', 'loudspeaker', 'deepgong'].includes(this.objAnimId)) {
        this.triggerBreezeGust(this.objAnimId === 'crackers' ? 0.85 : 0.55, actDir, 1.35);
      } else if (['bell', 'bridgebell', 'templebell', 'lantern'].includes(this.objAnimId)) {
        this.triggerBreezeGust(0.36, actDir, 1.6);
      }

      // Queue concurrent actuation VFX burst so chained tricks overlap cleanly
      const fxPos =
        this.chapter === 1 && this.objAnimId === 'crackers'
          ? { ...this.crackersVis }
          : this.nodes[this.objAnimId]
            ? { ...this.npos(this.objAnimId) }
            : { x: 640, y: 400 };
      this.activeActFx.push({
        id: this.objAnimId,
        t: 0,
        seed: this.actSeed,
        pos: fxPos,
      });
      if (this.activeActFx.length > 5) {
        this.activeActFx = this.activeActFx.slice(-5);
      }

      // Compound multi-stage actuation choreography (firecracker chains, dust plumes, ember fountains, light shockwaves)
      spawnCompoundActFx(this.compoundFx, this.objAnimId, fxPos, this.fxQuality, this.reducedMotion);

      // Emit celebratory Lantern Festival embers when actuating temple plaza fire or lantern props
      if (this.isTemplePlazaFestivalScene() && !this.reducedMotion) {
        if (this.objAnimId === 'crackers') {
          this.spawnFestivalBurst(fxPos.x, fxPos.y - 24, 'lanternEmber', this.fxQuality === 'low' ? 4 : 8);
        } else if (['lantern', 'lampstand', 'incense', 'candle', 'censer', 'palanquin'].includes(this.objAnimId)) {
          this.spawnFestivalBurst(fxPos.x, fxPos.y - 18, 'lanternEmber', this.fxQuality === 'low' ? 3 : 6);
        }
      }

      // Ghost Trick distance-staggered causal & sympathetic prop chain reaction queue (paused in Spirit Realm)
      this.queueActPropChains(this.objAnimId, actDir, fxPos);

      // Rain-surface ripple burst when rainy-scene props shed droplets or vibrate puddles/river
      const rainOutdoors =
        this.visualStage() !== 3 &&
        !(this.chapter === 8 && this.seg6 === 6 && Boolean(this.flags.update1) && !this.spirit);
      if (
        rainOutdoors &&
        !this.reducedMotion &&
        ['umbrella', 'flag', 'drum', 'gong', 'deepgong', 'vat', 'boat', 'crackers', 'palanquin'].includes(
          this.objAnimId,
        )
      ) {
        const isVat = this.objAnimId === 'vat';
        const isWaterProp = isVat || this.objAnimId === 'boat';
        const rippleY = isVat ? fxPos.y - 44 : isWaterProp ? fxPos.y - 8 : clamp(fxPos.y + 42, 504, 566);
        const warmth = clamp(1.0 - this.sampleShadowFactor(fxPos.x, rippleY) * 1.15, 0, 1);
        const burstCount = this.fxQuality === 'low' ? 2 : this.fxQuality === 'high' ? 5 : 3;
        injectRainSurfaceRippleBurst(
          this.rainFx,
          fxPos.x,
          rippleY,
          burstCount,
          warmth,
          isWaterProp ? 'water' : 'ground',
          isVat ? { spanX: 26, spanY: 3.5, aspect: 0.14, maxRxBase: 12, splashScale: 0.68 } : undefined,
        );
      }

      // Pop iconic Ghost Trick calligraphic "TRICK! / 操纵！" stamp above the actuated vessel
      const stampAction = this.nodes[this.objAnimId]?.action ?? '操纵';
      const fromSpiritBreak = this.lastActFromSpirit && this.phase === 'playing';
      const isAzaoVermilion = this.isDualSpiritChapter() && this.activeSpirit === 'azao';
      this.lastActFromSpirit = false;
      this.trickStamps.push({
        text: stampAction,
        x: fxPos.x,
        y: fxPos.y,
        t: 0,
        heavy: Boolean(prof.heavyHit || fromSpiritBreak),
        fromSpirit: fromSpiritBreak,
        vermilion: isAzaoVermilion,
      });
      if (this.trickStamps.length > 4) {
        this.trickStamps = this.trickStamps.slice(-4);
      }
      if (fromSpiritBreak) {
        const spBreak = this.computeSpatialAudio(fxPos.x);
        this.audio.playTrickBreakthroughSting(Boolean(prof.heavyHit), isAzaoVermilion, spBreak.pan);
      }

      if (!this.reducedMotion) {
        this.triggerCameraFocus(fxPos.x, fxPos.y, prof.heavyHit ? 0.036 : 0.022, prof.heavyHit ? 1.55 : 1.05);
        this.camZoomVel += prof.heavyHit || fromSpiritBreak ? 0.15 : 0.06;
        if (!this.reducedMotion) {
          // Calibrated Ghost Trick realm-break hit-stop (~95ms when snapping from Spirit -> Reality, 40ms/24ms otherwise)
          this.hitStopT = Math.max(
            this.hitStopT,
            fromSpiritBreak ? 0.095 : prof.heavyHit ? 0.04 : 0.024,
          );
          this.spawnPossessionInkRing(
            fxPos.x,
            fxPos.y,
            fromSpiritBreak ? 1.18 : prof.heavyHit ? 1.05 : 0.72,
            isAzaoVermilion,
            this.objAnimId,
          );
          // Inject outward kinetic air burst into wake field so nearby candles & incense flutter from the actuation!
          injectWakePulse(
            this.wakeField,
            fxPos.x,
            fxPos.y,
            (fxPos.x >= (this.camX + 640) ? -1 : 1) * (prof.heavyHit ? 140 : 85),
            prof.heavyHit ? 1.1 : 0.7,
            1.15,
          );
        }
        if (['gong', 'deepgong', 'drum', 'bell', 'crackers'].includes(this.objAnimId)) {
          this.actShakeT = 0.0;
          this.actShakeAmp = 1.9;
        } else if (['bridgebell', 'templebell', 'palanquin', 'gengbang', 'doorring', 'beam'].includes(this.objAnimId)) {
          this.actShakeT = 0.0;
          this.actShakeAmp = 1.2;
        }

        // Automatically cue grounded directional prop-reach for the closest standing character engaging this object
        const reachKind: CharInteractReachKind = ['rope', 'bridgerope', 'bell', 'bridgebell', 'templebell', 'doorring'].includes(
          this.objAnimId,
        )
          ? 'pull'
          : ['incense', 'candle', 'riverlamp', 'everlamp', 'bowl', 'soup', 'vat'].includes(this.objAnimId)
            ? 'offer'
            : ['ledger', 'register', 'book', 'archive', 'scroll', 'sign', 'teasign'].includes(this.objAnimId)
              ? 'inspect'
              : 'touch';
        let closestCid = '';
        let closestDist = 148;
        for (const [cid, np] of Object.entries(this.npcPos)) {
          if (this.npcWalking[cid]) continue;
          const d = dist(np, fxPos);
          if (d < closestDist) {
            closestDist = d;
            closestCid = cid;
          }
        }
        if (closestCid) {
          this.triggerCharInteractReach(closestCid, fxPos.x, fxPos.y, reachKind, 0.82);
        }
      }
      this.triggerActCausalReactions(this.objAnimId);

      // Subtle wide-street causal gaze lean toward nearby reacting NPCs (never whip toward far-off bystanders)
      if (this.chapter >= 2 && !this.reducedMotion) {
        let focusBias = 0;
        let bestDist = 0;
        const curWorldX = this.nodes[this.current] ? this.npos(this.current).x : this.camX + 640;
        for (const [cid, r] of Object.entries(this.npcReact)) {
          if (r.t > 0.15 || this.npcRoutineWalking[cid]) continue;
          const np = this.npcPos[cid];
          if (!np) continue;
          const deltaX = np.x - curWorldX;
          if (Math.abs(deltaX) > 140 && Math.abs(deltaX) <= 460 && Math.abs(deltaX) > bestDist) {
            bestDist = Math.abs(deltaX);
            focusBias = clamp(deltaX * 0.22, -96, 96);
          }
        }
        if (Math.abs(focusBias) > 20) {
          this.camDramaTargetX = focusBias;
          this.camDramaTimer = 1.25;
        }
      }

      this.objAnimT = 0.0001;
    }

    // Brief Ghost Trick micro hit-stop on heavy impacts pauses stage motion for ~40ms for crisp punch
    let stageDt = dt;
    if (this.hitStopT > 0) {
      this.hitStopT = Math.max(0, this.hitStopT - dt);
      stageDt = dt * 0.14;
    }

    this.updatePendingPropChains(stageDt);
    stepDominoContraptions(
      this.dominoState,
      stageDt,
      this.spirit,
      this.reducedMotion,
      this.getDominoCallbacks(),
    );
    this.updatePendingReactionWaves(stageDt);
    this.updateNpcs(stageDt);
    this.updateNpcAnimStates(stageDt);
    this.stepMobileVesselSystem(dt);
    this.updateSpiritAcheng(dt);

    // Advance NPC reaction callouts & causal resonance arcs
    this.lastActAge = Math.min(99.0, this.lastActAge + dt);
    for (const cid of Object.keys(this.npcReact)) {
      const r = this.npcReact[cid];
      r.t += dt / (r.kind === 'move' ? 1.55 : r.kind === 'shout' ? 1.35 : 1.25);
      if (r.t >= 1.0) delete this.npcReact[cid];
    }
    if (this.causalPulses.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.causalPulses.length; i++) {
        const cp = this.causalPulses[i];
        cp.t += dt / 1.05;
        if (cp.t < 1.0) this.causalPulses[writeIdx++] = cp;
      }
      this.causalPulses.length = writeIdx;
    }
    if (this.activeActFx.length > 0) {
      let fxWrite = 0;
      for (let i = 0; i < this.activeActFx.length; i++) {
        const fx = this.activeActFx[i];
        fx.t += dt / 0.78;
        if (fx.t < 1.0) this.activeActFx[fxWrite++] = fx;
      }
      this.activeActFx.length = fxWrite;
    }
    if (this.trickStamps.length > 0) {
      let stWrite = 0;
      for (let i = 0; i < this.trickStamps.length; i++) {
        const st = this.trickStamps[i];
        st.t += dt / 0.92;
        if (st.t < 1.0) this.trickStamps[stWrite++] = st;
      }
      this.trickStamps.length = stWrite;
    }

    // Track play time during active gameplay chapters
    if (['tutorial', 'explore', 'playing'].includes(this.phase)) {
      this.runElapsedSec += dt;
      this.onPlayTimeTick?.(this.chapter, dt);
    }

    // Typewriter dialogue progression with dynamic audio-frequency weighting & immersive pauses
    if (this.dialogueShown < this.dialogue.length) {
      if (this.textSpeed === 'instant' || this.textAppearSpeed <= 0 || this.reducedMotion) {
        this.dialogueShown = this.dialogue.length;
        this.dialoguePauseLeft = 0;
      } else {
        this.dialogueTickCd = Math.max(0, this.dialogueTickCd - dt);
        if (this.dialoguePauseLeft > 0) {
          this.dialoguePauseLeft = Math.max(0, this.dialoguePauseLeft - dt);
        } else {
          const isImmersive = this.textSpeed === 'immersive';
          const effectiveCps = Math.max(8, this.textAppearSpeed);
          const prevIdx = Math.floor(this.dialogueShown);
          this.dialogueShown = Math.min(this.dialogue.length, this.dialogueShown + dt * effectiveCps);
          const nextIdx = Math.floor(this.dialogueShown);

          if (nextIdx > prevIdx) {
            const pauseScale = isImmersive ? 1.0 : this.textSpeed === 'slow' ? 0.55 : 0.22;
            const speedRatio = clamp(effectiveCps / TEXT_SPEED_CPS.normal, 0.25, 1.5);
            // Weight sound budget inversely to character frequency so rapid text doesn't buzz
            // while immersive slow reading resonates calmly on almost every character
            const charSoundWeight = clamp(18.0 / effectiveCps, 0.34, 1.0);
            const minTickInterval = clamp(1.15 / effectiveCps, 0.042, 0.145);

            let spokenChar = '';
            let inflection: 'normal' | 'question' | 'exclaim' = 'normal';
            for (let ci = prevIdx; ci < nextIdx; ci++) {
              const ch = this.dialogue[ci] ?? '';
              if (!ch) continue;
              if (/[…—]/.test(ch)) {
                this.dialoguePauseLeft = Math.max(this.dialoguePauseLeft, 0.44 * pauseScale);
                if (isImmersive && ci + 1 < nextIdx) {
                  this.dialogueShown = ci + 1;
                  break;
                }
              } else if (/[。！？]/.test(ch)) {
                this.dialoguePauseLeft = Math.max(this.dialoguePauseLeft, 0.32 * pauseScale);
                if (ch === '？' || ch === '?') inflection = 'question';
                else if (ch === '！' || ch === '!') inflection = 'exclaim';
                if (isImmersive && ci + 1 < nextIdx) {
                  this.dialogueShown = ci + 1;
                  break;
                }
              } else if (/[，、：；]/.test(ch)) {
                this.dialoguePauseLeft = Math.max(this.dialoguePauseLeft, 0.15 * pauseScale);
                if (isImmersive && ci + 1 < nextIdx) {
                  this.dialogueShown = ci + 1;
                  break;
                }
              } else if (!/[\s【】「」·（）()]/.test(ch)) {
                this.dialogueSoundBudget += charSoundWeight;
                spokenChar = ch;
              }
            }

            if (this.dialogueSoundBudget >= 1.0 && this.dialogueTickCd <= 0) {
              this.dialogueSoundBudget = Math.max(0, this.dialogueSoundBudget - 1.0);
              const emphasis = isImmersive ? 1.08 : 0.95;
              const speakerCid = resolveSpeakerCid(this.speaker);
              // Peek ahead 1-2 chars to anticipate '?' or '!' clause inflection naturally
              const peek = this.dialogue.slice(nextIdx, nextIdx + 3);
              if (inflection === 'normal') {
                if (peek.includes('？') || peek.includes('?')) inflection = 'question';
                else if (peek.includes('！') || peek.includes('!')) inflection = 'exclaim';
              }
              if (this.audio.dialogueVoiceEnabled) {
                const speakerPos = speakerCid ? this.npcPos[speakerCid] : undefined;
                const sp = speakerPos ? this.computeSpatialAudio(speakerPos.x) : { pan: 0, atten: 1 };
                this.audio.playDialogueSyllable(speakerCid, spokenChar || this.dialogue[nextIdx - 1] || '', {
                  spirit: this.spirit,
                  stereoPan: sp.pan,
                  inflection,
                  emotion: this.dialogueEmotion,
                  immersive: isImmersive,
                  speedRatio,
                });
              } else {
                this.audio.playUiTick(this.spirit, {
                  speedRatio,
                  immersive: isImmersive,
                  emphasis,
                });
              }
              this.dialogueTickCd = minTickInterval;
            }
          }
        }
      }
    }

    // Reset progressive hint tier & node highlight when player advances objective
    if (['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const objKey = `${this.chapter}|${this.phase}|${this.objectiveText()}`;
      if (objKey !== this.lastObjKey) {
        this.lastObjKey = objKey;
        this.hintTier = 0;
        this.guideNodeId = '';
      }
    }

    // Item 2: True gravity parabolic drop + damped bounce + wet-stone splash/dust/thud for Ch1 crackers
    if (this.chapter === 1 && this.nodes.crackers) {
      const targetPos = this.nodes.crackers.pos;
      if (this.crackersSnap || this.reducedMotion) {
        this.crackersVis = { x: targetPos.x, y: targetPos.y };
        this.crackersSnap = false;
        this.crackersVy = 0.0;
        this.crackersFallActive = false;
        this.crackersBounces = 0;
      } else if (this.ch1CrackersCarryStage !== 'carrying') {
        const dx = targetPos.x - this.crackersVis.x;
        const dy = targetPos.y - this.crackersVis.y;
        const liveDt = this.spirit ? 0.0 : stageDt;
        if (!this.crackersFallActive && (Math.abs(dx) > 4.0 || dy > 6.0)) {
          this.crackersFallActive = true;
          this.crackersVy = -75.0; // gentle release arc before gravity pulls it down onto the stone plinth
          this.crackersBounces = 0;
        }
        if (this.crackersFallActive && liveDt > 0) {
          // Horizontal carry arc tracks briskly toward target stone base while gravity drives vertical trajectory
          this.crackersVis.x = moveToward(this.crackersVis.x, targetPos.x, liveDt * 420.0);
          this.crackersVy += 1480.0 * liveDt;
          this.crackersVis.y += this.crackersVy * liveDt;
          if (this.crackersVis.y >= targetPos.y) {
            this.crackersVis.y = targetPos.y;
            if (this.crackersBounces === 0 && Math.abs(this.crackersVy) > 120.0) {
              this.crackersBounces = 1;
              this.crackersVy = -this.crackersVy * 0.24;
              this.crackersLandDustT = 0.0;
              // Impact wet-stone splash ripples, compound dust puff, and muted ground thud
              const sp = this.computeSpatialAudio(this.crackersVis.x);
              this.audio.playSpatialFx('land', -11.0, sp.pan, sp.atten, 0.04);
              injectRainSurfaceRippleBurst(
                this.rainFx,
                this.crackersVis.x,
                clamp(targetPos.y + 40, 498, 562),
                this.fxQuality === 'low' ? 2 : 5,
                0.55,
                'ground',
              );
              spawnCompoundActFx(
                this.compoundFx,
                'sticks',
                { x: this.crackersVis.x, y: targetPos.y + 34 },
                this.fxQuality,
                this.reducedMotion,
              );
            } else {
              this.crackersVis.x = targetPos.x;
              this.crackersVis.y = targetPos.y;
              this.crackersVy = 0.0;
              this.crackersFallActive = false;
            }
          }
        } else if (!this.crackersFallActive) {
          this.crackersVis = moveTowardVec(this.crackersVis, targetPos, liveDt * 320.0);
        }
      }
    }
    if (this.crackersLandDustT >= 0.0 && !this.spirit) {
      this.crackersLandDustT += stageDt / 0.55;
      if (this.crackersLandDustT >= 1.0) this.crackersLandDustT = -1.0;
    }
    // Ch1 umbrella charge-up opening & loudspeaker magnetic spirit-light interference simulation
    if (this.chapter === 1) {
      if (this.ch1UmbrellaCharging) {
        if (!this.shouldUseCh1UmbrellaCharge()) {
          this.ch1UmbrellaCharging = false;
          this.ch1UmbrellaChargeMode = 'none';
        } else if (!this.spirit) {
          if (this.ch1UmbrellaChargeMode === 'hold') {
            this.ch1UmbrellaHoldElapsed += dt;
          }
          const chargeDur = this.reducedMotion ? 0.22 : 0.85;
          this.ch1UmbrellaChargeT = clamp(this.ch1UmbrellaChargeT + stageDt / chargeDur, 0.0, 1.0);
          if (this.ch1UmbrellaChargePulseStep === 0 && this.ch1UmbrellaChargeT >= 0.25) {
            this.ch1UmbrellaChargePulseStep = 1;
            this.audio.playUiTick(true, { speedRatio: 0.92, emphasis: 0.58 });
            impulsePropKinetic(this.propKinetics, 'loudspeaker', 0.26, 1);
          } else if (this.ch1UmbrellaChargePulseStep === 1 && this.ch1UmbrellaChargeT >= 0.55) {
            this.ch1UmbrellaChargePulseStep = 2;
            this.audio.playUiTick(true, { speedRatio: 1.12, emphasis: 0.72 });
            impulsePropKinetic(this.propKinetics, 'loudspeaker', 0.38, -1);
          } else if (this.ch1UmbrellaChargePulseStep === 2 && this.ch1UmbrellaChargeT >= 0.82) {
            this.ch1UmbrellaChargePulseStep = 3;
            this.audio.playUiTick(true, { speedRatio: 1.32, emphasis: 0.88 });
            impulsePropKinetic(this.propKinetics, 'umbrella', 0.52, 1);
            impulsePropKinetic(this.propKinetics, 'loudspeaker', 0.48, 1);
          }
          if (this.ch1UmbrellaChargeT >= 1.0) {
            this.completeCh1UmbrellaOpen();
          }
        }
      } else if (this.ch1UmbrellaChargeT > 0.0) {
        this.ch1UmbrellaChargeT = Math.max(0.0, this.ch1UmbrellaChargeT - dt * 2.1);
      }

      if (this.ch1MagneticDischargeT >= 0.0 && !this.spirit) {
        this.ch1MagneticDischargeT += stageDt / 0.72;
        if (this.ch1MagneticDischargeT >= 1.0) this.ch1MagneticDischargeT = -1.0;
      }

      const magTarget = this.getCh1UmbrellaMagnetism().resonance;
      const rate = magTarget > this.ch1LoudspeakerInterference ? 8.5 : 5.5;
      this.ch1LoudspeakerInterference = lerp(
        this.ch1LoudspeakerInterference,
        magTarget,
        1.0 - Math.exp(-rate * Math.max(dt, 0.001)),
      );
      if (this.ch1LoudspeakerInterference < 0.005 && magTarget === 0) {
        this.ch1LoudspeakerInterference = 0.0;
      }
    } else {
      this.ch1UmbrellaCharging = false;
      this.ch1UmbrellaChargeT = 0.0;
      this.ch1UmbrellaChargeMode = 'none';
      this.ch1LoudspeakerInterference = 0.0;
      this.ch1MagneticDischargeT = -1.0;
    }

    // Emotional dialogue micro-jolt, Ch7 dual-spirit switch/swap, Heart Whisper, & Fate Rewrite timers
    if (this.dialoguePulseT >= 0.0) {
      this.dialoguePulseT += dt / 0.42;
      if (this.dialoguePulseT >= 1.0) this.dialoguePulseT = -1.0;
    }
    if (this.ch7SwitchArcT >= 0.0) {
      this.ch7SwitchArcT += dt / 0.62;
      if (this.ch7SwitchArcT >= 1.0) this.ch7SwitchArcT = -1.0;
    }
    if (this.ch7SwapAnim) {
      this.ch7SwapAnim.t += dt / (this.reducedMotion ? 0.14 : 0.36);
      if (this.ch7SwapAnim.t >= 1.0) {
        this.ch7SwapAnim = null;
      }
    }
    if (this.activeHeartWhisper) {
      if (!this.spirit || !['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.activeHeartWhisper = null;
      } else {
        this.activeHeartWhisper.t = Math.min(1.0, this.activeHeartWhisper.t + dt / 0.2);
        if (this.hoveredHeartCid === this.activeHeartWhisper.cid) {
          this.activeHeartWhisper.holdLeft = Math.max(this.activeHeartWhisper.holdLeft, 0.8);
        } else {
          this.activeHeartWhisper.holdLeft -= dt;
          if (this.activeHeartWhisper.holdLeft <= 0) {
            this.activeHeartWhisper = null;
          }
        }
      }
    }
    if (this.fateRewriteCeremony) {
      this.fateRewriteCeremony.t += dt / 1.18;
      if (this.fateRewriteCeremony.t >= 1.0) {
        this.fateRewriteCeremony = null;
      }
    }
    if (this.pendingTimelineRewindLeft > 0.0) {
      if (this.phase !== 'playing') {
        this.pendingTimelineRewindId = '';
        this.pendingTimelineRewindLabel = '';
        this.pendingTimelineRewindLeft = 0.0;
      } else {
        this.pendingTimelineRewindLeft = Math.max(0.0, this.pendingTimelineRewindLeft - dt);
        if (this.pendingTimelineRewindLeft <= 0.0) {
          this.pendingTimelineRewindId = '';
          this.pendingTimelineRewindLabel = '';
        }
      }
    }

    // Ch1 oil-paper umbrella wind-glide across wet courtyard flagstones to shelter loudspeaker
    if (this.chapter === 1 && this.ch1UmbrellaGlideT >= 0.0 && !this.spirit) {
      this.ch1UmbrellaGlideT += stageDt / 0.92;
      const u = clamp(this.ch1UmbrellaGlideT, 0.0, 1.0);
      const ease = 1.0 - Math.pow(1.0 - u, 2.2);
      this.ch1UmbrellaVis.x = lerp(this.ch1UmbrellaFrom.x, this.ch1UmbrellaTo.x, ease);
      this.ch1UmbrellaVis.y = lerp(this.ch1UmbrellaFrom.y, this.ch1UmbrellaTo.y, ease);
      if (this.ch1UmbrellaRipplesDone === 0 && u >= 0.28) {
        this.ch1UmbrellaRipplesDone = 1;
        injectRainSurfaceRippleBurst(
          this.rainFx,
          this.ch1UmbrellaVis.x,
          clamp(this.ch1UmbrellaVis.y + 40, 502, 566),
          this.fxQuality === 'low' ? 2 : 4,
          0.55,
          'ground',
        );
      } else if (this.ch1UmbrellaRipplesDone === 1 && u >= 0.64) {
        this.ch1UmbrellaRipplesDone = 2;
        injectRainSurfaceRippleBurst(
          this.rainFx,
          this.ch1UmbrellaVis.x,
          clamp(this.ch1UmbrellaVis.y + 40, 502, 566),
          this.fxQuality === 'low' ? 2 : 4,
          0.6,
          'ground',
        );
      }
      if (this.ch1UmbrellaGlideT >= 1.0) {
        this.ch1UmbrellaVis.x = this.ch1UmbrellaTo.x;
        this.ch1UmbrellaVis.y = this.ch1UmbrellaTo.y;
        this.ch1UmbrellaGlideT = -1.0;
        const sp = this.computeSpatialAudio(this.ch1UmbrellaVis.x);
        this.audio.playSpatialFx('land', -13.0, sp.pan, sp.atten, 0.04);
        injectRainSurfaceRippleBurst(
          this.rainFx,
          this.ch1UmbrellaVis.x + 12,
          clamp(this.ch1UmbrellaVis.y + 40, 502, 566),
          this.fxQuality === 'low' ? 2 : 5,
          0.65,
          'ground',
        );
      }
    }
    if (this.ch1ConfettiBurstT >= 0.0 && !this.spirit) {
      this.ch1ConfettiBurstT += stageDt / 2.6;
      if (this.ch1ConfettiBurstT >= 1.0) this.ch1ConfettiBurstT = -1.0;
    }
    if (this.ch5LampBloomT >= 0.0) {
      this.ch5LampBloomT += dt / 1.85;
      if (this.ch5LampBloomT >= 1.0) this.ch5LampBloomT = -1.0;
    }
    if (this.ch6RustDustT >= 0.0 && !this.spirit) {
      this.ch6RustDustT += stageDt / 1.45;
      if (this.ch6RustDustT >= 1.0) this.ch6RustDustT = -1.0;
    }

    // Ch1 fortune stick tube hover preview (subtle shiver/glow only; requires explicit click or E to shake!)
    if (
      this.chapter === 1 &&
      !this.spirit &&
      this.spiritMix < 0.18 &&
      this.phase === 'playing' &&
      this.ch1RewindT < 0 &&
      this.ch1SticksHoverOnTube &&
      !this.isShaking &&
      !this.canInteract &&
      !this.flags.safe &&
      !this.flags.pickup &&
      this.ch1StickPickupLock === 'none'
    ) {
      this.ch1SticksHoverDwell = Math.min(0.3, this.ch1SticksHoverDwell + stageDt);
    } else if (!this.ch1SticksHoverOnTube) {
      this.ch1SticksHoverDwell = Math.max(0.0, this.ch1SticksHoverDwell - dt * 2.4);
    }

    // Ch1 one-shot '摇签' tube-shaking animation -> unmistakable vigorous shake (0..0.72), then ejects the stick!
    // Keeps isShaking=true and canInteract=false until BOTH shake completion AND stick landing finish!
    if (this.chapter === 1 && this.ch1SticksShake.active && !this.spirit) {
      const sh = this.ch1SticksShake;
      sh.t += stageDt / Math.max(0.08, sh.duration);
      if (!sh.midSoundPlayed && sh.t >= 0.34) {
        sh.midSoundPlayed = true;
        this.playNodeFx('sticks', 'sticks', -11.0, 0.03, 1.07);
        impulsePropKinetic(this.propKinetics, 'sticks', 0.95, -1);
      }
      if (!sh.ejected && sh.t >= 0.72) {
        sh.ejected = true;
        this.launchCh1FallingStick();
        this.playNodeFx('sticks', 'sticks', -9.5, 0.04, 1.16);
        impulsePropKinetic(this.propKinetics, 'sticks', 0.85, 1);
        if (this.ch1StickPickupLock === 'shaking') {
          this.ch1StickPickupLock = 'falling';
        }
        this.say('阿澄', '竹签从筒口弹落而出！');
        this.notify();
      }
      if (sh.t >= 1.0) {
        sh.t = 1.0;
        sh.active = false;
        sh.completed = true;
      }
    }

    // Item 3: Step Ch1 ejected bamboo divination slip parabola, 2 damped bounces, and courtyard settle
    if (this.fallingStick.active && !this.spirit) {
      const fs = this.fallingStick;
      const adiGrasped = Boolean(
        this.chapter === 1 &&
          this.npcAnim.adi &&
          (this.npcAnim.adi.pickup.grasped || fs.settledT >= 90),
      );
      if (adiGrasped) {
        // Lift smoothly off the flagstones into Adi's hand and dissolve cleanly once grasped
        fs.x += fs.vx * stageDt;
        fs.y += fs.vy * stageDt;
        fs.rot += fs.rotVel * stageDt;
        fs.alpha = Math.max(0, fs.alpha - stageDt * 3.4);
        if (fs.alpha <= 0.01) fs.active = false;
      } else if (this.reducedMotion) {
        fs.y = fs.groundY;
        fs.vx = 0;
        fs.vy = 0;
        fs.rot = 0.14;
        fs.rotVel = 0;
        fs.bounces = 2;
        fs.settledT += stageDt;
      } else if (fs.bounces < 2 || fs.y < fs.groundY - 0.5 || Math.abs(fs.vy) > 12) {
        fs.vy += 1120.0 * stageDt;
        fs.x += fs.vx * stageDt;
        fs.y += fs.vy * stageDt;
        fs.rot += fs.rotVel * stageDt;
        if (fs.y >= fs.groundY) {
          fs.y = fs.groundY;
          if (fs.bounces < 2 && Math.abs(fs.vy) > 55) {
            fs.bounces += 1;
            const bounceK = fs.bounces === 1 ? 0.34 : 0.18;
            fs.vy = -Math.abs(fs.vy) * bounceK;
            fs.vx *= 0.54;
            fs.rotVel = fs.bounces === 1 ? -3.4 : 1.1;
            const sp = this.computeSpatialAudio(fs.x);
            this.audio.playSpatialFx('sticks', -14.0 - fs.bounces * 3.0, sp.pan, sp.atten, 0.05);
            injectRainSurfaceRippleBurst(this.rainFx, fs.x, fs.groundY, 2, 0.45, 'ground');
          } else {
            fs.bounces = 2;
            fs.vy = 0;
            fs.vx = 0;
            fs.rotVel = 0;
          }
        }
      } else {
        // Settle flat onto the flagstones — explicitly zero residual velocity to avoid 60fps dead-zone
        fs.y = fs.groundY;
        fs.vx = 0;
        fs.vy = 0;
        fs.rotVel = 0;
        fs.bounces = 2;
        fs.rot = lerp(fs.rot, 0.12, clamp(stageDt * 12.0, 0, 1));
        fs.settledT += stageDt;
        const shouldHold =
          this.chapter === 1 &&
          (this.isShaking || this.canInteract || this.ch1StickPickupLock !== 'none' || this.flags.pickup || fs.settledT < 18.0);
        if (!shouldHold) {
          fs.alpha = Math.max(0, fs.alpha - stageDt * 0.65);
          if (fs.alpha <= 0.01) fs.active = false;
        }
      }
    }

    this.stepMidAirVesselSystem(dt);

    // Complete forced '签条弹出' animation cycle -> flip isShaking=false and unlock canInteract=true ONLY after full completion
    if (
      this.chapter === 1 &&
      !this.spirit &&
      this.isShaking &&
      this.ch1SticksShake.completed &&
      !this.ch1SticksShake.active &&
      this.isCh1StickLanded() &&
      !this.flags.safe
    ) {
      this.isShaking = false;
      this.canInteract = true;
      this.ch1StickPickupLock = 'ready';
      // Brief reaction beat: player can click/press E immediately, or Adi spots the landed stick and walks over automatically
      this.ch1StickAutoPickupT = this.reducedMotion ? 0.16 : 0.42;
      this.pushStageBark('adi', '咦？有签掉埕边了！', 'startled', 2.4);
      this.say('阿澄', '竹签已完全弹出落在埕边！阿弟瞧见落签了，正要走过来拾起。');
      this.notify();
    }

    // After the brief witness reaction beat, Adi notices the landed stick and walks over to pick it up
    if (
      this.chapter === 1 &&
      !this.spirit &&
      ['tutorial', 'explore', 'playing'].includes(this.phase) &&
      this.canInteract &&
      !this.isShaking &&
      this.ch1StickAutoPickupT >= 0
    ) {
      this.ch1StickAutoPickupT -= stageDt;
      if (this.ch1StickAutoPickupT <= 0) {
        this.ch1StickAutoPickupT = -1.0;
        this.triggerCh1StickPickup();
      }
    }

    // Item 4: Story micro-states (Ch1 candle scorch curl, Ch3/Ch5 sedanrem cloth lift, Ch6 procession march cadence)
    if (this.candleScorchT >= 0.0 && !this.spirit) {
      this.candleScorchT += stageDt;
      if (this.candleScorchT > 12.0) this.candleScorchT = 12.0;
    }
    const targetSedanLift =
      (this.chapter === 3 && Boolean(this.flags.remains_seen)) ||
      (this.chapter === 5 && Boolean(this.flags.remains5_seen))
        ? 1.0
        : 0.0;
    if (!this.spirit) {
      this.sedanRemLifted = this.reducedMotion
        ? targetSedanLift
        : lerp(this.sedanRemLifted, targetSedanLift, 1 - Math.exp(-4.2 * stageDt));
    }
    if (this.chapter === 8 && this.ch8AlleyLanternsT >= 0.0 && this.ch8AlleyLanternsT < 1.0 && !this.spirit) {
      this.ch8AlleyLanternsT = Math.min(1.0, this.ch8AlleyLanternsT + stageDt / 2.2);
    }
    if (this.chapter === 8 && this.nodes.palanquin) {
      const curPalX = this.nodes.palanquin.pos.x;
      const palDelta = Math.abs(curPalX - this.ch6PrevPalX);
      this.ch6PrevPalX = curPalX;
      if (this.reducedMotion) {
        this.ch6MarchSpeed = 0.0;
      } else if (!this.spirit) {
        if (palDelta > 0.35 && stageDt > 0.0001) {
          const instSpeed = clamp((palDelta / stageDt) / 140.0, 0, 1.0);
          this.ch6MarchSpeed = Math.max(this.ch6MarchSpeed, instSpeed);
        } else {
          // Smooth arrival deceleration (~2.2s settle to rock-solid halt once planted at a station)
          this.ch6MarchSpeed = Math.max(0.0, this.ch6MarchSpeed - stageDt * 0.46);
        }
        if (this.ch6MarchSpeed > 0.01) {
          this.ch6MarchCycle += stageDt * (4.6 + this.ch6MarchSpeed * 2.2);
        }
      }
    } else {
      this.ch6MarchSpeed = 0.0;
    }

    if (this.objAnimT >= 0.0) {
      this.objAnimT += dt / 0.72;
      if (this.objAnimT >= 1.0) {
        this.objAnimT = -1.0;
        this.objAnimId = '';
      }
    }
    if (this.actShakeT >= 0.0) {
      this.actShakeT += dt / 0.19;
      if (this.actShakeT >= 1.0) this.actShakeT = -1.0;
    }
    if (this.sparkT >= 0.0) {
      this.sparkT += dt / 0.5;
      if (this.sparkT >= 1.0) this.sparkT = -1.0;
    }
    if (this.phase === 'ending' && this.endingT >= 0.0) {
      const prevEndingT = this.endingT;
      this.endingT += dt;
      this.advanceEndingBeats();
      if (prevEndingT < this.endingDuration && this.endingT >= this.endingDuration) {
        this.audio.playPageTurn();
        this.notify();
      }
    }
    if (this.phase === 'playing') {
      this.saveTick += dt;
      if (this.saveTick >= 5.0) {
        this.saveTick = 0.0;
        this.saveGame();
      }
    }
    if (this.jumpT >= 0.0) {
      this.jumpT += dt / 0.35;
      if (this.jumpT >= 1.0) {
        this.jumpT = -1.0;
        this.ripplePos = { ...this.jumpToPos };
        this.rippleT = 0.0;
        this.possessVibT = 0.0;
        if (!this.reducedMotion) {
          this.possessShakeT = 0.0;
        }
        this.audio.playFx('land', -9.0);
      }
    }
    if (this.possessTetherT >= 0.0) {
      this.possessTetherT += dt / (this.possessBlocked ? 0.44 : 0.62);
      if (this.possessTetherT >= 1.0) this.possessTetherT = -1.0;
    }
    if (this.possessVibT >= 0.0) {
      this.possessVibT += dt / 0.26;
      if (this.possessVibT >= 1.0) this.possessVibT = -1.0;
    }
    if (this.possessShakeT >= 0.0) {
      this.possessShakeT += dt / 0.22;
      if (this.possessShakeT >= 1.0) this.possessShakeT = -1.0;
    }
    if (this.rippleT >= 0.0) {
      this.rippleT += dt / 0.45;
      if (this.rippleT >= 1.0) this.rippleT = -1.0;
    }
    if (this.fakeT >= 0.0) {
      this.fakeT += dt / 0.8;
      if (this.fakeT >= 1.0) this.fakeT = -1.0;
    }
    if (this.realmT >= 0.0) {
      const realmDur = this.spirit ? 0.34 : this.realmFastSnap ? 0.20 : 0.26;
      this.realmT += dt / realmDur;
      if (this.realmT >= 1.0) this.realmT = -1.0;
    }
    if (this.realmWaveT >= 0.0) {
      // Asymmetric Ghost Trick cadence: deliberate ink expansion into Spirit (380ms), snappy collapse back to Reality (190-250ms)
      const waveDur = this.realmWaveToSpirit ? 0.38 : this.realmFastSnap ? 0.19 : 0.25;
      this.realmWaveT += dt / waveDur;
      if (this.realmWaveT >= 1.0) this.realmWaveT = -1.0;
    }
    const targetSpiritMix = this.spirit ? 1.0 : 0.0;
    if (this.realmReturnActive && !this.spirit) {
      this.realmReturnElapsed += dt;
    }
    if (this.realmWaveT < 0.0 && this.realmT < 0.0) {
      // Snap cleanly on chapter loads/resets, settle smoothly otherwise
      if (Math.abs(targetSpiritMix - this.spiritMix) > 0.45) {
        this.spiritMix = targetSpiritMix;
      } else {
        this.spiritMix = lerp(this.spiritMix, targetSpiritMix, clamp(dt * 14.0, 0, 1));
      }
    } else if (this.spirit) {
      const rate = dt / (this.reducedMotion ? 0.28 : 0.36);
      this.spiritMix = Math.min(1.0, this.spiritMix + rate);
    } else {
      // Crisp exponential ease-out clears the blue Spirit veil in ~120-160ms so Trick impacts read immediately
      const decayRate = this.reducedMotion ? 26.0 : this.realmFastSnap ? 18.5 : 13.5;
      this.spiritMix = lerp(this.spiritMix, 0.0, 1 - Math.exp(-decayRate * dt));
      if (this.spiritMix < 0.015) this.spiritMix = 0.0;
    }
    if (this.realmReturnActive && !this.spirit && this.spiritMix <= 0.02) {
      this.lastRealmReturnMs = Math.round(this.realmReturnElapsed * 1000);
      this.realmReturnActive = false;
      this.realmFastSnap = false;
    }
    const smSmooth = this.spiritMix * this.spiritMix * (3.0 - 2.0 * this.spiritMix);
    // Rain, living-stage clock & global Breeze Field briskly flow in Reality and brake to Ghost Trick stillness in Spirit Realm
    const livingRate = lerp(1.0, 0.03, smSmooth);
    this.rainPhase += dt * lerp(1.0, 0.035, smSmooth);
    this.livingClock += stageDt * livingRate;
    if (this.chapter === 8 && this.seg6 === 6 && this.flags.update1) {
      // Soften the breeze gently into a tranquil golden-hour morning air during the Dawn finale
      setBreezeFieldConfig(this.breeze, { baseStrength: 0.36, gustiness: 0.24, turbulence: 0.22 }, false);
    }
    stepBreezeField(this.breeze, stageDt, livingRate);
    stepWakeTurbulenceField(this.wakeField, stageDt * livingRate);
    stepStageCompoundFx(this.compoundFx, stageDt, livingRate, this.breeze, this.fxQuality);
    stepRainSurfaceFx(this.rainFx, this, stageDt, livingRate);
    stepPropKinetics(this.propKinetics, stageDt, smSmooth);
    this.stepFestivalParticles(stageDt, livingRate);

    // Item 4: Advance possession tension charge (Stage 1) and Xuan-ink causal ripple rings (Stage 2/3)
    const hoveringPossessable =
      this.spirit &&
      !this.paused &&
      ['tutorial', 'explore', 'playing'].includes(this.phase) &&
      this.hoverId !== '' &&
      this.hoverId !== this.current &&
      Boolean(this.nodes[this.hoverId]) &&
      (this.graph[this.current] ?? []).includes(this.hoverId);
    if (hoveringPossessable && !this.reducedMotion) {
      this.possessionCharge = Math.min(1.0, this.possessionCharge + dt / 0.42);
    } else {
      this.possessionCharge = Math.max(0.0, this.possessionCharge - dt * 4.2);
    }
    // Seamless Spirit-Realm press-and-hold on Ch1 umbrella: holding still >= 0.20s transitions straight into magnetic charge-up!
    if (
      this.soulDragging &&
      !this.soulDragMoved &&
      this.mouseDown &&
      this.spirit &&
      this.shouldUseCh1UmbrellaCharge()
    ) {
      this.soulHoldTimer += dt;
      if (this.soulHoldTimer >= 0.2) {
        this.soulDragging = false;
        this.soulDragSnapId = '';
        this.soulHoldTimer = 0.0;
        this.beginCh1UmbrellaCharge('hold');
      }
    } else {
      this.soulHoldTimer = 0.0;
    }

    if (this.possessionInkRings.length > 0) {
      let wRing = 0;
      for (let i = 0; i < this.possessionInkRings.length; i++) {
        const ring = this.possessionInkRings[i];
        ring.age += dt;
        if (ring.age < ring.maxAge) this.possessionInkRings[wRing++] = ring;
      }
      this.possessionInkRings.length = wRing;
    }
    if (this.spiritAfterimages.length > 0) {
      let wImg = 0;
      for (let i = 0; i < this.spiritAfterimages.length; i++) {
        const ghost = this.spiritAfterimages[i];
        ghost.age += dt;
        ghost.y -= dt * 14.0;
        if (ghost.age < ghost.maxAge) this.spiritAfterimages[wImg++] = ghost;
      }
      this.spiritAfterimages.length = wImg;
    }
    if (this.possessEmbers.length > 0) {
      let wEmb = 0;
      const damp = Math.exp(-2.8 * dt);
      for (let i = 0; i < this.possessEmbers.length; i++) {
        const e = this.possessEmbers[i];
        e.age += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= damp;
        e.vy = e.vy * damp - 18.0 * dt;
        if (e.age < e.maxAge) this.possessEmbers[wEmb++] = e;
      }
      this.possessEmbers.length = wEmb;
    }
    if (this.shakeT >= 0.0) {
      this.shakeT += dt / 0.2;
      if (this.shakeT >= 1.0) this.shakeT = -1.0;
    }
    if (this.fateT >= 0.0) {
      this.fateT += dt / 2.2;
      if (this.fateT >= 1.0) this.fateT = -1.0;
    }
    // Smooth opponent proximity & fog-lock tension level for restrained edge-vignette pulse
    let targetThreat = 0.0;
    if (['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const occ =
        this.chapter === 2
          ? this.oppPos
          : this.chapter === 3
            ? this.opp3Pos
            : this.chapter === 4
              ? this.opp4Pos
              : this.chapter === 5
                ? this.opp5Pos
                : '';
      const adj = this.graph[this.current] ?? [];
      if (occ !== '') {
        if (adj.includes(occ)) {
          targetThreat = Math.max(targetThreat, 0.64);
        } else if (this.spirit) {
          targetThreat = Math.max(targetThreat, 0.18);
        }
      }
      if (this.chapter === 5 && this.wait5 && this.yield5Left <= 0) {
        targetThreat = Math.max(targetThreat, 0.8);
      }
      if (this.chapter === 6 && this.phase === 'playing') {
        const windowOpen = this.d7DistractLeft > 0 || this.d7PointLeft > 0 || this.d7WestCallLeft > 0;
        targetThreat = Math.max(targetThreat, windowOpen ? 0.24 : 0.56);
      }
      if (this.chapter === 8 && this.fog6 !== '') {
        targetThreat = Math.max(targetThreat, adj.includes(this.fog6) ? 0.54 : 0.22);
      }
      if (this.chapter === 2 && this.phase === 'playing' && this.remaining > 0 && this.remaining < 16) {
        targetThreat = Math.max(targetThreat, 0.44 + 0.36 * (1.0 - this.remaining / 16.0));
      }
    }
    this.threatMix = lerp(this.threatMix, clamp(targetThreat, 0, 1), clamp(dt * 4.5, 0, 1));
    if (this.flashT >= 0.0) {
      this.flashT += dt / 0.4;
      if (this.flashT >= 1.0) this.flashT = -1.0;
    }

    const resolveRewriteMeta = (slot: 1 | 2 | 3): { sub: string; frac: number } => {
      const ch = this.chapter;
      if (ch === 1) {
        return slot === 1
          ? { sub: '阿弟离架拾签 · 避开第一重死劫', frac: 0.74 }
          : { sub: '阿弟稳扶神轿 · 彻底脱离塌架落点', frac: 0.5 };
      }
      if (ch === 2) {
        return slot === 1
          ? { sub: '骑楼西口已封 · 红纸影退路截断', frac: 0.54 }
          : { sub: '异灵困入阴轿 · 刀裁断绳水落石出', frac: 0.28 };
      }
      if (ch === 3) {
        return { sub: '名册撕页与除名残籍互证 · 六十三年隐情浮现', frac: 0.26 };
      }
      if (ch === 4) {
        return slot === 1
          ? { sub: '割绳缠固三道 · 神轿金身安然过桥', frac: 0.76 }
          : { sub: '借口遗言拼合 · 急铃压鼓原是救人', frac: 0.5 };
      }
      if (ch === 5) {
        return slot === 1
          ? { sub: '新油续入长明灯 · 头段守灯安稳渡过', frac: 0.78 }
          : slot === 2
            ? { sub: '纸人转首留住阿弟 · 二段守人化险为夷', frac: 0.52 }
            : { sub: '粥粿暖心旧绳认罪 · 全社同守续命灯火', frac: 0.24 };
      }
      if (ch === 6) {
        return slot === 1
          ? { sub: '惊马护油告捷 · 双魂首合破敌先机', frac: 0.78 }
          : slot === 2
            ? { sub: '纸人移形震落铁剪 · 正殿中轴重归通途', frac: 0.52 }
            : { sub: '东西廊殿双魂合鸣 · 剪灯恶徒当场败露', frac: 0.24 };
      }
      if (ch === 7) {
        return slot === 1
          ? { sub: '生魂拉铃救回年轻六叔 · 大老爷显灵竟是阿澄', frac: 0.22 }
          : { sub: '青朱双魂合击重锣 · 五岁幼女惊醒脱险', frac: 0.0 };
      }
      return slot === 1
        ? { sub: '宫门至老街沿途化雾 · 巡境队伍顺遂出街', frac: 0.84 }
        : slot === 2
          ? { sub: '石桥点名认领新轿 · 两岸灯火通明过河', frac: 0.64 }
          : { sub: '西巷亮灯重归复籍 · 破晓归途水到渠成', frac: 0.2 };
    };

    if (this.flags.update1 && !this.seenUpdate1) {
      this.seenUpdate1 = true;
      this.fateText = '命运已改写 ①';
      this.fateT = 0.0;
      const meta = resolveRewriteMeta(1);
      this.triggerFateRewriteCeremony('命运已改写', meta.sub, meta.frac);
      if (!this.stageDirector.spotlight && this.nodes[this.current]) {
        const cp = this.npos(this.current);
        this.triggerStageBeat(cp.x, cp.y, 'truth', { letterbox: true, liangxiang: true, duration: 1.35 });
      }
    }
    if (this.flags.update2 && !this.seenUpdate2) {
      this.seenUpdate2 = true;
      this.fateText = '命运已改写 ②';
      this.fateT = 0.0;
      const meta = resolveRewriteMeta(2);
      this.triggerFateRewriteCeremony('命运已改写', meta.sub, meta.frac);
      if (!this.stageDirector.spotlight && this.nodes[this.current]) {
        const cp = this.npos(this.current);
        this.triggerStageBeat(cp.x, cp.y, 'truth', { letterbox: true, liangxiang: true, duration: 1.35 });
      }
    }
    if ((this.chapter === 5 || this.chapter === 8) && this.flags.update3 && !this.seenUpdate3) {
      this.seenUpdate3 = true;
      this.fateText = '命运已改写 ③';
      this.fateT = 0.0;
      const meta = resolveRewriteMeta(3);
      this.triggerFateRewriteCeremony('命运已改写', meta.sub, meta.frac);
      if (!this.stageDirector.spotlight && this.nodes[this.current]) {
        const cp = this.npos(this.current);
        this.triggerStageBeat(cp.x, cp.y, 'truth', { letterbox: true, liangxiang: true, duration: 1.35 });
      }
    }
    if (this.phase === 'playing') {
      const tNodes = this.getFateTimelineNodes();
      for (let i = 0; i < tNodes.length; i++) {
        const tn = tNodes[i];
        if (tn.kind !== 'milestone') continue;
        if (tn.achieved && !this.seenTimelineMarks[tn.id]) {
          this.seenTimelineMarks[tn.id] = true;
          if (this.fateTimelineStampT[tn.id] === undefined) {
            this.fateTimelineStampT[tn.id] = 0.0;
          }
          if (!this.fateRewriteCeremony) {
            this.triggerFateRewriteCeremony('命轨镌印', `${tn.label} · 已锚定香火节点`, tn.frac);
          }
        }
      }
    }
    if (this.soulDragRecoilT >= 0.0) {
      this.soulDragRecoilT += dt / 0.24;
      if (this.soulDragRecoilT >= 1.0) this.soulDragRecoilT = -1.0;
    }
    // Smooth wide-street edge-panning while Ghost-Trick Drag-to-Possess filament nears screen margins
    if (this.spirit && this.soulDragging && this.soulDragMoved && this.mouseDown && this.chapter >= 2) {
      const edgeZone = 96;
      let edgeDir = 0;
      if (this.mousePos.x < edgeZone) {
        edgeDir = -clamp((edgeZone - this.mousePos.x) / edgeZone, 0, 1);
      } else if (this.mousePos.x > VIEW_W - edgeZone) {
        edgeDir = clamp((this.mousePos.x - (VIEW_W - edgeZone)) / edgeZone, 0, 1);
      }
      if (Math.abs(edgeDir) > 0.02) {
        const maxCam = Math.max(0, this.wideStreetWorldWidth() - VIEW_W);
        const baseGoal = clamp(this.npos(this.current).x - 640.0, 0.0, maxCam);
        const nextOff = this.panOffsetX + edgeDir * 440.0 * dt;
        this.panOffsetX = clamp(baseGoal + nextOff, 0.0, maxCam) - baseGoal;
        this.soulDragWorldPos = vec2(this.mousePos.x + this.camX, this.mousePos.y);
      }
    }

    const targetIncenseUrgency =
      this.phase === 'playing' && !this.spirit && this.remaining > 0.0 && this.remaining <= 30.0
        ? clamp(1.0 - this.remaining / 30.0, 0, 1)
        : 0.0;
    this.incenseUrgency = this.reducedMotion
      ? targetIncenseUrgency
      : lerp(this.incenseUrgency, targetIncenseUrgency, 1 - Math.exp(-5.0 * dt));

    // Falling ash & warm ember specks shed from the burning HUD incense stick (freeze cleanly in Spirit Realm)
    if (this.reducedMotion || !['tutorial', 'explore', 'playing'].includes(this.phase)) {
      if (this.incenseAshMotes.length > 0) this.incenseAshMotes.length = 0;
      this.incenseAshSpawnCd = 0.0;
    } else if (!this.spirit) {
      if (this.incenseAshMotes.length > 0) {
        let wAsh = 0;
        for (let i = 0; i < this.incenseAshMotes.length; i++) {
          const m = this.incenseAshMotes[i];
          m.age += dt;
          m.x += (m.vx + Math.sin(this.fxTime * 3.4 + m.sway) * 11.0) * dt;
          m.y += m.vy * dt;
          m.vy += (m.ember ? 26.0 : 14.0) * dt;
          if (m.age < m.maxAge) this.incenseAshMotes[wAsh++] = m;
        }
        this.incenseAshMotes.length = wAsh;
      }
      if (this.incenseUrgency > 0.04) {
        this.incenseAshSpawnCd -= dt;
        const lowFx = this.fxQuality === 'low';
        if (this.incenseAshSpawnCd <= 0) {
          const cap = lowFx ? 6 : 16;
          if (this.incenseAshMotes.length >= cap) this.incenseAshMotes.shift();
          const maxDur = Math.max(1, this.maxIncenseDuration());
          const frac = clamp(this.remaining / maxDur, 0, 1);
          const tipX = 842 + 286 * frac;
          const isEmber = Math.random() < 0.42 + this.incenseUrgency * 0.36;
          this.incenseAshMotes.push({
            x: tipX + (Math.random() - 0.5) * 4.5,
            y: 49 + Math.random() * 2.5,
            vx: (Math.random() - 0.62) * (12 + this.incenseUrgency * 14),
            vy: 14 + Math.random() * 18 + this.incenseUrgency * 16,
            age: 0,
            maxAge: isEmber ? 0.9 + Math.random() * 0.55 : 1.25 + Math.random() * 0.7,
            size: isEmber ? 1.5 + Math.random() * 1.3 : 1.7 + Math.random() * 1.4,
            ember: isEmber,
            sway: Math.random() * Math.PI * 2,
          });
          const baseInterval = lowFx ? 0.56 : 0.34;
          this.incenseAshSpawnCd = Math.max(0.08, baseInterval - this.incenseUrgency * (lowFx ? 0.24 : 0.22));
        }
      }
    }

    this.audio.tick(dt, this.spiritMix, this.threatMix, {
      chapter: this.chapter,
      phase: this.phase,
      endingT: this.endingT,
      dialogueTyping: this.isDialogueTyping(),
      incenseUrgency: this.incenseUrgency,
      dispelBranch: this.branch6,
    });

    if (this.rekindleT >= 0.0) {
      this.rekindleT += dt / 0.68;
      if (this.rekindleT >= 1.0) this.rekindleT = -1.0;
    }

    if (this.chapter === 1 && this.ch1RewindT >= 0.0) {
      const rewindDur = this.ch1RetryFastRewind ? 0.55 : 1.42;
      this.ch1RewindT += dt / rewindDur;
      if (this.ch1RewindT >= 1.0) {
        this.ch1RewindT = -1.0;
        this.ch1RetryFastRewind = false;
        this.resetCh1CollapsePhysics();
        this.applyCh1PreAccidentNpcStaging();
      } else {
        // Reverse bamboo archway collapse & rushing bystanders smoothly back into '一炷香前'
        const revEase = 1 - Math.pow(this.ch1RewindT, 1.55);
        this.ch1CollapseT = 1.15 * revEase;
        this.npcPos.miaozhu = vec2(
          lerp(264, this.ch1RewindFromMiaozhu.x, revEase),
          lerp(450, this.ch1RewindFromMiaozhu.y, revEase),
        );
        this.npcPos.ayong = vec2(
          lerp(608, this.ch1RewindFromAyong.x, revEase),
          lerp(466, this.ch1RewindFromAyong.y, revEase),
        );
        this.npcPos.xiaoying = vec2(
          lerp(545, this.ch1RewindFromXiaoying.x, revEase),
          lerp(465, this.ch1RewindFromXiaoying.y, revEase),
        );
        this.npcWalking.miaozhu = false;
        this.npcWalking.ayong = false;
        this.npcWalking.xiaoying = false;
        for (const s of this.ch1Shards) {
          s.y -= dt * 115 * (0.4 + this.ch1RewindT);
          s.rot -= dt * 3.2;
          s.alpha = clamp(1 - this.ch1RewindT * 1.25, 0, 1);
        }
      }
    } else if (this.chapter === 1 && this.ch1CollapseT >= 0.0 && (this.phase === 'failure' || this.phase === 'ending')) {
      this.stepCh1CollapsePhysics(dt);
    } else if (this.chapter === 2 && this.ch2CollapseT >= 0.0 && (this.phase === 'failure' || this.phase === 'ending')) {
      const prevT2 = this.ch2CollapseT;
      this.ch2CollapseT += dt;
      if (prevT2 < 0.44 && this.ch2CollapseT >= 0.44 && !this.reducedMotion) {
        this.startShake();
      }
    } else if (this.ch1ShakeAmp > 0) {
      this.ch1ShakeAmp = 0;
      this.ch1ShakeX = 0;
      this.ch1ShakeY = 0;
    }

    if (this.phase === 'failure') {
      if (this.failureDramaT >= 0.0) {
        this.failureDramaT += dt;
      }
      this.failureWait -= dt;
      if (this.failureWait <= 0) this.retry();
    }

    // Spirit-Realm 120ms time-stasis deceleration & snappy 65–90ms Ghost Trick inertia resume
    if (this.reducedMotion) {
      this.spiritTimeScale = this.spirit ? 0.0 : 1.0;
    } else if (this.spirit) {
      this.spiritTimeScale = Math.max(0.0, this.spiritTimeScale - dt / 0.12);
    } else {
      const resumeDur = this.realmFastSnap ? 0.065 : 0.09;
      this.spiritTimeScale = Math.min(1.0, this.spiritTimeScale + dt / resumeDur);
    }

    // Restrained critically-damped cinematic focus zoom (strictly >= 1.0 so edges never expose black filler!)
    if (this.reducedMotion || !playablePhase) {
      this.camZoom = 1.0;
      this.camZoomVel = 0.0;
      this.camFocusZoom = 0.0;
      this.camFocusTimer = 0.0;
    } else {
      if (this.camFocusTimer > 0) {
        this.camFocusTimer = Math.max(0, this.camFocusTimer - dt);
      } else {
        this.camFocusZoom = lerp(this.camFocusZoom, 0, 1 - Math.exp(-3.4 * dt));
        if (this.camFocusZoom < 0.0005) this.camFocusZoom = 0;
      }
      // Subtle edge-cover overscan during active screen shake so shake translations never reveal black border slivers
      const activeShakeMag =
        (this.shakeT >= 0 ? (1 - this.shakeT) * 3.0 : 0) +
        (this.possessShakeT >= 0 ? (1 - this.possessShakeT) * 2.4 : 0) +
        (this.actShakeT >= 0 ? (1 - this.actShakeT) * this.actShakeAmp * 0.85 : 0) +
        Math.hypot(this.ch1ShakeX, this.ch1ShakeY);
      const shakeEdgeCover = activeShakeMag > 0.25 ? clamp((activeShakeMag * 2.2) / VIEW_H, 0.004, 0.022) : 0;
      const targetZoom = clamp(Math.max(1.0 + shakeEdgeCover, (this.spirit ? 1.01 : 1.0) + this.camFocusZoom), 1.0, 1.046);
      const zAccel = (targetZoom - this.camZoom) * 52.0 - this.camZoomVel * 13.8;
      this.camZoomVel += zAccel * dt;
      this.camZoom = clamp(this.camZoom + this.camZoomVel * dt, 1.0, 1.046);
      if (this.camZoom <= 1.0 && this.camZoomVel < 0) {
        this.camZoom = 1.0;
        this.camZoomVel = 0.0;
      }
      if (Math.abs(this.camZoom - targetZoom) < 0.0004 && Math.abs(this.camZoomVel) < 0.002) {
        this.camZoom = targetZoom;
        this.camZoomVel = 0.0;
      }
    }

    // Dynamic wide-street chain-reaction camera bias decay
    if (this.camDramaTimer > 0 && !this.spirit) {
      this.camDramaTimer = Math.max(0, this.camDramaTimer - dt);
    } else {
      this.camDramaTargetX = 0.0;
      this.camDramaTimer = 0.0;
    }
    this.camDramaX = lerp(this.camDramaX, this.camDramaTargetX, 1 - Math.exp(-4.2 * dt));
    if (Math.abs(this.camDramaX) < 0.5 && this.camDramaTargetX === 0) {
      this.camDramaX = 0.0;
    }

    const { minX: camMinX, maxX: camMaxX, worldW: sceneWorldW } = this.getCameraBoundsX();
    let camGoal = camMinX;
    if (camMaxX > camMinX) {
      const { focusX, velX: targetVelX, causalOffsetGoal } = this.resolveControlledCameraTarget();
      if (this.reducedMotion) {
        this.camCausalNpcOffsetX = causalOffsetGoal;
      } else {
        this.camCausalNpcOffsetX = lerp(this.camCausalNpcOffsetX, causalOffsetGoal, 1 - Math.exp(-5.2 * dt));
        if (Math.abs(this.camCausalNpcOffsetX) < 0.35 && causalOffsetGoal === 0) {
          this.camCausalNpcOffsetX = 0.0;
        }
      }
      const trackedFocusX = focusX + this.camCausalNpcOffsetX;
      const baseGoal = clamp(trackedFocusX - VIEW_W * 0.5, camMinX, camMaxX);
      const canPan = ['tutorial', 'explore', 'playing'].includes(this.phase);

      // Taper directional look-ahead smoothly to 0 as the controlled character nears either scene edge
      const distFromEdge = Math.min(trackedFocusX, sceneWorldW - trackedFocusX);
      const edgeTaper = clamp((distFromEdge - VIEW_W * 0.36) / (VIEW_W * 0.24), 0, 1);
      const desiredLookAhead =
        !this.reducedMotion && Math.abs(this.panOffsetX) < 12
          ? clamp(targetVelX * 0.22, -68.0, 68.0) * edgeTaper
          : 0.0;
      this.camLookAheadX = lerp(this.camLookAheadX, desiredLookAhead, 1 - Math.exp(-5.4 * dt));
      if (Math.abs(this.camLookAheadX) < 0.35 && desiredLookAhead === 0) {
        this.camLookAheadX = 0.0;
      }

      if (canPan) {
        const keyDir = (this.panKeyRight ? 1 : 0) - (this.panKeyLeft ? 1 : 0);
        const activelyPanning = keyDir !== 0 || this.panDragging || Math.abs(this.panVelocity) > 4.0;
        if (keyDir !== 0) {
          this.panOffsetX += keyDir * 560.0 * dt;
          this.panVelocity = 0.0;
          this.camDramaTargetX = 0.0;
          this.camDramaTimer = 0.0;
        } else if (!this.panDragging && Math.abs(this.panVelocity) > 4.0) {
          if (this.reducedMotion) {
            this.panVelocity = 0.0;
          } else {
            this.panOffsetX += this.panVelocity * dt;
            this.panVelocity *= Math.exp(-dt * 7.2);
          }
        }
        if (activelyPanning) {
          const unclampedPanCam = baseGoal + this.panOffsetX;
          const clampedPanCam = clamp(unclampedPanCam, camMinX, camMaxX);
          if (clampedPanCam !== unclampedPanCam) {
            // Stop pan momentum immediately when hitting the left/right scene boundary
            this.panVelocity = 0.0;
          }
          this.panOffsetX = clampedPanCam - baseGoal;
        }
      } else {
        this.panVelocity = 0.0;
      }

      camGoal = clamp(baseGoal + this.camLookAheadX + this.panOffsetX + this.camDramaX, camMinX, camMaxX);
    } else {
      // Single-screen scenes (e.g. Ch1 1280px courtyard): keep camera strictly locked at 0 with zero border leak
      this.panOffsetX = 0.0;
      this.panVelocity = 0.0;
      this.camLookAheadX = 0.0;
      this.camVelX = 0.0;
      camGoal = camMinX;
    }

    // Advance flagship Ch1-Ch2 witness cut-in vignette & timeline seal stamp animations
    if (this.witnessCutIn) {
      const rate = this.spirit ? 2.4 : 1.0;
      this.witnessCutIn.t += (dt * rate) / Math.max(0.4, this.witnessCutIn.duration);
      if (this.witnessCutIn.t >= 1.0) {
        this.witnessCutIn = null;
      }
    }
    for (const k of Object.keys(this.fateTimelineStampT)) {
      this.fateTimelineStampT[k] += dt / 0.62;
      if (this.fateTimelineStampT[k] >= 1.0) {
        delete this.fateTimelineStampT[k];
      }
    }
    stepStageDirector(
      this.stageDirector,
      dt,
      this.spirit,
      playablePhase,
      this.reducedMotion,
      this.chapter,
      this.flags,
      this.npcPos,
      this.npcWalking,
    );

    if (this.camSnapBoostT > 0.0) {
      this.camSnapBoostT = Math.max(0.0, this.camSnapBoostT - dt);
    }
    if (this.ch2IntroPanT >= 0.0 && this.chapter === 2 && !this.reducedMotion && playablePhase) {
      this.ch2IntroPanT += dt / 1.15;
      if (this.ch2IntroPanT >= 1.0) {
        this.ch2IntroPanT = -1.0;
        this.camX = this.clampCameraX(camGoal);
        this.camVelX = 0.0;
      } else {
        const pt = clamp(this.ch2IntroPanT, 0, 1);
        const ease = pt < 0.5 ? 4 * pt * pt * pt : 1 - Math.pow(-2 * pt + 2, 3) / 2;
        this.camX = this.clampCameraX(lerp(this.ch2IntroPanFromX, camGoal, ease));
      }
    } else if (this.reducedMotion || camMaxX <= camMinX) {
      this.camX = this.clampCameraX(camGoal);
      this.camVelX = 0.0;
    } else {
      // Critically-damped 2nd-order spring tracking (zeta = 1.0 -> zero overshoot, silky acceleration & stop)
      const omega =
        this.camSnapBoostT > 0.0
          ? lerp(8.4, 13.8, clamp(this.camSnapBoostT / 0.42, 0, 1))
          : this.panDragging
            ? 14.5
            : 7.4;
      const err = camGoal - this.camX;
      const springAccel = err * omega * omega - 2.0 * omega * this.camVelX;
      this.camVelX += springAccel * dt;
      const nextCamX = this.camX + this.camVelX * dt;

      // Hard scene-boundary auto-stop: clamp strictly inside [camMinX, camMaxX] and arrest outward velocity
      if (nextCamX <= camMinX) {
        this.camX = camMinX;
        if (this.camVelX < 0) this.camVelX = 0.0;
      } else if (nextCamX >= camMaxX) {
        this.camX = camMaxX;
        if (this.camVelX > 0) this.camVelX = 0.0;
      } else {
        this.camX = nextCamX;
      }

      if (Math.abs(this.camX - camGoal) < 0.35 && Math.abs(this.camVelX) < 1.5) {
        this.camX = this.clampCameraX(camGoal);
        this.camVelX = 0.0;
      }
    }

    // Smooth radar rotations (paper heads & paper horse)
    const inGame =
      this.phase !== 'title' &&
      this.phase !== 'opening' &&
      this.phase !== 'interlude' &&
      this.phase !== 'epilogue' &&
      !(this.phase === 'ending' && this.endingT >= this.endingDuration);

    if (this.chapter === 2) {
      let goal = 0.0;
      if (inGame && this.oppPos !== '' && this.oppPos !== 'paperfig') {
        goal = clamp((this.npos(this.oppPos).x - this.npos('paperfig').x) * 0.00045, -0.3, 0.3);
      }
      this.paperHeadTilt = lerp(this.paperHeadTilt, goal, 0.08);
    } else if (this.chapter === 3) {
      let goal = 0.0;
      if (inGame && this.opp3Pos !== '' && this.opp3Pos !== 'horse') {
        goal = clamp((this.npos(this.opp3Pos).x - this.npos('horse').x) * 0.0004, -0.16, 0.16);
      }
      this.horse3Rot = lerp(this.horse3Rot, goal, 0.08);
    } else if (this.chapter === 4) {
      let goal = 0.0;
      if (inGame && this.opp4Pos !== '' && this.opp4Pos !== 'paperfig' && !this.bmActive) {
        goal = clamp((this.npos(this.opp4Pos).x - this.npos('paperfig').x) * 0.00045, -0.3, 0.3);
      }
      this.paperHead4Tilt = lerp(this.paperHead4Tilt, goal, 0.08);
    } else if (this.chapter === 5) {
      let rtarget = vec2(0, 0);
      let hasTarget = false;
      if (inGame && this.yield5Left > 0.0) {
        rtarget = CH5_YIELD_POS;
        hasTarget = true;
      } else if (inGame && this.opp5Pos !== '') {
        rtarget = this.npos(this.opp5Pos);
        hasTarget = true;
      }
      let goal = 0.0;
      if (hasTarget && this.opp5Pos !== 'paperfig') {
        goal = clamp((rtarget.x - this.npos('paperfig').x) * 0.00045, -0.3, 0.3);
      }
      this.paperHead5Tilt = lerp(this.paperHead5Tilt, goal, 0.08);
      let hgoal = 0.0;
      if (hasTarget) {
        hgoal = clamp((rtarget.x - this.npos('horse').x) * 0.0004, -0.16, 0.16);
      }
      this.horse5Tilt = lerp(this.horse5Tilt, hgoal, 0.08);
    } else if (this.chapter === 6) {
      // In Ch6 Dual-Spirit Lamp Defense, paper figure & paper horse track Keeper!
      const kp = this.npcPos.keeper;
      if (inGame && kp && this.nodes.paperfig && this.nodes.horse) {
        const pgoal = clamp((kp.x - this.npos('paperfig').x) * 0.00045, -0.3, 0.3);
        const hgoal = clamp((kp.x - this.npos('horse').x) * 0.0004, -0.16, 0.16);
        this.paperHead5Tilt = lerp(this.paperHead5Tilt, pgoal, 0.08);
        this.horse5Tilt = lerp(this.horse5Tilt, hgoal, 0.08);
      }
    } else if (this.chapter === 8) {
      let goal = 0.0;
      if (inGame && !this.flags.update1) {
        const mist6 = CH6_SEG_ANCHOR[this.seg6 - 1] + 380.0;
        goal = clamp((mist6 - this.npos('paperfig').x) * 0.00045, -0.3, 0.3);
      }
      this.paperHead6Tilt = lerp(this.paperHead6Tilt, goal, 0.08);
    }

    this.particles.update(dt, this);
    this.updateHover();
  }

  /**
   * Returns true whenever an active playable nocturnal scene should run the
   * Chaoshan night-patrol flying-insect light-mote loop (飞虫光影循环动画).
   * Automatically hushes once Chapter 8 breaks into clear morning dawn.
   */
  public isTemplePlazaFestivalScene(): boolean {
    if (!['tutorial', 'explore', 'playing', 'failure', 'ending'].includes(this.phase)) {
      return false;
    }
    if (this.chapter === 8 && this.seg6 === 6 && Boolean(this.flags.update1) && !this.spirit) {
      return false;
    }
    return true;
  }

  private collectFestivalLanternAnchors(): Array<{ x: number; y: number; nodeId?: string; dy?: number }> {
    const anchors: Array<{ x: number; y: number; nodeId?: string; dy?: number }> = [];
    const stage = this.visualStage();
    const pushNode = (id: string, dy = -16) => {
      if (!this.nodes[id]) return;
      const p = this.npos(id);
      anchors.push({ x: p.x, y: p.y + dy, nodeId: id, dy });
    };

    if (stage === 1) {
      pushNode('lantern', -6);
      pushNode('incense', -36);
      pushNode('candle', -28);
      pushNode('palanquin', -28);
      anchors.push(
        { x: 168, y: 242 },
        { x: 356, y: 268 },
        { x: 690, y: 256 },
        { x: 1068, y: 264 },
      );
    } else if (stage === 2) {
      pushNode('lampstand', -8);
      pushNode('censer', -14);
      pushNode('palanquin', -28);
      pushNode('minisedan', -18);
      anchors.push(
        { x: 240, y: 278 },
        { x: 845, y: 248 },
        { x: 1490, y: 282 },
        { x: 2160, y: 266 },
      );
    } else if (stage === 3) {
      pushNode('hallcenser', -30);
      pushNode('oldcenser', -28);
      pushNode('bell', -24);
      anchors.push(
        { x: 165, y: 238 },
        { x: 648, y: 244 },
        { x: 1120, y: 310 },
        { x: 2040, y: 326 },
      );
    } else if (stage === 4) {
      pushNode('lampstand', -8);
      pushNode('riverlamp', 4);
      pushNode('shrine', 10);
      anchors.push(
        { x: 320, y: 292 },
        { x: 980, y: 338 },
        { x: 1620, y: 356 },
        { x: 2220, y: 332 },
      );
    } else if (stage === 5) {
      pushNode('everlamp', -12);
      pushNode('candle', -28);
      pushNode('porridge', -16);
      anchors.push(
        { x: 420, y: 266 },
        { x: 1180, y: 304 },
        { x: 1940, y: 296 },
        { x: 2680, y: 312 },
      );
    } else {
      pushNode('everlamp', -12);
      pushNode('palanquin', -26);
      pushNode('lampstand', -10);
      pushNode('censer', -16);
      anchors.push(
        { x: 380, y: 274 },
        { x: 1140, y: 254 },
        { x: 1960, y: 288 },
        { x: 2760, y: 296 },
      );
    }
    return anchors;
  }

  private createFestivalParticle(
    kind: FestivalParticleKind,
    x: number,
    y: number,
    randomAge = false,
    anchorMeta?: { nodeId?: string; dy?: number; persistent?: boolean },
  ): FestivalParticle {
    const breeze = this.sampleBreeze(x, y, Math.random() * 10);
    const windSign = breeze.dirX >= 0 ? 1 : -1;

    if (kind === 'lanternInsect') {
      const persistent = anchorMeta?.persistent ?? true;
      const maxAge = persistent ? 999999 : 6.0 + Math.random() * 4.0;
      const loopPhase = Math.random() * Math.PI * 2;
      const swayPhase = Math.random() * Math.PI * 2;
      const breathPhase = Math.random() * Math.PI * 2;
      // Slow serene loop angular velocity (~16s to 34s per full figure-8 cycle)
      const loopSpeed = (0.18 + Math.random() * 0.24) * (Math.random() < 0.5 ? 1 : -1);
      // Calm semi-transparent breathing (~5.5s to 11s per breath cycle)
      const breathSpeed = 0.56 + Math.random() * 0.58;
      const orbitR = 34 + Math.random() * 58;
      const orbitRy = 16 + Math.random() * 28;
      // Clamp vertical anchor to mid/lower atmosphere (y in [165..465]) so light-spots never sit in the upper night sky like stars
      const safeY = clamp(y, 165, 465);
      const sx =
        x +
        Math.sin(loopPhase) * orbitR +
        Math.cos(loopPhase * 0.5 + swayPhase) * orbitR * 0.34;
      const sy = clamp(
        safeY +
          Math.sin(loopPhase * 1.5 + swayPhase) * orbitRy +
          Math.cos(loopPhase * 0.5) * orbitRy * 0.28,
        132,
        515,
      );
      const peakAlpha = 0.19 + Math.random() * 0.15;
      const initBreath = 0.5 - 0.5 * Math.cos(breathPhase);
      return {
        kind,
        x: sx,
        y: sy,
        prevX: sx,
        prevY: sy,
        vx: 0,
        vy: 0,
        age: randomAge ? Math.random() * 10 : 0,
        maxAge,
        size: 6.2 + Math.random() * 5.8,
        alpha: peakAlpha,
        swayPhase,
        twinkleFreq: loopSpeed,
        warmth: Math.random(),
        depth: 0.78 + Math.random() * 0.36,
        anchorX: x,
        anchorY: safeY,
        anchorNodeId: anchorMeta?.nodeId,
        anchorDy: anchorMeta?.dy,
        orbitR,
        orbitRy,
        loopPhase,
        breathPhase,
        breathSpeed,
        breathAlpha: peakAlpha * (0.24 + 0.76 * initBreath),
        breathScale: 0.85 + 0.28 * initBreath,
        lightCatch: 0.65,
        persistentLoop: persistent,
      };
    }

    // lanternEmber: short-lived soft warm motes emitted only on explicit Trick actuation bursts
    const maxAge = 2.0 + Math.random() * 1.8;
    const vx = windSign * (6 + Math.random() * 14) + (Math.random() - 0.5) * 10;
    const vy = -(10 + Math.random() * 18);
    const age = randomAge ? Math.random() * maxAge : 0;
    const sx = x + vx * age * 0.35;
    const sy = y + vy * age * 0.35;
    return {
      kind,
      x: sx,
      y: sy,
      prevX: sx,
      prevY: sy,
      vx,
      vy,
      age,
      maxAge,
      size: 2.2 + Math.random() * 1.8,
      alpha: 0.28 + Math.random() * 0.18,
      swayPhase: Math.random() * Math.PI * 2,
      twinkleFreq: 1.1 + Math.random() * 0.9,
      warmth: 0.35 + Math.random() * 0.65,
      depth: 0.85 + Math.random() * 0.3,
      persistentLoop: false,
    };
  }

  /** Emits a soft burst of warm motes on explicit fire/lantern Trick actuation without displacing persistent looping insects. */
  public spawnFestivalBurst(
    worldX: number,
    worldY: number,
    kind: FestivalParticleKind = 'lanternEmber',
    count = 5,
  ): void {
    const extraCap = this.fxQuality === 'low' ? 26 : this.fxQuality === 'high' ? 68 : 48;
    for (let i = 0; i < count; i++) {
      if (this.festivalParticles.length >= extraCap) {
        const dropIdx = this.festivalParticles.findIndex((pt) => !pt.persistentLoop);
        if (dropIdx >= 0) {
          this.festivalParticles.splice(dropIdx, 1);
        } else {
          break;
        }
      }
      const p = this.createFestivalParticle(
        kind,
        worldX + (Math.random() - 0.5) * 20,
        worldY + (Math.random() - 0.5) * 14,
        false,
        { persistent: false },
      );
      if (kind === 'lanternEmber') {
        p.vx += (Math.random() - 0.5) * 14;
        p.vy -= 6 + Math.random() * 12;
      }
      this.festivalParticles.push(p);
    }
  }

  private seedFestivalParticles(): void {
    this.festivalParticles.length = 0;
    const stage = this.visualStage();
    const worldW = this.getSceneWorldWidth(stage);
    const qScale = this.fxQuality === 'low' ? 0.5 : this.fxQuality === 'high' ? 1.25 : 1.0;
    const densityMult = worldW >= 3000 ? 1.75 : worldW >= 2400 ? 1.45 : 1.0;
    const insectCount = Math.max(6, Math.round(14 * densityMult * qScale));
    const anchors = this.collectFestivalLanternAnchors();

    for (let i = 0; i < insectCount; i++) {
      // 72% weave around warm lantern/candle/eave light pools; 28% glide lazily across damp courtyard/foliage air
      const useAnchor = anchors.length > 0 && i % 7 !== 6 && i % 7 !== 3;
      if (useAnchor) {
        const a = anchors[i % anchors.length];
        this.festivalParticles.push(
          this.createFestivalParticle(
            'lanternInsect',
            clamp(a.x + (Math.random() - 0.5) * 42, 48, worldW - 48),
            clamp(a.y + 18 + (Math.random() - 0.5) * 36, 170, 455),
            true,
            { nodeId: a.nodeId, dy: (a.dy ?? -16) + 18, persistent: true },
          ),
        );
      } else {
        const bandX = ((i + 0.5) / insectCount) * (worldW - 140) + 70 + (Math.random() - 0.5) * 90;
        const bandY = 215 + Math.random() * 235;
        this.festivalParticles.push(
          this.createFestivalParticle(
            'lanternInsect',
            clamp(bandX, 56, worldW - 56),
            bandY,
            true,
            { persistent: true },
          ),
        );
      }
    }
  }

  private stepFestivalParticles(dt: number, livingRate: number): void {
    if (!this.isTemplePlazaFestivalScene()) {
      if (this.festivalParticles.length > 0) this.festivalParticles.length = 0;
      if (this.festivalSkyFlashes.length > 0) this.festivalSkyFlashes.length = 0;
      this.lastFestivalSceneKey = '';
      return;
    }

    const stage = this.visualStage();
    const sceneKey = `${this.chapter}:${stage}`;
    if (sceneKey !== this.lastFestivalSceneKey) {
      this.lastFestivalSceneKey = sceneKey;
      this.seedFestivalParticles();
      this.festivalSkyFlashes.length = 0;
      this.festivalFireworkCd = 0;
      this.festivalFireworkAudioCd = 0;
      this.festivalEmberCd = 0;
    }

    if (this.festivalSkyFlashes.length > 0) {
      this.festivalSkyFlashes.length = 0;
    }

    const TAU_LOCAL = Math.PI * 2;
    const worldW = this.getSceneWorldWidth(stage);
    const motionScale = this.reducedMotion ? 0.22 : 1.0;
    // Living-Realm full serene drift; Spirit-Realm hushes cleanly to near-stillness
    const moveDt = dt * clamp(livingRate, 0.015, 1.0) * motionScale;
    const breathDt = dt * clamp(lerp(0.08, 1.0, livingRate), 0.05, 1.0) * (this.reducedMotion ? 0.35 : 1.0);

    if (this.festivalParticles.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.festivalParticles.length; i++) {
        const p = this.festivalParticles[i];
        if (!p.persistentLoop) {
          p.age += moveDt;
          if (p.age >= p.maxAge) continue;
        }

        p.prevX = p.x;
        p.prevY = p.y;

        if (p.kind === 'lanternInsect') {
          // Track moving prop anchor smoothly if tethered to a scene node (e.g. swaying lantern or carried palanquin)
          if (p.anchorNodeId && this.nodes[p.anchorNodeId]) {
            const np = this.npos(p.anchorNodeId);
            const goalAx = clamp(np.x, 42, worldW - 42);
            const goalAy = clamp(np.y + (p.anchorDy ?? 0), 165, 465);
            p.anchorX = lerp(p.anchorX ?? goalAx, goalAx, clamp(moveDt * 2.4, 0, 1));
            p.anchorY = lerp(p.anchorY ?? goalAy, goalAy, clamp(moveDt * 2.4, 0, 1));
          }

          // Advance continuous wrapped loop & breathing phases (seamless infinite cycle, zero pop-in/out)
          const nextLoop = ((p.loopPhase ?? 0) + p.twinkleFreq * moveDt) % TAU_LOCAL;
          p.loopPhase = nextLoop < 0 ? nextLoop + TAU_LOCAL : nextLoop;
          const nextBreath = ((p.breathPhase ?? 0) + (p.breathSpeed ?? 0.8) * breathDt) % TAU_LOCAL;
          p.breathPhase = nextBreath;

          const ax = p.anchorX ?? p.x;
          const ay = p.anchorY ?? p.y;
          const rx = p.orbitR ?? 48;
          const ry = p.orbitRy ?? 22;
          const lp = p.loopPhase;
          const b = this.sampleBreeze(p.x, p.y, p.swayPhase);

          // Slow multi-harmonic figure-8 / curved patrol drift gently Riding the night breeze
          const targetX = clamp(
            ax +
              Math.sin(lp) * rx +
              Math.cos(lp * 0.5 + p.swayPhase) * (rx * 0.36) +
              b.x * 11.0 * p.depth,
            24,
            worldW - 24,
          );
          const targetY = clamp(
            ay +
              Math.sin(lp * 1.5 + p.swayPhase) * ry +
              Math.cos(lp * 0.5) * (ry * 0.30) +
              b.y * 5.5 * p.depth,
            128,
            520,
          );

          const followK = clamp(moveDt * 2.2, 0, 1);
          p.x = lerp(p.x, targetX, followK);
          p.y = lerp(p.y, targetY, followK);

          // Smooth C∞ raised-cosine translucent breathing wave (never harsh or star-like)
          const rawWave = 0.5 - 0.5 * Math.cos(p.breathPhase);
          const shapedBreath = Math.pow(rawWave, 1.25);
          const distToAnchor = Math.hypot(p.x - ax, p.y - ay);
          const maxSpan = Math.max(28, rx * 1.32);
          p.lightCatch = p.anchorNodeId
            ? clamp(1.0 - distToAnchor / maxSpan, 0.18, 1.0)
            : clamp(0.32 + 0.38 * rawWave, 0.2, 0.72);
          p.breathAlpha = p.alpha * (0.16 + 0.84 * shapedBreath);
          p.breathScale = 0.82 + 0.34 * shapedBreath;
        } else {
          const b = this.sampleBreeze(p.x, p.y, p.swayPhase);
          const windPushX = (b.x * 20.0 + b.turbulence * 8.0) * p.depth;
          const windPushY = b.y * 8.0 * p.depth;
          const drag = Math.exp(-0.9 * moveDt);
          p.vx *= drag;
          p.vy = p.vy * drag - 5.0 * moveDt;
          p.x += (p.vx + windPushX) * moveDt;
          p.y += (p.vy + windPushY) * moveDt;
          if (p.y < -32 || p.y > VIEW_H + 36) continue;
        }

        this.festivalParticles[writeIdx++] = p;
      }
      this.festivalParticles.length = writeIdx;
    }
  }

  // ================= Input =================
  public onKeyDown(code: string, key: string): void {
    if (code === 'F9') {
      this.toggleLayerDebugMode();
      return;
    }
    if (code === 'F8') {
      if (!this.layerDebugMode) {
        this.layerDebugMode = true;
      }
      this.cycleLayerDebugBackdrop();
      return;
    }
    this.audio.unlock();
    this.cancelIntroPan();
    if (this.paused && code !== 'Escape') return;
    const k = key.toLowerCase();

    if (code === 'Enter') {
      if (this.phase === 'opening') this.advanceOpening();
      else if (this.phase === 'interlude') this.advanceInterlude();
      else if (this.phase === 'epilogue') {
        if (this.useExternalEndingUi && !this.epilogueFullReveal) {
          this.revealAllEpilogue();
        } else {
          this.phase = 'title';
          this.notify();
        }
      } else if (this.phase === 'title') {
        if (this.hasSave8) this.continueGame8();
        else if (this.hasSave7) this.continueGame7();
        else if (this.hasSave6) this.continueGame6();
        else if (this.hasSave5) this.continueGame5();
        else if (this.hasSave4) this.continueGame4();
        else if (this.hasSave3) this.continueGame3();
        else if (this.hasSave2) this.continueGame2();
        else if (this.hasSave) this.continueGame();
        else this.startOpening();
      } else if (this.phase === 'ending') {
        if (!this.useExternalEndingUi) {
          if (this.chapter !== 1) this.pauseToTitle();
          else this.startGame();
        }
      } else if (
        this.phase === 'failure' &&
        (this.chapter !== 1 || this.ch1CollapseT < 0 || this.ch1CollapseT >= 0.72) &&
        (this.chapter !== 2 || this.ch2CollapseT < 0 || this.ch2CollapseT >= 0.68)
      ) {
        this.retry();
      }
    } else if (code === 'ArrowLeft' && this.phase === 'opening') {
      this.prevOpening();
    } else if (code === 'ArrowRight' && this.phase === 'opening') {
      this.advanceOpening();
    } else if (code === 'ArrowLeft' && this.phase === 'interlude') {
      this.prevInterlude();
    } else if (code === 'ArrowRight' && this.phase === 'interlude') {
      this.advanceInterlude();
    } else if (code === 'Space') {
      if (this.phase === 'opening') this.advanceOpening();
      else if (this.phase === 'interlude') this.advanceInterlude();
      else if (this.phase === 'epilogue' && !this.epilogueFullReveal) {
        this.revealAllEpilogue();
      } else if (
        ['tutorial', 'explore', 'playing', 'failure'].includes(this.phase) &&
        this.isDialogueTyping()
      ) {
        this.completeDialogue();
      }
    } else if (code === 'Escape') {
      if (this.paused) this.setPaused(false);
      else if (this.phase === 'opening') this.startGame();
      else if (this.phase === 'interlude') this.skipInterlude();
      else if (this.phase === 'epilogue') {
        this.phase = 'title';
        this.notify();
      } else if (['tutorial', 'explore', 'playing', 'failure'].includes(this.phase)) this.setPaused(true);
    } else if (code === 'KeyQ' || k === 'q') {
      if (this.isDualSpiritChapter() && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.switchActiveSpirit();
      }
    } else if (k === 'c') {
      if (this.phase === 'title' && this.hasSave) this.continueGame();
    } else if (k === '2') {
      if (this.phase === 'title') {
        if (this.hasSave2) this.continueGame2();
        else this.startInterlude(1);
      }
    } else if (k === '3') {
      if (this.phase === 'title') {
        if (this.hasSave3) this.continueGame3();
        else this.startChapter3();
      }
    } else if (k === '4') {
      if (this.phase === 'title') {
        if (this.hasSave4) this.continueGame4();
        else this.startChapter4();
      } else {
        this.timeScale = 4.0;
        this.notify();
      }
    } else if (k === '5') {
      if (this.phase === 'title') {
        if (this.hasSave5) this.continueGame5();
        else this.startChapter5();
      }
    } else if (k === '6') {
      if (this.phase === 'title') {
        if (this.hasSave6) this.continueGame6();
        else this.startInterlude(2);
      }
    } else if (k === '7') {
      if (this.phase === 'title') {
        if (this.hasSave7) this.continueGame7();
        else this.startInterlude(3);
      }
    } else if (k === '8') {
      if (this.phase === 'title') {
        if (this.hasSave8) this.continueGame8();
        else this.startChapter8();
      }
    } else if (k === 't') {
      if (this.phase === 'title' && this.allClear) this.enterEpilogue();
    } else if (code === 'Tab') {
      if (['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.setSpirit(!this.spirit);
      }
    } else if (k === 'e') {
      if (this.shouldUseCh1UmbrellaCharge()) {
        this.beginCh1UmbrellaCharge('hold');
      } else {
        this.act();
      }
    } else if (k === 'f') {
      this.startIncense();
    } else if (k === 'h') {
      this.showHint();
    } else if (k === 'r') {
      if (
        this.phase === 'failure' &&
        (this.chapter !== 1 || this.ch1CollapseT < 0 || this.ch1CollapseT >= 0.72) &&
        (this.chapter !== 2 || this.ch2CollapseT < 0 || this.ch2CollapseT >= 0.68) &&
        (this.chapter < 3 || this.failureDramaT < 0 || this.failureDramaT >= 0.68)
      ) {
        this.retry();
      } else if (this.canTransposeCh7Paper()) {
        this.transposeCh7PaperCraft();
      }
    } else if (k === '1') {
      this.timeScale = 1.0;
      this.notify();
    } else if (code === 'Home') {
      if (this.chapter >= 2 && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.recenterCamera();
      }
    } else if (code === 'ArrowUp' || k === 'w') {
      if (!this.isAdiPickupLocked() && this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.jumpDirectionally(0, -1);
      }
    } else if (code === 'ArrowDown' || k === 's') {
      if (!this.isAdiPickupLocked() && this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
        this.jumpDirectionally(0, 1);
      }
    } else if (code === 'ArrowLeft' || k === 'a') {
      if (this.isAdiPickupLocked()) return;
      const jumped =
        this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)
          ? this.jumpDirectionally(-1, 0)
          : false;
      if (!jumped && this.chapter >= 2) {
        this.panKeyLeft = true;
      }
    } else if (code === 'ArrowRight' || k === 'd') {
      if (this.isAdiPickupLocked()) return;
      const jumped =
        this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)
          ? this.jumpDirectionally(1, 0)
          : false;
      if (!jumped && this.chapter >= 2) {
        this.panKeyRight = true;
      }
    }
  }

  public onKeyUp(code: string, key = ''): void {
    const k = key.toLowerCase();
    if (code === 'ArrowLeft' || k === 'a') this.panKeyLeft = false;
    if (code === 'ArrowRight' || k === 'd') this.panKeyRight = false;
    if (code === 'KeyE' || k === 'e') this.releaseCh1UmbrellaCharge();
  }

  public clearPanKeys(): void {
    this.panKeyLeft = false;
    this.panKeyRight = false;
    this.panVelocity = 0.0;
    this.releaseCh1UmbrellaCharge();
  }

  public setPanKeys(left: boolean, right: boolean): void {
    this.panKeyLeft = left;
    this.panKeyRight = right;
  }

  public nudgeWidePan(deltaWorldX: number): void {
    if (this.chapter < 2 || !this.nodes[this.current]) return;
    const maxCam = this.wideStreetWorldWidth() - VIEW_W;
    if (maxCam <= 0) return;
    const baseGoal = clamp(this.npos(this.current).x - VIEW_W * 0.5, 0.0, maxCam);
    const nextCam = clamp(baseGoal + this.panOffsetX + deltaWorldX, 0.0, maxCam);
    this.panOffsetX = nextCam - baseGoal;
    this.panVelocity = 0.0;
  }

  public togglePlaySpeed(): void {
    if (this.phase !== 'playing') return;
    this.timeScale = this.timeScale > 1.5 ? 1.0 : 4.0;
    this.notify();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.notify();
  }

  public spiritRulerVisible(): boolean {
    return (
      this.chapter >= 2 &&
      this.spirit &&
      !this.paused &&
      ['tutorial', 'explore', 'playing'].includes(this.phase)
    );
  }

  public spiritRulerRect(): Rect {
    // Lift ruler slightly on mobile touch bar layouts so thumb controls never crowd the scroll track
    return { x: 330, y: this.useExternalTouchBar ? 506 : 524, w: 620, h: 38 };
  }

  /** Canonical pixel width of the active chapter's background artwork (matches drawBackgroundLayer 1:1) */
  public getSceneWorldWidth(stage = this.visualStage()): number {
    if (stage === 1) return VIEW_W;
    return stage >= 5 ? 3200.0 : 2560.0;
  }

  /** Strict horizontal camera bounds [minX, maxX] guaranteeing zero black edge filler on either side */
  public getCameraBoundsX(): { minX: number; maxX: number; worldW: number } {
    const worldW = this.getSceneWorldWidth();
    return {
      minX: 0.0,
      maxX: Math.max(0.0, worldW - VIEW_W),
      worldW,
    };
  }

  /** Clamps any camera X strictly inside the active scene's rendered artwork bounds */
  private clampCameraX(rawX: number): number {
    const { minX, maxX } = this.getCameraBoundsX();
    return clamp(rawX, minX, maxX);
  }

  /**
   * Resolves the live world X & horizontal velocity of the currently controlled character
   * (Acheng spirit avatar during jumps/drags/hover, dual-spirit Azao in Ch7, or the active walking
   * protagonist/NPC in Living Realm) so the camera tracks movement smoothly instead of snapping node-to-node.
   */
  public getEndingFocusWorldX(): number {
    if (this.chapter === 2) return this.endingT >= 2.05 ? 1520 : 1445;
    if (this.chapter === 3) {
      if (this.endingBeat >= 3) return 1480;
      if (this.endingBeat === 2) return 1220;
      return 1034;
    }
    if (this.chapter === 4) {
      if (this.endingBeat >= 3) return 2160;
      if (this.endingBeat === 2) return 1380;
      return 2042;
    }
    if (this.chapter === 5) {
      if (this.endingBeat >= 3) return 760;
      if (this.endingBeat === 2) return 1460;
      return 560;
    }
    if (this.chapter === 6) {
      if (this.endingBeat >= 3) return 320;
      if (this.endingBeat === 2) return 1060;
      return 1310;
    }
    if (this.chapter === 7) {
      if (this.endingBeat >= 3) return 1980;
      if (this.endingBeat === 2) return 1060;
      return 1980;
    }
    if (this.chapter === 8) {
      if (this.endingBeat >= 2) return 640;
      return this.nodes.sign ? this.npos('sign').x : 587;
    }
    return 1018;
  }

  private advanceEndingBeats(): void {
    const et = this.endingT;
    if (this.chapter === 1) {
      if (this.ch1EndingBeat < 2 && et >= 1.12) {
        this.ch1EndingBeat = 2;
        this.endingBeat = 2;
        this.audio.playClueChime();
        if (!this.reducedMotion) {
          this.triggerCameraFocus(988, 496, 0.024, 1.05);
        }
        this.say(
          '阿澄',
          '我的灵光落回摔裂的花灯残骸。微光映亮断落的主绳——断口齐整如利刃齐裁，绝不是风磨断的。',
        );
        this.completeDialogue();
      }
      if (et >= 2.20 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.ch1EndingBeat = 3;
        this.endingBeat = 3;
        this.playBellLow();
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1148, 446, 0.026, 1.1);
        }
        this.say(
          '阿澄',
          '雨幕尽头的宫门外，慢半拍传出第二声急促轿铃——我猛然想起，傍晚我从竹棚坠落前一拍，耳边也响过这么一声急铃！眼看阿弟紧扶轿杠随队迈出宫门，我忙顺着轿杠灵丝附入大老爷神轿，一路跟进了溪尾老街。',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 2) {
      if (et >= 2.05 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.ch2EndingBeat = 2;
        this.endingBeat = 2;
        this.playBellLow();
        this.audio.playClueChime();
        this.camSnapBoostT = 0.42;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1505, 468, 0.024, 1.15);
        }
        this.pushStageBark('ayong', '八人全在轿杠边……浅水洼里怎映出第九双湿草鞋？！', 'startled', 2.4);
        this.say(
          '阿勇',
          '前头石桥去不得！茶幌与桥口接连遭快刀割绳，怕是有内鬼混进了队伍——先把今晚名册上的八名轿夫挨个点清！一、二……八……慢着！八个人全在神轿杠边，怎地纸小轿旁的浅水洼里竟映出一双浸透泥水的旧草鞋与褪色号衣下摆……抬头看，轿旁怎多站了第九个背影？！快退回宗祠核查名册！',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 3) {
      if (this.endingBeat < 2 && et >= 1.15) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.42;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1220, 492, 0.024, 1.05);
        }
        this.say(
          '阿澄',
          '余音里，纸扎马旁浮现一缕学步借形的淡影与齐整残纸——它一路跟着学我落步，从未伤过一人，只是急着替旧轿寻回漏掉的路。',
        );
        this.completeDialogue();
      }
      if (et >= 2.25 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        this.playBellLow();
        this.camSnapBoostT = 0.42;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1480, 476, 0.024, 1.1);
        }
        this.pushStageBark('liushu', '桥头风紧，抬稳大老爷金身，起轿！', 'callout', 2.2);
        this.say(
          '阿澄',
          '祠堂东门外浓雾涌动，远方溪桥忽然顺风传来一声孤零零的系桥铜铃——队伍正朝老木桥起轿续行。',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 4) {
      if (this.endingBeat < 2 && et >= 1.15) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.48;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1380, 350, 0.024, 1.05);
        }
        this.pushStageBark('xiaoying', '割桥栏绳那会儿，六叔公人还在祠堂前厅！', 'startled', 2.3);
        this.say(
          '阿澄',
          '桥栏新割口落下时，六叔公人明明还在祠堂前厅与众人对质——连割三绳伪造凶兆的真凶另有其人，陈阿灶困在六十三年前的循环里，一路都在替我们示警救人！',
        );
        this.completeDialogue();
      }
      if (et >= 2.25 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        this.playBellLow();
        this.camSnapBoostT = 0.5;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(2180, 355, 0.028, 1.2);
        }
        this.triggerStageBeat(2238, 360, 'truth', {
          letterbox: true,
          flash: 'warm',
          duration: 1.3,
        });
        this.say(
          '阿澄',
          '三更鼓声越过溪面，心虚的管事叔竟借「连出三凶兆，老爷不肯过河」传下急令，强逼全队撤回王爷宫守夜！阿弟咬牙扶稳轿杠随队回宫，我也顺着灵丝折返——后厢那盏吊命长明灯下，真正的秘密正要揭开。',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 5) {
      if (this.endingBeat < 2 && et >= 1.15) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.48;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1480, 476, 0.026, 1.05);
        }
        this.pushStageBark('adi', '哥……庙祝公说只要长明灯不灭，老爷就能把你的魂带回来！', 'relieved', 2.3);
        this.say(
          '阿澄',
          '阿弟怀中那支「逢冲则避」竹签泛起青瓷微光——原来我坠棚并未丧命，肉身就在王爷宫后厢靠长明灯吊魂续命！阿弟哑着嗓子顶班扛轿、死揣竹签，根本不是替亡兄尽孝，而是在替昏迷的我招魂！',
        );
        this.completeDialogue();
      }
      if (et >= 2.25 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        this.playBellLow();
        this.camSnapBoostT = 0.5;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(760, 446, 0.026, 1.15);
        }
        this.say(
          '阿澄',
          '骤然间宫门暗影一晃！见三绳凶兆都没能断绝重走西巷之念，彻底疯魔的管事叔竟攥着割绳铁剪潜入正殿，认定后厢走魂的我成了引煞进村的媒介，要亲手剪灭长明灯「断魂灭煞」！',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 6) {
      if (this.endingBeat < 2 && et >= 1.15) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.46;
        const holdX = clamp(this.npcPos.keeper?.x ?? 1060, 820, 1280);
        if (this.npcPos.keeper) this.npcPos.keeper.x = holdX;
        if (this.npcPos.ayong && Math.abs(this.npcPos.ayong.x - (holdX + 95)) > 220) {
          this.npcPos.ayong = vec2(holdX + 245, 474);
        }
        if (this.npcPos.xiaoying && Math.abs(this.npcPos.xiaoying.x - (holdX - 92)) > 220) {
          this.npcPos.xiaoying = vec2(holdX - 242, 484);
        }
        if (this.npcPos.liushu && Math.abs(this.npcPos.liushu.x - (holdX + 185)) > 240) {
          this.npcPos.liushu = vec2(holdX + 335, 474);
        }
        if (!this.reducedMotion) {
          this.triggerCameraFocus(holdX, 480, 0.026, 1.05);
        }
        this.pushStageBark('xiaoying', '割绳铁剪全在这儿，你还要拿迷信害死阿澄哥吗！', 'callout', 2.3);
        this.say(
          '管事叔',
          '阿勇、小英与六叔公合围正殿，落地铁剪人赃并获！管事叔瘫跪在地哭喊出实情：他祖父当年带头掘口泄洪、布下断路镇煞局，他怕今晚重开西巷破局反噬自家香火，才连割三绳伪造凶兆、甚至企图剪灯断魂！',
        );
        this.completeDialogue();
      }
      if (et >= 2.25 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        this.playBellLow();
        this.camSnapBoostT = 0.5;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(320, 446, 0.028, 1.2);
        }
        this.triggerStageBeat(320, 440, 'truth', {
          letterbox: true,
          flash: 'warm',
          duration: 1.35,
        });
        this.say(
          '阿澄',
          '慌乱挣扎间，管事叔手肘猛撞灯案，六十三年未灭的长明灯铜盏骤然倾翻，灯油泼洒一地！将熄灯芯与引路纸轿轰然共振，漫天香灰倒卷升空，将我与陈阿灶双双卷入六十三年前的山洪雨夜！',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 7) {
      if (this.endingBeat < 2 && et >= 1.15) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.48;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1060, 355, 0.025, 1.05);
        }
        this.pushStageBark('liushu', '是西巷求救的重锣！阿灶哥还在对岸救人！', 'startled', 2.3);
        this.say(
          '阿澄',
          '青朱双魂合击敲响东岸开道重锣！桥西村民跪地哭喊「大老爷显灵保佑主村」——原来全村拜了六十三年的神明竟是我自己！而锣声穿透暴雨惊醒五岁幼女莲婶爬上高坡，陈阿灶望见洪水中自己的遗体，终于释怀走出六十三年循环！',
        );
        this.completeDialogue();
      }
      if (et >= 2.25 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        this.playBellLow();
        this.camSnapBoostT = 0.45;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(1980, 350, 0.024, 1.15);
        }
        this.pushStageBark('liushu', '最后一程过石桥进西巷——我们亲自把路走完！', 'callout', 2.4);
        this.say(
          '六叔公',
          '逆流香灰化作五更破晓微光。八十多岁的六叔公扶稳重燃的长明灯，脱下外褂亲自扛起神轿前杠：「天快亮了，最后一程过石桥进西巷——我们亲自把路走完！」',
        );
        this.completeDialogue();
      }
      return;
    }

    if (this.chapter === 8) {
      if (this.endingBeat < 2 && et >= 1.55) {
        this.endingBeat = 2;
        this.audio.playClueChime();
        this.camSnapBoostT = 0.45;
        if (!this.reducedMotion) {
          this.triggerCameraFocus(640, 438, 0.024, 1.3);
        }
        if (this.branch6) {
          this.say(
            '阿澄',
            '一路未曾以应答送陈阿灶瞑目，他已静静散入晨风，无人替我稳住续命香最后半寸余火。青瓷魂丝在晓风中轻轻碎作流萤。',
          );
        } else {
          this.ch5LampBloomT = 0.0;
          this.ch5LampBloomPos = this.nodes.everlamp ? this.npos('everlamp') : vec2(255, 440);
          this.pushStageBark('miaozhu', '看哪！西巷门楼的灯笼全都亮起来了！', 'relieved', 2.4);
          this.say(
            '陈阿灶',
            '续命香燃至最后半寸，陈阿灶以最后一缕温润纸火稳稳托住香头，朝我含笑一颔首：「路补全了，回去吧。」',
          );
        }
        this.completeDialogue();
      }
      if (et >= 3.05 && !this.hookBellDone) {
        this.hookBellDone = true;
        this.endingBeat = 3;
        if (this.branch6) {
          this.playBellLow();
          this.pushStageBark('adi', '哥……路走完了，我会好好活下去。', 'relieved', 2.6);
          this.say(
            '阿澄',
            '清冷破晓阳光越过宫墙时，我化作一缕青烟在阿弟泪眼里轻轻挥别。路走完了，愿你替我把往后的元宵都看遍。',
          );
        } else {
          this.audio.playDawnChime();
          this.pushStageBark('adi', '哥！你睁眼了！！大伙快来，我哥醒了！', 'callout', 2.6);
          this.say(
            '阿澄',
            '金暖晨光漫进偏殿，我猛地吸进一口清甜晨气缓缓睁眼——阿弟扑到榻前失声痛哭。天亮了，我们都活着。',
          );
        }
        this.completeDialogue();
      }
    }
  }

  private resolveControlledCameraTarget(): { focusX: number; velX: number; causalOffsetGoal: number } {
    if (this.phase === 'ending' && this.chapter >= 2) {
      return { focusX: this.getEndingFocusWorldX(), velX: 0, causalOffsetGoal: 0 };
    }
    if (this.chapter === 2 && this.phase === 'failure' && this.ch2CollapseT >= 0.0) {
      return { focusX: 860, velX: 0, causalOffsetGoal: 0 };
    }
    if (this.chapter >= 3 && this.phase === 'failure' && this.failureDramaT >= 0.0) {
      return { focusX: this.failureFocusPos.x, velX: 0, causalOffsetGoal: 0 };
    }
    const curNodeX = this.nodes[this.current] ? this.npos(this.current).x : this.camX + VIEW_W * 0.5;

    // 1. Spirit-realm soul drag: gently bias toward the player's dragged soul position while staying anchored
    if (this.spirit && this.soulDragging && this.soulDragMoved) {
      const dragFocusX = lerp(curNodeX, this.soulDragWorldPos.x, 0.38);
      return { focusX: dragFocusX, velX: 0, causalOffsetGoal: 0 };
    }

    // 2. Active spirit jump arc: follow Acheng's smooth flight curve & instantaneous velocity
    if (this.jumpT >= 0.0 && !this.reducedMotion) {
      const jt = clamp(this.jumpT, 0, 1);
      const smooth = jt * jt * (3.0 - 2.0 * jt);
      const deriv = 6.0 * jt * (1.0 - jt);
      const jumpX = lerp(this.jumpFrom.x, this.jumpToPos.x, smooth);
      const jumpVelX = ((this.jumpToPos.x - this.jumpFrom.x) * deriv) / 0.28;
      return { focusX: jumpX, velX: jumpVelX, causalOffsetGoal: 0 };
    }

    // 3. Chapter 7 Dual-Spirit when controlling Chen Azao
    if (this.isDualSpiritChapter() && this.activeSpirit === 'azao') {
      return { focusX: curNodeX, velX: 0, causalOffsetGoal: 0 };
    }

    // 4. Spirit Realm: anchor directly to curNodeX so landing from jumpX and toggling Tab have 0px discontinuity
    if (this.spirit) {
      return { focusX: curNodeX, velX: 0, causalOffsetGoal: 0 };
    }

    // 5. Living Realm: gently ride active short/medium-span Rube Goldberg domino carriers (< 680px)
    //    and genuine puzzle-triggered causal walks (NEVER ambient routine patrols!)
    if (!this.spirit && Math.abs(this.panOffsetX) < 12) {
      if (this.dominoState.focusWorldX !== null && !this.reducedMotion) {
        return {
          focusX: curNodeX,
          velX: 0,
          causalOffsetGoal: clamp((this.dominoState.focusWorldX - curNodeX) * 0.42, -135, 135),
        };
      }
      const priorityCids = ['xiaoying', 'adi', 'miaozhu', 'ayong', 'shuisheng', 'lianshen', 'xishu'];
      let trackedCid = '';
      let bestScore = Infinity;
      for (const cid of Object.keys(this.npcWalking)) {
        if (!this.npcWalking[cid] || this.npcRoutineWalking[cid]) continue;
        const pos = this.npcPos[cid];
        if (!pos || Math.abs(pos.x - curNodeX) > 760) continue;
        const prioIdx = priorityCids.indexOf(cid);
        const prioBias = prioIdx >= 0 ? prioIdx * 110 : 900;
        const score = Math.abs(pos.x - curNodeX) * 0.55 + prioBias;
        if (score < bestScore) {
          bestScore = score;
          trackedCid = cid;
        }
      }
      if (trackedCid !== '') {
        const pos = this.npcPos[trackedCid];
        const anim = this.npcAnim[trackedCid];
        if (pos) {
          return {
            focusX: curNodeX,
            velX: (anim?.vx ?? 0) * 0.45,
            causalOffsetGoal: clamp((pos.x - curNodeX) * 0.48, -320, 320),
          };
        }
      }
    }

    return { focusX: curNodeX, velX: 0, causalOffsetGoal: 0 };
  }

  public wideStreetWorldWidth(): number {
    return this.getSceneWorldWidth();
  }

  public wideStreetZones(): Array<{ x: number; label: string }> {
    const stage = this.visualStage();
    if (stage === 2) {
      return [
        { x: 260, label: '土地庙' },
        { x: 880, label: '顺兴茶档' },
        { x: 1480, label: '旧轿棚' },
        { x: 2140, label: '正街锣鼓' },
      ];
    }
    if (stage === 3) {
      return [
        { x: 340, label: '祠堂香案' },
        { x: 1040, label: '祠堂前坪' },
        { x: 1660, label: '库房廊口' },
        { x: 2120, label: '后殿旧龛' },
      ];
    }
    if (stage === 4) {
      return [
        { x: 340, label: '桥西庙口' },
        { x: 1140, label: '老石桥' },
        { x: 1840, label: '桥东棚后' },
        { x: 2340, label: '河埠渡口' },
      ];
    }
    if (stage === 5) {
      return [
        { x: 380, label: '正殿灯座' },
        { x: 1220, label: '中埕神轿' },
        { x: 2060, label: '西廊纸阵' },
        { x: 2820, label: '后殿偏廊' },
      ];
    }
    return [
      { x: 555, label: '老宫起点' },
      { x: 1360, label: '中街茶棚' },
      { x: 2040, label: '桥口渡头' },
      { x: 2780, label: '西巷归宫' },
    ];
  }

  public wideStreetThreatX(): number | null {
    if (this.chapter === 2 && this.oppPos !== '' && this.nodes[this.oppPos]) {
      return this.npos(this.oppPos).x;
    }
    if (this.chapter === 3 && this.opp3Pos !== '' && this.nodes[this.opp3Pos]) {
      return this.npos(this.opp3Pos).x;
    }
    if (this.chapter === 4 && this.opp4Pos !== '' && this.nodes[this.opp4Pos]) {
      return this.npos(this.opp4Pos).x;
    }
    if (this.chapter === 5) {
      if (this.yield5Left > 0.0) return CH5_YIELD_POS.x;
      if (this.opp5Pos !== '' && this.nodes[this.opp5Pos]) return this.npos(this.opp5Pos).x;
    }
    if (this.chapter === 6 && this.npcPos.keeper) {
      return this.npcPos.keeper.x;
    }
    if (this.chapter === 8) {
      if (this.fog6 !== '' && this.nodes[this.fog6]) return this.npos(this.fog6).x;
      if (!this.flags.update1) return CH6_SEG_ANCHOR[this.seg6 - 1] + 380.0;
    }
    return null;
  }

  public focusCameraOnWorldX(worldX: number): void {
    if (this.chapter < 2 || !this.nodes[this.current]) return;
    const maxCam = this.wideStreetWorldWidth() - VIEW_W;
    const targetCam = clamp(worldX - VIEW_W * 0.5, 0.0, maxCam);
    const baseGoal = clamp(this.npos(this.current).x - VIEW_W * 0.5, 0.0, maxCam);
    this.panOffsetX = targetCam - baseGoal;
    this.panVelocity = 0.0;
  }

  public recenterCamera(): void {
    this.panOffsetX = 0.0;
    this.panVelocity = 0.0;
  }

  private focusRulerFromScreenX(px: number): void {
    const r = this.spiritRulerRect();
    const trackX = r.x + 62;
    const trackW = r.w - 124;
    const u = clamp((px - trackX) / trackW, 0, 1);
    this.focusCameraOnWorldX(u * this.wideStreetWorldWidth());
  }

  /** Off-screen wide-street directional hints for Chapters 2-6 (includes reacting/alerted NPCs) */
  public wideStreetOffscreenHint(): {
    left: 'none' | 'node' | 'alert' | 'threat';
    right: 'none' | 'node' | 'alert' | 'threat';
  } {
    if (this.chapter < 2 || !['tutorial', 'explore', 'playing'].includes(this.phase)) {
      return { left: 'none', right: 'none' };
    }
    const maxCam = this.wideStreetWorldWidth() - VIEW_W;
    const canLeft = this.camX > 18.0;
    const canRight = this.camX < maxCam - 18.0;
    let left: 'none' | 'node' | 'alert' | 'threat' = 'none';
    let right: 'none' | 'node' | 'alert' | 'threat' = 'none';

    const leftEdge = this.camX + 26.0;
    const rightEdge = this.camX + 1254.0;

    // Check off-screen reachable or recommended objects
    const recId = this.recommendedNodeId();
    const neighborSet = new Set(this.graph[this.current] ?? []);
    for (const id of Object.keys(this.nodes)) {
      if (id === this.current) continue;
      if (!neighborSet.has(id) && id !== recId) continue;
      const nx = this.npos(id).x;
      if (canLeft && nx < leftEdge) left = 'node';
      if (canRight && nx > rightEdge) right = 'node';
    }

    // Highlight off-screen alerted/reacting NPCs in warm amber so chain-reaction consequences are never missed
    for (const cid of Object.keys(this.npcReact)) {
      const react = this.npcReact[cid];
      const pos = this.npcPos[cid];
      if (!react || !pos || react.t <= 0.08) continue;
      if (canLeft && pos.x < leftEdge) left = 'alert';
      if (canRight && pos.x > rightEdge) right = 'alert';
    }

    // Escalate to subtle threat cue if active opponent/fog lies off-screen
    const threatX = this.wideStreetThreatX();
    if (threatX !== null) {
      if (canLeft && threatX < leftEdge) left = 'threat';
      if (canRight && threatX > rightEdge) right = 'threat';
    }

    return { left, right };
  }

  public onWheel(deltaX: number, deltaY: number): void {
    if (this.paused || this.uiPaused) return;
    this.cancelIntroPan();
    if (this.chapter < 2 || !['tutorial', 'explore', 'playing'].includes(this.phase)) return;
    if (!this.nodes[this.current]) return;
    const raw = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
    if (Math.abs(raw) < 0.5) return;
    const maxCam = this.wideStreetWorldWidth() - VIEW_W;
    if (maxCam <= 0) return;
    const baseGoal = clamp(this.npos(this.current).x - 640.0, 0.0, maxCam);
    const step = clamp(raw * 0.95, -240, 240);
    const nextCam = clamp(baseGoal + this.panOffsetX + step, 0.0, maxCam);
    this.panOffsetX = nextCam - baseGoal;
    this.panVelocity = 0.0;
  }

  private interactWithNode(id: string): void {
    if (!['tutorial', 'explore', 'playing'].includes(this.phase)) return;
    if (!this.spirit) {
      if (id === this.current) {
        this.act();
      } else {
        this.triggerPossessVfx(id, true);
        this.audio.playUiTick(true, { speedRatio: 0.72, emphasis: 0.65 });
        if (this.chapter === 1 && !this.seenTips.click_other_in_realm) {
          this.say('阿澄', '隔着现世的雨幕够不着那件器物——先按 Tab（或点「切灵域」）化入灵域，再附过去。');
        }
        this.appendTip('click_other_in_realm', '想附身其他器物，先按 Tab 或点「切灵域」进入灵域');
      }
      return;
    }
    if (id === this.current) {
      // Ghost Trick ergonomics: tapping current possessed core in Spirit Realm smoothly exits to Living Realm and triggers Trick
      this.act();
      return;
    }
    this.jumpTo(id);
  }

  public onPointerMove(p: Vec2): void {
    this.mousePos = p;
    if (this.paused && this.dragSlider !== '' && this.mouseDown) {
      this.setVolFromX(this.dragSlider, p.x);
      return;
    }
    if (this.rulerDragging && this.mouseDown && this.spiritRulerVisible()) {
      this.focusRulerFromScreenX(p.x);
      return;
    }
    if (this.soulDragging && this.mouseDown && this.spirit) {
      this.soulDragWorldPos = vec2(p.x + this.camX, p.y);
      const touchScale = VIEW_W / Math.max(320, Math.min(this.viewportW || VIEW_W, VIEW_W));
      const dragThreshold =
        this.lastPointerType === 'touch' ? Math.max(22, Math.round(12 * touchScale)) : 12;
      if (dist(p, this.soulDragStart) > dragThreshold) {
        this.soulDragMoved = true;
      }
      if (this.soulDragMoved) {
        const neighbors = this.graph[this.current] ?? [];
        const occ =
          this.chapter === 2
            ? this.oppPos
            : this.chapter === 3
              ? this.opp3Pos
              : this.chapter === 4
                ? this.opp4Pos
                : this.chapter === 5
                  ? this.opp5Pos
                  : this.chapter === 8
                    ? this.fog6
                    : '';
        let snapId = '';
        let bestD = this.lastPointerType === 'touch' ? 148 : 96;
        for (const nb of neighbors) {
          if (!this.nodes[nb]) continue;
          const rawD = dist(this.soulDragWorldPos, this.npos(nb));
          // Slightly favor non-blocked targets when overlapping, while still letting player snap to blocked to inspect
          const blockedPenalty = occ !== '' && nb === occ ? 22 : 0;
          if (rawD < bestD && rawD + blockedPenalty < bestD + 16) {
            bestD = rawD;
            snapId = nb;
          }
        }
        if (snapId !== this.soulDragSnapId) {
          this.soulDragSnapId = snapId;
          if (snapId !== '') {
            this.audio.playUiTick(true, { speedRatio: 1.12, emphasis: 0.62 });
            this.triggerHaptic(8);
          }
        }
      }
      return;
    }
    if (this.panDragging && this.mouseDown && this.chapter >= 2) {
      const dx = p.x - this.panStartX;
      const touchScale = VIEW_W / Math.max(320, Math.min(this.viewportW || VIEW_W, VIEW_W));
      const panThreshold =
        this.lastPointerType === 'touch' ? Math.max(22, Math.round(11 * touchScale)) : 11;
      if (Math.abs(dx) > panThreshold) {
        this.panMoved = true;
        this.pendingTapNodeId = '';
        this.camDramaTargetX = 0.0;
        this.camDramaTimer = 0.0;
      }
      if (this.panMoved) {
        const now = performance.now();
        const dtMs = Math.max(8, now - this.panLastTime);
        const stepDx = p.x - this.panLastX;
        const rawVel = clamp((-stepDx * 1.12) / (dtMs / 1000), -1050, 1050);
        this.panVelocity = lerp(this.panVelocity, rawVel, this.lastPointerType === 'touch' ? 0.42 : 0.65);
        this.panLastX = p.x;
        this.panLastTime = now;
        const maxCam = this.wideStreetWorldWidth() - VIEW_W;
        const baseGoal = clamp(this.npos(this.current).x - 640.0, 0.0, maxCam);
        const nextOffset = this.panOriginOffset - dx * 1.12;
        this.panOffsetX = clamp(baseGoal + nextOffset, 0.0, maxCam) - baseGoal;
      }
    }
  }

  public onPointerUp(): void {
    const wasSoulDrag = this.soulDragging;
    const soulMoved = this.soulDragMoved;
    const snapId = this.soulDragSnapId;
    const dragEndWorld = { ...this.soulDragWorldPos };
    this.soulDragging = false;
    this.soulDragMoved = false;
    this.soulDragSnapId = '';
    this.soulHoldTimer = 0.0;

    const pendingId = this.pendingTapNodeId;
    const moved = this.panMoved;
    this.pendingTapNodeId = '';
    this.mouseDown = false;
    this.panDragging = false;
    this.rulerDragging = false;
    if (this.paused) this.dragSlider = '';
    if (this.ch1UmbrellaCharging && this.ch1UmbrellaChargeMode === 'hold') {
      this.releaseCh1UmbrellaCharge();
      return;
    }

    if (wasSoulDrag) {
      if (soulMoved && snapId !== '') {
        this.jumpTo(snapId);
      } else if (soulMoved) {
        // Elastic Ghost-Trick silk recoil back to current core when released off-target
        if (!this.reducedMotion && this.nodes[this.current]) {
          this.soulDragRecoilT = 0.0;
          this.soulDragRecoilFrom = dragEndWorld;
          this.soulDragRecoilTo = this.npos(this.current);
        }
      } else {
        this.interactWithNode(this.current);
      }
      return;
    }

    if (pendingId !== '' && !moved) {
      this.interactWithNode(pendingId);
    }
  }

  public onPointerDown(p: Vec2, pointerType: 'mouse' | 'touch' | 'pen' = 'mouse'): void {
    this.audio.unlock();
    this.lastPointerType = pointerType;
    this.mousePos = p;
    this.mouseDown = true;
    this.pendingTapNodeId = '';

    if (this.transitionT >= 0.0) {
      this.transitionT = -1.0;
      return;
    }
    this.cancelIntroPan();

    const useDomTopButtons =
      this.useExternalTouchBar &&
      ['tutorial', 'explore', 'playing', 'failure'].includes(this.phase) &&
      !this.paused;

    if (
      !useDomTopButtons &&
      this.phase !== 'opening' &&
      this.phase !== 'title' &&
      rectHasPoint(this.fsBtnRect(), p)
    ) {
      this.toggleFullscreen();
      return;
    }
    if (this.paused) {
      if (!this.useExternalPauseUi) this.handlePauseClick(p);
      return;
    }
    if (
      !useDomTopButtons &&
      ['tutorial', 'explore', 'playing', 'failure'].includes(this.phase) &&
      rectHasPoint(this.pauseBtnRect(), p)
    ) {
      this.setPaused(true);
      return;
    }
    if (this.phase === 'epilogue') {
      if (!this.useExternalEndingUi) {
        this.phase = 'title';
        this.notify();
      } else if (!this.epilogueFullReveal) {
        this.revealAllEpilogue();
      }
      return;
    }
    if (this.phase === 'ending') {
      if (this.endingT >= this.endingDuration) {
        if (!this.useExternalEndingUi) {
          if (this.chapter !== 1) this.pauseToTitle();
          else this.startGame();
        }
      } else if (this.endingT >= 1.2) {
        // Allow players to briskly fast-forward past the remaining beats after 1.2s while firing all beat hooks cleanly
        this.endingT = this.endingDuration;
        this.advanceEndingBeats();
        this.audio.playPageTurn();
        this.notify();
      }
      return;
    }
    if (this.phase === 'opening') {
      if (!this.useExternalEndingUi) {
        if (rectHasPoint({ x: 1152, y: 18, w: 110, h: 40 }, p)) this.startGame();
        else this.advanceOpening();
      }
      return;
    }
    if (this.phase === 'title') {
      return;
    }

    // Developer Layer Debug Mode: clicking any rendered bounding box inspects its Z-index,
    // coordinates, and associated mask logic in the console without triggering gameplay actions.
    if (
      this.layerDebugMode &&
      !this.photoModeHideHud &&
      ['tutorial', 'explore', 'playing', 'failure'].includes(this.phase)
    ) {
      const inspected = this.inspectLayerDebugAtPoint(p);
      if (inspected) {
        this.mouseDown = false;
        return;
      }
    }

    // Ch1 Ghost-Trick Censer Rewind: clicking the floating '点香回溯 · 一炷香前' badge above the censer immediately rewinds time
    if (this.chapter === 1 && this.phase === 'explore' && this.nodes.incense) {
      const inc = this.npos('incense');
      const incX = inc.x - this.camX;
      const incY = inc.y - 76;
      if (Math.abs(p.x - incX) <= 78 && Math.abs(p.y - incY) <= 22) {
        this.playNodeFx('incense');
        this.startIncense();
        return;
      }
    }

    // Ch2-Ch8 Censer/Lamp Ignition: clicking the floating '点…香' badge above the starting incense vessel in explore immediately lights the chapter incense
    if (this.chapter >= 2 && this.phase === 'explore') {
      const incNodeByCh: Record<number, string> = {
        2: 'censer',
        3: 'hallcenser',
        4: 'shrine',
        5: 'everlamp',
        6: 'candle',
        7: this.activeSpirit === 'azao' ? 'minisedan' : 'shrine',
        8: 'everlamp',
      };
      const incId = incNodeByCh[this.chapter] ?? '';
      if (incId && this.nodes[incId]) {
        const cen = this.npos(incId);
        const cenX = cen.x - this.camX;
        const cenY = cen.y - 74;
        if (Math.abs(p.x - cenX) <= 88 && Math.abs(p.y - cenY) <= 22) {
          this.playNodeFx('incense');
          this.startIncense();
          return;
        }
      }
    }

    // Ch1: Direct click/tap on the landed bamboo fortune stick or its '拾签' badge executes pickup (checked BEFORE dialogue box!)
    if (
      this.chapter === 1 &&
      !this.spirit &&
      !this.isShaking &&
      this.canInteract &&
      this.canTriggerCh1StickPickup()
    ) {
      const sx = this.fallingStick.x - this.camX;
      const gy = this.fallingStick.groundY;
      const padX = pointerType === 'touch' ? 62 : 46;
      const padTop = pointerType === 'touch' ? 58 : 48;
      const padBot = pointerType === 'touch' ? 36 : 26;
      if (Math.abs(p.x - sx) <= padX && p.y >= gy - padTop && p.y <= gy + padBot) {
        this.triggerCh1StickPickup();
        return;
      }
    }

    // Tap dialogue box to finish typewriter reveal immediately
    if (
      ['tutorial', 'explore', 'playing', 'failure'].includes(this.phase) &&
      rectHasPoint({ x: 20, y: 574, w: 1240, h: 132 }, p)
    ) {
      if (this.isDialogueTyping()) {
        this.completeDialogue();
      }
      return;
    }

    // In failure phase, clicking/tapping the scene once the catastrophe drama settles immediately rekindles the incense
    if (
      this.phase === 'failure' &&
      (this.chapter !== 1 || this.ch1CollapseT < 0 || this.ch1CollapseT >= 0.72) &&
      (this.chapter !== 2 || this.ch2CollapseT < 0 || this.ch2CollapseT >= 0.68) &&
      (this.chapter < 3 || this.failureDramaT < 0 || this.failureDramaT >= 0.68)
    ) {
      this.retry();
      return;
    }

    // Pillar 2B: Clickable Burning Incense Fate-Timeline 2-step checkpoint rewind (>= 44x44px touch target)
    if (this.phase === 'playing') {
      const tTargets = this.getClickableTimelineTargets();
      const tHitRadius = pointerType === 'touch' ? 24 : 18;
      let hitTimeline: { id: string; x: number; y: number; frac: number; label: string } | null = null;
      let bestTDist = tHitRadius;
      for (let i = 0; i < tTargets.length; i++) {
        const d = dist(p, tTargets[i]);
        if (d <= bestTDist) {
          bestTDist = d;
          hitTimeline = tTargets[i];
        }
      }
      if (hitTimeline) {
        if (this.pendingTimelineRewindId === hitTimeline.id && this.pendingTimelineRewindLeft > 0) {
          this.rewindToTimelineNode(hitTimeline.id);
        } else {
          this.pendingTimelineRewindId = hitTimeline.id;
          this.pendingTimelineRewindLabel = hitTimeline.label;
          this.pendingTimelineRewindLeft = 3.0;
          this.audio.playUiTick(true, { speedRatio: 0.95, emphasis: 0.8 });
          this.notify();
        }
        return;
      } else if (this.pendingTimelineRewindId !== '') {
        // Confirm plaque rectangle directly beneath the incense stick (`x: 826..1144, y: 64..98`) also confirms on tap!
        if (rectHasPoint({ x: 826, y: 64, w: 318, h: 34 }, p)) {
          this.rewindToTimelineNode(this.pendingTimelineRewindId);
          return;
        }
        this.pendingTimelineRewindId = '';
        this.pendingTimelineRewindLabel = '';
        this.pendingTimelineRewindLeft = 0.0;
      }
    }

    // Pillar 4: Ch6 Spirit-Realm midpoint badge click for Chen Azao's `纸扎移形` transposition
    if (
      this.chapter === 6 &&
      this.spirit &&
      this.canTransposeCh7Paper() &&
      this.nodes.paperfig &&
      this.nodes.sedanrem
    ) {
      const pf = this.npos('paperfig');
      const sr = this.npos('sedanrem');
      const midSx = (pf.x + sr.x) * 0.5 - this.camX;
      const midSy = Math.min(pf.y, sr.y) - 68;
      if (Math.abs(p.x - midSx) <= 68 && Math.abs(p.y - midSy) <= 22) {
        this.transposeCh7PaperCraft();
        return;
      }
    }

    if (this.touchUi() && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const btns = this.touchButtons();
      for (let b = 0; b < btns.length; b++) {
        if (dist(p, btns[b]) < 38) {
          if (b === 0) this.setSpirit(!this.spirit);
          else if (b === 1) this.act();
          else if (b === 2) this.startIncense();
          else this.showHint();
          return;
        }
      }
    }

    // Wide-street Spirit-Realm patrol scroll ruler click / drag-scrub / recenter
    if (this.spiritRulerVisible() && rectHasPoint(this.spiritRulerRect(), p)) {
      const r = this.spiritRulerRect();
      if (p.x >= r.x + r.w - 58 && Math.abs(this.panOffsetX) > 20) {
        this.recenterCamera();
        this.audio.playPageTurn();
        return;
      }
      this.focusRulerFromScreenX(p.x);
      this.rulerDragging = true;
      this.audio.playUiTick(true, { speedRatio: 0.72, emphasis: 0.7 });
      return;
    }

    let hitNode = false;
    let bestId = '';
    const hitRadius = pointerType === 'touch' ? 108 : 58;
    let bestScore = hitRadius;
    const spiritReachable = this.spirit ? (this.graph[this.current] ?? []) : [];
    for (const id of Object.keys(this.nodes)) {
      const np = this.npos(id);
      const d = dist(p, vec2(np.x - this.camX, np.y));
      if (d < hitRadius) {
        const isPriority =
          pointerType === 'touch' && this.spirit && (id === this.current || spiritReachable.includes(id));
        const score = isPriority ? d * 0.84 : d;
        if (score < bestScore) {
          bestScore = score;
          bestId = id;
        }
      }
    }
    if (bestId === '' && this.chapter === 1 && this.nodes.beam) {
      const bp = this.npos('beam');
      const bx = bp.x - this.camX;
      if (Math.abs(p.x - bx) <= 112 && p.y >= bp.y - 46 && p.y <= bp.y + 30) {
        bestId = 'beam';
      }
    }
    // Pillar 1A: Spirit-Realm Frozen Heart Whisper arbitration — frozen humans take precedence over unconnected props
    // (e.g. Adi standing beside 'sticks' in Ch1) and win unless the player clicked closer to an actionable Spirit core
    if (this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const worldX = p.x + this.camX;
      const padX = pointerType === 'touch' ? 38 : 30;
      let hitCid = '';
      let bestNpcDist = 999;
      for (const [cid, np] of Object.entries(this.npcPos)) {
        if (Math.abs(worldX - np.x) <= padX && p.y >= np.y - 106 && p.y <= np.y + 12) {
          const d = Math.hypot(worldX - np.x, p.y - (np.y - 54));
          if (d < bestNpcDist) {
            bestNpcDist = d;
            hitCid = cid;
          }
        }
      }
      if (hitCid !== '') {
        const bestNodeDist =
          bestId !== '' && this.nodes[bestId]
            ? dist(p, vec2(this.npos(bestId).x - this.camX, this.npos(bestId).y))
            : 999;
        const actionableSpiritNode =
          bestId !== '' && (bestId === this.current || spiritReachable.includes(bestId));
        const mobileCoreOverride =
          actionableSpiritNode &&
          (isMobileVesselNode(bestId) || isMidAirVesselNode(bestId)) &&
          bestNodeDist <= (pointerType === 'touch' ? 46 : 38);
        if (!mobileCoreOverride && (!actionableSpiritNode || bestNpcDist <= bestNodeDist + 8)) {
          this.listenToSpiritHeart(hitCid, true);
          return;
        }
      }
    }
    if (bestId !== '') {
      // Ch1 Ghost-Trick Censer Rewind: clicking the incense censer in explore phase immediately rewinds back to '一炷香前'
      if (
        this.chapter === 1 &&
        bestId === 'incense' &&
        !this.spirit &&
        this.phase === 'explore'
      ) {
        this.playNodeFx('incense');
        this.startIncense();
        return;
      }
      // Ch2-Ch8 Incense Vessel Ignition: clicking the starting incense vessel in Living Realm during explore immediately lights the chapter incense
      if (!this.spirit && this.phase === 'explore' && this.chapter >= 2) {
        const isIncenseVessel =
          (this.chapter === 2 && bestId === 'censer') ||
          (this.chapter === 3 && bestId === 'hallcenser') ||
          (this.chapter === 4 && bestId === 'shrine') ||
          (this.chapter === 5 && bestId === 'everlamp') ||
          (this.chapter === 6 && (bestId === 'candle' || bestId === 'everlamp')) ||
          (this.chapter === 7 && (bestId === 'minisedan' || bestId === 'shrine')) ||
          (this.chapter === 8 && bestId === 'everlamp');
        if (isIncenseVessel) {
          this.playNodeFx('incense');
          this.startIncense();
          return;
        }
      }
      // Ch1: Touching/clicking the fortune stick tube in Living Realm triggers isShaking ('签条弹出' cycle)
      // strictly in 'playing' ('一炷香前'); in the collapsed aftermath it reminds player to rewind at the censer first
      if (
        this.chapter === 1 &&
        bestId === 'sticks' &&
        !this.spirit &&
        ['tutorial', 'explore', 'playing'].includes(this.phase)
      ) {
        if (this.isCh1Aftermath()) {
          this.playNodeFx('sticks', 'sticks', -14.0);
          this.say('阿澄', '灯架已塌，此刻摇签也唤不回压在架下的阿弟——点香炉或按 F 点香，回到「一炷香前」。');
          this.notify();
          return;
        }
        if (this.ch1RewindT >= 0) {
          return;
        }
        if (
          !this.isShaking &&
          !this.canInteract &&
          this.ch1StickPickupLock === 'none' &&
          !this.ch1SticksShake.active &&
          !this.fallingStick.active &&
          !this.flags.safe &&
          !this.flags.pickup
        ) {
          this.triggerCh1SticksShake('touch');
          return;
        }
        if (this.isShaking || this.ch1StickPickupLock === 'shaking' || this.ch1StickPickupLock === 'falling') {
          this.say('阿澄', '签筒正摇签落签，待竹签完全弹出落地后再执行拾签。');
          this.notify();
          return;
        }
        if (this.canInteract && this.canTriggerCh1StickPickup()) {
          this.triggerCh1StickPickup();
          return;
        }
      }
      if (
        !this.spirit &&
        bestId === 'umbrella' &&
        this.shouldUseCh1UmbrellaCharge()
      ) {
        this.beginCh1UmbrellaCharge('hold');
        return;
      }
      if (
        this.spirit &&
        bestId === this.current &&
        ['tutorial', 'explore', 'playing'].includes(this.phase)
      ) {
        // Ghost Trick Drag-to-Possess: stretch glowing soul ribbon from current vessel to any neighbor core
        this.soulDragging = true;
        this.soulDragMoved = false;
        this.soulDragStart = { ...p };
        this.soulDragWorldPos = vec2(p.x + this.camX, p.y);
        this.soulDragSnapId = '';
        this.soulHoldTimer = 0.0;
        return;
      }
      if (
        pointerType === 'touch' &&
        this.chapter >= 2 &&
        ['tutorial', 'explore', 'playing'].includes(this.phase)
      ) {
        // Defer touch node activation until pointerUp so wide-street swipes starting near a node never misfire
        this.pendingTapNodeId = bestId;
        this.panDragging = true;
        this.panStartX = p.x;
        this.panLastX = p.x;
        this.panLastTime = performance.now();
        this.panVelocity = 0.0;
        this.panOriginOffset = this.panOffsetX;
        this.panMoved = false;
        return;
      }
      this.interactWithNode(bestId);
      hitNode = true;
    }

    // Pillar 1A: Spirit-Realm Frozen Heart Whisper click/tap on any human silhouette (>= 60x110px)
    if (!hitNode && this.spirit && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const worldX = p.x + this.camX;
      const padX = pointerType === 'touch' ? 38 : 30;
      let hitCid = '';
      let bestNpcDist = 999;
      for (const [cid, np] of Object.entries(this.npcPos)) {
        if (Math.abs(worldX - np.x) <= padX && p.y >= np.y - 102 && p.y <= np.y + 12) {
          const d = Math.hypot(worldX - np.x, p.y - (np.y - 44));
          if (d < bestNpcDist) {
            bestNpcDist = d;
            hitCid = cid;
          }
        }
      }
      if (hitCid !== '') {
        this.listenToSpiritHeart(hitCid, true);
        return;
      }
    }

    if (!hitNode && this.chapter >= 2 && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      const now = performance.now();
      if (now - this.lastEmptyTapMs < 320 && Math.abs(this.panOffsetX) > 24) {
        this.recenterCamera();
        this.audio.playUiTick(true, { speedRatio: 0.8, emphasis: 0.7 });
        this.lastEmptyTapMs = 0;
        return;
      }
      this.lastEmptyTapMs = now;
      this.panDragging = true;
      this.panStartX = p.x;
      this.panLastX = p.x;
      this.panLastTime = now;
      this.panVelocity = 0.0;
      this.panOriginOffset = this.panOffsetX;
      this.panMoved = false;
    }
  }

  // ================= Objectives & Progressive Hints =================
  public recommendedNodeId(): string {
    if (!['tutorial', 'explore', 'playing'].includes(this.phase)) return '';
    if (this.phase === 'tutorial') return this.current;
    if (this.phase === 'explore') {
      if (this.chapter === 1) return 'incense';
      if (this.chapter === 2) return 'censer';
      if (this.chapter === 3) return 'hallcenser';
      if (this.chapter === 4) return 'shrine';
      if (this.chapter === 5) return 'everlamp';
      if (this.chapter === 6) return 'candle';
      if (this.chapter === 7) return this.activeSpirit === 'azao' ? 'minisedan' : 'shrine';
      if (this.chapter === 8) return 'everlamp';
      return this.current;
    }
    const f = this.flags;
    if (this.chapter === 1) {
      if (!f.update1) return 'sticks';
      if (!f.safe) return 'palanquin';
      if (!f.moved && !f.candle_lit) return 'candle';
      if (!(f.flag || f.cleared)) {
        if (f.umbrella || this.current === 'loudspeaker') return 'loudspeaker';
        if (this.current === 'umbrella') return 'umbrella';
        return 'flag';
      }
      if (!f.moved) return 'beam';
      if (!f.armed) return 'beam';
      return 'crackers';
    }
    if (this.chapter === 2) {
      if (!f.vat_mirror) return 'vat';
      if (!f.west_sealed) return 'teasign';
      if (!f.spirit_cornered) {
        const scareNode = this.findCh2ScareNode();
        return scareNode && scareNode !== 'paperfig' ? scareNode : 'flag';
      }
      if (!f.sedan_unveiled) return 'minisedan';
      return 'drum';
    }
    if (this.chapter === 3) {
      if (!this.keeperOut && !f.archive_taken) return 'teatable';
      if (!f.roster_tonight || !f.torn_seen) return 'roster';
      if (!f.remains_seen) return f.backhall_reached ? 'sedanrem' : 'carry_lamp3';
      if (!f.memory_seen) return 'bamboo';
      if (!f.lie_heard) return this.opp3Pos === 'teatable' ? 'bell' : 'teatable';
      if (!f.flag_raised) return 'flag';
      return this.opp3Pos === 'bell' ? 'drum' : 'bell';
    }
    if (this.chapter === 4) {
      if (!f.rope_seen) return 'bridgerope';
      if (!f.warn_bell) return 'bridgebell';
      if (!f.warn_lit) return 'lampstand';
      if (!f.warn_done) return 'drum';
      if (!f.reinforced) return 'sedanrope';
      if (f.crossed && !f.eastbank_reached) return 'carry_lantern4';
      if (!f.update2) return 'gong';
      if (!f.memory_seen) return 'lampstand';
      if (!f.newsedan_done) return 'papercargo';
      return 'gong';
    }
    if (this.chapter === 5) {
      if (this.seg5 === 1) {
        if (!f.lamp_seen) return 'everlamp';
        if (!f.oil_ready) return 'oilpot';
        if (this.yield5Left > 0) return 'everlamp';
        return 'palanquin';
      }
      if (this.seg5 === 2) return 'gong';
      if (!f.porridge_done) return 'porridge';
      if (!f.cake_done) return 'cake';
      if (!f.verse_done) return 'everlamp';
      if (!f.rope_done) return 'palanquin';
      if (!this.beat5Done) return 'palanquin';
      return 'everlamp';
    }
    if (this.chapter === 6) {
      if (!f.d6_s1) return this.d7DistractLeft > 0 ? 'oilpot' : 'horse';
      if (!f.d6_s2) {
        if (this.d7PointLeft > 0) return 'gong';
        if (!this.ch7PaperSwapped) return this.activeSpirit === 'azao' ? 'paperfig' : 'sedanrem';
        return 'paperfig';
      }
      return this.d7WestCallLeft > 0 ? 'palanquin' : 'gengbang';
    }
    if (this.chapter === 7) {
      if (!f.fb_sedan) return 'minisedan';
      if (!f.fb_lamp) return 'lampstand';
      if (!f.fb_banner) return 'sedanrope';
      if (!f.fb_bell) return 'bridgebell';
      return 'gong';
    }
    if (this.chapter === 8) {
      if (this.seg6 === 1) return 'palanquin';
      if (this.seg6 === 2) return this.fog6 !== '' ? 'censer' : 'templebell';
      if (this.seg6 === 3) {
        if (!f.street_ready) return 'lampstand';
        return this.fog6 !== '' ? 'drum' : 'gong';
      }
      if (this.seg6 === 4) {
        if (this.fog6 !== '') return 'palanquin';
        if (!f.bridge_lit) return 'lampstand';
        if (!f.rollcall) return 'palanquin';
        return 'drum';
      }
      if (this.seg6 === 5) {
        if (!f.flag_open) return 'flag';
        if (!f.knock1) return 'doorring';
        if (!f.door_lit) return 'lampstand';
        if (!f.knocked) return 'doorring';
        if (!this.trio6.deepgong) return 'deepgong';
        if (!this.trio6.gong) return 'gong';
        return 'drum';
      }
      if (this.seg6 === 6) return f.pages_done ? 'sign' : 'palanquin';
    }
    return '';
  }

  public showHint(): void {
    this.runHints += 1;
    this.onHintUsed?.(this.chapter);
    this.hintTier = Math.min(3, this.hintTier + 1);
    const rec = this.recommendedNodeId();
    if (this.hintTier === 1 && ['tutorial', 'explore', 'playing'].includes(this.phase)) {
      this.guideNodeId = '';
      this.say('提示 · 一阶方向', `${this.objectiveText()}（再按一次 H 可点亮目标灵核并查看详尽步骤）`);
      return;
    }
    if (this.hintTier === 2 && rec && this.nodes[rec]) {
      this.guideNodeId = rec;
      const n = this.nodes[rec];
      this.say(
        '提示 · 二阶点拨',
        `留意已以暖金环标出的「${n.name}」（${n.action}）。${this.objectiveText()}（再按 H 查看完整解法）`,
      );
      return;
    }
    if (rec && this.nodes[rec]) {
      this.guideNodeId = rec;
    }
    this.say('提示 · 三阶详策', this.hintText());
  }

  public objectiveText(): string {
    if (this.chapter === 8) return this.objectiveText6();
    if (this.chapter === 7) return this.objectiveText7Fb();
    if (this.chapter === 6) return this.objectiveText6Dual();
    if (this.chapter === 5) return this.objectiveText5();
    if (this.chapter === 4) return this.objectiveText4();
    if (this.chapter === 3) return this.objectiveText3();
    if (this.chapter === 2) return this.objectiveText2();
    if (this.phase === 'tutorial') return '灯架已塌 · 阿弟被压：按 E 试探香炉火星（或按 Tab 切换灵域与现世）';
    if (this.phase === 'explore') return '残局探看 · 再对香炉按 E（或按 F）逆香回溯至「一炷香前」救阿弟';
    if (this.phase === 'playing') {
      if (!this.flags.update1) return '救阿弟第一步 · 附向签筒，回现世按 E 摇签引他离架';
      if (!this.flags.safe) return '趁阿弟捡签 · 附向神轿，回现世按 E 晃铃喊他扶轿';
      if (!this.flags.moved && !this.flags.candle_lit) {
        return '备局挪炮 · 附供桌烛台按 E 燎金纸，引庙祝公把鞭炮挪去灯架石礅';
      }
      if (!(this.flags.flag || this.flags.cleared)) {
        if (this.flags.umbrella) return '油纸伞已挡雨 · 附向大声公按 E 播放「收埕」录音清场';
        if (this.current === 'umbrella') return '按 E 或点按油纸伞聚风撑开滑去挡雨，或回标旗抖响停锣';
        return '备局清场 · 附向标旗按 E 抖响停锣（或撑开油纸伞借大声公广播清场）';
      }
      if (!this.flags.moved) return '庙祝公正在把鞭炮挪往灯架石礅 · 留现世片刻即达';
      if (!this.flags.armed) return '三项备齐 · 附向灯架横木按 E 晃松横木';
      return '最后一步 · 附向架脚鞭炮串按 E 引燃，将灯架放倒在空埕！';
    }
    if (this.phase === 'failure') return '没关系，香火重燃，回到香点再来一次';
    if (this.phase === 'ending') return '第一章完';
    return '';
  }

  private objectiveText2(): string {
    if (this.phase === 'tutorial') return '初入老街 · 按 E 轻晃神轿铜铃，试探街尾回音（或按 Tab 切换灵域与现世）';
    if (this.phase === 'explore') return '顺香烟路附土地公小香炉 · 按 E（或按 F）点燃第二炷香';
    if (this.phase === 'playing') {
      if (!this.flags.vat_mirror) {
        return '第一幕 · 附街西花水大缸按 E 震落木盖泼出净水，引危檐下的莲婶过来护水避险';
      }
      if (!this.flags.west_sealed) {
        return '第二幕 · 附顺兴招牌按 E 垂幌稳檐（或撑开油纸伞挡风），验明快刀割口并消弭裂麻异响';
      }
      if (!this.flags.spirit_cornered) {
        const sc = this.findCh2ScareNode();
        const scName = (sc && sc !== 'paperfig' && this.nodes[sc]?.name) || '标旗或锣鼓';
        const oppName = (this.oppPos && this.nodes[this.oppPos]?.name) || '器物';
        return `点醒迷魄 · 拦路残魂正缠在「${oppName}」，附相邻「${scName}」按 E 引它归入旧纸小轿`;
      }
      if (!this.flags.sedan_unveiled) {
        return '归轿开帘 · 浅水洼水纹归定，死封纸帘已松，速附小轿按 E 掀帘验看断绳与旧号布';
      }
      return '最后一响 · 顺灵丝附街东潮鼓（或开道锣）按 E 重擂停轿鼓，清点轿班揪查暗算！';
    }
    if (this.phase === 'failure') return '没关系，香火重燃，回到香点再来一次';
    if (this.phase === 'ending') return '第二章完';
    return '';
  }

  private objectiveText3(): string {
    if (this.phase === 'tutorial') return '初入祠堂 · 按 E 让香案火星上窜（或按 Tab 切换灵域与现世）';
    if (this.phase === 'explore') return '四处探看 · 附祠堂香案按 E（或按 F）点燃第三炷香';
    if (this.phase === 'playing') {
      if (!this.keeperOut && !this.flags.archive_taken) return '引开管事叔 · 附工夫茶桌按 E 轻碰茶盖（或催香案火星）';
      if (!this.flags.roster_tonight) return '趁窗口附名册按 E 翻页 · 查今晚排班册的换绳栏';
      if (!this.flags.torn_seen) return '再附名册按 E 翻历年旧档 · 找六十三年前那一页';
      if (!this.flags.remains_seen) {
        return this.flags.backhall_reached
          ? '去后殿杂物间 · 顺灵丝附纸轿残件按 E 掀布验字'
          : '穿堂过界 · 切灵域附水生巡廊风灯，回现世随他提灯步入后殿杂物间';
      }
      if (!this.flags.memory_seen) return '附旧竹器按 E 轻晃 · 触碰竹料里的旧记忆';
      if (!this.flags.lie_heard) {
        return this.opp3Pos === 'teatable'
          ? '红影正占着茶桌 · 附祠堂铜钟按 E 惊走它，听清阿水脱口而出的谎话'
          : '还差水生那句谎 · 先在茶桌出响引它学步过来，再敲铜钟惊走它';
      }
      if (!this.flags.flag_raised) return '物证齐备 · 先附标旗按 E 抖响，聚拢全场视线';
      return '最后一响 · 附祠堂铜钟（或潮鼓）按 E，把场面定住';
    }
    if (this.phase === 'failure') return '没关系，回到香点再来——它的位置、净标记与步数都会重置';
    if (this.phase === 'ending') return '第三章完';
    return '';
  }

  private objectiveText4(): string {
    if (this.phase === 'tutorial') return '初抵桥头 · 按 E 让土地龛火星上窜（或按 Tab 切换灵域与现世）';
    if (this.phase === 'explore') return '四处探看 · 附桥头土地龛按 E（或按 F）点燃过桥香';
    if (this.phase === 'playing') {
      if (!this.flags.rope_seen) return '先验险情 · 附桥栏绳按 E 轻晃，摸清栏绳的分量';
      if (!this.flags.warn_done) return '示警三连 · 先摇系桥铜铃，再举花灯担照断口，最后击潮鼓停队';
      if (!this.flags.reinforced) return '缠固桥栏 · 附轿绳担按 E 绳响，让阿勇取备用绳缠牢割口';
      if (!this.flags.crossed) return '三项齐备 · 队伍起轿过桥';
      if (!this.flags.eastbank_reached) {
        return '随灯过溪 · 切灵域附阿勇巡桥引路灯，回现世随他巡过石桥拱顶落入东岸神轿';
      }
      if (!this.flags.update2) return '河埠休整 · 红影占纸扎人借嘴说话时，用相邻开道锣或神轿铃应答它';
      if (!this.flags.memory_seen) return '回望桥头 · 顺灵丝附花灯担按 E，触碰竹骨里那段记忆';
      if (!this.flags.newsedan_done) return '扎新小轿 · 附纸料担按 E 纸响，让细叔当众扎一顶新引路轿';
      return '最后一句 · 等它再借纸扎人开口，用开道锣或神轿铃应答收束';
    }
    if (this.phase === 'failure') return '没关系，回到香点再来——它的位置、净标记与对话轮次都会重置';
    if (this.phase === 'ending') return '第四章完';
    return '';
  }

  private objectiveText5(): string {
    if (this.phase === 'tutorial') return '守宫初夜 · 按 E 拨亮长明灯芯（或按 Tab 切换灵域与现世）';
    if (this.phase === 'explore') return '四处探看 · 附长明灯按 E（或按 F）点燃第一炷守宫香';
    if (this.phase === 'playing') {
      if (this.seg5 === 1) {
        if (!this.flags.lamp_seen) return '守灯 · 附长明灯按 E 拨芯，先看清油面';
        if (!this.flags.oil_ready && !this.clean5.candle) {
          return '取油与让位 · 附添油壶引小英取油，并在烛台红影静候时用相邻响器替它报到';
        }
        if (!this.flags.oil_ready) return '取油 · 附添油壶按 E 碰响壶盖，小英会把新油拎到供桌边';
        if (this.yield5Left > 0.0 && this.yield5From === 'candle') {
          return `灯旁已空 · 附长明灯按 E 拨芯添油（余 ${Math.floor(this.yield5Left)} 秒）`;
        }
        return '等红影在供桌烛台静候（环纹灵核），用相邻神轿或潮鼓替它报到开价';
      }
      if (this.seg5 === 2) {
        return `守人 · 阿弟正往宫门走（余 ${Math.floor(this.adi5Left)} 秒），等它在纸扎人静候时用相邻响器报到`;
      }
      if (this.seg5 === 3) {
        if (!this.flags.porridge_done || !this.flags.cake_done) return '守队伍 · 夜粥摊揭盖、红桃粿分食，两样热食到齐人心自聚';
        if (!this.flags.verse_done) return '人齐了 · 庙祝公站到殿门前了，按 E 听他把旧事说完';
        if (!this.flags.rope_done) return '附神轿按 E · 宫门外有人抱着旧绳自己走进来了';
        if (!this.beat5Done) return '最后一句承诺 · 等它在纸扎人静候时，用相邻响器轻应一声';
        return '附长明灯按 E · 望着稳稳燃亮的续命灯收束此夜';
      }
    }
    if (this.phase === 'failure') return '没关系，回到本段香点再来——已守住的段落不回滚';
    if (this.phase === 'ending') return '第五章完';
    return '';
  }

  private objectiveText6(): string {
    if (this.phase === 'tutorial') return '破晓前夕 · 按 E 听庙祝公添满灯油、剪齐灯芯';
    if (this.phase === 'explore') return '整装待发 · 附长明灯按 E（或按 F）点燃最后一炷香';
    if (this.phase === 'playing') {
      switch (this.seg6) {
        case 1:
          return '宫门 · 附神轿按 E 晃铃起轿，出发即报到';
        case 2:
          if (this.fog6 !== '') return '土地庙 · 附土地公小香炉按 E 催起火星重燃庙香，化开铜铃雾锢';
          return '土地庙 · 附铜铃按 E 响铃报到';
        case 3:
          if (!this.flags.street_ready) return '溪尾街 · 附花灯担按 E 举高照街，迎莲婶出门口';
          if (this.fog6 !== '') return '溪尾街 · 附潮鼓按 E 轻应一声，化开开道锣上的雾锢';
          return '溪尾街 · 附开道锣按 E 响锣报到';
        case 4:
          if (this.fog6 !== '') return '桥头 · 附神轿晃铃或潮鼓按 E 轻应一声，化开花灯担的水雾';
          if (!this.flags.bridge_lit) return '桥头 · 附花灯担按 E 举高，照亮石桥路面';
          if (!this.flags.rollcall) return '桥头 · 附神轿按 E 晃铃，请阿勇点齐人数';
          return '桥头 · 附潮鼓按 E 击鼓报到过桥';
        case 5:
          if (!this.flags.flag_open) return '西巷 · 附标旗按 E 展开，领整支队伍入巷';
          if (!this.flags.knocked) return '西巷 · 附门环先叩一声，举花灯移光门前，再叩第二声点亮满巷红灯';
          return '西巷 · 开道锣、潮鼓、深波锣各响一次，亲手替它报到到家';
        case 6:
          if (!this.flags.pages_done) return '祠堂前 · 按 E 静听六叔公当众认错、为西巷十几户复籍补页';
          return '归程 · 切入灵域点选阿弟怀里的引魂签，归魂入窍';
      }
    }
    if (this.phase === 'failure') return '没关系，回到本段起点再来——已报到的站不回滚';
    if (this.phase === 'ending') return '全卷完';
    return '';
  }

  private objectiveText7Fb(): string {
    if (this.phase === 'tutorial') return '六十三年前 · 按 Q 体验青朱双魂切换，回现世按 E 催燃雨夜炉火';
    if (this.phase === 'explore') return '暴雨老桥 · 附土地龛或引路纸轿按 E（或按 F）点燃溯影香';
    if (this.phase === 'playing') {
      if (!this.flags.fb_sedan) {
        return '第一段 · 按 Q 切陈阿灶，附旧引路小轿按 E 摇铃唤住冲向断桥的年轻六叔公';
      }
      if (!this.flags.fb_lamp) {
        return '第一段 · 按 Q 切阿澄，附浸水花灯担按 E 借生魂之力高举照清断绳';
      }
      if (!this.flags.fb_banner) {
        return '第二段 · 按 Q 切陈阿灶，附引路纸幡担按 E 迎狂风展幡破开雨幕风障';
      }
      if (!this.flags.fb_bell) {
        return '第二段 · 按 Q 切阿澄，顺风路附系桥铜铃按 E 疾摇示警救下六叔公';
      }
      if (this.flags.fb_gong_armed_acheng && !this.flags.fb_gong_armed_azao) {
        return '第三段 · 阿澄已蓄力重锣！速按 Q 切陈阿灶渡溪赴东岸开道锣按 E 青朱合击！';
      }
      if (this.flags.fb_gong_armed_azao && !this.flags.fb_gong_armed_acheng) {
        return '第三段 · 陈阿灶已蓄力重锣！速按 Q 切阿澄渡溪赴东岸开道锣按 E 青朱合击！';
      }
      return '第三段 · 按 Q 让青朱双魂皆渡溪同聚东岸「开道锣」，先后按 E 合力敲响救命重锣！';
    }
    if (this.phase === 'failure') return '没关系，香灰逆流重来';
    if (this.phase === 'ending') return '第七章完';
    return '';
  }

  private objectiveText6Dual(): string {
    if (this.phase === 'tutorial') return '双魂同契 · 按 Q 切换双魂体验，回现世按 E 试手';
    if (this.phase === 'explore') return '东殿阿澄与西廊陈阿灶 · 附烛台按 E（或按 F）点香护灯';
    if (this.phase === 'playing') {
      if (!this.flags.d6_s1) {
        return this.d7DistractLeft > 0
          ? `趁管事叔回头（余 ${Math.ceil(this.d7DistractLeft)}s） · 速按 Q 切阿澄，附添油壶按 E 倾壶续油！`
          : '第一合 · 按 Q 切陈阿灶，附西廊纸扎马按 E 嘶铃引管事叔回头';
      }
      if (!this.flags.d6_s2) {
        if (this.d7PointLeft > 0) {
          return `趁管事叔手僵（余 ${Math.ceil(this.d7PointLeft)}s） · 速按 Q 切阿澄，附开道锣或夜粥摊按 E 震落铁剪！`;
        }
        if (!this.ch7PaperSwapped) {
          return '第二合 · 切陈阿灶附纸扎器物按 R「纸扎移形」，将纸扎人换至正殿柱旁接通灵丝';
        }
        return '第二合 · 纸扎人已驻殿柱！附纸扎人按 E 转首直指吓僵管事叔';
      }
      return this.d7WestCallLeft > 0
        ? `西廊已封（余 ${Math.ceil(this.d7WestCallLeft)}s） · 速按 Q 切阿澄，附神轿或开道锣按 E 东西合鸣擒凶！`
        : '第三合 · 按 Q 切陈阿灶，附西廊更梆或潮鼓按 E 封住退路';
    }
    if (this.phase === 'failure') return '没关系，重燃香火继续接力';
    if (this.phase === 'ending') return '第六章完';
    return '';
  }

  public hintText(): string {
    if (this.chapter === 8) return this.hintText6();
    if (this.chapter === 7) return this.hintText7Fb();
    if (this.chapter === 6) return this.hintText6Dual();
    if (this.chapter === 5) return this.hintText5();
    if (this.chapter === 4) return this.hintText4();
    if (this.chapter === 3) return this.hintText3();
    if (this.chapter === 2) return this.hintText2();
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') {
      return '你现在附在大香炉上。直接按 E（或先按 Tab 切回现世再按 E）让火星上窜试试手；随后再点一次香炉即可逆香回溯。';
    }
    if (this.phase === 'explore') {
      return '在灵域点发青光的器物可附身探看残局物证；准备好了附回香炉按 E（或直接按 F）逆香回溯至「一炷香前」。';
    }
    if (this.phase === 'playing') {
      if (!this.flags.update1) return '先去签筒：灵域里点它附身，Tab 回现世按 E 摇签。竹签弹出落地后，阿弟便会离开灯架跑过来拾看。';
      if (!this.flags.safe) return '趁阿弟捡签的空当，附到神轿上，Tab 回现世按 E 晃轿铃，阿勇会喊阿弟过来扶轿，让他彻底离开落点。';
      if (!this.flags.moved && !this.flags.candle_lit) {
        return '阿弟安全了。去供桌烛台按 E 燎着金纸，庙祝公扑火后会顺手把挂架上的鞭炮摘去灯架底座石礅。';
      }
      if (!(this.flags.flag || this.flags.cleared)) {
        if (this.flags.umbrella) {
          return '油纸伞已经罩在大声公上方挡雨了！切灵域跳到大声公，回现世按 E 放出庙祝公的「收埕」录音即可清场暂缓。';
        }
        return '去标旗按 E 抖响它拖住出发锣；或者附油纸伞按 E（亦可长按蓄力）聚风撑开，借夜风滑去替大声公挡雨后播录音清场。';
      }
      if (!this.flags.moved) return '庙祝公正在现世捧着鞭炮往灯架底座石礅赶去——切回现世稍候片刻，等鞭炮搁稳即可解锁横木连线。';
      if (!this.flags.armed) return '去灯架横木按 E 把横木晃松——阿弟已扶轿、鞭炮已落礅、埕心已暂缓，现在晃才稳妥。';
      return '附到架脚石礅的鞭炮串上按 E 引燃，灯架会轰然倒向空埕，阿弟就得救了！';
    }
    if (this.phase === 'failure') return '别慌，不会真死。稍候片刻（或按 Enter）就会重新点香。记住：签筒叫人离架，神轿留人，烛台引来庙祝公挪鞭炮。';
    if (this.phase === 'ending') return '第一章完了。按 Enter 展开结章卷轴。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展器物本事。';
  }

  private hintText2(): string {
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') return '你现在附在神轿里。直接按 E（或按 Tab 切回现世再按 E）轻晃轿铃，听听街尾小轿的回音。';
    if (this.phase === 'explore') return '在灵域顺着香烟路跳往街西土地公小香炉，按 E（或直接按 F）点燃第二炷香开始彻查。';
    if (this.phase === 'playing') {
      if (!this.flags.vat_mirror) {
        return '莲婶正站在顺兴招牌危檐下候神！先去街西大水缸：灵域点它附身，回现世按 E 震落木盖泼出石榴花净水，把莲婶引去缸边护水拾盖。';
      }
      if (!this.flags.west_sealed) {
        return '莲婶已退到花水缸边！紧挨东侧的顺兴招牌（或油纸伞）能稳住茶铺危檐：附过去按 E 放落茶幌挂钩卸力（或撑伞挡风），既让小英发现快刀割口报信，也不再让裂麻声牵动残魂分神。';
      }
      if (!this.flags.spirit_cornered) {
        const sc = this.findCh2ScareNode();
        if (sc && sc !== 'paperfig' && this.nodes[sc] && this.oppPos && this.nodes[this.oppPos]) {
          return `那缕离轿拦队的红纸残魂正缠在「${this.nodes[this.oppPos].name}」里（纸扎人也会转向它）。西边危檐已稳，附相邻的「${this.nodes[sc].name}」按 E 震响唤醒两步，就能引它踏回浅水洼上的旧纸小轿。`;
        }
        return '西边危檐已稳！顺着纸扎人朝向找准红纸残魂缠住的器物，借相邻的标旗、鞭炮或锣鼓按 E 唤醒两步，引它归入旧纸小轿。';
      }
      if (!this.flags.sedan_unveiled) {
        return '浅水洼水纹归定，红纸残魂已归入旧纸小轿，原本死封的纸帘已经松动！直接附进纸小轿按 E 掀开轿帘，验明里头护着的快刀断绳与旧轿班号布。';
      }
      return '断绳与旧号布已亮出，灵域连线已直通街东！顺灵丝一跳附向潮鼓（或开道锣）按 E 重擂停轿鼓，让阿勇停步清点轿班、在浅水洼旁惊出第九道背影！';
    }
    if (this.phase === 'failure') return '别慌，稍候片刻（或轻点画面、按 Enter）即可重燃香火。先震落花水大缸木盖引开莲婶，再于顺兴招牌垂幌稳住危檐，引红纸残魂归入旧纸小轿开帘亮证后擂鼓停轿。';
    if (this.phase === 'ending') return '第二章完了。按 Enter 展开结章卷轴。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展器物本事。';
  }

  private hintText3(): string {
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') return '你顺香烟落在祠堂香案上。直接按 E（或按 Tab 切回现世再按 E）让火星上窜试试手。';
    if (this.phase === 'explore') return '在灵域点发青光的器物可四处探看；准备好了附回祠堂香案按 E（或按 F）点燃第三炷香。';
    if (this.phase === 'playing') {
      if (!this.keeperOut && !this.flags.archive_taken) return '管事叔守着册柜。附工夫茶桌按 E 轻碰茶盖，六叔公会把管事叔支去后厨烧水，留出二十五秒充裕空当；催起香案火星也能引开他十五秒。';
      if (!this.flags.roster_tonight) return '趁管事叔不在，附名册按 E 翻看今晚排班册——换绳栏记着麻绳的出处。';
      if (!this.flags.torn_seen) return '再附名册按 E 翻看历年旧档——六十三年前那一页被人整张撕走了，得潜入后殿杂物间寻找被撕走的残证。';
      if (!this.flags.remains_seen) {
        if (!this.flags.backhall_reached) {
          return '前厅与后殿隔着幽暗穿堂廊，固定灵丝够不过去！先附到前厅东侧的标旗或潮鼓，待水生提着巡廊风灯走近泛起青瓷灵光时切灵域跳上风灯，再回现世随他步入后殿廊口，即可跳进杂物间掀开纸轿残件验字。';
        }
        return '灵域里已贯通后殿杂物间！附向纸轿残件按 E 掀开麻布，残字便会与西巷宗族除名残页互证。';
      }
      if (!this.flags.memory_seen) return '附紧邻的旧竹器按 E 轻晃，触开傍晚竹棚上的那段记忆；若被红影占住，用旁边的挂廊鞭炮惊走它。';
      if (!this.flags.lie_heard) {
        return this.opp3Pos === 'teatable'
          ? '红影此刻正盘在工夫茶桌上！附相邻的祠堂铜钟按 E 惊走它，茶桌旁的水生便会失声漏出实话。'
          : '还差水生亲口漏出的破绽：先附工夫茶桌按 E 出响，再在灵域连跳三步引红影学步占住茶桌，随后敲响祠堂铜钟惊走它。';
      }
      if (!this.flags.flag_raised) return '三桩物证与口风皆齐！先附前坪标旗按 E 抖响，把全场目光聚拢过来——次序须先旗后钟。';
      return '附祠堂铜钟（或前坪潮鼓）按 E 重响定场，让六叔公当众开口！';
    }
    if (this.phase === 'failure') return '别慌，稍候片刻（或按 Enter）便会回到第三炷香点燃处，它的位置、净标记和学步计数都会重置。';
    if (this.phase === 'ending') return '第三章完了。按 Enter 展开结章卷轴。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展本事。红影每跟你学三步便会抢占你刚用过的器物——看纸扎马朝向即可辨清真身。';
  }

  private hintText4(): string {
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') return '你顺神轿香火落在桥头土地龛上。直接按 E（或按 Tab 切回现世再按 E）让火星上窜试试手。';
    if (this.phase === 'explore') return '西岸桥头备具坪可自由探看，东岸隔着溪雾需待队伍过桥后借引路灯渡溪；准备好了附桥头土地龛按 E（或按 F）点燃过桥香。';
    if (this.phase === 'playing') {
      if (!this.flags.rope_seen) return '先附桥栏绳按 E 轻晃探查——首次探查不耗香火，能看清栏绳齐整的新割口。';
      if (!this.flags.warn_done) return '示警三连须按次序：先附系桥铜铃按 E 唤起众人，再附花灯担按 E 高举照亮断口，最后附潮鼓按 E 重音喝停队伍。若铜铃被占，先敲潮鼓惊走它。';
      if (!this.flags.reinforced) return '附桥头轿绳担按 E 抖响麻绳，阿勇便会带人用备用轿绳将桥栏割口缠固三层。';
      if (!this.flags.crossed) return '割口已明、队伍已停、桥栏已缠牢——再在任一器物动手即可起轿过桥。';
      if (!this.flags.eastbank_reached) {
        return '江雾阻断了跨溪灵丝！阿勇正提着巡桥引路灯在石桥拱顶来回巡护——先附向西岸桥头的系桥铜铃或桥栏绳，等阿勇走近泛起青瓷灵光时切灵域跳上引路灯，再回现世随他走到东岸神轿旁跳下即可渡溪。';
      }
      if (!this.flags.update2) return '红影占住河埠纸扎人且灵核泛起环纹时，便是在借纸人开口。听它吐出碎句后，去相邻的开道锣或神轿按 E 轻柔应答——切勿在间隙硬赶。';
      if (!this.flags.memory_seen) return '过桥应答或挑亮河埠马灯后，灵域已架起连通东西两岸的灵丝！从神轿一跳回西岸花灯担按 E，受潮竹骨会唤起坠棚前最后一眼的完整记忆。';
      if (!this.flags.newsedan_done) return '附东岸纸料担按 E 轻抖红纸，细叔便会当众扎起一顶崭新的引路小轿。';
      return '红影再次回到纸扎人借嘴低语「那年……」——去相邻的开道锣或神轿按 E 应答，接住最后一句真相。';
    }
    if (this.phase === 'failure') return '别慌，稍候片刻（或按 Enter）便会回到过桥香点燃处，它的位置、净标记与对话轮次都会重置。';
    if (this.phase === 'ending') return '第四章完了。按 Enter 展开结章卷轴。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展本事。红影借嘴说话时，相邻响器是应答；不说话时才是驱赶。';
  }

  private hintText5(): string {
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') return '你顺香火落在长明灯上。直接按 E（或按 Tab 切回现世再按 E）拨亮灯芯试试手。';
    if (this.phase === 'explore') return '老爷宫正殿、宫埕与后殿皆可自由探看；准备好了附长明灯按 E（或按 F）点燃第一炷守宫香。';
    if (this.phase === 'playing') {
      if (this.seg5 === 1) {
        if (!this.flags.lamp_seen) return '先附长明灯按 E 拨芯察看油面：半瓶陈油熬不到五更，灯旁烛台还盘着静候开价的红影。';
        if (!this.flags.update1) return '守灯两步次序自由：附侧间添油壶按 E 唤小英拎来新油；趁红影在供桌烛台静候（环纹灵核）时，去相邻的神轿或潮鼓按 E 替它报到让位；最后回长明灯按 E 拨芯添油。';
      }
      if (this.seg5 === 2 && !this.flags.update2) {
        return '阿弟正攥着签往宫门走。趁红影在宫埕纸扎人静候（环纹灵核）时，去相邻的开道锣或神轿按 E 替它报到，纸扎人转头便会留住阿弟；若时间吃紧，先敲一次更梆可让阿勇喊住他四十五秒。';
      }
      if (this.seg5 === 3) {
        if (!this.flags.people_ready) return '先把散在宫埕的人暖齐：附宫门口夜粥摊按 E 揭盖，再附宫埕红桃粿盘按 E 分食，两样齐备人心自聚。';
        if (!this.flags.verse_done) return '人已聚齐，庙祝公走到正殿门阶前了——在任一器物上按 E，听他把憋了半辈子的话说完。';
        if (!this.flags.rope_done) return '庙祝公话音刚落，水生已抱着旧绳走进宫门——附神轿按 E 晃铃，听他跪下认账。';
        if (!this.beat5Done) return '红影正在纸扎人里静候最后一句承诺——去相邻的潮鼓、开道锣或神轿按 E 轻应一声，与它约好西巷报到。';
        return '附长明灯按 E：望着稳稳立住的续命灯火，收束这一夜。';
      }
    }
    if (this.phase === 'failure') return '别慌，稍候片刻（或按 Enter）便会回到本段香点——已守住的段落与命运更新都不回滚。';
    if (this.phase === 'ending') return '第五章完了。按 Enter 进入下一幕。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展本事。红影起环纹静候时，相邻响器是报到开价；寻常占位时才是驱赶。';
  }

  private hintText6(): string {
    if (this.phase === 'title') return '按 Enter 或点一下，就能开始。';
    if (this.phase === 'tutorial') return '你顺香火落在长明灯上。直接按 E（或按 Tab 切回现世再按 E）听庙祝公添油剪芯试试手。';
    if (this.phase === 'explore') return '这一章不再驱赶也不再开价——队伍走到哪一站，便替它把哪一站报全。准备好了附长明灯按 E（或按 F）点燃最后一炷香。';
    if (this.phase === 'playing') {
      switch (this.seg6) {
        case 1:
          return '宫门站：庙祝公已添满长明灯，六叔公扛起轿杠。附神轿按 E 晃铃起轿——出发即报到。';
        case 2:
          return '土地庙站：檐下铜铃被湿冷雾锢压住，欠的是庙里断了的香火。先附土地公小香炉按 E 催起火星续燃庙香，雾退后再附铜铃按 E 报到。';
        case 3:
          return '溪尾街站：先附花灯担按 E 高举照街迎出莲婶；再附潮鼓按 E 轻柔应答一声化开开道锣上的水雾；最后附开道锣按 E 堂堂正正报到。';
        case 4:
          return '桥头站：先附神轿或潮鼓按 E 轻应一声化开花灯担水雾；接着附花灯担按 E 照亮桥面，再附神轿按 E 请阿勇点名认领引路轿，最后附潮鼓按 E 击鼓过桥。';
        case 5:
          return '西巷站：附标旗按 E 展开领队入巷；附旧宅铜门环按 E 轻叩第一声后，去花灯担按 E 把暖光移到门前，再回门环叩清第二声；最后让开道锣、潮鼓、深波锣各响一次兑现承诺！';
        case 6:
          return '祠堂归程：先在任一器物按 E 旁观六叔公当众认错、提笔补齐名册撕页；随后切入灵域，点选阿弟怀里发光的引魂签完成最后一附！';
      }
    }
    if (this.phase === 'failure') return '别慌，稍候片刻（或按 Enter）便会回到本段起点——已报到的站与命运更新都不回滚。';
    if (this.phase === 'ending') return '全卷完了。按 Enter 展开终章尾声。';
    return '按 Tab 切换灵域与现世，灵域点器物附身，现世按 E 施展本事。补上每站欠下的香火或应答即可化开雾锢，再鸣响器报到过站。';
  }

  private hintText7Fb(): string {
    if (this.phase === 'tutorial') return '按 Q 键可在阿澄（青灵火·生魂）与陈阿灶（朱纸火·亡魂）之间自由切换；先按 E 催燃土地龛炉火试试手。';
    if (this.phase === 'explore') return '附土地龛或旧引路小轿按 E（或按 F）点燃溯影香，开始六十三年前暴雨老桥的双魂跨溪救援。';
    if (this.phase === 'playing') {
      if (!this.flags.fb_sedan) {
        return '第一段（唤停六叔公）：年轻六叔公正在暴雨中冲向断桥！按 Q 切陈阿灶附「旧引路小轿」按 E 摇响轿铃，让他在桥头急停。';
      }
      if (!this.flags.fb_lamp) {
        return '第一段（照清断绳）：陈阿灶亡魂力微挑不起浸水花灯——按 Q 切阿澄顺灵丝跳到「花灯担」，回现世按 E 高举照清断绳。';
      }
      if (!this.flags.fb_banner) {
        return '第二段（纸幡破风）：山洪狂风压死铜铃灵丝！按 Q 切陈阿灶附「引路纸幡担」按 E 迎风展幡，为阿澄劈开通往桥心铜铃的风路。';
      }
      if (!this.flags.fb_bell) {
        return '第二段（摇铃救人）：按 Q 切阿澄顺风路跳上「系桥铜铃」按 E 疾摇示警——这声救下年轻六叔公的铜铃，正是桥西村民误拜六十三年的「大老爷显灵」！';
      }
      if (this.flags.fb_gong_armed_acheng && !this.flags.fb_gong_armed_azao) {
        return '第三段（青朱合击）：阿澄已在东岸「开道锣」蓄满青灵火！速按 Q 切陈阿灶渡溪同聚「开道锣」按 E 合击敲响救命重锣！';
      }
      if (this.flags.fb_gong_armed_azao && !this.flags.fb_gong_armed_acheng) {
        return '第三段（青朱合击）：陈阿灶已在东岸「开道锣」凝住朱纸火！速按 Q 切阿澄渡溪同聚「开道锣」按 E 合击敲响救命重锣！';
      }
      return '第三段（渡溪合击重锣）：跨溪灵丝已通（亦可借半空浮火飞渡）！按 Q 让阿澄与陈阿灶先后渡溪同聚东岸「开道锣」，各自按一次 E 青朱合击敲响救下幼年莲婶的那声重锣！';
    }
    return '按 Q 切换青朱双魂：陈阿灶摇纸轿唤停、阿澄举花灯、陈阿灶展纸幡破风、阿澄摇桥铃救人，最后双魂同聚东岸开道锣先后按 E 合击定音。';
  }

  private hintText6Dual(): string {
    if (this.phase === 'tutorial') return '按 Q 键可在阿澄（东殿青灵）与陈阿灶（西廊纸灵）之间一键切换。先按 E 试手，再点香护灯。';
    if (this.phase === 'explore') return '附烛台按 E（或按 F）点香开始双魂守灯：先由西廊陈阿灶引出管事叔破绽，再按 Q 切东殿阿澄出手。';
    if (this.phase === 'playing') {
      if (!this.flags.d6_s1) return '第一合（护油壶）：按 Q 切陈阿灶附西廊「纸扎马」按 E 嘶铃引管事叔回头（九秒窗口），立刻按 Q 切阿澄附「添油壶」按 E 倾壶续油。';
      if (!this.flags.d6_s2) {
        if (!this.ch7PaperSwapped) {
          return '第二合（纸扎移形）：管事叔横剪封死了正殿过道！先按 Q 切陈阿灶附「纸扎人」「纸轿残件」或「纸扎马」，按 R 施展「纸扎移形」将纸扎人换到正殿柱旁接通阿澄灵丝，再附纸扎人按 E 直指铁剪！';
        }
        return '第二合（断剪刀）：纸扎人已移形至正殿柱旁！切陈阿灶附「纸扎人」按 E 转首直指铁剪（九秒窗口），立刻按 Q 切阿澄顺纸扎人灵丝附「开道锣」或「夜粥摊」按 E 震落铁剪。';
      }
      return '第三合（双魂合鸣）：按 Q 切陈阿灶附西廊「更梆」或「潮鼓」按 E 封死退路（九秒窗口），立刻按 Q 切阿澄附「神轿」或「开道锣」按 E 东殿合鸣，人赃并获！';
    }
    return '按 Q 一键切换双魂，陈阿灶按 R 可施展纸扎移形，东西两翼默契接力护住长明灯。';
  }

  // ================= Saves =================
  public loadSaveMeta(): void {
    const p1 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY));
    if (p1 && typeof p1 === 'object' && 'flags' in p1) {
      this.saveData = p1;
      this.hasSave = true;
    }
    const p2 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY2));
    if (p2 && typeof p2 === 'object' && 'flags' in p2) {
      this.saveData2 = p2;
      this.hasSave2 = true;
    }
    const p3 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY3));
    if (p3 && typeof p3 === 'object' && 'flags' in p3) {
      this.saveData3 = p3;
      this.hasSave3 = true;
    }
    const p4 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY4));
    if (p4 && typeof p4 === 'object' && 'flags' in p4) {
      this.saveData4 = p4;
      this.hasSave4 = true;
    }
    const p5 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY5));
    if (p5 && typeof p5 === 'object' && 'flags' in p5) {
      this.saveData5 = p5;
      this.hasSave5 = true;
    }
    const p6 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY6));
    if (p6 && typeof p6 === 'object' && 'flags' in p6) {
      this.saveData6 = p6;
      this.hasSave6 = true;
    }
    const p7 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY7));
    if (p7 && typeof p7 === 'object' && 'flags' in p7) {
      this.saveData7 = p7;
      this.hasSave7 = true;
    }
    const p8 = parseJSON<Record<string, unknown>>(readLS(SAVE_KEY8));
    if (p8 && typeof p8 === 'object' && 'flags' in p8) {
      this.saveData8 = p8;
      this.hasSave8 = true;
    }
    const cv = readLS(CLEAR_KEY) ?? '';
    if (cv === 'branch') {
      this.allClear = true;
      this.clearVariant = 'branch';
    } else if (cv !== '') {
      this.allClear = true;
      this.clearVariant = 'canon';
    }
  }

  private resolveSafeSaveNode(
    id: string,
    spiritWho: 'acheng' | 'azao' = this.activeSpirit,
  ): string {
    if (isMidAirVesselNode(id)) {
      const spec = getMidAirVesselForChapter(this.chapter);
      if (spec) {
        return resolveMidAirLandingFallback(spec, this.midAirState.lastPos.x, spiritWho, this.nodes);
      }
    }
    return id;
  }

  public saveGame(): void {
    if (!['tutorial', 'explore', 'playing'].includes(this.phase)) return;
    if (this.chapter === 8) return this.saveGame8();
    if (this.chapter === 7) return this.saveGame7();
    if (this.chapter === 6) return this.saveGame6();
    if (this.chapter === 5) return this.saveGame5();
    if (this.chapter === 4) return this.saveGame4();
    if (this.chapter === 3) return this.saveGame3();
    if (this.chapter === 2) return this.saveGame2();
    const data = {
      phase: this.phase,
      current: this.resolveSafeSaveNode(this.current),
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
    };
    this.hasSave = true;
    this.saveData = deepClone(data);
    writeLS(SAVE_KEY, JSON.stringify(data));
  }

  public clearSave(): void {
    this.hasSave = false;
    this.saveData = {};
    removeLS(SAVE_KEY);
  }

  public continueGame(): void {
    if (!this.hasSave) return;
    const d = deepClone(this.saveData);
    this.startGame();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.current = String(d.current ?? 'incense');
    if (!this.nodes[this.current]) this.current = 'incense';
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? 240.0);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.pickupLeft = this.flags.pickup && !this.flags.safe ? 12.0 : 0.0;
    this.resetCh1StickPickupState();
    this.ch1RewindT = -1.0;
    if (this.phase === 'playing') {
      this.resetCh1CollapsePhysics();
      this.npcPos.adi = this.adiCenter();
      this.applyCh1PreAccidentNpcStaging();
      if (this.flags.safe) {
        this.snapAdiHoldPalanquinPose(-1);
      }
    } else {
      this.seedCh1AftermathScene();
      this.applyCh1AftermathNpcStaging();
    }
    if (this.flags.moved || this.flags.candle_lit) {
      this.flags.candle_lit = true;
      this.flags.moved = true;
      this.flags.fuse = true;
      this.nodes.crackers.pos = vec2(1092, 474);
      this.crackersVis = vec2(1092, 474);
      this.crackersSnap = true;
      this.mzTripStarted = true;
      this.ch1CrackersCarryStage = 'placed';
    }
    if (this.flags.umbrella && this.nodes.umbrella) {
      this.nodes.umbrella.pos = vec2(906, 524);
      this.ch1UmbrellaGlideT = -1.0;
      this.ch1UmbrellaCharging = false;
      this.ch1UmbrellaChargeT = 0.0;
      this.ch1UmbrellaChargeMode = 'none';
      this.ch1LoudspeakerInterference = 0.0;
      this.ch1MagneticDischargeT = -1.0;
      const up = this.npos('umbrella');
      this.ch1UmbrellaVis = { x: up.x, y: up.y };
      this.ch1UmbrellaTo = { x: up.x, y: up.y };
    }
    this.syncCh1DynamicGraph();
    this.say('阿澄', '香还燃着……回到没走完的那一步。');
  }

  private saveGame2(): void {
    const data = {
      phase: this.phase,
      current: this.resolveSafeSaveNode(this.current),
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      opp_pos: this.oppPos,
      opp_idx: this.oppIdx,
      opp_timer: this.oppTimer,
      clean: this.clean,
      window_left: this.windowLeft,
      sedan_stay: this.sedanStay,
      sedan_attempts: this.sedanAttempts,
    };
    this.hasSave2 = true;
    this.saveData2 = deepClone(data);
    writeLS(SAVE_KEY2, JSON.stringify(data));
  }

  public clearSave2(): void {
    this.hasSave2 = false;
    this.saveData2 = {};
    removeLS(SAVE_KEY2);
  }

  public continueGame2(): void {
    if (!this.hasSave2) return;
    const d = deepClone(this.saveData2);
    this.startChapter2();
    this.transitionT = -1.0;
    this.ch2IntroPanT = -1.0;
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.current = String(d.current ?? 'censer');
    if (!this.nodes[this.current]) this.current = 'censer';
    this.prevCurrent = this.current;
    this.spirit = Boolean(d.spirit ?? true);
    const rawRem = Number(d.remaining ?? 300.0);
    this.remaining = ph === 'failure' ? Math.max(60.0, rawRem) : rawRem;
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    if (ph === 'failure') {
      delete this.flags.sign_shakes;
      delete this.flags.rhythm_shakes;
    }
    // Migrate legacy save flags cleanly to new Mirror-and-Hunt milestones
    if (this.flags.lianshen_safe && !this.flags.vat_mirror) {
      this.flags.vat_mirror = true;
      this.flags.inv_vat = true;
    }
    if (this.flags.loosened && !this.flags.west_sealed) {
      this.flags.west_sealed = true;
      this.flags.xiaoying_safe = true;
    }
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.clean = deepClone((d.clean as BoolMap) ?? {});
    this.oppPos = String(d.opp_pos ?? 'palanquin');
    if (this.oppPos === 'paperfig') this.oppPos = 'palanquin';
    if (this.flags.spirit_cornered) this.oppPos = 'minisedan';
    this.oppIdx = Number(d.opp_idx ?? 0);
    this.oppTimer = Number(d.opp_timer ?? 45.0);
    this.syncCh2DynamicGraph();
    this.windowLeft = 0.0;
    if (this.flags.xiaoying_safe || this.flags.west_sealed) {
      this.npcPos.xiaoying = vec2(1664, 466);
    }
    if (this.flags.lianshen_safe || this.flags.vat_mirror) {
      this.npcPos.lianshen = vec2(548, 472);
    }
    if (this.flags.sedan_unveiled) {
      this.guideNodeId = 'drum';
    } else if (this.flags.spirit_cornered) {
      this.guideNodeId = 'minisedan';
    }
    this.sedanStay = Number(d.sedan_stay ?? 0.0);
    this.sedanAttempts = Number(d.sedan_attempts ?? 0);
    this.camX = clamp(this.npos(this.current).x - 640.0, 0.0, 1280.0);
    this.camVelX = 0.0;
    this.say('阿澄', '香还燃着……回到没走完的那一步。');
  }

  private saveGame3(): void {
    const data = {
      phase: this.phase,
      current: this.current,
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      opp3_pos: this.opp3Pos,
      opp3_idx: this.opp3Idx,
      opp3_timer: this.opp3Timer,
      clean3: this.clean3,
      jump_count: this.jumpCount,
      last_skill: this.lastSkill,
      keeper_out: this.keeperOut,
      window3_left: this.window3Left,
      squeezed3: this.squeezed3,
    };
    this.hasSave3 = true;
    this.saveData3 = deepClone(data);
    writeLS(SAVE_KEY3, JSON.stringify(data));
  }

  public clearSave3(): void {
    this.hasSave3 = false;
    this.saveData3 = {};
    removeLS(SAVE_KEY3);
  }

  public continueGame3(): void {
    if (!this.hasSave3) return;
    const d = deepClone(this.saveData3);
    this.startChapter3();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.current = String(d.current ?? 'hallcenser');
    if (!this.nodes[this.current]) this.current = 'hallcenser';
    this.prevCurrent = this.current;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? 330.0);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.clean3 = deepClone((d.clean3 as BoolMap) ?? {});
    this.opp3Pos = String(d.opp3_pos ?? 'horse');
    this.opp3Idx = Number(d.opp3_idx ?? 0);
    this.opp3Timer = Number(d.opp3_timer ?? 45.0);
    this.jumpCount = Number(d.jump_count ?? 0);
    this.lastSkill = String(d.last_skill ?? '');
    this.keeperOut = Boolean(d.keeper_out ?? false);
    this.window3Left = Number(d.window3_left ?? (this.keeperOut && !this.flags.archive_taken ? 12.0 : 0.0));
    this.squeezed3 = deepClone((d.squeezed3 as BoolMap) ?? {});
    this.syncCh3DynamicGraph();
    this.ch3StoreCheck();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香还燃着……回到没走完的那一步。');
  }

  private saveGame4(): void {
    const data = {
      phase: this.phase,
      current: this.current,
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      opp4_pos: this.opp4Pos,
      opp4_idx: this.opp4Idx,
      opp4_timer: this.opp4Timer,
      clean4: this.clean4,
      bm_round: this.bmRound,
      bm_first_done: this.bmFirstDone,
      bm_teach_used: this.bmTeachUsed,
      squeezed4: this.squeezed4,
      bm_active: this.bmActive,
      bm_window_open: this.bmWindowOpen,
      bm_window: this.bmWindow,
      bm_gap: this.bmGap,
    };
    this.hasSave4 = true;
    this.saveData4 = deepClone(data);
    writeLS(SAVE_KEY4, JSON.stringify(data));
  }

  public clearSave4(): void {
    this.hasSave4 = false;
    this.saveData4 = {};
    removeLS(SAVE_KEY4);
  }

  public continueGame4(): void {
    if (!this.hasSave4) return;
    const d = deepClone(this.saveData4);
    this.startChapter4();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.current = String(d.current ?? 'shrine');
    if (!this.nodes[this.current]) this.current = 'shrine';
    this.prevCurrent = this.current;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? 360.0);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.clean4 = deepClone((d.clean4 as BoolMap) ?? {});
    this.opp4Pos = String(d.opp4_pos ?? 'paperfig');
    this.opp4Idx = Number(d.opp4_idx ?? 0);
    this.opp4Timer = Number(d.opp4_timer ?? 45.0);
    this.bmRound = Number(d.bm_round ?? 0);
    this.bmFirstDone = Boolean(d.bm_first_done ?? false);
    this.bmTeachUsed = Boolean(d.bm_teach_used ?? false);
    this.bmActive = Boolean(d.bm_active ?? false);
    this.bmWindowOpen = Boolean(d.bm_window_open ?? false);
    this.bmWindow = Number(d.bm_window ?? 0.0);
    this.bmGap = Number(d.bm_gap ?? 0.0);
    this.squeezed4 = deepClone((d.squeezed4 as BoolMap) ?? {});
    if (this.flags.crossed) {
      this.npcPos = this.ch4NpcCrossedPositions();
      this.npcWalking = {};
    }
    this.syncCh4DynamicGraph();
    if (!this.bmActive) this.bmMaybeEnter();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香还燃着……回到没走完的那一步。');
  }

  // Ch5 (Vigil Night · 长明续命灯) Save/Load
  private saveGame5(): void {
    const data = {
      phase: this.phase,
      current: this.resolveSafeSaveNode(this.current),
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      seg5: this.seg5,
      trade5_used: this.trade5Used,
      clean5: this.clean5,
      opp5_pos: this.opp5Pos,
      opp5_idx: this.opp5Idx,
      opp5_timer: this.opp5Timer,
      wait5: this.wait5,
      wait5_left: this.wait5Left,
      yield5_left: this.yield5Left,
      yield5_from: this.yield5From,
      adi5_left: this.adi5Left,
      bang5_used: this.bang5Used,
      beat5_done: this.beat5Done,
      teach5_done: this.teach5Done,
      teach5_scare: this.teach5Scare,
      adi5_pause: this.adi5Pause,
      squeezed5: this.squeezed5,
      snap: this.seg5Snap,
    };
    this.hasSave5 = true;
    this.saveData5 = deepClone(data);
    writeLS(SAVE_KEY5, JSON.stringify(data));
  }

  public clearSave5(): void {
    this.hasSave5 = false;
    this.saveData5 = {};
    removeLS(SAVE_KEY5);
  }

  public continueGame5(): void {
    if (!this.hasSave5) return;
    const d = deepClone(this.saveData5);
    this.startChapter5();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.current = String(d.current ?? 'everlamp');
    if (!this.nodes[this.current]) this.current = 'everlamp';
    this.prevCurrent = this.current;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? 180.0);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.seenUpdate3 = Boolean(this.flags.update3);
    this.seg5 = Number(d.seg5 ?? 1);
    this.trade5Used = Number(d.trade5_used ?? 0);
    this.clean5 = deepClone((d.clean5 as BoolMap) ?? {});
    this.opp5Pos = String(d.opp5_pos ?? CH5_SEG_OPEN[this.seg5 - 1]);
    this.opp5Idx = Number(d.opp5_idx ?? 0);
    this.opp5Timer = Number(d.opp5_timer ?? 45.0);
    this.wait5 = Boolean(d.wait5 ?? false);
    this.wait5Left = Number(d.wait5_left ?? 0.0);
    this.yield5Left = Number(d.yield5_left ?? 0.0);
    this.yield5From = String(d.yield5_from ?? '');
    this.adi5Left = Number(d.adi5_left ?? 0.0);
    this.adi5Pause = Number(d.adi5_pause ?? 0.0);
    this.squeezed5 = deepClone((d.squeezed5 as BoolMap) ?? {});
    this.bang5Used = Boolean(d.bang5_used ?? false);
    this.beat5Done = Boolean(d.beat5_done ?? false);
    this.teach5Done = Boolean(d.teach5_done ?? false);
    this.teach5Scare = Boolean(d.teach5_scare ?? false);
    this.seg5Snap = deepClone((d.snap as Seg5Snap) ?? {});
    this.syncCh5VigilDynamicGraph();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香还燃着……回到没守完的那一段。');
  }

  // Ch6 (Dual-Spirit Lamp Defense · 双魂守灯) Save/Load
  private saveGame6(): void {
    const partnerWho: 'acheng' | 'azao' = this.activeSpirit === 'acheng' ? 'azao' : 'acheng';
    const data = {
      phase: this.phase,
      current: this.resolveSafeSaveNode(this.current, this.activeSpirit),
      partner: this.resolveSafeSaveNode(this.partnerNode, partnerWho),
      active_spirit: this.activeSpirit,
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      stage: this.d7KeeperStage,
      distract_left: this.d7DistractLeft,
      point_left: this.d7PointLeft,
      west_call_left: this.d7WestCallLeft,
      paper_swapped: this.ch7PaperSwapped,
    };
    this.hasSave6 = true;
    this.saveData6 = deepClone(data);
    writeLS(SAVE_KEY6, JSON.stringify(data));
  }

  public clearSave6(): void {
    this.hasSave6 = false;
    this.saveData6 = {};
    removeLS(SAVE_KEY6);
  }

  public continueGame6(): void {
    if (!this.hasSave6) return;
    const d = deepClone(this.saveData6);
    this.startChapter6();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.activeSpirit = d.active_spirit === 'azao' ? 'azao' : 'acheng';
    const defaultCur = this.activeSpirit === 'acheng' ? CH6_ACHENG_START : CH6_AZAO_START;
    const defaultPart = this.activeSpirit === 'acheng' ? CH6_AZAO_START : CH6_ACHENG_START;
    this.current = String(d.current ?? defaultCur);
    if (!this.nodes[this.current]) this.current = defaultCur;
    this.prevCurrent = this.current;
    this.partnerNode = String(d.partner ?? defaultPart);
    if (!this.nodes[this.partnerNode]) this.partnerNode = defaultPart;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? CH6_DUAL_DUR);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.seenUpdate3 = Boolean(this.flags.update3);
    this.d7KeeperStage = Number(d.stage ?? 1);
    this.d7DistractLeft = Number(d.distract_left ?? 0.0);
    this.d7PointLeft = Number(d.point_left ?? 0.0);
    this.d7WestCallLeft = Number(d.west_call_left ?? 0.0);
    this.ch7PaperSwapped = Boolean(d.paper_swapped ?? Boolean(this.flags.d6_s2));
    if (this.nodes.paperfig && this.nodes.sedanrem) {
      if (this.ch7PaperSwapped) {
        this.nodes.paperfig.pos = vec2(1975, 470);
        this.nodes.sedanrem.pos = vec2(3015, 504);
      } else {
        this.nodes.paperfig.pos = vec2(3015, 504);
        this.nodes.sedanrem.pos = vec2(1975, 470);
      }
    }
    this.syncCh6DualDynamicGraph();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('陈阿灶', '续命灯还在亮着……按 Q 切换双魂，护住长明灯！');
  }

  // Ch7 (63-Years-Ago Dual-Spirit Storm Bridge · 六十三年前雨桥未响锣) Save/Load
  private saveGame7(): void {
    const partnerWho: 'acheng' | 'azao' = this.activeSpirit === 'acheng' ? 'azao' : 'acheng';
    const data = {
      phase: this.phase,
      current: this.resolveSafeSaveNode(this.current, this.activeSpirit),
      partner: this.resolveSafeSaveNode(this.partnerNode, partnerWho),
      active_spirit: this.activeSpirit,
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
    };
    this.hasSave7 = true;
    this.saveData7 = deepClone(data);
    writeLS(SAVE_KEY7, JSON.stringify(data));
  }

  public clearSave7(): void {
    this.hasSave7 = false;
    this.saveData7 = {};
    removeLS(SAVE_KEY7);
  }

  public continueGame7(): void {
    if (!this.hasSave7) return;
    const d = deepClone(this.saveData7);
    this.startChapter7();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.activeSpirit = d.active_spirit === 'azao' ? 'azao' : 'acheng';
    const defaultCur = this.activeSpirit === 'acheng' ? CH7_FB_ACHENG_START : CH7_FB_AZAO_START;
    const defaultPart = this.activeSpirit === 'acheng' ? CH7_FB_AZAO_START : CH7_FB_ACHENG_START;
    this.current = String(d.current ?? defaultCur);
    if (!this.nodes[this.current]) this.current = defaultCur;
    this.prevCurrent = this.current;
    this.partnerNode = String(d.partner ?? defaultPart);
    if (!this.nodes[this.partnerNode]) this.partnerNode = defaultPart;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? CH7_FB_DUR);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    if (this.flags.fb_sedan) {
      this.npcWalking.liushu = false;
    }
    this.syncCh7FbDynamicGraph();
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香灰逆流……按 Q 切换青朱双魂，回到六十三年前的雨桥。');
  }

  // Ch8 (West Alley Finale, formerly Ch6) Save/Load
  private saveGame8(): void {
    const data = {
      phase: this.phase,
      current: this.current,
      spirit: this.spirit,
      remaining: this.remaining,
      flags: this.flags,
      seen_tips: this.seenTips,
      seg6: this.seg6,
      reported6: this.reported6,
      rnodes: this.reportedNodes6,
      trio6: this.trio6,
      trade6_left: this.trade6Left,
      fog6: this.fog6,
      scare_tried6: this.scareTried6,
      branch6: this.branch6,
      acct_d: this.acct6sDrive,
      acct_a: this.acct6sAnswer,
      snap: this.seg6Snap,
    };
    this.hasSave8 = true;
    this.saveData8 = deepClone(data);
    writeLS(SAVE_KEY8, JSON.stringify(data));
  }

  public clearSave8(): void {
    this.hasSave8 = false;
    this.saveData8 = {};
    removeLS(SAVE_KEY8);
  }

  public continueGame8(): void {
    if (!this.hasSave8) return;
    const d = deepClone(this.saveData8);
    this.startChapter8();
    const ph = String(d.phase ?? 'playing') as Phase;
    this.phase = ['tutorial', 'explore', 'playing'].includes(ph) ? ph : 'playing';
    this.seg6 = Number(d.seg6 ?? 1);
    this.ch6PlaceTeam();
    this.npcPos = this.ch6NpcDefaults();
    this.npcWalking = {};
    this.current = String(d.current ?? 'everlamp');
    this.prevCurrent = this.current;
    this.spirit = Boolean(d.spirit ?? true);
    this.remaining = Number(d.remaining ?? 360.0);
    this.flags = deepClone((d.flags as FlagsMap) ?? {});
    this.ch8AlleyLanternsT = this.flags.alley_lanterns_lit ? 1.0 : -1.0;
    this.graph = this.ch6GraphFor(this.seg6);
    this.seenTips = deepClone((d.seen_tips as BoolMap) ?? {});
    this.seenUpdate1 = Boolean(this.flags.update1);
    this.seenUpdate2 = Boolean(this.flags.update2);
    this.reported6 = deepClone((d.reported6 as BoolMap) ?? {});
    this.reportedNodes6 = deepClone((d.rnodes as BoolMap) ?? {});
    this.trio6 = deepClone((d.trio6 as BoolMap) ?? {});
    this.trade6Left = Number(d.trade6_left ?? 1);
    this.fog6 = String(d.fog6 ?? '');
    this.scareTried6 = Boolean(d.scare_tried6 ?? false);
    this.branch6 = Boolean(d.branch6 ?? false);
    this.acct6sDrive = Number(d.acct_d ?? this.acct6Drive);
    this.acct6sAnswer = Number(d.acct_a ?? this.acct6Answer);
    this.seg6Snap = deepClone((d.snap as Seg6Snap) ?? {});
    if (this.seg6 === 5) this.audio.setAmbiencePair('amb6_alley', 'amb6_alley');
    else if (this.seg6 === 6 && this.flags.update1) this.audio.setAmbiencePair('amb6_dawn', 'amb6_dawn');
    this.snapCameraToCurrentWithoutCurtain();
    this.say('阿澄', '香还燃着……回到没走完的那一段。');
  }
}
