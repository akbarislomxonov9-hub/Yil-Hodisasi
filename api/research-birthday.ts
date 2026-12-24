import { GoogleGenAI } from '@google/genai';
import {
  MAX_YEAR,
  MIN_YEAR,
  UZ_MONTH_NAMES,
  fetchJsonWithTimeout,
  isSafeHttpUrl,
  pad2,
  sanitizeText,
  type ApiReq,
  type ApiRes,
} from './_shared.js';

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

function clampDateIso(year: number, month: number, day: number): string {
  const max = new Date();
  max.setDate(max.getDate() - 2);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (candidate.getTime() > max.getTime()) {
    return `${max.getUTCFullYear()}-${pad2(max.getUTCMonth() + 1)}-${pad2(max.getUTCDate())}`;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

async function fetchRealWeather(year: number, month: number, day: number): Promise<RealWinterWeather | null> {
  if (year < 1940) return null;
  const today = new Date();
  const targetYear = Math.min(year, today.getUTCFullYear());
  const startDate = `${targetYear - 1}-12-01`;
  const isLeap = targetYear % 4 === 0 && (targetYear % 100 !== 0 || targetYear % 400 === 0);
  const endDate = clampDateIso(targetYear, 2, isLeap ? 29 : 28);
  if (startDate > endDate) return null;

  const winterUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=41.31&longitude=69.28&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,snowfall_sum,precipitation_sum&timezone=Asia%2FTashkent`;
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

  for (let i = 0; i < wDaily.temperature_2m_mean.length; i += 1) {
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
    if (typeof prec === 'number' && Number.isFinite(prec)) precipSum += prec;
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

async function fetchWikiSearch(lang: 'en' | 'uz', query: string, limit = 3) {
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

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1)) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function normalizePayload(raw: Record<string, unknown>) {
  const arr = (key: string) => (Array.isArray(raw[key]) ? (raw[key] as unknown[]) : []);
  const wsRaw = (raw.winterSnow && typeof raw.winterSnow === 'object' ? raw.winterSnow : {}) as Record<string, unknown>;

  return {
    overview: sanitizeText(raw.overview, 360),
    dateHighlights: arr('dateHighlights')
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
      .filter((x) => x.title && x.summary),
    birds: arr('birds')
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
      .filter((x) => x.name),
    foods: arr('foods')
      .slice(0, 5)
      .map((item) => {
        const o = (item ?? {}) as Record<string, unknown>;
        return {
          name: sanitizeText(o.name, 80),
          origin: sanitizeText(o.origin, 60),
          note: sanitizeText(o.note, 260),
        };
      })
      .filter((x) => x.name),
    winterSnow: {
      summary: sanitizeText(wsRaw.summary, 360),
      uzbekistanSnow: sanitizeText(wsRaw.uzbekistanSnow, 300),
      worldRecord: sanitizeText(wsRaw.worldRecord, 300),
      avgTemp: sanitizeText(wsRaw.avgTemp, 120),
    },
    fruits: arr('fruits')
      .slice(0, 6)
      .map((item) => {
        const o = (item ?? {}) as Record<string, unknown>;
        const colorRaw = sanitizeText(o.color, 16);
        return {
          name: sanitizeText(o.name, 60),
          region: sanitizeText(o.region, 70),
          variety: sanitizeText(o.variety, 80),
          seasonNote: sanitizeText(o.seasonNote, 180),
          color: /^#[0-9a-fA-F]{3,6}$/.test(colorRaw) ? colorRaw : '#9E3A2F',
        };
      })
      .filter((x) => x.name),
    worldPins: arr('worldPins')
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
      .filter((x): x is NonNullable<typeof x> => x !== null && Boolean(x.country && x.title)),
    verifiedFacts: arr('verifiedFacts')
      .slice(0, 4)
      .map((item) => sanitizeText(item, 260))
      .filter(Boolean),
  };
}

function buildFallback(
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
  const bdayText =
    weather && weather.birthdayTempMeanC !== null
      ? ` Tug‘ilgan kuningizda Toshkentda o‘rtacha harorat ${weather.birthdayTempMeanC}°C (min ${weather.birthdayTempMinC}°C, max ${weather.birthdayTempMaxC}°C) bo‘lgan.`
      : '';
  return {
    overview: `${year}-yil ${day}-${monthName} sanasi uchun haqiqiy Open-Meteo va Wikipedia manbalaridan ma’lumotlar yig‘ildi.${bdayText}`,
    dateHighlights: otdEvents.slice(0, 4).map((e) => ({
      date: `${day}-${monthName} ${e.year}`,
      title: e.title,
      summary: e.text,
      region: e.year === year ? 'Shu yilgi voqea' : 'Tarixda shu kunda',
    })),
    birds: birdHits.slice(0, 3).map((b) => ({
      name: b.title,
      scientificName: '',
      region: 'Jahon va O‘zbekiston',
      note: b.snippet,
    })),
    foods: [
      { name: 'Palov (Osh)', origin: 'O‘zbekiston', note: 'Har qanday davrda O‘zbekiston dasturxonining asosiy taomi bo‘lib kelgan.' },
      { name: 'Manti va lag‘mon', origin: 'O‘zbekiston', note: 'Oilaviy yig‘inlarda eng ko‘p tayyorlanadigan milliy taomlar.' },
      { name: 'Somsa va shashlik', origin: 'O‘zbekiston', note: 'Bozor va to‘ylarda eng ommabop taomlar.' },
      { name: 'Pitssa va burger', origin: 'Jahon', note: `${year}-yillarda jahonda eng ko‘p iste’mol qilingan tezkor taomlar.` },
    ],
    winterSnow: {
      summary: weather
        ? `Open-Meteo arxiviga ko‘ra, Toshkentda ${weather.periodLabel} qish mavsumida jami ${weather.winterSnowCm} sm qor yog‘gan (${weather.snowyDays} kun qorli).${bdayText}`
        : year < 1940
          ? `Open-Meteo instrumental ob-havo arxivi 1940-yildan boshlanadi. Shu sababli ${year}-yil uchun Toshkent qor o‘lchovi mavjud emas, ammo tarixiy voqealar Wikipedia manbalaridan olindi.`
          : `${year}-yil qish mavsumi bo‘yicha meteorologik ma’lumotlar yig‘ildi.`,
      uzbekistanSnow: weather
        ? `Toshkent (${weather.periodLabel}): jami ${weather.winterSnowCm} sm qor, ${weather.snowyDays} kun qorli, yog‘ingarchilik ${weather.precipitationMm} mm.`
        : year < 1940
          ? 'Instrumental arxiv 1940-yildan boshlanadi'
          : 'O‘zbekiston qishki ob-havo ma’lumoti.',
      worldRecord: winterHits[0]?.snippet || `${year}-yilda shimoliy yarim sharda qishki qor bo‘ronlari kuzatilgan.`,
      avgTemp: weather
        ? `Toshkent qishi: o‘rtacha ${weather.avgTempC}°C (eng past ${weather.minTempC}°C, eng yuqori ${weather.maxTempC}°C)`
        : '—',
    },
    fruits: [
      { name: 'Anor', region: 'Samarqand / Quva', variety: 'Qora anor', seasonNote: `${monthName} oyida eng shirin hosil davri.`, color: '#9E2A2B' },
      { name: 'Uzum', region: 'Farg‘ona / Toshkent', variety: 'Kishmish / Husayni', seasonNote: 'Mahalliy bog‘larning mashhur mevasi.', color: '#5A3E6B' },
      { name: 'Olma', region: 'Namangan / Jizzax', variety: 'Qizil olma', seasonNote: 'Yil davomida eng ko‘p iste’mol qilingan meva.', color: '#B5382A' },
      { name: 'Sitrus / Banan', region: 'Tropik mamlakatlar', variety: 'Kavendish', seasonNote: 'Jahon bozorida yetakchi meva.', color: '#D4A82B' },
    ],
    worldPins: [
      {
        country: 'O‘zbekiston',
        isoNumeric: '860',
        lat: 41.3,
        lon: 64.5,
        title: uzHits[0]?.title || `${year}-yil O‘zbekistonda`,
        summary: uzHits[0]?.snippet || `${year}-yilgi muhim voqealar.`,
        fruit: 'Anor va uzum',
        fruitNote: `${monthName} oyidagi hosil.`,
      },
      {
        country: 'AQSh',
        isoNumeric: '840',
        lat: 39.8,
        lon: -98.5,
        title: `${year}-yil Shimoliy Amerikada`,
        summary: otdEvents[0]?.text || `${year}-yilgi jahon voqealari.`,
        fruit: 'Olma va apelsin',
        fruitNote: 'Kuzgi-qishki hosil.',
      },
      {
        country: 'Yaponiya',
        isoNumeric: '392',
        lat: 36.2,
        lon: 138.2,
        title: `${year}-yil Uzoq Sharqda`,
        summary: 'Osiyo texnologiya va madaniyat markazi.',
        fruit: 'Fuji olma va xurmo',
        fruitNote: 'Mavsumiy mevalar.',
      },
      {
        country: 'Turkiya',
        isoNumeric: '792',
        lat: 39.0,
        lon: 35.2,
        title: `${year}-yil Anadoluda`,
        summary: 'Yevropa va Osiyo tutashgan hudud.',
        fruit: 'Anjir va sitrus',
        fruitNote: 'O‘rta yer dengizi bog‘lari.',
      },
      {
        country: 'Fransiya',
        isoNumeric: '250',
        lat: 46.2,
        lon: 2.2,
        title: `${year}-yil Yevropada`,
        summary: 'Madaniyat va tarixiy o‘zgarishlar markazlaridan biri.',
        fruit: 'Uzum va nok',
        fruitNote: 'An’anaviy bog‘ hosili.',
      },
      {
        country: 'Misr',
        isoNumeric: '818',
        lat: 26.8,
        lon: 30.8,
        title: `${year}-yil Shimoliy Afrikada`,
        summary: 'Nil vodiysi va savdo yo‘llaridagi tarixiy markaz.',
        fruit: 'Xurmo va sitrus',
        fruitNote: 'Issiq iqlim bog‘ mevalari.',
      },
    ],
    verifiedFacts: [
      ...(weather
        ? [`Toshkent qishi (${weather.periodLabel}): Open-Meteo ma’lumotiga ko‘ra jami ${weather.winterSnowCm} sm qor yog‘gan.`]
        : []),
      ...uzHits.slice(0, 2).map((h) => `${h.title}: ${h.snippet}`),
    ].slice(0, 4),
  };
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Faqat POST so‘rovi qabul qilinadi.' });
    return;
  }

  const parsedBody =
    typeof req.body === 'string'
      ? (() => {
          try {
            return JSON.parse(req.body) as Record<string, unknown>;
          } catch {
            return {};
          }
        })()
      : ((req.body ?? {}) as Record<string, unknown>);

  const year = Number(parsedBody.year);
  const month = Number(parsedBody.month);
  const day = Number(parsedBody.day);

  if (
    !Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31
  ) {
    res.status(400).json({ error: 'Iltimos, 1800–2026 oralig‘idagi to‘g‘ri sanani kiriting.' });
    return;
  }

  const monthName = UZ_MONTH_NAMES[month - 1];
  const [weather, otdEvents, uzHits, yearUzHits, winterHits, birdHits, yearSummaryRaw] = await Promise.all([
    fetchRealWeather(year, month, day),
    fetchWikiOnThisDay(month, day, year),
    fetchWikiSearch('en', `${year} Uzbekistan`, 3),
    fetchWikiSearch('uz', `${year}`, 2),
    fetchWikiSearch('en', `${year} winter blizzard snowstorm`, 3),
    fetchWikiSearch('en', `Bird of the Year ${year}`, 3),
    fetchJsonWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${year}`, 3500),
  ]);

  const yearSummary = sanitizeText((yearSummaryRaw as { extract?: string } | null)?.extract || '', 420);

  const sourceMap = new Map<string, { title: string; url: string }>();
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

  const apiKey = process.env.GEMINI_API_KEY;
  let normalized = null;

  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const realWeatherBrief = weather
      ? `HAQIQIY OPEN-METEO MA'LUMOTLARI (Toshkent): ${weather.periodLabel} qishida ${weather.winterSnowCm} sm qor (${weather.snowyDays} kun qorli), yog'ingarchilik ${weather.precipitationMm} mm, o'rtacha ${weather.avgTempC}°C (min ${weather.minTempC}°C, max ${weather.maxTempC}°C). Tug'ilgan kun (${year}-${pad2(month)}-${pad2(day)}): ${weather.birthdayTempMeanC !== null ? `${weather.birthdayTempMeanC}°C (min ${weather.birthdayTempMinC}°C, max ${weather.birthdayTempMaxC}°C), qor ${weather.birthdaySnowCm ?? 0} sm` : 'mavjud emas'}.`
      : 'Ob-havo arxivi mavjud emas.';

    const prompt = `Sen tarixiy arxiv muharririsan. Quyidagi HAQIQIY Open-Meteo va Wikipedia ma'lumotlariga asoslanib ${year}-yil ${day}-${monthName} sanasi haqida o'zbek tilida (lotin yozuvida) FAQAT bitta yaroqli JSON obyekt qaytar:

${realWeatherBrief}
WIKIPEDIA ${year}: ${yearSummary}
SHU KUNDA: ${otdEvents.map((e) => `${e.year}: ${e.text}`).join(' | ')}
O'ZBEKISTON: ${uzHits.map((h) => `${h.title}: ${h.snippet}`).join(' | ')}
QISH: ${winterHits.map((h) => `${h.title}: ${h.snippet}`).join(' | ')}
QUSHLAR: ${birdHits.map((h) => `${h.title}: ${h.snippet}`).join(' | ')}

Maydonlar:
{
  "overview": "...",
  "dateHighlights": [{ "date": "...", "title": "...", "summary": "...", "region": "..." }],
  "birds": [{ "name": "...", "scientificName": "...", "region": "...", "note": "..." }],
  "foods": [{ "name": "...", "origin": "...", "note": "..." }],
  "winterSnow": { "summary": "...", "uzbekistanSnow": "...", "worldRecord": "...", "avgTemp": "..." },
  "fruits": [{ "name": "...", "region": "...", "variety": "...", "seasonNote": "...", "color": "#9E3A2F" }],
  "worldPins": [{ "country": "...", "isoNumeric": "860", "lat": 41.3, "lon": 64.5, "title": "...", "summary": "...", "fruit": "...", "fruitNote": "..." }],
  "verifiedFacts": ["..."]
}
Talab: dateHighlights 4 ta, birds 3 ta, foods 4 ta, fruits 4 ta (${monthName} oyiga mos), worldPins 6 ta ("860" O'zbekiston majburiy).`;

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
        normalized = normalizePayload(parsed);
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
      console.warn('Vercel Gemini synthesis fallback:', err instanceof Error ? err.message : String(err));
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }

  if (!normalized) {
    normalized = buildFallback(year, month, day, weather, otdEvents, uzHits, winterHits, birdHits);
  }

  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(200).json({
    cached: false,
    data: normalized,
    sources: Array.from(sourceMap.values()).slice(0, 10),
    fetchedAt: new Date().toISOString(),
  });
}
