import { CHAPTER_SUBTITLES } from './codex';
import { CHAPTER_TITLES, VIEW_H, VIEW_W } from './data';
import type { YexunEngine } from './engine';
import { renderGame } from './renderer';

const FONT_SERIF = '"LXGWWenKai", "STKaiti", "Kaiti SC", "Songti SC", Georgia, serif';

const CHAPTER_POETIC_NOTES = [
  '正月十五夜雨微，一炷清香启营巡。',
  '灯影摇摇旧街长，名册八人九影随。',
  '整页除名封旧路，三枚圣杯启重门。',
  '青莲河上水灯明，借口洗冤破镇煞。',
  '长明灯下守三更，走魂原非死别离。',
  '青朱双魂护神灯，疯魔铁剪落大殿。',
  '香灰逆流回甲子，双魂合击西巷锣。',
  '西巷红灯次第亮，把路走完共天明。',
];

export interface PostcardCaptureResult {
  ok: boolean;
  filename?: string;
  message: string;
}

/** Deterministic PRNG for consistent organic paper foxing & distressed seal patina */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Draws smoked antique Xuan-paper parchment backdrop with bamboo-screen laid lines & subtle tea-stain foxing */
function drawAgedXuanParchment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
): void {
  const rand = seededRand(seed);

  // Smoked tea-parchment nocturnal base
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#1b150f');
  bgGrad.addColorStop(0.48, '#12151e');
  bgGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle antique ochre candlelight warmth along margins
  const warmWash = ctx.createRadialGradient(w * 0.5, h * 0.46, 60, w * 0.5, h * 0.46, w * 0.72);
  warmWash.addColorStop(0, 'rgba(218, 178, 106, 0.08)');
  warmWash.addColorStop(0.65, 'rgba(138, 98, 46, 0.04)');
  warmWash.addColorStop(1, 'rgba(10, 8, 6, 0.24)');
  ctx.fillStyle = warmWash;
  ctx.fillRect(0, 0, w, h);

  // Delicate horizontal bamboo-screen laid lines (帘纹)
  ctx.save();
  ctx.fillStyle = 'rgba(222, 194, 144, 0.028)';
  for (let y = 4; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  // Organic aged tea-stain foxing blotches along outer scroll borders
  for (let i = 0; i < 28; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 18 + rand() * 76;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    const warm = i % 3 === 0 ? 'rgba(164, 118, 58, 0.055)' : 'rgba(92, 66, 36, 0.048)';
    g.addColorStop(0, warm);
    g.addColorStop(1, 'rgba(92, 66, 36, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mulberry paper fibers
  ctx.strokeStyle = 'rgba(226, 200, 152, 0.045)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 65; i++) {
    const fx = rand() * w;
    const fy = rand() * h;
    const ang = rand() * Math.PI * 2;
    const len = 6 + rand() * 16;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws woodblock-printed concentric Seigaiha wave-scale border matching the Chaoshan 请神帖 */
function drawSeigaihaWaveBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  flipY = false,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (flipY) {
    ctx.translate(0, y * 2 + h);
    ctx.scale(1, -1);
  }

  const stepX = 36;
  const rows = 2;
  ctx.lineWidth = 1.05;
  for (let row = 0; row < rows; row++) {
    const cy = y + 10 + row * 12;
    const offsetX = row % 2 === 1 ? stepX * 0.5 : 0;
    for (let cx = x - stepX + offsetX; cx <= x + w + stepX; cx += stepX) {
      for (let ring = 0; ring < 3; ring++) {
        const r = 16 - ring * 4.5;
        ctx.strokeStyle =
          ring === 0
            ? 'rgba(210, 176, 114, 0.25)'
            : ring === 1
              ? 'rgba(210, 176, 114, 0.16)'
              : 'rgba(210, 176, 114, 0.11)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Draws vertical ceremonial Chaoshan calligraphy with gentle capillary ink-bleed halo */
function drawVerticalColophonText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  fontSize: number,
  color: string,
  bleedColor: string,
  stepY: number,
): void {
  ctx.save();
  ctx.font = `500 ${fontSize}px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cy = startY + i * stepY;
    ctx.save();
    ctx.shadowColor = bleedColor;
    ctx.shadowBlur = 7;
    ctx.fillStyle = color;
    ctx.fillText(ch, x, cy);
    ctx.restore();
  }
  ctx.restore();
}

/** Draws a hand-carved distressed vermilion seal (朱文印) with chipped edges & soft ink-bleed */
function drawDistressedVermilionSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  chars: [string, string, string, string] | [string, string],
  rotation = -0.035,
  seed = 42,
): void {
  const rand = seededRand(seed);
  const half = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Subtle vermilion ink-bleed halo into paper fibers
  ctx.save();
  ctx.shadowColor = 'rgba(176, 36, 28, 0.52)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(164, 34, 28, 0.93)';

  // Hand-carved slightly organic perimeter path
  ctx.beginPath();
  ctx.moveTo(-half + 1.2, -half + 0.6);
  ctx.lineTo(-1, -half - 0.5);
  ctx.lineTo(2, -half + 0.8);
  ctx.lineTo(half - 0.8, -half + 0.4);
  ctx.lineTo(half + 0.6, -2);
  ctx.lineTo(half - 0.5, 2.5);
  ctx.lineTo(half - 0.4, half - 0.8);
  ctx.lineTo(1.5, half + 0.5);
  ctx.lineTo(-2.2, half - 0.6);
  ctx.lineTo(-half + 0.6, half - 0.4);
  ctx.lineTo(-half - 0.6, 2.0);
  ctx.lineTo(-half + 0.8, -1.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Broken inner carved border line
  const inset = 4.5;
  ctx.strokeStyle = 'rgba(250, 232, 222, 0.78)';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-half + inset, -half + inset);
  ctx.lineTo(-3, -half + inset);
  ctx.moveTo(3, -half + inset);
  ctx.lineTo(half - inset, -half + inset);
  ctx.lineTo(half - inset, 4);
  ctx.moveTo(half - inset, 9);
  ctx.lineTo(half - inset, half - inset);
  ctx.lineTo(-2, half - inset);
  ctx.moveTo(-7, half - inset);
  ctx.lineTo(-half + inset, half - inset);
  ctx.lineTo(-half + inset, -5);
  ctx.moveTo(-half + inset, -10);
  ctx.lineTo(-half + inset, -half + inset);
  ctx.stroke();

  // Characters
  ctx.fillStyle = '#fdf2eb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (chars.length === 4) {
    ctx.font = `600 ${Math.round(size * 0.31)}px ${FONT_SERIF}`;
    const off = size * 0.19;
    // Traditional 2x2 vertical seal reading right-to-left
    ctx.fillText(chars[0], off, -off);
    ctx.fillText(chars[1], off, off);
    ctx.fillText(chars[2], -off, -off);
    ctx.fillText(chars[3], -off, off);
  } else {
    ctx.font = `600 ${Math.round(size * 0.34)}px ${FONT_SERIF}`;
    const off = size * 0.2;
    ctx.fillText(chars[0], 0, -off);
    ctx.fillText(chars[1], 0, off);
  }

  // Tiny distressed paper-tooth specks simulating dry vermilion stamp ink
  ctx.fillStyle = 'rgba(20, 14, 11, 0.24)';
  for (let i = 0; i < 16; i++) {
    const sx = (rand() - 0.5) * (size - 6);
    const sy = (rand() - 0.5) * (size - 6);
    ctx.fillRect(sx, sy, 1.4 + rand() * 1.4, 1.2 + rand() * 1.1);
  }

  ctx.restore();
}

/**
 * Captures a pure HUD-free theatrical frame of the current chapter and mounts it onto a
 * 1400x920 antique Chaoshan Xuan-paper commemorative postcard PNG with Seigaiha wave borders,
 * vertical calligraphy inscription, gold corner mounts & distressed vermilion seal.
 */
export function captureStagePostcard(engine: YexunEngine): PostcardCaptureResult {
  if (typeof document === 'undefined') {
    return { ok: false, message: '当前环境暂不支持导出留影。' };
  }

  try {
    // 1. Render a clean 1280x720 HUD-free theatrical frame
    const stageCanvas = document.createElement('canvas');
    stageCanvas.width = VIEW_W;
    stageCanvas.height = VIEW_H;
    const sCtx = stageCanvas.getContext('2d');
    if (!sCtx) {
      return { ok: false, message: '无法初始化留影画布。' };
    }

    const prevHideHud = engine.photoModeHideHud;
    const prevPaused = engine.paused;
    engine.photoModeHideHud = true;
    engine.paused = false;
    try {
      renderGame(sCtx, engine);
    } finally {
      engine.photoModeHideHud = prevHideHud;
      engine.paused = prevPaused;
    }

    // 2. Compose 1400x920 antique Chaoshan 巡境纪念帖
    const cardW = 1400;
    const cardH = 920;
    const padX = 60;
    const padTop = 52;
    const card = document.createElement('canvas');
    card.width = cardW;
    card.height = cardH;
    const ctx = card.getContext('2d');
    if (!ctx) {
      return { ok: false, message: '无法创建明信片画布。' };
    }

    // Smoked aged Xuan parchment + bamboo-screen laid lines + subtle tea foxing
    drawAgedXuanParchment(ctx, cardW, cardH, 1009 + engine.chapter * 73);

    // Subtle warm candlelight sheen along bottom inscription band
    const bottomGlow = ctx.createRadialGradient(cardW * 0.5, cardH - 72, 20, cardW * 0.5, cardH - 72, 560);
    bottomGlow.addColorStop(0, 'rgba(218, 178, 106, 0.13)');
    bottomGlow.addColorStop(1, 'rgba(218, 178, 106, 0)');
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, padTop + VIEW_H, cardW, cardH - (padTop + VIEW_H));

    // Woodblock Seigaiha wave-scale top & bottom borders inside the scroll frame
    drawSeigaihaWaveBand(ctx, 28, 22, cardW - 56, 26, false);
    drawSeigaihaWaveBand(ctx, 28, cardH - 48, cardW - 56, 26, true);

    // Outer double-line Xuan gold frame
    ctx.strokeStyle = 'rgba(206, 172, 110, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(20, 20, cardW - 40, cardH - 40);
    ctx.strokeStyle = 'rgba(206, 172, 110, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(27, 27, cardW - 54, cardH - 54);

    // Classical corner L-mounts
    const corners: Array<[number, number, number, number]> = [
      [20, 20, 1, 1],
      [cardW - 20, 20, -1, 1],
      [20, cardH - 20, 1, -1],
      [cardW - 20, cardH - 20, -1, -1],
    ];
    ctx.strokeStyle = 'rgba(232, 198, 134, 0.88)';
    ctx.lineWidth = 2.6;
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 22);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 22, cy);
      ctx.stroke();
    }

    // Quiet vertical ceremonial inscriptions tucked in the left & right scroll margins
    drawVerticalColophonText(
      ctx,
      '正月十五·夜巡',
      cardW - 42,
      118,
      15,
      'rgba(230, 206, 158, 0.72)',
      'rgba(184, 134, 62, 0.36)',
      24,
    );
    drawVerticalColophonText(
      ctx,
      '溪尾营老爷旧录',
      42,
      118,
      14,
      'rgba(206, 184, 142, 0.56)',
      'rgba(154, 114, 54, 0.28)',
      24,
    );

    // Draw stage artwork with subtle shadow & gold hairline bevel
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(stageCanvas, padX, padTop, VIEW_W, VIEW_H);
    ctx.restore();

    ctx.strokeStyle = 'rgba(214, 180, 116, 0.68)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(padX - 1, padTop - 1, VIEW_W + 2, VIEW_H + 2);

    // Bottom calligraphy inscription strip
    const chIdx = Math.max(0, Math.min(7, engine.chapter - 1));
    const title = CHAPTER_TITLES[chIdx] ?? '夜巡 · 溪尾村';
    const poetic = CHAPTER_POETIC_NOTES[chIdx] ?? CHAPTER_SUBTITLES[chIdx] ?? '';
    const isDawn = engine.chapter === 8 && engine.seg6 >= 6;
    const realmTag = isDawn ? '破晓留影' : engine.spirit ? '灵域留影' : '阳间留影';
    const baseY = padTop + VIEW_H + 56;

    // Left: Title & poetic inscription
    ctx.save();
    ctx.shadowColor = 'rgba(210, 166, 94, 0.25)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#f7ecd8';
    ctx.font = `600 28px ${FONT_SERIF}`;
    ctx.fillText(`《夜巡》· ${title}`, padX + 4, baseY);
    ctx.restore();

    ctx.fillStyle = 'rgba(222, 198, 148, 0.9)';
    ctx.font = `400 17px ${FONT_SERIF}`;
    ctx.fillText(poetic, padX + 4, baseY + 34);

    // Right: Realm tag + date stamp + distressed hand-carved vermilion seal (溪尾夜巡)
    const sealSize = 56;
    const sealX = cardW - padX - sealSize;
    const sealY = padTop + VIEW_H + 32;
    drawDistressedVermilionSeal(
      ctx,
      sealX + sealSize * 0.5,
      sealY + sealSize * 0.5,
      sealSize,
      ['溪', '尾', '夜', '巡'],
      -0.04,
      307 + engine.chapter * 19,
    );

    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = engine.spirit ? '#8ef5ec' : '#f2d394';
    ctx.font = `500 16px ${FONT_SERIF}`;
    ctx.fillText(`${realmTag}  ·  正月十五溪尾村`, sealX - 18, baseY - 2);
    ctx.fillStyle = 'rgba(155, 176, 196, 0.8)';
    ctx.font = `400 13px ${FONT_SERIF}`;
    const d = new Date();
    const dateLabel = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    ctx.fillText(`潮汕民俗双域解谜 · ${dateLabel}`, sealX - 18, baseY + 26);
    ctx.restore();

    // Trigger PNG download
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    const filename = `yexun-ch${engine.chapter}-postcard-${stamp}.png`;
    const url = card.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    return {
      ok: true,
      filename,
      message: `已导出第 ${engine.chapter} 卷宣纸巡境纪念帖`,
    };
  } catch {
    return { ok: false, message: '导出戏台留影失败，请稍后重试。' };
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatJourneyTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}时${m}分`;
  if (m > 0) return `${m}分${s % 60}秒`;
  return `${s}秒`;
}

const CHAPTER_FORMAL = ['第壹卷', '第贰卷', '第叁卷', '第肆卷', '第伍卷', '第陆卷', '第柒卷', '第捌卷'];

/**
 * Generates a 1400x980 museum-grade antique Chaoshan Xuan-paper Eight-Chapter Commemorative Scroll PNG
 * featuring woodblock Seigaiha wave borders, smoked tea-stained parchment, vertical colophon inscription,
 * per-chapter distressed mastery seals (一香 / 无示), ending routes, and archive stats.
 */
export async function captureFullJourneyPostcard(
  codex: import('./codex').CodexState,
  totals: { totalClues: number; totalLore: number; totalAchievements: number },
): Promise<PostcardCaptureResult> {
  if (typeof document === 'undefined') {
    return { ok: false, message: '当前环境暂不支持导出纪念长图。' };
  }

  try {
    const cardW = 1400;
    const cardH = 980;
    const padX = 58;
    const card = document.createElement('canvas');
    card.width = cardW;
    card.height = cardH;
    const ctx = card.getContext('2d');
    if (!ctx) {
      return { ok: false, message: '无法创建纪念长图画布。' };
    }

    // 1. Smoked aged Xuan-paper parchment backdrop with laid bamboo lines & tea foxing
    drawAgedXuanParchment(ctx, cardW, cardH, 8191);

    // Warm candlelight wash across top & bottom
    const topGlow = ctx.createRadialGradient(cardW * 0.5, 190, 40, cardW * 0.5, 190, 640);
    topGlow.addColorStop(0, 'rgba(224, 184, 110, 0.13)');
    topGlow.addColorStop(1, 'rgba(224, 184, 110, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, cardW, cardH);

    // Woodblock Seigaiha wave-scale top & bottom borders
    drawSeigaihaWaveBand(ctx, 28, 22, cardW - 56, 26, false);
    drawSeigaihaWaveBand(ctx, 28, cardH - 48, cardW - 56, 26, true);

    // Outer double-line Xuan gold scroll frame + classical corner L-mounts
    ctx.strokeStyle = 'rgba(206, 172, 110, 0.6)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(20, 20, cardW - 40, cardH - 40);
    ctx.strokeStyle = 'rgba(206, 172, 110, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(27, 27, cardW - 54, cardH - 54);

    const corners: Array<[number, number, number, number]> = [
      [20, 20, 1, 1],
      [cardW - 20, 20, -1, 1],
      [20, cardH - 20, 1, -1],
      [cardW - 20, cardH - 20, -1, -1],
    ];
    ctx.strokeStyle = 'rgba(232, 198, 134, 0.9)';
    ctx.lineWidth = 2.6;
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 24);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 24, cy);
      ctx.stroke();
    }

    // Quiet vertical ceremonial colophon tucked along the right margin
    drawVerticalColophonText(
      ctx,
      '正月十五·溪尾巡境帖',
      cardW - 42,
      192,
      14,
      'rgba(226, 200, 152, 0.62)',
      'rgba(176, 128, 58, 0.3)',
      25,
    );

    // 2. Top colophon header
    ctx.save();
    ctx.shadowColor = 'rgba(210, 166, 94, 0.26)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f8eed8';
    ctx.font = `600 32px ${FONT_SERIF}`;
    ctx.fillText('《夜巡》· 溪尾八卷巡境帖', padX, 86);
    ctx.restore();

    ctx.fillStyle = 'rgba(218, 192, 142, 0.88)';
    ctx.font = `400 16px ${FONT_SERIF}`;
    ctx.fillText('正月十五溪尾村营老爷之夜 · 潮汕民俗双域附身解谜全卷纪念', padX, 115);

    // Distressed hand-carved vermilion seal (溪尾夜巡) + optional 圆满 chop when all 8 cleared
    const clearedCnt = codex.clearedChapters.length;
    const sealSize = 56;
    const sealX = cardW - padX - sealSize;
    const sealY = 54;
    drawDistressedVermilionSeal(
      ctx,
      sealX + sealSize * 0.5,
      sealY + sealSize * 0.5,
      sealSize,
      ['溪', '尾', '夜', '巡'],
      -0.032,
      503,
    );

    if (clearedCnt >= 8) {
      drawDistressedVermilionSeal(
        ctx,
        sealX - 30,
        sealY + sealSize * 0.54,
        36,
        ['圆', '满'],
        0.045,
        887,
      );
    }

    const d = new Date();
    const dateLabel = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const textRightX = clearedCnt >= 8 ? sealX - 62 : sealX - 18;
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a8eeeb';
    ctx.font = `500 16px ${FONT_SERIF}`;
    ctx.fillText(clearedCnt >= 8 ? '全八卷圆满通关' : `已通 ${clearedCnt} / 8 卷`, textRightX, 80);
    ctx.fillStyle = 'rgba(162, 180, 200, 0.84)';
    ctx.font = `400 14px ${FONT_SERIF}`;
    ctx.fillText(`立卷日期 · ${dateLabel}`, textRightX, 106);
    ctx.restore();

    // 3. Matted Hero Strip using inscribed opening_kv.webp
    const heroX = padX;
    const heroY = 138;
    const heroW = cardW - padX * 2;
    const heroH = 304;
    const rawBase =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
    const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const kvImg = await loadImage(`${base}art/opening_kv.webp`);

    ctx.save();
    ctx.beginPath();
    ctx.rect(heroX, heroY, heroW, heroH);
    ctx.clip();
    if (kvImg && kvImg.naturalWidth > 0) {
      const srcAspect = kvImg.naturalWidth / kvImg.naturalHeight;
      const dstAspect = heroW / heroH;
      let sx = 0;
      let sy = 0;
      let sw = kvImg.naturalWidth;
      let sh = kvImg.naturalHeight;
      if (srcAspect < dstAspect) {
        sh = kvImg.naturalWidth / dstAspect;
        sy = Math.max(0, (kvImg.naturalHeight - sh) * 0.34);
      } else {
        sw = kvImg.naturalHeight * dstAspect;
        sx = (kvImg.naturalWidth - sw) * 0.5;
      }
      ctx.drawImage(kvImg, sx, sy, sw, sh, heroX, heroY, heroW, heroH);
    } else {
      ctx.fillStyle = '#0e1624';
      ctx.fillRect(heroX, heroY, heroW, heroH);
    }
    const scrim = ctx.createLinearGradient(0, heroY, 0, heroY + heroH);
    scrim.addColorStop(0, 'rgba(6, 11, 20, 0.18)');
    scrim.addColorStop(0.65, 'rgba(6, 11, 20, 0.28)');
    scrim.addColorStop(1, 'rgba(6, 11, 20, 0.86)');
    ctx.fillStyle = scrim;
    ctx.fillRect(heroX, heroY, heroW, heroH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(214, 180, 116, 0.64)';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(heroX, heroY, heroW, heroH);

    // Hero bottom-left poetic line + ending route badges
    const hasOrthodox = codex.unlockedEndings.includes('orthodox');
    const hasDispel = codex.unlockedEndings.includes('dispel');
    const endingNote =
      hasOrthodox && hasDispel
        ? '已见证双线结局：正史 · 十六苏醒  ·  驱散 · 化烟护村'
        : hasOrthodox
          ? '已达成正史结局：正月十六清晨破晓苏醒，纸马轻点、红纸灰掠过脚边'
          : hasDispel
            ? '已达成驱散分支：西巷复籍已圆，阿澄化作清烟守望溪尾晨雾'
            : '一炷香燃尽之前，穿梭灵域与现世，把六十三年前断掉的路走完';
    ctx.fillStyle = '#f8eed8';
    ctx.font = `500 18px ${FONT_SERIF}`;
    ctx.fillText(endingNote, heroX + 22, heroY + heroH - 22);

    // 4. Eight-Chapter Mastery Ledger (4 cols x 2 rows)
    const gridY = heroY + heroH + 28;
    const cols = 4;
    const gapX = 16;
    const gapY = 18;
    const cellW = (heroW - gapX * (cols - 1)) / cols;
    const cellH = 166;
    const clearedSet = new Set(codex.clearedChapters);

    for (let i = 0; i < 8; i++) {
      const ch = i + 1;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = heroX + col * (cellW + gapX);
      const y = gridY + row * (cellH + gapY);
      const cleared = clearedSet.has(ch);
      const bestRem = codex.bestRemainingByChapter?.[ch];
      const mastery = codex.chapterMastery?.[ch];
      const titleParts = (CHAPTER_TITLES[i] ?? '').split('·');
      const shortName = (titleParts[1] ?? CHAPTER_TITLES[i] ?? `第${ch}章`).trim();

      ctx.fillStyle = cleared ? 'rgba(26, 21, 15, 0.92)' : 'rgba(11, 17, 29, 0.85)';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = cleared ? 'rgba(214, 180, 116, 0.56)' : 'rgba(130, 152, 176, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, cellW, cellH);

      // Subtle inner hairline top accent on cleared chapters
      if (cleared) {
        ctx.strokeStyle = 'rgba(214, 180, 116, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 4, y + 4, cellW - 8, cellH - 8);
      }

      // Volume header
      ctx.fillStyle = cleared ? '#e4c27f' : '#7b8fa3';
      ctx.font = `500 14px ${FONT_SERIF}`;
      ctx.fillText(CHAPTER_FORMAL[i] ?? `第${ch}卷`, x + 18, y + 32);

      // Cleared tag right-aligned
      ctx.save();
      ctx.textAlign = 'right';
      ctx.fillStyle = cleared ? '#8ef5ec' : '#65788c';
      ctx.font = `500 13px ${FONT_SERIF}`;
      ctx.fillText(cleared ? '已通关' : '未竟', x + cellW - 18, y + 32);
      ctx.restore();

      // Chapter title
      ctx.fillStyle = cleared ? '#f7efde' : '#9fb1c4';
      ctx.font = `600 21px ${FONT_SERIF}`;
      ctx.fillText(shortName, x + 18, y + 66);

      // Poetic note
      ctx.fillStyle = 'rgba(182, 198, 214, 0.84)';
      ctx.font = `400 13px ${FONT_SERIF}`;
      ctx.fillText(CHAPTER_POETIC_NOTES[i] ?? '', x + 18, y + 96);

      // Bottom divider
      ctx.strokeStyle = 'rgba(206, 172, 110, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 114);
      ctx.lineTo(x + cellW - 18, y + 114);
      ctx.stroke();

      // Best remaining incense + Mastery seals
      ctx.fillStyle = bestRem !== undefined ? '#f2d394' : '#6b7e91';
      ctx.font = `400 13px ${FONT_SERIF}`;
      ctx.fillText(
        bestRem !== undefined ? `最佳余香 ${bestRem} 秒` : '余香记录 —',
        x + 18,
        y + 144,
      );

      // Draw distressed vermilion 「一香」 & celadon 「无示」 chops on bottom-right
      const drawStamp = (sx: number, label: string, active: boolean, tone: 'gold' | 'jade') => {
        ctx.save();
        ctx.translate(sx + 24, y + 138);
        if (active) ctx.rotate(tone === 'gold' ? -0.04 : 0.035);
        ctx.fillStyle = active
          ? tone === 'gold'
            ? 'rgba(162, 34, 28, 0.94)'
            : 'rgba(16, 68, 76, 0.94)'
          : 'rgba(18, 26, 38, 0.7)';
        ctx.fillRect(-24, -13, 48, 26);
        ctx.strokeStyle = active
          ? tone === 'gold'
            ? 'rgba(244, 146, 132, 0.86)'
            : 'rgba(128, 236, 226, 0.82)'
          : 'rgba(120, 140, 160, 0.25)';
        ctx.lineWidth = 1.05;
        ctx.strokeRect(-24, -13, 48, 26);
        if (active) {
          ctx.strokeStyle =
            tone === 'gold' ? 'rgba(253, 236, 228, 0.38)' : 'rgba(204, 255, 250, 0.34)';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(-21, -10, 42, 20);
        }
        ctx.fillStyle = active ? (tone === 'gold' ? '#fdf1ea' : '#c6fcf7') : '#596b7d';
        ctx.font = `500 12px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);
        ctx.restore();
      };
      drawStamp(x + cellW - 120, '一香', Boolean(mastery?.oneIncense), 'gold');
      drawStamp(x + cellW - 66, '无示', Boolean(mastery?.noHint), 'jade');
    }

    // 5. Bottom Archive Summary Bar
    const footY = gridY + cellH * 2 + gapY + 24;
    ctx.strokeStyle = 'rgba(206, 172, 110, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(heroX, footY);
    ctx.lineTo(heroX + heroW, footY);
    ctx.stroke();

    const totalSec = Object.values(codex.chapterPlayTimeSec ?? {}).reduce((a, b) => a + b, 0);
    const achCount = Object.keys(codex.achievements ?? {}).length;
    const stats = [
      `物证收录 ${codex.clues.length}/${totals.totalClues}`,
      `风物图鉴 ${codex.lore.length}/${totals.totalLore}`,
      `夜巡成就 ${achCount}/${totals.totalAchievements}`,
      `结局分支 ${codex.unlockedEndings.length}/2`,
      `累计夜巡 ${formatJourneyTime(totalSec)}`,
    ];

    ctx.fillStyle = '#e8d5ae';
    ctx.font = `500 16px ${FONT_SERIF}`;
    ctx.fillText(stats.join('   ·   '), heroX, footY + 38);

    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(164, 184, 204, 0.85)';
    ctx.font = `400 14px ${FONT_SERIF}`;
    ctx.fillText('夜巡 · Yexun', heroX + heroW, footY + 38);
    ctx.restore();

    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    const filename = `yexun-full-journey-${stamp}.png`;
    const url = card.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    return {
      ok: true,
      filename,
      message: '已导出《夜巡》全八卷宣纸巡境古帖',
    };
  } catch {
    return { ok: false, message: '导出全卷纪念长图失败，请稍后重试。' };
  }
}
