import {
  BEHAVIOR_KEY,
  CLEAR_KEY,
  SAVE_KEY,
  SAVE_KEY2,
  SAVE_KEY3,
  SAVE_KEY4,
  SAVE_KEY5,
  SAVE_KEY6,
  SAVE_KEY7,
  SAVE_KEY8,
  SETTINGS_KEY,
} from './data';
import type { YexunEngine } from './engine';

export type EndingBranch = 'orthodox' | 'dispel';

export interface ClueDef {
  id: string;
  chapter: number;
  title: string;
  art: string;
  summary: string;
  note: string;
}

export interface LoreDef {
  id: string;
  title: string;
  art: string;
  nodeIds: string[];
  origin: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  chapter?: number;
}

export interface ToastNotice {
  id: string;
  kind: 'clue' | 'lore' | 'achievement';
  title: string;
  subtitle: string;
}

export interface ChapterMastery {
  oneIncense?: boolean;
  noHint?: boolean;
}

export interface CaseWebNode {
  id: string;
  title: string;
  subtitle: string;
  chapter: number;
  kind: 'person' | 'evidence' | 'mystery';
  x: number; // percentage 0..100 in 16:9 board
  y: number; // percentage 0..100
  clueIds: string[];
  summary: string;
}

export interface CaseWebEdge {
  from: string;
  to: string;
  label: string;
  vermilion?: boolean;
  /** Hidden detective insight unlocked when the player links this red thread */
  deduction?: string;
}

export function caseEdgeKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export interface CodexState {
  clues: string[];
  lore: string[];
  achievements: Record<string, number>;
  clearedChapters: number[];
  unlockedEndings: EndingBranch[];
  chapterPlayTimeSec: Record<number, number>;
  hintsUsedByChapter: Record<number, number>;
  retriesByChapter: Record<number, number>;
  bestRemainingByChapter: Record<number, number>;
  chapterMastery: Record<number, ChapterMastery>;
  deducedEdges?: string[];
}

export interface OpeningPanel {
  text: string;
  subtext: string;
  image: string;
  /** Optional high-craft illustrated storyboard art URL */
  storyboardImage?: string;
  /** Concise 4-char storyboard shot label for inscription */
  shotTitle?: string;
  /** Concise 2-char vermilion stamp */
  stamp?: string;
  /** Beat 1 close-up cut-in object-position (CSS percentage) */
  cutinCrop?: string;
  /** Beat 1 vertical 4-char cut-in margin note */
  cutinLabel?: string;
  /** Optional diegetic Beat 0 micro-interaction whisper prompt */
  interactPrompt?: string;
  /** Normalized [x%, y%] position for the diegetic touch ring */
  interactPos?: [number, number];
  /** Dramatic phrase inside subtext highlighted with wider breathing typography */
  emphasisPhrase?: string;
  /** Brief micro-jolt on Beat 1 trigger (e.g. rope snap) */
  joltOnBeat?: boolean;
  /** Concentric sound-wave ripple on Beat 1 trigger (e.g. distant bell) */
  rippleOnBeat?: boolean;
  /** Normalized [x%, y%] origin of the sound-wave ripple */
  ripplePos?: [number, number];
  /** Warm ember bloom radiating from interactPos on Beat 1 (e.g. lighting incense) */
  emberBloomOnBeat?: boolean;
  crop?: [number, number, number, number]; // normalized [sx, sy, sw, sh] in 1600x900 space
  tint?: [number, number, number];
}

export interface SoundscapeSample {
  label: string;
  fxKind: string;
}

export interface SoundscapeEntry {
  chapter: number;
  title: string;
  scene: string;
  bgmLabel: string;
  bgmKind: string;
  altBgmLabel?: string;
  altBgmKind?: string;
  realmLabel: string;
  realmKind: string;
  altLabel: string;
  altKind: string;
  note: string;
  samples: SoundscapeSample[];
}

export const SOUNDSCAPE_CATALOG: SoundscapeEntry[] = [
  {
    chapter: 1,
    title: '一炷香前 · 宫埕夜雨',
    scene: '老爷宫埕 · 营老爷启行前',
    bgmLabel: '潮乐 · 一炷香前（重三六）',
    bgmKind: 'bgm_ch1_temple',
    altBgmLabel: '潮乐 · 溪尾夜引（标题引子）',
    altBgmKind: 'bgm_00_title',
    realmLabel: '阳间夜雨',
    realmKind: 'amb_realm',
    altLabel: '灵域凝止',
    altKind: 'amb_spirit',
    note: '潮汕营老爷启轿前必先燃香鸣锣、放鞭炮开道。配乐以重三六调低沉椰胡与紧促古筝拨弦暗涌起引，衬出雨夜断绳危机与神轿铃铛的肃穆回响。',
    samples: [
      { label: '潮州大锣', fxKind: 'gong' },
      { label: '神轿启摇', fxKind: 'palanquin' },
      { label: '开道鞭炮', fxKind: 'crackers' },
    ],
  },
  {
    chapter: 2,
    title: '多出的那顶轿 · 旧街更鼓',
    scene: '溪尾旧街 · 茶铺与灯架沿线',
    bgmLabel: '潮乐 · 暗街旧影（重三六）',
    bgmKind: 'bgm_ch2_street',
    altBgmLabel: '潮乐 · 水墨暗涌（过场曲）',
    altBgmKind: 'bgm_00_interlude',
    realmLabel: '旧街喧夜',
    realmKind: 'amb2_realm',
    altLabel: '灵域街寂',
    altKind: 'amb2_spirit',
    note: '潮汕营老爷入街之夜，铺户门前皆备石榴花榕叶净水候驾。配乐转入重三六调，二弦与扬琴隔雾试探，映衬石板浅洼的无形草鞋冷响。',
    samples: [
      { label: '打更竹梆', fxKind: 'bang' },
      { label: '巡街唢呐', fxKind: 'suona' },
      { label: '花灯悬晃', fxKind: 'lantern' },
    ],
  },
  {
    chapter: 3,
    title: '名册上少了一个 · 祠堂与库房',
    scene: '祠堂正厅与后殿老库房',
    bgmLabel: '潮乐 · 樟箱除名（重三六）',
    bgmKind: 'bgm_ch3_clan',
    realmLabel: '后殿暗库',
    realmKind: 'amb3_store',
    altLabel: '祠堂灵界',
    altKind: 'amb3_spirit',
    note: '老库房内低音椰胡与极疏木鱼沉郁叩问，牵出六十三年前被整页撕去的西巷户籍与断路镇煞旧局。',
    samples: [
      { label: '纸扎马铃', fxKind: 'horse' },
      { label: '祠堂大鼓', fxKind: 'drum' },
      { label: '翻页旧册', fxKind: 'book_flip' },
    ],
  },
  {
    chapter: 4,
    title: '轿里人借嘴说话 · 青莲河夜',
    scene: '溪尾老石桥与青莲河埠头',
    bgmLabel: '潮乐 · 石桥借口（活五调）',
    bgmKind: 'bgm_ch4_bridge',
    realmLabel: '溪夜水声',
    realmKind: 'amb4_realm',
    altLabel: '灵域水静',
    altKind: 'amb4_spirit',
    note: '潮乐最具辨识度的「活五调」重按微升揉弦，如泣如诉道出陈阿灶困守雨夜六十三年的救人苦心。',
    samples: [
      { label: '摇橹船桨', fxKind: 'boat' },
      { label: '桥头铜铃', fxKind: 'bridgebell' },
      { label: '水灯入溪', fxKind: 'riverlamp' },
    ],
  },
  {
    chapter: 5,
    title: '老爷宫守夜 · 长明续命灯',
    scene: '老爷宫正殿与后厢廊下',
    bgmLabel: '潮乐 · 长明守更（慢三六）',
    bgmKind: 'bgm_ch5_vigil',
    realmLabel: '守宫夜风',
    realmKind: 'amb5_realm',
    altLabel: '灵域香烟',
    altKind: 'amb5_spirit',
    note: '三更守宫，温润慢板椰胡与古庙铜钟余韵交织——这盏灯与这炷香，吊着后厢里尚未断气的生魂，也映出父女隔世凝望。',
    samples: [
      { label: '长明油灯', fxKind: 'everlamp' },
      { label: '古庙铜钟', fxKind: 'templebell' },
      { label: '深沉大锣', fxKind: 'deepgong' },
    ],
  },
  {
    chapter: 6,
    title: '双魂守灯 · 青朱合鸣',
    scene: '王爷宫东西两廊 · 破局之夜',
    bgmLabel: '潮乐 · 青朱守灯（重三六合鸣）',
    bgmKind: 'bgm_ch6_dual',
    realmLabel: '大殿暗潮',
    realmKind: 'amb5_realm',
    altLabel: '双魂灵网',
    altKind: 'amb5_spirit',
    note: '青灵守东殿油灯，纸灵守西廊马轿。扬琴双音与二弦椰胡东西呼应，截住持剪潜入断魂灭煞的疯魔暗手。',
    samples: [
      { label: '更梆定场', fxKind: 'bang' },
      { label: '纸马嘶铃', fxKind: 'horse' },
      { label: '开道惊锣', fxKind: 'gong' },
    ],
  },
  {
    chapter: 7,
    title: '六十三年前 · 雨桥未响锣',
    scene: '旧年石桥 · 双魂跨溪合鸣',
    bgmLabel: '潮乐 · 甲子雨桥（活五悲调）',
    bgmKind: 'bgm_ch7_storm63',
    realmLabel: '旧年暴雨',
    realmKind: 'amb4_realm',
    altLabel: '死前循环',
    altKind: 'amb4_spirit',
    note: '长明灯油倾洒将尽，苍凉活五悲调伴双魂跨溪借重举灯摇铃、合击西巷重锣，敲响穿越甲子的救命铜音。',
    samples: [
      { label: '旧桥铜铃', fxKind: 'bridgebell' },
      { label: '西巷重锣', fxKind: 'deepgong' },
      { label: '水灯入溪', fxKind: 'riverlamp' },
    ],
  },
  {
    chapter: 8,
    title: '把路走完 · 西巷破晓',
    scene: '西巷残墙至天明回宫路',
    bgmLabel: '潮乐 · 西巷破晓（正史轻三六）',
    bgmKind: 'bgm_08_orthodox',
    altBgmLabel: '潮乐 · 化烟未归（驱散活五调）',
    altBgmKind: 'bgm_08_dispel',
    realmLabel: '西巷雾夜',
    realmKind: 'amb6_alley',
    altLabel: '破晓晨光',
    altKind: 'amb6_dawn',
    note: '正史收束归于温润轻三六调迎接正月十六天光；若走驱散支线，配乐则停在未完满解决的活五余音中化烟散尽。',
    samples: [
      { label: '清脆铜环', fxKind: 'doorring_clear' },
      { label: '三记报到', fxKind: 'report_full' },
      { label: '苏锣合鸣', fxKind: 'sugong' },
    ],
  },
];

