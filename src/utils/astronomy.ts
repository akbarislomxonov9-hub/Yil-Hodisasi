import type { BirthDate } from '../data/types';
import { UZBEK_MONTHS_GENITIVE, UZBEK_WEEKDAYS } from '../data';

export interface CityCoords {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export const UZ_CITIES: CityCoords[] = [
  { id: 'toshkent', name: 'Toshkent', lat: 41.2995, lon: 69.2401 },
  { id: 'samarqand', name: 'Samarqand', lat: 39.6542, lon: 66.9597 },
  { id: 'buxoro', name: 'Buxoro', lat: 39.7747, lon: 64.4286 },
  { id: 'fargona', name: 'Farg‘ona', lat: 40.3864, lon: 71.7864 },
  { id: 'nukus', name: 'Nukus', lat: 42.4619, lon: 59.6166 },
];

export interface MoonInfo {
  phase: number; // 0..1 (0 = new, 0.5 = full)
  illumination: number; // 0..100
  ageDays: number;
  name: string;
}

export interface PersonalStats {
  weekday: string;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  totalDays: number;
  totalWeeks: number;
  totalHours: number;
  totalMinutes: number;
  heartbeatsMillions: number;
  zodiac: string;
  muchal: string;
  nextBirthdayDays: number;
  nextAge: number;
  isBirthdayToday: boolean;
  isFuture: boolean;
  daysUntilBirth: number;
  referenceDateLabel: string;
}

const MS_PER_DAY = 86_400_000;

function getUtcDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getBirthdayDayForYear(year: number, month: number, day: number): number {
  return Math.min(day, getUtcDaysInMonth(year, month));
}

export function getTashkentToday(): BirthDate {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tashkent',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day) && year > 1800) {
      return { year, month, day };
    }
  } catch {
    // Fallback to fixed UTC+5 offset (Uzbekistan has no DST)
  }
  const uzt = new Date(now.getTime() + 5 * 3_600_000);
  return {
    year: uzt.getUTCFullYear(),
    month: uzt.getUTCMonth() + 1,
    day: uzt.getUTCDate(),
  };
}

export function toJulianDate(year: number, month: number, day: number, hourUtc = 17): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + hourUtc / 24 + b - 1524.5;
}

export function getMoonInfo(date: BirthDate): MoonInfo {
  const jd = toJulianDate(date.year, date.month, date.day, 17); // ~22:00 Tashkent
  const synodicMonth = 29.53058867;
  const knownNewMoon = 2451550.1; // Jan 6, 2000 18:14 UT
  const cycles = (jd - knownNewMoon) / synodicMonth;
  const phase = ((cycles % 1) + 1) % 1;
  const ageDays = phase * synodicMonth;
  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100);

  let name = 'Yangi oy';
  if (phase < 0.03 || phase >= 0.97) name = 'Yangi oy';
  else if (phase < 0.22) name = 'O‘sayotgan hilol';
  else if (phase < 0.28) name = 'Birinchi chorak';
  else if (phase < 0.47) name = 'O‘sayotgan qavariq oy';
  else if (phase < 0.53) name = 'To‘lin oy';
  else if (phase < 0.72) name = 'Kamayayotgan qavariq oy';
  else if (phase < 0.78) name = 'So‘nggi chorak';
  else name = 'Kamayayotgan hilol';

  return { phase, illumination, ageDays, name };
}

export function getLocalSiderealTimeDeg(date: BirthDate, lonDeg: number): number {
  const jd = toJulianDate(date.year, date.month, date.day, 17); // 22:00 UZT evening sky
  const d = jd - 2451545.0;
  const gmst = 280.46061837 + 360.98564736629 * d;
  return (((gmst + lonDeg) % 360) + 360) % 360;
}

export function formatLst(lstDeg: number): string {
  const totalHours = lstDeg / 15;
  const h = Math.floor(totalHours);
  const m = Math.floor((totalHours - h) * 60);
  return `${String(h).padStart(2, '0')}s ${String(m).padStart(2, '0')}d`;
}

export function getZodiacSign(month: number, day: number): string {
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Hamal (Qo‘y)';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Savr (Buzoq)';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Javzo (Egizaklar)';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Saraton (Qisqichbaqa)';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Asad (Arslon)';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Sunbula (Parizod)';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Mezon (Tarozi)';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Aqrab (Chayon)';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Qavs (O‘qotar)';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Jadiy (Tog‘ echkisi)';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Dalv (Qovg‘a)';
  return 'Hut (Baliq)';
}

