import { NodeDef, ObjArtSpec, v2 } from "./types";

export type InterludeId = 1 | 2 | 3;

export type InterludeFxKind =
  | "corridor_rain"
  | "alley_stalk"
  | "camphor_dust"
  | "puddle_steps"
  | "sedan_resonance"
  | "incense_backflow"
  | "azao_vortex"
  | "storm_deluge"
  | "talisman_vigil"
  | "shears_glint"
  | "lamp_dwindle"
  | "dual_flames";

export interface InterludePanel {
  /** Bespoke 16:9 full-bleed water-ink storyboard illustration path */
  storyboardImage: string;
  /** Optional portrait or prop inset under public/art/ */
  insetArt?: string;
  /** Beat 1 zoomed focal crop inside storyboardImage (CSS object-position) */
  cutinCrop: string;
  /** Beat 0 diegetic micro-interaction whisper label */
  interactPrompt: string;
  /** Normalized [x%, y%] position for the diegetic touch ring */
  interactPos: [number, number];
  /** Normalized [x%, y%] camera push-in anchor on Beat 1 */
  beatFocus: [number, number];
  /** Base overscan scale (>=1.06; higher for framed ink sheets so zero paper margin peeks) */
  baseScale?: number;
  /** Dramatic phrase inside sub highlighted with wider breathing typography */
  emphasisPhrase?: string;
  /** Brief micro-jolt on Beat 1 trigger */
  joltOnBeat?: boolean;
  /** Concentric sound-wave ripple on Beat 1 trigger */
  rippleOnBeat?: boolean;
  /** Normalized [x%, y%] origin of the sound-wave ripple */
  ripplePos?: [number, number];
  /** Warm ember/spirit bloom radiating from interactPos on Beat 1 */
  emberBloomOnBeat?: boolean;
  /** Bespoke water-ink storyboard animation preset */
  fxKind: InterludeFxKind;
  /** Normalized [x%, y%] coordinates for breathing lantern/oil-lamp glows */
  lanternGlows?: ReadonlyArray<readonly [number, number]>;
  /** Normalized [x%, y%] sequence for unseen straw-sandal puddle footsteps */
  stepTrail?: ReadonlyArray<readonly [number, number]>;
  /** Slight horizontal camera drift direction (-1..1) */
  panX: number;
  /** Atmospheric tint rgba */
  tint: string;
  /** Optional speaker tag */
  speaker?: string;
  /** Primary calligraphy narration */
  caption: string;
  /** Secondary whisper/subtext */
  sub: string;
  /** Stamp colophon */
  stamp: string;
}

export interface InterludeDef {
  id: InterludeId;
  code: string;
  title: string;
  subtitle: string;
  nextChapter: number;
  accent: "celadon" | "amber" | "vermilion";
  panels: InterludePanel[];
}

/**
 * Map canonical 8-chapter index (1..8) to underlying visual stage (1..6).
 * Ch1 -> 1 (Forecourt), Ch2 -> 2 (Old Street), Ch3 -> 3 (Ancestral Hall),
 * Ch4 & Ch7 -> 4 (Stone Bridge & Creek), Ch5 & Ch6 -> 5 (Wangye Temple Hall), Ch8 -> 6 (Full Dawn Route).
 */
export function getVisualStageForChapter(ch: number): 1 | 2 | 3 | 4 | 5 | 6 {
  if (ch <= 1) return 1;
  if (ch === 2) return 2;
  if (ch === 3) return 3;
  if (ch === 4 || ch === 7) return 4;
  if (ch === 5 || ch === 6) return 5;
  return 6;
}

/**
 * Three bespoke water-ink storyboard theatre interludes connecting the 8-chapter arc:
 * - Interlude 1 (Ch1 -> Ch2): 暗巷旧影 — Keeper's superstitious panic & Liushu seeking torn West Alley registry.
 * - Interlude 2 (Ch5 -> Ch6): 暗手逼灯 — Keeper's iron shears targeting the Everlamp & Dual-Spirit (Q) unlock.
 * - Interlude 3 (Ch6 -> Ch7): 香灰逆流 — Spilled Everlamp oil dying, resonance with paper sedan, plunging 63 years back.
 */
