export interface PublisherRecord {
  id: string;
  hall: number; // 1..6
  wing: string; // A, B, C, D, E, F, K, L, G, J, M, N, P, Q, R, S, T
  boothNumber: string; // "1".."79"
  boothCode: string; // "A1", "B12", "D44"...
  name: string;
  country?: string;
  area: number; // sqm (0 if unspecified)
  specialty: string; // "نشر عام" | "أكاديمي" | "أجنبي" | "جهات ومؤسسات" | "أطفال وتعليم" | ""
  shared?: boolean;
  coords?: [number, number]; // [xPct, yPct] on full A3 map image
}

export interface HallMeta {
  id: number;
  label: string;
  shortLabel: string;
  wings: string[];
  description: string;
  mapUrl: string;
  pdfUrl: string;
  accent: string;
}

export const HALL_META: HallMeta[] = [
  {
    id: 1,
    label: 'صالة 1',
    shortLabel: '1',
    wings: ['A', 'B', 'C'],
    description: 'دور النشر المصرية والعربية (عام وأكاديمي) واتحاد الناشرين العرب',
    mapUrl: '/maps/hall-1.png',
    pdfUrl: '/assets/aistudio/Hall_1_Tasken_CIBF2027_f07c7a48.pdf',
    accent: '#1E3A8A',
  },
  {
    id: 2,
    label: 'صالة 2',
    shortLabel: '2',
    wings: ['D', 'E', 'F'],
    description: 'دور النشر العامة والأجنبية واتحاد الناشرين المصريين والمؤسسات الثقافية',
    mapUrl: '/maps/hall-2.png',
    pdfUrl: '/assets/aistudio/Hall_2_Tasken_CIBF2027_527f5ad8.pdf',
    accent: '#0F766E',
  },
  {
    id: 3,
    label: 'صالة 3',
    shortLabel: '3',
    wings: ['K', 'L', 'G', 'J'],
    description: 'الدور العربية والدولية، ضيف الشرف، والأجنحة الرسمية والمؤسسات',
    mapUrl: '/maps/hall-3.png',
    pdfUrl: '/assets/aistudio/Hall_3_Tasken_CIBF2027_99b15271.pdf',
    accent: '#9A3412',
  },
  {
    id: 4,
    label: 'صالة 4',
    shortLabel: '4',
    wings: ['M', 'N', 'P'],
    description: 'دور التراث والفكر الإسلامي والأزهر والأوقاف والإفتاء والمؤسسات الصحفية',
    mapUrl: '/maps/hall-4.png',
    pdfUrl: '/assets/aistudio/Hall_4_Tasken_CIBF2027_1054c0c1.pdf',
    accent: '#78350F',
  },
  {
    id: 5,
    label: 'صالة 5',
    shortLabel: '5',
    wings: ['Q', 'R'],
    description: 'كتب الأطفال والوسائل التعليمية وتحدي القراءة ومنطقة الأطفال',
    mapUrl: '/maps/hall-5.png',
    pdfUrl: '/assets/aistudio/Hall_5_Tasken_CIBF2027_f168de97.pdf',
    accent: '#14532D',
  },
  {
    id: 6,
    label: 'صالة 6',
    shortLabel: '6',
    wings: ['S', 'T'],
    description: 'دور النشر الشابة والناشرون الجدد والمبادرات الثقافية',
    mapUrl: '/maps/hall-6.png',
    pdfUrl: '/assets/aistudio/Hall_6_Tasken_CIBF2027_4e99fcfd.pdf',
    accent: '#4C1D95',
  },
];

export const ALL_MAPS_PDF_URL =
  '/assets/aistudio/Hall_1-2-3-4-5-6_CIBF2027_16-12-2026_4266b9d2.pdf';

/**
 * Normalize Arabic and Latin text for forgiving comprehensive search:
 * - Strips Arabic diacritics (tashkeel) and tatweel
 * - Unifies Alef forms (أ إ آ ٱ -> ا)
 * - Unifies Ya/Alef Maqsura (ى -> ي)
 * - Unifies Ta Marbuta (ة -> ه)
 * - Unifies Hamza on Waw/Ya (ؤ ئ -> و ي)
 * - Converts Arabic-Indic digits (٠-٩) to ASCII (0-9)
 * - Removes punctuation and collapses whitespace
 */
export function normalizeSearch(input: string): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips common attached Arabic prefixes (لل، ال، وال، بال، كال، فال) from tokens
 * to improve recall for queries like "الازهر" matching "للأزهر".
 */
export function normalizeLooseArabic(input: string): string {
  const norm = normalizeSearch(input);
  if (!norm) return '';
  return norm
    .split(' ')
    .map((word) => {
      if (word.length >= 5 && /^(وال|بال|كال|فال|لل)/.test(word)) {
        return word.replace(/^(وال|بال|كال|فال|لل)/, '');
      }
      if (word.length >= 4 && word.startsWith('ال')) {
        return word.slice(2);
      }
      return word;
    })
    .join(' ');
}

export function extractCountryFromName(name: string): string | undefined {
  const match = name.match(/\(([^)]+)\)\s*$/);
  if (!match) return undefined;
  const val = match[1].trim();
  const knownCountries = [
    'السعودية',
    'الإمارات',
    'الامارات',
    'الكويت',
    'قطر',
    'لبنان',
    'بيروت',
    'سوريا',
    'الأردن',
    'الاردن',
    'المغرب',
    'المملكة المغربية',
    'تونس',
    'ليبيا',
    'الجزائر',
    'العراق',
    'فلسطين',
    'اليمن',
    'سلطنة عمان',
    'السودان',
    'تركيا',
    'موريتانيا',
    'كندا',
    'السويد',
    'أندونيسيا',
    'إندونيسيا',
    'ميلانو',
    'أسكتلندا',
  ];
  if (knownCountries.some((c) => val.includes(c))) {
    if (val === 'بيروت') return 'لبنان';
    if (val === 'المملكة المغربية') return 'المغرب';
    if (val === 'ميلانو') return 'إيطاليا';
    return val;
  }
  return undefined;
}

export function inferEgyptRegion(name: string): string | undefined {
  if (name.includes('المنصورة')) return 'مصر - المنصورة';
  if (name.includes('الأسكندرية') || name.includes('الإسكندرية')) return 'مصر - الإسكندرية';
  if (name.includes('فيصل')) return 'مصر - فيصل';
  if (name.includes('الزيتون')) return 'مصر - الزيتون';
  if (name.includes('أسيوط')) return 'مصر - أسيوط';
  if (name.includes('دمياط')) return 'مصر - دمياط';
  return undefined;
}

export function expandRow(
  hall: number,
  wing: string,
  boothNumber: string,
  name: string,
  area: number,
  specialty: string,
  shared = false
): Omit<PublisherRecord, 'coords'> {
  const boothCode = `${wing}${boothNumber}`;
  const slug = shared ? `${boothCode}-${name.slice(0, 12).replace(/\s+/g, '')}` : boothCode;
  return {
    id: `h${hall}-${slug}-${area}`,
    hall,
    wing,
    boothNumber,
    boothCode,
    name: name.trim(),
    country: extractCountryFromName(name) || undefined,
    area,
    specialty,
    shared,
  };
}
