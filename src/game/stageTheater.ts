import { type Vec2, clamp, lerp } from './types';

export type StageSpotlightWarmth = 'warm' | 'truth' | 'spirit' | 'crimson';

export interface StageSpotlightState {
  active: boolean;
  worldX: number;
  worldY: number;
  radius: number;
  warmth: StageSpotlightWarmth;
  intensity: number;
  t: number;
  duration: number;
}

export interface StageBarkItem {
  cid: string;
  text: string;
  mood: 'startled' | 'callout' | 'idle' | 'relieved';
  t: number;
  duration: number;
}

export interface StagePiPState {
  worldX: number;
  worldY: number;
  label: string;
  tag: string;
  side: 'left' | 'right';
  t: number;
  duration: number;
  focusNodeId?: string;
}

export interface StageDirectorState {
  spotlight: StageSpotlightState | null;
  letterboxT: number;
  letterboxDur: number;
  liangxiangT: number;
  liangxiangX: number;
  liangxiangY: number;
  liangxiangWarmth: StageSpotlightWarmth;
  barks: StageBarkItem[];
  ambientBarkCd: number;
  ambientBarkCursor: number;
  pip: StagePiPState | null;
  stageFlashT: number;
  stageFlashColor: 'warm' | 'crimson' | 'celadon';
}

export interface PersistentPropDeform {
  dx: number;
  dy: number;
  rot: number;
  scaleX: number;
  scaleY: number;
  frayedRope?: boolean;
  truthBeam?: boolean;
  wetPuddle?: boolean;
}

export interface ActingPoolDef {
  x: number;
  y: number;
  rx: number;
  ry: number;
  tint: 'warm' | 'cool' | 'crimson';
  strength: number;
}

export function createStageDirectorState(): StageDirectorState {
  return {
    spotlight: null,
    letterboxT: -1.0,
    letterboxDur: 1.05,
    liangxiangT: -1.0,
    liangxiangX: 640,
    liangxiangY: 360,
    liangxiangWarmth: 'truth',
    barks: [],
    ambientBarkCd: 6.5,
    ambientBarkCursor: 0,
    pip: null,
    stageFlashT: -1.0,
    stageFlashColor: 'warm',
  };
}

export function resetStageDirectorState(s: StageDirectorState): void {
  s.spotlight = null;
  s.letterboxT = -1.0;
  s.liangxiangT = -1.0;
  s.barks.length = 0;
  s.ambientBarkCd = 6.5;
  s.pip = null;
  s.stageFlashT = -1.0;
}

/**
 * Passive theatrical lighting zones ("Acting Pools") dividing each chapter into distinct
 * warm/cool dramatic stage areas so scenes read like a lit diorama rather than flat wallpaper.
 */