export const INTERLUDES: Record<InterludeId, InterludeDef> = {
  1: {
    id: 1,
    code: "过场一",
    title: "暗巷旧影",
    subtitle: "第一章与第二章之间 · 子时二刻",
    nextChapter: 2,
    accent: "celadon",
    panels: [
      {
        storyboardImage: "/src/assets/images/interlude1_cuff_hemp_1796094633586.jpg",
        insetArt: "char3_keeper.webp",
        cutinCrop: "19% 74%",
        interactPrompt: "细看袖口",
        interactPos: [20, 72],
        beatFocus: [28, 64],
        fxKind: "corridor_rain",
        lanternGlows: [
          [63, 24],
          [87, 18],
        ],
        panX: 0.04,
        tint: "rgba(10, 16, 26, 0.18)",
        speaker: "祠堂暗廊",
        caption: "宫埕灯架砸空未能逼停起轿，趁神轿仪仗缓步出宫入街，一条矮影已冒雨从溪尾近巷溜回宗祠侧廊。",
        sub: "阿澄坠棚让管事叔认定西巷煞气已然克人——六叔公手握三圣杯明面拦不住，他便发疯般冒雨补割老街与桥头新绳，妄图凑齐「三凶兆」逼大老爷自己停轿改道。",
        emphasisPhrase: "凑齐「三凶兆」逼大老爷自己停轿改道",
        stamp: "三凶逼停",
      },
      {
        storyboardImage: "/src/assets/images/interlude1_alley_knife_1795682564970.jpg",
        insetArt: "char3_liushu.webp",
        cutinCrop: "22% 55%",
        interactPrompt: "暗廊藏刀",
        interactPos: [22, 55],
        beatFocus: [30, 54],
        joltOnBeat: true,
        rippleOnBeat: true,
        ripplePos: [75, 48],
        fxKind: "alley_stalk",
        lanternGlows: [
          [65, 28],
          [84, 28],
        ],
        panX: -0.04,
        tint: "rgba(10, 12, 18, 0.16)",
        speaker: "后殿仓门外",
        caption: "笃、笃、笃——六叔公的拐杖声踏过积水石阶，由远及近。",
        sub: "管事叔脸色煞白，慌忙将那柄刚割过麻绳的折刀塞进青砖暗缝，死死盯着老人颤巍巍的背影，生怕祖辈布下的「断路镇煞局」毁于今夜。",
        emphasisPhrase: "生怕祖辈布下的「断路镇煞局」毁于今夜",
        stamp: "砖缝折刀",
      },
      {
        storyboardImage: "/src/assets/images/interlude1_camphor_ledger_1796094636663.jpg",
        insetArt: "obj3_sedanrem.webp",
        cutinCrop: "31% 54%",
        interactPrompt: "翻验残册",
        interactPos: [31, 55],
        beatFocus: [35, 55],
        emberBloomOnBeat: true,
        fxKind: "camphor_dust",
        lanternGlows: [[30, 84]],
        panX: 0.03,
        tint: "rgba(10, 22, 28, 0.18)",
        speaker: "六叔公",
        caption: "年过八旬的老人推开尘封后仓木门，颤着手在樟木箱底翻寻当年被长老撕走的西巷户籍残页。",
        sub: "「……连掷三个圣杯，大老爷都应允了！我这把老骨头活不到明年元宵，今晚若不抬轿过桥替西巷十几户人家复籍，这声求救锣就真被全村颠倒一辈子了。」",
        emphasisPhrase: "抬轿过桥替西巷十几户人家复籍",
        stamp: "圣杯复籍",
      },
      {
        storyboardImage: "/src/assets/images/interlude1_puddle_sedan_1796094636923.jpg",
        insetArt: "obj_minisedan_spirit.webp",
        cutinCrop: "73% 58%",
        interactPrompt: "俯看浅洼",
        interactPos: [58, 76],
        beatFocus: [62, 64],
        rippleOnBeat: true,
        ripplePos: [48, 65],
        fxKind: "puddle_steps",
        lanternGlows: [
          [33, 30],
          [60, 29],
        ],
        stepTrail: [
          [58, 76],
          [49, 71],
          [49, 65],
          [46, 56],
        ],
        panX: 0.04,
        tint: "rgba(10, 18, 28, 0.16)",
        speaker: "溪尾街口",
        caption: "大老爷神轿踏雨驶入溪尾老街，阿弟死死揣着湿竹签、咬牙顶在哥哥的前杠位上；随轿飘行的阿澄望着弟弟紧绷的侧脸，只当他是在替死去的自己尽孝。",
        sub: "中街青石板浅水洼上却无声多出一顶底篾不湿、死帘紧封的旧纸小轿，轿底浅洼荡开一串无形草鞋水纹，早已越众冲向桥口拦队。",
        emphasisPhrase: "无形草鞋水纹",
        stamp: "多出一轿",
      },
    ],
  },
  2: {
    id: 2,
    code: "过场二",
    title: "暗手逼灯",
    subtitle: "第五章与第六章之间 · 寅时初",
    nextChapter: 6,
    accent: "vermilion",
    panels: [
      {
        storyboardImage: "/src/assets/images/interlude3_backwing_talisman_1796112221016.jpg",
        insetArt: "obj5_everlamp.webp",
        cutinCrop: "38% 55%",
        interactPrompt: "细看引魂签",
        interactPos: [36.5, 55],
        beatFocus: [37, 55],
        emberBloomOnBeat: true,
        fxKind: "talisman_vigil",
        lanternGlows: [
          [34, 36],
          [70, 70],
          [93, 44],
        ],
        panX: 0.03,
        tint: "rgba(16, 12, 16, 0.15)",
        speaker: "王爷宫后厢",
        caption: "「镇上陈大夫摸过脉说没外伤，只是冲撞走魂唤不醒——山洪封了路，全靠正殿这盏烧了六十三年的长明灯和阿弟替身扛轿吊着他回魂呢！」",
        sub: "庙祝公守着续命香彻夜未眠，阿弟攥紧那支替哥哥招魂的「逢冲则避」签，跪在后厢榻边一步不离。",
        emphasisPhrase: "替哥哥招魂的「逢冲则避」签",
        stamp: "走魂续命",
      },
      {
        storyboardImage: "/src/assets/images/interlude3_keeper_shears_1796112223069.jpg",
        insetArt: "char3_keeper.webp",
        cutinCrop: "42% 62%",
        interactPrompt: "盯紧铁剪",
        interactPos: [43, 63],
        beatFocus: [45, 59],
        baseScale: 1.11,
        joltOnBeat: true,
        fxKind: "shears_glint",
        lanternGlows: [[79.3, 55]],
        panX: -0.035,
        tint: "rgba(22, 10, 12, 0.15)",
        speaker: "管事叔",
        caption: "三根断绳都没能逼停神轿，街上又冒出红纸小轿——东殿侧门暗缝里，彻底疯魔的管事叔死死攥着大铁剪与湿麻布。",
        sub: "「后厢那小子定是撞了西巷的邪，成了引灭村大煞过桥的媒介！趁天没亮剪灭长明灯断魂灭煞，绝不能让西巷冤魂断我家香火！」",
        emphasisPhrase: "剪灭长明灯断魂灭煞",
        stamp: "疯魔断灯",
      },
      {
        storyboardImage: "/src/assets/images/interlude3_dwindling_lamp_1796112222996.jpg",
        insetArt: "obj5_oilpot.webp",
        cutinCrop: "78% 54%",
        interactPrompt: "护看危焰",
        interactPos: [74.2, 49.2],
        beatFocus: [68, 51],
        joltOnBeat: true,
        emberBloomOnBeat: true,
        fxKind: "lamp_dwindle",
        lanternGlows: [
          [21, 51],
          [35, 51],
        ],
        panX: 0.03,
        tint: "rgba(10, 18, 28, 0.15)",
        speaker: "大殿东西两廊",
        caption: "东殿供桌与西廊纸扎隔着半座神殿，单凭一缕灵火根本来不及两头周旋。",
        sub: "穿堂暗风吹得长明灯焰猛地一矮——一旦油壶被掀、灯芯遭剪，阿澄将再也回不了后厢肉身！",
        emphasisPhrase: "再也回不了后厢肉身",
        stamp: "危在旦夕",
      },
      {
        storyboardImage: "/src/assets/images/interlude3_dual_spirits_lamp_1795682566285.jpg",
        insetArt: "char6_zhizao.webp",
        cutinCrop: "79% 60%",
        interactPrompt: "双魂燃灯",
        interactPos: [33, 38],
        beatFocus: [44, 46],
        emberBloomOnBeat: true,
        fxKind: "dual_flames",
        lanternGlows: [[36, 66]],
        panX: -0.025,
        tint: "rgba(14, 10, 16, 0.15)",
        speaker: "陈阿灶",
        caption: "一青一朱两簇灵火，在王爷宫梁下并肩燃起。",
        sub: "「你守东殿灯与油，我守西廊马与纸人。按 Q 切换青朱双魂——今晚咱们联手护住长明灯，把这魔怔人当场拿住！」",
        emphasisPhrase: "按 Q 切换青朱双魂",
        stamp: "双魂守灯",
      },
    ],
  },
  3: {
    id: 3,
    code: "过场三",
    title: "香灰逆流",
    subtitle: "第六章与第七章之间 · 寅时三刻",
    nextChapter: 7,
    accent: "amber",
    panels: [
      {
        storyboardImage: "/src/assets/images/interlude2_sedan_resonance_1796112215193.jpg",
        insetArt: "obj4_sedannew.webp",
        cutinCrop: "38% 60%",
        interactPrompt: "倾听共鸣",
        interactPos: [38, 60],
        beatFocus: [40, 58],
        emberBloomOnBeat: true,
        rippleOnBeat: true,
        ripplePos: [38, 61],
        fxKind: "sedan_resonance",
        lanternGlows: [[69.5, 70.5]],
        panX: 0.03,
        tint: "rgba(12, 20, 26, 0.15)",
        speaker: "王爷宫正殿",
        caption: "管事叔虽被众人当场按住，刚才扑夺推搡间却撞翻了灯盏托盘——烧了六十三年的长明灯油泼洒满案，灯芯危焰只剩豆大一点！",
        sub: "案侧供着的新引路纸轿突然与将熄的长明灯剧烈共鸣，轿帘内涌出六十三年前暴雨山洪的水汽。",
        emphasisPhrase: "与将熄的长明灯剧烈共鸣",
        stamp: "油尽灯危",
      },
      {
        storyboardImage: "/src/assets/images/interlude2_incense_backflow_1795682567344.jpg",
        insetArt: "obj4_rope.webp",
        cutinCrop: "21% 34%",
        interactPrompt: "逆拨香灰",
        interactPos: [63, 59],
        beatFocus: [34, 42],
        emberBloomOnBeat: true,
        fxKind: "incense_backflow",
        lanternGlows: [[21, 34]],
        panX: -0.035,
        tint: "rgba(18, 14, 10, 0.15)",
        speaker: "长明导线",
        caption: "活人看日头，阴魂看香火。这盏六叔公守了六十三年的长明灯，本就是连接两段元宵夜的时空导线！",
        sub: "当灯火将灭、生魂阿澄与亡魂陈阿灶执念共振的一瞬，满殿香灰竟违背重力，笔直倒卷进引路纸轿。",
        emphasisPhrase: "笔直倒卷进引路纸轿",
        stamp: "香灰倒卷",
      },
      {
        storyboardImage: "/src/assets/images/interlude2_azao_ash_1796112239471.jpg",
        insetArt: "char6_zhizao.webp",
        cutinCrop: "52% 43%",
        interactPrompt: "跃入纸轿",
        interactPos: [55, 45],
        beatFocus: [52, 43],
        baseScale: 1.11,
        emberBloomOnBeat: true,
        fxKind: "azao_vortex",
        lanternGlows: [
          [70, 44],
          [75, 45],
        ],
        panX: 0.035,
        tint: "rgba(24, 16, 10, 0.15)",
        speaker: "陈阿灶",
        caption: "「后生仔，我一个亡魂太轻，困在那场雨里六十三年都敲不响那面沉锣——借你生魂的重量，随我跳进轿里！」",
        sub: "阿澄纵身跃入红纸小轿，顺着将熄的长明灯火逆流直坠，一头撞进陈阿灶困守了六十三年的死前循环。",
        emphasisPhrase: "困守了六十三年的死前循环",
        stamp: "逆溯甲子",
      },
      {
        storyboardImage: "/src/assets/images/interlude2_storm_gong_1796112219810.jpg",
        insetArt: "obj_gong.webp",
        cutinCrop: "83% 38%",
        interactPrompt: "遥望西巷锣",
        interactPos: [83, 38],
        beatFocus: [68, 44],
        rippleOnBeat: true,
        ripplePos: [83, 38],
        fxKind: "storm_deluge",
        lanternGlows: [[26.5, 51.5]],
        panX: 0.035,
        tint: "rgba(28, 18, 10, 0.16)",
        speaker: "六十三年前 · 正月十五夜",
        caption: "百年山洪咆哮而下，掌权长老正掘口泄洪弃掉西巷！年轻的六叔公提灯奔向已遭断绳的旧石桥，对岸木门后五岁幼女仍在熟睡。",
        sub: "按 Q 切换青朱双魂——这一次，生魂与亡魂跨溪合击，定要替西巷敲响那面救命的开道重锣！",
        emphasisPhrase: "生魂与亡魂跨溪合击",
        stamp: "双魂赴桥",
      },
    ],
  },
};

