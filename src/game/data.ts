import { CharArtSpec, NodeDef, ObjArtSpec, Vec2, v2 } from "./types";
import { OBJ_ART_DUAL6, OBJ_ART_FB7 } from "./expandedStory";

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SAVE_KEY = "yexun_ch1_save_v3";
export const SAVE_KEY2 = "yexun_ch2_save_v3";
export const SAVE_KEY3 = "yexun_ch3_save_v3";
export const SAVE_KEY4 = "yexun_ch4_save_v3";
export const SAVE_KEY5 = "yexun_ch5_save_v3";
export const SAVE_KEY6 = "yexun_ch6_save_v3";
export const SAVE_KEY7 = "yexun_ch7_save_v3";
export const SAVE_KEY8 = "yexun_ch8_save_v3";
export const SETTINGS_KEY = "yexun_ch1_settings_v1";
export const BEHAVIOR_KEY = "yexun_behavior_v3";
export const CLEAR_KEY = "yexun_cleared_v3";

export const WALK_SPEED = 150.0;
export const FX_DB = -3.0;
export const AMBIENT_DB = -25.0;

export const CARD_TEXTS = [
  "正月十五，溪尾村营老爷",
  "阿澄爬上竹棚挂灯——绳子，是新的",
  "你醒来时，香刚点燃。弟弟还在灯架底下",
];

export const DRAW_OFF: Record<string, Vec2> = {};

// ================= Chapter 1 =================
export const CH1_NODES: Record<string, NodeDef> = {
  incense: { name: "大香炉", action: "试探香火", pos: v2(138, 514), groundOffset: 7 },
  sticks: { name: "签筒", action: "摇落灵签", pos: v2(207, 389) },
  candle: { name: "供桌烛台", action: "斜焰燎金纸", pos: v2(149, 363) },
  drum: { name: "潮鼓", action: "轻敲潮鼓", pos: v2(398, 486), groundOffset: 8 },
  palanquin: { name: "神轿（大老爷）", action: "轻晃响轿铃", pos: v2(688, 472), groundOffset: 6 },
  flag: { name: "标旗", action: "抖旗压锣声", pos: v2(526, 398), groundOffset: -22 },
  lantern: { name: "花灯", action: "亮灯旋影", pos: v2(1004, 357) },
  beam: { name: "灯架横木", action: "晃松横木", pos: v2(1004, 268) },
  crackers: { name: "鞭炮串", action: "引燃鞭炮", pos: v2(874, 356) },
  loudspeaker: { name: "大声公", action: "播收埕录音", pos: v2(948, 532), groundOffset: 22 },
  horse: { name: "纸扎马", action: "拨转马头", pos: v2(488, 514), groundOffset: 24 },
  umbrella: { name: "油纸伞", action: "撑伞遮夜雨", pos: v2(618, 526), groundOffset: 22 },
};

export const CH1_GRAPH: Record<string, string[]> = {
  incense: ["sticks"],
  sticks: ["incense", "candle"],
  candle: ["sticks", "drum", "horse"],
  drum: ["candle", "palanquin", "horse"],
  palanquin: ["drum", "flag", "beam"],
  flag: ["horse", "palanquin", "umbrella"],
  beam: ["palanquin", "lantern"],
  lantern: ["beam", "crackers"],
  crackers: ["lantern"],
  horse: ["candle", "drum", "flag"],
  umbrella: ["flag", "loudspeaker"],
  loudspeaker: ["umbrella"],
};

export const OBJ_ART1: Record<string, ObjArtSpec> = {
  incense: ["obj_incense.png", 114.0, 0.952, 0.69, 0.0],
  sticks: ["obj_sign.png", 62.0, 0.985, 0.493, 0.0],
  candle: ["obj_candle.png", 94.0, 0.847, 0.414, 0.0],
  drum: ["obj_drum.png", 126.0, 0.877, 0.442, 0.0],
  palanquin: ["obj_sedan.png", 162.0, 0.968, 0.483, 0.0],
  flag: ["obj_flag.png", 236.0, 0.943, 0.472, 0.0],
  lantern: ["obj_lantern.png", 92.0, 0.996, 0.496, 0.0],
  beam: ["obj_beam.png", 176.5, 0.968, 0.765, 1.5],
  crackers: ["obj_firecracker.png", 152.0, 0.968, 0.484, 0.0],
  loudspeaker: ["obj_megaphone.png", 50.0, 0.789, 0.394, 0.0],
  horse: ["obj_horse.png", 122.0, 0.979, 0.485, 0.0],
  umbrella: ["obj_umbrella.png", 104.0, 0.972, 0.486, 0.0],
};
export const OBJ_ART = OBJ_ART1;

