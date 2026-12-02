import type { SpriteMetrics } from './assets';
import {
  type BreezeFieldState,
  perlin1D,
  perlin2D,
  sampleBreezeField,
  sampleFlamePerlinFlicker,
  sampleNightWind,
} from './livingStage';
import { clamp, lerp, stringHash } from './types';

const TAU = Math.PI * 2;

export type CharLegStyle = 'dual-stride' | 'split-stride' | 'long-robe' | 'spirit' | 'static';
export type CharIdleStyle =
  | 'elder-lantern'
  | 'martial-alert'
  | 'procession-leader'
  | 'youth-eager'
  | 'sturdy'
  | 'anxious-wait'
  | 'keeper-keys'
  | 'laobo-ladle'
  | 'boatman'
  | 'scholar-robe'
  | 'calm';

export interface CharRigProfile {
  legStyle: CharLegStyle;
  /** Distinct idle personality & periodic micro-gesture archetype */
  idleStyle?: CharIdleStyle;
  /** Normalized Y within opaque bounds [topY..bottomY] where hip/upper-thigh pivot sits */
  hipFrac: number;
  /** Normalized Y within opaque bounds [topY..bottomY] where knee sits */
  kneeFrac: number;
  /** Horizontal bounds relative to opaque width [leftX..rightX] to clear from upper body when walking */
  legMinRel: number;
  legMaxRel: number;
  /** Tighter single-leg extraction bounds [leftX..rightX] so dual-stride never duplicates two shoes */
  singleLegMinRel?: number;
  singleLegMaxRel?: number;
  /** Split X relative to opaque width for already-separated stride poses (e.g. Lianshen) */
  splitRel?: number;
  /** Walking speed multiplier relative to WALK_SPEED */
  speedMult: number;
  /** World pixels traveled per full 2-step gait cycle */
  strideLen: number;
  /** Half-stride horizontal reach factor relative to leg height (0.28..0.44) */
  strideSpanRatio: number;
  /** Foot swing lift height factor relative to leg height (0.14..0.22) */
  stepLiftRatio: number;
  /** Forward walking torso pitch (radians) */
  leanRad: number;
  /** Stride counter-rock amplitude on torso (radians) */
  rockRad: number;
  /** Idle breathing cycle duration (seconds) */
  breathPeriod: number;
  /** Idle breathing ribcage lift (px) */
  breathAmp: number;
  /** Whether character carries a glowing hanging lantern (enables warm aura) */
  hasLantern?: boolean;
  /** Isolated hanging pendulum box & pivot in normalized opaque bounds [x0, y0, x1, y1, pivotX, pivotY] (lantern, keys, ladle) */
  lanternBox?: readonly [number, number, number, number, number, number];
  /** Pendulum swing multiplier (default 1.0) */
  pendulumGain?: number;
  /** Lantern glow center offset from sprite center when facing right (normalized to drawW / drawH) */
  lanternRel?: [number, number];
  /** Extra flutter & speed-trail on upper-back hair/ribbons */
  hasHairTrail?: boolean;
  /** Isolated rear ponytail/ribbon box & tie-knot pivot in normalized opaque bounds [x0, y0, x1, y1, pivotX, pivotY] */
  hairTrailBox?: readonly [number, number, number, number, number, number];
  /** Isolated shoulder-pivoted extended lead arm box & socket pivot in normalized opaque bounds [x0, y0, x1, y1, pivotX, pivotY] */
  leadArmBox?: readonly [number, number, number, number, number, number];
  /** True anatomical standing spine/foot center X in normalized image UV [0..1] for asymmetric extended-limb sprites */
  rootCenterX?: number;
  /** Elder gait cadence (measured shuffle, gentler stoop, softer footsteps) */
  isElder?: boolean;
  /** Physical body inertia scalar (higher = heavier start-up and longer deceleration glide) */
  mass?: number;
  /** Locomotion drive force (px/s² at unit mass) */
  accelForce?: number;
  /** Ground braking friction deceleration (px/s² at unit mass) */
  groundFriction?: number;
}

export type CharLocomotionState = 'idle' | 'starting' | 'walking' | 'stopping' | 'crouch-pickup';

/** Sub-phase within the dedicated 'crouch-pickup' ('俯身捡拾') character animation state node */
export type CharCrouchPickupPhase = 'none' | 'descending' | 'reaching' | 'grasping' | 'rising';

export interface CharCrouchPickupState {
  /** True while the character is locked inside the crouch-pickup ('俯身捡拾') animation node */
  active: boolean;
  /** Active sub-phase within the crouch-pickup choreography */
  phase: CharCrouchPickupPhase;
  /** Normalized progress [0..1] across the crouch-pickup animation node */
  t: number;
  /** Total duration (s) of the crouch-pickup animation node */
  duration: number;
  /** Smooth C2 visual blend weight [0..1] between standing posture and crouched pickup sprite */
  crouchWeight: number;
  /** Normalized downward reach extension [0..1] peaking as the hand grasps the fallen item */
  reachDepth: number;
  /** True once the hand has reached the ground and picked up the fallen item */
  grasped: boolean;
  /** World-space X coordinate of the ground target being picked up */
  targetX: number;
  /** World-space Y coordinate of the ground target being picked up */
  targetY: number;
}

/** Ambient micro-actions randomly triggered while standing idle */
export type CharIdleMicroKind =
  | 'none'
  | 'weight-shift'
  | 'head-turn'
  | 'look-around'
  | 'lookup-scan'
  | 'foot-tap'
  | 'hem-breathe'
  | 'shoulder-stretch'
  | 'steady-palanquin'
  | 'sigh'
  | 'adjust-attire';

/** High-priority dramatic pose frame overrides triggered by startle or dialogue */
export type CharDramaticOverrideKind =
  | 'none'
  | 'startle-recoil'
  | 'startle-freeze'
  | 'dialogue-declamation'
  | 'dialogue-shout';

/** Discrete theatrical keyframe stage for crisp Ghost Trick-style staging */
export type CharMicroPoseStage = 'idle' | 'anticipation' | 'peak' | 'hold' | 'settle';

export interface CharMicroActionState {
  /** Currently active ambient idle micro-action */
  idleKind: CharIdleMicroKind;
  /** Normalized progress [0..1] of active idle micro-action */
  idleT: number;
  /** Smooth C2 crossfade weight [0..1] for idle micro-action entry, exit, and preemption */
  idleBlend: number;
  /** Total duration (s) of active idle micro-action */
  idleDuration: number;
  /** Direction bias (-1 | 1) for head turns, look-around scans, foot-tap count, and sleeve adjustments */
  idleDir: 1 | -1;
  /** Discrete beat counter for multi-beat idle micro-actions (e.g. foot-tap strikes, look-around glance turns) */
  idleSubStep: number;
  /** Character facing recorded at micro-action start so look-around smoothly restores resting orientation */
  idleOriginFacing: 1 | -1;
  /** Countdown (s) before triggering the next random idle micro-action */
  nextIdleCooldown: number;
  /** Last completed idle micro-action to prevent repetitive consecutive triggers */
  lastIdleKind: CharIdleMicroKind;
  /** Per-character deterministic PRNG state */
  rngState: number;
  /** High-priority dramatic pose override (preempts idle micro-actions on startle or dialogue) */
  overrideKind: CharDramaticOverrideKind;
  /** Normalized progress [0..1] of active dramatic pose override */
  overrideT: number;
  /** Total duration (s) of active dramatic pose override */
  overrideDuration: number;
  /** Expressive intensity scalar (0.6..1.35) */
  overrideIntensity: number;
  /** Directional lean/whip bias (-1 | 1) relative to character facing */
  overrideDir: 1 | -1;
  /** Smooth blend weight [0..1] into the dramatic override pose layer */
  overrideWeight: number;
  /** Current theatrical pose keyframe stage */
  poseStage: CharMicroPoseStage;
}

export interface CharMicroPoseDelta {
  headDx: number;
  headDy: number;
  headScaleX: number;
  /** Rigid-skull cervical tilt angle (radians; positive = chin tilt forward/down, negative = alert lift) */
  headTilt: number;
  shoulderDx: number;
  /** Grounded contrapposto pelvic weight shift in local X (px; counter-balanced by thoracic spine) */
  pelvisShiftX: number;
  chestExpand: number;
  sleeveFlutter: number;
  /** Strictly 0 for grounded realism (no cartoon off-ground hopping) */
  bodyLiftY: number;
  /** Grounded knee-flex Center-of-Gravity drop (px >= 0, soles stay pinned to stone) */
  hipDropY: number;
  /** Thoracic upper-spine bend (radians; pivoted above waist, never at ankles) */
  bodyPitch: number;
  squash: number;
  propKick: number;
  sighBreathAlpha: number;
  sighBreathProg: number;
  dramaticRimAlpha: number;
  /** Remaining ambient idle factor [0..1] after dramatic override suppression */
  idleSuppression: number;
}

/** Subtle contextual emotional/attentive expression states switched dynamically during exploration */
export type CharExpressionKind = 'neutral' | 'curious' | 'wary' | 'uneasy';

/** Single authored theatrical pose keyframe inside an expression pose-frame sequence */
export interface CharExpressionPoseFrame {
  /** Human-readable pose frame label for choreography clarity & diagnostics */
  label: string;
  /** Dwell duration (seconds) of this keyframe before advancing */
  duration: number;
  /** Solid-head horizontal gaze/turn shift in character-local facing space (px; scaled by focusDir/scanDir) */
  headDx: number;
  /** Solid-head vertical chin lift/tuck (px; negative = lift, positive = tuck into collar) */
  headDy: number;
  /** Subtle three-quarter skull foreshortening during head turns (0.92..1.0) */
  headScaleX: number;
  /** Upper-shoulder horizontal follow-through shift (px; scaled by focusDir/scanDir) */
  shoulderDx: number;
  /** Anatomical clavicle/deltoid lateral contraction for guarded shoulder hunch (0..0.06) */
  shoulderShrink: number;
  /** Subtle protective upward shoulder hunch (px; negative = raised toward ears) */
  shoulderRiseY: number;
  /** Ribcage breath openness adjustment (positive = curious inhale, negative = wary held breath) */
  chestExpand: number;
  /** Subtle upper-body/posture pitch (radians; kept tiny & grounded) */
  bodyPitch: number;
  /** Subtle braced vertical stance compression (0..0.025) */
  squash: number;
  /** Handheld prop (lantern/keys/ladle) inward pull or curious forward tilt (radians) */
  propPull: number;
  /** Delicate Xuan-ink dramatic accent visibility [0..1] */
  accentAlpha: number;
  /** True when horizontal head/shoulder shift follows the signed direction (focusDir for curious, scanDir for wary) */
  directional?: boolean;
}

export interface CharExpressionState {
  /** Active subtle expression state */
  kind: CharExpressionKind;
  /** Previous expression kind for smooth cross-state transition awareness */
  prevKind: CharExpressionKind;
  /** Smooth blend weight [0..1] into the active expression pose sequence */
  blend: number;
  /** Active keyframe index within CHAR_EXPRESSION_SEQUENCES[kind] */
  frameIndex: number;
  /** Normalized progress [0..1] inside the current pose keyframe */
  frameT: number;
  /** Active pose keyframe label (e.g. 'curious-turn', 'wary-hunch', 'neutral') */
  frameLabel: string;
  /** Number of completed pose-frame sequence cycles in the current state */
  cycleCount: number;
  /** Nearby intriguing prop ID drawing curiosity (empty when none) */
  focusNodeId: string;
  /** Character-local direction (-1 | 1) toward the focal object (+1 = in front, -1 = behind/side) */
  focusDir: 1 | -1;
  /** Alternating shadow-scan glance direction (-1 | 1) used during 'wary' / 'uneasy' */
  scanDir: 1 | -1;
  /** Continuous sampled shadow immersion level [0..1] at character position */
  shadowFactor: number;
  /** Continuous nearby-object curiosity drive [0..1] */
  curiosityLevel: number;
  /** Minimum dwell timer (s) preventing rapid chatter across thresholds */
  holdTimer: number;
  /** Optional scripted/manual expression hold countdown (s) */
  manualHoldLeft: number;
}

export interface CharExpressionPoseDelta {
  headDx: number;
  headDy: number;
  headScaleX: number;
  shoulderDx: number;
  shoulderShrink: number;
  shoulderRiseY: number;
  chestExpand: number;
  bodyPitch: number;
  squash: number;
  propPull: number;
  /** Taut breathing tightness [0..1] when wary/uneasy in shadows */
  breathTighten: number;
  /** Subtle Xuan-ink dramatic cue alpha [0..1] */
  accentAlpha: number;
  /** Accent visual motif ('none' | 'curious' | 'wary') */
  accentKind: 'none' | 'curious' | 'wary';
  /** Active horizontal accent direction in local facing space */
  accentDir: 1 | -1;
}

/**
 * Authored multi-frame theatrical pose sequences for subtle exploration expressions.
 * Each sequence follows classic 2D animation beats (notice -> action keyframe -> dramatic hold -> settle)
 * to sharpen Ghost Trick-inspired theatrical tension while keeping feet 100% grounded.
 */
export const CHAR_EXPRESSION_SEQUENCES: Record<
  Exclude<CharExpressionKind, 'neutral'>,
  readonly CharExpressionPoseFrame[]
> = {
  curious: [
    {
      label: 'curious-notice',
      duration: 0.65,
      headDx: 0.12,
      headDy: -0.26,
      headScaleX: 1.0,
      shoulderDx: 0.05,
      shoulderShrink: 0,
      shoulderRiseY: -0.08,
      chestExpand: 0.0025,
      bodyPitch: 0.001,
      squash: 0,
      propPull: 0.010,
      accentAlpha: 0.28,
      directional: true,
    },
    {
      label: 'curious-turn',
      duration: 1.35,
      headDx: 0.24,
      headDy: -0.10,
      headScaleX: 1.0,
      shoulderDx: 0.10,
      shoulderShrink: 0,
      shoulderRiseY: 0,
      chestExpand: 0.002,
      bodyPitch: 0.0015,
      squash: 0,
      propPull: 0.018,
      accentAlpha: 0.58,
      directional: true,
    },
    {
      label: 'curious-examine',
      duration: 1.75,
      headDx: 0.26,
      headDy: 0.18,
      headScaleX: 1.0,
      shoulderDx: 0.11,
      shoulderShrink: 0,
      shoulderRiseY: 0.06,
      chestExpand: 0.0015,
      bodyPitch: 0.0018,
      squash: 0,
      propPull: 0.022,
      accentAlpha: 0.42,
      directional: true,
    },
    {
      label: 'curious-settle',
      duration: 1.10,
      headDx: 0.10,
      headDy: 0.04,
      headScaleX: 1.0,
      shoulderDx: 0.04,
      shoulderShrink: 0,
      shoulderRiseY: 0,
      chestExpand: 0,
      bodyPitch: 0.0006,
      squash: 0,
      propPull: 0.008,
      accentAlpha: 0.08,
      directional: true,
    },
  ],
  wary: [
    {
      label: 'wary-chill',
      duration: 0.65,
      headDx: -0.05,
      headDy: 0.22,
      headScaleX: 1.0,
      shoulderDx: -0.04,
      shoulderShrink: 0,
      shoulderRiseY: -0.34,
      chestExpand: -0.002,
      bodyPitch: -0.001,
      squash: 0.002,
      propPull: -0.016,
      accentAlpha: 0.24,
      directional: false,
    },
    {
      label: 'wary-hunch',
      duration: 1.45,
      headDx: -0.08,
      headDy: 0.44,
      headScaleX: 1.0,
      shoulderDx: -0.06,
      shoulderShrink: 0,
      shoulderRiseY: -0.58,
      chestExpand: -0.004,
      bodyPitch: -0.0015,
      squash: 0.003,
      propPull: -0.028,
      accentAlpha: 0.52,
      directional: false,
    },
    {
      label: 'wary-scan',
      duration: 1.55,
      headDx: 0.18,
      headDy: 0.30,
      headScaleX: 1.0,
      shoulderDx: 0.06,
      shoulderShrink: 0,
      shoulderRiseY: -0.48,
      chestExpand: -0.003,
      bodyPitch: -0.001,
      squash: 0.0025,
      propPull: -0.022,
      accentAlpha: 0.36,
      directional: true,
    },
    {
      label: 'wary-guard-hold',
      duration: 1.60,
      headDx: -0.04,
      headDy: 0.26,
      headScaleX: 1.0,
      shoulderDx: -0.03,
      shoulderShrink: 0,
      shoulderRiseY: -0.38,
      chestExpand: -0.0025,
      bodyPitch: -0.0008,
      squash: 0.002,
      propPull: -0.018,
      accentAlpha: 0.12,
      directional: false,
    },
  ],
  uneasy: [
    {
      label: 'uneasy-tense',
      duration: 0.55,
      headDx: -0.06,
      headDy: 0.30,
      headScaleX: 1.0,
      shoulderDx: -0.05,
      shoulderShrink: 0,
      shoulderRiseY: -0.45,
      chestExpand: -0.003,
      bodyPitch: -0.0012,
      squash: 0.003,
      propPull: -0.024,
      accentAlpha: 0.36,
      directional: false,
    },
    {
      label: 'uneasy-shrink',
      duration: 1.35,
      headDx: -0.10,
      headDy: 0.54,
      headScaleX: 1.0,
      shoulderDx: -0.07,
      shoulderShrink: 0,
      shoulderRiseY: -0.72,
      chestExpand: -0.005,
      bodyPitch: -0.0018,
      squash: 0.004,
      propPull: -0.038,
      accentAlpha: 0.64,
      directional: false,
    },
    {
      label: 'uneasy-glance',
      duration: 1.35,
      headDx: 0.20,
      headDy: 0.36,
      headScaleX: 1.0,
      shoulderDx: 0.07,
      shoulderShrink: 0,
      shoulderRiseY: -0.58,
      chestExpand: -0.004,
      bodyPitch: -0.0014,
      squash: 0.0035,
      propPull: -0.030,
      accentAlpha: 0.46,
      directional: true,
    },
    {
      label: 'uneasy-brace',
      duration: 1.55,
      headDx: -0.05,
      headDy: 0.32,
      headScaleX: 1.0,
      shoulderDx: -0.04,
      shoulderShrink: 0,
      shoulderRiseY: -0.48,
      chestExpand: -0.0035,
      bodyPitch: -0.001,
      squash: 0.0025,
      propPull: -0.024,
      accentAlpha: 0.16,
      directional: false,
    },
  ],
};

export type CharSocialGazeMode = 'none' | 'listen' | 'peer-glance' | 'wave-peer';

export interface CharSocialGazeState {
  /** Peer character ID currently drawing this character's gaze (empty when none) */
  targetCid: string;
  /** Active social interaction mode */
  mode: CharSocialGazeMode;
  /** Character-local gaze direction (-1 | 1) toward targetCid */
  dir: 1 | -1;
  /** Smooth blend weight [0..1] into the social gaze layer */
  weight: number;
  /** Listening attentive nod phase (radians) */
  nodPhase: number;
  /** Listening attentive nod amplitude [0..1] */
  nodAmp: number;
  /** Subtle startled-listener lift when active speaker exclaims/shouts [0..1] */
  alertLift: number;
  /** Distance-staggered turn-in delay (s) so nearby listeners turn before distant bystanders */
  staggerDelay: number;
  /** Empathetic punctuation-triggered listener micro-nod pulse [0..1] */
  listenerEmpathy: number;
  /** Restrained guarded shoulder-brace response when speaker is tense/urgent [0..1] */
  listenerBrace: number;
  /** Cooldown (s) before initiating next quiet ambient peer glance */
  peerCooldown: number;
  /** Remaining hold time (s) for active ambient peer glance or wave-peer look */
  peerHoldLeft: number;
}

export interface CharSocialPoseDelta {
  headDx: number;
  headDy: number;
  headScaleX: number;
  shoulderDx: number;
  shoulderRiseY: number;
}

export type CharTurnPhase = 'none' | 'anticipate' | 'settle';

export interface CharTurnState {
  /** Actual rendered left/right facing strictly +/-1 (zero cardboard width squish!) */
  visualFacing: 1 | -1;
  /** Desired target facing +/-1 */
  targetFacing: 1 | -1;
  /** 3-phase grounded head-leads-body turn pivot stage */
  phase: CharTurnPhase;
  /** Normalized progress [0..1] inside current turn phase */
  t: number;
  /** Minimum dwell cooldown (s) preventing noisy facing flicker */
  cooldown: number;
  /** Signed rotational momentum impulse carried across the turn into torso, hair & hanging props */
  impulse: number;
  /** Grounded pivot-foot axis transfer offset in world X (px, shifts weight onto planted turning foot) */
  pivotOffsetX: number;
  /** Subtle shoulder-back rotational lag across the cross-over window (px, strictly bounded, zero scaleX squish) */
  shoulderLagPx: number;
  /** Smooth cross-over window intensity [0..1] peaking right across the facing flip instant */
  crossWindow: number;
}

export type CharInteractReachKind = 'none' | 'touch' | 'pull' | 'offer' | 'inspect';

/**
 * Directional upper-body / arm reach state when a character physically engages an interactive prop
 * (beating drum, pulling rope, offering soup/river-lamp, inspecting ledger).
 */
export interface CharInteractReachState {
  kind: CharInteractReachKind;
  /** Character-local signed reach direction (+1 forward toward facing, -1 slight pull-back) */
  dirX: number;
  /** Vertical aim bias [-1 upward, 0 level, +1 downward toward low prop] */
  dirY: number;
  /** Normalized action progress [0..1] */
  t: number;
  /** Total duration (s) */
  duration: number;
  /** Smooth envelope weight [0..1] */
  weight: number;
  /** Computed upper-body & arm forward reach displacement (px) */
  reachPx: number;
  /** Computed grounded thoracic forward/upward lean toward prop (rad) */
  leanRad: number;
  /** Counterbalanced knee-flex CoG drop while reaching (px >= 0) */
  hipCounterY: number;
}

export type GroundSurfaceMaterial = 'wet-stone' | 'wood-plank' | 'mud-bank' | 'dry-hall';

export interface CharSpringChannel {
  value: number;
  vel: number;
}

export interface CharSpeechPhrasingState {
  /** Clause-level calm speaking engagement [0..1] (pauses gently at commas/periods) */
  phraseWeight: number;
  /** Smooth emphasis beat [0..1] triggered on phrase openings and exclamations */
  emphasisPulse: number;
  /** Last observed dialogue typewriter cursor index */
  lastCharIndex: number;
  /** Last observed dialogue text key for clean reset on new lines */
  lastTextKey: string;
  /** Remaining calm breath-rest timer (s) on clause punctuation */
  pauseHold: number;
  /** Slow natural speaking cadence accumulator (radians) */
  cadencePhase: number;
}

export interface CharKinematicsState {
  /** Grounded knee-flex Center-of-Gravity drop (px >= 0, soles stay pinned at u=0) */
  hipDrop: CharSpringChannel;
  /** Thoracic upper-body lean/recoil above the waist (radians; zero ankle tilting) */
  spineBend: CharSpringChannel;
  /** Cervical vertical chin nod/lift (px) */
  headNod: CharSpringChannel;
  /** Rigid-skull cervical tilt angle around neck pivot (radians; zero facial squash) */
  headTilt: CharSpringChannel;
  /** Ultra-restrained solid-head horizontal gaze parallax (px, clamped <= 1.5px) */
  headShiftX: CharSpringChannel;
  /** Subtle clavicle horizontal follow-through (px, clamped <= 1.1px) */
  shoulderShiftX: CharSpringChannel;
  /** Grounded contrapposto pelvic horizontal weight shift (px, clamped <= 0.85px) */
  pelvisShiftX: CharSpringChannel;
  /** Guarded clavicle lateral contraction around spine center [0..0.032] */
  shoulderTight: CharSpringChannel;
  /** Guarded shoulder protective rise (px <= 0) */
  shoulderRiseY: CharSpringChannel;
  /** Ribcage breath openness adjustment around spine center */
  chestExpand: CharSpringChannel;
  /** True physical damped pendulum angle (rad) for hanging lantern / keys / ladle */
  propAngle: CharSpringChannel;
  /** True physical damped pendulum angle (rad) for rear ponytail / ribbons */
  hairAngle: CharSpringChannel;
  /** Articulated shoulder-socket rotation angle (rad) for extended lead arm (positive = lower toward pole/waist) */
  armAngle: CharSpringChannel;
}

/**
 * Heartbeat-coupled physiological respiratory state:
 * Drives smooth cardiorespiratory torso undulation (inhale/apical-pause/exhale/rest)
 * whose cadence & depth naturally track the character's live heart rate (BPM) and autonomic arousal.
 */
export interface CharPhysiologyState {
  /** Archetype resting heart rate (beats per minute, typically 60..78 BPM) */
  baseBpm: number;
  /** Live smoothly-damped heart rate (BPM) responding to tension, shadows, speech, and walking */
  bpm: number;
  /** Normalized autonomic arousal [0..1] (0 = calm rest, 1 = high startle/vigil tension) */
  arousal: number;
  /** Continuous wrapped cardiac cycle phase [0..1) advancing at (bpm / 60) Hz */
  heartPhase: number;
  /** Continuous wrapped respiratory cycle phase [0..1) coupled to heartbeat frequency */
  breathPhase: number;
  /** Smooth C2 tidal breathing wave [-1..1] (+1 peak inhale, -1 quiet end-exhale trough) */
  breathWave: number;
  /** Subtle phase-lagged upper-chest / clavicle breathing wave [-1..1] */
  clavicleWave: number;
  /** Physiological double-peak arterial cardiac pulse [0..1] (S1 systole + S2 dicrotic ripple) */
  cardiacPulse: number;
  /** Smoothed vertical torso undulation displacement (px, positive = upward ribcage lift) */
  torsoLiftY: number;
  /** Smoothed lateral ribcage expansion factor around true spine center */
  chestExpand: number;
}

/** Active weight-bearing support phase within a 2-step bipedal gait cycle */
export type CharSupportLeg = 'none' | 'left' | 'right' | 'double';

/** Single-leg kinematic coordinate state in character-local facing space */
export interface CharGaitLegCoord {
  /** Longitudinal foot offset relative to hip (+ forward reach, - trailing push-off, px) */
  x: number;
  /** Vertical foot clearance above flagstones (px <= 0; 0 = firmly planted in stance) */
  y: number;
  /** Weight-bearing stance factor [0..1] (1 = planted support, 0 = mid-swing) */
  stance: number;
  /** Knee flexion [0..1] (loading cushion on heel strike + clearance bend in swing) */
  kneeFlex: number;
  /** Non-negative ankle bone vertical clearance above the Xuan-ink ground plane (px >= 0) */
  ankleClearance: number;
  /** Continuous ground-adhesion snap lock factor [0..1] (1 = ankle snapped onto ink ground plane) */
  groundSnap: number;
  /** Subtle ankle dorsiflexion/plantarflexion micro-flexion (rad) absorbing translational gait sway */
  ankleFlexRad: number;
}

/**
 * Foot-Ground Adhesion Detection State (地面吸附检测):
 * Monitors left/right ankle-bone proximity to the Xuan-ink ground plane during walking.
 * When an ankle approaches the ground snap zone, locks pelvic horizontal height onto a
 * weighted grounded baseline and digests horizontal walking sway via subtle ankle micro-flexion.
 */
export interface CharFootAdhesionState {
  /** True while at least one ankle bone is actively snapped onto the ground plane during locomotion */
  active: boolean;
  /** Ankle clearance threshold (px) below which ground adhesion engages */
  snapThresholdPx: number;
  /** Combined continuous ground-adhesion lock strength [0..1] across supporting ankles */
  adhesionWeight: number;
  /** Currently ground-snapped support leg ('left' | 'right' | 'double' | 'none') */
  anchoredLeg: CharSupportLeg;
  /** Pelvic horizontal-height lock weight [0..1] suppressing upward float during foot contact */
  pelvisLockWeight: number;
  /** Locked grounded pelvis baseline height (px >= 0 downward settled weight) */
  lockedPelvisY: number;
  /** Active supporting-ankle micro-flexion angle (rad) absorbing horizontal stride sway */
  ankleFlexRad: number;
  /** Grounded ankle-zone micro-flexion shear absorption (px, strictly above pinned sole u=0) */
  ankleAbsorbDx: number;
  /** Grounded ankle vertical loading cushion (px >= 0) soaking heel-strike momentum */
  ankleAbsorbDy: number;
  /** Translational horizontal sway damping factor [0.38..1.0] applied to pelvis/torso while snapped */
  swayDampFactor: number;
  /** Grounded weight-bearing pressure multiplier [1.0..1.24] for contact shadow & footstep weight */
  weightBearingLoad: number;
}

/**
 * 3-Layer Biomechanical Walking Rig (Legs -> Pelvis -> Torso CoG) + Foot-Ground Adhesion:
 * Tracks alternating left/right support-leg stance, ankle-ground adhesion detection,
 * locked pelvic horizontal height, ankle micro-flexion translational sway absorption,
 * and phase-lagged upper-torso CoG sway with vestibulo-ocular head stabilization.
 */
export interface CharGaitRigState {
  /** Active support-leg phase ('none' when idle, 'left' | 'right' single-stance, 'double' handoff) */
  supportLeg: CharSupportLeg;
  /** Signed support-leg lateral weight balance [-1 = full left leg, 0 = double/idle, +1 = full right leg] */
  supportWeight: number;
  /** Normalized 2-step gait cycle position [0..1) */
  cycleNorm: number;
  /** Layer 1: Dual-leg articulated stride coordinates */
  legs: {
    left: CharGaitLegCoord;
    right: CharGaitLegCoord;
    /** Instantaneous horizontal separation between ankles (px >= 0) */
    strideSpread: number;
    /** Ground contact support anchor lateral offset alternating with supporting leg (px) */
    supportAnchorX: number;
  };
  /** Layer 2: Pelvis coordinate frame (lateral weight transfer + adhesion-locked vertical undulation) */
  pelvis: {
    /** Lateral CoG shift toward the supporting leg (px; damped during ground adhesion) */
    x: number;
    /** Vertical gait undulation curve (px; locked onto grounded horizontal plane during ankle snap) */
    y: number;
    /** Pelvic Trendelenburg list / roll angle (rad; dips subtly toward swing leg) */
    roll: number;
    /** Transverse pelvic yaw forward-lead shift along stride axis (px) */
    yawShift: number;
  };
  /** Layer 3: Upper-torso Center-of-Gravity coordinates (phase-lagged lateral sway + contrapposto balance) */
  torso: {
    /** Phase-lagged torso CoG lateral sway balancing over active support leg (px) */
    x: number;
    /** Phase-lagged torso CoG vertical undulation with spinal shock absorption (px) */
    y: number;
    /** Thoracic contrapposto counter-roll opposing pelvis.roll to level shoulders (rad) */
    counterRoll: number;
    /** Dynamic forward momentum & push-off thoracic pitch (rad) */
    pitch: number;
    /** Opposing arm/shoulder counter-swing along stride axis (px) */
    shoulderCounterX: number;
    /** Vestibulo-ocular lateral head stabilization counter-offset (px) */
    headStabilizeX: number;
    /** Vestibulo-ocular vertical head stabilization counter-offset (px) */
    headStabilizeY: number;
  };
  /** Ground-adhesion detection, pelvic horizontal-height lock & ankle micro-flexion sway absorber */
  adhesion: CharFootAdhesionState;
}

/**
 * Physiological cervical & shoulder-girdle range limits for realistic head–shoulder linkage.
 * Prevents over-twisting or unnatural horizontal neck shearing when multiple pose layers stack.
 */
export interface CharHeadShoulderLimits {
  /** Max relative cervical yaw angle between head and shoulder (rad) */
  maxNeckYawRad: number;
  /** Max relative cervical lateral/sagittal tilt between head and shoulder roll (rad) */
  maxNeckTiltRad: number;
  /** Max relative horizontal neck shear (headShiftX - shoulderShiftX, px) */
  maxNeckShearX: number;
  /** Baseline ratio of head yaw recruited into coupled shoulder rotational feedback [0..1] */
  shoulderCoupling: number;
  /** Max coupled shoulder rotational yaw (rad) */
  maxShoulderYawRad: number;
  /** Max coupled shoulder rotational roll feedback (rad) */
  maxShoulderRollRad: number;
}

/**
 * Live Head–Shoulder Skeletal Constraint state:
 * Couples subtle shoulder rotation (yaw + roll) to head turns (especially idle head-turn micro-actions)
 * while strictly clamping relative cervical rotation & shear within physiological anatomical limits.
 */
export interface CharHeadShoulderConstraintState {
  /** Unconstrained desired head yaw angle before cervical clamping (rad) */
  desiredHeadYaw: number;
  /** Anatomically valid world-relative head yaw = shoulderYaw + neckYaw (rad) */
  headYaw: number;
  /** Coupled shoulder rotational yaw feedback following head turn direction (rad) */
  shoulderYaw: number;
  /** Subtle shoulder/clavicular rotational roll feedback coupled to head turn (rad) */
  shoulderRoll: number;
  /** Strictly clamped relative cervical yaw (headYaw - shoulderYaw) in [-maxNeckYawRad, +maxNeckYawRad] */
  neckYaw: number;
  /** Strictly clamped relative cervical tilt (headTilt - shoulderRoll) in [-maxNeckTiltRad, +maxNeckTiltRad] */
  neckTilt: number;
  /** Strictly clamped relative horizontal neck shear (headShiftX - shoulderShiftX) in [-maxNeckShearX, +maxNeckShearX] */
  neckShearX: number;
  /** True whenever any cervical limit (yaw, tilt, or horizontal shear) actively clamped excess neck distortion */
  clamped: boolean;
  /** Archetype-specific physiological cervical & shoulder limits */
  limits: CharHeadShoulderLimits;
}

export type CharGazeTargetKind = 'none' | 'npc' | 'node';

/**
 * Proximity Gaze-Tracking state for head & eye skeletal bones:
 * - Automatically acquires nearby interactive points ('node') or NPCs ('npc') with distance hysteresis.
 * - Drives fast eye-bone saccades leading a smooth 2nd-order head-bone rotation toward the target.
 * - Performs a smooth, critically damped reset rotation back to neutral (0, 0) when gaze disengages.
 */
export interface CharGazeTrackState {
  /** Type of currently tracked target ('none' when resting or smoothly resetting) */
  targetKind: CharGazeTargetKind;
  /** ID of tracked interactive node or peer NPC ('' when none) */
  targetId: string;
  /** World-space focal coordinates of the tracked target */
  targetX: number;
  targetY: number;
  /** True while actively locked onto a target inside proximity & viewing cone */
  active: boolean;
  /** Smooth gaze engagement weight [0..1] (ramps up on acquisition, dissolves cleanly on exit) */
  weight: number;
  /** Desired local target azimuth angle before eye/head split (rad, + forward / - over shoulder) */
  desiredYaw: number;
  /** Desired local target elevation angle before eye/head split (rad, - up / + down) */
  desiredPitch: number;
  /** Head bone tracked yaw angle (rad, smoothly integrated & reset-rotated back to 0) */
  headYaw: number;
  /** Head bone angular yaw velocity (rad/s) */
  headYawVel: number;
  /** Head bone tracked pitch angle (rad, - look up / + look down) */
  headPitch: number;
  /** Head bone angular pitch velocity (rad/s) */
  headPitchVel: number;
  /** Eye bone tracked yaw angle relative to head (rad, fast saccade + VOR compensation) */
  eyeYaw: number;
  /** Eye bone angular yaw velocity (rad/s) */
  eyeYawVel: number;
  /** Eye bone tracked pitch angle relative to head (rad, - up / + down) */
  eyePitch: number;
  /** Eye bone angular pitch velocity (rad/s) */
  eyePitchVel: number;
  /** Computed subtle ocular bone displacement (px) for rendering & inspection */
  eyeOffsetX: number;
  eyeOffsetY: number;
  /** Minimum dwell timer (s) preventing noisy target ping-pong between equidistant targets */
  dwellTimer: number;
  /** Brief grace hold (s) when target exits range before smooth reset rotation begins */
  releaseGrace: number;
  /** Optional scripted/manual override target kind ('none' = automatic proximity tracking) */
  manualKind: CharGazeTargetKind;
  /** Optional scripted/manual override target ID */
  manualId: string;
  /** Remaining duration (s) for manual override (<= 0 disables override) */
  manualHoldLeft: number;
}

/**
 * Cadence-coupled Center-of-Gravity (CoG) Sway-Compensation State:
 * Dynamically adjusts upper-body inclination & pelvis height from real-time walking cadence
 * (`stepFreqHz`), driving coherent gravity linkage across Head -> Torso -> Pelvis -> Knees -> Ankles
 * so walking feels weighted and grounded (zero sliding, zero floating, zero paper-cutout wobble).
 */
/**
 * Real-Time Pelvis–Foot Analytical 2-Bone Inverse Kinematics (IK) State:
 * Solves the Thigh (L1) + Shin (L2) geometric constraint between the translating pelvis
 * and the world-pinned supporting foot contact point on the Xuan-ink ground plane.
 * - Lowers pelvis height (`pelvisDropY`) along the true compass arc when the supporting foot contacts ground.
 * - Adjusts torso inclination (`torsoTiltCorrRad`) in real time to keep the CoG balanced over the planted sole.
 * - Eliminates horizontal skating/sliding feel (`pelvisCorrX`, `footPinErrorPx`) while driving natural per-step CoG fluctuation.
 */
/**
 * Local ground perspective sample at a character's foot-landing world coordinate,
 * capturing the scene floor height, prop-placement-zone perspective seating depth,
 * local slope gradient, and surface sole compression.
 */
export interface GroundPerspectiveSample {
  /** Exact perspective floor Y (screen px) at the sampled world X */
  groundY: number;
  /** Micro perspective seating offset (px, + sinks deeper into floor plane) aligned with nearby placed props */
  perspectiveSinkPx: number;
  /** Local ground perspective slope (dy / dx) across ramps, thresholds, and prop zones */
  slopeDyPerPx: number;
  /** Micro sole-compression depth (px >= 0) based on floor material (mud / wet stone / timber / hall) */
  surfaceCompressPx: number;
  /** Nearest influencing prop/zone identifier, if any */
  zoneId?: string;
}