export const OPENING_PANELS: OpeningPanel[] = [
  {
    text: '正月十五，溪尾村营老爷',
    subtext: '白日里六叔公连掷三个圣杯执意重走西巷；阿澄嗤笑「大老爷显灵」的老古话，傍晚仍爬上竹棚去挂最后一盏灯',
    image: 'opening_kv.webp',
    storyboardImage: '/art/opening_kv.webp',
    shotTitle: '营老爷夜',
    stamp: '夜巡',
    cutinCrop: '56% 46%',
    cutinLabel: '三掷圣杯',
    emphasisPhrase: '连掷三个圣杯',
    tint: [0.58, 0.62, 0.7],
  },
  {
    text: '傍晚的竹棚上，阿澄去挂最后一盏花灯',
    subtext: '他伸手拉了一把主绳——绳子，是新的，却在掌心一扯即断',
    image: 'bg_realm.webp',
    storyboardImage: '/src/assets/images/opening_sb_rope_1795674847420.jpg',
    shotTitle: '竹棚断绳',
    stamp: '断绳',
    cutinCrop: '46% 56%',
    cutinLabel: '新绳断茬',
    interactPrompt: '轻拉主绳',
    interactPos: [47, 55],
    emphasisPhrase: '一扯即断',
    joltOnBeat: true,
    crop: [90, 60, 1080, 608],
  },
  {
    text: '灯架斜落前的最后一瞬，有人听见远处轿铃急响',
    subtext: '那声音仿佛在喊停——可宫埕外明明只有一顶大老爷的神轿',
    image: 'bg_realm.webp',
    storyboardImage: '/src/assets/images/opening_sb_bell_1795674848464.jpg',
    shotTitle: '远处轿铃',
    stamp: '轿铃',
    cutinCrop: '66% 54%',
    cutinLabel: '第二声铃',
    emphasisPhrase: '只有一顶大老爷的神轿',
    rippleOnBeat: true,
    ripplePos: [66, 54],
    crop: [480, 150, 1040, 585],
  },
  {
    text: '再睁眼时，满埕皆是青灰色的寂静',
    subtext: '香炉里的火星静止在半空，签筒里一支签背竟已微微发潮',
    image: 'bg_spirit.webp',
    storyboardImage: '/src/assets/images/opening_sb_spirit_1795674851089.jpg',
    shotTitle: '青灰灵域',
    stamp: '灵域',
    cutinCrop: '68% 72%',
    cutinLabel: '签背发潮',
    emphasisPhrase: '微微发潮',
    crop: [0, 80, 1180, 664],
  },
  {
    text: '你醒来时，香刚点燃。弟弟还在灯架底下',
    subtext: '外头山洪冲断了出镇公路，庙祝公低声念着「这炷香得替阿澄续稳」——在它燃尽前，把该改的命改掉',
    image: 'bg_realm.webp',
    storyboardImage: '/src/assets/images/opening_sb_incense_1795674851497.jpg',
    shotTitle: '香刚点燃',
    stamp: '续香',
    cutinCrop: '22% 58%',
    cutinLabel: '续香未断',
    interactPrompt: '轻触续香',
    interactPos: [21, 59],
    emphasisPhrase: '把该改的命改掉',
    emberBloomOnBeat: true,
    crop: [520, 180, 1080, 608],
  },
];

export const CHAPTER_SUBTITLES: string[] = [
  '香火未尽，抢在出发锣第三响之前救下阿弟',
  '八人名册，街尾浅洼却映出第九双湿草鞋',
  '祠堂历年名册里，整页西巷户籍被人齐根撕去',
  '过桥香起，轿里人借嘴道破弃巷泄洪与三凶兆暗手（第一重反转）',
  '长明灯吊着后厢生息——原来阿弟扛轿是在替兄招魂（第二重反转）',
  '青灵守东、纸灵守西，双魂按 Q 切换联手截住剪灯疯魔之手',
  '坠入六十三年前暴雨循环，青朱双魂跨溪合击西巷重锣（第三重反转）',
  '六叔公亲扛前杠、西巷红灯次第亮起，竹签水汽闭合今宵首尾',
];

