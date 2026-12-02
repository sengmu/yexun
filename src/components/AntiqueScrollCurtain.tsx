/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CHAPTER_CALLIGRAPHY_INSCRIPTIONS,
  CalligraphyBrushCueKind,
  evalCalligraphyBrushCue,
  renderWendieCalligraphyCanvas,
} from './wendieCalligraphyCanvas';

interface AntiqueScrollCurtainProps {
  curtainRef: React.RefObject<HTMLDivElement | null>;
  leftRollerRef: React.RefObject<HTMLDivElement | null>;
  rightRollerRef: React.RefObject<HTMLDivElement | null>;
  /** True once boot or chapter assets are ready and the slow unfold → translucent peek → clear reveal should begin */
  readyToReveal: boolean;
  /** True for initial boot screen vs. chapter transition */
  isBoot?: boolean;
  /** Asset loading progress in [0, 1] while !readyToReveal */
  loadingProgress?: number;
  /** Active chapter (1–8) or 0 for boot */
  chapter?: number;
  /** Classical volume label e.g. '第壹卷' */
  volumeLabel?: string | null;
  /** Concise chapter title e.g. '一炷香前' */
  chapterShortTitle?: string | null;
  reducedMotion: boolean;
  onUnfoldStart?: () => void;
  onRevealComplete?: () => void;
  onDragAudioStart?: () => void;
  onDragAudioUpdate?: (speedNorm: number, progress: number) => void;
  onDragAudioStop?: (outcome: 'commit' | 'snapback' | 'cancel', releaseSpeedNorm: number) => void;
  onBrushCue?: (kind: CalligraphyBrushCueKind) => void;
  onHapticPulse?: (ms?: number) => void;
}

interface ChapterWendieMeta {
  /** Hero vertical brush title on right side of Xuan spread */
  heroTitle: string;
  /** Upper cinnabar brushed strip text */
  redStrip: string;
  /** Lower ochre brushed strip text */
  ochreStrip: string;
}

const CHAPTER_WENDIE_META: Record<number, ChapterWendieMeta> = {
  0: { heroTitle: '请神入景', redStrip: '溪尾夜巡', ochreStrip: '一炷香前' },
  1: { heroTitle: '一炷香前', redStrip: '第壹卷', ochreStrip: '香火初燃' },
  2: { heroTitle: '多出的那顶轿', redStrip: '第贰卷', ochreStrip: '巡境辨轿' },
  3: { heroTitle: '名册少一人', redStrip: '第叁卷', ochreStrip: '朱册稽名' },
  4: { heroTitle: '轿里借嘴语', redStrip: '第肆卷', ochreStrip: '冥声吐真' },
  5: { heroTitle: '六十三年前', redStrip: '第伍卷', ochreStrip: '旧岁重翻' },
  6: { heroTitle: '守宫一夜', redStrip: '第陆卷', ochreStrip: '古宫护火' },
  7: { heroTitle: '双魂守灯', redStrip: '第柒卷', ochreStrip: '寒夜明灯' },
  8: { heroTitle: '把路走完', redStrip: '第捌卷', ochreStrip: '破晓还途' },
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Weathered mineral-cinnabar / aged-ochre dry-brush vertical ink-wash strip (陈旧手刷笔触条) */
function BrushedInkStrip({
  text,
  tone,
}: {
  text: string;
  tone: 'cinnabar' | 'ochre';
}) {
  const filterId = tone === 'cinnabar' ? 'yexun-brush-cinnabar' : 'yexun-brush-ochre';
  const fillMain = tone === 'cinnabar' ? '#7b261e' : '#745222';
  const fillDeep = tone === 'cinnabar' ? '#4f150f' : '#4a3211';
  const chars = Array.from(text);

  return (
    <div className="relative flex w-9 sm:w-11 flex-col items-center justify-center py-3.5 sm:py-4 select-none">
      {/* Organic displaced dry-brush SVG wash backing with worn paper bleed & bristle streaks */}
      <svg
        viewBox="0 0 60 164"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_2px_5px_rgba(32,16,6,0.22)]"
        aria-hidden="true"
      >
        <defs>
          <filter id={filterId} x="-12%" y="-8%" width="124%" height="116%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={tone === 'cinnabar' ? '0.09 0.16' : '0.11 0.15'}
              numOctaves="3"
              seed={tone === 'cinnabar' ? 14 : 29}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="5.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`}>
          <path
            d="M9 11 L19 7 L31 10 L42 6 L51 11 L52 46 L50 96 L52 150 L41 155 L29 152 L17 156 L8 149 L10 102 L8 52 Z"
            fill={fillMain}
            fillOpacity="0.86"
          />
          {/* Uneven aged mineral pigment pooling */}
          <path
            d="M12 16 L47 18 L45 144 L13 142 Z"
            fill={fillDeep}
            fillOpacity="0.24"
          />
          <path
            d="M15 24 V138 M30 14 V148 M44 22 V136"
            stroke={fillDeep}
            strokeWidth="1.2"
            strokeOpacity="0.26"
            strokeDasharray="16 8"
          />
        </g>
      </svg>
      <div
        className="relative z-10 flex flex-col items-center gap-1.5 text-sm sm:text-base font-medium leading-none text-[#eadbc0]/92 drop-shadow-[0_1px_2px_rgba(28,12,5,0.52)]"
        style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
      >
        {chars.map((ch, idx) => (
          <span key={idx}>{ch}</span>
        ))}
      </div>
    </div>
  );
}