export interface CharFootPelvisIKState {
  /** True while supporting foot is planted and IK constraint is actively solving */
  active: boolean;
  /** Supporting leg currently pinned to the ground contact point */
  stanceLeg: CharSupportLeg;
  /** Smooth activation weight [0..1] (0 at idle / spirit / reducedMotion) */
  ikBlend: number;
  /** World-space X coordinate where the supporting foot sole is pinned on the ink ground plane */
  plantedFootWorldX: number;
  /** World-space Y ground baseline height beneath the pinned supporting foot */
  plantedFootWorldY: number;
  /** Exact sampled perspective ground Y at `plantedFootWorldX` (screen px) */
  footGroundY: number;
  /** Signed vertical delta (`footGroundY - centerGroundY`) between planted foot and character center (px) */
  footGroundDeltaY: number;
  /** Local prop-placement-zone ground perspective seating preset at the planted foot (px) */
  perspectiveSinkPx: number;
  /** Local perspective floor slope angle (rad) at the planted foot landing coordinate */
  groundSlopeRad: number;
  /** Net micro-dynamic pelvis IK-Height-Compensation (px, + downward seating into ground plane) */
  ikHeightCompensationY: number;
  /** Strict "脚踏实地" sole-pin vertical seating offset into the prop-zone perspective floor (px) */
  soleGroundLockPx: number;
  /** True when supporting sole is actively locked to its world-space landing coordinate (anti-float / anti-skate) */
  footPlantLocked: boolean;
  /** Whether a world-space foot contact point has been initialized */
  hasPin: boolean;
  /** Last tracked support-leg phase used to trigger clean foot-strike re-pinning */
  lastStanceLeg: CharSupportLeg;
  /** Signed horizontal offset from hip to planted foot in facing-local space (+ ahead, - behind, px) */
  hipToFootDx: number;
  /** Archetype lower-limb segment lengths (thigh L1, shin L2, px) */
  thighLen: number;
  shinLen: number;
  /** Analytical Law-of-Cosines knee flexion angle (rad >= 0) */
  kneeAngleRad: number;
  /** Analytical 2-bone hip flexion/extension angle relative to vertical (rad) */
  hipAngleRad: number;
  /** Complementary ankle angle maintaining flat sole contact on the ground plane (rad) */
  ankleAngleRad: number;
  /** Real-time IK pelvis lowering correction (px >= 0 downward) triggered on support-leg contact */
  pelvisDropY: number;
  /** Signed per-step CoG vertical fluctuation driven by IK compass-arc progression (px) */
  cogFluctuationY: number;
  /** Anti-slip horizontal pelvis micro-correction anchoring motion to planted foot (px) */
  pelvisCorrX: number;
  /** Real-time IK-coupled torso inclination adjustment balancing CoG over planted foot (rad) */
  torsoTiltCorrRad: number;
  /** Instantaneous horizontal foot-to-world slip delta absorbed by the IK solver (px) */
  footPinErrorPx: number;
}

export interface CharCogCompensationState {
  /** Smoothed real-time walking cadence in steps per second (Hz; 0 when idle, ~1.2..3.2 when walking) */
  stepFreqHz: number;
  /** Normalized cadence ratio relative to archetype natural cadence [0..1.35] */
  cadenceNorm: number;
  /** Cadence + ZMP + IK-compensated upper-body inclination (radians; + forward lean, - braking brace) */
  upperTiltRad: number;
  /** Compass-gait baseline pelvis lowering proportional to cadence (px downward >= 0, eliminates floating) */
  stanceDropY: number;
  /** Total pelvis vertical height compensation including real-time foot-pelvis IK drop (px, + down / - up) */
  pelvisHeightY: number;
  /** Phase-lagged upper-torso vertical gravitational carry (px, + down / - up) */
  torsoHeightY: number;
  /** Vestibulo-ocular stabilized head vertical carry (px, tracks grounded pelvis while damping step bob) */
  headHeightY: number;
  /** Active support-leg knee flexion compression [0..1] absorbing heel-strike loading & IK geometry */
  kneeFlex: number;
  /** Grounded ankle joint shock-absorption compression above planted sole (px downward >= 0) */
  ankleCompressY: number;
  /** Active ankle micro-flexion angle (rad) absorbing translational gait sway while ground-adhered */
  ankleFlexRad: number;
  /** Pelvic horizontal-height lock weight [0..1] supplied by foot-ground adhesion detection */
  pelvisLockWeight: number;
  /** True while supporting ankle is detected inside the ground-adhesion lock zone */
  adhesionActive: boolean;
  /** Normalized Ground Reaction Force (GRF) load factor [0.82..1.32]: >1.0 on heel-strike/adhesion */
  groundLoad: number;
  /** Last observed stridePhase (radians) for exact cadence differentiation d(phase)/dt / PI */
  lastStridePhase: number;
  /** Real-time 2-bone Pelvis–Foot analytical IK state eliminating horizontal walking slip */
  ik: CharFootPelvisIKState;
}

export interface NpcAnimState {
  vx: number;
  vy: number;
  /** Instantaneous 2D physical acceleration (px/s²) */
  ax: number;
  ay: number;
  speed: number;
  /** Normalized physical momentum scalar [0..1] (speed / maxSpeed) */
  momentum: number;
  /** Signed smoothed acceleration bias along facing [-1..1]: + launch push-off, - braking brace */
  accelBias: number;
  /** True while physical deceleration glide is carrying the character smoothly to rest */
  isCoasting: boolean;
  facing: 1 | -1;
  facingVisual: number;
  /** Grounded 3-phase head-leads-body turn pivot state (replaces cardboard scaleX flipping) */
  turn: CharTurnState;
  /** Second-order critically damped anatomical spring rig (CoG hipDrop, spine, neck, pendulums) */
  kinematics: CharKinematicsState;
  /** Punctuation-paced clause phrasing state for grounded, non-jittery dialogue acting */
  speech: CharSpeechPhrasingState;
  /** Heartbeat-coupled cardiorespiratory breathing & subtle torso undulation state */
  physiology: CharPhysiologyState;
  /** 3-layer biomechanical walking coordinates (Legs, Pelvis, Torso CoG + lateral weight shift curve) */
  gait: CharGaitRigState;
  /** Cadence-coupled CoG sway-compensation state (dynamic upper-body tilt, pelvis height & Head->Ankle gravity chain) */
  cogComp: CharCogCompensationState;
  /** Head–shoulder skeletal constraint state (coupled shoulder rotation + physiological cervical clamp) */
  headShoulder: CharHeadShoulderConstraintState;
  /** Proximity gaze-tracking state for head & eye skeletal bones (smooth lock-on & reset rotation) */
  gaze: CharGazeTrackState;
  /** Explicit locomotion state machine driving ease-in start, cruise, and step-completing stop */
  locomotionState: CharLocomotionState;
  /** Normalized transition timer [0..1] within starting / stopping phases */
  locomotionT: number;
  /** Forward neutral Passing-pose phase target (radians) used while settling to a stop */
  settleTargetPhase: number;
  /** Overall blend between living idle (0) and articulated gait (1) */
  walkBlend: number;
  /** Damped deceleration landing follow-through [0..1] easing forward inertia & knee cushion into idle */
  stopSettle: number;
  /** Stride amplitude scaling with real speed (0..1) so starts/stops ease smoothly without freezing mid-step */
  strideAmp: number;
  stridePhase: number;
  prevStepHalf: number;
  idleSeed: number;
  /** Non-linearly warped idle clock (s) advancing in Living Realm for non-periodic Perlin breathing & posture */
  idlePerlinClock: number;
  /** Smoothed engine-side non-linear Perlin upper-torso micro-drift (px, 0 at soles) */
  idlePerlinTorsoX: number;
  /** Smoothed engine-side non-linear Perlin cervical/chin micro-poise (px) */
  idlePerlinHeadY: number;
  /** Smoothed engine-side Perlin respiratory depth modulation [-1..1] */
  idlePerlinBreathMod: number;
  talkEnergy: number;
  /** Layered character micro-action & dramatic pose override state machine */
  micro: CharMicroActionState;
  /** Contextual subtle expression & pose-frame sequence state (curious near props, wary in shadows) */
  expression: CharExpressionState;
  /** Ensemble social gaze & speaker-listener coordination state */
  social: CharSocialGazeState;
  /** Cohesive startle momentum arc: damped braking recoil intensity [0..1] */
  startleRecoil: number;
  /** Character-local horizontal sign toward startle sound source (+1 front, -1 rear) */
  startleDir: 1 | -1;
  /** Residual sleeve/hem & hanging-prop inertia wave decaying smoothly after startle arrest */
  startleHemResidual: number;
  /** Continuous breath-coupled cloth/tunic hem floating amplitude [0..1.35] (e.g. Xiaoying's martial tunic & sash) */
  hemBreathFloat: number;
  /** Directional upper-body & hand reach state toward interactive scene props */
  reach: CharInteractReachState;
  /** Dedicated 'crouch-pickup' ('俯身捡拾') animation state node */
  pickup: CharCrouchPickupState;
  /** Smooth C2 blend weight [0..1] into Adi's palanquin-pole steadying stance ('扶轿子') */
  holdPalanquinBlend: number;
  /** Reactive damped knee-and-forearm brace [0..1] when the held palanquin shakes, rings, or settles */
  holdPalanquinBrace: number;
  /** World horizontal sign (+1 right, -1 left) from Adi toward the held palanquin center */
  holdPalanquinDir: 1 | -1;
  lastX: number;
  lastY: number;
  initialized: boolean;
}

export interface FootstepRipple {
  x: number;
  y: number;
  t: number;
  strength: number;
  facing: 1 | -1;
  /** Ground surface material driving tactile visual & acoustic footstep rendering */
  material?: GroundSurfaceMaterial;
  /** Alternating support foot tag */
  foot?: 'L' | 'R';
  /** Ground Reaction Force load at footstrike [0.85..1.28] */
  groundLoad?: number;
}

export interface SpiritTrailSample {
  x: number;
  y: number;
  tilt: number;
  facing: number;
  age: number;
  maxAge?: number;
  strength?: number;
  scale?: number;
}

export interface WalkSheetConfig {
  file: string;
  frames: number;
  /** Frame indices representing neutral feet-together Passing poses (for smooth idle<->walk transitions) */
  passingFrames: readonly number[];
  /** Normalized opaque figure height inside each cell (TARGET_FIG_H / CELL_H = 0.86) */
  figHFrac: number;
  /** Normalized ground foot baseline inside each cell (TARGET_BOT_Y / CELL_H = 0.94) */
  footYFrac: number;
  /** Optional phase offset (radians) aligning stridePhase=0 with frame 0 */
  phaseOffset?: number;
}