const MUCHAL_ANIMALS = [
  'Sichqon',
  'Sigir',
  'Yo‘lbars',
  'Quyon',
  'Baliq (Ajdar)',
  'Ilon',
  'Ot',
  'Qo‘y',
  'Maymun',
  'Tovuq',
  'It',
  'To‘ng‘iz',
];

export function getMuchal(year: number): string {
  const index = (((year - 1900) % 12) + 12) % 12;
  return `${MUCHAL_ANIMALS[index]} yili`;
}

export function getPersonalStats(date: BirthDate, referenceDate?: BirthDate): PersonalStats {
  const today = referenceDate ?? getTashkentToday();
  const safeBirthDay = getBirthdayDayForYear(date.year, date.month, date.day);

  // Use pure UTC midnight epoch integers so DST transitions never shift days by ±1
  const todayUtcMs = Date.UTC(today.year, today.month - 1, today.day);
  const birthUtcMs = Date.UTC(date.year, date.month - 1, safeBirthDay);
  const weekday = UZBEK_WEEKDAYS[new Date(birthUtcMs).getUTCDay()];

  const diffDays = Math.round((todayUtcMs - birthUtcMs) / MS_PER_DAY);
  const isFuture = diffDays < 0;
  const daysUntilBirth = isFuture ? Math.abs(diffDays) : 0;
  const totalDays = Math.max(0, diffDays);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;
  const heartbeatsMillions = Math.round((totalDays * 100_800) / 1_000_000);

  let ageYears = 0;
  let ageMonths = 0;
  let ageDays = 0;

  if (!isFuture) {
    ageYears = today.year - date.year;
    ageMonths = today.month - date.month;
    ageDays = today.day - safeBirthDay;

    if (ageDays < 0) {
      ageMonths -= 1;
      const prevMonth = today.month === 1 ? 12 : today.month - 1;
      const prevYear = today.month === 1 ? today.year - 1 : today.year;
      const prevMonthLen = getUtcDaysInMonth(prevYear, prevMonth);
      const clampedPrevBirthDay = Math.min(date.day, prevMonthLen);
      ageDays = prevMonthLen - clampedPrevBirthDay + today.day;
    }

    if (ageMonths < 0) {
      ageYears -= 1;
      ageMonths += 12;
    }

    ageYears = Math.max(0, ageYears);
    ageMonths = Math.max(0, ageMonths);
    ageDays = Math.max(0, ageDays);
  }

  let nextBirthdayDays = 0;
  let isBirthdayToday = false;
  let nextAge = 0;

  if (isFuture) {
    nextBirthdayDays = daysUntilBirth;
    isBirthdayToday = false;
    nextAge = 0;
  } else {
    const thisYearBdayDay = getBirthdayDayForYear(today.year, date.month, date.day);
    const thisYearBdayUtc = Date.UTC(today.year, date.month - 1, thisYearBdayDay);

    if (thisYearBdayUtc === todayUtcMs) {
      nextBirthdayDays = 0;
      isBirthdayToday = true;
      nextAge = today.year - date.year;
    } else if (thisYearBdayUtc > todayUtcMs) {
      nextBirthdayDays = Math.round((thisYearBdayUtc - todayUtcMs) / MS_PER_DAY);
      nextAge = today.year - date.year;
    } else {
      const nextYear = today.year + 1;
      const nextYearBdayDay = getBirthdayDayForYear(nextYear, date.month, date.day);
      const nextYearBdayUtc = Date.UTC(nextYear, date.month - 1, nextYearBdayDay);
      nextBirthdayDays = Math.round((nextYearBdayUtc - todayUtcMs) / MS_PER_DAY);
      nextAge = nextYear - date.year;
    }
  }

  const referenceDateLabel = `${today.year}-yil, ${today.day}-${UZBEK_MONTHS_GENITIVE[today.month - 1]}`;

  return {
    weekday,
    ageYears,
    ageMonths,
    ageDays,
    totalDays,
    totalWeeks,
    totalHours,
    totalMinutes,
    heartbeatsMillions,
    zodiac: getZodiacSign(date.month, safeBirthDay),
    muchal: getMuchal(date.year),
    nextBirthdayDays,
    nextAge,
    isBirthdayToday,
    isFuture,
    daysUntilBirth,
    referenceDateLabel,
  };
}