export const CLUES: ClueDef[] = [
  {
    id: 'ch1_rope_cut',
    chapter: 1,
    title: '整齐割痕的新绳',
    art: 'obj_lantern.webp',
    summary: '花灯残骸下露出的绑绳切口齐整，并非久用磨断。',
    note: '有人提前在主绳上动过手脚，企图借花灯塌落制造起轿前的头一道凶兆。',
  },
  {
    id: 'ch1_second_bell',
    chapter: 1,
    title: '第二声轿铃',
    art: 'obj_sedan.webp',
    summary: '大老爷神轿晃动之后，街尾暗处传来一声延迟的回响轿铃。',
    note: '宫埕里只有一顶神轿——多出来的那声铃，来自别处。',
  },
  {
    id: 'ch1_adi_saved',
    chapter: 1,
    title: '签筒与顶杠改命',
    art: 'obj_sign.webp',
    summary: '签落引阿弟离架拾起「逢冲则避」湿签，轿铃唤阿勇叫他顶上哥哥阿澄的前杠位，避开灯架落点。',
    note: '山洪封死出镇公路，阿弟按潮汕「替身还愿」老例咬牙替兄顶杠走香火路；灵域停顿借物连锁，亦是阿澄护弟查凶的法门。',
  },
  {
    id: 'ch2_sign_rope',
    chapter: 2,
    title: '顺兴招牌主绳断口',
    art: 'obj_teasign.webp',
    summary: '放落顺兴茶幌挂稳铁钩卸力后，悬绳露出齐整如裁的新鲜刀口，小英见状急奔神轿报信。',
    note: '割绳手法与宫埕花灯架如出一辙；有人故意连造凶兆逼停巡境。',
  },
  {
    id: 'ch2_sedan_rope',
    chapter: 2,
    title: '归位小轿里的断绳与旧号布',
    art: 'obj_minisedan.webp',
    summary: '浅水洼无形步纹退归轿底，死封纸帘应声松开，素白纸人怀抱桥口刀裁断绳、腰系褪色旧轿班号布。',
    note: '缠住神轿响器的红影并非恶鬼作祟，而是六十多年前的老轿班残魂拾起桥口断绳，拼命拦轿护人。',
  },
  {
    id: 'ch2_vat_reflect',
    chapter: 2,
    title: '门前花水护净与浅洼步纹',
    art: 'obj_vat.webp',
    summary: '震落迎神石榴花净水缸木盖泼出浅洼，引莲婶离危檐拾盖护水；漫开的浅水洼掠过东去无形草鞋步纹，细叔亦察觉铺外积水洼上的引路纸小轿底篾不湿、死帘紧封。',
    note: '莲婶因护净水退离檐底死角而避过坠牌之祸；青石板浅水洼不留泥印的草鞋水纹，则道破老辈引路轿夫残魂已离轿奔赴街东拦队。',
  },
  {
    id: 'ch2_ninth_shadow',
    chapter: 2,
    title: '浅洼草鞋影，名册外九人',
    art: 'obj_minisedan.webp',
    summary: '小轿亮出断绳与旧号布，阿勇闻鼓停轿清点八名当值轿夫防内鬼，小轿脚下浅水洼竟映出旧草鞋与号衣下摆，抬头惊见第九个背影。',
    note: '排班与换绳皆经宗祠管事之手，队伍不敢贸然踏上石桥，当即退驻宗祠彻查历年名册。',
  },
  {
    id: 'ch3_roster_rope',
    chapter: 3,
    title: '今晚排班册的换绳栏',
    art: 'obj3_roster.webp',
    summary: '排班册记录了今晚换绳的批注，库房新绳经手脉络一清二楚。',
    note: '六叔公手握三圣杯执意过桥，明面拦不住他的人，便在库房新绳上暗做手脚。',
  },
  {
    id: 'ch3_missing_page',
    chapter: 3,
    title: '整页被撕的西巷户籍',
    art: 'obj3_roster.webp',
    summary: '历年旧档翻到六十三年前那一页时，装订线处竟被齐根撕去整页西巷十几户人家的户籍与香火名录。',
    note: '当年掌权长老借撕毁西巷户籍与石桥改道布下「断路镇煞局」，将对岸十几户人家彻底除名。',
  },
  {
    id: 'ch3_paper_sedan_rem',
    chapter: 3,
    title: '后殿纸轿残件与掘口泄洪旧记',
    art: 'obj3_sedanrem.webp',
    summary: '掀开灰布露出写有半截「灶」字与「西巷」水渍的引路纸轿残架，夹层旧纸记着六十三年前暴雨掘口泄洪与西巷引路轿班陈阿灶之名。',
    note: '六十三年前并非单纯天灾，而是长老掘口泄洪弃西巷保主村；引路匠人陈阿灶连同整条西巷一道被镇在对岸。',
  },
  {
    id: 'ch3_bamboo_mem',
    chapter: 3,
    title: '竹器里的傍晚记忆',
    art: 'obj3_bamboo.webp',
    summary: '阿澄撞散的记忆泛起微光，想起傍晚上竹棚之前，后殿库房的灯正亮着。',
    note: '他坠棚前撞见的库房人影，正与今夜三处割绳凶兆首尾相连。',
  },
  {
    id: 'ch4_bridge_cut',
    chapter: 4,
    title: '桥栏割口与三层缠绳',
    art: 'obj4_rope_fixed.webp',
    summary: '过桥前以铜铃、花灯担与潮鼓连环示警，阿勇取备用轿绳三层缠固断口。',
    note: '按潮汕老例，游神连出三桩凶兆便须停轿改道；缠牢桥绳，便破了暗手逼停神轿的第三道凶兆。',
  },
  {
    id: 'ch4_borrow_mouth',
    chapter: 4,
    title: '第一重反转 · 弃巷泄洪与守路魂',
    art: 'obj_paperfig.webp',
    summary: '陈阿灶借纸扎人之口吐真言：远铃与响鼓皆是他困在循环里拼命拦轿示警；六十三年前长老掘口泄洪弃了西巷，事后撕册改道布下「断路镇煞局」！',
    note: '被全村忌惮了六十三年的红纸残魂从未索命报仇——真正连割三绳制造凶兆的，是怕破局反噬的活人！',
  },
  {
    id: 'ch4_new_sedan',
    chapter: 4,
    title: '细叔当众扎成的新引路轿',
    art: 'obj4_sedannew.webp',
    summary: '河埠灯下，细叔取纸料扎成一顶崭新的引路轿，与旧残件共鸣安顿陈阿灶残魂，随队赶在三更前回王爷宫守夜。',
    note: '新引路纸轿随队迎回王爷宫供案，也为后半夜双魂共鸣埋下了伏线。',
  },
  {
    id: 'ch5_everlamp_guard',
    chapter: 5,
    title: '第二重反转 · 替身还愿与吊魂灯',
    art: 'obj5_everlamp.webp',
    summary: '长明灯复明之际真相揭晓：赤脚大夫验明阿澄无外伤、脉象稳，实为坠棚受惊「走魂」；因元宵山洪冲断出镇公路，暂安顿王爷宫后厢借长明灯吊魂！',
    note: '阿澄坠棚撞散记忆一直自认已死，至此方知阿弟一路抖着腿顶杠揣签，并非替亡兄尽孝，而是照老例替兄扛轿招魂！',
  },
  {
    id: 'ch5_adi_stay',
    chapter: 5,
    title: '第二炷香：纸扎人留住引魂弟',
    art: 'obj5_gengbang.webp',
    summary: '替陈阿灶报到退场时纸扎人转向宫门，阿弟停下脚步，明悟心口那支「逢冲则避」签并非招灾凶签，而是牵住哥哥魂魄的引魂信。',
    note: '兄弟隔界相守，只要阿弟不离宫门，替兄招魂的香火就不会断。',
  },
  {
    id: 'ch5_team_truth',
    chapter: 5,
    title: '第三炷香：夜粥红桃粿与三圣杯忏情',
    art: 'obj5_porridge.webp',
    summary: '莲婶分派红桃粿时，灵域里的陈阿灶怔怔凝望白发莲婶；六叔公跪在神案前坦白当年听懂西巷求救锣却怯懦沉默，今日连掷三圣杯只求临终替西巷复籍。',
    note: '全村最后一个活着的见证人吐露甲子愧疚之际，侧廊暗处已被恐惧逼疯的黑影正摸向长明灯。',
  },
  {
    id: 'ch6_dual_defense',
    chapter: 6,
    title: '青朱双魂 · 东殿西廊护神灯',
    art: 'obj5_oilpot.webp',
    summary: '阿澄生魂守东殿油壶与神轿，陈阿灶纸魂守西廊纸马与更梆，双魂按 Q 切换默契接力，半空截住铁剪护住灯芯。',
    note: '一青一朱两簇灵火并肩破局，在最后关头截下了剪向续命灯的利刃。',
  },
  {
    id: 'ch6_keeper_exposed',
    chapter: 6,
    title: '真凶落网 · 怕破局反噬的镇煞守门人',
    art: 'char3_keeper.webp',
    summary: '双魂合鸣惊动全队，阿勇、小英与六叔公当场擒住持剪的管事叔！作为当年布阵长老后人，他深信重开西巷会引灭村大煞反噬自家，故连造三凶兆并妄图剪灯断魂灭煞。',
    note: '管事叔虽落网，挣扎间却撞翻灯盏倾洒灯油——长明灯火濒熄的一瞬，将阿澄与陈阿灶双双拽入六十三年前的暴雨循环！',
  },
  {
    id: 'ch7_fb_bridge',
    chapter: 7,
    title: '六十三年前的「大老爷显灵」真身',
    art: 'obj4_bridgebell.webp',
    summary: '坠入六十三年前泄洪断桥现场，阿澄以生魂重量助陈阿灶举灯、猛拽系桥铜铃救回年轻六叔公——岸上村民哭拜高呼「大老爷显灵了」！',
    note: '开头最嗤笑显灵传说的阿澄震骇惊觉：全村拜了六十三年的「大老爷显灵」，竟是穿越回去的自己；而获救的六叔公守灯六十三年，反过来救了今夜的阿澄！',
  },
  {
    id: 'ch7_fb_gong',
    chapter: 7,
    title: '青朱跨溪共振 · 合击重锣救幼女',
    art: 'obj_gong.webp',
    summary: '双魂借飞火跨过暴涨溪洪，一青一朱同时发力合击雨水浸透的西巷重锣！震天铜音唤醒木门后攥着崭新红布小花簪的五岁幼女爬上高坡逃生，陈阿灶亦看见洪水中自己的遗体，顿悟早已身死。',
    note: '那记被主村曲解了六十三年的求救重锣，实实在在救下了陈阿灶五岁的幼女——今夜顺兴茶铺满头白发、髻边常年别着一枚褪色红布小花簪的莲婶！',
  },
  {
    id: 'ch8_west_alley',
    chapter: 8,
    title: '西巷叩门复籍与红灯次第亮起',
    art: 'obj6_ring_clear.webp',
    summary: '八旬六叔公脱去外褂亲扛前杠抬轿过桥，叩响西巷铜环并奏响三记复籍锣鼓；死寂六十三年暗巷里红灯一盏接一盏亮起，白发莲婶含笑在巷口挂起第一盏红灯。',
    note: '西巷正式复籍回归溪尾香火；陈阿灶隔着阴阳望见平安白头的女儿，终于走出困守六十三年的暴雨循环。',
  },
  {
    id: 'ch8_last_possession',
    chapter: 8,
    title: '破晓回宫 · 潮湿竹签的时空闭环',
    art: 'obj6_sign.webp',
    summary: '回宫仅剩一寸续命香，阿澄最后一附落在阿弟怀中「逢冲则避」竹签背面凝出水汽字影——原来第一章开场签筒里那道未干水痕，正是终章此刻的自己留下的！',
    note: '正史线陈阿灶以最后余烬稳住续命香，正月十六清晨阿澄苏醒；驱散线陈阿灶寂然消散，阿澄轻拍弟肩化烟护村。',
  },
];

