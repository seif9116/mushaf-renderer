"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { MushafPage } from "./mushaf-page";
import { getMushafPage } from "@/lib/quran-api";
import type { MushafPageData } from "@/lib/types";

const TOTAL_PAGES = 604;

export function MushafViewer() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState<MushafPageData | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);

  // Swipe state
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);

  // Restore page from URL on mount
  useEffect(() => {
    const urlPage = Number(searchParams.get("page"));
    if (urlPage >= 1 && urlPage <= TOTAL_PAGES) {
      setPageNumber(urlPage);
    }
  }, [searchParams]);

  // Sync page number to URL so refresh stays on the same page
  useEffect(() => {
    const url = new URL(window.location.href);
    if (Number(url.searchParams.get("page")) !== pageNumber) {
      url.searchParams.set("page", String(pageNumber));
      window.history.replaceState({}, "", url.toString());
    }
  }, [pageNumber]);

  // Load page data
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    // Prefetch adjacent pages
    if (pageNumber > 1) getMushafPage(pageNumber - 1);
    if (pageNumber < TOTAL_PAGES) getMushafPage(pageNumber + 1);
    if (pageNumber < TOTAL_PAGES - 1) getMushafPage(pageNumber + 2);

    getMushafPage(pageNumber).then((data) => {
      if (!cancelled) {
        setPage(data);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pageNumber]);

  // Navigation helpers
  const goNext = useCallback(() => {
    setPageNumber((n) => Math.min(TOTAL_PAGES, n + 1));
  }, []);

  const goPrev = useCallback(() => {
    setPageNumber((n) => Math.max(1, n - 1));
  }, []);

  const goToPage = useCallback((n: number) => {
    setPageNumber(Math.max(1, Math.min(TOTAL_PAGES, n)));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goNext(); // Left = forward in RTL
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

  // Swipe navigation (RTL: swipe right = next page)
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
    setSwipeOffset(0);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    // Only track horizontal swipes
    if (Math.abs(dx) > Math.abs(dy) * 1.5) {
      setSwipeOffset(dx);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current) return;
    const threshold = 60;
    if (swipeOffset > threshold) {
      goNext(); // swipe right in RTL = forward
    } else if (swipeOffset < -threshold) {
      goPrev();
    }
    setSwipeOffset(0);
    touchStartRef.current = null;
  }, [swipeOffset, goNext, goPrev]);

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-foreground/10">
        <h1 className="text-sm font-medium text-foreground/70">
          Mushaf Renderer
        </h1>
        <div className="flex items-center gap-2">
          <label htmlFor="page-input" className="text-sm text-foreground/50">
            Page
          </label>
          <input
            id="page-input"
            type="number"
            min={1}
            max={604}
            value={pageNumber}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (v >= 1 && v <= 604) goToPage(v);
            }}
            className="w-16 rounded border border-foreground/20 bg-transparent px-2 py-1 text-sm text-center text-foreground tabular-nums"
          />
          <span className="text-xs text-foreground/40">/ 604</span>
        </div>
      </header>

      {/* Mushaf page area */}
      <div
        className="flex-1 flex items-stretch justify-center overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="w-full max-w-2xl px-4 py-2 transition-transform duration-100"
          style={{
            transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
          }}
        >
          {loading || !page ? (
            <div className="flex-1 flex items-center justify-center h-full">
              <div className="text-foreground/30 text-sm">Loading page {pageNumber}...</div>
            </div>
          ) : (
            <MushafPage page={page} />
          )}
        </div>
      </div>

      {/* Bottom navigation */}
      <footer className="flex items-center justify-between px-4 py-3 border-t border-foreground/10">
        <button
          onClick={goPrev}
          disabled={pageNumber <= 1}
          className="px-4 py-2 text-sm rounded-lg border border-foreground/20 text-foreground/70 hover:bg-foreground/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          &larr; Previous
        </button>
        <span className="text-xs text-foreground/40 tabular-nums">
          Juz {page?.juz_number ?? "—"}
        </span>
        <button
          onClick={goNext}
          disabled={pageNumber >= TOTAL_PAGES}
          className="px-4 py-2 text-sm rounded-lg border border-foreground/20 text-foreground/70 hover:bg-foreground/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          Next &rarr;
        </button>
      </footer>
    </div>
  );
}
