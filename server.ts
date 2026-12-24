import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { registerCommunityRoutes } from './serverCommunity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MIN_YEAR = 1800;
const MAX_YEAR = 2026;
const DATA_DIR = path.resolve(__dirname, 'data');
const RATINGS_FILE = path.resolve(DATA_DIR, 'ratings.json');

// Ensure resolved ratings path stays strictly inside workspace DATA_DIR
if (!RATINGS_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid ratings storage path');
}

interface CitationSource {
  title: string;
  url: string;
}

interface RatingBuckets {
  counts: [number, number, number, number, number];
}

type RatingsStore = Record<string, RatingBuckets>;

const researchCache = new Map<string, { data: unknown; sources: CitationSource[]; fetchedAt: string }>();
const photoCache = new Map<string, {
  name: string;
  imageUrl: string | null;
  proxyUrl: string | null;
  title: string | null;
  description: string | null;
  wikiUrl: string | null;
}>();

const ALLOWED_IMAGE_HOSTS = new Set(['upload.wikimedia.org', 'thumb.wikimedia.org']);
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const UZ_MONTH_NAMES = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isAllowedImageUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function sanitizeText(raw: unknown, maxLen = 280): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function loadRatingsStore(): RatingsStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(RATINGS_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(RATINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: RatingsStore = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const yearNum = Number(k);
      if (!Number.isInteger(yearNum) || yearNum < MIN_YEAR || yearNum > MAX_YEAR) continue;
      if (v && typeof v === 'object' && Array.isArray((v as RatingBuckets).counts)) {
        const c = (v as RatingBuckets).counts;
        if (c.length === 5 && c.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) {
          clean[String(yearNum)] = {
            counts: [Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2]), Math.floor(c[3]), Math.floor(c[4])],
          };
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

let ratingsStore: RatingsStore = loadRatingsStore();

function saveRatingsStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(RATINGS_FILE, JSON.stringify(ratingsStore, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save ratings:', err);
  }
}

function computeRatingSummary(year: number) {
  const bucket = ratingsStore[String(year)]?.counts ?? [0, 0, 0, 0, 0];
  let count = 0;
  let weighted = 0;
  for (let i = 0; i < 5; i += 1) {
    count += bucket[i];
    weighted += bucket[i] * (i + 1);
  }
  const average = count > 0 ? Number((weighted / count).toFixed(2)) : 0;

  let overallCount = 0;
  let overallWeighted = 0;
  for (const entry of Object.values(ratingsStore)) {
    for (let i = 0; i < 5; i += 1) {
      overallCount += entry.counts[i];
      overallWeighted += entry.counts[i] * (i + 1);
    }
  }
  const overallAverage = overallCount > 0 ? Number((overallWeighted / overallCount).toFixed(2)) : 0;

  return {
    year,
    average,
    count,
    distribution: bucket,
    overallAverage,
    overallCount,
  };
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1)) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function extractCitations(interaction: unknown): CitationSource[] {
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  const steps = (interaction as { steps?: unknown[] })?.steps ?? [];
  for (const step of steps) {
    const s = step as {
      type?: string;
      content?: Array<{
        type?: string;
        annotations?: Array<{ type?: string; url?: string; title?: string }>;
      }>;
    };
    if (s.type === 'model_output') {
      for (const block of s.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && isSafeHttpUrl(ann.url) && !seen.has(ann.url)) {
              seen.add(ann.url);
              let fallbackTitle = ann.url;
              try {
                fallbackTitle = new URL(ann.url).hostname.replace(/^www\./, '');
              } catch {
                // ignore
              }
              sources.push({
                url: ann.url,
                title: sanitizeText(ann.title || fallbackTitle, 90),
              });
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 10);
}

function normalizeResearchPayload(raw: Record<string, unknown>) {
  const arr = (key: string) => (Array.isArray(raw[key]) ? (raw[key] as unknown[]) : []);

  const dateHighlights = arr('dateHighlights')
    .slice(0, 5)
    .map((item) => {
      const o = (item ?? {}) as Record<string, unknown>;
      return {
        date: sanitizeText(o.date, 40),
        title: sanitizeText(o.title, 120),
        summary: sanitizeText(o.summary, 320),
        region: sanitizeText(o.region, 60),
      };
    })
    .filter((x) => x.title && x.summary);

  const birds = arr('birds')
    .slice(0, 4)
    .map((item) => {
      const o = (item ?? {}) as Record<string, unknown>;
      return {
        name: sanitizeText(o.name, 80),
        scientificName: sanitizeText(o.scientificName, 80),
        region: sanitizeText(o.region, 80),
        note: sanitizeText(o.note, 260),
      };
    })
    .filter((x) => x.name);

  const foods = arr('foods')
    .slice(0, 5)
    .map((item) => {
      const o = (item ?? {}) as Record<string, unknown>;
      return {
        name: sanitizeText(o.name, 80),
        origin: sanitizeText(o.origin, 60),
        note: sanitizeText(o.note, 260),
      };
    })
    .filter((x) => x.name);

  const wsRaw = (raw.winterSnow && typeof raw.winterSnow === 'object'
    ? raw.winterSnow
    : {}) as Record<string, unknown>;

  const winterSnow = {
    summary: sanitizeText(wsRaw.summary, 360),
    uzbekistanSnow: sanitizeText(wsRaw.uzbekistanSnow, 300),
    worldRecord: sanitizeText(wsRaw.worldRecord, 300),
    avgTemp: sanitizeText(wsRaw.avgTemp, 120),
  };

  const fruits = arr('fruits')
    .slice(0, 6)
    .map((item) => {
      const o = (item ?? {}) as Record<string, unknown>;
      const colorRaw = sanitizeText(o.color, 16);
      const color = /^#[0-9a-fA-F]{3,6}$/.test(colorRaw) ? colorRaw : '#9E3A2F';
      return {
        name: sanitizeText(o.name, 60),
        region: sanitizeText(o.region, 70),
        seasonNote: sanitizeText(o.seasonNote, 180),
        variety: sanitizeText(o.variety, 80),
        color,
      };
    })
    .filter((x) => x.name);

  const worldPins = arr('worldPins')
    .slice(0, 8)
    .map((item) => {
      const o = (item ?? {}) as Record<string, unknown>;
      const lat = Number(o.lat);
      const lon = Number(o.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return {
        country: sanitizeText(o.country, 60),
        isoNumeric: sanitizeText(o.isoNumeric, 10).replace(/\D/g, ''),
        lat: Math.max(-85, Math.min(85, lat)),
        lon: Math.max(-180, Math.min(180, lon)),
        title: sanitizeText(o.title, 100),
        summary: sanitizeText(o.summary, 240),
        fruit: sanitizeText(o.fruit, 80),
        fruitNote: sanitizeText(o.fruitNote, 160),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null && Boolean(x.country && x.title));

  const verifiedFacts = arr('verifiedFacts')
    .slice(0, 4)
    .map((item) => sanitizeText(item, 260))
    .filter(Boolean);

  return {
    dateHighlights,
    birds,
    foods,
    winterSnow,
    fruits,
    worldPins,
    verifiedFacts,
    overview: sanitizeText(raw.overview, 360),
  };
}

async function fetchWikiSummary(lang: 'en' | 'uz', title: string): Promise<{
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  wikiUrl: string | null;
} | null> {
  const safeTitle = encodeURIComponent(title.trim().replace(/\s+/g, '_'));
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${safeTitle}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VaqtSolnomasi/1.0 (historical-archive-app)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      type?: string;
      title?: string;
      description?: string;
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };
    if (json.type === 'disambiguation') return null;
    const rawImg = json.thumbnail?.source || json.originalimage?.source || null;
    const imageUrl = rawImg && isAllowedImageUrl(rawImg) ? rawImg : null;
    const wikiUrl = isSafeHttpUrl(json.content_urls?.desktop?.page)
      ? json.content_urls!.desktop!.page!
      : null;
    return {
      imageUrl,
      title: json.title ? sanitizeText(json.title, 100) : null,
      description: json.description ? sanitizeText(json.description, 160) : null,
      wikiUrl,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function searchWikiTitle(lang: 'en' | 'uz', query: string): Promise<string | null> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
    query.trim()
  )}&limit=1&namespace=0&format=json`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VaqtSolnomasi/1.0 (historical-archive-app)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];
    const titles = Array.isArray(data[1]) ? (data[1] as unknown[]) : [];
    return typeof titles[0] === 'string' && titles[0].trim() ? titles[0].trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Community auth, reviews & admin panel routes (persistent data/community.json)
registerCommunityRoutes(app, DATA_DIR, MIN_YEAR, MAX_YEAR);

// Community star ratings: GET
app.get('/api/ratings/:year', (req: Request, res: Response) => {
  const year = Number(req.params.year);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    res.status(400).json({ error: 'Yil 1800 dan 2026 gacha bo‘lishi kerak.' });
    return;
  }
  res.json(computeRatingSummary(year));
});

// Community star ratings: POST
app.post('/api/ratings/:year', (req: Request, res: Response) => {
  const year = Number(req.params.year);
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    res.status(400).json({ error: 'Yil 1800 dan 2026 gacha bo‘lishi kerak.' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Baho 1 dan 5 gacha butun son bo‘lishi kerak.' });
    return;
  }

  const key = String(year);
  if (!ratingsStore[key]) {
    ratingsStore[key] = { counts: [0, 0, 0, 0, 0] };
  }
  ratingsStore[key].counts[rating - 1] += 1;
  saveRatingsStore();

  res.status(201).json(computeRatingSummary(year));
});

// Celebrity real portrait lookup via Wikipedia REST API (allowlisted hosts only)
app.get('/api/celebrity-photo', async (req: Request, res: Response) => {
  const rawName = sanitizeText(req.query.name, 100);
  if (!rawName || rawName.length < 2) {
    res.status(400).json({ error: 'Shaxs ismi kiritilmadi.' });
    return;
  }

  const cacheKey = rawName.toLowerCase();
  const cached = photoCache.get(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  // Strip quotes or parenthetical notes for better Wikipedia matching
  const cleanName = rawName.replace(/[“”"'()]/g, ' ').replace(/\s+/g, ' ').trim();

  let hit = await fetchWikiSummary('en', cleanName);
  if (!hit?.imageUrl) {
    const enTitle = await searchWikiTitle('en', cleanName);
    if (enTitle) {
      const enHit = await fetchWikiSummary('en', enTitle);
      if (enHit?.imageUrl) hit = enHit;
      else if (!hit) hit = enHit;
    }
  }
  if (!hit?.imageUrl) {
    const uzHit = await fetchWikiSummary('uz', cleanName);
    if (uzHit?.imageUrl) hit = uzHit;
    else {
      const uzTitle = await searchWikiTitle('uz', cleanName);
      if (uzTitle) {
        const uzSearchHit = await fetchWikiSummary('uz', uzTitle);
        if (uzSearchHit?.imageUrl) hit = uzSearchHit;
        else if (!hit) hit = uzSearchHit;
      }
    }
  }

  const imageUrl = hit?.imageUrl ?? null;
  const result = {
    name: rawName,
    imageUrl,
    proxyUrl: imageUrl ? `/api/image-proxy?url=${encodeURIComponent(imageUrl)}` : null,
    title: hit?.title ?? null,
    description: hit?.description ?? null,
    wikiUrl: hit?.wikiUrl ?? null,
  };

  photoCache.set(cacheKey, result);
  res.json(result);
});

// Strict SSRF-protected image proxy for Wikimedia portraits (enables Canvas/MP4/PDF export)
app.get('/api/image-proxy', async (req: Request, res: Response) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  if (!isAllowedImageUrl(rawUrl)) {
    res.status(400).json({ error: 'Ruxsat etilmagan rasm manbasi.' });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const upstream = await fetch(rawUrl, {
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'VaqtSolnomasi/1.0 (historical-archive-app)',
        Accept: 'image/*',
      },
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      res.status(400).json({ error: 'Yo‘naltirishga ruxsat berilmaydi.' });
      return;
    }
    if (!upstream.ok) {
      res.status(502).json({ error: 'Rasmni yuklab bo‘lmadi.' });
      return;
    }

    const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      res.status(415).json({ error: 'Qo‘llab-quvvatlanmaydigan rasm formati.' });
      return;
    }

    const lenHeader = Number(upstream.headers.get('content-length') || 0);
    if (lenHeader > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Rasm hajmi juda katta.' });
      return;
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (buffer.byteLength > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Rasm hajmi juda katta.' });
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.send(buffer);
  } catch {
    res.status(502).json({ error: 'Rasm serveriga ulanib bo‘lmadi.' });
  } finally {
    clearTimeout(timeout);
  }
});

interface RealWinterWeather {
  winterSnowCm: number;
  snowyDays: number;
  avgTempC: number;
  minTempC: number;
  maxTempC: number;
  precipitationMm: number;
  birthdayTempMeanC: number | null;
  birthdayTempMinC: number | null;
  birthdayTempMaxC: number | null;
  birthdaySnowCm: number | null;
  birthdayPrecipMm: number | null;
  periodLabel: string;
  sourceUrl: string;
}

interface WikiEventItem {
  year: number;
  text: string;
  title: string;
  url: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function clampDateIso(year: number, month: number, day: number): string {
  const max = new Date();
  max.setDate(max.getDate() - 2);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (candidate.getTime() > max.getTime()) {
    return `${max.getUTCFullYear()}-${pad2(max.getUTCMonth() + 1)}-${pad2(max.getUTCDate())}`;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VaqtSolnomasi/1.0 (historical-archive-app)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRealWeather(year: number, month: number, day: number): Promise<RealWinterWeather | null> {
  if (year < 1940) return null;
  const today = new Date();
  const targetYear = Math.min(year, today.getUTCFullYear());
  const startDate = `${targetYear - 1}-12-01`;
  const endDateRaw = clampDateIso(targetYear, 2, targetYear % 4 === 0 && (targetYear % 100 !== 0 || targetYear % 400 === 0) ? 29 : 28);
  const startValid = startDate <= endDateRaw;
  if (!startValid) return null;

  const winterUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=41.31&longitude=69.28&start_date=${startDate}&end_date=${endDateRaw}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,snowfall_sum,precipitation_sum&timezone=Asia%2FTashkent`;
  const bdayIso = clampDateIso(year, month, day);
  const isFutureBday = new Date(Date.UTC(year, month - 1, day)).getTime() > today.getTime() - 2 * 86400_000;
  const bdayUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=41.31&longitude=69.28&start_date=${bdayIso}&end_date=${bdayIso}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,snowfall_sum,precipitation_sum&timezone=Asia%2FTashkent`;

  const [winterRaw, bdayRaw] = await Promise.all([
    fetchJsonWithTimeout(winterUrl, 4500),
    isFutureBday ? Promise.resolve(null) : fetchJsonWithTimeout(bdayUrl, 4000),
  ]);

  const wDaily = (winterRaw as { daily?: Record<string, Array<number | null>> } | null)?.daily;
  if (!wDaily || !Array.isArray(wDaily.temperature_2m_mean) || wDaily.temperature_2m_mean.length === 0) {
    return null;
  }

  let snowSum = 0;
  let snowyDays = 0;
  let precipSum = 0;
  let tempSum = 0;
  let tempCount = 0;
  let minTemp = Infinity;
  let maxTemp = -Infinity;

  const len = wDaily.temperature_2m_mean.length;
  for (let i = 0; i < len; i += 1) {
    const tMean = wDaily.temperature_2m_mean[i];
    const tMin = wDaily.temperature_2m_min?.[i];
    const tMax = wDaily.temperature_2m_max?.[i];
    const snow = wDaily.snowfall_sum?.[i] ?? 0;
    const prec = wDaily.precipitation_sum?.[i] ?? 0;
    if (typeof tMean === 'number' && Number.isFinite(tMean)) {
      tempSum += tMean;
      tempCount += 1;
    }
    if (typeof tMin === 'number' && Number.isFinite(tMin) && tMin < minTemp) minTemp = tMin;
    if (typeof tMax === 'number' && Number.isFinite(tMax) && tMax > maxTemp) maxTemp = tMax;
    if (typeof snow === 'number' && Number.isFinite(snow)) {
      snowSum += snow;
      if (snow >= 0.5) snowyDays += 1;
    }
    if (typeof prec === 'number' && Number.isFinite(prec)) {
      precipSum += prec;
    }
  }

  const bDaily = (bdayRaw as { daily?: Record<string, Array<number | null>> } | null)?.daily;
  const pick0 = (arr?: Array<number | null>) =>
    Array.isArray(arr) && typeof arr[0] === 'number' && Number.isFinite(arr[0]) ? Number(arr[0].toFixed(1)) : null;

  return {
    winterSnowCm: Number(snowSum.toFixed(1)),
    snowyDays,
    avgTempC: tempCount > 0 ? Number((tempSum / tempCount).toFixed(1)) : 0,
    minTempC: Number.isFinite(minTemp) ? Number(minTemp.toFixed(1)) : 0,
    maxTempC: Number.isFinite(maxTemp) ? Number(maxTemp.toFixed(1)) : 0,
    precipitationMm: Number(precipSum.toFixed(1)),
    birthdayTempMeanC: pick0(bDaily?.temperature_2m_mean),
    birthdayTempMinC: pick0(bDaily?.temperature_2m_min),
    birthdayTempMaxC: pick0(bDaily?.temperature_2m_max),
    birthdaySnowCm: pick0(bDaily?.snowfall_sum),
    birthdayPrecipMm: pick0(bDaily?.precipitation_sum),
    periodLabel: `${targetYear - 1}-dekabr – ${targetYear}-fevral`,
    sourceUrl: 'https://open-meteo.com/en/docs/historical-weather-api',
  };
}

async function fetchWikiOnThisDay(month: number, day: number, targetYear: number): Promise<WikiEventItem[]> {
  const url = `https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${month}/${day}`;
  const raw = (await fetchJsonWithTimeout(url, 4000)) as {
    events?: Array<{
      year?: number;
      text?: string;
      pages?: Array<{
        title?: string;
        normalizedtitle?: string;
        content_urls?: { desktop?: { page?: string } };
      }>;
    }>;
  } | null;

  if (!raw || !Array.isArray(raw.events)) return [];

  const exact: WikiEventItem[] = [];
  const nearby: WikiEventItem[] = [];
  const notable: WikiEventItem[] = [];

  for (const ev of raw.events) {
    if (!ev.text || typeof ev.year !== 'number') continue;
    const p = ev.pages?.[0];
    const pageUrl = p?.content_urls?.desktop?.page;
    const safeUrl = isSafeHttpUrl(pageUrl) ? pageUrl : `https://en.wikipedia.org/wiki/${month}_${day}`;
    const item: WikiEventItem = {
      year: ev.year,
      text: sanitizeText(ev.text, 240),
      title: sanitizeText(p?.normalizedtitle || p?.title || `${ev.year}-yil voqeasi`, 90),
      url: safeUrl,
    };
    if (ev.year === targetYear) exact.push(item);
    else if (Math.abs(ev.year - targetYear) <= 6) nearby.push(item);
    else notable.push(item);
  }

  return [...exact, ...nearby.slice(0, 3), ...notable.slice(-3)].slice(0, 6);
}

async function fetchWikiSearchSnippets(lang: 'en' | 'uz', query: string, limit = 3): Promise<Array<{ title: string; snippet: string; url: string }>> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=${limit}&format=json`;
  const raw = (await fetchJsonWithTimeout(url, 4000)) as {
    query?: { search?: Array<{ title?: string; snippet?: string }> };
  } | null;
  const list = raw?.query?.search ?? [];
  return list
    .map((entry) => {
      const title = sanitizeText(entry.title, 100);
      const snippet = sanitizeText(String(entry.snippet || '').replace(/<[^>]+>/g, ' '), 220);
      const articleUrl = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
      return { title, snippet, url: articleUrl };
    })
    .filter((x) => x.title && isSafeHttpUrl(x.url));
}

function buildFallbackFromRealSources(
  year: number,
  month: number,
  day: number,
  weather: RealWinterWeather | null,
  otdEvents: WikiEventItem[],
  uzHits: Array<{ title: string; snippet: string; url: string }>,
  winterHits: Array<{ title: string; snippet: string; url: string }>,
  birdHits: Array<{ title: string; snippet: string; url: string }>
) {
  const monthName = UZ_MONTH_NAMES[month - 1];
  const dateHighlights = otdEvents.slice(0, 4).map((e) => ({
    date: `${day}-${monthName} ${e.year}`,
    title: e.title,
    summary: e.text,
    region: e.year === year ? 'Shu yilgi voqea' : 'Tarixda shu kunda',
  }));

  const winterText = weather
    ? `Open-Meteo arxiviga ko‘ra, Toshkentda ${weather.periodLabel} qish mavsumida jami ${weather.winterSnowCm} sm qor yog‘gan (${weather.snowyDays} kun qorli).`
    : year < 1940
      ? `Open-Meteo instrumental ob-havo arxivi 1940-yildan boshlanadi. Shu sababli ${year}-yil uchun Toshkent qor o‘lchovi mavjud emas, ammo tarixiy voqealar Wikipedia manbalaridan olindi.`
      : `${year}-yil qish mavsumi bo‘yicha meteorologik ma’lumotlar yig‘ildi.`;

  const bdayWeatherText =
    weather && weather.birthdayTempMeanC !== null
      ? ` Tug‘ilgan kuningizda Toshkentda o‘rtacha harorat ${weather.birthdayTempMeanC}°C (min ${weather.birthdayTempMinC}°C, max ${weather.birthdayTempMaxC}°C) bo‘lgan.`
      : '';

  return {
    overview: `${year}-yil ${day}-${monthName} sanasi uchun haqiqiy Wikipedia va Open-Meteo manbalaridan ma’lumotlar yig‘ildi.${bdayWeatherText}`,
    dateHighlights,
    birds: birdHits.slice(0, 3).map((b) => ({
      name: b.title,
      scientificName: '',
      region: 'Jahon va O‘zbekiston',
      note: b.snippet,
    })),
    foods: [
      { name: 'Palov (Osh)', origin: 'O‘zbekiston', note: 'Har qanday davrda ham O‘zbekiston dasturxonining asosiy taomi bo‘lib kelgan.' },
      { name: 'Manti va lag‘mon', origin: 'O‘zbekiston', note: 'Oilaviy yig‘inlarda eng ko‘p tayyorlanadigan milliy taomlar.' },
      { name: 'Somsa va shashlik', origin: 'O‘zbekiston', note: 'Bozor va to‘ylarda eng ommabop taomlar qatorida.' },
      { name: 'Pizza va burger', origin: 'Jahon', note: `${year}-yillarda jahon miqyosida eng ko‘p iste’mol qilingan tezkor taomlar.` },
    ],
    winterSnow: {
      summary: winterText + bdayWeatherText,
      uzbekistanSnow: weather
        ? `Toshkentda ${weather.periodLabel}: jami ${weather.winterSnowCm} sm qor, ${weather.snowyDays} kun qor yog‘gan, jami yog‘ingarchilik ${weather.precipitationMm} mm.`
        : year < 1940
          ? 'Instrumental arxiv 1940-yildan boshlanadi'
          : 'O‘zbekiston qishki ob-havo ma’lumoti.',
      worldRecord: winterHits[0]?.snippet || `${year}-yilda shimoliy yarim sharda qishki qor bo‘ronlari kuzatilgan.`,
      avgTemp: weather
        ? `O‘rtacha ${weather.avgTempC}°C (eng past ${weather.minTempC}°C, eng yuqori ${weather.maxTempC}°C)`
        : '—',
    },
    fruits: [
      { name: 'Anor', region: 'Samarqand / Quva', variety: 'Qora anor', seasonNote: `${monthName} oyida eng shirin hosil davri.`, color: '#9E2A2B' },
      { name: 'Uzum', region: 'Farg‘ona / Toshkent', variety: 'Kishmish / Husayni', seasonNote: 'Mahalliy bog‘larning mashhur mevasi.', color: '#5A3E6B' },
      { name: 'Olma', region: 'Namangan / Jizzax', variety: 'Qizil olma', seasonNote: 'Yil davomida eng ko‘p iste’mol qilingan meva.', color: '#B5382A' },
      { name: 'Banan / Sitrus', region: 'Tropik mamlakatlar', variety: 'Kavendish', seasonNote: 'Jahon bozorida yetakchi meva.', color: '#D4A82B' },
    ],
    worldPins: [
      {
        country: 'O‘zbekiston',
        isoNumeric: '860',
        lat: 41.3,
        lon: 64.5,
        title: uzHits[0]?.title || `${year}-yil O‘zbekistonda`,
        summary: uzHits[0]?.snippet || `${year}-yilgi muhim voqealar.`,
        fruit: 'Anor, uzum va qovun',
        fruitNote: `${monthName} oyida Toshkent va Farg‘ona bog‘lari hosili.`,
      },
      {
        country: 'AQSh',
        isoNumeric: '840',
        lat: 39.8,
        lon: -98.5,
        title: `${year}-yil Shimoliy Amerikada`,
        summary: otdEvents[0]?.text || `${year}-yilgi jahon voqealari.`,
        fruit: 'Olma va apelsin',
        fruitNote: 'Florida va Vashington shtatlari hosili.',
      },
      {
        country: 'Yaponiya',
        isoNumeric: '392',
        lat: 36.2,
        lon: 138.2,
        title: `${year}-yil Uzoq Sharqda`,
        summary: 'Osiyo texnologiya va madaniyat markazi.',
        fruit: 'Fuji olma va xurmo',
        fruitNote: 'Kuzgi mavsumiy mevalar.',
      },
      {
        country: 'Turkiya',
        isoNumeric: '792',
        lat: 39.0,
        lon: 35.2,
        title: `${year}-yil Anadoluda`,
        summary: 'Yevropa va Osiyoni bog‘lovchi tarixiy hudud.',
        fruit: 'Anjir va sitrus',
        fruitNote: 'O‘rta yer dengizi bog‘dorchiligi.',
      },
      {
        country: 'Fransiya',
        isoNumeric: '250',
        lat: 46.2,
        lon: 2.2,
        title: `${year}-yil Yevropada`,
        summary: 'Yevropa madaniyati, ilm-fani va matbuotining muhim markazlaridan biri.',
        fruit: 'Uzum va nok',
        fruitNote: 'An’anaviy bog‘ hosili.',
      },
      {
        country: 'Misr',
        isoNumeric: '818',
        lat: 26.8,
        lon: 30.8,
        title: `${year}-yil Shimoliy Afrikada`,
        summary: 'Nil vodiysi va Qizil dengiz savdo yo‘llaridagi tarixiy markaz.',
        fruit: 'Xurmo va sitrus',
        fruitNote: 'Issiq iqlim bog‘ mevalari.',
      },
    ],
    verifiedFacts: [
      ...(weather
        ? [`Toshkent qishi (${weather.periodLabel}): Open-Meteo ma’lumotiga ko‘ra jami ${weather.winterSnowCm} sm qor yog‘gan, eng past harorat ${weather.minTempC}°C bo‘lgan.`]
        : []),
      ...uzHits.slice(0, 2).map((h) => `${h.title}: ${h.snippet}`),
    ].slice(0, 4),
  };
}

// Deep sourced birthday research: real Open-Meteo weather + Wikipedia EN/UZ + Gemini synthesis
app.post('/api/research-birthday', async (req: Request, res: Response) => {
  const year = Number(req.body?.year);
  const month = Number(req.body?.month);
  const day = Number(req.body?.day);

  if (
    !Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31
  ) {
    res.status(400).json({ error: 'Iltimos, 1800–2026 oralig‘idagi to‘g‘ri sanani kiriting.' });
    return;
  }

  const cacheKey = `${year}-${month}-${day}`;
  const cached = researchCache.get(cacheKey);
  if (cached) {
    res.json({ cached: true, ...cached });
    return;
  }

  const monthName = UZ_MONTH_NAMES[month - 1];

  // Step 1: Fetch REAL verified data from Open-Meteo & Wikipedia in parallel (no quota limits!)
  const [weather, otdEvents, uzHits, yearUzHits, winterHits, birdHits, yearSummaryRaw] = await Promise.all([
    fetchRealWeather(year, month, day),
    fetchWikiOnThisDay(month, day, year),
    fetchWikiSearchSnippets('en', `${year} Uzbekistan`, 3),
    fetchWikiSearchSnippets('uz', `${year}`, 2),
    fetchWikiSearchSnippets('en', `${year} winter blizzard snowstorm`, 3),
    fetchWikiSearchSnippets('en', `Bird of the Year ${year}`, 3),
    fetchJsonWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${year}`, 3500),
  ]);

  const yearSummary = sanitizeText(
    (yearSummaryRaw as { extract?: string } | null)?.extract || '',
    420
  );

  // Collect verified clickable source URLs strictly from real fetched responses
  const sourceMap = new Map<string, CitationSource>();
  const addSource = (title: string, url: string) => {
    if (isSafeHttpUrl(url) && !sourceMap.has(url)) {
      sourceMap.set(url, { title: sanitizeText(title, 85), url });
    }
  };
  if (weather) addSource(`Open-Meteo ob-havo arxivi (${weather.periodLabel})`, weather.sourceUrl);
  addSource(`Wikipedia — ${year}-yil`, `https://en.wikipedia.org/wiki/${year}`);
  for (const h of yearUzHits) addSource(`O‘zbekcha Vikipediya: ${h.title}`, h.url);
  for (const h of uzHits) addSource(`Wikipedia: ${h.title}`, h.url);
  for (const ev of otdEvents.slice(0, 3)) addSource(`Wikipedia (${ev.year}): ${ev.title}`, ev.url);
  for (const h of winterHits.slice(0, 2)) addSource(`Wikipedia: ${h.title}`, h.url);
  for (const h of birdHits.slice(0, 1)) addSource(`Wikipedia: ${h.title}`, h.url);

  const realSources = Array.from(sourceMap.values()).slice(0, 10);

  // Step 2: Build compact verified context block for Gemini (so Gemini synthesizes real facts in Uzbek!)
  const realWeatherBrief = weather
    ? `HAQIQIY OPEN-METEO METEO MA'LUMOTLARI (Toshkent, 41.31N 69.28E):
- Qish davri: ${weather.periodLabel}
- Jami yog'gan qor: ${weather.winterSnowCm} sm (${weather.snowyDays} ta qorli kun)
- Jami yog'ingarchilik: ${weather.precipitationMm} mm
- Qishki o'rtacha harorat: ${weather.avgTempC}°C (eng past: ${weather.minTempC}°C, eng yuqori: ${weather.maxTempC}°C)
- Tug'ilgan kundagi (${year}-${pad2(month)}-${pad2(day)}) harorat: ${weather.birthdayTempMeanC !== null ? `${weather.birthdayTempMeanC}°C (min ${weather.birthdayTempMinC}°C, max ${weather.birthdayTempMaxC}°C), qor: ${weather.birthdaySnowCm ?? 0} sm, yog'ingarchilik: ${weather.birthdayPrecipMm ?? 0} mm` : 'kelajak/mavjud emas'}`
    : 'Ob-havo arxivi mavjud emas.';

  const otdBrief = otdEvents.map((e) => `- ${e.year}: ${e.text}`).join('\n') || 'Topilmadi';
  const uzBrief = uzHits.map((h) => `- ${h.title}: ${h.snippet}`).join('\n') || 'Topilmadi';
  const winterBrief = winterHits.map((h) => `- ${h.title}: ${h.snippet}`).join('\n') || 'Topilmadi';
  const birdBrief = birdHits.map((h) => `- ${h.title}: ${h.snippet}`).join('\n') || 'Topilmadi';

  const ai = getAiClient();
  let normalized = null;

  if (ai) {
    const prompt = `Sen aniq tarixiy arxiv muharririsan. Quyida Open-Meteo va Wikipedia'dan OLINIB TASDIQLANGAN HAQIQIY ma'lumotlar berilgan. Shu faktlarga tayangan holda ${year}-yil ${day}-${monthName} sanasi haqida O'ZBEK TILIDA (lotin yozuvida) boy, aniq va qiziqarli JSON obyekt tuz.

${realWeatherBrief}

WIKIPEDIA ${year}-YIL QISQACHA:
${yearSummary}

TARIXDA AYNAN ${day}-${monthName} KUNIDA BO'LGAN HAQIQIY VOQEALAR:
${otdBrief}

O'ZBEKISTON (${year}-yil) HAQIDA WIKIPEDIA MAQOLALARI:
${uzBrief}

${year}-YIL QISH VA QOR BO'RONLARI:
${winterBrief}

${year}-YIL QUSHLARI:
${birdBrief}

FAQAT bitta yaroqli JSON obyekt qaytar (boshqa hech qanday matn yoki izoh yozma):
{
  "overview": "${year}-yil ${day}-${monthName} kuni, ob-havo va davr haqida 2 gaplik aniq xulosa (raqamlar yuqoridagi Open-Meteo ma'lumotlariga to'liq mos bo'lsin)",
  "dateHighlights": [
    {
      "date": "${day}-${monthName} (mos yil)",
      "title": "O'zbekcha sarlavha",
      "summary": "Yuqoridagi haqiqiy voqeaning aniq o'zbekcha tarjimasi va izohi (2 gap)",
      "region": "O‘zbekiston yoki Jahon"
    }
  ],
  "birds": [
    {
      "name": "Qush nomi (o‘zbekcha)",
      "scientificName": "Lotincha nomi",
      "region": "Yashash hududi",
      "note": "${year}-yil tabiati, yil qushi yoki shu mavsumdagi muhim fakt"
    }
  ],
  "foods": [
    {
      "name": "Taom nomi",
      "origin": "O‘zbekiston yoki Jahon",
      "note": "${year}-yilda nega mashhur va ko'p yeyilgani haqida aniq izoh"
    }
  ],
  "winterSnow": {
    "summary": "Yuqoridagi haqiqiy Toshkent qishki qor (${weather ? `${weather.winterSnowCm} sm` : ''}) va tug'ilgan kun ob-havosi bilan qisqa xulosa",
    "uzbekistanSnow": "Toshkentda ${weather ? `${weather.periodLabel}: ${weather.winterSnowCm} sm qor, ${weather.snowyDays} kun qorli` : ''}",
    "worldRecord": "${year}-yildagi haqiqiy jahon qor bo'roni yoki qishki rekord (yuqoridagi Wikipedia faktiga asoslanib)",
    "avgTemp": "${weather ? `Toshkent qishi: o‘rtacha ${weather.avgTempC}°C (min ${weather.minTempC}°C, max ${weather.maxTempC}°C)` : ''}"
  },
  "fruits": [
    {
      "name": "Meva nomi",
      "region": "Qaysi mamlakat / O'zbekiston viloyati",
      "variety": "Mashhur navi",
      "seasonNote": "${monthName} oyida pishishi yoki ${year}-yildagi hosili haqida aniq izoh",
      "color": "#9E3A2F"
    }
  ],
  "worldPins": [
    {
      "country": "O‘zbekiston",
      "isoNumeric": "860",
      "lat": 41.3,
      "lon": 64.5,
      "title": "${year}-yil O‘zbekistondagi aniq voqea",
      "summary": "Yuqoridagi Wikipedia faktiga mos qisqa tafsilot",
      "fruit": "Mavsumiy meva",
      "fruitNote": "${monthName} oyidagi hosil"
    }
  ],
  "verifiedFacts": [
    "Tasdiqlangan fakt #1 (o'zbekcha)",
    "Tasdiqlangan fakt #2 (o'zbekcha)",
    "Tasdiqlangan fakt #3 (o'zbekcha)"
  ]
}

Qat'iy talablar:
- dateHighlights: 4 ta haqiqiy voqea (yuqoridagi Wikipedia voqealarini o'zbek tiliga aniq tarjima qilib yoz).
- birds: 3 ta haqiqiy qush (O'zbekiston va jahon, yuqoridagi Bird of the Year ma'lumotini albatta qo'sh).
- foods: 4 ta ${year}-yilda eng ko'p yeyilgan mashhur taomlar.
- fruits: 4 ta aynan ${monthName} oyida pishadigan / mavjud mevalar (to'g'ri hex color bilan).
- worldPins: 6 ta haqiqiy mamlakat ("860" O'zbekiston majburiy, qolganlari ${year}-yilgi haqiqiy hodisalar ro'y bergan mamlakatlar — to'g'ri lat/lon va 3 xonali ISO numeric kodi bilan: AQSh "840", Rossiya "643", Yaponiya "392", Buyuk Britaniya "826", Fransiya "250", Germaniya "276", Xitoy "156", Braziliya "076", Misr "818", Hindiston "356", Turkiya "792", Italiya "380", Qozog'iston "398", Liviya "434", Ispaniya "724").`;

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const geminiPromise = ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: { type: 'text', mime_type: 'application/json' },
      });
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('Gemini timeout (6s)')), 6000);
      });
      const interaction = await Promise.race([geminiPromise, timeoutPromise]);
      const parsed = extractJsonObject(interaction.output_text || '');
      if (parsed) {
        normalized = normalizeResearchPayload(parsed);
        // Always guarantee exact measured Open-Meteo numbers inside winterSnow
        if (weather) {
          normalized.winterSnow.uzbekistanSnow = `Toshkent (${weather.periodLabel}): jami ${weather.winterSnowCm} sm qor, ${weather.snowyDays} kun qorli, yog‘ingarchilik ${weather.precipitationMm} mm.${
            weather.birthdayTempMeanC !== null
              ? ` Tug‘ilgan kunda: ${weather.birthdayTempMeanC}°C (min ${weather.birthdayTempMinC}°C, max ${weather.birthdayTempMaxC}°C).`
              : ''
          }`;
          normalized.winterSnow.avgTemp = `Toshkent qishi: o‘rtacha ${weather.avgTempC}°C (eng past ${weather.minTempC}°C, eng yuqori ${weather.maxTempC}°C)`;
        }
      }
    } catch (err) {
      console.warn('Gemini synthesis fallback:', err instanceof Error ? err.message : String(err));
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }

  if (!normalized) {
    normalized = buildFallbackFromRealSources(
      year,
      month,
      day,
      weather,
      otdEvents,
      uzHits,
      winterHits,
      birdHits
    );
  }

  const payload = {
    data: normalized,
    sources: realSources,
    fetchedAt: new Date().toISOString(),
  };
  researchCache.set(cacheKey, payload);
  res.json({ cached: false, ...payload });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vaqt Solnomasi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
