import { useState } from 'react';
import type { EventCategory, YearChronicle } from '../data';
import { ArchiveImage } from './ArchiveImage';

interface EventsSectionProps {
  chronicle: YearChronicle;
}

const CATEGORY_LABELS: Record<EventCategory | 'barchasi', string> = {
  barchasi: 'Barchasi',
  jahon: 'Jahon',
  ozbekiston: 'O‘zbekiston',
  fan: 'Fan va texnika',
  sport: 'Sport',
};

const FILTER_ORDER: (EventCategory | 'barchasi')[] = [
  'barchasi',
  'ozbekiston',
  'jahon',
  'fan',
  'sport',
];

export function EventsSection({ chronicle }: EventsSectionProps) {
  const [filter, setFilter] = useState<EventCategory | 'barchasi'>('barchasi');

  const allSecondary = chronicle.events;
  const filtered =
    filter === 'barchasi'
      ? allSecondary
      : allSecondary.filter((item) => item.category === filter);

  const leadMatches = filter === 'barchasi' || chronicle.leadEvent.category === filter;

  return (
    <section id="hodisalar" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-mono text-ink-soft mb-2">01 · Tarixiy xronika</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {chronicle.year}-yilning asosiy hodisalari
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-paper-alt border border-rule no-print"
            role="tablist"
            aria-label="Hodisalarni saralash"
          >
            {FILTER_ORDER.map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-paper-pure text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {CATEGORY_LABELS[key]}
                </button>
              );
            })}
          </div>
        </div>

        {leadMatches && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 mb-10 border-b border-rule items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <div className="aspect-[16/9] border border-rule bg-paper-alt">
                <ArchiveImage
                  src={chronicle.decade.image}
                  alt={chronicle.decade.imageCaption}
                  fallbackTitle={`${chronicle.year}-yil davr surati`}
                  className="w-full h-full"
                />
              </div>
              <p className="mt-2 text-xs font-serif italic text-ink-soft">
                {chronicle.decade.imageCaption}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs text-ink-soft font-mono mb-3">
                <span className="text-lapis font-medium">Bosh voqea</span>
                <span aria-hidden="true">·</span>
                <span>{CATEGORY_LABELS[chronicle.leadEvent.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{chronicle.leadEvent.date}</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink leading-snug mb-4">
                {chronicle.leadEvent.title}
              </h3>
              <p className="text-base text-ink-muted leading-[1.75] first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:text-ink first-letter:float-left first-letter:mr-3 first-letter:leading-[0.88] first-letter:mt-1">
                {chronicle.leadEvent.body}
              </p>
            </div>
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {filtered.map((event, idx) => (
              <article
                key={`${event.date}-${idx}`}
                className="flex flex-col pt-4 border-t border-rule"
              >
                <div className="flex items-center gap-2 text-xs font-mono text-ink-soft mb-2">
                  <span>{event.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS[event.category]}</span>
                </div>
                <h3 className="font-serif text-lg font-semibold text-ink leading-snug mb-2">
                  {event.title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {event.summary}
                </p>
              </article>
            ))}
          </div>
        ) : (
          !leadMatches && (
            <div className="py-10 text-center border border-rule bg-paper-pure">
              <p className="text-sm text-ink-muted">
                Ushbu bo‘lim bo‘yicha alohida qo‘shimcha qayd kiritilmagan. Barcha hodisalarni ko‘rish uchun “Barchasi” tugmasini bosing.
              </p>
            </div>
          )
        )}
      </div>
    </section>
  );
}