export interface StarPoint {
  id: string;
  ra: number; // hours 0..24
  dec: number; // degrees -90..90
  mag: number; // lower is brighter
  label?: string;
}

export interface Constellation {
  name: string;
  lines: [string, string][];
}

// Real bright-star catalog (J2000 coordinates) for northern hemisphere constellations
export const BRIGHT_STARS: StarPoint[] = [
  // Ursa Minor
  { id: 'polaris', ra: 2.53, dec: 89.26, mag: 2.0, label: 'Qutb yulduzi' },
  { id: 'kochab', ra: 14.85, dec: 74.15, mag: 2.1 },
  // Ursa Major (Big Dipper / Yetti qaroqchi)
  { id: 'dubhe', ra: 11.06, dec: 61.75, mag: 1.8, label: 'Katta Ayiq' },
  { id: 'merak', ra: 11.03, dec: 56.38, mag: 2.4 },
  { id: 'phecda', ra: 11.9, dec: 53.69, mag: 2.4 },
  { id: 'megrez', ra: 12.26, dec: 57.03, mag: 3.3 },
  { id: 'alioth', ra: 12.9, dec: 55.96, mag: 1.8 },
  { id: 'mizar', ra: 13.4, dec: 54.93, mag: 2.2 },
  { id: 'alkaid', ra: 13.79, dec: 49.31, mag: 1.9 },
  // Cassiopeia
  { id: 'caph', ra: 0.15, dec: 59.15, mag: 2.3 },
  { id: 'schedar', ra: 0.68, dec: 56.54, mag: 2.2, label: 'Kassiopeya' },
  { id: 'gamma_cas', ra: 0.95, dec: 60.72, mag: 2.4 },
  { id: 'ruchbah', ra: 1.43, dec: 60.24, mag: 2.7 },
  { id: 'segin', ra: 1.91, dec: 63.67, mag: 3.4 },
  // Orion
  { id: 'betelgeuse', ra: 5.92, dec: 7.41, mag: 0.5, label: 'Orion' },
  { id: 'bellatrix', ra: 5.42, dec: 6.35, mag: 1.6 },
  { id: 'mintaka', ra: 5.53, dec: -0.3, mag: 2.2 },
  { id: 'alnilam', ra: 5.6, dec: -1.2, mag: 1.7 },
  { id: 'alnitak', ra: 5.68, dec: -1.94, mag: 1.8 },
  { id: 'saiph', ra: 5.8, dec: -9.67, mag: 2.1 },
  { id: 'rigel', ra: 5.24, dec: -8.2, mag: 0.1 },
  // Canis Major
  { id: 'sirius', ra: 6.75, dec: -16.72, mag: -1.46, label: 'Sirius' },
  // Cygnus (Oqqush)
  { id: 'deneb', ra: 20.69, dec: 45.28, mag: 1.25, label: 'Oqqush' },
  { id: 'sadr', ra: 20.37, dec: 40.26, mag: 2.2 },
  { id: 'gienah_cyg', ra: 20.77, dec: 33.97, mag: 2.5 },
  { id: 'fawaris', ra: 19.75, dec: 45.13, mag: 2.9 },
  { id: 'albireo', ra: 19.51, dec: 27.96, mag: 3.1 },
  // Lyra
  { id: 'vega', ra: 18.62, dec: 38.78, mag: 0.03, label: 'Vega' },
  // Aquila
  { id: 'altair', ra: 19.85, dec: 8.87, mag: 0.77, label: 'Altair' },
  // Leo (Arslon)
  { id: 'regulus', ra: 10.14, dec: 11.97, mag: 1.35, label: 'Arslon' },
  { id: 'algieba', ra: 10.33, dec: 19.84, mag: 2.0 },
  { id: 'zosma', ra: 11.24, dec: 20.52, mag: 2.6 },
  { id: 'denebola', ra: 11.82, dec: 14.57, mag: 2.1 },
  { id: 'chertan', ra: 11.24, dec: 15.43, mag: 3.3 },
  // Scorpius (Chayon)
  { id: 'antares', ra: 16.49, dec: -26.43, mag: 1.0, label: 'Chayon' },
  { id: 'dschubba', ra: 16.01, dec: -22.62, mag: 2.3 },
  { id: 'sargas', ra: 17.62, dec: -43.0, mag: 1.9 },
  { id: 'shaula', ra: 17.56, dec: -37.1, mag: 1.6 },
  // Taurus
  { id: 'aldebaran', ra: 4.6, dec: 16.51, mag: 0.85, label: 'Savr' },
  { id: 'elnath', ra: 5.44, dec: 28.61, mag: 1.65 },
  // Gemini
  { id: 'castor', ra: 7.58, dec: 31.89, mag: 1.58 },
  { id: 'pollux', ra: 7.76, dec: 28.03, mag: 1.14, label: 'Egizaklar' },
  // Pegasus
  { id: 'markab', ra: 23.08, dec: 15.21, mag: 2.49, label: 'Pegas' },
  { id: 'scheat', ra: 23.06, dec: 28.08, mag: 2.42 },
  { id: 'algenib', ra: 0.22, dec: 15.18, mag: 2.83 },
  { id: 'alpheratz', ra: 0.14, dec: 29.09, mag: 2.06 },
  // Bootes
  { id: 'arcturus', ra: 14.26, dec: 19.18, mag: -0.05, label: 'Arktur' },
  // Auriga
  { id: 'capella', ra: 5.28, dec: 46.0, mag: 0.08, label: 'Kapella' },
  // Virgo
  { id: 'spica', ra: 13.42, dec: -11.16, mag: 0.97, label: 'Spika' },
  // Canis Minor
  { id: 'procyon', ra: 7.66, dec: 5.22, mag: 0.34 },
];

