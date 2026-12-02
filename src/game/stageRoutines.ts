import type { CharInteractReachKind } from './charAnim';
import type { StageBarkItem } from './stageTheater';
import { type Vec2, vec2 } from './types';

export type StageRoutineGesture =
  | 'none'
  | 'inspect'
  | 'touch'
  | 'offer'
  | 'pull'
  | 'steady-palanquin'
  | 'sigh'
  | 'head-turn'
  | 'adjust-attire';

export interface StageRoutineReply {
  cid: string;
  delay: number;
  text: string;
  mood?: StageBarkItem['mood'];
  /** Optional micro-action on the responder when replying */
  gesture?: 'head-turn' | 'sigh' | 'adjust-attire' | 'steady-palanquin';
}

export interface StageRoutineWaypoint {
  x: number;
  y: number;
  /** Total seconds spent traveling to and resting calmly at this station */
  dwell: number;
  /** Optional target world X to face naturally after settling (takes precedence over lookDir) */
  faceX?: number;
  /** Optional companion cid to face naturally after settling */
  faceCid?: string;
  lookDir?: 1 | -1;
  gesture?: StageRoutineGesture;
  propPos?: Vec2;
  /** Concise, natural spoken Chaoshan stage line (6–13 chars) */
  bark?: string;
  barkMood?: StageBarkItem['mood'];
  /** Optional paired companion reply creating a genuine 2-beat theatrical micro-scene */
  reply?: StageRoutineReply;
}

export interface CharStageRoutinePlan {
  stateTag: string;
  speedScale: number;
  phaseOffset: number;
  waypoints: StageRoutineWaypoint[];
}

export interface StageRoutineContext {
  chapter: number;
  phase: string;
  spirit: boolean;
  reducedMotion: boolean;
  flags: Record<string, boolean | number | string>;
  camX: number;
  isTalkingNow: boolean;
  windowLeft: number;
  keeperOut: boolean;
  ch3TeaLured: boolean;
  seg5: number;
  seg6: number;
  d7WestCallLeft: number;
  ch1StickPickupLock: string;
  ch1AdiReturningToRack: boolean;
  ch1RewindActive: boolean;
  mzHasQueue: boolean;
  ch6Defaults: Record<string, Vec2>;
  groundY: (x: number, ch: number) => number;
}

export interface PendingStageReply {
  cid: string;
  speakerCid: string;
  speakerX: number;
  text: string;
  mood: StageBarkItem['mood'];
  gesture?: 'head-turn' | 'sigh' | 'adjust-attire' | 'steady-palanquin';
  delay: number;
}

export interface StageRoutineDirectorState {
  /** Deterministic Reality-only clock (frozen in Spirit Realm, reset on incense rewind) */
  clock: number;
  /** Tracks which waypoint beat already fired for each NPC so gestures fire once per arrival */
  lastBeatKey: Record<string, string>;
  /** Settle accumulator (seconds at current waypoint after physical arrival) */
  settleTime: Record<string, number>;
  /** Cooldown preventing routine barks from overlapping */
  barkCooldown: number;
  lastBarkKey: string;
  /** Queued companion responses for call-and-response theatrical exchanges */
  pendingReplies: PendingStageReply[];
}

export interface StageRoutineExecutionCallbacks {
  moveRoutineNpc: (cid: string, target: Vec2, speedScale: number) => boolean;
  faceNpc: (cid: string, dir: 1 | -1) => void;
  reachProp: (cid: string, targetX: number, targetY: number, kind: CharInteractReachKind, duration?: number) => void;
  microAct: (cid: string, kind: 'head-turn' | 'sigh' | 'adjust-attire' | 'steady-palanquin') => void;
  bark: (cid: string, text: string, mood: StageBarkItem['mood'], duration?: number) => void;
  getNpcPos: (cid: string) => Vec2 | undefined;
}

export function createStageRoutineDirectorState(): StageRoutineDirectorState {
  return {
    clock: 0,
    lastBeatKey: {},
    settleTime: {},
    barkCooldown: 3.6,
    lastBarkKey: '',
    pendingReplies: [],
  };
}

export function resetStageRoutineDirectorState(s: StageRoutineDirectorState): void {
  s.clock = 0;
  s.lastBeatKey = {};
  s.settleTime = {};
  s.barkCooldown = 3.6;
  s.lastBarkKey = '';
  s.pendingReplies = [];
}

