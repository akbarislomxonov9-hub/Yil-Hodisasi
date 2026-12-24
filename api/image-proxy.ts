import {
  ALLOWED_IMAGE_TYPES,
  isAllowedImageUrl,
  queryParam,
  type ApiReq,
  type ApiRes,
} from './_shared.js';

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const rawUrl = queryParam(req.query?.url);
  if (!isAllowedImageUrl(rawUrl)) {
    res.status(400).json({ error: 'Ruxsat etilmagan rasm manbasi.' });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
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

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Rasm hajmi juda katta.' });
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.status(200).send(Buffer.from(arrayBuf));
  } catch {
    res.status(502).json({ error: 'Rasm serveriga ulanib bo‘lmadi.' });
  } finally {
    clearTimeout(timer);
  }
}
