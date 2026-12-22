import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MIN_YEAR = 1950;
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
    summary: sanitizeText(wsRaw.summary, 300),
    uzbekistanSnow: sanitizeText(wsRaw.uzbekistanSnow, 180),
    worldRecord: sanitizeText(wsRaw.worldRecord, 180),
    avgTemp: sanitizeText(wsRaw.avgTemp, 80),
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

// Community star ratings: GET
app.get('/api/ratings/:year', (req: Request, res: Response) => {
  const year = Number(req.params.year);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    res.status(400).json({ error: 'Yil 1950 dan 2026 gacha bo‘lishi kerak.' });
    return;
  }
  res.json(computeRatingSummary(year));
});

// Community star ratings: POST
app.post('/api/ratings/:year', (req: Request, res: Response) => {
  const year = Number(req.params.year);
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    res.status(400).json({ error: 'Yil 1950 dan 2026 gacha bo‘lishi kerak.' });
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

// Deep grounded birthday research endpoint using Gemini + Google Search
app.post('/api/research-birthday', async (req: Request, res: Response) => {
  const year = Number(req.body?.year);
  const month = Number(req.body?.month);
  const day = Number(req.body?.day);

  if (
    !Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31
  ) {
    res.status(400).json({ error: 'Iltimos, 1950–2026 oralig‘idagi to‘g‘ri sanani kiriting.' });
    return;
  }

  const cacheKey = `${year}-${month}-${day}`;
  const cached = researchCache.get(cacheKey);
  if (cached) {
    res.json({ cached: true, ...cached });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Serverda Gemini API kaliti sozlanmagan. Hozircha mahalliy arxiv ma’lumotlari bilan davom etishingiz mumkin.',
    });
    return;
  }

  const monthName = UZ_MONTH_NAMES[month - 1];
  const prompt = `Sen tarixiy arxiv tadqiqotchisisan. Google Search yordamida ${year}-yil ${day}-${monthName} sanasi va umuman ${year}-yil haqida aniq, tasdiqlangan ma'lumotlarni o'zbek tilida (lotin yozuvida) yig'ib ber.

Quyidagi JSON tuzilmasida FAQAT bitta yaroqli JSON obyekt qaytar (hech qanday qo'shimcha izoh yozma):
{
  "overview": "${year}-yil ${day}-${monthName} kuni va shu davr haqida 2 gaplik qisqa xulosa",
  "dateHighlights": [
    {
      "date": "${day}-${monthName} ${year}",
      "title": "Hodisa sarlavhasi",
      "summary": "Aniq tarixiy tafsilot (2 gap)",
      "region": "O‘zbekiston yoki Jahon"
    }
  ],
  "birds": [
    {
      "name": "Qush nomi (o‘zbekcha)",
      "scientificName": "Lotincha nomi",
      "region": "Yashash hududi",
      "note": "${year}-yil tabiati, yil qushi yoki shu mavsumdagi muhim xususiyati"
    }
  ],
  "foods": [
    {
      "name": "Taom nomi",
      "origin": "O‘zbekiston yoki Jahon",
      "note": "${year}-yilda nega ko'p yeyilgani va o'sha davr dasturxoni haqida qisqa izoh"
    }
  ],
  "winterSnow": {
    "summary": "${year}-yil qishi va yog'ingarchilik / qor holati haqida umumiy ma'lumot (O'zbekiston va jahon)",
    "uzbekistanSnow": "O'zbekistondagi qishki ob-havo va qor qalinligi haqida qisqa fakt",
    "worldRecord": "Shu yili dunyoda kuzatilgan mashhur qor bo'roni yoki qishki rekord",
    "avgTemp": "O'rtacha qishki harorat (taxminiy diapazon)"
  },
  "fruits": [
    {
      "name": "Meva nomi",
      "region": "Qaysi mamlakat / viloyat",
      "variety": "Mashhur navi yoki turi",
      "seasonNote": "${monthName} oyida pishishi yoki ${year}-yildagi hosili haqida qisqa fakt",
      "color": "#9E3A2F"
    }
  ],
  "worldPins": [
    {
      "country": "O‘zbekiston",
      "isoNumeric": "860",
      "lat": 41.3,
      "lon": 64.5,
      "title": "${year}-yildagi muhim mahalliy voqea",
      "summary": "Qisqa tafsilot",
      "fruit": "Farg'ona uzumi / Samarqand anori kabi mavsumiy meva",
      "fruitNote": "${monthName} oyidagi hosil yoki meva xususiyati"
    }
  ],
  "verifiedFacts": [
    "Qisqa, tasdiqlangan tarixiy fakt #1",
    "Qisqa, tasdiqlangan tarixiy fakt #2",
    "Qisqa, tasdiqlangan tarixiy fakt #3"
  ]
}

Talablar:
- dateHighlights: 3-4 ta aniq voqea (aynan ${day}-${monthName} yoki shu oy/yilga oid).
- birds: 3 ta haqiqiy qush (O'zbekiston va jahon; masalan, turna, burgut, laylak yoki o'sha yilning e'lon qilingan 'yil qushi').
- foods: 4 ta ${year}-yilda eng ommabop va ko'p yeyilgan taomlar.
- fruits: 4 ta ${monthName} oyida pishadigan yoki shu davrda mashhur mevalar (color maydoni meva rangiga mos hex kod bo'lsin).
- worldPins: 6 ta dunyo nuqtasi (860 O'zbekiston albatta bo'lsin, qolganlari ${year}-yilgi muhim hodisalar ro'y bergan haqiqiy mamlakatlar va ularning to'g'ri lat/lon hamda ISO numeric kodlari bilan, masalan: AQSh "840", Rossiya "643", Yaponiya "392", Buyuk Britaniya "826", Fransiya "250", Germaniya "276", Xitoy "156", Braziliya "076", Misr "818", Hindiston "356", Turkiya "792", Italiya "380", Qozog'iston "398").`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
      generation_config: { thinking_level: 'low' },
    });

    const text = interaction.output_text || '';
    const parsed = extractJsonObject(text);
    if (!parsed) {
      res.status(502).json({
        error: 'Manbalardan javob olindi, ammo uni tuzilmaga keltirib bo‘lmadi. Qayta urinib ko‘ring.',
      });
      return;
    }

    const data = normalizeResearchPayload(parsed);
    const sources = extractCitations(interaction);
    const payload = {
      data,
      sources,
      fetchedAt: new Date().toISOString(),
    };
    researchCache.set(cacheKey, payload);
    res.json({ cached: false, ...payload });
  } catch (err) {
    console.error('Research endpoint error:', err);
    res.status(502).json({
      error: 'Hozircha tashqi manbalardan ma’lumot yig‘ib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.',
    });
  }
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