export const CHAR_WALK_SHEETS: Record<string, WalkSheetConfig> = {
  adi: { file: 'walk_adi.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  miaozhu: { file: 'walk_miaozhu.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  xiaoying: { file: 'walk_xiaoying.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  lianshen: { file: 'walk_lianshen.webp', frames: 6, passingFrames: [1, 4], figHFrac: 0.86, footYFrac: 0.94 },
  keeper: { file: 'walk_keeper.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  ayong: { file: 'walk_ayong.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  xishu: { file: 'walk_xishu.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  liushu: { file: 'walk_liushu.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  shuisheng: { file: 'walk_shuisheng.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  laobo: { file: 'walk_laobo.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
  dengjiang: { file: 'walk_dengjiang.webp', frames: 4, passingFrames: [1, 3], figHFrac: 0.86, footYFrac: 0.94 },
};

export function getCharWalkSheet(cid: string): WalkSheetConfig | null {
  return CHAR_WALK_SHEETS[cid] ?? null;
}

export function computeWalkFrameIndex(stridePhase: number, config: WalkSheetConfig): number {
  const u = posMod((stridePhase + (config.phaseOffset ?? 0)) / TAU, 1.0);
  return Math.floor(u * config.frames) % config.frames;
}

/**
 * Shared wide-window quintic crossfade curve between standing illustration (0) and
 * hand-painted walk cycle (1), preventing abrupt 3-frame snaps during walk start/stop.
 */
export function computeWalkSheetMix(walkBlend: number, hasWalkSheet: boolean): number {
  if (!hasWalkSheet) return 0;
  const raw = clamp((walkBlend - 0.05) / 0.68, 0, 1);
  return quinticEase(raw);
}

/**
 * Contact-weighted slow-walk micro frame-blend helper:
 * Keeps brisk strides razor-sharp (1 crisp frame, blendAlpha=0) while softening cell
 * boundaries on 4-frame walk cycles during slow paces and stopping deceleration.
 */
export function computeWalkFrameBlend(
  stridePhase: number,
  config: WalkSheetConfig,
  stepFreqHz: number,
): { primaryIdx: number; nextIdx: number; blendAlpha: number } {
  const u = posMod((stridePhase + (config.phaseOffset ?? 0)) / TAU, 1.0);
  const f = u * config.frames;
  const primaryIdx = Math.floor(f) % config.frames;
  const nextIdx = (primaryIdx + 1) % config.frames;
  const frac = f - Math.floor(f);
  // Widen smooth inter-cell dissolve when decelerating or walking slowly so settling into a Passing frame never clicks
  const isDecelSlow = stepFreqHz < 1.25;
  const slowFactor =
    config.frames <= 4
      ? clamp((2.35 - stepFreqHz) / 1.2, 0, 1)
      : clamp((1.85 - stepFreqHz) / 0.95, 0, 0.6);
  const edgeStart = isDecelSlow ? 0.62 : 0.78;
  const edgeT = clamp((frac - edgeStart) / (1 - edgeStart), 0, 1);
  const smoothEdge = edgeT * edgeT * (3 - 2 * edgeT);
  const maxBlend = isDecelSlow ? 0.52 : 0.36;
  const blendAlpha = slowFactor > 0.05 && smoothEdge > 0.02 ? smoothEdge * maxBlend * slowFactor : 0;
  return { primaryIdx, nextIdx, blendAlpha };
}

/**
 * Returns the nearest neutral feet-together Passing phase for starting a walk cleanly from Idle
 * so the very first frame never pops abruptly into a wide split stride.
 */
export function getStartNeutralWalkPhase(stridePhase: number, cid: string): number {
  const cfg = CHAR_WALK_SHEETS[cid];
  const baseCycles = Math.floor(stridePhase / TAU);
  if (!cfg || cfg.passingFrames.length === 0) {
    // Fallback neutral passing phase (cos(phase) = 0 -> PI/2 or 3PI/2)
    return baseCycles * TAU + Math.PI * 0.5;
  }
  const offset = cfg.phaseOffset ?? 0;
  const curU = posMod((stridePhase + offset) / TAU, 1.0);
  let bestTarget = stridePhase;
  let bestDist = Infinity;
  for (const pf of cfg.passingFrames) {
    const centerU = (pf + 0.5) / cfg.frames;
    const d0 = Math.abs(centerU - curU);
    const d = Math.min(d0, 1 - d0);
    if (d < bestDist) {
      bestDist = d;
      bestTarget = baseCycles * TAU + centerU * TAU - offset;
    }
  }
  return bestTarget;
}

/**
 * Computes the nearest forward neutral Passing phase ahead of `stridePhase` so stopping
 * naturally finishes bringing the trailing foot forward before cross-fading to Idle.
 */
export function getStopSettleWalkPhase(stridePhase: number, cid: string): number {
  const cfg = CHAR_WALK_SHEETS[cid];
  if (!cfg || cfg.passingFrames.length === 0) {
    // Advance forward to next half-turn neutral passing phase (PI/2 + k*PI)
    const shifted = (stridePhase - Math.PI * 0.5) / Math.PI;
    const nextK = Math.ceil(shifted - 0.14);
    return Math.max(stridePhase, Math.PI * 0.5 + nextK * Math.PI);
  }
  const offset = cfg.phaseOffset ?? 0;
  const curCyclePos = stridePhase + offset;
  const curCycleIdx = Math.floor(curCyclePos / TAU);
  const curU = posMod(curCyclePos / TAU, 1.0);
  const curFrame = Math.floor(curU * cfg.frames) % cfg.frames;

  // If already inside a Passing frame (even slightly past its midpoint), settle smoothly right here
  // instead of forcing an unnecessary extra stride step in place after the character has already stopped.
  if (cfg.passingFrames.includes(curFrame)) {
    const centerU = (curFrame + 0.5) / cfg.frames;
    if (curU <= centerU + 0.14) {
      return Math.max(stridePhase, curCycleIdx * TAU + centerU * TAU - offset);
    }
  }

  // Otherwise pick the nearest strictly-forward Passing frame center (at most ~half a cycle ahead)
  let bestDelta = Infinity;
  for (const pf of cfg.passingFrames) {
    const centerU = (pf + 0.5) / cfg.frames;
    let deltaU = centerU - curU;
    if (deltaU <= 0.01) deltaU += 1.0;
    if (deltaU < bestDelta) {
      bestDelta = deltaU;
    }
  }
  return stridePhase + bestDelta * TAU;
}

export interface CharRenderAnimParams {
  cid: string;
  fxTime: number;
  /** Living-realm time clock that freezes smoothly in Spirit Realm for Ghost Trick stillness contrast */
  livingClock?: number;
  /** World X coordinate for spatial traveling night-wind sampling */
  worldX?: number;
  /** Engine-owned Global Breeze Field state for cohesive non-periodic ribbon & lantern motion */
  breeze?: BreezeFieldState;
  rainPhase: number;
  reducedMotion: boolean;
  spirit: boolean;
  anim: NpcAnimState;
  react?: { t: number; kind: 'alert' | 'causal' | 'move' | 'shout'; focusX: number; dirX: number };
  isWorking?: boolean;
  /** True when Ch2 Xiaoying holds her grounded Yingge twin-stick lead-dance rhythm */
  isDancing?: boolean;
  /** Subtle head-only horizontal gaze micro-offset (px, driven by renderer idle gaze state) */
  idleGazeX?: number;
  /** Subtle head-only vertical gaze micro-offset (px, driven by renderer idle gaze state) */
  idleGazeY?: number;
  /** Renderer-side non-linear Perlin upper-torso postural micro-offset (px, soles locked at 0) */
  idleTorsoDx?: number;
  /** Renderer-side non-linear Perlin ribcage breathing lift modulation (px) */
  idleBreathModY?: number;
  /** Live character-local horizontal tracking offset from coupled palanquin pole sway (px) */
  holdPoleCoupledDx?: number;
  /** Live vertical heave tracking offset from coupled palanquin pole rise-and-fall (px; soles stay pinned at u=0) */
  holdPoleCoupledDy?: number;
  /** Seamless vertex-welded knee-bent forward rescue/heaving posture (soles locked at u=0, zero waist-cut seam) */
  rescuePosture?: {
    weight: number;
    kneeDipPx: number;
    forwardLeanPx: number;
    headNodPx: number;
    armAngleOverride?: number;
    lanternBoostRad?: number;
  };
  /** Scene-graded multi-frame horizontal walk sprite strip when available */
  walkSheet?: {
    img: HTMLImageElement | HTMLCanvasElement;
    config: WalkSheetConfig;
  };
}

const DEFAULT_PROFILE: CharRigProfile = {
  legStyle: 'dual-stride',
  hipFrac: 0.55,
  kneeFrac: 0.76,
  legMinRel: 0.12,
  legMaxRel: 0.76,
  singleLegMinRel: 0.14,
  singleLegMaxRel: 0.62,
  speedMult: 1.0,
  strideLen: 92,
  strideSpanRatio: 0.34,
  stepLiftRatio: 0.15,
  leanRad: 0.036,
  rockRad: 0.018,
  breathPeriod: 4.1,
  breathAmp: 0.78,
};

export const CHAR_RIG_PROFILES: Record<string, CharRigProfile> = {
  adi: {
    legStyle: 'dual-stride',
    idleStyle: 'youth-eager',
    hipFrac: 0.56,
    kneeFrac: 0.76,
    legMinRel: 0.0,
    legMaxRel: 0.74,
    singleLegMinRel: 0.0,
    singleLegMaxRel: 0.68,
    speedMult: 1.04,
    strideLen: 112,
    strideSpanRatio: 0.34,
    stepLiftRatio: 0.16,
    leanRad: 0.042,
    rockRad: 0.022,
    breathPeriod: 3.6,
    breathAmp: 0.88,
    mass: 0.92,
    accelForce: 390,
    groundFriction: 295,
  },
  miaozhu: {
    legStyle: 'dual-stride',
    idleStyle: 'elder-lantern',
    hipFrac: 0.59,
    kneeFrac: 0.78,
    legMinRel: 0.02,
    legMaxRel: 0.64,
    singleLegMinRel: 0.02,
    singleLegMaxRel: 0.64,
    speedMult: 0.82,
    strideLen: 104,
    strideSpanRatio: 0.26,
    stepLiftRatio: 0.11,
    leanRad: 0.030,
    rockRad: 0.015,
    breathPeriod: 4.8,
    breathAmp: 0.72,
    hasLantern: true,
    lanternBox: [0.68, 0.42, 1.0, 0.74, 0.85, 0.42],
    lanternRel: [0.26, 0.0],
    isElder: true,
    mass: 1.18,
    accelForce: 265,
    groundFriction: 225,
  },
  xiaoying: {
    legStyle: 'dual-stride',
    idleStyle: 'martial-alert',
    hipFrac: 0.60,
    kneeFrac: 0.79,
    legMinRel: 0.18,
    legMaxRel: 0.78,
    singleLegMinRel: 0.18,
    singleLegMaxRel: 0.74,
    speedMult: 1.08,
    strideLen: 118,
    strideSpanRatio: 0.36,
    stepLiftRatio: 0.17,
    leanRad: 0.044,
    rockRad: 0.024,
    breathPeriod: 3.9,
    breathAmp: 0.78,
    mass: 0.86,
    accelForce: 430,
    groundFriction: 310,
  },
  ayong: {
    legStyle: 'dual-stride',
    idleStyle: 'procession-leader',
    hipFrac: 0.58,
    kneeFrac: 0.77,
    legMinRel: 0.10,
    legMaxRel: 0.75,
    singleLegMinRel: 0.10,
    singleLegMaxRel: 0.53,
    speedMult: 1.0,
    strideLen: 122,
    strideSpanRatio: 0.34,
    stepLiftRatio: 0.15,
    leanRad: 0.036,
    rockRad: 0.019,
    breathPeriod: 4.2,
    breathAmp: 0.92,
    leadArmBox: [0.530, 0.060, 1.0, 0.306, 0.562, 0.252],
    rootCenterX: 0.438,
    mass: 1.22,
    accelForce: 395,
    groundFriction: 285,
  },
  lianshen: {
    legStyle: 'dual-stride',
    idleStyle: 'anxious-wait',
    hipFrac: 0.53,
    kneeFrac: 0.75,
    legMinRel: 0.10,
    legMaxRel: 0.88,
    singleLegMinRel: 0.14,
    singleLegMaxRel: 0.84,
    speedMult: 0.96,
    strideLen: 120,
    strideSpanRatio: 0.32,
    stepLiftRatio: 0.15,
    leanRad: 0.036,
    rockRad: 0.019,
    breathPeriod: 3.9,
    breathAmp: 0.82,
    mass: 1.04,
    accelForce: 350,
    groundFriction: 270,
  },
  xishu: {
    legStyle: 'dual-stride',
    idleStyle: 'calm',
    hipFrac: 0.60,
    kneeFrac: 0.79,
    legMinRel: 0.04,
    legMaxRel: 0.74,
    singleLegMinRel: 0.04,
    singleLegMaxRel: 0.60,
    speedMult: 0.92,
    strideLen: 90,
    strideSpanRatio: 0.29,
    stepLiftRatio: 0.13,
    leanRad: 0.032,
    rockRad: 0.016,
    breathPeriod: 4.5,
    breathAmp: 0.72,
  },
  keeper: {
    legStyle: 'long-robe',
    idleStyle: 'keeper-keys',
    hipFrac: 0.58,
    kneeFrac: 0.85,
    legMinRel: 0.08,
    legMaxRel: 0.72,
    singleLegMinRel: 0.08,
    singleLegMaxRel: 0.58,
    speedMult: 0.84,
    strideLen: 102,
    strideSpanRatio: 0.25,
    stepLiftRatio: 0.11,
    leanRad: 0.028,
    rockRad: 0.014,
    breathPeriod: 4.9,
    breathAmp: 0.68,
    isElder: true,
    mass: 1.24,
    accelForce: 255,
    groundFriction: 220,
  },
  liushu: {
    legStyle: 'long-robe',
    idleStyle: 'scholar-robe',
    hipFrac: 0.56,
    kneeFrac: 0.84,
    legMinRel: 0.10,
    legMaxRel: 0.76,
    singleLegMinRel: 0.14,
    singleLegMaxRel: 0.64,
    speedMult: 0.86,
    strideLen: 86,
    strideSpanRatio: 0.24,
    stepLiftRatio: 0.10,
    leanRad: 0.026,
    rockRad: 0.013,
    breathPeriod: 5.0,
    breathAmp: 0.68,
    isElder: true,
  },
  shuisheng: {
    legStyle: 'dual-stride',
    idleStyle: 'martial-alert',
    hipFrac: 0.55,
    kneeFrac: 0.76,
    legMinRel: 0.10,
    legMaxRel: 0.78,
    singleLegMinRel: 0.12,
    singleLegMaxRel: 0.60,
    speedMult: 0.96,
    strideLen: 94,
    strideSpanRatio: 0.32,
    stepLiftRatio: 0.14,
    leanRad: 0.036,
    rockRad: 0.018,
    breathPeriod: 3.9,
    breathAmp: 0.85,
  },
  member_a: {
    legStyle: 'dual-stride',
    idleStyle: 'sturdy',
    hipFrac: 0.54,
    kneeFrac: 0.76,
    legMinRel: 0.10,
    legMaxRel: 0.80,
    singleLegMinRel: 0.12,
    singleLegMaxRel: 0.56,
    speedMult: 1.0,
    strideLen: 98,
    strideSpanRatio: 0.34,
    stepLiftRatio: 0.15,
    leanRad: 0.036,
    rockRad: 0.018,
    breathPeriod: 4.3,
    breathAmp: 0.85,
  },
  member_b: {
    legStyle: 'dual-stride',
    idleStyle: 'martial-alert',
    hipFrac: 0.56,
    kneeFrac: 0.77,
    legMinRel: 0.12,
    legMaxRel: 0.68,
    singleLegMinRel: 0.14,
    singleLegMaxRel: 0.58,
    speedMult: 1.04,
    strideLen: 96,
    strideSpanRatio: 0.35,
    stepLiftRatio: 0.16,
    leanRad: 0.038,
    rockRad: 0.020,
    breathPeriod: 3.8,
    breathAmp: 0.80,
  },
  dengjiang: {
    legStyle: 'dual-stride',
    idleStyle: 'elder-lantern',
    hipFrac: 0.59,
    kneeFrac: 0.78,
    legMinRel: 0.0,
    legMaxRel: 0.54,
    singleLegMinRel: 0.0,
    singleLegMaxRel: 0.49,
    speedMult: 0.84,
    strideLen: 84,
    strideSpanRatio: 0.27,
    stepLiftRatio: 0.11,
    leanRad: 0.030,
    rockRad: 0.015,
    breathPeriod: 4.7,
    breathAmp: 0.72,
    hasLantern: true,
    lanternBox: [0.55, 0.33, 1.0, 0.64, 0.77, 0.34],
    lanternRel: [0.22, -0.02],
    isElder: true,
  },
  ferryman: {
    legStyle: 'dual-stride',
    idleStyle: 'boatman',
    hipFrac: 0.62,
    kneeFrac: 0.80,
    legMinRel: 0.16,
    legMaxRel: 0.84,
    singleLegMinRel: 0.18,
    singleLegMaxRel: 0.68,
    speedMult: 0.9,
    strideLen: 88,
    strideSpanRatio: 0.28,
    stepLiftRatio: 0.12,
    leanRad: 0.030,
    rockRad: 0.016,
    breathPeriod: 4.6,
    breathAmp: 0.72,
  },
  laobo: {
    legStyle: 'dual-stride',
    idleStyle: 'laobo-ladle',
    hipFrac: 0.66,
    kneeFrac: 0.82,
    legMinRel: 0.08,
    legMaxRel: 0.68,
    singleLegMinRel: 0.08,
    singleLegMaxRel: 0.58,
    speedMult: 0.82,
    strideLen: 82,
    strideSpanRatio: 0.26,
    stepLiftRatio: 0.11,
    leanRad: 0.032,
    rockRad: 0.015,
    breathPeriod: 4.9,
    breathAmp: 0.70,
    lanternBox: [0.58, 0.62, 0.94, 0.84, 0.59, 0.63],
    pendulumGain: 0.45,
    isElder: true,
  },
  acheng: {
    legStyle: 'spirit',
    hipFrac: 0.55,
    kneeFrac: 0.78,
    legMinRel: 0.15,
    legMaxRel: 0.85,
    speedMult: 1.0,
    strideLen: 64,
    strideSpanRatio: 0,
    stepLiftRatio: 0,
    leanRad: 0.045,
    rockRad: 0,
    breathPeriod: 4.1,
    breathAmp: 0.85,
    hasHairTrail: true,
  },
  zhizao: {
    legStyle: 'spirit',
    hipFrac: 0.56,
    kneeFrac: 0.78,
    legMinRel: 0.12,
    legMaxRel: 0.82,
    speedMult: 0.85,
    strideLen: 60,
    strideSpanRatio: 0,
    stepLiftRatio: 0,
    leanRad: 0.04,
    rockRad: 0,
    breathPeriod: 4.4,
    breathAmp: 1.5,
  },
  backview: {
    legStyle: 'static',
    hipFrac: 0.56,
    kneeFrac: 0.78,
    legMinRel: 0.1,
    legMaxRel: 0.9,
    speedMult: 1.0,
    strideLen: 64,
    strideSpanRatio: 0,
    stepLiftRatio: 0,
    leanRad: 0,
    rockRad: 0,
    breathPeriod: 4.2,
    breathAmp: 1.2,
  },
};

export function getCharRigProfile(cid: string): CharRigProfile {
  return CHAR_RIG_PROFILES[cid] ?? DEFAULT_PROFILE;
}

export function resolveSpeakerCid(speaker: string): string {
  if (!speaker) return '';
  if (speaker.includes('阿弟')) return 'adi';
  if (speaker.includes('小英')) return 'xiaoying';
  if (speaker.includes('庙祝')) return 'miaozhu';
  if (speaker.includes('阿勇')) return 'ayong';
  if (speaker.includes('莲婶')) return 'lianshen';
  if (speaker.includes('细叔')) return 'xishu';
  if (speaker.includes('六叔')) return 'liushu';
  if (speaker.includes('管事') || speaker.includes('管册') || speaker.includes('守祠')) return 'keeper';
  if (speaker.includes('水生')) return 'shuisheng';
  if (speaker.includes('灯匠')) return 'dengjiang';
  if (speaker.includes('摆渡') || speaker.includes('渡夫')) return 'ferryman';
  if (speaker.includes('老伯')) return 'laobo';
  if (speaker.includes('队员')) return 'member_a';
  if (speaker.includes('纸灶') || speaker.includes('陈阿灶') || speaker.includes('轿中')) return 'zhizao';
  if (speaker.includes('阿澄')) return 'acheng';
  return '';
}

export function getInitialCharFacing(cid: string, worldX: number, chapter: number): 1 | -1 {
  const stage = chapter <= 4 ? chapter : chapter === 7 ? 4 : chapter === 5 || chapter === 6 ? 5 : 6;
  if (stage === 1) {
    if (cid === 'adi') return -1;
    if (cid === 'xiaoying') return 1;
    return 1;
  }
  if (stage === 2) {
    if (cid === 'ayong' || cid === 'adi') return -1;
    return 1;
  }
  if (stage === 3) {
    if (cid === 'adi' || cid === 'ayong' || cid === 'shuisheng' || cid === 'xiaoying') return -1;
    return 1;
  }
  if (stage === 4) {
    if (cid === 'xishu' || cid === 'ferryman' || cid === 'shuisheng') return -1;
    return 1;
  }
  if (stage === 5) {
    if (cid === 'xishu' || cid === 'liushu' || cid === 'laobo' || cid === 'ayong' || cid === 'keeper') return -1;
    return 1;
  }
  if (stage === 6) {
    return worldX > 2200 ? -1 : 1;
  }
  return 1;
}

export function nextMicroRand(micro: CharMicroActionState): number {
  let x = micro.rngState | 0;
  if (x === 0) x = 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  micro.rngState = x >>> 0;
  return (micro.rngState & 0x0fffffff) / 0x10000000;
}

export function createCharMicroActionState(cid: string, chapter: number): CharMicroActionState {
  const seedInt = ((stringHash(`${cid}_micro_${chapter}`) ^ 0x85ebca6b) >>> 0) || 2463534242;
  const staggeredCooldown = 3.8 + ((seedInt % 1000) / 1000) * 6.2;
  return {
    idleKind: 'none',
    idleT: 0,
    idleBlend: 0,
    idleDuration: 2.5,
    idleDir: (seedInt & 1) === 0 ? 1 : -1,
    idleSubStep: 0,
    idleOriginFacing: 1,
    nextIdleCooldown: staggeredCooldown,
    lastIdleKind: 'none',
    rngState: seedInt,
    overrideKind: 'none',
    overrideT: 0,
    overrideDuration: 1.0,
    overrideIntensity: 1.0,
    overrideDir: 1,
    overrideWeight: 0,
    poseStage: 'idle',
  };
}

export function createCharExpressionState(cid: string, chapter: number): CharExpressionState {
  const seedInt = ((stringHash(`${cid}_expr_${chapter}`) ^ 0x517cc1b7) >>> 0) || 1337;
  return {
    kind: 'neutral',
    prevKind: 'neutral',
    blend: 0,
    frameIndex: 0,
    frameT: 0,
    frameLabel: 'neutral',
    cycleCount: 0,
    focusNodeId: '',
    focusDir: 1,
    scanDir: (seedInt & 1) === 0 ? 1 : -1,
    shadowFactor: 0,
    curiosityLevel: 0,
    holdTimer: 0,
    manualHoldLeft: 0,
  };
}

/**
 * Advances the active expression's multi-frame theatrical pose sequence and updates blend weights.
 * Steps cleanly from keyframe to keyframe with slight dwell & directional scan flip on each loop.
 */
export function advanceCharExpressionFrame(expr: CharExpressionState, dt: number): void {
  if (expr.kind === 'neutral') {
    expr.blend = lerp(expr.blend, 0, 1 - Math.exp(-8.5 * dt));
    if (expr.blend < 0.01) expr.blend = 0;
    expr.frameIndex = 0;
    expr.frameT = 0;
    expr.frameLabel = 'neutral';
    return;
  }

  const seq = CHAR_EXPRESSION_SEQUENCES[expr.kind];
  const blendRate = expr.kind === 'uneasy' ? 11.5 : expr.kind === 'wary' ? 9.5 : 8.5;
  expr.blend = lerp(expr.blend, 1.0, 1 - Math.exp(-blendRate * dt));

  const idx = clamp(expr.frameIndex, 0, seq.length - 1);
  const frame = seq[idx];
  expr.frameLabel = frame.label;

  // Settle calmly onto the steady guard/brace hold frame after completing 1 shadow-entry reaction cycle
  // instead of looping hunch-and-scan keyframes every 4.5s like a wind-up toy!
  if ((expr.kind === 'wary' || expr.kind === 'uneasy') && expr.cycleCount >= 1 && idx === seq.length - 1) {
    expr.frameT = Math.min(1.0, expr.frameT + dt / Math.max(0.18, frame.duration));
    return;
  }

  expr.frameT += dt / Math.max(0.18, frame.duration);

  if (expr.frameT >= 1.0) {
    expr.frameT -= 1.0;
    if ((expr.kind === 'wary' || expr.kind === 'uneasy') && idx === seq.length - 1) {
      expr.cycleCount++;
      expr.frameIndex = seq.length - 1;
      expr.frameT = 1.0;
      expr.frameLabel = seq[seq.length - 1].label;
      return;
    }
    const nextIdx = (idx + 1) % seq.length;
    expr.frameIndex = nextIdx;
    expr.frameLabel = seq[nextIdx].label;
    if (nextIdx === 0) {
      expr.cycleCount++;
      expr.scanDir = expr.scanDir === 1 ? -1 : 1;
    }
  }
}

/**
 * Evaluates the current theatrical pose-frame delta for the character's subtle expression state.
 * Uses crisp ease-in-out keyframe interpolation (snappy arrival + poised theatrical hold) between
 * consecutive authored frames in CHAR_EXPRESSION_SEQUENCES.
 */
export function evaluateCharExpressionPose(
  expr: CharExpressionState | undefined,
  walkBlend: number,
  overrideWeight: number,
  spirit: boolean,
): CharExpressionPoseDelta {
  const zero: CharExpressionPoseDelta = {
    headDx: 0,
    headDy: 0,
    headScaleX: 1,
    shoulderDx: 0,
    shoulderShrink: 0,
    shoulderRiseY: 0,
    chestExpand: 0,
    bodyPitch: 0,
    squash: 0,
    propPull: 0,
    breathTighten: 0,
    accentAlpha: 0,
    accentKind: 'none',
    accentDir: 1,
  };

  if (!expr || expr.kind === 'neutral' || expr.blend <= 0.01) {
    return zero;
  }

  const seq = CHAR_EXPRESSION_SEQUENCES[expr.kind];
  const idx = clamp(expr.frameIndex, 0, seq.length - 1);
  const cur = seq[idx];
  const prev = seq[(idx - 1 + seq.length) % seq.length];

  // Crisp theatrical keyframe transition: first 34% transitions smoothly from prior pose frame into current keyframe,
  // remaining 66% holds the readable dramatic silhouette with subtle organic micro-settle!
  const ft = clamp(expr.frameT, 0, 1);
  const transU = clamp(ft / 0.34, 0, 1);
  const ease = transU * transU * (3 - 2 * transU);
  const usePrev = expr.cycleCount > 0 || idx > 0;

  const sampleScalar = (prevVal: number, curVal: number, neutralVal = 0): number =>
    lerp(usePrev ? prevVal : neutralVal, curVal, ease);

  const dirSign = expr.kind === 'curious' ? expr.focusDir : expr.scanDir;
  const curDirMul = cur.directional ? dirSign : 1;
  const prevDirMul = prev.directional ? dirSign : 1;

  // High-priority dramatic overrides (startle/shout) suppress subtle expressions cleanly;
  // Walking attenuates 'curious' head-turns, while preserving guarded 'wary'/'uneasy' shoulder contraction!
  const overrideKeep = 1 - clamp(overrideWeight, 0, 1) * 0.92;
  const walkKeep =
    expr.kind === 'curious'
      ? clamp(1 - walkBlend * 0.78, 0.18, 1)
      : clamp(1 - walkBlend * 0.38, 0.58, 1);
  const shadowAmp =
    expr.kind === 'wary' || expr.kind === 'uneasy'
      ? clamp(0.68 + expr.shadowFactor * 0.42, 0.68, 1.12)
      : clamp(0.75 + expr.curiosityLevel * 0.32, 0.75, 1.08);
  const w = clamp(expr.blend * overrideKeep * walkKeep * shadowAmp, 0, 1.15);

  const headDx = sampleScalar(prev.headDx * prevDirMul, cur.headDx * curDirMul, 0) * w;
  const headDy = sampleScalar(prev.headDy, cur.headDy, 0) * w;
  const headScaleX = 1 + (sampleScalar(prev.headScaleX, cur.headScaleX, 1) - 1) * w;
  const shoulderDx = sampleScalar(prev.shoulderDx * prevDirMul, cur.shoulderDx * curDirMul, 0) * w;
  const shoulderShrink = sampleScalar(prev.shoulderShrink, cur.shoulderShrink, 0) * w;
  const shoulderRiseY = sampleScalar(prev.shoulderRiseY, cur.shoulderRiseY, 0) * w;
  const chestExpand = sampleScalar(prev.chestExpand, cur.chestExpand, 0) * w;
  const bodyPitch = sampleScalar(prev.bodyPitch * prevDirMul, cur.bodyPitch * curDirMul, 0) * w * (1 - walkBlend * 0.6);
  const squash = sampleScalar(prev.squash, cur.squash, 0) * w * (1 - walkBlend * 0.7);
  const propPull = sampleScalar(prev.propPull * (prev.directional ? dirSign : 1), cur.propPull * curDirMul, 0) * w;

  const isWaryFamily = expr.kind === 'wary' || expr.kind === 'uneasy';
  const breathTighten = isWaryFamily ? clamp(expr.blend * (expr.kind === 'uneasy' ? 0.68 : 0.48), 0, 0.72) : 0;
  const accentAlpha = spirit ? 0 : clamp(sampleScalar(prev.accentAlpha, cur.accentAlpha, 0) * w, 0, 1);

  return {
    headDx,
    headDy,
    headScaleX,
    shoulderDx,
    shoulderShrink,
    shoulderRiseY,
    chestExpand,
    bodyPitch,
    squash,
    propPull,
    breathTighten,
    accentAlpha,
    accentKind: isWaryFamily ? 'wary' : 'curious',
    accentDir: dirSign,
  };
}

export function createCharSocialGazeState(cid: string, chapter: number): CharSocialGazeState {
  const seedInt = ((stringHash(`${cid}_social_${chapter}`) ^ 0x27d4eb2d) >>> 0) || 4099;
  return {
    targetCid: '',
    mode: 'none',
    dir: 1,
    weight: 0,
    nodPhase: ((seedInt % 1000) / 1000) * TAU,
    nodAmp: 0,
    alertLift: 0,
    staggerDelay: 0,
    listenerEmpathy: 0,
    listenerBrace: 0,
    peerCooldown: 3.4 + ((seedInt % 1000) / 1000) * 5.2,
    peerHoldLeft: 0,
  };
}

/**
 * Evaluates restrained, anatomically grounded head/shoulder gaze offsets for ensemble social interactions:
 * - 'listen': attentive gaze toward nearby active speaker + gentle dignified listening nods & punctuation empathy.
 * - 'peer-glance': brief quiet eye-contact exchange between nearby characters during exploration.
 * - 'wave-peer': crisp transitional glance toward a startled teammate right before snapping to the Trick prop.
 */
export function evaluateCharSocialPose(
  social: CharSocialGazeState | undefined,
  walkBlend: number,
  overrideWeight: number,
  talkEnergy: number,
): CharSocialPoseDelta {
  if (!social || social.mode === 'none' || social.weight <= 0.01) {
    return { headDx: 0, headDy: 0, headScaleX: 1, shoulderDx: 0, shoulderRiseY: 0 };
  }

  // Yield smoothly to dramatic overrides (startle/shout), active speaking, or brisk walking
  const suppress =
    (1 - clamp(overrideWeight, 0, 1) * 0.94) *
    (1 - clamp(talkEnergy, 0, 1) * 0.88) *
    clamp(1 - walkBlend * 0.72, 0.22, 1);
  const w = clamp(social.weight * suppress, 0, 1);
  if (w <= 0.01) {
    return { headDx: 0, headDy: 0, headScaleX: 1, shoulderDx: 0, shoulderRiseY: 0 };
  }

  const d = social.dir;
  if (social.mode === 'listen') {
    const nod = Math.max(0, Math.sin(social.nodPhase)) * social.nodAmp;
    const empathyNod = clamp(social.listenerEmpathy ?? 0, 0, 1) * 1.15;
    const braceRise = -clamp(social.listenerBrace ?? 0, 0, 1) * 0.95;
    return {
      headDx: d * 0.95 * w,
      headDy: (nod * 0.86 + empathyNod - social.alertLift * 0.75) * w,
      headScaleX: 1.0,
      shoulderDx: d * 0.42 * w,
      shoulderRiseY: braceRise * w,
    };
  }
  if (social.mode === 'wave-peer') {
    return {
      headDx: d * 1.25 * w,
      headDy: -0.65 * w,
      headScaleX: 1.0,
      shoulderDx: d * 0.62 * w,
      shoulderRiseY: -0.45 * w,
    };
  }
  // Quiet ambient 'peer-glance' (restrained realism, zero facial distortion)
  return {
    headDx: d * 0.82 * w,
    headDy: -0.22 * w,
    headScaleX: 1.0,
    shoulderDx: d * 0.32 * w,
    shoulderRiseY: 0,
  };
}

export function createCharTurnState(initialFacing: 1 | -1): CharTurnState {
  return {
    visualFacing: initialFacing,
    targetFacing: initialFacing,
    phase: 'none',
    t: 0,
    cooldown: 0,
    impulse: 0,
    pivotOffsetX: 0,
    shoulderLagPx: 0,
    crossWindow: 0,
  };
}

export function createCharInteractReachState(): CharInteractReachState {
  return {
    kind: 'none',
    dirX: 1,
    dirY: 0,
    t: 0,
    duration: 0.75,
    weight: 0,
    reachPx: 0,
    leanRad: 0,
    hipCounterY: 0,
  };
}

export function resetCharInteractReach(reach: CharInteractReachState): void {
  reach.kind = 'none';
  reach.dirX = 1;
  reach.dirY = 0;
  reach.t = 0;
  reach.weight = 0;
  reach.reachPx = 0;
  reach.leanRad = 0;
  reach.hipCounterY = 0;
}

export function triggerCharInteractReach(
  reach: CharInteractReachState,
  dirX: number,
  dirY: number,
  kind: CharInteractReachKind = 'touch',
  duration = 0.78,
): void {
  reach.kind = kind;
  reach.dirX = clamp(dirX, -1, 1);
  reach.dirY = clamp(dirY, -1, 1);
  reach.t = 0;
  reach.duration = clamp(duration, 0.35, 1.8);
}

export function stepCharInteractReach(reach: CharInteractReachState, dt: number): void {
  if (reach.kind === 'none') {
    const dec = 1 - Math.exp(-10.0 * dt);
    reach.weight = lerp(reach.weight, 0, dec);
    reach.reachPx = lerp(reach.reachPx, 0, dec);
    reach.leanRad = lerp(reach.leanRad, 0, dec);
    reach.hipCounterY = lerp(reach.hipCounterY, 0, dec);
    if (reach.weight < 0.005) resetCharInteractReach(reach);
    return;
  }

  reach.t += dt / Math.max(0.25, reach.duration);
  if (reach.t >= 1.0) {
    reach.kind = 'none';
    reach.t = 0;
    return;
  }

  // Asymmetric human reach envelope: deliberate extension (0..0.34), poised contact hold (0.34..0.60), smooth withdrawal (0.60..1.0)
  const u = clamp(reach.t, 0, 1);
  let env: number;
  if (u < 0.34) {
    env = quinticEase(u / 0.34);
  } else if (u < 0.60) {
    env = 1.0 - 0.08 * Math.sin(((u - 0.34) / 0.26) * Math.PI);
  } else {
    env = 1.0 - quinticEase((u - 0.60) / 0.40);
  }

  const strength =
    reach.kind === 'pull'
      ? 1.12
      : reach.kind === 'offer'
        ? 0.96
        : reach.kind === 'inspect'
          ? 0.78
          : 0.92;
  // Pull draws back gently after initial forward contact
  const pullSign = reach.kind === 'pull' && u > 0.42 ? lerp(1, -0.55, quinticEase((u - 0.42) / 0.35)) : 1;
  const effDirX = (reach.dirX === 0 ? 1 : Math.sign(reach.dirX)) * pullSign;

  const alpha = 1 - Math.exp(-14.0 * dt);
  reach.weight = lerp(reach.weight, env, alpha);
  reach.reachPx = lerp(reach.reachPx, effDirX * 2.6 * strength * env, alpha);
  reach.leanRad = lerp(reach.leanRad, effDirX * 0.022 * strength * env + reach.dirY * 0.008 * env, alpha);
  reach.hipCounterY = lerp(reach.hipCounterY, (1.15 + Math.max(0, reach.dirY) * 0.95) * strength * env, alpha);
}

export function createCharSpeechPhrasingState(): CharSpeechPhrasingState {
  return {
    phraseWeight: 0,
    emphasisPulse: 0,
    lastCharIndex: 0,
    lastTextKey: '',
    pauseHold: 0,
    cadencePhase: 0,
  };
}

export function createCharKinematicsState(cid?: string): CharKinematicsState {
  const ch = (): CharSpringChannel => ({ value: 0, vel: 0 });
  const initialArm = cid && CHAR_RIG_PROFILES[cid]?.leadArmBox ? 0.24 : 0;
  return {
    hipDrop: ch(),
    spineBend: ch(),
    headNod: ch(),
    headTilt: ch(),
    headShiftX: ch(),
    shoulderShiftX: ch(),
    pelvisShiftX: ch(),
    shoulderTight: ch(),
    shoulderRiseY: ch(),
    chestExpand: ch(),
    propAngle: ch(),
    hairAngle: ch(),
    armAngle: { value: initialArm, vel: 0 },
  };
}

/** C2-continuous quintic smootherstep (zero 1st & 2nd derivatives at endpoints) */
function quinticEase(x: number): number {
  const s = clamp(x, 0, 1);
  return s * s * s * (s * (s * 6 - 15) + 10);
}

/**
 * Physiological double-peak arterial cardiac pulse waveform [0..1]:
 * S1 systolic pressure crest (~0.14) + softer S2 dicrotic notch ripple (~0.35), quiet diastole rest.
 */
export function sampleCardiacPulse(heartPhase: number): number {
  const p = posMod(heartPhase, 1);
  const d1 = Math.min(Math.abs(p - 0.14), 1 - Math.abs(p - 0.14));
  const d2 = Math.min(Math.abs(p - 0.35), 1 - Math.abs(p - 0.35));
  const s1 = Math.exp(-((d1 / 0.056) * (d1 / 0.056)));
  const s2 = 0.42 * Math.exp(-((d2 / 0.078) * (d2 / 0.078)));
  return clamp(s1 + s2, 0, 1);
}

/**
 * Heartbeat-coupled C2-continuous human tidal breathing curve in [-1, 1]:
 * elastic inhale -> buoyant apical pause -> relaxed passive exhale -> calm end-expiratory rest.
 * Higher `arousal` slightly briskens inhale & shortens the apical/end pauses naturally.
 */
export function sampleCardioBreathCurve(cycleNorm: number, arousal = 0): number {
  const u = posMod(cycleNorm, 1);
  const a = clamp(arousal, 0, 1);
  const inhaleEnd = lerp(0.36, 0.34, a);
  const holdEnd = inhaleEnd + lerp(0.06, 0.04, a);
  // Calm human eupnea includes a natural ~24% end-expiratory rest pause (~1.1s of quiet stillness per breath)
  const exhaleEnd = lerp(0.76, 0.90, a);

  if (u < inhaleEnd) {
    const s = u / inhaleEnd;
    return lerp(-1, 1, quinticEase(s));
  }
  if (u < holdEnd) {
    const s = (u - inhaleEnd) / Math.max(0.01, holdEnd - inhaleEnd);
    return lerp(1, 0.94, quinticEase(s));
  }
  if (u < exhaleEnd) {
    const s = (u - holdEnd) / Math.max(0.01, exhaleEnd - holdEnd);
    // Gentle convex-relaxed passive exhalation using blended quintic curve
    const ease = quinticEase(Math.pow(s, 0.86));
    return lerp(0.94, -0.97, ease);
  }
  const s = (u - exhaleEnd) / Math.max(0.01, 1 - exhaleEnd);
  return lerp(-0.97, -1, quinticEase(s));
}

export function createCharPhysiologyState(cid: string, seed: number): CharPhysiologyState {
  const profile = getCharRigProfile(cid);
  const style = profile.idleStyle ?? 'calm';
  let baseBpm = profile.isElder ? 62 : 70;
  if (style === 'youth-eager') baseBpm = 76;
  else if (style === 'anxious-wait') baseBpm = 74;
  else if (style === 'martial-alert') baseBpm = 68;
  else if (style === 'elder-lantern' || style === 'laobo-ladle') baseBpm = 61;
  else if (style === 'scholar-robe' || style === 'keeper-keys') baseBpm = 65;
  // Subtle individual biological variation (~ +-2.5 BPM) derived deterministically from character seed
  baseBpm += Math.sin(seed * 1.73) * 2.5;
  const initHeart = posMod(seed * 0.3183, 1);
  const initBreath = posMod(seed * 0.15915, 1);
  const initWave = sampleCardioBreathCurve(initBreath, 0);
  const initClav = sampleCardioBreathCurve(initBreath - 0.062, 0);
  const initInhale01 = clamp((initWave + 0.85) / 1.85, 0, 1);
  const baseAmpPx = clamp(profile.breathAmp * 1.05, 0.72, 1.02);
  return {
    baseBpm,
    bpm: baseBpm,
    arousal: 0,
    heartPhase: initHeart,
    breathPhase: initBreath,
    breathWave: initWave,
    clavicleWave: initClav,
    cardiacPulse: sampleCardiacPulse(initHeart),
    torsoLiftY: initInhale01 * baseAmpPx,
    chestExpand: initInhale01 * 0.0052 - 0.0006,
  };
}

export function createCharFootAdhesionState(snapThresholdPx = 1.15): CharFootAdhesionState {
  return {
    active: false,
    snapThresholdPx,
    adhesionWeight: 0,
    anchoredLeg: 'none',
    pelvisLockWeight: 0,
    lockedPelvisY: 0,
    ankleFlexRad: 0,
    ankleAbsorbDx: 0,
    ankleAbsorbDy: 0,
    swayDampFactor: 1.0,
    weightBearingLoad: 1.0,
  };
}

export function resetCharFootAdhesion(adhesion: CharFootAdhesionState): void {
  adhesion.active = false;
  adhesion.adhesionWeight = 0;
  adhesion.anchoredLeg = 'none';
  adhesion.pelvisLockWeight = 0;
  adhesion.lockedPelvisY = 0;
  adhesion.ankleFlexRad = 0;
  adhesion.ankleAbsorbDx = 0;
  adhesion.ankleAbsorbDy = 0;
  adhesion.swayDampFactor = 1.0;
  adhesion.weightBearingLoad = 1.0;
}

export function createCharGaitRigState(): CharGaitRigState {
  const leg = (): CharGaitLegCoord => ({
    x: 0,
    y: 0,
    stance: 1,
    kneeFlex: 0,
    ankleClearance: 0,
    groundSnap: 0,
    ankleFlexRad: 0,
  });
  return {
    supportLeg: 'none',
    supportWeight: 0,
    cycleNorm: 0,
    legs: {
      left: leg(),
      right: leg(),
      strideSpread: 0,
      supportAnchorX: 0,
    },
    pelvis: {
      x: 0,
      y: 0,
      roll: 0,
      yawShift: 0,
    },
    torso: {
      x: 0,
      y: 0,
      counterRoll: 0,
      pitch: 0,
      shoulderCounterX: 0,
      headStabilizeX: 0,
      headStabilizeY: 0,
    },
    adhesion: createCharFootAdhesionState(),
  };
}

export function resetCharGaitRig(gait: CharGaitRigState): void {
  gait.supportLeg = 'none';
  gait.supportWeight = 0;
  gait.cycleNorm = 0;
  gait.legs.left.x = 0;
  gait.legs.left.y = 0;
  gait.legs.left.stance = 1;
  gait.legs.left.kneeFlex = 0;
  gait.legs.left.ankleClearance = 0;
  gait.legs.left.groundSnap = 0;
  gait.legs.left.ankleFlexRad = 0;
  gait.legs.right.x = 0;
  gait.legs.right.y = 0;
  gait.legs.right.stance = 1;
  gait.legs.right.kneeFlex = 0;
  gait.legs.right.ankleClearance = 0;
  gait.legs.right.groundSnap = 0;
  gait.legs.right.ankleFlexRad = 0;
  gait.legs.strideSpread = 0;
  gait.legs.supportAnchorX = 0;
  gait.pelvis.x = 0;
  gait.pelvis.y = 0;
  gait.pelvis.roll = 0;
  gait.pelvis.yawShift = 0;
  gait.torso.x = 0;
  gait.torso.y = 0;
  gait.torso.counterRoll = 0;
  gait.torso.pitch = 0;
  gait.torso.shoulderCounterX = 0;
  gait.torso.headStabilizeX = 0;
  gait.torso.headStabilizeY = 0;
  resetCharFootAdhesion(gait.adhesion);
}

function evalSingleLegGait(
  localCycle: number,
  strideSpanPx: number,
  swingLiftPx: number,
  gaitScale: number,
  snapThresholdPx: number,
): CharGaitLegCoord {
  const u = posMod(localCycle, 1);
  // Stance phase: [0.00 .. 0.56) (includes brief 6% double-support overlap for grounded weight transfer!)
  if (u < 0.56) {
    const s = u / 0.56;
    const x = lerp(strideSpanPx, -strideSpanPx, s) * gaitScale;
    const stance = s < 0.08 ? quinticEase(s / 0.08) : s > 0.90 ? 1 - quinticEase((s - 0.90) / 0.10) : 1;
    // Loading-response knee cushion right after heel strike + mild push-off knee bend near toe-off
    const loadFlex = s < 0.22 ? Math.sin((s / 0.22) * Math.PI) * 0.34 : 0;
    const toeFlex = s > 0.78 ? quinticEase((s - 0.78) / 0.22) * 0.42 : 0;
    // Ankle bone stays directly on the ink ground plane (0 clearance) through stance, releasing cleanly on late toe-off
    const ankleClearance = s > 0.91 ? quinticEase((s - 0.91) / 0.09) * snapThresholdPx * 0.75 * gaitScale : 0;
    const rawSnap = 1 - quinticEase(ankleClearance / Math.max(0.25, snapThresholdPx));
    const groundSnap = clamp(rawSnap * stance * gaitScale, 0, 1);
    // Natural ankle rocker flexion: slight plantarflexion cushion on heel-strike -> smooth dorsiflexion progression across mid-stance
    const heelCushion = s < 0.20 ? -Math.sin((s / 0.20) * Math.PI) * 0.022 : 0;
    const midRollFlex = Math.sin(clamp((s - 0.14) / 0.74, 0, 1) * Math.PI) * 0.028;
    const ankleFlexRad = (heelCushion + midRollFlex) * groundSnap;
    return {
      x,
      y: 0,
      stance: lerp(1, stance, gaitScale),
      kneeFlex: clamp((loadFlex + toeFlex) * gaitScale, 0, 1),
      ankleClearance,
      groundSnap,
      ankleFlexRad,
    };
  }
  // Swing phase: [0.56 .. 1.00) — smooth ground-clearing foot arc advancing forward
  const s = (u - 0.56) / 0.44;
  const adv = quinticEase(s);
  const arc = Math.sin(s * Math.PI);
  const footY = -Math.pow(arc, 0.85) * swingLiftPx * gaitScale;
  const ankleClearance = Math.max(0, -footY);
  // Pre-contact ground-adhesion capture as the descending ankle approaches the ground plane (s > 0.76)
  const approachSnap =
    s > 0.74 && ankleClearance < snapThresholdPx
      ? (1 - quinticEase(ankleClearance / Math.max(0.25, snapThresholdPx))) * quinticEase((s - 0.74) / 0.26) * 0.72 * gaitScale
      : 0;
  return {
    x: lerp(-strideSpanPx, strideSpanPx, adv) * gaitScale,
    y: footY,
    stance: lerp(1, 0, gaitScale),
    kneeFlex: clamp(Math.pow(arc, 0.75) * 0.85 * gaitScale, 0, 1),
    ankleClearance,
    groundSnap: clamp(approachSnap, 0, 1),
    ankleFlexRad: -approachSnap * 0.016,
  };
}

/**
 * Foot-Ground Adhesion Detector (脚掌落地点地面吸附检测):
 * Inspects left/right ankle clearances relative to the Xuan-ink ground plane.
 * When either ankle bone enters the ground-adhesion snap zone:
 * 1) Computes `pelvisLockWeight` & `lockedPelvisY` to lock the pelvis horizontal height (eliminating float).
 * 2) Routes damped translational walking sway into subtle ankle micro-flexion (`ankleFlexRad`, `ankleAbsorbDx/Dy`)
 *    so the character feels weighted and planted on stone/ink surfaces.
 */
export function detectFootGroundAdhesion(
  leftLeg: CharGaitLegCoord,
  rightLeg: CharGaitLegCoord,
  rawPelvisX: number,
  rawPelvisY: number,
  gaitScale: number,
  isElder: boolean,
  snapThresholdPx = isElder ? 1.05 : 1.25,
): CharFootAdhesionState {
  const out = createCharFootAdhesionState(snapThresholdPx);
  const gs = clamp(gaitScale, 0, 1);
  if (gs <= 0.005) {
    return out;
  }

  const lSnap = clamp(leftLeg.groundSnap, 0, 1);
  const rSnap = clamp(rightLeg.groundSnap, 0, 1);
  const maxSnap = Math.max(lSnap, rSnap);
  const doubleOverlap = Math.min(lSnap, rSnap);
  // Smooth continuous adhesion strength combining primary stance foot + double-support solidity
  const adhesionWeight = clamp((maxSnap * 0.88 + doubleOverlap * 0.24) * clamp(gs * 1.15, 0, 1), 0, 1);

  let anchoredLeg: CharSupportLeg = 'none';
  if (lSnap > 0.28 && rSnap > 0.28) anchoredLeg = 'double';
  else if (lSnap > 0.28) anchoredLeg = 'left';
  else if (rSnap > 0.28) anchoredLeg = 'right';

  // Lock pelvis horizontal height tightly whenever ankle snaps near the ground plane:
  // clamps upward floating vault (< 0) and holds a weighted, level horizontal plane (>= 0)
  const pelvisLockWeight = clamp(quinticEase(clamp((adhesionWeight - 0.12) / 0.72, 0, 1)) * (isElder ? 0.90 : 0.84), 0, 0.94);
  const settledBaseY = (isElder ? 0.62 : 0.78) * gs * adhesionWeight;
  // Positive rawPelvisY (heel-strike loading dip) is gently preserved as heavy cushion; negative upward float is locked flat!
  const lockedPelvisY = settledBaseY + Math.max(0, rawPelvisY) * 0.34;

  // Digest walking horizontal/translational sway through subtle ankle micro-flexion (instead of sliding/wobbling the torso!)
  const swayDampFactor = clamp(1 - pelvisLockWeight * (isElder ? 0.62 : 0.54), 0.36, 1.0);
  const absorbedSwayPx = rawPelvisX * (1 - swayDampFactor);
  const dominantLegFlex =
    anchoredLeg === 'left'
      ? leftLeg.ankleFlexRad
      : anchoredLeg === 'right'
        ? rightLeg.ankleFlexRad
        : (leftLeg.ankleFlexRad + rightLeg.ankleFlexRad) * 0.55;
  const ankleFlexRad = clamp(
    dominantLegFlex + absorbedSwayPx * 0.0115 * pelvisLockWeight,
    -0.042,
    0.046,
  );
  // Bounded micro-flexion displacement concentrated strictly in the ankle joint band (u=0.015..0.16; sole stays pinned at 0!)
  const ankleAbsorbDx = clamp(
    absorbedSwayPx * 0.42 + ankleFlexRad * 14.5,
    isElder ? -0.95 : -1.25,
    isElder ? 0.95 : 1.25,
  ) * pelvisLockWeight;
  // Grounded ankle loading cushion peaks during double-support & early heel-strike contact
  const impactLoad = Math.max(0, rawPelvisY) * 0.28 + doubleOverlap * 0.48 * gs;
  const ankleAbsorbDy = clamp((0.26 * adhesionWeight * gs + impactLoad) * (isElder ? 0.85 : 1.0), 0, 1.45);
  const weightBearingLoad = clamp(
    1.0 + (adhesionWeight * 0.12 + doubleOverlap * 0.10) * gs,
    1.0,
    1.24,
  );

  out.active = adhesionWeight > 0.32;
  out.snapThresholdPx = snapThresholdPx;
  out.adhesionWeight = adhesionWeight;
  out.anchoredLeg = anchoredLeg;
  out.pelvisLockWeight = pelvisLockWeight;
  out.lockedPelvisY = lockedPelvisY;
  out.ankleFlexRad = ankleFlexRad;
  out.ankleAbsorbDx = ankleAbsorbDx;
  out.ankleAbsorbDy = ankleAbsorbDy;
  out.swayDampFactor = swayDampFactor;
  out.weightBearingLoad = weightBearingLoad;
  return out;
}

/**
 * Evaluates the 3-layer biomechanical gait targets (Legs, Pelvis, Torso CoG) with Foot-Ground Adhesion:
 * - Detects ankle-bone proximity to the Xuan-ink ground plane (`adhesion`),
 * - Locks pelvic horizontal height (`pelvis.y` -> `lockedPelvisY`) while feet are adhered,
 * - Digests horizontal translational walking sway via subtle ankle micro-flexion (`ankleFlexRad`, `ankleAbsorbDx/Dy`),
 * - Preserves natural contrapposto shoulder balance & vestibulo-ocular head stabilization.
 */
export function evaluateCharGaitRig(
  stridePhase: number,
  walkBlend: number,
  strideAmp: number,
  cid: string,
  accelBias = 0,
): CharGaitRigState {
  const out = createCharGaitRigState();
  const wb = clamp(walkBlend, 0, 1);
  const amp = clamp(strideAmp, 0, 1);
  const effAmp = amp * (0.30 + 0.70 * amp);
  const gaitScale = wb * effAmp;
  if (gaitScale <= 0.002) {
    return out;
  }

  const profile = getCharRigProfile(cid);
  const isElder = Boolean(profile.isElder);
  const isLongRobe = profile.legStyle === 'long-robe';
  const cycleNorm = posMod(stridePhase / TAU, 1);
  const snapThresholdPx = isElder ? 1.05 : 1.25;

  // Explicit support-leg state classification (double-support handoff near 0.0 & 0.5, single-stance around 0.25 & 0.75)
  let supportLeg: CharSupportLeg = 'double';
  if (cycleNorm >= 0.08 && cycleNorm < 0.44) supportLeg = 'left';
  else if (cycleNorm >= 0.58 && cycleNorm < 0.94) supportLeg = 'right';

  // Lateral support weight [-1 = full left leg stance, 0 = double support, +1 = full right leg stance]
  const rawSupport = -Math.sin(stridePhase);
  const shapedSupport = rawSupport * (0.72 + 0.28 * rawSupport * rawSupport);
  const supportWeight = clamp(shapedSupport * gaitScale, -1, 1);

  // Layer 1: Dual-leg coordinates with ankle-ground clearance & adhesion snap detection
  const strideSpanPx = clamp(profile.strideLen * 0.145, 11, 18.5) * (isElder ? 0.78 : 1.0);
  const swingLiftPx = (isElder ? 2.6 : 4.2) * (isLongRobe ? 0.75 : 1.0);
  const leftLeg = evalSingleLegGait(cycleNorm, strideSpanPx, swingLiftPx, gaitScale, snapThresholdPx);
  const rightLeg = evalSingleLegGait(cycleNorm + 0.5, strideSpanPx, swingLiftPx, gaitScale, snapThresholdPx);
  const strideSpread = Math.abs(leftLeg.x - rightLeg.x);

  // Layer 2: Unconstrained raw pelvis curve before ground-adhesion horizontal-height lock
  const lateralAmp = isElder ? 3.2 : isLongRobe ? 2.6 : 3.0;
  const vertAmp = isElder ? 1.55 : 2.15;
  const rawPelvisX = supportWeight * lateralAmp;
  const pelvisVertWave = Math.cos(stridePhase * 2) + 0.15 * Math.sin(stridePhase * 2);
  const rawPelvisY = pelvisVertWave * vertAmp * gaitScale;

  // Ground-adhesion detection: lock pelvic horizontal height & digest translational sway into ankle micro-flexion
  const adhesion = detectFootGroundAdhesion(
    leftLeg,
    rightLeg,
    rawPelvisX,
    rawPelvisY,
    gaitScale,
    isElder,
    snapThresholdPx,
  );

  // Apply pelvic horizontal-height lock & translational sway absorption from ankle ground adhesion
  const pelvisX = rawPelvisX * adhesion.swayDampFactor;
  const pelvisY = lerp(rawPelvisY, adhesion.lockedPelvisY, adhesion.pelvisLockWeight);
  // Trendelenburg pelvic list softens gently under locked ground support
  const pelvisRoll = -supportWeight * (isElder ? 0.022 : 0.028) * (1 - adhesion.pelvisLockWeight * 0.28);
  // Transverse pelvic yaw forward-lead along stride direction
  const pelvisYawShift = Math.cos(stridePhase) * (isElder ? 1.15 : 1.65) * gaitScale;

  // Layer 3: Upper-torso Center of Gravity — follows adhesion-stabilized pelvis with realistic inertial lag (~0.24 rad)
  const rawTorsoLat = -Math.sin(stridePhase - 0.24);
  const shapedTorsoLat = rawTorsoLat * (0.74 + 0.26 * rawTorsoLat * rawTorsoLat);
  const torsoX = shapedTorsoLat * (lateralAmp * 1.16) * gaitScale * (0.35 + 0.65 * adhesion.swayDampFactor);
  const torsoVertWave = Math.cos((stridePhase - 0.14) * 2) + 0.12 * Math.sin((stridePhase - 0.14) * 2);
  const rawTorsoY = torsoVertWave * (vertAmp * 0.88) * gaitScale;
  const torsoY = lerp(rawTorsoY, adhesion.lockedPelvisY * 0.92, adhesion.pelvisLockWeight * 0.88);
  // Contrapposto thoracic counter-roll keeps shoulders naturally counter-balanced over planted foot
  const torsoCounterRoll = supportWeight * (isElder ? 0.017 : 0.022);
  const torsoPitch =
    profile.leanRad * 0.55 * gaitScale +
    clamp(accelBias, -1, 1) * (accelBias >= 0 ? 0.018 : 0.016) * (0.35 + 0.65 * wb) +
    Math.sin(stridePhase * 2 - 0.4) * 0.008 * gaitScale;
  // Classic bipedal counter-rotation: upper shoulders swing opposite to pelvic yaw
  const shoulderCounterX = -Math.cos(stridePhase - 0.12) * (isElder ? 1.05 : 1.55) * gaitScale;
  // Vestibulo-ocular stabilization softly steadies the head while pelvis & torso ride the grounded line
  const headStabilizeX = -torsoX * 0.46;
  const headStabilizeY = -torsoY * 0.34;

  out.supportLeg = supportLeg;
  out.supportWeight = supportWeight;
  out.cycleNorm = cycleNorm;
  out.legs.left = leftLeg;
  out.legs.right = rightLeg;
  out.legs.strideSpread = strideSpread;
  out.legs.supportAnchorX = supportWeight * (lateralAmp * 0.85);
  out.pelvis.x = pelvisX;
  out.pelvis.y = pelvisY;
  out.pelvis.roll = pelvisRoll;
  out.pelvis.yawShift = pelvisYawShift;
  out.torso.x = torsoX;
  out.torso.y = torsoY;
  out.torso.counterRoll = torsoCounterRoll;
  out.torso.pitch = torsoPitch;
  out.torso.shoulderCounterX = shoulderCounterX;
  out.torso.headStabilizeX = headStabilizeX;
  out.torso.headStabilizeY = headStabilizeY;
  out.adhesion = adhesion;
  return out;
}

export function createCharFootPelvisIKState(worldX = 0, worldY = 0, isElder = false): CharFootPelvisIKState {
  const thighLen = isElder ? 23.5 : 26.0;
  const shinLen = isElder ? 22.5 : 25.0;
  return {
    active: false,
    stanceLeg: 'none',
    ikBlend: 0,
    plantedFootWorldX: worldX,
    plantedFootWorldY: worldY,
    footGroundY: worldY,
    footGroundDeltaY: 0,
    perspectiveSinkPx: 0,
    groundSlopeRad: 0,
    ikHeightCompensationY: 0,
    soleGroundLockPx: 0,
    footPlantLocked: false,
    hasPin: false,
    lastStanceLeg: 'none',
    hipToFootDx: 0,
    thighLen,
    shinLen,
    kneeAngleRad: 0,
    hipAngleRad: 0,
    ankleAngleRad: 0,
    pelvisDropY: 0,
    cogFluctuationY: 0,
    pelvisCorrX: 0,
    torsoTiltCorrRad: 0,
    footPinErrorPx: 0,
  };
}

export function resetCharFootPelvisIK(ik: CharFootPelvisIKState, worldX?: number, worldY?: number): void {
  ik.active = false;
  ik.stanceLeg = 'none';
  ik.ikBlend = 0;
  if (worldX !== undefined) ik.plantedFootWorldX = worldX;
  if (worldY !== undefined) {
    ik.plantedFootWorldY = worldY;
    ik.footGroundY = worldY;
  }
  ik.footGroundDeltaY = 0;
  ik.perspectiveSinkPx = 0;
  ik.groundSlopeRad = 0;
  ik.ikHeightCompensationY = 0;
  ik.soleGroundLockPx = 0;
  ik.footPlantLocked = false;
  ik.hasPin = false;
  ik.lastStanceLeg = 'none';
  ik.hipToFootDx = 0;
  ik.kneeAngleRad = 0;
  ik.hipAngleRad = 0;
  ik.ankleAngleRad = 0;
  ik.pelvisDropY = 0;
  ik.cogFluctuationY = 0;
  ik.pelvisCorrX = 0;
  ik.torsoTiltCorrRad = 0;
  ik.footPinErrorPx = 0;
}

/**
 * Real-Time 2-Bone Analytical Pelvis–Foot Inverse Kinematics Solver (盆骨—脚掌实时逆运动学修正)
 * with Grounded Foot-Plant ("脚踏实地") Constraint & Prop-Zone IK-Height-Compensation:
 * - Detects the planted foot's exact world landing coordinate & local ground perspective preset,
 * - Dynamically compensates pelvis height (`ikHeightCompensationY`) for 2-bone leg-arc drop,
 *   local prop-placement-zone floor perspective depth, terrain slope, and surface sole compression,
 * - Locks the supporting sole onto the ground perspective line (`soleGroundLockPx`, `footPlantLocked`)
 *   and strengthens anti-slip pelvic anchoring (`pelvisCorrX`) so the character visibly steps into
 *   the scene floor instead of sliding like a pasted sprite.
 */
export function solveFootPelvisIK(params: {
  hipToFootDx: number;
  stanceFootCoordX: number;
  stanceLeg: CharSupportLeg;
  walkBlend: number;
  strideAmp: number;
  adhesionWeight: number;
  isElder: boolean;
  plantedFootWorldX?: number;
  plantedFootWorldY?: number;
  footGroundY?: number;
  footGroundDeltaY?: number;
  perspectiveSinkPx?: number;
  slopeDyPerPx?: number;
  surfaceCompressPx?: number;
  target?: CharFootPelvisIKState;
}): CharFootPelvisIKState {
  const {
    stanceFootCoordX,
    stanceLeg,
    walkBlend,
    strideAmp,
    adhesionWeight,
    isElder,
    plantedFootWorldX = 0,
    plantedFootWorldY = 0,
    footGroundY = plantedFootWorldY,
    footGroundDeltaY = 0,
    perspectiveSinkPx = 0,
    slopeDyPerPx = 0,
    surfaceCompressPx = 0.4,
  } = params;
  const out = params.target ?? createCharFootPelvisIKState(plantedFootWorldX, plantedFootWorldY, isElder);
  const thighLen = isElder ? 23.5 : 26.0;
  const shinLen = isElder ? 22.5 : 25.0;
  const maxLegLen = thighLen + shinLen;
  out.thighLen = thighLen;
  out.shinLen = shinLen;
  out.plantedFootWorldX = plantedFootWorldX;
  out.plantedFootWorldY = plantedFootWorldY;
  out.footGroundY = footGroundY;

  const clampedGroundDelta = clamp(footGroundDeltaY, -9.0, 9.0);
  const clampedPerspSink = clamp(perspectiveSinkPx, -2.2, 3.2);
  const groundSlopeRad = clamp(Math.atan(slopeDyPerPx), -0.48, 0.48);
  const clampedSurfComp = clamp(surfaceCompressPx, 0, 1.1);

  out.footGroundDeltaY = clampedGroundDelta;
  out.perspectiveSinkPx = clampedPerspSink;
  out.groundSlopeRad = groundSlopeRad;

  const wb = clamp(walkBlend, 0, 1);
  const amp = clamp(strideAmp, 0, 1);
  const adh = clamp(adhesionWeight, 0, 1);
  const ikBlend = clamp(wb * (0.25 + 0.75 * amp) * (0.35 + 0.65 * adh), 0, 1);

  // Even when standing idle inside a prop placement zone or on a ramp, preserve subtle perspective seating so
  // starting or stopping a walk has zero vertical pop onto/off the floor plane.
  const idleSlopeCrouchPx = Math.abs(groundSlopeRad) * (isElder ? 1.15 : 1.55);
  const idleSoleLockPx = clamp(clampedPerspSink * 0.42, -1.2, 1.8);

  if (ikBlend <= 0.005 || stanceLeg === 'none') {
    out.active = false;
    out.stanceLeg = 'none';
    out.ikBlend = 0;
    out.hipToFootDx = 0;
    out.kneeAngleRad = 0;
    out.hipAngleRad = 0;
    out.ankleAngleRad = clamp(groundSlopeRad * 0.32, -0.10, 0.10);
    out.pelvisDropY = 0;
    out.cogFluctuationY = 0;
    out.pelvisCorrX = 0;
    out.torsoTiltCorrRad = clamp(-groundSlopeRad * 0.045, -0.022, 0.022);
    out.footPinErrorPx = 0;
    out.ikHeightCompensationY = clamp(clampedPerspSink * 0.25 + idleSlopeCrouchPx, -1.2, 2.2);
    out.soleGroundLockPx = idleSoleLockPx;
    out.footPlantLocked = false;
    return out;
  }

  // Clamp horizontal reach to physiological stride envelope so 2-bone IK never hits singular hyperextension
  const maxReachX = isElder ? 15.5 : 19.0;
  const dx = clamp(params.hipToFootDx, -maxReachX, maxReachX);
  const nomHipH = maxLegLen * 0.985;

  // Geometric compass-arc pelvis drop: when the planted foot is ahead (+dx) or behind (-dx),
  // a fixed-length leg MUST pull the pelvis lower by (H0 - sqrt(H0^2 - dx^2)) to prevent skating!
  const arcHipH = Math.sqrt(Math.max(16, nomHipH * nomHipH - dx * dx));
  const rawGeomDropY = Math.max(0, nomHipH - arcHipH);
  // Subtle heel-strike impact weight compression when leading foot lands ahead of hip (dx > 0) or double support
  const leadRatio = clamp(dx / maxReachX, -1, 1);
  const heelStrikeWeight = stanceLeg === 'double' ? 0.64 : clamp(leadRatio, 0, 1) * 0.56;
  const pelvisDropY = clamp(
    (rawGeomDropY * 0.66 + heelStrikeWeight * (isElder ? 0.62 : 0.84)) * ikBlend,
    0,
    isElder ? 2.65 : 3.45,
  );

  // "脚踏实地" Slope-Adaptive Pelvis IK-Height-Compensation:
  // 1) 2-bone leg-arc pelvis drop (`pelvisDropY`)
  // 2) Physiological slope-reach crouch (`slopeCrouchY`): on steep bridge ramps / veranda slopes,
  //    the pelvis rides lower so the lower-elevation leg never hyperextends while the upper leg flexes!
  // 3) Signed terrain elevation tracking (`terrainHeightTerm`): smoothly lifts pelvis on uphill steps
  //    (`clampedGroundDelta < 0`) and drops on downhill steps (`clampedGroundDelta > 0`) without clipping!
  // 4) Local prop-zone ground perspective seating depth & floor-material sole compression.
  const slopeCrouchY = Math.abs(groundSlopeRad) * Math.abs(dx) * (isElder ? 0.28 : 0.36) * ikBlend;
  const terrainHeightTerm = clampedGroundDelta * (0.50 + 0.34 * ikBlend);
  const propZonePerspTerm = clampedPerspSink * (0.42 + 0.38 * ikBlend);
  const soleImpactTerm = clampedSurfComp * (0.35 + 0.65 * heelStrikeWeight) * ikBlend;
  const ikHeightCompensationY = clamp(
    pelvisDropY * 0.80 + slopeCrouchY + terrainHeightTerm + propZonePerspTerm + soleImpactTerm,
    isElder ? -5.8 : -7.2,
    isElder ? 6.8 : 8.2,
  );

  // Strict sole-to-floor perspective lock ("脚踏实地"): seats the supporting sole directly into
  // BOTH uphill and downhill slope planes so shoes hug bridges, ramps, and thresholds seamlessly.
  const soleGroundLockPx = clamp(
    lerp(idleSoleLockPx, clampedPerspSink * 0.52 + clampedGroundDelta * 0.42 + soleImpactTerm * 0.45, ikBlend),
    -5.5,
    6.0,
  );
  const footPlantLocked = ikBlend > 0.08 && (stanceLeg === 'left' || stanceLeg === 'right' || stanceLeg === 'double');

  // Per-step CoG vertical fluctuation: drops smoothly on heel-strike/push-off (|dx| large) and
  // buoys gently at mid-stance (|dx| near 0) so the character's center of gravity visibly rides each stride!
  const reachNormSq = clamp((dx * dx) / (maxReachX * maxReachX), 0, 1);
  const cogFluctuationY = ((reachNormSq - 0.30) * (isElder ? 1.05 : 1.45) + heelStrikeWeight * 0.38) * ikBlend;

  // Solve 2-bone analytical Law-of-Cosines joint angles at effective IK hip height
  const effHipH = clamp(
    nomHipH - Math.max(0, ikHeightCompensationY) * 0.62 - Math.abs(clampedGroundDelta) * 0.28,
    Math.abs(thighLen - shinLen) + 4,
    maxLegLen - 0.12,
  );
  const dist = clamp(Math.hypot(dx, effHipH), Math.abs(thighLen - shinLen) + 1.5, maxLegLen - 0.08);
  const cosKneeInner = clamp(
    (thighLen * thighLen + shinLen * shinLen - dist * dist) / (2 * thighLen * shinLen),
    -1,
    1,
  );
  const kneeAngleRad = clamp(Math.PI - Math.acos(cosKneeInner), 0, 1.35) * ikBlend;

  const cosHipAlpha = clamp(
    (thighLen * thighLen + dist * dist - shinLen * shinLen) / (2 * thighLen * dist),
    -1,
    1,
  );
  const hipAngleRad = (Math.atan2(dx, effHipH) + Math.acos(cosHipAlpha)) * ikBlend;
  // Complementary ankle angle preserves flat sole contact across steep bridge ramps & veranda slopes
  const ankleAngleRad = clamp(-(hipAngleRad - kneeAngleRad * 0.62) * 0.14 + groundSlopeRad * 0.42, -0.14, 0.14);

  // Real-time IK torso inclination adjustment:
  // Pitches upper body naturally into uphill climbs and braces slightly back on downhill bridge descents.
  const torsoTiltCorrRad = clamp(
    (leadRatio * (isElder ? 0.011 : 0.0145) +
      pelvisDropY * (isElder ? 0.0024 : 0.0032) -
      groundSlopeRad * 0.085) *
      ikBlend,
    -0.028,
    0.036,
  );

  // Strengthened anti-slip horizontal pelvis micro-correction countering residual foot-to-world velocity mismatch
  const footPinErrorPx = clamp(dx - stanceFootCoordX, -10, 10);
  const antiSlipGain = footPlantLocked ? 0.24 : 0.18;
  const pelvisCorrX = clamp(
    footPinErrorPx * antiSlipGain * ikBlend,
    isElder ? -1.45 : -1.95,
    isElder ? 1.45 : 1.95,
  );

  out.active = ikBlend > 0.08;
  out.stanceLeg = stanceLeg;
  out.ikBlend = ikBlend;
  out.hipToFootDx = dx;
  out.kneeAngleRad = kneeAngleRad;
  out.hipAngleRad = hipAngleRad;
  out.ankleAngleRad = ankleAngleRad;
  out.pelvisDropY = pelvisDropY;
  out.cogFluctuationY = cogFluctuationY;
  out.ikHeightCompensationY = ikHeightCompensationY;
  out.soleGroundLockPx = soleGroundLockPx;
  out.footPlantLocked = footPlantLocked;
  out.pelvisCorrX = pelvisCorrX;
  out.torsoTiltCorrRad = torsoTiltCorrRad;
  out.footPinErrorPx = footPinErrorPx;
  return out;
}

export function createCharCogCompensationState(initialPhase = 0): CharCogCompensationState {
  return {
    stepFreqHz: 0,
    cadenceNorm: 0,
    upperTiltRad: 0,
    stanceDropY: 0,
    pelvisHeightY: 0,
    torsoHeightY: 0,
    headHeightY: 0,
    kneeFlex: 0,
    ankleCompressY: 0,
    ankleFlexRad: 0,
    pelvisLockWeight: 0,
    adhesionActive: false,
    groundLoad: 1.0,
    lastStridePhase: initialPhase,
    ik: createCharFootPelvisIKState(),
  };
}

export function resetCharCogCompensation(cog: CharCogCompensationState, currentPhase = 0): void {
  cog.stepFreqHz = 0;
  cog.cadenceNorm = 0;
  cog.upperTiltRad = 0;
  cog.stanceDropY = 0;
  cog.pelvisHeightY = 0;
  cog.torsoHeightY = 0;
  cog.headHeightY = 0;
  cog.kneeFlex = 0;
  cog.ankleCompressY = 0;
  cog.ankleFlexRad = 0;
  cog.pelvisLockWeight = 0;
  cog.adhesionActive = false;
  cog.groundLoad = 1.0;
  cog.lastStridePhase = currentPhase;
  resetCharFootPelvisIK(cog.ik);
}

/**
 * Evaluates the cadence-coupled Center-of-Gravity Sway-Compensation target across the full
 * Head -> Torso -> Pelvis -> Knees -> Ankles skeletal chain, integrated with Foot-Ground Adhesion
 * and real-time Pelvis–Foot 2-Bone Inverse Kinematics (IK):
 * - When a supporting leg contacts the ground, micro-lowers pelvis height (`ik.pelvisDropY`) and
 *   dynamically adjusts torso inclination (`ik.torsoTiltCorrRad`) so CoG fluctuates naturally with each step.
 * - Eliminates horizontal sliding feel by locking stance mechanics to planted foot geometry.
 */
export function evaluateCharCogCompensation(
  stridePhase: number,
  stepFreqHz: number,
  walkBlend: number,
  strideAmp: number,
  cid: string,
  accelBias = 0,
  target?: CharCogCompensationState,
  adhesion?: CharFootAdhesionState,
  ikOverride?: CharFootPelvisIKState,
): CharCogCompensationState {
  const out = target ?? createCharCogCompensationState(stridePhase);
  const wb = clamp(walkBlend, 0, 1);
  const amp = clamp(strideAmp, 0, 1);
  const freq = Math.max(0, stepFreqHz);
  const profile = getCharRigProfile(cid);
  const isElder = Boolean(profile.isElder);

  if (wb <= 0.005 && Math.abs(accelBias) <= 0.01) {
    out.stepFreqHz = 0;
    out.cadenceNorm = 0;
    out.upperTiltRad = 0;
    out.stanceDropY = 0;
    out.pelvisHeightY = 0;
    out.torsoHeightY = 0;
    out.headHeightY = 0;
    out.kneeFlex = 0;
    out.ankleCompressY = 0;
    out.ankleFlexRad = 0;
    out.pelvisLockWeight = 0;
    out.adhesionActive = false;
    out.groundLoad = 1.0;
    out.lastStridePhase = stridePhase;
    resetCharFootPelvisIK(out.ik);
    return out;
  }

  // Resolve foot-ground adhesion & real-time 2-bone Foot–Pelvis IK
  const gaitSnap = adhesion && ikOverride ? null : evaluateCharGaitRig(stridePhase, wb, amp, cid, accelBias);
  const activeAdhesion = adhesion ?? gaitSnap!.adhesion;
  const activeIK =
    ikOverride ??
    solveFootPelvisIK({
      hipToFootDx:
        gaitSnap!.supportLeg === 'left'
          ? gaitSnap!.legs.left.x
          : gaitSnap!.supportLeg === 'right'
            ? gaitSnap!.legs.right.x
            : (gaitSnap!.legs.left.x + gaitSnap!.legs.right.x) * 0.5,
      stanceFootCoordX:
        gaitSnap!.supportLeg === 'left'
          ? gaitSnap!.legs.left.x
          : gaitSnap!.supportLeg === 'right'
            ? gaitSnap!.legs.right.x
            : (gaitSnap!.legs.left.x + gaitSnap!.legs.right.x) * 0.5,
      stanceLeg: gaitSnap!.supportLeg,
      walkBlend: wb,
      strideAmp: amp,
      adhesionWeight: activeAdhesion.adhesionWeight,
      isElder,
      target: out.ik,
    });

  // Archetype natural stepping cadence (steps/sec): elders step slightly more deliberately
  const naturalCadenceHz = isElder ? 1.65 : 2.05;
  const cadenceNorm = wb > 0.005 ? clamp(freq / naturalCadenceHz, 0, 1.35) : 0;
  const gaitEnergy = clamp(wb * (0.28 + 0.72 * amp), 0, 1);
  const cadenceFactor = clamp(0.45 + 0.55 * cadenceNorm, 0, 1.25);
  const lockW = clamp(activeAdhesion.pelvisLockWeight, 0, 0.94);

  // 1) Dynamic Upper-Body Inclination (monotonic forward cruise inclination that eases smoothly to 0 on stop with zero backward-forward rocking)
  const leanProfileScale = clamp(profile.leanRad / 0.025, 0.78, 1.28);
  const cadenceLean = (isElder ? 0.0095 : 0.0130) * leanProfileScale * cadenceNorm * wb;
  const clampedAccel = clamp(accelBias, -1, 1);
  const zmpAccelLean = Math.max(0, clampedAccel) * 0.010 * wb;
  const cruiseGate = clamp((wb - 0.60) / 0.40, 0, 1) * clamp((cadenceNorm - 0.30) / 0.55, 0, 1);
  const stepPitchWave =
    Math.cos(stridePhase * 2 - 0.35) *
    (isElder ? 0.0016 : 0.0022) *
    gaitEnergy *
    cruiseGate *
    (1 - lockW * 0.32);
  const ikTiltTerm = activeIK.torsoTiltCorrRad * wb * clamp(cadenceNorm, 0, 1);
  const upperTiltRad = clamp(
    cadenceLean + zmpAccelLean + stepPitchWave + ikTiltTerm,
    -0.016,
    0.034,
  );

  // 2) Cadence-Coupled Pelvis Height Compensation + Grounded Foot-Plant ("脚踏实地") Constraint
  //    + Prop-Zone Ground Perspective IK-Height-Compensation:
  // Supporting-leg contact lowers pelvis along the exact 2-bone compass arc + prop-zone ground
  // perspective preset (`ik.ikHeightCompensationY`) while clamping upward bounce during foot plant
  // so characters visibly step into the floor plane instead of hovering or sliding.
  const stanceDropY = (isElder ? 1.15 : 1.55) * Math.pow(cadenceNorm, 1.15) * wb * (0.45 + 0.55 * amp);
  const rawStepWave = Math.cos(stridePhase * 2) + 0.16 * Math.sin(stridePhase * 2);
  const baseVertAmp = (isElder ? 1.45 : 2.05) * gaitEnergy;
  const downScale = 1 + 0.22 * cadenceNorm;
  const plantBounceDamp = activeIK.footPlantLocked ? 0.28 : 1.0;
  const upScale =
    clamp(1 - 0.24 * clamp(cadenceNorm - 0.45, 0, 0.85), 0.72, 1.0) *
    (1 - lockW * 0.86) *
    plantBounceDamp;
  const dynamicPelvisY =
    rawStepWave >= 0
      ? rawStepWave * baseVertAmp * downScale * (1 - lockW * 0.30)
      : rawStepWave * baseVertAmp * upScale;
  const rawPelvisHeightY = stanceDropY + dynamicPelvisY;
  const ikPelvisOffset = activeIK.ikHeightCompensationY * 0.78 + activeIK.cogFluctuationY * 0.36;
  const lockedHorizontalPelvisY =
    Math.max(stanceDropY, activeAdhesion.lockedPelvisY) + Math.max(0, dynamicPelvisY) * 0.45;
  const rawCombinedPelvisY = lerp(rawPelvisHeightY, lockedHorizontalPelvisY, lockW) + ikPelvisOffset;
  // Enforce slope-aware grounded foot-plant pelvis floor: blocks floating bounce on flat ground (>= -0.35px)
  // while permitting smooth uphill pelvis elevation when climbing bridge ramps & veranda slopes!
  const slopePelvisFloorY = Math.min(-0.35, activeIK.ikHeightCompensationY * 0.85 - 0.35);
  const pelvisHeightY = activeIK.footPlantLocked ? Math.max(slopePelvisFloorY, rawCombinedPelvisY) : rawCombinedPelvisY;

  // 3) Full Head -> Torso -> Pelvis -> Knees -> Ankles Gravitational Linkage:
  // Ankle micro-flexion & knee bend incorporate exact 2-bone IK geometry (`ik.kneeAngleRad`, `ik.ankleAngleRad`)
  const loadingPulse = clamp(Math.cos(stridePhase * 2 - 0.18) * 0.5 + 0.5, 0, 1);
  const ankleCompressY =
    stanceDropY * 0.24 +
    loadingPulse * (isElder ? 0.65 : 0.95) * gaitEnergy * cadenceFactor +
    activeAdhesion.ankleAbsorbDy * 0.72 +
    Math.max(0, activeIK.ikHeightCompensationY) * 0.18;
  const ikKneeNorm = clamp(activeIK.kneeAngleRad / 0.85, 0, 1);
  const kneeFlex = clamp(
    (0.18 * cadenceNorm + 0.56 * loadingPulse * cadenceFactor + lockW * 0.14) * wb * (0.4 + 0.6 * amp) +
      ikKneeNorm * 0.24,
    0,
    1,
  );

  // Spinal damping carries upper torso smoothly along the IK-Height-Compensated grounded pelvis trajectory
  const torsoStepWave = Math.cos((stridePhase - 0.16) * 2) + 0.14 * Math.sin((stridePhase - 0.16) * 2);
  const dynamicTorsoY =
    (torsoStepWave >= 0 ? torsoStepWave * downScale * (1 - lockW * 0.28) : torsoStepWave * upScale) * baseVertAmp * 0.84;
  const rawTorsoHeightY =
    lerp(stanceDropY * 0.96 + dynamicTorsoY, lockedHorizontalPelvisY * 0.94, lockW * 0.78) +
    ikPelvisOffset * 0.92;
  const torsoHeightY = activeIK.footPlantLocked
    ? Math.max(slopePelvisFloorY * 0.92 - 0.05, rawTorsoHeightY)
    : rawTorsoHeightY;

  // Vestibulo-ocular stabilization keeps head horizon calm while riding the IK-Height-Compensated pelvis
  const headStepWave = Math.cos((stridePhase - 0.26) * 2) + 0.10 * Math.sin((stridePhase - 0.26) * 2);
  const dynamicHeadY =
    (headStepWave >= 0 ? headStepWave * downScale * (1 - lockW * 0.32) : headStepWave * upScale) * baseVertAmp * 0.54;
  const rawHeadHeightY =
    lerp(stanceDropY * 0.88 + dynamicHeadY, lockedHorizontalPelvisY * 0.86, lockW * 0.72) +
    ikPelvisOffset * 0.78;
  const headHeightY = activeIK.footPlantLocked
    ? Math.max(slopePelvisFloorY * 0.78 - 0.1, rawHeadHeightY)
    : rawHeadHeightY;

  // Ground Reaction Force (GRF) load factor reinforced by foot-ground adhesion & IK-Height-Compensation
  const grfWave = Math.cos(stridePhase * 2 - 0.14) + 0.18 * Math.sin(stridePhase * 2 - 0.14);
  const baseGrf =
    1.0 + (grfWave * 0.17 + 0.045 * cadenceNorm) * gaitEnergy * (0.65 + 0.35 * cadenceNorm);
  const ikLoadBoost = 1.0 + clamp(Math.max(0, activeIK.ikHeightCompensationY) * 0.032, 0, 0.12);
  const groundLoad = clamp(
    baseGrf * (0.55 + 0.45 * activeAdhesion.weightBearingLoad) * ikLoadBoost,
    0.84,
    1.34,
  );

  out.stepFreqHz = freq;
  out.cadenceNorm = cadenceNorm;
  out.upperTiltRad = upperTiltRad;
  out.stanceDropY = stanceDropY;
  out.pelvisHeightY = pelvisHeightY;
  out.torsoHeightY = torsoHeightY;
  out.headHeightY = headHeightY;
  out.kneeFlex = kneeFlex;
  out.ankleCompressY = ankleCompressY;
  out.ankleFlexRad = clamp(activeAdhesion.ankleFlexRad + activeIK.ankleAngleRad * 0.55, -0.052, 0.056);
  out.pelvisLockWeight = lockW;
  out.adhesionActive = activeAdhesion.active;
  out.groundLoad = groundLoad;
  out.lastStridePhase = stridePhase;
  if (activeIK !== out.ik) {
    Object.assign(out.ik, activeIK);
  }
  return out;
}

/**
 * Steps the live cadence-coupled CoG Sway-Compensation + Real-Time Pelvis–Foot 2-Bone IK state.
 * Pins the supporting foot in world space on every foot strike, measures real-time hip-to-foot
 * displacement `(plantedFootWorldX - worldX) * facing`, solves 2-bone analytical IK, and
 * critically filters Head -> Torso -> Pelvis -> Knee -> Ankle linkage with zero pops.
 */
export function stepCharCogCompensation(
  cog: CharCogCompensationState,
  anim: NpcAnimState,
  cid: string,
  dt: number,
  worldX?: number,
  groundY?: number,
  sampleGround?: (footWorldX: number) => GroundPerspectiveSample,
): void {
  const safeDt = clamp(dt, 0.0001, 0.05);
  const wb = clamp(anim.walkBlend, 0, 1);
  const amp = clamp(anim.strideAmp, 0, 1);
  const profile = getCharRigProfile(cid);
  const isElder = Boolean(profile.isElder);
  const wx = worldX ?? anim.lastX;
  const centerSample = sampleGround ? sampleGround(wx) : null;
  const gy = groundY ?? centerSample?.groundY ?? anim.lastY;
  const facing: 1 | -1 = anim.facing >= 0 ? 1 : -1;

  // Measure real-time cadence in steps/sec (1 step = PI radians of stridePhase)
  const prevStepHalf = Math.floor(cog.lastStridePhase / Math.PI);
  const curStepHalf = Math.floor(anim.stridePhase / Math.PI);
  const stepCrossed = curStepHalf !== prevStepHalf;
  const rawDeltaPhase = clamp(anim.stridePhase - cog.lastStridePhase, 0, 1.2);
  cog.lastStridePhase = anim.stridePhase;
  const phaseFreqHz = rawDeltaPhase / (Math.PI * safeDt);
  const speedFreqHz = anim.speed > 4 ? (anim.speed / Math.max(24, profile.strideLen * 0.5)) * wb : 0;

  const instFreqHz =
    wb <= 0.02
      ? 0
      : rawDeltaPhase > 1e-4
        ? clamp(phaseFreqHz, 0, 4.5)
        : clamp(speedFreqHz, 0, 4.5);

  const freqRate = instFreqHz > cog.stepFreqHz ? 9.5 : 7.5;
  cog.stepFreqHz = lerp(cog.stepFreqHz, instFreqHz, 1 - Math.exp(-freqRate * safeDt));
  if (wb <= 0.01 && cog.stepFreqHz < 0.015) {
    cog.stepFreqHz = 0;
  }

  // Real-time world-space foot-landing detection ("脚踏实地") + prop-zone ground perspective sampling:
  // Pins `plantedFootWorldX` ahead at every heel-strike half-step (`stepCrossed`), queries the exact
  // ground perspective preset at the landing foot coordinate, and holds it locked in world space while
  // the pelvis translates over the planted foot from +lead -> 0 -> -trail!
  const ik = cog.ik;
  const gait = anim.gait;
  const stanceLeg: CharSupportLeg = gait ? gait.supportLeg : wb > 0.05 ? 'double' : 'none';
  const leadLegCoordX = gait
    ? stanceLeg === 'left'
      ? gait.legs.left.x
      : stanceLeg === 'right'
        ? gait.legs.right.x
        : (curStepHalf & 1) === 0
          ? gait.legs.left.x
          : gait.legs.right.x
    : 0;
  const maxReachX = isElder ? 15.5 : 19.0;
  const strideSpanPx = clamp(profile.strideLen * 0.145, 11, 18.5) * (isElder ? 0.78 : 1.0);

  let footSample: GroundPerspectiveSample | null = centerSample;

  if (wb <= 0.01 || stanceLeg === 'none') {
    ik.hasPin = false;
    ik.lastStanceLeg = 'none';
    ik.plantedFootWorldX = wx;
    ik.plantedFootWorldY = centerSample ? centerSample.groundY : gy;
    footSample = centerSample;
  } else {
    const pinDist = Math.abs(ik.plantedFootWorldX - wx);
    if (!ik.hasPin || stepCrossed || pinDist > maxReachX * 2.2) {
      // Pin newly landed supporting foot ahead at its true heel-strike landing coordinate on the scene floor
      const leadSpan = clamp(strideSpanPx * (0.45 + 0.55 * amp) * wb, 4.0, maxReachX);
      ik.plantedFootWorldX = wx + facing * leadSpan;
      footSample = sampleGround ? sampleGround(ik.plantedFootWorldX) : centerSample;
      ik.plantedFootWorldY = footSample ? footSample.groundY : gy;
      ik.hasPin = true;
    } else {
      footSample = sampleGround ? sampleGround(ik.plantedFootWorldX) : centerSample;
      const targetFootY = footSample ? footSample.groundY : gy;
      ik.plantedFootWorldY = lerp(ik.plantedFootWorldY, targetFootY, 1 - Math.exp(-18.0 * safeDt));
    }
    ik.lastStanceLeg = stanceLeg;
  }

  const centerGroundY = centerSample ? centerSample.groundY : gy;
  const footGroundY = footSample ? footSample.groundY : ik.plantedFootWorldY;
  const footGroundDeltaY = footSample && centerSample ? footSample.groundY - centerGroundY : 0;
  const perspectiveSinkPx = footSample?.perspectiveSinkPx ?? 0;
  const slopeDyPerPx = footSample?.slopeDyPerPx ?? 0;
  const surfaceCompressPx = footSample?.surfaceCompressPx ?? 0.4;

  const worldHipToFootDx = ik.hasPin ? (ik.plantedFootWorldX - wx) * facing : leadLegCoordX;
  // Blend real-time world-space pinned foot offset with phase-synchronized stance coord for rock-solid anti-slip IK
  const blendedHipToFootDx = ik.hasPin
    ? clamp(worldHipToFootDx * 0.68 + leadLegCoordX * 0.32, -maxReachX, maxReachX)
    : leadLegCoordX;

  const targetIK = solveFootPelvisIK({
    hipToFootDx: blendedHipToFootDx,
    stanceFootCoordX: leadLegCoordX,
    stanceLeg,
    walkBlend: wb,
    strideAmp: amp,
    adhesionWeight: gait?.adhesion.adhesionWeight ?? 0,
    isElder,
    plantedFootWorldX: ik.plantedFootWorldX,
    plantedFootWorldY: ik.plantedFootWorldY,
    footGroundY,
    footGroundDeltaY,
    perspectiveSinkPx,
    slopeDyPerPx,
    surfaceCompressPx,
  });

  const target = evaluateCharCogCompensation(
    anim.stridePhase,
    cog.stepFreqHz,
    wb,
    amp,
    cid,
    anim.accelBias ?? 0,
    undefined,
    gait?.adhesion,
    targetIK,
  );

  // Pelvis/ankle/knee/IK respond crisply to ground contact; torso & head carry realistic spinal inertia
  const lowerAlpha = 1 - Math.exp(-16.0 * safeDt);
  const ikAlpha = 1 - Math.exp(-18.5 * safeDt);
  const upperAlpha = 1 - Math.exp(-12.5 * safeDt);
  const tiltAlpha = 1 - Math.exp(-11.0 * safeDt);

  cog.cadenceNorm = lerp(cog.cadenceNorm, target.cadenceNorm, lowerAlpha);
  cog.upperTiltRad = lerp(cog.upperTiltRad, target.upperTiltRad, tiltAlpha);
  cog.stanceDropY = lerp(cog.stanceDropY, target.stanceDropY, lowerAlpha);
  cog.pelvisHeightY = lerp(cog.pelvisHeightY, target.pelvisHeightY, lowerAlpha);
  cog.torsoHeightY = lerp(cog.torsoHeightY, target.torsoHeightY, upperAlpha);
  cog.headHeightY = lerp(cog.headHeightY, target.headHeightY, upperAlpha);
  cog.kneeFlex = lerp(cog.kneeFlex, target.kneeFlex, lowerAlpha);
  cog.ankleCompressY = lerp(cog.ankleCompressY, target.ankleCompressY, lowerAlpha);
  cog.ankleFlexRad = lerp(cog.ankleFlexRad, target.ankleFlexRad, lowerAlpha);
  cog.pelvisLockWeight = lerp(cog.pelvisLockWeight, target.pelvisLockWeight, lowerAlpha);
  cog.adhesionActive = target.adhesionActive;
  cog.groundLoad = lerp(cog.groundLoad, target.groundLoad, lowerAlpha);

  // Filter live 2-bone Pelvis–Foot IK & Grounded Foot-Plant state cleanly (zero frame-to-frame pops)
  ik.active = targetIK.active;
  ik.stanceLeg = targetIK.stanceLeg;
  ik.thighLen = targetIK.thighLen;
  ik.shinLen = targetIK.shinLen;
  ik.footGroundY = lerp(ik.footGroundY || footGroundY, targetIK.footGroundY, ikAlpha);
  ik.footGroundDeltaY = lerp(ik.footGroundDeltaY, targetIK.footGroundDeltaY, ikAlpha);
  ik.perspectiveSinkPx = lerp(ik.perspectiveSinkPx, targetIK.perspectiveSinkPx, lowerAlpha);
  ik.groundSlopeRad = lerp(ik.groundSlopeRad, targetIK.groundSlopeRad, tiltAlpha);
  ik.ikHeightCompensationY = lerp(ik.ikHeightCompensationY, targetIK.ikHeightCompensationY, ikAlpha);
  ik.soleGroundLockPx = lerp(ik.soleGroundLockPx, targetIK.soleGroundLockPx, lowerAlpha);
  ik.footPlantLocked = targetIK.footPlantLocked;
  ik.ikBlend = lerp(ik.ikBlend, targetIK.ikBlend, ikAlpha);
  ik.hipToFootDx = lerp(ik.hipToFootDx, targetIK.hipToFootDx, ikAlpha);
  ik.kneeAngleRad = lerp(ik.kneeAngleRad, targetIK.kneeAngleRad, ikAlpha);
  ik.hipAngleRad = lerp(ik.hipAngleRad, targetIK.hipAngleRad, ikAlpha);
  ik.ankleAngleRad = lerp(ik.ankleAngleRad, targetIK.ankleAngleRad, ikAlpha);
  ik.pelvisDropY = lerp(ik.pelvisDropY, targetIK.pelvisDropY, ikAlpha);
  ik.cogFluctuationY = lerp(ik.cogFluctuationY, targetIK.cogFluctuationY, ikAlpha);
  ik.pelvisCorrX = lerp(ik.pelvisCorrX, targetIK.pelvisCorrX, ikAlpha);
  ik.torsoTiltCorrRad = lerp(ik.torsoTiltCorrRad, targetIK.torsoTiltCorrRad, tiltAlpha);
  ik.footPinErrorPx = lerp(ik.footPinErrorPx, targetIK.footPinErrorPx, ikAlpha);

  // Snap negligible residuals cleanly to rest when idle while preserving smooth prop-zone floor seating
  if (wb <= 0.005 && Math.abs(anim.accelBias ?? 0) <= 0.01 && cog.stepFreqHz === 0) {
    if (Math.abs(cog.upperTiltRad) < 1e-4) cog.upperTiltRad = 0;
    if (Math.abs(cog.stanceDropY) < 1e-3) cog.stanceDropY = 0;
    if (Math.abs(cog.pelvisHeightY) < 1e-3) cog.pelvisHeightY = 0;
    if (Math.abs(cog.torsoHeightY) < 1e-3) cog.torsoHeightY = 0;
    if (Math.abs(cog.headHeightY) < 1e-3) cog.headHeightY = 0;
    if (Math.abs(cog.kneeFlex) < 1e-3) cog.kneeFlex = 0;
    if (Math.abs(cog.ankleCompressY) < 1e-3) cog.ankleCompressY = 0;
    if (Math.abs(cog.ankleFlexRad) < 1e-4) cog.ankleFlexRad = 0;
    if (Math.abs(cog.pelvisLockWeight) < 1e-3) cog.pelvisLockWeight = 0;
    cog.adhesionActive = false;
    if (Math.abs(cog.groundLoad - 1.0) < 1e-3) cog.groundLoad = 1.0;
    if (ik.ikBlend < 1e-3) {
      const preservedSoleLock = ik.soleGroundLockPx;
      const preservedPerspSink = ik.perspectiveSinkPx;
      const preservedIkComp = ik.ikHeightCompensationY;
      resetCharFootPelvisIK(ik, wx, centerGroundY);
      ik.soleGroundLockPx = Math.abs(preservedSoleLock) < 1e-3 ? 0 : preservedSoleLock;
      ik.perspectiveSinkPx = Math.abs(preservedPerspSink) < 1e-3 ? 0 : preservedPerspSink;
      ik.ikHeightCompensationY = Math.abs(preservedIkComp) < 1e-3 ? 0 : preservedIkComp;
    }
  }
}

/**
 * Returns archetype-specific physiological cervical & shoulder-girdle range limits.
 * Elders have slightly tighter cervical range and recruit a higher proportion of shoulder rotation.
 */
export function getCharHeadShoulderLimits(cid: string): CharHeadShoulderLimits {
  const profile = getCharRigProfile(cid);
  const maxNeckYawRad = profile.isElder ? 0.34 : 0.42;
  return {
    maxNeckYawRad,
    maxNeckTiltRad: profile.isElder ? 0.042 : 0.052,
    maxNeckShearX: profile.isElder ? 0.90 : 1.10,
    shoulderCoupling: profile.isElder ? 0.34 : 0.26,
    maxShoulderYawRad: maxNeckYawRad * 0.48,
    maxShoulderRollRad: profile.isElder ? 0.020 : 0.024,
  };
}

export function createCharHeadShoulderConstraintState(cid: string): CharHeadShoulderConstraintState {
  return {
    desiredHeadYaw: 0,
    headYaw: 0,
    shoulderYaw: 0,
    shoulderRoll: 0,
    neckYaw: 0,
    neckTilt: 0,
    neckShearX: 0,
    clamped: false,
    limits: getCharHeadShoulderLimits(cid),
  };
}

export function resetCharHeadShoulderConstraint(state: CharHeadShoulderConstraintState): void {
  state.desiredHeadYaw = 0;
  state.headYaw = 0;
  state.shoulderYaw = 0;
  state.shoulderRoll = 0;
  state.neckYaw = 0;
  state.neckTilt = 0;
  state.neckShearX = 0;
  state.clamped = false;
}

/**
 * Solves the anatomical Head–Shoulder Skeletal Constraint for one tick:
 * 1. Recruits subtle coupled shoulder rotation (yaw + roll) in the direction of head turn,
 *    with enhanced follow-through during idle `head-turn` micro-actions and cervical overflow.
 * 2. Strictly clamps relative cervical yaw (`headYaw - shoulderYaw`) and relative cervical tilt
 *    (`headTilt - shoulderRoll`) within physiological limits so the neck never over-twists.
 */
export function solveHeadShoulderConstraint(
  state: CharHeadShoulderConstraintState,
  desiredHeadYaw: number,
  desiredHeadTilt: number,
  idleHeadTurnWeight: number,
  dt: number,
): void {
  const safeDt = clamp(dt, 0.0001, 0.05);
  const lim = state.limits;
  const idleTurnAmt = clamp(idleHeadTurnWeight, 0, 1);

  // Coupled shoulder recruitment: baseline anatomical synergy + idle head-turn follow-through
  const effectiveCoupling = lim.shoulderCoupling + 0.10 * idleTurnAmt;
  let targetShoulderYaw = desiredHeadYaw * effectiveCoupling;

  // Overflow recruitment: if desired head yaw exceeds cervical range, shoulders rotate slightly further to share load
  const excessYaw = desiredHeadYaw - targetShoulderYaw;
  if (Math.abs(excessYaw) > lim.maxNeckYawRad) {
    const overflow = Math.sign(excessYaw) * (Math.abs(excessYaw) - lim.maxNeckYawRad);
    targetShoulderYaw += overflow * 0.55;
  }
  targetShoulderYaw = clamp(targetShoulderYaw, -lim.maxShoulderYawRad, lim.maxShoulderYawRad);

  // Subtle clavicular/shoulder roll feedback follows shoulder yaw direction smoothly
  const targetShoulderRoll = clamp(
    targetShoulderYaw * 0.16,
    -lim.maxShoulderRollRad,
    lim.maxShoulderRollRad,
  );

  // Phase-lagged first-order shoulder response so head leads naturally and shoulders follow cleanly
  const shoulderAlpha = 1 - Math.exp(-10.5 * safeDt);
  state.shoulderYaw = lerp(state.shoulderYaw, targetShoulderYaw, shoulderAlpha);
  state.shoulderRoll = lerp(state.shoulderRoll, targetShoulderRoll, shoulderAlpha);

  // Enforce strict physiological cervical yaw clamp: |neckYaw| <= maxNeckYawRad
  const rawNeckYaw = desiredHeadYaw - state.shoulderYaw;
  const clampedNeckYaw = clamp(rawNeckYaw, -lim.maxNeckYawRad, lim.maxNeckYawRad);
  const yawClamped = Math.abs(rawNeckYaw - clampedNeckYaw) > 1e-5;

  // Enforce strict physiological cervical tilt clamp: |neckTilt| <= maxNeckTiltRad
  const rawNeckTilt = desiredHeadTilt - state.shoulderRoll;
  const clampedNeckTilt = clamp(rawNeckTilt, -lim.maxNeckTiltRad, lim.maxNeckTiltRad);
  const tiltClamped = Math.abs(rawNeckTilt - clampedNeckTilt) > 1e-5;

  state.desiredHeadYaw = desiredHeadYaw;
  state.neckYaw = clampedNeckYaw;
  state.headYaw = state.shoulderYaw + clampedNeckYaw;
  state.neckTilt = clampedNeckTilt;
  state.clamped = yawClamped || tiltClamped;
}

export function createCharGazeTrackState(): CharGazeTrackState {
  return {
    targetKind: 'none',
    targetId: '',
    targetX: 0,
    targetY: 0,
    active: false,
    weight: 0,
    desiredYaw: 0,
    desiredPitch: 0,
    headYaw: 0,
    headYawVel: 0,
    headPitch: 0,
    headPitchVel: 0,
    eyeYaw: 0,
    eyeYawVel: 0,
    eyePitch: 0,
    eyePitchVel: 0,
    eyeOffsetX: 0,
    eyeOffsetY: 0,
    dwellTimer: 0,
    releaseGrace: 0,
    manualKind: 'none',
    manualId: '',
    manualHoldLeft: 0,
  };
}

export function resetCharGazeTrack(gaze: CharGazeTrackState): void {
  gaze.targetKind = 'none';
  gaze.targetId = '';
  gaze.targetX = 0;
  gaze.targetY = 0;
  gaze.active = false;
  gaze.weight = 0;
  gaze.desiredYaw = 0;
  gaze.desiredPitch = 0;
  gaze.headYaw = 0;
  gaze.headYawVel = 0;
  gaze.headPitch = 0;
  gaze.headPitchVel = 0;
  gaze.eyeYaw = 0;
  gaze.eyeYawVel = 0;
  gaze.eyePitch = 0;
  gaze.eyePitchVel = 0;
  gaze.eyeOffsetX = 0;
  gaze.eyeOffsetY = 0;
  gaze.dwellTimer = 0;
  gaze.releaseGrace = 0;
  gaze.manualKind = 'none';
  gaze.manualId = '';
  gaze.manualHoldLeft = 0;
}

/**
 * Advances the two-bone Eye-Leads-Head gaze tracker for one tick:
 * - Eyes execute a fast critically damped saccade toward the residual target angle (`desired - head`),
 *   naturally relaxing via vestibulo-ocular reflex (VOR) as the head rotates toward the target.
 * - Head follows smoothly within physiological cervical limits (`maxNeckYawRad`, `maxHeadPitchRad`).
 * - When `gaze.active` becomes false, both eye and head bones perform a smooth, damped reset rotation back to (0, 0).
 */
export function stepCharGazeTrack(
  gaze: CharGazeTrackState,
  cid: string,
  dt: number,
  opts: {
    spirit: boolean;
    reducedMotion: boolean;
    suppressWeight?: number;
  },
): void {
  if (opts.reducedMotion) {
    resetCharGazeTrack(gaze);
    return;
  }
  if (opts.spirit) {
    return;
  }

  const safeDt = clamp(dt, 0.0001, 0.05);
  const profile = getCharRigProfile(cid);
  const limits = getCharHeadShoulderLimits(cid);
  const massFactor = profile.isElder ? 0.84 : 1.0;
  const suppress = clamp(1 - (opts.suppressWeight ?? 0), 0, 1);

  const targetWeight = gaze.active ? suppress : 0;
  const weightRate = gaze.active ? 7.5 : 4.8;
  gaze.weight = lerp(gaze.weight, targetWeight, 1 - Math.exp(-weightRate * safeDt));
  if (!gaze.active && gaze.weight < 0.003) gaze.weight = 0;

  const maxHeadYaw = limits.maxNeckYawRad;
  const maxHeadPitch = profile.isElder ? 0.20 : 0.24;
  const maxEyeYaw = 0.26;
  const maxEyePitch = 0.18;

  // Target total gaze angles (zero when disengaged -> triggers smooth reset rotation!)
  const goalTotalYaw = gaze.active ? clamp(gaze.desiredYaw, -0.62, 0.62) * suppress : 0;
  const goalTotalPitch = gaze.active ? clamp(gaze.desiredPitch, -0.38, 0.42) * suppress : 0;

  // Head absorbs ~62% of horizontal yaw and ~55% of vertical pitch (strictly within cervical bounds)
  const targetHeadYaw = clamp(goalTotalYaw * 0.62, -maxHeadYaw, maxHeadYaw);
  const targetHeadPitch = clamp(goalTotalPitch * 0.55, -maxHeadPitch, maxHeadPitch);

  // Critically damped head gaze rotation (zeta = 1.0) so gaze acquisition and return-to-neutral never overshoot
  const headOmega = (gaze.active ? 8.8 : 6.4) * massFactor;
  const headZeta = 1.0;

  const headYawCh: CharSpringChannel = { value: gaze.headYaw, vel: gaze.headYawVel };
  const headPitchCh: CharSpringChannel = { value: gaze.headPitch, vel: gaze.headPitchVel };
  stepDampedSpring(headYawCh, targetHeadYaw, headOmega, headZeta, safeDt, -maxHeadYaw, maxHeadYaw);
  stepDampedSpring(headPitchCh, targetHeadPitch, headOmega, headZeta, safeDt, -maxHeadPitch, maxHeadPitch);
  gaze.headYaw = headYawCh.value;
  gaze.headYawVel = headYawCh.vel;
  gaze.headPitch = headPitchCh.value;
  gaze.headPitchVel = headPitchCh.vel;

  // Eye bone tracks residual gaze angle (fast saccade leads head, then settles via VOR as head arrives)
  const targetEyeYaw = gaze.active
    ? clamp(goalTotalYaw - gaze.headYaw, -maxEyeYaw, maxEyeYaw)
    : 0;
  const targetEyePitch = gaze.active
    ? clamp(goalTotalPitch - gaze.headPitch, -maxEyePitch, maxEyePitch)
    : 0;

  const eyeOmega = gaze.active ? 20.5 : 13.5;
  const eyeZeta = 0.92;
  const eyeYawCh: CharSpringChannel = { value: gaze.eyeYaw, vel: gaze.eyeYawVel };
  const eyePitchCh: CharSpringChannel = { value: gaze.eyePitch, vel: gaze.eyePitchVel };
  stepDampedSpring(eyeYawCh, targetEyeYaw, eyeOmega, eyeZeta, safeDt, -maxEyeYaw, maxEyeYaw);
  stepDampedSpring(eyePitchCh, targetEyePitch, eyeOmega, eyeZeta, safeDt, -maxEyePitch, maxEyePitch);
  gaze.eyeYaw = eyeYawCh.value;
  gaze.eyeYawVel = eyeYawCh.vel;
  gaze.eyePitch = eyePitchCh.value;
  gaze.eyePitchVel = eyePitchCh.vel;

  // Clean zero-snap floor only after smooth damped reset has fully settled
  if (!gaze.active) {
    if (Math.abs(gaze.headYaw) < 1e-4 && Math.abs(gaze.headYawVel) < 1e-3) {
      gaze.headYaw = 0;
      gaze.headYawVel = 0;
    }
    if (Math.abs(gaze.headPitch) < 1e-4 && Math.abs(gaze.headPitchVel) < 1e-3) {
      gaze.headPitch = 0;
      gaze.headPitchVel = 0;
    }
    if (Math.abs(gaze.eyeYaw) < 1e-4 && Math.abs(gaze.eyeYawVel) < 1e-3) {
      gaze.eyeYaw = 0;
      gaze.eyeYawVel = 0;
    }
    if (Math.abs(gaze.eyePitch) < 1e-4 && Math.abs(gaze.eyePitchVel) < 1e-3) {
      gaze.eyePitch = 0;
      gaze.eyePitchVel = 0;
    }
  }

  // Calibrated subtle ocular bone offsets (px) for delicate eye-axis catchlight & inspection
  gaze.eyeOffsetX = gaze.eyeYaw * 4.2;
  gaze.eyeOffsetY = gaze.eyePitch * 3.4;
}

function stepDampedSpring(
  ch: CharSpringChannel,
  target: number,
  omega: number,
  zeta: number,
  dt: number,
  minVal: number,
  maxVal: number,
): void {
  const safeDt = clamp(dt, 0.0001, 0.05);
  const steps = safeDt > 0.02 ? 2 : 1;
  const h = safeDt / steps;
  const k = omega * omega;
  const c = 2 * zeta * omega;
  for (let i = 0; i < steps; i++) {
    const accel = (target - ch.value) * k - ch.vel * c;
    ch.vel += accel * h;
    ch.value += ch.vel * h;
  }
  if (ch.value < minVal) {
    ch.value = minVal;
    if (ch.vel < 0) ch.vel = 0;
  } else if (ch.value > maxVal) {
    ch.value = maxVal;
    if (ch.vel > 0) ch.vel = 0;
  }
}

/**
 * Requests a grounded 3-phase turn toward `desiredFacing` with facing hysteresis so
 * characters never cardboard-flip or flicker rapidly across a horizontal boundary.
 */
export function requestCharFacing(
  anim: NpcAnimState,
  desiredFacing: 1 | -1,
  opts: { urgent?: boolean; reducedMotion?: boolean } = {},
): void {
  anim.facing = desiredFacing;
  const turn = anim.turn;
  if (!turn) {
    anim.facingVisual = desiredFacing;
    return;
  }
  if (opts.reducedMotion) {
    turn.visualFacing = desiredFacing;
    turn.targetFacing = desiredFacing;
    turn.phase = 'none';
    turn.t = 0;
    turn.impulse = 0;
    anim.facingVisual = desiredFacing;
    return;
  }
  if (desiredFacing === turn.targetFacing && turn.phase !== 'none') return;
  if (desiredFacing === turn.visualFacing && turn.phase === 'none') {
    turn.targetFacing = desiredFacing;
    return;
  }
  // Hysteresis prevents noisy back-and-forth facing chatter unless urgent (walking / close startle)
  if (!opts.urgent && turn.cooldown > 0 && turn.phase === 'none') {
    return;
  }
  turn.targetFacing = desiredFacing;
  if (turn.visualFacing !== desiredFacing) {
    turn.phase = 'anticipate';
    turn.t = 0;
  }
}

/**
 * Advances the 3-phase grounded head-leads-body turn pivot, clause-paced speech phrasing,
 * unified priority pose blender, and 2nd-order critically damped anatomical spring rig.
 */
export function stepCharKinematics(
  anim: NpcAnimState,
  cid: string,
  dt: number,
  opts: {
    spirit: boolean;
    reducedMotion: boolean;
    isActiveSpeaker: boolean;
    isTalkingNow: boolean;
    dialogue: string;
    dialogueShown: number;
    react?: { t: number; kind: 'alert' | 'causal' | 'move' | 'shout'; focusX: number; dirX: number };
    breezeX: number;
    breezeTurb: number;
    breezeFlutter: number;
    breezeGust: number;
    /** Optional live world-space coordinates for real-time 2-bone Pelvis–Foot IK contact pinning */
    worldX?: number;
    groundY?: number;
    /** Optional prop-zone ground perspective sampler evaluated at the planted foot landing coordinate */
    sampleGround?: (footWorldX: number) => GroundPerspectiveSample;
    /** Exact world X coordinate of the sound/actuation source triggering startle gaze lock */
    alertSourceX?: number;
  },
): void {
  const turn = anim.turn;
  const kin = anim.kinematics;
  const sp = anim.speech;
  const phys = anim.physiology;
  const gait = anim.gait;
  const hs = anim.headShoulder;
  const gaze = anim.gaze;
  const profile = getCharRigProfile(cid);

  if (opts.reducedMotion) {
    turn.visualFacing = anim.facing;
    turn.targetFacing = anim.facing;
    turn.phase = 'none';
    turn.t = 0;
    turn.impulse = 0;
    turn.pivotOffsetX = 0;
    turn.shoulderLagPx = 0;
    turn.crossWindow = 0;
    anim.facingVisual = anim.facing;
    if (anim.reach) {
      resetCharInteractReach(anim.reach);
    }
    const channels: CharSpringChannel[] = [
      kin.hipDrop,
      kin.spineBend,
      kin.headNod,
      kin.headTilt,
      kin.headShiftX,
      kin.shoulderShiftX,
      kin.shoulderTight,
      kin.shoulderRiseY,
      kin.chestExpand,
      kin.propAngle,
      kin.hairAngle,
    ];
    for (let i = 0; i < channels.length; i++) {
      channels[i].value = 0;
      channels[i].vel = 0;
    }
    sp.phraseWeight = 0;
    sp.emphasisPulse = 0;
    sp.pauseHold = 0;
    if (phys) {
      phys.arousal = 0;
      phys.bpm = phys.baseBpm;
      phys.breathWave = 0;
      phys.clavicleWave = 0;
      phys.cardiacPulse = 0;
      phys.torsoLiftY = 0;
      phys.chestExpand = 0;
    }
    if (gait) {
      resetCharGaitRig(gait);
    }
    if (anim.cogComp) {
      resetCharCogCompensation(anim.cogComp, anim.stridePhase);
    }
    if (hs) {
      resetCharHeadShoulderConstraint(hs);
    }
    if (gaze) {
      resetCharGazeTrack(gaze);
    }
    anim.startleRecoil = 0;
    anim.startleHemResidual = 0;
    anim.idlePerlinTorsoX = 0;
    anim.idlePerlinHeadY = 0;
    anim.idlePerlinBreathMod = 0;
    return;
  }

  // Freeze exact kinematic, gait & cardiorespiratory state cleanly in Spirit Realm (time stopped)
  if (opts.spirit) {
    return;
  }

  const safeDt = clamp(dt, 0.0001, 0.05);
  const wb = clamp(anim.walkBlend, 0, 1);
  const amp = clamp(anim.strideAmp, 0, 1);
  const idleFactor = 1 - wb * 0.88;

  // 0. Step heartbeat-coupled cardiorespiratory physiology (live BPM -> continuous breath phase -> subtle torso lift)
  if (phys) {
    const expr = anim.expression;
    const shadowTension =
      expr && (expr.kind === 'wary' || expr.kind === 'uneasy')
        ? clamp(expr.blend * (expr.kind === 'uneasy' ? 0.58 : 0.40) + expr.shadowFactor * 0.16, 0, 0.72)
        : clamp((expr?.shadowFactor ?? 0) * 0.18, 0, 0.22);
    const reactTension =
      opts.react && opts.react.t < 0.85
        ? (opts.react.kind === 'causal' || opts.react.kind === 'shout' ? 0.85 : 0.62) * (1 - opts.react.t * 0.6)
        : 0;
    const overrideTension =
      anim.micro.overrideKind === 'startle-recoil' || anim.micro.overrideKind === 'startle-freeze'
        ? anim.micro.overrideWeight * 0.92
        : anim.micro.overrideKind === 'dialogue-shout'
          ? anim.micro.overrideWeight * 0.48
          : 0;
    const speechTension = clamp(anim.talkEnergy, 0, 1) * 0.22;
    const exertionTension = clamp(anim.momentum, 0, 1) * 0.36;

    const targetArousal = clamp(
      Math.max(shadowTension, reactTension, overrideTension) + speechTension * 0.45 + exertionTension * 0.65,
      0,
      1,
    );
    // Authentic autonomic dynamics: sympathetic surge rises briskly, parasympathetic recovery settles calmly
    const arousalRate = targetArousal > phys.arousal ? 3.8 : 0.45;
    phys.arousal = lerp(phys.arousal, targetArousal, 1 - Math.exp(-arousalRate * safeDt));

    // Respiratory sinus arrhythmia + multi-octave Perlin non-linear inter-breath variation
    // so standing breaths never tick on a uniform linear timer!
    const noiseT = (anim.idlePerlinClock ?? 0) > 0 ? anim.idlePerlinClock : phys.breathPhase * 4.8;
    const idlePerlin = sampleCharIdlePerlinOffset(noiseT, anim.idleSeed, phys.breathWave);
    const hrvOffset =
      Math.sin(phys.breathPhase * TAU) * 1.9 +
      idlePerlin.breathRateMod * 2.2 +
      Math.cos(anim.idleSeed + phys.breathPhase * TAU * 0.5) * 0.75;
    const targetBpm = clamp(phys.baseBpm + phys.arousal * 36 + hrvOffset, 56, 122);
    phys.bpm = lerp(phys.bpm, targetBpm, 1 - Math.exp(-2.6 * safeDt));

    const heartHz = phys.bpm / 60;
    // Physiological coupling: ~5.25 heartbeats per calm breath (~4.5..5.2s/cycle), modulated non-linearly by Perlin noise
    const beatsPerBreath = lerp(5.25, 3.55, phys.arousal);
    const rateMod = 1 + idlePerlin.breathRateMod * 0.16 * (1 - phys.arousal * 0.45);
    const breathHz = (heartHz / beatsPerBreath) * clamp(rateMod, 0.82, 1.20);

    phys.heartPhase = posMod(phys.heartPhase + heartHz * safeDt, 1);
    phys.breathPhase = posMod(phys.breathPhase + breathHz * safeDt, 1);
    phys.breathWave = sampleCardioBreathCurve(phys.breathPhase, phys.arousal);
    phys.clavicleWave = sampleCardioBreathCurve(phys.breathPhase - 0.062, phys.arousal);
    phys.cardiacPulse = sampleCardiacPulse(phys.heartPhase);

    // Asymmetric human tidal breathing modulated by non-linear Perlin depth swells (occasional fuller sigh-like breath
    // & calmer shallow rest), clamped cleanly within natural human ribcage bounds!
    const perlinDepthMult = clamp(1 + (idlePerlin.breathDepthMod * 0.65 + (anim.idlePerlinBreathMod ?? 0) * 0.35) * 0.16, 0.84, 1.18);
    const breathDepthScale =
      (1 - wb * 0.42) *
      (1 - (expr && (expr.kind === 'wary' || expr.kind === 'uneasy') ? expr.blend * 0.18 : 0)) *
      (1 + phys.arousal * 0.20) *
      perlinDepthMult;
    const inhale01 = clamp((phys.breathWave + 0.85) / 1.85, 0, 1);
    const baseAmpPx = clamp(profile.breathAmp * 1.05, 0.72, 1.00);
    const cardiacAmp = phys.arousal > 0.45 ? (phys.cardiacPulse - 0.16) * (phys.arousal - 0.45) * 0.24 : 0;
    const targetTorsoLift = clamp((inhale01 * baseAmpPx + cardiacAmp) * breathDepthScale, 0, 1.18);
    const targetBreathExpand = (inhale01 * 0.0054 - 0.0006) * breathDepthScale;

    phys.torsoLiftY = lerp(phys.torsoLiftY, targetTorsoLift, 1 - Math.exp(-9.2 * safeDt));
    phys.chestExpand = lerp(phys.chestExpand, targetBreathExpand, 1 - Math.exp(-8.8 * safeDt));
  }

  // 1. Step 3-phase grounded turn pivot (anticipate -> clean full-width cross-over -> damped settle)
  if (turn.cooldown > 0) {
    turn.cooldown = Math.max(0, turn.cooldown - safeDt);
  }
  let turnHipDrop = 0;
  let turnSpine = 0;
  let turnHeadShift = 0;
  let turnHeadTilt = 0;
  let turnShoulder = 0;

  if (turn.phase === 'anticipate') {
    const antDur = wb > 0.35 ? 0.085 : profile.isElder ? 0.140 : 0.110;
    turn.t += safeDt / antDur;
    const u = clamp(turn.t, 0, 1);
    const ease = quinticEase(u);
    // Calm grounded pivot: subtle knee-sink weight transfer onto planted soles without whipping spine left-and-right
    turnHipDrop = (wb > 0.35 ? 0.85 : 0.75) * ease;
    turnSpine = 0;
    turnHeadShift = -0.24 * ease;
    turnHeadTilt = -0.006 * ease;
    turnShoulder = -0.16 * ease;
    const dirStep = turn.targetFacing - turn.visualFacing; // +/-2
    const worldShiftSign = dirStep >= 0 ? 1 : -1;
    turn.pivotOffsetX = lerp(turn.pivotOffsetX, worldShiftSign * (wb > 0.35 ? 0.65 : 0.14) * ease, 1 - Math.exp(-16 * safeDt));
    turn.shoulderLagPx = lerp(turn.shoulderLagPx, -0.14 * ease, 1 - Math.exp(-16 * safeDt));
    turn.crossWindow = clamp((u - 0.50) / 0.50, 0, 1);

    if (turn.t >= 1.0) {
      const prevDir = turn.visualFacing;
      turn.visualFacing = turn.targetFacing;
      anim.facingVisual = turn.visualFacing;
      turn.phase = 'settle';
      turn.t = 0;
      turn.cooldown = 0.28;
      turn.crossWindow = 1.0;
      const turnSign = turn.visualFacing !== prevDir ? 1 : 0;
      turn.impulse = turnSign;
      if (turnSign !== 0) {
        kin.propAngle.vel += -0.62 * (profile.pendulumGain ?? 1.0);
        kin.hairAngle.vel += -0.68;
        turn.shoulderLagPx = -0.18;
      }
    }
  } else if (turn.phase === 'settle') {
    const setDur = wb > 0.35 ? 0.16 : profile.isElder ? 0.24 : 0.19;
    turn.t += safeDt / setDur;
    const u = clamp(turn.t, 0, 1);
    const rem = 1 - quinticEase(u);
    turnHipDrop = (wb > 0.35 ? 0.60 : 0.58) * rem;
    turnSpine = 0;
    turnHeadShift = 0.14 * rem;
    turnHeadTilt = 0.004 * rem;
    turnShoulder = -0.12 * rem;
    turn.impulse = lerp(turn.impulse, 0, 1 - Math.exp(-10.0 * safeDt));
    turn.pivotOffsetX = lerp(turn.pivotOffsetX, 0, 1 - Math.exp(-12.0 * safeDt));
    turn.shoulderLagPx = lerp(turn.shoulderLagPx, 0, 1 - Math.exp(-12.5 * safeDt));
    turn.crossWindow = clamp(1 - u / 0.55, 0, 1);

    if (turn.t >= 1.0) {
      turn.phase = 'none';
      turn.t = 0;
      turn.impulse = 0;
      turn.pivotOffsetX = 0;
      turn.shoulderLagPx = 0;
      turn.crossWindow = 0;
    }
  } else {
    anim.facingVisual = turn.visualFacing;
    turn.impulse = lerp(turn.impulse, 0, 1 - Math.exp(-10.0 * safeDt));
    turn.pivotOffsetX = lerp(turn.pivotOffsetX, 0, 1 - Math.exp(-12.0 * safeDt));
    turn.shoulderLagPx = lerp(turn.shoulderLagPx, 0, 1 - Math.exp(-12.0 * safeDt));
    turn.crossWindow = lerp(turn.crossWindow, 0, 1 - Math.exp(-14.0 * safeDt));
  }

  // 2. Step punctuation-paced clause speech phrasing (calm human rhythm, zero 11Hz bobble-head!)
  const textKey = `${opts.dialogue.length}|${opts.dialogue.slice(0, 16)}`;
  if (opts.isActiveSpeaker && opts.dialogue.length > 0) {
    if (textKey !== sp.lastTextKey) {
      sp.lastTextKey = textKey;
      sp.lastCharIndex = 0;
      sp.pauseHold = 0;
      sp.emphasisPulse = opts.isTalkingNow ? 0.65 : 0;
    }
    const shown = Math.floor(clamp(opts.dialogueShown, 0, opts.dialogue.length));
    if (shown > sp.lastCharIndex && opts.isTalkingNow) {
      const newlyTyped = opts.dialogue.slice(sp.lastCharIndex, shown);
      sp.lastCharIndex = shown;
      if (/[！!]/.test(newlyTyped)) {
        sp.emphasisPulse = Math.max(sp.emphasisPulse, 0.95);
        sp.pauseHold = Math.max(sp.pauseHold, 0.22);
      } else if (/[。？?…]/.test(newlyTyped)) {
        sp.pauseHold = Math.max(sp.pauseHold, 0.32);
      } else if (/[，、；,;]/.test(newlyTyped)) {
        sp.pauseHold = Math.max(sp.pauseHold, 0.18);
      } else if (sp.pauseHold <= 0 && sp.phraseWeight < 0.25) {
        sp.emphasisPulse = Math.max(sp.emphasisPulse, 0.45);
      }
    }
    if (sp.pauseHold > 0) {
      sp.pauseHold = Math.max(0, sp.pauseHold - safeDt);
    }
    const speakingActive = opts.isTalkingNow && sp.pauseHold <= 0;
    const targetPhrase = speakingActive ? 1.0 : opts.isTalkingNow ? 0.22 : 0.12;
    sp.phraseWeight = lerp(sp.phraseWeight, targetPhrase, 1 - Math.exp(-(speakingActive ? 6.5 : 5.0) * safeDt));
    sp.emphasisPulse = lerp(sp.emphasisPulse, 0, 1 - Math.exp(-4.8 * safeDt));
    if (speakingActive) {
      // Measured human clause cadence (~2.4 rad/s, roughly one gentle inflection per second)
      sp.cadencePhase += safeDt * (2.35 + (anim.idleSeed % 0.55));
    }
  } else {
    sp.phraseWeight = lerp(sp.phraseWeight, 0, 1 - Math.exp(-6.0 * safeDt));
    sp.emphasisPulse = lerp(sp.emphasisPulse, 0, 1 - Math.exp(-6.5 * safeDt));
    sp.pauseHold = 0;
    if (opts.dialogue.length === 0) {
      sp.lastTextKey = '';
      sp.lastCharIndex = 0;
    }
  }

  // 3. Evaluate layered pose contributors & blend cleanly by strict anatomical priority
  const microPose = evaluateCharMicroPose(anim.micro, idleFactor, false);
  const exprPose = evaluateCharExpressionPose(anim.expression, wb, anim.micro.overrideWeight, false);
  const socialPose = evaluateCharSocialPose(anim.social, wb, anim.micro.overrideWeight, anim.talkEnergy);
  const socialWeight = clamp(anim.social?.weight ?? 0, 0, 1);
  const exprGazeDamp = 1 - socialWeight * 0.65;

  // Grounded conversational posture (poised forward engagement + gentle clause nod, zero jitter)
  const talkAmt = clamp(anim.talkEnergy, 0, 1) * (1 - clamp(anim.micro.overrideWeight, 0, 1) * 0.72);
  const clauseWave = Math.sin(sp.cadencePhase);
  const speechSpine = (0.011 * sp.phraseWeight + 0.012 * sp.emphasisPulse) * talkAmt;
  const speechHeadNod = (clauseWave * 0.68 * sp.phraseWeight + sp.emphasisPulse * 0.55) * talkAmt;
  const speechHeadTilt = (clauseWave * 0.016 * sp.phraseWeight + sp.emphasisPulse * 0.018) * talkAmt;
  const speechChest = (0.004 * sp.phraseWeight + 0.005 * sp.emphasisPulse) * talkAmt;
  const speechHipDrop = sp.emphasisPulse * 0.75 * talkAmt;

  // Grounded react CoG brace & Cohesive Startle Momentum Arc (braking recoil + directional lean-back + gaze lock + hem decay)
  let reactHipDrop = 0;
  let reactSpine = 0;
  let reactHeadTilt = 0;
  let reactHeadShift = 0;
  let reactPropImpulse = 0;
  const startleActive =
    (opts.react &&
      opts.react.t >= 0 &&
      opts.react.t < 0.78 &&
      (opts.react.kind === 'alert' || opts.react.kind === 'causal')) ||
    ((anim.micro.overrideKind === 'startle-recoil' || anim.micro.overrideKind === 'startle-freeze') &&
      anim.micro.overrideWeight > 0.15);

  if (startleActive) {
    const srcX = opts.alertSourceX ?? opts.react?.focusX;
    if (srcX !== undefined && opts.worldX !== undefined && Math.abs(srcX - opts.worldX) > 10) {
      const worldDir: 1 | -1 = srcX >= opts.worldX ? 1 : -1;
      anim.startleDir = worldDir === turn.visualFacing ? 1 : -1;
    } else if (opts.react) {
      anim.startleDir = opts.react.dirX === turn.visualFacing ? 1 : -1;
    }
    const rawDrive = opts.react && opts.react.t < 0.78
      ? Math.sin(clamp(opts.react.t / 0.78, 0, 1) * Math.PI) *
        (opts.react.kind === 'causal' ? 1.0 : 0.84)
      : anim.micro.overrideWeight * 0.78;
    // Crisp onset braking recoil with smooth release
    const riseRate = rawDrive > anim.startleRecoil ? 18.0 : 4.6;
    anim.startleRecoil = lerp(anim.startleRecoil, clamp(rawDrive, 0, 1), 1 - Math.exp(-riseRate * safeDt));
    // Arrest residual walking acceleration bias cleanly into a grounded braking brace
    if (opts.react && opts.react.t < 0.22 && anim.momentum > 0.12) {
      anim.accelBias = lerp(anim.accelBias, -0.78, 1 - Math.exp(-16.0 * safeDt));
    }
    anim.startleHemResidual = lerp(
      anim.startleHemResidual,
      anim.startleRecoil * (0.65 + anim.momentum * 0.55),
      1 - Math.exp(-9.5 * safeDt),
    );
  } else {
    anim.startleRecoil = lerp(anim.startleRecoil, 0, 1 - Math.exp(-5.8 * safeDt));
    anim.startleHemResidual = lerp(anim.startleHemResidual, 0, 1 - Math.exp(-3.4 * safeDt));
    if (anim.startleRecoil < 0.004) anim.startleRecoil = 0;
    if (anim.startleHemResidual < 0.004) anim.startleHemResidual = 0;
  }

  if (anim.startleRecoil > 0.005) {
    const sr = anim.startleRecoil;
    const sdir = anim.startleDir;
    // Grounded knee-brace sink + subtle thoracic lean-back away from alertSourceX + sharp cervical gaze lock
    reactHipDrop += 1.45 * sr;
    reactSpine += -sdir * 0.017 * sr;
    reactHeadShift += sdir * 0.78 * sr;
    reactHeadTilt += -0.022 * sr + sdir * 0.012 * sr;
    reactPropImpulse += -sdir * 0.085 * anim.startleHemResidual;
  }
  if (opts.react && opts.react.t >= 0 && opts.react.t < 0.75 && anim.micro.overrideWeight < 0.15) {
    const rt = opts.react.t;
    const env = Math.sin(clamp(rt / 0.75, 0, 1) * Math.PI);
    const pwr = opts.react.kind === 'causal' || opts.react.kind === 'move' ? 0.85 : 0.6;
    reactHipDrop += 1.05 * env * pwr;
    reactSpine += (opts.react.kind === 'shout' ? 0.015 : -0.01) * env * pwr;
    reactHeadTilt += -0.014 * env * pwr;
    reactPropImpulse += Math.sin(rt * Math.PI * 2.4) * (1 - rt) * 0.055 * pwr;
  }

  // 3-Layer Biomechanical Walking State (Legs -> Pelvis -> Torso CoG) smoothly integrated for zero sliding feel!
  const effAmp = amp * (0.3 + 0.7 * amp);
  const accelBias = clamp(anim.accelBias ?? 0, -1, 1);
  if (gait) {
    const targetGait = evaluateCharGaitRig(anim.stridePhase, wb, amp, cid, accelBias);
    const gaitAlpha = 1 - Math.exp(-15.5 * safeDt);
    gait.supportLeg = targetGait.supportLeg;
    gait.cycleNorm = targetGait.cycleNorm;
    gait.supportWeight = lerp(gait.supportWeight, targetGait.supportWeight, gaitAlpha);
    gait.legs.left.x = lerp(gait.legs.left.x, targetGait.legs.left.x, gaitAlpha);
    gait.legs.left.y = lerp(gait.legs.left.y, targetGait.legs.left.y, gaitAlpha);
    gait.legs.left.stance = lerp(gait.legs.left.stance, targetGait.legs.left.stance, gaitAlpha);
    gait.legs.left.kneeFlex = lerp(gait.legs.left.kneeFlex, targetGait.legs.left.kneeFlex, gaitAlpha);
    gait.legs.left.ankleClearance = lerp(gait.legs.left.ankleClearance, targetGait.legs.left.ankleClearance, gaitAlpha);
    gait.legs.left.groundSnap = lerp(gait.legs.left.groundSnap, targetGait.legs.left.groundSnap, gaitAlpha);
    gait.legs.left.ankleFlexRad = lerp(gait.legs.left.ankleFlexRad, targetGait.legs.left.ankleFlexRad, gaitAlpha);
    gait.legs.right.x = lerp(gait.legs.right.x, targetGait.legs.right.x, gaitAlpha);
    gait.legs.right.y = lerp(gait.legs.right.y, targetGait.legs.right.y, gaitAlpha);
    gait.legs.right.stance = lerp(gait.legs.right.stance, targetGait.legs.right.stance, gaitAlpha);
    gait.legs.right.kneeFlex = lerp(gait.legs.right.kneeFlex, targetGait.legs.right.kneeFlex, gaitAlpha);
    gait.legs.right.ankleClearance = lerp(gait.legs.right.ankleClearance, targetGait.legs.right.ankleClearance, gaitAlpha);
    gait.legs.right.groundSnap = lerp(gait.legs.right.groundSnap, targetGait.legs.right.groundSnap, gaitAlpha);
    gait.legs.right.ankleFlexRad = lerp(gait.legs.right.ankleFlexRad, targetGait.legs.right.ankleFlexRad, gaitAlpha);
    gait.legs.strideSpread = lerp(gait.legs.strideSpread, targetGait.legs.strideSpread, gaitAlpha);
    gait.legs.supportAnchorX = lerp(gait.legs.supportAnchorX, targetGait.legs.supportAnchorX, gaitAlpha);
    gait.pelvis.x = lerp(gait.pelvis.x, targetGait.pelvis.x, gaitAlpha);
    gait.pelvis.y = lerp(gait.pelvis.y, targetGait.pelvis.y, gaitAlpha);
    gait.pelvis.roll = lerp(gait.pelvis.roll, targetGait.pelvis.roll, gaitAlpha);
    gait.pelvis.yawShift = lerp(gait.pelvis.yawShift, targetGait.pelvis.yawShift, gaitAlpha);
    // Smooth foot-ground adhesion lock & ankle flexion absorption channels
    const adh = gait.adhesion;
    const tAdh = targetGait.adhesion;
    const adhAlpha = 1 - Math.exp(-18.5 * safeDt);
    adh.active = tAdh.active;
    adh.snapThresholdPx = tAdh.snapThresholdPx;
    adh.anchoredLeg = tAdh.anchoredLeg;
    adh.adhesionWeight = lerp(adh.adhesionWeight, tAdh.adhesionWeight, adhAlpha);
    adh.pelvisLockWeight = lerp(adh.pelvisLockWeight, tAdh.pelvisLockWeight, adhAlpha);
    adh.lockedPelvisY = lerp(adh.lockedPelvisY, tAdh.lockedPelvisY, adhAlpha);
    adh.ankleFlexRad = lerp(adh.ankleFlexRad, tAdh.ankleFlexRad, adhAlpha);
    adh.ankleAbsorbDx = lerp(adh.ankleAbsorbDx, tAdh.ankleAbsorbDx, adhAlpha);
    adh.ankleAbsorbDy = lerp(adh.ankleAbsorbDy, tAdh.ankleAbsorbDy, adhAlpha);
    adh.swayDampFactor = lerp(adh.swayDampFactor, tAdh.swayDampFactor, adhAlpha);
    adh.weightBearingLoad = lerp(adh.weightBearingLoad, tAdh.weightBearingLoad, adhAlpha);
    // Upper-torso CoG uses slightly softer inertial filtering so weight shifts feel authentically massed
    const torsoAlpha = 1 - Math.exp(-12.5 * safeDt);
    gait.torso.x = lerp(gait.torso.x, targetGait.torso.x, torsoAlpha);
    gait.torso.y = lerp(gait.torso.y, targetGait.torso.y, torsoAlpha);
    gait.torso.counterRoll = lerp(gait.torso.counterRoll, targetGait.torso.counterRoll, torsoAlpha);
    gait.torso.pitch = lerp(gait.torso.pitch, targetGait.torso.pitch, torsoAlpha);
    gait.torso.shoulderCounterX = lerp(gait.torso.shoulderCounterX, targetGait.torso.shoulderCounterX, torsoAlpha);
    gait.torso.headStabilizeX = lerp(gait.torso.headStabilizeX, targetGait.torso.headStabilizeX, torsoAlpha);
    gait.torso.headStabilizeY = lerp(gait.torso.headStabilizeY, targetGait.torso.headStabilizeY, torsoAlpha);
  }

  // Cadence-coupled CoG Sway-Compensation + Real-Time 2-Bone Pelvis–Foot IK & Grounded Foot-Plant Constraint
  const cogComp = anim.cogComp;
  if (cogComp) {
    stepCharCogCompensation(cogComp, anim, cid, safeDt, opts.worldX, opts.groundY, opts.sampleGround);
  }

  // Directional upper-body / arm reach toward interactive scene props
  const reach = anim.reach;
  if (reach) {
    stepCharInteractReach(reach, safeDt);
  }
  const reachHipDrop = reach ? reach.hipCounterY : 0;
  const reachSpine = reach ? reach.leanRad : 0;

  const walkSpine = cogComp
    ? cogComp.upperTiltRad
    : gait
      ? gait.torso.pitch
      : profile.leanRad * 0.52 * effAmp * wb +
        accelBias * (accelBias >= 0 ? 0.018 : 0.016) * (0.35 + 0.65 * wb);

  const stopCalmGate = clamp(1 - (anim.stopSettle ?? 0) * 1.5, 0, 1);
  const ambientNoiseGate =
    clamp(1 - wb * 1.35, 0, 1) *
    stopCalmGate *
    (1 - clamp(anim.micro.idleBlend ?? 0, 0, 1) * 0.85) *
    (1 - clamp(anim.micro.overrideWeight ?? 0, 0, 1)) *
    (1 - talkAmt * 0.65);
  const ambientNoiseSample =
    ambientNoiseGate > 0.02
      ? sampleCharIdlePerlinOffset(
          (anim.idlePerlinClock ?? 0) > 0 ? anim.idlePerlinClock : (phys?.breathPhase ?? 0) * 4.8,
          anim.idleSeed,
          phys?.breathWave ?? 0,
        )
      : null;
  const ambientKneeSoftDrop = ambientNoiseSample ? ambientNoiseSample.kneeRelax01 * 0.20 * ambientNoiseGate : 0;
  const ambientShoulderPerlinX = ambientNoiseSample ? ambientNoiseSample.torsoDriftX * 0.24 * ambientNoiseGate : 0;
  const ambientPelvisPerlinX = ambientNoiseSample ? ambientNoiseSample.pelvisCounterX * 0.20 * ambientNoiseGate : 0;

  // Target anatomical channels (strictly bounded for realistic human proportions; walking vertical undulation lives cleanly in cogComp!)
  const targetHipDrop = clamp(
    microPose.hipDropY +
      ambientKneeSoftDrop +
      turnHipDrop +
      reachHipDrop +
      speechHipDrop +
      reactHipDrop +
      (exprPose.squash > 0 ? exprPose.squash * 90 : 0),
    0,
    4.6,
  );
  const exprCalmScale = (1 - wb * 0.75) * (0.35 + 0.65 * stopCalmGate);
  const targetSpineBend = clamp(
    microPose.bodyPitch +
      exprPose.bodyPitch * exprCalmScale +
      speechSpine +
      reactSpine +
      turnSpine +
      reachSpine +
      walkSpine,
    -0.048,
    0.048,
  );
  // Gaze-tracking head & eye bone contribution (smoothly blends in on proximity lock-on & resets to 0 on exit)
  const gazeHeadNod = gaze ? gaze.headPitch * 4.4 + gaze.eyePitch * 1.35 : 0;
  const gazeHeadShiftX = gaze ? gaze.headYaw * 2.15 + gaze.eyeYaw * 0.55 : 0;
  const gazeHeadTilt = gaze ? gaze.headYaw * 0.052 + gaze.headPitch * 0.036 : 0;
  const gazeShoulderHint = gaze ? gaze.headYaw * 0.52 : 0;
  const gazeActiveWeight = gaze ? clamp(gaze.weight, 0, 1) : 0;
  const gazeSocialDamp = 1 - gazeActiveWeight * 0.45;

  const targetHeadNod = clamp(
    microPose.headDy +
      exprPose.headDy * exprGazeDamp +
      socialPose.headDy * gazeSocialDamp +
      gazeHeadNod +
      speechHeadNod,
    -2.5,
    2.7,
  );
  const rawTargetHeadTilt = clamp(
    microPose.headTilt +
      (exprPose.headDx * exprGazeDamp + socialPose.headDx * gazeSocialDamp) * 0.014 +
      gazeHeadTilt +
      speechHeadTilt +
      reactHeadTilt +
      turnHeadTilt,
    -0.068,
    0.068,
  );
  const rawTargetHeadShiftX = clamp(
    microPose.headDx +
      exprPose.headDx * exprGazeDamp +
      socialPose.headDx * gazeSocialDamp +
      gazeHeadShiftX +
      reactHeadShift +
      turnHeadShift,
    -1.75,
    1.75,
  );
  const rawTargetShoulderShiftX = clamp(
    microPose.shoulderDx +
      ambientShoulderPerlinX +
      exprPose.shoulderDx * exprGazeDamp +
      socialPose.shoulderDx * gazeSocialDamp +
      gazeShoulderHint +
      turnShoulder,
    -1.2,
    1.2,
  );

  // 3b. Head–Shoulder Skeletal Constraint:
  // Recruits subtle shoulder rotational feedback during head turns (idle `head-turn` & proximity gaze tracking)
  // and strictly clamps relative cervical yaw, tilt & shear so the neck never over-twists!
  let targetHeadTilt = clamp(rawTargetHeadTilt, -0.062, 0.062);
  let targetHeadShiftX = clamp(rawTargetHeadShiftX, -1.55, 1.55);
  let targetShoulderShiftX = clamp(rawTargetShoulderShiftX, -1.15, 1.15);

  if (hs) {
    let idleHeadTurnWeight = 0;
    let idleYawSign = anim.micro.idleDir;
    if (anim.micro.idleKind === 'head-turn') {
      const u = clamp(anim.micro.idleT, 0, 1);
      const env =
        u < 0.30
          ? quinticEase(u / 0.30)
          : u < 0.68
            ? 1.0
            : 1 - quinticEase((u - 0.68) / 0.32);
      const blend = anim.micro.idleBlend > 0.001 ? clamp(anim.micro.idleBlend, 0, 1) : Math.sin(u * Math.PI);
      idleHeadTurnWeight = env * blend * idleFactor * microPose.idleSuppression;
    } else if (anim.micro.idleKind === 'look-around' || anim.micro.idleKind === 'lookup-scan') {
      const u = clamp(anim.micro.idleT, 0, 1);
      const scanWave = Math.sin(u * TAU);
      idleYawSign = scanWave >= 0 ? anim.micro.idleDir : (-anim.micro.idleDir as 1 | -1);
      const blend = anim.micro.idleBlend > 0.001 ? clamp(anim.micro.idleBlend, 0, 1) : Math.sin(u * Math.PI);
      idleHeadTurnWeight = Math.abs(scanWave) * blend * idleFactor * microPose.idleSuppression;
    }

    const desiredHeadYaw =
      rawTargetHeadShiftX * 0.24 +
      rawTargetHeadTilt * 4.2 +
      (gaze ? gaze.headYaw * 0.72 : 0) +
      (anim.micro.idleKind === 'head-turn' ||
      anim.micro.idleKind === 'look-around' ||
      anim.micro.idleKind === 'lookup-scan'
        ? idleYawSign *
          (anim.micro.idleKind === 'look-around'
            ? 0.22
            : anim.micro.idleKind === 'lookup-scan'
              ? 0.20
              : 0.16) *
          idleHeadTurnWeight
        : 0);

    solveHeadShoulderConstraint(hs, desiredHeadYaw, rawTargetHeadTilt, idleHeadTurnWeight, safeDt);

    // Subtle coupled shoulder horizontal follow-through driven by shoulderYaw feedback
    targetShoulderShiftX = clamp(rawTargetShoulderShiftX + hs.shoulderYaw * 0.72, -1.25, 1.25);

    // Clamp head targets relative to shoulder pose within strict physiological cervical bounds
    const maxShear = hs.limits.maxNeckShearX;
    const rawRelShear = rawTargetHeadShiftX - targetShoulderShiftX;
    const clampedRelShear = clamp(rawRelShear, -maxShear, maxShear);
    if (Math.abs(rawRelShear - clampedRelShear) > 1e-5) {
      hs.clamped = true;
    }
    targetHeadShiftX = clamp(targetShoulderShiftX + clampedRelShear, -1.55, 1.55);
    targetHeadTilt = clamp(hs.shoulderRoll + hs.neckTilt, -0.062, 0.062);
  }

  const targetShoulderTight = clamp(exprPose.shoulderShrink, 0, 0.032);
  const targetShoulderRiseY = clamp(exprPose.shoulderRiseY + socialPose.shoulderRiseY * gazeSocialDamp, -2.2, 0.35);
  const targetChestExpand = clamp(microPose.chestExpand + exprPose.chestExpand + speechChest, -0.015, 0.018);
  const targetPelvisShiftX = clamp((microPose.pelvisShiftX + ambientPelvisPerlinX) * (1 - wb), -0.85, 0.85);

  // Physical hanging pendulum & hair/tassel trail equilibrium targets coupled to chapter BreezeField gusts (Item 3)
  // Attenuated while calmly standing so cut-out sprite patches hang with real physical weight instead of ringing!
  const localWind = opts.breezeX * turn.visualFacing;
  const gustGain = 1 + clamp(opts.breezeGust, 0, 1.4) * 0.45;
  const idleWindScale = 0.38 + 0.62 * wb;
  const pendGain = profile.pendulumGain ?? 1.0;
  const cardiacPropPulse =
    phys && phys.arousal > 0.5 ? (phys.cardiacPulse - 0.16) * (phys.arousal - 0.5) * 0.008 * idleFactor : 0;
  const targetPropAngle = clamp(
    (Math.sin(anim.stridePhase - 0.55) * 0.14 * effAmp * wb +
      (-localWind * 0.048 * gustGain + opts.breezeTurb * 0.020 + opts.breezeFlutter * 0.010 * gustGain) * idleWindScale +
      microPose.propKick +
      exprPose.propPull +
      reactPropImpulse +
      cardiacPropPulse -
      accelBias * 0.085 -
      kin.spineBend.value * 0.52) *
      pendGain,
    -0.26,
    0.26,
  );
  const hemBreathHairDrift =
    (anim.hemBreathFloat ?? 0) > 0.01 && phys
      ? Math.sin(phys.breathPhase * TAU - 0.55) * 0.016 * clamp(anim.hemBreathFloat, 0, 1.0) * idleFactor
      : 0;
  const targetHairAngle = clamp(
    (localWind * 0.050 * gustGain +
      opts.breezeTurb * 0.022 +
      opts.breezeFlutter * (0.012 + opts.breezeGust * 0.016)) *
      idleWindScale +
      microPose.propKick * 0.35 +
      hemBreathHairDrift -
      effAmp * wb * 0.082 -
      accelBias * 0.042 -
      anim.startleDir * anim.startleHemResidual * 0.08 -
      kin.spineBend.value * 0.35,
    -0.25,
    0.25,
  );

  // Articulated shoulder-socket target angle for extended lead arm (e.g. Ayong):
  // - Relaxes the sky-high pointing pose down into a natural grounded chest/carrying-pole poise (+0.23..+0.30 rad)
  // - Sweeps downward (+0.43 rad) during walk transitions so blending into lowered-arm walk_ayong.webp is seamless
  // - Rises dynamically (-0.04..+0.08 rad) during callouts, reach offers, startle guards, and dramatic emphasis
  let targetArmAngle = 0;
  if (profile.leadArmBox) {
    const holdPoleW = clamp((anim.holdPalanquinBlend ?? 0) * (1 - wb * 1.2), 0, 1);
    const holdBraceW = clamp(anim.holdPalanquinBrace ?? 0, 0, 1);
    const baseRestArm = lerp(0.235, 0.295, holdPoleW) + holdBraceW * 0.045;
    const walkSweepDown = wb * 0.205 + Math.sin(anim.stridePhase) * 0.055 * effAmp * wb;
    const turnTuckDown = clamp(turn.crossWindow, 0, 1) * 0.085;
    let microArmDelta = 0;
    if (anim.micro.idleKind === 'steady-palanquin' && anim.micro.idleBlend > 0.01) {
      const u = clamp(anim.micro.idleT, 0, 1);
      const press = u < 0.25 ? -quinticEase(u / 0.25) * 0.055 : Math.sin(((u - 0.25) / 0.75) * Math.PI) * 0.068;
      microArmDelta += press * clamp(anim.micro.idleBlend, 0, 1) * idleFactor;
    } else if (anim.micro.idleKind === 'shoulder-stretch' && anim.micro.idleBlend > 0.01) {
      const u = clamp(anim.micro.idleT, 0, 1);
      const liftRoll = u < 0.42 ? -Math.sin((u / 0.42) * Math.PI * 0.5) * 0.065 : Math.sin(((u - 0.42) / 0.58) * Math.PI) * 0.05;
      microArmDelta += liftRoll * clamp(anim.micro.idleBlend, 0, 1) * idleFactor;
    } else if (anim.micro.idleKind === 'weight-shift' && anim.micro.idleBlend > 0.01) {
      microArmDelta += Math.sin(clamp(anim.micro.idleT, 0, 1) * Math.PI) * 0.024 * anim.micro.idleDir * clamp(anim.micro.idleBlend, 0, 1) * idleFactor;
    }
    let reachArmDelta = 0;
    if (reach && reach.weight > 0.01) {
      if (reach.kind === 'offer') {
        reachArmDelta = -0.23 * reach.weight;
      } else if (reach.kind === 'touch' || reach.kind === 'pull') {
        reachArmDelta = (-0.09 + reach.dirY * 0.07) * reach.weight;
      } else if (reach.kind === 'inspect') {
        reachArmDelta = -0.11 * reach.weight;
      }
    }
    const talkGestureLift = -talkAmt * (0.075 * sp.phraseWeight + 0.115 * sp.emphasisPulse);
    const dramaticGestureLift =
      anim.micro.overrideWeight > 0.02
        ? (anim.micro.overrideKind === 'dialogue-shout' || anim.micro.overrideKind === 'dialogue-declamation'
            ? -0.19
            : -0.14) * anim.micro.overrideWeight
        : 0;
    const startleGuardLift = -0.13 * anim.startleRecoil;
    const breathArmLag = (phys ? phys.clavicleWave : 0) * 0.016 * idleFactor + ambientShoulderPerlinX * 0.035;
    targetArmAngle = clamp(
      baseRestArm +
        walkSweepDown +
        turnTuckDown +
        microArmDelta +
        reachArmDelta +
        talkGestureLift +
        dramaticGestureLift +
        startleGuardLift +
        breathArmLag,
      -0.12,
      0.46,
    );
  }

  // 4. Integrate critically damped (zeta = 1.0) anatomical springs so upper body settles smoothly to rest with ZERO mechanical oscillation
  const massFactor = profile.isElder ? 0.84 : 1.0;
  stepDampedSpring(kin.hipDrop, targetHipDrop, 14.0 * massFactor, 1.0, safeDt, 0, 5.2);
  stepDampedSpring(kin.spineBend, targetSpineBend, 11.5 * massFactor, 1.0, safeDt, -0.052, 0.052);
  stepDampedSpring(kin.headNod, targetHeadNod, 14.0 * massFactor, 1.0, safeDt, -2.8, 3.0);
  stepDampedSpring(kin.headTilt, targetHeadTilt, 14.5 * massFactor, 1.0, safeDt, -0.068, 0.068);
  stepDampedSpring(kin.headShiftX, targetHeadShiftX, 13.0 * massFactor, 1.0, safeDt, -1.7, 1.7);
  stepDampedSpring(kin.shoulderShiftX, targetShoulderShiftX, 11.0 * massFactor, 1.0, safeDt, -1.3, 1.3);
  stepDampedSpring(kin.pelvisShiftX, targetPelvisShiftX, 9.0 * massFactor, 1.0, safeDt, -0.88, 0.88);
  stepDampedSpring(kin.shoulderTight, targetShoulderTight, 10.0 * massFactor, 1.0, safeDt, 0, 0.036);
  stepDampedSpring(kin.shoulderRiseY, targetShoulderRiseY, 10.5 * massFactor, 1.0, safeDt, -2.4, 0.5);
  stepDampedSpring(kin.chestExpand, targetChestExpand, 10.0 * massFactor, 1.0, safeDt, -0.018, 0.02);
  // Well-damped weighted pendulum physics (zeta ~ 0.72..0.74 prevents cut-out patches from ringing over their mask seam)
  stepDampedSpring(kin.propAngle, targetPropAngle, 8.2, 0.74, safeDt, -0.28, 0.28);
  stepDampedSpring(kin.hairAngle, targetHairAngle, 8.8, 0.72, safeDt, -0.27, 0.27);
  stepDampedSpring(kin.armAngle, targetArmAngle, 9.4 * massFactor, 0.90, safeDt, -0.14, 0.48);

  // 5. Post-spring hard anatomical cervical constraint pass:
  // Guarantees spring overshoot can NEVER over-twist or shear the neck past physiological bounds!
  if (hs) {
    const lim = hs.limits;
    const relShearX = kin.headShiftX.value - kin.shoulderShiftX.value;
    if (relShearX > lim.maxNeckShearX) {
      kin.headShiftX.value = kin.shoulderShiftX.value + lim.maxNeckShearX;
      if (kin.headShiftX.vel > kin.shoulderShiftX.vel) kin.headShiftX.vel = kin.shoulderShiftX.vel;
      hs.clamped = true;
    } else if (relShearX < -lim.maxNeckShearX) {
      kin.headShiftX.value = kin.shoulderShiftX.value - lim.maxNeckShearX;
      if (kin.headShiftX.vel < kin.shoulderShiftX.vel) kin.headShiftX.vel = kin.shoulderShiftX.vel;
      hs.clamped = true;
    }
    hs.neckShearX = kin.headShiftX.value - kin.shoulderShiftX.value;

    const relTilt = kin.headTilt.value - hs.shoulderRoll;
    if (relTilt > lim.maxNeckTiltRad) {
      kin.headTilt.value = hs.shoulderRoll + lim.maxNeckTiltRad;
      if (kin.headTilt.vel > 0) kin.headTilt.vel = 0;
      hs.clamped = true;
    } else if (relTilt < -lim.maxNeckTiltRad) {
      kin.headTilt.value = hs.shoulderRoll - lim.maxNeckTiltRad;
      if (kin.headTilt.vel < 0) kin.headTilt.vel = 0;
      hs.clamped = true;
    }
    hs.neckTilt = kin.headTilt.value - hs.shoulderRoll;
  }
}

export function createNpcAnimState(cid: string, x: number, y: number, chapter: number): NpcAnimState {
  const facing = getInitialCharFacing(cid, x, chapter);
  const seed = ((stringHash(cid) % 997) / 997) * TAU;
  const initialPhase = getStartNeutralWalkPhase(seed, cid);
  return {
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    speed: 0,
    momentum: 0,
    accelBias: 0,
    isCoasting: false,
    facing,
    facingVisual: facing,
    turn: createCharTurnState(facing),
    kinematics: createCharKinematicsState(cid),
    speech: createCharSpeechPhrasingState(),
    physiology: createCharPhysiologyState(cid, seed),
    gait: createCharGaitRigState(),
    cogComp: createCharCogCompensationState(initialPhase),
    headShoulder: createCharHeadShoulderConstraintState(cid),
    gaze: createCharGazeTrackState(),
    locomotionState: 'idle',
    locomotionT: 0,
    settleTargetPhase: initialPhase,
    walkBlend: 0,
    stopSettle: 0,
    strideAmp: 0,
    stridePhase: initialPhase,
    prevStepHalf: Math.floor(initialPhase / Math.PI),
    idleSeed: seed,
    idlePerlinClock: posMod(seed * 3.719, 64),
    idlePerlinTorsoX: 0,
    idlePerlinHeadY: 0,
    idlePerlinBreathMod: 0,
    talkEnergy: 0,
    micro: createCharMicroActionState(cid, chapter),
    expression: createCharExpressionState(cid, chapter),
    social: createCharSocialGazeState(cid, chapter),
    startleRecoil: 0,
    startleDir: 1,
    startleHemResidual: 0,
    hemBreathFloat: 0,
    reach: createCharInteractReachState(),
    pickup: createCharCrouchPickupState(),
    holdPalanquinBlend: 0,
    holdPalanquinBrace: 0,
    holdPalanquinDir: -1,
    lastX: x,
    lastY: y,
    initialized: true,
  };
}

export function createCharCrouchPickupState(): CharCrouchPickupState {
  return {
    active: false,
    phase: 'none',
    t: 0,
    duration: 1.65,
    crouchWeight: 0,
    reachDepth: 0,
    grasped: false,
    targetX: 0,
    targetY: 0,
  };
}

export function resetCharCrouchPickupState(pickup: CharCrouchPickupState): void {
  pickup.active = false;
  pickup.phase = 'none';
  pickup.t = 0;
  pickup.duration = 1.65;
  pickup.crouchWeight = 0;
  pickup.reachDepth = 0;
  pickup.grasped = false;
  pickup.targetX = 0;
  pickup.targetY = 0;
}

/**
 * Transitions a character into the dedicated 'crouch-pickup' ('俯身捡拾') animation node,
 * clearing walk velocity/momentum so the pickup stays strictly grounded and movement-locked.
 */
export function enterCharCrouchPickup(
  anim: NpcAnimState,
  targetX: number,
  targetY: number,
  duration = 1.65,
): void {
  anim.vx = 0;
  anim.vy = 0;
  anim.ax = 0;
  anim.ay = 0;
  anim.speed = 0;
  anim.momentum = 0;
  anim.accelBias = 0;
  anim.isCoasting = false;
  anim.walkBlend = 0;
  anim.strideAmp = 0;
  anim.locomotionState = 'crouch-pickup';
  anim.locomotionT = 0;
  anim.pickup.active = true;
  anim.pickup.phase = 'descending';
  anim.pickup.t = 0;
  anim.pickup.duration = Math.max(0.18, duration);
  anim.pickup.crouchWeight = 0;
  anim.pickup.reachDepth = 0;
  anim.pickup.grasped = false;
  anim.pickup.targetX = targetX;
  anim.pickup.targetY = targetY;
}

/**
 * Advances the 4-beat 'crouch-pickup' ('俯身捡拾') animation node:
 * 0.00..0.24 descending -> 0.24..0.56 reaching -> 0.56..0.76 grasping -> 0.76..1.00 rising -> idle.
 */
export function stepCharCrouchPickup(
  anim: NpcAnimState,
  dt: number,
): { justGrasped: boolean; completed: boolean } {
  const p = anim.pickup;
  if (!p.active || anim.locomotionState !== 'crouch-pickup') {
    return { justGrasped: false, completed: false };
  }

  const dur = Math.max(0.18, p.duration);
  p.t = clamp(p.t + Math.max(0, dt) / dur, 0, 1);
  anim.locomotionT = p.t;

  const smooth = (u: number) => {
    const c = clamp(u, 0, 1);
    return c * c * (3 - 2 * c);
  };

  let justGrasped = false;
  if (p.t < 0.24) {
    p.phase = 'descending';
    p.crouchWeight = smooth(p.t / 0.24);
    p.reachDepth = smooth(p.t / 0.24) * 0.35;
  } else if (p.t < 0.56) {
    p.phase = 'reaching';
    p.crouchWeight = 1;
    const u = (p.t - 0.24) / 0.32;
    p.reachDepth = 0.35 + smooth(u) * 0.65;
  } else if (p.t < 0.76) {
    p.phase = 'grasping';
    p.crouchWeight = 1;
    if (!p.grasped) {
      p.grasped = true;
      justGrasped = true;
    }
    const u = (p.t - 0.56) / 0.20;
    // Slight upward hand lift as the character picks the fortune slip off the flagstones
    p.reachDepth = 1.0 - smooth(u) * 0.58;
  } else {
    p.phase = 'rising';
    if (!p.grasped) {
      p.grasped = true;
      justGrasped = true;
    }
    const u = (p.t - 0.76) / 0.24;
    p.crouchWeight = 1.0 - smooth(u);
    p.reachDepth = (1.0 - smooth(u)) * 0.42;
  }

  if (p.t >= 1.0) {
    resetCharCrouchPickupState(p);
    anim.locomotionState = 'idle';
    anim.locomotionT = 0;
    return { justGrasped, completed: true };
  }

  return { justGrasped, completed: false };
}

/**
 * Evaluates the layered Character Micro-Action & Dramatic Pose Override kinematics:
 * - Idle layer: gentle head turn ('head-turn'), deep chest sigh ('sigh'), or sleeve/lapel brush ('adjust-attire').
 * - Dramatic Override layer: snappy multi-stage Ghost Trick keyframe poses ('startle-recoil', 'startle-freeze',
 *   'dialogue-declamation', 'dialogue-shout') that explicitly preempt idle micro-actions.
 */
export function evaluateCharMicroPose(
  micro: CharMicroActionState,
  idleFactor: number,
  spirit: boolean,
): CharMicroPoseDelta {
  const out: CharMicroPoseDelta = {
    headDx: 0,
    headDy: 0,
    headScaleX: 1,
    headTilt: 0,
    shoulderDx: 0,
    pelvisShiftX: 0,
    chestExpand: 0,
    sleeveFlutter: 0,
    bodyLiftY: 0,
    hipDropY: 0,
    bodyPitch: 0,
    squash: 0,
    propKick: 0,
    sighBreathAlpha: 0,
    sighBreathProg: 0,
    dramaticRimAlpha: 0,
    idleSuppression: 1,
  };

  const ow = clamp(micro.overrideWeight, 0, 1);
  out.idleSuppression = 1 - ow;

  // 1. Ambient Idle Micro-Action Layer (grounded human stillness + restrained skeletal micro-shifts; zero paper-pendulum sway!)
  const rawIdleBlend = micro.idleBlend > 0.001 ? clamp(micro.idleBlend, 0, 1) : Math.sin(clamp(micro.idleT, 0, 1) * Math.PI);
  const idleAmt = idleFactor * out.idleSuppression * rawIdleBlend;
  if (micro.idleKind !== 'none' && idleAmt > 0.008) {
    const u = clamp(micro.idleT, 0, 1);
    const dir = micro.idleDir;

    if (micro.idleKind === 'weight-shift') {
      // Grounded human contrapposto weight settle ('重心微移'):
      // Pelvis settles gently over one planted support leg while thoracic shoulders counter-balance
      // in the opposite direction so the head stays poised & level over the support foot!
      let env = 0;
      if (u < 0.28) {
        env = quinticEase(u / 0.28);
      } else if (u < 0.72) {
        env = 1.0 - 0.06 * Math.sin(((u - 0.28) / 0.44) * Math.PI);
      } else {
        env = 1 - quinticEase((u - 0.72) / 0.28);
      }
      out.pelvisShiftX += dir * 0.56 * env * idleAmt;
      out.hipDropY += 0.46 * env * idleAmt;
      out.shoulderDx += -dir * 0.28 * env * idleAmt;
      out.headDx += -dir * 0.08 * env * idleAmt;
      out.headDy += 0.14 * env * idleAmt;
      out.chestExpand += 0.003 * Math.sin(u * Math.PI) * idleAmt;
      out.propKick += dir * 0.012 * Math.sin(u * Math.PI) * idleAmt;
    } else if (micro.idleKind === 'head-turn') {
      let env = 0;
      if (u < 0.28) {
        env = quinticEase(u / 0.28);
      } else if (u < 0.68) {
        env = 1.0 + Math.sin(((u - 0.28) / 0.40) * Math.PI) * 0.04;
      } else {
        env = 1 - quinticEase((u - 0.68) / 0.32);
      }
      out.headDx += dir * 0.56 * env * idleAmt;
      out.headDy += (-0.34 * Math.sin(u * Math.PI) + 0.10 * env) * idleAmt;
      out.headTilt += dir * 0.016 * env * idleAmt;
      out.shoulderDx += dir * 0.22 * env * idleAmt;
      out.propKick += dir * 0.014 * Math.sin(u * Math.PI) * idleAmt;
    } else if (micro.idleKind === 'look-around') {
      // Calm cervical left-then-right glance ('左右张望') with planted torso (ZERO whole-body pendulum tilt!):
      let scan = 0;
      let alertLift = 0;
      if (u < 0.24) {
        const e = quinticEase(u / 0.24);
        scan = e;
        alertLift = e;
      } else if (u < 0.42) {
        scan = 1.0;
        alertLift = 1.0;
      } else if (u < 0.66) {
        const s = quinticEase((u - 0.42) / 0.24);
        scan = lerp(1.0, -0.85, s);
        alertLift = 0.88;
      } else if (u < 0.82) {
        scan = -0.85;
        alertLift = 0.88;
      } else {
        const r = 1 - quinticEase((u - 0.82) / 0.18);
        scan = -0.85 * r;
        alertLift = 0.88 * r;
      }
      const signedScan = dir * scan;
      out.headDx += signedScan * 0.64 * idleAmt;
      out.headDy += (-0.42 * alertLift + Math.abs(scan) * 0.08) * idleAmt;
      out.headTilt += signedScan * 0.018 * idleAmt;
      out.shoulderDx += signedScan * 0.24 * idleAmt;
      out.chestExpand += 0.003 * alertLift * idleAmt;
      out.propKick += signedScan * 0.022 * idleAmt;
    } else if (micro.idleKind === 'lookup-scan') {
      // Restrained chin-up eaves check ('抬头轻望') driven at the neck without leaning the body backward:
      let liftEnv = 0;
      let panSweep = 0;
      if (u < 0.24) {
        const e = quinticEase(u / 0.24);
        liftEnv = e;
        panSweep = e * 0.65;
      } else if (u < 0.50) {
        const s = (u - 0.24) / 0.26;
        liftEnv = 1.0;
        panSweep = lerp(0.65, 0.90, quinticEase(s));
      } else if (u < 0.78) {
        const s = quinticEase((u - 0.50) / 0.28);
        liftEnv = 0.92;
        panSweep = lerp(0.90, -0.75, s);
      } else {
        const r = 1 - quinticEase((u - 0.78) / 0.22);
        liftEnv = 0.92 * r;
        panSweep = -0.75 * r;
      }
      const signedPan = dir * panSweep;
      out.headDy += -0.92 * liftEnv * idleAmt;
      out.headDx += signedPan * 0.58 * idleAmt;
      out.headTilt += (-0.018 * liftEnv + signedPan * 0.014) * idleAmt;
      out.shoulderDx += signedPan * 0.22 * idleAmt;
      out.bodyPitch += -0.0035 * liftEnv * idleAmt;
      out.chestExpand += 0.0045 * liftEnv * idleAmt;
      out.propKick += signedPan * 0.018 * idleAmt;
    } else if (micro.idleKind === 'hem-breathe') {
      // Calm deep ribcage breath ('深息微定') with whisper-soft lower robe hem settle:
      let inhale = 0;
      let flutter = 0;
      if (u < 0.38) {
        const e = quinticEase(u / 0.38);
        inhale = e;
        flutter = e * 0.35;
      } else if (u < 0.82) {
        const s = (u - 0.38) / 0.44;
        inhale = lerp(1.0, -0.20, quinticEase(s));
        flutter = 0.35 + Math.sin(s * Math.PI) * 0.35;
      } else {
        const r = 1 - quinticEase((u - 0.82) / 0.18);
        inhale = -0.20 * r;
        flutter = 0.35 * r;
      }
      out.chestExpand += inhale * 0.0075 * idleAmt;
      out.headDy += -0.28 * inhale * idleAmt;
      out.headTilt += -0.006 * inhale * idleAmt;
      out.sleeveFlutter += flutter * 0.45 * idleAmt;
      out.propKick += 0.016 * flutter * dir * idleAmt;
    } else if (micro.idleKind === 'shoulder-stretch') {
      // Relaxed standing-watch shoulder ease ('舒肩松颈'):
      let lift = 0;
      let roll = 0;
      if (u < 0.34) {
        const e = quinticEase(u / 0.34);
        lift = e;
        roll = e * 0.45;
      } else if (u < 0.70) {
        const s = (u - 0.34) / 0.36;
        lift = 1.0 - s * 0.35;
        roll = lerp(0.45, -0.55, quinticEase(s));
      } else {
        const r = 1 - quinticEase((u - 0.70) / 0.30);
        lift = 0.65 * r;
        roll = -0.55 * r;
      }
      out.chestExpand += 0.0065 * lift * idleAmt;
      out.headDy += (-0.38 * lift + 0.22 * (1 - lift) * Math.sin(u * Math.PI)) * idleAmt;
      out.headTilt += dir * 0.016 * roll * idleAmt;
      out.shoulderDx += dir * 0.28 * roll * idleAmt;
      out.hipDropY += 0.36 * Math.sin(u * Math.PI) * (1 - lift * 0.5) * idleAmt;
      out.propKick += dir * 0.016 * roll * idleAmt;
    } else if (micro.idleKind === 'steady-palanquin') {
      // Grounded Chaoshan bearer pole-steadying micro-action ('扶轿稳杠'):
      let regripLift = 0;
      let polePress = 0;
      if (u < 0.24) {
        regripLift = quinticEase(u / 0.24);
      } else if (u < 0.68) {
        const s = (u - 0.24) / 0.44;
        regripLift = 1 - quinticEase(Math.min(1, s * 1.6));
        polePress = Math.sin(s * Math.PI) * 0.18 + quinticEase(Math.min(1, s * 1.45)) * 0.82;
      } else {
        const r = 1 - quinticEase((u - 0.68) / 0.32);
        polePress = 0.82 * r;
      }
      out.hipDropY += (0.95 * polePress - 0.16 * regripLift) * idleAmt;
      out.bodyPitch += (0.008 * polePress - 0.003 * regripLift) * idleAmt;
      out.shoulderDx += (0.38 * polePress - 0.12 * regripLift) * idleAmt;
      out.headDy += (0.48 * polePress - 0.26 * regripLift) * idleAmt;
      out.headDx += (0.28 * polePress + dir * 0.12 * Math.sin(u * TAU)) * idleAmt;
      out.headTilt += (0.012 * polePress - 0.006 * regripLift) * idleAmt;
      out.chestExpand += (0.005 * regripLift - 0.0025 * polePress) * idleAmt;
    } else if (micro.idleKind === 'foot-tap') {
      // Restrained grounded heel/toe tap ('轻点石阶', subtle knee cushion without jackhammer bouncing):
      const beatCenters = dir > 0 ? [0.26, 0.60] : [0.34];
      let stompDip = 0;
      let preLift = 0;
      for (let b = 0; b < beatCenters.length; b++) {
        const c = beatCenters[b];
        const d = u - c;
        if (d > -0.12 && d < 0) {
          const p = (d + 0.12) / 0.12;
          preLift = Math.max(preLift, Math.sin(p * Math.PI));
        }
        if (d >= -0.02 && d < 0.18) {
          const p = clamp((d + 0.02) / 0.20, 0, 1);
          const impact = Math.sin(Math.pow(p, 0.65) * Math.PI);
          const weightGain = b === 0 ? 1.0 : 0.86;
          stompDip = Math.max(stompDip, impact * weightGain);
        }
      }
      const postureEnv = Math.sin(u * Math.PI);
      out.hipDropY += stompDip * 1.12 * idleAmt;
      out.pelvisShiftX += dir * stompDip * 0.28 * idleAmt;
      out.bodyPitch += (stompDip * 0.006 - preLift * 0.003) * idleAmt;
      out.headDy += (stompDip * 0.36 - preLift * 0.18) * idleAmt;
      out.headTilt += (stompDip * 0.010 - preLift * 0.005) * idleAmt;
      out.shoulderDx += -dir * stompDip * 0.16 * idleAmt;
      out.chestExpand += (preLift * 0.003 - stompDip * 0.002) * postureEnv * idleAmt;
      out.propKick += (stompDip * 0.032 - preLift * 0.012) * dir * idleAmt;
    } else if (micro.idleKind === 'sigh') {
      if (u < 0.30) {
        const e = quinticEase(u / 0.30);
        out.chestExpand += 0.0075 * e * idleAmt;
        out.headDy += -0.46 * e * idleAmt;
        out.headTilt += -0.008 * e * idleAmt;
      } else if (u < 0.42) {
        out.chestExpand += 0.0075 * idleAmt;
        out.headDy += -0.46 * idleAmt;
        out.headTilt += -0.008 * idleAmt;
      } else if (u < 0.84) {
        const s = (u - 0.42) / 0.42;
        const rel = quinticEase(Math.pow(s, 0.88));
        out.chestExpand += lerp(0.0075, -0.0045, rel) * idleAmt;
        out.headDy += lerp(-0.46, 0.68, rel) * idleAmt;
        out.headTilt += lerp(-0.008, 0.012, rel) * idleAmt;
        out.hipDropY += 0.32 * rel * idleAmt;
        out.propKick += -0.014 * Math.sin(s * Math.PI) * idleAmt;
        if (!spirit) {
          out.sighBreathAlpha = Math.sin(s * Math.PI) * 0.34 * idleAmt;
          out.sighBreathProg = s;
        }
      } else {
        const rec = 1 - quinticEase((u - 0.84) / 0.16);
        out.chestExpand += -0.0045 * rec * idleAmt;
        out.headDy += 0.68 * rec * idleAmt;
        out.headTilt += 0.012 * rec * idleAmt;
        out.hipDropY += 0.32 * rec * idleAmt;
      }
    } else if (micro.idleKind === 'adjust-attire') {
      if (u < 0.24) {
        const e = quinticEase(u / 0.24);
        out.headDy += 0.56 * e * idleAmt;
        out.headTilt += 0.012 * e * idleAmt;
        out.headDx += dir * 0.14 * e * idleAmt;
      } else if (u < 0.74) {
        const s = (u - 0.24) / 0.50;
        const brush = Math.sin(s * TAU * 1.15);
        const smoothCrest = 0.5 - 0.5 * Math.cos(s * TAU * 1.15);
        const env = quinticEase(Math.sin(s * Math.PI));
        out.headDy += (0.56 - 0.14 * s + smoothCrest * 0.08) * idleAmt;
        out.headTilt += (0.012 - 0.003 * s) * idleAmt;
        out.headDx += (dir * 0.14 + brush * 0.08) * idleAmt;
        out.shoulderDx += (dir * 0.16 + brush * 0.16) * env * idleAmt;
        out.chestExpand += smoothCrest * 0.003 * env * idleAmt;
        out.propKick += brush * 0.018 * env * idleAmt;
      } else {
        const s = (u - 0.74) / 0.26;
        const straighten = Math.sin(s * Math.PI);
        const rem = 1 - quinticEase(s);
        out.headDy += (0.56 * rem - straighten * 0.24) * idleAmt;
        out.headTilt += 0.012 * rem * idleAmt;
        out.chestExpand += straighten * 0.004 * idleAmt;
        out.propKick += -straighten * 0.010 * idleAmt;
      }
    }
  }

  // 2. Grounded Realistic Dramatic Pose Overrides:
  // STRICTLY zero off-ground cartoon hopping (bodyLiftY = 0), zero rubber squash (squash = 0), zero face pinching (headScaleX = 1)!
  // Drama is conveyed via authentic weighted knee-flex CoG sink (hipDropY), thoracic recoil/poise (bodyPitch),
  // sharp cervical head tilt/snap, and physical pendulum momentum (propKick).
  if (micro.overrideKind !== 'none' && ow > 0.01) {
    const t = clamp(micro.overrideT, 0, 1);
    const pwr = clamp(micro.overrideIntensity, 0.55, 1.3) * ow;
    const dir = micro.overrideDir;

    if (micro.overrideKind === 'startle-recoil') {
      // Grounded human startle:
      // 0..0.14 sharp gasp & defensive knee-drop brace -> 0.14..0.52 poised alert recoil hold -> 0.52..1.0 calm weighted recovery
      if (t < 0.14) {
        const s = t / 0.14;
        const snap = 1 - Math.pow(1 - s, 3);
        out.hipDropY += 3.1 * snap * pwr;
        out.bodyPitch += -0.028 * snap * pwr;
        out.headDx += dir * 1.15 * snap * pwr;
        out.headDy += -0.85 * snap * pwr;
        out.headTilt += -0.044 * snap * pwr;
        out.shoulderDx += -dir * 0.85 * snap * pwr;
        out.chestExpand += 0.012 * snap * pwr;
        out.propKick += -dir * 0.16 * snap * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.52 * snap * ow);
      } else if (t < 0.54) {
        const s = (t - 0.14) / 0.40;
        const hold = 1 - s * 0.24;
        out.hipDropY += 2.65 * hold * pwr;
        out.bodyPitch += -0.024 * hold * pwr;
        out.headDx += dir * 1.1 * hold * pwr;
        out.headDy += -0.55 * hold * pwr;
        out.headTilt += -0.036 * hold * pwr;
        out.shoulderDx += -dir * 0.72 * hold * pwr;
        out.chestExpand += 0.008 * hold * pwr;
        out.propKick += Math.sin(s * Math.PI * 1.5) * 0.07 * hold * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.34 * hold * ow);
      } else {
        const s = (t - 0.54) / 0.46;
        const rem = 1 - s * s * (3 - 2 * s);
        out.hipDropY += 2.0 * rem * pwr;
        out.bodyPitch += -0.018 * rem * pwr;
        out.headDx += dir * 0.85 * rem * pwr;
        out.headTilt += -0.026 * rem * pwr;
        out.shoulderDx += -dir * 0.5 * rem * pwr;
      }
    } else if (micro.overrideKind === 'startle-freeze') {
      // Alert grounded stillness & crisp head-turn toward the sound source
      if (t < 0.16) {
        const s = t / 0.16;
        const snap = 1 - Math.pow(1 - s, 3);
        out.hipDropY += 1.65 * snap * pwr;
        out.bodyPitch += 0.018 * snap * pwr;
        out.headDx += dir * 1.18 * snap * pwr;
        out.headDy += -0.75 * snap * pwr;
        out.headTilt += -0.032 * snap * pwr;
        out.shoulderDx += dir * 0.58 * snap * pwr;
        out.propKick += dir * 0.08 * snap * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.34 * snap * ow);
      } else if (t < 0.62) {
        const s = (t - 0.16) / 0.46;
        const hold = 1 - s * 0.16;
        out.hipDropY += 1.35 * hold * pwr;
        out.bodyPitch += 0.016 * hold * pwr;
        out.headDx += dir * 1.12 * hold * pwr;
        out.headDy += -0.58 * hold * pwr;
        out.headTilt += -0.028 * hold * pwr;
        out.shoulderDx += dir * 0.52 * hold * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.2 * hold * ow);
      } else {
        const s = (t - 0.62) / 0.38;
        const rem = 1 - s * s * (3 - 2 * s);
        out.hipDropY += 1.1 * rem * pwr;
        out.bodyPitch += 0.013 * rem * pwr;
        out.headDx += dir * 0.9 * rem * pwr;
        out.headTilt += -0.022 * rem * pwr;
        out.shoulderDx += dir * 0.42 * rem * pwr;
      }
    } else if (micro.overrideKind === 'dialogue-declamation') {
      // Composed grounded speaking poise: slight inhale -> earnest forward upper-spine lean -> calm settle
      if (t < 0.18) {
        const s = t / 0.18;
        const e = s * s * (3 - 2 * s);
        out.chestExpand += 0.009 * e * pwr;
        out.headDy += -0.65 * e * pwr;
        out.headTilt += -0.014 * e * pwr;
      } else if (t < 0.60) {
        const s = (t - 0.18) / 0.42;
        const engage = Math.sin(Math.min(1, s * 1.25) * Math.PI * 0.5);
        out.hipDropY += 0.85 * engage * pwr;
        out.bodyPitch += 0.018 * engage * pwr;
        out.headDx += 0.82 * engage * pwr;
        out.headDy += 0.45 * engage * pwr;
        out.headTilt += 0.018 * engage * pwr;
        out.shoulderDx += 0.52 * engage * pwr;
        out.chestExpand += 0.008 * engage * pwr;
        out.propKick += 0.045 * engage * pwr;
      } else {
        const s = (t - 0.60) / 0.40;
        const rem = 1 - s * s * (3 - 2 * s);
        out.hipDropY += 0.85 * rem * pwr;
        out.bodyPitch += 0.018 * rem * pwr;
        out.headDx += 0.82 * rem * pwr;
        out.headTilt += 0.018 * rem * pwr;
        out.shoulderDx += 0.52 * rem * pwr;
      }
    } else if (micro.overrideKind === 'dialogue-shout') {
      // Authoritative grounded exclamation: firm stance plant + open ribcage + decisive chin lift (zero hopping or buzz!)
      if (t < 0.14) {
        const s = t / 0.14;
        const e = s * s * (3 - 2 * s);
        out.hipDropY += 1.8 * e * pwr;
        out.bodyPitch += -0.012 * e * pwr;
        out.chestExpand += 0.013 * e * pwr;
        out.headDy += 0.55 * e * pwr;
        out.shoulderDx += -0.45 * e * pwr;
      } else if (t < 0.54) {
        const s = (t - 0.14) / 0.40;
        const snap = 1 - Math.pow(1 - Math.min(1, s * 1.9), 3);
        out.hipDropY += 2.25 * snap * pwr;
        out.bodyPitch += 0.028 * snap * pwr;
        out.headDx += 1.12 * snap * pwr;
        out.headDy += -1.05 * snap * pwr;
        out.headTilt += -0.032 * snap * pwr;
        out.shoulderDx += 0.82 * snap * pwr;
        out.chestExpand += 0.015 * snap * pwr;
        out.propKick += 0.11 * snap * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.48 * snap * ow);
      } else {
        const s = (t - 0.54) / 0.46;
        const rem = 1 - s * s * (3 - 2 * s);
        out.hipDropY += 2.1 * rem * pwr;
        out.bodyPitch += 0.025 * rem * pwr;
        out.headDx += 0.95 * rem * pwr;
        out.headDy += -0.75 * rem * pwr;
        out.headTilt += -0.024 * rem * pwr;
        out.shoulderDx += 0.68 * rem * pwr;
        out.dramaticRimAlpha = Math.max(out.dramaticRimAlpha, 0.22 * rem * ow);
      }
    }
  }

  return out;
}

