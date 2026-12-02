import React from 'react';
import {
  BookOpen,
  Camera,
  Home,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AutoPlayPace, FontScale, FxQuality, TextSpeed } from '../game/engine';
import { PWAInstallButton } from './PWAInstallButton';
import { handleCandlelightMove, XuanCornerMount } from './XuanOrnaments';

interface PauseSettingsModalProps {
  open: boolean;
  volMus: number;
  volAmb: number;
  volFx: number;
  volMute: boolean;
  dialogueVoice: boolean;
  textSpeed: TextSpeed;
  textAppearSpeed: number;
  autoPlayStory: boolean;
  autoPlayPace: AutoPlayPace;
  fontScale: FontScale;
  fxQuality: FxQuality;
  reducedMotion: boolean;
  hapticsEnabled: boolean;
  highContrastSpirit: boolean;
  postcardNotice?: string | null;
  onResume: () => void;
  onRestartChapter: () => void;
  onReturnTitle: () => void;
  onOpenArchive: () => void;
  onCapturePostcard: () => void;
  onMusChange: (val: number) => void;
  onAmbChange: (val: number) => void;
  onFxChange: (val: number) => void;
  onToggleMute: () => void;
  onDialogueVoiceChange: (val: boolean) => void;
  onTextSpeedChange: (val: TextSpeed) => void;
  onTextAppearSpeedChange: (cps: number) => void;
  onAutoPlayStoryChange: (val: boolean) => void;
  onAutoPlayPaceChange: (val: AutoPlayPace) => void;
  onFontScaleChange: (val: FontScale) => void;
  onFxQualityChange: (val: FxQuality) => void;
  onReducedMotionChange: (val: boolean) => void;
  onHapticsChange: (val: boolean) => void;
  onHighContrastChange: (val: boolean) => void;
}