// ================= Chapter 6 (Re-sequenced): Dual-Spirit Lamp Defense =================
// Reuses Stage 5 (Wangye Temple Hall Night Vigil) geometry.
export const CH6_DUAL_DUR = 150.0;
export const CH6_ACHENG_START = "candle";
export const CH6_AZAO_START = "horse";

/** Nodes controlled by Acheng (Celadon living-soul — East Hall / Altar & Courtyard) */
export const ACHENG_NODES_6: ReadonlySet<string> = new Set([
  "everlamp",
  "candle",
  "oilpot",
  "palanquin",
  "gong",
  "porridge",
  "cake",
]);

/** Nodes controlled by Chen Azao (Vermilion paper-spirit — West Wing / Paper & Percussion) */
export const AZAO_NODES_6: ReadonlySet<string> = new Set([
  "drum",
  "paperfig",
  "gengbang",
  "horse",
  "sedanrem",
]);

export const CH6_DUAL_NODES: Record<string, NodeDef> = {
  everlamp: { name: "长明灯", action: "稳焰护芯", pos: v2(528, 399) },
  candle: { name: "供桌烛台", action: "烛焰映影", pos: v2(648, 423) },
  oilpot: { name: "添油壶", action: "倾壶续油", pos: v2(408, 444) },
  palanquin: { name: "神轿（大老爷）", action: "东殿合鸣", pos: v2(1405, 492), groundOffset: 2 },
  drum: { name: "西廊潮鼓", action: "擂鼓定场", pos: v2(1215, 504), groundOffset: 2 },
  gong: { name: "开道锣", action: "震响惊贼", pos: v2(1825, 494), groundOffset: -4 },
  paperfig: { name: "纸扎人", action: "转首直指", pos: v2(1975, 470), groundOffset: -4 },
  porridge: { name: "夜粥摊", action: "翻盖滚汤", pos: v2(2255, 488), groundOffset: 6 },
  cake: { name: "红桃粿盘", action: "盘响示警", pos: v2(1625, 491) },
  gengbang: { name: "更梆", action: "西廊定场", pos: v2(2635, 492), groundOffset: 2 },
  horse: { name: "纸扎马", action: "嘶铃引敌", pos: v2(2768, 502), groundOffset: 2 },
  sedanrem: { name: "纸轿残件", action: "残布作响", pos: v2(3015, 504), groundOffset: 2 },
};

