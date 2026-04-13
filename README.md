# mushaf-renderer

A minimal, standalone reference implementation for rendering a pixel-perfect Quran mushaf using **QCF V2 fonts** (Quran Complex Font, Version 2) with React and Next.js.

## What it does

Renders all 604 pages of the Medina Mushaf exactly as they appear in print, using per-page font files from the [Quran Foundation](https://quran.foundation/) CDN and verse data from the [Quran.com API](https://api.quran.com/api/v4).

## Key rendering techniques

- **Per-page QCF V2 fonts** loaded dynamically via the FontFace API
- **Progressive fallback**: UthmanicHafs Unicode text shown while QCF fonts load
- **Orphan verse handling**: fetches prev + current + next pages to catch the 56 verses the API assigns to adjacent pages
- **Partial line detection**: centers short lines (before surah headers, trailing lines) instead of stretching them
- **Surah headers** with decorative SVG frame and the `surahnames` glyph font
- **Bismillah gap detection**: only inserts a separate bismillah element when the QCF V2 layout allocates a line for it
- **Special pages 1 & 2** centered (Al-Fatiha and start of Al-Baqarah)
- **End markers** use QCF font with `code_v2` (not `text_qpc_hafs`) for ornamental verse number circles
- **Page number persistence** via URL `?page=` parameter with `replaceState`

## Getting started

```bash
git clone https://github.com/seif9116/mushaf-renderer.git
cd mushaf-renderer
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Navigate pages with arrow keys, swipe on mobile, or type a page number in the top bar.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router)
- [Tailwind CSS](https://tailwindcss.com/) v4
- [TypeScript](https://www.typescriptlang.org/)
- [Quran.com API v4](https://api.quran.com/api/v4) (no auth required)
- [QCF V2 fonts](https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/) from Quran Foundation CDN

## Project structure

```
src/
  app/
    globals.css        # Font-face declarations (UthmanicHafs, surahnames)
    layout.tsx         # Root layout with metadata
    page.tsx           # Entry point - renders MushafViewer
  components/
    mushaf-viewer.tsx  # Page navigation, URL sync, swipe/keyboard handling
    mushaf-page.tsx    # Core rendering: font loading, line layout, word spans
    surah-header.tsx   # Decorative SVG surah header with calligraphic font
  lib/
    quran-api.ts       # API layer with orphan verse fix
    types.ts           # MushafWord, MushafLine, MushafPageData types
public/
  fonts/
    sura_names.woff2   # Surah names calligraphic font
```

## License

MIT
