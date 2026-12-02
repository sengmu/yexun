import React, { useEffect, useRef, useState } from 'react';
import { FlipHorizontal2, Footprints } from 'lucide-react';
import { getCharWalkSheet } from '../game/charAnim';

interface CharacterWalkPreviewProps {
  charId: string;
  name: string;
  reducedMotion?: boolean;
}

function resolveArtUrl(file: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}art/${file}`;
}

export function CharacterWalkPreview({
  charId,
  name,
  reducedMotion = false,
}: CharacterWalkPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [facingLeft, setFacingLeft] = useState(false);
  const [brisk, setBrisk] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [frameIdx, setFrameIdx] = useState(0);

  const sheet = getCharWalkSheet(charId);

  useEffect(() => {
    if (!sheet) return;
    setLoaded(false);
    setFrameIdx(0);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let cancelled = false;
    let rafId = 0;

    const drawFrame = (fIdx: number, bobPx: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !img.complete || img.naturalWidth === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = 280;
      const cssH = 260;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      // Subtle indigo lantern floor shadow
      const groundY = 232;
      const shadowGrad = ctx.createRadialGradient(cssW * 0.5, groundY, 6, cssW * 0.5, groundY, 68);
      shadowGrad.addColorStop(0, 'rgba(3, 6, 12, 0.72)');
      shadowGrad.addColorStop(0.6, 'rgba(218, 178, 108, 0.14)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, groundY, 68, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rain-slick stone baseline hairline
      ctx.strokeStyle = 'rgba(206, 172, 110, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(46, groundY + 4);
      ctx.lineTo(cssW - 46, groundY + 4);
      ctx.stroke();

      const cellW = img.naturalWidth / sheet.frames;
      const cellH = img.naturalHeight;
      const targetH = 224;
      const targetW = (cellW / cellH) * targetH;

      ctx.save();
      ctx.translate(cssW * 0.5, groundY + 12 - bobPx);
      if (facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(
        img,
        fIdx * cellW,
        0,
        cellW,
        cellH,
        -targetW * 0.5,
        -targetH * sheet.footYFrac,
        targetW,
        targetH,
      );
      ctx.restore();
      ctx.restore();
    };

    img.onload = () => {
      if (cancelled) return;
      setLoaded(true);
      if (reducedMotion) {
        drawFrame(frameIdx % sheet.frames, 0);
        return;
      }
      let phase = 0;
      let last = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        const fps = brisk ? sheet.frames * 1.65 : sheet.frames * 1.05;
        phase = (phase + dt * fps) % sheet.frames;
        const idx = Math.floor(phase) % sheet.frames;
        const bob = Math.abs(Math.sin((phase / sheet.frames) * Math.PI * 2)) * 2.4;
        drawFrame(idx, bob);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    img.src = resolveArtUrl(sheet.file);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [sheet, facingLeft, brisk, reducedMotion, frameIdx]);

  if (!sheet) return null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex h-[260px] w-[280px] items-center justify-center">
        {!loaded && (
          <span className="text-xs tracking-[0.12em] text-[#9eb2c4]">步态图集载入中……</span>
        )}
        <canvas
          ref={canvasRef}
          className="h-[260px] w-[280px]"
          aria-label={`${name}侧身行进步态演示`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setFacingLeft((v) => !v)}
          className="flex min-h-[30px] items-center gap-1.5 border border-[#c9a86a]/38 bg-[#0e1522]/88 px-2.5 py-1 text-[#e6d6b5] transition-colors hover:border-[#f0cf8c] hover:text-[#fff5dd] cursor-pointer"
        >
          <FlipHorizontal2 className="h-3.5 w-3.5 text-[#d8b777]" />
          <span>{facingLeft ? '面朝左行' : '面朝右行'}</span>
        </button>

        {reducedMotion ? (
          <button
            type="button"
            onClick={() => setFrameIdx((f) => (f + 1) % sheet.frames)}
            className="flex min-h-[30px] items-center gap-1.5 border border-[#7ae8dd]/42 bg-[#0d222d]/85 px-2.5 py-1 text-[#b2f5ee] transition-colors hover:border-[#9cf7ef] cursor-pointer"
          >
            <Footprints className="h-3.5 w-3.5" />
            <span>
              单帧步进 ({(frameIdx % sheet.frames) + 1}/{sheet.frames})
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setBrisk((b) => !b)}
            className="flex min-h-[30px] items-center gap-1.5 border border-[#7ae8dd]/42 bg-[#0d222d]/85 px-2.5 py-1 text-[#b2f5ee] transition-colors hover:border-[#9cf7ef] cursor-pointer"
          >
            <Footprints className="h-3.5 w-3.5" />
            <span>{brisk ? '步速：急行' : '步速：缓步'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