export const CH6_DUAL_GRAPH: Record<string, string[]> = {
  // Acheng's East Hall Spirit Web
  everlamp: ["candle", "oilpot", "palanquin"],
  candle: ["everlamp", "oilpot", "palanquin", "cake"],
  oilpot: ["everlamp", "candle"],
  palanquin: ["everlamp", "candle", "cake", "gong"],
  cake: ["candle", "palanquin", "gong", "porridge"],
  gong: ["palanquin", "cake", "porridge"],
  porridge: ["cake", "gong"],
  // Chen Azao's West Wing Spirit Web
  drum: ["paperfig", "gengbang"],
  paperfig: ["drum", "gengbang", "horse"],
  gengbang: ["drum", "paperfig", "horse", "sedanrem"],
  horse: ["paperfig", "gengbang", "sedanrem"],
  sedanrem: ["gengbang", "horse"],
};

export const OBJ_ART_DUAL6: Record<string, ObjArtSpec> = {
  everlamp: ["obj5_everlamp.png", 118.0, 0.665, 0.293, 0.0],
  candle: ["obj_candle.png", 88.0, 0.847, 0.414, 0.0],
  oilpot: ["obj5_oilpot.png", 58.0, 0.904, 0.452, 0.0],
  palanquin: ["obj_sedan.png", 158.0, 0.968, 0.483, 0.0],
  drum: ["obj_drum.png", 124.0, 0.877, 0.442, 0.0],
  gong: ["obj_gong.png", 138.0, 0.908, 0.462, 0.0],
  paperfig: ["obj_paperfig.png", 186.0, 0.986, 0.494, 0.0],
  porridge: ["obj5_porridge.png", 166.0, 0.977, 0.494, 0.0],
  cake: ["obj5_cake.png", 50.0, 0.933, 0.476, 0.0],
  gengbang: ["obj5_gengbang.png", 144.0, 0.984, 0.491, 0.0],
  horse: ["obj_horse.png", 140.0, 0.979, 0.485, 0.0],
  sedanrem: ["obj3_sedanrem.png", 114.0, 0.937, 0.462, 0.0],
};

