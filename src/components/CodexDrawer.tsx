import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Award,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileSearch,
  Flame,
  Footprints,
  GitBranch,
  Lock,
  Music,
  Play,
  RotateCcw,
  ScrollText,
  Square,
  Upload,
  UserRound,
  Users,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CHAPTER_SUBTITLES,
  CHARACTER_PROFILES,
  CLUES,
  CodexState,
  EndingBranch,
  LORE_ITEMS,
  SOUNDSCAPE_CATALOG,
} from '../game/codex';
import { CHAPTER_TITLES } from '../game/data';
import { INTERLUDES, InterludeId } from '../game/expandedStory';
import { CaseWebBoard } from './CaseWebBoard';
import { CharacterWalkPreview } from './CharacterWalkPreview';
import { GlossaryText } from './GlossaryText';
import { PWAInstallButton } from './PWAInstallButton';
import { resolveStoryArtUrl } from './storyArtRegistry';
import { XuanCornerMount } from './XuanOrnaments';

export type DrawerTab =
  | 'log'
  | 'clues'
  | 'web'
  | 'characters'
  | 'codex'
  | 'soundscape'
  | 'chapters'
  | 'archive';

const TAB_ORDER: DrawerTab[] = [
  'log',
  'clues',
  'web',
  'characters',
  'codex',
  'soundscape',
  'chapters',
  'archive',
];

interface CodexDrawerProps {
  open: boolean;
  tab: DrawerTab;
  onTabChange: (tab: DrawerTab, direction?: 1 | -1) => void;
  onPageTurn?: (direction?: 1 | -1) => void;
  onClose: () => void;
  history: string[];
  codex: CodexState;
  currentChapter: number;
  hasSaves: boolean[];
  reducedMotion?: boolean;
  onStartChapter: (ch: number, restart: boolean) => void;
  onReplayInterlude?: (id: InterludeId) => void;
  onReplayEnding: (branch: EndingBranch) => void;
  onExportBackup: () => void;
  onImportBackup: (raw: string) => { ok: boolean; message: string };
  onExportJourneyPostcard?: () => Promise<void> | void;
  playingSoundscape?: string | null;
  onToggleSoundscape?: (ambKind: string) => void;
  onPlaySoundscapeSample?: (fxKind: string) => void;
  onDeduceCaseEdge?: (fromId: string, toId: string) => {
    added: boolean;
    solvedCount: number;
    totalCount: number;
    allSolved: boolean;
  };
  onPlayCaseFeedback?: (kind: 'snap' | 'solved_all' | 'miss' | 'pick') => void;
}

function getLogSpeakerBadge(who: string): { glyph: string; cls: string } {
  if (/阿灶|纸扎|遗言/.test(who)) {
    return {
      glyph: '灶',
      cls: 'border-[#e06d5e]/75 bg-[#8f221b]/88 text-[#fdf0ea]',
    };
  }
  if (/我|幽魂|哥哥|心声/.test(who)) {
    return {
      glyph: '魂',
      cls: 'border-[#7ae8dd]/65 bg-[#0e2d38]/88 text-[#a8f5ee]',
    };
  }
  if (/提示|旁白|系统|记/.test(who) || !who) {
    return {
      glyph: '记',
      cls: 'border-[#c9a86a]/45 bg-[#1b1610]/88 text-[#e5c583]',
    };
  }
  return {
    glyph: '人',
    cls: 'border-[#d8b777]/65 bg-[#291f12]/88 text-[#fce2aa]',
  };
}

function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}时${String(m).padStart(2, '0')}分`;
  if (m > 0) return `${m}分${String(s).padStart(2, '0')}秒`;
  return `${s}秒`;
}

function HandCarvedRecordSeal() {
  return (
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
        录
      </text>
    </svg>
  );
}

interface InspectArtifact {
  kind: 'clue' | 'lore' | 'character';
  id: string;
  title: string;
  badge: string;
  art: string;
  summary: string;
  note?: string;
  charId?: string;
  hasWalk?: boolean;
  quote?: string;
}

function resolveArtUrl(src: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}art/${src.replace(/\.png$/i, '.webp')}`;
}

function AssetThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = useMemo(() => resolveArtUrl(src), [src]);

  if (failed) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#c9a86a]/30 bg-[#0d1522] text-[#8dded7]">
        <ScrollText className="h-5 w-5 opacity-75" />
      </div>
    );
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-[#c9a86a]/28 bg-[#060b14]">
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-12 w-12 object-contain"
      />
    </div>
  );
}