export const CASE_WEB_NODES: CaseWebNode[] = [
  {
    id: 'node_achen_fall',
    title: '阿澄坠棚 · 走魂续命',
    subtitle: '第一 · 五卷 · 替身招魂反转',
    chapter: 1,
    kind: 'person',
    x: 11,
    y: 22,
    clueIds: ['ch1_adi_saved', 'ch1_rope_cut', 'ch5_everlamp_guard'],
    summary: '赤脚大夫验明无外伤实为冲撞走魂，因山洪封死出镇公路安顿王爷宫后厢借长明灯吊魂；阿澄撞散记忆自认身死，直至第五卷回宫方知阿弟顶杠揣签是在替兄扛轿招魂！',
  },
  {
    id: 'node_cut_ropes',
    title: '连造三凶兆的新割绳',
    subtitle: '第一 · 二 · 四卷 · 物证',
    chapter: 1,
    kind: 'evidence',
    x: 33,
    y: 14,
    clueIds: ['ch1_rope_cut', 'ch2_sign_rope', 'ch2_sedan_rope', 'ch4_bridge_cut'],
    summary: '竹棚花灯、顺兴茶幌与老石桥栏皆留齐整刀口——有人妄图按老例连造「三凶兆」，假借老爷不肯过桥逼停巡境。',
  },
  {
    id: 'node_ninth_shadow',
    title: '街尾第九影 · 误解的示警',
    subtitle: '第一 · 二 · 四卷 · 反转一',
    chapter: 2,
    kind: 'mystery',
    x: 14,
    y: 68,
    clueIds: ['ch1_second_bell', 'ch2_vat_reflect', 'ch2_ninth_shadow'],
    summary: '远处延迟轿铃与缠住响器的红影并非恶鬼索命，而是困在死前循环的引路轿夫察觉割绳险情、拼命拦轿护人！',
  },
  {
    id: 'node_torn_roster',
    title: '撕毁西巷籍 · 断路镇煞局',
    subtitle: '第三卷 · 宗祠旧档',
    chapter: 3,
    kind: 'evidence',
    x: 49,
    y: 20,
    clueIds: ['ch3_roster_rope', 'ch3_missing_page', 'ch3_bamboo_mem'],
    summary: '六十三年前长老掘口泄洪牺牲西巷十几户，事后撕毁整页西巷户籍、立下石桥掉头死规，借香火与溪水布下「断路镇煞局」。',
  },
  {
    id: 'node_chen_azao',
    title: '守路纸扎匠 · 陈阿灶',
    subtitle: '第三 · 四 · 五卷 · 循环守路人',
    chapter: 4,
    kind: 'person',
    x: 36,
    y: 74,
    clueIds: ['ch3_paper_sedan_rem', 'ch4_borrow_mouth', 'ch4_new_sedan'],
    summary: '困在六十三年前暴雨死前循环里的西巷纸扎匠。不报仇不索命，只执着救下西巷；守宫夜里更怔怔凝望已白头的女儿莲婶。',
  },
  {
    id: 'node_sixth_uncle',
    title: '三圣杯赎罪 · 六叔公与莲婶',
    subtitle: '第五卷 · 最后的见证人',
    chapter: 5,
    kind: 'person',
    x: 54,
    y: 56,
    clueIds: ['ch5_adi_stay', 'ch5_team_truth'],
    summary: '八旬六叔公是全村唯一听懂当年求救锣的知情人，守灯六十三年赎罪，白日连掷三圣杯执意在临终前替西巷复籍。',
  },
  {
    id: 'node_keeper_culprit',
    title: '镇煞守门人 · 管事叔',
    subtitle: '第六卷 · 双魂截剪',
    chapter: 6,
    kind: 'person',
    x: 71,
    y: 18,
    clueIds: ['ch6_dual_defense', 'ch6_keeper_exposed'],
    summary: '当年布阵长老后人，极端迷信重走西巷会破局反噬主村。三圣杯拦不住六叔公便暗割三绳，疯魔之下持剪欲灭长明灯断魂灭煞。',
  },
  {
    id: 'node_flashback_63',
    title: '六十三年前 · 显灵与重锣',
    subtitle: '第七卷 · 反转三甲子闭环',
    chapter: 7,
    kind: 'mystery',
    x: 74,
    y: 62,
    clueIds: ['ch7_fb_bridge', 'ch7_fb_gong'],
    summary: '灯油将尽拽双魂入旧年暴雨：阿澄生魂摇铃救下年轻六叔公，成为全村拜了六十三年的「大老爷显灵」；双魂跨溪合击重锣救下五岁幼女莲婶！',
  },
  {
    id: 'node_west_alley',
    title: '西巷红灯 · 潮签闭环',
    subtitle: '第八卷 · 复籍破晓与双结局',
    chapter: 8,
    kind: 'mystery',
    x: 91,
    y: 40,
    clueIds: ['ch8_west_alley', 'ch8_last_possession'],
    summary: '六叔公亲扛前杠过桥叩门，暗巷红灯次第亮起、白发莲婶含笑挂灯送别父亲；回宫竹签水汽闭合第一章湿签。',
  },
];

export const CASE_WEB_EDGES: CaseWebEdge[] = [
  {
    from: 'node_achen_fall',
    to: 'node_cut_ropes',
    label: '凶兆开端',
    vermilion: true,
    deduction: '阿澄傍晚坠棚并非失足——有人提前斜割竹棚新绳欲造头一道凶兆，阿澄坠棚走魂反令凶手更信西巷煞气已始克人。',
  },
  {
    from: 'node_achen_fall',
    to: 'node_ninth_shadow',
    label: '远铃护生',
    deduction: '宫埕里凭空多出的第二声轿铃，实则是困于循环的陈阿灶察觉灯架将倾、抢在绳断前发出示警。',
  },
  {
    from: 'node_cut_ropes',
    to: 'node_torn_roster',
    label: '借兆阻路',
    vermilion: true,
    deduction: '六叔公手握三圣杯明面无人能拦，经手库房新绳的内鬼便连割三绳凑齐「三凶兆」，企图逼神轿在石桥前再度掉头。',
  },
  {
    from: 'node_torn_roster',
    to: 'node_keeper_culprit',
    label: '镇煞祖训',
    vermilion: true,
    deduction: '六十三年前撕去整页西巷户籍布下「断路镇煞局」的正是管事叔祖辈；管事叔深陷迷信恐惧，坚信破局必遭灭村反噬。',
  },
  {
    from: 'node_ninth_shadow',
    to: 'node_chen_azao',
    label: '借嘴明志',
    vermilion: true,
    deduction: '街尾多出的第九道影子正是西巷纸扎匠陈阿灶——六十三年来他从未知晓自己已死，只是一遍遍拼命拦轿救人。',
  },
  {
    from: 'node_chen_azao',
    to: 'node_sixth_uncle',
    label: '隔界望女',
    deduction: '守宫夜莲婶分派红桃粿时，陈阿灶在灵域里静静凝望这位白发苍苍的茶铺老板娘；而六叔公跪陈当年未敢替西巷发声的死罪。',
  },
  {
    from: 'node_keeper_culprit',
    to: 'node_sixth_uncle',
    label: '双魂截剪',
    vermilion: true,
    deduction: '见三绳都拦不住六叔公且宫外冒出红纸小轿，管事叔认定后厢走魂的阿澄成了引煞媒介，持铁剪潜殿欲灭长明灯，被青朱双魂当场截获。',
  },
  {
    from: 'node_keeper_culprit',
    to: 'node_flashback_63',
    label: '油尽坠环',
    deduction: '管事叔落网挣扎间撞翻长明灯盏，灯油倾洒将灭的一瞬，六十三年不断的长明灯火将阿澄生魂卷入陈阿灶的暴雨死前循环。',
  },
  {
    from: 'node_flashback_63',
    to: 'node_sixth_uncle',
    label: '显灵真相',
    vermilion: true,
    deduction: '阿澄以生魂重量摇响旧桥铜铃救下年轻六叔公，被岸上村民误拜为「大老爷显灵」；六叔公守灯六十三年赎罪，恰好吊住了今夜阿澄的命！',
  },
  {
    from: 'node_flashback_63',
    to: 'node_west_alley',
    label: '重锣救女',
    vermilion: true,
    deduction: '青朱双魂跨溪合击西巷重锣唤醒五岁幼女莲婶逃生；今夜西巷叩门复籍，白发莲婶亲手点亮巷口第一盏红灯，送父亲安然走出循环。',
  },
  {
    from: 'node_west_alley',
    to: 'node_achen_fall',
    label: '潮签闭环',
    vermilion: true,
    deduction: '破晓回宫最后一寸香里，阿澄附在竹签背面凝出的水汽字影，正是第一章开场签筒里那支微潮灵签的来处——因果首尾终成闭环。',
  },
];

