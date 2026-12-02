import React, { useMemo, useRef, useState } from 'react';
import { Link2, Lock, Sparkles, X, ZoomIn } from 'lucide-react';
import {
  CASE_WEB_EDGES,
  CASE_WEB_NODES,
  caseEdgeKey,
  CaseWebNode,
  CLUES,
  CodexState,
} from '../game/codex';
import { GlossaryText } from './GlossaryText';
import { handleCandlelightMove, XuanCornerMount } from './XuanOrnaments';

interface CaseWebBoardProps {
  codex: CodexState;
  reducedMotion?: boolean;
  onInspectClue?: (clueId: string) => void;
  onDeduceEdge?: (fromId: string, toId: string) => {
    added: boolean;
    solvedCount: number;
    totalCount: number;
    allSolved: boolean;
  };
  onPlayFeedback?: (kind: 'snap' | 'solved_all' | 'miss' | 'pick') => void;
}

const CHAPTER_CN = ['一', '二', '三', '四', '五', '六', '七', '八'];

function KindSeal({ kind, unlocked }: { kind: CaseWebNode['kind']; unlocked: boolean }) {
  if (!unlocked) {
    return (
      <span className="flex h-4 w-4 shrink-0 items-center justify-center border border-white/15 bg-[#080d16] text-[9px] text-[#64748b]">
        <Lock className="h-2.5 w-2.5" />
      </span>
    );
  }
  const map = {
    person: { char: '人', cls: 'border-[#e3c27e]/80 bg-[#5c4119]/90 text-[#fff1cf]' },
    evidence: { char: '证', cls: 'border-[#e06558]/80 bg-[#9b241d]/90 text-[#fdf0ea]' },
    mystery: { char: '谜', cls: 'border-[#6ee7de]/75 bg-[#11424a]/90 text-[#d8fffa]' },
  }[kind];
  return (
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center border text-[9px] font-semibold ${map.cls}`}
    >
      {map.char}
    </span>
  );
}

function TruthRevealedSeal({ reducedMotion }: { reducedMotion?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute right-4 top-3 z-30 flex items-center gap-2 ${
        reducedMotion ? '' : 'yexun-seal-stamp'
      }`}
      aria-label="真相大白"
    >
      <svg
        viewBox="0 0 58 58"
        className="h-12 w-12 -rotate-[4deg] drop-shadow-[0_4px_14px_rgba(156,28,22,0.58)]"
        aria-hidden="true"
      >
        <path
          d="M5 4 L27 3.4 L29 4.8 L53 4.2 L54 27 L52.6 29.4 L53.4 53.5 L30 54.2 L28 52.8 L4.6 53.6 L3.8 31 L5 28.5 Z"
          fill="#a6221b"
          fillOpacity="0.93"
          stroke="#ef7e70"
          strokeOpacity="0.78"
          strokeWidth="1.1"
        />
        <path
          d="M9 9 H24 M31 9 H49 V29 M49 35 V49 H27 M21 49 H9 V20 M9 14 V9"
          fill="none"
          stroke="#fdeae0"
          strokeOpacity="0.78"
          strokeWidth="1.2"
        />
        <text
          x="29"
          y="25.5"
          textAnchor="middle"
          fill="#fff1ea"
          fontSize="13"
          fontWeight="600"
          style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
        >
          真相
        </text>
        <text
          x="29"
          y="42"
          textAnchor="middle"
          fill="#fff1ea"
          fontSize="13"
          fontWeight="600"
          style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
        >
          大白
        </text>
      </svg>
    </div>
  );
}