export function CodexDrawer({
  open,
  tab,
  onTabChange,
  onPageTurn,
  onClose,
  history,
  codex,
  currentChapter,
  hasSaves,
  reducedMotion = false,
  onStartChapter,
  onReplayInterlude,
  onReplayEnding,
  onExportBackup,
  onImportBackup,
  onExportJourneyPostcard,
  playingSoundscape = null,
  onToggleSoundscape,
  onPlaySoundscapeSample,
  onDeduceCaseEdge,
  onPlayCaseFeedback,
}: CodexDrawerProps) {
  const [chapterFilter, setChapterFilter] = useState<number>(0);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [turnState, setTurnState] = useState<{ dir: 1 | -1; seq: number }>({ dir: 1, seq: 0 });
  const [inspected, setInspected] = useState<InspectArtifact | null>(null);
  const [inspectZoomed, setInspectZoomed] = useState(false);
  const [inspectWalkMode, setInspectWalkMode] = useState(false);
  const prevTabRef = useRef<DrawerTab>(tab);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const unlockedClueSet = useMemo(() => new Set(codex.clues), [codex.clues]);
  const unlockedLoreSet = useMemo(() => new Set(codex.lore), [codex.lore]);

  const maxReachedChapter = useMemo(() => {
    let maxCh = Math.max(1, currentChapter);
    for (const c of codex.clearedChapters) {
      if (c > maxCh) maxCh = c;
      if (c + 1 <= 8 && c + 1 > maxCh) maxCh = c + 1;
    }
    hasSaves.forEach((s, i) => {
      if (s && i + 1 > maxCh) maxCh = i + 1;
    });
    for (const clueId of codex.clues) {
      const def = CLUES.find((c) => c.id === clueId);
      if (def && def.chapter > maxCh) maxCh = def.chapter;
    }
    return maxCh;
  }, [currentChapter, codex.clearedChapters, codex.clues, hasSaves]);

  const twist2Revealed = useMemo(
    () => unlockedClueSet.has('ch5_everlamp_guard') || codex.clearedChapters.includes(5),
    [unlockedClueSet, codex.clearedChapters],
  );

  const resolveCharacterCopy = useCallback(
    (ch: (typeof CHARACTER_PROFILES)[number]) => {
      if (!twist2Revealed && ch.id === 'acheng') {
        return {
          summary:
            '傍晚替村里上竹棚挂花灯时因主绳暗割坠落，撞散记忆之下自认已经身死，醒于大香炉一炷香前。见弟弟咬牙顶上自己的轿夫位，遂一路随神轿外巡护弟查凶。',
          relation: '阿弟的亲哥哥；坠棚前曾撞见后殿库房亮灯的隐情。',
        };
      }
      if (!twist2Revealed && ch.id === 'lianshen') {
        return {
          summary:
            '溪尾旧街「顺兴茶铺」当家人，刀子嘴豆腐心，最疼阿弟。营老爷夜因门前候驾的石榴花净水缸落盖奔出护水，退离檐底死角避过坠牌暗算，灵域心声里却总念着儿时雨夜的锣声。',
          relation: '照拂阿澄兄弟的街坊长辈；旧街活字典。',
        };
      }
      return { summary: ch.summary, relation: ch.relation };
    },
    [twist2Revealed],
  );

  const inspectableList = useMemo<InspectArtifact[]>(() => {
    if (!inspected) return [];
    if (inspected.kind === 'clue') {
      const list =
        tab === 'clues' && chapterFilter !== 0
          ? CLUES.filter((c) => c.chapter === chapterFilter)
          : CLUES;
      return list
        .filter((c) => unlockedClueSet.has(c.id))
        .map((c) => ({
          kind: 'clue' as const,
          id: c.id,
          title: c.title,
          badge: `第 ${c.chapter} 卷 · 物证鉴赏`,
          art: c.art,
          summary: c.summary,
          note: c.note,
        }));
    }
    if (inspected.kind === 'character') {
      return CHARACTER_PROFILES.filter((ch) => ch.chapter <= maxReachedChapter).map((ch) => {
        const copy = resolveCharacterCopy(ch);
        return {
          kind: 'character' as const,
          id: ch.id,
          title: `${ch.name} · ${ch.title}`,
          badge: `第 ${ch.chapter} 卷登场 · ${ch.faction}`,
          art: ch.art,
          summary: copy.summary,
          note: copy.relation,
          charId: ch.id,
          hasWalk: ch.hasWalk,
          quote: ch.quote,
        };
      });
    }
    return LORE_ITEMS.filter((item) => unlockedLoreSet.has(item.id)).map((item) => ({
      kind: 'lore' as const,
      id: item.id,
      title: item.title,
      badge: '溪尾风物 · 器物详览',
      art: item.art,
      summary: item.origin,
    }));
  }, [inspected, tab, chapterFilter, unlockedClueSet, unlockedLoreSet, maxReachedChapter, resolveCharacterCopy]);

  const stepInspected = useCallback(
    (delta: 1 | -1) => {
      if (!inspected || inspectableList.length <= 1) return;
      const idx = inspectableList.findIndex((x) => x.id === inspected.id);
      if (idx < 0) return;
      const next = inspectableList[(idx + delta + inspectableList.length) % inspectableList.length];
      setInspected(next);
      setInspectZoomed(false);
      setInspectWalkMode((prev) => Boolean(prev && next.hasWalk));
      onPageTurn?.(delta);
    },
    [inspected, inspectableList, onPageTurn],
  );

  const openClueLightboxById = useCallback(
    (clueId: string) => {
      const clue = CLUES.find((c) => c.id === clueId);
      if (!clue || !unlockedClueSet.has(clue.id)) return;
      setInspectZoomed(false);
      setInspectWalkMode(false);
      setInspected({
        kind: 'clue',
        id: clue.id,
        title: clue.title,
        badge: `第 ${clue.chapter} 卷 · 物证鉴赏`,
        art: clue.art,
        summary: clue.summary,
        note: clue.note,
      });
      onPageTurn?.(1);
    },
    [unlockedClueSet, onPageTurn],
  );

  // Close artifact lightbox when Codex closes or tab changes
  useEffect(() => {
    if (!open) {
      setInspected(null);
      setInspectZoomed(false);
      setInspectWalkMode(false);
    }
  }, [open, tab]);

  const selectTab = useCallback(
    (nextTab: DrawerTab) => {
      if (nextTab === tab) return;
      const curIdx = TAB_ORDER.indexOf(tab);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      const dir: 1 | -1 = nextIdx >= curIdx ? 1 : -1;
      prevTabRef.current = nextTab;
      setTurnState((prev) => ({ dir, seq: prev.seq + 1 }));
      onTabChange(nextTab, dir);
    },
    [tab, onTabChange],
  );

  // Sync direction if tab prop changes externally (e.g. opening directly to a new tab)
  useEffect(() => {
    if (prevTabRef.current !== tab) {
      const curIdx = TAB_ORDER.indexOf(prevTabRef.current);
      const nextIdx = TAB_ORDER.indexOf(tab);
      const dir: 1 | -1 = nextIdx >= curIdx ? 1 : -1;
      prevTabRef.current = tab;
      setTurnState((prev) => ({ dir, seq: prev.seq + 1 }));
    }
  }, [tab]);

  // Tactile keyboard navigation: lightbox navigation/Esc takes priority over Codex folio flipping
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (inspected) {
        if (e.code === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setInspected(null);
          setInspectZoomed(false);
          return;
        }
        if (e.code === 'ArrowRight' || e.key === ']') {
          e.preventDefault();
          stepInspected(1);
          return;
        }
        if (e.code === 'ArrowLeft' || e.key === '[') {
          e.preventDefault();
          stepInspected(-1);
          return;
        }
        return;
      }
      if (e.code === 'ArrowRight' || e.key === ']') {
        const idx = TAB_ORDER.indexOf(tab);
        if (idx < TAB_ORDER.length - 1) {
          e.preventDefault();
          selectTab(TAB_ORDER[idx + 1]);
        }
      } else if (e.code === 'ArrowLeft' || e.key === '[') {
        const idx = TAB_ORDER.indexOf(tab);
        if (idx > 0) {
          e.preventDefault();
          selectTab(TAB_ORDER[idx - 1]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, tab, selectTab, inspected, stepInspected]);

  if (!open) return null;

  const filteredClues =
    chapterFilter === 0 ? CLUES : CLUES.filter((c) => c.chapter === chapterFilter);
  const clearedSet = new Set(codex.clearedChapters);
  const unlockedEndings = new Set(codex.unlockedEndings);

  const totalPlaySec = Object.values(codex.chapterPlayTimeSec ?? {}).reduce((a, b) => a + b, 0);
  const totalHints = Object.values(codex.hintsUsedByChapter ?? {}).reduce((a, b) => a + b, 0);
  const totalRetries = Object.values(codex.retriesByChapter ?? {}).reduce((a, b) => a + b, 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(content);
      setImportStatus(res);
    };
    reader.onerror = () => {
      setImportStatus({ ok: false, message: '读取本地存档文件失败，请重试。' });
    };
    reader.readAsText(file, 'utf-8');
  };

  const tabs: Array<{ id: DrawerTab; label: string; icon: React.ReactNode }> = [
    { id: 'log', label: '对白', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'clues', label: '物证', icon: <FileSearch className="h-3.5 w-3.5" /> },
    { id: 'web', label: '因果脉络', icon: <GitBranch className="h-3.5 w-3.5" /> },
    { id: 'characters', label: '人物志', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'codex', label: '风物成就', icon: <Award className="h-3.5 w-3.5" /> },
    { id: 'soundscape', label: '留声', icon: <Music className="h-3.5 w-3.5" /> },
    { id: 'chapters', label: '择卷结局', icon: <Compass className="h-3.5 w-3.5" /> },
    { id: 'archive', label: '档案佳绩', icon: <Archive className="h-3.5 w-3.5" /> },
  ];

  const isForwardTurn = turnState.dir >= 0;
  const pageTurnClass = reducedMotion
    ? ''
    : turnState.seq > 0
      ? isForwardTurn
        ? 'yexun-page-turn-next'
        : 'yexun-page-turn-prev'
      : 'yexun-panel-fade';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050c]/78 px-2.5 pt-[max(10px,env(safe-area-inset-top))] pb-[max(10px,env(safe-area-inset-bottom))] sm:p-5 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="夜巡卷宗"
      onClick={onClose}
    >
      <div
        className={`yexun-xuan-surface relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden border border-[#c9a86a]/65 bg-gradient-to-b from-[#1a1510]/96 via-[#111520]/97 to-[#090f1a]/98 shadow-[0_32px_80px_rgba(2,5,12,0.9),inset_0_1px_0_rgba(255,242,210,0.14)] backdrop-blur-md backdrop-saturate-150 ${
          reducedMotion ? '' : 'yexun-modal-reveal'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Weathered 请神帖 woodblock wave borders & aged Xuan patina */}
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-0 h-3.5 opacity-28"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 z-0 h-3.5 rotate-180 opacity-28"
          aria-hidden="true"
        />
        <div
          className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-0 opacity-28"
          aria-hidden="true"
        />
        {/* Classical double-line Xuan scroll corner mountings */}
        <XuanCornerMount insetClass="inset-1.5" variant="panel" />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#c9a86a]/28 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <HandCarvedRecordSeal />
            <h2 className="text-lg sm:text-xl font-medium tracking-[0.18em] text-[#f4ead6] whitespace-nowrap shrink-0">
              夜巡 · 卷宗
            </h2>
            <span className="hidden md:inline text-xs text-[#a5b5c4] tabular-nums truncate">
              物证 {codex.clues.length}/{CLUES.length} · 图鉴 {codex.lore.length}/{LORE_ITEMS.length} · 成就 {Object.keys(codex.achievements).length}/{ACHIEVEMENTS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-transparent text-[#a3b3c4] transition-colors hover:border-[#c9a86a]/35 hover:bg-white/5 hover:text-[#fff2d6] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            aria-label="关闭卷宗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Xuan-Ledger Navigation Tabs (Sharp, unboxed top-edge gold indicator) */}
        <div className="flex items-center gap-0.5 overflow-x-auto border-b border-[#c9a86a]/22 bg-[#0b1019]/85 px-3 sm:px-6">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTab(t.id)}
                className={`relative flex min-h-[42px] items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-[13px] tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer ${
                  active
                    ? 'bg-[#1a1712]/80 text-[#fce2aa]'
                    : 'text-[#9cb0c2] hover:bg-white/[0.03] hover:text-[#e6edf4]'
                }`}
              >
                {active && (
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#e8c680] to-transparent"
                    aria-hidden="true"
                  />
                )}
                <span className={active ? 'text-[#e8c680]' : 'opacity-75'}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3D Xuan-Paper Folio Stage (Directional curl/fold + traveling crease & curled corner) */}
        <div className="yexun-page-stage relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {!reducedMotion && turnState.seq > 0 && (
            <>
              <span
                key={`crease-${turnState.seq}`}
                className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-[46%] ${
                  isForwardTurn ? 'yexun-page-crease-next' : 'yexun-page-crease-prev'
                }`}
                aria-hidden="true"
              />
              <span
                key={`dogear-${turnState.seq}`}
                className={`pointer-events-none absolute bottom-0 z-20 h-14 w-14 ${
                  isForwardTurn
                    ? 'right-0 yexun-page-dogear-next'
                    : 'left-0 yexun-page-dogear-prev'
                }`}
                aria-hidden="true"
              />
            </>
          )}

          {/* Body */}
          <div
            key={`${tab}-${turnState.seq}`}
            className={`yexun-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 text-sm leading-relaxed text-[#e4dfd4] ${pageTurnClass}`}
          >
          {/* Tab 1: Dialogue Log */}
          {tab === 'log' && (
            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="py-12 text-center text-[#93a7bd]">
                  尚无对白记录。进入章节后，每句对话与线索提示都会自动记入此处。
                </p>
              ) : (
                [...history].reverse().map((entry, idx) => {
                  const sep = entry.indexOf('：');
                  const who = sep > 0 ? entry.slice(0, sep) : '';
                  const text = sep > 0 ? entry.slice(sep + 1) : entry;
                  const badge = getLogSpeakerBadge(who);
                  return (
                    <div
                      key={history.length - idx}
                      className="flex items-start gap-3 border-b border-[#c9a86a]/15 pb-3 last:border-b-0"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[10px] font-semibold ${badge.cls}`}
                        aria-hidden="true"
                      >
                        {badge.glyph}
                      </span>
                      <div className="min-w-0 flex-1">
                        {who && (
                          <div className="mb-0.5 text-xs font-medium tracking-[0.1em] text-[#9deee6]">
                            {who}
                          </div>
                        )}
                        <div className="text-[#eae6dc]">
                          <GlossaryText text={text} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 2: Evidence & Clues */}
          {tab === 'clues' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        if (ch === chapterFilter) return;
                        const dir: 1 | -1 = ch > chapterFilter ? 1 : -1;
                        setChapterFilter(ch);
                        onPageTurn?.(dir);
                      }}
                      className={`min-h-[34px] border px-2.5 py-1 text-xs tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer ${
                        chapterFilter === ch
                          ? 'border-[#d8b777]/65 bg-[#251d12]/88 text-[#fce2aa]'
                          : 'border-transparent text-[#9bb0c4] hover:border-[#c9a86a]/25 hover:text-[#e6edf4]'
                      }`}
                    >
                      {ch === 0 ? '全卷' : `第 ${ch} 卷`}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-[#cbb58a] tabular-nums">
                  已录 {filteredClues.filter((c) => unlockedClueSet.has(c.id)).length} / {filteredClues.length} 条物证
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {filteredClues.map((clue) => {
                  const unlocked = unlockedClueSet.has(clue.id);
                  if (unlocked) {
                    return (
                      <button
                        key={clue.id}
                        type="button"
                        onClick={() => {
                          setInspectZoomed(false);
                          setInspected({
                            kind: 'clue',
                            id: clue.id,
                            title: clue.title,
                            badge: `第 ${clue.chapter} 卷 · 物证鉴赏`,
                            art: clue.art,
                            summary: clue.summary,
                            note: clue.note,
                          });
                          onPageTurn?.(1);
                        }}
                        className="group flex gap-3.5 border border-[#c9a86a]/34 bg-[#0d131f]/88 p-3.5 text-left transition-colors duration-200 hover:border-[#e6c47e]/75 hover:bg-[#131a27]/95 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <AssetThumb src={clue.art} alt={clue.title} />
                          <span
                            className="pointer-events-none absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center bg-[#060b14]/85 text-[#d8b777] opacity-75 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          >
                            <ZoomIn className="h-3 w-3" />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-medium text-[#f1eadc] truncate group-hover:text-[#ffe6aa] transition-colors">
                              {clue.title}
                            </h3>
                            <span className="text-[11px] text-[#9bb0c4] whitespace-nowrap shrink-0 tabular-nums">
                              第 {clue.chapter} 卷 · 细赏
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#cfd8e2]">
                            <GlossaryText text={clue.summary} />
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#dec084]">
                            批注：<GlossaryText text={clue.note} />
                          </p>
                        </div>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={clue.id}
                      className="flex gap-3.5 border border-white/10 bg-[#070b14]/65 p-3.5 opacity-65"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-white/10 bg-[#050912] text-[#64748b]">
                        <Lock className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-medium text-[#f1eadc] truncate">未发现的线索</h3>
                          <span className="text-[11px] text-[#9bb0c4] whitespace-nowrap shrink-0 tabular-nums">
                            第 {clue.chapter} 卷 · 未录
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#6e8094]">
                          随第 {clue.chapter} 章推进并触发关键发现后自动入簿。
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Interactive Case Web Mystery Graph */}
          {tab === 'web' && (
            <CaseWebBoard
              codex={codex}
              reducedMotion={reducedMotion}
              onInspectClue={openClueLightboxById}
              onDeduceEdge={onDeduceCaseEdge}
              onPlayFeedback={onPlayCaseFeedback}
            />
          )}

          {/* Tab 4: Cast & Characters Biography + Animated Walk Stage */}
          {tab === 'characters' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#c9a86a]/22 pb-2.5">
                <div>
                  <h3 className="text-base font-medium tracking-[0.14em] text-[#f5e3ba]">
                    溪尾人物志 · 众生相与行进步态
                  </h3>
                  <p className="mt-0.5 text-xs text-[#9eb2c4]">
                    点选已相逢的人物，可高清鉴赏立绘，并切换观看手绘侧身步态演出。
                  </p>
                </div>
                <span className="text-xs text-[#cbb58a] tabular-nums">
                  已录人物 {CHARACTER_PROFILES.filter((c) => c.chapter <= maxReachedChapter).length} / {CHARACTER_PROFILES.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {CHARACTER_PROFILES.map((ch) => {
                  const unlocked = ch.chapter <= maxReachedChapter;
                  if (unlocked) {
                    const copy = resolveCharacterCopy(ch);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setInspectZoomed(false);
                          setInspectWalkMode(false);
                          setInspected({
                            kind: 'character',
                            id: ch.id,
                            title: `${ch.name} · ${ch.title}`,
                            badge: `第 ${ch.chapter} 卷登场 · ${ch.faction}`,
                            art: ch.art,
                            summary: copy.summary,
                            note: copy.relation,
                            charId: ch.id,
                            hasWalk: ch.hasWalk,
                            quote: ch.quote,
                          });
                          onPageTurn?.(1);
                        }}
                        className="group flex gap-3.5 border border-[#c9a86a]/34 bg-[#0d131f]/88 p-3.5 text-left transition-colors duration-200 hover:border-[#e6c47e]/78 hover:bg-[#131a27]/95 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                      >
                        <div className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden border border-[#c9a86a]/32 bg-gradient-to-b from-[#171410] to-[#060b14]">
                          <img
                            src={resolveArtUrl(ch.art)}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="h-[74px] w-auto object-contain"
                          />
                          {ch.hasWalk && (
                            <span
                              className="pointer-events-none absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center bg-[#060b14]/88 text-[#88e8df]"
                              title="含手绘侧身步态演示"
                            >
                              <Footprints className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="font-medium text-[#f5ecd9] group-hover:text-[#ffe6aa] transition-colors truncate">
                              {ch.name}
                              <span className="ml-1.5 text-xs font-normal text-[#b5a788]">
                                {ch.title}
                              </span>
                            </h4>
                            <span className="text-[11px] text-[#9bb0c4] whitespace-nowrap shrink-0">
                              卷{ch.chapter}{ch.hasWalk ? ' · 步态' : ''}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#cfd8e2]">
                            {copy.summary}
                          </p>
                          <p className="mt-1.5 text-[11px] text-[#dec084] truncate">
                            {ch.quote}
                          </p>
                        </div>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={ch.id}
                      className="flex gap-3.5 border border-white/10 bg-[#070b14]/65 p-3.5 opacity-60"
                    >
                      <div className="flex h-20 w-16 shrink-0 items-center justify-center border border-white/10 bg-[#050912] text-[#64748b]">
                        <Lock className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-medium text-[#9cb0c4]">未相逢之人</span>
                          <span className="text-[11px] text-[#6e8094] whitespace-nowrap">
                            第 {ch.chapter} 卷登场
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#6e8094]">
                          推进至第 {ch.chapter} 章后自动收录此人物立绘与生平小传。
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: Folklore Lore & Achievements */}
          {tab === 'codex' && (
            <div className="space-y-7">
              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#a8eeeb]">溪尾风物图鉴</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    已点亮 {codex.lore.length} / {LORE_ITEMS.length} 件器物 · 点按可高清细赏
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {LORE_ITEMS.map((item) => {
                    const unlocked = unlockedLoreSet.has(item.id);
                    if (unlocked) {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setInspectZoomed(false);
                            setInspected({
                              kind: 'lore',
                              id: item.id,
                              title: item.title,
                              badge: '溪尾风物 · 器物详览',
                              art: item.art,
                              summary: item.origin,
                            });
                            onPageTurn?.(1);
                          }}
                          className="group flex gap-3.5 border border-[#c9a86a]/30 bg-[#0d131f]/88 p-3.5 text-left transition-colors duration-200 hover:border-[#7ae8dd]/65 hover:bg-[#111b28]/95 focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            <AssetThumb src={item.art} alt={item.title} />
                            <span
                              className="pointer-events-none absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center bg-[#060b14]/85 text-[#88e8df] opacity-75 transition-opacity group-hover:opacity-100"
                              aria-hidden="true"
                            >
                              <ZoomIn className="h-3 w-3" />
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-medium text-[#f1eadc] group-hover:text-[#b6faf4] transition-colors">
                                {item.title}
                              </span>
                              <span className="text-[11px] text-[#9bb0c4] whitespace-nowrap shrink-0">
                                细赏
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#cfd8e2]">
                              {item.origin}
                            </p>
                          </div>
                        </button>
                      );
                    }
                    return (
                      <div
                        key={item.id}
                        className="flex gap-3.5 border border-white/10 bg-[#070b14]/65 p-3.5 opacity-60"
                      >
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-white/10 bg-[#050912] text-[#64748b]">
                          <Lock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-[#f1eadc]">未接触器物</span>
                            <span className="text-[11px] text-[#9bb0c4]">待附身</span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#cfd8e2]">
                            在灵域中首次附身对应器物后自动记入风物志。
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#f5d896]">夜巡成就志</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    已达成 {Object.keys(codex.achievements).length} / {ACHIEVEMENTS.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const ts = codex.achievements[ach.id];
                    const unlocked = Boolean(ts);
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-start gap-2.5 border px-3.5 py-3 ${
                          unlocked
                            ? 'border-[#c9a86a]/45 bg-[#141721]/92'
                            : 'border-white/10 bg-[#070b14]/65 opacity-65'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[10px] font-semibold ${
                            unlocked
                              ? 'border-[#e06558]/80 bg-[#9b241d]/90 text-[#fdf0ea]'
                              : 'border-white/15 bg-[#090e18] text-[#64748b]'
                          }`}
                        >
                          印
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={unlocked ? 'font-medium text-[#f8df9f]' : 'text-[#8ea0b3]'}>
                              {ach.title}
                            </span>
                            <span className="text-[11px] text-[#9bb0c4]">
                              · {unlocked ? '已达成' : '未达成'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#cfd8e2]">
                            {ach.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* Tab 4.5: Chaoshan Folklore Soundscape Jukebox */}
          {tab === 'soundscape' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#c9a86a]/22 pb-2">
                <div>
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#a8eeeb]">潮汕民俗 · 留声鉴赏</h3>
                  <p className="mt-0.5 text-xs text-[#9bb0c4]">
                    按已解锁章节收录各幕阳间/灵域夜声与器乐采样，点按即可在卷宗中静心聆听。
                  </p>
                </div>
                {playingSoundscape && (
                  <button
                    type="button"
                    onClick={() => onToggleSoundscape?.(playingSoundscape)}
                    className="flex min-h-[32px] items-center gap-1.5 border border-[#e08272]/60 bg-[#2b1416]/85 px-3 py-1 text-xs text-[#ffc0b5] transition-colors hover:border-[#ffa698] cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>停止试听</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {SOUNDSCAPE_CATALOG.map((entry) => {
                  const unlocked =
                    entry.chapter === 1 ||
                    entry.chapter <= currentChapter ||
                    clearedSet.has(entry.chapter) ||
                    Boolean(hasSaves[entry.chapter - 1]);
                  const bgmPlaying = playingSoundscape === entry.bgmKind;
                  const altBgmPlaying = Boolean(entry.altBgmKind && playingSoundscape === entry.altBgmKind);
                  const realmPlaying = playingSoundscape === entry.realmKind;
                  const altPlaying = playingSoundscape === entry.altKind;
                  const active = bgmPlaying || altBgmPlaying || realmPlaying || altPlaying;

                  return (
                    <div
                      key={entry.chapter}
                      className={`flex flex-col justify-between gap-3 border p-4 transition-colors ${
                        !unlocked
                          ? 'border-white/10 bg-[#070b14]/65 opacity-60'
                          : active
                            ? 'border-[#7ae8dd]/65 bg-[#0e1f2c]/92 shadow-[0_0_24px_rgba(88,236,226,0.12)]'
                            : 'border-[#c9a86a]/30 bg-[#0d131f]/88 hover:border-[#e0c182]/55'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] tracking-[0.1em] text-[#c9ae7a]">
                              第 {entry.chapter} 卷 · {entry.scene}
                            </div>
                            <h4 className="mt-0.5 font-medium text-[#f4ead6]">
                              {unlocked ? entry.title : '未启卷声景'}
                            </h4>
                          </div>
                          {unlocked ? (
                            <span
                              className={`flex h-6 items-end gap-0.5 px-1.5 ${
                                active ? 'text-[#7ae8dd]' : 'text-[#6c8096]'
                              }`}
                              aria-hidden="true"
                            >
                              {[0, 1, 2].map((bar) => (
                                <span
                                  key={bar}
                                  className={`w-[3px] bg-current transition-all ${
                                    active
                                      ? reducedMotion
                                        ? bar === 1
                                          ? 'h-4'
                                          : 'h-2.5'
                                        : bar === 0
                                          ? 'h-3 animate-pulse'
                                          : bar === 1
                                            ? 'h-5 animate-pulse'
                                            : 'h-3.5 animate-pulse'
                                      : 'h-1.5 opacity-45'
                                  }`}
                                />
                              ))}
                            </span>
                          ) : (
                            <Lock className="h-4 w-4 shrink-0 text-[#64748b]" />
                          )}
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-[#cfd8e2]">
                          {unlocked
                            ? entry.note
                            : `抵达第 ${entry.chapter} 章后自动收录本幕夜巡声景与器乐注解。`}
                        </p>
                      </div>

                      {unlocked && (
                        <div className="space-y-2.5 border-t border-[#c9a86a]/18 pt-3">
                          <div className={`grid gap-2 ${entry.altBgmKind ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                            <button
                              type="button"
                              onClick={() => onToggleSoundscape?.(entry.bgmKind)}
                              className={`flex min-h-[34px] items-center justify-center gap-1.5 border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                bgmPlaying
                                  ? 'border-[#f0b775] bg-[#2e1c0e]/95 text-[#ffe3be]'
                                  : 'border-[#d89c5e]/42 bg-[#1a130e]/90 text-[#f1dec4] hover:border-[#f0b775]/80 hover:text-[#fff4e4]'
                              }`}
                            >
                              {bgmPlaying ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              <span>{entry.bgmLabel}</span>
                            </button>
                            {entry.altBgmKind && entry.altBgmLabel && (
                              <button
                                type="button"
                                onClick={() => onToggleSoundscape?.(entry.altBgmKind!)}
                                className={`flex min-h-[34px] items-center justify-center gap-1.5 border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                  altBgmPlaying
                                    ? 'border-[#e8796c] bg-[#2c1215]/95 text-[#ffc9c2]'
                                    : 'border-[#e8796c]/36 bg-[#180d11]/90 text-[#ecc3be] hover:border-[#e8796c]/75 hover:text-white'
                                }`}
                              >
                                {altBgmPlaying ? (
                                  <Square className="h-3 w-3 fill-current" />
                                ) : (
                                  <Play className="h-3 w-3" />
                                )}
                                <span>{entry.altBgmLabel}</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleSoundscape?.(entry.realmKind)}
                              className={`flex min-h-[34px] items-center justify-center gap-1.5 border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                realmPlaying
                                  ? 'border-[#e6c47e] bg-[#2a2011]/95 text-[#ffe6aa]'
                                  : 'border-[#c9a86a]/38 bg-[#121722]/90 text-[#e6dfd2] hover:border-[#e6c47e]/75 hover:text-[#fff3d2]'
                              }`}
                            >
                              {realmPlaying ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              <span>{entry.realmLabel}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleSoundscape?.(entry.altKind)}
                              className={`flex min-h-[34px] items-center justify-center gap-1.5 border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                altPlaying
                                  ? 'border-[#7ae8dd] bg-[#0d2a34]/95 text-[#b6faf4]'
                                  : 'border-[#7ae8dd]/35 bg-[#0b1722]/90 text-[#b4e8e3] hover:border-[#7ae8dd]/75 hover:text-white'
                              }`}
                            >
                              {altPlaying ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              <span>{entry.altLabel}</span>
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-[#8fa3b8]">器乐点试：</span>
                            {entry.samples.map((smp) => (
                              <button
                                key={smp.fxKind}
                                type="button"
                                onClick={() => onPlaySoundscapeSample?.(smp.fxKind)}
                                className="inline-flex min-h-[28px] items-center gap-1 border border-[#c9a86a]/28 bg-[#090e18]/90 px-2 py-0.5 text-[11px] text-[#e5d4b0] transition-colors hover:border-[#e8c680]/70 hover:bg-[#1e1810] hover:text-[#fff2d4] cursor-pointer"
                              >
                                <Volume2 className="h-3 w-3 text-[#d8b777]" />
                                <span>{smp.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 5: Chapter Overview, Personal Best Seals & Dual Ending Replay */}
          {tab === 'chapters' && (
            <div className="space-y-6">
              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#a8eeeb]">八卷总览与冲刺印记</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    已通关 {codex.clearedChapters.length} / 8 卷
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {CHAPTER_TITLES.map((title, idx) => {
                    const ch = idx + 1;
                    const hasSave = Boolean(hasSaves[idx]);
                    const cleared = clearedSet.has(ch);
                    const isCurrent = ch === currentChapter;
                    const bestRem = codex.bestRemainingByChapter?.[ch];
                    const mastery = codex.chapterMastery?.[ch];
                    const statusText = cleared ? '已通关' : hasSave ? '续香中' : '未启';

                    return (
                      <div
                        key={title}
                        className={`flex flex-col justify-between gap-3 border p-4 ${
                          isCurrent
                            ? 'border-[#7ae8dd]/55 bg-[#0f1a29]/92'
                            : 'border-[#c9a86a]/28 bg-[#0d131f]/88'
                        }`}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="font-medium text-[#f1eadc]">{title}</h4>
                            <span
                              className={`text-xs whitespace-nowrap shrink-0 ${
                                cleared ? 'text-[#f5d896]' : hasSave ? 'text-[#84ece3]' : 'text-[#8da0b4]'
                              }`}
                            >
                              {isCurrent ? `当前 · ${statusText}` : statusText}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#a2b3c4]">
                            {ch === 5 && !twist2Revealed
                              ? '三更归驻王爷宫，半瓶陈油守住正殿长明灯'
                              : CHAPTER_SUBTITLES[idx]}
                          </p>

                          {/* Personal-best remaining incense & mastery seals */}
                          {(bestRem !== undefined || mastery?.oneIncense || mastery?.noHint) && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                              {bestRem !== undefined && (
                                <span className="inline-flex items-center gap-1 border border-[#c9a86a]/35 bg-[#1b1610]/85 px-2 py-0.5 text-[#f4d799] tabular-nums">
                                  <Flame className="h-3 w-3 text-[#f0a460]" />
                                  最佳余香 {bestRem} 秒
                                </span>
                              )}
                              {mastery?.oneIncense && (
                                <span className="border border-[#d8b46e]/65 bg-[#2d2110]/85 px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-[#ffe19b]">
                                  一香成事
                                </span>
                              )}
                              {mastery?.noHint && (
                                <span className="border border-[#62d8cf]/60 bg-[#0e2a33]/85 px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-[#9cf5ee]">
                                  独步夜巡
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onStartChapter(ch, false)}
                            className="yexun-cta group relative flex min-h-[38px] flex-1 items-center justify-center gap-1.5 overflow-hidden border border-[#c9a86a]/55 bg-gradient-to-b from-[#251d12]/88 to-[#15130f]/92 px-3 py-1.5 text-xs font-medium tracking-[0.08em] text-[#fce2aa] transition-all duration-200 hover:border-[#f0cf8c] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                          >
                            {!reducedMotion && (
                              <span
                                className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff3cf]/32 to-transparent opacity-0"
                                aria-hidden="true"
                              />
                            )}
                            <Play className="relative h-3.5 w-3.5" />
                            <span className="relative">
                              {hasSave ? '继续本章' : cleared ? '重温冲刺' : '进入本章'}
                            </span>
                          </button>
                          {hasSave && (
                            <button
                              type="button"
                              onClick={() => onStartChapter(ch, true)}
                              className="flex min-h-[38px] items-center justify-center gap-1 border border-white/15 px-3 py-1.5 text-xs text-[#cbd5e1] transition-colors hover:border-[#c9a86a]/45 hover:text-[#ffe4a6] cursor-pointer"
                              title="清除本章存档并重新开始"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>重开</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {onReplayInterlude && (
                <section>
                  <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                    <h3 className="text-base font-medium tracking-[0.12em] text-[#e8cf97]">
                      三折过场画卷 · 水墨分镜剧场
                    </h3>
                    <span className="text-xs text-[#9bb0c4] tabular-nums">
                      共 3 折 · 12 幕定制水墨分镜
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {([1, 2, 3] as const).map((id) => {
                      const interlude = INTERLUDES[id];
                      const coverUrl = resolveStoryArtUrl(interlude.panels[0]?.storyboardImage);
                      return (
                        <div
                          key={interlude.id}
                          className="flex flex-col justify-between gap-3 border border-[#c9a86a]/30 bg-[#0d131f]/90 p-3.5"
                        >
                          <div>
                            <div className="relative mb-2.5 aspect-video w-full overflow-hidden border border-[#c9a86a]/24 bg-[#050a14]">
                              {coverUrl ? (
                                <img
                                  src={coverUrl}
                                  alt={`${interlude.code} ${interlude.title}`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover scale-[1.06]"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-xs tracking-[0.2em] text-[#c9a86a]/75">
                                  {interlude.title}
                                </div>
                              )}
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050a14]/80 via-transparent to-transparent" />
                              <span className="pointer-events-none absolute bottom-1.5 left-2 text-[11px] tracking-[0.16em] text-[#f5dfb0] drop-shadow-[0_1px_6px_rgba(2,5,12,0.95)]">
                                {interlude.code} · 四幕水墨动效
                              </span>
                            </div>
                            <h4 className="font-medium tracking-[0.06em] text-[#f1eadc]">
                              {interlude.title}
                            </h4>
                            <p className="mt-1 text-xs leading-relaxed text-[#9eb1c4]">
                              {interlude.subtitle}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onReplayInterlude(interlude.id)}
                            className="yexun-cta relative flex min-h-[38px] items-center justify-center gap-1.5 overflow-hidden border border-[#c9a86a]/50 bg-gradient-to-b from-[#231b11]/88 to-[#13110e]/92 px-3 py-1.5 text-xs font-medium tracking-[0.08em] text-[#fce2aa] transition-colors hover:border-[#f0cf8c] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>演播水墨分镜</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#f5d896]">终章双分支 · 结局回顾室</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    已解锁 {codex.unlockedEndings.length} / 2 分支
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        branch: 'orthodox' as EndingBranch,
                        title: '正史结局 · 破晓苏醒',
                        desc: '全程温柔应答陈阿灶并叩开西巷红灯。陈阿灶以最后余烬稳住续命香，正月十六清晨阿澄苏醒；兄弟抬轿走过挂满红灯的西巷口，风里掠过一小片红纸灰，宫门口的纸扎马轻轻点头。',
                      },
                      {
                        branch: 'dispel' as EndingBranch,
                        title: '驱散分支 · 化烟告别',
                        desc: '西巷复籍圆诺，陈阿灶却因屡遭响器驱赶而寂然消散，无力稳住阿澄续命香。阿澄在晨风里轻拍弟弟肩膀，化作护佑溪尾的清烟，纸扎马垂头静立。',
                      },
                    ] as const
                  ).map((item) => {
                    const unlocked = unlockedEndings.has(item.branch);
                    return (
                      <div
                        key={item.branch}
                        className={`flex flex-col justify-between gap-3 border p-4 ${
                          unlocked
                            ? 'border-[#c9a86a]/45 bg-[#121622]/92'
                            : 'border-white/10 bg-[#070b14]/65 opacity-65'
                        }`}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="font-medium text-[#f1eadc]">{item.title}</h4>
                            <span className="text-[11px] text-[#9bb0c4]">
                              {unlocked ? '已解锁' : '未解锁'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#cfd8e2]">
                            {unlocked
                              ? item.desc
                              : '通关第八章对应路线后解锁，可随时在此回看次年正月十五尾声。'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onReplayEnding(item.branch)}
                          className={`yexun-cta relative min-h-[38px] overflow-hidden border px-3 py-1.5 text-xs font-medium tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                            unlocked
                              ? 'border-[#7ae8dd]/50 bg-[#0e2632]/85 text-[#aef2ec] hover:border-[#9cf7ef] hover:text-white cursor-pointer'
                              : 'cursor-not-allowed border-white/10 text-[#64748b]'
                          }`}
                        >
                          {unlocked && !reducedMotion && (
                            <span
                              className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#bdf7f2]/28 to-transparent opacity-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative">{unlocked ? '回看此结局尾声' : '尚未解锁'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* Tab 6: Play Statistics, Per-Chapter Personal Bests & Save Backup */}
          {tab === 'archive' && (
            <div className="space-y-6">
              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#a8eeeb]">夜巡历程总览</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    全卷进度 {codex.clearedChapters.length}/8 卷
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-3">
                    <div className="text-xs text-[#9bb0c4]">累计夜巡时长</div>
                    <div className="mt-1 text-lg font-medium text-[#f1eadc] tabular-nums">
                      {formatDuration(totalPlaySec)}
                    </div>
                  </div>
                  <div className="border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-3">
                    <div className="text-xs text-[#9bb0c4]">已通关章节</div>
                    <div className="mt-1 text-lg font-medium text-[#f5d896] tabular-nums">
                      {codex.clearedChapters.length} / 8
                    </div>
                  </div>
                  <div className="border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-3">
                    <div className="text-xs text-[#9bb0c4]">累计使用提示</div>
                    <div className="mt-1 text-lg font-medium text-[#f1eadc] tabular-nums">
                      {totalHints} 次
                    </div>
                  </div>
                  <div className="border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-3">
                    <div className="text-xs text-[#9bb0c4]">累计重燃香期</div>
                    <div className="mt-1 text-lg font-medium text-[#f1eadc] tabular-nums">
                      {totalRetries} 次
                    </div>
                  </div>
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-baseline justify-between border-b border-[#c9a86a]/22 pb-2">
                  <h3 className="text-base font-medium tracking-[0.12em] text-[#e2c282]">分卷佳绩与冲刺徽印</h3>
                  <span className="text-xs text-[#9bb0c4] tabular-nums">
                    结局分支 {codex.unlockedEndings.length} / 2
                  </span>
                </div>
                <div className="overflow-x-auto border border-[#c9a86a]/28 bg-[#0a101b]/90">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#c9a86a]/22 bg-[#12110e]/85 text-[#b5a98f]">
                        <th className="px-3.5 py-2.5 font-medium">章节</th>
                        <th className="px-3 py-2.5 font-medium">状态</th>
                        <th className="px-3 py-2.5 font-medium text-right">最佳余香</th>
                        <th className="px-3 py-2.5 font-medium text-center">冲刺徽印</th>
                        <th className="px-3 py-2.5 font-medium text-right">累计耗时</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#c9a86a]/12">
                      {CHAPTER_TITLES.map((title, idx) => {
                        const ch = idx + 1;
                        const cleared = clearedSet.has(ch);
                        const hasSave = Boolean(hasSaves[idx]);
                        const sec = codex.chapterPlayTimeSec?.[ch] ?? 0;
                        const bestRem = codex.bestRemainingByChapter?.[ch];
                        const mastery = codex.chapterMastery?.[ch];
                        return (
                          <tr key={title} className="hover:bg-white/[0.02]">
                            <td className="px-3.5 py-2.5 text-[#efe8da] whitespace-nowrap">
                              {title}
                            </td>
                            <td
                              className={`px-3 py-2.5 whitespace-nowrap ${
                                cleared
                                  ? 'text-[#f5d896]'
                                  : hasSave
                                    ? 'text-[#7ae8dd]'
                                    : 'text-[#6c7f94]'
                              }`}
                            >
                              {cleared ? '已通关' : hasSave ? '续香中' : '未启'}
                            </td>
                            <td className="px-3 py-2.5 text-right text-[#f4d799] tabular-nums whitespace-nowrap">
                              {bestRem !== undefined ? `${bestRem} 秒` : '—'}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <span
                                  className={`border px-1.5 py-0.5 text-[10px] ${
                                    mastery?.oneIncense
                                      ? 'border-[#d8b46e]/70 bg-[#2d2110]/85 text-[#ffe19b]'
                                      : 'border-white/10 text-[#536476]'
                                  }`}
                                  title="零重燃通关"
                                >
                                  一香
                                </span>
                                <span
                                  className={`border px-1.5 py-0.5 text-[10px] ${
                                    mastery?.noHint
                                      ? 'border-[#62d8cf]/65 bg-[#0e2a33]/85 text-[#9cf5ee]'
                                      : 'border-white/10 text-[#536476]'
                                  }`}
                                  title="零提示通关"
                                >
                                  无示
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right text-[#cbd5e1] tabular-nums whitespace-nowrap">
                              {sec > 0 ? formatDuration(sec) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-2.5 text-xs">
                    <span className="text-[#efe8da]">正史结局 · 破晓苏醒（纸马轻点）</span>
                    <span className={unlockedEndings.has('orthodox') ? 'text-[#f5d896]' : 'text-[#6c7f94]'}>
                      {unlockedEndings.has('orthodox') ? '已达成' : '未达成'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border border-[#c9a86a]/28 bg-[#0d131f]/88 px-3.5 py-2.5 text-xs">
                    <span className="text-[#efe8da]">驱散分支 · 化烟告别（纸马静垂）</span>
                    <span className={unlockedEndings.has('dispel') ? 'text-[#f5d896]' : 'text-[#6c7f94]'}>
                      {unlockedEndings.has('dispel') ? '已达成' : '未达成'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="border border-[#c9a86a]/30 bg-[#0d131f]/88 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-medium tracking-[0.1em] text-[#a8eeeb]">本地存档备份与离线安装</h3>
                  <span className="text-xs text-[#9bb0c4]">单文件 JSON · 含全八章进度、卷宗、佳绩与设置</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a2b3c4]">
                  可将当前浏览器的全部章节存档、物证卷宗、风物成就、分卷佳绩与偏好设置导出为 JSON 文件备份，或在其他设备上导入恢复。
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onExportBackup();
                      setImportStatus({ ok: true, message: '已生成并下载《夜巡》本地存档备份文件 (.json)。' });
                    }}
                    className="yexun-cta relative flex min-h-[38px] items-center gap-1.5 overflow-hidden border border-[#c9a86a]/55 bg-[#241c12]/88 px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#fce2aa] transition-colors hover:border-[#f0cf8c] hover:text-[#fff3d2] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                  >
                    {!reducedMotion && (
                      <span
                        className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#fff3cf]/30 to-transparent opacity-0"
                        aria-hidden="true"
                      />
                    )}
                    <Download className="relative h-4 w-4" />
                    <span className="relative">导出存档 (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="yexun-cta relative flex min-h-[38px] items-center gap-1.5 overflow-hidden border border-[#7ae8dd]/45 bg-[#0e2430]/85 px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#aef2ec] transition-colors hover:border-[#9cf7ef] hover:text-white focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                  >
                    {!reducedMotion && (
                      <span
                        className="yexun-cta-shimmer pointer-events-none absolute -inset-y-1 left-0 w-[48%] -translate-x-[160%] bg-gradient-to-r from-transparent via-[#bdf7f2]/26 to-transparent opacity-0"
                        aria-hidden="true"
                      />
                    )}
                    <Upload className="relative h-4 w-4" />
                    <span className="relative">导入存档 (.json)</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {onExportJourneyPostcard && (
                    <button
                      type="button"
                      onClick={() => {
                        void onExportJourneyPostcard();
                      }}
                      className="yexun-cta relative flex min-h-[38px] items-center gap-1.5 overflow-hidden border border-[#e3c27e]/65 bg-gradient-to-b from-[#2c2113]/92 to-[#19130b]/94 px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#ffe5ac] transition-colors hover:border-[#f6d99a] hover:text-[#fff6dc] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
                    >
                      <Camera className="relative h-4 w-4 text-[#ebca84]" />
                      <span className="relative">导出巡境古帖 (.png)</span>
                    </button>
                  )}

                  <PWAInstallButton />
                </div>

                {importStatus && (
                  <div
                    role="status"
                    className={`mt-3 border px-3 py-2 text-xs ${
                      importStatus.ok
                        ? 'border-[#7ae8dd]/40 bg-[#0d222c] text-[#a8eeeb]'
                        : 'border-[#ff8f86]/45 bg-[#291216] text-[#ffb4ac]'
                    }`}
                  >
                    {importStatus.message}
                  </div>
                )}
              </section>
            </div>
          )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#c9a86a]/25 bg-[#0a0f18]/92 px-4 py-2.5 sm:px-6 text-xs text-[#9bb0c4]">
          <span>查阅卷宗期间香期已自动暂停 · 数据保存于本机浏览器</span>
          <span>← → 翻页 · L / Esc 关闭</span>
        </div>

        {/* High-Resolution Xuan-Paper Artifact & Character Stage Lightbox */}
        {inspected && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#030710]/86 p-3 sm:p-6 backdrop-blur-[5px]"
            role="dialog"
            aria-modal="true"
            aria-label={`${inspected.title} · 高清鉴赏`}
            onClick={() => {
              setInspected(null);
              setInspectZoomed(false);
              setInspectWalkMode(false);
            }}
          >
            <div
              className={`yexun-xuan-surface relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden border border-[#d8b777]/75 bg-gradient-to-b from-[#1c1610]/98 via-[#111622]/98 to-[#080e18]/98 shadow-[0_28px_72px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,244,214,0.16)] ${
                reducedMotion ? '' : 'yexun-modal-reveal'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-0 h-3.5 opacity-30"
                aria-hidden="true"
              />
              <div
                className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 z-0 h-3.5 rotate-180 opacity-30"
                aria-hidden="true"
              />
              <div
                className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-0 opacity-30"
                aria-hidden="true"
              />
              <XuanCornerMount insetClass="inset-1.5" variant="panel" />

              {/* Top bar */}
              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#c9a86a]/28 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <div className="text-[11px] tracking-[0.14em] text-[#d8b777]">
                    {inspected.badge}
                  </div>
                  <h3 className="mt-0.5 text-base sm:text-lg font-medium tracking-[0.12em] text-[#f8efdc] truncate">
                    {inspected.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {inspected.kind === 'character' && inspected.hasWalk && (
                    <div className="flex items-center border border-[#c9a86a]/35 bg-[#0c121e]/90 p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setInspectWalkMode(false)}
                        className={`flex h-7 items-center gap-1 px-2.5 transition-colors cursor-pointer ${
                          !inspectWalkMode
                            ? 'bg-[#261d12] text-[#ffe2a0]'
                            : 'text-[#9bb0c4] hover:text-[#f2ead8]'
                        }`}
                      >
                        <UserRound className="h-3.5 w-3.5" />
                        <span>立绘</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInspectZoomed(false);
                          setInspectWalkMode(true);
                        }}
                        className={`flex h-7 items-center gap-1 px-2.5 transition-colors cursor-pointer ${
                          inspectWalkMode
                            ? 'bg-[#0e2a35] text-[#9df5ee]'
                            : 'text-[#9bb0c4] hover:text-[#f2ead8]'
                        }`}
                      >
                        <Footprints className="h-3.5 w-3.5" />
                        <span>行进步态</span>
                      </button>
                    </div>
                  )}

                  {!inspectWalkMode && (
                    <button
                      type="button"
                      onClick={() => setInspectZoomed((z) => !z)}
                      className="flex h-8 items-center gap-1 border border-[#c9a86a]/35 bg-[#121722]/90 px-2.5 text-xs text-[#e8d6b2] transition-colors hover:border-[#f0cf8c] hover:text-[#fff5db] cursor-pointer"
                      title={inspectZoomed ? '还原比例' : '放大细看纹饰字迹'}
                    >
                      {inspectZoomed ? (
                        <>
                          <ZoomOut className="h-3.5 w-3.5" />
                          <span>还原</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3.5 w-3.5" />
                          <span>细看</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setInspected(null);
                      setInspectZoomed(false);
                      setInspectWalkMode(false);
                    }}
                    className="flex h-8 w-8 items-center justify-center border border-transparent text-[#a3b3c4] transition-colors hover:border-[#c9a86a]/35 hover:bg-white/5 hover:text-[#fff2d6] cursor-pointer"
                    aria-label="关闭鉴赏窗"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Antique Xuan-paper rubbing & lantern-lit showcase stage */}
              <div className="relative z-10 flex min-h-[230px] sm:min-h-[290px] flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_50%_46%,rgba(232,190,122,0.18)_0%,rgba(24,42,58,0.4)_46%,rgba(5,9,16,0.96)_100%)] p-5">
                {/* Inner antique rubbing double hairline frame */}
                <div
                  className="pointer-events-none absolute inset-3 border border-[#d8b777]/24"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-4 border border-[#d8b777]/12"
                  aria-hidden="true"
                />
                {/* Vertical rubbing folio margin tag */}
                <span
                  className="pointer-events-none absolute left-5 top-5 hidden sm:block text-[10px] tracking-[0.3em] text-[#d8b777]/45 select-none"
                  style={{ writingMode: 'vertical-rl' }}
                  aria-hidden="true"
                >
                  {inspected.kind === 'clue'
                    ? '溪尾物证拓片'
                    : inspected.kind === 'character'
                      ? '溪尾人物图谱'
                      : '溪尾风物拓片'}
                </span>
                {/* Distressed miniature vermilion appraisal chop (鉴) */}
                <span
                  className="pointer-events-none absolute right-5 bottom-5 flex h-6 w-6 items-center justify-center border border-[#e3786a]/70 bg-[#96221b]/88 text-[11px] font-semibold text-[#fdf0e8] -rotate-[4deg] shadow-[0_2px_10px_rgba(148,26,20,0.45)] select-none"
                  aria-hidden="true"
                >
                  鉴
                </span>

                {inspectableList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepInspected(-1)}
                      className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-[#c9a86a]/35 bg-[#0a101b]/82 text-[#e8d6b2] transition-colors hover:border-[#f0cf8c] hover:bg-[#1b1610] cursor-pointer"
                      aria-label="上一件"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepInspected(1)}
                      className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-[#c9a86a]/35 bg-[#0a101b]/82 text-[#e8d6b2] transition-colors hover:border-[#f0cf8c] hover:bg-[#1b1610] cursor-pointer"
                      aria-label="下一件"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                {inspectWalkMode && inspected.charId && inspected.hasWalk ? (
                  <CharacterWalkPreview
                    charId={inspected.charId}
                    name={inspected.title}
                    reducedMotion={reducedMotion}
                  />
                ) : (
                  <img
                    src={resolveArtUrl(inspected.art)}
                    alt={inspected.title}
                    referrerPolicy="no-referrer"
                    onClick={() => setInspectZoomed((z) => !z)}
                    className={`object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.82)] transition-transform duration-300 cursor-zoom-in ${
                      inspectZoomed
                        ? 'max-h-[340px] sm:max-h-[380px] scale-[1.42] cursor-zoom-out'
                        : 'max-h-[220px] sm:max-h-[280px] scale-100'
                    }`}
                  />
                )}
              </div>

              {/* Curator / case annotation footer */}
              <div className="space-y-2 border-t border-[#c9a86a]/28 bg-[#0b1019]/94 px-4 py-3.5 sm:px-5">
                {inspected.quote && (
                  <p className="text-xs sm:text-[13px] italic tracking-[0.06em] text-[#9deee6]">
                    {inspected.quote}
                  </p>
                )}
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#e6dfd2]">
                  <GlossaryText text={inspected.summary} />
                </p>
                {inspected.note && (
                  <p className="border border-[#c9a86a]/24 bg-[#121620]/75 px-3 py-1.5 text-xs leading-relaxed text-[#e8c680]">
                    {inspected.kind === 'character' ? '人物关联：' : '案卷批注：'}
                    <GlossaryText text={inspected.note} />
                  </p>
                )}
                <div className="flex items-center justify-between pt-1 text-[11px] text-[#8fa3b8]">
                  <span>
                    {inspectWalkMode
                      ? '可切换朝向与步速 · ← → 切换人物'
                      : '点击图像可放大 / 还原 · ← → 切换条目'}
                  </span>
                  {inspectableList.length > 0 && (
                    <span className="tabular-nums">
                      {inspectableList.findIndex((x) => x.id === inspected.id) + 1} / {inspectableList.length}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
