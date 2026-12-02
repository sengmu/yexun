import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHAPTER_SUBTITLES, ChapterMastery } from '../game/codex';
import { CHAPTER_TITLES } from '../game/data';
import { DrawerTab } from './CodexDrawer';
import { PWAInstallButton } from './PWAInstallButton';
import { XuanCornerMount } from './XuanOrnaments';

interface TitleScreenOverlayProps {
  hasSaves: boolean[];
  clearedChapters: number[];
  bestRemainingByChapter?: Record<number, number>;
  chapterMastery?: Record<number, ChapterMastery>;
  allClear: boolean;
  clueCount: number;
  loreCount: number;
  volMute: boolean;
  reducedMotion?: boolean;
  stageWidth?: number;
  stageHeight?: number;
  isPortraitViewport?: boolean;
  onStartChapter: (ch: number, restart: boolean) => void;
  onOpenDrawer: (tab: DrawerTab) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onEnterEpilogue: () => void;
  onGuideOpenChange?: (open: boolean) => void;
  onMenuNavSound?: () => void;
}

const CHAPTER_SHORT_NAMES = CHAPTER_TITLES.map((full, idx) => {
  const parts = full.split('·');
  const numLabels = ['第一卷', '第二卷', '第三卷', '第四卷', '第五卷', '第六卷', '第七卷', '第八卷'];
  return {
    chapter: idx + 1,
    num: numLabels[idx] ?? `第${idx + 1}卷`,
    name: (parts[1] ?? full).trim(),
    subtitle: CHAPTER_SUBTITLES[idx] ?? '',
  };
});

/** Artisanal hand-carved Jinshi vermilion folk seal (残边金石朱砂印) */
function HandCarvedVermilionSeal({
  reducedMotion,
  compact,
}: {
  reducedMotion?: boolean;
  compact?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 56 56"
      className={`${compact ? 'h-8 w-8' : 'h-9 w-9 sm:h-11 sm:w-11'} shrink-0 select-none -rotate-[2.5deg] drop-shadow-[0_4px_14px_rgba(154,28,22,0.55)] ${
        reducedMotion ? '' : 'yexun-seal-stamp'
      }`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="yexunSealFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b52d25" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#9d201a" stopOpacity="0.93" />
          <stop offset="100%" stopColor="#7f1813" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <path
        d="M5.5 4.2 L23 3.6 L24.6 5.0 L35 3.8 L51.4 4.8 L52.3 21.5 L51.0 23.4 L52.0 37.5 L51.2 51.6 L33.5 52.3 L31.2 50.9 L18.5 52.1 L4.4 51.3 L3.7 32.8 L4.9 30.6 L4.0 15.2 Z"
        fill="url(#yexunSealFill)"
        stroke="#e67365"
        strokeOpacity="0.72"
        strokeWidth="1.05"
      />
      <path
        d="M8.8 9.0 H22.5 M27.5 8.8 H47.2 V28.2 M47.0 33.4 V47.0 H26.2 M21.4 47.2 H8.9 V19.6 M8.9 14.5 V9.0"
        fill="none"
        stroke="#f9e6dc"
        strokeOpacity="0.78"
        strokeWidth="1.25"
        strokeLinecap="square"
      />
      <rect x="44.2" y="10.8" width="2.2" height="1.3" fill="#060c18" fillOpacity="0.28" />
      <rect x="9.6" y="42.4" width="1.6" height="2.2" fill="#060c18" fillOpacity="0.26" />
      <text
        x="28"
        y="37.2"
        textAnchor="middle"
        fill="#fdf1ea"
        fontSize="26"
        fontWeight="600"
        style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
      >
        巡
      </text>
    </svg>
  );
}

/** Ritual incense-flame diamond emblem for Guide Modal CTA */
function RitualFlameMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.2 L16.2 9.4 L12 15.2 L7.8 9.4 Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M12 5.4 L13.8 9.4 L12 12.2 L10.2 9.4 Z"
        fill="#fff8e8"
        fillOpacity="0.9"
      />
      <path
        d="M12 15.6 V21.4 M8.8 18.6 H15.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
    </svg>
  );
}

