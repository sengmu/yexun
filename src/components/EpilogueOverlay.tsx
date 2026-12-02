import React, { useEffect, useState } from 'react';
import { BookOpen, Camera, Eye, EyeOff, Home, Sparkles } from 'lucide-react';
import { EndingBranch } from '../game/codex';
import { GlossaryText } from './GlossaryText';
import { resolveStoryArtUrl } from './storyArtRegistry';
import { handleCandlelightMove, XuanHairlineDivider } from './XuanOrnaments';

interface EpilogueOverlayProps {
  branch6Dispel: boolean;
  unlockedEndings: EndingBranch[];
  epilogueT: number;
  fullReveal: boolean;
  reducedMotion?: boolean;
  isPortraitViewport?: boolean;
  onRevealAll: () => void;
  onSwitchBranch: (branch: EndingBranch) => void;
  onReplayNod: () => void;
  onPlayCue?: (kind: 'nod' | 'mist' | 'seal') => void;
  onOpenCodex: () => void;
  onExportJourneyPostcard?: () => void;
  onReturnTitle: () => void;
}

const EPILOGUE_SCROLL_ART = {
  orthodox:
    resolveStoryArtUrl('/src/assets/images/epilogue_dawn_orthodox_1795684499890.jpg') ??
    '/src/assets/images/epilogue_dawn_orthodox_1795684499890.jpg',
  dispel:
    resolveStoryArtUrl('/src/assets/images/epilogue_dawn_dispel_1795684499079.jpg') ??
    '/src/assets/images/epilogue_dawn_dispel_1795684499079.jpg',
} as const;

const ORTHODOX_DAWN_VIGNETTES: Array<{ text: string; delaySec: number }> = [
  {
    text: '陈阿灶望见巷口挂起红灯的白发女儿，含笑将最后一缕朱红余火渡入续命香；正月十六清晨，阿澄在王爷宫后厢长明灯下睁开了眼，昨夜灵域记忆朦胧如梦。',
    delaySec: 0.4,
  },
  {
    text: '细叔把新引路轿供进大殿，六叔公亲手将西巷十几户人家重新写回宗祠名册；管事叔对着长明灯瘫跪痛哭，守了半辈子的「断路镇煞局」终随晨雾散尽。',
    delaySec: 1.5,
  },
  {
    text: '莲婶端着热红桃粿替刚下床的阿澄和阿弟理好衣领：「明年阿弟就十五出花园了——老爷保号，往后西巷和主村都是一家人。」',
    delaySec: 2.7,
  },
  {
    text: '阿澄与阿弟并肩抬轿走过挂满红灯的西巷口，见满街乡亲虔诚叩拜，一小片未燃尽的红纸灰打着旋掠过脚背，他心头忽地一酸。',
    delaySec: 3.9,
  },
  {
    text: '曾最嗤笑神明传说的青年轿夫停下脚步，恭敬点起一炷清香——管事叔拜的是恐惧与私心，而人们真正拜的从来不是木头，是黑暗里互相托底的凡人。',
    delaySec: 5.1,
  },
];

const DISPEL_DAWN_VIGNETTES: Array<{ text: string; delaySec: number }> = [
  {
    text: '西巷门环叩响、六十三年除名旧债终得复籍，陈阿灶却因一路屡遭响器驱赶，以为终究无人听懂他的苦心，在破晓前孤寂消散，未能稳住最后一寸续命香。',
    delaySec: 0.4,
  },
  {
    text: '正月十六的晨风穿过王爷宫回廊，阿澄再回不去后厢肉身，只能隔着阴阳轻轻拍了拍阿弟发抖的肩膀，化作一缕清烟护佑在溪尾村上空。',
    delaySec: 1.5,
  },
  {
    text: '阿弟摊开掌心那支「逢冲则避」竹签——签背潮湿的水汽凝成一行小字：「弟，路走完了，别怕，好好出花园。」',
    delaySec: 2.7,
  },
  {
    text: '六叔公颤巍巍把西巷户籍补回宗祠名册，莲婶在西巷口挂起红灯，回顺兴茶铺替阿弟留了双份红桃粿；水生默默接过了庙祝公擦亮的长明灯。',
    delaySec: 3.9,
  },
  {
    text: '管事叔守了一辈子的阴损忌讳随雨水洗净，六十三年前缺走的那程路终究走完了——只是天亮之后，后厢那张木床永远空了一角。',
    delaySec: 5.1,
  },
];

