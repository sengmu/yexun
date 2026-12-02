import React, { useEffect, useState } from 'react';
import { ChevronLeft, FastForward, Pause, Play } from 'lucide-react';
import { OPENING_PANELS } from '../game/codex';
import { resolveStoryArtUrl } from './storyArtRegistry';

interface OpeningOverlayProps {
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

const PANEL_CN = ['一', '二', '三', '四', '五'];

function resolveFallbackArt(image: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}art/${image.replace(/\.png$/i, '.webp')}`;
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
      <span className={`tracking-[0.14em] ${accentClass}`}>{emphasisPhrase}</span>
      {after}
    </>
  );
}

export function OpeningOverlay({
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
}: OpeningOverlayProps) {
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const total = OPENING_PANELS.length;
  const safeIdx = Math.max(0, Math.min(total - 1, panelIdx));
  const panel = OPENING_PANELS[safeIdx] ?? OPENING_PANELS[0];
  const isLastPanel = safeIdx >= total - 1;
  const isFinalBeat = isLastPanel && beat === 1;
  const isSpiritPanel = safeIdx === 3;
  const isTightHeight = !isPortraitViewport && stageHeight < 460;

  const primarySrc = resolveStoryArtUrl(panel.storyboardImage);
  const activeSrc =
    primarySrc && !failedSrcs[primarySrc] ? primarySrc : resolveFallbackArt(panel.image);

  const showJolt = beat === 1 && panel.joltOnBeat && !reducedMotion;
  const showRipple = beat === 1 && panel.rippleOnBeat && panel.ripplePos;
  const showEmberBloom = beat === 1 && panel.emberBloomOnBeat && panel.interactPos;
  const showDiegeticHotspot = beat === 0 && panel.interactPrompt && panel.interactPos;
  const totalSteps = total * 2;
  const currentStep = safeIdx * 2 + (beat + 1);

  useEffect(() => {
    if (beat !== 1) return;
    if (panel.joltOnBeat) {
      onBeatCue?.('jolt');
    } else if (panel.emberBloomOnBeat) {
      onBeatCue?.('ember');
    } else if (panel.cutinCrop) {
      onBeatCue?.('cutin');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIdx, beat]);

  return (
    <div
      className={`pointer-events-auto absolute inset-0 z-20 overflow-hidden bg-[#030710] cursor-pointer select-none ${
        showJolt ? 'yexun-story-jolt' : ''
      }`}
      onClick={onNext}
      role="region"
      aria-label={`序幕画卷第${PANEL_CN[safeIdx] ?? safeIdx + 1}幕`}
    >
      {/* Full-bleed unfolding ink painting scroll */}
      <div key={safeIdx} className="absolute inset-0 overflow-hidden">
        <img
          src={activeSrc}
          alt={panel.text}
          referrerPolicy="no-referrer"
          onError={() => {
            if (primarySrc && !failedSrcs[primarySrc]) {
              setFailedSrcs((prev) => ({ ...prev, [primarySrc]: true }));
            }
          }}
          className={`h-full w-full object-cover object-center transition-[filter] duration-700 ${
            reducedMotion ? 'scale-[1.07]' : 'yexun-scroll-drift'
          } ${beat === 1 ? 'brightness-[0.92]' : 'brightness-100'}`}
        />

        {/* Delicate Xuan-paper silk grain & weathered mulberry patina */}
        <div
          className="yexun-xuan-surface pointer-events-none absolute inset-0 opacity-65"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 opacity-16"
          aria-hidden="true"
        />
        {/* Whisper-quiet woodblock Seigaiha wave hairline borders framing the opening scroll */}
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-10 h-3.5 opacity-22"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-[2px] z-10 h-3.5 rotate-180 opacity-20"
          aria-hidden="true"
        />

        {/* Soft right-to-left ink-scroll unveil on panel change (resting opacity 0 so it never blocks half the artwork) */}
        {!reducedMotion && (
          <div
            className="yexun-scroll-unveil pointer-events-none absolute inset-0 bg-gradient-to-r from-[#030710]/72 via-[#050b16]/26 to-transparent"
            aria-hidden="true"
          />
        )}

        {/* Balanced nocturnal ink mist anchored softly at the bottom caption zone while keeping the full illustration clear */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(3, 7, 16, 0.24) 0%, rgba(4, 9, 20, 0.03) 32%, rgba(4, 9, 20, 0.16) 68%, rgba(3, 7, 16, 0.78) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_92%_84%_at_50%_46%,transparent_58%,rgba(3,7,16,0.46)_100%)]"
          aria-hidden="true"
        />
      </div>

      {/* Beat 0 Diegetic Story Micro-Interaction Hotspot (e.g., 轻拉主绳 / 轻触续香) */}
      {showDiegeticHotspot && panel.interactPos && (
        <div
          key={`hotspot-${safeIdx}`}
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

      {/* Beat 1 Concentric Sound-Wave Ripples (Panel 3: 远处轿铃) */}
      {showRipple && panel.ripplePos && !reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
          {[0, 320, 640].map((delay) => (
            <span
              key={delay}
              className="yexun-sound-ripple absolute h-28 w-28 rounded-full border border-[#8ff5ea]/70 shadow-[0_0_24px_rgba(122,238,227,0.35)]"
              style={{
                left: `${panel.ripplePos![0]}%`,
                top: `${panel.ripplePos![1]}%`,
                animationDelay: `${delay}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Beat 1 Warm Ember Bloom (Panel 5: 轻触续香) */}
      {showEmberBloom && panel.interactPos && (
        <div
          className={`pointer-events-none absolute z-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(255,212,130,0.55)_0%,rgba(235,146,66,0.24)_45%,transparent_74%)] ${
            reducedMotion ? '-translate-x-1/2 -translate-y-1/2 opacity-50' : 'yexun-ember-bloom'
          }`}
          style={{ left: `${panel.interactPos[0]}%`, top: `${panel.interactPos[1]}%` }}
          aria-hidden="true"
        />
      )}

      {/* Beat 1 Editorial Close-Up Cut-In Strip (《乌合之众》动态特写分镜格, Ink Gutter, Zero UI Box) */}
      {beat === 1 && panel.cutinCrop && (
        <aside
          key={`cutin-${safeIdx}`}
          className={`pointer-events-none absolute z-10 flex items-start gap-2.5 ${
            isPortraitViewport
              ? 'left-1/2 top-[13%] -translate-x-1/2 flex-col items-center'
              : isTightHeight
                ? 'right-[5%] top-[14%]'
                : 'right-[6%] top-[13%]'
          } ${reducedMotion ? '' : 'yexun-cutin-slice'}`}
          aria-hidden="true"
        >
          {!isPortraitViewport && panel.cutinLabel && (
            <span
              className={`mt-1 text-[11px] tracking-[0.26em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)] ${
                isSpiritPanel ? 'text-[#9cf2ea]/88' : 'text-[#f2d69b]/88'
              }`}
              style={{ writingMode: 'vertical-rl' }}
            >
              {panel.cutinLabel}
            </span>
          )}
          <div
            className={`relative overflow-hidden bg-[#040811] ring-[6px] ring-[#030710]/92 shadow-[0_18px_48px_rgba(2,5,12,0.9)] border ${
              isSpiritPanel ? 'border-[#7ce8de]/40' : 'border-[#e0c182]/38'
            } ${
              isPortraitViewport
                ? 'h-32 w-[72vw] max-w-[320px]'
                : isTightHeight
                  ? 'h-[46cqh] w-[24cqw] max-w-[210px]'
                  : 'h-[44cqh] w-[22cqw] max-w-[270px] min-w-[165px]'
            }`}
          >
            <img
              src={activeSrc}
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
          {isPortraitViewport && panel.cutinLabel && (
            <span
              className={`text-[11px] tracking-[0.28em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)] ${
                isSpiritPanel ? 'text-[#9cf2ea]/88' : 'text-[#f2d69b]/88'
              }`}
            >
              — {panel.cutinLabel} —
            </span>
          )}
        </aside>
      )}

      {/* Traditional vertical calligraphy inscription (题跋) tucked quietly in upper-left margin */}
      {panel.shotTitle && (
        <div
          key={`colophon-${safeIdx}`}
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
              className={`tracking-[0.28em] drop-shadow-[0_2px_10px_rgba(2,5,12,0.95)] ${
                isSpiritPanel ? 'text-[#9ff2ea]/84' : 'text-[#ecd7ac]/84'
              } ${isTightHeight ? 'text-xs' : 'text-[13px] sm:text-sm'}`}
              style={{ writingMode: 'vertical-rl' }}
            >
              {panel.shotTitle}
            </span>
          </div>
          <span
            className={`mt-1 h-10 w-px ${
              isSpiritPanel
                ? 'bg-gradient-to-b from-[#7ce8de]/45 to-transparent'
                : 'bg-gradient-to-b from-[#d8b777]/48 to-transparent'
            }`}
          />
          <span
            className="text-[10px] tracking-[0.22em] text-[#b9cad9]/62 drop-shadow-[0_1px_6px_rgba(2,5,12,0.95)]"
            style={{ writingMode: 'vertical-rl' }}
          >
            卷首之{PANEL_CN[safeIdx] ?? safeIdx + 1}
          </span>
        </div>
      )}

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
          title="略过序幕 (Esc)"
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
          {/* Beat 0: Primary establishing line (gently recedes slightly when Beat 1 punchline arrives) */}
          <p
            key={`lead-${safeIdx}`}
            className={`font-normal leading-snug tracking-[0.1em] transition-opacity duration-500 drop-shadow-[0_2px_14px_rgba(2,5,12,0.98)] ${
              isSpiritPanel ? 'text-[#d2faf5]' : 'text-[#faf3e6]'
            } ${beat === 1 ? 'opacity-72' : 'opacity-100'} ${reducedMotion ? '' : 'yexun-reveal'}`}
            style={{
              fontSize: isPortraitViewport
                ? 'clamp(16px, 4.4vw, 21px)'
                : isTightHeight
                  ? 'clamp(13.5px, 3.8cqh, 17px)'
                  : 'clamp(17px, 3.1cqh, 24px)',
            }}
          >
            {panel.text}
          </p>

          {/* Beat 1: Turning-point line with dramatic breathing emphasis */}
          {beat === 1 && (
            <p
              key={`beat1-${safeIdx}`}
              className={`mt-2.5 leading-relaxed tracking-[0.06em] text-[#dce7f1] drop-shadow-[0_2px_14px_rgba(2,5,12,0.98)] ${
                reducedMotion ? '' : 'yexun-reveal'
              }`}
              style={{
                fontSize: isPortraitViewport
                  ? 'clamp(14px, 3.8vw, 17px)'
                  : isTightHeight
                    ? 'clamp(12px, 3.3cqh, 14.5px)'
                    : 'clamp(14.5px, 2.5cqh, 18.5px)',
                ...(reducedMotion ? {} : { animationDelay: '90ms' }),
              }}
            >
              {renderEmphasizedLine(
                panel.subtext,
                panel.emphasisPhrase,
                isSpiritPanel
                  ? 'text-[#9cf7ee] drop-shadow-[0_0_14px_rgba(124,242,232,0.45)]'
                  : 'text-[#ffe09e] drop-shadow-[0_0_14px_rgba(246,204,116,0.42)]',
              )}
            </p>
          )}

          {/* Subtle storytelling continuation cue */}
          <div
            key={`cue-${safeIdx}-${beat}`}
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
                ? '轻点画卷 · 点香入夜'
                : showDiegeticHotspot
                  ? `轻点 · ${panel.interactPrompt}`
                  : `${PANEL_CN[safeIdx] ?? safeIdx + 1} / 五`}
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
            key={`auto-${safeIdx}-${beat}-${autoPlayDurationSec}`}
            className={`h-full w-full ${
              isSpiritPanel
                ? 'bg-gradient-to-r from-[#4ea8ad]/70 via-[#84f5ec] to-[#d9fffb]'
                : 'bg-gradient-to-r from-[#b88f4d]/70 via-[#f0cb83] to-[#fff2cc]'
            } ${reducedMotion ? '' : 'yexun-autoplay-bar'}`}
            style={
              reducedMotion ? undefined : { animationDuration: `${autoPlayDurationSec}s` }
            }
          />
        ) : (
          <div
            className={`h-full transition-transform duration-500 ease-out origin-left ${
              isSpiritPanel ? 'bg-[#7cf2e8]/75' : 'bg-[#e5c27b]/72'
            }`}
            style={{ transform: `scaleX(${currentStep / totalSteps})` }}
          />
        )}
      </div>
    </div>
  );
}