interface MenuEntry {
  id: string;
  label: string;
  meta?: string;
  emphasis?: 'primary' | 'epilogue' | 'normal';
  onClick: () => void;
}

export function TitleScreenOverlay({
  hasSaves,
  clearedChapters,
  allClear,
  clueCount,
  loreCount,
  volMute,
  reducedMotion = false,
  stageWidth = 1280,
  stageHeight = 720,
  isPortraitViewport = false,
  onStartChapter,
  onOpenDrawer,
  onToggleMute,
  onToggleFullscreen,
  onEnterEpilogue,
  onGuideOpenChange,
  onMenuNavSound,
}: TitleScreenOverlayProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('primary');

  const isTightHeight = !isPortraitViewport && stageHeight < 470;
  const isCompactStage = isPortraitViewport || stageHeight < 580 || stageWidth < 960;

  useEffect(() => {
    onGuideOpenChange?.(guideOpen);
    return () => {
      if (guideOpen) onGuideOpenChange?.(false);
    };
  }, [guideOpen, onGuideOpenChange]);

  const nextUnclearedChapter = useMemo(() => {
    if (allClear || clearedChapters.length === 0) return 1;
    const maxCleared = Math.max(...clearedChapters);
    return maxCleared >= 1 && maxCleared < 8 ? maxCleared + 1 : 1;
  }, [allClear, clearedChapters]);

  const primaryChapter = useMemo(() => {
    for (let i = hasSaves.length - 1; i >= 0; i--) {
      if (hasSaves[i]) return i + 1;
    }
    return nextUnclearedChapter;
  }, [hasSaves, nextUnclearedChapter]);

  const hasAnySave = useMemo(() => hasSaves.some(Boolean), [hasSaves]);
  const hasResumeProgress = hasAnySave || nextUnclearedChapter > 1;
  const primaryMeta = CHAPTER_SHORT_NAMES[primaryChapter - 1] ?? CHAPTER_SHORT_NAMES[0];
  const revealCls = reducedMotion ? '' : 'yexun-reveal';
  const totalCodex = clueCount + loreCount;

  const menuEntries = useMemo<MenuEntry[]>(() => {
    const items: MenuEntry[] = [
      {
        id: 'primary',
        label: hasResumeProgress ? '继续夜巡' : '启香夜巡',
        meta: hasResumeProgress ? `${primaryMeta.num} · ${primaryMeta.name}` : undefined,
        emphasis: 'primary',
        onClick: () => onStartChapter(primaryChapter, false),
      },
    ];
    if (hasResumeProgress) {
      items.push({
        id: 'restart',
        label: '从头入局',
        emphasis: 'normal',
        onClick: () => onStartChapter(1, true),
      });
    }
    items.push({
      id: 'chapters',
      label: '择卷入夜',
      meta: clearedChapters.length > 0 ? `已通 ${clearedChapters.length}/8` : undefined,
      emphasis: 'normal',
      onClick: () => onOpenDrawer('chapters'),
    });
    items.push({
      id: 'codex',
      label: '夜巡卷宗',
      meta: totalCodex > 0 ? `${totalCodex}` : undefined,
      emphasis: 'normal',
      onClick: () => onOpenDrawer('clues'),
    });
    items.push({
      id: 'guide',
      label: '巡境指引',
      emphasis: 'normal',
      onClick: () => setGuideOpen(true),
    });
    if (allClear) {
      items.push({
        id: 'epilogue',
        label: '十六尾声',
        meta: '正月十六',
        emphasis: 'epilogue',
        onClick: onEnterEpilogue,
      });
    }
    return items;
  }, [
    allClear,
    clearedChapters.length,
    hasAnySave,
    onEnterEpilogue,
    onOpenDrawer,
    onStartChapter,
    primaryChapter,
    primaryMeta.name,
    primaryMeta.num,
    totalCodex,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (guideOpen) {
        if (e.code === 'Escape') {
          e.stopPropagation();
          setGuideOpen(false);
        }
        return;
      }

      if (menuEntries.length === 0) return;

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        e.stopPropagation();
        setActiveId((prev) => {
          const curIdx = menuEntries.findIndex((m) => m.id === prev);
          const nextIdx = curIdx < 0 ? 0 : (curIdx + 1) % menuEntries.length;
          return menuEntries[nextIdx].id;
        });
        onMenuNavSound?.();
        return;
      }

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        e.stopPropagation();
        setActiveId((prev) => {
          const curIdx = menuEntries.findIndex((m) => m.id === prev);
          const nextIdx = curIdx < 0 ? menuEntries.length - 1 : (curIdx - 1 + menuEntries.length) % menuEntries.length;
          return menuEntries[nextIdx].id;
        });
        onMenuNavSound?.();
        return;
      }

      if (e.code === 'Enter' || e.code === 'Space') {
        const target = menuEntries.find((m) => m.id === activeId) ?? menuEntries[0];
        if (target) {
          e.preventDefault();
          e.stopPropagation();
          target.onClick();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activeId, guideOpen, menuEntries, onMenuNavSound]);

  const perspectiveStageRef = useRef<HTMLDivElement | null>(null);
  const altarPlaneRef = useRef<HTMLDivElement | null>(null);

  const stagePaddingCls = isPortraitViewport
    ? 'px-6 pt-[max(22px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]'
    : isTightHeight
      ? 'px-7 py-4'
      : isCompactStage
        ? 'px-8 py-6'
        : 'px-11 py-8 md:px-14 md:py-9';

  const isCoarseTouch = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
    );
  }, []);

  const useAltar3dTilt = !reducedMotion && !isPortraitViewport && !isCoarseTouch;
  const basePerspectiveOrigin = isPortraitViewport ? '50% 24%' : '50% 34%';
  const basePitchX = useAltar3dTilt ? 7.4 : 0;
  const shrineTiltTransform = useAltar3dTilt
    ? `rotateX(${basePitchX}deg) rotateY(0deg) translate3d(0px, 0px, 0px)`
    : 'none';

  // Subtle shrine-altar mouse parallax sway driven by smooth CSS transition (zero React re-renders)
  useEffect(() => {
    const stageEl = perspectiveStageRef.current;
    const planeEl = altarPlaneRef.current;
    if (!stageEl || !planeEl) return;

    const resetPose = () => {
      stageEl.style.perspectiveOrigin = basePerspectiveOrigin;
      planeEl.style.transform = shrineTiltTransform;
    };

    if (!useAltar3dTilt || guideOpen) {
      resetPose();
      return;
    }

    let rafId = 0;
    let targetNx = 0;
    let targetNy = 0;

    const commitPose = () => {
      rafId = 0;
      const pitchX = basePitchX - targetNy * 2.1;
      const yawY = targetNx * 2.6;
      const shiftX = -targetNx * 6.5;
      const shiftY = -targetNy * 4.0;
      const originX = 50 + targetNx * 3.6;
      const originY = 34 + targetNy * 3.2;

      stageEl.style.perspectiveOrigin = `${originX.toFixed(2)}% ${originY.toFixed(2)}%`;
      planeEl.style.transform = `rotateX(${pitchX.toFixed(2)}deg) rotateY(${yawY.toFixed(2)}deg) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0px)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      targetNx = nx;
      targetNy = ny;
      if (!rafId) {
        rafId = window.requestAnimationFrame(commitPose);
      }
    };

    const onReset = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      targetNx = 0;
      targetNy = 0;
      resetPose();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onReset);
    window.addEventListener('blur', onReset);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onReset);
      window.removeEventListener('blur', onReset);
      resetPose();
    };
  }, [basePerspectiveOrigin, basePitchX, guideOpen, shrineTiltTransform, useAltar3dTilt]);

  return (
    <div
      className={`pointer-events-auto touch-manipulation absolute inset-0 z-10 overflow-hidden ${
        isPortraitViewport ? 'bg-[#040811]' : ''
      }`}
    >
      {/* Atmospheric Corner Cushions: Portrait Poster vs Balanced Diagonal Landscape */}
      {isPortraitViewport ? (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={
              typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
                ? `${import.meta.env.BASE_URL.replace(/\/$/, '')}/art/opening_kv.webp`
                : '/art/opening_kv.webp'
            }
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[62%_44%] scale-[1.03] brightness-100 contrast-[1.03]"
          />
          <div className="absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-[#040811]/46 via-[#050a14]/16 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040811]/28 via-transparent to-transparent" />
          <div
            className="absolute inset-x-0 bottom-0 h-[38%]"
            style={{
              background:
                'linear-gradient(0deg, rgba(4, 8, 17, 0.80) 0%, rgba(5, 10, 20, 0.34) 52%, rgba(5, 10, 20, 0) 100%)',
            }}
          />
        </div>
      ) : (
        /* Symmetrical diagonal corner breaths: keeps temple eaves, center palanquin & moonlit procession evenly lit */
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 46% 50% at 6% 12%, rgba(4, 8, 17, 0.42) 0%, rgba(4, 8, 17, 0.14) 52%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 48% 58% at 96% 94%, rgba(4, 8, 17, 0.66) 0%, rgba(4, 8, 17, 0.28) 54%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Shrine Altar Tabletop Perspective Stage (desktop mouse parallax; flat crisp plane on mobile touch to prevent WebKit 3D hit-test bugs) */}
      <div
        ref={perspectiveStageRef}
        className="relative z-10 h-full w-full"
        style={
          useAltar3dTilt
            ? {
                perspective: '1160px',
                perspectiveOrigin: basePerspectiveOrigin,
                transition: 'perspective-origin 460ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
      >
        <div
          ref={altarPlaneRef}
          className={`flex h-full w-full flex-col justify-between ${stagePaddingCls}`}
          style={
            useAltar3dTilt
              ? {
                  transformStyle: 'preserve-3d',
                  transformOrigin: '50% 56%',
                  transform: shrineTiltTransform,
                  transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }
              : undefined
          }
        >
      {/* Top Row: Upper-Left Calligraphic Plaque + Upper-Right Minimal Utility Icons */}
      <div
        className="relative z-20 flex items-start justify-between gap-4 shrink-0"
        style={useAltar3dTilt ? { transformStyle: 'preserve-3d' } : undefined}
      >
        {/* Upper-Left Monumental Calligraphic Title + Vermilion Seal + Single-Line Vertical Colophon */}
        <div
          className="w-fit"
          style={
            useAltar3dTilt
              ? {
                  transformOrigin: '0% 0%',
                  transform: 'translateZ(20px)',
                }
              : undefined
          }
        >
          {isTightHeight ? (
            <div
              className={`flex items-center gap-3 ${revealCls}`}
              style={reducedMotion ? undefined : { animationDelay: '60ms' }}
            >
              <h1
                className="select-none bg-gradient-to-b from-[#f3fbfa] via-[#c7f2ed] to-[#87d6cf] bg-clip-text font-normal leading-none tracking-[0.22em] text-transparent"
                style={{
                  fontSize: 'clamp(30px, 10.5cqh, 46px)',
                  filter:
                    'drop-shadow(0 6px 18px rgba(2, 6, 14, 0.96)) drop-shadow(0 0 20px rgba(102, 224, 214, 0.24))',
                }}
              >
                夜巡
              </h1>
              <HandCarvedVermilionSeal reducedMotion={reducedMotion} compact />
              <span
                className="h-5 w-px bg-gradient-to-b from-[#d8b777]/70 via-[#d8b777]/28 to-transparent"
                aria-hidden="true"
              />
              <span className="select-none text-[11px] leading-none tracking-[0.22em] text-[#ebd097]/92 drop-shadow-[0_2px_8px_rgba(2,6,14,0.95)] whitespace-nowrap">
                正月十五 · 潮汕溪尾村
              </span>
            </div>
          ) : (
            <div
              className={`flex items-start ${isCompactStage ? 'gap-3.5' : 'gap-4 md:gap-5'} ${revealCls}`}
              style={reducedMotion ? undefined : { animationDelay: '60ms' }}
            >
              <div className="relative flex items-end gap-2.5 sm:gap-3">
                <h1
                  className="select-none bg-gradient-to-b from-[#f3fbfa] via-[#c7f2ed] to-[#87d6cf] bg-clip-text font-normal leading-[1.04] tracking-[0.22em] text-transparent"
                  style={{
                    fontSize: isPortraitViewport
                      ? 'clamp(50px, 13.5vw, 68px)'
                      : isCompactStage
                        ? 'clamp(40px, 9cqh, 58px)'
                        : 'clamp(52px, 10.6cqh, 80px)',
                    writingMode: 'vertical-rl',
                    textOrientation: 'upright',
                    filter:
                      'drop-shadow(0 8px 24px rgba(2, 6, 14, 0.96)) drop-shadow(0 0 26px rgba(102, 224, 214, 0.24))',
                  }}
                >
                  夜巡
                </h1>

                <div className="mb-1 sm:mb-1.5">
                  <HandCarvedVermilionSeal
                    reducedMotion={reducedMotion}
                    compact={!isPortraitViewport && isCompactStage}
                  />
                </div>
              </div>

              <div className="mt-1 flex items-start gap-2.5">
                <span
                  className={`${
                    isPortraitViewport
                      ? 'h-32'
                      : isCompactStage
                        ? 'h-24'
                        : 'h-32 md:h-36'
                  } w-px bg-gradient-to-b from-[#d8b777]/75 via-[#d8b777]/28 to-transparent`}
                  aria-hidden="true"
                />
                <div
                  className={`select-none leading-none text-[#ebd097]/92 drop-shadow-[0_2px_10px_rgba(2,6,14,0.95)] ${
                    isCompactStage && !isPortraitViewport
                      ? 'text-[11.5px] tracking-[0.24em]'
                      : 'text-[12.5px] md:text-[13.5px] tracking-[0.32em]'
                  }`}
                  style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}
                >
                  正月十五 · 潮汕溪尾村
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Minimal Top-Right Utility Controls Only */}
        <header className="pointer-events-auto flex items-center justify-end gap-1.5 shrink-0">
          {!isCompactStage && (
            <div className="hidden lg:block mr-1">
              <PWAInstallButton compact />
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className={`flex items-center justify-center text-[#dce6f0]/76 transition-colors hover:text-[#f5d89a] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] shrink-0 cursor-pointer ${
              isPortraitViewport ? 'h-10 w-10' : 'h-8 w-8'
            }`}
            aria-label={volMute ? '开启声音' : '静音'}
            title={volMute ? '开启声音' : '静音'}
          >
            {volMute ? (
              <VolumeX className="h-[17px] w-[17px] text-[#eb8e84]" />
            ) : (
              <Volume2 className="h-[17px] w-[17px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className={`flex items-center justify-center text-[#dce6f0]/76 transition-colors hover:text-[#a8eeeb] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] shrink-0 cursor-pointer ${
              isPortraitViewport ? 'h-10 w-10' : 'h-8 w-8'
            }`}
            aria-label="切换全屏"
            title="切换全屏"
          >
            <Maximize2 className="h-[15px] w-[15px]" />
          </button>
        </header>
      </div>

      {/* Bottom Row: Classical Diagonal Counterbalance — Landscape (Bottom-Left Poetic Incense Hook + Bottom-Right Unboxed Menu) vs Portrait (Thumb-Zone Stack) */}
      <main
        className={`relative z-10 flex min-h-0 flex-1 ${
          isPortraitViewport
            ? 'flex-col justify-end'
            : 'items-end justify-between gap-8'
        }`}
        style={useAltar3dTilt ? { transformStyle: 'preserve-3d' } : undefined}
      >
        {!isPortraitViewport ? (
          <>
            {/* Bottom-Left: Whisper Incense Hairline + Single Poetic Hook */}
            <div
              className={`max-w-[360px] pb-1.5 ${revealCls}`}
              style={{
                ...(reducedMotion ? undefined : { animationDelay: '200ms' }),
                ...(useAltar3dTilt ? { transform: 'translateZ(8px)' } : undefined),
              }}
            >
              <div className="flex items-center gap-0" aria-hidden="true">
                <span className="relative flex h-2 w-2 items-center justify-center">
                  <span
                    className={`absolute h-3 w-3 rounded-full bg-[#ff8c42]/45 blur-[3px] ${
                      reducedMotion ? '' : 'yexun-ember'
                    }`}
                  />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-[#ffbe78] shadow-[0_0_8px_#ff8a3d]" />
                </span>
                <span
                  className={`h-px ${
                    isTightHeight ? 'w-36' : 'w-48 sm:w-56'
                  } bg-gradient-to-r from-[#e2ba74]/75 via-[#c9a86a]/28 to-transparent`}
                />
              </div>

              <p
                className={`${
                  isTightHeight ? 'mt-2 text-[12px]' : 'mt-2.5 text-[13.5px] md:text-[14.5px]'
                } tracking-[0.14em] text-[#e2ebf2]/86 drop-shadow-[0_2px_12px_rgba(2,6,14,0.96)] whitespace-nowrap`}
              >
                一炷香燃尽之前，把该改的命改掉。
              </p>
            </div>

            {/* Bottom-Right: Right-Aligned Airy Unboxed Typographic Menu (Counterbalances Upper-Left Title Diagonally) */}
            <nav
              className={`flex flex-col items-end ${
                isTightHeight ? 'space-y-0.5' : isCompactStage ? 'space-y-1' : 'space-y-1.5'
              } ${revealCls}`}
              style={{
                ...(reducedMotion ? undefined : { animationDelay: '260ms' }),
                ...(useAltar3dTilt ? { transform: 'translateZ(14px)' } : undefined),
              }}
              aria-label="主菜单"
            >
              {menuEntries.map((item) => {
                const isActive = activeId === item.id;
                const isPrimary = item.emphasis === 'primary';
                const isEpilogue = item.emphasis === 'epilogue';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    onMouseEnter={() => setActiveId(item.id)}
                    onFocus={() => setActiveId(item.id)}
                    className={`group relative flex items-baseline justify-end gap-3 text-right transition-all duration-200 focus-visible:outline-none cursor-pointer ${
                      isTightHeight
                        ? 'py-1 pl-8 pr-2'
                        : isPrimary
                          ? 'py-2 pl-12 pr-2.5'
                          : 'py-1.5 pl-10 pr-2.5'
                    }`}
                  >
                    {/* Feathered right-anchored candlelight wash (smooth fade to transparent, zero hard box edge) */}
                    <span
                      className={`pointer-events-none absolute inset-y-0 right-0 left-0 transition-opacity duration-250 ${
                        isPrimary
                          ? 'bg-gradient-to-l from-[#d8b777]/18 via-[#d8b777]/6 to-transparent'
                          : 'bg-gradient-to-l from-[#d8b777]/12 via-[#d8b777]/4 to-transparent'
                      } ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                      aria-hidden="true"
                    />

                    {/* Subtle vertical incense-gold hairline on right edge when active */}
                    <span
                      className={`pointer-events-none absolute right-0 top-1/2 h-[62%] w-[1.5px] -translate-y-1/2 bg-gradient-to-b from-transparent via-[#f3cb84]/85 to-transparent transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-80'
                      }`}
                      aria-hidden="true"
                    />

                    {/* Subtle Inline Colophon Note (to the left of label for crisp right-alignment) */}
                    {item.meta && (
                      <span
                        className={`relative truncate text-[11.5px] tracking-[0.12em] tabular-nums transition-colors duration-200 drop-shadow-[0_2px_10px_rgba(2,6,14,0.96)] ${
                          isPrimary
                            ? isActive
                              ? 'text-[#eed49c]/95'
                              : 'text-[#d4ba82]/78 group-hover:text-[#eed49c]/95'
                            : isActive
                              ? 'text-[#a3eee7]/92'
                              : 'text-[#adc2d6]/68 group-hover:text-[#a3eee7]/90'
                        }`}
                      >
                        {item.meta}
                      </span>
                    )}

                    {/* Menu Label */}
                    <span
                      className={`relative transition-all duration-200 drop-shadow-[0_2px_12px_rgba(2,6,14,0.98)] ${
                        reducedMotion ? '' : isActive ? '-translate-x-1' : 'group-hover:-translate-x-1'
                      } ${
                        isPrimary
                          ? `${
                              isTightHeight ? 'text-[16px]' : 'text-[19px] md:text-[21px]'
                            } font-medium tracking-[0.26em] ${
                              isActive ? 'text-[#fff5d9]' : 'text-[#fae3ae] group-hover:text-[#fff5d9]'
                            }`
                          : isEpilogue
                            ? `${
                                isTightHeight ? 'text-[13.5px]' : 'text-[15px] md:text-[16px]'
                              } tracking-[0.22em] ${
                                isActive ? 'text-[#ffe6a8]' : 'text-[#ebd090]/90 group-hover:text-[#ffe6a8]'
                              }`
                            : `${
                                isTightHeight ? 'text-[13.5px]' : 'text-[15px] md:text-[16px]'
                              } tracking-[0.22em] ${
                                isActive ? 'text-[#f6fafd]' : 'text-[#d6e2ec]/84 group-hover:text-[#f6fafd]'
                              }`
                      }`}
                    >
                      {item.label}
                    </span>

                    {/* Right Incense Ember Focus Marker */}
                    <span
                      className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center self-center"
                      aria-hidden="true"
                    >
                      <span
                        className={`absolute h-3 w-3 rounded-full blur-[3px] transition-opacity duration-200 ${
                          isActive
                            ? 'bg-[#ff944d]/55 opacity-100'
                            : 'bg-[#ff944d]/40 opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <span
                        className={`relative rounded-full transition-all duration-200 ${
                          isActive
                            ? 'h-1.5 w-1.5 bg-[#ffc784] shadow-[0_0_8px_#ff8a3d]'
                            : isPrimary
                              ? 'h-1 w-1 bg-[#e5bf77]/78 group-hover:h-1.5 group-hover:w-1.5 group-hover:bg-[#ffc784]'
                              : 'h-1 w-1 bg-[#c9a86a]/34 group-hover:h-1.5 group-hover:w-1.5 group-hover:bg-[#ffc784]'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </nav>
          </>
        ) : (
          /* Portrait Thumb-Zone Unboxed Stack (Center Palanquin Stays Fully Clear) */
          <div className="pointer-events-auto w-full max-w-[380px] self-start">
            <div
              className={`flex items-center gap-0 ${revealCls}`}
              style={reducedMotion ? undefined : { animationDelay: '160ms' }}
              aria-hidden="true"
            >
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span
                  className={`absolute h-3 w-3 rounded-full bg-[#ff8c42]/45 blur-[3px] ${
                    reducedMotion ? '' : 'yexun-ember'
                  }`}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-[#ffbe78] shadow-[0_0_8px_#ff8a3d]" />
              </span>
              <span className="h-px flex-1 bg-gradient-to-r from-[#e2ba74]/75 via-[#c9a86a]/30 to-transparent" />
            </div>

            <p
              className={`mt-2.5 text-[13.5px] tracking-[0.1em] text-[#e6eef4]/88 drop-shadow-[0_2px_10px_rgba(2,6,14,0.95)] ${revealCls}`}
              style={reducedMotion ? undefined : { animationDelay: '220ms' }}
            >
              一炷香燃尽之前，把该改的命改掉。
            </p>

            <nav
              className={`mt-4 flex flex-col items-start space-y-1 ${revealCls}`}
              style={reducedMotion ? undefined : { animationDelay: '280ms' }}
              aria-label="主菜单"
            >
              {menuEntries.map((item) => {
                const isPrimary = item.emphasis === 'primary';
                const isEpilogue = item.emphasis === 'epilogue';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="group relative flex min-h-[42px] w-full items-baseline gap-3 py-1.5 text-left active:opacity-80 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 self-center rounded-full ${
                        isPrimary
                          ? 'bg-[#ffc784] shadow-[0_0_8px_#ff8a3d]'
                          : 'bg-[#c9a86a]/40'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`drop-shadow-[0_2px_10px_rgba(2,6,14,0.95)] ${
                        isPrimary
                          ? 'text-[19px] font-medium tracking-[0.24em] text-[#fce4ae]'
                          : isEpilogue
                            ? 'text-[15px] tracking-[0.2em] text-[#f0cf88]'
                            : 'text-[15px] tracking-[0.2em] text-[#d6e2ec]/88'
                      }`}
                    >
                      {item.label}
                    </span>
                    {item.meta && (
                      <span className="truncate text-[11.5px] tracking-[0.1em] text-[#cbb27c]/80 tabular-nums">
                        {item.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </main>
        </div>
      </div>

      {/* Concise 3-Step Gameplay Guide Modal (Retains antique 请神帖 paper styling) */}
      {guideOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#02050c]/82 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="夜巡玩法指引"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className={`yexun-xuan-surface yexun-scroll relative max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#c9a86a]/68 bg-gradient-to-b from-[#171410]/96 via-[#101520]/97 to-[#090f1a]/98 p-4 sm:p-6 shadow-[0_28px_72px_rgba(2,5,12,0.88),inset_0_1px_0_rgba(255,242,210,0.12)] backdrop-blur-md ${
              reducedMotion ? '' : 'yexun-modal-reveal'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 h-3.5 opacity-28"
              aria-hidden="true"
            />
            <div
              className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 h-3.5 rotate-180 opacity-28"
              aria-hidden="true"
            />
            <div
              className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-28"
              aria-hidden="true"
            />
            <XuanCornerMount insetClass="inset-1.5" variant="panel" />

            <div className="relative z-10 flex items-center justify-between border-b border-[#c9a86a]/25 pb-3">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-lg font-medium tracking-[0.2em] text-[#a8eeeb]">夜巡指引</h2>
                <span className="text-xs text-[#93a7bd]">三步改命</span>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="flex h-9 w-9 items-center justify-center text-[#93a7bd] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                aria-label="关闭指引"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative z-10 mt-4 space-y-3.5 text-sm leading-relaxed text-[#dbe6f0]">
              <div className="flex gap-3.5 border-b border-[#c9a86a]/15 pb-3.5">
                <span className="w-7 shrink-0 text-base text-[#7ae8dd]">一</span>
                <div>
                  <div className="font-medium text-[#f2f6fa]">
                    切入灵域，时间暂止{' '}
                    <span className="ml-1.5 text-xs font-normal text-[#8dded7]">Tab 键 / 手柄 B</span>
                  </div>
                  <p className="mt-1 text-xs text-[#a9bccf]">
                    坠棚离魂，困于一炷香间，无法直接触碰活人。切入灵域后雨滴凝滞，既能倾听活人心底真话，也可顺青色灵丝在器物间跳转附身。
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5 border-b border-[#c9a86a]/15 pb-3.5">
                <span className="w-7 shrink-0 text-base text-[#ffd98a]">二</span>
                <div>
                  <div className="font-medium text-[#f2f6fa]">
                    点选器物，附身借势{' '}
                    <span className="ml-1.5 text-xs font-normal text-[#d8b777]">点选 / E 键 / 手柄 A · 滚轮或右摇杆巡街</span>
                  </div>
                  <p className="mt-1 text-xs text-[#a9bccf]">
                    在灵域中点击、拖拽灵丝或按方向键附身相邻器物；切回现世后按 E 发动本事（鸣鼓、晃轿、燃炮、开伞等），牵动他人脚步。支持键鼠、触屏与手柄即插即用。
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5">
                <span className="w-7 shrink-0 text-base text-[#e39b8e]">三</span>
                <div>
                  <div className="font-medium text-[#f2f6fa]">
                    香火未尽，从容重来{' '}
                    <span className="ml-1.5 text-xs font-normal text-[#d8b777]">F 重燃 · H 提示 · L 卷宗 · Home 归位</span>
                  </div>
                  <p className="mt-1 text-xs text-[#a9bccf]">
                    每章有一炷香的时限。若一时卡关或香火燃尽，随时按 F 重新点香，不会丢失已记入卷宗的线索。
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-5 flex items-center justify-end gap-2.5 border-t border-[#c9a86a]/20 pt-4">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="min-h-[40px] px-4 py-1.5 text-xs text-[#b5c7d9] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
              >
                返回标题
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  onStartChapter(primaryChapter, false);
                }}
                className="yexun-cta group relative flex min-h-[40px] items-center gap-1.5 overflow-hidden border border-[#d8b777]/75 bg-[#15283d] px-5 py-1.5 text-xs font-medium tracking-[0.14em] text-[#ffe19c] transition-colors hover:border-[#f3d494] hover:bg-[#1c3550] cursor-pointer"
              >
                {!reducedMotion && (
                  <span
                    className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff1c9]/30 to-transparent opacity-0"
                    aria-hidden="true"
                  />
                )}
                <RitualFlameMark className="relative h-3.5 w-3.5 text-[#f5c774]" />
                <span className="relative">{hasAnySave ? `继续${primaryMeta.num}` : '立即入夜'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
