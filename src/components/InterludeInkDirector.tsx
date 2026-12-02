import React from 'react';
import { InterludeDef, InterludePanel } from '../game/expandedStory';

interface InterludeInkDirectorProps {
  def: InterludeDef;
  panel: InterludePanel;
  panelIdx: number;
  beat: 0 | 1;
  reducedMotion: boolean;
}

/**
 * Zero-Broken-Image bespoke Xuan-paper & procedural water-ink scroll fallback.
 * Guarantees InterludeOverlay never falls back to reused gameplay stage backdrops.
 */
export function InterludeXuanFallback({
  def,
  panel,
}: {
  def: InterludeDef;
  panel: InterludePanel;
}) {
  const palette =
    def.accent === 'amber'
      ? {
          wash: 'rgba(64, 44, 20, 0.52)',
          stroke: '#e5c27b',
          secondary: '#84ece3',
        }
      : def.accent === 'vermilion'
        ? {
            wash: 'rgba(66, 22, 24, 0.52)',
            stroke: '#f08b78',
            secondary: '#84ece3',
          }
        : {
            wash: 'rgba(16, 48, 56, 0.52)',
            stroke: '#84ece3',
            secondary: '#e5c27b',
          };

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#050a14]"
      aria-label={panel.caption}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 78% 66% at 50% 44%, ${palette.wash} 0%, rgba(7, 13, 24, 0.92) 68%, #030710 100%)`,
        }}
      />
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-75"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="yexunFallbackMist" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={palette.stroke} stopOpacity="0.22" />
            <stop offset="60%" stopColor={palette.secondary} stopOpacity="0.07" />
            <stop offset="100%" stopColor="#030710" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#yexunFallbackMist)" />
        <path
          d="M 120 640 C 420 540, 680 700, 1020 560 C 1240 470, 1390 540, 1520 490"
          fill="none"
          stroke={palette.stroke}
          strokeOpacity="0.32"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 220 690 C 520 610, 820 730, 1180 610 C 1330 560, 1430 600, 1540 575"
          fill="none"
          stroke={palette.secondary}
          strokeOpacity="0.22"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="800"
          cy="410"
          r="118"
          fill="none"
          stroke={palette.stroke}
          strokeOpacity="0.24"
          strokeWidth="1.6"
          strokeDasharray="18 10 6 10"
        />
        <text
          x="800"
          y="424"
          textAnchor="middle"
          fill={palette.stroke}
          fillOpacity="0.65"
          fontSize="42"
          letterSpacing="12"
          style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
        >
          {panel.stamp}
        </text>
      </svg>
    </div>
  );
}

/**
 * Organic sumi-ink brush wash wipe when turning from one storyboard panel to the next.
 */
