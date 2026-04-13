import type { Surah, MushafPageData, MushafWord, MushafLine } from './types';

// Legacy Quran.com API — no auth needed, suitable for demos.
const API_BASE = 'https://api.quran.com/api/v4';

// ---------------------------------------------------------------------------
// Surah list (cached)
// ---------------------------------------------------------------------------

let surahCache: Surah[] | null = null;

export async function getSurahs(): Promise<Surah[]> {
  if (surahCache) return surahCache;

  const res = await fetch(`${API_BASE}/chapters?language=en`);
  if (!res.ok) throw new Error('Failed to fetch surahs');
  const data = await res.json();

  surahCache = data.chapters.map((ch: any) => ({
    id: ch.id,
    name_arabic: ch.name_arabic,
    name_simple: ch.name_simple,
    verses_count: ch.verses_count,
  }));

  return surahCache!;
}

// ---------------------------------------------------------------------------
// Mushaf page data — words grouped by line number
// ---------------------------------------------------------------------------

const pageCache = new Map<number, MushafPageData>();

export async function getMushafPage(pageNumber: number): Promise<MushafPageData> {
  if (pageCache.has(pageNumber)) return pageCache.get(pageNumber)!;

  // mushaf=1 selects QCF V2 — the same convention used by our font files
  // (static.qurancdn.com/fonts/quran/hafs/v2/woff2/p{n}.woff2).
  const wordFields = 'text_uthmani,text_qpc_hafs,code_v2,v2_page,line_number,page_number,position';

  // Fetch current page AND adjacent pages in parallel.
  // The API sometimes assigns verses to a different page than where their
  // words physically appear (56 such "orphan" verses across the Quran).
  // By fetching prev/next pages we include any words with
  // page_number === pageNumber regardless of which page response has them.
  const [res, prevRes, nextRes] = await Promise.all([
    fetch(`${API_BASE}/verses/by_page/${pageNumber}?mushaf=1&language=en&words=true&word_fields=${wordFields}&per_page=50`),
    pageNumber > 1
      ? fetch(`${API_BASE}/verses/by_page/${pageNumber - 1}?mushaf=1&language=en&words=true&word_fields=${wordFields}&per_page=50`)
      : Promise.resolve(null),
    pageNumber < 604
      ? fetch(`${API_BASE}/verses/by_page/${pageNumber + 1}?mushaf=1&language=en&words=true&word_fields=${wordFields}&per_page=50`)
      : Promise.resolve(null),
  ]);

  if (!res.ok) throw new Error(`Failed to fetch page ${pageNumber}`);
  const data = await res.json();

  const allWords: MushafWord[] = [];
  const verseKeys: string[] = [];
  let juzNumber = 1;

  const charTypeMap: Record<string, MushafWord['char_type']> = {
    end: 'end',
    hizb: 'hizb',
    rub_el_hizb: 'hizb',
    sajdah: 'sajdah',
    pause: 'pause',
  };

  function pushVerseWords(v: any) {
    for (const w of v.words) {
      // With mushaf=1, page_number is the QCF V2 page. Filter by it so words
      // from multi-page verses only appear on the page they belong to.
      if (w.page_number !== pageNumber) continue;
      allWords.push({
        id: w.id,
        position: w.position,
        text_uthmani: w.text_uthmani,
        code_v2: w.code_v2 || w.text_uthmani,
        text_qpc_hafs: w.text_qpc_hafs || w.text_uthmani,
        v2_page: w.page_number,
        char_type: charTypeMap[w.char_type_name] || 'word',
        line_number: w.line_number,
        verse_key: v.verse_key,
      });
    }
  }

  // Check adjacent pages for orphan verses — verses assigned to a
  // different page but whose words physically belong to this page.
  async function collectSpanning(adjacentRes: Response | null) {
    if (!adjacentRes || !adjacentRes.ok) return;
    const adjData = await adjacentRes.json();
    for (const v of adjData.verses) {
      const hasWordsOnThisPage = v.words.some((w: any) => w.page_number === pageNumber);
      if (hasWordsOnThisPage) {
        juzNumber = v.juz_number;
        const wordsBefore = allWords.length;
        pushVerseWords(v);
        if (allWords.length > wordsBefore) {
          verseKeys.push(v.verse_key);
        }
      }
    }
  }
  await Promise.all([collectSpanning(prevRes), collectSpanning(nextRes)]);

  for (const v of data.verses) {
    juzNumber = v.juz_number;
    const wordsBefore = allWords.length;
    pushVerseWords(v);
    if (allWords.length > wordsBefore) {
      verseKeys.push(v.verse_key);
    }
  }

  // Group by line number
  const lineMap = new Map<number, MushafWord[]>();
  for (const w of allWords) {
    if (!lineMap.has(w.line_number)) lineMap.set(w.line_number, []);
    lineMap.get(w.line_number)!.push(w);
  }

  const lines: MushafLine[] = Array.from(lineMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([line_number, words]) => ({ line_number, words }));

  // Detect surah starts (verse number 1 appearing on this page)
  const surahNames: { number: number; name: string }[] = [];
  const surahs = await getSurahs();
  for (const v of data.verses) {
    if (v.verse_number === 1) {
      const [surahNum] = v.verse_key.split(':');
      const surah = surahs.find(s => s.id === Number(surahNum));
      if (surah) surahNames.push({ number: surah.id, name: surah.name_arabic });
    }
  }

  const page: MushafPageData = {
    page_number: pageNumber,
    juz_number: juzNumber,
    lines,
    verse_keys: verseKeys,
    surah_names: surahNames,
  };

  pageCache.set(pageNumber, page);
  return page;
}