export const CHAR_ART1: Record<string, CharArtSpec> = {
  acheng: ["char_acheng.png", 184.0, 0.901, 0.38],
  adi: ["char_adi.png", 157.0, 0.916, 0.333],
  xiaoying: ["char_xiaoying.png", 182.0, 0.919, 0.436],
  miaozhu: ["char_miaozhu.png", 172.0, 0.908, 0.326],
  ayong: ["char_ayong.png", 180.0, 0.986, 0.38],
};

// ================= Chapter 2 =================
export const CH2_NODES: Record<string, NodeDef> = {
  censer: { name: "土地公小香炉", action: "催旺香火", pos: v2(218, 478) },
  lampstand: { name: "花灯担", action: "高举照绳", pos: v2(452, 337) },
  vat: { name: "大水缸", action: "震落缸盖", pos: v2(610, 464), groundOffset: 10 },
  teasign: { name: "顺兴招牌", action: "垂幌稳檐", pos: v2(890, 232) },
  umbrella: { name: "油纸伞", action: "撑伞挡风", pos: v2(805, 502), groundOffset: 10 },
  paperfig: { name: "纸扎人", action: "转首窥影", pos: v2(1030, 422), groundOffset: 4 },
  crackers: { name: "鞭炮串", action: "引燃醒魂", pos: v2(1146, 338) },
  minisedan: { name: "小轿", action: "掀帘验轿", pos: v2(1445, 456), groundOffset: 0 },
  palanquin: { name: "神轿（大老爷）", action: "轻晃响铃", pos: v2(1740, 434), groundOffset: 6 },
  flag: { name: "标旗", action: "抖旗惊风", pos: v2(1935, 396), groundOffset: -4 },
  drum: { name: "潮鼓", action: "擂响潮鼓", pos: v2(2075, 452), groundOffset: 8 },
  gong: { name: "开道锣", action: "敲响开道锣", pos: v2(2255, 418), groundOffset: 4 },
};

export const CH2_GRAPH: Record<string, string[]> = {
  censer: ["lampstand", "vat", "palanquin"],
  lampstand: ["censer", "vat", "teasign", "palanquin"],
  vat: ["censer", "lampstand", "teasign", "umbrella", "paperfig"],
  teasign: ["lampstand", "vat", "umbrella", "paperfig"],
  umbrella: ["vat", "teasign", "paperfig"],
  paperfig: ["vat", "teasign", "umbrella", "crackers", "minisedan"],
  crackers: ["paperfig", "minisedan", "palanquin"],
  minisedan: ["paperfig", "crackers", "palanquin", "flag"],
  palanquin: ["censer", "lampstand", "crackers", "minisedan", "flag", "drum"],
  flag: ["palanquin", "drum", "gong", "minisedan"],
  drum: ["palanquin", "flag", "gong"],
  gong: ["flag", "drum"],
};

export const OBJ_ART2: Record<string, ObjArtSpec> = {
  censer: ["obj_smallcenser.png", 96.0, 0.925, 0.443, 0.0],
  lampstand: ["obj_lantern.png", 92.0, 0.996, 0.496, 0.0],
  vat: ["obj_vat.png", 98.0, 0.754, 0.501, 0.0],
  teasign: ["obj_teasign.png", 94.0, 0.961, 0.486, 0.0],
  umbrella: ["obj_umbrella.png", 112.0, 0.972, 0.486, 0.0],
  paperfig: ["obj_paperfig.png", 190.0, 0.986, 0.494, 0.0],
  crackers: ["obj_firecracker.png", 164.0, 0.968, 0.484, 0.0],
  minisedan: ["obj_minisedan.png", 120.0, 0.98, 0.49, 0.0],
  palanquin: ["obj_sedan.png", 162.0, 0.968, 0.483, 0.0],
  flag: ["obj_flag.png", 230.0, 0.943, 0.472, 0.0],
  drum: ["obj_drum.png", 128.0, 0.877, 0.442, 0.0],
  gong: ["obj_gong.png", 140.0, 0.908, 0.462, 0.0],
};

