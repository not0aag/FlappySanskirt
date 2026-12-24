export interface Akshara {
  glyph: string;
  iast: string;
  kind: "vowel" | "consonant";
  aspirated: boolean;
  voiced: boolean;
  group: string;
}

export interface Sankhya {
  value: number;
  digit: string;
  word: string;
  iast: string;
}

export const VOWELS: Akshara[] = [
  { glyph: "अ", iast: "a", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "आ", iast: "ā", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "इ", iast: "i", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ई", iast: "ī", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "उ", iast: "u", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ऊ", iast: "ū", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ऋ", iast: "ṛ", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ए", iast: "e", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ऐ", iast: "ai", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "ओ", iast: "o", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
  { glyph: "औ", iast: "au", kind: "vowel", aspirated: false, voiced: true, group: "svara" },
];

export const CONSONANTS: Akshara[] = [
  { glyph: "क", iast: "ka", kind: "consonant", aspirated: false, voiced: false, group: "kavarga" },
  { glyph: "ख", iast: "kha", kind: "consonant", aspirated: true, voiced: false, group: "kavarga" },
  { glyph: "ग", iast: "ga", kind: "consonant", aspirated: false, voiced: true, group: "kavarga" },
  { glyph: "घ", iast: "gha", kind: "consonant", aspirated: true, voiced: true, group: "kavarga" },
  { glyph: "ङ", iast: "ṅa", kind: "consonant", aspirated: false, voiced: true, group: "kavarga" },
  { glyph: "च", iast: "ca", kind: "consonant", aspirated: false, voiced: false, group: "cavarga" },
  { glyph: "छ", iast: "cha", kind: "consonant", aspirated: true, voiced: false, group: "cavarga" },
  { glyph: "ज", iast: "ja", kind: "consonant", aspirated: false, voiced: true, group: "cavarga" },
  { glyph: "झ", iast: "jha", kind: "consonant", aspirated: true, voiced: true, group: "cavarga" },
  { glyph: "ञ", iast: "ña", kind: "consonant", aspirated: false, voiced: true, group: "cavarga" },
  { glyph: "ट", iast: "ṭa", kind: "consonant", aspirated: false, voiced: false, group: "ṭavarga" },
  { glyph: "ठ", iast: "ṭha", kind: "consonant", aspirated: true, voiced: false, group: "ṭavarga" },
  { glyph: "ड", iast: "ḍa", kind: "consonant", aspirated: false, voiced: true, group: "ṭavarga" },
  { glyph: "ढ", iast: "ḍha", kind: "consonant", aspirated: true, voiced: true, group: "ṭavarga" },
  { glyph: "ण", iast: "ṇa", kind: "consonant", aspirated: false, voiced: true, group: "ṭavarga" },
  { glyph: "त", iast: "ta", kind: "consonant", aspirated: false, voiced: false, group: "tavarga" },
  { glyph: "थ", iast: "tha", kind: "consonant", aspirated: true, voiced: false, group: "tavarga" },
  { glyph: "द", iast: "da", kind: "consonant", aspirated: false, voiced: true, group: "tavarga" },
  { glyph: "ध", iast: "dha", kind: "consonant", aspirated: true, voiced: true, group: "tavarga" },
  { glyph: "न", iast: "na", kind: "consonant", aspirated: false, voiced: true, group: "tavarga" },
  { glyph: "प", iast: "pa", kind: "consonant", aspirated: false, voiced: false, group: "pavarga" },
  { glyph: "फ", iast: "pha", kind: "consonant", aspirated: true, voiced: false, group: "pavarga" },
  { glyph: "ब", iast: "ba", kind: "consonant", aspirated: false, voiced: true, group: "pavarga" },
  { glyph: "भ", iast: "bha", kind: "consonant", aspirated: true, voiced: true, group: "pavarga" },
  { glyph: "म", iast: "ma", kind: "consonant", aspirated: false, voiced: true, group: "pavarga" },
  { glyph: "य", iast: "ya", kind: "consonant", aspirated: false, voiced: true, group: "antastha" },
  { glyph: "र", iast: "ra", kind: "consonant", aspirated: false, voiced: true, group: "antastha" },
  { glyph: "ल", iast: "la", kind: "consonant", aspirated: false, voiced: true, group: "antastha" },
  { glyph: "व", iast: "va", kind: "consonant", aspirated: false, voiced: true, group: "antastha" },
  { glyph: "श", iast: "śa", kind: "consonant", aspirated: false, voiced: false, group: "ushman" },
  { glyph: "ष", iast: "ṣa", kind: "consonant", aspirated: false, voiced: false, group: "ushman" },
  { glyph: "स", iast: "sa", kind: "consonant", aspirated: false, voiced: false, group: "ushman" },
  { glyph: "ह", iast: "ha", kind: "consonant", aspirated: true, voiced: true, group: "ushman" },
];

export const VARNAMALA: Akshara[] = [...VOWELS, ...CONSONANTS];

export const SANKHYA: Sankhya[] = [
  { value: 0, digit: "०", word: "शून्य", iast: "śūnya" },
  { value: 1, digit: "१", word: "एक", iast: "eka" },
  { value: 2, digit: "२", word: "द्वे", iast: "dve" },
  { value: 3, digit: "३", word: "त्रीणि", iast: "trīṇi" },
  { value: 4, digit: "४", word: "चत्वारि", iast: "catvāri" },
  { value: 5, digit: "५", word: "पञ्च", iast: "pañca" },
  { value: 6, digit: "६", word: "षट्", iast: "ṣaṭ" },
  { value: 7, digit: "७", word: "सप्त", iast: "sapta" },
  { value: 8, digit: "८", word: "अष्ट", iast: "aṣṭa" },
  { value: 9, digit: "९", word: "नव", iast: "nava" },
];

export const MATRA_FORMS: { base: string; marked: string; iast: string; name: string }[] = [
  { base: "क", marked: "का", iast: "kā", name: "ā-mātrā" },
  { base: "क", marked: "कि", iast: "ki", name: "i-mātrā" },
  { base: "क", marked: "की", iast: "kī", name: "ī-mātrā" },
  { base: "क", marked: "कु", iast: "ku", name: "u-mātrā" },
  { base: "क", marked: "के", iast: "ke", name: "e-mātrā" },
  { base: "म", marked: "मा", iast: "mā", name: "ā-mātrā" },
  { base: "र", marked: "रि", iast: "ri", name: "i-mātrā" },
  { base: "न", marked: "ने", iast: "ne", name: "e-mātrā" },
];

const SIMILAR: Record<string, string[]> = {
  क: ["ख", "ग"],
  ख: ["क", "घ"],
  ग: ["घ", "क"],
  घ: ["ग", "ध"],
  च: ["छ", "ज"],
  त: ["थ", "द", "न"],
  थ: ["त", "ध"],
  द: ["ध", "ड"],
  ध: ["द", "घ"],
  प: ["फ", "ब", "ष"],
  ब: ["भ", "व"],
  भ: ["ब", "म"],
  म: ["भ", "य"],
  य: ["प", "ष"],
  श: ["ष", "स"],
  ष: ["श", "प"],
  स: ["श", "म"],
  ड: ["ढ", "द"],
  अ: ["आ"],
  आ: ["अ"],
  इ: ["ई"],
  ई: ["इ"],
  उ: ["ऊ"],
  ऊ: ["उ"],
  ए: ["ऐ"],
  ओ: ["औ"],
};

export function similarGlyphs(glyph: string): string[] {
  return SIMILAR[glyph] ?? [];
}

export function findAkshara(glyph: string): Akshara | undefined {
  return VARNAMALA.find((item) => item.glyph === glyph);
}

export function masteryGlyphs(): string[] {
  return [...VARNAMALA.map((item) => item.glyph), ...SANKHYA.map((item) => item.digit)];
}
