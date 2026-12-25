import { useState, useEffect, useMemo, useRef } from 'react';
import { ExternalLink, Pause, Play, Download, Film, Volume2, Loader2, Music2 } from 'lucide-react';
import type { YearChronicle } from '../data';
import { getSolnomaFacts, isMeaningfulValue } from '../data/solnomaFacts';
import { eraAudio } from '../utils/eraAudio';
import { downloadEraMusicWav } from '../utils/exportBundle';
import {
  fetchRealTrackPreview,
  splitMusicEntry,
  type RealTrackPreview,
} from '../utils/musicPreview';

interface CultureSectionProps {
  chronicle: YearChronicle;
  onOpenSlides?: () => void;
}

interface PlayableSongCard {
  key: string;
  origin: string;
  genre: string;
  title: string;
  artist: string;
  note: string;
  searchQuery: string;
  isFromCsv?: boolean;
}

type ScreenTab = 'barchasi' | 'film' | 'serial' | 'ozbek';

const SCREEN_TABS: { key: ScreenTab; label: string }[] = [
  { key: 'barchasi', label: 'Barchasi' },
  { key: 'film', label: 'Filmlar' },
  { key: 'serial', label: 'Seriallar' },
  { key: 'ozbek', label: 'O‘zbek kinosi' },
];

const SCREEN_TYPE_LABEL: Record<'film' | 'serial' | 'ozbek', string> = {
  film: 'Badiiy film',
  serial: 'Teleserial',
  ozbek: 'O‘zbek kinosi',
};

