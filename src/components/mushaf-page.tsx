"use client";

import { useEffect, useState } from "react";
import { SurahHeader } from "./surah-header";
import type { MushafPageData, MushafWord } from "@/lib/types";

// ---------------------------------------------------------------------------
// QCF V2 font loading via the FontFace API
// Each mushaf page (1-604) has its own font file with exact glyph shapes.
// Uses static.qurancdn.com — the verses.quran.foundation CDN has CORS issues.
// ---------------------------------------------------------------------------

const loadedFonts = new Set<string>();

function fontName(pageNumber: number): string {
  return `QCF_P${String(pageNumber).padStart(3, "0")}`;
}

async function loadPageFont(pageNumber: number): Promise<string> {
  const name = fontName(pageNumber);
  if (loadedFonts.has(name)) return name;
  if (typeof document === "undefined") return name;

  try {
    const fontFace = new FontFace(
      name,
      `url('https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${pageNumber}.woff2')`
    );
    (fontFace as any).display = "block";
    await fontFace.load();
    document.fonts.add(fontFace);
    loadedFonts.add(name);
  } catch (error) {
    console.error(`Failed to load QCF font for page ${pageNumber}:`, error);
  }

  return name;
}

// Synchronous check — returns the font name whether loaded or not.
function ensureQcfFont(pageNumber: number): string {
  const name = fontName(pageNumber);
  if (!loadedFonts.has(name)) {
    loadPageFont(pageNumber);
  }
  return name;
}

// Surahs that do NOT get a separate basmellah line
const NO_BASMELLAH = new Set([1, 9]); // Al-Fatiha (it's verse 1), At-Tawbah (no basmellah)

// ---------------------------------------------------------------------------
// MushafPage component
// ---------------------------------------------------------------------------

interface MushafPageProps {
  page: MushafPageData;
  className?: string;
}