export function getChapterActingPools(chapter: number): ActingPoolDef[] {
  const stage = chapter <= 4 ? chapter : chapter === 7 ? 4 : chapter === 5 || chapter === 6 ? 5 : 6;
  if (stage === 1) {
    return [
      { x: 255, y: 410, rx: 220, ry: 210, tint: 'warm', strength: 0.16 },
      { x: 688, y: 430, rx: 195, ry: 185, tint: 'warm', strength: 0.12 },
      { x: 930, y: 390, rx: 235, ry: 220, tint: 'cool', strength: 0.15 },
    ];
  }
  if (stage === 2) {
    return [
      { x: 210, y: 420, rx: 210, ry: 190, tint: 'warm', strength: 0.15 },
      { x: 760, y: 420, rx: 260, ry: 200, tint: 'warm', strength: 0.14 },
      { x: 1180, y: 430, rx: 210, ry: 190, tint: 'cool', strength: 0.16 },
      { x: 1760, y: 410, rx: 280, ry: 210, tint: 'crimson', strength: 0.13 },
      { x: 2280, y: 420, rx: 220, ry: 190, tint: 'cool', strength: 0.15 },
    ];
  }
  if (stage === 3) {
    return [
      { x: 320, y: 410, rx: 240, ry: 210, tint: 'warm', strength: 0.16 },
      { x: 820, y: 420, rx: 240, ry: 200, tint: 'warm', strength: 0.12 },
      { x: 1740, y: 410, rx: 260, ry: 205, tint: 'cool', strength: 0.17 },
    ];
  }
  if (stage === 4) {
    return [
      { x: 560, y: 360, rx: 250, ry: 190, tint: 'warm', strength: 0.14 },
      { x: 1420, y: 320, rx: 320, ry: 185, tint: 'cool', strength: 0.16 },
      { x: 2120, y: 370, rx: 250, ry: 190, tint: 'warm', strength: 0.14 },
    ];
  }
  if (stage === 5) {
    return [
      { x: 520, y: 420, rx: 280, ry: 210, tint: 'warm', strength: 0.16 },
      { x: 1420, y: 440, rx: 280, ry: 210, tint: 'warm', strength: 0.14 },
      { x: 2540, y: 450, rx: 300, ry: 215, tint: 'cool', strength: 0.16 },
    ];
  }
  return [
    { x: 520, y: 420, rx: 260, ry: 200, tint: 'warm', strength: 0.14 },
    { x: 1460, y: 420, rx: 280, ry: 200, tint: 'warm', strength: 0.13 },
    { x: 2160, y: 390, rx: 260, ry: 195, tint: 'cool', strength: 0.15 },
    { x: 2820, y: 420, rx: 260, ry: 200, tint: 'warm', strength: 0.14 },
  ];
}