/** Patinated oxidized-bronze & verdigris antique square-hole coins tucked cleanly inside the lower spine fold */
function PeekingBronzeCoins() {
  return (
    <svg
      width="42"
      height="20"
      viewBox="0 0 42 20"
      className="pointer-events-none absolute -bottom-[7px] right-[6px] z-0 opacity-90 drop-shadow-[0_4px_6px_rgba(8,5,2,0.68)]"
      style={{ transform: 'translateZ(-5px)' }}
      aria-hidden="true"
    >
      <g transform="translate(13, 10)">
        <circle r="8.6" fill="#634b25" stroke="#34240d" strokeWidth="1.2" />
        <circle r="6.3" fill="none" stroke="#8a7244" strokeWidth="0.65" strokeOpacity="0.55" />
        <path d="M-4.5 -3.5 A5.5 5.5 0 0 1 3.8 -4.5" fill="none" stroke="#536b58" strokeWidth="1.15" strokeOpacity="0.62" />
        <rect x="-2.5" y="-2.5" width="5" height="5" fill="#1e1307" stroke="#7d6234" strokeWidth="0.55" />
      </g>
      <g transform="translate(26, 9.5)">
        <circle r="8.6" fill="#73572a" stroke="#39270e" strokeWidth="1.2" />
        <circle r="6.3" fill="none" stroke="#9e824c" strokeWidth="0.65" strokeOpacity="0.58" />
        <path d="M2 4.5 A5.5 5.5 0 0 1 -4.5 1.8" fill="none" stroke="#4f6956" strokeWidth="1.15" strokeOpacity="0.58" />
        <rect x="-2.5" y="-2.5" width="5" height="5" fill="#1e1307" stroke="#8e703d" strokeWidth="0.55" />
      </g>
    </svg>
  );
}