export const CONSTELLATIONS: Constellation[] = [
  {
    name: 'Katta Ayiq',
    lines: [
      ['dubhe', 'merak'],
      ['merak', 'phecda'],
      ['phecda', 'megrez'],
      ['megrez', 'dubhe'],
      ['megrez', 'alioth'],
      ['alioth', 'mizar'],
      ['mizar', 'alkaid'],
    ],
  },
  {
    name: 'Kassiopeya',
    lines: [
      ['caph', 'schedar'],
      ['schedar', 'gamma_cas'],
      ['gamma_cas', 'ruchbah'],
      ['ruchbah', 'segin'],
    ],
  },
  {
    name: 'Orion',
    lines: [
      ['betelgeuse', 'bellatrix'],
      ['betelgeuse', 'alnitak'],
      ['bellatrix', 'mintaka'],
      ['mintaka', 'alnilam'],
      ['alnilam', 'alnitak'],
      ['alnitak', 'saiph'],
      ['mintaka', 'rigel'],
      ['saiph', 'rigel'],
    ],
  },
  {
    name: 'Oqqush',
    lines: [
      ['deneb', 'sadr'],
      ['sadr', 'albireo'],
      ['fawaris', 'sadr'],
      ['sadr', 'gienah_cyg'],
    ],
  },
  {
    name: 'Arslon',
    lines: [
      ['regulus', 'algieba'],
      ['algieba', 'zosma'],
      ['zosma', 'denebola'],
      ['denebola', 'chertan'],
      ['chertan', 'regulus'],
    ],
  },
  {
    name: 'Pegas',
    lines: [
      ['markab', 'scheat'],
      ['scheat', 'alpheratz'],
      ['alpheratz', 'algenib'],
      ['algenib', 'markab'],
    ],
  },
  {
    name: 'Egizaklar',
    lines: [['castor', 'pollux']],
  },
  {
    name: 'Savr',
    lines: [['aldebaran', 'elnath']],
  },
  {
    name: 'Chayon',
    lines: [
      ['dschubba', 'antares'],
      ['antares', 'shaula'],
    ],
  },
];

export function projectStar(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lstDeg: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; alt: number } | null {
  const rad = Math.PI / 180;
  const raDeg = raHours * 15;
  const ha = (lstDeg - raDeg) * rad;
  const dec = decDeg * rad;
  const lat = latDeg * rad;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  if (alt < -0.02) return null; // Below horizon

  const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat) + 1e-9);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(ha) > 0) az = 2 * Math.PI - az;

  const r = radius * (1 - alt / (Math.PI / 2));
  // North up, East left (standard star chart looking up)
  const x = cx - r * Math.sin(az);
  const y = cy - r * Math.cos(az);
  return { x, y, alt };
}

export function formatUzNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
