import { useState } from 'react';
import { UZBEK_MONTHS_GENITIVE, type BirthDate, type YearChronicle } from '../data';
import { getPersonalStats } from '../utils/astronomy';

interface NewspaperSectionProps {
  birthDate: BirthDate;
  chronicle: YearChronicle;
}

export function NewspaperSection({ birthDate, chronicle }: NewspaperSectionProps) {
  const [regionFilter, setRegionFilter] = useState<'barchasi' | 'Jahon' | "O'zbekiston">('barchasi');
  const stats = getPersonalStats(birthDate);

  const issueNumber =
    Math.round(
      (Date.UTC(birthDate.year, birthDate.month - 1, birthDate.day) - Date.UTC(1800, 0, 1)) /
        86_400_000
    ) + 1;
  const formattedIssueDate = `${stats.weekday}, ${birthDate.day}-${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]}, ${birthDate.year}-yil`;

  const visibleArticles =
    regionFilter === 'barchasi'
      ? chronicle.press
      : chronicle.press.filter((p) => p.region === regionFilter);

  return (
    <section id="gazeta" className="py-16 lg:py-20 bg-paper-alt/60 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono text-ink-soft mb-2">02 · Davr matbuoti</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              O‘sha yilgi gazetalarda nimalar yozilgan?
            </h2>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-paper-pure border border-rule no-print"
            role="tablist"
            aria-label="Matbuot manbasi"
          >
            {(['barchasi', "O'zbekiston", 'Jahon'] as const).map((key) => {
              const active = regionFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRegionFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-lapis text-paper-pure' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {key === 'barchasi' ? 'Barcha nashrlar' : key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-paper-pure border border-rule-strong p-6 sm:p-10">
          <div className="double-rule-top double-rule-bottom py-4 text-center mb-6">
            <p className="font-serif text-3xl sm:text-5xl font-bold tracking-[0.06em] text-ink">
              DAVR XABARLARI
            </p>
            <div className="mt-3 pt-3 border-t border-rule flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted tabular-nums">
              <span>№ {issueNumber}</span>
              <span className="text-ink font-medium">{formattedIssueDate}</span>
              <span>Bahosi: {chronicle.economy.newspaperPrice}</span>
            </div>
          </div>

          <div className="text-center pb-6 mb-8 border-b border-rule">
            <h3 className="font-serif text-2xl sm:text-4xl font-bold text-ink leading-tight max-w-4xl mx-auto">
              {chronicle.headline}
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              {chronicle.year}-yilgi maxsus arxiv soni · Xalqaro va mahalliy matbuot sharhi
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 lg:pr-8 lg:border-r lg:border-rule space-y-8">
              {visibleArticles.map((article, idx) => (
                <article
                  key={`${article.paper}-${idx}`}
                  className={idx > 0 ? 'pt-6 border-t border-rule' : ''}
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-ink-soft mb-2">
                    <span className="text-lapis font-medium">{article.paper}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.region} matbuoti</span>
                    <span aria-hidden="true">·</span>
                    <span>{chronicle.year}</span>
                  </div>
                  <h4 className="font-serif text-xl sm:text-2xl font-bold text-ink leading-snug mb-2">
                    “{article.headline}”
                  </h4>
                  <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                    {article.deck}
                  </p>
                </article>
              ))}
            </div>

            <aside className="lg:col-span-4 flex flex-col justify-between gap-8">
              <div>
                <h4 className="font-serif text-lg font-bold text-ink pb-2 mb-4 border-b border-rule-strong">
                  Tezkor xabarlar
                </h4>
                <ul className="space-y-4 text-sm text-ink-muted leading-relaxed">
                  {chronicle.pressBriefs.map((brief, idx) => (
                    <li
                      key={idx}
                      className={idx > 0 ? 'pt-3 border-t border-rule/80' : ''}
                    >
                      {brief}
                    </li>
                  ))}
                </ul>
              </div>

              <blockquote className="py-5 border-t border-b border-rule-strong">
                <p className="text-xs font-mono text-ink-soft mb-2">Yil iqtibosi</p>
                <p className="font-serif italic text-lg text-ink leading-snug mb-2">
                  “{chronicle.quote.text}”
                </p>
                <footer className="text-xs text-ink-muted">
                  — {chronicle.quote.author}
                </footer>
              </blockquote>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