export const LORE_ITEMS: LoreDef[] = [
  {
    id: 'lore_palanquin',
    title: '大老爷神轿',
    art: 'obj_sedan.webp',
    nodeIds: ['palanquin'],
    origin: '潮汕「营老爷」巡境核心仪仗，正月十五迎神出宫绕境祈福，轿铃轻晃示意起轿与合步。',
  },
  {
    id: 'lore_incense',
    title: '大香炉与一炷香',
    art: 'obj_incense.webp',
    nodeIds: ['incense', 'censer', 'hallcenser', 'oldcenser', 'shrine'],
    origin: '香火既定时间尺度，也是灵域通途。民间以「一炷香」计时，香烟袅袅连接正殿与街巷。',
  },
  {
    id: 'lore_flag',
    title: '潮汕标旗',
    art: 'obj_flag.webp',
    nodeIds: ['flag'],
    origin: '绣满吉祥纹样的高挑彩旗，行于巡境队伍前列，旗面一抖便能收拢整条街的目光。',
  },
  {
    id: 'lore_drum_gong',
    title: '潮州大锣鼓（潮鼓·开道锣·深波锣）',
    art: 'obj_drum.webp',
    nodeIds: ['drum', 'gong', 'deepgong'],
    origin: '营老爷必配锣鼓开道，声势震街驱邪，亦是人神之间约定的报到信响。',
  },
  {
    id: 'lore_horse',
    title: '纸扎马',
    art: 'obj_horse.webp',
    nodeIds: ['horse'],
    origin: '传统潮汕竹篾糊纸工艺所制，常置于宫门或仪仗侧畔，本篇中亦是感应客灵方位的灵物。',
  },
  {
    id: 'lore_paperfig',
    title: '纸扎人',
    art: 'obj_paperfig.webp',
    nodeIds: ['paperfig'],
    origin: '民间纸扎艺品，面目素净而颈枢可转。在灵域里既能指向异客方位，亦可作借嘴陈情之器。',
  },
  {
    id: 'lore_minisedan',
    title: '引路纸轿',
    art: 'obj_minisedan.webp',
    nodeIds: ['minisedan', 'sedanrem'],
    origin: '旧时纸扎匠为巡境或祭仪所扎的小型纸轿，承载着陈阿灶六十三年前未竟的执念。',
  },
  {
    id: 'lore_umbrella',
    title: '潮汕油纸伞',
    art: 'obj_umbrella.webp',
    nodeIds: ['umbrella'],
    origin: '桐油竹骨制成，耐雨夜湿气。撑开之时可作灵域跃迁的借风踏脚处。',
  },
  {
    id: 'lore_lantern',
    title: '竹编花灯与灯担',
    art: 'obj_lantern.webp',
    nodeIds: ['lantern', 'lampstand', 'riverlamp'],
    origin: '元宵夜营老爷必举花灯照路，竹骨纸面透出暖黄火光，既照脚下石阶，也照清暗处隐情。',
  },
  {
    id: 'lore_teatable',
    title: '工夫茶桌',
    art: 'obj3_teatable.webp',
    nodeIds: ['teatable'],
    origin: '潮汕祠堂与茶铺不可或缺的日常器物，一壶工夫茶、一声瓷盖轻碰，便是一场叙旧的开端。',
  },
  {
    id: 'lore_everlamp',
    title: '宫中长明灯',
    art: 'obj5_everlamp.webp',
    nodeIds: ['everlamp', 'oilpot'],
    origin: '供于老爷宫神案前，象征全村香火不断。守夜添油护灯，是守宫人最重的分内之事。',
  },
  {
    id: 'lore_kueh_porridge',
    title: '夜粥与红桃粿',
    art: 'obj5_cake.webp',
    nodeIds: ['porridge', 'cake'],
    origin: '潮汕节庆与守夜最具人情味的吃食：一碗热白粥暖胃，一盘红桃粿祈福，吃罢便是一家人。',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_ch1', title: '香火未断', desc: '通关第一章《一炷香前》，赶在灯架倒下前救出阿弟。', chapter: 1 },
  { id: 'ach_ch2', title: '街尾九影', desc: '通关第二章《多出的那顶轿》，保住小英与莲婶并揭开第九影。', chapter: 2 },
  { id: 'ach_ch3', title: '除名旧籍', desc: '通关第三章《名册上少了一个》，查明被整页撕去的西巷户籍与纸轿残件。', chapter: 3 },
  { id: 'ach_ch4', title: '借嘴明冤', desc: '通关第四章《轿里人借嘴说话》，安全过桥并揭破第一重反转。', chapter: 4 },
  { id: 'ach_ch5', title: '守宫招魂', desc: '通关第五章《老爷宫守夜》，三段香护灯并揭破替兄招魂真相。', chapter: 5 },
  { id: 'ach_ch6', title: '青朱合鸣', desc: '通关第六章《双魂守灯》，操控双魂联手截住剪刀并擒获真凶。', chapter: 6 },
  { id: 'ach_ch7', title: '无名神明', desc: '通关第七章《六十三年前》，双魂跨溪合击西巷重锣救下五岁幼女。', chapter: 7 },
  { id: 'ach_ch8_orthodox', title: '破晓归魂', desc: '达成第八章正史结局（西巷红灯亮起、陈阿灶稳住续命香，正月十六清晨苏醒）。', chapter: 8 },
  { id: 'ach_ch8_dispel', title: '香烟护村', desc: '达成第八章驱散结局（西巷复籍圆诺，阿澄轻拍弟肩化作清烟护佑溪尾）。', chapter: 8 },
  { id: 'ach_clues_half', title: '细查秋毫', desc: '在物证线索簿中累计收录至少 12 条关键线索。' },
  { id: 'ach_lore_master', title: '溪尾风物志', desc: '在民俗图鉴中累计点亮至少 8 件潮汕民俗器物。' },
  { id: 'ach_dual_endings', title: '双线夜巡', desc: '解锁第八章全部两个强分叉结局，见证破晓苏醒与化烟护村。', chapter: 8 },
  { id: 'ach_one_incense', title: '一香成事', desc: '单章未曾重燃香期，一炷香内一次改命成功。' },
  { id: 'ach_no_hint', title: '独步夜巡', desc: '单章全程未借用提示，凭观察与推理独立破局。' },
];

export interface FolkloreTermDef {
  term: string;
  reading?: string;
  category: string;
  brief: string;
  detail: string;
}

export const FOLKLORE_GLOSSARY: FolkloreTermDef[] = [
  {
    term: '营老爷',
    reading: '潮汕话：迎老爷（ngia5 lao6 ia5）',
    category: '潮汕岁时习俗',
    brief: '正月迎请本村守护神出宫巡游境内的盛大民俗仪典。',
    detail: '潮汕地区尊称本乡守护神为「老爷」。每年正月（尤以元宵前后最盛），全村青壮抬神轿、举标旗、打潮州大锣鼓绕村巡境，祈愿合境平安、风调雨顺。',
  },
  {
    term: '红桃粿',
    reading: '潮汕节庆米粿',
    category: '潮汕节俗饮食',
    brief: '以米粉染淡桃红、木模印成寿桃纹样的蒸煎传统粿品。',
    detail: '潮汕逢年过节祭神与待客必备，内馅多为香米、花生、香菇与虾米，寓意福寿平安、阖家团圆。守夜巡境时常与热白粥同食暖胃。',
  },
  {
    term: '老爷保号',
    reading: '潮汕常用祈福语',
    category: '潮汕方言俗语',
    brief: '意为「保佑平安顺遂」，潮汕人日常与节庆最常念的祝愿。',
    detail: '「保号」在潮汕话里即保佑、庇护之意。无论出远门、营老爷还是孩童出花园，长辈都会轻念一句「老爷保号」，寄托朴素的平安祈愿。',
  },
  {
    term: '出花园',
    reading: '潮汕十五岁成人礼',
    category: '潮汕人生礼俗',
    brief: '潮汕少年虚岁十五举行的传统成人礼，象征走出童年花园。',
    detail: '仪式通常在农历七月初七或正月择吉举行，少年沐浴花草水、穿红木屐、咬鸡头，意味着从此能担起家事与村里重任。',
  },
  {
    term: '标旗',
    reading: '巡境仪仗彩旗',
    category: '营老爷仪仗',
    brief: '绣有村名与吉祥纹饰的高挑彩旗，行于巡境队伍最前列。',
    detail: '营老爷队伍讲究「标旗开路、锣鼓随行」。高大标旗在夜雨灯光下翻动，既是村社门面，也用来收拢队伍、宣告巡境所至。',
  },
  {
    term: '潮州大锣鼓',
    reading: '国家级非遗传统乐种',
    category: '潮汕器乐',
    brief: '以司鼓统领苏锣、深波锣、钦仔与唢呐的大型吹打乐。',
    detail: '声势恢宏而层次分明，既能烘托元宵巡街的喜庆威仪，亦在民俗观念中以震天响声驱散阴翳、通达人神。',
  },
  {
    term: '深波锣',
    reading: '潮州大锣鼓重器',
    category: '潮汕器乐',
    brief: '音色低沉浑厚的大型低音铜锣，一击余韵悠长。',
    detail: '与清脆的开道锣、急促的潮鼓相配，深波锣往往在巡境最庄重、需定音收束的关口敲响。',
  },
  {
    term: '英歌槌',
    reading: '潮汕英歌舞双短木棒',
    category: '潮汕民间舞蹈',
    brief: '英歌舞者双手执握、随鼓点对击起舞的短木槌。',
    detail: '潮汕英歌舞融合南派武术与戏曲身段，头槌领队、鼓槌相击声势雄健，正月营老爷常邀英歌队护阵开道。',
  },
  {
    term: '工夫茶',
    reading: '潮汕茶道日常',
    category: '潮汕饮茶习俗',
    brief: '讲究水滚、器小、冲泡细腻的潮汕传统品茶方式。',
    detail: '无论宗族祠堂议事还是街边茶铺歇脚，只要炭炉起火、瓷盖轻碰，便是一场叙旧待客的开端。',
  },
  {
    term: '逢冲则避',
    reading: '传统庙签吉凶语',
    category: '民俗签文',
    brief: '遇有煞气冲撞宜暂避锋芒、另寻通途的劝诫之语。',
    detail: '老爷宫签筒里的一句老话。在本案中，它既暗指当年被迫避走的西巷旧路，也承载着兄弟隔界相护的心意。',
  },
  {
    term: '引路轿',
    reading: '竹篾纸扎小轿',
    category: '潮汕纸扎工艺',
    brief: '旧时纸扎匠以细竹扎骨、彩纸糊面制成的小型仪仗纸轿。',
    detail: '用于巡境前导或祭祀引路，讲究扎工稳正、灯纸透亮。陈阿灶六十三年前扎好的引路纸轿，正是溪尾旧案的核心信物。',
  },
  {
    term: '长明灯',
    reading: '神案油灯',
    category: '宫庙礼制',
    brief: '供奉于老爷宫神案前、昼夜续油不熄的灯火。',
    detail: '象征全村香火绵延不断。正月十五守宫一夜，添油拨芯护住长明灯不灭，是守宫人最重的一桩托付。',
  },
  {
    term: '一炷香',
    reading: '传统时间尺度',
    category: '民俗计时',
    brief: '古时民间常以一炷线香燃尽的工夫度量时间。',
    detail: '《夜巡》中每一炷香既是阳间危机的倒计时，也是阿澄穿梭灵域、附身改命的喘息之机。',
  },
  {
    term: '纸扎',
    reading: '潮汕传统手工扎作',
    category: '传统工艺',
    brief: '以竹篾弯骨、浆糊裱纸、彩绘成马轿人偶的民俗手艺。',
    detail: '潮汕民俗仪式中常见纸扎马、纸扎人与引路轿。在灵域视野下，纸扎之物最易与旧魂感应共鸣。',
  },
  {
    term: '替身还愿',
    reading: '潮汕民俗：至亲顶杠化冲煞',
    category: '潮汕祈禳习俗',
    brief: '亲人在迎神起轿前遭逢冲撞，由至亲骨肉顶上其仪仗席位走完香火路以化煞祈安。',
    detail: '旧俗认为起轿前失手跌伤乃「冲煞」，忌半途撤位惊扰香火。由亲兄弟怀揣灵签顶上原轿夫位，一步不落走完全程香火路，方能借大老爷神威替亲人消灾引归。',
  },
  {
    term: '走魂',
    reading: '潮汕俗称：惊魂离舍',
    category: '民俗魂魄观',
    brief: '受剧烈惊吓坠跌后并无外伤、脉息平稳却久唤不醒的昏迷之症。',
    detail: '乡间郎中验过脉稳无外伤而昏睡不醒者，民俗谓之「惊魂」或「走魂」。若逢暴雨封路难赴远医，长辈常在宫庙后厢点起长明灯借香火吊住生息，并由至亲随神轿巡境唤魂归来。',
  },
  {
    term: '圣杯',
    reading: '潮汕掷筊：一平一凸为圣杯',
    category: '宫庙问卜礼俗',
    brief: '以两瓣新月形木筊投地请示神意，一正一反谓之「圣杯」，连掷三圣杯代表神明郑重首肯。',
    detail: '潮汕宫庙凡遇改道、重开旧境等宗族大事，须由辈分最高的长老在神案前焚香掷筊。六叔公白日里连掷三个圣杯，意味着大老爷亲自应允今夜过桥补走西巷，无人敢在明面上违逆。',
  },
  {
    term: '断路镇煞',
    reading: '旧时宗族讳忌阴局',
    category: '民间禁忌旧俗',
    brief: '借撕毁名册除籍与绕境香火改道，以溪水为界将对岸冤魂死死封镇的忌讳阵局。',
    detail: '六十三年前掌权长老掘口泄洪淹没西巷后，唯恐冤魂过溪索命，遂撕去西巷户籍、定下营老爷到石桥必掉头的死规，把那晚求救异象包装成「大老爷显灵保主村」。',
  },
  {
    term: '复籍',
    reading: '重归宗祠香火名录',
    category: '潮汕宗族礼制',
    brief: '将曾被除名的房头或街巷重新迎回本村宗祠与守护神巡境香火之中。',
    detail: '按溪尾老规矩，当年借撕册与改道将西巷除名，唯有将大老爷神轿堂堂正正抬过石桥、叩响西巷门环并奏齐三记报到锣鼓，西巷十几户人家才算真正复籍归乡。',
  },
];

export interface CharacterProfileDef {
  id: string;
  name: string;
  title: string;
  chapter: number;
  art: string;
  hasWalk: boolean;
  faction: string;
  summary: string;
  relation: string;
  quote: string;
}

export const CHARACTER_PROFILES: CharacterProfileDef[] = [
  {
    id: 'acheng',
    name: '阿澄',
    title: '嗤笑迷信的青年轿夫 · 无名神明',
    chapter: 1,
    art: 'char_acheng.webp',
    hasWalk: false,
    faction: '灵域执灯人',
    summary: '开头最讨厌村里老一辈念叨「大老爷显灵」的青年轿夫。傍晚上竹棚挂灯时因主绳暗割坠落，撞散记忆之下自认身死，一路随神轿护弟查凶；终在六十三年前的暴雨石桥惊觉，那个被全村误拜了一甲子的「显灵神明」，正是拼命救人的自己。',
    relation: '阿弟的亲哥哥；连接今宵与六十三年前暴雨夜的生魂执灯人。',
    quote: '「人们真正拜的从来不是木头，是黑暗里互相托底的凡人。」',
  },
  {
    id: 'adi',
    name: '阿弟',
    title: '替兄顶杠招魂的少年',
    chapter: 1,
    art: 'char_adi.webp',
    hasWalk: true,
    faction: '溪尾轿夫队',
    summary: '全村唯一纯粹的新一代少年。老一辈陷在镇煞迷信与恐惧里各怀鬼胎，只有不知旧案的阿弟听从长辈「替身还愿」之嘱，死死揣着「逢冲则避」竹签、抖着腿顶上哥哥的前杠位走完香火路替兄招魂。',
    relation: '阿澄的弟弟；整夜冒雨扛轿招魂，护住了哥哥归来的路。',
    quote: '「庙祝公说只要我替哥把今晚的香火路走完，老爷就能把哥的魂带回来。」',
  },
  {
    id: 'miaozhu',
    name: '庙祝公',
    title: '老爷宫守宫老人',
    chapter: 1,
    art: 'char_miaozhu.webp',
    hasWalk: true,
    faction: '老爷宫',
    summary: '守了半辈子老爷宫的慈祥老者，通晓溪尾村香火仪规。山洪封路之夜，他把受惊走魂的阿澄安顿在后厢点起长明灯吊命，并叮嘱阿弟顶杠走完香火路。',
    relation: '阿澄与阿弟敬重的长辈；将守宫手艺托付给水生。',
    quote: '「活人看日头，生魂看香火——这盏长明灯得替阿澄守稳了。」',
  },
  {
    id: 'xiaoying',
    name: '小英',
    title: '英歌队领舞姑娘',
    chapter: 1,
    art: 'char_xiaoying.webp',
    hasWalk: true,
    faction: '溪尾英歌队',
    summary: '手持英歌槌、身手利落的本村姑娘，眼明心细，最早察觉灯架新绳与祠堂撕页的异常，守宫夜里更是奔走取油护灯。',
    relation: '巡境队伍中坚；次年立志教村里女孩打头槌。',
    quote: '「灯架今晚……绳是新换的。」',
  },
  {
    id: 'ayong',
    name: '阿勇',
    title: '神轿队领班',
    chapter: 2,
    art: 'char_ayong.webp',
    hasWalk: true,
    faction: '溪尾轿夫队',
    summary: '负责点名、执锣与统筹八名轿夫的壮实汉子，行事果断，在桥头危急时刻亲手取备用轿绳三层缠固桥栏断口，破了暗手的第三道凶兆。',
    relation: '神轿队主心骨；点名三遍发现街上多出「第九道影」。',
    quote: '「名册八个人，街尾怎么站着九道影？」',
  },
  {
    id: 'lianshen',
    name: '莲婶',
    title: '顺兴茶铺老板娘 · 西巷遗孤',
    chapter: 2,
    art: 'char_lianshen.webp',
    hasWalk: true,
    faction: '溪尾旧街',
    summary: '顺兴茶铺热心肠的老板娘，发髻常年别着一枚褪色的红布小花簪。她的真实身份正是六十三年前被西巷求救重锣惊醒、攥着崭新红布小花簪爬上高坡逃生的五岁幼女——纸扎匠陈阿灶的亲生女儿！年幼受惊改姓长大早已忘却生父，却在破晓时含笑点亮了西巷口第一盏红灯。',
    relation: '陈阿灶失散六十三年的女儿；照拂阿澄兄弟的街坊长辈。',
    quote: '「奇怪，怎么又听见五岁那个雨夜的锣声了……」',
  },
  {
    id: 'xishu',
    name: '细叔',
    title: '老纸扎匠',
    chapter: 2,
    art: 'char_xishu.webp',
    hasWalk: true,
    faction: '旧街手艺人',
    summary: '承袭潮汕传统纸扎手艺的老师傅，沉默寡言却手稳心诚。河埠头听完陈阿灶真言后，当众现扎一顶新引路轿迎回王爷宫，替同行前辈圆上未竟的仪仗。',
    relation: '陈阿灶的后辈同行；将新引路轿供入王爷宫正殿。',
    quote: '「同行扎了一辈子的引路轿，今夜不能再让他空着走。」',
  },
  {
    id: 'keeper',
    name: '管事叔',
    title: '极端迷信的「镇煞守门人」',
    chapter: 3,
    art: 'char3_keeper.webp',
    hasWalk: true,
    faction: '溪尾祠堂',
    summary: '当年带头布下「断路镇煞局」长老的后人，也是全村最狂热的封建迷信信徒。他坚信溪尾村六十三年风调雨顺全靠把西巷煞气压在对岸；因三圣杯明面拦不住六叔公，便暗割三绳伪造凶兆，最终被恐惧逼疯持剪欲灭长明灯「断魂灭煞」。',
    relation: '今夜三起割绳凶兆与剪灯阴谋的幕后黑手，被青朱双魂联手截获。',
    quote: '「连出三桩凶兆就是老爷不肯过桥！破了镇煞局，西巷大煞要灭村的！」',
  },
  {
    id: 'liushu',
    name: '六叔公',
    title: '最后一个活着的见证人',
    chapter: 3,
    art: 'char3_liushu.webp',
    hasWalk: true,
    faction: '溪尾祠堂',
    summary: '八十多岁油尽灯枯的宗族耆老。六十三年前年轻的他被桥头铜铃救下，更是全村唯一听清西巷锣实为求救声的人，因当年怯懦未敢反抗长老而守灯六十三年赎罪。大限将至且连掷三圣杯获神明首肯，破晓时毅然脱去外褂亲扛前杠，带西巷复籍归家。',
    relation: '六十三年前被阿澄隔世救下的青年；反过来守住长明灯救了今夜的阿澄。',
    quote: '「大老爷连允我三个圣杯——今晚就算抬断这把老骨头，也要带西巷回家！」',
  },
  {
    id: 'shuisheng',
    name: '水生',
    title: '祠堂帮工青年',
    chapter: 3,
    art: 'char3_shuisheng.webp',
    hasWalk: true,
    faction: '溪尾祠堂',
    summary: '跟着庙祝公与管事打下手的青年，傍晚被管事叔哄骗背熟了「库房没亮灯」的托词，查明真相后愧悔不已，天明之后接下了跟随庙祝公守宫护灯的担子。',
    relation: '庙祝公选中的守宫传人。',
    quote: '「长明灯只要有人看着，就不会灭。」',
  },
  {
    id: 'dengjiang',
    name: '灯匠叔',
    title: '手扎莲花灯师傅',
    chapter: 4,
    art: 'char4_dengjiang.webp',
    hasWalk: true,
    faction: '溪尾手艺人',
    summary: '专扎元宵莲花花灯的老师傅，在青莲河桥头与西巷提灯引路，稳稳举起灯担照清桥栏断绳与暗巷门环。',
    relation: '巡境掌灯人；与细叔同为村里老匠人。',
    quote: '「灯举高些，暗处的结才看得清。」',
  },
  {
    id: 'ferryman',
    name: '摆渡伯',
    title: '青莲河老船夫',
    chapter: 4,
    art: 'char4_ferryman.webp',
    hasWalk: false,
    faction: '青莲河埠头',
    summary: '常年在青莲河埠头摇橹摆渡的老船夫，头戴斗笠、身披蓑衣，深谙溪水夜色与当年泄洪旧闻，默默守望水灯顺流而下。',
    relation: '青莲河埠头见证者。',
    quote: '「溪水载灯，响器应客，过得去。」',
  },
  {
    id: 'laobo',
    name: '夜粥老伯',
    title: '守夜热粥摊主',
    chapter: 5,
    art: 'char5_laobo.webp',
    hasWalk: true,
    faction: '溪尾旧街',
    summary: '手执大木汤勺、整夜在老爷宫外支摊熬热白粥的慈和老伯。一锅滚烫潮汕夜粥的香气，留住了散落各处的守宫队伍。',
    relation: '温暖全队人心的夜宵摊主。',
    quote: '「风大夜冷，喝碗热粥再把路走完。」',
  },
];

const CODEX_STORAGE_KEY = 'yexun_codex_v3';

const BACKUP_WHITELIST_KEYS = [
  SAVE_KEY,
  SAVE_KEY2,
  SAVE_KEY3,
  SAVE_KEY4,
  SAVE_KEY5,
  SAVE_KEY6,
  SAVE_KEY7,
  SAVE_KEY8,
  SETTINGS_KEY,
  BEHAVIOR_KEY,
  CLEAR_KEY,
  CODEX_STORAGE_KEY,
] as const;

function sanitizeNumMap(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const ch = Number(k);
    const num = Number(v);
    if (Number.isInteger(ch) && ch >= 1 && ch <= 8 && Number.isFinite(num) && num >= 0) {
      out[ch] = num;
    }
  }
  return out;
}

