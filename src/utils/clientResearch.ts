import { UZBEK_MONTHS_GENITIVE, type BirthDate, type YearChronicle } from '../data';
import type { BirthdayResearchResponse, CelebrityPhotoResult, CitationSource } from '../data/liveTypes';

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

async function fetchJsonSafe(url: string, timeoutMs = 4500): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchBirthdayResearchClientSide(
  birthDate: BirthDate,
  chronicle: YearChronicle
): Promise<BirthdayResearchResponse> {
  const { year, month, day } = birthDate;
  const monthName = UZBEK_MONTHS_GENITIVE[month - 1];
  const today = new Date();
  const targetYear = Math.min(year, today.getUTCFullYear());
  const startDate = `${targetYear - 1}-12-01`;
  const isLeap = targetYear % 4 === 0 && (targetYear % 100 !== 0 || targetYear % 400 === 0);
  const endDate = clampDateIso(targetYear, 2, isLeap ? 29 : 28);
  const bdayIso = clampDateIso(year, month, day);
  const isFutureBday = new Date(Date.UTC(year, month - 1, day)).getTime() > today.getTime() - 2 * 86400_000;

  const hasMeteoSupport = year >= 1940;
  const winterUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=41.31&longitude=69.28&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,snowfall_sum,precipitation_sum&timezone=Asia%2FTashkent`;
  const bdayUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=41.31&longitude=69.28&start_date=${bdayIso}&end_date=${bdayIso}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,snowfall_sum,precipitation_sum&timezone=Asia%2FTashkent`;
  const otdUrl = `https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${month}/${day}`;
  const uzSearchUrl = `https://uz.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    String(year)
  )}&srlimit=3&format=json&origin=*`;
  const enUzSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    `${year} Uzbekistan`
  )}&srlimit=3&format=json&origin=*`;
  const birdSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    `Bird of the Year ${year}`
  )}&srlimit=3&format=json&origin=*`;

  const [winterRaw, bdayRaw, otdRaw, uzRaw, enUzRaw, birdRaw] = await Promise.all([
    hasMeteoSupport ? fetchJsonSafe(winterUrl) : Promise.resolve(null),
    !hasMeteoSupport || isFutureBday ? Promise.resolve(null) : fetchJsonSafe(bdayUrl),
    fetchJsonSafe(otdUrl),
    fetchJsonSafe(uzSearchUrl),
    fetchJsonSafe(enUzSearchUrl),
    fetchJsonSafe(birdSearchUrl),
  ]);

  // Parse Open-Meteo winter snowfall & temperature
  let snowSum = 0;
  let snowyDays = 0;
  let precipSum = 0;
  let tempSum = 0;
  let tempCount = 0;
  let minTemp = Infinity;
  let maxTemp = -Infinity;
  let hasWeather = false;

  const wDaily = (winterRaw as { daily?: Record<string, Array<number | null>> } | null)?.daily;
  if (wDaily && Array.isArray(wDaily.temperature_2m_mean) && wDaily.temperature_2m_mean.length > 0) {
    hasWeather = true;
    for (let i = 0; i < wDaily.temperature_2m_mean.length; i += 1) {
      const tm = wDaily.temperature_2m_mean[i];
      const tmn = wDaily.temperature_2m_min?.[i];
      const tmx = wDaily.temperature_2m_max?.[i];
      const sn = wDaily.snowfall_sum?.[i] ?? 0;
      const pr = wDaily.precipitation_sum?.[i] ?? 0;
      if (typeof tm === 'number') {
        tempSum += tm;
        tempCount += 1;
      }
      if (typeof tmn === 'number' && tmn < minTemp) minTemp = tmn;
      if (typeof tmx === 'number' && tmx > maxTemp) maxTemp = tmx;
      if (typeof sn === 'number') {
        snowSum += sn;
        if (sn >= 0.5) snowyDays += 1;
      }
      if (typeof pr === 'number') precipSum += pr;
    }
  }

  const bDaily = (bdayRaw as { daily?: Record<string, Array<number | null>> } | null)?.daily;
  const pick0 = (arr?: Array<number | null>) =>
    Array.isArray(arr) && typeof arr[0] === 'number' ? Number(arr[0].toFixed(1)) : null;
  const bTempMean = pick0(bDaily?.temperature_2m_mean);
  const bTempMin = pick0(bDaily?.temperature_2m_min);
  const bTempMax = pick0(bDaily?.temperature_2m_max);

  const periodLabel = `${targetYear - 1}-dekabr – ${targetYear}-fevral`;
  const winterSnowCm = Number(snowSum.toFixed(1));
  const avgTempC = tempCount > 0 ? Number((tempSum / tempCount).toFixed(1)) : 0;
  const minTempC = Number.isFinite(minTemp) ? Number(minTemp.toFixed(1)) : 0;
  const maxTempC = Number.isFinite(maxTemp) ? Number(maxTemp.toFixed(1)) : 0;
  const precipitationMm = Number(precipSum.toFixed(1));

  // Parse Wikipedia On-This-Day
  const otdEvents = (
    ((otdRaw as { events?: Array<{ year?: number; text?: string; pages?: Array<{ title?: string; content_urls?: { desktop?: { page?: string } } }> }> } | null)
      ?.events ?? [])
      .filter((e) => e.text && typeof e.year === 'number')
  );
  const exactYear = otdEvents.filter((e) => e.year === year);
  const pickedOtd = [...exactYear, ...otdEvents.slice(-4)].slice(0, 4);

  const parseWikiSearch = (raw: unknown, lang: 'en' | 'uz') =>
    (((raw as { query?: { search?: Array<{ title?: string; snippet?: string }> } } | null)?.query?.search ?? []))
      .map((item) => ({
        title: (item.title || '').trim(),
        snippet: String(item.snippet || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220),
        url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent((item.title || '').replace(/\s+/g, '_'))}`,
      }))
      .filter((x) => x.title);

  const uzHits = parseWikiSearch(uzRaw, 'uz');
  const enUzHits = parseWikiSearch(enUzRaw, 'en');
  const birdHits = parseWikiSearch(birdRaw, 'en');

  const sources: CitationSource[] = [];
  if (hasWeather) {
    sources.push({
      title: `Open-Meteo ob-havo arxivi (${periodLabel})`,
      url: 'https://open-meteo.com/en/docs/historical-weather-api',
    });
  }
  sources.push({ title: `Wikipedia — ${year}-yil`, url: `https://en.wikipedia.org/wiki/${year}` });
  for (const h of uzHits.slice(0, 2)) sources.push({ title: `O‘zbekcha Vikipediya: ${h.title}`, url: h.url });
  for (const h of enUzHits.slice(0, 2)) sources.push({ title: `Wikipedia: ${h.title}`, url: h.url });
  for (const ev of pickedOtd.slice(0, 2)) {
    const pageUrl = ev.pages?.[0]?.content_urls?.desktop?.page;
    if (pageUrl) sources.push({ title: `Wikipedia (${ev.year}): ${ev.pages?.[0]?.title || ev.year}`, url: pageUrl });
  }

  const fruits =
    month <= 2
      ? [
          { name: 'Qishki olma', region: 'Namangan / Toshkent', variety: 'Golden', seasonNote: `${monthName} oyida omborlarda saqlangan asosiy meva.`, color: '#B5382A' },
          { name: 'Anor', region: 'Surxondaryo / Quva', variety: 'Qizil anor', seasonNote: 'Qishgi dasturxon ko‘rki bo‘lgan shirin meva.', color: '#8E2430' },
          { name: 'Apelsin va mandarin', region: 'Turkiya / Sitrus', variety: 'Klementin', seasonNote: 'Qish faslida eng ko‘p iste’mol qilingan sitrus meva.', color: '#E07A22' },
          { name: 'Mayiz va turshak', region: 'Samarqand / Buxoro', variety: 'Quritilgan uzum', seasonNote: 'Qishda eng mashhur tabiiy shirinlik.', color: '#6E4B3A' },
        ]
      : month <= 5
        ? [
            { name: 'Gilos', region: 'Farg‘ona / Toshkent', variety: 'Qora gilos', seasonNote: `${monthName} oyining ilk pishadigan sevimli mevasi.`, color: '#7D1E2E' },
            { name: 'Qulupnay', region: 'Toshkent viloyati', variety: 'Bahorgi', seasonNote: 'Bahorda bozorlarga birinchi bo‘lib chiqqan meva.', color: '#C63D3D' },
            { name: 'O‘rik', region: 'Isfara / Farg‘ona', variety: 'Subhoni', seasonNote: 'Bahorning oxirida pishib yetiladigan shirin meva.', color: '#E39A3B' },
            { name: 'Tut', region: 'O‘zbekiston bo‘ylab', variety: 'Oq va shoh tut', seasonNote: 'May oyining ramziy bog‘ mevasi.', color: '#4A2C4A' },
          ]
        : month <= 8
          ? [
              { name: 'Qovun', region: 'Mirzacho‘l / Xorazm', variety: 'Torpeda / Obi novvot', seasonNote: `${monthName} oyida eng shirin hosil davri.`, color: '#D4B14C' },
              { name: 'Tarvuz', region: 'Sirdaryo / Qashqadaryo', variety: 'Qizil tarvuz', seasonNote: 'Yozgi issiq kunlarda eng ko‘p yeyilgan meva.', color: '#C0392B' },
              { name: 'Shaftoli', region: 'Farg‘ona / Samarqand', variety: 'Anjir shaftoli', seasonNote: 'Yozda bog‘lardan yangi uzilgan shirin meva.', color: '#E68A5C' },
              { name: 'Uzum', region: 'Oltiariq / Parkent', variety: 'Kishmish', seasonNote: 'Yozning ikkinchi yarmida pishgan mashhur uzum.', color: '#5A7D3A' },
            ]
          : [
              { name: 'Anor', region: 'Quva / Surxondaryo', variety: 'Qora anor', seasonNote: `${monthName} oyida to‘liq pishib yetilgan kuzgi hosil.`, color: '#9E2A2B' },
              { name: 'Behi', region: 'Samarqand / Toshkent', variety: 'Samarqand behisi', seasonNote: 'Palov va murabbo uchun kuzning xushbo‘y mevasi.', color: '#C9A832' },
              { name: 'Xurmo', region: 'Surxondaryo / Qashqadaryo', variety: 'Korolyok', seasonNote: 'Kuzgi sovuq bilan yanada shirinlashadigan meva.', color: '#D97227' },
              { name: 'Kechki uzum', region: 'Buxoro / Samarqand', variety: 'Toyfi / Husayni', seasonNote: 'Qishga saqlash uchun terilgan kechki navlar.', color: '#633C70' },
            ];

  return {
    cached: false,
    data: {
      overview: hasWeather
        ? `${year}-yil ${day}-${monthName} uchun Open-Meteo va Wikipedia manbalaridan haqiqiy ma’lumotlar yig‘ildi. Toshkentda ${periodLabel} qish mavsumida ${winterSnowCm} sm qor yog‘gan${bTempMean !== null ? `, tug‘ilgan kuningizda esa harorat ${bTempMean}°C bo‘lgan` : ''}.`
        : `${year}-yil ${day}-${monthName} uchun Wikipedia va arxiv manbalaridan ma’lumotlar yig‘ildi.`,
      dateHighlights:
        pickedOtd.length > 0
          ? pickedOtd.map((ev) => ({
              date: `${day}-${monthName} ${ev.year}`,
              title: ev.pages?.[0]?.title || `${ev.year}-yil tarixiy voqeasi`,
              summary: (ev.text || '').slice(0, 260),
              region: ev.year === year ? `${year}-yil voqeasi` : 'Tarixda shu kunda',
            }))
          : chronicle.events.slice(0, 3).map((e) => ({
              date: e.date,
              title: e.title,
              summary: e.summary,
              region: 'Arxiv',
            })),
      birds:
        birdHits.length > 0
          ? birdHits.slice(0, 3).map((b) => ({
              name: b.title,
              scientificName: '',
              region: 'Jahon va O‘zbekiston',
              note: b.snippet || `${year}-yil tabiati va qush kuzatuvi.`,
            }))
          : [
              { name: 'Oq laylak', scientificName: 'Ciconia ciconia', region: 'O‘zbekiston', note: 'Tinchlik va bahor ramzi sifatida e’zozlanadigan qush.' },
              { name: 'Qirg‘ovul', scientificName: 'Phasianus colchicus', region: 'Zarafshon va Amudaryo vohalari', note: 'O‘zbekiston tabiatining noyob qushlaridan biri.' },
              { name: 'Burgut', scientificName: 'Aquila chrysaetos', region: 'Tog‘li hududlar', note: 'Baland tog‘ tizmalarida yashovchi yirik yirtqich qush.' },
            ],
      foods: [
        { name: 'Palov (Osh)', origin: 'O‘zbekiston', note: `${year}-yilda ham bayram va kundalik dasturxonning bosh taomi bo‘lgan.` },
        { name: 'Somsa', origin: 'O‘zbekiston', note: 'Tandir va pechda pishirilgan go‘shtli hamda mavsumiy somsa eng ommabop taomlardan.' },
        { name: 'Lag‘mon va manti', origin: 'O‘zbekiston', note: 'Oilaviy yig‘inlarda tez-tez tayyorlangan an’anaviy taomlar.' },
        { name: 'Pitssa va burger', origin: 'Jahon', note: `${year}-yillarda jahon miqyosida eng ko‘p iste’mol qilingan tezkor taomlar.` },
      ],
      winterSnow: {
        summary: hasWeather
          ? `Open-Meteo arxiviga ko‘ra, Toshkentda ${periodLabel} qish mavsumida jami ${winterSnowCm} sm qor yog‘gan (${snowyDays} kun qorli).${bTempMean !== null ? ` Tug‘ilgan kunda (${year}-${pad2(month)}-${pad2(day)}) o‘rtacha harorat ${bTempMean}°C (min ${bTempMin}°C, max ${bTempMax}°C) bo‘lgan.` : ''}`
          : year < 1940
            ? `Open-Meteo instrumental ob-havo arxivi 1940-yildan boshlanadi. Shu sababli ${year}-yil qishki qor miqdori bo‘yicha aniq o‘lchov mavjud emas, ammo tarixiy voqealar Wikipedia manbalaridan olindi.`
            : `${year}-yil qishki ob-havo ma’lumotlari hozircha mavjud emas.`,
        uzbekistanSnow: hasWeather
          ? `Toshkent (${periodLabel}): jami ${winterSnowCm} sm qor, ${snowyDays} kun qorli, jami yog‘ingarchilik ${precipitationMm} mm.`
          : year < 1940
            ? 'Instrumental arxiv 1940-yildan boshlanadi'
            : '—',
        worldRecord: `${year}-yilda shimoliy yarim sharda qishki sovuq havo oqimlari va qor bo‘ronlari kuzatilgan.`,
        avgTemp: hasWeather
          ? `O‘rtacha ${avgTempC}°C (eng past ${minTempC}°C, eng yuqori ${maxTempC}°C)`
          : '—',
      },
      fruits,
      worldPins: [
        {
          country: 'O‘zbekiston',
          isoNumeric: '860',
          lat: 41.3,
          lon: 64.5,
          title: enUzHits[0]?.title || `${year}-yil O‘zbekistonda`,
          summary: enUzHits[0]?.snippet || chronicle.leadEvent.title,
          fruit: fruits[0].name,
          fruitNote: fruits[0].seasonNote,
        },
        {
          country: 'AQSh',
          isoNumeric: '840',
          lat: 39.8,
          lon: -98.5,
          title: `${year}-yil Shimoliy Amerikada`,
          summary: pickedOtd[0]?.text?.slice(0, 180) || chronicle.events[0]?.summary || `${year}-yilgi jahon voqealari.`,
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
          fruitNote: 'Mavsumiy bog‘ mevalari.',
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
        ...(hasWeather
          ? [`Open-Meteo: Toshkentda ${periodLabel} davomida ${winterSnowCm} sm qor yog‘gan, eng past harorat ${minTempC}°C bo‘lgan.`]
          : []),
        ...enUzHits.slice(0, 2).map((h) => `${h.title}: ${h.snippet}`),
      ].slice(0, 4),
    },
    sources: sources.slice(0, 10),
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchCelebrityPhotoClientSide(name: string): Promise<CelebrityPhotoResult | null> {
  const clean = name.replace(/[“”"'()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (clean.length < 2) return null;

  const tryLang = async (lang: 'en' | 'uz'): Promise<CelebrityPhotoResult | null> => {
    const sum = (await fetchJsonSafe(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean.replace(/\s+/g, '_'))}`,
      5000
    )) as {
      type?: string;
      title?: string;
      description?: string;
      thumbnail?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    } | null;

    if (sum && sum.type !== 'disambiguation' && sum.thumbnail?.source) {
      return {
        name,
        imageUrl: sum.thumbnail.source,
        proxyUrl: sum.thumbnail.source,
        title: sum.title ?? null,
        description: sum.description ?? null,
        wikiUrl: sum.content_urls?.desktop?.page ?? null,
      };
    }

    const search = (await fetchJsonSafe(
      `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=1&namespace=0&format=json&origin=*`,
      5000
    )) as unknown[] | null;
    const hitTitle = Array.isArray(search?.[1]) && typeof search[1][0] === 'string' ? search[1][0] : null;
    if (!hitTitle) return null;

    const sum2 = (await fetchJsonSafe(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hitTitle.replace(/\s+/g, '_'))}`,
      5000
    )) as typeof sum;

    if (!sum2 || sum2.type === 'disambiguation') return null;
    return {
      name,
      imageUrl: sum2.thumbnail?.source ?? null,
      proxyUrl: sum2.thumbnail?.source ?? null,
      title: sum2.title ?? null,
      description: sum2.description ?? null,
      wikiUrl: sum2.content_urls?.desktop?.page ?? null,
    };
  };

  const en = await tryLang('en');
  if (en?.imageUrl) return en;
  const uz = await tryLang('uz');
  if (uz?.imageUrl) return uz;
  return en || uz;
}