function resolveActiveWaypoint(
  clock: number,
  plan: CharStageRoutinePlan,
): { waypoint: StageRoutineWaypoint; beatKey: string } {
  const wps = plan.waypoints;
  if (wps.length <= 1) {
    const wp = wps[0];
    const epoch = Math.floor((clock + plan.phaseOffset) / Math.max(6.0, wp.dwell));
    return {
      waypoint: wp,
      beatKey: `${plan.stateTag}:${epoch}:0`,
    };
  }
  let total = 0;
  for (let i = 0; i < wps.length; i++) {
    total += Math.max(4.0, wps[i].dwell);
  }
  const shifted = Math.max(0, clock + plan.phaseOffset);
  const epoch = Math.floor(shifted / total);
  let rem = shifted - epoch * total;
  let chosenIdx = wps.length - 1;
  for (let i = 0; i < wps.length; i++) {
    const d = Math.max(4.0, wps[i].dwell);
    if (rem < d) {
      chosenIdx = i;
      break;
    }
    rem -= d;
  }
  return {
    waypoint: wps[chosenIdx],
    beatKey: `${plan.stateTag}:${epoch}:${chosenIdx}`,
  };
}

/**
 * Theatrical Ghost Trick-style stage blocking:
 * - Anchored station workers stay composed at their post (in-place acting, zero 30px twitchy shuffling).
 * - Only 1–2 active characters perform purposeful, readable relocations (110–210px) on staggered long cycles (22–32s).
 * - Call-and-response exchanges connect characters across the stage naturally.
 */