function posMod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

interface CharPuppetParts {
  srcW: number;
  srcH: number;
  /** Full intact body minus ONLY isolated hanging pendulum prop & rear trailing hair/ribbon */
  idleBody: HTMLCanvasElement;
  /** Isolated hanging pendulum prop canvas (lantern, keys, ladle) */
  lantern?: HTMLCanvasElement;
  lanternPivotX?: number;
  lanternPivotY?: number;
  /** Isolated trailing rear ponytail & silk ribbons canvas (e.g. Xiaoying) */
  hairTrail?: HTMLCanvasElement;
  hairPivotX?: number;
  hairPivotY?: number;
  /** Isolated shoulder-pivoted extended lead arm canvas (e.g. Ayong) preventing neck-strip shear */
  leadArm?: HTMLCanvasElement;
  armPivotX?: number;
  armPivotY?: number;
}

const puppetCache = new WeakMap<
  HTMLImageElement | HTMLCanvasElement,
  Map<string, CharPuppetParts>
>();

function makeOffscreen(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getCharPuppetParts(
  img: HTMLImageElement | HTMLCanvasElement,
  metrics: SpriteMetrics,
  cid: string,
  profile: CharRigProfile,
): CharPuppetParts | null {
  if (!profile.lanternBox && !profile.hairTrailBox && !profile.leadArmBox) return null;

  let byCid = puppetCache.get(img);
  if (!byCid) {
    byCid = new Map();
    puppetCache.set(img, byCid);
  }
  const existing = byCid.get(cid);
  if (existing) return existing;

  const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (srcW <= 4 || srcH <= 4) return null;

  const topPx = metrics.topY * srcH;
  const botPx = metrics.bottomY * srcH;
  const contentH = Math.max(12, botPx - topPx);
  const leftPx = metrics.leftX * srcW;
  const rightPx = metrics.rightX * srcW;
  const contentW = Math.max(12, rightPx - leftPx);

  const ib = makeOffscreen(srcW, srcH);
  if (!ib) return null;
  const ibctx = ib.getContext('2d');
  if (!ibctx) return null;
  ibctx.drawImage(img, 0, 0);

  const parts: CharPuppetParts = {
    srcW,
    srcH,
    idleBody: ib,
  };

  if (profile.lanternBox) {
    const [lx0, ly0, lx1, ly1, lpx, lpy] = profile.lanternBox;
    const x0 = leftPx + contentW * lx0;
    const y0 = topPx + contentH * ly0;
    const x1 = leftPx + contentW * lx1;
    const y1 = topPx + contentH * ly1;
    const lf = Math.max(3, contentH * 0.02);

    const lc = makeOffscreen(srcW, srcH);
    const lmask = makeOffscreen(srcW, srcH);
    const lctx = lc?.getContext('2d');
    const lmctx = lmask?.getContext('2d');
    if (lc && lmask && lctx && lmctx) {
      lctx.drawImage(img, 0, 0);

      const vg = lmctx.createLinearGradient(0, y0, 0, y0 + lf * 1.4);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,1)');
      lmctx.fillStyle = vg;
      lmctx.fillRect(x0, y0, x1 - x0 + 6, y1 - y0 + 6);

      lmctx.globalCompositeOperation = 'destination-in';
      const hg = lmctx.createLinearGradient(x0, 0, x0 + lf * 1.2, 0);
      hg.addColorStop(0, 'rgba(0,0,0,0)');
      hg.addColorStop(1, 'rgba(0,0,0,1)');
      lmctx.fillStyle = hg;
      lmctx.fillRect(x0, y0, x1 - x0 + 6, y1 - y0 + 6);

      lctx.globalCompositeOperation = 'destination-in';
      lctx.drawImage(lmask, 0, 0);

      ibctx.globalCompositeOperation = 'destination-out';
      ibctx.drawImage(lmask, 0, 0);
      ibctx.globalCompositeOperation = 'source-over';

      parts.lantern = lc;
      parts.lanternPivotX = (leftPx + contentW * lpx) / srcW;
      parts.lanternPivotY = (topPx + contentH * lpy) / srcH;
    }
  }

  if (profile.hairTrailBox) {
    const [hx0, hy0, hx1, hy1, hpx, hpy] = profile.hairTrailBox;
    const x0 = Math.max(0, leftPx + contentW * hx0 - 4);
    const y0 = Math.max(0, topPx + contentH * hy0 - 4);
    const x1Top = leftPx + contentW * hx1;
    // Taper inward along the lower half to cleanly clear shoulder armor / tassels
    const x1Bot = leftPx + contentW * Math.max(hx0 + 0.1, hx1 - 0.068);
    const y1 = Math.min(srcH, topPx + contentH * hy1);
    const hf = Math.max(4, contentW * 0.045);

    const hc = makeOffscreen(srcW, srcH);
    const hmask = makeOffscreen(srcW, srcH);
    const hctx = hc?.getContext('2d');
    const hmctx = hmask?.getContext('2d');
    if (hc && hmask && hctx && hmctx) {
      hctx.drawImage(img, 0, 0);

      // Tapered polygon following the clean white air-gap behind the neck/shoulder
      hmctx.save();
      hmctx.beginPath();
      hmctx.moveTo(x0, y0);
      hmctx.lineTo(x1Top, y0);
      hmctx.lineTo(x1Top, topPx + contentH * (hy0 + (hy1 - hy0) * 0.3));
      hmctx.lineTo(x1Bot, topPx + contentH * (hy0 + (hy1 - hy0) * 0.52));
      hmctx.lineTo(x1Bot, y1);
      hmctx.lineTo(x0, y1);
      hmctx.closePath();
      // Feather smoothly at the right hair-tie attachment edge so ponytail blends seamlessly
      const fg = hmctx.createLinearGradient(x1Top - hf, 0, x1Top + 1, 0);
      fg.addColorStop(0, 'rgba(0,0,0,1)');
      fg.addColorStop(0.62, 'rgba(0,0,0,0.92)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      hmctx.fillStyle = fg;
      hmctx.fill();
      hmctx.restore();

      hctx.globalCompositeOperation = 'destination-in';
      hctx.drawImage(hmask, 0, 0);

      ibctx.globalCompositeOperation = 'destination-out';
      ibctx.drawImage(hmask, 0, 0);
      ibctx.globalCompositeOperation = 'source-over';

      parts.hairTrail = hc;
      parts.hairPivotX = (leftPx + contentW * hpx) / srcW;
      parts.hairPivotY = (topPx + contentH * hpy) / srcH;
    }
  }

  if (profile.leadArmBox) {
    const [ax0, ay0, ax1, ay1, apx, apy] = profile.leadArmBox;
    const x0 = Math.max(0, Math.floor(leftPx + contentW * ax0 - 2));
    const y0 = Math.max(0, Math.floor(topPx + contentH * ay0 - 2));
    const x1 = Math.min(srcW, Math.ceil(leftPx + contentW * ax1 + 2));
    const y1 = Math.min(srcH, Math.ceil(topPx + contentH * ay1 + 2));
    const pivX = leftPx + contentW * apx;
    const pivY = topPx + contentH * apy;
    const sockRx = Math.max(4, contentW * 0.042);
    const sockRy = Math.max(4, contentH * 0.042);

    const ac = makeOffscreen(srcW, srcH);
    const actx = ac?.getContext('2d');
    if (ac && actx && x1 > x0 && y1 > y0) {
      actx.drawImage(img, 0, 0);
      const subW = srcW;
      const subH = y1 - y0;
      const armData = actx.getImageData(0, y0, subW, subH);
      const bodyData = ibctx.getImageData(0, y0, subW, subH);
      const ad = armData.data;
      const bd = bodyData.data;

      // Clear everything above y0 or below y1 on the isolated arm canvas
      if (y0 > 0) actx.clearRect(0, 0, srcW, y0);
      if (y1 < srcH) actx.clearRect(0, y1, srcW, srcH - y1);

      for (let ly = 0; ly < subH; ly++) {
        const py = y0 + ly;
        const ry = (py - topPx) / contentH;
        const rowOff = ly * subW * 4;
        for (let px = 0; px < subW; px++) {
          const idx = rowOff + px * 4 + 3;
          if (ad[idx] === 0 && bd[idx] === 0) continue;
          const rx = (px - leftPx) / contentW;
          let m = 0;
          if (ry >= ay0 && ry <= ay1 && rx >= ax0) {
            if (ry < 0.195) {
              m = clamp((rx - (ax0 + 0.005)) / 0.025, 0, 1);
            } else {
              const botFade = 1 - clamp((ry - (ay1 - 0.012)) / 0.012, 0, 1);
              const seamRx = (ax0 + 0.018) - Math.max(0, (ry - 0.265) * 0.25);
              const leftFade = clamp((rx - (seamRx - 0.016)) / 0.032, 0, 1);
              m = leftFade * botFade;
            }
          }
          if (m <= 0.001) {
            ad[idx] = 0;
          } else {
            // Retain a soft circular shoulder-socket cap on idleBody so rotating [-0.14..+0.48] rad is 100% gap-free
            const dxS = (px - pivX) / sockRx;
            const dyS = (py - pivY) / sockRy;
            const socketKeep = Math.max(0, 1 - Math.hypot(dxS, dyS));
            const eraseM = m * (1 - 0.85 * socketKeep);
            ad[idx] = Math.round(ad[idx] * m);
            bd[idx] = Math.round(bd[idx] * (1 - eraseM));
          }
        }
      }
      actx.putImageData(armData, 0, y0);
      ibctx.putImageData(bodyData, 0, y0);

      parts.leadArm = ac;
      parts.armPivotX = pivX / srcW;
      parts.armPivotY = pivY / srcH;
    }
  }

  byCid.set(cid, parts);
  return parts;
}

let _walkCellScratchCanvas: HTMLCanvasElement | null = null;
let _walkCellScratchCtx: CanvasRenderingContext2D | null = null;

function getWalkCellScratchCtx(minW: number, minH: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!_walkCellScratchCanvas) {
    _walkCellScratchCanvas = document.createElement('canvas');
    _walkCellScratchCtx = _walkCellScratchCanvas.getContext('2d');
  }
  if (!_walkCellScratchCanvas || !_walkCellScratchCtx) return null;
  if (_walkCellScratchCanvas.width < minW) _walkCellScratchCanvas.width = Math.ceil(minW + 16);
  if (_walkCellScratchCanvas.height < minH) _walkCellScratchCanvas.height = Math.ceil(minH + 16);
  return _walkCellScratchCtx;
}

