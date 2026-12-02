import React from 'react';

interface XuanCornerMountProps {
  /** Inset offset class from container edge, e.g. 'inset-1.5' or 'inset-3 sm:inset-4' */
  insetClass?: string;
  /** Visual prominence: 'frame' for full-viewport whisper borders, 'panel' for modal/card mounts */
  variant?: 'frame' | 'panel' | 'compact';
  className?: string;
}

/**
 * Classical Chinese lacquered scroll double-line corner mountings (双线折角古金纹饰).
 * Elevates Xuan-paper panels and cinema viewports beyond generic 1px corner ticks.
 */
export function XuanCornerMount({
  insetClass = 'inset-1.5',
  variant = 'panel',
  className = '',
}: XuanCornerMountProps) {
  const size = variant === 'compact' ? 12 : variant === 'frame' ? 20 : 16;
  const strokeMain = variant === 'frame' ? 'rgba(224, 193, 130, 0.46)' : 'rgba(226, 194, 130, 0.78)';
  const strokeInner = variant === 'frame' ? 'rgba(224, 193, 130, 0.22)' : 'rgba(226, 194, 130, 0.36)';
  const dotFill = variant === 'frame' ? 'rgba(244, 214, 148, 0.48)' : 'rgba(244, 214, 148, 0.78)';

  const renderCorner = (posCls: string, rotate: number) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`pointer-events-none absolute ${posCls}`}
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}
      aria-hidden="true"
    >
      {/* Outer bronze bracket */}
      <path d="M1 19 V1 H19" stroke={strokeMain} strokeWidth="1.15" />
      {/* Inner recessed fretwork echo */}
      <path d="M4.5 13.5 V4.5 H13.5" stroke={strokeInner} strokeWidth="0.85" />
      {/* Micro antique-gold rivet at inner vertex */}
      <rect x="3.7" y="3.7" width="1.6" height="1.6" fill={dotFill} />
    </svg>
  );

  return (
    <div className={`pointer-events-none absolute ${insetClass} z-10 ${className}`} aria-hidden="true">
      {renderCorner('left-0 top-0', 0)}
      {renderCorner('right-0 top-0', 90)}
      {renderCorner('right-0 bottom-0', 180)}
      {renderCorner('left-0 bottom-0', 270)}
    </div>
  );
}

interface XuanHairlineDividerProps {
  tone?: 'gold' | 'spirit';
  className?: string;
}

/** Tapered horizontal silk-thread divider with centered diamond clasp (中菱细金线) */
export function XuanHairlineDivider({
  tone = 'gold',
  className = '',
}: XuanHairlineDividerProps) {
  const isSpirit = tone === 'spirit';
  return (
    <div className={`pointer-events-none flex items-center justify-center gap-2 ${className}`} aria-hidden="true">
      <span
        className={`h-px flex-1 max-w-[140px] bg-gradient-to-r from-transparent ${
          isSpirit ? 'to-[#7cf2e8]/60' : 'to-[#d8b777]/65'
        }`}
      />
      <span
        className={`h-1.5 w-1.5 rotate-45 ${
          isSpirit
            ? 'bg-[#84f5ec] shadow-[0_0_8px_rgba(83,247,235,0.7)]'
            : 'bg-[#ebc77e] shadow-[0_0_8px_rgba(235,199,126,0.55)]'
        }`}
      />
      <span
        className={`h-px flex-1 max-w-[140px] bg-gradient-to-l from-transparent ${
          isSpirit ? 'to-[#7cf2e8]/60' : 'to-[#d8b777]/65'
        }`}
      />
    </div>
  );
}

/**
 * Pointer-tracked warm candlelight specular variable updater (zero React re-renders).
 * Sets --mx and --my in px on the hovered element for subtle brushed-bronze / parchment sheen.
 */
