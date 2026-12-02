/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  FastForward,
  Flame,
  Hand,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Pin,
  PinOff,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import { AntiqueScrollCurtain } from './components/AntiqueScrollCurtain';
import { ChapterClearCard } from './components/ChapterClearCard';
import { CodexDrawer, DrawerTab } from './components/CodexDrawer';
import { EpilogueOverlay } from './components/EpilogueOverlay';
import { findFolkloreTerms } from './components/GlossaryText';
import { InterludeOverlay } from './components/InterludeOverlay';
import { BESPOKE_STORY_ART_ENTRIES } from './components/storyArtRegistry';
import { LoadingOverlay } from './components/LoadingOverlay';
import { OpeningOverlay } from './components/OpeningOverlay';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { OfflineNotice } from './components/PWAInstallButton';
import { TitleScreenOverlay } from './components/TitleScreenOverlay';
import { ChaoshanLatticeFrame, XuanCornerMount } from './components/XuanOrnaments';
import {
  ACHIEVEMENTS,
  CHAPTER_SUBTITLES,
  CLUES,
  ClueDef,
  CodexStore,
  EndingBranch,
  FolkloreTermDef,
  LORE_ITEMS,
  ToastNotice,
} from './game/codex';
import { CHAPTER_TITLES, VIEW_H, VIEW_W } from './game/data';
import { InterludeId } from './game/expandedStory';
import { YexunEngine } from './game/engine';
import { GamepadController } from './game/gamepad';
import { captureFullJourneyPostcard, captureStagePostcard } from './game/postcard';
import { renderGame } from './game/renderer';

const INITIAL_BOOT_ASSETS = ['opening_kv.webp', 'bg_realm.webp', 'bg_spirit.webp'];
const CLASSICAL_VOLUMES = ['第壹卷', '第贰卷', '第叁卷', '第肆卷', '第伍卷', '第陆卷', '第柒卷', '第捌卷'];
const QINGSHEN_GLYPHS = ['请', '神', '入', '景'] as const;

interface ChapterMiniatureMeta {
  chapter: number;
  volume: string;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
}

