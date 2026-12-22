import { useState } from 'react';
import { FASHION_IMAGE, type YearChronicle } from '../data';
import { formatUzNumber } from '../utils/astronomy';
import { ArchiveImage } from './ArchiveImage';

interface LifeAndFashionSectionProps {
  chronicle: YearChronicle;
}

export function LifeAndFashionSection({ chronicle }: LifeAndFashionSectionProps) {
  const [workTab, setWorkTab] = useState<'ezgu' | 'kasb'>('ezgu');
  const [priceView, setPriceView] = useState<'narx' | 'quvvat'>('narx');

  const { economy, laws, fashion } = chronicle;

  const priceRows = [
    { label: '1 ta oddiy non', value: economy.bread },
    { label: '1 litr benzin', value: economy.fuel },
    { label: '1 kg mol go‘shti', value: economy.meat },
    { label: 'Kinoteatr chiptasi', value: economy.cinema },
    { label: 'Gazeta soni', value: economy.newspaperPrice },
    { label: '1 AQSh dollari kursi', value: economy.usdRate },
  ];

  return (
    <section id="hayot" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <p className="text-xs font-mono text-ink-soft mb-2">05 · Iqtisod, huquq va kundalik hayot</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Oylik maosh, qonunlar, yaxshi ishlar va moda
          </h2>
        </div>

        {/* Economy & Laws */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-16 mb-16 border-b border-rule">
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h3 className="font-serif text-2xl font-bold text-ink">
                O‘rtacha oylik va narx-navo
              </h3>
              <div
                className="flex items-center gap-1 p-1 bg-paper-alt border border-rule no-print"
                role="tablist"
                aria-label="Narxlar ko‘rinishi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={priceView === 'narx'}
                  onClick={() => setPriceView('narx')}
                  className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    priceView === 'narx' ? 'bg-paper-pure text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Narxlar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={priceView === 'quvvat'}
                  onClick={() => setPriceView('quvvat')}
                  className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    priceView === 'quvvat' ? 'bg-paper-pure text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Xarid quvvati
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 py-5 mb-6 border-t border-b border-rule-strong">
              <div>
                <p className="text-xs text-ink-soft mb-1">O‘zbekistonda o‘rtacha oylik</p>
                <p className="font-serif text-2xl font-bold text-lapis tabular-nums">
                  {economy.uzSalary}
                </p>
              </div>
              <div className="pl-6 border-l border-rule">
                <p className="text-xs text-ink-soft mb-1">AQSh / Jahon (o‘rtacha)</p>
                <p className="font-serif text-2xl font-bold text-ink tabular-nums">
                  {economy.worldSalary}
                </p>
              </div>
            </div>

            {priceView === 'narx' ? (
              <dl className="divide-y divide-rule border-b border-rule">
                {priceRows.map((row) => (
                  <div key={row.label} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-mono text-ink font-medium tabular-nums">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="space-y-4 py-4 border-b border-rule">
                <p className="text-sm text-ink-muted">
                  {chronicle.year}-yilda bitta o‘rtacha oylik maoshga ({economy.uzSalary}) taxminan
                  nimalar olish mumkin edi:
                </p>
                <div className="grid grid-cols-2 gap-6 pt-2">
                  <div className="bg-paper-pure border border-rule p-4">
                    <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                      ~{formatUzNumber(economy.breadCount)}
                    </p>
                    <p className="text-xs text-ink-muted mt-1">dona oddiy non</p>
                  </div>
                  <div className="bg-paper-pure border border-rule p-4">
                    <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                      ~{formatUzNumber(economy.fuelCount)}
                    </p>
                    <p className="text-xs text-ink-muted mt-1">litr benzin</p>
                  </div>
                </div>
              </div>
            )}

            <p className="mt-3 text-xs text-ink-soft italic">
              Izoh: {economy.note}
            </p>
          </div>

          <div className="lg:col-span-6 lg:pl-10 lg:border-l lg:border-rule flex flex-col justify-between gap-10">
            {/* Laws */}
            <div>
              <h3 className="font-serif text-2xl font-bold text-ink mb-5">
                Muhim qonunlar va hujjatlar
              </h3>
              <div className="divide-y divide-rule border-t border-b border-rule">
                {laws.map((law, idx) => (
                  <div key={`${law.title}-${idx}`} className="py-4">
                    <p className="text-xs font-mono text-lapis mb-1">
                      {law.scope} · {chronicle.year}
                    </p>
                    <h4 className="font-serif text-lg font-semibold text-ink leading-snug mb-1.5">
                      {law.title}
                    </h4>
                    <p className="text-sm text-ink-muted leading-relaxed">{law.impact}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Good deeds & Top jobs */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-serif text-2xl font-bold text-ink">
                  Yaxshi ishlar va kasblar
                </h3>
                <div
                  className="flex items-center gap-1 p-1 bg-paper-alt border border-rule no-print"
                  role="tablist"
                  aria-label="Ezgu ishlar yoki kasblar"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'ezgu'}
                    onClick={() => setWorkTab('ezgu')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      workTab === 'ezgu' ? 'bg-paper-pure text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Ezgu ishlar
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'kasb'}
                    onClick={() => setWorkTab('kasb')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      workTab === 'kasb' ? 'bg-paper-pure text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Talabgir kasblar
                  </button>
                </div>
              </div>

              <div className="divide-y divide-rule border-t border-b border-rule">
                {(workTab === 'ezgu' ? chronicle.goodDeeds : chronicle.topJobs).map((item, idx) => (
                  <div key={`${item.title}-${idx}`} className="py-4">
                    <h4 className="font-serif text-lg font-semibold text-ink mb-1">
                      {item.title}
                    </h4>
                    <p className="text-sm text-ink-muted leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Fashion Trends Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col">
            <div className="aspect-[3/4] max-h-[520px] border border-rule bg-paper-alt">
              <ArchiveImage
                src={FASHION_IMAGE}
                alt="Klassik jun jaket, to‘q ko‘k ipak sharf, ko‘zoynak va charmli tufli joylashgan moda ko‘rgazmasi"
                fallbackTitle={`${chronicle.year}-yil modasi`}
                className="w-full h-full"
              />
            </div>
            <p className="mt-2 text-xs font-serif italic text-ink-soft">
              Ko‘rgazma lavhasi — {chronicle.decade.label} klassik va kundalik kiyinish madaniyati.
            </p>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-mono text-lapis mb-2">
              Moda trendlari · {chronicle.decade.label}
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink leading-snug mb-4">
              {fashion.headline}
            </h3>
            <p className="text-base text-ink-muted leading-relaxed mb-8">
              {fashion.summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pb-8 mb-8 border-b border-rule">
              <div>
                <h4 className="text-xs font-mono text-ink-soft mb-3">
                  Eng urf bo‘lgan kiyimlar
                </h4>
                <ul className="space-y-2 text-sm text-ink">
                  {fashion.clothing.map((item, idx) => (
                    <li key={idx} className="pb-2 border-b border-rule/60 last:border-b-0">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-5">
                <div>
                  <h4 className="text-xs font-mono text-ink-soft mb-1.5">Soch turmaklari</h4>
                  <p className="text-sm text-ink-muted leading-relaxed">{fashion.hairstyle}</p>
                </div>
                <div>
                  <h4 className="text-xs font-mono text-ink-soft mb-1.5">
                    Aksessuarlar va detallar
                  </h4>
                  <p className="text-sm text-ink-muted leading-relaxed">{fashion.accessories}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-mono text-ink-soft mb-3">Davrning asosiy ranglari</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {fashion.palette.map((swatch) => (
                  <div key={swatch.hex} className="flex items-center gap-3">
                    <span
                      className="w-8 h-8 border border-rule-strong/30 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{swatch.name}</p>
                      <p className="text-[11px] font-mono text-ink-soft">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
