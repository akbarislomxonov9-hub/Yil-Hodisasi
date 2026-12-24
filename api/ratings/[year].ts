import { MAX_YEAR, MIN_YEAR, queryParam, type ApiReq, type ApiRes } from '../_shared.js';

const memoryStore: Record<string, [number, number, number, number, number]> = {};

function summarize(year: number) {
  const bucket = memoryStore[String(year)] ?? [0, 0, 0, 0, 0];
  let count = 0;
  let weighted = 0;
  for (let i = 0; i < 5; i += 1) {
    count += bucket[i];
    weighted += bucket[i] * (i + 1);
  }
  let overallCount = 0;
  let overallWeighted = 0;
  for (const counts of Object.values(memoryStore)) {
    for (let i = 0; i < 5; i += 1) {
      overallCount += counts[i];
      overallWeighted += counts[i] * (i + 1);
    }
  }
  return {
    year,
    average: count > 0 ? Number((weighted / count).toFixed(2)) : 0,
    count,
    distribution: bucket,
    overallAverage: overallCount > 0 ? Number((overallWeighted / overallCount).toFixed(2)) : 0,
    overallCount,
  };
}

export default function handler(req: ApiReq, res: ApiRes): void {
  const year = Number(queryParam(req.query?.year));
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    res.status(400).json({ error: 'Yil 1800 dan 2026 gacha bo‘lishi kerak.' });
    return;
  }

  if (req.method === 'POST') {
    const parsedBody =
      typeof req.body === 'string'
        ? (() => {
            try {
              return JSON.parse(req.body) as { rating?: unknown };
            } catch {
              return null;
            }
          })()
        : (req.body as { rating?: unknown } | undefined);

    const rating = Number(parsedBody?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Baho 1 dan 5 gacha butun son bo‘lishi kerak.' });
      return;
    }
    const key = String(year);
    if (!memoryStore[key]) {
      memoryStore[key] = [0, 0, 0, 0, 0];
    }
    memoryStore[key][rating - 1] += 1;
    res.status(201).json(summarize(year));
    return;
  }

  res.status(200).json(summarize(year));
}