export function MushafPage({ page, className }: MushafPageProps) {
  const [fontReady, setFontReady] = useState(false);

  // Load the QCF V2 font for this page, then prefetch adjacent pages
  useEffect(() => {
    setFontReady(false);

    const timeout = setTimeout(() => setFontReady(true), 2000); // generous fallback

    loadPageFont(page.page_number).then(() => {
      clearTimeout(timeout);
      setFontReady(true);
    });

    // Prefetch adjacent pages (fire-and-forget)
    if (page.page_number > 1) loadPageFont(page.page_number - 1);
    if (page.page_number < 604) loadPageFont(page.page_number + 1);
    if (page.page_number < 603) loadPageFont(page.page_number + 2);

    return () => clearTimeout(timeout);
  }, [page.page_number]);

  // Determine if this is a special page (Fatiha or Al-Baqarah start)
  const isFatihaPage = page.page_number === 1;
  const isAlBaqarahStart = page.page_number === 2;
  const isSpecialPage = isFatihaPage || isAlBaqarahStart;

  // Build a map of line_number -> surah header to insert BEFORE that line.
  // Also track whether each surah header has a dedicated bismillah line by
  // checking the gap between the header and the first verse of that surah.
  const lineNumbersOnPage = new Set(page.lines.map((l) => l.line_number));
  const surahAtLine = new Map<number, { number: number; name: string; hasBismillahLine: boolean }>();
  const surahFirstVerseLines: number[] = [];

  for (const s of page.surah_names) {
    const firstWord = page.lines
      .flatMap((l) => l.words)
      .find((w) => {
        const [surahStr, verseStr] = w.verse_key.split(":");
        return Number(surahStr) === s.number && Number(verseStr) === 1;
      });
    if (firstWord) {
      const bismillahLine = firstWord.line_number - 2;
      const hasBismillahLine =
        bismillahLine >= 1 && !lineNumbersOnPage.has(bismillahLine);
      surahAtLine.set(firstWord.line_number, { ...s, hasBismillahLine });
      surahFirstVerseLines.push(firstWord.line_number);
    }
  }

  // Build a set of "partial" line numbers — lines that should be centered
  // rather than stretched with justify-between.
  const partialLines = new Set<number>();
  const sortedDataLines = page.lines.map((l) => l.line_number).sort((a, b) => a - b);

  // Lines right before a surah header
  for (const firstVerseLine of surahFirstVerseLines) {
    for (let i = sortedDataLines.length - 1; i >= 0; i--) {
      if (sortedDataLines[i] < firstVerseLine) {
        partialLines.add(sortedDataLines[i]);
        break;
      }
    }
  }

  // Consecutive short lines at the end of the page
  for (let i = page.lines.length - 1; i >= 0; i--) {
    if (page.lines[i].words.length <= 6) {
      partialLines.add(page.lines[i].line_number);
    } else {
      break;
    }
  }

  return (
    <div
      className={`w-full h-full select-none transition-opacity duration-150 flex flex-col ${
        fontReady ? "opacity-100" : "opacity-0"
      } ${className ?? ""}`}
      dir="rtl"
      lang="ar"
    >
      {/* Mushaf lines — header, bismillah, and verse lines are all
          separate flex children so justify-between distributes them
          evenly across the standard 15-line mushaf grid. */}
      <div
        className={`flex-1 flex flex-col min-h-0 ${
          isSpecialPage ? "justify-center" : "justify-between"
        }`}
      >
        {page.lines.flatMap((line) => {
          const elements: React.ReactNode[] = [];

          // Insert surah header + bismillah before the line where the surah starts
          if (surahAtLine.has(line.line_number)) {
            const surah = surahAtLine.get(line.line_number)!;
            elements.push(
              <div key={`header-${surah.number}`} className="min-h-0 shrink">
                <SurahHeader surahNumber={surah.number} />
              </div>
            );
            // Only insert bismillah when the layout allocates a dedicated line for it
            if (!NO_BASMELLAH.has(surah.number) && surah.hasBismillahLine) {
              elements.push(
                <div
                  key={`bismillah-${surah.number}`}
                  className="min-h-0 shrink text-center text-[clamp(1rem,5vw,1.6rem)] md:text-[1.6rem] text-foreground/80 leading-none py-1 overflow-hidden"
                  style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                >
                  ﷽
                </div>
              );
            }
          }

          // The verse line itself
          const isPartialLine = partialLines.has(line.line_number);

          elements.push(
            <div
              key={line.line_number}
              className={`flex items-center ${
                isSpecialPage || isPartialLine ? "justify-center" : "justify-between"
              }`}
            >
              {line.words.map((word) => (
                <MushafWordSpan
                  key={word.id}
                  word={word}
                  isSpecialPage={isSpecialPage}
                />
              ))}
            </div>
          );

          return elements;
        })}
      </div>

      {/* Page number */}
      <div className="text-center py-2 text-sm text-foreground/50 tabular-nums" dir="ltr">
        {page.page_number}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Individual word span
// ---------------------------------------------------------------------------

function MushafWordSpan({
  word,
  isSpecialPage,
}: {
  word: MushafWord;
  isSpecialPage: boolean;
}) {
  const qcfFont = ensureQcfFont(word.v2_page);
  const isFontLoaded = loadedFonts.has(fontName(word.v2_page));

  // Font sizes: vw-based for mobile, fixed for desktop
  const fontSize = isSpecialPage
    ? "text-[clamp(1.6rem,7vw,2.4rem)] md:text-[2.4rem]"
    : "text-[clamp(1.2rem,6vw,2rem)] md:text-[2rem]";

  // End markers use the QCF page font with code_v2 — the glyph includes
  // the ornamental circle around the verse number.
  if (word.char_type === "end" || word.char_type === "hizb" || word.char_type === "sajdah" || word.char_type === "pause") {
    return (
      <span
        className={`${fontSize} text-foreground/50`}
        style={{ fontFamily: `'${qcfFont}', 'UthmanicHafs', serif` }}
        dangerouslySetInnerHTML={{ __html: word.code_v2 }}
      />
    );
  }

  // QCF code_v2 MUST use innerHTML for glyph codes.
  // Fall back to UthmanicHafs with text_qpc_hafs while font loads.
  return (
    <span
      className={`${fontSize} text-foreground ${!isFontLoaded ? "opacity-70" : ""}`}
      style={{
        fontFamily: isFontLoaded
          ? `'${qcfFont}', 'UthmanicHafs', serif`
          : "'UthmanicHafs', 'Traditional Arabic', serif",
      }}
      {...(isFontLoaded
        ? { dangerouslySetInnerHTML: { __html: word.code_v2 } }
        : { children: word.text_qpc_hafs }
      )}
    />
  );
}
