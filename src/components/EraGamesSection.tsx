import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  ExternalLink,
  Gamepad2,
  Loader2,
  Play,
  Youtube,
} from 'lucide-react';
import {
  PLAYABLE_GAMES_META,
  getArchiveSearchUrl,
  getEraGamesInfo,
  getWikiFallbackUrl,
  getYouTubeSearchUrl,
  type FamousEraGame,
  type PlayableGameId,
} from '../data/eraGames';
import { getSolnomaFacts, isMeaningfulValue } from '../data/solnomaFacts';
import { fetchCelebrityPhotoClientSide } from '../utils/clientResearch';
import { PongGame } from './games/PongGame';
import { SnakeGame } from './games/SnakeGame';
import { BreakoutGame } from './games/BreakoutGame';
import { Game2048, MemoryGame } from './games/MemoryAnd2048';

interface EraGamesSectionProps {
  year: number;
}

interface RealGameSource {
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  extract: string | null;
  wikiUrl: string | null;
  loading: boolean;
}

const gamePreviewCache = new Map<string, Omit<RealGameSource, 'loading'>>();

function renderPlayable(id: PlayableGameId, active: boolean) {
  switch (id) {
    case 'pong':
      return <PongGame active={active} />;
    case 'snake':
      return <SnakeGame active={active} />;
    case 'breakout':
      return <BreakoutGame active={active} />;
    case 'memory':
      return <MemoryGame active={active} />;
    case 'g2048':
      return <Game2048 active={active} />;
  }
}