// ================= Chapter 7 (Rebuilt Climax): 63 Years Ago Dual-Spirit Storm Bridge =================
// Reuses Stage 4 (Stone Bridge & Creek) geometry with torrential flood aesthetic & Q Dual-Spirit co-op.
export const CH7_FB_DUR = 165.0;
export const CH7_FB_ACHENG_START = "shrine";
export const CH7_FB_AZAO_START = "minisedan";

/**
 * Nodes accessible to Acheng (Celadon Living-Soul — carries mortal weight to hoist waterlogged heavy bronze/bamboo props).
 * Co-shares `midair_ember7` (cross-creek relay) and `gong` (East-Bank West Alley Heavy Gong) with Chen Azao!
 */
export const ACHENG_NODES_7_FB: ReadonlySet<string> = new Set([
  "shrine",
  "lampstand",
  "bridgebell",
  "gong",
  "boat",
  "midair_ember7",
]);

/**
 * Nodes accessible to Chen Azao (Vermilion Newly-Dead Paper Spirit — resonates with paper craft, cut ropes & drum skin).
 * Co-shares `midair_ember7` (cross-creek relay) and `gong` (East-Bank West Alley Heavy Gong) with Acheng!
 */
export const AZAO_NODES_7_FB: ReadonlySet<string> = new Set([
  "minisedan",
  "sedanrope",
  "bridgerope",
  "drum",
  "gong",
  "riverlamp",
  "midair_ember7",
]);