export function AntiqueScrollCurtain({
  curtainRef,
  leftRollerRef,
  rightRollerRef,
  readyToReveal,
  isBoot = false,
  loadingProgress = 1,
  chapter = 0,
  volumeLabel = null,
  chapterShortTitle = null,
  reducedMotion,
  onUnfoldStart,
  onRevealComplete,
  onDragAudioStart,
  onDragAudioUpdate,
  onDragAudioStop,
  onBrushCue,
  onHapticPulse,
}: AntiqueScrollCurtainProps) {
  const veilRef = useRef<HTMLDivElement | null>(null);
  const tabletopStageRef = useRef<HTMLDivElement | null>(null);
  const tableShadowRef = useRef<HTMLDivElement | null>(null);
  const bookletShellRef = useRef<HTMLDivElement | null>(null);
  const goldCoverRef = useRef<HTMLDivElement | null>(null);
  const innerLeafRef = useRef<HTMLDivElement | null>(null);
  const innerPaperBgRef = useRef<HTMLDivElement | null>(null);
  const calligraphyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const baseMeta = CHAPTER_WENDIE_META[chapter] ?? CHAPTER_WENDIE_META[0];
  const heroTitle = chapter > 0 && chapterShortTitle ? chapterShortTitle : baseMeta.heroTitle;
  const redStrip = chapter > 0 && volumeLabel ? volumeLabel : baseMeta.redStrip;
  const ochreStrip = baseMeta.ochreStrip;
  const calligraphyLine =
    CHAPTER_CALLIGRAPHY_INSCRIPTIONS[chapter] ?? CHAPTER_CALLIGRAPHY_INSCRIPTIONS[0];

  const animRef = useRef<{
    progress: number;
    rafId: number;
    unfoldAudioFired: boolean;
    completed: boolean;
    dragging: boolean;
    pointerId: number | null;
    startX: number;
    baseProgress: number;
    lastMoveTime: number;
    emaSpeedPx: number;
    audioActive: boolean;
    lastBrushCueKey: string;
    lastBrushCueMs: number;
  }>({
    progress: 0,
    rafId: 0,
    unfoldAudioFired: false,
    completed: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    baseProgress: 0,
    lastMoveTime: 0,
    emaSpeedPx: 0,
    audioActive: false,
    lastBrushCueKey: '',
    lastBrushCueMs: 0,
  });

  /**
   * Drives the 3-stage cinematic sequence in pure compositor transforms/opacity:
   * - Stage 1 (0.00 -> 0.44): 缓慢展开 — ivory Xuan inner leaf unfolds slowly rightward from behind golden brocade cover
   * - Stage 2 (0.44 -> 0.76): 隐约看到场景 — Xuan paper thins to semi-translucent & backdrop mist softens so live scene shimmers through
   * - Stage 3 (0.76 -> 1.00): 场景逐渐清晰 — booklet dissolves gently forward & mist blur clears to 0px into live gameplay
   */
  const applyTimelineProgress = useCallback(
    (p: number, nowMs = performance.now()) => {
      const clamped = Math.max(0, Math.min(1, p));

      // Stage 1: Slow Unfold (0.00 -> 0.44)
      const u1 = easeInOutCubic(Math.min(1, clamped / 0.44));
      // Stage 2: Translucent Scene Peek (0.44 -> 0.76)
      const u2 = easeInOutSine(Math.max(0, Math.min(1, (clamped - 0.44) / 0.32)));
      // Stage 3: Dissolve & Sharpen Into Game (0.76 -> 1.00)
      const u3 = easeOutCubic(Math.max(0, Math.min(1, (clamped - 0.76) / 0.24)));

      // Subtle damped Xuan-paper stiffness micro-shudder right as the fold opens
      const shudderAmp =
        !reducedMotion && clamped > 0.01 && clamped < 0.36
          ? Math.exp(-clamped * 9.5) * Math.sin((nowMs / 1000) * 86) * 0.9
          : 0;

      // 1. Dark misty veil behind the booklet (opaque -> hazy peek -> crystal clear 0px blur)
      if (veilRef.current) {
        const bgAlpha = 0.92 - u1 * 0.14 - u2 * 0.52 - u3 * 0.26;
        const blurPx = Math.max(0, 9.5 - u1 * 2.5 - u2 * 4.4 - u3 * 2.6);
        veilRef.current.style.backgroundColor = `rgba(4, 8, 17, ${Math.max(0, bgAlpha).toFixed(3)})`;
        veilRef.current.style.backdropFilter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      }

      // 2. Tabletop 3D container orientation: rests back slightly on an altar/incense table & unfurls gently toward the viewer
      if (tabletopStageRef.current) {
        const tablePitchX = reducedMotion ? 6 : 14.5 - u1 * 4.5 - u2 * 4.5 - u3 * 3.5;
        const tableYawY = reducedMotion ? -3 : -7.5 + u1 * 3.5 + u2 * 2.5 + u3 * 1.5;
        const liftZ = u1 * 18 + u2 * 22 + u3 * 46;
        tabletopStageRef.current.style.transform = `translate3d(0, ${(6 * (1 - u1)).toFixed(1)}px, ${liftZ.toFixed(1)}px) rotateX(${tablePitchX.toFixed(2)}deg) rotateY(${tableYawY.toFixed(2)}deg)`;
      }

      // 2b. Grounded tabletop contact shadow expands as the spread opens across the table and softens during translucent lift
      if (tableShadowRef.current) {
        const shadowScaleX = 0.36 + u1 * 0.64;
        const shadowShiftX = (1 - u1) * 18;
        const shadowOpacity = (0.72 - u2 * 0.42 - u3 * 0.3) * (0.65 + u1 * 0.35);
        tableShadowRef.current.style.transform = `translate3d(${shadowShiftX.toFixed(1)}%, 14px, -26px) scaleX(${shadowScaleX.toFixed(3)})`;
        tableShadowRef.current.style.opacity = Math.max(0, shadowOpacity).toFixed(3);
      }

      // 3. Booklet shell centering & gentle forward camera drift during dissolution
      if (bookletShellRef.current) {
        const centerShiftPct = (1 - u1) * 32;
        const scale = 0.94 + u1 * 0.05 + u2 * 0.025 + u3 * 0.06;
        const shellOpacity = 1 - u2 * 0.14 - u3 * 0.86;
        bookletShellRef.current.style.transform = `translate3d(${(centerShiftPct + shudderAmp * 0.32).toFixed(2)}%, ${(shudderAmp * 0.38).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        bookletShellRef.current.style.opacity = Math.max(0, shellOpacity).toFixed(3);
      }

      // 4. Left hardcover hinged cleanly at its right spine edge (NEGATIVE rotateY -> outer edge rests softly back on table, spine rises slightly)
      if (goldCoverRef.current) {
        const coverAngle = -(10 + u1 * 18);
        goldCoverRef.current.style.transform = `rotateY(${coverAngle.toFixed(2)}deg)`;
      }

      // 5. Inner Xuan spread unfurls smoothly across the tabletop toward the viewer (POSITIVE rotateY +78deg -> +4deg)
      if (innerLeafRef.current) {
        const foldDeg = 78 * (1 - u1) + 4 * u1;
        const leafOpacity = Math.min(1, u1 * 1.65);
        innerLeafRef.current.style.transform = `rotateY(${foldDeg.toFixed(2)}deg)`;
        innerLeafRef.current.style.opacity = leafOpacity.toFixed(3);
      }

      // 6. Inner Xuan paper opacity turns warm semi-translucent in Stage 2 so the live game scene faintly shows through smoked old paper
      if (innerPaperBgRef.current) {
        const paperAlpha = 0.97 - u2 * 0.56 - u3 * 0.41;
        innerPaperBgRef.current.style.opacity = Math.max(0, paperAlpha).toFixed(3);
      }

      // 7. Dynamic Canvas Chaoshan brush-calligraphy layer (毛笔起落顿锋 + 宣纸墨迹晕染 + 墨点飞溅音画同步)
      if (calligraphyCanvasRef.current) {
        const brushWriteP = Math.max(0, Math.min(1, (clamped - 0.14) / 0.54));
        renderWendieCalligraphyCanvas({
          canvas: calligraphyCanvasRef.current,
          text: calligraphyLine,
          writeProgress: brushWriteP,
          reducedMotion,
        });
        if (!reducedMotion && onBrushCue && brushWriteP > 0.01 && brushWriteP < 0.99) {
          const cue = evalCalligraphyBrushCue(calligraphyLine, brushWriteP);
          const a = animRef.current;
          if (cue && cue.key !== a.lastBrushCueKey && nowMs - a.lastBrushCueMs >= 95) {
            a.lastBrushCueKey = cue.key;
            a.lastBrushCueMs = nowMs;
            onBrushCue(cue.kind);
          }
        }
      }
    },
    [calligraphyLine, onBrushCue, reducedMotion],
  );

  // Set initial resting closed pose immediately on mount
  useEffect(() => {
    applyTimelineProgress(0.03);
  }, [applyTimelineProgress]);

  // Automatic smooth 3-stage cinematic playback once assets are ready
  const runAutoSequence = useCallback(
    (fromProgress: number, speedBoost = 1) => {
      const a = animRef.current;
      if (a.rafId) {
        window.cancelAnimationFrame(a.rafId);
        a.rafId = 0;
      }
      if (a.completed) return;

      if (!a.unfoldAudioFired) {
        a.unfoldAudioFired = true;
        onUnfoldStart?.();
      }

      if (reducedMotion) {
        const start = performance.now();
        const dur = 240;
        const stepReduced = (now: number) => {
          const u = Math.min(1, (now - start) / dur);
          a.progress = fromProgress + (1 - fromProgress) * u;
          applyTimelineProgress(a.progress, now);
          if (u < 1) {
            a.rafId = window.requestAnimationFrame(stepReduced);
          } else {
            a.rafId = 0;
            a.completed = true;
            onRevealComplete?.();
          }
        };
        a.rafId = window.requestAnimationFrame(stepReduced);
        return;
      }

      const fullDurationMs = isBoot ? 2950 : 3450;
      const remaining = Math.max(0.01, 1 - fromProgress);
      const durationMs = Math.max(360, (remaining * fullDurationMs) / Math.max(0.75, speedBoost));
      const startTime = performance.now();

      const step = (now: number) => {
        if (a.dragging) return;
        const u = Math.min(1, Math.max(0, (now - startTime) / durationMs));
        const curP = fromProgress + remaining * u;
        a.progress = curP;
        applyTimelineProgress(curP, now);

        if (u < 1) {
          a.rafId = window.requestAnimationFrame(step);
        } else {
          a.rafId = 0;
          a.completed = true;
          onRevealComplete?.();
        }
      };

      a.rafId = window.requestAnimationFrame(step);
    },
    [applyTimelineProgress, isBoot, onRevealComplete, onUnfoldStart, reducedMotion],
  );

  // Trigger the slow unfold → translucent peek → clear reveal once assets are loaded
  useEffect(() => {
    const a = animRef.current;
    if (!readyToReveal || a.completed || a.dragging || a.rafId !== 0) return;
    // Brief calm 180ms breath before unfolding starts
    const delayTimer = window.setTimeout(() => {
      if (!a.dragging && !a.completed) {
        runAutoSequence(a.progress, 1);
      }
    }, reducedMotion ? 20 : 180);

    return () => {
      window.clearTimeout(delayTimer);
    };
  }, [readyToReveal, reducedMotion, runAutoSequence]);

  // Clean up all rAF & drag audio on unmount
  useEffect(() => {
    return () => {
      const a = animRef.current;
      if (a.rafId) {
        window.cancelAnimationFrame(a.rafId);
        a.rafId = 0;
      }
      if (a.audioActive) {
        a.audioActive = false;
        onDragAudioStop?.('cancel', 0);
      }
    };
  }, [onDragAudioStop]);

  // Optional tactile rightward pointer drag to manually unfold & reveal with speed-pitched audio
  const canDrag = readyToReveal && !animRef.current.completed;

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!canDrag) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const a = animRef.current;
      if (a.completed || a.progress >= 0.82) return;

      if (a.rafId) {
        window.cancelAnimationFrame(a.rafId);
        a.rafId = 0;
      }
      a.dragging = true;
      a.pointerId = e.pointerId;
      a.startX = e.clientX;
      a.baseProgress = a.progress;
      a.lastMoveTime = performance.now();
      a.emaSpeedPx = 0;
      a.audioActive = true;
      a.unfoldAudioFired = true;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      setIsDragging(true);
      onDragAudioStart?.();
      onHapticPulse?.(8);
    },
    [canDrag, onDragAudioStart, onHapticPulse],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const a = animRef.current;
      if (!a.dragging || a.pointerId !== e.pointerId) return;

      const now = performance.now();
      const dtSec = Math.max(0.005, Math.min(0.08, (now - a.lastMoveTime) / 1000));
      const dx = Math.max(0, e.clientX - a.startX);
      const nextP = Math.max(0.03, Math.min(0.86, a.baseProgress + dx / 360));
      const speedPx = Math.abs((nextP - a.progress) * 360) / dtSec;

      a.emaSpeedPx = a.emaSpeedPx * 0.45 + speedPx * 0.55;
      a.progress = nextP;
      a.lastMoveTime = now;

      const speedNorm = Math.min(1, a.emaSpeedPx / 1100);
      applyTimelineProgress(nextP, now);
      onDragAudioUpdate?.(speedNorm, Math.min(1, nextP / 0.55));
    },
    [applyTimelineProgress, onDragAudioUpdate],
  );

  const finishDrag = useCallback(
    (endClientX?: number) => {
      const a = animRef.current;
      if (!a.dragging) return;

      a.dragging = false;
      a.pointerId = null;
      setIsDragging(false);

      const movedPx = typeof endClientX === 'number' ? Math.abs(endClientX - a.startX) : 999;
      const isQuickTap = movedPx < 12;
      const releaseSpeedNorm = Math.min(1, a.emaSpeedPx / 1100);
      if (a.audioActive) {
        a.audioActive = false;
        onDragAudioStop?.('commit', releaseSpeedNorm);
      }

      // Continue smoothly from current dragged progress (or accelerate cleanly on a quick tap)
      runAutoSequence(a.progress, isQuickTap ? 2.6 : 1.05 + releaseSpeedNorm * 0.75);
    },
    [onDragAudioStop, runAutoSequence],
  );

  const handlePointerRelease = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const a = animRef.current;
      if (!a.dragging || (a.pointerId !== null && a.pointerId !== e.pointerId)) return;

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }

      finishDrag(e.clientX);
    },
    [finishDrag],
  );

  // Safety net: if a mobile browser interrupts touch outside the curtain, release drag cleanly
  useEffect(() => {
    if (!isDragging) return;
    const onGlobalRelease = () => finishDrag();
    window.addEventListener('pointerup', onGlobalRelease, { passive: true });
    window.addEventListener('pointercancel', onGlobalRelease, { passive: true });
    window.addEventListener('touchend', onGlobalRelease, { passive: true });
    window.addEventListener('touchcancel', onGlobalRelease, { passive: true });
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      window.removeEventListener('touchend', onGlobalRelease);
      window.removeEventListener('touchcancel', onGlobalRelease);
    };
  }, [finishDrag, isDragging]);

  const loadPct = Math.round(Math.max(0, Math.min(1, loadingProgress)) * 100);

  return (
    <div
      ref={curtainRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      onLostPointerCapture={handlePointerRelease}
      role="status"
      aria-live="polite"
      aria-label={`潮汕请神帖 · ${redStrip} ${heroTitle}`}
      className={`absolute inset-0 z-[32] flex flex-col items-center justify-center overflow-hidden select-none ${
        readyToReveal
          ? `pointer-events-auto touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`
          : 'pointer-events-none'
      }`}
      style={{
        perspective: '1200px',
        perspectiveOrigin: '50% 44%',
      }}
    >
      {/* Controllable Mist Veil: dark opaque while folded -> soft hazy peek -> crystal-clear 0px blur */}
      <div
        ref={veilRef}
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundColor: 'rgba(4, 8, 17, 0.92)',
          backdropFilter: 'blur(9.5px)',
        }}
        aria-hidden="true"
      />

      {/* Tabletop 3D Perspective Container (applies subtle rotateX + rotateY so the booklet rests on a table & unfurls toward the viewer) */}
      <div
        ref={tabletopStageRef}
        className="relative z-10 flex h-[min(75%,436px)] sm:h-[min(77%,496px)] w-[min(86%,396px)] sm:w-[min(78%,474px)] items-center justify-center will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'rotateX(14.5deg) rotateY(-7.5deg)',
        }}
      >
        {/* Grounded Tabletop Contact Shadow directly beneath the booklet in the same 3D plane */}
        <div
          ref={tableShadowRef}
          className="pointer-events-none absolute inset-x-[-4%] -bottom-3 h-14 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(2,3,8,0.84)_0%,rgba(4,6,14,0.48)_52%,transparent_78%)] blur-md will-change-transform"
          style={{
            transform: 'translate3d(18%, 14px, -26px) scaleX(0.36)',
            opacity: 0.5,
          }}
          aria-hidden="true"
        />

        {/* Sculptural 3D Tongguan-Wendie Style Chaoshan 请神帖 Booklet */}
        <div
          ref={bookletShellRef}
          className="relative flex h-full w-full items-stretch will-change-transform"
          style={{
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Left Hardcover Assembly with Authentic Bookbinding Overhang (飘口略高于内页) */}
          <div
            ref={leftRollerRef}
            className="relative z-20 -my-[2.4%] w-[26.5%] shrink-0"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Subtle patinated antique bronze coins tucked beneath the lower spine fold */}
            <PeekingBronzeCoins />

            <div
              ref={goldCoverRef}
              className="yexun-wendie-gold-cover relative flex h-full w-full items-center justify-center rounded-l-[4px] rounded-r-[1px] border border-[#5e3f14]/85 shadow-[-14px_18px_38px_rgba(2,4,8,0.8),inset_0_0_24px_rgba(32,18,5,0.52),inset_1px_1px_0_rgba(224,186,108,0.28)] will-change-transform"
              style={{
                transformOrigin: 'right center',
                transform: 'rotateY(-10deg)',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Worn cloth-rubbed outer edge & darkened incense patina */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-[#241406]/58 via-[#3d250d]/24 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#241506]/48 to-transparent"
                aria-hidden="true"
              />
              {/* Subtle bright bevel catchlight along the closer inner spine edge */}
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b from-[#d8b774]/45 via-[#b8924c]/35 to-[#6d4c1c]/45"
                aria-hidden="true"
              />

              {/* Flush 3D stacked tea-yellowed page-block thickness along the inner spine edge */}
              <div
                className="pointer-events-none absolute inset-y-[2.6%] left-full w-[6px] border-y border-r border-[#7c6440] bg-[repeating-linear-gradient(90deg,#c9b793_0px,#c9b793_1.5px,#8c7550_1.5px,#8c7550_3px)] shadow-[2px_0_10px_rgba(16,9,2,0.52)]"
                style={{
                  transformOrigin: 'left center',
                  transform: 'rotateY(42deg)',
                }}
                aria-hidden="true"
              />

              {/* Tea-Stained Foxed Vertical Pasted Title Slip with hand-torn fiber edges (陈旧茶渍毛边题签) */}
              <div className="yexun-wendie-slip yexun-wendie-slip-mask relative flex h-[70%] w-[56%] flex-col items-center justify-between border border-[#5a3f1c]/75 py-3 sm:py-4 shadow-[0_3px_12px_rgba(36,20,5,0.46),inset_0_0_14px_rgba(74,48,18,0.34)]">
                <div className="pointer-events-none absolute inset-[2.5px] border border-[#6c4e26]/50" />
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_90%,rgba(74,46,16,0.24),transparent_42%),radial-gradient(circle_at_16%_12%,rgba(86,54,20,0.18),transparent_36%)]"
                  aria-hidden="true"
                />
                {/* Tiny top temple provenance */}
                <div
                  className="relative z-10 flex flex-col items-center gap-[2px] text-[8px] sm:text-[9.5px] leading-none text-[#46311a]/82"
                  style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
                >
                  {Array.from('潮汕溪尾').map((c, i) => (
                    <span key={i}>{c}</span>
                  ))}
                </div>
                {/* Bold aged-ink vertical brush title */}
                <div
                  className="relative z-10 flex flex-col items-center gap-2 sm:gap-2.5 text-lg sm:text-[23px] font-semibold leading-none text-[#24170c]/92"
                  style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
                >
                  {Array.from('请神帖').map((c, i) => (
                    <span key={i}>{c}</span>
                  ))}
                </div>
                {/* Single weathered cinnabar chop at bottom of title slip */}
                <span
                  className="relative z-10 inline-flex flex-col items-center justify-center border border-[#7c231a]/80 bg-[#82251c]/86 px-1 py-1 text-[8px] sm:text-[9px] leading-none text-[#eadbc0]/92 shadow-[inset_0_0_4px_rgba(44,10,6,0.38)]"
                  style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
                >
                  <span>夜</span>
                  <span className="mt-[1px]">巡</span>
                </span>
              </div>

              {/* Low-opacity aged paper/fabric surface patina unifying the hardcover */}
              <div
                className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-20 opacity-45"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Rightward Unfolding Smoked-Antique Xuan Inner Spread Container (shares exact same 3D space, no nested perspective) */}
          <div
            ref={rightRollerRef}
            className="relative z-10 flex-1"
            style={{
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Primary Unfolding Smoke-Yellowed Antique Xuan Inner Page with SVG noise fiber-frayed deckled edges */}
            <div
              ref={innerLeafRef}
              className="yexun-wendie-deckled-mask relative h-full w-full overflow-hidden will-change-transform"
              style={{
                transformOrigin: 'left center',
                transform: 'rotateY(84deg)',
                opacity: 0,
              }}
            >
              {/* Translucent antique tea-stained Xuan paper backdrop */}
              <div
                ref={innerPaperBgRef}
                className="yexun-wendie-xuan pointer-events-none absolute inset-0 will-change-opacity"
                style={{ opacity: 0.97 }}
                aria-hidden="true"
              />

              {/* Smoke-darkened worn outer vignette & realistic accordion valley-fold shading along the left spine gutter */}
              <div
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_34px_rgba(48,29,11,0.5),inset_0_0_6px_rgba(38,22,8,0.42)]"
                aria-hidden="true"
              />
              {/* Accordion gutter valley-shadow -> subtle ridge highlight at 10% crease */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-[13%] bg-[linear-gradient(90deg,rgba(42,25,9,0.54)_0%,rgba(66,42,18,0.28)_52%,rgba(235,214,174,0.16)_84%,transparent_100%)]"
                aria-hidden="true"
              />
              {/* Aged accordion vertical fold-wear creases */}
              <div
                className="pointer-events-none absolute inset-y-0 left-[11%] w-px bg-gradient-to-b from-[#4a3014]/42 via-[#664622]/20 to-[#4a3014]/40"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-y-0 left-[54%] w-px bg-gradient-to-b from-[#543718]/22 via-[#7a562c]/08 to-[#543718]/26"
                aria-hidden="true"
              />
              {/* Subtle aged tea-ring & corner water-stain blotches */}
              <div
                className="pointer-events-none absolute -top-6 -right-4 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(78,48,18,0.22)_0%,rgba(94,60,24,0.1)_52%,transparent_76%)]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-8 left-8 h-32 w-36 rounded-full bg-[radial-gradient(circle,rgba(72,44,16,0.24)_0%,rgba(88,54,20,0.1)_54%,transparent_76%)]"
                aria-hidden="true"
              />

            {/* Weathered Woodblock Seigaiha Wave Borders (旧版木刻海水纹上下边饰) */}
            <div
              className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 h-7 sm:h-8 opacity-82"
              aria-hidden="true"
            />
            <div
              className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 h-7 sm:h-8 scale-y-[-1] opacity-82"
              aria-hidden="true"
            />

            {/* Top-Right Miniature Weathered Calligraphy Emblem (夜巡 + 陈旧溪尾朱印) */}
            <div
              className="pointer-events-none absolute top-9 sm:top-11 right-4 sm:right-6 flex items-start gap-1 select-none"
              aria-hidden="true"
            >
              <span
                className="text-xl sm:text-2xl font-semibold leading-none text-[#281b10]/90 drop-shadow-[0_1px_0_rgba(232,214,178,0.42)]"
                style={{
                  writingMode: 'vertical-rl',
                  fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif',
                }}
              >
                夜巡
              </span>
              <span
                className="mt-0.5 inline-flex flex-col items-center border border-[#7c231a]/75 bg-[#82251c]/84 px-[3px] py-1 text-[8px] sm:text-[9px] leading-none text-[#eadbc0]/90"
                style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
              >
                <span>溪</span>
                <span className="mt-[1px]">尾</span>
              </span>
            </div>

            {/* Dynamic Canvas Brush-Calligraphy Colophon Layer (正月十五·夜巡 — 毛笔笔锋停顿与宣纸晕墨) */}
            <canvas
              ref={calligraphyCanvasRef}
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              aria-hidden="true"
            />

            {/* Minimalist, Airy Inner Spread Composition: Twin Distressed Strips (Left) + Aged Charcoal-Ink Hero Title (Center) */}
            <div className="relative z-10 flex h-full w-full items-center justify-center gap-6 sm:gap-9 pl-6 pr-12 sm:pl-9 sm:pr-16 py-11 sm:py-12">
              {/* Left Column: Twin Distressed Mineral-Cinnabar & Aged-Ochre Strips */}
              <div className="flex flex-col items-center justify-center gap-4 sm:gap-5">
                <BrushedInkStrip text={redStrip} tone="cinnabar" />
                <BrushedInkStrip text={ochreStrip} tone="ochre" />
              </div>

              {/* Center-Right Column: Generous Vertical Aged-Ink Hero Brush Calligraphy */}
              <div className="flex items-center justify-center">
                <p
                  className="text-[26px] sm:text-[32px] md:text-[36px] font-semibold leading-none tracking-[0.26em] text-[#24170d]/92 drop-shadow-[0_1px_0_rgba(228,208,172,0.38)] select-none"
                  style={{
                    writingMode: 'vertical-rl',
                    textOrientation: 'upright',
                    fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif',
                  }}
                >
                  {heroTitle}
                </p>
              </div>
            </div>

            {/* Low-opacity aged Xuan-paper fiber & patina overlay unifying ink, borders, and surface wear */}
            <div
              className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-[25] opacity-55"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
      </div>

      {/* Whisper-quiet loading thread ONLY while assets are still fetching (zero overlap with booklet) */}
      {!readyToReveal && (
        <div className="relative z-20 mt-5 flex flex-col items-center gap-2">
          <div className="h-[2px] w-36 sm:w-44 overflow-hidden bg-[#d8c7a3]/22">
            <div
              className="h-full bg-gradient-to-r from-[#b88935] via-[#f0cf84] to-[#c99b44] transition-[width] duration-200"
              style={{ width: `${Math.max(6, loadPct)}%` }}
            />
          </div>
          <span className="text-[11px] tracking-[0.26em] text-[#dfd1b5]/72">
            {isBoot ? `请神入景 · ${loadPct}%` : `启封${redStrip} · ${loadPct}%`}
          </span>
        </div>
      )}
    </div>
  );
}