function sanitizeMasteryMap(raw: unknown): Record<number, ChapterMastery> {
  const out: Record<number, ChapterMastery> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const ch = Number(k);
    if (Number.isInteger(ch) && ch >= 1 && ch <= 8 && v && typeof v === 'object') {
      const m = v as { oneIncense?: unknown; noHint?: unknown };
      out[ch] = {
        oneIncense: Boolean(m.oneIncense),
        noHint: Boolean(m.noHint),
      };
    }
  }
  return out;
}

function defaultCodex(): CodexState {
  return {
    clues: [],
    lore: [],
    achievements: {},
    clearedChapters: [],
    unlockedEndings: [],
    chapterPlayTimeSec: {},
    hintsUsedByChapter: {},
    retriesByChapter: {},
    bestRemainingByChapter: {},
    chapterMastery: {},
    deducedEdges: [],
  };
}

export class CodexStore {
  public state: CodexState = defaultCodex();
  public lastNewBestChapter = 0;
  public lastPrevBestRemaining = -1;
  private playTimeSaveAcc = 0;

  constructor() {
    this.load();
  }

  public resetRunRecordNotice(): void {
    this.lastNewBestChapter = 0;
    this.lastPrevBestRemaining = -1;
  }

  public load(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = window.localStorage.getItem(CODEX_STORAGE_KEY);
      if (!raw) {
        this.state = defaultCodex();
        return;
      }
      const parsed = JSON.parse(raw) as Partial<CodexState>;
      this.state = {
        clues: Array.isArray(parsed.clues) ? parsed.clues : [],
        lore: Array.isArray(parsed.lore) ? parsed.lore : [],
        achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
        clearedChapters: Array.isArray(parsed.clearedChapters) ? parsed.clearedChapters : [],
        unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
        chapterPlayTimeSec: sanitizeNumMap(parsed.chapterPlayTimeSec),
        hintsUsedByChapter: sanitizeNumMap(parsed.hintsUsedByChapter),
        retriesByChapter: sanitizeNumMap(parsed.retriesByChapter),
        bestRemainingByChapter: sanitizeNumMap(parsed.bestRemainingByChapter),
        chapterMastery: sanitizeMasteryMap(parsed.chapterMastery),
        deducedEdges: Array.isArray(parsed.deducedEdges)
          ? parsed.deducedEdges.filter((x): x is string => typeof x === 'string')
          : [],
      };
    } catch {
      this.state = defaultCodex();
    }
  }

  private save(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage errors
    }
  }

  public recordPlayTime(chapter: number, dtSec: number): void {
    if (chapter < 1 || chapter > 8 || !Number.isFinite(dtSec) || dtSec <= 0) return;
    this.state.chapterPlayTimeSec[chapter] =
      (this.state.chapterPlayTimeSec[chapter] ?? 0) + dtSec;
    this.playTimeSaveAcc += dtSec;
    if (this.playTimeSaveAcc >= 5.0) {
      this.playTimeSaveAcc = 0;
      this.save();
    }
  }

  public recordHint(chapter: number): void {
    if (chapter < 1 || chapter > 8) return;
    this.state.hintsUsedByChapter[chapter] =
      (this.state.hintsUsedByChapter[chapter] ?? 0) + 1;
    this.save();
  }

  public recordRetry(chapter: number): void {
    if (chapter < 1 || chapter > 8) return;
    this.state.retriesByChapter[chapter] =
      (this.state.retriesByChapter[chapter] ?? 0) + 1;
    this.save();
  }

  public deduceCaseEdge(
    from: string,
    to: string,
  ): { added: boolean; solvedCount: number; totalCount: number; allSolved: boolean } {
    const key = caseEdgeKey(from, to);
    const list = this.state.deducedEdges ?? [];
    let added = false;
    if (!list.includes(key)) {
      this.state.deducedEdges = [...list, key];
      added = true;
      this.save();
    }
    const solvedCount = (this.state.deducedEdges ?? []).length;
    const totalCount = CASE_WEB_EDGES.length;
    return { added, solvedCount, totalCount, allSolved: solvedCount >= totalCount };
  }

  public exportBackupBundle(): string {
    this.save();
    const keys: Record<string, string> = {};
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        for (const key of BACKUP_WHITELIST_KEYS) {
          const val = window.localStorage.getItem(key);
          if (val !== null) {
            keys[key] = val;
          }
        }
      }
    } catch {
      // ignore storage read error
    }
    return JSON.stringify(
      {
        format: 'yexun_backup_v3',
        exportedAt: new Date().toISOString(),
        keys,
      },
      null,
      2,
    );
  }

  public importBackupBundle(raw: string): { ok: boolean; message: string } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, message: '存档文件不是有效的 JSON 格式。' };
    }
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, message: '存档文件结构异常，未能识别。' };
    }
    const obj = parsed as { format?: unknown; keys?: unknown };
    if (
      (obj.format !== 'yexun_backup_v3' && obj.format !== 'yexun_backup_v1') ||
      !obj.keys ||
      typeof obj.keys !== 'object'
    ) {
      return { ok: false, message: '非《夜巡》备份格式（需为 yexun_backup_v3）。' };
    }
    const incoming = obj.keys as Record<string, unknown>;
    let applied = 0;
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return { ok: false, message: '当前环境不支持本地存储写入。' };
      }
      for (const key of BACKUP_WHITELIST_KEYS) {
        const val = incoming[key];
        if (typeof val === 'string') {
          window.localStorage.setItem(key, val);
          applied += 1;
        } else if (val === null || val === undefined) {
          window.localStorage.removeItem(key);
        }
      }
    } catch {
      return { ok: false, message: '写入本机浏览器存档失败，请检查存储空间。' };
    }
    this.load();
    return {
      ok: true,
      message: `已成功恢复 ${applied} 项存档与卷宗数据，所有章节进度已同步。`,
    };
  }

  private addClue(id: string, toasts: ToastNotice[]): void {
    if (this.state.clues.includes(id)) return;
    this.state.clues.push(id);
    const def = CLUES.find((c) => c.id === id);
    if (def) {
      toasts.push({
        id: `clue_${id}_${Date.now()}`,
        kind: 'clue',
        title: `新线索入簿 · ${def.title}`,
        subtitle: `第 ${def.chapter} 章物证已收录`,
      });
    }
  }

  private addLore(id: string, toasts: ToastNotice[]): void {
    if (this.state.lore.includes(id)) return;
    this.state.lore.push(id);
    const def = LORE_ITEMS.find((l) => l.id === id);
    if (def) {
      toasts.push({
        id: `lore_${id}_${Date.now()}`,
        kind: 'lore',
        title: `民俗图鉴 · ${def.title}`,
        subtitle: '已点亮溪尾风物条目',
      });
    }
  }

  private addAchievement(id: string, toasts: ToastNotice[]): void {
    if (this.state.achievements[id]) return;
    this.state.achievements[id] = Date.now();
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      toasts.push({
        id: `ach_${id}_${Date.now()}`,
        kind: 'achievement',
        title: `成就达成 · ${def.title}`,
        subtitle: def.desc,
      });
    }
  }

  private markChapterCleared(ch: number): void {
    if (!this.state.clearedChapters.includes(ch)) {
      this.state.clearedChapters.push(ch);
      this.state.clearedChapters.sort((a, b) => a - b);
    }
  }

  public syncFromEngine(g: YexunEngine): ToastNotice[] {
    const toasts: ToastNotice[] = [];
    const prevJson = JSON.stringify(this.state);

    // Backfill global clear state from original engine save
    if (g.allClear) {
      this.markChapterCleared(8);
      const branch: EndingBranch = g.clearVariant === 'branch' ? 'dispel' : 'orthodox';
      if (!this.state.unlockedEndings.includes(branch)) {
        this.state.unlockedEndings.push(branch);
      }
      this.addAchievement(branch === 'dispel' ? 'ach_ch8_dispel' : 'ach_ch8_orthodox', toasts);
    }

    // Unlock folklore lore by possessed node during gameplay
    if (['tutorial', 'explore', 'playing', 'ending'].includes(g.phase) && g.current) {
      for (const item of LORE_ITEMS) {
        if (item.nodeIds.includes(g.current)) {
          this.addLore(item.id, toasts);
        }
      }
    }

    // Chapter-specific clues & completion achievements (1..8)
    const f = g.flags;
    if (g.chapter === 1) {
      if (f.second_bell) this.addClue('ch1_second_bell', toasts);
      if (f.safe) this.addClue('ch1_adi_saved', toasts);
      if (f.ending || g.phase === 'ending') {
        this.addClue('ch1_rope_cut', toasts);
        this.markChapterCleared(1);
        this.addAchievement('ach_ch1', toasts);
      }
    } else if (g.chapter === 2) {
      if (f.sign_seen) this.addClue('ch2_sign_rope', toasts);
      if (f.rope_seen) this.addClue('ch2_sedan_rope', toasts);
      if (f.vat_mirror || f.lianshen_safe) this.addClue('ch2_vat_reflect', toasts);
      if (f.ending || g.phase === 'ending') {
        this.addClue('ch2_sign_rope', toasts);
        this.addClue('ch2_ninth_shadow', toasts);
        this.markChapterCleared(2);
        this.addAchievement('ach_ch2', toasts);
      }
    } else if (g.chapter === 3) {
      if (f.roster_tonight) this.addClue('ch3_roster_rope', toasts);
      if (f.torn_seen) this.addClue('ch3_missing_page', toasts);
      if (f.remains_seen) this.addClue('ch3_paper_sedan_rem', toasts);
      if (f.memory_seen) this.addClue('ch3_bamboo_mem', toasts);
      if (f.ending || g.phase === 'ending') {
        this.markChapterCleared(3);
        this.addAchievement('ach_ch3', toasts);
      }
    } else if (g.chapter === 4) {
      if (f.reinforced || f.crossed) this.addClue('ch4_bridge_cut', toasts);
      if (f.update2 || g.bmFirstDone) this.addClue('ch4_borrow_mouth', toasts);
      if (f.newsedan_done) this.addClue('ch4_new_sedan', toasts);
      if (f.ending || g.phase === 'ending') {
        this.markChapterCleared(4);
        this.addAchievement('ach_ch4', toasts);
      }
    } else if (g.chapter === 5) {
      if (f.update1) this.addClue('ch5_everlamp_guard', toasts);
      if (f.update2) this.addClue('ch5_adi_stay', toasts);
      if (f.porridge_done && f.cake_done) this.addClue('ch5_team_truth', toasts);
      if (f.ending || g.phase === 'ending') {
        this.markChapterCleared(5);
        this.addAchievement('ach_ch5', toasts);
      }
    } else if (g.chapter === 6) {
      if (f.d7_s1 || f.d7_s2) this.addClue('ch6_dual_defense', toasts);
      if (f.d7_s3 || f.ending || g.phase === 'ending') {
        this.addClue('ch6_keeper_exposed', toasts);
        this.markChapterCleared(6);
        this.addAchievement('ach_ch6', toasts);
      }
    } else if (g.chapter === 7) {
      if (f.fb_bell || f.fb_lamp) this.addClue('ch7_fb_bridge', toasts);
      if (f.fb_gong || f.ending || g.phase === 'ending') {
        this.addClue('ch7_fb_gong', toasts);
      }
      if (f.ending || g.phase === 'ending') {
        this.markChapterCleared(7);
        this.addAchievement('ach_ch7', toasts);
      }
    } else if (g.chapter === 8) {
      if (f.knocked || f.update1) this.addClue('ch8_west_alley', toasts);
      if (f.ending || g.phase === 'ending') {
        this.addClue('ch8_last_possession', toasts);
        this.markChapterCleared(8);
        const branch: EndingBranch = g.branch6 ? 'dispel' : 'orthodox';
        if (!this.state.unlockedEndings.includes(branch)) {
          this.state.unlockedEndings.push(branch);
        }
        this.addAchievement(branch === 'dispel' ? 'ach_ch8_dispel' : 'ach_ch8_orthodox', toasts);
      }
    }

    // Meta achievements
    if (this.state.clues.length >= 12) {
      this.addAchievement('ach_clues_half', toasts);
    }
    if (this.state.lore.length >= 8) {
      this.addAchievement('ach_lore_master', toasts);
    }
    if (
      this.state.unlockedEndings.includes('orthodox') &&
      this.state.unlockedEndings.includes('dispel')
    ) {
      this.addAchievement('ach_dual_endings', toasts);
    }
    // Per-run mastery achievements & personal-best chapter records evaluated on chapter clear
    if (g.phase === 'ending' && g.runActs > 0 && g.chapter >= 1 && g.chapter <= 8) {
      const ch = g.chapter;
      const remRounded = Math.max(0, Math.round(g.remaining));
      const prevBest = this.state.bestRemainingByChapter[ch];
      if (prevBest === undefined || remRounded > prevBest) {
        this.lastPrevBestRemaining = prevBest ?? -1;
        this.lastNewBestChapter = ch;
        this.state.bestRemainingByChapter[ch] = remRounded;
      }

      const prevMastery = this.state.chapterMastery[ch] ?? {};
      const nextMastery: ChapterMastery = { ...prevMastery };
      if (g.runRetries === 0) {
        nextMastery.oneIncense = true;
        this.addAchievement('ach_one_incense', toasts);
      }
      if (g.runHints === 0) {
        nextMastery.noHint = true;
        this.addAchievement('ach_no_hint', toasts);
      }
      this.state.chapterMastery[ch] = nextMastery;
    }

    if (JSON.stringify(this.state) !== prevJson) {
      this.save();
    }
    return toasts;
  }
}