/** Ambient living-stage character murmurs so the Chaoshan night stage stays alive between Tricks */
export function getAmbientStageBarks(
  chapter: number,
  flags: Record<string, boolean | number | string>,
): Array<{ cid: string; text: string }> {
  if (chapter === 1) {
    const list: Array<{ cid: string; text: string }> = [
      { cid: 'miaozhu', text: '老爷保号，头炉香莫断，合境平安…' },
      { cid: 'xiaoying', text: '待会儿起锣，别误了吉时。' },
      { cid: 'ayong', text: '吉时要紧，八副轿肩压稳！' },
    ];
    if (!flags.safe) {
      list.unshift({ cid: 'adi', text: '哥的绳扣我再替他紧一紧…' });
    } else {
      list.unshift({ cid: 'adi', text: '轿杠真沉，我替哥扶稳了！' });
    }
    return list;
  }
  if (chapter === 2) {
    const list: Array<{ cid: string; text: string }> = [
      { cid: 'miaozhu', text: '过境接火香不断，老爷保佑街坊顺遂！' },
      { cid: 'xishu', text: '手艺人只管扎纸，莫乱议旧事…' },
      { cid: 'ayong', text: '营老爷过老街，八副轿肩都压稳！' },
    ];
    if (!flags.lianshen_safe) {
      list.unshift({ cid: 'lianshen', text: '老爷保号！顺兴茶铺净水候驾，祈愿开春旺财！' });
    } else {
      list.unshift({
        cid: 'lianshen',
        text: flags.sign_seen
          ? '老爷显灵！多亏跑出来护花水，刚才头顶幌绳竟断了大半！'
          : '老爷保号，幸好没让脏水污了石榴花净水…',
      });
    }
    if (!flags.west_sealed) {
      list.push({ cid: 'xiaoying', text: '穿堂急风刮得顺兴茶幌悬绳吱呀欲断…' });
    } else if (!flags.sedan_unveiled) {
      list.push({ cid: 'xiaoying', text: '茶幌绳是快刀割的！小轿下水洼怎自己在泛圈？' });
    } else {
      list.push({ cid: 'xiaoying', text: '快擂停轿鼓，按名册清点轿班查内鬼！' });
    }
    return list;
  }
  if (chapter === 3) {
    if (flags.flag_raised) {
      return [
        { cid: 'member_a', text: '头旗立稳了，大伙静一静听六叔公发话！' },
        { cid: 'ayong', text: '祠堂阶前肃静，听钟声定场！' },
      ];
    }
    return [
      { cid: 'member_a', text: '老爷保号、合境平安！咱们全听祠堂发落！' },
      { cid: 'member_b', text: '老爷保号，祈愿开春百业兴旺、莫沾晦气！' },
      { cid: 'keeper', text: '祖宗立的规矩动不得，过桥冲煞谁担得起？' },
      { cid: 'shuisheng', text: '老爷保号，库房锁得好好的，大家诚心拜便是…' },
      { cid: 'liushu', text: '三个圣杯在案前，今晚这老路非走不可。' },
    ];
  }
  if (chapter === 4) {
    if (flags.update2) {
      return [
        { cid: 'ferryman', text: '守桥一甲子，总算有人拿锣铃堂堂正正应他了…' },
        { cid: 'xishu', text: '红纸青篾都在担里，替前辈扎顶体面新轿！' },
      ];
    }
    return [
      { cid: 'dengjiang', text: '老爷过桥，莲灯照路，风调雨顺！' },
      { cid: 'ferryman', text: '青莲溪水稳当，老爷保号两岸顺遂！' },
      { cid: 'ayong', text: '桥面滑，大伙踩稳当！' },
    ];
  }
  if (chapter === 5) {
    return [
      {
        cid: 'miaozhu',
        text: flags.verse_done
          ? '续命长明灯莫灭，后厢里阿澄还有气息…'
          : '老爷保号，风急雨冷，守稳正殿长明火…',
      },
      { cid: 'laobo', text: '老爷保号，熬锅滚烫平安糜敬神暖心！' },
      { cid: 'adi', text: '这支签贴在心口，替哥招魂的路绝不半途卸肩。' },
    ];
  }
  if (chapter === 6) {
    return [
      { cid: 'keeper', text: '半夜风大，我来正殿替合社查看香火…' },
      { cid: 'adi', text: '大殿里怎么有铁器声？别让人碰长明灯！' },
    ];
  }
  if (chapter === 7) {
    return [
      { cid: 'liushu', text: '上游掘口泄洪了！桥栏怎在晃？西巷还有十几户人啊！' },
      { cid: 'ferryman', text: '长老下令弃巷保主村，对岸锣还没敲响！' },
    ];
  }
  if (chapter === 8) {
    return [
      { cid: 'liushu', text: '脱了外褂我亲扛前杠，今夜堂堂正正替西巷复籍！' },
      { cid: 'member_a', text: '开道锣敲响些，迎陈阿灶前辈归队！' },
      { cid: 'member_b', text: '看西巷红灯一盏盏亮了，合境坦荡迎破晓！' },
    ];
  }
  return [];
}

/**
 * Computes persistent stage prop state mutations + Ghost Trick elastic Squash-and-Stretch
 * so players can read every changed puzzle mechanism directly on the stage without text.
 */
