import boothCoordsRaw from './boothCoords.json';
import { HALL_1_DATA } from './hall1';
import { HALL_2_DATA } from './hall2';
import { HALL_3_DATA } from './hall3';
import { HALL_4_DATA } from './hall4';
import { HALL_5_DATA } from './hall5';
import { HALL_6_DATA } from './hall6';
import { normalizeLooseArabic, normalizeSearch, PublisherRecord } from './types';

type CoordsMap = Record<string, Record<string, [number, number]>>;
const boothCoords = boothCoordsRaw as unknown as CoordsMap;

const ALL_RAW = [
  ...HALL_1_DATA,
  ...HALL_2_DATA,
  ...HALL_3_DATA,
  ...HALL_4_DATA,
  ...HALL_5_DATA,
  ...HALL_6_DATA,
];

export const PUBLISHERS: PublisherRecord[] = ALL_RAW.map((rec) => {
  const hallMap = boothCoords[String(rec.hall)] || {};
  const coords = hallMap[rec.boothCode];
  return {
    ...rec,
    coords,
  };
});

export interface IndexedPublisher {
  record: PublisherRecord;
  normName: string;
  normLoose: string;
  normCode: string;
  normCountry: string;
  normSpecialty: string;
  normFull: string;
}

export const INDEXED_PUBLISHERS: IndexedPublisher[] = PUBLISHERS.map((record) => {
  const normName = normalizeSearch(record.name);
  const normCode = normalizeSearch(`${record.boothCode} ${record.wing} ${record.boothNumber}`);
  const normCountry = normalizeSearch(record.country || 'مصر');
  const normSpecialty = normalizeSearch(record.specialty || '');
  const hallLabel = `صاله ${record.hall} hall ${record.hall} جناح ${record.boothCode}`;
  const fullText = `${normName} ${normCode} ${normCountry} ${normSpecialty} ${normalizeSearch(hallLabel)}`;
  return {
    record,
    normName,
    normLoose: normalizeLooseArabic(`${record.name} ${record.country || ''} ${record.specialty || ''}`),
    normCode,
    normCountry,
    normSpecialty,
    normFull: fullText,
  };
});

export const ALL_COUNTRIES: string[] = Array.from(
  new Set(PUBLISHERS.map((p) => p.country).filter((c): c is string => Boolean(c)))
).sort((a, b) => a.localeCompare(b, 'ar'));

export const ALL_SPECIALTIES: string[] = Array.from(
  new Set(PUBLISHERS.map((p) => p.specialty).filter((s): s is string => Boolean(s)))
);

export const HALL_COUNTS: Record<number, number> = PUBLISHERS.reduce(
  (acc, p) => {
    acc[p.hall] = (acc[p.hall] || 0) + 1;
    return acc;
  },
  {} as Record<number, number>
);

export const WING_COUNTS: Record<string, number> = PUBLISHERS.reduce(
  (acc, p) => {
    acc[p.wing] = (acc[p.wing] || 0) + 1;
    return acc;
  },
  {} as Record<string, number>
);

/**
 * Score-ranked comprehensive search across publisher name, booth code (A1, B12, D44),
 * hall number, country, specialty, and multi-word queries in any order.
 */
export function searchPublishers(
  items: IndexedPublisher[],
  rawQuery: string
): IndexedPublisher[] {
  const q = normalizeSearch(rawQuery);
  if (!q) return items;

  const compactQ = q.replace(/\s+/g, '');
  const tokens = q.split(' ').filter(Boolean);
  const looseTokens = normalizeLooseArabic(rawQuery).split(' ').filter(Boolean);

  const scored: { item: IndexedPublisher; score: number }[] = [];

  for (const item of items) {
    const codeCompact = item.record.boothCode.toLowerCase();
    // Direct exact booth code match (e.g. "b16", "B 16", "a4", "d 33")
    if (codeCompact === compactQ) {
      scored.push({ item, score: 1000 });
      continue;
    }

    // Check if all tokens match somewhere in full indexed text (or loose stem fallback)
    let allMatch = true;
    let score = 0;

    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      const looseTok = looseTokens[idx] || tok;
      if (item.record.boothCode.toLowerCase() === tok) {
        score += 300;
      } else if (item.record.boothCode.toLowerCase().startsWith(tok) && tok.length >= 2) {
        score += 180;
      } else if (item.normName.startsWith(tok)) {
        score += 140;
      } else if (item.normName.includes(tok)) {
        score += 90;
      } else if (item.normCountry.includes(tok)) {
        score += 50;
      } else if (item.normSpecialty.includes(tok)) {
        score += 40;
      } else if (item.normFull.includes(tok)) {
        score += 25;
      } else if (looseTok.length >= 3 && item.normLoose.includes(looseTok)) {
        score += 65;
      } else {
        allMatch = false;
        break;
      }
    }

    if (!allMatch) continue;

    // Bonus for full phrase match inside name
    if (item.normName.includes(q)) {
      score += 200;
    }
    if (item.normName === q) {
      score += 400;
    }

    scored.push({ item, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.item.record.hall !== b.item.record.hall) return a.item.record.hall - b.item.record.hall;
    return a.item.record.name.localeCompare(b.item.record.name, 'ar');
  });

  return scored.map((s) => s.item);
}