export const CH7_FB_NODES: Record<string, NodeDef> = {
  shrine: { name: "旧桥土地龛", action: "稳香定魄", pos: v2(210, 310) },
  lampstand: { name: "雨水浸透的花灯担", action: "生魂借重高举", pos: v2(455, 308) },
  minisedan: { name: "旧引路纸轿", action: "摇铃惊夜", pos: v2(760, 378), groundOffset: 2 },
  sedanrope: { name: "引路纸幡担", action: "扬幡挡雨拦步", pos: v2(862, 412), groundOffset: 4 },
  bridgerope: { name: "泄洪断桥绳", action: "显露快刀断茬", pos: v2(953, 363) },
  bridgebell: { name: "系桥重铜铃", action: "生魂猛拽铜铃", pos: v2(1060, 360) },
  drum: { name: "雨夜潮鼓", action: "震鼓飞火跨溪", pos: v2(1320, 362), groundOffset: 2 },
  gong: { name: "沉重的西巷铜锣", action: "双魂合击重锣", pos: v2(1755, 342), groundOffset: 2 },
  riverlamp: { name: "西巷口马灯", action: "点亮巷口木门", pos: v2(1922, 285) },
  boat: { name: "雨夜旧渡船", action: "稳缆压浪", pos: v2(2248, 536) },
};