export function getCharStageRoutinePlan(
  cid: string,
  ctx: StageRoutineContext,
  curPos: Vec2,
): CharStageRoutinePlan | null {
  if (!['tutorial', 'explore', 'playing'].includes(ctx.phase)) return null;

  const ch = ctx.chapter;
  const f = ctx.flags;

  // ================= Chapter 1: Temple Forecourt =================
  if (ch === 1) {
    if (ctx.phase !== 'playing' || ctx.ch1RewindActive) return null;

    if (cid === 'adi') {
      if (f.pickup && !f.safe) return null;
      if (ctx.ch1AdiReturningToRack) return null;
      if (ctx.ch1StickPickupLock === 'approaching' || ctx.ch1StickPickupLock === 'crouching') return null;
      if (!f.safe) {
        // Anchored directly under the creaking lantern rack tying ropes (zero twitchy shuffling!)
        return {
          stateTag: 'ch1_adi_work',
          speedScale: 0.65,
          phaseOffset: 2.0,
          waypoints: [
            {
              x: 1055,
              y: 470,
              dwell: 11.5,
              lookDir: -1,
              gesture: 'pull',
              propPos: vec2(1004, 340),
            },
            {
              x: 1055,
              y: 470,
              dwell: 12.5,
              lookDir: -1,
              gesture: 'inspect',
              propPos: vec2(1004, 268),
              bark: '怪了，上头横木老吱呀响…',
              barkMood: 'idle',
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 796) > 42) return null;
      return {
        stateTag: 'ch1_adi_safe',
        speedScale: 0.65,
        phaseOffset: 1.0,
        waypoints: [
          {
            x: 796,
            y: 470,
            dwell: 13.0,
            faceX: 688,
            gesture: 'steady-palanquin',
            propPos: vec2(768, 422),
            bark: '轿杠我扶稳了！',
            barkMood: 'relieved',
            reply: {
              cid: 'xiaoying',
              delay: 1.8,
              text: f.flag || f.cleared ? '好，锣先缓下了，站稳莫动！' : '好，待会儿听锣起轿！',
              mood: 'relieved',
              gesture: 'head-turn',
            },
          },
        ],
      };
    }

    if (cid === 'miaozhu') {
      if (ctx.mzHasQueue) return null;
      // Dignified, unhurried 118px stroll between incense censer (256) and altar edge / drum (374)
      return {
        stateTag: f.moved ? 'ch1_mz_post' : 'ch1_mz_altar',
        speedScale: 0.60,
        phaseOffset: 13.0,
        waypoints: [
          {
            x: 256,
            y: 450,
            dwell: 14.5,
            faceX: 222,
            gesture: 'offer',
            propPos: vec2(222, 445),
            bark: '夜雨潮重，头炉香莫断。',
            barkMood: 'idle',
          },
          {
            x: 374,
            y: 454,
            dwell: 13.0,
            faceX: 334,
            gesture: 'inspect',
            propPos: vec2(334, 465),
          },
        ],
      };
    }

    if (cid === 'xiaoying') {
      const safe = Boolean(f.safe);
      const pickingStick = Boolean(f.pickup) || ctx.ch1StickPickupLock !== 'none';
      // Purposeful 160px stride from flag (506) over to palanquin (666), calling across to Adi!
      return {
        stateTag: safe ? 'ch1_xy_safe' : 'ch1_xy_prep',
        speedScale: 0.74,
        phaseOffset: 11.8,
        waypoints: [
          {
            x: 506,
            y: 465,
            dwell: 13.0,
            faceX: 472,
            gesture: 'inspect',
            propPos: vec2(472, 390),
          },
          {
            x: 666,
            y: 466,
            dwell: 13.5,
            faceCid: 'adi',
            gesture: 'touch',
            propPos: vec2(688, 465),
            bark: safe
              ? '阿弟扶稳些，风要起了。'
              : pickingStick
                ? '咦，阿弟去埕边捡什么了？'
                : '阿弟！绳扣紧好没？',
            barkMood: safe ? 'relieved' : 'callout',
            reply:
              safe || pickingStick
                ? undefined
                : { cid: 'adi', delay: 1.9, text: '快紧好了，这就过去！', mood: 'callout', gesture: 'head-turn' },
          },
        ],
      };
    }

    if (cid === 'ayong') {
      const safe = Boolean(f.safe);
      const gongPaused = Boolean(f.flag || f.cleared);
      if (safe) {
        // Co-steadying the front carrying pole in tandem with Adi at the rear pole (calm eastward bearer poise)
        return {
          stateTag: 'ch1_ayong_safe',
          speedScale: 0.66,
          phaseOffset: 5.2,
          waypoints: [
            {
              x: 608,
              y: 466,
              dwell: 15.0,
              faceX: 688,
              gesture: 'steady-palanquin',
              propPos: vec2(648, 442),
              bark: '前杠我托稳了，阿弟扶好后杠！',
              barkMood: 'relieved',
            },
            {
              x: 608,
              y: 466,
              dwell: 14.0,
              faceX: 772,
              gesture: 'head-turn',
            },
          ],
        };
      }
      if (gongPaused) {
        // Steps 56px west to press the departure gong (matching flag's -1 turn with zero whiplash), then returns to the pole
        return {
          stateTag: 'ch1_ayong_paused',
          speedScale: 0.66,
          phaseOffset: 0.0,
          waypoints: [
            {
              x: 552,
              y: 466,
              dwell: 13.5,
              faceX: 492,
              gesture: 'touch',
              propPos: vec2(526, 418),
              bark: '西边风急，出发锣我先压住缓一缓。',
              barkMood: 'relieved',
            },
            {
              x: 608,
              y: 466,
              dwell: 14.0,
              faceX: 688,
              gesture: 'steady-palanquin',
              propPos: vec2(648, 442),
            },
          ],
        };
      }
      // Anchored at the west carrying pole facing eastward toward the palanquin & Adi (zero in-place 180° cutout flip)
      return {
        stateTag: 'ch1_ayong_pole',
        speedScale: 0.68,
        phaseOffset: 6.8,
        waypoints: [
          {
            x: 608,
            y: 466,
            dwell: 14.5,
            faceX: 688,
            gesture: 'steady-palanquin',
            propPos: vec2(648, 442),
            bark: '先试试轿杠分量，等锣一响就起。',
            barkMood: 'idle',
          },
          {
            x: 608,
            y: 466,
            dwell: 13.5,
            faceX: 1004,
            gesture: 'inspect',
            propPos: vec2(1004, 380),
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 2: Old Street =================
  if (ch === 2) {
    if (cid === 'xiaoying') {
      if (!f.xiaoying_safe) {
        // Anchored by the teahouse leading the Yingge dance until the west arcade is sealed & cut rope is spotted
        return {
          stateTag: 'ch2_xy_yingge',
          speedScale: 0.80,
          phaseOffset: 0.0,
          waypoints: [
            {
              x: 715,
              y: 466,
              dwell: 14.0,
              lookDir: 1,
              gesture: 'none',
              bark: '嘿——哈！鼓点跟紧！',
              barkMood: 'callout',
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 1664) > 3.5) return null;
      return {
        stateTag: 'ch2_xy_safe',
        speedScale: 0.72,
        phaseOffset: 1.5,
        waypoints: [
          {
            x: 1664,
            y: 466,
            dwell: 14.0,
            faceX: 1445,
            gesture: 'inspect',
            propPos: vec2(1445, 456),
            bark: f.spirit_cornered ? '快看！水洼涟漪收进轿底，死封轿帘在抖！' : '茶幌绳有刀割口…小轿下水洼怎自己在泛圈？',
            barkMood: 'idle',
            reply: { cid: 'adi', delay: 2.0, text: '没人踩水却有涟漪…前头桥口定有古怪！', mood: 'idle', gesture: 'head-turn' },
          },
        ],
      };
    }

    if (cid === 'lianshen') {
      if (!f.lianshen_safe) {
        // Stays by her teahouse front (878), occasionally walking 116px out to (762) to check on Xiaoying & rain eaves
        return {
          stateTag: 'ch2_ls_shop',
          speedScale: 0.64,
          phaseOffset: 13.0,
          waypoints: [
            {
              x: 878,
              y: 462,
              dwell: 14.5,
              faceX: 890,
              gesture: 'inspect',
              propPos: vec2(890, 232),
              bark: '老爷轿快过门了，头顶茶幌怎被穿堂风刮得吱呀响…',
              barkMood: 'idle',
            },
            {
              x: 762,
              y: 466,
              dwell: 12.5,
              faceCid: 'xiaoying',
              gesture: 'offer',
              propPos: vec2(715, 466),
              bark: '小英，老爷轿还没起鼓，润口茶再跳！',
              barkMood: 'idle',
              reply:
                !f.xiaoying_safe && ctx.windowLeft <= 0
                  ? { cid: 'xiaoying', delay: 1.9, text: '谢莲婶，英歌槌可不能歇！', mood: 'callout' }
                  : undefined,
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 548) > 3.5) return null;
      return {
        stateTag: f.sign_seen ? 'ch2_ls_vat_seen' : 'ch2_ls_vat',
        speedScale: 0.64,
        phaseOffset: 1.0,
        waypoints: [
          {
            x: 548,
            y: 472,
            dwell: 13.5,
            faceX: f.sign_seen ? 890 : 610,
            gesture: 'inspect',
            propPos: f.sign_seen ? vec2(890, 232) : vec2(610, 464),
            bark: f.sign_seen
              ? '老爷保号…回头一瞅，刚才站的茶铺幌绳竟断了一大半！'
              : '幸好把花水缸盖严了，可别让脏雨水污了迎神净水！',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'miaozhu') {
      // Dignified elder tending Earth God censer in place
      return {
        stateTag: 'ch2_mz',
        speedScale: 0.56,
        phaseOffset: 4.0,
        waypoints: [
          {
            x: 136,
            y: 468,
            dwell: 16.0,
            faceX: 218,
            gesture: 'offer',
            propPos: vec2(218, 478),
            bark: '街口伯公炉续好接火香，保佑全队过街顺遂…',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'xishu') {
      // Patrols between paper-craft eaves (935) and the unclaimed dry paper sedan (1485) carrying his bamboo inspection lantern
      return {
        stateTag: 'ch2_xishu',
        speedScale: 0.78,
        phaseOffset: 0.0,
        waypoints: [
          {
            x: 935,
            y: 466,
            dwell: 8.2,
            faceX: 1030,
            gesture: 'inspect',
            propPos: vec2(1030, 422),
            bark: '邪门…纸扎人脖颈怎老朝响器那边偏？',
            barkMood: 'idle',
          },
          {
            x: 1485,
            y: 462,
            dwell: 8.2,
            faceX: 1445,
            gesture: 'sigh',
            bark: '奇了…小轿搁在浅水洼上底篾不湿，纸帘还像封死了！',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'adi') {
      // Grounded beside palanquin front carrying pole, gripping & steadying the wooden pole
      return {
        stateTag: 'ch2_adi',
        speedScale: 0.64,
        phaseOffset: 6.0,
        waypoints: [
          {
            x: 1606,
            y: 455,
            dwell: 14.5,
            faceX: 1740,
            gesture: 'steady-palanquin',
            propPos: vec2(1636, 388),
            bark: '宫埕刚塌了架，进老街可得把轿杠扶稳些…',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'ayong') {
      // Purposeful 185px procession check between palanquin (1825) and flag/drum east (2010)
      return {
        stateTag: 'ch2_ayong',
        speedScale: 0.72,
        phaseOffset: 12.0,
        waypoints: [
          {
            x: 1825,
            y: 455,
            dwell: 13.5,
            faceCid: 'adi',
            gesture: 'touch',
            propPos: vec2(1740, 434),
            bark: '路窄地滑，轿杠都压稳！',
            barkMood: 'callout',
            reply: { cid: 'adi', delay: 1.9, text: '勇哥，前头杠都绑牢了！', mood: 'relieved', gesture: 'steady-palanquin' },
          },
          {
            x: 2010,
            y: 455,
            dwell: 13.0,
            faceX: 1935,
            gesture: 'inspect',
            propPos: vec2(1935, 344),
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 3: Ancestral Hall =================
  if (ch === 3) {
    if (cid === 'keeper') {
      if (ctx.keeperOut) {
        if (Math.abs(curPos.x - 98) > 36) return null;
        return {
          stateTag: 'ch3_keeper_out',
          speedScale: 0.60,
          phaseOffset: 0.0,
          waypoints: [
            {
              x: 98,
              y: 472,
              dwell: 12.0,
              faceX: 220,
              gesture: 'offer',
              propPos: vec2(220, 445),
              bark: '这香灰怎扑得满案都是…',
              barkMood: 'idle',
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 580) > 42) return null;
      // Composed guard at roster cabinet — no silly twitchy pacing!
      return {
        stateTag: 'ch3_keeper_guard',
        speedScale: 0.60,
        phaseOffset: 2.0,
        waypoints: [
          {
            x: 580,
            y: 472,
            dwell: 15.0,
            faceX: 520,
            gesture: 'touch',
            propPos: vec2(520, 438),
            bark: '老爷保号，旧册锁好莫惊扰祖宗。',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'liushu') {
      if (ctx.keeperOut && ctx.ch3TeaLured) {
        if (Math.abs(curPos.x - 318) > 42) return null;
        return {
          stateTag: 'ch3_liushu_boil',
          speedScale: 0.58,
          phaseOffset: 0.0,
          waypoints: [
            {
              x: 318,
              y: 472,
              dwell: 12.0,
              faceX: 220,
              gesture: 'offer',
              propPos: vec2(220, 445),
              bark: '蟹眼水刚沸，续一壶热的。',
              barkMood: 'idle',
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 846) > 42) return null;
      // Calmly brewing Kungfu tea in place
      return {
        stateTag: 'ch3_liushu_tea',
        speedScale: 0.56,
        phaseOffset: 6.0,
        waypoints: [
          {
            x: 846,
            y: 472,
            dwell: 16.0,
            faceX: 820,
            gesture: 'offer',
            propPos: vec2(820, 455),
            bark: '食茶，合族平安、和气最要紧。',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'xiaoying') {
      if (f.archive_taken) {
        if (Math.abs(curPos.x - 422) > 42) return null;
        return {
          stateTag: 'ch3_xy_roster',
          speedScale: 0.70,
          phaseOffset: 1.0,
          waypoints: [
            {
              x: 422,
              y: 478,
              dwell: 13.5,
              faceX: 520,
              gesture: 'inspect',
              propPos: vec2(520, 438),
              bark: '这一页撕口太齐，是人撕的！',
              barkMood: 'callout',
            },
          ],
        };
      }
      if (Math.abs(curPos.x - 948) > 155) return null;
      // Purposeful 128px walk over to confer with Ayong, then returns toward teatable
      return {
        stateTag: 'ch3_xy_confer',
        speedScale: 0.72,
        phaseOffset: 12.2,
        waypoints: [
          {
            x: 948,
            y: 478,
            dwell: 13.5,
            faceX: 580,
            gesture: 'head-turn',
          },
          {
            x: 1074,
            y: 476,
            dwell: 12.5,
            faceCid: 'ayong',
            gesture: 'adjust-attire',
            bark: '管事守在柜前寸步不离…',
            barkMood: 'idle',
            reply: { cid: 'ayong', delay: 1.8, text: '别急，先稳住场面。', mood: 'callout', gesture: 'head-turn' },
          },
        ],
      };
    }

    if (cid === 'shuisheng') {
      // Guilty corridor patrol between Front Hall edge (1218) and Back Storeroom door (1498) carrying a storm lamp
      return {
        stateTag: 'ch3_shuisheng',
        speedScale: 0.88,
        phaseOffset: 0.0,
        waypoints: [
          {
            x: 1218,
            y: 472,
            dwell: 6.8,
            faceX: 1118,
            gesture: 'sigh',
          },
          {
            x: 1498,
            y: 474,
            dwell: 6.8,
            lookDir: 1,
            gesture: 'head-turn',
            bark: '老爷保号，库房锁着呢…整晚没亮灯。',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'member_a' && !f.flag_raised) {
      return {
        stateTag: 'ch3_member_a_pious',
        speedScale: 0.56,
        phaseOffset: 3.2,
        waypoints: [
          {
            x: curPos.x,
            y: curPos.y,
            dwell: 14.5,
            lookDir: -1,
            gesture: 'adjust-attire',
            bark: '老爷保号、合境平安！咱们全听祠堂发落！',
            barkMood: 'callout',
            reply: {
              cid: 'member_b',
              delay: 1.9,
              text: '诚心举旗迎老爷，祈愿开春生意旺！',
              mood: 'idle',
              gesture: 'head-turn',
            },
          },
        ],
      };
    }

    // Ayong, Adi, and post-flag members hold composed standing posts (natural social gaze + micro-idle handles them!)
    return null;
  }

  // ================= Chapter 4: Stone Bridge =================
  if (ch === 4) {
    const crossed = Boolean(f.crossed);
    const gy = (x: number) => ctx.groundY(x, 4);

    if (cid === 'ayong') {
      const baseX = crossed ? 1135 : 578;
      const maxSpan = crossed ? 340 : 300;
      if (Math.abs(curPos.x - baseX) > maxSpan && Math.abs(curPos.x - (crossed ? 1435 : 845)) > maxSpan) return null;
      const farX = crossed ? 1435 : 845;
      return {
        stateTag: crossed ? 'ch4_ayong_post' : 'ch4_ayong_pre',
        speedScale: crossed ? 0.88 : 0.82,
        phaseOffset: 0.0,
        waypoints: [
          {
            x: baseX,
            y: gy(baseX),
            dwell: crossed ? 6.8 : 7.5,
            lookDir: 1,
            gesture: 'inspect',
            bark: crossed ? '三层轿绳都箍紧了，顺桥拱再巡一遭！' : '桥雾太浓，提灯看清桥栏！',
            barkMood: 'callout',
          },
          {
            x: farX,
            y: gy(farX),
            dwell: crossed ? 6.8 : 7.5,
            faceCid: 'xiaoying',
            gesture: 'head-turn',
            bark: crossed ? '过桥心了，大伙踩稳！' : '桥栏那边多留个心眼！',
            barkMood: 'callout',
            reply: {
              cid: 'xiaoying',
              delay: 1.9,
              text: crossed ? '前头就是西巷口了！' : '雾里像有人在等咱们…',
              mood: 'idle',
              gesture: 'head-turn',
            },
          },
        ],
      };
    }

    if (cid === 'shuisheng') {
      // Steps nervously 112px along bridge arch to check the rope, then backs away
      return {
        stateTag: 'ch4_shuisheng',
        speedScale: 0.64,
        phaseOffset: 13.0,
        waypoints: [
          {
            x: 1230,
            y: gy(1230),
            dwell: 14.5,
            lookDir: 1,
            gesture: 'sigh',
          },
          {
            x: 1342,
            y: gy(1342),
            dwell: 11.5,
            lookDir: -1,
            gesture: 'inspect',
            bark: '这桥栏绳…千万别出事…',
            barkMood: 'idle',
          },
        ],
      };
    }

    if (cid === 'ferryman') {
      return {
        stateTag: 'ch4_ferry',
        speedScale: 0.56,
        phaseOffset: 7.0,
        waypoints: [
          {
            x: 2362,
            y: 348,
            dwell: 16.0,
            lookDir: -1,
            gesture: 'pull',
            bark: '溪水稳了些，缆绳拴牢喽。',
            barkMood: 'idle',
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 5: Night Vigil =================
  if (ch === 5) {
    if (cid === 'xiaoying') {
      // Watchkeeper night-vigil lantern patrol bridging East Hall threshold (815) and Central Courtyard (1555)
      return {
        stateTag: 'ch5_xy_patrol',
        speedScale: 0.88,
        phaseOffset: 0.0,
        waypoints: [
          {
            x: 815,
            y: 492,
            dwell: 7.8,
            faceX: 528,
            gesture: 'inspect',
            bark: '长明灯火苗稳着呢！',
            barkMood: 'relieved',
            reply: { cid: 'miaozhu', delay: 1.9, text: '辛苦你提灯巡着前殿与宫埕了…', mood: 'idle', gesture: 'head-turn' },
          },
          {
            x: 1555,
            y: 488,
            dwell: 7.8,
            lookDir: 1,
            gesture: 'head-turn',
          },
        ],
      };
    }
    if (cid === 'lianshen') {
      // Stays warm and composed by the midnight snacks, occasionally stepping 125px toward Adi/Ayong to offer rice cakes
      return {
        stateTag: 'ch5_ls_care',
        speedScale: 0.62,
        phaseOffset: 12.0,
        waypoints: [
          {
            x: 1715,
            y: 482,
            dwell: 15.0,
            lookDir: 1,
            gesture: 'offer',
          },
          {
            x: 1840,
            y: 482,
            dwell: 12.5,
            faceCid: 'adi',
            gesture: 'offer',
            bark: '夜寒，吃块热红桃粿压惊！',
            barkMood: 'idle',
            reply:
              ctx.seg5 !== 2
                ? {
                    cid: 'adi',
                    delay: 1.9,
                    text: f.verse_done ? '谢莲婶，我守着哥回魂。' : '谢莲婶，我守好长明火。',
                    mood: 'idle',
                    gesture: 'head-turn',
                  }
                : undefined,
          },
        ],
      };
    }
    if (cid === 'laobo') {
      return {
        stateTag: 'ch5_laobo',
        speedScale: 0.52,
        phaseOffset: 7.0,
        waypoints: [
          {
            x: 2358,
            y: 482,
            dwell: 16.5,
            lookDir: -1,
            gesture: 'offer',
            bark: '砂锅粥滚着呢，天快亮喽。',
            barkMood: 'idle',
          },
        ],
      };
    }
    if (cid === 'adi' && f.update2 && Math.abs(curPos.x - 1512) <= 42) {
      return {
        stateTag: 'ch5_adi_sedan',
        speedScale: 0.62,
        phaseOffset: 5.0,
        waypoints: [
          {
            x: 1512,
            y: 484,
            dwell: 15.0,
            faceX: 1405,
            gesture: 'steady-palanquin',
            propPos: vec2(1484, 438),
            bark: '哥，轿杠我一直替你托稳着。',
            barkMood: 'relieved',
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 6: Dual-Spirit Lamp Defense =================
  if (ch === 6) {
    if (cid === 'keeper') return null;
    if ((cid === 'ayong' || cid === 'xiaoying') && ctx.d7WestCallLeft > 0) return null;

    if (cid === 'xiaoying') {
      if (Math.abs(curPos.x - 840) > 140) return null;
      return {
        stateTag: 'ch6_xy_watch',
        speedScale: 0.72,
        phaseOffset: 11.5,
        waypoints: [
          {
            x: 840,
            y: 492,
            dwell: 13.0,
            faceX: 290,
            gesture: 'inspect',
            bark: '东殿灯台周围有动静！',
            barkMood: 'callout',
          },
          {
            x: 968,
            y: 492,
            dwell: 12.0,
            lookDir: 1,
            gesture: 'head-turn',
          },
        ],
      };
    }
    if (cid === 'ayong') {
      if (Math.abs(curPos.x - 2110) > 140) return null;
      return {
        stateTag: 'ch6_ayong_watch',
        speedScale: 0.70,
        phaseOffset: 10.0,
        waypoints: [
          {
            x: 2110,
            y: 474,
            dwell: 13.5,
            faceCid: 'adi',
            gesture: 'head-turn',
            bark: '后厢盯紧，别放人摸进来！',
            barkMood: 'callout',
            reply: { cid: 'adi', delay: 1.8, text: '廊下刚才像有黑影！', mood: 'startled', gesture: 'head-turn' },
          },
          {
            x: 1995,
            y: 476,
            dwell: 12.5,
            lookDir: -1,
            gesture: 'inspect',
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 7: 63-Years-Ago Storm Bridge Climax =================
  if (ch === 7) {
    const gy = (x: number) => ctx.groundY(x, 7);
    if (cid === 'liushu') {
      const anchorX = f.fb_bell ? 740 : f.fb_sedan ? 1010 : 1240;
      if (Math.abs(curPos.x - anchorX) > 42) return null;
      return {
        stateTag: `ch7_liushu_${anchorX}`,
        speedScale: 0.66,
        phaseOffset: 1.5,
        waypoints: [
          {
            x: anchorX,
            y: gy(anchorX),
            dwell: 13.0,
            lookDir: 1,
            gesture: 'head-turn',
            bark: f.fb_bell
              ? '桥塌了！快敲响西巷锣救对岸人家！'
              : '上游掘口泄洪了…阿灶还在西巷头！',
            barkMood: 'startled',
          },
        ],
      };
    }
    if (cid === 'dengjiang') {
      return {
        stateTag: 'ch7_dj',
        speedScale: 0.58,
        phaseOffset: 8.0,
        waypoints: [
          {
            x: 430,
            y: 364,
            dwell: 15.0,
            lookDir: 1,
            gesture: 'offer',
            bark: f.fb_bell ? '大老爷显灵了！老爷保佑主村啊！' : '山洪漫上桥洞，灯笼纸快吹透了！',
            barkMood: 'callout',
          },
        ],
      };
    }
    return null;
  }

  // ================= Chapter 8: Dawn Procession Finale =================
  if (ch === 8) {
    const anchor = ctx.ch6Defaults[cid];
    if (!anchor) return null;

    // Seg 3 story-window beat: Lianshen genuinely steps out under her signboard once the street is lit!
    if (ctx.seg6 === 3 && cid === 'lianshen' && f.street_ready) {
      return {
        stateTag: 'ch8_ls_ready',
        speedScale: 0.68,
        phaseOffset: 0.0,
        waypoints: [
          {
            x: 1732,
            y: 478,
            dwell: 15.0,
            faceCid: 'ayong',
            gesture: 'offer',
            bark: '走到我门口，锣敲响些！',
            barkMood: 'callout',
            reply: { cid: 'ayong', delay: 1.9, text: '好！今夜响彻溪尾街！', mood: 'relieved', gesture: 'head-turn' },
          },
        ],
      };
    }

    // In Chapter 8, keep formation dignified — only Ayong (procession leader) patrols calmly along the line
    if (cid === 'ayong') {
      return {
        stateTag: `ch8_s${ctx.seg6}_ayong`,
        speedScale: 0.64,
        phaseOffset: 12.5,
        waypoints: [
          {
            x: anchor.x,
            y: anchor.y,
            dwell: 14.0,
            lookDir: 1,
            gesture: 'head-turn',
            bark: ctx.seg6 === 6 ? '胶己人，一个不少！' : '齐步走，每一站都走全！',
            barkMood: 'callout',
            reply: ctx.ch6Defaults.xiaoying
              ? { cid: 'xiaoying', delay: 1.9, text: '鼓点稳着呢，跟上！', mood: 'relieved' }
              : undefined,
          },
          {
            x: anchor.x - 108,
            y: anchor.y,
            dwell: 13.0,
            lookDir: 1,
            gesture: 'inspect',
          },
        ],
      };
    }

    // Six Uncle solemn line in West Alley (Seg 5) without restless shuffling
    if (cid === 'liushu' && ctx.seg6 === 5) {
      return {
        stateTag: 'ch8_s5_liushu',
        speedScale: 0.56,
        phaseOffset: 9.0,
        waypoints: [
          {
            x: anchor.x,
            y: anchor.y,
            dwell: 16.0,
            lookDir: 1,
            gesture: 'sigh',
            bark: '阿灶，我们接你归队了。',
            barkMood: 'relieved',
          },
        ],
      };
    }

    if (cid === 'adi' && ctx.seg6 === 6) {
      return {
        stateTag: 'ch8_s6_adi_sedan',
        speedScale: 0.62,
        phaseOffset: 6.5,
        waypoints: [
          {
            x: anchor.x,
            y: anchor.y,
            dwell: 15.0,
            faceX: 515,
            gesture: 'steady-palanquin',
            propPos: vec2(442, 392),
          },
        ],
      };
    }

    return null;
  }

  return null;
}

/**
 * Advances the deterministic Stage Routine Director for one frame:
 * - Freezes completely in Spirit Realm (`ctx.spirit === true`), preserving mid-stride poses.
 * - Executes purposeful, calm waypoint walking and natural call-and-response acting beats.
 */
export function stepStageRoutineDirector(
  state: StageRoutineDirectorState,
  dt: number,
  cids: string[],
  ctx: StageRoutineContext,
  cb: StageRoutineExecutionCallbacks,
): void {
  if (!ctx.spirit && ['tutorial', 'explore', 'playing'].includes(ctx.phase)) {
    state.clock += dt;
    state.barkCooldown = Math.max(0, state.barkCooldown - dt);

    // Advance queued companion call-and-response replies
    if (state.pendingReplies.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < state.pendingReplies.length; i++) {
        const rep = state.pendingReplies[i];
        rep.delay -= dt;
        if (rep.delay <= 0) {
          const repPos = cb.getNpcPos(rep.cid);
          if (repPos && !ctx.isTalkingNow) {
            const replyGesture =
              rep.gesture ?? (Math.abs(rep.speakerX - repPos.x) > 22 ? 'head-turn' : undefined);
            if (replyGesture) {
              cb.microAct(rep.cid, replyGesture);
            }
            const screenX = repPos.x - ctx.camX;
            if (screenX >= -80 && screenX <= 1360) {
              cb.bark(rep.cid, rep.text, rep.mood, 2.3);
              state.barkCooldown = Math.max(state.barkCooldown, 7.5);
            }
          }
        } else {
          state.pendingReplies[writeIdx++] = rep;
        }
      }
      state.pendingReplies.length = writeIdx;
    }
  }

  for (let i = 0; i < cids.length; i++) {
    const cid = cids[i];
    const curPos = cb.getNpcPos(cid);
    if (!curPos) continue;

    const plan = getCharStageRoutinePlan(cid, ctx, curPos);
    if (!plan || plan.waypoints.length === 0) {
      state.settleTime[cid] = 0;
      continue;
    }

    const { waypoint, beatKey } = resolveActiveWaypoint(state.clock, plan);
    const arrived = cb.moveRoutineNpc(cid, vec2(waypoint.x, waypoint.y), plan.speedScale);

    if (ctx.spirit) continue;

    if (!arrived) {
      state.settleTime[cid] = 0;
      continue;
    }

    const settled = (state.settleTime[cid] ?? 0) + dt;
    state.settleTime[cid] = settled;

    // Wait 0.68s after physical arrival so braking & stride dissolve settle completely before turning or gesturing
    if (settled >= 0.68 && state.lastBeatKey[cid] !== beatKey) {
      state.lastBeatKey[cid] = beatKey;

      const latestPos = cb.getNpcPos(cid) ?? curPos;
      let targetDir: 1 | -1 | undefined = waypoint.lookDir;
      if (waypoint.faceCid) {
        const peer = cb.getNpcPos(waypoint.faceCid);
        if (peer && Math.abs(peer.x - latestPos.x) > 20) {
          targetDir = peer.x >= latestPos.x ? 1 : -1;
        }
      } else if (waypoint.faceX !== undefined && Math.abs(waypoint.faceX - latestPos.x) > 20) {
        targetDir = waypoint.faceX >= latestPos.x ? 1 : -1;
      }
      if (targetDir) {
        cb.faceNpc(cid, targetDir);
      }

      const g = waypoint.gesture ?? 'none';
      if (g === 'inspect' || g === 'touch' || g === 'offer' || g === 'pull') {
        const px = waypoint.propPos ? waypoint.propPos.x : latestPos.x + (targetDir ?? 1) * 44;
        const py = waypoint.propPos ? waypoint.propPos.y : latestPos.y - 42;
        cb.reachProp(cid, px, py, g, g === 'inspect' ? 1.05 : 0.92);
      } else if (g === 'sigh' || g === 'head-turn' || g === 'adjust-attire' || g === 'steady-palanquin') {
        cb.microAct(cid, g);
      }

      if (
        waypoint.bark &&
        !ctx.isTalkingNow &&
        state.barkCooldown <= 0 &&
        state.lastBarkKey !== beatKey
      ) {
        const screenX = latestPos.x - ctx.camX;
        if (screenX >= -40 && screenX <= 1320) {
          cb.bark(cid, waypoint.bark, waypoint.barkMood ?? 'idle', 2.35);
          state.barkCooldown = waypoint.reply ? 10.5 : 8.5;
          state.lastBarkKey = beatKey;

          if (waypoint.reply && cb.getNpcPos(waypoint.reply.cid)) {
            state.pendingReplies.push({
              cid: waypoint.reply.cid,
              speakerCid: cid,
              speakerX: latestPos.x,
              text: waypoint.reply.text,
              mood: waypoint.reply.mood ?? 'idle',
              gesture: waypoint.reply.gesture,
              delay: Math.max(1.2, waypoint.reply.delay),
            });
          }
        }
      }
    }
  }
}