export function CaseWebBoard({
  codex,
  reducedMotion = false,
  onInspectClue,
  onDeduceEdge,
  onPlayFeedback,
}: CaseWebBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const unlockedClueSet = useMemo(() => new Set(codex.clues), [codex.clues]);
  const clearedSet = useMemo(() => new Set(codex.clearedChapters), [codex.clearedChapters]);
  const deducedSet = useMemo(() => new Set(codex.deducedEdges ?? []), [codex.deducedEdges]);

  const nodeStatus = useMemo(() => {
    const map: Record<
      string,
      { unlocked: boolean; collected: number; total: number; complete: boolean }
    > = {};
    for (const node of CASE_WEB_NODES) {
      const collected = node.clueIds.filter((id) => unlockedClueSet.has(id)).length;
      const total = node.clueIds.length;
      const unlocked = collected > 0 || clearedSet.has(node.chapter);
      map[node.id] = { unlocked, collected, total, complete: collected >= total && total > 0 };
    }
    return map;
  }, [unlockedClueSet, clearedSet]);

  const defaultSelected = useMemo(() => {
    const firstUnlocked = CASE_WEB_NODES.find((n) => nodeStatus[n.id]?.unlocked);
    return firstUnlocked?.id ?? CASE_WEB_NODES[0].id;
  }, [nodeStatus]);

  const [selectedId, setSelectedId] = useState<string>(defaultSelected);
  const [linkMode, setLinkMode] = useState(false);
  const [anchorNodeId, setAnchorNodeId] = useState<string | null>(null);
  const [pointerPct, setPointerPct] = useState<{ x: number; y: number } | null>(null);
  const [recentFeedback, setRecentFeedback] = useState<{
    tone: 'ok' | 'miss' | 'info';
    text: string;
    key: number;
  } | null>(null);
  const [shakeNodeId, setShakeNodeId] = useState<string | null>(null);
  const [boardShudder, setBoardShudder] = useState(false);
  const [recentSnapStamp, setRecentSnapStamp] = useState<{
    x: number;
    y: number;
    key: number;
  } | null>(null);
  const dragOriginRef = useRef<{ id: string; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const twist2Revealed = useMemo(
    () => unlockedClueSet.has('ch5_everlamp_guard') || clearedSet.has(5),
    [unlockedClueSet, clearedSet],
  );

  const displayNodes = useMemo(
    () =>
      CASE_WEB_NODES.map((n) => {
        if (n.id === 'node_achen_fall' && !twist2Revealed) {
          return {
            ...n,
            title: '阿澄坠棚 · 孤魂护轿',
            subtitle: '第一卷 · 坠棚疑云',
            summary:
              '傍晚挂花灯因主绳暗割坠落，阿澄撞散记忆自认身死，醒于大香炉一炷香前；见阿弟揣紧竹签咬牙顶上哥哥轿夫位，只当弟弟在替亡兄尽孝还愿，遂一路随轿外巡护弟查凶。',
          };
        }
        return n;
      }),
    [twist2Revealed],
  );

  const selectedNode = useMemo(
    () => displayNodes.find((n) => n.id === selectedId) ?? displayNodes[0],
    [displayNodes, selectedId],
  );
  const selectedStat = nodeStatus[selectedNode.id];
  const revealedNodesCount = Object.values(nodeStatus).filter((s) => s.unlocked).length;

  const nodeMap = useMemo(() => {
    const m: Record<string, CaseWebNode> = {};
    for (const n of displayNodes) m[n.id] = n;
    return m;
  }, [displayNodes]);

  const edgeLookup = useMemo(() => {
    const map = new Map<string, (typeof CASE_WEB_EDGES)[number]>();
    for (const e of CASE_WEB_EDGES) {
      map.set(caseEdgeKey(e.from, e.to), e);
    }
    return map;
  }, []);

  // Count how many revealed edges are linkable right now vs already linked
  const availableEdges = useMemo(
    () =>
      CASE_WEB_EDGES.filter(
        (e) => nodeStatus[e.from]?.unlocked && nodeStatus[e.to]?.unlocked,
      ),
    [nodeStatus],
  );
  const solvedCount = useMemo(
    () => CASE_WEB_EDGES.filter((e) => deducedSet.has(caseEdgeKey(e.from, e.to))).length,
    [deducedSet],
  );
  const allSolved = solvedCount >= CASE_WEB_EDGES.length;

  const hasUnsolvedAvailableEdge = (nodeId: string) =>
    availableEdges.some(
      (e) =>
        (e.from === nodeId || e.to === nodeId) &&
        !deducedSet.has(caseEdgeKey(e.from, e.to)),
    );

  const relatedEdges = useMemo(
    () => CASE_WEB_EDGES.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id),
    [selectedNode.id],
  );

  const linkedClues = useMemo(
    () =>
      selectedNode.clueIds
        .map((id) => CLUES.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [selectedNode.clueIds],
  );

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    handleCandlelightMove(e, reducedMotion);
    if (!anchorNodeId || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    if (dragOriginRef.current && !dragOriginRef.current.moved) {
      const originNode = nodeMap[dragOriginRef.current.id];
      if (originNode && Math.hypot(x - originNode.x, y - originNode.y) > 2.2) {
        dragOriginRef.current.moved = true;
      }
    }
    setPointerPct({ x, y });
  };

  const tryLinkNodes = (fromId: string, toId: string) => {
    if (fromId === toId) {
      setAnchorNodeId(null);
      setPointerPct(null);
      return;
    }
    const key = caseEdgeKey(fromId, toId);
    const matched = edgeLookup.get(key);
    if (matched) {
      if (deducedSet.has(key)) {
        setRecentFeedback({
          tone: 'info',
          text: `「${matched.label}」此条红线早已牵明。`,
          key: Date.now(),
        });
      } else {
        const res = onDeduceEdge?.(fromId, toId);
        const nowAll = Boolean(res?.allSolved);
        onPlayFeedback?.(nowAll ? 'solved_all' : 'snap');
        const aNode = nodeMap[matched.from];
        const bNode = nodeMap[matched.to];
        if (aNode && bNode) {
          const stampKey = Date.now();
          setRecentSnapStamp({
            x: (aNode.x + bNode.x) * 0.5,
            y: (aNode.y + bNode.y) * 0.5,
            key: stampKey,
          });
          window.setTimeout(() => {
            setRecentSnapStamp((cur) => (cur?.key === stampKey ? null : cur));
          }, 1650);
        }
        if (!reducedMotion) {
          setBoardShudder(true);
          window.setTimeout(() => setBoardShudder(false), 280);
        }
        setRecentFeedback({
          tone: 'ok',
          text: nowAll
            ? `红线全通 · 真相大白！「${matched.label}」：${matched.deduction ?? ''}`
            : `红线扣合 · 「${matched.label}」：${matched.deduction ?? '已记入密注。'}`,
          key: Date.now(),
        });
      }
      setSelectedId(toId);
      setAnchorNodeId(null);
      setPointerPct(null);
      return;
    }

    // Wrong / non-adjacent pair: gentle recoil + helpful nudge
    onPlayFeedback?.('miss');
    setShakeNodeId(toId);
    window.setTimeout(() => setShakeNodeId((cur) => (cur === toId ? null : cur)), 320);
    setRecentFeedback({
      tone: 'miss',
      text: `「${nodeMap[fromId]?.title}」与「${nodeMap[toId]?.title}」之间尚隔一环，不妨再对照下方物证与卷次重新牵线。`,
      key: Date.now(),
    });
    setAnchorNodeId(null);
    setPointerPct(null);
  };

  const handleNodePointerDown = (e: React.PointerEvent<HTMLButtonElement>, node: CaseWebNode) => {
    if (!linkMode || !nodeStatus[node.id]?.unlocked) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (!anchorNodeId) {
      dragOriginRef.current = { id: node.id, moved: false };
      setSelectedId(node.id);
      setAnchorNodeId(node.id);
      setPointerPct({ x: node.x, y: node.y });
      onPlayFeedback?.('pick');
      setRecentFeedback({
        tone: 'info',
        text: `已起红线「${node.title}」——可拖曳至另一处显影节点松手，或直接点选相连节点。`,
        key: Date.now(),
      });
    }
  };

  const handleNodePointerUp = (e: React.PointerEvent<HTMLButtonElement>, node: CaseWebNode) => {
    if (!linkMode || !nodeStatus[node.id]?.unlocked) return;
    const drag = dragOriginRef.current;
    if (drag && drag.id !== node.id && drag.moved) {
      e.stopPropagation();
      dragOriginRef.current = null;
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
      tryLinkNodes(drag.id, node.id);
    }
  };

  const handleNodeClick = (node: CaseWebNode) => {
    if (suppressClickRef.current) return;
    const unlocked = nodeStatus[node.id]?.unlocked;
    if (!linkMode || !unlocked) {
      setSelectedId(node.id);
      if (linkMode && !unlocked) {
        setRecentFeedback({
          tone: 'info',
          text: `第 ${node.chapter} 卷此节点尚未显影，推进主线收录物证后方可牵线。`,
          key: Date.now(),
        });
      }
      return;
    }

    if (dragOriginRef.current && dragOriginRef.current.id === node.id && !dragOriginRef.current.moved) {
      // Initial press-release on the starting anchor keeps it anchored for click-click mode
      dragOriginRef.current = null;
      return;
    }
    dragOriginRef.current = null;

    if (!anchorNodeId) {
      setSelectedId(node.id);
      setAnchorNodeId(node.id);
      setPointerPct({ x: node.x, y: node.y });
      onPlayFeedback?.('pick');
      setRecentFeedback({
        tone: 'info',
        text: `已起红线「${node.title}」——请点选另一处有直接因果牵连的节点。`,
        key: Date.now(),
      });
    } else {
      tryLinkNodes(anchorNodeId, node.id);
    }
  };

  const toggleLinkMode = () => {
    setLinkMode((prev) => {
      const next = !prev;
      setAnchorNodeId(null);
      setPointerPct(null);
      if (next) {
        onPlayFeedback?.('pick');
        setRecentFeedback({
          tone: 'info',
          text:
            availableEdges.length === 0
              ? '当前尚未显影足够节点，推进章节收录物证后即可亲手牵起朱砂红线。'
              : '红线推演已启：依次点选两处存在直接因果的显影节点，牵明暗线并解锁卷宗密注。',
          key: Date.now(),
        });
      } else {
        setRecentFeedback(null);
      }
      return next;
    });
  };

  const anchorNode = anchorNodeId ? nodeMap[anchorNodeId] : null;

  return (
    <div className="space-y-4">
      {/* Top editorial header & Red-Thread Deduction Mode trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9a86a]/25 pb-2.5">
        <div>
          <h3 className="text-base font-medium tracking-[0.14em] text-[#f5e3ba]">
            溪尾旧案 · 朱砂红线推演卷
          </h3>
          <p className="mt-0.5 text-xs text-[#9eb2c4]">
            点选节点对照物证，或开启红线推演亲手串联三重反转、解锁隐藏卷宗密注。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs tabular-nums text-[#cbb58a]">
            显影 {revealedNodesCount}/{CASE_WEB_NODES.length} · 推演 {solvedCount}/{CASE_WEB_EDGES.length}
          </span>
          <button
            type="button"
            onClick={toggleLinkMode}
            className={`flex min-h-[34px] items-center gap-1.5 border px-3 py-1 text-xs tracking-[0.1em] whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
              linkMode
                ? 'border-[#ea7a6c] bg-[#6e1c17]/90 text-[#fff0eb] shadow-[0_0_16px_rgba(220,76,62,0.35)]'
                : 'border-[#c9a86a]/55 bg-[#1b150e]/85 text-[#f7e2b5] hover:border-[#f0cf8c] hover:text-white'
            }`}
          >
            {linkMode ? <X className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5 text-[#ef8a7d]" />}
            <span>{linkMode ? '退出牵线' : '牵红线推演'}</span>
          </button>
        </div>
      </div>

      {/* Live deduction whisper feedback strip */}
      {recentFeedback && (
        <div
          key={recentFeedback.key}
          className={`flex items-start justify-between gap-3 border px-3.5 py-2 text-xs leading-relaxed ${
            recentFeedback.tone === 'ok'
              ? 'border-[#e07264]/55 bg-[#291112]/86 text-[#ffe8e2]'
              : recentFeedback.tone === 'miss'
                ? 'border-[#c9a86a]/45 bg-[#1d1812]/86 text-[#ebd9b8]'
                : 'border-[#6ee7de]/35 bg-[#0c1b26]/84 text-[#cceef0]'
          }`}
        >
          <span>{recentFeedback.text}</span>
          <button
            type="button"
            onClick={() => setRecentFeedback(null)}
            className="shrink-0 text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="收起提示"
          >
            收起
          </button>
        </div>
      )}

      {/* Interactive Xuan-Paper Scroll Graph */}
      <div
        className={`yexun-scroll overflow-x-auto border border-[#c9a86a]/48 bg-gradient-to-b from-[#19140e]/96 via-[#0e1420]/96 to-[#080e18]/98 shadow-[inset_0_0_40px_rgba(2,5,12,0.58)] ${
          boardShudder && !reducedMotion ? 'yexun-ink-shake' : ''
        }`}
      >
        <div
          ref={boardRef}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={() => {
            if (dragOriginRef.current?.moved) {
              dragOriginRef.current = null;
              setAnchorNodeId(null);
              setPointerPct(null);
            }
          }}
          onClick={() => {
            dragOriginRef.current = null;
            if (anchorNodeId) {
              setAnchorNodeId(null);
              setPointerPct(null);
            }
          }}
          className={`yexun-xuan-surface yexun-board-glow relative h-[360px] sm:h-[395px] min-w-[780px] w-full select-none overflow-hidden ${
            linkMode ? 'cursor-crosshair' : ''
          }`}
        >
          {/* Antique 请神帖 woodblock Seigaiha wave trim & mulberry-paper patina */}
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 top-0 z-0 h-3.5 opacity-26"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-wave-border pointer-events-none absolute inset-x-0 bottom-0 z-0 h-3.5 rotate-180 opacity-26"
            aria-hidden="true"
          />
          <div
            className="yexun-wendie-aging-overlay pointer-events-none absolute inset-0 z-0 opacity-32"
            aria-hidden="true"
          />

          {!reducedMotion && (
            <span
              className="yexun-board-spot pointer-events-none absolute inset-0 z-0"
              aria-hidden="true"
            />
          )}

          <XuanCornerMount insetClass="inset-1.5" variant="compact" />
          {allSolved && <TruthRevealedSeal reducedMotion={reducedMotion} />}

          {/* Transient hand-carved vermilion 「扣合」 seal popping over a newly deduced edge */}
          {recentSnapStamp && (
            <div
              key={recentSnapStamp.key}
              className={`pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 ${
                reducedMotion ? '' : 'yexun-seal-stamp'
              }`}
              style={{ left: `${recentSnapStamp.x}%`, top: `${recentSnapStamp.y}%` }}
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 46 46"
                className="h-10 w-10 -rotate-[6deg] drop-shadow-[0_4px_14px_rgba(164,28,22,0.72)]"
              >
                <path
                  d="M4.5 3.6 L21 3.0 L22.5 4.2 L42.0 3.8 L42.8 20.5 L41.8 22.4 L42.4 42.2 L24 42.8 L22.2 41.6 L3.8 42.3 L3.1 25.0 L4.1 23.0 Z"
                  fill="#a6221b"
                  fillOpacity="0.95"
                  stroke="#f2887a"
                  strokeOpacity="0.82"
                  strokeWidth="1.1"
                />
                <path
                  d="M8 8 H19 M24 8 H38 V24 M38 29 V38 H22 M17 38 H8 V16 M8 12 V8"
                  fill="none"
                  stroke="#fdece2"
                  strokeOpacity="0.8"
                  strokeWidth="1.1"
                />
                <text
                  x="23"
                  y="27.5"
                  textAnchor="middle"
                  fill="#fff3ec"
                  fontSize="13.5"
                  fontWeight="600"
                  style={{ fontFamily: '"LXGWWenKai", "STKaiti", "Kaiti SC", serif' }}
                >
                  扣合
                </text>
              </svg>
            </div>
          )}

          {[25, 50, 75].map((pct) => (
            <span
              key={pct}
              className="pointer-events-none absolute inset-y-4 w-px bg-gradient-to-b from-transparent via-[#c9a86a]/14 to-transparent"
              style={{ left: `${pct}%` }}
              aria-hidden="true"
            />
          ))}

          {/* SVG Curved Causal & Organic Hand-Twisted Vermilion Silk Threads */}
          <svg
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <filter id="yexun-silk-thread" x="-8%" y="-8%" width="116%" height="116%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.035 0.08"
                  numOctaves="2"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="2.1"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>

            {CASE_WEB_EDGES.map((edge, idx) => {
              const a = nodeMap[edge.from];
              const b = nodeMap[edge.to];
              if (!a || !b) return null;
              const x1 = a.x * 10;
              const y1 = a.y * 5;
              const x2 = b.x * 10;
              const y2 = b.y * 5;
              const mx = (x1 + x2) * 0.5;
              const my = (y1 + y2) * 0.5 + ((idx % 2 === 0 ? -1 : 1) * 18);

              const aOpen = nodeStatus[a.id]?.unlocked;
              const bOpen = nodeStatus[b.id]?.unlocked;
              const bothOpen = aOpen && bOpen;
              const isDeduced = deducedSet.has(caseEdgeKey(edge.from, edge.to));
              const touchesSelected = edge.from === selectedId || edge.to === selectedId;

              const stroke = isDeduced
                ? touchesSelected
                  ? 'rgba(244, 114, 98, 0.98)'
                  : 'rgba(216, 78, 66, 0.86)'
                : bothOpen
                  ? touchesSelected
                    ? 'rgba(130, 238, 230, 0.65)'
                    : 'rgba(208, 174, 112, 0.34)'
                  : 'rgba(130, 148, 168, 0.16)';

              const pathD = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;

              return (
                <g key={`${edge.from}-${edge.to}`}>
                  {/* Subtle ink-shadow ground beneath deduced silk threads */}
                  {isDeduced && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke="rgba(42, 8, 8, 0.55)"
                      strokeWidth={touchesSelected ? 5.2 : 4.2}
                      filter="url(#yexun-silk-thread)"
                    />
                  )}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isDeduced ? (touchesSelected ? 2.7 : 2.2) : bothOpen ? 1.3 : 1.0}
                    strokeDasharray={isDeduced ? undefined : bothOpen ? '6 6' : '3 6'}
                    filter={isDeduced ? 'url(#yexun-silk-thread)' : undefined}
                  />
                  {/* Flowing vermilion ink shimmer along deduced or selected threads */}
                  {isDeduced && !reducedMotion && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={touchesSelected ? 'rgba(255, 224, 212, 0.9)' : 'rgba(255, 186, 174, 0.45)'}
                      strokeWidth={1.5}
                      strokeDasharray="7 20"
                      className="yexun-thread-flow"
                    />
                  )}
                </g>
              );
            })}

            {/* Live Elastic Vermilion Silk Thread following pointer while anchoring or dragging */}
            {anchorNode && pointerPct && (
              <g filter="url(#yexun-silk-thread)">
                <path
                  d={`M ${anchorNode.x * 10} ${anchorNode.y * 5} Q ${((anchorNode.x + pointerPct.x) * 5).toFixed(1)} ${(Math.min(anchorNode.y, pointerPct.y) * 5 - 24).toFixed(1)} ${pointerPct.x * 10} ${pointerPct.y * 5}`}
                  fill="none"
                  stroke="rgba(164, 34, 28, 0.42)"
                  strokeWidth="5.2"
                />
                <path
                  d={`M ${anchorNode.x * 10} ${anchorNode.y * 5} Q ${((anchorNode.x + pointerPct.x) * 5).toFixed(1)} ${(Math.min(anchorNode.y, pointerPct.y) * 5 - 24).toFixed(1)} ${pointerPct.x * 10} ${pointerPct.y * 5}`}
                  fill="none"
                  stroke="rgba(252, 128, 110, 0.96)"
                  strokeWidth="2.4"
                  strokeDasharray="9 4"
                />
              </g>
            )}
          </svg>

          {/* Edge relation floating ink labels */}
          {CASE_WEB_EDGES.map((edge, idx) => {
            const a = nodeMap[edge.from];
            const b = nodeMap[edge.to];
            if (!a || !b) return null;
            const bothOpen = nodeStatus[a.id]?.unlocked && nodeStatus[b.id]?.unlocked;
            const isDeduced = deducedSet.has(caseEdgeKey(edge.from, edge.to));
            if (!bothOpen && !isDeduced) return null;
            const touchesSelected = edge.from === selectedId || edge.to === selectedId;
            const lx = (a.x + b.x) * 0.5;
            const ly = (a.y + b.y) * 0.5 + (idx % 2 === 0 ? -2.2 : 2.2);
            return (
              <span
                key={`lbl-${edge.from}-${edge.to}`}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] tracking-[0.06em] whitespace-nowrap transition-opacity ${
                  isDeduced
                    ? 'border border-[#e47264]/72 bg-[#2b0f10]/94 text-[#ffd2ca] opacity-100'
                    : touchesSelected
                      ? 'border border-[#c9a86a]/45 bg-[#0d1828]/90 text-[#d8c8a0] opacity-95'
                      : 'bg-[#09101c]/75 text-[#8ea3b8]/75 opacity-65'
                }`}
                style={{ left: `${lx}%`, top: `${ly}%` }}
              >
                {isDeduced ? `◆ ${edge.label}` : linkMode ? '待牵红线' : edge.label}
              </span>
            );
          })}

          {/* Interactive Case Nodes */}
          {displayNodes.map((node) => {
            const st = nodeStatus[node.id];
            const active = node.id === selectedId;
            const isAnchor = node.id === anchorNodeId;
            const unlocked = st?.unlocked;
            const canPullMore = Boolean(unlocked && hasUnsolvedAvailableEdge(node.id));
            const shaking = shakeNodeId === node.id;

            return (
              <button
                key={node.id}
                type="button"
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                onPointerUp={(e) => handleNodePointerUp(e, node)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleNodeClick(node);
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex max-w-[144px] flex-col items-start border px-2.5 py-1.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd] ${
                  shaking && !reducedMotion ? 'yexun-ink-shake' : ''
                } ${
                  isAnchor
                    ? 'z-30 border-[#f27b6d] bg-gradient-to-b from-[#3b1514]/96 to-[#181018]/96 shadow-[0_0_24px_rgba(235,96,82,0.48)]'
                    : active
                      ? unlocked
                        ? 'z-20 border-[#f0cf8c] bg-gradient-to-b from-[#251d13]/95 to-[#121925]/96 shadow-[0_0_22px_rgba(224,186,112,0.32)]'
                        : 'z-20 border-[#8fa6bc]/65 bg-[#0e1522]/94'
                      : unlocked
                        ? linkMode && canPullMore
                          ? 'z-10 border-[#e07b6e]/70 bg-[#181318]/92 hover:border-[#ff9d8f] hover:bg-[#241618]/96'
                          : 'z-10 border-[#c9a86a]/48 bg-[#0e1522]/90 hover:border-[#e6c785] hover:bg-[#171d29]/95'
                        : 'z-10 border-white/12 bg-[#080d16]/85 opacity-70 hover:opacity-95'
                }`}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                {/* Vermilion brass pin eyelet when node has unsolved linkable edges */}
                {canPullMore && (
                  <span
                    className={`pointer-events-none absolute -right-1.5 -top-1.5 flex h-3 w-3 items-center justify-center rounded-full border border-[#ffd2c8]/80 bg-[#b32820] shadow-[0_0_8px_rgba(224,80,68,0.75)] ${
                      linkMode && !reducedMotion ? 'yexun-hotspot-pulse' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div className="flex w-full items-center gap-1.5">
                  <KindSeal kind={node.kind} unlocked={Boolean(unlocked)} />
                  <span
                    className={`truncate text-[11px] sm:text-xs font-medium tracking-[0.04em] ${
                      unlocked ? 'text-[#f3ead8]' : 'text-[#7c90a4]'
                    }`}
                  >
                    {unlocked ? node.title : `第${CHAPTER_CN[node.chapter - 1] ?? node.chapter}卷未显之谜`}
                  </span>
                </div>
                <div className="mt-1 flex w-full items-center justify-between gap-2 text-[10px] tabular-nums">
                  <span className={unlocked ? 'text-[#c9b182]' : 'text-[#5b6f82]'}>
                    卷{CHAPTER_CN[node.chapter - 1] ?? node.chapter}
                  </span>
                  <span
                    className={
                      st?.complete
                        ? 'text-[#7ef2e8]'
                        : unlocked
                          ? 'text-[#9cb2c6]'
                          : 'text-[#536475]'
                    }
                  >
                    {st?.collected ?? 0}/{st?.total ?? 0} 证
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Inspection Folio */}
      <div className="yexun-xuan-surface relative border border-[#c9a86a]/38 bg-gradient-to-b from-[#16130f]/90 to-[#0a101b]/94 p-4 shadow-[inset_0_1px_0_rgba(255,240,204,0.08)]">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#c9a86a]/20 pb-2.5">
          <div className="flex items-center gap-2.5">
            <KindSeal kind={selectedNode.kind} unlocked={Boolean(selectedStat?.unlocked)} />
            <div>
              <h4 className="text-sm sm:text-base font-medium tracking-[0.08em] text-[#f8e7c2]">
                {selectedStat?.unlocked ? selectedNode.title : '尚待显影的旧案节点'}
              </h4>
              <div className="text-[11px] text-[#a4b6c8]">{selectedNode.subtitle}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#cbb27c]">
            <Sparkles className="h-3.5 w-3.5 text-[#88dcd4]" />
            <span className="tabular-nums">
              关联物证 {selectedStat?.collected ?? 0} / {selectedStat?.total ?? 0}
            </span>
          </div>
        </div>

        {selectedStat?.unlocked ? (
          <div className="mt-3 space-y-3">
            <p className="text-xs sm:text-[13px] leading-relaxed text-[#ddd8cc]">
              <GlossaryText text={selectedNode.summary} />
            </p>

            {/* Related causal links & unlocked hidden detective notes (卷宗密注) */}
            {relatedEdges.length > 0 && (
              <div className="space-y-2 border-t border-[#c9a86a]/18 pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#9cb0c4]">因果红线：</span>
                  {relatedEdges.map((edge) => {
                    const otherId = edge.from === selectedNode.id ? edge.to : edge.from;
                    const other = nodeMap[otherId];
                    const otherOpen = nodeStatus[otherId]?.unlocked;
                    const isDeduced = deducedSet.has(caseEdgeKey(edge.from, edge.to));
                    if (!other) return null;
                    return (
                      <button
                        key={`${edge.from}-${edge.to}`}
                        type="button"
                        onClick={() => {
                          if (linkMode && otherOpen && !isDeduced) {
                            tryLinkNodes(selectedNode.id, otherId);
                          } else {
                            setSelectedId(otherId);
                          }
                        }}
                        className={`border px-2 py-0.5 transition-colors cursor-pointer ${
                          isDeduced
                            ? 'border-[#e07264]/60 bg-[#2a1012]/88 text-[#ffd9d2] hover:border-[#f5978b]'
                            : 'border-[#c9a86a]/32 bg-[#0d1624]/80 text-[#d7e4ef] hover:border-[#e6c88a] hover:text-[#fff1ce]'
                        }`}
                      >
                        <span className={isDeduced ? 'text-[#f89d90]' : 'text-[#d8b777]'}>
                          {isDeduced ? `◆ ${edge.label}` : otherOpen ? '◇ 待牵红线' : '◇ 未显因果'}
                        </span>
                        <span className="mx-1 text-[#c9a86a]/45">→</span>
                        <span>{otherOpen ? other.title : '未显之谜'}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Unlocked secret annotations for deduced edges touching this node */}
                {relatedEdges.some((e) => deducedSet.has(caseEdgeKey(e.from, e.to)) && e.deduction) && (
                  <div className="space-y-1.5 border border-[#e07264]/28 bg-[#221012]/65 px-3 py-2 text-xs">
                    <div className="text-[10px] tracking-[0.18em] text-[#f09d93]">已解卷宗密注</div>
                    {relatedEdges
                      .filter((e) => deducedSet.has(caseEdgeKey(e.from, e.to)) && e.deduction)
                      .map((e) => (
                        <p key={`note-${e.from}-${e.to}`} className="leading-relaxed text-[#f2dfd9]">
                          <span className="font-medium text-[#ffb9ae]">{e.label} · </span>
                          <GlossaryText text={e.deduction ?? ''} />
                        </p>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Linked Clues */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {linkedClues.map((clue) => {
                const got = unlockedClueSet.has(clue.id);
                const canInspect = got && Boolean(onInspectClue);
                return (
                  <div
                    key={clue.id}
                    role={canInspect ? 'button' : undefined}
                    tabIndex={canInspect ? 0 : undefined}
                    onClick={canInspect ? () => onInspectClue?.(clue.id) : undefined}
                    onKeyDown={
                      canInspect
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onInspectClue?.(clue.id);
                            }
                          }
                        : undefined
                    }
                    className={`group border px-3 py-2 text-xs transition-colors ${
                      canInspect
                        ? 'border-[#c9a86a]/34 bg-[#0b1320]/84 hover:border-[#f0cf8c]/80 hover:bg-[#151822]/94 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7ae8dd]'
                        : got
                          ? 'border-[#c9a86a]/28 bg-[#0b1320]/80'
                          : 'border-white/10 bg-[#070c16]/65 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={
                          got
                            ? 'font-medium text-[#f1e9d8] group-hover:text-[#ffe4a8]'
                            : 'text-[#7d91a5]'
                        }
                      >
                        {got ? `◆ ${clue.title}` : '◇ 尚未收录的关联物证'}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] text-[#cbb27c] shrink-0">
                        {canInspect && (
                          <span className="inline-flex items-center gap-0.5 text-[#88dcd4] opacity-85 group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                            <span>鉴赏</span>
                          </span>
                        )}
                        <span>卷{CHAPTER_CN[clue.chapter - 1]}</span>
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-[#b8c8d6]">
                      {got ? (
                        <GlossaryText text={clue.note} />
                      ) : (
                        `推进第 ${clue.chapter} 章关键节点后自动记入卷宗。`
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-[#8ea3b8]">
            此节点仍隐于夜雾之中。推进第 {selectedNode.chapter} 章并收录相关物证后，此处因果脉络与红线推演将自动显影。
          </p>
        )}
      </div>
    </div>
  );
}