/**
 * Vertex-welded multi-strip horizontal skinning anchored cleanly at the bottom edge of the band:
 * Evaluates `evalStrip` at all `strips + 1` shared horizontal boundaries (`u = 1 - k / strips`),
 * welding adjacent strip top/bottom Y coordinates to `0.000px` with local-scale subpixel anti-alias
 * padding so breathing & knee-flex never create scanline gaps or double-line seam blur!
 */
function drawSkinnedStrips(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  srcW: number,
  srcH: number,
  drawW: number,
  drawH: number,
  topFrac: number,
  botFrac: number,
  strips: number,
  evalStrip: (u: number) => { dx: number; dy: number; sx: number },
  spineCenterX = 0,
): void {
  const contentFrac = Math.max(0.05, botFrac - topFrac);
  const srcTop = topFrac * srcH;
  const srcSpan = contentFrac * srcH;
  const dstTop = (topFrac - 0.5) * drawH;
  const dstSpan = contentFrac * drawH;

  const boundaryDx = new Float64Array(strips + 1);
  const boundaryDy = new Float64Array(strips + 1);
  const boundarySx = new Float64Array(strips + 1);
  let maxAbsDx = 0;
  let maxAbsDy = 0;
  for (let k = 0; k <= strips; k++) {
    const u = 1.0 - k / strips;
    const b = evalStrip(u);
    boundaryDx[k] = b.dx;
    boundaryDy[k] = b.dy;
    boundarySx[k] = b.sx;
    if (Math.abs(b.dx) > maxAbsDx) maxAbsDx = Math.abs(b.dx);
    if (Math.abs(b.dy) > maxAbsDy) maxAbsDy = Math.abs(b.dy);
  }

  const padSrc = 0.65;
  const callerAlpha = ctx.globalAlpha;
  let targetCtx: CanvasRenderingContext2D = ctx;
  let offsetX = 0;
  let offsetY = 0;
  let scratchBufW = 0;
  let scratchBufH = 0;

  if (callerAlpha < 0.992 && typeof document !== 'undefined') {
    const padX = Math.ceil(maxAbsDx + 10);
    const padY = Math.ceil(maxAbsDy + 10);
    scratchBufW = Math.max(16, Math.ceil(drawW * 1.04 + padX * 2));
    scratchBufH = Math.max(16, Math.ceil(drawH + padY * 2));
    const sctx = getWalkCellScratchCtx(scratchBufW, scratchBufH);
    if (sctx) {
      sctx.clearRect(0, 0, scratchBufW, scratchBufH);
      sctx.globalAlpha = 1;
      targetCtx = sctx;
      offsetX = scratchBufW * 0.5;
      offsetY = scratchBufH * 0.5;
    }
  }

  for (let i = 0; i < strips; i++) {
    const f0 = i / strips;
    const f1 = (i + 1) / strips;

    const s0 = srcTop + f0 * srcSpan;
    const s1 = srcTop + f1 * srcSpan;
    const y0 = dstTop + f0 * dstSpan + boundaryDy[i];
    const y1 = dstTop + f1 * dstSpan + boundaryDy[i + 1];

    const rawSh = s1 - s0;
    const rawDh = y1 - y0;
    if (rawSh <= 0.25 || rawDh <= 0.05) continue;

    const localScaleY = rawDh / rawSh;
    const padTop = i > 0 ? Math.min(padSrc, s0) : 0;
    const padBot = i < strips - 1 ? Math.min(padSrc, srcH - s1) : 0;

    const sy = s0 - padTop;
    const syEnd = s1 + padBot;
    const sh = syEnd - sy;
    if (sh <= 0.25) continue;

    const dyPos = y0 - padTop * localScaleY + offsetY;
    const dh = rawDh + (padTop + padBot) * localScaleY;

    const sx = (boundarySx[i] + boundarySx[i + 1]) * 0.5;
    const dx = (boundaryDx[i] + boundaryDx[i + 1]) * 0.5;
    const dw = drawW * sx;
    // Scale strictly around the character's true anatomical spine center so asymmetric lantern/ponytail sprites never drift sideways!
    const dstX = spineCenterX - (spineCenterX + drawW * 0.5) * sx + dx + offsetX;

    targetCtx.drawImage(
      img,
      0,
      sy,
      srcW,
      sh,
      dstX,
      dyPos,
      dw,
      dh,
    );
  }

  if (targetCtx !== ctx && scratchBufW > 0 && scratchBufH > 0) {
    ctx.drawImage(
      targetCtx.canvas,
      0,
      0,
      scratchBufW,
      scratchBufH,
      -offsetX,
      -offsetY,
      scratchBufW,
      scratchBufH,
    );
  }
}

