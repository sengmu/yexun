import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, X } from 'lucide-react';
import { FOLKLORE_GLOSSARY, FolkloreTermDef } from '../game/codex';

const SORTED_TERMS = [...FOLKLORE_GLOSSARY].sort((a, b) => b.term.length - a.term.length);
const TERM_MAP = new Map<string, FolkloreTermDef>(
  SORTED_TERMS.map((item) => [item.term, item]),
);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TERM_REGEX = new RegExp(`(${SORTED_TERMS.map((t) => escapeRegExp(t.term)).join('|')})`, 'g');

/** Finds unique Chaoshan folklore terms mentioned inside a line of dialogue or dossier text */
export function findFolkloreTerms(text: string): FolkloreTermDef[] {
  if (!text) return [];
  const seen = new Set<string>();
  const matches: FolkloreTermDef[] = [];
  for (const item of SORTED_TERMS) {
    if (text.includes(item.term) && !seen.has(item.term)) {
      seen.add(item.term);
      matches.push(item);
    }
  }
  return matches;
}

interface GlossaryTextProps {
  text: string;
  className?: string;
}

/**
 * Renders prose with subtle antique-gold dotted underlines on Chaoshan folklore terms.
 * Clicking any highlighted term reveals a restrained Xuan-paper cultural annotation popover.
 */
export function GlossaryText({ text, className }: GlossaryTextProps) {
  const [activeTerm, setActiveTerm] = useState<FolkloreTermDef | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const segments = useMemo(() => {
    if (!text) return [{ text: '', term: null as FolkloreTermDef | null }];
    const parts = text.split(TERM_REGEX);
    return parts
      .filter((p) => p.length > 0)
      .map((part) => ({
        text: part,
        term: TERM_MAP.get(part) ?? null,
      }));
  }, [text]);

  useEffect(() => {
    if (!activeTerm) return;
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setActiveTerm(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setActiveTerm(null);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [activeTerm]);

  return (
    <span className={`relative ${className ?? ''}`}>
      {segments.map((seg, idx) =>
        seg.term ? (
          <button
            key={`${seg.term.term}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveTerm((cur) => (cur?.term === seg.term?.term ? null : seg.term));
            }}
            className="inline border-b border-dotted border-[#d8b777]/75 text-[#fae5b6] transition-colors hover:border-[#7ae8dd] hover:text-[#b2f7ef] focus-visible:outline-2 focus-visible:outline-[#7ae8dd] cursor-pointer"
            title={`查看潮汕民俗释义：${seg.term.term}`}
          >
            {seg.text}
          </button>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        ),
      )}

      {activeTerm && (
        <span
          ref={popoverRef}
          role="dialog"
          aria-label={`民俗词注：${activeTerm.term}`}
          onClick={(e) => e.stopPropagation()}
          className="fixed left-1/2 top-1/2 z-50 block w-[min(90vw,360px)] -translate-x-1/2 -translate-y-1/2 border border-[#d8b777]/75 bg-gradient-to-b from-[#1a1510]/98 via-[#101622]/98 to-[#080e18]/98 p-4 text-left shadow-[0_24px_64px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,244,214,0.14)] backdrop-blur-md"
        >
          <span className="flex items-start justify-between gap-2 border-b border-[#c9a86a]/25 pb-2">
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[11px] tracking-[0.12em] text-[#d8b777]">
                <BookMarked className="h-3.5 w-3.5 shrink-0" />
                <span>{activeTerm.category}</span>
              </span>
              <span className="mt-0.5 block text-base font-medium tracking-[0.1em] text-[#f8efdc]">
                {activeTerm.term}
              </span>
              {activeTerm.reading && (
                <span className="mt-0.5 block text-[11px] text-[#9eb2c4]">
                  {activeTerm.reading}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTerm(null)}
              className="flex h-7 w-7 shrink-0 items-center justify-center border border-transparent text-[#9eb2c4] transition-colors hover:border-[#c9a86a]/35 hover:text-[#fff2d6] cursor-pointer"
              aria-label="关闭词注"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
          <span className="mt-2.5 block text-xs leading-relaxed text-[#f2e8d4]">
            {activeTerm.brief}
          </span>
          <span className="mt-1.5 block text-xs leading-relaxed text-[#b7c8d8]">
            {activeTerm.detail}
          </span>
        </span>
      )}
    </span>
  );
}