async function fetchRealGamePreview(wikiTitle: string): Promise<Omit<RealGameSource, 'loading'>> {
  const cached = gamePreviewCache.get(wikiTitle);
  if (cached) return cached;

  let imageUrl: string | null = null;
  let title: string | null = null;
  let description: string | null = null;
  let extract: string | null = null;
  let wikiUrl: string | null = null;

  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        type?: string;
        title?: string;
        description?: string;
        extract?: string;
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
        content_urls?: { desktop?: { page?: string } };
      };
      if (json.type !== 'disambiguation') {
        imageUrl = json.thumbnail?.source ?? json.originalimage?.source ?? null;
        title = json.title ?? null;
        description = json.description ?? null;
        extract = json.extract ?? null;
        wikiUrl = json.content_urls?.desktop?.page ?? null;
      }
    }
  } catch {
    // Fallback below
  }

  if (!imageUrl) {
    try {
      const apiRes = await fetch(
        `/api/celebrity-photo?name=${encodeURIComponent(wikiTitle.replace(/_/g, ' '))}`
      );
      if (apiRes.ok) {
        const hit = (await apiRes.json()) as {
          proxyUrl?: string | null;
          imageUrl?: string | null;
          title?: string | null;
          description?: string | null;
          wikiUrl?: string | null;
        };
        if (hit.imageUrl || hit.proxyUrl) {
          imageUrl = hit.proxyUrl ?? hit.imageUrl ?? null;
          title = title ?? hit.title ?? null;
          description = description ?? hit.description ?? null;
          wikiUrl = wikiUrl ?? hit.wikiUrl ?? null;
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (!imageUrl) {
    try {
      const fallbackHit = await fetchCelebrityPhotoClientSide(wikiTitle.replace(/_/g, ' '));
      if (fallbackHit) {
        imageUrl = fallbackHit.imageUrl ?? fallbackHit.proxyUrl ?? null;
        title = title ?? fallbackHit.title ?? null;
        description = description ?? fallbackHit.description ?? null;
        wikiUrl = wikiUrl ?? fallbackHit.wikiUrl ?? null;
      }
    } catch {
      // Ignore network errors cleanly
    }
  }

  const resolved: Omit<RealGameSource, 'loading'> = {
    imageUrl,
    title,
    description,
    extract,
    wikiUrl,
  };
  gamePreviewCache.set(wikiTitle, resolved);
  return resolved;
}

export function EraGamesSection({ year }: EraGamesSectionProps) {
  const eraInfo = useMemo(() => getEraGamesInfo(year), [year]);
  const csvFacts = useMemo(() => getSolnomaFacts(year), [year]);
  const csvGame = csvFacts && isMeaningfulValue(csvFacts.famousGame) ? csvFacts.famousGame : null;
  const [sourcesByTitle, setSourcesByTitle] = useState<Record<string, RealGameSource>>({});
  const [selectedTitle, setSelectedTitle] = useState<string>(eraInfo.games[0].title);
  const [stageMode, setStageMode] = useState<'preview' | 'play'>('preview');

  useEffect(() => {
    setSelectedTitle(eraInfo.games[0].title);
    setStageMode('preview');
  }, [eraInfo.games]);

  useEffect(() => {
    let cancelled = false;
    const initial: Record<string, RealGameSource> = {};
    for (const game of eraInfo.games) {
      const cached = gamePreviewCache.get(game.wikiTitle);
      initial[game.wikiTitle] = cached
        ? { ...cached, loading: false }
        : {
            imageUrl: null,
            title: null,
            description: null,
            extract: null,
            wikiUrl: null,
            loading: true,
          };
    }
    setSourcesByTitle((prev) => ({ ...prev, ...initial }));

    Promise.all(
      eraInfo.games.map(async (game) => {
        const data = await fetchRealGamePreview(game.wikiTitle);
        if (!cancelled) {
          setSourcesByTitle((prev) => ({
            ...prev,
            [game.wikiTitle]: { ...data, loading: false },
          }));
        }
      })
    );

    return () => {
      cancelled = true;
    };
  }, [eraInfo.games]);

  const activeGame: FamousEraGame =
    eraInfo.games.find((g) => g.title === selectedTitle) ?? eraInfo.games[0];
  const activeSource = sourcesByTitle[activeGame.wikiTitle];
  const wikiUrl = activeSource?.wikiUrl ?? getWikiFallbackUrl(activeGame.wikiTitle);
  const archiveUrl = getArchiveSearchUrl(activeGame.archiveQuery);
  const youtubeUrl = getYouTubeSearchUrl(activeGame.youtubeQuery);
  const playableMeta = PLAYABLE_GAMES_META[activeGame.playableId];

  return (
    <section id="oyinlar" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-ink-soft mb-2">
              Jonli o‘yinlar ko‘rinishi · {eraInfo.eraLabel}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {year}-yilda qaysi o‘yinlar mashhur bo‘lgan?
            </h2>
            <p className="mt-2 text-base text-ink-muted max-w-2xl">
              Huddi jonli dunyo xaritasi kabi doim ochiq ko‘rinish: o‘ngdagi o‘yinlardan birini tanlang — haqiqiy manbadagi surat, tavsif, Internet Archive va YouTube preview shu yerning o‘zida darhol ochiladi.
            </p>
          </div>
          {csvGame && (
            <div className="bg-paper-warm border border-lapis/40 px-4 py-3 shrink-0">
              <p className="text-[10px] font-mono text-lapis uppercase">
                {year}-yil pasporti · Taniqli o‘yin
              </p>
              <p className="font-serif text-base font-bold text-ink mt-0.5">{csvGame}</p>
            </div>
          )}
        </div>

        {/* Always-open Live Preview Layout mirroring WorldMapSection */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT: Always-open Live Preview Stage (dark museum display matching World Map) */}
          <div className="lg:col-span-8 bg-sky-deep text-sky-ink border border-rule-strong flex flex-col overflow-hidden">
            {/* Stage header & mode tabs */}
            <div className="px-5 py-3.5 border-b border-sky-ink/15 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-sky-gold">
                <Gamepad2 className="w-4 h-4" />
                <span>Live Preview · {activeGame.year}-yil · {activeGame.platform}</span>
              </div>

              <div className="flex items-center gap-1.5 no-print">
                <button
                  type="button"
                  onClick={() => setStageMode('preview')}
                  className={`px-3 py-1 text-[11px] font-mono border transition-colors cursor-pointer ${
                    stageMode === 'preview'
                      ? 'bg-sky-gold text-sky-deep border-sky-gold font-semibold'
                      : 'border-sky-ink/25 text-sky-ink/80 hover:border-sky-gold'
                  }`}
                >
                  Manba Preview
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('play')}
                  className={`px-3 py-1 text-[11px] font-mono border transition-colors cursor-pointer ${
                    stageMode === 'play'
                      ? 'bg-sky-gold text-sky-deep border-sky-gold font-semibold'
                      : 'border-sky-ink/25 text-sky-ink/80 hover:border-sky-gold'
                  }`}
                >
                  O‘ynab ko‘rish
                </button>
              </div>
            </div>

            {stageMode === 'preview' ? (
              <div className="flex-1 flex flex-col">
                <div className="relative aspect-[16/9] bg-ink overflow-hidden">
                  {activeSource?.loading ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-sky-ink/75">
                      <Loader2 className="w-6 h-6 animate-spin text-sky-gold" />
                      <span className="text-xs font-mono">Haqiqiy manbadan yuklanmoqda...</span>
                    </div>
                  ) : activeSource?.imageUrl ? (
                    <img
                      src={activeSource.imageUrl}
                      alt={activeGame.title}
                      className="w-full h-full object-cover object-center transition-opacity duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-sky-ink/70">
                      <Gamepad2 className="w-12 h-12 text-sky-gold" />
                      <span className="text-sm font-mono">{activeGame.title}</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-sky-deep via-sky-deep/20 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <p className="text-xs font-mono text-sky-gold mb-1">
                      {activeGame.genre} · {activeSource?.description ?? activeGame.platform}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold text-sky-ink">
                      {activeGame.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <p className="text-sm text-sky-ink/90 leading-relaxed">
                      {activeGame.note}
                    </p>
                    {activeSource?.extract && (
                      <p className="text-xs text-sky-ink/70 leading-relaxed border-l-2 border-sky-gold/60 pl-3 line-clamp-3">
                        {activeSource.extract}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-sky-ink/15 grid grid-cols-1 sm:grid-cols-3 gap-2.5 no-print">
                    <a
                      href={wikiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium bg-sky-gold text-sky-deep hover:opacity-95 transition-opacity"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Vikipediya</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={archiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium border border-sky-gold/50 text-sky-gold hover:bg-sky-surface transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Internet Archive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium border border-sky-ink/30 text-sky-ink hover:bg-sky-surface transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>YouTube Video</span>
                      <Youtube className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div className="mb-3">
                  <p className="text-[11px] font-mono text-sky-gold">{playableMeta.yearTag}</p>
                  <h3 className="font-serif text-xl font-bold text-sky-ink">
                    {playableMeta.title}
                  </h3>
                </div>
                {renderPlayable(activeGame.playableId, stageMode === 'play')}
                <p className="mt-3 text-xs font-mono text-sky-ink/65">{playableMeta.controls}</p>
              </div>
            )}
          </div>

          {/* RIGHT: Interactive Game Selector List (like Map Pins list) */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            {eraInfo.games.map((game) => {
              const source = sourcesByTitle[game.wikiTitle];
              const isSelected = game.title === activeGame.title;
              return (
                <button
                  key={`${game.title}-${game.year}`}
                  type="button"
                  onClick={() => {
                    setSelectedTitle(game.title);
                    setStageMode('preview');
                  }}
                  className={`w-full text-left border p-3.5 transition-colors cursor-pointer flex items-center gap-3.5 ${
                    isSelected
                      ? 'bg-paper-pure border-2 border-lapis shadow-xs'
                      : 'bg-paper-pure border-rule hover:border-ink/40'
                  }`}
                >
                  <div className="w-20 h-14 shrink-0 bg-sky-deep overflow-hidden border border-rule">
                    {source?.loading ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-gold" />
                      </div>
                    ) : source?.imageUrl ? (
                      <img
                        src={source.imageUrl}
                        alt={game.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Gamepad2 className="w-5 h-5 text-sky-gold" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-mono text-lapis tabular-nums">
                      {game.year}-yil · {game.genre}
                    </p>
                    <p className="font-serif text-base font-bold text-ink truncate">
                      {game.title}
                    </p>
                    <p className="text-[11px] text-ink-soft truncate">{game.platform}</p>
                  </div>
                </button>
              );
            })}

            <div className="mt-auto bg-paper-warm border border-rule p-4 text-xs text-ink-muted leading-relaxed">
              <p className="font-mono text-[11px] text-lapis mb-1">Haqiqiy manba eslatmasi</p>
              <p>
                Yuqoridagi o‘yin suratlari va ma’lumotlari to‘g‘ridan-to‘g‘ri Vikipediyadan olinadi. Asl o‘yinni Internet Archive’da, gameplay videosini esa YouTube’da ochishingiz mumkin.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