export function handleCandlelightMove(
  e: React.PointerEvent<HTMLElement>,
  disabled?: boolean,
) {
  if (disabled) return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

interface ChaoshanLatticeFrameProps {
  tone?: 'gold' | 'spirit' | 'crimson';
  className?: string;
}

/**
 * Traditional Chaoshan gold-lacquered woodcarving window lattice border (潮汕传统木雕窗棂边框).
 * Combines stepped key-fret corner mortise carvings (回纹穿榫角花) and delicate openwork top/bottom mullion strips.
 */
export function ChaoshanLatticeFrame({
  tone = 'gold',
  className = '',
}: ChaoshanLatticeFrameProps) {
  const mainStroke =
    tone === 'crimson'
      ? 'rgba(235, 138, 118, 0.78)'
      : tone === 'spirit'
        ? 'rgba(124, 240, 232, 0.68)'
        : 'rgba(222, 186, 116, 0.72)';
  const subStroke =
    tone === 'crimson'
      ? 'rgba(235, 138, 118, 0.32)'
      : tone === 'spirit'
        ? 'rgba(124, 240, 232, 0.28)'
        : 'rgba(222, 186, 116, 0.30)';
  const inlayFill =
    tone === 'crimson'
      ? 'rgba(255, 174, 152, 0.82)'
      : tone === 'spirit'
        ? 'rgba(156, 248, 240, 0.78)'
        : 'rgba(244, 214, 152, 0.80)';

  const renderCarvedCorner = (posCls: string, rotate: number) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      className={`pointer-events-none absolute ${posCls}`}
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}
      aria-hidden="true"
    >
      {/* Outer carved camphor-wood gold fillet */}
      <path d="M1 23 V1 H23" stroke={mainStroke} strokeWidth="1.25" />
      {/* Chaoshan stepped Hui-wen (回纹) mortise lattice */}
      <path d="M4.5 18 V4.5 H18" stroke={subStroke} strokeWidth="0.9" />
      <path d="M4.5 11.5 H9.5 V7.5 H7.5 V9.5" stroke={mainStroke} strokeWidth="0.9" />
      <path d="M11.5 4.5 V9.5 H15.5 V7.5" stroke={subStroke} strokeWidth="0.85" />
      {/* Gold-leaf pin inlay at the mortise joint */}
      <rect x="3.5" y="3.5" width="2" height="2" fill={inlayFill} />
    </svg>
  );

  const renderLatticeStrip = (posCls: string) => (
    <svg
      className={`pointer-events-none absolute left-6 right-6 h-[7px] w-[calc(100%-3rem)] ${posCls}`}
      preserveAspectRatio="none"
      viewBox="0 0 160 8"
      fill="none"
      aria-hidden="true"
    >
      <line x1="0" y1="1.2" x2="160" y2="1.2" stroke={subStroke} strokeWidth="0.7" />
      <line x1="0" y1="6.8" x2="160" y2="6.8" stroke={subStroke} strokeWidth="0.6" />
      {/* Repeating Chaoshan diamond-and-fret lattice cells (菱花窗棂格) */}
      <path
        d="M4 4 L12 1.5 L20 4 L12 6.5 Z M28 4 L36 1.5 L44 4 L36 6.5 Z M52 4 L60 1.5 L68 4 L60 6.5 Z M76 4 L84 1.5 L92 4 L84 6.5 Z M100 4 L108 1.5 L116 4 L108 6.5 Z M124 4 L132 1.5 L140 4 L132 6.5 Z M148 4 L154 1.8 L160 4 L154 6.2 Z"
        stroke={subStroke}
        strokeWidth="0.7"
      />
      <line x1="20" y1="4" x2="28" y2="4" stroke={mainStroke} strokeWidth="0.7" />
      <line x1="44" y1="4" x2="52" y2="4" stroke={mainStroke} strokeWidth="0.7" />
      <line x1="68" y1="4" x2="76" y2="4" stroke={mainStroke} strokeWidth="0.7" />
      <line x1="92" y1="4" x2="100" y2="4" stroke={mainStroke} strokeWidth="0.7" />
      <line x1="116" y1="4" x2="124" y2="4" stroke={mainStroke} strokeWidth="0.7" />
      <line x1="140" y1="4" x2="148" y2="4" stroke={mainStroke} strokeWidth="0.7" />
    </svg>
  );

  return (
    <div className={`pointer-events-none absolute inset-0 z-10 ${className}`} aria-hidden="true">
      {renderCarvedCorner('left-0.5 top-0.5', 0)}
      {renderCarvedCorner('right-0.5 top-0.5', 90)}
      {renderCarvedCorner('right-0.5 bottom-0.5', 180)}
      {renderCarvedCorner('left-0.5 bottom-0.5', 270)}
      {renderLatticeStrip('top-[3px]')}
      {renderLatticeStrip('bottom-[3px]')}
    </div>
  );
}

