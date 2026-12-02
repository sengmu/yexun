import React, { useEffect, useState } from 'react';
import { ChevronLeft, FastForward, Pause, Play } from 'lucide-react';
import { INTERLUDES, InterludeId } from '../game/expandedStory';
import {
  InterludeInkBrushWipe,
  InterludeInkDirector,
  InterludeXuanFallback,
} from './InterludeInkDirector';
import { resolveStoryArtUrl } from './storyArtRegistry';

interface InterludeOverlayProps {
  interludeId: InterludeId;
  panelIdx: number;
  beat?: 0 | 1;
  reducedMotion?: boolean;
  autoPlayStory?: boolean;
  autoPlayDurationSec?: number;
  stageWidth?: number;
  stageHeight?: number;
  isPortraitViewport?: boolean;
  onToggleAutoPlay?: () => void;
  onBeatCue?: (kind: 'cutin' | 'jolt' | 'ember') => void;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
}

const PANEL_CN = ['一', '二', '三', '四'];
const CHAPTER_CN = ['一', '二', '三', '四', '五', '六', '七', '八'];

function resolveInsetPropUrl(src: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}art/${src.replace(/\.png$/i, '.webp')}`;
}

function renderEmphasizedLine(
  text: string,
  emphasisPhrase: string | undefined,
  accentClass: string,
): React.ReactNode {
  if (!emphasisPhrase) return text;
  const idx = text.indexOf(emphasisPhrase);
  if (idx < 0) return text;
  const before = text.slice(0, idx);
  const after = text.slice(idx + emphasisPhrase.length);
  return (
    <>
      {before}
      <span className={`tracking-[0.13em] ${accentClass}`}>{emphasisPhrase}</span>
      {after}
    </>
  );
}

export function InterludeOverlay({
  interludeId,
  panelIdx,
  beat = 0,
  reducedMotion = false,
  autoPlayStory = false,
  autoPlayDurationSec = 3.2,
  stageHeight = 720,
  isPortraitViewport = false,
  onToggleAutoPlay,
  onBeatCue,
  onPrev,
  onNext,
  onSkip,
}: InterludeOverlayProps) {
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const def = INTERLUDES[interludeId];
  const total = def.panels.length;
  const safeIdx = Math.max(0, Math.min(total - 1, panelIdx));
  const panel = def.panels[safeIdx] ?? def.panels[0];
  const isLastPanel = safeIdx >= total - 1;
  const isFinalBeat = isLastPanel && beat === 1;
  const nextChCn = CHAPTER_CN[def.nextChapter - 1] ?? String(def.nextChapter);
  const isTightHeight = !isPortraitViewport && stageHeight < 460;
  const isSpokenQuote = panel.sub.trimStart().startsWith('「');

  const bespokeSrc = resolveStoryArtUrl(panel.storyboardImage);
  const useBespoke = Boolean(bespokeSrc && !failedSrcs[bespokeSrc]);

  const shouldJolt = beat === 1 && Boolean(panel.joltOnBeat) && !reducedMotion;
  const showDiegeticHotspot = beat === 0 && Boolean(panel.interactPrompt && panel.interactPos);
  const showRipple = beat === 1 && Boolean(panel.rippleOnBeat && panel.ripplePos);
  const showEmberBloom = beat === 1 && Boolean(panel.emberBloomOnBeat && panel.interactPos);

  useEffect(() => {
    if (beat !== 1) return;
    if (panel.joltOnBeat) {
      onBeatCue?.('jolt');
    } else if (panel.emberBloomOnBeat) {
      onBeatCue?.('ember');
    } else if (panel.cutinCrop || panel.insetArt) {
      onBeatCue?.('cutin');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interludeId, safeIdx, beat]);

  const accentTheme =
    def.accent === 'celadon'
      ? {
          colophon: 'text-[#9ff2ea]/84',
          colophonLine: 'from-[#7ce8de]/45',
          speaker: 'text-[#9aece4]/90',
          caption: 'text-[#eafbf9]',
          quoteText: 'text-[#b9f7f0]',
          emphasisText: 'text-[#9ef8ef] drop-shadow-[0_0_14px_rgba(124,242,232,0.45)]',
          cutinBorder: 'border-[#7ce8de]/42',
          cutinBg: 'from-[#0d2228]/92 via-[#061018]/94 to-[#030710]/96',
          rippleBorder: 'border-[#8ff5ea]/70 shadow-[0_0_24px_rgba(122,238,227,0.35)]',
          autoBar: 'bg-gradient-to-r from-[#4ea8ad]/70 via-[#84f5ec] to-[#d9fffb]',
          progressBar: 'bg-[#7cf2e8]/75',
        }
      : def.accent === 'vermilion'
        ? {
            colophon: 'text-[#f3b5a7]/86',
            colophonLine: 'from-[#e58974]/48',
            speaker: 'text-[#f6b1a1]/92',
            caption: 'text-[#fbf0ea]',
            quoteText: 'text-[#ffd0c2]',
            emphasisText: 'text-[#ffd49e] drop-shadow-[0_0_14px_rgba(246,160,116,0.48)]',
            cutinBorder: 'border-[#e58974]/46',
            cutinBg: 'from-[#281214]/92 via-[#120b10]/94 to-[#040710]/96',
            rippleBorder: 'border-[#f4a595]/72 shadow-[0_0_24px_rgba(240,139,120,0.38)]',
            autoBar: 'bg-gradient-to-r from-[#b5483a]/75 via-[#f08b78] to-[#ffdcd4]',
            progressBar: 'bg-[#f08b78]/78',
          }
        : {
            colophon: 'text-[#ecd7ac]/84',
            colophonLine: 'from-[#d8b777]/48',
            speaker: 'text-[#f2d28f]/90',
            caption: 'text-[#faf3e6]',
            quoteText: 'text-[#fce3ac]',
            emphasisText: 'text-[#ffe09e] drop-shadow-[0_0_14px_rgba(246,204,116,0.45)]',
            cutinBorder: 'border-[#e0c182]/42',
            cutinBg: 'from-[#21190f]/92 via-[#0e121b]/94 to-[#040710]/96',
            rippleBorder: 'border-[#f5d593]/72 shadow-[0_0_24px_rgba(240,203,131,0.35)]',
            autoBar: 'bg-gradient-to-r from-[#b88f4d]/70 via-[#f0cb83] to-[#fff2cc]',
            progressBar: 'bg-[#e5c27b]/72',
          };

  // Compositor-only 2-beat storyboard camera transform (keeps SVG ink rig 100% locked to painting)
  const baseScale = panel.baseScale ?? 1.08;
  const beatScale = beat === 1 ? baseScale + 0.048 : baseScale;
  const rawShiftX =
    beat === 1
      ? Math.max(-3.2, Math.min(3.2, (50 - panel.beatFocus[0]) * 0.13))
      : Math.max(-1.8, Math.min(1.8, -panel.panX * 36));
  const rawShiftY =
    beat === 1 ? Math.max(-2.4, Math.min(2.4, (50 - panel.beatFocus[1]) * 0.11)) : 0;

  const cameraStyle: React.CSSProperties = reducedMotion
    ? { transform: `scale(${baseScale})` }
    : {
        transform: `translate3d(${rawShiftX.toFixed(2)}%, ${rawShiftY.toFixed(2)}%, 0) scale(${beatScale.toFixed(3)})`,
      };

  const totalSteps = total * 2;
  const currentStep = safeIdx * 2 + (beat + 1);

  return (
    <div
      className={`pointer-events-auto absolute inset-0 z-20 overflow-hidden bg-[#030710] cursor-pointer select-none ${
        shouldJolt ? 'yexun-story-jolt' : ''
      }`}
      onClick={onNext}
      role="region"
      aria-label={`${def.code} ${def.title} 第${PANEL_CN[safeIdx] ?? safeIdx + 1}幕`}
    >
      {/* Full-bleed unfolding water-ink storyboard stage */}
      <div key={`${interludeId}-${safeIdx}`} className="absolute inset-0 overflow-hidden">
        {/* Synchronized Camera Plane: Bespoke Painting + Custom SVG Ink-Wash Motion Rig */}
        <div
          className={`absolute inset-0 will-change-transform ${
            reducedMotion
              ? ''
              : 'transition-transform duration-[820ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
          }`}
          style={cameraStyle}
        >
          <div className={`h-full w-full ${reducedMotion ? '' : 'yexun-interlude-pan-idle'}`}>
            {useBespoke ? (
              <img
                src={bespokeSrc!}
                alt={panel.caption}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (bespokeSrc && !failedSrcs[bespokeSrc]) {
                    setFailedSrcs((prev) => ({ ...prev, [bespokeSrc]: true }));
                  }
                }}
                className={`h-full w-full object-cover object-center transition-[filter] duration-700 ${
                  beat === 1 ? 'brightness-[0.89]' : 'brightness-100'
                }`}
              />
            ) : (
              <InterludeXuanFallback def={def} panel={panel} />
            )}

            {/* Bespoke Per-Panel Water-Ink Brushwork & Spirit Animation Layer */}
            <InterludeInkDirector
              def={def}
              panel={panel}
              panelIdx={safeIdx}
              beat={beat}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        {/* Scene mood ink wash */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: panel.tint }}
          aria-hidden="true"
        />

        {/* Delicate Xuan-paper silk grain & weathered mulberry patina */}
        <div
          className="yexun-xuan-surface pointer-events-none absolute inset-0 opacity-65"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-18"
          aria-hidden="true"
        />
        {/* Whisper-quiet woodblock Seigaiha wave hairline borders framing the handscroll */}
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-10 h-3.5 opacity-22"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-[2px] z-10 h-3.5 rotate-180 opacity-20"
          aria-hidden="true"
        />

        {/* Organic Sumi-Ink Brush Wipe on Panel Turn */}
        <InterludeInkBrushWipe
          interludeId={interludeId}
          panelIdx={safeIdx}
          accent={def.accent}
          reducedMotion={reducedMotion}
        />

        {/* Balanced nocturnal ink mist concentrated at lower narration margin */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(3, 7, 16, 0.25) 0%, rgba(4, 9, 20, 0.04) 34%, rgba(4, 9, 20, 0.18) 68%, rgba(3, 7, 16, 0.80) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_92%_84%_at_50%_46%,transparent_56%,rgba(3,7,16,0.48)_100%)]"
          aria-hidden="true"
        />
      </div>

      {/* Beat 0 Diegetic Story Micro-Interaction Hotspot (倾听共鸣 / 逆拨香灰 / 盯紧铁剪 / 双魂燃灯) */}
      {showDiegeticHotspot && panel.interactPos && (
        <div
          key={`hotspot-${interludeId}-${safeIdx}`}
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${panel.interactPos[0]}%`, top: `${panel.interactPos[1]}%` }}
          aria-hidden="true"
        >
          <div className="relative flex items-center justify-center">
            {!reducedMotion && (
              <>
                <span className="yexun-hotspot-pulse absolute h-14 w-14 rounded-full border border-[#f5d593]/75" />
                <span
                  className="yexun-hotspot-pulse absolute h-14 w-14 rounded-full border border-[#f5d593]/45"
                  style={{ animationDelay: '750ms' }}
                />
              </>
            )}
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#fce2a6]/85 bg-[#08101c]/55 shadow-[0_0_20px_rgba(246,204,116,0.5)]">
              <span className="h-2 w-2 rounded-full bg-[#ffe6ad] shadow-[0_0_10px_#ffe6ad]" />
            </span>
            <span className="absolute left-full ml-2.5 whitespace-nowrap text-xs tracking-[0.22em] text-[#fce6b4] drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)]">
              {panel.interactPrompt}
            </span>
          </div>
        </div>
      )}

      {/* Beat 1 Concentric Sound-Wave Ripples (纸轿共鸣 / 隔空接力西巷锣) */}
      {showRipple && panel.ripplePos && !reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
          {[0, 300, 600].map((delay) => (
            <span
              key={delay}
              className={`yexun-sound-ripple absolute h-28 w-28 rounded-full border ${accentTheme.rippleBorder}`}
              style={{
                left: `${panel.ripplePos![0]}%`,
                top: `${panel.ripplePos![1]}%`,
                animationDelay: `${delay}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Beat 1 Warm Spirit / Incense Ember Bloom */}
      {showEmberBloom && panel.interactPos && (
        <div
          className={`pointer-events-none absolute z-10 h-60 w-60 rounded-full ${
            def.accent === 'vermilion'
              ? 'bg-[radial-gradient(circle,rgba(128,244,234,0.45)_0%,rgba(245,156,92,0.34)_45%,transparent_74%)]'
              : 'bg-[radial-gradient(circle,rgba(255,222,138,0.55)_0%,rgba(120,232,222,0.22)_46%,transparent_74%)]'
          } ${reducedMotion ? '-translate-x-1/2 -translate-y-1/2 opacity-50' : 'yexun-ember-bloom'}`}
          style={{ left: `${panel.interactPos[0]}%`, top: `${panel.interactPos[1]}%` }}
          aria-hidden="true"
        />
      )}

      {/* Beat 1 Editorial Close-Up Cut-In Strip (Zoomed Bespoke Ink Detail, Zero Stage Backdrop Fallback) */}
      {beat === 1 && (useBespoke && panel.cutinCrop ? true : Boolean(panel.insetArt)) && (
        <aside
          key={`cutin-${interludeId}-${safeIdx}`}
          className={`pointer-events-none absolute z-10 flex items-start gap-2.5 ${
            isPortraitViewport
              ? 'left-1/2 top-[13%] -translate-x-1/2 flex-col items-center'
              : isTightHeight
                ? 'right-[5%] top-[13%]'
                : 'right-[6%] top-[12%]'
          } ${reducedMotion ? '' : 'yexun-cutin-slice'}`}
          aria-hidden="true"
        >
          {!isPortraitViewport && panel.stamp && (
            <span
              className={`mt-1 text-[11px] tracking-[0.26em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)] ${accentTheme.colophon}`}
              style={{ writingMode: 'vertical-rl' }}
            >
              {panel.stamp}
            </span>
          )}

          {useBespoke && panel.cutinCrop ? (
            <div
              className={`relative overflow-hidden bg-[#040811] ring-[6px] ring-[#030710]/92 shadow-[0_18px_48px_rgba(2,5,12,0.9)] border ${accentTheme.cutinBorder} ${
                isPortraitViewport
                  ? 'h-32 w-[72vw] max-w-[320px]'
                  : isTightHeight
                    ? 'h-[45cqh] w-[24cqw] max-w-[210px]'
                    : 'h-[44cqh] w-[22cqw] max-w-[270px] min-w-[165px]'
              }`}
            >
              <img
                src={bespokeSrc!}
                alt=""
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${
                  reducedMotion ? 'scale-[1.7]' : 'yexun-cutin-zoom'
                }`}
                style={{ objectPosition: panel.cutinCrop }}
              />
              <div className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-28" />
              <div className="pointer-events-none absolute inset-1 border border-[#d8b777]/22" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_90%_at_50%_50%,transparent_55%,rgba(3,7,16,0.58)_100%)]" />
            </div>
          ) : (
            panel.insetArt && (
              <div
                className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-b ring-[6px] ring-[#030710]/92 shadow-[0_18px_48px_rgba(2,5,12,0.9)] border ${accentTheme.cutinBorder} ${accentTheme.cutinBg} ${
                  isPortraitViewport
                    ? 'h-36 w-36 p-3'
                    : isTightHeight
                      ? 'h-[45cqh] w-[20cqw] max-w-[170px] p-2.5'
                      : 'h-[44cqh] w-[20cqw] max-w-[230px] min-w-[148px] p-4'
                }`}
              >
                <div className="yexun-xuan-surface pointer-events-none absolute inset-0 opacity-45" />
                <img
                  src={resolveInsetPropUrl(panel.insetArt)}
                  alt={panel.speaker ?? panel.stamp}
                  referrerPolicy="no-referrer"
                  className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.92)]"
                />
                <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#030710]/65 via-transparent to-[#030710]/30" />
              </div>
            )
          )}

          {isPortraitViewport && panel.stamp && (
            <span
              className={`text-[11px] tracking-[0.28em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)] ${accentTheme.colophon}`}
            >
              — {panel.stamp} —
            </span>
          )}
        </aside>
      )}

      {/* Traditional vertical calligraphy inscription (题跋) in upper-left margin */}
      <div
        key={`colophon-${interludeId}-${safeIdx}`}
        className={`pointer-events-none absolute z-10 flex items-start gap-2 ${
          isPortraitViewport
            ? 'left-4 top-[max(16px,env(safe-area-inset-top))]'
            : isTightHeight
              ? 'left-5 top-4'
              : 'left-7 top-6'
        } ${reducedMotion ? '' : 'yexun-reveal'}`}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-1.5">
          <span
            className="flex h-6 w-5 items-center justify-center border border-[#e3786a]/65 bg-[#96221b]/88 text-[9px] font-semibold leading-none text-[#fdf0e8] shadow-[0_2px_10px_rgba(148,26,20,0.48)] -rotate-[2deg]"
            style={{ writingMode: 'vertical-rl' }}
          >
            夜巡
          </span>
          <span
            className={`tracking-[0.28em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.95)] ${accentTheme.colophon} ${
              isTightHeight ? 'text-xs' : 'text-[13px] sm:text-sm'
            }`}
            style={{ writingMode: 'vertical-rl' }}
          >
            {def.title}
          </span>
        </div>
        <span
          className={`mt-1 h-10 w-px bg-gradient-to-b ${accentTheme.colophonLine} to-transparent`}
        />
        <span
          className="text-[10px] tracking-[0.22em] text-[#b9cad9]/62 drop-shadow-[0_1px_6px_rgba(2,5,12,0.95)]"
          style={{ writingMode: 'vertical-rl' }}
        >
          {def.code}
        </span>
      </div>

      {/* Whisper-quiet unboxed utility links in upper-right margin */}
      <div
        className={`absolute z-20 flex items-center gap-3.5 ${
          isPortraitViewport
            ? 'right-3 top-[max(10px,env(safe-area-inset-top))]'
            : isTightHeight
              ? 'right-4 top-2.5'
              : 'right-6 top-4'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {onToggleAutoPlay && (
          <button
            type="button"
            onClick={onToggleAutoPlay}
            className={`flex min-h-[34px] items-center gap-1 px-1.5 text-xs tracking-[0.14em] transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer drop-shadow-[0_2px_8px_rgba(2,5,12,0.95)] ${
              autoPlayStory
                ? 'text-[#f8d892] opacity-90 hover:opacity-100'
                : 'text-[#d4e1ec] opacity-55 hover:opacity-95'
            }`}
            title="开启或暂停自动演播"
          >
            {autoPlayStory ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoPlayStory ? '暂停' : '自动'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onSkip}
          className="flex min-h-[34px] items-center gap-1 px-1.5 text-xs tracking-[0.14em] text-[#d4e1ec] opacity-55 transition-opacity duration-200 hover:text-[#ffe19c] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer drop-shadow-[0_2px_8px_rgba(2,5,12,0.95)]"
          title={`略过过场，直接进入第${nextChCn}章 (Esc)`}
        >
          <span>略过</span>
          <FastForward className="h-3 w-3" />
        </button>
      </div>

      {/* Whisper-quiet left-edge back affordance */}
      {(safeIdx > 0 || beat === 1) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          aria-label="上一拍"
          title="回看上一拍"
          className="absolute left-2 top-1/2 z-20 flex h-11 w-9 -translate-y-1/2 items-center justify-center text-[#d7e2ec] opacity-30 transition-opacity duration-200 hover:text-[#ffe19c] hover:opacity-90 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5 drop-shadow-[0_2px_8px_rgba(2,5,12,0.95)]" />
        </button>
      )}

      {/* Floating 2-Beat Calligraphic Narration over the Lower Ink Mist (Zero Box) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center text-center ${
          isPortraitViewport
            ? 'px-6 pb-[max(26px,env(safe-area-inset-bottom))]'
            : isTightHeight
              ? 'px-10 pb-5'
              : 'px-14 pb-8 md:pb-10'
        }`}
      >
        <div className="max-w-[840px]">
          {panel.speaker && (
            <p
              key={`spk-${interludeId}-${safeIdx}`}
              className={`mb-1.5 text-[11px] sm:text-xs tracking-[0.24em] drop-shadow-[0_2px_8px_rgba(2,5,12,0.95)] ${accentTheme.speaker} ${
                reducedMotion ? '' : 'yexun-reveal'
              }`}
            >
              {panel.speaker}
            </p>
          )}

          {/* Beat 0: Establishing narration */}
          <p
            key={`cap-${interludeId}-${safeIdx}`}
            className={`font-normal leading-snug tracking-[0.08em] transition-opacity duration-500 drop-shadow-[0_2px_14px_rgba(2,5,12,0.98)] ${
              accentTheme.caption
            } ${beat === 1 ? 'opacity-72' : 'opacity-100'} ${reducedMotion ? '' : 'yexun-reveal'}`}
            style={{
              fontSize: isPortraitViewport
                ? 'clamp(15.5px, 4.2vw, 19.5px)'
                : isTightHeight
                  ? 'clamp(13px, 3.6cqh, 16.5px)'
                  : 'clamp(16px, 2.85cqh, 22px)',
              ...(reducedMotion ? {} : { animationDelay: '70ms' }),
            }}
          >
            {panel.caption}
          </p>

          {/* Beat 1: Suspense whisper / character voice punchline */}
          {beat === 1 && (
            <p
              key={`sub-${interludeId}-${safeIdx}`}
              className={`mt-2.5 leading-relaxed drop-shadow-[0_2px_14px_rgba(2,5,12,0.98)] ${
                isSpokenQuote
                  ? `tracking-[0.08em] ${accentTheme.quoteText}`
                  : 'tracking-[0.05em] text-[#dce7f1]'
              } ${reducedMotion ? '' : 'yexun-reveal'}`}
              style={{
                fontSize: isPortraitViewport
                  ? 'clamp(13.5px, 3.7vw, 16px)'
                  : isTightHeight
                    ? 'clamp(11.5px, 3.1cqh, 14px)'
                    : 'clamp(14px, 2.35cqh, 17.5px)',
                ...(reducedMotion ? {} : { animationDelay: '100ms' }),
              }}
            >
              {renderEmphasizedLine(panel.sub, panel.emphasisPhrase, accentTheme.emphasisText)}
            </p>
          )}

          <div
            key={`cue-${interludeId}-${safeIdx}-${beat}`}
            className={`mt-3.5 flex items-center justify-center gap-2 text-[11px] tracking-[0.22em] ${
              isFinalBeat || showDiegeticHotspot
                ? 'text-[#f3d494]/92'
                : 'text-[#b7c8d8]/52'
            } ${reducedMotion ? '' : 'yexun-reveal'}`}
            style={reducedMotion ? undefined : { animationDelay: '340ms' }}
          >
            <span
              className={`h-px w-5 ${
                isFinalBeat || showDiegeticHotspot ? 'bg-[#e6c278]/65' : 'bg-[#9db2c6]/30'
              }`}
              aria-hidden="true"
            />
            <span>
              {isFinalBeat
                ? `轻点画卷 · 进入第${nextChCn}章`
                : showDiegeticHotspot
                  ? `轻点 · ${panel.interactPrompt}`
                  : `${PANEL_CN[safeIdx] ?? safeIdx + 1} / 四`}
            </span>
            <span
              className={`h-px w-5 ${
                isFinalBeat || showDiegeticHotspot ? 'bg-[#e6c278]/65' : 'bg-[#9db2c6]/30'
              }`}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Hair-thin bottom incense filament */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2px] bg-[#0a1220]/70"
        aria-hidden="true"
      >
        {autoPlayStory ? (
          <div
            key={`auto-${interludeId}-${safeIdx}-${beat}-${autoPlayDurationSec}`}
            className={`h-full w-full ${accentTheme.autoBar} ${
              reducedMotion ? '' : 'yexun-autoplay-bar'
            }`}
            style={
              reducedMotion ? undefined : { animationDuration: `${autoPlayDurationSec}s` }
            }
          />
        ) : (
          <div
            className={`h-full transition-transform duration-500 ease-out origin-left ${accentTheme.progressBar}`}
            style={{ transform: `scaleX(${currentStep / totalSteps})` }}
          />
        )}
      </div>
    </div>
  );
}