export function computePersistentPropDeform(
  chapter: number,
  id: string,
  flags: Record<string, boolean | number | string>,
  fxTime: number,
  objAnimId: string,
  objAnimT: number,
  reducedMotion: boolean,
): PersistentPropDeform {
  let dx = 0;
  let dy = 0;
  let rot = 0;
  let scaleX = 1;
  let scaleY = 1;
  let frayedRope = false;
  let truthBeam = false;
  let wetPuddle = false;

  // 1. Persistent story-state mutations left visibly on the stage
  if (chapter === 1) {
    if (id === 'beam' && Boolean(flags.armed)) {
      const creak = reducedMotion ? 0 : Math.sin(fxTime * 2.9) * 0.018;
      dy += 5.5;
      rot += 0.115 + creak;
      frayedRope = true;
    } else if (id === 'lantern' && Boolean(flags.lantern)) {
      truthBeam = true;
    }
  } else if (chapter === 2) {
    if (id === 'teasign') {
      if (Boolean(flags.west_sealed)) {
        const sway = reducedMotion ? 0 : Math.sin(fxTime * 1.6) * 0.006;
        dy += 8.5;
        rot += -0.028 + sway;
        frayedRope = true;
      } else if (Boolean(flags.sign_seen)) {
        const creak = reducedMotion ? 0 : Math.sin(fxTime * 2.5) * 0.014;
        dy += 2.5;
        rot += -0.055 + creak;
        frayedRope = true;
      }
    } else if (id === 'umbrella' && Boolean(flags.umbrella)) {
      const floatY = reducedMotion ? 0 : Math.sin(fxTime * 2.1) * 2.0;
      dy -= 18 + floatY;
      scaleX *= 1.14;
      scaleY *= 1.08;
    } else if (id === 'minisedan' && Boolean(flags.spirit_cornered) && !flags.sedan_unveiled) {
      const tremble = reducedMotion ? 0 : Math.sin(fxTime * 14.0) * 0.018;
      rot += tremble;
    } else if (id === 'vat' && Boolean(flags.lianshen_safe)) {
      wetPuddle = true;
    } else if (id === 'lampstand' && Boolean(flags.sign_seen)) {
      truthBeam = true;
    }
  }

  // 2. Ghost Trick theatrical Squash-and-Stretch elastic pop on fresh Trick actuation (0..0.34s)
  if (!reducedMotion && objAnimId === id && objAnimT >= 0 && objAnimT < 0.42) {
    const u = clamp(objAnimT / 0.42, 0, 1);
    const squashable = [
      'sticks',
      'umbrella',
      'lantern',
      'lampstand',
      'teasign',
      'signboard',
      'palanquin',
      'horse',
      'paperfig',
      'oilpot',
      'everlamp',
      'bridgebell',
      'templebell',
      'minisedan',
      'teatable',
    ].includes(id);
    if (squashable) {
      // Anticipation squash (0..0.16) -> vertical stretch burst (0.16..0.48) -> damped settle (0.48..1.0)
      let stretch = 0;
      if (u < 0.18) {
        stretch = -0.11 * Math.sin((u / 0.18) * Math.PI * 0.5);
      } else {
        const k = (u - 0.18) / 0.82;
        stretch = Math.exp(-k * 4.4) * Math.sin(k * Math.PI * 2.4) * 0.13;
      }
      scaleY *= 1 + stretch;
      scaleX *= 1 - stretch * 0.72;
    }
  }

  return { dx, dy, rot, scaleX, scaleY, frayedRope, truthBeam, wetPuddle };
}

export function stepStageDirector(
  s: StageDirectorState,
  dt: number,
  spirit: boolean,
  playable: boolean,
  reducedMotion: boolean,
  chapter: number,
  flags: Record<string, boolean | number | string>,
  npcPos: Record<string, Vec2>,
  npcWalking: Record<string, boolean>,
): void {
  if (s.spotlight) {
    const rate = spirit ? 1.8 : 1.0;
    s.spotlight.t += (dt * rate) / Math.max(0.35, s.spotlight.duration);
    if (s.spotlight.t >= 1.0) {
      s.spotlight = null;
    }
  }
  if (s.letterboxT >= 0.0) {
    s.letterboxT += dt / Math.max(0.4, s.letterboxDur);
    if (s.letterboxT >= 1.0) s.letterboxT = -1.0;
  }
  if (s.liangxiangT >= 0.0) {
    s.liangxiangT += dt / 0.44;
    if (s.liangxiangT >= 1.0) s.liangxiangT = -1.0;
  }
  if (s.stageFlashT >= 0.0) {
    s.stageFlashT += dt / 0.16;
    if (s.stageFlashT >= 1.0) s.stageFlashT = -1.0;
  }
  if (s.pip) {
    const pipRate = spirit ? 2.2 : 1.0;
    s.pip.t += (dt * pipRate) / Math.max(0.45, s.pip.duration);
    if (s.pip.t >= 1.0) {
      s.pip = null;
    }
  }

  // Advance active diegetic stage bark bubbles (strictly paused in Spirit Realm!)
  if (!spirit && s.barks.length > 0) {
    let w = 0;
    for (let i = 0; i < s.barks.length; i++) {
      const b = s.barks[i];
      b.t += dt / Math.max(0.6, b.duration);
      if (b.t < 1.0) {
        s.barks[w++] = b;
      }
    }
    s.barks.length = w;
  }

  // Keep ambient barks quiet here when Stage Routine Director is orchestrating call-and-response scenes
  if (playable && !spirit && reducedMotion && s.barks.length === 0) {
    s.ambientBarkCd -= dt;
    if (s.ambientBarkCd <= 0) {
      const pool = getAmbientStageBarks(chapter, flags).filter(
        (entry) => Boolean(npcPos[entry.cid]) && !npcWalking[entry.cid],
      );
      if (pool.length > 0) {
        const pick = pool[s.ambientBarkCursor % pool.length];
        s.ambientBarkCursor += 1;
        s.barks.push({
          cid: pick.cid,
          text: pick.text,
          mood: 'idle',
          t: 0,
          duration: 2.35,
        });
      }
      s.ambientBarkCd = 11.5 + (s.ambientBarkCursor % 3) * 2.0;
    }
  }
}