export const CHAR_ART2: Record<string, CharArtSpec> = {
  ayong: ["char_ayong.png", 180.0, 0.986, 0.38],
  lianshen: ["char_lianshen.png", 168.0, 0.991, 0.38],
  xishu: ["char_xishu.png", 172.0, 0.999, 0.377],
  backview: ["char_backview.png", 178.0, 0.987, 0.373],
};

// ================= Chapter 3 =================
export const CH3_NODES: Record<string, NodeDef> = {
  hallcenser: { name: "祠堂香案", action: "催旺香火", pos: v2(274, 496), groundOffset: 12 },
  roster: { name: "巡境名册", action: "翻查名册", pos: v2(468, 504), groundOffset: 6 },
  bell: { name: "祠堂铜钟", action: "撞响铜钟", pos: v2(1034, 482), groundOffset: -26 },
  teatable: { name: "工夫茶桌", action: "轻叩茶盖", pos: v2(746, 514), groundOffset: 14 },
  flag: { name: "标旗", action: "抖响标旗", pos: v2(1202, 434), groundOffset: -14 },
  drum: { name: "潮鼓", action: "擂响潮鼓", pos: v2(1144, 508), groundOffset: 6 },
  oldcenser: { name: "后殿旧香炉", action: "拨亮余烬", pos: v2(2043, 346) },
  chest: { name: "旧木箱", action: "掀开木箱", pos: v2(1802, 500), groundOffset: -2 },
  sedanrem: { name: "纸轿残件", action: "掀布验残", pos: v2(2045, 492), groundOffset: 10 },
  bamboo: { name: "旧竹器", action: "轻晃竹器", pos: v2(2328, 476), groundOffset: -2 },
  crackers: { name: "鞭炮串", action: "引燃鞭炮", pos: v2(1503, 345) },
  horse: { name: "纸扎马", action: "拨转马首", pos: v2(1620, 498), groundOffset: 8 },
};

export const CH3_GRAPH: Record<string, string[]> = {
  hallcenser: ["roster", "bell", "teatable", "oldcenser"],
  roster: ["hallcenser", "bell", "teatable"],
  bell: ["hallcenser", "roster", "teatable", "drum"],
  teatable: ["hallcenser", "roster", "bell", "flag"],
  flag: ["teatable", "drum", "horse"],
  drum: ["bell", "flag", "horse"],
  sedanrem: ["bamboo", "chest", "horse"],
  bamboo: ["sedanrem", "chest", "crackers"],
  chest: ["sedanrem", "bamboo", "oldcenser"],
  oldcenser: ["chest", "crackers", "hallcenser"],
  crackers: ["bamboo", "oldcenser", "horse"],
  horse: ["sedanrem", "crackers", "flag", "drum"],
};

export const OBJ_ART3: Record<string, ObjArtSpec> = {
  hallcenser: ["obj3_hallcenser.png", 134.0, 0.972, 0.481, 0.0],
  roster: ["obj3_roster.png", 112.0, 0.996, 0.493, 0.0],
  bell: ["obj3_bell.png", 98.0, 0.983, 0.492, 0.0],
  teatable: ["obj3_teatable.png", 102.0, 0.86, 0.438, 0.0],
  flag: ["obj_flag.png", 196.0, 0.943, 0.472, 0.0],
  drum: ["obj_drum.png", 104.0, 0.877, 0.442, 0.0],
  oldcenser: ["obj3_oldcenser.png", 66.0, 0.995, 0.465, 0.0],
  chest: ["obj3_chest.png", 110.0, 0.927, 0.469, 0.0],
  sedanrem: ["obj3_sedanrem.png", 126.0, 0.937, 0.462, 0.0],
  bamboo: ["obj3_bamboo.png", 148.0, 0.971, 0.479, 0.0],
  crackers: ["obj_firecracker.png", 124.0, 0.968, 0.484, 0.0],
  horse: ["obj_horse.png", 130.0, 0.979, 0.485, 0.0],
};

