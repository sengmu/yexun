import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  Home,
  RotateCcw,
  ScrollText,
} from 'lucide-react';
import { ACHIEVEMENTS, CLUES, CodexState } from '../game/codex';
import { CHAPTER_TITLES } from '../game/data';
import { CHAPTER_EPIGRAPHS_8, CH8_FORK_EPIGRAPHS } from '../game/expandedStory';
import { handleCandlelightMove, XuanHairlineDivider } from './XuanOrnaments';

interface ChapterClearCardProps {
  chapter: number;
  remainingSec: number;
  incenseMaxSec: number;
  runElapsedSec: number;
  runRetries: number;
  runHints: number;
  runActs: number;
  branch6Dispel: boolean;
  codex: CodexState;
  isNewBestRemaining?: boolean;
  prevBestRemaining?: number;
  sessionNewClueIds?: string[];
  sessionNewAchievementIds?: string[];
  reducedMotion?: boolean;
  onPlaySealSound?: () => void;
  onNextChapter: () => void;
  onReplayChapter: () => void;
  onReturnTitle: () => void;
  onOpenCodex: () => void;
  onEnterEpilogue: () => void;
}

const CHAPTER_CN = ['一', '二', '三', '四', '五', '六', '七', '八'];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}分${String(rem).padStart(2, '0')}秒` : `${rem}秒`;
}

function HandCarvedClearSeal({
  isFinal,
  reducedMotion,
}: {
  isFinal: boolean;
  reducedMotion?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 46 46"
      className={`h-11 w-11 sm:h-12 sm:w-12 shrink-0 -rotate-[2.5deg] drop-shadow-[0_4px_14px_rgba(148,26,20,0.55)] ${
        reducedMotion ? '' : 'yexun-seal-stamp'
      }`}
      aria-hidden="true"
    >
      <path
        d="M4.5 3.6 L21 3.0 L22.5 4.2 L42.0 3.8 L42.8 20.5 L41.8 22.4 L42.4 42.2 L24 42.8 L22.2 41.6 L3.8 42.3 L3.1 25.0 L4.1 23.0 Z"
        fill="#a3231c"
        fillOpacity="0.94"
        stroke="#e67365"
        strokeOpacity="0.74"
        strokeWidth="1"
      />
      <path
        d="M7.8 8.0 H19.2 M24.2 7.8 H38.2 V24.4 M38.0 29.0 V38.2 H21.8 M17.2 38.3 H8.0 V16.0 M8.0 11.8 V8.0"
        fill="none"
        stroke="#f9e6dc"
        strokeOpacity="0.78"
        strokeWidth="1.15"
      />
      <text
        x="23"
        y="21.5"
        textAnchor="middle"
        fill="#fdf1ea"
        fontSize="12.5"
        fontWeight="600"
        style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
      >
        {isFinal ? '圆' : '结'}
      </text>
      <text
        x="23"
        y="34.2"
        textAnchor="middle"
        fill="#fdf1ea"
        fontSize="12.5"
        fontWeight="600"
        style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
      >
        {isFinal ? '满' : '案'}
      </text>
    </svg>
  );
}

/** Weathered Chaoshan 请神帖 brocade & tea-stained stacked-page binding edge flanking the chapter colophon */
function ScrollRollerEdge({ side }: { side: 'left' | 'right' }) {
  const isLeft = side === 'left';
  return (
    <div
      className={`pointer-events-none relative hidden sm:flex w-5 md:w-6 shrink-0 flex-col items-stretch justify-between overflow-hidden ${
        isLeft
          ? 'border-y border-l border-[#c9a259]/55 shadow-[-6px_0_20px_rgba(2,5,12,0.8)]'
          : 'border-y border-r border-[#c9a259]/55 shadow-[6px_0_20px_rgba(2,5,12,0.8)]'
      }`}
      aria-hidden="true"
    >
      {/* Top smoke-patinated antique gold brocade cap */}
      <div className="yexun-wendie-gold-cover h-8 w-full border-b border-[#d6ab5a]/55" />
      {/* Center tea-stained folded Xuan pages */}
      <div
        className={`relative flex-1 ${
          isLeft
            ? 'bg-[repeating-linear-gradient(90deg,#a98f61_0px,#a98f61_3px,#4e3a20_3px,#4e3a20_4px,#8d744a_4px,#8d744a_8px,#30210f_8px,#30210f_9px)]'
            : 'bg-[repeating-linear-gradient(270deg,#a98f61_0px,#a98f61_3px,#4e3a20_3px,#4e3a20_4px,#8d744a_4px,#8d744a_8px,#30210f_8px,#30210f_9px)]'
        }`}
      >
        <div className="absolute inset-x-0 top-2.5 h-[3px] border-y border-[#8f261d]/70" />
        <div className="absolute inset-x-0 bottom-2.5 h-[3px] border-y border-[#8f261d]/70" />
        <div className="yexun-wendie-aging-overlay absolute inset-0 opacity-45" />
      </div>
      {/* Bottom smoke-patinated antique gold brocade cap */}
      <div className="yexun-wendie-gold-cover h-8 w-full border-t border-[#d6ab5a]/55" />
    </div>
  );
}

export function ChapterClearCard({
  chapter,
  remainingSec,
  incenseMaxSec,
  runElapsedSec,
  runRetries,
  runHints,
  runActs,
  branch6Dispel,
  codex,
  isNewBestRemaining = false,
  prevBestRemaining = -1,
  sessionNewClueIds = [],
  sessionNewAchievementIds = [],
  reducedMotion = false,
  onPlaySealSound,
  onNextChapter,
  onReplayChapter,
  onReturnTitle,
  onOpenCodex,
  onEnterEpilogue,
}: ChapterClearCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [entered, setEntered] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
    } else {
      const raf = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [reducedMotion]);

  // Tactile stone-seal thump synced with vermilion seal arrival
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onPlaySealSound?.();
    }, reducedMotion ? 40 : 280);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter]);

  // Enter advances to next chapter/interlude (or Year-After Epilogue on Ch8) when colophon is open
  useEffect(() => {
    if (collapsed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter') {
        e.preventDefault();
        if (chapter < 8) onNextChapter();
        else onEnterEpilogue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [collapsed, chapter, onNextChapter, onEnterEpilogue]);

  const idx = Math.max(0, Math.min(7, chapter - 1));
  const cnNum = CHAPTER_CN[idx] ?? '一';
  const title = CHAPTER_TITLES[idx] ?? `第 ${chapter} 章`;
  const isFinal = chapter >= 8;
  const epigraph = isFinal
    ? branch6Dispel
      ? CH8_FORK_EPIGRAPHS.dispel
      : CH8_FORK_EPIGRAPHS.orthodox
    : (CHAPTER_EPIGRAPHS_8[chapter] ?? CHAPTER_EPIGRAPHS_8[1]);
  const hasInterludeNext = chapter === 1 || chapter === 5 || chapter === 6;

  const safeMax = Math.max(1, incenseMaxSec);
  const safeRem = Math.max(0, Math.round(remainingSec));
  const incenseRatio = Math.max(0, Math.min(1, remainingSec / safeMax));
  const oneIncense = runActs > 0 && runRetries === 0;
  const noHint = runActs > 0 && runHints === 0;

  const chapterClues = CLUES.filter((c) => c.chapter === chapter);
  const collectedChapterClues = chapterClues.filter((c) => codex.clues.includes(c.id));
  const newClueSet = new Set(sessionNewClueIds);
  const newAchSet = new Set(sessionNewAchievementIds);

  const chapterAchId =
    chapter < 8 ? `ach_ch${chapter}` : branch6Dispel ? 'ach_ch8_dispel' : 'ach_ch8_orthodox';
  const honorIdList: string[] = [chapterAchId];
  if (oneIncense) honorIdList.push('ach_one_incense');
  if (noHint) honorIdList.push('ach_no_hint');
  for (const id of sessionNewAchievementIds) {
    if (!honorIdList.includes(id)) honorIdList.push(id);
  }
  const honors = honorIdList
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 3);

  const storedBest = codex.bestRemainingByChapter?.[chapter];

  if (collapsed) {
    return (
      <div className="pointer-events-auto fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-[max(14px,env(safe-area-inset-right))] z-30">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="yexun-cta group relative flex min-h-[42px] items-center gap-2 overflow-hidden border border-[#c9a86a]/65 bg-[#12100d]/88 px-4 py-2 text-xs sm:text-sm tracking-[0.12em] text-[#f5e3be] shadow-[0_10px_28px_rgba(2,6,14,0.72)] backdrop-blur-md transition-all duration-200 hover:-translate-y-[1px] hover:border-[#ebd094] hover:text-[#fff5df] cursor-pointer"
        >
          <ScrollText className="relative h-4 w-4 text-[#e0bd78]" />
          <span className="relative">展开卷尾题跋</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040811]/56 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] sm:p-6 backdrop-blur-[3px] transition-opacity duration-300 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`第${cnNum}卷卷尾题跋`}
    >
      {/* Horizontal Unfolding Xuan-Paper Colophon Scroll (zero nested boxes, zero pill chips) */}
      <div
        className={`relative flex max-h-[min(90dvh,690px)] w-full max-w-[740px] items-stretch shadow-[0_28px_72px_rgba(2,5,12,0.88)] ${
          reducedMotion ? '' : 'yexun-colophon-unfurl'
        }`}
      >
        <ScrollRollerEdge side="left" />

        <div className="yexun-xuan-surface yexun-scroll relative flex min-w-0 flex-1 flex-col overflow-y-auto border-y border-[#c9a86a]/60 sm:border-x-0 border-x bg-gradient-to-b from-[#1d1710]/95 via-[#13161e]/95 to-[#0b1018]/97 px-5 py-6 sm:px-8 sm:py-7 text-[#e7dfd0] backdrop-blur-md">
          {/* Weathered woodblock Seigaiha wave top/bottom trim & low-opacity mulberry-paper patina */}
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 h-5 opacity-32"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 h-5 rotate-180 opacity-32"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-35"
            aria-hidden="true"
          />
          {/* Quiet ceremonial vertical inscription tucked in right margin */}
          <span
            className="pointer-events-none absolute right-3.5 top-16 hidden sm:block text-[10px] tracking-[0.34em] text-[#cbb27c]/38 select-none"
            style={{ writingMode: 'vertical-rl' }}
            aria-hidden="true"
          >
            正月十五 · 溪尾夜巡
          </span>

          {/* Top quiet colophon bar */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <HandCarvedClearSeal isFinal={isFinal} reducedMotion={reducedMotion} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.24em] text-[#cbb27c]">
                  <span>{isFinal ? '终 卷 · 卷 尾 题 跋' : `第 ${cnNum} 卷 · 卷 尾 题 跋`}</span>
                  {isFinal && (
                    <span className="tracking-[0.12em] text-[#f5d99d]">
                      · {branch6Dispel ? '驱散分支 · 化烟告别' : '正史结局 · 破晓苏醒'}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 truncate text-lg sm:text-2xl font-medium tracking-[0.16em] text-[#f8f0e1]">
                  {title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="flex shrink-0 items-center gap-1.5 px-2 py-1 text-[11px] sm:text-xs text-[#b7cadb] transition-colors hover:text-[#ffe4a8] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer"
              title="暂收题跋，静赏本卷画景"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>赏画卷</span>
            </button>
          </div>

          <div className="my-4">
            <XuanHairlineDivider tone="gold" />
          </div>

          {/* Poetic Epigraph Inscription (pure editorial breathing room, zero enclosing card) */}
          <div className="relative z-10 space-y-1.5 text-center sm:px-4">
            <p className="text-xs sm:text-[13px] leading-relaxed tracking-[0.08em] text-[#c7c2b6]">
              {epigraph.verse}
            </p>
            <p className="text-base sm:text-lg font-medium tracking-[0.12em] text-[#fff2d6]">
              {epigraph.headline}
            </p>
            {epigraph.subline && (
              <p className="text-xs leading-relaxed tracking-[0.06em] text-[#afc1d3]">
                {epigraph.subline}
              </p>
            )}
          </div>

          {/* Unboxed Single-Line Ledger Strip (余香进度细线 + 洁净数字分隔) */}
          <div className="relative z-10 mt-5">
            <div className="h-[2px] w-full bg-[#c9a86a]/18">
              <div
                className="h-full bg-gradient-to-r from-[#875e39] via-[#d29855] to-[#ffe19c]"
                style={{ width: `${Math.round(incenseRatio * 100)}%` }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs tabular-nums text-[#c4d2df]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>
                  余香 <strong className="font-medium text-[#fae1ad]">{safeRem} 秒</strong>
                  {isNewBestRemaining && (
                    <span className="ml-1.5 text-[11px] text-[#f08d80]">
                      · 破前录{prevBestRemaining >= 0 ? ` ${prevBestRemaining}秒` : ''}
                    </span>
                  )}
                  {!isNewBestRemaining && storedBest !== undefined && (
                    <span className="ml-1.5 text-[11px] text-[#8ea2b5]">
                      · 最佳 {storedBest}秒
                    </span>
                  )}
                </span>
                <span className="text-[#c9a86a]/40" aria-hidden="true">·</span>
                <span>
                  重燃 <strong className="font-medium text-[#eef4f8]">{runRetries} 次</strong>
                  {oneIncense && <span className="ml-1 text-[11px] text-[#f5d58c]">（一香成事）</span>}
                </span>
                <span className="text-[#c9a86a]/40" aria-hidden="true">·</span>
                <span>
                  借灯 <strong className="font-medium text-[#eef4f8]">{runHints} 次</strong>
                  {noHint && <span className="ml-1 text-[11px] text-[#8ef0e7]">（独步夜巡）</span>}
                </span>
                <span className="text-[#c9a86a]/40" aria-hidden="true">·</span>
                <span>
                  牵动 <strong className="font-medium text-[#eef4f8]">{runActs} 步</strong>
                </span>
              </div>

              {runElapsedSec > 0 && (
                <span className="text-[11px] text-[#8da7b8]">
                  耗时 {formatDuration(runElapsedSec)}
                </span>
              )}
            </div>
          </div>

          {/* Breathable Two-Column Hairline Folio for Evidence & Seals (no nested boxes) */}
          <div className="relative z-10 mt-5 grid grid-cols-1 gap-5 border-t border-[#c9a86a]/22 pt-4 sm:grid-cols-2 sm:gap-6">
            <div>
              <div className="flex items-baseline justify-between text-[11px] tracking-[0.16em] text-[#cbb27c]">
                <span>本夜收录物证</span>
                <span className="tabular-nums text-[#95abc0]">
                  {collectedChapterClues.length} / {chapterClues.length}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {chapterClues.map((clue) => {
                  const got = codex.clues.includes(clue.id);
                  const isNew = newClueSet.has(clue.id);
                  return (
                    <li
                      key={clue.id}
                      className={`flex items-baseline justify-between gap-2 ${
                        got ? 'text-[#efe8d8]' : 'text-[#738699]'
                      }`}
                    >
                      <span className="truncate">
                        {got ? '◆ ' : '◇ '}
                        {got ? clue.title : '尚待细查的线索'}
                      </span>
                      <span
                        className={`shrink-0 text-[10px] ${
                          isNew
                            ? 'text-[#f28a7d]'
                            : got
                              ? 'text-[#c9a86a]/80'
                              : 'text-[#627588]'
                        }`}
                      >
                        {isNew ? '新入卷' : got ? '已录' : '未录'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="sm:border-l sm:border-[#c9a86a]/18 sm:pl-6">
              <div className="flex items-baseline justify-between text-[11px] tracking-[0.16em] text-[#cbb27c]">
                <span>本卷达成印记</span>
                <span className="tabular-nums text-[#95abc0]">{honors.length} 枚</span>
              </div>
              <div className="mt-2 space-y-2">
                {honors.map((ach) => {
                  const isNewAch = newAchSet.has(ach.id);
                  return (
                    <div key={ach.id} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center bg-[#9a251f]/90 text-[9px] font-semibold text-[#fdf0e8]">
                        印
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="truncate text-xs font-medium text-[#f8e1ae]">{ach.title}</span>
                          {isNewAch && (
                            <span className="shrink-0 text-[10px] text-[#f28a7d]">· 新印</span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-[#9eb2c4]">{ach.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quiet Footer Strip with Single Dominant CTA */}
          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#c9a86a]/24 pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={onReplayChapter}
                className="flex min-h-[34px] items-center gap-1.5 text-[#d7cfb9] transition-colors hover:text-[#fff1ce] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#d7b573]" />
                <span>重温本卷</span>
              </button>
              <button
                type="button"
                onClick={onOpenCodex}
                className="flex min-h-[34px] items-center gap-1.5 text-[#b3ebe5] transition-colors hover:text-[#e6fffc] whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#7ee5dc]" />
                <span>红线卷宗</span>
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="flex min-h-[34px] items-center gap-1.5 text-[#9eb2c4] transition-colors hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
                <span>返回标题</span>
              </button>
            </div>

            <button
              type="button"
              onClick={isFinal ? onEnterEpilogue : onNextChapter}
              onPointerMove={(e) => handleCandlelightMove(e, reducedMotion)}
              className="yexun-cta yexun-candle-glow group relative flex min-h-[42px] items-center gap-2 overflow-hidden border border-[#e3c27f]/85 bg-gradient-to-b from-[#3b2b16]/92 to-[#23190d]/96 px-5 py-2 text-xs sm:text-sm font-medium tracking-[0.14em] text-[#fff1cf] shadow-[0_10px_26px_rgba(4,8,16,0.72)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#f7dca1] hover:from-[#4b371c] hover:to-[#2d2010] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer"
            >
              {!reducedMotion && (
                <span
                  className="yexun-candle-spot pointer-events-none absolute inset-0"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                {isFinal
                  ? '观览十六清晨尾声'
                  : hasInterludeNext
                    ? chapter === 1
                      ? '展开过场 · 暗巷旧影'
                      : chapter === 5
                        ? '展开过场 · 暗手逼灯'
                        : '展开过场 · 香灰逆流'
                    : `继续第${CHAPTER_CN[chapter] ?? chapter + 1}章`}
              </span>
              <span className="relative hidden sm:inline text-[11px] font-normal tracking-normal text-[#d9bc84]/85">
                Enter
              </span>
              <ArrowRight className="relative h-4 w-4 text-[#f5d084] transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        <ScrollRollerEdge side="right" />
      </div>
    </div>
  );
}