function EqualizerBars({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-[2px] h-3 ${className}`} aria-hidden="true">
      <span className="w-[2.5px] h-full bg-current origin-bottom animate-eq-1" />
      <span className="w-[2.5px] h-full bg-current origin-bottom animate-eq-2" />
      <span className="w-[2.5px] h-full bg-current origin-bottom animate-eq-3" />
      <span className="w-[2.5px] h-full bg-current origin-bottom animate-eq-4" />
    </span>
  );
}

export function CultureSection({ chronicle, onOpenSlides }: CultureSectionProps) {
  const [screenTab, setScreenTab] = useState<ScreenTab>('barchasi');
  const [isMoodPlaying, setIsMoodPlaying] = useState(false);
  const [downloadingWav, setDownloadingWav] = useState(false);

  // Real internet music previews (iTunes Search API)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previews, setPreviews] = useState<Record<string, RealTrackPreview | null>>({});
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});
  const [activeTrackKey, setActiveTrackKey] = useState<string | null>(null);
  const [isTrackPlaying, setIsTrackPlaying] = useState(false);
  const [trackTime, setTrackTime] = useState(0);
  const [trackDuration, setTrackDuration] = useState(30);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const csvFacts = useMemo(() => getSolnomaFacts(chronicle.year), [chronicle.year]);

  const songCards = useMemo<PlayableSongCard[]>(() => {
    const items: PlayableSongCard[] = [];
    const seenTitles = new Set<string>();

    if (csvFacts && isMeaningfulValue(csvFacts.famousMusic)) {
      const parsed = splitMusicEntry(csvFacts.famousMusic);
      const norm = parsed.title.toLowerCase();
      seenTitles.add(norm);
      items.push({
        key: `csv-${chronicle.year}`,
        origin: `${chronicle.year}-yil pasporti`,
        genre: 'Asosiy asar',
        title: parsed.title || csvFacts.famousMusic,
        artist: parsed.artist || 'Mashhur ijrochi',
        note: `${chronicle.year}-yil solnomasida qayd etilgan taniqli musiqiy asar — internetdan haqiqiy audio namuna bilan tinglang.`,
        searchQuery: csvFacts.famousMusic,
        isFromCsv: true,
      });
    }

    chronicle.songs.forEach((song, idx) => {
      const norm = song.title.toLowerCase();
      if (seenTitles.has(norm)) return;
      seenTitles.add(norm);
      items.push({
        key: `song-${chronicle.year}-${idx}`,
        origin: song.origin,
        genre: song.genre,
        title: song.title,
        artist: song.artist,
        note: song.note,
        searchQuery: `${song.artist} ${song.title}`,
      });
    });

    return items;
  }, [chronicle.year, chronicle.songs, csvFacts]);

  // Stop audio cleanly when year changes or unmounts
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setActiveTrackKey(null);
    setIsTrackPlaying(false);
    setTrackTime(0);
    setAudioNotice(null);
  }, [chronicle.year]);

  // Fetch real iTunes audio previews + cover art for all songs of the selected year
  useEffect(() => {
    let cancelled = false;
    const nextLoading: Record<string, boolean> = {};
    for (const card of songCards) {
      nextLoading[card.key] = true;
    }
    setLoadingKeys(nextLoading);

    Promise.all(
      songCards.map(async (card) => {
        const hit = await fetchRealTrackPreview(card.searchQuery, {
          artist: card.artist,
          title: card.title,
        });
        if (!cancelled) {
          setPreviews((prev) => ({ ...prev, [card.key]: hit }));
          setLoadingKeys((prev) => ({ ...prev, [card.key]: false }));
        }
      })
    );

    return () => {
      cancelled = true;
    };
  }, [songCards]);

  // Manage synthesized eraAudio lifecycle
  useEffect(() => {
    if (isMoodPlaying && !isTrackPlaying) {
      eraAudio.start(chronicle.decade.chords, chronicle.decade.tempoMs, chronicle.decade.decade);
    }
    return () => {
      eraAudio.stop();
    };
  }, [chronicle.decade.decade, chronicle.decade.chords, chronicle.decade.tempoMs, isMoodPlaying, isTrackPlaying]);

  // Clean up HTMLAudioElement on unmount
  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) el.pause();
    };
  }, []);

  const stopRealTrack = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsTrackPlaying(false);
  };

  const toggleMood = () => {
    setAudioNotice(null);
    if (isMoodPlaying) {
      eraAudio.stop();
      setIsMoodPlaying(false);
    } else {
      stopRealTrack();
      setActiveTrackKey(null);
      const ok = eraAudio.start(
        chronicle.decade.chords,
        chronicle.decade.tempoMs,
        chronicle.decade.decade
      );
      setIsMoodPlaying(ok);
    }
  };

  const handleToggleSong = async (card: PlayableSongCard) => {
    setAudioNotice(null);
    const el = audioRef.current;

    // Toggle off if already playing this track
    if (activeTrackKey === card.key && isTrackPlaying) {
      stopRealTrack();
      return;
    }

    // Stop synthesized mood audio before playing real track
    if (isMoodPlaying) {
      eraAudio.stop();
      setIsMoodPlaying(false);
    }

    let preview = previews[card.key];
    if (preview === undefined) {
      setLoadingKeys((prev) => ({ ...prev, [card.key]: true }));
      preview = await fetchRealTrackPreview(card.searchQuery, {
        artist: card.artist,
        title: card.title,
      });
      setPreviews((prev) => ({ ...prev, [card.key]: preview ?? null }));
      setLoadingKeys((prev) => ({ ...prev, [card.key]: false }));
    }

    if (!preview?.previewUrl || !el) {
      setActiveTrackKey(card.key);
      setAudioNotice('Ushbu asar uchun to‘g‘ridan-to‘g‘ri audio namuna topilmadi — YouTube tugmasi orqali tinglashingiz yoki davr ohangini yoqishingiz mumkin.');
      return;
    }

    try {
      if (activeTrackKey !== card.key || el.src !== preview.previewUrl) {
        el.src = preview.previewUrl;
        el.currentTime = 0;
        setTrackTime(0);
      }
      setActiveTrackKey(card.key);
      await el.play();
      setIsTrackPlaying(true);
    } catch {
      setIsTrackPlaying(false);
      setAudioNotice('Brauzer audioni blokladi — qayta bosib ko‘ring yoki YouTube havolasini oching.');
    }
  };

  const handleDownloadWav = async () => {
    setDownloadingWav(true);
    try {
      await downloadEraMusicWav(chronicle);
    } finally {
      setDownloadingWav(false);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || !trackDuration || !Number.isFinite(trackDuration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * trackDuration;
    setTrackTime(el.currentTime);
  };

  const activeCard = activeTrackKey ? songCards.find((c) => c.key === activeTrackKey) ?? null : null;
  const activePreview = activeTrackKey ? previews[activeTrackKey] ?? null : null;
  const isVinylSpinning = isMoodPlaying || isTrackPlaying;
  const vinylCover = activePreview?.artworkUrl ?? songCards.map((c) => previews[c.key]?.artworkUrl).find(Boolean) ?? null;

  const visibleScreen =
    screenTab === 'barchasi'
      ? chronicle.screen
      : chronicle.screen.filter((item) => item.type === screenTab);

  const progressPct = trackDuration > 0 ? Math.min(100, (trackTime / trackDuration) * 100) : 0;

  return (
    <section id="madaniyat" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      {/* Hidden shared HTML5 audio player for real 30-second internet track previews */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setTrackTime(el.currentTime || 0);
          if (el.duration && Number.isFinite(el.duration)) setTrackDuration(el.duration);
        }}
        onEnded={() => {
          setIsTrackPlaying(false);
          setTrackTime(0);
        }}
        onPause={() => setIsTrackPlaying(false)}
        onPlay={() => setIsTrackPlaying(true)}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <p className="text-xs font-mono text-ink-soft mb-2">03 · Musiqa va ekran</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Mashhur qo‘shiqlar, kino va seriallar
          </h2>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl">
            Qo‘shiq yonidagi <strong className="text-ink">“Tinglash”</strong> tugmasini bosing — haqiqiy audio namuna internetdan to‘g‘ridan-to‘g‘ri plastinkada yangraydi.
          </p>
        </div>

        {/* Music & Vinyl with animated tonearm */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 mb-14 border-b border-rule items-start">
          <div className="lg:col-span-5 flex flex-col items-center sm:items-start lg:sticky lg:top-20">
            <div className="w-full max-w-[360px] bg-paper-alt border border-rule p-6 flex flex-col items-center text-center">
              <div className="relative w-64 h-56 flex items-center justify-center">
                {/* Ambient golden pulse ring when spinning */}
                {isVinylSpinning && (
                  <div
                    className="pointer-events-none absolute w-48 h-48 -translate-x-3 rounded-full border border-sky-gold/60 animate-ring-pulse"
                    aria-hidden="true"
                  />
                )}

                {/* Turntable platter & spinning vinyl record */}
                <div
                  className={`relative w-48 h-48 -translate-x-3 rounded-full bg-ink border-4 border-rule-strong flex items-center justify-center shadow-md overflow-hidden transition-shadow duration-500 ${
                    isVinylSpinning ? 'animate-vinyl shadow-sky-gold/25 shadow-xl' : 'animate-vinyl-paused'
                  }`}
                  aria-hidden="true"
                >
                  {/* Specular light sheen across grooves */}
                  <div
                    className={`pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,255,255,0.16)_38deg,transparent_82deg,transparent_180deg,rgba(201,178,130,0.14)_220deg,transparent_265deg)] ${
                      isVinylSpinning ? 'animate-vinyl-sheen' : 'opacity-20'
                    }`}
                  />
                  <div className="absolute inset-3 rounded-full border border-paper-pure/15" />
                  <div className="absolute inset-7 rounded-full border border-paper-pure/12" />
                  <div className="absolute inset-11 rounded-full border border-paper-pure/15" />
                  <div className="absolute inset-15 rounded-full border border-paper-pure/10" />
                  <div className="relative w-18 h-18 rounded-full bg-lapis border-2 border-paper-pure/40 flex flex-col items-center justify-center text-paper-pure overflow-hidden">
                    {vinylCover ? (
                      <img
                        src={vinylCover}
                        alt=""
                        className="w-full h-full object-cover opacity-90"
                      />
                    ) : (
                      <span className="font-mono text-[10px] leading-none tabular-nums">
                        {chronicle.year}
                      </span>
                    )}
                    <span className="absolute w-3 h-3 rounded-full bg-paper-pure border border-ink/60" />
                  </div>
                </div>

                {/* Animated Tonearm (uchli ignali dastak) */}
                <div
                  className="pointer-events-none absolute top-2 right-2 w-24 h-48 origin-[76%_14%] transition-transform duration-800 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    transform: isVinylSpinning ? 'rotate(24deg)' : 'rotate(-6deg)',
                  }}
                  aria-hidden="true"
                >
                  <svg width="96" height="192" viewBox="0 0 96 192" fill="none">
                    <circle cx="72" cy="26" r="16" fill="#CFC9BC" stroke="#1A1918" strokeWidth="2" />
                    <circle cx="72" cy="26" r="7" fill="#1A1918" />
                    <rect x="65" y="0" width="14" height="14" rx="2" fill="#4A4640" stroke="#1A1918" strokeWidth="1.5" />
                    <path
                      d="M72 32 L72 96 Q72 114 58 130 L42 148"
                      stroke="#E6E1D6"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M72 32 L72 96 Q72 114 58 130 L42 148"
                      stroke="#1A1918"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <g transform="translate(36 146) rotate(36)">
                      <rect x="0" y="0" width="12" height="22" rx="1.5" fill="#1B3B6F" stroke="#1A1918" strokeWidth="1.5" />
                      <path d="M4 22 L6 31 L8 22 Z" fill="#C9B282" stroke="#1A1918" strokeWidth="1" />
                    </g>
                  </svg>
                </div>

                {isVinylSpinning && (
                  <span
                    className="pointer-events-none absolute top-[116px] right-[86px] w-2.5 h-2.5 rounded-full bg-sky-gold/90 ring-4 ring-sky-gold/25 animate-pulse"
                    aria-hidden="true"
                  />
                )}
              </div>

              <p className="mt-2 inline-flex items-center justify-center gap-2 text-xs font-mono text-ink-soft">
                {isVinylSpinning && <EqualizerBars className="text-lapis" />}
                <span>
                  {isTrackPlaying
                    ? 'Haqiqiy audio yangramoqda'
                    : isMoodPlaying
                      ? `${chronicle.decade.label} kayfiyati · Igna plastinkada`
                      : `${chronicle.year}-yil · Igna kutish holatida`}
                </span>
              </p>

              <p className="mt-1 font-serif text-base font-semibold text-ink line-clamp-1">
                {activeCard && activePreview
                  ? activePreview.trackName
                  : chronicle.decade.moodName}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted line-clamp-1">
                {activeCard && activePreview
                  ? activePreview.artistName || activeCard.artist
                  : 'Bas, iliq akkordlar yoki asl qo‘shiq namunasi'}
              </p>
              {activeCard && activePreview?.albumName && (
                <p className="mt-0.5 text-[10px] font-mono text-ink-soft line-clamp-1">
                  {activePreview.albumName}
                </p>
              )}

              {/* Interactive seekable progress bar when a real preview is loaded */}
              {activeCard && activePreview?.previewUrl && (
                <div className="mt-3 w-full">
                  <div
                    role="slider"
                    aria-label="Audio ijro vaqtini o‘zgartirish"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(trackDuration)}
                    aria-valuenow={Math.round(trackTime)}
                    tabIndex={0}
                    onClick={handleSeek}
                    className="group relative w-full h-2.5 flex items-center cursor-pointer"
                  >
                    <div className="w-full h-1.5 bg-paper border border-rule overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-lapis to-[#C99B32] transition-all duration-150 relative"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <span
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-lapis border border-paper-pure shadow-xs transition-transform group-hover:scale-125"
                      style={{ left: `${progressPct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-ink-soft tabular-nums">
                    <span>{`0:${String(Math.floor(trackTime)).padStart(2, '0')}`}</span>
                    <span>{`0:${String(Math.floor(trackDuration)).padStart(2, '0')}`}</span>
                  </div>
                </div>
              )}

              {audioNotice && (
                <p className="mt-2 text-[11px] text-crimson leading-snug">
                  {audioNotice}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isTrackPlaying) {
                    stopRealTrack();
                  } else {
                    toggleMood();
                  }
                }}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
              >
                {isVinylSpinning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>
                  {isTrackPlaying
                    ? 'Qo‘shiqni to‘xtatish'
                    : isMoodPlaying
                      ? 'Ohangni to‘xtatish'
                      : 'Davr ohangini tinglash'}
                </span>
              </button>

              <div className="mt-2.5 w-full flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleDownloadWav}
                  disabled={downloadingWav}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingWav ? 'Tayyor...' : 'WAV yuklash'}</span>
                </button>
                {onOpenSlides && (
                  <button
                    type="button"
                    onClick={onOpenSlides}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Video slayd</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <h3 className="font-serif text-2xl font-bold text-ink mb-6">
              {chronicle.year}-yilning eng mashhur qo‘shiqlari
            </h3>
            <div className="divide-y divide-rule border-t border-b border-rule">
              {songCards.map((song, idx) => {
                const preview = previews[song.key];
                const isLoading = Boolean(loadingKeys[song.key]);
                const isThisPlaying = activeTrackKey === song.key && isTrackPlaying;
                const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
                  song.searchQuery
                )}`;

                return (
                  <div
                    key={song.key}
                    className={`py-5 px-3 -mx-3 transition-all duration-300 border-l-2 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                      isThisPlaying
                        ? 'bg-paper-alt border-lapis shadow-xs'
                        : 'border-transparent hover:bg-paper-alt/40'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="relative w-12 h-12 shrink-0 bg-ink border border-rule overflow-hidden flex items-center justify-center text-sky-gold">
                        {preview?.artworkUrl ? (
                          <img
                            src={preview.artworkUrl}
                            alt={song.title}
                            loading="lazy"
                            className={`w-full h-full object-cover transition-transform duration-500 ${
                              isThisPlaying ? 'scale-105' : ''
                            }`}
                          />
                        ) : (
                          <Music2 className="w-5 h-5 opacity-80" />
                        )}
                        {isThisPlaying && (
                          <span className="absolute inset-0 bg-sky-deep/45 flex items-center justify-center text-sky-gold">
                            <EqualizerBars />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-soft mb-1">
                          <span className="text-lapis font-semibold tabular-nums">0{idx + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span className={song.isFromCsv ? 'text-lapis font-medium' : ''}>
                            {song.origin}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{song.genre}</span>
                        </div>
                        <h4 className="font-serif text-xl font-semibold text-ink leading-snug">
                          {song.title}
                        </h4>
                        <p className="text-sm font-medium text-ink-muted mt-0.5">
                          {song.artist}
                        </p>
                        {preview && (
                          <p className="text-[11px] font-mono text-lapis mt-1 line-clamp-1">
                            Ijro: {preview.trackName}
                            {preview.artistName ? ` — ${preview.artistName}` : ''}
                          </p>
                        )}
                        <p className="text-sm text-ink-soft mt-1.5 leading-relaxed">
                          {song.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 sm:mt-1 no-print">
                      <button
                        type="button"
                        onClick={() => void handleToggleSong(song)}
                        disabled={isLoading && !preview}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                          isThisPlaying
                            ? 'bg-sky-deep text-sky-gold border border-sky-gold/60'
                            : preview?.previewUrl
                              ? 'bg-lapis text-paper-pure hover:bg-lapis-hover'
                              : 'border border-rule bg-paper-pure text-ink hover:bg-paper-alt'
                        }`}
                      >
                        {isLoading && !preview ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isThisPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isLoading && !preview
                            ? 'Izlanmoqda...'
                            : isThisPlaying
                              ? 'To‘xtatish'
                              : preview?.previewUrl
                                ? 'Tinglash (30s)'
                                : 'Sinash'}
                        </span>
                      </button>

                      <div className="flex items-center gap-3">
                        {preview?.trackViewUrl && (
                          <a
                            href={preview.trackViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-soft hover:text-lapis"
                          >
                            <span>Apple</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <a
                          href={ytUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-lapis hover:underline"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Movies & Series */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
              Ekranlarni zabt etgan kino va seriallar
            </h3>

            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-paper-alt border border-rule no-print"
              role="tablist"
              aria-label="Kino va serial turi"
            >
              {SCREEN_TABS.map((tab) => {
                const active = screenTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScreenTab(tab.key)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-paper-pure text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {visibleScreen.map((item, idx) => (
              <article
                key={`${item.title}-${idx}`}
                className="bg-paper-pure border border-rule p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-ink-soft mb-3">
                    <span className="text-lapis font-medium">
                      {SCREEN_TYPE_LABEL[item.type]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.genre}</span>
                  </div>
                  <h4 className="font-serif text-xl font-bold text-ink leading-snug mb-2">
                    {item.title}
                  </h4>
                  <p className="text-xs text-ink-soft mb-4">
                    Muallif / rejissyor: {item.creator}
                  </p>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {item.note}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-rule flex items-center justify-between text-xs font-mono text-ink-soft tabular-nums">
                  <span>Premyera: {chronicle.year}</span>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(
                      `${item.title} ${chronicle.year} ${item.type === 'serial' ? 'serial' : 'film'}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-sans font-medium text-lapis hover:underline no-print"
                  >
                    <span>Batafsil</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
