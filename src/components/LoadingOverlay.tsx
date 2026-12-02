import React, { useEffect, useRef, useState } from 'react';
import { XuanCornerMount } from './XuanOrnaments';

interface LoadingOverlayProps {
  /** Target real progress in [0, 1] driven by engine.assets & font readiness */
  progress: number;
  loadedCount: number;
  totalCount: number;
  /** True once active boot or blocking chapter assets are ready and overlay should fade away */
  ready: boolean;
  /** Boot screen vs. in-game chapter transition asset loading */
  mode?: 'boot' | 'chapter';
  /** Classical chapter volume label, e.g. '第贰卷' */
  chapterVolume?: string | null;
  /** Concise miniature chapter title, e.g. '多出的那顶轿' */
  chapterShortTitle?: string | null;
  /** Optional 1-line poetic chapter cue */
  chapterSubtitle?: string | null;
  /** When true, parent renders the Xuan-paper parting scroll backdrop underneath */
  transparentBackdrop?: boolean;
  reducedMotion?: boolean;
}

export function LoadingOverlay({
  progress,
  loadedCount,
  totalCount,
  ready,
  mode = 'boot',
  chapterVolume = null,
  chapterShortTitle = null,
  chapterSubtitle = null,
  transparentBackdrop = false,
  reducedMotion = false,
}: LoadingOverlayProps) {
  const [displayProgress, setDisplayProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(!ready);
  const targetRef = useRef(progress);
  targetRef.current = Math.max(0, Math.min(1, ready ? 1 : progress));

  // Re-engage cleanly whenever a chapter switch needs a blocking resource load curtain
  useEffect(() => {
    if (!ready) {
      setMounted(true);
      setFadingOut(false);
      setDisplayProgress((prev) => (prev >= 0.95 ? Math.min(progress, 0.12) : prev));
    }
  }, [ready, mode, chapterVolume, chapterShortTitle, progress]);

  // Smooth RAF interpolation so discrete asset completions glide fluidly
  useEffect(() => {
    if (!mounted) return;
    if (reducedMotion) {
      setDisplayProgress(targetRef.current);
      return;
    }
    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      setDisplayProgress((prev) => {
        const target = targetRef.current;
        const diff = target - prev;
        if (Math.abs(diff) < 0.002) return target;
        const speed = ready ? 14.0 : 6.5;
        return prev + diff * Math.min(1, dt * speed);
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [mounted, ready, reducedMotion]);

  // Begin fade-out once ready and bar has smoothly reached completion (with safety fallback)
  useEffect(() => {
    if (!ready || !mounted) return;
    if (reducedMotion || displayProgress >= 0.985) {
      setFadingOut(true);
      return;
    }
    const fallback = window.setTimeout(() => setFadingOut(true), 180);
    return () => window.clearTimeout(fallback);
  }, [ready, mounted, displayProgress, reducedMotion]);

  // Unmount cleanly after fade-out completes
  useEffect(() => {
    if (!fadingOut) return;
    const timer = window.setTimeout(() => setMounted(false), reducedMotion ? 60 : 240);
    return () => window.clearTimeout(timer);
  }, [fadingOut, reducedMotion]);

  if (!mounted) return null;

  const pct = Math.round(Math.max(0, Math.min(1, displayProgress)) * 100);
  const clamped = Math.max(0.02, Math.min(1, displayProgress));
  const isChapterMode = mode === 'chapter' && Boolean(chapterShortTitle);
  const ariaChapterLabel = isChapterMode
    ? `${chapterVolume ? `${chapterVolume} ` : ''}${chapterShortTitle} 资源载入进度 ${pct}%`
    : `资源载入进度 ${pct}%`;

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 pt-16 sm:pt-20 transition-opacity duration-200 ${
        transparentBackdrop
          ? 'bg-transparent'
          : 'bg-gradient-to-b from-[#040913]/96 via-[#060d1b]/95 to-[#040811]/97'
      } ${fadingOut ? 'opacity-0' : 'opacity-100'}`}
      role="status"
      aria-live="polite"
      aria-label={ariaChapterLabel}
    >
      {/* Classical double-line museum scroll corners & antique 请神帖 trim (hidden when parent Xuan scroll curtain frames the stage) */}
      {!transparentBackdrop && (
        <>
          <div
            className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-24"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 h-3.5 opacity-24"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 h-3.5 rotate-180 opacity-24"
            aria-hidden="true"
          />
          <XuanCornerMount insetClass="inset-3 sm:inset-4" variant="frame" />
        </>
      )}

      {/* Subtle centered nocturnal lantern-mist radial halo */}
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(96,220,212,0.22)_0%,rgba(201,168,106,0.12)_45%,transparent_72%)] opacity-35 blur-3xl"
        aria-hidden="true"
      />

      {/* Calligraphic Emblem + Hand-Carved Jinshi Vermilion Seal */}
      <div className={`relative flex items-center gap-3.5 ${reducedMotion ? '' : 'yexun-reveal'}`}>
        <div className="bg-gradient-to-b from-[#f3fbfa] via-[#c7f2ed] to-[#87d6cf] bg-clip-text text-3xl sm:text-4xl tracking-[0.36em] text-transparent [filter:drop-shadow(0_4px_20px_rgba(4,10,20,0.9))_drop-shadow(0_0_24px_rgba(96,220,212,0.22))]">
          夜 巡
        </div>
        <svg
          viewBox="0 0 44 44"
          className={`h-7 w-7 sm:h-8 sm:w-8 shrink-0 -rotate-[2.5deg] drop-shadow-[0_3px_12px_rgba(154,28,22,0.5)] ${
            reducedMotion ? '' : 'yexun-seal-stamp'
          }`}
          aria-hidden="true"
        >
          <path
            d="M4.5 3.6 L20 3.0 L21.4 4.2 L40.2 3.8 L41.0 19.5 L40.0 21.4 L40.6 40.4 L23 41.0 L21.2 39.8 L3.8 40.5 L3.1 24.0 L4.1 22.0 Z"
            fill="#a3231c"
            fillOpacity="0.94"
            stroke="#e67365"
            strokeOpacity="0.72"
            strokeWidth="1"
          />
          <path
            d="M7.6 7.8 H18.5 M23.2 7.6 H36.5 V23.4 M36.3 27.6 V36.5 H20.8 M16.4 36.6 H7.8 V15.4 M7.8 11.4 V7.8"
            fill="none"
            stroke="#f9e6dc"
            strokeOpacity="0.76"
            strokeWidth="1.15"
          />
          <text
            x="22"
            y="28.6"
            textAnchor="middle"
            fill="#fdf1ea"
            fontSize="20"
            fontWeight="600"
            style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
          >
            巡
          </text>
        </svg>
      </div>

      {isChapterMode ? (
        <p className="relative mt-2 max-w-xs sm:max-w-sm text-center text-[11px] sm:text-xs tracking-[0.14em] text-[#cbb894]/84 line-clamp-1">
          {chapterSubtitle || `${chapterVolume ? `${chapterVolume} · ` : ''}${chapterShortTitle}`}
        </p>
      ) : (
        <p className="relative mt-2 text-[11px] sm:text-xs tracking-[0.28em] text-[#cbb894]/78">
          正月十五 · 潮汕溪尾村
        </p>
      )}

      {/* Smooth Frosted-Glass Ink-Gold Progress Bar */}
      <div className="relative mt-5 w-60 sm:w-72 md:w-80">
        <div
          className="relative h-2.5 w-full overflow-hidden border border-[#c9a86a]/52 bg-[#081224]/82 p-[2px] shadow-[0_8px_24px_rgba(2,6,14,0.65),inset_0_1px_0_rgba(255,244,218,0.1)] backdrop-blur-md backdrop-saturate-150"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          {/* Compositor-only smooth horizontal fill */}
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#3f8b8e] via-[#89dcd5] to-[#f0cb83]"
            style={{
              transform: `scaleX(${clamped})`,
              willChange: 'transform',
            }}
          />
          {/* Subtle shimmer sweep gliding across the incense bar */}
          {!reducedMotion && (
            <span
              className="yexun-loading-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#fff5dc]/45 to-transparent"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Soft glowing ember tip gliding at the bar's leading edge */}
        <span
          className="pointer-events-none absolute top-[5px] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fff1c9] shadow-[0_0_10px_2px_rgba(240,203,131,0.75)]"
          style={{
            left: `${clamped * 100}%`,
            opacity: displayProgress > 0.03 ? 1 : 0,
          }}
          aria-hidden="true"
        />

        {/* Subtle antique-gold corner ticks outside bar frame */}
        <span className="pointer-events-none absolute -left-1 -top-1 h-2 w-2 border-l border-t border-[#d8b777]/75" />
        <span className="pointer-events-none absolute -right-1 -top-1 h-2 w-2 border-r border-t border-[#d8b777]/75" />
        <span className="pointer-events-none absolute -left-1 top-[9px] h-2 w-2 border-l border-b border-[#d8b777]/75" />
        <span className="pointer-events-none absolute -right-1 top-[9px] h-2 w-2 border-r border-b border-[#d8b777]/75" />

        {/* Quiet tabular progress readout */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] sm:text-xs text-[#9cb2c8] tabular-nums">
          <span className="tracking-[0.14em] text-[#c8d8e6]/85">
            {totalCount > 0
              ? `${isChapterMode ? '景物图卷' : '图卷'} ${loadedCount}/${totalCount}`
              : '溪尾夜色'}
          </span>
          <span className="text-[#e6c88a]">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