export function pushStageBark(
  s: StageDirectorState,
  cid: string,
  text: string,
  mood: StageBarkItem['mood'] = 'callout',
  duration = 2.05,
): void {
  // Replace existing bark for the same character so bubbles never stack on one head
  const idx = s.barks.findIndex((b) => b.cid === cid);
  const item: StageBarkItem = { cid, text, mood, t: 0, duration };
  if (idx >= 0) {
    s.barks[idx] = item;
  } else {
    s.barks.push(item);
    if (s.barks.length > 3) s.barks.shift();
  }
  s.ambientBarkCd = Math.max(s.ambientBarkCd, 7.5);
}

export function triggerStageSpotlight(
  s: StageDirectorState,
  worldX: number,
  worldY: number,
  warmth: StageSpotlightWarmth,
  opts?: { radius?: number; intensity?: number; duration?: number; letterbox?: boolean; liangxiang?: boolean; flash?: 'warm' | 'crimson' | 'celadon' },
): void {
  s.spotlight = {
    active: true,
    worldX,
    worldY,
    radius: opts?.radius ?? 230,
    warmth,
    intensity: clamp(opts?.intensity ?? 0.34, 0.12, 0.56),
    t: 0,
    duration: opts?.duration ?? 1.45,
  };
  if (opts?.letterbox) {
    s.letterboxT = 0.0;
    s.letterboxDur = Math.max(0.95, opts.duration ?? 1.2);
  }
  if (opts?.liangxiang) {
    s.liangxiangT = 0.0;
    s.liangxiangX = worldX;
    s.liangxiangY = worldY;
    s.liangxiangWarmth = warmth;
  }
  if (opts?.flash) {
    s.stageFlashT = 0.0;
    s.stageFlashColor = opts.flash;
  }
}

export function triggerStagePiP(
  s: StageDirectorState,
  worldX: number,
  worldY: number,
  label: string,
  tag: string,
  camX: number,
  opts?: { duration?: number; focusNodeId?: string; avoidSide?: 'left' | 'right' },
): void {
  const screenX = worldX - camX;
  let side: 'left' | 'right' = screenX < 640 ? 'left' : 'right';
  if (opts?.avoidSide && opts.avoidSide === side) {
    side = side === 'left' ? 'right' : 'left';
  }
  s.pip = {
    worldX,
    worldY,
    label,
    tag,
    side,
    t: 0,
    duration: opts?.duration ?? 1.55,
    focusNodeId: opts?.focusNodeId,
  };
}

/** Helper computing subtle theater spotlight envelope (fast attack, held beat, graceful fade) */
export function evalTheaterEnvelope(t: number, attack = 0.14, release = 0.28): number {
  const u = clamp(t, 0, 1);
  const a = clamp(u / attack, 0, 1);
  const r = clamp((1 - u) / release, 0, 1);
  const smoothA = a * a * (3 - 2 * a);
  const smoothR = r * r * (3 - 2 * r);
  return lerp(0, 1, Math.min(smoothA, smoothR));
}
