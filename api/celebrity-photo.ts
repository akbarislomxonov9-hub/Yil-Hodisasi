import {
  fetchJsonWithTimeout,
  isAllowedImageUrl,
  isSafeHttpUrl,
  queryParam,
  sanitizeText,
  type ApiReq,
  type ApiRes,
} from './_shared.js';

interface WikiSummaryHit {
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  wikiUrl: string | null;
}

async function fetchWikiSummary(lang: 'en' | 'uz', title: string): Promise<WikiSummaryHit | null> {
  const safeTitle = encodeURIComponent(title.trim().replace(/\s+/g, '_'));
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${safeTitle}`;
  const json = (await fetchJsonWithTimeout(url, 5000)) as {
    type?: string;
    title?: string;
    description?: string;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  } | null;

  if (!json || json.type === 'disambiguation') return null;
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
}

async function searchWikiTitle(lang: 'en' | 'uz', query: string): Promise<string | null> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
    query.trim()
  )}&limit=1&namespace=0&format=json`;
  const data = (await fetchJsonWithTimeout(url, 5000)) as unknown[] | null;
  if (!data) return null;
  const titles = Array.isArray(data[1]) ? (data[1] as unknown[]) : [];
  return typeof titles[0] === 'string' && titles[0].trim() ? titles[0].trim() : null;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const rawName = sanitizeText(queryParam(req.query?.name), 100);
  if (!rawName || rawName.length < 2) {
    res.status(400).json({ error: 'Shaxs ismi kiritilmadi.' });
    return;
  }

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
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(200).json({
    name: rawName,
    imageUrl,
    proxyUrl: imageUrl ? `/api/image-proxy?url=${encodeURIComponent(imageUrl)}` : null,
    title: hit?.title ?? null,
    description: hit?.description ?? null,
    wikiUrl: hit?.wikiUrl ?? null,
  });
}
