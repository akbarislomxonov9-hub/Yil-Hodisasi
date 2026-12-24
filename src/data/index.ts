import { getDecadeProfile, HERO_IMAGE, FASHION_IMAGE } from './decades';
import type { RawYearRecord, YearChronicle } from './types';
import { YEARS_1800_1849 } from './years1800_1849';
import { YEARS_1850_1899 } from './years1850_1899';
import { YEARS_1900_1949 } from './years1900_1949';
import { YEARS_1950_1979 } from './years1950_1979';
import { YEARS_1980_1992 } from './years1980_1992';
import { YEARS_1993_2004 } from './years1993_2004';
import { YEARS_2005_2015 } from './years2005_2015';
import { YEARS_2016_2026 } from './years2016_2026';

export { HERO_IMAGE, FASHION_IMAGE };
export type * from './types';

export const MIN_YEAR = 1800;
export const MAX_YEAR = 2026;

const ALL_RAW_YEARS: RawYearRecord[] = [
  ...YEARS_1800_1849,
  ...YEARS_1850_1899,
  ...YEARS_1900_1949,
  ...YEARS_1950_1979,
  ...YEARS_1980_1992,
  ...YEARS_1993_2004,
  ...YEARS_2005_2015,
  ...YEARS_2016_2026,
];

const YEAR_MAP = new Map<number, RawYearRecord>(ALL_RAW_YEARS.map((item) => [item.year, item]));

export const AVAILABLE_YEARS: number[] = Array.from(
  { length: MAX_YEAR - MIN_YEAR + 1 },
  (_, idx) => MAX_YEAR - idx
);

export const FEATURED_YEARS = [1969, 1977, 1985, 1991, 1998, 2004, 2011, 2019, 2024];

export const UZBEK_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export const UZBEK_MONTHS_GENITIVE = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

export const UZBEK_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getYearChronicle(year: number): YearChronicle {
  const clamped = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.round(year)));
  const raw = YEAR_MAP.get(clamped) ?? YEAR_MAP.get(1998)!;
  const decade = getDecadeProfile(raw.year);

  return {
    ...raw,
    decade,
    fashion: {
      headline: `${raw.year}-yilgi uslub va kiyinish madaniyati`,
      summary: raw.fashionNote,
      clothing: raw.fashionItems,
      hairstyle: decade.hairstyle,
      accessories: decade.accessories,
      palette: decade.palette,
    },
    topJobs: decade.topJobs,
    goodDeeds: [
      {
        title: `${raw.year}-yilning yorqin ezgu ishi`,
        description: raw.goodDeed,
      },
      decade.extraGoodDeed,
    ],
    pressBriefs: [
      `${raw.year}-yilda sayyoramiz aholisi taxminan ${raw.population} kishini tashkil etdi.`,
      ...decade.extraPressBriefs,
    ],
  };
}