export interface CharIdlePerlinSample {
  /** Non-linear shaped postural upper-torso lateral micro-drift in [-1, 1] (soft dwell near center, zero linear seesaw) */
  torsoDriftX: number;
  /** Phase-lagged counter-balanced pelvic micro-poise in [-1, 1] */
  pelvisCounterX: number;
  /** Non-linear respiratory depth modulation in [-1, 1] */
  breathDepthMod: number;
  /** Non-linear respiratory tempo modulation in [-1, 1] */
  breathRateMod: number;
  /** Subtle cervical/ocular non-linear gaze micro-wander X in [-1, 1] */
  headMicroX: number;
  /** Subtle cervical/chin non-linear breath-coupled poise Y in [-1, 1] */
  headMicroY: number;
  /** Soft grounded knee micro-relaxation in [0, 1] during passive exhalation (soles locked at y=0) */
  kneeRelax01: number;
  /** Combined non-linear breath fullness envelope in [0, 1] */
  swell01: number;
}

/**
 * Soft-knee non-linear curve `sign(x) * |x|^gamma`:
 * Suppresses constant-velocity zero crossings (eliminating mechanical pendulum / paper-cutout sway)
 * so characters linger calmly near equilibrium and ease organically into & out of micro-shifts.
 */
function shapeNonLinearDrift(v: number, gamma = 1.42): number {
  const c = clamp(v, -1, 1);
  return c === 0 ? 0 : Math.sign(c) * Math.pow(Math.abs(c), gamma);
}