export const CH7_FB_GRAPH: Record<string, string[]> = {
  // West Bank (separated from East Bank `gong` by the raging mountain flood until bridged by `midair_ember7`!)
  shrine: ["lampstand", "minisedan"],
  lampstand: ["shrine", "minisedan", "sedanrope", "bridgerope", "bridgebell"],
  minisedan: ["shrine", "lampstand", "sedanrope", "bridgerope"],
  sedanrope: ["lampstand", "minisedan", "bridgerope", "bridgebell"],
  bridgerope: ["lampstand", "minisedan", "sedanrope", "bridgebell", "drum"],
  bridgebell: ["lampstand", "sedanrope", "bridgerope", "drum"],
  drum: ["bridgerope", "bridgebell"],
  // East Bank (West Alley Entrance)
  gong: ["riverlamp", "boat"],
  riverlamp: ["gong", "boat"],
  boat: ["gong", "riverlamp"],
};

export const OBJ_ART_FB7: Record<string, ObjArtSpec> = {
  shrine: ["obj4_shrine.png", 148.0, 0.909, 0.454, 0.0],
  lampstand: ["obj_lantern.png", 90.0, 0.996, 0.496, 0.0],
  minisedan: ["obj_minisedan.png", 118.0, 0.98, 0.49, 0.0],
  sedanrope: ["obj4_sedanrope.png", 58.0, 0.864, 0.445, 0.0],
  bridgerope: ["obj4_rope.png", 78.0, 0.958, 0.48, 0.0],
  bridgebell: ["obj4_bridgebell.png", 82.0, 0.945, 0.472, 0.0],
  drum: ["obj_drum.png", 114.0, 0.877, 0.442, 0.0],
  gong: ["obj_gong.png", 132.0, 0.908, 0.462, 0.0],
  riverlamp: ["obj4_riverlamp.png", 84.0, 0.988, 0.494, 0.0],
  boat: ["obj4_boat.png", 84.0, 0.812, 0.45, 0.0],
};

// ================= 8-Chapter Epigraphs & Clear Card Copy =================
export interface ChapterEpigraph {
  verse: string;
  headline: string;
  subline: string;
}