export const CHAR_ART3: Record<string, CharArtSpec> = {
  liushu: ["char3_liushu.png", 178.0, 0.947, 0.455],
  shuisheng: ["char3_shuisheng.png", 172.0, 0.97, 0.457],
  keeper: ["char3_keeper.png", 168.0, 0.994, 0.454],
  member_a: ["char3_member_a.png", 172.0, 0.947, 0.458],
  member_b: ["char3_member_b.png", 170.0, 0.974, 0.45],
};

// ================= Chapter 4 =================
export const BM_FRAGS = [
  "把我的路……",
  "宫门……土地庙……溪尾街……桥头……",
  "那年……",
];

export const CH4_NODES: Record<string, NodeDef> = {
  shrine: { name: "桥头土地龛", action: "催旺香火", pos: v2(210, 310) },
  bridgebell: { name: "系桥铜铃", action: "摇响铜铃", pos: v2(1060, 360) },
  bridgerope: { name: "桥栏绳", action: "试探栏绳", pos: v2(953, 363) },
  lampstand: { name: "花灯担", action: "高举花灯", pos: v2(415, 304) },
  drum: { name: "潮鼓", action: "擂响潮鼓", pos: v2(648, 386), groundOffset: 2 },
  sedanrope: { name: "轿绳担", action: "抖响轿绳", pos: v2(468, 418), groundOffset: 4 },
  palanquin: { name: "神轿（大老爷）", action: "轻晃响铃", pos: v2(1525, 330), groundOffset: 2 },
  gong: { name: "开道锣", action: "敲响开道锣", pos: v2(1755, 342), groundOffset: 2 },
  paperfig: { name: "纸扎人", action: "转首窥影", pos: v2(2042, 320), groundOffset: -8 },
  papercargo: { name: "纸料担", action: "翻动纸料", pos: v2(2238, 382), groundOffset: -8 },
  riverlamp: { name: "河埠马灯", action: "高举马灯", pos: v2(1922, 285) },
  boat: { name: "渡船", action: "轻晃渡船", pos: v2(2248, 536) },
};

export const CH4_GRAPH: Record<string, string[]> = {
  shrine: ["bridgebell", "lampstand", "sedanrope"],
  bridgebell: ["shrine", "bridgerope", "drum"],
  bridgerope: ["bridgebell", "drum", "palanquin", "riverlamp"],
  lampstand: ["shrine", "drum", "sedanrope"],
  drum: ["bridgebell", "lampstand", "bridgerope"],
  sedanrope: ["shrine", "lampstand", "boat"],
  palanquin: ["bridgerope", "gong", "paperfig", "riverlamp", "papercargo"],
  gong: ["palanquin", "paperfig", "riverlamp"],
  paperfig: ["palanquin", "gong", "papercargo"],
  papercargo: ["paperfig", "riverlamp", "boat", "palanquin"],
  riverlamp: ["bridgerope", "palanquin", "gong", "papercargo", "boat"],
  boat: ["papercargo", "riverlamp", "sedanrope"],
};

export const OBJ_ART4: Record<string, ObjArtSpec> = {
  shrine: ["obj4_shrine.png", 148.0, 0.909, 0.454, 0.0],
  bridgebell: ["obj4_bridgebell.png", 82.0, 0.945, 0.472, 0.0],
  bridgerope: ["obj4_rope.png", 78.0, 0.958, 0.48, 0.0],
  lampstand: ["obj_lantern.png", 88.0, 0.996, 0.496, 0.0],
  drum: ["obj_drum.png", 114.0, 0.877, 0.442, 0.0],
  sedanrope: ["obj4_sedanrope.png", 56.0, 0.864, 0.445, 0.0],
  palanquin: ["obj_sedan.png", 148.0, 0.968, 0.483, 0.0],
  gong: ["obj_gong.png", 128.0, 0.908, 0.462, 0.0],
  paperfig: ["obj_paperfig.png", 182.0, 0.986, 0.494, 0.0],
  papercargo: ["obj4_papercargo.png", 70.0, 0.989, 0.494, 0.0],
  riverlamp: ["obj4_riverlamp.png", 84.0, 0.988, 0.494, 0.0],
  boat: ["obj4_boat.png", 84.0, 0.812, 0.45, 0.0],
};

