import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { XuanCornerMount } from './XuanOrnaments';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`yexun-cta group relative flex min-h-[38px] items-center gap-1.5 overflow-hidden border border-[#c9a86a]/50 bg-[#0d1624]/88 text-xs tracking-[0.06em] text-[#f7dca2] transition-colors hover:border-[#ebd094] hover:bg-[#16243a] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5' : 'px-3.5 py-2'
        }`}
      >
        <span
          className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff2cc]/28 to-transparent opacity-0"
          aria-hidden="true"
        />
        <Download className="relative h-3.5 w-3.5 shrink-0" />
        <span className="relative">安装到本地离线玩</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`yexun-cta group relative flex min-h-[38px] items-center gap-1.5 overflow-hidden border border-[#c9a86a]/45 bg-[#0d1624]/88 text-xs tracking-[0.06em] text-[#e4dfd4] transition-colors hover:border-[#ebd094] hover:text-[#fce2aa] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3 py-1.5' : 'px-3.5 py-2'
          }`}
        >
          <span
            className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff2cc]/24 to-transparent opacity-0"
            aria-hidden="true"
          />
          <Download className="relative h-3.5 w-3.5 text-[#e8c680] shrink-0" />
          <span className="relative">添加到主屏幕</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050c]/80 p-4 backdrop-blur-[4px]"
            role="dialog"
            aria-modal="true"
            aria-label="添加到主屏幕指引"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="yexun-xuan-surface yexun-modal-reveal relative w-full max-w-sm border border-[#c9a86a]/65 bg-gradient-to-b from-[#171410]/96 via-[#101520]/97 to-[#090f1a]/98 p-5 shadow-[0_28px_72px_rgba(2,5,12,0.9)]"
              onClick={(e) => e.stopPropagation()}
            >
              <XuanCornerMount insetClass="inset-1.5" variant="compact" />

              <div className="flex items-center justify-between border-b border-[#c9a86a]/25 pb-2.5">
                <h3 className="text-base font-medium tracking-[0.1em] text-[#f4ead6]">
                  在 iPhone / iPad 上安装《夜巡》
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 items-center justify-center border border-transparent text-[#9bb0c4] transition-colors hover:border-[#c9a86a]/35 hover:bg-white/5 hover:text-[#fff2d6] cursor-pointer"
                  aria-label="关闭指引"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3.5 space-y-2 text-xs leading-relaxed text-[#d7e2ec]">
                <li>1. 点击 Safari 底部工具栏中的「分享」按钮。</li>
                <li>2. 向下滑动菜单，选择「添加到主屏幕」。</li>
                <li>3. 点击右上角「添加」，即可像独立应用一样离线游玩。</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="yexun-cta relative mt-4 min-h-[40px] w-full overflow-hidden border border-[#c9a86a]/55 bg-gradient-to-b from-[#251d12]/88 to-[#15130f]/92 py-2 text-xs font-medium tracking-[0.12em] text-[#fce2aa] transition-colors hover:border-[#f0cf8c] hover:text-[#fff3d2] cursor-pointer"
              >
                <span
                  className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff2cc]/28 to-transparent opacity-0"
                  aria-hidden="true"
                />
                <span className="relative">知道了</span>
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineNotice() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="yexun-toast-in pointer-events-none fixed left-3 bottom-16 sm:bottom-3 z-40 flex items-center gap-2 border border-[#c9a86a]/55 bg-gradient-to-b from-[#171410]/92 to-[#090f1a]/94 px-3 py-1.5 text-xs tracking-[0.04em] text-[#f4d799] shadow-[0_10px_28px_rgba(2,6,14,0.7)] backdrop-blur-md">
      <span className="pointer-events-none absolute -left-px -top-px h-1.5 w-1.5 border-l border-t border-[#e2c282]/80" />
      <span className="pointer-events-none absolute -right-px -bottom-px h-1.5 w-1.5 border-r border-b border-[#e2c282]/80" />
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#e8c680]" />
      <span>离线模式 · 正在使用本地缓存游玩</span>
    </div>
  );
}