export function InterludeInkBrushWipe({
  interludeId,
  panelIdx,
  accent,
  reducedMotion,
}: {
  interludeId: number;
  panelIdx: number;
  accent: InterludeDef['accent'];
  reducedMotion: boolean;
}) {
  if (reducedMotion) return null;

  const rimColor =
    accent === 'amber'
      ? 'rgba(236, 198, 122, 0.22)'
      : accent === 'vermilion'
        ? 'rgba(238, 132, 112, 0.22)'
        : 'rgba(124, 238, 228, 0.22)';

  return (
    <svg
      key={`ink-wipe-${interludeId}-${panelIdx}`}
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      className="yexun-ink-brush-wipe pointer-events-none absolute inset-0 z-10 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wipeGrad-${interludeId}-${panelIdx}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#030710" stopOpacity="0.92" />
          <stop offset="58%" stopColor="#050b16" stopOpacity="0.64" />
          <stop offset="86%" stopColor={rimColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#030710" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M 0 0 L 1420 0 C 1540 120, 1340 270, 1490 430 C 1600 560, 1360 730, 1460 900 L 0 900 Z"
        fill={`url(#wipeGrad-${interludeId}-${panelIdx})`}
      />
    </svg>
  );
}

/**
 * Bespoke per-panel water-ink storyboard animation director locked to the 16:9 painting plane
 * (`viewBox="0 0 1600 900"` + `preserveAspectRatio="xMidYMid slice"`).
 */
export function InterludeInkDirector({
  def,
  panel,
  panelIdx,
  beat,
  reducedMotion,
}: InterludeInkDirectorProps) {
  if (reducedMotion) return null;

  const { fxKind } = panel;
  const uid = `ik-${def.id}-${panelIdx}`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Subtle drifting foreground sumi-ink mist band across lower third */}
      <div
        className="yexun-ink-mist-drift absolute inset-x-[-12%] bottom-[-4%] h-[38%] opacity-45"
        style={{
          background:
            def.accent === 'amber'
              ? 'radial-gradient(ellipse 56% 68% at 36% 72%, rgba(28, 20, 12, 0.58) 0%, transparent 74%), radial-gradient(ellipse 48% 60% at 74% 78%, rgba(18, 26, 36, 0.52) 0%, transparent 72%)'
              : def.accent === 'vermilion'
                ? 'radial-gradient(ellipse 56% 68% at 34% 74%, rgba(26, 12, 16, 0.58) 0%, transparent 74%), radial-gradient(ellipse 48% 60% at 76% 78%, rgba(12, 18, 30, 0.54) 0%, transparent 72%)'
                : 'radial-gradient(ellipse 56% 68% at 36% 74%, rgba(10, 24, 34, 0.56) 0%, transparent 74%), radial-gradient(ellipse 48% 60% at 74% 78%, rgba(8, 18, 28, 0.52) 0%, transparent 72%)',
        }}
      />

      {/* Synchronized 16:9 SVG Water-Ink Brushwork & Spirit Motion Plane */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-goldCeladon`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffdfa0" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#f3c572" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#8ef5eb" stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id={`${uid}-backflowStream`} x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#ffe4a8" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#e8d89c" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#94f5ea" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={`${uid}-celadonSmoke`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8cf5ea" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#bdfaf3" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#e8fffc" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-vermilionSmoke`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff9b6a" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#ffd38c" stopOpacity="0.64" />
            <stop offset="100%" stopColor="#96f4ea" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id={`${uid}-coldDraft`} x1="100%" y1="50%" x2="0%" y2="50%">
            <stop offset="0%" stopColor="#cbdceb" stopOpacity="0" />
            <stop offset="45%" stopColor="#d8e8f6" stopOpacity="0.34" />
            <stop offset="85%" stopColor="#94b8d4" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#091320" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${uid}-warmCore`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#f5b85e" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#e87a3d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-celadonCore`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ebfffc" stopOpacity="0.94" />
            <stop offset="48%" stopColor="#75efe3" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#2ca89e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ================= INTERLUDE 2 · PANEL 0: 借口破谜 (Paper Sedan Resonance on East Pier) ================= */}
        {fxKind === 'sedan_resonance' && (
          <g>
            {/* River mist drifting softly beneath stone arch bridge */}
            <path
              d="M 690 486 C 790 472, 910 496, 1025 480"
              fill="none"
              stroke="#bfd6e6"
              strokeOpacity="0.24"
              strokeWidth="12"
              strokeLinecap="round"
              className="yexun-ink-ribbon-slow"
            />
            <path
              d="M 80 560 C 210 546, 330 572, 460 554"
              fill="none"
              stroke="#bfd6e6"
              strokeOpacity="0.18"
              strokeWidth="10"
              strokeLinecap="round"
              className="yexun-ink-ribbon-slow"
            />

            {/* Concentric calligraphic spirit-resonance rings from the new paper sedan window (608, 549) */}
            {[0, 1, 2].map((idx) => (
              <ellipse
                key={`sedan-ring-${idx}`}
                cx="608"
                cy="549"
                rx={56 + idx * 34}
                ry={48 + idx * 28}
                fill="none"
                stroke={`url(#${uid}-goldCeladon)`}
                strokeWidth={beat === 1 ? 2.8 - idx * 0.55 : 2.1 - idx * 0.45}
                strokeDasharray="44 16 18 14"
                className="yexun-ink-resonance-ring"
                style={{
                  transformOrigin: '608px 549px',
                  animationDelay: `${idx * 680}ms`,
                  animationDuration: beat === 1 ? '2.4s' : '3.3s',
                }}
              />
            ))}

            {/* Ascending spirit-voice ink ribbons curling out of the resonating paper sedan */}
            <path
              d="M 594 548 C 492 505, 444 410, 504 316 C 556 236, 488 168, 532 96"
              fill="none"
              stroke={`url(#${uid}-goldCeladon)`}
              strokeWidth={beat === 1 ? '5.2' : '3.8'}
              strokeLinecap="round"
              strokeDasharray="120 90"
              className="yexun-ink-ribbon-flow"
            />
            <path
              d="M 580 566 C 430 566, 362 496, 286 436 C 244 402, 252 350, 268 318"
              fill="none"
              stroke={`url(#${uid}-celadonSmoke)`}
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeDasharray="96 84"
              className="yexun-ink-ribbon-flow"
              style={{ animationDelay: '450ms' }}
            />
            <path
              d="M 738 564 C 818 534, 864 566, 908 542"
              fill="none"
              stroke={`url(#${uid}-goldCeladon)`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="68 64"
              className="yexun-ink-ribbon-flow"
              style={{ animationDelay: '820ms' }}
            />

            {/* Wet flagstone reflections under paper sedan (608, 756) and Xishu's red lantern (1112, 776) */}
            <ellipse
              cx="608"
              cy="758"
              rx="86"
              ry="13"
              fill="#ffd68a"
              fillOpacity={beat === 1 ? '0.32' : '0.2'}
              className="yexun-ink-water-shimmer"
              style={{ transformOrigin: '608px 758px' }}
            />
            <ellipse
              cx="1112"
              cy="778"
              rx="48"
              ry="10"
              fill="#ff8a54"
              fillOpacity="0.28"
              className="yexun-ink-water-shimmer"
              style={{ transformOrigin: '1112px 778px', animationDelay: '600ms' }}
            />
          </g>
        )}

        {/* ================= INTERLUDE 2 · PANEL 1: 香灰倒卷 (Reverse Incense Stream Upstream to Gong) ================= */}
        {fxKind === 'incense_backflow' && (
          <g>
            {/* Glowing paper sedan window core on stone bridge steps */}
            <circle
              cx="1012"
              cy="536"
              r={beat === 1 ? '56' : '44'}
              fill={`url(#${uid}-warmCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '1012px 536px' }}
            />

            {/* Primary S-curve reverse-flowing calligraphic incense stream: sedan (1012,536) -> bridge crest (916,252) -> river dip (556,396) -> upstream gong (336,306) */}
            <path
              d="M 1012 536 C 920 474, 896 364, 982 308 C 1042 268, 958 214, 838 246 C 698 284, 608 424, 488 394 C 414 375, 486 312, 412 298 C 374 290, 354 304, 336 306"
              fill="none"
              stroke={`url(#${uid}-backflowStream)`}
              strokeWidth={beat === 1 ? '7.5' : '5.4'}
              strokeLinecap="round"
              strokeDasharray="170 110"
              className="yexun-ink-backflow-fast"
            />
            <path
              d="M 1004 544 C 902 486, 882 354, 964 298 C 1016 262, 938 228, 822 262 C 684 302, 594 438, 476 406 C 404 386, 464 322, 398 308 C 366 302, 348 308, 336 306"
              fill="none"
              stroke="#fff4cc"
              strokeOpacity="0.68"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="110 130"
              className="yexun-ink-backflow-fast"
              style={{ animationDelay: '520ms' }}
            />

            {/* Distant upstream West Alley brass gong resonance halo (336, 306) */}
            <circle
              cx="336"
              cy="306"
              r={beat === 1 ? '68' : '48'}
              fill={`url(#${uid}-celadonCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '336px 306px' }}
            />
            {beat === 1 && (
              <circle
                cx="336"
                cy="306"
                r="58"
                fill="none"
                stroke="#ffe39e"
                strokeOpacity="0.72"
                strokeWidth="2.2"
                className="yexun-ink-resonance-ring"
                style={{ transformOrigin: '336px 306px' }}
              />
            )}
          </g>
        )}

        {/* ================= INTERLUDE 2 · PANEL 2: 逆溯甲子 (Chen Azao Ash Vortex & Living Soul Flame) ================= */}
        {fxKind === 'azao_vortex' && (
          <g>
            {/* Sixty-year chronological golden-sepia ink ash ribbons spiraling upward around Chen Azao */}
            <path
              d="M 518 790 C 350 714, 348 592, 444 516 C 516 458, 258 432, 294 316 C 328 208, 520 184, 574 44"
              fill="none"
              stroke={`url(#${uid}-goldCeladon)`}
              strokeWidth={beat === 1 ? '6.4' : '4.6'}
              strokeLinecap="round"
              strokeDasharray="165 105"
              className="yexun-ink-backflow-fast"
            />
            <path
              d="M 654 760 C 786 728, 846 646, 780 572 C 742 530, 718 504, 704 474"
              fill="none"
              stroke="#f6cb7e"
              strokeOpacity="0.62"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="96 86"
              className="yexun-ink-ribbon-flow"
              style={{ animationDelay: '380ms' }}
            />

            {/* Acheng's hovering celadon soul flame dancing above Azao's open hand (928, 330) */}
            <g
              className="yexun-ink-flame-dance"
              style={{ transformOrigin: '928px 362px' }}
            >
              <circle cx="928" cy="340" r="54" fill={`url(#${uid}-celadonCore)`} />
              <path
                d="M 928 368 C 902 366, 892 336, 908 308 C 920 286, 922 266, 934 246 C 934 274, 954 294, 954 326 C 954 352, 944 368, 928 368 Z"
                fill="#8ef7ec"
                fillOpacity="0.72"
              />
              <path
                d="M 928 362 C 916 360, 912 342, 922 324 C 928 312, 930 298, 932 288 C 936 306, 942 320, 940 340 C 938 354, 934 362, 928 362 Z"
                fill="#ecfffc"
                fillOpacity="0.92"
              />
            </g>

            {/* Beat 1: Soul-Pact living thread bridging Chen Azao's palm (884, 416) to Acheng's celadon flame (928, 354) */}
            {beat === 1 && (
              <g>
                <path
                  d="M 882 418 C 896 394, 914 382, 928 356"
                  fill="none"
                  stroke={`url(#${uid}-goldCeladon)`}
                  strokeWidth="4.4"
                  strokeLinecap="round"
                  className="yexun-ink-arc-draw"
                />
                <circle
                  cx="904"
                  cy="388"
                  r="48"
                  fill="none"
                  stroke="#ffe29c"
                  strokeOpacity="0.66"
                  strokeWidth="2"
                  strokeDasharray="28 12"
                  className="yexun-ink-resonance-ring"
                  style={{ transformOrigin: '904px 388px' }}
                />
              </g>
            )}
          </g>
        )}

        {/* ================= INTERLUDE 2 · PANEL 3: 未响的锣 (63Y Storm Flood & Cross-River Gong Relay) ================= */}
        {fxKind === 'storm_deluge' && (
          <g>
            {/* Surging sumi-ink & white-foam flood wave crests churning beneath the wooden plank bridge */}
            <path
              d="M 520 796 C 610 726, 710 742, 796 792 C 884 724, 992 730, 1094 786 C 1196 714, 1318 708, 1456 778"
              fill="none"
              stroke="#efe4cf"
              strokeOpacity="0.46"
              strokeWidth="6.5"
              strokeLinecap="round"
              className="yexun-ink-wave-surge"
              style={{ transformOrigin: '980px 780px' }}
            />
            <path
              d="M 580 842 C 690 778, 810 790, 920 838 C 1034 776, 1168 784, 1296 832 C 1384 790, 1468 796, 1548 836"
              fill="none"
              stroke="#d8cab2"
              strokeOpacity="0.34"
              strokeWidth="4.5"
              strokeLinecap="round"
              className="yexun-ink-wave-surge"
              style={{ transformOrigin: '1040px 825px', animationDelay: '650ms' }}
            />

            {/* Young Liushu's wind-buffeted bamboo lantern glow on left bridge approach (424, 464) */}
            <circle
              cx="424"
              cy="464"
              r="58"
              fill={`url(#${uid}-warmCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '424px 464px' }}
            />

            {/* Beat 1: Cross-river spirit relay arc leaping from bridge lantern (424, 464) to un-struck West Alley gong (1328, 338) */}
            {beat === 1 && (
              <g>
                <path
                  d="M 424 464 C 660 286, 1020 238, 1328 338"
                  fill="none"
                  stroke={`url(#${uid}-goldCeladon)`}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray="24 14"
                  className="yexun-ink-arc-draw"
                />
                <circle
                  cx="1328"
                  cy="338"
                  r="64"
                  fill="none"
                  stroke="#ffe29c"
                  strokeOpacity="0.82"
                  strokeWidth="2.6"
                  className="yexun-ink-resonance-ring"
                  style={{ transformOrigin: '1328px 338px' }}
                />
              </g>
            )}
          </g>
        )}

        {/* ================= INTERLUDE 3 · PANEL 0: 走魂续命 (Back-Wing Life Incense & Talisman Soul Tether) ================= */}
        {fxKind === 'talisman_vigil' && (
          <g>
            {/* Miaozhu's upright life-sustaining incense ember tip (1116, 632) & curling smoke filament */}
            <circle
              cx="1116"
              cy="632"
              r="14"
              fill={`url(#${uid}-warmCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '1116px 632px' }}
            />
            <path
              d="M 1116 628 C 1084 574, 1152 528, 1106 472 C 1068 424, 1144 382, 1118 322"
              fill="none"
              stroke="#dfd8cc"
              strokeOpacity="0.56"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="92 74"
              className="yexun-ink-ribbon-flow"
            />

            {/* Adi's glowing celadon bamboo talisman slip (584, 495) & rising soul-vapor wisps */}
            <circle
              cx="584"
              cy="495"
              r={beat === 1 ? '62' : '44'}
              fill={`url(#${uid}-celadonCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '584px 495px' }}
            />
            <path
              d="M 580 486 C 556 432, 604 388, 578 334"
              fill="none"
              stroke={`url(#${uid}-celadonSmoke)`}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray="78 66"
              className="yexun-ink-ribbon-flow"
            />

            {/* Subtle life-tether vapor connecting Adi's talisman (574, 492) to unconscious Acheng on the bed (286, 512) */}
            <path
              d="M 574 492 C 484 446, 378 452, 286 512"
              fill="none"
              stroke={`url(#${uid}-celadonSmoke)`}
              strokeWidth={beat === 1 ? '4.4' : '2.4'}
              strokeLinecap="round"
              strokeDasharray="110 86"
              className="yexun-ink-ribbon-flow"
              style={{ animationDelay: '320ms' }}
            />
          </g>
        )}

        {/* ================= INTERLUDE 3 · PANEL 1: 暗手灭灯 (Cracked Door Ink Shadow & Iron Shears Glint) ================= */}
        {fxKind === 'shears_glint' && (
          <g>
            {/* Creeping dark sumi-ink malice shadow stretching from cracked door (464) toward distant altar */}
            <path
              d="M 462 780 C 660 742, 890 792, 1140 748 L 1140 900 L 462 900 Z"
              fill="rgba(4, 6, 12, 0.54)"
              className="yexun-ink-shadow-creep"
              style={{ transformOrigin: '462px 840px' }}
            />

            {/* Vulnerable distant altar ever-lamp flame warmth (1269, 495) */}
            <circle
              cx="1269"
              cy="495"
              r="46"
              fill={`url(#${uid}-warmCore)`}
              className="yexun-ink-core-breath"
              style={{ transformOrigin: '1269px 495px' }}
            />

            {/* Dripping water drops from Keeper's wet hemp cloth (832, 748) */}
            <circle
              cx="832"
              cy="754"
              r="2.8"
              fill="#cfe4f7"
              fillOpacity="0.72"
              className="yexun-ink-drip"
            />

            {/* Crossed iron-shears twin-blade cold metallic glint */}
            <g className="yexun-shears-blade-sweep" style={{ transformOrigin: '696px 566px' }}>
              <line
                x1="654"
                y1="612"
                x2="736"
                y2="508"
                stroke="#eef7ff"
                strokeWidth={beat === 1 ? '3.6' : '2.6'}
                strokeLinecap="round"
              />
              <line
                x1="668"
                y1="620"
                x2="762"
                y2="536"
                stroke="#cbe4fb"
                strokeWidth={beat === 1 ? '3' : '2.1'}
                strokeLinecap="round"
              />
              <circle cx="684" cy="584" r={beat === 1 ? '6.5' : '4.5'} fill="#ffffff" />
            </g>
          </g>
        )}

        {/* ================= INTERLUDE 3 · PANEL 2: 危在旦夕 (Cold Hall Ink Drafts & Flattened Ever-Lamp Flame) ================= */}
        {fxKind === 'lamp_dwindle' && (
          <g>
            {/* Horizontal dry-brush cold draft lines sweeping right-to-left across temple pillars toward the lamp wick */}
            {[
              { y: 398, w: 460, delay: '0ms', dur: '2.3s' },
              { y: 444, w: 540, delay: '480ms', dur: '2.0s' },
              { y: 486, w: 420, delay: '960ms', dur: '2.5s' },
              { y: 548, w: 380, delay: '1380ms', dur: '2.7s' },
            ].map((d, idx) => (
              <line
                key={`draft-${idx}`}
                x1={1540}
                y1={d.y}
                x2={1540 - d.w}
                y2={d.y - 8}
                stroke={`url(#${uid}-coldDraft)`}
                strokeWidth={idx === 1 ? '4.2' : '2.6'}
                strokeLinecap="round"
                className="yexun-ink-draft-sweep"
                style={{
                  animationDelay: d.delay,
                  animationDuration: d.dur,
                }}
              />
            ))}

            {/* Animated wind-flattened bronze ever-lamp flame anchored at wick (1222, 446) */}
            <g
              className="yexun-ink-crisis-flame"
              style={{ transformOrigin: '1222px 446px' }}
            >
              <ellipse cx="1182" cy="442" rx="64" ry="26" fill={`url(#${uid}-warmCore)`} />
              <path
                d="M 1222 447 C 1198 456, 1164 454, 1136 442 C 1162 430, 1194 424, 1230 418 C 1212 432, 1214 440, 1222 447 Z"
                fill="#ffd57e"
                fillOpacity="0.86"
              />
              <path
                d="M 1220 446 C 1202 450, 1178 448, 1158 442 C 1178 436, 1200 434, 1220 446 Z"
                fill="#fff9e2"
                fillOpacity="0.95"
              />
            </g>

            {/* Beat 1: Protective celadon-amber spirit ward ring shielding the endangered flame */}
            {beat === 1 && (
              <circle
                cx="1186"
                cy="442"
                r="58"
                fill="none"
                stroke={`url(#${uid}-goldCeladon)`}
                strokeWidth="2.6"
                strokeDasharray="36 14"
                className="yexun-ink-resonance-ring"
                style={{ transformOrigin: '1186px 442px' }}
              />
            )}
          </g>
        )}

        {/* ================= INTERLUDE 3 · PANEL 3: 双魂守灯 (Twin Celadon & Vermilion Spirit Flames Guarding Lamp) ================= */}
        {fxKind === 'dual_flames' && (
          <g>
            {/* Acheng's tall celadon spirit flame (left altar candlestick, 418, 256) */}
            <g
              className="yexun-ink-flame-dance"
              style={{ transformOrigin: '418px 374px' }}
            >
              <ellipse cx="418" cy="268" rx="92" ry="145" fill={`url(#${uid}-celadonCore)`} />
              <path
                d="M 418 374 C 368 358, 354 292, 384 232 C 406 188, 416 146, 434 106 C 436 158, 468 206, 468 274 C 468 334, 448 366, 418 374 Z"
                fill="#7cf5e9"
                fillOpacity="0.54"
              />
              <path
                d="M 418 366 C 392 352, 386 306, 406 262 C 418 236, 424 204, 428 178 C 436 218, 448 254, 446 304 C 444 342, 432 362, 418 366 Z"
                fill="#eafffc"
                fillOpacity="0.82"
              />
            </g>

            {/* Chen Azao's tall vermilion-amber spirit flame (right altar candlestick, 628, 316) */}
            <g
              className="yexun-ink-flame-dance"
              style={{ transformOrigin: '628px 434px', animationDelay: '420ms' }}
            >
              <ellipse cx="628" cy="332" rx="84" ry="130" fill={`url(#${uid}-warmCore)`} />
              <path
                d="M 628 434 C 584 418, 572 358, 598 302 C 618 260, 624 222, 634 182 C 642 228, 672 274, 672 338 C 672 394, 654 424, 628 434 Z"
                fill="#ff9e5e"
                fillOpacity="0.56"
              />
              <path
                d="M 628 426 C 604 412, 600 370, 616 330 C 626 306, 630 278, 632 254 C 640 288, 652 322, 650 368 C 648 402, 638 420, 628 426 Z"
                fill="#fff5d6"
                fillOpacity="0.86"
              />
            </g>

            {/* Protective dual-spirit ink-smoke barrier ribbons sweeping across the hall to ward off the doorway shears */}
            <path
              d="M 18 286 C 180 318, 310 472, 462 462 C 542 456, 566 512, 578 548"
              fill="none"
              stroke={`url(#${uid}-celadonSmoke)`}
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeDasharray="140 96"
              className="yexun-ink-ribbon-flow"
            />
            <path
              d="M 624 556 C 728 548, 726 462, 846 476 C 974 490, 962 372, 1118 364 C 1226 358, 1284 268, 1396 208"
              fill="none"
              stroke={`url(#${uid}-vermilionSmoke)`}
              strokeWidth={beat === 1 ? '5.6' : '4'}
              strokeLinecap="round"
              strokeDasharray="165 105"
              className="yexun-ink-ribbon-flow"
              style={{ animationDelay: '360ms' }}
            />

            {/* Cold glint on the Keeper's intruding iron shears in the cracked doorway (1252, 526) */}
            <g className="yexun-shears-blade-sweep" style={{ transformOrigin: '1246px 526px' }}>
              <line
                x1="1264"
                y1="544"
                x2="1198"
                y2="478"
                stroke="#dceeff"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <line
                x1="1262"
                y1="552"
                x2="1184"
                y2="506"
                stroke="#b8d8f8"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Beat 1: Interlocking celadon & vermilion dual-spirit resonance rings */}
            {beat === 1 && (
              <g>
                <circle
                  cx="522"
                  cy="318"
                  r="96"
                  fill="none"
                  stroke="#8cf5ea"
                  strokeOpacity="0.58"
                  strokeWidth="2.2"
                  strokeDasharray="42 18"
                  className="yexun-ink-resonance-ring"
                  style={{ transformOrigin: '522px 318px' }}
                />
                <circle
                  cx="522"
                  cy="318"
                  r="74"
                  fill="none"
                  stroke="#ffb878"
                  strokeOpacity="0.64"
                  strokeWidth="2.2"
                  strokeDasharray="32 16"
                  className="yexun-ink-resonance-ring"
                  style={{ transformOrigin: '522px 318px', animationDelay: '320ms' }}
                />
              </g>
            )}
          </g>
        )}
      </svg>

      {/* Breathing Lantern / Oil-Lamp Warm Halos */}
      {panel.lanternGlows && panel.lanternGlows.length > 0 && (
        <div className="absolute inset-0 overflow-hidden">
          {panel.lanternGlows.map(([lx, ly], i) => (
            <span
              key={`lantern-${i}`}
              className="yexun-lantern-halo absolute h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(255,182,98,0.34)_0%,rgba(232,96,56,0.14)_45%,transparent_72%)]"
              style={{
                left: `${lx}%`,
                top: `${ly}%`,
                animationDelay: `${i * 900}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Rain & Storm Sheets (Interlude 1 Rain + Interlude 2 Panel 1 Reverse-Ash Rain + Interlude 2 Panel 3 63Y Storm Deluge) */}
      {(fxKind === 'corridor_rain' ||
        fxKind === 'alley_stalk' ||
        fxKind === 'puddle_steps' ||
        fxKind === 'incense_backflow' ||
        fxKind === 'storm_deluge') && (
        <div className="absolute inset-0 overflow-hidden">
          {(fxKind === 'corridor_rain'
            ? [79, 83, 86, 89, 92, 95]
            : fxKind === 'storm_deluge'
              ? [4, 10, 16, 22, 29, 36, 43, 50, 57, 64, 71, 78, 85, 91, 96]
              : fxKind === 'incense_backflow'
                ? [7, 16, 26, 37, 48, 59, 70, 81, 92]
                : [8, 17, 27, 38, 49, 60, 71, 82, 91]
          ).map((rx, idx) => (
            <span
              key={`rain-${rx}-${idx}`}
              className={`yexun-interlude-rain absolute top-0 w-px bg-gradient-to-b from-transparent ${
                fxKind === 'storm_deluge' ? 'via-[#f2dec0]/54' : 'via-[#cbe4f8]/42'
              } to-transparent`}
              style={{
                left: `${rx}%`,
                height: `${(fxKind === 'storm_deluge' ? 19 : 13) + (idx % 3) * 4}vh`,
                animationDuration: `${(fxKind === 'storm_deluge' ? 0.84 : 1.25) + (idx % 4) * 0.17}s`,
                animationDelay: `${(idx * 165) % 1200}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating Spirit Embers / Reverse Ash Motes */}
      {(fxKind === 'camphor_dust' ||
        fxKind === 'sedan_resonance' ||
        fxKind === 'incense_backflow' ||
        fxKind === 'azao_vortex' ||
        fxKind === 'talisman_vigil' ||
        fxKind === 'dual_flames') && (
        <div className="absolute inset-0 overflow-hidden">
          {[
            [28, 66],
            [37, 58],
            [46, 52],
            [58, 56],
            [68, 48],
            [77, 60],
          ].map(([mx, my], idx) => (
            <span
              key={`mote-${idx}`}
              className={`yexun-spirit-mote absolute h-1.5 w-1.5 rounded-full ${
                fxKind === 'dual_flames' && idx % 2 === 1
                  ? 'bg-[#ffb48a] shadow-[0_0_10px_rgba(255,160,112,0.85)]'
                  : fxKind === 'sedan_resonance' ||
                      fxKind === 'incense_backflow' ||
                      fxKind === 'azao_vortex'
                    ? idx % 3 === 0
                      ? 'bg-[#9ef6ec] shadow-[0_0_10px_rgba(132,244,232,0.78)]'
                      : 'bg-[#ffe3a3] shadow-[0_0_10px_rgba(255,218,140,0.85)]'
                    : 'bg-[#9ef6ec] shadow-[0_0_10px_rgba(132,244,232,0.8)]'
              }`}
              style={{
                left: `${mx}%`,
                top: `${my}%`,
                animationDuration: `${3.4 + (idx % 3) * 0.65}s`,
                animationDelay: `${idx * 460}ms`,
              }}
            />
          ))}
          {(fxKind === 'incense_backflow' || fxKind === 'azao_vortex') &&
            [
              [64, 62],
              [54, 54],
              [44, 46],
              [34, 40],
              [26, 36],
            ].map(([ax, ay], idx) => (
              <span
                key={`ash-streak-${idx}`}
                className="yexun-ash-streak absolute h-[2px] w-11 rounded-full bg-gradient-to-r from-transparent via-[#ffd98e]/85 to-[#9ef6ec]/65 shadow-[0_0_12px_rgba(246,204,116,0.58)]"
                style={{
                  left: `${ax}%`,
                  top: `${ay}%`,
                  animationDuration: `${2.6 + (idx % 3) * 0.42}s`,
                  animationDelay: `${idx * 390}ms`,
                }}
              />
            ))}
        </div>
      )}

      {/* Interlude 1 Panel 3: Unseen Straw-Sandal Puddle Footsteps */}
      {fxKind === 'puddle_steps' && panel.stepTrail && (
        <div className="absolute inset-0 overflow-hidden">
          {panel.stepTrail.map(([sx, sy], idx) => {
            const stepScale = Math.max(0.56, 1 - idx * 0.14);
            const delayMs = idx * (beat === 1 ? 420 : 580);
            return (
              <React.Fragment key={`step-${idx}`}>
                <span
                  className="yexun-puddle-sole-glint absolute h-5 w-11 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(164,244,236,0.42)_0%,rgba(220,242,255,0.16)_55%,transparent_80%)]"
                  style={{
                    left: `${sx}%`,
                    top: `${sy}%`,
                    animationDelay: `${delayMs}ms`,
                  }}
                />
                <span
                  className="yexun-puddle-step-wave absolute rounded-full border border-[#b6f7ef]/65 shadow-[0_0_16px_rgba(132,240,228,0.32)]"
                  style={{
                    left: `${sx}%`,
                    top: `${sy}%`,
                    width: `${Math.round(78 * stepScale)}px`,
                    height: `${Math.round(78 * stepScale)}px`,
                    animationDelay: `${delayMs}ms`,
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
