import { useState, useEffect } from 'react';
import { ExternalLink, Pause, Play, Download, Film } from 'lucide-react';
import type { YearChronicle } from '../data';
import { eraAudio } from '../utils/eraAudio';
import { downloadEraMusicWav } from '../utils/exportBundle';

interface CultureSectionProps {
  chronicle: YearChronicle;
  onOpenSlides?: () => void;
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

export function CultureSection({ chronicle, onOpenSlides }: CultureSectionProps) {
  const [screenTab, setScreenTab] = useState<ScreenTab>('barchasi');
  const [isPlaying, setIsPlaying] = useState(false);
  const [downloadingWav, setDownloadingWav] = useState(false);

  // Stop or restart mood preview cleanly when switching decades or unmounting
  useEffect(() => {
    if (isPlaying) {
      eraAudio.start(chronicle.decade.chords, chronicle.decade.tempoMs, chronicle.decade.decade);
    }
    return () => {
      eraAudio.stop();
    };
  }, [chronicle.decade.decade, chronicle.decade.chords, chronicle.decade.tempoMs, isPlaying]);

  const toggleMood = () => {
    if (isPlaying) {
      eraAudio.stop();
      setIsPlaying(false);
    } else {
      const ok = eraAudio.start(
        chronicle.decade.chords,
        chronicle.decade.tempoMs,
        chronicle.decade.decade
      );
      setIsPlaying(ok);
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

  const visibleScreen =
    screenTab === 'barchasi'
      ? chronicle.screen
      : chronicle.screen.filter((item) => item.type === screenTab);

  return (
    <section id="madaniyat" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <p className="text-xs font-mono text-ink-soft mb-2">03 · Musiqa va ekran</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Mashhur qo‘shiqlar, kino va seriallar
          </h2>
        </div>

        {/* Music & Vinyl with animated tonearm */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 mb-14 border-b border-rule items-center">
          <div className="lg:col-span-5 flex flex-col items-center sm:items-start">
            <div className="w-full max-w-[360px] bg-paper-alt border border-rule p-6 flex flex-col items-center text-center">
              <div className="relative w-64 h-56 flex items-center justify-center">
                {/* Turntable platter & spinning vinyl record */}
                <div
                  className={`relative w-48 h-48 -translate-x-3 rounded-full bg-ink border-4 border-rule-strong flex items-center justify-center shadow-sm ${
                    isPlaying ? 'animate-vinyl' : 'animate-vinyl-paused'
                  }`}
                  aria-hidden="true"
                >
                  <div className="absolute inset-3 rounded-full border border-paper-pure/15" />
                  <div className="absolute inset-7 rounded-full border border-paper-pure/12" />
                  <div className="absolute inset-11 rounded-full border border-paper-pure/15" />
                  <div className="absolute inset-15 rounded-full border border-paper-pure/10" />
                  <div className="w-16 h-16 rounded-full bg-lapis border-2 border-paper-pure/40 flex flex-col items-center justify-center text-paper-pure">
                    <span className="font-mono text-[10px] leading-none tabular-nums">
                      {chronicle.year}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-paper-pure mt-1.5" />
                  </div>
                </div>

                {/* Animated Tonearm (uchli ignali dastak) */}
                <div
                  className="pointer-events-none absolute top-2 right-2 w-24 h-48 origin-[76%_14%] transition-transform duration-700 ease-in-out"
                  style={{
                    transform: isPlaying ? 'rotate(24deg)' : 'rotate(-6deg)',
                  }}
                  aria-hidden="true"
                >
                  <svg width="96" height="192" viewBox="0 0 96 192" fill="none">
                    {/* Pivot base */}
                    <circle cx="72" cy="26" r="16" fill="#CFC9BC" stroke="#1A1918" strokeWidth="2" />
                    <circle cx="72" cy="26" r="7" fill="#1A1918" />
                    {/* Counterweight */}
                    <rect x="65" y="0" width="14" height="14" rx="2" fill="#4A4640" stroke="#1A1918" strokeWidth="1.5" />
                    {/* Curved metallic arm */}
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
                    {/* Headshell & cartridge */}
                    <g transform="translate(36 146) rotate(36)">
                      <rect x="0" y="0" width="12" height="22" rx="1.5" fill="#1B3B6F" stroke="#1A1918" strokeWidth="1.5" />
                      {/* Pointed stylus needle */}
                      <path d="M4 22 L6 31 L8 22 Z" fill="#C9B282" stroke="#1A1918" strokeWidth="1" />
                    </g>
                  </svg>
                </div>

                {/* Subtle glowing indicator when needle touches vinyl */}
                {isPlaying && (
                  <span
                    className="pointer-events-none absolute top-[116px] right-[86px] w-2.5 h-2.5 rounded-full bg-sky-gold/90 ring-4 ring-sky-gold/25 animate-pulse"
                    aria-hidden="true"
                  />
                )}
              </div>

              <p className="mt-2 text-xs font-mono text-ink-soft">
                {chronicle.decade.label} kayfiyati · {isPlaying ? 'Igna plastinkada' : 'Igna kutish holatida'}
              </p>
              <p className="mt-1 font-serif text-base font-semibold text-ink">
                {chronicle.decade.moodName}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Bas, iliq akkordlar, yumshoq melodiya va plastinka shitirlashi
              </p>

              <button
                type="button"
                onClick={toggleMood}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Ohangni to‘xtatish' : 'Davr ohangini tinglash'}</span>
              </button>

              <div className="mt-2.5 w-full flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleDownloadWav}
                  disabled={downloadingWav}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingWav ? 'Tayyorlanmoqda...' : 'WAV yuklash'}</span>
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
              {chronicle.songs.map((song, idx) => {
                const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
                  `${song.artist} ${song.title}`
                )}`;
                return (
                  <div
                    key={`${song.title}-${idx}`}
                    className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-mono text-sm text-lapis font-medium tabular-nums pt-0.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-soft mb-1">
                          <span>{song.origin}</span>
                          <span aria-hidden="true">·</span>
                          <span>{song.genre}</span>
                        </div>
                        <h4 className="font-serif text-xl font-semibold text-ink leading-snug">
                          {song.title}
                        </h4>
                        <p className="text-sm font-medium text-ink-muted mt-0.5">
                          {song.artist}
                        </p>
                        <p className="text-sm text-ink-soft mt-1.5 leading-relaxed">
                          {song.note}
                        </p>
                      </div>
                    </div>

                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-lapis hover:text-lapis-hover underline-offset-4 hover:underline whitespace-nowrap shrink-0 sm:mt-1 no-print"
                    >
                      <span>Tinglash</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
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
