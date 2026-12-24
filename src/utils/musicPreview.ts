export interface RealTrackPreview {
  query: string;
  previewUrl: string | null;
  artworkUrl: string | null;
  trackName: string;
  artistName: string;
  albumName: string | null;
  trackViewUrl: string | null;
  durationSec: number;
}

const previewCache = new Map<string, RealTrackPreview | null>();

const COMPOSER_TRANSLIT: Array<[RegExp, string]> = [
  [/\bbethoven\b/gi, 'Beethoven'],
  [/\bmotsart\b|\bmosart\b/gi, 'Mozart'],
  [/\bshubert\b/gi, 'Schubert'],
  [/\bshopen\b/gi, 'Chopin'],
  [/\bshuman\b/gi, 'Schumann'],
  [/\bchaykovskiy\b/gi, 'Tchaikovsky'],
  [/\braxmaninov\b/gi, 'Rachmaninoff'],
  [/\bmussorgskiy\b/gi, 'Mussorgsky'],
  [/\bprokofyev\b/gi, 'Prokofiev'],
  [/\bshostakovich\b/gi, 'Shostakovich'],
  [/\bstravinskiy\b/gi, 'Stravinsky'],
  [/\bvagner\b/gi, 'Wagner'],
  [/\bbrams\b/gi, 'Brahms'],
  [/\bmaler\b/gi, 'Mahler'],
  [/\bdvorjak\b|\bdvorak\b/gi, 'Dvorak'],
  [/\bshtraus\b/gi, 'Strauss'],
  [/\bverdi\b/gi, 'Verdi'],
  [/\bpuchchini\b/gi, 'Puccini'],
  [/\brossini\b/gi, 'Rossini'],
  [/\bbize\b/gi, 'Bizet'],
  [/\bdebussi\b/gi, 'Debussy'],
  [/\bravel\b/gi, 'Ravel'],
  [/\blist\b/gi, 'Liszt'],
  [/\bpaganini\b/gi, 'Paganini'],
  [/\bgri\b|\bgrieg\b/gi, 'Grieg'],
  [/\bbax\b/gi, 'Bach'],
  [/\bberlioz\b/gi, 'Berlioz'],
  [/\bmentelssohn\b|\bmendelson\b/gi, 'Mendelssohn'],
  [/\b(\d+)-simfoniya\b/gi, 'Symphony No $1'],
  [/\bsimfoniya\b/gi, 'Symphony'],
  [/\bkontsert\b|\bkonsert\b/gi, 'Concerto'],
  [/\bsanata\b|\bsonata\b/gi, 'Sonata'],
  [/\bvals\b/gi, 'Waltz'],
  [/\buvertyura\b/gi, 'Overture'],
  [/\bopera\b/gi, 'Opera'],
  [/\bprelyudiya\b/gi, 'Prelude'],
  [/\bnoktyurn\b/gi, 'Nocturne'],
  [/\betud\b|\betyud\b/gi, 'Etude'],
  [/\bbaleti\b|\bbalet\b/gi, 'Ballet'],
  [/\bfortepiano\b/gi, 'Piano'],
  [/\bskripka\b/gi, 'Violin'],
  [/\btort\s*fasl\b/gi, 'Four Seasons'],
  [/\boyi\s*nuri\b/gi, 'Moonlight'],
  [/\bshodlik\s*odasi\b/gi, 'Ode to Joy'],
  [/\bqahramonlik\b/gi, 'Eroica'],
  [/\btaqdir\b/gi, 'Fate'],
  [/\boqqush\s*koli\b/gi, 'Swan Lake'],
  [/\bshelkunchik\b/gi, 'Nutcracker'],
  [/\buyqudagi\s*gozal\b/gi, 'Sleeping Beauty'],
  [/\bkarmen\b/gi, 'Carmen'],
  [/\btraviata\b/gi, 'La Traviata'],
  [/\brigoletto\b/gi, 'Rigoletto'],
  [/\baida\b/gi, 'Aida'],
  [/\bbolero\b/gi, 'Bolero'],
  [/\bkvartet\b/gi, 'Quartet'],
];

export function normalizeMusicSearchQuery(raw: string): string {
  let q = raw
    .replace(/[«»“”"'()[\]]/g, ' ')
    .replace(/[:–—]/g, ' ')
    .replace(/‘|’|ʻ|ʼ/g, "'")
    .trim();

  for (const [pattern, replacement] of COMPOSER_TRANSLIT) {
    q = q.replace(pattern, replacement);
  }

  return q.replace(/\s+/g, ' ').trim();
}

export function splitMusicEntry(entry: string): { artist: string; title: string } {
  const colonIdx = entry.indexOf(':');
  if (colonIdx > 0 && colonIdx < entry.length - 1) {
    return {
      artist: entry.slice(0, colonIdx).trim(),
      title: entry.slice(colonIdx + 1).trim(),
    };
  }
  const dashIdx = entry.indexOf('—');
  if (dashIdx > 0 && dashIdx < entry.length - 1) {
    return {
      artist: entry.slice(0, dashIdx).trim(),
      title: entry.slice(dashIdx + 1).trim(),
    };
  }
  return { artist: '', title: entry.trim() };
}

interface ItunesResultItem {
  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  trackViewUrl?: string;
  trackTimeMillis?: number;
}

async function queryItunes(term: string, timeoutMs = 5500): Promise<ItunesResultItem | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=3`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: ItunesResultItem[] };
    const list = json.results ?? [];
    if (list.length === 0) return null;
    // Prefer an item that actually has a playable audio previewUrl
    return list.find((item) => Boolean(item.previewUrl)) ?? list[0];
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchRealTrackPreview(rawQuery: string): Promise<RealTrackPreview | null> {
  const clean = normalizeMusicSearchQuery(rawQuery);
  if (!clean || clean === '—' || clean === '-') return null;

  const cacheKey = clean.toLowerCase();
  if (previewCache.has(cacheKey)) {
    return previewCache.get(cacheKey) ?? null;
  }

  let hit = await queryItunes(clean);

  // If the full title had extra Uzbek words and returned no preview, try raw trimmed
  if (!hit?.previewUrl && clean !== rawQuery.trim()) {
    const alt = await queryItunes(rawQuery.replace(/[:–—]/g, ' ').trim());
    if (alt?.previewUrl) hit = alt;
    else if (!hit) hit = alt;
  }

  if (!hit) {
    previewCache.set(cacheKey, null);
    return null;
  }

  const art = hit.artworkUrl100
    ? hit.artworkUrl100.replace('100x100bb', '300x300bb')
    : hit.artworkUrl60 ?? null;

  const result: RealTrackPreview = {
    query: rawQuery,
    previewUrl: hit.previewUrl ?? null,
    artworkUrl: art,
    trackName: hit.trackName || rawQuery,
    artistName: hit.artistName || '',
    albumName: hit.collectionName ?? null,
    trackViewUrl: hit.trackViewUrl ?? null,
    durationSec: hit.trackTimeMillis ? Math.round(hit.trackTimeMillis / 1000) : 30,
  };

  previewCache.set(cacheKey, result);
  return result;
}