export const CHAR_ART4: Record<string, CharArtSpec> = {
  dengjiang: ["char4_dengjiang.png", 172.0, 0.967, 0.51],
  ferryman: ["char4_ferryman.png", 170.0, 0.95, 0.45],
};

export const SEDAN_NEW_POS = v2(2435, 376);
export const SEDAN_NEW_SPEC: readonly [number, number, number, number] = [
  74.0, 0.934, 0.467, 0.0,
];

// ================= Chapter 5 =================
export const CH5_SEG_DUR = [180.0, 150.0, 210.0];
export const CH5_SEG_OPEN = ["candle", "paperfig", "gong"];
export const CH5_YIELD_POS = v2(2110, 470);

export const CH5_NODES: Record<string, NodeDef> = {
  everlamp: { name: "长明灯", action: "拨亮灯芯", pos: v2(528, 399) },
  candle: { name: "供桌烛台", action: "轻燎烛焰", pos: v2(648, 423) },
  oilpot: { name: "添油壶", action: "轻叩壶盖", pos: v2(408, 444) },
  palanquin: { name: "神轿（大老爷）", action: "轻晃响铃", pos: v2(1405, 492), groundOffset: 2 },
  drum: { name: "潮鼓", action: "擂响潮鼓", pos: v2(1215, 504), groundOffset: 2 },
  gong: { name: "开道锣", action: "敲响开道锣", pos: v2(1825, 494), groundOffset: -4 },
  paperfig: { name: "纸扎人", action: "转首窥影", pos: v2(1975, 470), groundOffset: -4 },
  porridge: { name: "夜粥摊", action: "揭盖散香", pos: v2(2255, 488), groundOffset: 6 },
  cake: { name: "红桃粿盘", action: "分盛红粿", pos: v2(1625, 491) },
  gengbang: { name: "更梆", action: "敲响更梆", pos: v2(2635, 492), groundOffset: 2 },
  horse: { name: "纸扎马", action: "拨转马首", pos: v2(2768, 502), groundOffset: 2 },
  sedanrem: { name: "纸轿残件", action: "掀布探迹", pos: v2(3015, 504), groundOffset: 2 },
};

export const CH5_GRAPH: Record<string, string[]> = {
  everlamp: ["candle", "oilpot", "palanquin"],
  candle: ["everlamp", "oilpot", "palanquin", "drum"],
  oilpot: ["everlamp", "candle", "gengbang"],
  palanquin: ["everlamp", "candle", "drum", "paperfig", "cake"],
  drum: ["candle", "palanquin", "gong"],
  gong: ["drum", "paperfig", "gengbang"],
  paperfig: ["palanquin", "gong", "porridge", "horse"],
  porridge: ["paperfig", "cake", "gengbang"],
  cake: ["palanquin", "porridge"],
  gengbang: ["oilpot", "gong", "porridge", "horse", "sedanrem"],
  horse: ["paperfig", "gengbang", "sedanrem"],
  sedanrem: ["gengbang", "horse"],
};