/**
 * Multi-octave Gradient Perlin Noise + phase-warped smooth-sine synthesizer for human idle biomechanics:
 * Replaces uniform linear sine oscillators with non-repeating, non-linear postural & respiratory drift.
 */
export function sampleCharIdlePerlinOffset(
  time: number,
  seed: number,
  breathWave = 0,
): CharIdlePerlinSample {
  const s = seed * 2.7183 + 11.37;

  // 1) Multi-octave 1D/2D Perlin postural drift + phase-warped smooth-sine interpolation
  const pSlow = perlin1D(time * 0.145 + s);
  const pMid = perlin1D(time * 0.34 + s * 1.63 + 23.7);
  const phaseWarp = perlin1D(time * 0.11 + s * 0.89 + 41.2) * 1.35;
  const warpedSine = Math.sin(time * 0.28 + s * 0.53 + phaseWarp);
  const rawTorso = clamp(pSlow * 0.54 + pMid * 0.22 + warpedSine * 0.24, -1, 1);
  const torsoDriftX = shapeNonLinearDrift(rawTorso, 1.45);

  // Counter-balanced pelvic micro-poise evaluated with a subtle physiological phase lag
  const pPelvisLag = perlin1D((time - 0.55) * 0.145 + s);
  const pelvisCounterX = -shapeNonLinearDrift(clamp(pPelvisLag * 0.68 + warpedSine * 0.32, -1, 1), 1.40) * 0.78;

  // 2) Non-linear respiratory rate & tidal-volume modulation (occasional fuller breath & calm quiet pause)
  const breathDepthRaw = perlin1D(time * 0.18 + s * 2.11 + 67.5) * 0.68 + perlin1D(time * 0.43 + s * 1.29 + 93.1) * 0.32;
  const breathDepthMod = shapeNonLinearDrift(breathDepthRaw, 1.22);
  const breathRateRaw = perlin1D(time * 0.13 + s * 3.07 + 129.4) * 0.72 + perlin1D(time * 0.31 + s * 1.87 + 157.8) * 0.28;
  const breathRateMod = shapeNonLinearDrift(breathRateRaw, 1.25);

  // 3) Delicate 2D Perlin cervical/ocular micro-life (prevents frozen-JPEG look during long neutral holds)
  const rawHeadX = perlin2D(time * 0.26 + s * 0.77, s * 0.39 + 5.7) * 0.70 + pMid * 0.30;
  const rawHeadY = perlin2D(s * 0.61 + 17.3, time * 0.22 + s * 0.93) * 0.68 - breathWave * 0.22;
  const headMicroX = shapeNonLinearDrift(rawHeadX, 1.48);
  const headMicroY = shapeNonLinearDrift(rawHeadY, 1.38);

  // 4) Non-linear breath fullness & passive-exhale grounded knee micro-relaxation
  const swellLinear = clamp(0.5 + 0.32 * pSlow + 0.18 * breathWave, 0, 1);
  const swell01 = quinticEase(swellLinear);
  const exhalePhase01 = clamp((-breathWave + 0.25) / 1.25, 0, 1);
  const kneeRelax01 = quinticEase(exhalePhase01) * clamp(0.5 + 0.5 * perlin1D(time * 0.21 + s * 1.47 + 204.6), 0.15, 1);

  return {
    torsoDriftX,
    pelvisCounterX,
    breathDepthMod,
    breathRateMod,
    headMicroX,
    headMicroY,
    kneeRelax01,
    swell01,
  };
}

/**
 * Main cohesive character renderer:
 * - Preserves 100% of each hand-painted ink-wash illustration intact (no hip-slicing or leg cloning).
 * - Idle: organic asymmetric breathing, archetype-specific head/prop micro-gestures, conversational
 *   cadence, and breeze-modulated hair/ribbon motion.
 * - Walking: weighted 2-beat grounded step arc, heel-strike cushion squash, forward inclination +
 *   rhythmic cadence rock pivoted at the soles, continuous lower-hem cloth momentum wave, head
 *   counter-stabilization, and physics-synced hanging pendulum props (lanterns, keys, ladle).
 */