export const CHAPTER_EPIGRAPHS_8: Record<number, ChapterEpigraph> = {
  1: {
    verse: "一炷香前灯未落，竹签暗湿已成谜",
    headline: "阿弟平安离架，顶杠随轿入老街",
    subline: "绳是新的，却断得太齐；宫门外冷铃再响，你顺着轿杠灵丝附入大老爷神轿，护着顶班扛轿的阿弟驶入溪尾老街。",
  },
  2: {
    verse: "花水护净离危檐，浅洼收步启寒帘",
    headline: "净缸护水惊见危檐刀痕，浅洼归魄揭出第九旧影",
    subline: "门前花水落盖引莲婶避开坠牌，轿底浅水洼暗藏草鞋步纹；残魂归轿亮出断绳旧号，引全队返祠查册。",
  },
  3: {
    verse: "名册整页除西巷，樟箱暗藏泄洪痕",
    headline: "断路镇煞旧局初显，暗处有人三凶阻路",
    subline: "六叔公连掷三圣杯执意替西巷复籍，管事叔却死守镇煞忌讳，生怕抬轿过桥破了六十三年的阴局。",
  },
  4: {
    verse: "借口一语洗鬼冤，弃巷镇煞见真章",
    headline: "第一重反转 · 轿里人原是困守循环的救命魂",
    subline: "六十三年前并非天灾，而是弃巷泄洪与断路镇煞！三更雨急，全队先奉神轿回王爷宫守夜。",
  },
  5: {
    verse: "长明一盏吊生息，走魂原非死别离",
    headline: "第二重反转 · 肉身犹在后厢，逢冲签是招魂信",
    subline: "阿澄并未丧命！阿弟一路咬牙顶杠揣签，不是替亡兄尽孝，而是在替昏迷后厢的哥哥扛轿招魂。",
  },
  6: {
    verse: "青朱双火护神灯，疯魔铁剪落大殿",
    headline: "双魂联手挫破灭灯局，泼油危焰牵动甲子",
    subline: "迷信入魔的管事叔当场落剪被擒，可争抢间长明灯油泼洒将熄——你纵身跃入纸轿，顺灯火逆流六十三载！",
  },
  7: {
    verse: "生魂举灯摇铜铃，青朱跨溪合击锣",
    headline: "第三重反转 · 全村拜了六十三年的显灵原是你自己",
    subline: "铜铃救下年轻六叔公，双魂重锣惊醒木门后五岁幼女；陈阿灶泪别死前循环，托你回今宵走完西巷。",
  },
  8: {
    verse: "西巷红灯次第亮，水汽重回签筒间",
    headline: "西巷复籍迎破晓 · 潮湿竹签闭环已圆",
    subline: "白发莲婶在巷口笑着点亮第一盏红灯笼，每一户被抹去的名字终于重归溪尾村香火。",
  },
};

export const CH8_FORK_EPIGRAPHS: Record<"orthodox" | "dispel", ChapterEpigraph> = {
  orthodox: {
    verse: "陈公余火稳生香，十六晨光兄犹在",
    headline: "正史结局 · 破晓苏醒",
    subline: "陈阿灶看清白发女儿安稳一生，以最后余烬稳住续命香送你回魂——正月十六清晨，人们拜的从来是黑暗里互相托底的凡人。",
  },
  dispel: {
    verse: "孤魂未闻应答声，清烟长护溪尾晨",
    headline: "驱散结局 · 化烟告别",
    subline: "西巷虽已复籍，陈阿灶却带着无人听懂的落寞消散，无力稳住续命香；你轻拍阿弟肩头，化作清烟守望溪尾。",
  },
};

// ================= Clean v3 Storage Reset (User-Confirmed Fresh Re-Sequenced Schema) =================
export const CLEAN_V3_KEY = "yexun_clean_v3";
export const CODEX_STORAGE_KEY = "yexun_codex_v3";

/**
 * Runs once on startup to purge obsolete v1/v2 save & codex keys from before the Ch5-7 re-sequencing
 * while preserving user audio/accessibility preferences (`yexun_ch1_settings_v1`).
 */
export function migrateLegacy6To8Storage(_keys?: {
  k5: string;
  k6: string;
  k7: string;
  k8: string;
  clearKey: string;
}): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    if (localStorage.getItem(CLEAN_V3_KEY) === "1") return;

    const preserveKey = "yexun_ch1_settings_v1";
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k === preserveKey || k === CLEAN_V3_KEY) continue;
      if (k.startsWith("yexun_") && !k.endsWith("_v3")) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
    }
    localStorage.setItem(CLEAN_V3_KEY, "1");
  } catch {
    // ignore storage errors
  }
}