function getChapterMiniatureMeta(ch: number): ChapterMiniatureMeta {
  const idx = Math.max(0, Math.min(CHAPTER_TITLES.length - 1, ch - 1));
  const fullTitle = CHAPTER_TITLES[idx] ?? `第 ${ch} 章`;
  const parts = fullTitle.split('·');
  const shortTitle = (parts[1] ?? fullTitle).trim();
  return {
    chapter: ch,
    volume: CLASSICAL_VOLUMES[idx] ?? `第${ch}卷`,
    shortTitle,
    fullTitle,
    subtitle: CHAPTER_SUBTITLES[idx] ?? '',
  };
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageSlotRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const engineRef = useRef<YexunEngine | null>(null);
  const codexRef = useRef<CodexStore | null>(null);
  const stageSizeRef = useRef({ width: VIEW_W, height: VIEW_H });

  const [ready, setReady] = useState(false);
  const [loadState, setLoadState] = useState({
    progress: 0,
    loaded: 0,
    total: INITIAL_BOOT_ASSETS.length,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('log');
  const drawerOpenRef = useRef(false);
  const guideOpenRef = useRef(false);
  const syncCanvasDprRef = useRef<() => void>(() => {});
  const [uiTick, setUiTick] = useState(0);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [clueSpotlight, setClueSpotlight] = useState<{ key: number; clue: ClueDef } | null>(null);
  const clueSpotlightTimerRef = useRef<number | null>(null);
  const [unreadCodexCount, setUnreadCodexCount] = useState(0);
  const [stageSize, setStageSize] = useState({ width: VIEW_W, height: VIEW_H });
  const [isMobileHud, setIsMobileHud] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState(false);
  const [portraitTipDismissed, setPortraitTipDismissed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionNewClues, setSessionNewClues] = useState<string[]>([]);
  const [sessionNewAchievements, setSessionNewAchievements] = useState<string[]>([]);
  const [playingSoundscape, setPlayingSoundscape] = useState<string | null>(null);
  const [postcardNotice, setPostcardNotice] = useState<string | null>(null);
  const [stageNotice, setStageNotice] = useState<string | null>(null);
  const [activeGlossary, setActiveGlossary] = useState<FolkloreTermDef[] | null>(null);
  const activeGlossaryRef = useRef<FolkloreTermDef[] | null>(null);
  const [chapterRitual, setChapterRitual] = useState<{
    key: number;
    chapter: number;
    fadingOut: boolean;
  } | null>(null);
  const [bootRitualStage, setBootRitualStage] = useState<'active' | 'fading' | 'done'>('active');
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarPulse, setSidebarPulse] = useState(false);
  const sidebarPulseTimerRef = useRef<number | null>(null);
  const prevSidebarOpenRef = useRef<boolean>(false);
  const prevSidebarVisibleRef = useRef<boolean>(false);
  const sidebarSwipeRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const activeCanvasPointerIdRef = useRef<number | null>(null);
  const lastPointerDownTsRef = useRef<number>(0);
  const activeTouchIdRef = useRef<number | null>(null);
  const [chapterLoadTimedOut, setChapterLoadTimedOut] = useState(false);
  const lastIncenseSecRef = useRef<number>(-1);
  const prevGlossaryKeyRef = useRef<string>('');
  const prevPlayChapterKeyRef = useRef<string>('nonplay:0');
  const ritualSeqRef = useRef(0);
  const postcardTimerRef = useRef<number | null>(null);
  const stageNoticeTimerRef = useRef<number | null>(null);

  const triggerSidebarPulse = useCallback((ms = 2600) => {
    setSidebarPulse(true);
    if (sidebarPulseTimerRef.current !== null) {
      window.clearTimeout(sidebarPulseTimerRef.current);
    }
    sidebarPulseTimerRef.current = window.setTimeout(() => {
      setSidebarPulse(false);
      sidebarPulseTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(() => {
    activeGlossaryRef.current = activeGlossary;
  }, [activeGlossary]);

  const openStageGlossary = useCallback((terms: FolkloreTermDef[]) => {
    if (terms.length === 0) return;
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playPageTurn(1);
    setActiveGlossary(terms);
    engineRef.current?.setUiPaused(true);
  }, []);

  const closeStageGlossary = useCallback(() => {
    setActiveGlossary(null);
    if (!drawerOpenRef.current) {
      engineRef.current?.setUiPaused(false);
    }
  }, []);

  const showStageNotice = useCallback((msg: string) => {
    setStageNotice(msg);
    if (stageNoticeTimerRef.current !== null) {
      window.clearTimeout(stageNoticeTimerRef.current);
    }
    stageNoticeTimerRef.current = window.setTimeout(() => {
      setStageNotice(null);
      stageNoticeTimerRef.current = null;
    }, 3200);
  }, []);

  const handleCapturePostcard = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = captureStagePostcard(engine);
    setPostcardNotice(res.message);
    showStageNotice(res.message);
    if (postcardTimerRef.current !== null) {
      window.clearTimeout(postcardTimerRef.current);
    }
    postcardTimerRef.current = window.setTimeout(() => {
      setPostcardNotice(null);
      postcardTimerRef.current = null;
    }, 3400);
  }, [showStageNotice]);

  const handleExportJourneyPostcard = useCallback(async () => {
    const codex = codexRef.current;
    if (!codex) return;
    const res = await captureFullJourneyPostcard(codex.state, {
      totalClues: CLUES.length,
      totalLore: LORE_ITEMS.length,
      totalAchievements: ACHIEVEMENTS.length,
    });
    showStageNotice(res.message);
  }, [showStageNotice]);

  const handleToggleSoundscape = useCallback((ambKind: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.startSoundscapePreview(ambKind);
    setPlayingSoundscape(engine.audio.getSoundscapePreviewKind());
  }, []);

  const handlePlaySoundscapeSample = useCallback((fxKind: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.playSoundscapeSample(fxKind);
  }, []);

  const vibrateTap = useCallback((ms = 10) => {
    const engine = engineRef.current;
    if (engine && (!engine.hapticsEnabled || engine.reducedMotion)) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore browsers blocking vibration without gesture
      }
    }
  }, []);

  const handleGuideOpenChange = useCallback((open: boolean) => {
    guideOpenRef.current = open;
  }, []);

  const pushToasts = useCallback((items: ToastNotice[]) => {
    if (items.length === 0) return;
    const hasAchievement = items.some((i) => i.kind === 'achievement');
    const hasNonAchievement = items.some((i) => i.kind !== 'achievement');
    if (hasNonAchievement) {
      engineRef.current?.audio.playClueChime();
    }
    if (hasAchievement) {
      engineRef.current?.audio.playAchievementDrumSeal(hasNonAchievement ? 0.11 : 0);
      vibrateTap(18);
    }
    if (!drawerOpenRef.current) {
      setUnreadCodexCount((c) => Math.min(99, c + items.length));
    }
    const newClueTitles = new Set(
      items.filter((i) => i.kind === 'clue').map((i) => i.subtitle),
    );
    if (newClueTitles.size > 0) {
      const matchedClues = CLUES.filter((c) => newClueTitles.has(c.title));
      const matched = matchedClues.map((c) => c.id);
      if (matched.length > 0) {
        setSessionNewClues((prev) => Array.from(new Set([...prev, ...matched])));
      }
      const featured = matchedClues[matchedClues.length - 1];
      if (featured && !drawerOpenRef.current) {
        engineRef.current?.audio.playEditorialCutIn('clue');
        if (clueSpotlightTimerRef.current != null) {
          window.clearTimeout(clueSpotlightTimerRef.current);
        }
        setClueSpotlight({ key: Date.now(), clue: featured });
        clueSpotlightTimerRef.current = window.setTimeout(() => {
          setClueSpotlight(null);
          clueSpotlightTimerRef.current = null;
        }, 2650);
      }
    }
    const newAchTitles = new Set(
      items.filter((i) => i.kind === 'achievement').map((i) => i.subtitle),
    );
    if (newAchTitles.size > 0) {
      const matched = ACHIEVEMENTS.filter((a) => newAchTitles.has(a.title)).map((a) => a.id);
      if (matched.length > 0) {
        setSessionNewAchievements((prev) => Array.from(new Set([...prev, ...matched])));
      }
    }
    setToasts((prev) => [...prev, ...items].slice(-2));
    for (const item of items) {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 3200);
    }
  }, [vibrateTap]);

  const syncCodex = useCallback(() => {
    const engine = engineRef.current;
    const codex = codexRef.current;
    if (!engine || !codex) return;
    const newlyUnlocked = codex.syncFromEngine(engine);
    if (newlyUnlocked.length > 0) {
      pushToasts(newlyUnlocked);
    }
  }, [pushToasts]);

  const openDrawer = useCallback((tab: DrawerTab) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playPageTurn();
    setUnreadCodexCount(0);
    setDrawerTab(tab);
    setDrawerOpen(true);
    engineRef.current?.setUiPaused(true);
  }, []);

  const handleTabChange = useCallback((nextTab: DrawerTab, direction: 1 | -1 = 1) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playPageTurn(direction);
    setDrawerTab(nextTab);
  }, []);

  const handlePageTurn = useCallback((direction: 1 | -1 = 1) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playPageTurn(direction);
  }, []);

  const handleStoryBeatCue = useCallback((kind: 'cutin' | 'jolt' | 'ember') => {
    const engine = engineRef.current;
    if (!engine) return;
    if (kind === 'jolt') {
      engine.audio.playEditorialCutIn('jolt');
    } else if (kind === 'ember') {
      engine.audio.playIncenseRekindle();
    } else {
      engine.audio.playEditorialCutIn('clue');
    }
  }, []);

  const handleDeduceCaseEdge = useCallback((fromId: string, toId: string) => {
    const codex = codexRef.current;
    if (!codex) {
      return { added: false, solvedCount: 0, totalCount: 11, allSolved: false };
    }
    const res = codex.deduceCaseEdge(fromId, toId);
    setUiTick((t) => (t + 1) % 100000);
    return res;
  }, []);

  const handleCaseFeedback = useCallback((kind: 'snap' | 'solved_all' | 'miss' | 'pick') => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.unlock();
    if (kind === 'solved_all') {
      engine.audio.playRedThreadSnap(true);
      window.setTimeout(() => engine.audio.playSealStamp(), 220);
    } else if (kind === 'snap') {
      engine.audio.playRedThreadSnap(false);
    } else if (kind === 'miss') {
      engine.audio.playInkTether(true);
    } else {
      engine.audio.playPageTurn(1);
    }
  }, []);

  const closeDrawer = useCallback(() => {
    engineRef.current?.audio.stopSoundscapePreview();
    setPlayingSoundscape(null);
    setDrawerOpen(false);
    engineRef.current?.setUiPaused(false);
  }, []);

  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);

  useEffect(() => {
    const engine = new YexunEngine();
    for (const [storyPath, resolvedUrl] of BESPOKE_STORY_ART_ENTRIES) {
      engine.assets.registerExternalUrl(storyPath, resolvedUrl);
    }
    const codex = new CodexStore();
    engine.useExternalPauseUi = true;
    engine.useExternalEndingUi = true;
    engineRef.current = engine;
    codexRef.current = codex;
    (window as Window & { __yexunEngine?: YexunEngine }).__yexunEngine = engine;

    // Initial passive codex sync (backfills existing saves / clearVariant)
    codex.syncFromEngine(engine);

    engine.onHintUsed = (ch) => {
      codex.recordHint(ch);
      setUiTick((t) => (t + 1) % 100000);
    };
    engine.onRetryUsed = (ch) => {
      codex.recordRetry(ch);
      setUiTick((t) => (t + 1) % 100000);
    };
    engine.onPlayTimeTick = (ch, dtSec) => {
      codex.recordPlayTime(ch, dtSec);
    };

    engine.onStateChange = () => {
      const newlyUnlocked = codex.syncFromEngine(engine);
      if (newlyUnlocked.length > 0) {
        pushToasts(newlyUnlocked);
      }
      const isPlayable = ['tutorial', 'explore', 'playing'].includes(engine.phase);
      const nextKey = isPlayable ? `play:${engine.chapter}` : 'nonplay:0';
      if (isPlayable && nextKey !== prevPlayChapterKeyRef.current) {
        ritualSeqRef.current += 1;
        setChapterRitual({
          key: ritualSeqRef.current,
          chapter: engine.chapter,
          fadingOut: false,
        });
      } else if (!isPlayable && prevPlayChapterKeyRef.current.startsWith('play:')) {
        setChapterRitual(null);
      }
      prevPlayChapterKeyRef.current = nextKey;
      setUiTick((t) => (t + 1) % 100000);
    };

    let cancelled = false;
    let fontDone = false;

    const updateLoadProgress = () => {
      if (cancelled) return;
      const p = engine.assets.getProgress(INITIAL_BOOT_ASSETS);
      const totalSteps = p.total + 1;
      const doneSteps = p.loaded + (fontDone ? 1 : 0);
      setLoadState({
        progress: totalSteps > 0 ? doneSteps / totalSteps : 1,
        loaded: p.loaded,
        total: p.total,
      });
      if (engine.phase !== 'title') {
        setUiTick((t) => (t + 1) % 100000);
      }
    };

    const unsubAssets = engine.assets.subscribe(updateLoadProgress);
    updateLoadProgress();

    const loadInitial = async () => {
      try {
        const fontTask = Promise.race([
          document.fonts.load('24px "LXGWWenKai"'),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]).finally(() => {
          fontDone = true;
          updateLoadProgress();
        });

        const assetTasks = INITIAL_BOOT_ASSETS.map((file) =>
          engine.assets.waitFor(file, 2000),
        );

        await Promise.all([fontTask, ...assetTasks]);
      } catch {
        // Fallback if font or image preload times out
      }
      if (!cancelled) {
        const p = engine.assets.getProgress(INITIAL_BOOT_ASSETS);
        setLoadState({
          progress: 1,
          loaded: p.total,
          total: p.total,
        });
        setReady(true);
      }
    };
    loadInitial();

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dprCap =
        engine.fxQuality === 'low' ? 1.25 : engine.fxQuality === 'medium' ? 1.6 : 2;
      const deviceDpr = window.devicePixelRatio || 1;
      const stageW = stageSizeRef.current.width || VIEW_W;
      const displayScale = (stageW / VIEW_W) * deviceDpr;
      const effectiveScale = Math.min(Math.max(1, displayScale), dprCap);
      const nextW = Math.round(VIEW_W * effectiveScale);
      const nextH = Math.round(VIEW_H * effectiveScale);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      if (!ctxRef.current) {
        ctxRef.current = canvas.getContext('2d');
      }
    };
    syncCanvasDprRef.current = syncCanvasSize;

    const handleResize = () => {
      const winW = window.visualViewport?.width ?? window.innerWidth;
      const winH = window.visualViewport?.height ?? window.innerHeight;
      const slot = stageSlotRef.current;
      const availW = Math.max(240, Math.floor(slot?.clientWidth || winW));
      const availH = Math.max(135, Math.floor(slot?.clientHeight || winH));
      const nextStageW = Math.max(240, Math.floor(Math.min(availW, (availH * 16) / 9)));
      const nextStageH = Math.max(135, Math.floor((nextStageW * 9) / 16));

      if (
        stageSizeRef.current.width !== nextStageW ||
        stageSizeRef.current.height !== nextStageH
      ) {
        stageSizeRef.current = { width: nextStageW, height: nextStageH };
        setStageSize({ width: nextStageW, height: nextStageH });
      }

      engine.viewportW = winW;
      const coarse =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      const mobile = winW < 860 || (coarse && (winW < 1120 || winH < 560));
      const portrait = winH > winW * 1.08;
      const portraitPhone = portrait && (coarse || winW < 560);
      engine.useExternalTouchBar = mobile;
      setIsMobileHud(mobile);
      setIsPortraitViewport(portrait);
      setIsPortraitMobile(mobile && portraitPhone);
      setIsShortLandscape(!portrait && winH < 450);
      syncCanvasSize();
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', handleResize);
    let slotResizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageSlotRef.current) {
      slotResizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      slotResizeObserver.observe(stageSlotRef.current);
    }

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    const onWheel = (e: WheelEvent) => {
      if (drawerOpenRef.current || guideOpenRef.current || engine.paused) return;
      if (engine.chapter >= 2 && ['tutorial', 'explore', 'playing'].includes(engine.phase)) {
        e.preventDefault();
        engine.onWheel(e.deltaX, e.deltaY);
      }
    };
    const canvasEl = canvasRef.current;
    canvasEl?.addEventListener('wheel', onWheel, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      if (guideOpenRef.current) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isFormControl =
        targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (e.code === 'Tab' || e.code === 'F8' || e.code === 'F9') e.preventDefault();
      if (e.code === 'F8' || e.code === 'F9') {
        engine.onKeyDown(e.code, e.key);
        return;
      }
      if (
        !isFormControl &&
        !drawerOpenRef.current &&
        !engine.paused &&
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home'].includes(e.code)
      ) {
        e.preventDefault();
      }

      if (e.code === 'Escape' && activeGlossaryRef.current) {
        setActiveGlossary(null);
        if (!drawerOpenRef.current) engine.setUiPaused(false);
        return;
      }
      if (e.code === 'Escape' && drawerOpenRef.current) {
        engine.audio.stopSoundscapePreview();
        setPlayingSoundscape(null);
        setDrawerOpen(false);
        engine.setUiPaused(false);
        return;
      }
      if (e.key.toLowerCase() === 'l') {
        if (drawerOpenRef.current) {
          engine.audio.stopSoundscapePreview();
          setPlayingSoundscape(null);
          setDrawerOpen(false);
          engine.setUiPaused(false);
        } else if (
          ['title', 'tutorial', 'explore', 'playing', 'failure'].includes(engine.phase)
        ) {
          engine.audio.unlock();
          engine.audio.playPageTurn(1);
          setUnreadCodexCount(0);
          setDrawerTab(engine.phase === 'title' ? 'chapters' : 'log');
          setDrawerOpen(true);
          engine.setUiPaused(true);
        }
        return;
      }
      if (drawerOpenRef.current) return;

      if (
        !isFormControl &&
        e.key.toLowerCase() === 'p' &&
        ['tutorial', 'explore', 'playing', 'failure', 'ending'].includes(engine.phase)
      ) {
        e.preventDefault();
        const res = captureStagePostcard(engine);
        setPostcardNotice(res.message);
        showStageNotice(res.message);
        return;
      }

      if (engine.transitionT >= 0 && (e.code === 'Enter' || e.code === 'Space')) {
        engine.dismissTransition();
        return;
      }
      if (e.repeat && e.key.toLowerCase() === 'e' && engine.ch1UmbrellaCharging) {
        return;
      }
      const lowerKey = e.key.toLowerCase();
      if (
        ['tutorial', 'explore', 'playing', 'failure'].includes(engine.phase) &&
        (e.code === 'Tab' ||
          lowerKey === 'q' ||
          lowerKey === 'f' ||
          lowerKey === 'h' ||
          lowerKey === 'r' ||
          lowerKey === '1' ||
          lowerKey === '4')
      ) {
        triggerSidebarPulse(2400);
      }
      engine.onKeyDown(e.code, e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      engine.onKeyUp(e.code, e.key);
    };
    const onWindowBlur = () => {
      engine.clearPanKeys();
    };

    const gamepad = new GamepadController();
    let rafId = 0;
    let lastTime = performance.now();

    let autoPausedByHidden = false;
    const onVisibilityChange = () => {
      if (document.hidden) {
        engine.clearPanKeys();
        engine.audio.setPageHidden(true);
        if (
          (engine.phase === 'playing' || engine.phase === 'explore') &&
          !engine.paused &&
          !drawerOpenRef.current
        ) {
          engine.setPaused(true);
          autoPausedByHidden = true;
        }
      } else {
        lastTime = performance.now();
        engine.audio.setPageHidden(false);
        if (autoPausedByHidden) {
          autoPausedByHidden = false;
          showStageNotice('切离页面期间已自动护香暂停，可随时继续夜巡');
        }
      }
    };
    const onPageHide = () => {
      engine.clearPanKeys();
      engine.audio.setPageHidden(true);
      if (engine.phase === 'playing' && !engine.paused) {
        engine.setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    const onFirstTouchUnlock = () => {
      engine.audio.unlock();
    };
    window.addEventListener('touchstart', onFirstTouchUnlock, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const frame = (now: number) => {
      if (!document.hidden) {
        const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;

        gamepad.poll(dt, engine, {
          drawerOpen: drawerOpenRef.current,
          guideOpen: guideOpenRef.current,
          onToggleDrawer: () => {
            if (drawerOpenRef.current) {
              engine.audio.stopSoundscapePreview();
              setPlayingSoundscape(null);
              setDrawerOpen(false);
              engine.setUiPaused(false);
            } else {
              engine.audio.playPageTurn(1);
              setUnreadCodexCount(0);
              setDrawerTab(engine.phase === 'title' ? 'chapters' : 'log');
              setDrawerOpen(true);
              engine.setUiPaused(true);
            }
          },
          onCloseDrawer: () => {
            engine.audio.stopSoundscapePreview();
            setPlayingSoundscape(null);
            setDrawerOpen(false);
            engine.setUiPaused(false);
          },
          onUiSync: () => {
            setUiTick((t) => (t + 1) % 100000);
          },
        });

        engine.tick(dt);

        if (engine.phase === 'playing' && !engine.paused) {
          const sec = Math.floor(Math.max(0, engine.remaining));
          if (sec !== lastIncenseSecRef.current) {
            lastIncenseSecRef.current = sec;
            setUiTick((t) => (t + 1) % 100000);
          }
        } else {
          lastIncenseSecRef.current = -1;
        }

        const canvas = canvasRef.current;
        const ctx = ctxRef.current ?? canvas?.getContext('2d') ?? null;
        if (canvas && ctx) {
          ctxRef.current = ctx;
          const dpr = canvas.width / VIEW_W;
          ctx.save();
          ctx.scale(dpr, dpr);
          renderGame(ctx, engine);
          ctx.restore();
        }
      } else {
        lastTime = now;
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      unsubAssets();
      cancelAnimationFrame(rafId);
      canvasEl?.removeEventListener('wheel', onWheel);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('resize', handleResize);
      vv?.removeEventListener('resize', handleResize);
      slotResizeObserver?.disconnect();
      window.removeEventListener('touchstart', onFirstTouchUnlock);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      if (postcardTimerRef.current !== null) window.clearTimeout(postcardTimerRef.current);
      if (stageNoticeTimerRef.current !== null) window.clearTimeout(stageNoticeTimerRef.current);
      if (sidebarPulseTimerRef.current !== null) window.clearTimeout(sidebarPulseTimerRef.current);
      ctxRef.current = null;
      engine.dispose();
    };
  }, [pushToasts, triggerSidebarPulse]);

  const toVirtual = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  const findSubtitleTermAt = (vx: number, vy: number): string | null => {
    const eng = engineRef.current;
    if (!eng || eng.paused || drawerOpenRef.current || activeGlossaryRef.current) return null;
    for (let i = 0; i < eng.dialogueTermHits.length; i++) {
      const h = eng.dialogueTermHits[i];
      if (vx >= h.x && vx <= h.x + h.w && vy >= h.y && vy <= h.y + h.h) {
        return h.term;
      }
    }
    return null;
  };

  const openGlossaryFocusedOn = useCallback(
    (termName: string, terms: FolkloreTermDef[]) => {
      if (terms.length === 0) return;
      const ordered = [
        ...terms.filter((t) => t.term === termName),
        ...terms.filter((t) => t.term !== termName),
      ];
      openStageGlossary(ordered);
    },
    [openStageGlossary],
  );

  const dispatchCanvasDown = (
    clientX: number,
    clientY: number,
    pType: 'mouse' | 'touch' | 'pen',
  ): boolean => {
    if (pType === 'touch' && sidebarPinned) {
      setSidebarPinned(false);
      setSidebarHovered(false);
    }
    const pt = toVirtual(clientX, clientY);
    const hitTerm = findSubtitleTermAt(pt.x, pt.y);
    if (hitTerm) {
      const eng = engineRef.current;
      const matched = eng?.dialogue ? findFolkloreTerms(eng.dialogue) : [];
      if (matched.length > 0) {
        vibrateTap(8);
        openGlossaryFocusedOn(hitTerm, matched);
        return false;
      }
    }
    engineRef.current?.onPointerDown(pt, pType);
    syncCodex();
    return true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      e.pointerType !== 'mouse' &&
      activeCanvasPointerIdRef.current !== null &&
      e.pointerId !== activeCanvasPointerIdRef.current
    ) {
      return;
    }
    const pt = toVirtual(e.clientX, e.clientY);
    const eng = engineRef.current;
    if (eng) {
      eng.hoveredDialogueTerm = e.pointerType === 'mouse' ? (findSubtitleTermAt(pt.x, pt.y) ?? '') : '';
      eng.onPointerMove(pt);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (
      e.pointerType !== 'mouse' &&
      activeCanvasPointerIdRef.current !== null &&
      activeCanvasPointerIdRef.current !== e.pointerId
    ) {
      return;
    }
    lastPointerDownTsRef.current = performance.now();
    const pType =
      e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse';
    const started = dispatchCanvasDown(e.clientX, e.clientY, pType);
    if (!started) return;
    activeCanvasPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // iOS Safari / WebView iframes may throw NotFoundError on touch pointer capture
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      activeCanvasPointerIdRef.current !== null &&
      e.pointerId !== activeCanvasPointerIdRef.current
    ) {
      return;
    }
    activeCanvasPointerIdRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore WebKit capture release errors
    }
    engineRef.current?.onPointerUp();
    syncCodex();
  };

  // Deduplicated TouchEvent fallback for mobile WebViews/iframes where PointerEvents may be suppressed
  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (performance.now() - lastPointerDownTsRef.current < 80) return;
    if (activeTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    activeTouchIdRef.current = touch.identifier;
    dispatchCanvasDown(touch.clientX, touch.clientY, 'touch');
  };

  const handleCanvasTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchIdRef.current) {
        const pt = toVirtual(touch.clientX, touch.clientY);
        engineRef.current?.onPointerMove(pt);
        break;
      }
    }
  };

  const handleCanvasTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchIdRef.current) {
        activeTouchIdRef.current = null;
        engineRef.current?.onPointerUp();
        syncCodex();
        break;
      }
    }
  };

  const handleStartChapter = useCallback(
    (ch: number, restart: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      closeDrawer();
      setSessionNewClues([]);
      setSessionNewAchievements([]);
      codexRef.current?.resetRunRecordNotice();
      engine.setPaused(false);
      // Force ritual refresh even when replaying the same chapter from scratch
      if (restart && !(ch === 1 && !engine.hasSave)) {
        prevPlayChapterKeyRef.current = 'nonplay:0';
      }
      engine.startChapterByNumber(ch, restart);
      setUiTick((t) => (t + 1) % 100000);
    },
    [closeDrawer],
  );

  const handleReplayEnding = useCallback(
    (branch: EndingBranch) => {
      const engine = engineRef.current;
      if (!engine) return;
      closeDrawer();
      engine.reviewEnding(branch);
      setUiTick((t) => (t + 1) % 100000);
    },
    [closeDrawer],
  );

  const handleReplayInterlude = useCallback(
    (id: InterludeId) => {
      const engine = engineRef.current;
      if (!engine) return;
      closeDrawer();
      engine.setPaused(false);
      engine.startInterlude(id);
      setUiTick((t) => (t + 1) % 100000);
    },
    [closeDrawer],
  );

  const handleExportBackup = useCallback(() => {
    const codex = codexRef.current;
    if (!codex) return;
    const payload = codex.exportBackupBundle();
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const a = document.createElement('a');
    a.href = url;
    a.download = `yexun-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleImportBackup = useCallback((raw: string) => {
    const codex = codexRef.current;
    const engine = engineRef.current;
    if (!codex || !engine) {
      return { ok: false, message: '引擎尚未就绪，请稍后重试。' };
    }
    const res = codex.importBackupBundle(raw);
    if (res.ok) {
      engine.reloadAllFromStorage();
      codex.syncFromEngine(engine);
      setUiTick((t) => (t + 1) % 100000);
    }
    return res;
  }, []);

  const engine = engineRef.current;
  const codexState = codexRef.current?.state ?? {
    clues: [],
    lore: [],
    achievements: {},
    clearedChapters: [],
    unlockedEndings: [],
    chapterPlayTimeSec: {},
    hintsUsedByChapter: {},
    retriesByChapter: {},
    bestRemainingByChapter: {},
    chapterMastery: {},
  };
  const inPlayHud =
    engine != null &&
    ['tutorial', 'explore', 'playing', 'failure'].includes(engine.phase) &&
    !engine.paused;
  const onTitle = engine != null && engine.phase === 'title';
  const history = engine?.history ?? [];
  const hasSaves = engine
    ? [
        engine.hasSave,
        engine.hasSave2,
        engine.hasSave3,
        engine.hasSave4,
        engine.hasSave5,
        engine.hasSave6,
        engine.hasSave7,
        engine.hasSave8,
      ]
    : [false, false, false, false, false, false, false, false];

  const activeDialogueTerms = useMemo(
    () => (inPlayHud && engine?.dialogue ? findFolkloreTerms(engine.dialogue) : []),
    [inPlayHud, engine?.dialogue],
  );
  const activeGlossaryKey = activeDialogueTerms.map((t) => t.term).join('|');

  useEffect(() => {
    if (activeGlossaryKey && activeGlossaryKey !== prevGlossaryKeyRef.current) {
      triggerSidebarPulse(3000);
    }
    prevGlossaryKeyRef.current = activeGlossaryKey;
  }, [activeGlossaryKey, triggerSidebarPulse]);

  const sidebarVisible = inPlayHud && !drawerOpen && !activeGlossary;
  const sidebarOpen = sidebarVisible && (sidebarHovered || sidebarPinned);
  const sidebarSlideDurationMs = engine?.reducedMotion ? 150 : 340;

  useEffect(() => {
    if (drawerOpen || activeGlossary != null || !inPlayHud) {
      setSidebarHovered(false);
    }
  }, [drawerOpen, activeGlossary, inPlayHud]);

  // Synchronize sandalwood roller friction foley 1:1 with the Scroll Sidebar slide animation
  useEffect(() => {
    const wasVisible = prevSidebarVisibleRef.current;
    const wasOpen = prevSidebarOpenRef.current;
    if (sidebarVisible && wasVisible && sidebarOpen !== wasOpen) {
      const eng = engineRef.current;
      if (eng) {
        eng.audio.unlock();
        eng.audio.playSandalwoodRollerSlide(
          sidebarOpen ? 'open' : 'close',
          sidebarSlideDurationMs / 1000,
        );
      }
    }
    prevSidebarVisibleRef.current = sidebarVisible;
    prevSidebarOpenRef.current = sidebarOpen;
  }, [sidebarVisible, sidebarOpen, sidebarSlideDurationMs]);

  const desktopHudScale = Math.min(1, Math.max(0.76, stageSize.width / 1180));

  const isPlayablePhase =
    engine != null && ['tutorial', 'explore', 'playing'].includes(engine.phase);
  const activeChapterNum = chapterRitual?.chapter ?? engine?.chapter ?? 1;
  const activeChapterFiles =
    engine != null && isPlayablePhase ? engine.getChapterArtFiles(activeChapterNum) : [];
  const activeChapterProgress =
    engine != null && activeChapterFiles.length > 0
      ? engine.assets.getProgress(activeChapterFiles)
      : { loaded: 0, total: 0, ratio: 1 };
  const activeChapterBgFiles = activeChapterFiles.filter((f) => f.startsWith('bg'));
  const activeChapterBgProgress =
    engine != null && activeChapterBgFiles.length > 0
      ? engine.assets.getProgress(activeChapterBgFiles)
      : { loaded: 0, total: 0, ratio: 1 };

  const isChapterAssetsLoading =
    ready &&
    isPlayablePhase &&
    activeChapterProgress.total > 0 &&
    activeChapterProgress.loaded < activeChapterProgress.total;
  const isChapterBgLoading =
    ready &&
    isPlayablePhase &&
    activeChapterBgProgress.total > 0 &&
    activeChapterBgProgress.loaded < activeChapterBgProgress.total;

  const activeChapterMeta = isPlayablePhase ? getChapterMiniatureMeta(activeChapterNum) : null;
  const reducedMotionEnabled = engine?.reducedMotion ?? false;

  // Reset boot「请神帖」state if initial engine assets reload
  useEffect(() => {
    if (!ready) {
      setBootRitualStage('active');
    }
  }, [ready]);

  // Safety timeout so slow/flaky mobile networks can never permanently trap AntiqueScrollCurtain over the stage
  useEffect(() => {
    setChapterLoadTimedOut(false);
    if (!isChapterAssetsLoading && !isChapterBgLoading) return;
    const timer = window.setTimeout(() => {
      setChapterLoadTimedOut(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [activeChapterNum, chapterRitual?.key, isChapterAssetsLoading, isChapterBgLoading]);

  const showBootQingshen = bootRitualStage !== 'done' && !isPlayablePhase;
  const showScrollCurtain =
    showBootQingshen || (isChapterBgLoading && !chapterLoadTimedOut) || chapterRitual != null;
  const showQingshenOverlay = !showScrollCurtain && isChapterAssetsLoading;
  const scrollCurtainReadyToReveal = showBootQingshen
    ? ready
    : ready && (chapterLoadTimedOut || (!isChapterBgLoading && !isChapterAssetsLoading));
  const scrollLoadingProgress =
    isChapterBgLoading || isChapterAssetsLoading
      ? activeChapterProgress.ratio
      : loadState.progress;
  const qingshenChapterProgressPct =
    activeChapterProgress.total > 0
      ? Math.round((activeChapterProgress.loaded / activeChapterProgress.total) * 100)
      : 100;

  const handleScrollUnfoldStart = useCallback(() => {
    engineRef.current?.audio.playScrollUnfurl('open', 0.78);
    vibrateTap(8);
  }, [vibrateTap]);

  const handleScrollRevealComplete = useCallback(() => {
    setBootRitualStage((prev) => (prev !== 'done' ? 'done' : prev));
    setChapterRitual(null);
  }, []);

  const handleScrollDragAudioStart = useCallback(() => {
    engineRef.current?.audio.startScrollDragSound();
  }, []);

  const handleScrollDragAudioUpdate = useCallback((speedNorm: number, progress: number) => {
    engineRef.current?.audio.updateScrollDragSound(speedNorm, progress);
  }, []);

  const handleScrollDragAudioStop = useCallback(
    (outcome: 'commit' | 'snapback' | 'cancel', releaseSpeedNorm: number) => {
      engineRef.current?.audio.stopScrollDragSound(outcome, releaseSpeedNorm);
    },
    [],
  );

  const handleScrollBrushCue = useCallback((kind: 'stroke' | 'pause' | 'cinnabar') => {
    engineRef.current?.audio.playCalligraphyBrushCue(kind);
  }, []);

  const scrollCurtainRef = useRef<HTMLDivElement | null>(null);
  const leftRollerRef = useRef<HTMLDivElement | null>(null);
  const rightRollerRef = useRef<HTMLDivElement | null>(null);

  const titleOverlayNode =
    onTitle && ready && engine ? (
      <TitleScreenOverlay
        hasSaves={hasSaves}
        clearedChapters={codexState.clearedChapters}
        bestRemainingByChapter={codexState.bestRemainingByChapter}
        chapterMastery={codexState.chapterMastery}
        allClear={engine.allClear}
        clueCount={codexState.clues.length}
        loreCount={codexState.lore.length}
        volMute={engine.audio.volMute}
        reducedMotion={engine.reducedMotion}
        stageWidth={stageSize.width}
        stageHeight={stageSize.height}
        isPortraitViewport={isPortraitViewport}
        onStartChapter={(ch, restart) => {
          engine.audio.unlock();
          handleStartChapter(ch, restart);
        }}
        onOpenDrawer={openDrawer}
        onToggleMute={() => {
          engine.audio.unlock();
          engine.audio.volMute = !engine.audio.volMute;
          engine.audio.applyVolumes();
          engine.saveSettings();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onToggleFullscreen={() => {
          engine.toggleFullscreen();
        }}
        onEnterEpilogue={() => {
          engine.audio.unlock();
          engine.enterEpilogue();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onGuideOpenChange={handleGuideOpenChange}
        onMenuNavSound={() => {
          engine.audio.unlock();
          engine.audio.playUiTick(true, { speedRatio: 0.85, emphasis: 0.55 });
        }}
      />
    ) : null;

  const openingOverlayNode =
    engine != null && engine.phase === 'opening' && ready && !drawerOpen ? (
      <OpeningOverlay
        panelIdx={engine.cardIdx}
        beat={engine.storyBeat}
        reducedMotion={engine.reducedMotion}
        autoPlayStory={engine.autoPlayStory}
        autoPlayDurationSec={engine.currentStoryBeatDuration()}
        stageWidth={stageSize.width}
        stageHeight={stageSize.height}
        isPortraitViewport={isPortraitViewport}
        onToggleAutoPlay={() => {
          engine.audio.unlock();
          engine.setAutoPlayStory(!engine.autoPlayStory);
          setUiTick((t) => (t + 1) % 100000);
        }}
        onBeatCue={handleStoryBeatCue}
        onPrev={() => {
          engine.audio.unlock();
          engine.prevOpening();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onNext={() => {
          engine.audio.unlock();
          engine.advanceOpening();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onSkip={() => {
          engine.audio.unlock();
          engine.startGame();
          setUiTick((t) => (t + 1) % 100000);
        }}
      />
    ) : null;

  const interludeOverlayNode =
    engine != null &&
    engine.phase === 'interlude' &&
    engine.interludeId != null &&
    ready &&
    !drawerOpen ? (
      <InterludeOverlay
        interludeId={engine.interludeId}
        panelIdx={engine.interludePanel}
        beat={engine.storyBeat}
        reducedMotion={engine.reducedMotion}
        autoPlayStory={engine.autoPlayStory}
        autoPlayDurationSec={engine.currentStoryBeatDuration()}
        stageWidth={stageSize.width}
        stageHeight={stageSize.height}
        isPortraitViewport={isPortraitViewport}
        onToggleAutoPlay={() => {
          engine.audio.unlock();
          engine.setAutoPlayStory(!engine.autoPlayStory);
          setUiTick((t) => (t + 1) % 100000);
        }}
        onBeatCue={handleStoryBeatCue}
        onPrev={() => {
          engine.audio.unlock();
          engine.prevInterlude();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onNext={() => {
          engine.audio.unlock();
          engine.advanceInterlude();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onSkip={() => {
          engine.audio.unlock();
          engine.skipInterlude();
          setUiTick((t) => (t + 1) % 100000);
        }}
      />
    ) : null;

  const epilogueOverlayNode =
    engine != null && engine.phase === 'epilogue' && ready && !drawerOpen ? (
      <EpilogueOverlay
        branch6Dispel={engine.branch6}
        unlockedEndings={codexState.unlockedEndings}
        epilogueT={engine.epilogueT}
        fullReveal={engine.epilogueFullReveal}
        reducedMotion={engine.reducedMotion}
        isPortraitViewport={isPortraitViewport}
        onRevealAll={() => {
          engine.audio.unlock();
          engine.revealAllEpilogue();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onSwitchBranch={(branch) => {
          engine.audio.unlock();
          engine.audio.playScrollUnfurl('open');
          engine.switchEpilogueBranch(branch);
          setUiTick((t) => (t + 1) % 100000);
        }}
        onReplayNod={() => {
          engine.audio.unlock();
          engine.replayHorseNod();
          setUiTick((t) => (t + 1) % 100000);
        }}
        onPlayCue={(kind) => {
          engine.audio.unlock();
          if (kind === 'nod') {
            engine.audio.playClueChime();
          } else if (kind === 'mist') {
            engine.audio.playRealmShift(true);
          } else if (kind === 'seal') {
            engine.audio.playSealStamp();
          }
        }}
        onOpenCodex={() => openDrawer('web')}
        onExportJourneyPostcard={handleExportJourneyPostcard}
        onReturnTitle={() => {
          engine.pauseToTitle();
          setUiTick((t) => (t + 1) % 100000);
        }}
      />
    ) : null;

  void uiTick;

  return (
    <div
      ref={containerRef}
      className="yexun-stage-backdrop relative flex h-dvh w-screen flex-col overflow-hidden select-none"
    >
      {/* Subtle Portrait Mobile Orientation Hint (Only during active gameplay so Title/Story overlays stay uncluttered) */}
      {isPortraitMobile && inPlayHud && !portraitTipDismissed && (
        <div className="yexun-xuan-surface fixed top-[max(8px,env(safe-area-inset-top))] left-3 right-[108px] z-30 flex items-center justify-between gap-2 border border-[#c9a86a]/45 bg-[#091224]/84 px-3 py-1.5 text-[11px] sm:text-xs text-[#dde7f0] shadow-[0_8px_24px_rgba(2,6,14,0.55),inset_0_1px_0_rgba(255,244,218,0.08)] backdrop-blur-md backdrop-saturate-150">
          <span className="pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t border-[#d8b777]/70" />
          <span className="pointer-events-none absolute -right-px -bottom-px h-2 w-2 border-r border-b border-[#d8b777]/70" />
          <div className="flex items-center gap-2 min-w-0">
            <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#ffd98a]" />
            <span className="truncate tracking-[0.02em]">横屏游玩视野更佳；宽街可左右滑屏观望</span>
          </div>
          <button
            type="button"
            onClick={() => setPortraitTipDismissed(true)}
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-[#9bb0c6] transition-colors hover:border-[#c9a86a]/35 hover:bg-white/5 hover:text-white cursor-pointer"
            aria-label="关闭横屏提示"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Flexible Stage Slot (Automatically measured by ResizeObserver; never overlapped by bottom thumb bar) */}
      <div
        ref={stageSlotRef}
        className="relative flex min-h-0 flex-1 w-full items-center justify-center overflow-hidden"
      >
        {/* Exact Integer 16:9 Letterboxed Game Viewport with Museum-Lacquer Hairline Border */}
        <div
          className={`yexun-stage-container relative block shrink-0 overflow-hidden ${
            isPortraitViewport && (onTitle || engine?.phase === 'opening')
              ? 'border-0 shadow-none'
              : 'border border-[#c9a86a]/20 shadow-[0_0_84px_rgba(0,0,0,0.95),0_0_28px_rgba(201,168,106,0.06)]'
          }`}
          style={{
            width: `${stageSize.width}px`,
            height: `${stageSize.height}px`,
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onLostPointerCapture={handlePointerUp}
            onTouchStart={handleCanvasTouchStart}
            onTouchMove={handleCanvasTouchMove}
            onTouchEnd={handleCanvasTouchEnd}
            onTouchCancel={handleCanvasTouchEnd}
            style={{
              touchAction: 'none',
              WebkitTapHighlightColor: 'transparent',
              WebkitUserSelect: 'none',
            }}
            className={`h-full w-full touch-none block ${onTitle ? 'cursor-default' : 'cursor-pointer'}`}
          />

          {/* Landscape / Desktop Overlays Framed Inside the 16:9 Stage */}
          {!isPortraitViewport && titleOverlayNode}
          {!isPortraitViewport && openingOverlayNode}
          {!isPortraitViewport && interludeOverlayNode}
          {!isPortraitViewport && epilogueOverlayNode}

          {/* Unified Scroll Sidebar Drawer (画卷侧边栏 · 潮汕传统木雕窗棂半透明毛玻璃抽屉)
              Consolidates 香期、提示、词注触发、灵域/双魂切换、卷宗 into one hover/operation-revealed right-edge scroll. */}
          {sidebarVisible && (() => {
            const needsHoldUmbrella = engine.shouldUseCh1UmbrellaCharge();
            const maxDur = Math.max(1, engine.maxIncenseDuration());
            const incenseFrac = Math.min(1, Math.max(0, engine.remaining / maxDur));
            const incenseSec = Math.floor(Math.max(0, engine.remaining));
            const isBurning = engine.phase === 'playing';
            const isFailure = engine.phase === 'failure';
            const isPreIncense = engine.phase === 'explore' || engine.phase === 'tutorial';
            const isUrgent = isBurning && !engine.spirit && engine.remaining <= 30 && engine.remaining > 0;
            const tone: 'gold' | 'spirit' | 'crimson' =
              isUrgent || isFailure ? 'crimson' : engine.spirit ? 'spirit' : 'gold';
            const timelineNodes = engine.chapter <= 2 ? engine.getFateTimelineNodes() : [];

            const ch1OnboardingBeacon = engine.chapter === 1 && isPreIncense && !sidebarOpen;
            const sidebarAwake =
              sidebarOpen ||
              sidebarPulse ||
              isUrgent ||
              isFailure ||
              needsHoldUmbrella ||
              ch1OnboardingBeacon ||
              activeDialogueTerms.length > 0;
            const heightFitScale = Math.max(0.52, Math.min(1, (stageSize.height * 0.82) / 340));
            const sidebarScale = isMobileHud
              ? Math.min(0.84, desktopHudScale, heightFitScale)
              : Math.min(desktopHudScale, heightFitScale);

            const handleSwipeStart = (e: React.PointerEvent<HTMLElement>) => {
              if (e.pointerType === 'mouse') return;
              sidebarSwipeRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
            };
            const handleSwipeMove = (e: React.PointerEvent<HTMLElement>) => {
              const sw = sidebarSwipeRef.current;
              if (!sw || sw.pointerId !== e.pointerId) return;
              const dx = e.clientX - sw.x;
              const dy = e.clientY - sw.y;
              if (Math.abs(dx) < 24 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
              if (dx <= -24 && !sidebarOpen) {
                engine.audio.unlock();
                vibrateTap(8);
                setSidebarPinned(true);
                sidebarSwipeRef.current = null;
              } else if (dx >= 26 && sidebarOpen) {
                engine.audio.unlock();
                vibrateTap(6);
                setSidebarPinned(false);
                setSidebarHovered(false);
                sidebarSwipeRef.current = null;
              }
            };
            const handleSwipeEnd = () => {
              sidebarSwipeRef.current = null;
            };

            return (
              <>
                {/* Narrow invisible right-edge touch swipe catcher so mobile/tablet users can swipe left from the bezel to unfurl the scroll */}
                {isMobileHud && !sidebarOpen && (
                  <div
                    aria-hidden="true"
                    onPointerDown={handleSwipeStart}
                    onPointerMove={handleSwipeMove}
                    onPointerUp={handleSwipeEnd}
                    onPointerCancel={handleSwipeEnd}
                    className="pointer-events-auto absolute right-0 top-[10%] bottom-[20%] z-10 w-5 touch-none"
                  />
                )}
              <aside
                aria-label="夜巡画卷侧边栏"
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') {
                    engine.audio.unlock();
                    setSidebarHovered(true);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setSidebarHovered(false);
                }}
                onPointerDown={handleSwipeStart}
                onPointerMove={handleSwipeMove}
                onPointerUp={handleSwipeEnd}
                onPointerCancel={handleSwipeEnd}
                onFocus={() => setSidebarHovered(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setSidebarHovered(false);
                  }
                }}
                className={`yexun-scroll-lattice-drawer absolute right-0 top-[9%] z-20 flex items-stretch ${
                  sidebarOpen ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{
                  transform: `scale(${sidebarScale.toFixed(3)}) translate3d(${sidebarOpen ? '0px' : 'calc(100% - 34px)'}, 0, 0)`,
                  transformOrigin: 'top right',
                  transitionDuration: `${sidebarSlideDurationMs}ms`,
                }}
              >
                {/* Left Leading Carved Sandalwood Scroll Roller Spine (檀木画轴拉耳) */}
                <button
                  type="button"
                  onClick={() => {
                    engine.audio.unlock();
                    vibrateTap(8);
                    setSidebarPinned((prev) => {
                      const next = !prev;
                      if (!next) setSidebarHovered(false);
                      return next;
                    });
                  }}
                  aria-expanded={sidebarOpen}
                  aria-label={sidebarOpen ? '收起画卷侧边栏' : '展开画卷侧边栏'}
                  title={sidebarOpen ? '点击或向右滑动收卷' : '悬停、点击或向左轻滑展开画卷侧边栏（香期·提示·词注·卷宗）'}
                  className={`yexun-scroll-roller-handle pointer-events-auto touch-none relative flex w-[34px] shrink-0 flex-col items-center justify-between py-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                    sidebarOpen
                      ? 'opacity-100'
                      : sidebarAwake
                        ? 'opacity-92 hover:opacity-100'
                        : 'opacity-42 hover:opacity-100'
                  } ${
                    ch1OnboardingBeacon && !engine.reducedMotion
                      ? 'shadow-[-4px_0_18px_rgba(232,188,108,0.28)]'
                      : ''
                  }`}
                >
                  {/* Carved Brass Roller Top Cap (轴头) */}
                  <span
                    className="pointer-events-none h-[3px] w-5 bg-gradient-to-r from-[#8f6a37] via-[#e8c682] to-[#8f6a37]"
                    aria-hidden="true"
                  />

                  <div className="my-2 flex flex-col items-center gap-2">
                    {/* Live Incense / Realm Ember Indicator Bead */}
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        isUrgent || isFailure
                          ? 'bg-[#ff7d66] shadow-[0_0_9px_rgba(255,112,86,0.9)] yexun-ember'
                          : ch1OnboardingBeacon
                            ? 'bg-[#ffd884] shadow-[0_0_10px_rgba(255,212,120,0.88)] yexun-ember'
                            : engine.spirit
                              ? 'bg-[#7cf2e8] shadow-[0_0_8px_rgba(92,240,230,0.75)]'
                              : 'bg-[#f2c672] shadow-[0_0_8px_rgba(242,198,114,0.65)]'
                      }`}
                      aria-hidden="true"
                    />

                    {/* Vertical Classical Scroll Title */}
                    <span
                      className="text-[11px] leading-[1.25] tracking-[0.18em] text-[#ecd29d]/92 [writing-mode:vertical-rl]"
                    >
                      画卷
                    </span>

                    {/* Quiet live seconds tucked on the roller ONLY while burning */}
                    {isBurning && (
                      <span
                        className={`text-[9.5px] tabular-nums tracking-tight ${
                          isUrgent ? 'text-[#ffa496]' : engine.spirit ? 'text-[#9cece5]/85' : 'text-[#dcc392]/78'
                        }`}
                      >
                        {incenseSec}
                      </span>
                    )}

                    {/* Cinnabar Seal Bead when Dialogue Folklore Notes Exist */}
                    {activeDialogueTerms.length > 0 && (
                      <span
                        className="flex h-[15px] w-[15px] items-center justify-center border border-[#eb9d8a]/70 bg-[#9b2c22]/88 text-[9px] leading-none text-[#fff2e6]"
                        title={`当前对白含 ${activeDialogueTerms.length} 处民俗词注`}
                      >
                        注
                      </span>
                    )}

                    {/* Unread Codex Whisper Dot */}
                    {unreadCodexCount > 0 && (
                      <span
                        className="h-1.5 w-1.5 rotate-45 bg-[#ff9b92] shadow-[0_0_6px_rgba(255,130,120,0.8)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* Carved Brass Roller Bottom Cap (轴头) */}
                  <span
                    className="pointer-events-none h-[3px] w-5 bg-gradient-to-r from-[#8f6a37] via-[#e8c682] to-[#8f6a37]"
                    aria-hidden="true"
                  />
                </button>

                {/* Unfurled Frosted-Glass Chaoshan Woodcarving Lattice Panel (毛玻璃木雕窗棂画卷本体) */}
                <div
                  data-tone={tone}
                  className={`yexun-scroll-lattice-panel relative w-[224px] px-3.5 py-3.5 text-[#e6edf4] transition-opacity duration-250 ${
                    sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <ChaoshanLatticeFrame tone={tone} />

                  <div className="relative z-20 flex flex-col gap-2.5">
                    {/* Scroll Header & Pin Toggle */}
                    <div className="flex items-center justify-between border-b border-[#c9a86a]/22 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-block h-1.5 w-1.5 rotate-45 ${
                            tone === 'crimson'
                              ? 'bg-[#ff8d78]'
                              : tone === 'spirit'
                                ? 'bg-[#84f5ec]'
                                : 'bg-[#e8c680]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-[11.5px] tracking-[0.18em] text-[#f0d8a6]">
                          夜巡画卷
                        </span>
                        <span
                          className={`text-[10px] tracking-[0.06em] ${
                            engine.spirit ? 'text-[#8df4eb]/88' : 'text-[#d4bc8c]/75'
                          }`}
                        >
                          {engine.spirit ? '灵域·凝止' : '现世'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          engine.audio.unlock();
                          engine.audio.playUiTick(true, { speedRatio: 0.9, emphasis: 0.4 });
                          setSidebarPinned((p) => !p);
                        }}
                        className={`flex h-6 w-6 items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                          sidebarPinned
                            ? 'text-[#f6d99a] bg-[#c9a86a]/16'
                            : 'text-[#a8bccf]/70 hover:text-[#f2d69a]'
                        }`}
                        title={sidebarPinned ? '取消钉卷（改为悬停渐显）' : '钉住画卷保持展开'}
                        aria-label={sidebarPinned ? '取消钉卷' : '钉住画卷'}
                      >
                        {sidebarPinned ? (
                          <Pin className="h-3 w-3" />
                        ) : (
                          <PinOff className="h-3 w-3 opacity-80" />
                        )}
                      </button>
                    </div>

                    {/* Section 1: 香期 (Incense Period, Burning Progress, Speed, Light/Rekindle) */}
                    <div className="space-y-1.5 border-b border-[#c9a86a]/18 pb-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1 tracking-[0.08em] text-[#e4cfa3]/90">
                          <Flame
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isUrgent || isFailure ? 'text-[#ff8a72]' : 'text-[#f0b468]'
                            }`}
                          />
                          <span>香期</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`tabular-nums text-[11.5px] ${
                              isUrgent || isFailure
                                ? 'text-[#ffa294]'
                                : engine.spirit
                                  ? 'text-[#9cece5]'
                                  : 'text-[#f7e9cc]'
                            }`}
                          >
                            {isFailure
                              ? '香已燃尽'
                              : isPreIncense
                                ? `未燃 · ${incenseSec}秒`
                                : `${incenseSec} 秒`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              engine.timeScale = engine.timeScale > 1.5 ? 1.0 : 4.0;
                              triggerSidebarPulse(1800);
                              setUiTick((t) => (t + 1) % 100000);
                            }}
                            className={`flex items-center gap-0.5 border-b px-1 py-0.5 text-[10px] tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                              engine.timeScale > 1.5
                                ? 'border-[#f0c778]/70 text-[#ffe3a6]'
                                : 'border-transparent text-[#9db4c8]/80 hover:border-[#c9a86a]/40 hover:text-[#f2d69a]'
                            }`}
                            title="切换 1× / 4× 时间流速 (1 / 4)"
                          >
                            <FastForward className="h-2.5 w-2.5" />
                            <span>{engine.timeScale > 1.5 ? '4×' : '1×'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Miniature Sandalwood Incense Stick Bar with Fate Milestone Nodes */}
                      <div className="relative h-2.5 flex items-center">
                        <div className="h-[3px] w-full bg-[#9aa6b4]/20 overflow-visible relative">
                          <div
                            className="h-full transition-[width] duration-200"
                            style={{
                              width: `${(incenseFrac * 100).toFixed(1)}%`,
                              background:
                                isUrgent || isFailure
                                  ? 'linear-gradient(90deg, #7c2e24 0%, #d96248 100%)'
                                  : 'linear-gradient(90deg, #6e4b30 0%, #c88d52 100%)',
                            }}
                          />
                          {incenseFrac > 0.01 && (
                            <span
                              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-[#ff9c54] shadow-[0_0_8px_rgba(255,148,76,0.95)]"
                              style={{ left: `${(incenseFrac * 100).toFixed(1)}%` }}
                              aria-hidden="true"
                            />
                          )}
                          {timelineNodes.map((tn, idx) => (
                            <span
                              key={`${tn.label}-${idx}`}
                              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-1.5 w-1.5 rotate-45 border ${
                                tn.achieved
                                  ? 'border-[#f4d48c] bg-[#b83226]'
                                  : tn.kind === 'danger'
                                    ? 'border-[#e46252] bg-[#5e1814]'
                                    : 'border-[#d6b67c]/75 bg-[#0c121c]'
                              }`}
                              style={{ left: `${(tn.frac * 100).toFixed(1)}%` }}
                              title={tn.label}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>

                      {/* Primary Incense Ritual Action (Light Incense / Rekindle) */}
                      {isPreIncense && (
                        <button
                          type="button"
                          onClick={() => {
                            engine.audio.unlock();
                            vibrateTap(12);
                            engine.startIncense();
                            triggerSidebarPulse(2400);
                          }}
                          className="flex min-h-[30px] w-full items-center justify-center gap-1.5 border border-[#c9a86a]/45 bg-[#c9a86a]/12 px-2.5 py-1 text-[11.5px] tracking-[0.14em] text-[#ffe19c] transition-colors hover:border-[#ebd090]/75 hover:bg-[#c9a86a]/22 hover:text-[#fff6dc] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                          title={
                            engine.chapter === 1
                              ? '点香进入「一炷香前」正式开始限时改命 (F)'
                              : '点香正式开始改命 (F)'
                          }
                        >
                          <Flame className="h-3.5 w-3.5 text-[#f4b668]" />
                          <span>{engine.chapter === 1 ? '点香 · 一炷香前' : '点香入局'}</span>
                        </button>
                      )}

                      {isFailure && (
                        <button
                          type="button"
                          onClick={() => {
                            engine.audio.unlock();
                            vibrateTap(12);
                            engine.retry();
                            triggerSidebarPulse(2400);
                            setUiTick((t) => (t + 1) % 100000);
                          }}
                          className="flex min-h-[30px] w-full items-center justify-center gap-1.5 border border-[#e48a74]/55 bg-[#7a241c]/32 px-2.5 py-1 text-[11.5px] tracking-[0.14em] text-[#ffd7c6] transition-colors hover:border-[#f6b49e]/80 hover:bg-[#942b22]/45 hover:text-[#fff3ea] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                          title="立即重燃香期 (Enter / R)"
                        >
                          <Flame className="h-3.5 w-3.5 text-[#ff9b7a]" />
                          <span>立即重燃香期</span>
                        </button>
                      )}
                    </div>

                    {/* Section 2: 灵枢 (Realm Shift, Dual Spirit, Hold Umbrella Charge) */}
                    <div className="space-y-1.5 border-b border-[#c9a86a]/18 pb-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          engine.audio.unlock();
                          vibrateTap(10);
                          engine.setSpirit(!engine.spirit);
                          triggerSidebarPulse(2000);
                        }}
                        className={`flex min-h-[30px] w-full items-center justify-between px-2 py-1 text-[11.5px] tracking-[0.1em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                          engine.spirit
                            ? 'bg-[#53f7eb]/10 text-[#96f7ee] hover:bg-[#53f7eb]/18'
                            : 'bg-[#c9a86a]/10 text-[#f4d79d] hover:bg-[#c9a86a]/18'
                        }`}
                        title="切换灵域与现世 (Tab)"
                      >
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-90" />
                          <span>{engine.spirit ? '切回现世' : '切入灵域'}</span>
                        </span>
                        <span className="text-[10px] tracking-normal opacity-60">Tab</span>
                      </button>

                      {engine.isDualSpiritChapter() && (
                        <button
                          type="button"
                          onClick={() => {
                            engine.audio.unlock();
                            vibrateTap(10);
                            engine.switchActiveSpirit();
                            triggerSidebarPulse(2000);
                            setUiTick((t) => (t + 1) % 100000);
                          }}
                          className={`flex min-h-[28px] w-full items-center justify-between px-2 py-1 text-[11px] tracking-[0.08em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                            engine.activeSpirit === 'acheng'
                              ? 'text-[#9cf5ee] hover:bg-[#53f7eb]/12'
                              : 'text-[#ffc4b8] hover:bg-[#e87966]/14'
                          }`}
                          title={
                            engine.chapter === 7
                              ? '一键切换双魂：阿澄生魂（青圆） · 陈阿灶亡魂（朱菱） (Q)'
                              : '一键切换双魂：东殿阿澄（青圆） · 西廊陈阿灶（朱菱） (Q)'
                          }
                        >
                          <span className="flex items-center gap-1.5">
                            {engine.activeSpirit === 'acheng' ? (
                              <span
                                className="inline-block h-2 w-2 rounded-full bg-[#7cf2e8]"
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="inline-block h-2 w-2 rotate-45 bg-[#f27c68]"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {engine.chapter === 7
                                ? engine.activeSpirit === 'acheng'
                                  ? '阿澄 · 生魂'
                                  : '阿灶 · 亡魂'
                                : engine.activeSpirit === 'acheng'
                                  ? '阿澄 · 东殿'
                                  : '阿灶 · 西廊'}
                            </span>
                          </span>
                          <span className="text-[10px] tracking-normal opacity-60">Q</span>
                        </button>
                      )}

                      {engine.canTransposeCh7Paper() && (
                        <button
                          type="button"
                          onClick={() => {
                            vibrateTap(14);
                            engine.audio.unlock();
                            engine.transposeCh7PaperCraft();
                            setUiTick((t) => (t + 1) % 100000);
                          }}
                          className="flex min-h-[30px] w-full items-center justify-between border border-[#f28e72]/45 bg-[#e87966]/14 px-2 py-1 text-[11px] tracking-[0.1em] text-[#ffe2cf] hover:bg-[#e87966]/24 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                          title="陈阿灶独门神通：将纸扎人与纸轿残件移形换位，贯通东西殿灵丝 (R)"
                        >
                          <span className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                            <span className="inline-block h-2 w-2 rotate-45 bg-[#f7a278]" aria-hidden="true" />
                            <span>{engine.ch7PaperSwapped ? '纸扎归位' : '纸扎移形'}</span>
                          </span>
                          <span className="text-[10px] tracking-normal opacity-75">R</span>
                        </button>
                      )}

                      {needsHoldUmbrella && (
                        <button
                          type="button"
                          onPointerDown={() => {
                            vibrateTap(12);
                            engine.beginCh1UmbrellaCharge('hold');
                          }}
                          onPointerUp={() => {
                            if (engine.ch1UmbrellaCharging) {
                              engine.releaseCh1UmbrellaCharge();
                            }
                          }}
                          onPointerLeave={() => {
                            if (engine.ch1UmbrellaCharging) {
                              engine.releaseCh1UmbrellaCharge();
                            }
                          }}
                          onPointerCancel={() => {
                            if (engine.ch1UmbrellaCharging) {
                              engine.releaseCh1UmbrellaCharge();
                            }
                          }}
                          className="flex min-h-[30px] w-full items-center justify-between border border-[#e6c47e]/45 bg-[#c9a86a]/14 px-2 py-1 text-[11px] tracking-[0.1em] text-[#ffe8b0] hover:bg-[#c9a86a]/24 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                          title="点按或长按撑开油纸伞，触发大声公灵光磁感共振 (按 E)"
                        >
                          <span className="flex items-center gap-1.5">
                            <Hand className="h-3.5 w-3.5 shrink-0" />
                            <span>聚风撑伞遮雨</span>
                          </span>
                          <span className="text-[10px] tracking-normal opacity-70">E</span>
                        </button>
                      )}
                    </div>

                    {/* Section 3: 提示 & 卷宗 (Progressive Hint & Codex Entry) */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          engine.audio.unlock();
                          vibrateTap(8);
                          engine.showHint();
                          triggerSidebarPulse(2000);
                        }}
                        className="flex min-h-[30px] items-center justify-center gap-1.5 border border-[#c9a86a]/24 bg-white/[0.03] px-2 py-1 text-[11px] tracking-[0.1em] text-[#e6d5b2] transition-colors hover:border-[#d8b777]/55 hover:bg-[#c9a86a]/14 hover:text-[#fff3d2] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                        title="渐进式提示 (H，连续点击可递增提示深度)"
                      >
                        <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#d8b777]/90" />
                        <span>提示</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap(8);
                          openDrawer('clues');
                        }}
                        className="relative flex min-h-[30px] items-center justify-center gap-1.5 border border-[#7ac8c2]/24 bg-white/[0.03] px-2 py-1 text-[11px] tracking-[0.1em] text-[#cdeae6] transition-colors hover:border-[#7cf2e8]/55 hover:bg-[#53f7eb]/12 hover:text-[#e8fffe] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                        title="打开夜巡卷宗：对话、物证线索、图鉴与章节 (L)"
                      >
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#84d8d0]/90" />
                        <span>卷宗</span>
                        {unreadCodexCount > 0 && (
                          <span className="text-[9.5px] font-medium text-[#ff9b92] tabular-nums">
                            +{unreadCodexCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Section 4: 词注触发 (Contextual Chaoshan Folklore Glossary Terms — hidden when none present) */}
                    {activeDialogueTerms.length > 0 && (
                      <div className="border-t border-[#c9a86a]/20 pt-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px] tracking-[0.12em] text-[#d8b982]/78">
                          <span className="flex items-center gap-1">
                            <BookMarked className="h-3 w-3 text-[#d8b777]" />
                            <span>当前对白词注</span>
                          </span>
                          <span className="text-[9.5px] text-[#9db4c8]/70">阅时护香</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {activeDialogueTerms.map((termDef) => (
                            <button
                              key={termDef.term}
                              type="button"
                              onClick={() => openGlossaryFocusedOn(termDef.term, activeDialogueTerms)}
                              className="border-b border-[#d8b777]/50 bg-[#c9a86a]/10 px-1.5 py-0.5 text-[11px] tracking-[0.06em] text-[#f4daa0] transition-colors hover:border-[#ffe5a8] hover:bg-[#c9a86a]/22 hover:text-[#fff7e0] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]"
                              title={`查看潮汕民俗词注「${termDef.term}」（阅览时香期自动暂停）`}
                            >
                              {termDef.term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </aside>
              </>
            );
          })()}

          {/* Centered One-Click Frosted-Glass Rekindle CTA during Failure Phase (Sits neatly between ribbon and dialogue box) */}
          {engine != null && engine.phase === 'failure' && !engine.paused && !drawerOpen && (
            <div className="pointer-events-auto absolute bottom-[22%] left-1/2 z-20 -translate-x-1/2">
              <button
                type="button"
                onClick={() => {
                  engine.audio.unlock();
                  engine.retry();
                  setUiTick((t) => (t + 1) % 100000);
                }}
                className={`yexun-cta group relative flex min-h-[36px] sm:min-h-[40px] items-center gap-2 overflow-hidden border-y border-[#df977a]/55 bg-[#1b0d10]/82 px-5 sm:px-6 py-1.5 text-xs sm:text-sm font-medium tracking-[0.16em] text-[#ffe5c8] shadow-[0_10px_28px_rgba(6,2,5,0.68)] backdrop-blur-md transition-all duration-200 hover:border-[#f6baa0]/85 hover:bg-[#2a1317]/90 hover:text-[#fff5e8] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap cursor-pointer ${
                  engine.reducedMotion ? '' : 'yexun-modal-reveal'
                }`}
                title="立即重燃香期 (Enter / R)"
              >
                {!engine.reducedMotion && (
                  <span
                    className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#ffe5cf]/28 to-transparent opacity-0"
                    aria-hidden="true"
                  />
                )}
                <Flame className="relative h-3.5 w-3.5 shrink-0 text-[#ff9f78] transition-transform duration-150 group-hover:scale-110" />
                <span className="relative">立即重燃香期</span>
              </button>
            </div>
          )}
        </div>

        {/* Portrait Viewport Overlays: Expand cleanly across full stage slot so narrow portrait phones never crush Title/Opening/Interlude/Epilogue into 219px */}
        {isPortraitViewport && titleOverlayNode}
        {isPortraitViewport && openingOverlayNode}
        {isPortraitViewport && interludeOverlayNode}
        {isPortraitViewport && epilogueOverlayNode}

        {/* Sculptural 3D Tongguan-Wendie Style Chaoshan 请神帖 (缓慢展开 -> 宣纸半透见景 -> 清晰入局) */}
        {showScrollCurtain && (
          <AntiqueScrollCurtain
            key={`scroll-curtain-${showBootQingshen ? 'boot' : (chapterRitual?.key ?? `ch-${activeChapterNum}`)}`}
            curtainRef={scrollCurtainRef}
            leftRollerRef={leftRollerRef}
            rightRollerRef={rightRollerRef}
            readyToReveal={scrollCurtainReadyToReveal}
            isBoot={showBootQingshen}
            loadingProgress={scrollLoadingProgress}
            chapter={showBootQingshen ? 0 : activeChapterNum}
            volumeLabel={showBootQingshen ? null : (activeChapterMeta?.volume ?? null)}
            chapterShortTitle={showBootQingshen ? null : (activeChapterMeta?.shortTitle ?? null)}
            reducedMotion={reducedMotionEnabled}
            onUnfoldStart={handleScrollUnfoldStart}
            onRevealComplete={handleScrollRevealComplete}
            onDragAudioStart={handleScrollDragAudioStart}
            onDragAudioUpdate={handleScrollDragAudioUpdate}
            onDragAudioStop={handleScrollDragAudioStop}
            onBrushCue={handleScrollBrushCue}
            onHapticPulse={vibrateTap}
          />
        )}

        {!showScrollCurtain && (
          <LoadingOverlay
            progress={isChapterBgLoading ? activeChapterProgress.ratio : loadState.progress}
            loadedCount={isChapterBgLoading ? activeChapterProgress.loaded : loadState.loaded}
            totalCount={isChapterBgLoading ? activeChapterProgress.total : loadState.total}
            ready={ready && !isChapterBgLoading}
            mode={isChapterBgLoading ? 'chapter' : 'boot'}
            chapterVolume={isChapterBgLoading ? activeChapterMeta?.volume ?? null : null}
            chapterShortTitle={isChapterBgLoading ? activeChapterMeta?.shortTitle ?? null : null}
            chapterSubtitle={isChapterBgLoading ? activeChapterMeta?.subtitle ?? null : null}
            transparentBackdrop={false}
            reducedMotion={reducedMotionEnabled}
          />
        )}

        {/* Lightweight Folklore Progress Badge only when background chapter sprites stream without the 请神帖 curtain */}
        {showQingshenOverlay && (
          <div
            key={`chapter-load-${activeChapterNum}`}
            role="status"
            aria-live="polite"
            aria-label={
              activeChapterMeta
                ? `请神入景 · ${activeChapterMeta.volume} ${activeChapterMeta.shortTitle}`
                : '请神入景 · 载入溪尾夜色'
            }
            className={`pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 transition-all duration-300 ${
              isPortraitViewport
                ? 'top-[max(64px,calc(env(safe-area-inset-top)+56px))]'
                : 'top-[17.5%]'
            }`}
          >
            <div className="yexun-xuan-surface relative flex min-w-[248px] sm:min-w-[296px] flex-col items-center border border-[#c9a86a]/52 bg-gradient-to-b from-[#13110d]/88 via-[#0a1424]/88 to-[#060c18]/92 px-6 py-3 sm:px-8 sm:py-3.5 shadow-[0_16px_42px_rgba(2,6,14,0.76),inset_0_1px_0_rgba(255,244,218,0.12)] backdrop-blur-md backdrop-saturate-150">
              <XuanCornerMount insetClass="inset-1.5" variant="compact" />

              {/* Subtle lantern-incense mist halo behind calligraphy */}
              <div
                className={`pointer-events-none absolute inset-x-4 top-1/2 h-12 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(232,191,114,0.22)_0%,rgba(104,226,216,0.12)_52%,transparent_76%)] blur-xl ${
                  reducedMotionEnabled ? 'opacity-40' : 'yexun-qingshen-glow'
                }`}
                aria-hidden="true"
              />

              {/* Staggered Folklore Calligraphy: 请 神 入 景 + Miniature Vermilion Seal */}
              <div className="relative flex items-center gap-2.5 sm:gap-3">
                <span
                  className={`h-px w-7 sm:w-10 origin-right bg-gradient-to-r from-transparent via-[#c9a86a]/65 to-[#ebd094] ${
                    reducedMotionEnabled ? '' : 'yexun-qingshen-line'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {QINGSHEN_GLYPHS.map((glyph, idx) => (
                    <span
                      key={glyph}
                      className={`inline-block bg-gradient-to-b from-[#fff5dd] via-[#f0d39a] to-[#98e2da] bg-clip-text text-sm sm:text-base font-medium tracking-[0.06em] text-transparent [filter:drop-shadow(0_2px_10px_rgba(3,8,16,0.88))] ${
                        reducedMotionEnabled ? '' : 'yexun-qingshen-glyph'
                      }`}
                      style={
                        reducedMotionEnabled
                          ? undefined
                          : { animationDelay: `${idx * 75}ms` }
                      }
                    >
                      {glyph}
                    </span>
                  ))}
                  <span
                    className={`ml-0.5 flex h-4 w-4 shrink-0 -rotate-[3deg] items-center justify-center border border-[#e36c5e]/78 bg-[#9d211a]/92 text-[9.5px] leading-none text-[#fdf0ea] shadow-[0_2px_8px_rgba(148,26,20,0.48)] ${
                      reducedMotionEnabled ? '' : 'yexun-seal-stamp'
                    }`}
                    aria-hidden="true"
                  >
                    请
                  </span>
                </div>
                <span
                  className={`h-px w-7 sm:w-10 origin-left bg-gradient-to-l from-transparent via-[#c9a86a]/65 to-[#ebd094] ${
                    reducedMotionEnabled ? '' : 'yexun-qingshen-line'
                  }`}
                  aria-hidden="true"
                />
              </div>

              {/* Miniature Chapter Title (shown when loading / switching into a specific chapter) */}
              {activeChapterMeta ? (
                <div
                  className={`relative mt-1.5 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs whitespace-nowrap ${
                    reducedMotionEnabled ? '' : 'yexun-qingshen-sub'
                  }`}
                >
                  <span className="tracking-[0.14em] text-[#d8b777]">
                    {activeChapterMeta.volume}
                  </span>
                  <span
                    className="h-1 w-1 rotate-45 bg-[#84e3da]/80"
                    aria-hidden="true"
                  />
                  <span className="max-w-[180px] sm:max-w-[230px] truncate tracking-[0.12em] text-[#eef6f5]">
                    {activeChapterMeta.shortTitle}
                  </span>
                </div>
              ) : (
                <div
                  className={`relative mt-1.5 text-[10.5px] sm:text-[11px] tracking-[0.22em] text-[#d4c09b]/82 whitespace-nowrap ${
                    reducedMotionEnabled ? '' : 'yexun-qingshen-sub'
                  }`}
                >
                  焚香开卷 · 潮汕溪尾村
                </div>
              )}

              {/* Live Chapter Sprite/Art Progress Strip (when chapter resources are streaming without full-curtain block) */}
              {isChapterAssetsLoading && (
                <div className="relative mt-2 w-full max-w-[230px]">
                  <div
                    className="relative h-[3px] w-full overflow-hidden bg-[#162235]/90"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={qingshenChapterProgressPct}
                  >
                    <div
                      className="h-full w-full origin-left bg-gradient-to-r from-[#4b9fa1] via-[#89dcd5] to-[#f0cb83] transition-transform duration-200 ease-out"
                      style={{
                        transform: `scaleX(${Math.max(0.06, activeChapterProgress.ratio)})`,
                        willChange: 'transform',
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] tracking-[0.1em] text-[#9eb4c9] tabular-nums">
                    <span>载入景物与人物</span>
                    <span className="text-[#e7c98b]">
                      {activeChapterProgress.loaded}/{activeChapterProgress.total} · {qingshenChapterProgressPct}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Dedicated 44px+ Top-Right Pause & Fullscreen Controls (Replaces tiny scaled canvas icons) */}
        {isMobileHud && inPlayHud && !drawerOpen && (
          <div className="pointer-events-auto fixed top-[max(8px,env(safe-area-inset-top))] right-[max(8px,env(safe-area-inset-right))] z-30 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                vibrateTap(8);
                engine.toggleFullscreen();
              }}
              className="flex h-11 w-11 items-center justify-center border border-[#c9a86a]/45 bg-[#091224]/82 text-[#d7f5f0] shadow-[0_6px_18px_rgba(2,6,14,0.58)] backdrop-blur-md transition-colors active:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
              aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
              title={isFullscreen ? '退出全屏' : '进入全屏'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4 text-[#a8eeeb]" /> : <Maximize2 className="h-4 w-4 text-[#a8eeeb]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                vibrateTap(10);
                engine.audio.unlock();
                engine.setPaused(true);
              }}
              className="flex h-11 w-11 items-center justify-center border border-[#c9a86a]/52 bg-[#141310]/86 text-[#fce2aa] shadow-[0_6px_18px_rgba(2,6,14,0.58)] backdrop-blur-md transition-colors active:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
              aria-label="暂停与设置"
              title="暂停与设置"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 《乌合之众》-Style Non-Blocking Clue Discovery Editorial Cut-In Strip (画中证物特写切镜) */}
        {clueSpotlight && !onTitle && !drawerOpen && (
          <aside
            key={clueSpotlight.key}
            className={`pointer-events-none absolute right-3 sm:right-5 z-30 flex items-start gap-2 ${
              isMobileHud
                ? 'top-[max(58px,calc(env(safe-area-inset-top)+52px))]'
                : 'top-[15%]'
            } ${engine?.reducedMotion ? '' : 'yexun-clue-cutin'}`}
            aria-live="polite"
            aria-label={`证物入卷：${clueSpotlight.clue.title}`}
          >
            <span
              className="mt-1 text-[10.5px] tracking-[0.26em] text-[#f2d494]/92 drop-shadow-[0_2px_10px_rgba(2,5,12,0.98)]"
              style={{ writingMode: 'vertical-rl' }}
            >
              证物入卷
            </span>
            <div className="yexun-xuan-surface relative w-[184px] sm:w-[220px] overflow-hidden border border-[#e0c182]/48 bg-gradient-to-b from-[#17130e]/94 via-[#0b1320]/94 to-[#050a14]/96 ring-[5px] ring-[#030710]/90 shadow-[0_18px_44px_rgba(2,5,12,0.9)]">
              <div className="relative flex h-24 sm:h-28 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(232,191,114,0.18)_0%,rgba(6,12,22,0.94)_74%)] p-2.5">
                <img
                  src={`/art/${clueSpotlight.clue.art}`}
                  alt={clueSpotlight.clue.title}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.92)]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050a14]/88 via-transparent to-transparent" />
              </div>
              <div className="px-3 pb-2.5 pt-1">
                <div className="text-xs font-medium tracking-[0.1em] text-[#fce3ac]">
                  {clueSpotlight.clue.title}
                </div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#cfdbe6]/88 line-clamp-2">
                  {clueSpotlight.clue.note}
                </p>
              </div>
            </div>
          </aside>
        )}

        {/* Restrained Frosted-Glass Unlock Toast Notices (Non-clue lore/achievements, overlap-free with Clue Cut-In) */}
        {toasts.filter((t) => !(clueSpotlight && t.kind === 'clue')).length > 0 && (
          <div
            className={`pointer-events-none absolute right-2.5 sm:right-3.5 z-30 flex flex-col gap-2 ${
              onTitle
                ? 'bottom-16'
                : isMobileHud
                  ? 'top-[max(58px,calc(env(safe-area-inset-top)+52px))]'
                  : clueSpotlight
                    ? 'top-[46%]'
                    : 'top-[19.5%]'
            }`}
          >
            {toasts
              .filter((t) => !(clueSpotlight && t.kind === 'clue'))
              .map((toast) => {
                const sealChar = toast.kind === 'clue' ? '证' : toast.kind === 'lore' ? '物' : '印';
                return (
                  <div
                    key={toast.id}
                    className={`yexun-xuan-surface relative flex max-w-[248px] sm:max-w-xs items-start gap-2.5 border border-[#c9a86a]/65 bg-gradient-to-b from-[#171410]/90 via-[#101520]/90 to-[#090f1a]/92 px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-[0_14px_34px_rgba(2,6,14,0.75),inset_0_1px_0_rgba(255,244,218,0.12)] backdrop-blur-md backdrop-saturate-150 ${
                      engine?.reducedMotion ? '' : 'yexun-toast-in'
                    }`}
                  >
                    <span className="pointer-events-none absolute left-1 top-1 h-2 w-2 border-l border-t border-[#e0c182]/75" />
                    <span className="pointer-events-none absolute right-1 bottom-1 h-2 w-2 border-r border-b border-[#e0c182]/75" />
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 -rotate-[2deg] items-center justify-center border border-[#e06558]/80 bg-[#a3231c]/92 text-[11px] font-medium text-[#fbf0ea] shadow-[0_2px_8px_rgba(148,28,22,0.45)] ${
                        toast.kind === 'achievement' && !engine?.reducedMotion ? 'yexun-seal-stamp' : ''
                      }`}
                    >
                      {sealChar}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium tracking-[0.06em] text-[#fce2aa]">{toast.title}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#d6dfe8]">{toast.subtitle}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Xuan-Paper Chapter Clear Summary Card (Viewport-centered so it fits comfortably on both desktop & mobile portrait) */}
      {engine != null && engine.phase === 'ending' && engine.endingT >= engine.endingDuration && !drawerOpen && (
        <ChapterClearCard
          chapter={engine.chapter}
          remainingSec={engine.remaining}
          incenseMaxSec={engine.runIncenseMax}
          runElapsedSec={engine.runElapsedSec}
          runRetries={engine.runRetries}
          runHints={engine.runHints}
          runActs={engine.runActs}
          branch6Dispel={engine.branch6}
          codex={codexState}
          isNewBestRemaining={codexRef.current?.lastNewBestChapter === engine.chapter}
          prevBestRemaining={codexRef.current?.lastPrevBestRemaining ?? -1}
          sessionNewClueIds={sessionNewClues}
          sessionNewAchievementIds={sessionNewAchievements}
          reducedMotion={engine.reducedMotion}
          onPlaySealSound={() => engine.audio.playSealStamp()}
          onNextChapter={() => {
            engine.audio.unlock();
            setSessionNewClues([]);
            setSessionNewAchievements([]);
            codexRef.current?.resetRunRecordNotice();
            engine.advanceToNextChapter();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onReplayChapter={() => {
            engine.audio.unlock();
            handleStartChapter(engine.chapter, true);
          }}
          onReturnTitle={() => {
            engine.pauseToTitle();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onOpenCodex={() => openDrawer('web')}
          onEnterEpilogue={() => {
            engine.audio.unlock();
            engine.audio.playScrollUnfurl('open');
            engine.enterEpilogue();
            setUiTick((t) => (t + 1) % 100000);
          }}
        />
      )}

      {/* Mobile & Touch-First Frosted-Glass Bottom Thumb Bar (Real Flex child: zero Canvas overlap, <= 15% height, >= 44px targets, safe-area aware) */}
      {isMobileHud && inPlayHud && (() => {
        const curAction = engine.getNodeActionLabel(engine.current);
        const canAct = ['tutorial', 'explore', 'playing'].includes(engine.phase);
        const shortAction = curAction ? curAction.split(/[→·]/)[0].trim() : '动手';
        return (
          <div className="relative z-30 shrink-0 w-full border-t border-[#c9a86a]/28 bg-[#050a14]/88 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-md">
            <div
              className={`mx-auto flex ${
                isShortLandscape ? 'h-[46px]' : 'h-[52px]'
              } w-full max-w-xl items-center justify-around gap-0.5 px-1.5 sm:px-2 py-0.5`}
            >
              <button
                type="button"
                onClick={() => {
                  vibrateTap(12);
                  engine.setSpirit(!engine.spirit);
                }}
                className={`flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1.5 py-1 transition-colors active:bg-white/10 ${
                  engine.spirit ? 'text-[#8df4eb]' : 'text-[#f2d59a]'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                  {engine.spirit ? '切现世' : '切灵域'}
                </span>
              </button>
              {engine.isDualSpiritChapter() && (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap(12);
                    engine.audio.unlock();
                    engine.switchActiveSpirit();
                    setUiTick((t) => (t + 1) % 100000);
                  }}
                  className={`flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1.5 py-1 transition-colors active:bg-white/10 ${
                    engine.activeSpirit === 'acheng' ? 'text-[#9cf5ee]' : 'text-[#ffc4b8]'
                  }`}
                  aria-label="切换双魂"
                >
                  {engine.activeSpirit === 'acheng' ? (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#7cf2e8]" aria-hidden="true" />
                  ) : (
                    <span className="h-2.5 w-2.5 shrink-0 rotate-45 bg-[#f27c68]" aria-hidden="true" />
                  )}
                  <span className="mt-1 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                    {engine.activeSpirit === 'acheng' ? '切阿灶' : '切阿澄'}
                  </span>
                </button>
              )}
              {engine.canTransposeCh7Paper() && (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap(14);
                    engine.audio.unlock();
                    engine.transposeCh7PaperCraft();
                    setUiTick((t) => (t + 1) % 100000);
                  }}
                  className="flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1.5 py-1 text-[#ffd8be] transition-colors active:bg-white/10"
                  aria-label="纸扎移形"
                >
                  <span className="h-2.5 w-2.5 shrink-0 rotate-45 border border-[#ffdfaa] bg-[#e86a52]" aria-hidden="true" />
                  <span className="mt-1 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                    {engine.ch7PaperSwapped ? '归位' : '移形'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onPointerDown={() => {
                  if (engine.shouldUseCh1UmbrellaCharge()) {
                    vibrateTap(12);
                    engine.beginCh1UmbrellaCharge('hold');
                  }
                }}
                onPointerUp={() => {
                  if (engine.ch1UmbrellaCharging) {
                    engine.releaseCh1UmbrellaCharge();
                  }
                }}
                onPointerLeave={() => {
                  if (engine.ch1UmbrellaCharging) {
                    engine.releaseCh1UmbrellaCharge();
                  }
                }}
                onPointerCancel={() => {
                  if (engine.ch1UmbrellaCharging) {
                    engine.releaseCh1UmbrellaCharge();
                  }
                }}
                onClick={() => {
                  if (engine.shouldUseCh1UmbrellaCharge() || engine.ch1UmbrellaCharging) return;
                  vibrateTap(10);
                  engine.act();
                }}
                className={`flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1 py-1 transition-colors active:bg-white/10 ${
                  canAct ? 'text-[#ffe6a8]' : 'text-[#8399b0] opacity-70'
                }`}
              >
                <Hand className="h-4 w-4 shrink-0" />
                <span className="mt-0.5 max-w-full truncate text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                  {canAct
                    ? engine.shouldUseCh1UmbrellaCharge()
                      ? '撑伞遮雨'
                      : shortAction
                    : '动手'}
                </span>
              </button>
              {engine.phase === 'failure' ? (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap(14);
                    engine.audio.unlock();
                    engine.retry();
                    setUiTick((t) => (t + 1) % 100000);
                  }}
                  className="flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1.5 py-1 text-[#ffc7b2] active:bg-white/10"
                >
                  <Flame className="h-4 w-4 shrink-0 text-[#ff9f78]" />
                  <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">重燃</span>
                </button>
              ) : engine.phase === 'explore' || engine.phase === 'tutorial' ? (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap(14);
                    engine.startIncense();
                  }}
                  className="flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1.5 py-1 text-[#ffd98f] active:bg-white/10"
                >
                  <Flame className="h-4 w-4 shrink-0 text-[#f3b56c]" />
                  <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                    {engine.chapter === 1 ? '点香回溯' : '点香'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap(8);
                    engine.timeScale = engine.timeScale > 1.5 ? 1.0 : 4.0;
                    setUiTick((t) => (t + 1) % 100000);
                  }}
                  className="flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1 py-1 text-[#cedbe8] active:bg-white/10 tabular-nums"
                >
                  <FastForward className="h-4 w-4 shrink-0" />
                  <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                    {engine.timeScale > 1.5 ? '4× 速' : '1× 速'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  vibrateTap(8);
                  engine.showHint();
                }}
                className="flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1 py-1 text-[#ffe09a] active:bg-white/10"
              >
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">提示</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap(8);
                  openDrawer('clues');
                }}
                className="relative flex min-h-[44px] flex-1 min-w-0 max-w-[96px] flex-col items-center justify-center px-1 py-1 text-[#8dded7] active:bg-white/10"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span className="mt-0.5 text-[10.5px] sm:text-xs leading-none whitespace-nowrap">
                  卷宗{unreadCodexCount > 0 ? `·${unreadCodexCount}` : ''}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Quiet Xuan Stage Notice (Postcard Export / Background-Tab Incense Protection) */}
      {stageNotice && (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2 border border-[#d8b777]/55 bg-[#12100d]/92 px-4 py-2 text-xs tracking-[0.08em] text-[#fce2aa] shadow-[0_12px_32px_rgba(2,5,12,0.75)] backdrop-blur-sm"
        >
          {stageNotice}
        </div>
      )}

      {/* Unified Tabbed Codex Drawer (Dialogue / Clues / Web / Characters / Folklore / Soundscape / Chapters / Archive) */}
      <CodexDrawer
        open={drawerOpen}
        tab={drawerTab}
        onTabChange={handleTabChange}
        onPageTurn={handlePageTurn}
        onClose={closeDrawer}
        history={history}
        codex={codexState}
        currentChapter={engine?.chapter ?? 1}
        hasSaves={hasSaves}
        reducedMotion={engine?.reducedMotion ?? false}
        onStartChapter={handleStartChapter}
        onReplayInterlude={handleReplayInterlude}
        onReplayEnding={handleReplayEnding}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onExportJourneyPostcard={handleExportJourneyPostcard}
        playingSoundscape={playingSoundscape}
        onToggleSoundscape={handleToggleSoundscape}
        onPlaySoundscapeSample={handlePlaySoundscapeSample}
        onDeduceCaseEdge={handleDeduceCaseEdge}
        onPlayCaseFeedback={handleCaseFeedback}
      />

      {/* In-Game Chaoshan Woodcarving Lattice Frosted-Glass Folklore Glossary Modal (auto-pauses incense while reading) */}
      {activeGlossary && activeGlossary.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050c]/62 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] sm:p-6 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label="潮汕民俗词注"
          onClick={closeStageGlossary}
        >
          <div
            data-tone={engine?.spirit ? 'spirit' : 'gold'}
            className="yexun-scroll-lattice-panel yexun-modal-reveal yexun-scroll relative max-h-[86dvh] w-full max-w-md overflow-y-auto border-r border-[#d6ae68]/44 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <ChaoshanLatticeFrame tone={engine?.spirit ? 'spirit' : 'gold'} />
            <div className="relative z-20">
              <div className="flex items-center justify-between gap-2 border-b border-[#c9a86a]/26 pb-2.5">
                <div className="flex items-center gap-2 text-sm font-medium tracking-[0.16em] text-[#f6e4bc]">
                  <BookMarked className="h-4 w-4 text-[#e0c080]" />
                  <span>潮汕民俗词注</span>
                </div>
                <button
                  type="button"
                  onClick={closeStageGlossary}
                  className="flex h-8 w-8 items-center justify-center border border-transparent text-[#9eb2c4] transition-colors hover:border-[#c9a86a]/35 hover:text-[#fff2d6] cursor-pointer"
                  aria-label="关闭词注"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3.5 space-y-3">
                {activeGlossary.map((item, idx) => (
                  <div
                    key={item.term}
                    className={`border-b border-[#c9a86a]/18 pb-3 last:border-b-0 last:pb-0 ${
                      idx === 0 ? 'pt-0.5' : 'pt-1'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-medium tracking-[0.1em] text-[#fce5b2]">
                        {item.term}
                      </span>
                      <span className="text-[11px] tracking-[0.06em] text-[#a6bacd]/85">
                        {item.category}
                      </span>
                    </div>
                    {item.reading && (
                      <div className="mt-0.5 text-[11px] text-[#8ce4dc]">{item.reading}</div>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f0e9dc]">{item.brief}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#b7c8da]/90">{item.detail}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#c9a86a]/20 pt-2.5 text-[11px] text-[#95a9be]">
                <span>阅览期间香期已自动护香暂停</span>
                <span>点空白处或 Esc 继续</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customizable Pause & Settings Modal */}
      {engine && (
        <PauseSettingsModal
          open={engine.paused && !drawerOpen}
          volMus={engine.audio.volMus}
          volAmb={engine.audio.volAmb}
          volFx={engine.audio.volFx}
          volMute={engine.audio.volMute}
          dialogueVoice={engine.audio.dialogueVoiceEnabled}
          textSpeed={engine.textSpeed}
          textAppearSpeed={engine.textAppearSpeed}
          autoPlayStory={engine.autoPlayStory}
          autoPlayPace={engine.autoPlayPace}
          fontScale={engine.fontScale}
          fxQuality={engine.fxQuality}
          reducedMotion={engine.reducedMotion}
          hapticsEnabled={engine.hapticsEnabled}
          highContrastSpirit={engine.highContrastSpirit}
          postcardNotice={postcardNotice}
          onResume={() => engine.setPaused(false)}
          onRestartChapter={() => {
            prevPlayChapterKeyRef.current = 'nonplay:0';
            engine.pauseRestart();
          }}
          onReturnTitle={() => engine.pauseToTitle()}
          onCapturePostcard={handleCapturePostcard}
          onOpenArchive={() => {
            engine.setPaused(false);
            openDrawer('archive');
          }}
          onMusChange={(val) => {
            engine.audio.volMus = val;
            engine.audio.applyVolumes();
            engine.saveSettings();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onAmbChange={(val) => {
            engine.audio.volAmb = val;
            engine.audio.applyVolumes();
            engine.saveSettings();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onFxChange={(val) => {
            engine.audio.volFx = val;
            engine.audio.applyVolumes();
            engine.saveSettings();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onToggleMute={() => {
            engine.audio.volMute = !engine.audio.volMute;
            engine.audio.applyVolumes();
            engine.saveSettings();
            setUiTick((t) => (t + 1) % 100000);
          }}
          onDialogueVoiceChange={(val) => {
            engine.setDialogueVoiceEnabled(val);
            setUiTick((t) => (t + 1) % 100000);
          }}
          onTextSpeedChange={(val) => engine.setTextSpeed(val)}
          onTextAppearSpeedChange={(cps) => engine.setTextAppearSpeed(cps)}
          onAutoPlayStoryChange={(val) => {
            engine.setAutoPlayStory(val);
            setUiTick((t) => (t + 1) % 100000);
          }}
          onAutoPlayPaceChange={(val) => {
            engine.setAutoPlayPace(val);
            setUiTick((t) => (t + 1) % 100000);
          }}
          onFontScaleChange={(val) => engine.setFontScale(val)}
          onFxQualityChange={(val) => {
            engine.setFxQuality(val);
            syncCanvasDprRef.current();
          }}
          onReducedMotionChange={(val) => engine.setReducedMotion(val)}
          onHapticsChange={(val) => {
            engine.setHapticsEnabled(val);
            setUiTick((t) => (t + 1) % 100000);
          }}
          onHighContrastChange={(val) => {
            engine.setHighContrastSpirit(val);
            setUiTick((t) => (t + 1) % 100000);
          }}
        />
      )}

      {/* Quiet Offline Status Notice */}
      <OfflineNotice />
    </div>
  );
}