export const OBJ_ART5: Record<string, ObjArtSpec> = {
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

export const CHAR_ART5: Record<string, CharArtSpec> = {
  laobo: ["char5_laobo.png", 170.0, 0.925, 0.515],
};

// ================= Chapter 6 =================
export const CH6_STATIONS = [
  "宫门",
  "土地庙",
  "溪尾街",
  "桥头",
  "西巷",
  "祠堂前",
];
export const CH6_SEG_ANCHOR = [515.0, 1245.0, 1565.0, 2070.0, 2675.0, 515.0];
export const CH6_TEAM_OFF: Record<string, Vec2> = {
  palanquin: v2(0, 434),
  lampstand: v2(-155, 355),
  drum: v2(142, 456),
  gong: v2(236, 446),
  paperfig: v2(310, 430),
};

export const CH6_NODES: Record<string, NodeDef> = {
  everlamp: { name: "长明灯", action: "拨亮灯芯", pos: v2(255, 440), groundOffset: 0 },
  palanquin: { name: "神轿（大老爷）", action: "轻晃响铃", pos: v2(515, 434), groundOffset: 2 },
  lampstand: { name: "花灯担", action: "高举花灯", pos: v2(360, 355) },
  drum: { name: "潮鼓", action: "擂响潮鼓", pos: v2(657, 456), groundOffset: 4 },
  gong: { name: "开道锣", action: "敲响开道锣", pos: v2(751, 446), groundOffset: 0 },
  paperfig: { name: "纸扎人", action: "转首望队", pos: v2(825, 430), groundOffset: 2 },
  censer: { name: "土地公小香炉", action: "催旺香火", pos: v2(1112, 456) },
  templebell: { name: "土地庙铜铃", action: "摇响铜铃", pos: v2(1248, 308) },
  flag: { name: "标旗", action: "展旗引路", pos: v2(2445, 408), groundOffset: 4 },
  deepgong: { name: "深波锣", action: "敲响深波锣", pos: v2(2868, 458), groundOffset: 6 },
  doorring: { name: "西巷门环", action: "轻叩门环", pos: v2(2958, 438) },
  sign: { name: "「逢冲则避」签", action: "凝露显字", pos: v2(587, 502), groundOffset: 6 },
};

export const OBJ_ART6: Record<string, ObjArtSpec> = {
  everlamp: ["obj5_everlamp.png", 128.0, 0.665, 0.293, 0.0],
  palanquin: ["obj_sedan.png", 158.0, 0.968, 0.483, 0.0],
  lampstand: ["obj_lantern.png", 90.0, 0.996, 0.496, 0.0],
  drum: ["obj_drum.png", 126.0, 0.877, 0.442, 0.0],
  gong: ["obj_gong.png", 140.0, 0.908, 0.462, 0.0],
  paperfig: ["obj_paperfig.png", 186.0, 0.986, 0.494, 0.0],
  censer: ["obj_smallcenser.png", 88.0, 0.925, 0.443, 0.0],
  templebell: ["obj6_bell.png", 108.0, 0.918, 0.453, 0.0],
  flag: ["obj_flag.png", 216.0, 0.943, 0.472, 0.0],
  deepgong: ["obj6_deepgong.png", 142.0, 0.976, 0.485, 0.0],
  doorring: ["obj6_ring.png", 74.0, 0.973, 0.486, 0.0],
  sign: ["obj6_sign.png", 86.0, 0.959, 0.491, 0.0],
};

export const ALL_CHAR_ART: Record<string, CharArtSpec> = {
  ...CHAR_ART1,
  ...CHAR_ART2,
  ...CHAR_ART3,
  ...CHAR_ART4,
  ...CHAR_ART5,
};

export function getObjArtForChapter(ch: number): Record<string, ObjArtSpec> {
  if (ch === 1) return OBJ_ART1;
  if (ch === 2) return OBJ_ART2;
  if (ch === 3) return OBJ_ART3;
  if (ch === 4) return OBJ_ART4;
  if (ch === 5) return OBJ_ART5;
  if (ch === 6) return OBJ_ART_DUAL6;
  if (ch === 7) return OBJ_ART_FB7;
  return OBJ_ART6;
}

/** Precomputed non-transparent bounding box of public/art/obj_horse.webp (640x427) */
export const HORSE_EPI_RECT = { x: 89, y: 3, w: 481, h: 418 };

export const CHAPTER_TITLES = [
  "第一章 · 一炷香前",
  "第二章 · 多出的那顶轿",
  "第三章 · 名册上少了一个",
  "第四章 · 轿里人借嘴说话",
  "第五章 · 老爷宫守夜",
  "第六章 · 双魂守灯",
  "第七章 · 六十三年前",
  "第八章 · 把路走完",
];

export const CHAPTER_CONT_LABELS = [
  "第一章·续上一炷香（C）",
  "第二章·续第二炷香（2）",
  "第三章·续第三炷香（3）",
  "第四章·续第四炷香（4）",
  "第五章·续老爷宫守夜（5）",
  "第六章·续双魂守灯（6）",
  "第七章·续六十三年前（7）",
  "第八章·续把路走完（8）",
];