function HandCarvedCompleteSeal({
  stamped,
  reducedMotion,
}: {
  stamped: boolean;
  reducedMotion?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 44 44"
      className={`h-7 w-7 sm:h-8 sm:w-8 shrink-0 -rotate-[2deg] drop-shadow-[0_3px_10px_rgba(148,28,22,0.5)] ${
        stamped && !reducedMotion ? 'yexun-seal-stamp' : ''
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
        完
      </text>
    </svg>
  );
}

export function EpilogueOverlay({
  branch6Dispel,
  unlockedEndings,
  epilogueT,
  fullReveal,
  reducedMotion = false,
  isPortraitViewport = false,
  onRevealAll,
  onSwitchBranch,
  onReplayNod,
  onPlayCue,
  onOpenCodex,
  onExportJourneyPostcard,
  onReturnTitle,
}: EpilogueOverlayProps) {
  const [inspectDawn, setInspectDawn] = useState(false);
  const [elapsed, setElapsed] = useState(epilogueT);
  const [imgFailed, setImgFailed] = useState(false);
  const [touchedCount, setTouchedCount] = useState(0);
  const [touchPulseKey, setTouchPulseKey] = useState(0);
  const [sealSoundPlayed, setSealSoundPlayed] = useState(false);

  const endingArtSrc = branch6Dispel
    ? EPILOGUE_SCROLL_ART.dispel
    : EPILOGUE_SCROLL_ART.orthodox;

  useEffect(() => {
    setElapsed(epilogueT);
    setImgFailed(false);
    setTouchedCount(0);
    setSealSoundPlayed(false);
  }, [epilogueT, branch6Dispel]);

  useEffect(() => {
    if (reducedMotion || fullReveal) {
      setElapsed(20);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setElapsed((prev) => {
        const next = prev + dt;
        return next >= 14 ? 14 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, fullReveal, branch6Dispel]);

  const isShown = (delaySec: number) => reducedMotion || fullReveal || elapsed >= delaySec;

  // Trigger subtle stone-seal audio cue once the final colophon seal stamps in
  useEffect(() => {
    if (!sealSoundPlayed && isShown(10.2)) {
      setSealSoundPlayed(true);
      onPlayCue?.('seal');
    }
  }, [sealSoundPlayed, elapsed, fullReveal, reducedMotion, onPlayCue]);

  const hasBothEndings =
    unlockedEndings.includes('orthodox') && unlockedEndings.includes('dispel');

  const handleDiegeticTouch = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTouchedCount((c) => c + 1);
    setTouchPulseKey((k) => k + 1);
    if (!branch6Dispel) {
      onReplayNod();
      onPlayCue?.('nod');
    } else {
      onPlayCue?.('mist');
    }
    if (!fullReveal && elapsed < 10.6) {
      onRevealAll();
      setElapsed(20);
    }
  };

  // Coordinates calibrated to the two generated 16:9 dawn ink-wash illustrations
  const hotspotPos: [number, number] = branch6Dispel ? [34, 57] : [73, 66];
  const hotspotLabel = branch6Dispel ? '轻拂签背水汽' : '轻触纸马 · 应声颔首';
  const responsiveWhisper = branch6Dispel
    ? '签背湿汽微亮：「弟，路走完了，别怕，好好出花园。」'
    : '纸扎马轻轻点了一下头，替六十三年前的匠人应了一声。';

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between overflow-hidden select-none bg-[#060b14]"
      onClick={() => {
        if (!inspectDawn && !fullReveal && elapsed < 10.6) {
          onRevealAll();
          setElapsed(20);
        }
      }}
      role="region"
      aria-label="次年正月十五尾声画卷"
    >
      {/* Full-Bleed Dawn Ink-Wash Handscroll Illustration (zero boxes, edge-to-edge) */}
      {!imgFailed && (
        <div
          key={endingArtSrc}
          className={`pointer-events-none absolute inset-0 overflow-hidden ${
            reducedMotion ? '' : 'yexun-sb-cut'
          }`}
        >
          <img
            src={endingArtSrc}
            alt={branch6Dispel ? '次年正月十五晨雾中的宫埕与纸扎马' : '次年正月十五破晓晨光中的兄弟与纸扎马'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover object-center ${
              reducedMotion ? '' : 'yexun-scroll-drift'
            }`}
          />
          {/* Atmospheric ink vignette & readable editorial scrim (lightens cleanly in inspectDawn mode) */}
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: inspectDawn ? 0.28 : 1,
              background: branch6Dispel
                ? 'linear-gradient(180deg, rgba(6,11,20,0.68) 0%, rgba(7,13,22,0.18) 28%, rgba(7,13,22,0.34) 56%, rgba(5,9,16,0.9) 100%)'
                : 'linear-gradient(180deg, rgba(10,12,18,0.62) 0%, rgba(12,13,18,0.14) 28%, rgba(10,12,18,0.3) 56%, rgba(6,9,14,0.88) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{ opacity: inspectDawn ? 0.1 : 0.24 }}
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 h-3.5 transition-opacity duration-500"
            style={{ opacity: inspectDawn ? 0.08 : 0.22 }}
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 h-3.5 rotate-180 transition-opacity duration-500"
            style={{ opacity: inspectDawn ? 0.08 : 0.24 }}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Interactive Diegetic Hotspot anchored to Paper Horse (Orthodox) or Damp Fortune Stick (Dispel) */}
      {!imgFailed && (
        <div
          className="pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${hotspotPos[0]}%`, top: `${hotspotPos[1]}%` }}
        >
          {/* Ripple & Ember/Mist bloom on touch */}
          {touchPulseKey > 0 && !reducedMotion && (
            <div key={touchPulseKey} className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className="yexun-sound-ripple absolute h-16 w-16 rounded-full border"
                style={{
                  borderColor: branch6Dispel ? 'rgba(130, 240, 234, 0.72)' : 'rgba(255, 214, 138, 0.78)',
                }}
              />
              <span
                className="yexun-ember-bloom absolute h-28 w-28 rounded-full"
                style={{
                  background: branch6Dispel
                    ? 'radial-gradient(circle, rgba(132,240,234,0.42) 0%, rgba(92,190,196,0.14) 48%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(255,212,132,0.48) 0%, rgba(235,142,84,0.18) 48%, transparent 72%)',
                }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleDiegeticTouch}
            className="group relative flex flex-col items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            aria-label={hotspotLabel}
          >
            <span className="relative flex h-11 w-11 items-center justify-center">
              {!reducedMotion && (
                <span
                  className="yexun-hotspot-pulse absolute inset-0 rounded-full border"
                  style={{
                    borderColor: branch6Dispel
                      ? 'rgba(148, 242, 236, 0.68)'
                      : 'rgba(248, 212, 136, 0.76)',
                  }}
                />
              )}
              <span
                className="h-3 w-3 rounded-full shadow-[0_0_16px_rgba(255,222,150,0.85)] transition-transform duration-200 group-hover:scale-125"
                style={{
                  backgroundColor: branch6Dispel ? '#a6f4ee' : '#ffe29f',
                }}
              />
            </span>
            <span className="whitespace-nowrap bg-[#070d16]/76 px-2.5 py-0.5 text-[11px] tracking-[0.14em] text-[#f5e7ca] backdrop-blur-sm transition-colors group-hover:text-white">
              {touchedCount > 0
                ? branch6Dispel
                  ? '再拂签背水汽'
                  : '再看纸马轻点'
                : hotspotLabel}
            </span>
          </button>
        </div>
      )}

      {/* Top quiet header & branch switcher (clean typography, zero heavy chrome) */}
      <div
        className={`relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 ${
          isPortraitViewport
            ? 'px-5 pt-[max(18px,env(safe-area-inset-top))]'
            : 'px-6 pt-4 sm:px-9 sm:pt-5'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 text-[11px] sm:text-xs tracking-[0.22em] text-[#ecd5a7]/92 drop-shadow-[0_2px_10px_rgba(3,7,14,0.92)]">
          <span>正 月 十 六 清 晨 · 次 年 元 宵</span>
          <span className="text-[#d8b777]/55" aria-hidden="true">·</span>
          <span className={branch6Dispel ? 'text-[#c9ece8]' : 'text-[#ffe6b4]'}>
            {branch6Dispel ? '驱散分支 · 化烟告别' : '正史结局 · 破晓苏醒'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {hasBothEndings && (
            <div
              className="flex items-center gap-1 bg-[#080f1a]/62 p-0.5 text-[11px] backdrop-blur-sm"
              role="group"
              aria-label="切换对照双结局"
            >
              <button
                type="button"
                onClick={() => onSwitchBranch('orthodox')}
                className={`px-2.5 py-1 tracking-[0.08em] whitespace-nowrap transition-colors cursor-pointer ${
                  !branch6Dispel
                    ? 'bg-[#362714]/88 text-[#ffe6ae]'
                    : 'text-[#b6c8d8] hover:text-white'
                }`}
              >
                正史 · 破晓苏醒
              </button>
              <button
                type="button"
                onClick={() => onSwitchBranch('dispel')}
                className={`px-2.5 py-1 tracking-[0.08em] whitespace-nowrap transition-colors cursor-pointer ${
                  branch6Dispel
                    ? 'bg-[#1a2834]/90 text-[#c8f5f0]'
                    : 'text-[#b6c8d8] hover:text-white'
                }`}
              >
                驱散 · 化烟告别
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setInspectDawn((v) => !v)}
            className="flex min-h-[34px] items-center gap-1.5 bg-[#080f1a]/56 px-2.5 py-1 text-[11px] sm:text-xs text-[#e2ecf4] backdrop-blur-sm transition-colors hover:text-[#ffe4a6] cursor-pointer whitespace-nowrap"
            title={inspectDawn ? '恢复尾声诗卷字幕' : '隐去诗卷，纯净赏览次年晨光画卷'}
          >
            {inspectDawn ? (
              <>
                <Eye className="h-3.5 w-3.5 text-[#e3c07b]" />
                <span>显诗卷</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-[#d9b879]" />
                <span>赏晨景</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom-Anchored Poetic Handscroll Typography (breathable upper artwork, zero boxed modal) */}
      {!inspectDawn ? (
        <div
          className={`relative z-10 mt-auto flex flex-col justify-end ${
            isPortraitViewport
              ? 'px-5 pb-[max(18px,env(safe-area-inset-bottom))]'
              : 'px-6 pb-4 sm:px-9 sm:pb-5'
          }`}
        >
          {/* Responsive whisper triggered by touching the paper horse or damp bamboo stick */}
          {touchedCount > 0 && (
            <div className="mx-auto mb-2.5 max-w-[780px] text-center">
              <p
                key={touchPulseKey}
                className={`inline-block px-3 py-1 text-xs sm:text-[13px] tracking-[0.12em] drop-shadow-[0_2px_10px_rgba(3,7,14,0.96)] ${
                  branch6Dispel ? 'text-[#bdf6f0]' : 'text-[#ffe6aa]'
                } ${reducedMotion ? '' : 'yexun-panel-fade'}`}
              >
                {responsiveWhisper}
              </p>
            </div>
          )}

          {/* Staged poetic lines resting gently over the lower ink scrim */}
          <div className="yexun-scroll mx-auto max-h-[46vh] w-full max-w-[860px] overflow-y-auto px-1 py-1.5">
            <div
              className="space-y-1 sm:space-y-1.5 leading-relaxed tracking-[0.05em] text-[#e7edf3]/95 drop-shadow-[0_2px_10px_rgba(2,5,12,0.96)]"
              style={{
                fontSize: isPortraitViewport
                  ? 'clamp(11.5px, 3.1vw, 13.5px)'
                  : 'clamp(11.5px, 1.85cqh, 14px)',
              }}
            >
              {(branch6Dispel ? DISPEL_DAWN_VIGNETTES : ORTHODOX_DAWN_VIGNETTES).map((line, i) => {
                const visible = isShown(line.delaySec);
                return (
                  <p
                    key={`${branch6Dispel ? 'd' : 'o'}-${i}`}
                    className={`transition-all duration-700 ${
                      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                    }`}
                  >
                    <GlossaryText text={line.text} />
                  </p>
                );
              })}
            </div>

            <div
              className={`my-2.5 sm:my-3 transition-opacity duration-700 ${
                isShown(6.2) ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <XuanHairlineDivider tone="gold" />
            </div>

            <div
              className="space-y-1 text-center leading-relaxed tracking-[0.09em] drop-shadow-[0_3px_14px_rgba(2,5,12,0.98)]"
              style={{
                fontSize: isPortraitViewport
                  ? 'clamp(13px, 3.6vw, 16px)'
                  : 'clamp(12.5px, 2.35cqh, 18px)',
              }}
            >
              <p
                className={`${branch6Dispel ? 'text-[#cce0ee]' : 'text-[#baf6ef]'} transition-all duration-700 ${
                  isShown(6.7) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                }`}
              >
                {branch6Dispel
                  ? '第二年正月十五，阿弟独自站上了哥哥的轿夫位，怀里揣着那支潮湿过的竹签。'
                  : '第二年正月十五，阿澄与阿弟并肩站在神轿前后杠，红灯映暖了整条宫埕。'}
              </p>
              <p
                className={`${branch6Dispel ? 'text-[#d8e3ec]' : 'text-[#d1f8f3]'} transition-all duration-700 ${
                  isShown(7.8) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                }`}
              >
                {branch6Dispel
                  ? '队伍出发前，他冲着宫门口微凉的晨雾轻声说了一句「哥，走了」——'
                  : '起轿前，阿澄回头望了一眼宫门口的纸马与引路轿，笑着喊了一声「陈公，走了！」——'}
              </p>
              <p
                className={`font-medium transition-all duration-700 ${
                  branch6Dispel ? 'text-[#e2eaf1]' : 'text-[#fff0c4]'
                } ${isShown(9.0) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'}`}
              >
                {branch6Dispel
                  ? '宫门口的纸扎马，垂着头，静静的，没有动。'
                  : '宫门口的纸扎马，头轻轻点了一下，像在替那位旧匠人应声。'}
              </p>
            </div>

            {/* Final Colophon & Hand-Carved Vermilion Seal */}
            <div
              className={`mt-2.5 sm:mt-3.5 flex items-center justify-center gap-3 transition-all duration-700 ${
                isShown(10.2) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
              }`}
            >
              <span
                className="tracking-[0.26em] text-[#f0d598] drop-shadow-[0_3px_14px_rgba(3,8,16,0.95)]"
                style={{
                  fontSize: isPortraitViewport
                    ? 'clamp(16px, 4.4vw, 20px)'
                    : 'clamp(15px, 2.7cqh, 22px)',
                }}
              >
                全卷完 · 夜巡
              </span>
              <HandCarvedCompleteSeal stamped={isShown(10.2)} reducedMotion={reducedMotion} />
            </div>
          </div>

          {/* Quiet Bottom Handscroll Action Strip */}
          <div
            className="mt-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#d8b777]/24 pt-2.5 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#c3d3e2]/90">
              {!fullReveal && elapsed < 10.6 ? (
                <button
                  type="button"
                  onClick={() => {
                    onRevealAll();
                    setElapsed(20);
                  }}
                  className="text-[#dfe9f2] underline-offset-4 hover:text-[#ffe19c] hover:underline cursor-pointer"
                >
                  轻点画面速览全卷
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDiegeticTouch}
                  className="flex items-center gap-1.5 text-[#a0eee7] transition-colors hover:text-[#e2fffb] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{branch6Dispel ? '轻拂竹签水汽' : '再看纸马轻点'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {onExportJourneyPostcard && (
                <button
                  type="button"
                  onClick={onExportJourneyPostcard}
                  className="flex min-h-[34px] items-center gap-1.5 text-xs text-[#f0d9a3] transition-colors hover:text-[#fff5db] whitespace-nowrap cursor-pointer"
                  title="生成并下载含海浪纹边、全八卷朱印、结局与统计的宣纸巡境古帖"
                >
                  <Camera className="h-3.5 w-3.5 text-[#e6c47e]" />
                  <span>导出巡境古帖</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCodex}
                className="flex min-h-[34px] items-center gap-1.5 text-xs text-[#b7ece7] transition-colors hover:text-white whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#7ee5dc]" />
                <span>翻阅卷宗</span>
              </button>

              <button
                type="button"
                onClick={onReturnTitle}
                onPointerMove={(e) => handleCandlelightMove(e, reducedMotion)}
                className="yexun-cta yexun-candle-glow group relative flex min-h-[36px] items-center gap-1.5 overflow-hidden border border-[#d8b777]/75 bg-gradient-to-b from-[#2e2212]/90 to-[#19130b]/94 px-4 py-1 text-xs tracking-[0.14em] text-[#fce5b2] shadow-[0_8px_22px_rgba(2,6,14,0.65)] backdrop-blur-md transition-all duration-200 hover:-translate-y-[1px] hover:border-[#f5d99d] hover:text-[#fff6dc] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer"
              >
                <Home className="relative h-3.5 w-3.5 text-[#e8c37a]" />
                <span className="relative">返回标题</span>
                <span className="relative hidden sm:inline text-[10px] tracking-normal text-[#cdb482]/80">
                  Enter
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="relative z-20 mt-auto flex justify-end px-6 pb-5"
          onClick={(e) => e.stopPropagation()}
        >
          {touchedCount > 0 && (
            <span className="mr-auto bg-[#070d16]/70 px-3 py-1.5 text-xs tracking-[0.1em] text-[#f5e4be] backdrop-blur-sm">
              {responsiveWhisper}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
