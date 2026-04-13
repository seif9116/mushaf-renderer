// Mushaf (page-layout) types for QCF V2 rendering

export interface Surah {
  id: number;
  name_arabic: string;
  name_simple: string;
  verses_count: number;
}

export interface MushafWord {
  id: number;
  position: number;
  text_uthmani: string;
  code_v2: string;       // QCF V2 glyph code for pixel-perfect rendering
  text_qpc_hafs: string; // Unicode fallback text (for end markers & loading)
  v2_page: number;       // Which page font to use (1-604)
  char_type: 'word' | 'end' | 'hizb' | 'sajdah' | 'pause';
  line_number: number;
  verse_key: string;
}

export interface MushafLine {
  line_number: number;
  words: MushafWord[];
}

export interface MushafPageData {
  page_number: number;
  juz_number: number;
  lines: MushafLine[];
  verse_keys: string[];
  surah_names: { number: number; name: string }[];
}