export function PauseSettingsModal({
  open,
  volMus,
  volAmb,
  volFx,
  volMute,
  dialogueVoice,
  textSpeed,
  textAppearSpeed,
  autoPlayStory,
  autoPlayPace,
  fontScale,
  fxQuality,
  reducedMotion,
  hapticsEnabled,
  highContrastSpirit,
  postcardNotice,
  onResume,
  onRestartChapter,
  onReturnTitle,
  onOpenArchive,
  onCapturePostcard,
  onMusChange,
  onAmbChange,
  onFxChange,
  onToggleMute,
  onDialogueVoiceChange,
  onTextSpeedChange,
  onTextAppearSpeedChange,
  onAutoPlayStoryChange,
  onAutoPlayPaceChange,
  onFontScaleChange,
  onFxQualityChange,
  onReducedMotionChange,
  onHapticsChange,
  onHighContrastChange,
}: PauseSettingsModalProps) {
  if (!open) return null;

  const speedOptions: Array<{ value: TextSpeed; label: string }> = [
    { value: 'immersive', label: '沉浸慢读' },
    { value: 'slow', label: '慢速' },
    { value: 'normal', label: '正常' },
    { value: 'instant', label: '即刻' },
  ];

  const fontOptions: Array<{ value: FontScale; label: string }> = [
    { value: 'normal', label: '标准' },
    { value: 'large', label: '大字' },
  ];

  const fxOptions: Array<{ value: FxQuality; label: string }> = [
    { value: 'low', label: '精简' },
    { value: 'medium', label: '标准' },
    { value: 'high', label: '丰富' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050c]/78 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] sm:p-5 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="暂停与设置"
      onClick={onResume}
    >
      <div
        className={`yexun-xuan-surface relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden border border-[#c9a86a]/65 bg-gradient-to-b from-[#1a1510]/96 via-[#111520]/97 to-[#090f1a]/98 shadow-[0_32px_80px_rgba(2,5,12,0.9),inset_0_1px_0_rgba(255,242,210,0.14)] backdrop-blur-md backdrop-saturate-150 ${
          reducedMotion ? '' : 'yexun-modal-reveal'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-0 h-3.5 opacity-28"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 z-0 h-3.5 rotate-180 opacity-28"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-0 opacity-26"
          aria-hidden="true"
        />
        {/* Classical double-line Xuan scroll corner mountings */}
        <XuanCornerMount insetClass="inset-1.5" variant="panel" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c9a86a]/28 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <svg
              viewBox="0 0 36 36"
              className="h-7 w-7 shrink-0 -rotate-[2deg] drop-shadow-[0_2px_8px_rgba(148,28,22,0.45)]"
              aria-hidden="true"
            >
              <path
                d="M3.6 3.0 L16.2 2.5 L17.6 3.6 L32.6 3.2 L33.2 16.0 L32.4 17.5 L33.0 32.8 L18.5 33.4 L17.0 32.3 L3.2 33.0 L2.7 19.6 L3.5 18.0 Z"
                fill="#a3231c"
                fillOpacity="0.93"
                stroke="#e67365"
                strokeOpacity="0.72"
                strokeWidth="0.95"
              />
              <path
                d="M6.2 6.4 H15.2 M19.0 6.2 H29.8 V19.0 M29.6 22.6 V29.8 H17.0 M13.4 29.9 H6.4 V12.6 M6.4 9.2 V6.4"
                fill="none"
                stroke="#f9e6dc"
                strokeOpacity="0.76"
                strokeWidth="1.05"
              />
              <text
                x="18"
                y="23.4"
                textAnchor="middle"
                fill="#fdf1ea"
                fontSize="16"
                fontWeight="600"
                style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
              >
                歇
              </text>
            </svg>
            <h2 className="text-lg font-medium tracking-[0.25em] text-[#f4ead6]">暂 停</h2>
            <span className="text-xs text-[#9eb2c4]">香期已暂停 · 设置即时保存</span>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="flex h-9 w-9 items-center justify-center border border-transparent text-[#a3b3c4] transition-colors hover:border-[#c9a86a]/35 hover:bg-white/5 hover:text-[#fff2d6] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            aria-label="继续游戏"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="yexun-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm text-[#e4dfd4]">
          {/* Primary Game Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={onResume}
              onPointerMove={(e) => handleCandlelightMove(e, reducedMotion)}
              className="yexun-cta yexun-candle-glow group relative flex min-h-[42px] items-center justify-center gap-1.5 overflow-hidden border border-[#dec082]/75 bg-gradient-to-b from-[#2b2012]/90 to-[#16110b]/94 px-3 py-2 text-sm font-medium tracking-[0.12em] text-[#fce4ae] shadow-[0_8px_20px_rgba(2,6,14,0.58),inset_0_1px_0_rgba(255,240,204,0.16)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#f5d99d] hover:text-[#fff6dc] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            >
              {!reducedMotion && (
                <>
                  <span
                    className="yexun-candle-spot pointer-events-none absolute inset-0"
                    aria-hidden="true"
                  />
                  <span
                    className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff3cf]/34 to-transparent opacity-0"
                    aria-hidden="true"
                  />
                </>
              )}
              <Play className="relative h-3.5 w-3.5 text-[#f2cb79]" />
              <span className="relative">继续夜巡</span>
            </button>
            <button
              type="button"
              onClick={onRestartChapter}
              className="flex min-h-[42px] items-center justify-center gap-1.5 border border-[#c9a86a]/42 bg-[#111826]/85 px-3 py-2 text-sm tracking-[0.08em] text-[#e8e2d5] transition-colors hover:border-[#e6c786] hover:bg-[#192336] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#e6c278]" />
              <span>重开本章</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex min-h-[42px] items-center justify-center gap-1.5 border border-white/15 bg-[#0a101b]/82 px-3 py-2 text-sm tracking-[0.08em] text-[#c3d2e0] transition-colors hover:border-[#c9a86a]/45 hover:bg-white/[0.04] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-[#9eb2c4]" />
              <span>返回标题</span>
            </button>
          </div>

          {/* Audio Controls */}
          <section className="space-y-3 border-t border-[#c9a86a]/22 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium tracking-[0.16em] text-[#e0c182]">听觉音量</h3>
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex min-h-[34px] items-center gap-1.5 border px-3 py-1 text-xs tracking-[0.06em] transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                  volMute
                    ? 'border-[#e8796c]/65 bg-[#2a1216]/90 text-[#ffb0a6]'
                    : 'border-[#c9a86a]/38 bg-[#0c1422]/85 text-[#d7f5f0] hover:border-[#e2c282]/75'
                }`}
              >
                {volMute ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#8adfd8]" />}
                <span>{volMute ? '已静音' : '声音开启'}</span>
              </button>
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs text-[#d1dce6]">配乐</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volMus * 100)}
                  onChange={(e) => onMusChange(Number(e.target.value) / 100)}
                  className="yexun-slider flex-1 cursor-pointer"
                />
                <span className="w-10 shrink-0 text-right text-xs text-[#d6be8e] tabular-nums">
                  {Math.round(volMus * 100)}%
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs text-[#d1dce6]">环境音</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volAmb * 100)}
                  onChange={(e) => onAmbChange(Number(e.target.value) / 100)}
                  className="yexun-slider flex-1 cursor-pointer"
                />
                <span className="w-10 shrink-0 text-right text-xs text-[#d6be8e] tabular-nums">
                  {Math.round(volAmb * 100)}%
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs text-[#d1dce6]">效果音</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volFx * 100)}
                  onChange={(e) => onFxChange(Number(e.target.value) / 100)}
                  className="yexun-slider flex-1 cursor-pointer"
                />
                <span className="w-10 shrink-0 text-right text-xs text-[#d6be8e] tabular-nums">
                  {Math.round(volFx * 100)}%
                </span>
              </label>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <div className="text-xs text-[#e4dfd4]">人物对白句读微声</div>
                  <div className="text-[11px] text-[#8fa3b8]">按人物音色与标点抑扬同步木鱼、竹节微韵</div>
                </div>
                <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => onDialogueVoiceChange(true)}
                    className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      dialogueVoice
                        ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    开启
                  </button>
                  <button
                    type="button"
                    onClick={() => onDialogueVoiceChange(false)}
                    className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      !dialogueVoice
                        ? 'border-[#7ae8dd]/55 bg-[#0e2632]/90 text-[#a8eeeb]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    轻简
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Presentation & Readability Settings */}
          <section className="space-y-3.5 border-t border-[#c9a86a]/22 pt-4">
            <h3 className="text-xs font-medium tracking-[0.16em] text-[#e0c182]">演出与阅读偏好</h3>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-[#e4dfd4]">对白显现模式</div>
                  <div className="text-[11px] text-[#8fa3b8]">
                    {textSpeed === 'immersive'
                      ? '标点气口停顿、逐字墨晕与低沉木鱼音律同步'
                      : textSpeed === 'instant'
                        ? '整句即刻呈现，关闭逐字敲击声'
                        : '打字音效频率与出字节奏动态加权匹配'}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                  {speedOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onTextSpeedChange(opt.value)}
                      className={`min-h-[32px] border px-2.5 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                        textSpeed === opt.value
                          ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                          : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {textSpeed !== 'instant' && (
                <label className="flex items-center gap-3 border border-[#c9a86a]/20 bg-[#070c16]/80 px-3 py-2.5">
                  <span className="shrink-0 text-[11px] text-[#9eb2c4]">出字频率微调</span>
                  <input
                    type="range"
                    min={8}
                    max={64}
                    step={2}
                    value={Math.max(8, Math.min(64, textAppearSpeed || 14))}
                    onChange={(e) => onTextAppearSpeedChange(Number(e.target.value))}
                    className="yexun-slider flex-1 cursor-pointer"
                  />
                  <span className="w-16 shrink-0 text-right text-[11px] text-[#a8eeeb] tabular-nums">
                    {Math.max(8, textAppearSpeed)} 字/秒
                  </span>
                </label>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#e4dfd4]">序幕与尾声自动演播</div>
                  <div className="text-[11px] text-[#8fa3b8]">开启后按停顿节奏自动翻页，无需频繁按键</div>
                </div>
                <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => onAutoPlayStoryChange(true)}
                    className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      autoPlayStory
                        ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    开启
                  </button>
                  <button
                    type="button"
                    onClick={() => onAutoPlayStoryChange(false)}
                    className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      !autoPlayStory
                        ? 'border-[#7ae8dd]/55 bg-[#0e2632]/90 text-[#a8eeeb]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    手动
                  </button>
                </div>
              </div>

              {autoPlayStory && (
                <div className="flex items-center justify-between gap-3 border border-[#c9a86a]/20 bg-[#070c16]/80 px-3 py-2">
                  <span className="text-[11px] text-[#9eb2c4]">自动翻页节奏</span>
                  <div className="flex items-center gap-0.5">
                    {(
                      [
                        { value: 'fast', label: '紧凑' },
                        { value: 'normal', label: '适中' },
                        { value: 'relaxed', label: '舒缓' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onAutoPlayPaceChange(opt.value)}
                        className={`min-h-[28px] border px-2.5 text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                          autoPlayPace === opt.value
                            ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                            : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#e4dfd4]">对白文字大小</span>
              <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                {fontOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onFontScaleChange(opt.value)}
                    className={`min-h-[32px] border px-3.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      fontScale === opt.value
                        ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#e4dfd4]">光影与微粒档位</div>
                <div className="text-[11px] text-[#8fa3b8]">控制灯火微粒、水面倒影与前景视差</div>
              </div>
              <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                {fxOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onFxQualityChange(opt.value)}
                    className={`min-h-[32px] border px-3 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                      fxQuality === opt.value
                        ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                        : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#e4dfd4]">减弱动效与震屏</div>
                <div className="text-[11px] text-[#8fa3b8]">关闭镜头轻震、推镜与惯性滑行，提升阅读稳定性</div>
              </div>
              <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                <button
                  type="button"
                  onClick={() => onReducedMotionChange(false)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    !reducedMotion
                      ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  标准
                </button>
                <button
                  type="button"
                  onClick={() => onReducedMotionChange(true)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    reducedMotion
                      ? 'border-[#7ae8dd]/55 bg-[#0e2632]/90 text-[#a8eeeb]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  减弱
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#e4dfd4]">震动与手柄触感</div>
                <div className="text-[11px] text-[#8fa3b8]">附身跃迁、鸣锣放炮与低香危急时同步双马达/触屏微振</div>
              </div>
              <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                <button
                  type="button"
                  onClick={() => onHapticsChange(true)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    hapticsEnabled
                      ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  开启
                </button>
                <button
                  type="button"
                  onClick={() => onHapticsChange(false)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    !hapticsEnabled
                      ? 'border-[#7ae8dd]/55 bg-[#0e2632]/90 text-[#a8eeeb]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  关闭
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#e4dfd4]">高对比度灵脉辅助</div>
                <div className="text-[11px] text-[#8fa3b8]">强化灵界连线双环与菱形目标印记，加深字幕底衬对比</div>
              </div>
              <div className="flex items-center gap-0.5 border border-[#c9a86a]/30 bg-[#070c16]/90 p-0.5">
                <button
                  type="button"
                  onClick={() => onHighContrastChange(false)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    !highContrastSpirit
                      ? 'border-[#d8b777]/65 bg-[#261e12]/90 text-[#fce2aa]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  默认
                </button>
                <button
                  type="button"
                  onClick={() => onHighContrastChange(true)}
                  className={`min-h-[32px] border px-3 text-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                    highContrastSpirit
                      ? 'border-[#7ae8dd]/55 bg-[#0e2632]/90 text-[#a8eeeb]'
                      : 'border-transparent text-[#9bb0c4] hover:text-[#f2ead8]'
                  }`}
                >
                  增强
                </button>
              </div>
            </div>
          </section>

          {/* Compact Keyboard & Gamepad Quick Reference */}
          <section className="space-y-2 border-t border-[#c9a86a]/22 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-[0.16em] text-[#d8b777]">操控速查</span>
              <span className="text-[11px] text-[#8fa3b8]">键鼠 · 触屏 · 手柄即插即用</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border border-[#c9a86a]/22 bg-[#080d17]/75 px-3 py-2.5 text-[11px] text-[#cbd7e4]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">灵域切换</span>
                <span className="text-[#a8eeeb]">Tab / B</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">发动本事</span>
                <span className="text-[#fce2aa]">E / A</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">定向附身</span>
                <span className="text-[#a8eeeb]">WASD·方向 / 左摇杆</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">长街移镜</span>
                <span className="text-[#e4dfd4]">滚轮·拖屏 / 右摇杆</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">点香·倍速</span>
                <span className="text-[#fce2aa]">F·1/4 / X</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#94a8bd]">提示·卷宗·留影</span>
                <span className="text-[#e4dfd4]">H · L · P</span>
              </div>
            </div>
          </section>

          {/* Archive, Stage Postcard & Offline Install */}
          <section className="space-y-2.5 border-t border-[#c9a86a]/22 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onCapturePostcard}
                  className="flex min-h-[38px] items-center gap-1.5 border border-[#d8b777]/55 bg-[#231b11]/88 px-3.5 py-1.5 text-xs tracking-[0.06em] text-[#fce2aa] transition-colors hover:border-[#f2d28e] hover:text-[#fff5dc] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-[#ecc67a]" />
                  <span>戏台留影 (P)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="flex min-h-[38px] items-center gap-1.5 border border-[#7ae8dd]/40 bg-[#0d1f2a]/85 px-3.5 py-1.5 text-xs tracking-[0.06em] text-[#c2f2ec] transition-colors hover:border-[#8ef2e8] hover:text-white focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#8dded7]" />
                  <span>卷宗与存档备份</span>
                </button>
              </div>
              <PWAInstallButton compact />
            </div>
            {postcardNotice && (
              <div
                role="status"
                className="border border-[#d8b777]/40 bg-[#1a150e]/90 px-3 py-1.5 text-xs text-[#f4d799]"
              >
                {postcardNotice}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#c9a86a]/22 bg-[#080d16]/92 px-5 py-2.5 text-xs text-[#9bb0c4]">
          <span>Esc / Start 继续夜巡</span>
          <span>存档保存在本机浏览器</span>
        </div>
      </div>
    </div>
  );
}