export function drawArticulatedCharacter(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  metrics: SpriteMetrics,
  cx: number,
  cy: number,
  drawW: number,
  drawH: number,
  baseRot: number,
  alpha: number,
  params: CharRenderAnimParams,
): void {
  const { cid, livingClock, worldX, rainPhase, reducedMotion, spirit, anim, isWorking, isDancing, walkSheet } = params;
  // Ultra-restrained head gaze micro-offsets (zero horizontal neck shearing)
  const idleGazeX = clamp(params.idleGazeX ?? 0, -0.45, 0.45);
  const idleGazeY = clamp(params.idleGazeY ?? 0, -0.85, 0.95);
  const profile = getCharRigProfile(cid);
  const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (srcW <= 0 || srcH <= 0) return;

  // Grounded 3-phase turn facing: strictly +/-1 full body width (zero cardboard flip squishing!)
  const flipSign: 1 | -1 = anim.turn
    ? anim.turn.visualFacing
    : anim.facingVisual >= 0
      ? 1
      : -1;

  if (profile.legStyle === 'static') {
    const rWalkImg = walkSheet?.img ?? null;
    const rWalkCfg = walkSheet?.config ?? null;
    const rWalkW = rWalkImg ? (rWalkImg instanceof HTMLImageElement ? rWalkImg.naturalWidth : rWalkImg.width) : 0;
    const rWalkH = rWalkImg ? (rWalkImg instanceof HTMLImageElement ? rWalkImg.naturalHeight : rWalkImg.height) : 0;
    const rLocalShiftX = profile.rootCenterX !== undefined ? (0.5 - profile.rootCenterX) * drawW : 0;
    ctx.save();
    if (
      profile.legStyle !== 'static' &&
      rWalkImg &&
      rWalkCfg &&
      rWalkW > 0 &&
      rWalkH > 0 &&
      clamp(anim.walkBlend, 0, 1) > 0.12
    ) {
      const footAnchorY = (metrics.bottomY - 0.5) * drawH;
      const spineX = profile.rootCenterX !== undefined ? 0 : (metrics.torsoCenterX - 0.5) * drawW;
      const cellW = rWalkW / rWalkCfg.frames;
      const standVisH = Math.max(8, (metrics.bottomY - metrics.topY) * drawH);
      const walkDrawH = standVisH / rWalkCfg.figHFrac;
      const walkDrawW = walkDrawH * (cellW / rWalkH);
      const fIdx = computeWalkFrameIndex(anim.stridePhase, rWalkCfg);
      ctx.translate(cx, cy + footAnchorY);
      if (baseRot !== 0) ctx.rotate(baseRot);
      ctx.scale(flipSign, 1);
      if (alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.drawImage(
        rWalkImg,
        fIdx * cellW,
        0,
        cellW,
        rWalkH,
        spineX - walkDrawW * 0.5,
        -rWalkCfg.footYFrac * walkDrawH,
        walkDrawW,
        walkDrawH,
      );
    } else if (params.rescuePosture && params.rescuePosture.weight > 0.05 && profile.legStyle !== 'static') {
      const rp = params.rescuePosture;
      const rw = clamp(rp.weight, 0, 1);
      const rScale = clamp(drawH / 185, 0.78, 1.24);
      const spineX = ((profile.rootCenterX ?? metrics.torsoCenterX) - 0.5) * drawW;
      ctx.translate(cx, cy);
      if (baseRot !== 0) ctx.rotate(baseRot);
      ctx.scale(flipSign, 1);
      if (alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);
      drawSkinnedStrips(
        ctx,
        img,
        srcW,
        srcH,
        drawW,
        drawH,
        metrics.topY,
        metrics.bottomY,
        16,
        (u) => ({
          dx: rLocalShiftX + rw * rp.forwardLeanPx * rScale * quinticEase((u - 0.28) / 0.50),
          dy:
            rw * rp.kneeDipPx * rScale * quinticEase((u - 0.05) / 0.39) +
            rw * rp.headNodPx * rScale * quinticEase((u - 0.74) / 0.09),
          sx: 1,
        }),
        spineX,
      );
    } else {
      ctx.translate(cx, cy);
      if (baseRot !== 0) ctx.rotate(baseRot);
      ctx.scale(flipSign, 1);
      if (alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.drawImage(img, -drawW * 0.5 + rLocalShiftX, -drawH * 0.5, drawW, drawH);
    }
    ctx.restore();
    return;
  }

  // Use livingClock (or rainPhase fallback) so characters dramatically freeze in Spirit Realm stillness!
  const t = livingClock !== undefined ? livingClock : rainPhase;
  const seed = anim.idleSeed;
  const wb = clamp(anim.walkBlend, 0, 1);
  const amp = clamp(anim.strideAmp, 0, 1);
  const effAmp = amp * (0.30 + 0.70 * amp);
  const phase = anim.stridePhase;
  const idleFactor = (1 - wb * 0.88) * (spirit ? 0.18 : 1.0);

  // Check if a loaded multi-frame hand-painted walk sprite sheet is active
  const walkImg = walkSheet?.img ?? null;
  const walkCfg = walkSheet?.config ?? null;
  const walkSheetW = walkImg
    ? walkImg instanceof HTMLImageElement
      ? walkImg.naturalWidth
      : walkImg.width
    : 0;
  const walkSheetH = walkImg
    ? walkImg instanceof HTMLImageElement
      ? walkImg.naturalHeight
      : walkImg.height
    : 0;
  const hasWalkSheet = Boolean(walkImg && walkCfg && walkSheetW > 0 && walkSheetH > 0);
  // Wide quintic-eased crossfade + opacity-preserving dissolve eliminates both abrupt snaps
  // and the 25% midpoint ghost-transparency dip when transitioning from walking to standing.
  const walkSheetMix = computeWalkSheetMix(wb, hasWalkSheet);
  const standDissolveAlpha =
    walkSheetMix <= 0.005 ? 1 : walkSheetMix >= 0.995 ? 0 : clamp(1 - Math.max(0, walkSheetMix - 0.38) / 0.62, 0, 1);
  const walkDissolveAlpha =
    walkSheetMix <= 0.005 ? 0 : walkSheetMix >= 0.995 ? 1 : clamp(walkSheetMix / 0.62, 0, 1);
  const stopSettleEnv = !reducedMotion && !spirit ? clamp(anim.stopSettle ?? 0, 0, 1) : 0;

  // Heartbeat-coupled cardiorespiratory breathing (live BPM -> C2 tidal curve + subtle cardiac pulse)
  const phys = anim.physiology;
  const breathCycle = phys ? phys.breathWave : sampleCardioBreathCurve(t / profile.breathPeriod + seed * 0.159, 0);
  const clavicleWave = phys ? phys.clavicleWave : sampleCardioBreathCurve(t / profile.breathPeriod + seed * 0.159 - 0.068, 0);
  const cardiacPulse = phys ? phys.cardiacPulse : 0;
  const breathScale = spirit ? 0.16 : 1.0;
  const heightScale = clamp(drawH / 185, 0.78, 1.24);

  const microPose = evaluateCharMicroPose(anim.micro, idleFactor, spirit);
  const exprPose = evaluateCharExpressionPose(anim.expression, wb, anim.micro.overrideWeight, spirit);
  const socialWeight = clamp(anim.social?.weight ?? 0, 0, 1);
  const gazeWeight = clamp(anim.gaze?.weight ?? 0, 0, 1);
  const microIdleScale =
    microPose.idleSuppression *
    (1 - clamp(anim.expression?.blend ?? 0, 0, 1) * 0.72) *
    (1 - socialWeight * 0.75) *
    (1 - gazeWeight * 0.78);

  // Read smoothed 2nd-order anatomical spring channels (zero jitter, natural human weight & inertia!)
  const kin = anim.kinematics;
  const hipDrop = kin ? kin.hipDrop.value : microPose.hipDropY;
  const spineBend = kin ? kin.spineBend.value : microPose.bodyPitch;
  const headNodSpring = kin ? kin.headNod.value : microPose.headDy;
  const headTiltSpring = kin ? kin.headTilt.value : microPose.headTilt;
  const headShiftSpring = kin ? kin.headShiftX.value : microPose.headDx;
  const shoulderShiftSpring = kin ? kin.shoulderShiftX.value : microPose.shoulderDx;
  const pelvisShiftSpring = kin ? kin.pelvisShiftX.value : microPose.pelvisShiftX;
  const shoulderTightSpring = kin ? kin.shoulderTight.value : exprPose.shoulderShrink;
  const shoulderRiseSpring = kin ? kin.shoulderRiseY.value : exprPose.shoulderRiseY;
  const chestExpandSpring = kin ? kin.chestExpand.value : microPose.chestExpand;

  // Ultra-quiet personality posture tone (strictly sub-pixel so standing characters never weave continuously!)
  const idleStyle = profile.idleStyle ?? 'calm';
  let gestureHeadX = 0;
  let gestureHeadNodY = 0;
  let gestureBreathBoost = 0;

  const idleMicroBlend = clamp(anim.micro.idleBlend ?? 0, 0, 1);
  const ambientIdleFactor = idleFactor * microIdleScale * (1 - idleMicroBlend * 0.82);
  const noiseClock = (anim.idlePerlinClock ?? 0) > 0 ? anim.idlePerlinClock : t;
  let perlinTorsoDriftPx = 0;
  if (ambientIdleFactor > 0.02) {
    const drift = sampleCharIdlePerlinOffset(noiseClock, seed, breathCycle);
    perlinTorsoDriftPx =
      (drift.torsoDriftX * 0.22 + (anim.idlePerlinTorsoX ?? 0) * 0.45 + (params.idleTorsoDx ?? 0) * 0.55) *
      ambientIdleFactor *
      heightScale;
    if (idleStyle === 'elder-lantern') {
      gestureHeadNodY = (-drift.swell01 * 0.16 + drift.headMicroY * 0.10) * ambientIdleFactor;
      gestureHeadX = drift.headMicroX * 0.09 * ambientIdleFactor;
    } else if (idleStyle === 'martial-alert' || idleStyle === 'procession-leader') {
      gestureHeadNodY = (-drift.swell01 * 0.14 + drift.headMicroY * 0.09) * ambientIdleFactor;
      gestureHeadX = drift.headMicroX * 0.10 * ambientIdleFactor;
      gestureBreathBoost = drift.swell01 * 0.13 * ambientIdleFactor;
    } else if (idleStyle === 'youth-eager') {
      gestureHeadX = drift.headMicroX * 0.11 * ambientIdleFactor;
      gestureHeadNodY = (-drift.swell01 * 0.15 + drift.headMicroY * 0.10) * ambientIdleFactor;
      gestureBreathBoost = drift.swell01 * 0.14 * ambientIdleFactor;
    } else if (idleStyle === 'anxious-wait') {
      gestureBreathBoost = drift.swell01 * 0.18 * ambientIdleFactor;
      gestureHeadNodY = drift.headMicroY * 0.16 * ambientIdleFactor;
    } else if (idleStyle === 'sturdy') {
      gestureBreathBoost = drift.swell01 * 0.15 * ambientIdleFactor;
      gestureHeadNodY = drift.headMicroY * 0.08 * ambientIdleFactor;
    } else if (idleStyle === 'laobo-ladle' || idleStyle === 'keeper-keys' || idleStyle === 'scholar-robe') {
      gestureHeadNodY = drift.headMicroY * 0.15 * ambientIdleFactor;
      gestureHeadX = drift.headMicroX * 0.07 * ambientIdleFactor;
    } else {
      gestureHeadX = drift.headMicroX * 0.08 * ambientIdleFactor;
      gestureHeadNodY = (-drift.swell01 * 0.12 + drift.headMicroY * 0.08) * ambientIdleFactor;
    }
    gestureHeadNodY += (anim.idlePerlinHeadY ?? 0) * 0.35 * ambientIdleFactor;
  }

  // Grounded human ribcage/shoulder breathing: gentle upward inhale lift (~0.75..1.15px) + non-linear Perlin breath swell
  const exprBreathDamp = 1 - exprPose.breathTighten * 0.32;
  const fallbackInhale01 = clamp((breathCycle + 0.85) / 1.85, 0, 1);
  const rawTorsoLift = phys
    ? phys.torsoLiftY
    : fallbackInhale01 * clamp(profile.breathAmp * 1.05, 0.72, 1.02);
  const rendererBreathMod = !reducedMotion && !spirit ? clamp(params.idleBreathModY ?? 0, -0.24, 0.28) * (1 - wb) : 0;
  const breathLift =
    clamp(rawTorsoLift * exprBreathDamp + gestureBreathBoost * 0.24 + rendererBreathMod, 0, 1.32) *
    heightScale *
    breathScale;
  const clavicleLagLift = ((clavicleWave - breathCycle) * 0.22 * heightScale) * (1 - wb * 0.5) * breathScale;
  const cardiacChestMicro =
    phys && phys.arousal > 0.45 && !spirit
      ? (cardiacPulse - 0.16) * (phys.arousal - 0.45) * 0.22 * heightScale * (1 - wb * 0.65)
      : 0;
  // Subtle 3D ribcage lateral breadth expansion around spineCenterX (~0.45% strictly in u = 0.45..0.75; 1.000 on legs & head!)
  const totalChestExpand = clamp(
    ((phys ? phys.chestExpand : (fallbackInhale01 * 0.0052 - 0.0006)) +
      chestExpandSpring * 0.65 -
      shoulderTightSpring * 0.45) *
      exprBreathDamp *
      breathScale,
    -0.0042,
    0.0056,
  );

  // Adi coiling/tying rope in Ch1 (grounded vertical weight settle without sideways rocking)
  const workCycle = isWorking && wb < 0.15 && !spirit ? posMod(t * 0.68 + seed * 0.159, 1) : -1;
  const workPulse = workCycle >= 0 ? Math.sin(Math.pow(workCycle, 0.72) * TAU) : 0;

  // Ch2 Xiaoying grounded Chaoshan Yingge lead-dance rhythm (pinned soles, elastic 2-beat knee bounce, crisp shoulder poise)
  const danceActive = Boolean(isDancing) && wb < 0.12 && !spirit;
  const danceBeat = danceActive ? t * 3.15 : 0;
  const danceDownbeat = danceActive ? Math.pow(Math.max(0, Math.sin(danceBeat)), 1.65) : 0;
  const danceKneeDipPx = danceDownbeat * 2.6 * heightScale;
  const dancePoiseDx = danceActive ? Math.sin(danceBeat * 0.5) * 1.65 * heightScale : 0;

  const footAnchorLocalY = (metrics.bottomY - 0.5) * drawH;
  const effTorsoCenterFrac = profile.rootCenterX ?? metrics.torsoCenterX;
  const spineCenterX = (effTorsoCenterFrac - 0.5) * drawW;
  const localRootShiftX = profile.rootCenterX !== undefined ? (0.5 - profile.rootCenterX) * drawW : 0;

  // 3-Layer Biomechanical Gait Rig + Foot-Ground Adhesion + Cadence-Coupled CoG Sway-Compensation
  const gait = anim.gait ?? evaluateCharGaitRig(phase, wb, amp, cid, anim.accelBias ?? 0);
  const adhesion = gait.adhesion;
  const cogComp =
    anim.cogComp ??
    evaluateCharCogCompensation(
      phase,
      wb > 0.02 ? anim.speed / Math.max(24, profile.strideLen * 0.5) : 0,
      wb,
      amp,
      cid,
      anim.accelBias ?? 0,
      undefined,
      adhesion,
    );
  const gaitTorsoX = gait.torso.x * heightScale;
  const footIK = cogComp.ik;
  const ikPelvisCorrPx = !reducedMotion && !spirit && footIK?.active ? footIK.pelvisCorrX * heightScale : 0;
  const ikHeightCompPx = !reducedMotion && !spirit && footIK ? footIK.ikHeightCompensationY * heightScale : 0;
  const soleGroundLockPx = !reducedMotion && !spirit && footIK ? footIK.soleGroundLockPx * heightScale : 0;
  const ankleAbsorbDxPx = !reducedMotion && !spirit ? adhesion.ankleAbsorbDx * heightScale : 0;
  const ankleAbsorbDyPx = !reducedMotion && !spirit ? adhesion.ankleAbsorbDy * heightScale : 0;
  const cogAnkleY = cogComp.ankleCompressY * heightScale + ankleAbsorbDyPx * 0.35;
  const cogPelvisY = cogComp.pelvisHeightY * heightScale;
  const cogTorsoY = cogComp.torsoHeightY * heightScale;
  const cogHeadY = cogComp.headHeightY * heightScale;

  // Non-periodic breeze fallback for lantern glow & non-spring paths
  const breezeSample = params.breeze
    ? sampleBreezeField(params.breeze, worldX ?? cx, cy, seed, reducedMotion)
    : null;
  const stageWind = breezeSample ? breezeSample.x : sampleNightWind(worldX ?? cx, t);

  // True physical damped pendulum & shoulder-socket angles driven by spring rig (with wind + walk + turn impulse!)
  const rescueCfg = params.rescuePosture;
  const rescueW = rescueCfg ? clamp(rescueCfg.weight, 0, 1) * (1 - walkSheetMix) : 0;
  const baseLanternSwing = kin ? kin.propAngle.value : 0;
  const lanternSwing = baseLanternSwing + (rescueCfg?.lanternBoostRad ?? 0) * rescueW;
  const hairSwing = kin ? kin.hairAngle.value : 0;
  const baseArmSwing = kin ? kin.armAngle.value : profile.leadArmBox ? 0.24 : 0;
  const armSwing =
    rescueW > 0.005 && rescueCfg?.armAngleOverride !== undefined
      ? lerp(baseArmSwing, rescueCfg.armAngleOverride, rescueW)
      : baseArmSwing;

  const parts =
    (Boolean(profile.lanternBox) || Boolean(profile.hairTrailBox) || Boolean(profile.leadArmBox)) && walkSheetMix < 0.99
      ? getCharPuppetParts(img, metrics, cid, profile)
      : null;

  const drawPendulumProp = (extraDx = 0, extraDy = 0) => {
    if (!parts?.lantern || parts.lanternPivotX === undefined || parts.lanternPivotY === undefined) return;
    const px = (parts.lanternPivotX - 0.5) * drawW + extraDx;
    const py = (parts.lanternPivotY - 0.5) * drawH + extraDy;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(lanternSwing);
    ctx.drawImage(parts.lantern, -parts.lanternPivotX * drawW, -parts.lanternPivotY * drawH, drawW, drawH);
    ctx.restore();
  };

  const drawHairTrailProp = (extraDx = 0, extraDy = 0) => {
    if (!parts?.hairTrail || parts.hairPivotX === undefined || parts.hairPivotY === undefined) return;
    const px = (parts.hairPivotX - 0.5) * drawW + extraDx;
    const py = (parts.hairPivotY - 0.5) * drawH + extraDy;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(hairSwing);
    ctx.drawImage(parts.hairTrail, -parts.hairPivotX * drawW, -parts.hairPivotY * drawH, drawW, drawH);
    ctx.restore();
  };

  const drawLeadArmProp = (extraDx = 0, extraDy = 0) => {
    if (!parts?.leadArm || parts.armPivotX === undefined || parts.armPivotY === undefined) return;
    const px = (parts.armPivotX - 0.5) * drawW + extraDx;
    const py = (parts.armPivotY - 0.5) * drawH + extraDy;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(armSwing);
    ctx.drawImage(parts.leadArm, -parts.armPivotX * drawW, -parts.armPivotY * drawH, drawW, drawH);
    ctx.restore();
  };

  const baseAlpha = clamp(alpha, 0, 1);

  // Grounded pivot-foot world X shift during 3-phase turn (weight transfers onto planted turning foot)
  const turnPivotWorldX = !reducedMotion && anim.turn ? anim.turn.pivotOffsetX * heightScale : 0;
  const turnShoulderLag = !reducedMotion && anim.turn ? anim.turn.shoulderLagPx * heightScale : 0;

  ctx.save();
  // Anchor coordinate frame strictly on the ground perspective contact line beneath the character's soles
  ctx.translate(cx + turnPivotWorldX, cy + footAnchorLocalY + soleGroundLockPx);
  if (baseRot !== 0) ctx.rotate(baseRot);
  ctx.scale(flipSign, 1);

  // 1. Standing / cohesive anatomical body ("立如松、气沉胸肩": planted legs, 3D ribcage breath, stabilized rigid skull)
  if (walkSheetMix < 0.995) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * standDissolveAlpha;
    ctx.translate(0, -footAnchorLocalY);
    const bodyImg = parts?.idleBody ?? img;
    const isLongRobe = profile.legStyle === 'long-robe';
    const walkEnergy = effAmp * wb;
    const totalBreathLift = breathLift * (1 - wb * 0.35);

    const hs = anim.headShoulder;
    const hsLimits = hs?.limits ?? getCharHeadShoulderLimits(cid);
    const shoulderYawShift = clamp((hs ? hs.shoulderYaw : 0) * 0.45 * heightScale, -0.75, 0.75);
    const shoulderScapulaLift = -Math.abs(hs ? hs.shoulderYaw : 0) * 0.42 * heightScale;
    const combinedShoulderDx = clamp(
      (shoulderShiftSpring * 0.62 + shoulderYawShift + turnShoulderLag * 0.55) * heightScale,
      -1.35,
      1.35,
    );
    const rawTotalHeadDx = (idleGazeX * microIdleScale + gestureHeadX + headShiftSpring) * 0.78 * heightScale;
    const maxRenderNeckShear = Math.min(hsLimits.maxNeckShearX * 0.62, 0.95) * heightScale;
    const clampedNeckDx = clamp(rawTotalHeadDx - combinedShoulderDx, -maxRenderNeckShear, maxRenderNeckShear);
    const totalHeadDx = combinedShoulderDx + clampedNeckDx;
    const totalHeadDy = (idleGazeY * microIdleScale + gestureHeadNodY + headNodSpring) * 0.88 + headTiltSpring * 4.5;

    // Directional prop-reach upper-body advance (strictly 0 when standing idle with no reach active!)
    const reachState = anim.reach;
    const reachAdvancePx =
      !reducedMotion && reachState && reachState.weight > 0.01
        ? clamp(reachState.reachPx * 1.35 * heightScale, -3.6, 4.8)
        : 0;
    const isCalmIdleSpine =
      wb < 0.05 && Math.abs(reachAdvancePx) < 0.05 && anim.micro.overrideWeight < 0.05 && anim.startleRecoil < 0.02;
    const rawUpperSpineLeanPx = spineBend * drawH * 0.18;
    const upperSpineLeanPx = isCalmIdleSpine
      ? clamp(rawUpperSpineLeanPx, -0.75, 0.85)
      : clamp(rawUpperSpineLeanPx, -2.6, 3.0);

    // Solid forward gait surge damped by foot-ground adhesion lock (0 when standing idle; stopping settles vertically into knees with zero horizontal surge)
    const turnCrossAtten = 1 - clamp(anim.turn?.crossWindow ?? 0, 0, 1);
    const solidGaitSurgeX = gaitTorsoX * 0.12 * adhesion.swayDampFactor * turnCrossAtten;
    const stopSettleKneeDipPx = stopSettleEnv * (profile.isElder ? 0.85 : 1.10) * heightScale;
    const walkPivotLeanMaxPx =
      wb > 0.01
        ? clamp(cogComp.upperTiltRad * drawH * 0.20 * wb * turnCrossAtten, -2.2, 3.0)
        : 0;
    const noSheetStridePush =
      !hasWalkSheet && walkEnergy > 0.02
        ? clamp((gait.legs.left.x - gait.legs.right.x) * 0.16, -2.2, 2.2) * heightScale * walkEnergy
        : 0;

    // Subtle fabric-hem breeze ONLY on long-robe bottoms (u < 0.15) or during walking; solid trousered legs NEVER wave!
    const hemBreezeSample =
      !reducedMotion && !spirit && params.breeze && (isLongRobe || walkEnergy > 0.05)
        ? sampleBreezeField(params.breeze, params.worldX ?? cx, cy, seed * 0.71)
        : null;
    const hemWindDriftPx = hemBreezeSample
      ? clamp(
          (hemBreezeSample.x * flipSign * (0.55 + hemBreezeSample.gust * 0.35) +
            hemBreezeSample.flutter * (0.18 + hemBreezeSample.gust * 0.22)) *
            (isLongRobe ? (0.42 + 0.58 * walkEnergy) : walkEnergy * 0.55) *
            heightScale,
          isLongRobe ? -0.68 : -0.45,
          isLongRobe ? 0.68 : 0.45,
        )
      : 0;
    const contrappostoPelvisPx = !reducedMotion && !spirit ? pelvisShiftSpring * heightScale * (1 - wb) : 0;

    const evalBodyStrip = (u: number): { dx: number; dy: number; sx: number } => {
      // 1) Grounded knee-flex CoG drop: 0 at soles (u <= 0.05), smooth knee flexion (0.05..0.44),
      // constant 1.0 carry across pelvis/torso/head (u >= 0.44) so upper body drops cleanly with ZERO squash!
      const kneeCarry = quinticEase((u - 0.05) / 0.39);

      // 1b) Full Head -> Torso -> Pelvis -> Knees -> Ankles Gravitational Linkage (0 when standing idle on flat ground)
      const ankleRamp = quinticEase((u - 0.02) / 0.12);
      const pelvisRamp = quinticEase((u - 0.12) / 0.32);
      const torsoRamp = quinticEase((u - 0.46) / 0.26);
      const headRamp = quinticEase((u - 0.74) / 0.14);
      const ankleToPelvisY = lerp(cogAnkleY * ankleRamp, cogPelvisY, pelvisRamp);
      const pelvisToTorsoY = lerp(ankleToPelvisY, cogTorsoY, torsoRamp);
      const fullChainGravityY = lerp(pelvisToTorsoY, cogHeadY, headRamp);

      const walkPivotLeanDx = walkPivotLeanMaxPx * quinticEase((u - 0.04) / 0.92);

      // 2) Anatomical ribcage & shoulder breathing decoupled from cervical-stabilized head:
      //    - Legs & pelvis (u <= 0.38): 0px breath motion (100% planted)
      //    - Ribcage & shoulders (u = 0.38..0.76): rises smoothly to 1.0 at the shoulders/clavicles
      //    - Cervical neck (u = 0.76..0.83): stabilizes down to 0.26 so the head stays calm & level while chest/shoulders breathe!
      const chestRise = quinticEase((u - 0.38) / 0.36);
      const neckBreathDamp = 1 - 0.74 * quinticEase((u - 0.76) / 0.07);
      const ribcageLiftProfile = chestRise * neckBreathDamp;

      // Localized 3D ribcage lateral breadth expansion strictly in u = 0.45..0.75 (0 on legs & 0 on head!)
      const ribcageExpandBell = Math.sin(clamp((u - 0.45) / 0.30, 0, 1) * Math.PI);
      const shoulderBell = Math.sin(clamp((u - 0.56) / 0.20, 0, 1) * Math.PI);

      // 3) Thoracic poise & monotonic shoulder -> rigid-skull horizontal chain (ZERO collar S-kink & ZERO face parallelogram shear!)
      const spineCarry = quinticEase((u - 0.44) / 0.34);
      const shoulderCarry = quinticEase((u - 0.50) / 0.24);
      const neckCarry = quinticEase((u - 0.74) / 0.09);
      const headSolid = neckCarry;
      const upperChainDx = combinedShoulderDx * shoulderCarry + (totalHeadDx - combinedShoulderDx) * neckCarry;

      // 4) Grounded contrapposto hip/pelvis weight shift (0 at soles u <= 0.08, peaks at pelvis, tapers into waist)
      const contrappostoBand = quinticEase((u - 0.08) / 0.28) * (1 - quinticEase((u - 0.46) / 0.22));
      const contrappostoDx = contrappostoPelvisPx * contrappostoBand;

      // 5) Bottom-hem-only cloth rustle strictly on long robes (u = 0.02..0.16) or walking; NEVER on solid trousered legs/knees!
      const hemOnlyBand = Math.sin(clamp((u - 0.02) / 0.14, 0, 1) * Math.PI);
      const hemStrideWave =
        walkEnergy > 0.005
          ? Math.sin(phase - u * 2.4) * (isLongRobe ? 0.52 : 0.28) * hemOnlyBand * walkEnergy
          : 0;
      const hemWindDx =
        hemWindDriftPx !== 0
          ? hemWindDriftPx * hemOnlyBand * (0.78 + 0.22 * Math.sin(t * 1.9 + seed * 1.3 - u * 3.2))
          : 0;
      const hemBreathAmp =
        !reducedMotion && !spirit && isLongRobe
          ? clamp((anim.hemBreathFloat ?? 0) + microPose.sleeveFlutter, 0, 0.85) * (1 - walkEnergy * 0.75)
          : 0;
      let hemBreathDx = 0;
      if (hemBreathAmp > 0.01) {
        const robeHemBand = Math.sin(clamp((u - 0.03) / 0.15, 0, 1) * Math.PI);
        if (robeHemBand > 0.001) {
          const bPhaseRad = phys ? phys.breathPhase * TAU : t * 1.25 + seed;
          hemBreathDx = hemBreathAmp * robeHemBand * Math.sin(bPhaseRad - 0.55) * 0.28 * heightScale;
        }
      }

      const lowerLimbBand = Math.sin(clamp((u - 0.03) / 0.29, 0, 1) * Math.PI);
      const lowerLimbPushDx = noSheetStridePush * lowerLimbBand;
      const reachCarry = quinticEase((u - 0.42) / 0.36);

      // Grounded Ch1 rope-coiling forearm/torso weight rhythm (strictly vertical weight settle, zero mechanical sideways torso rocking)
      const workCarry = clamp((u - 0.44) / 0.36, 0, 1);
      const workDy = Math.abs(workPulse) * 1.35 * workCarry * heightScale;
      const workDx = 0;

      // Grounded palanquin-pole steadying ('扶轿子') with calm upright bearer poise (zero passive left-right spine rocking)
      const holdSedanWeight = !reducedMotion && !spirit ? clamp((anim.holdPalanquinBlend ?? 0) * (1 - wb * 1.2), 0, 1) : 0;
      const holdBrace = !reducedMotion && !spirit ? clamp(anim.holdPalanquinBrace ?? 0, 0, 1) : 0;
      const holdPhaseWarp = holdSedanWeight > 0.01 ? perlin1D(t * 0.32 + seed * 1.37) * 0.95 : 0;
      const holdPoleWave =
        holdSedanWeight > 0.01
          ? 0.45 * Math.sin(t * 1.05 + seed * 0.7 + holdPhaseWarp) + 0.55 * perlin1D(t * 0.42 + seed * 2.1)
          : 0;
      const holdBraceWave = holdBrace > 0.01 ? Math.sin(t * 13.5) * holdBrace : 0;
      const holdArmBand = Math.sin(clamp((u - 0.36) / 0.38, 0, 1) * Math.PI);
      const coupledPoleDx = !reducedMotion ? clamp(params.holdPoleCoupledDx ?? 0, -1.2, 1.2) : 0;
      const coupledPoleDy = !reducedMotion ? clamp(params.holdPoleCoupledDy ?? 0, -3.0, 4.0) : 0;
      const holdDx =
        holdSedanWeight *
          (0.08 * spineCarry + (0.42 * holdBrace + 0.24 * holdBraceWave) * holdArmBand) *
          heightScale +
        coupledPoleDx * (0.35 * spineCarry + 0.45 * holdArmBand);
      const holdDy =
        holdSedanWeight *
          ((0.30 + 0.14 * (0.5 + 0.5 * holdPoleWave) + 1.05 * holdBrace) * kneeCarry +
            0.26 * Math.abs(holdBraceWave) * holdArmBand) *
          heightScale +
        coupledPoleDy * kneeCarry;

      const ankleFlexBand = Math.sin(clamp((u - 0.015) / 0.145, 0, 1) * Math.PI);
      const ankleFlexAbsorbDx = ankleAbsorbDxPx * ankleFlexBand;
      const ikAntiSlipDx = ikPelvisCorrPx * pelvisRamp;

      const danceDy = danceKneeDipPx * kneeCarry;
      const danceDx = dancePoiseDx * spineCarry;
      // Seamless vertex-welded rescue/heaving crouch: soles stay 100% locked at u <= 0.05, knees flex smoothly,
      // and waist/ribcage/shoulders lean forward as one continuous silhouette with zero horizontal cut seam!
      const rescueLeanRamp = rescueW > 0.002 ? quinticEase((u - 0.28) / 0.50) : 0;
      const rescueForwardDx =
        rescueW > 0.002 && rescueCfg ? rescueW * rescueCfg.forwardLeanPx * heightScale * rescueLeanRamp : 0;
      const rescueKneeDy =
        rescueW > 0.002 && rescueCfg
          ? rescueW * (rescueCfg.kneeDipPx * kneeCarry + rescueCfg.headNodPx * headSolid) * heightScale
          : 0;
      // Non-linear Perlin thoracic micro-poise (0 on soles/shins u <= 0.38, softly carried through ribcage/shoulders)
      const perlinRibcagePoiseDx = perlinTorsoDriftPx * quinticEase((u - 0.38) / 0.38);

      return {
        dx:
          localRootShiftX +
          ankleFlexAbsorbDx +
          ikAntiSlipDx +
          contrappostoDx +
          hemStrideWave +
          hemWindDx +
          hemBreathDx +
          lowerLimbPushDx +
          solidGaitSurgeX * pelvisRamp +
          walkPivotLeanDx +
          reachAdvancePx * reachCarry +
          upperSpineLeanPx * spineCarry +
          perlinRibcagePoiseDx +
          workDx +
          danceDx +
          holdDx +
          rescueForwardDx +
          upperChainDx,
        dy:
          (hipDrop + stopSettleKneeDipPx) * kneeCarry +
          danceDy +
          holdDy +
          rescueKneeDy +
          fullChainGravityY -
          totalBreathLift * ribcageLiftProfile -
          cardiacChestMicro * ribcageExpandBell -
          clavicleLagLift * shoulderBell +
          shoulderScapulaLift * shoulderBell +
          shoulderRiseSpring * shoulderBell +
          totalHeadDy * headSolid +
          workDy,
        sx: 1.0 + totalChestExpand * ribcageExpandBell,
      };
    };

    const contentSpanFrac = Math.max(0.05, metrics.bottomY - metrics.topY);
    // Weld isolated rear ponytail/ribbon pivot to exact skinned body coordinates at `hairPivotY`
    if (parts?.hairTrail && parts.hairPivotY !== undefined) {
      const uHairPivot = clamp((metrics.bottomY - parts.hairPivotY) / contentSpanFrac, 0, 1);
      const hp = evalBodyStrip(uHairPivot);
      drawHairTrailProp(hp.dx, hp.dy);
    }

    // When dissolving (`< 0.992` alpha during idle<->walk crossfade), composite `idleBody` + `leadArm`
    // cleanly so the soft shoulder-socket overlap never double-darkens at partial opacity.
    drawSkinnedStrips(
      ctx,
      bodyImg,
      srcW,
      srcH,
      drawW,
      drawH,
      metrics.topY,
      metrics.bottomY,
      24,
      evalBodyStrip,
      spineCenterX,
    );

    // Weld isolated shoulder-pivoted lead arm to the clavicle/shoulder band (`u <= 0.74` to stay 100% immune to head/neck shear)
    if (parts?.leadArm && parts.armPivotY !== undefined) {
      const rawUArm = clamp((metrics.bottomY - parts.armPivotY) / contentSpanFrac, 0, 1);
      const uArmShoulder = Math.min(0.735, rawUArm);
      const ap = evalBodyStrip(uArmShoulder);
      drawLeadArmProp(ap.dx, ap.dy);
    }

    // Weld hanging lantern/keys/ladle pivot to exact skinned body coordinates at `lanternPivotY`
    if (parts?.lantern && parts.lanternPivotY !== undefined) {
      const uLanternPivot = clamp((metrics.bottomY - parts.lanternPivotY) / contentSpanFrac, 0, 1);
      const lp = evalBodyStrip(uLanternPivot);
      drawPendulumProp(lp.dx, lp.dy);
    }

    // Delicate pale Xuan-ink sigh vapor wisp during idle 'sigh' exhale in Living Realm
    if (microPose.sighBreathAlpha > 0.03 && !spirit && walkSheetMix < 0.2) {
      const sp = microPose.sighBreathProg;
      const mouthX = spineCenterX + drawW * 0.14 + sp * 13;
      const mouthY =
        (metrics.topY - 0.5) * drawH + (metrics.bottomY - metrics.topY) * drawH * 0.18 + hipDrop - sp * 7;
      ctx.save();
      ctx.globalAlpha = baseAlpha * microPose.sighBreathAlpha;
      const wg = ctx.createRadialGradient(mouthX, mouthY, 0.8, mouthX, mouthY, 5.5 + sp * 6.5);
      wg.addColorStop(0, 'rgba(235, 242, 246, 0.72)');
      wg.addColorStop(0.55, 'rgba(196, 214, 224, 0.32)');
      wg.addColorStop(1, 'rgba(180, 202, 216, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY, 5.5 + sp * 7.0, 2.8 + sp * 3.2, -0.22, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Restrained Xuan-ink dramatic cue arcs during peak grounded startle/shout moments
    if (microPose.dramaticRimAlpha > 0.08 && !spirit) {
      const topLocalY = (metrics.topY - 0.5) * drawH + hipDrop;
      const headCx = spineCenterX + headShiftSpring;
      const isStartle = anim.micro.overrideKind === 'startle-recoil' || anim.micro.overrideKind === 'startle-freeze';
      ctx.save();
      ctx.globalAlpha = baseAlpha * microPose.dramaticRimAlpha * 0.62;
      ctx.strokeStyle = isStartle ? 'rgba(255, 228, 152, 0.88)' : 'rgba(246, 206, 128, 0.80)';
      ctx.lineWidth = isStartle ? 1.55 : 1.3;
      ctx.lineCap = 'round';
      const rad = Math.max(18, drawW * 0.34);
      const baseAngles = isStartle ? [-2.35, -1.58, -0.78] : [-0.62, -0.22, 0.18];
      for (let i = 0; i < baseAngles.length; i++) {
        const a = baseAngles[i];
        const r0 = rad * 0.84;
        const r1 = rad * (1.04 + (i === 1 ? 0.1 : 0));
        ctx.beginPath();
        ctx.moveTo(headCx + Math.cos(a) * r0, topLocalY + 12 + Math.sin(a) * r0 * 0.72);
        ctx.lineTo(headCx + Math.cos(a) * r1, topLocalY + 12 + Math.sin(a) * r1 * 0.72);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // 2. Multi-frame hand-painted walk cycle rendered with "脚踏实地" sole-pinned IK-Height-Compensation:
  //    Planted soles (u <= 0.06) remain strictly pinned to the scene ground plane (dy = 0, dx = 0),
  //    knees flex smoothly (u = 0.06..0.42), and pelvis/torso/head settle rigidly by `ikPelvisSettleDy`
  //    with zero upward foot-lift, zero sticker sliding, and zero facial distortion!
  if (walkSheetMix > 0.01 && walkImg && walkCfg) {
    const primaryIdx = computeWalkFrameIndex(phase, walkCfg);
    const cellW = walkSheetW / walkCfg.frames;
    const cellH = walkSheetH;
    const standVisibleH = Math.max(8, (metrics.bottomY - metrics.topY) * drawH);
    const walkDrawH = standVisibleH / walkCfg.figHFrac;
    const walkDrawW = walkDrawH * (cellW / cellH);
    const standTorsoOffsetX = profile.rootCenterX !== undefined ? 0 : spineCenterX;
    const cellSrcX = primaryIdx * cellW;
    const baseDstX = standTorsoOffsetX - walkDrawW * 0.5;
    const baseDstY = -walkCfg.footYFrac * walkDrawH;

    // Cadence-coupled CoG Sway-Compensation + Foot-Ground Adhesion + Slope-Adaptive Pelvis IK-Height-Compensation:
    const ankleMicroTilt =
      !reducedMotion && !spirit
        ? adhesion.ankleFlexRad * 0.42 + (footIK ? footIK.ankleAngleRad * 0.28 : 0)
        : 0;
    const ikTorsoTilt = !reducedMotion && !spirit && footIK?.active ? footIK.torsoTiltCorrRad * 0.72 : 0;
    // Match the stopping vertical knee-absorb cushion onto the outgoing walk cell without adding any forward/backward stop-tilt surge!
    const walkTurnAtten = 1 - clamp(anim.turn?.crossWindow ?? 0, 0, 1);
    const stopWalkKneeDip = stopSettleEnv * (profile.isElder ? 0.95 : 1.20) * heightScale;
    const walkRigidTilt = clamp((cogComp.upperTiltRad * 1.04 + ankleMicroTilt + ikTorsoTilt) * walkTurnAtten, -0.028, 0.038);
    const pelvisWalkDx = (gaitTorsoX * 0.14 * adhesion.swayDampFactor + ikPelvisCorrPx * 0.58) * walkTurnAtten;
    const rawPelvisSettleDy =
      cogPelvisY * 0.56 + hipDrop * 0.24 + ikHeightCompPx * 0.36 + ankleAbsorbDyPx * 0.28 + stopWalkKneeDip;
    // Enforce slope-aware "脚踏实地" pelvis-only vertical IK compensation: zero floating on flats,
    // full uphill/downhill pelvic elevation tracking across bridge ramps & veranda perspective slopes!
    const slopeWalkFloorDy = Math.min(-0.35, ikHeightCompPx * 0.72 - 0.45);
    const pelvisSettleDy = clamp(
      footIK?.footPlantLocked ? Math.max(slopeWalkFloorDy, rawPelvisSettleDy) : rawPelvisSettleDy,
      -6.8 * heightScale,
      6.8 * heightScale,
    );

    const drawSolePinnedWalkCell = (srcCellX: number, drawAlpha: number) => {
      if (drawAlpha <= 0.002) return;
      // Fast single-draw fallback when reducedMotion or negligible pelvis/anti-slip compensation
      if (reducedMotion || (Math.abs(pelvisSettleDy) < 0.08 && Math.abs(pelvisWalkDx) < 0.08)) {
        ctx.globalAlpha = drawAlpha;
        ctx.drawImage(walkImg, srcCellX, 0, cellW, cellH, baseDstX, baseDstY, walkDrawW, walkDrawH);
        return;
      }

      const strips = 10;
      const figBotFrac = walkCfg.footYFrac;
      const figTopFrac = Math.max(0, figBotFrac - walkCfg.figHFrac);
      const figSpanFrac = Math.max(0.15, figBotFrac - figTopFrac);

      // When dissolving (< 0.992 alpha during start/stop crossfade), render the 10 strips at 1.0 alpha
      // into an offscreen scratch buffer first so strip overlaps never double-composite into visible bands.
      if (drawAlpha < 0.992 && typeof document !== 'undefined') {
        const padX = Math.ceil(Math.abs(pelvisWalkDx) + 6);
        const padY = Math.ceil(Math.abs(pelvisSettleDy) + 8);
        const bufW = Math.max(16, Math.ceil(walkDrawW + padX * 2));
        const bufH = Math.max(16, Math.ceil(walkDrawH + padY * 2));
        const sctx = getWalkCellScratchCtx(bufW, bufH);
        if (sctx) {
          sctx.clearRect(0, 0, bufW, bufH);
          sctx.globalAlpha = 1;
          for (let i = 0; i < strips; i++) {
            const f0 = i / strips;
            const f1 = (i + 1) / strips;
            const fm = (f0 + f1) * 0.5;
            const u = clamp((figBotFrac - fm) / figSpanFrac, 0, 1);
            const kneeToPelvisRamp = quinticEase((u - 0.06) / 0.38);
            const bandDy = pelvisSettleDy * kneeToPelvisRamp;
            const bandDx = pelvisWalkDx * kneeToPelvisRamp;
            const sy = f0 * cellH;
            const sh = (f1 - f0) * cellH;
            const dyPos = padY + f0 * walkDrawH + bandDy;
            const dh = (f1 - f0) * walkDrawH + (i < strips - 1 ? 0.65 : 0);
            sctx.drawImage(walkImg, srcCellX, sy, cellW, sh, padX + bandDx, dyPos, walkDrawW, dh);
          }
          ctx.globalAlpha = drawAlpha;
          ctx.drawImage(sctx.canvas, 0, 0, bufW, bufH, baseDstX - padX, baseDstY - padY, bufW, bufH);
          return;
        }
      }

      // 10-band sole-pinned IK strip pass at full solid opacity:
      // Bottom sole band stays 100% locked to y=0; knees smoothly absorb IK-Height-Compensation;
      // pelvis, torso & head (u >= 0.44) travel rigidly with identical dy so face proportions stay 100% crisp!
      ctx.globalAlpha = drawAlpha;
      for (let i = 0; i < strips; i++) {
        const f0 = i / strips;
        const f1 = (i + 1) / strips;
        const fm = (f0 + f1) * 0.5;
        const u = clamp((figBotFrac - fm) / figSpanFrac, 0, 1);
        const kneeToPelvisRamp = quinticEase((u - 0.06) / 0.38);
        const bandDy = pelvisSettleDy * kneeToPelvisRamp;
        const bandDx = pelvisWalkDx * kneeToPelvisRamp;
        const sy = f0 * cellH;
        const sh = (f1 - f0) * cellH;
        const dyPos = baseDstY + f0 * walkDrawH + bandDy;
        const dh = (f1 - f0) * walkDrawH + (i < strips - 1 ? 0.65 : 0);
        ctx.drawImage(
          walkImg,
          srcCellX,
          sy,
          cellW,
          sh,
          baseDstX + bandDx,
          dyPos,
          walkDrawW,
          dh,
        );
      }
    };

    ctx.save();
    if (Math.abs(walkRigidTilt) > 0.0004) {
      ctx.translate(standTorsoOffsetX, 0);
      ctx.rotate(walkRigidTilt);
      ctx.translate(-standTorsoOffsetX, 0);
    }
    // Render active walk frame at full solid walkDissolveAlpha (zero periodic opacity dip or double-limb ghosting)
    drawSolePinnedWalkCell(cellSrcX, baseAlpha * walkDissolveAlpha);
    ctx.restore();
  }

  // Dynamic Perlin-breathing warm lantern aura coupled to pendulum swing, cadence & heel-strike GRF
  if (profile.hasLantern && profile.lanternRel && !spirit) {
    ctx.globalAlpha = baseAlpha;
    const cadenceExcite = clamp(cogComp.cadenceNorm * 0.36 + Math.max(0, cogComp.groundLoad - 1.0) * 1.1, 0, 0.65);
    const swingExcite = clamp(Math.abs(lanternSwing) * 2.2 + cadenceExcite, 0, 1);
    const pf = sampleFlamePerlinFlicker(
      seed * 1.13 + 0.7,
      t,
      'lantern',
      stageWind,
      swingExcite,
      reducedMotion,
    );
    const lx = profile.lanternRel[0] * drawW + Math.sin(lanternSwing) * 18 + pf.jitterX * 0.7;
    const ly = -footAnchorLocalY + profile.lanternRel[1] * drawH + pf.jitterY * 0.6;
    const rad = Math.max(24, drawW * 0.48) * (1.0 + (pf.intensity - 1.0) * 0.75);
    const warmDelta = (pf.warmthShift - 0.5) * 2;
    const gCol = Math.round(clamp(206 + warmDelta * 26, 174, 232));
    const bCol = Math.round(clamp(126 + warmDelta * 34, 88, 166));
    const midG = Math.round(clamp(164 + warmDelta * 22, 134, 192));
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
    g.addColorStop(0, `rgba(255, ${gCol}, ${bCol}, ${0.24 * baseAlpha * pf.intensity})`);
    g.addColorStop(0.5, `rgba(242, ${midG}, 78, ${0.1 * baseAlpha * pf.intensity})`);
    g.addColorStop(1, 'rgba(242, 164, 78, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, rad, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Poised weightless levitation renderer for floating spirit apparitions (Acheng & Zhizao):
 * Preserves full volumetric anatomy (zero paper-strip waving or flat cardboard-flip squish),
 * using subtle volume-preserving breathing and calm glide lean for dignified ethereal presence.
 */
export function drawFluidSpiritCharacter(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  metrics: SpriteMetrics,
  cx: number,
  cy: number,
  drawW: number,
  drawH: number,
  tilt: number,
  facingVisual: number,
  alpha: number,
  fxTime: number,
  velX: number,
  velY: number,
  reducedMotion: boolean,
  hasRibbonTrail = false,
): void {
  const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (srcW <= 0 || srcH <= 0) return;

  const flipSign = facingVisual >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(cx, cy);
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.scale(flipSign, 1);
  if (alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);

  if (reducedMotion || hasRibbonTrail) {
    ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    ctx.restore();
    return;
  }

  // Volumetric ethereal spirit presence with multi-octave Perlin + non-linear smooth-sine breathing & mist drift:
  // Head & shoulders remain 100% solid and undeformed while the ribcage breathes non-linearly and ONLY the
  // misty lower spirit tail (u < 0.32) drifts with organic, non-repeating incense-wisp motion.
  const spiritBreathWarp = perlin1D(fxTime * 0.16 + 7.3) * 0.18;
  const spiritDepthMod = 1 + perlin1D(fxTime * 0.22 + 31.4) * 0.16;
  const breathCycle = sampleCardioBreathCurve(fxTime * 0.20 + spiritBreathWarp, 0);
  const inhale01 = clamp(((breathCycle + 0.85) / 1.85) * spiritDepthMod, 0, 1.15);
  const spineCenterX = (metrics.torsoCenterX - 0.5) * drawW;
  const glideDragX = clamp(-velX * flipSign * 0.0045, -1.35, 1.35);
  const glideDragY = clamp(-velY * 0.0035, -0.95, 0.95);
  const mistPerlinSlow = perlin1D(fxTime * 0.38 + 13.7);

  drawSkinnedStrips(
    ctx,
    img,
    srcW,
    srcH,
    drawW,
    drawH,
    metrics.topY,
    metrics.bottomY,
    14,
    (u) => {
      const chestRise = quinticEase((u - 0.38) / 0.36) * (1 - 0.72 * quinticEase((u - 0.76) / 0.08));
      const ribBell = Math.sin(clamp((u - 0.45) / 0.30, 0, 1) * Math.PI);
      const mistTailWeight = 1 - quinticEase((u - 0.02) / 0.30);
      const mistPhaseWarp = perlin2D(fxTime * 0.44 + 4.1, u * 2.2) * 1.1;
      const mistWave =
        Math.sin(fxTime * 1.05 - u * 2.4 + mistPhaseWarp) * 0.48 +
        mistPerlinSlow * 0.42;
      return {
        dx: (mistWave + glideDragX) * mistTailWeight,
        dy: -inhale01 * 0.86 * chestRise + glideDragY * mistTailWeight,
        sx: 1.0 + (inhale01 * 0.0048 - 0.0005) * ribBell,
      };
    },
    spineCenterX,
  );

  ctx.restore();
}

/**
 * Draws surface-material-aware footstep ground interactions coupled to Ground Reaction Force:
 * - 'wet-stone': translucent elliptical puddle ripples + tiny rain-beaded heel-splash droplets.
 * - 'wood-plank': warm timber dust motes + subtle damped wooden-board vibration ring.
 * - 'mud-bank': dark damp river-bank ring + muted earthen sheen.
 * - 'dry-hall': whisper-soft indoor dust puff visible only on heavier strides.
 */
export function drawFootstepRipples(
  ctx: CanvasRenderingContext2D,
  ripples: FootstepRipple[],
  camX: number,
  spirit: boolean,
  fxQuality: 'low' | 'medium' | 'high',
): void {
  if (ripples.length === 0 || fxQuality === 'low') return;
  ctx.save();
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    const sx = r.x - camX;
    if (sx < -60 || sx > 1340) continue;
    const t = clamp(r.t, 0, 1);
    const ease = 1 - Math.pow(1 - t, 2.2);
    const loadScale = clamp(r.groundLoad ?? 1.0, 0.85, 1.28);
    const fade = (1 - t) * (1 - t) * r.strength * loadScale;
    if (fade <= 0.01) continue;

    const mat = r.material ?? 'wet-stone';

    if (mat === 'wood-plank' || mat === 'dry-hall') {
      // Restrained timber dust motes + faint damped board-vibration ellipse
      const isHall = mat === 'dry-hall';
      if (isHall && r.strength < 0.52) continue;
      const rx = lerp(4, isHall ? 12 : 16, ease) * loadScale;
      const ry = rx * 0.24;
      ctx.strokeStyle = spirit
        ? `rgba(126, 204, 208, ${fade * (isHall ? 0.12 : 0.18)})`
        : `rgba(196, 174, 142, ${fade * (isHall ? 0.14 : 0.22)})`;
      ctx.lineWidth = lerp(1.15, 0.55, t);
      ctx.beginPath();
      ctx.ellipse(sx, r.y, rx, ry, 0, 0, TAU);
      ctx.stroke();

      if (fxQuality === 'high' && t < 0.65) {
        const dustT = t / 0.65;
        const dustFade = (1 - dustT) * fade;
        ctx.fillStyle = spirit
          ? `rgba(148, 224, 224, ${dustFade * 0.22})`
          : `rgba(214, 194, 162, ${dustFade * (isHall ? 0.18 : 0.28)})`;
        const driftX = -r.facing * (3 + dustT * 9);
        const riseY = -1 - dustT * 4.5;
        ctx.beginPath();
        ctx.arc(sx + driftX, r.y + riseY, 1.5 * (1 - dustT * 0.35), 0, TAU);
        ctx.arc(sx + driftX * 0.45 + r.facing * 4, r.y + riseY * 0.7, 1.15 * (1 - dustT * 0.35), 0, TAU);
        ctx.fill();
      }
      continue;
    }

    if (mat === 'mud-bank') {
      const rx = lerp(4.5, 17.5, ease) * loadScale;
      const ry = rx * 0.27;
      ctx.strokeStyle = spirit
        ? `rgba(104, 188, 194, ${fade * 0.24})`
        : `rgba(132, 128, 114, ${fade * 0.36})`;
      ctx.lineWidth = lerp(1.6, 0.75, t);
      ctx.beginPath();
      ctx.ellipse(sx, r.y, rx, ry, 0, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = spirit
        ? `rgba(74, 152, 160, ${fade * 0.12})`
        : `rgba(58, 56, 48, ${fade * 0.22})`;
      ctx.beginPath();
      ctx.ellipse(sx, r.y, rx * 0.62, ry * 0.62, 0, 0, TAU);
      ctx.fill();
      continue;
    }

    // Default 'wet-stone': translucent wet-flagstone ripples + delicate heel-splash beads
    const rx = lerp(5, 22, ease) * loadScale;
    const ry = rx * 0.26;
    const strokeCol = spirit
      ? `rgba(116, 212, 216, ${fade * 0.28})`
      : `rgba(186, 206, 218, ${fade * 0.34})`;

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lerp(1.5, 0.7, t);
    ctx.beginPath();
    ctx.ellipse(sx, r.y, rx, ry, 0, 0, TAU);
    ctx.stroke();

    if (fxQuality === 'high' && t < 0.55) {
      const innerFade = (1 - t / 0.55) * r.strength * loadScale;
      ctx.strokeStyle = spirit
        ? `rgba(148, 232, 230, ${innerFade * 0.22})`
        : `rgba(226, 234, 240, ${innerFade * 0.24})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(sx, r.y, rx * 0.52, ry * 0.52, 0, 0, TAU);
      ctx.stroke();

      const popT = t / 0.55;
      const dropArc = Math.sin(popT * Math.PI);
      const bx = sx - r.facing * (4 + popT * 10);
      const by = r.y - 1 - dropArc * 5.5 * loadScale;
      ctx.fillStyle = spirit
        ? `rgba(148, 232, 230, ${innerFade * 0.36})`
        : `rgba(218, 228, 236, ${innerFade * 0.42})`;
      ctx.beginPath();
      ctx.arc(bx, by, 1.35 * (1 - popT * 0.4), 0, TAU);
      ctx.arc(bx + r.facing * 5.5, by + 1.4, 1.05 * (1 - popT * 0.4), 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
