import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  Bird,
  Utensils,
  Snowflake,
  Apple,
  ExternalLink,
  Search,
  MapPin,
} from 'lucide-react';
import { UZBEK_MONTHS_GENITIVE, type BirthDate, type YearChronicle } from '../data';
import type { BirthdayResearchResponse, WorldMapPin } from '../data/liveTypes';

interface WorldMapSectionProps {
  birthDate: BirthDate;
  chronicle: YearChronicle;
  research: BirthdayResearchResponse | null;
  onTriggerResearch: () => void;
  isResearching: boolean;
}

interface CountryFeature {
  type: 'Feature';
  id?: string | number;
  properties?: { name?: string };
  geometry: unknown;
}

// Baseline regional seasonal fruit calendar by birth month (used immediately before live research runs)
function getSeasonalFruitBaseline(month: number): Array<{
  country: string;
  isoNumeric: string;
  lat: number;
  lon: number;
  title: string;
  summary: string;
  fruit: string;
  fruitNote: string;
}> {
  const uzFruit =
    month <= 2
      ? { fruit: 'Qishki olma va quritilgan mayiz', note: 'Qishki saqlangan bog‘ mevalari va mayiz dasturxon ko‘rki bo‘lgan.' }
      : month <= 5
        ? { fruit: 'Gilos, o‘rik va qulupnay', note: 'Bahorning ilk mevalari — Farg‘ona va Toshkent bog‘larida pishgan.' }
        : month <= 8
          ? { fruit: 'Qovun, tarvuz, shaftoli va uzum', note: 'Yozgi issiqda Mirzacho‘l qovunlari va Farg‘ona uzumlari eng mashhur bo‘lgan.' }
          : month <= 10
            ? { fruit: 'Anor, behi, anjir va uzum', note: 'Kuzgi mo‘l hosil: Samarqand va Kuva anorlari pishib yetilgan.' }
            : { fruit: 'Xurmo, anor va olma', note: 'Kuz oxiri va qish bo‘sag‘asida shirin xurmo hamda qizil anorlar terilgan.' };

  return [
    {
      country: 'O‘zbekiston',
      isoNumeric: '860',
      lat: 41.3,
      lon: 64.5,
      title: 'Mahalliy markaz',
      summary: 'Tug‘ilgan oyingizda O‘zbekiston bozorlari va bog‘larining asosiy mevasi.',
      fruit: uzFruit.fruit,
      fruitNote: uzFruit.note,
    },
    {
      country: 'Turkiya',
      isoNumeric: '792',
      lat: 39.0,
      lon: 35.2,
      title: 'Anatoliya bog‘lari',
      summary: 'O‘rta yer dengizi iqlimi sabab yil davomida sitrus va anjir bilan mashhur.',
      fruit: month >= 9 || month <= 3 ? 'Apelsin va mandarin' : 'Anjir va olcha',
      fruitNote: 'Mavsumiy hosil eksporti va mahalliy bozorlarda faol sotilgan.',
    },
    {
      country: 'Hindiston',
      isoNumeric: '356',
      lat: 21.5,
      lon: 79.0,
      title: 'Janubiy Osiyo',
      summary: 'Tropik va subtropik mevalar vatani.',
      fruit: month >= 3 && month <= 7 ? 'Mango' : 'Banan va guava',
      fruitNote: 'Issiq oylarda mango eng ko‘p iste’mol qilinadigan meva hisoblanadi.',
    },
    {
      country: 'Ispaniya',
      isoNumeric: '724',
      lat: 40.2,
      lon: -3.7,
      title: 'Yevropa bog‘dorchiligi',
      summary: 'G‘arbiy Yevropaning eng yirik meva-sabzavot markazlaridan biri.',
      fruit: month >= 11 || month <= 4 ? 'Valensiya apelsini' : 'Uzum va shaftoli',
      fruitNote: 'Bahor va yozda uzum hamda shirin shaftoli hosili yig‘iladi.',
    },
    {
      country: 'Braziliya',
      isoNumeric: '076',
      lat: -14.2,
      lon: -51.9,
      title: 'Janubiy Amerika',
      summary: 'Janubiy yarim sharda fasllar shimolga teskari kechadi.',
      fruit: month >= 12 || month <= 5 ? 'Ananas va marakuya' : 'Asai va sitrus',
      fruitNote: 'Tropik mevalar yil bo‘yi yangi holda dasturxonga tortiladi.',
    },
    {
      country: 'Yaponiya',
      isoNumeric: '392',
      lat: 36.2,
      lon: 138.2,
      title: 'Uzoq Sharq',
      summary: 'O‘ziga xos bog‘dorchilik madaniyati va mavsumiy mevalar.',
      fruit: month >= 9 && month <= 12 ? 'Kaki (xurmo) va Fuji olma' : month >= 3 && month <= 5 ? 'Qulupnay' : 'Oq shaftoli va qovun',
      fruitNote: 'Yaponiyada mavsumiy mevalar sifat va ta’mi bilan qadrlanadi.',
    },
  ];
}

export function WorldMapSection({
  birthDate,
  chronicle,
  research,
  onTriggerResearch,
  isResearching,
}: WorldMapSectionProps) {
  const baselinePins = useMemo(() => getSeasonalFruitBaseline(birthDate.month), [birthDate.month]);
  const pins: WorldMapPin[] =
    research?.data.worldPins && research.data.worldPins.length > 0
      ? research.data.worldPins
      : baselinePins;

  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < pins.length ? activeIndex : 0;
  const activePin = pins[safeIndex] ?? pins[0];

  const { countries, pathGenerator, projection } = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    const fc = feature(topo, topo.objects.countries) as unknown as {
      type: 'FeatureCollection';
      features: CountryFeature[];
    };
    const proj = geoNaturalEarth1().scale(168).translate([480, 250]);
    const pathGen = geoPath(proj);
    return { countries: fc.features, pathGenerator: pathGen, projection: proj };
  }, []);

  const highlightedIso = useMemo(() => {
    const set = new Set<string>();
    for (const p of pins) {
      if (p.isoNumeric) set.add(p.isoNumeric.padStart(3, '0'));
    }
    return set;
  }, [pins]);

  const activeIso = activePin?.isoNumeric ? activePin.isoNumeric.padStart(3, '0') : '';
  const dateText = `${birthDate.year}-yil, ${birthDate.day}-${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]}`;

  return (
    <section id="xarita" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-mono text-ink-soft mb-2">
              Dunyo xaritasi, mavsumiy mevalar va tabiat
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {chronicle.year}-yil xaritasi va jonli ko‘rinish
            </h2>
            <p className="mt-2 text-base text-ink-muted max-w-2xl">
              {dateText} holatiga ko‘ra dunyo mamlakatlaridagi muhim voqealar va o‘sha oyda pishgan mevalarni xaritadan bosib ko‘ring.
            </p>
          </div>

          <button
            type="button"
            onClick={onTriggerResearch}
            disabled={isResearching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-paper-pure bg-lapis hover:bg-lapis-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
          >
            <Search className="w-3.5 h-3.5" />
            <span>
              {isResearching
                ? 'Manbalar yig‘ilmoqda...'
                : research
                  ? 'Manbalardan qayta yangilash'
                  : 'Tug‘ilgan kunimni to‘liq izlash'}
            </span>
          </button>
        </div>

        {/* Interactive World Map + Live Fruit Preview Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
          <div className="lg:col-span-8 bg-paper-pure border border-rule p-3 sm:p-4 overflow-hidden">
            <div className="flex items-center justify-between text-xs font-mono text-ink-soft mb-2 px-1">
              <span>{research ? 'Manbalar asosida yangilangan xarita' : 'Mavsumiy mevalar va mintaqalar xaritasi'}</span>
              <span>Nuqtani bosing yoki ustiga olib boring</span>
            </div>

            <svg
              viewBox="0 0 960 470"
              className="w-full h-auto block bg-[#EDF2F7] border border-rule/60"
              role="img"
              aria-label="Dunyo xaritasi va mavsumiy mevalar"
            >
              <g>
                {countries.map((country, i) => {
                  const id = country.id !== undefined ? String(country.id).padStart(3, '0') : '';
                  const isActive = id !== '' && id === activeIso;
                  const isHighlighted = id !== '' && highlightedIso.has(id);
                  const d = pathGenerator(country as never) || '';
                  if (!d) return null;
                  return (
                    <path
                      key={`${id}-${i}`}
                      d={d}
                      fill={isActive ? '#1B3B6F' : isHighlighted ? '#9AB0CE' : '#DDD8CC'}
                      stroke="#F9F8F4"
                      strokeWidth="0.6"
                      className={isHighlighted ? 'cursor-pointer transition-colors' : ''}
                      onClick={() => {
                        if (!isHighlighted) return;
                        const found = pins.findIndex(
                          (p) => p.isoNumeric.padStart(3, '0') === id
                        );
                        if (found >= 0) setActiveIndex(found);
                      }}
                    />
                  );
                })}
              </g>

              <g>
                {pins.map((pin, idx) => {
                  const coords = projection([pin.lon, pin.lat]);
                  if (!coords) return null;
                  const [x, y] = coords;
                  const isSelected = idx === safeIndex;
                  return (
                    <g
                      key={`${pin.country}-${idx}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                    >
                      {isSelected && (
                        <circle
                          cx={x}
                          cy={y}
                          r={14}
                          fill="#C9B282"
                          fillOpacity={0.38}
                          stroke="#1B3B6F"
                          strokeWidth={1.2}
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 6.5 : 4.8}
                        fill={isSelected ? '#9E3A2F' : '#1B3B6F'}
                        stroke="#F9F8F4"
                        strokeWidth={1.8}
                      />
                      <text
                        x={x}
                        y={y - 12}
                        textAnchor="middle"
                        fill="#1A1918"
                        fontSize="10.5"
                        fontWeight={isSelected ? '700' : '500'}
                        fontFamily="DM Sans, Arial, sans-serif"
                      >
                        {pin.country}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="mt-3 flex flex-wrap gap-2">
              {pins.map((pin, idx) => (
                <button
                  key={`btn-${pin.country}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                    idx === safeIndex
                      ? 'bg-lapis text-paper-pure border-lapis'
                      : 'bg-paper text-ink-muted border-rule hover:text-ink'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{pin.country}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Preview Panel */}
          <div className="lg:col-span-4 bg-paper-pure border border-rule p-6 flex flex-col justify-between">
            {activePin && (
              <div>
                <p className="text-xs font-mono text-lapis mb-1">
                  Jonli ko‘rinish · {activePin.country}
                </p>
                <h3 className="font-serif text-2xl font-bold text-ink leading-snug mb-3">
                  {activePin.title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed mb-6">
                  {activePin.summary}
                </p>

                <div className="border-t border-rule pt-5">
                  <div className="flex items-center gap-2 text-xs font-mono text-crimson mb-2">
                    <Apple className="w-4 h-4" />
                    <span>Chiqgan / mavsumiy meva</span>
                  </div>
                  <p className="font-serif text-xl font-bold text-ink mb-1">
                    {activePin.fruit || 'Mavsumiy bog‘ mevalari'}
                  </p>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {activePin.fruitNote || `${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]} oyida pishib yetiladigan meva.`}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-rule text-xs font-mono text-ink-soft">
              {research?.data.overview ? (
                <p className="font-sans text-xs text-ink-muted leading-relaxed">
                  {research.data.overview}
                </p>
              ) : (
                <p>
                  Aniq tarixiy voqea va mevalarni yig‘ish uchun “Tug‘ilgan kunimni to‘liq izlash” tugmasini bosing.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Extra Sourced Sections: Birds, Foods, Winter Snow, Fruits */}
        {research?.data ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Birds */}
              <div className="bg-paper-pure border border-rule p-6">
                <div className="flex items-center gap-2 text-xs font-mono text-lapis mb-3">
                  <Bird className="w-4 h-4" />
                  <span>{chronicle.year}-yil qushlari</span>
                </div>
                <div className="space-y-4">
                  {research.data.birds.map((bird, idx) => (
                    <div key={`${bird.name}-${idx}`} className="border-t border-rule/70 pt-3 first:border-t-0 first:pt-0">
                      <p className="font-serif text-lg font-bold text-ink">{bird.name}</p>
                      <p className="text-[11px] font-mono text-ink-soft mb-1">
                        {bird.scientificName ? `${bird.scientificName} · ` : ''}
                        {bird.region}
                      </p>
                      <p className="text-sm text-ink-muted leading-relaxed">{bird.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Foods */}
              <div className="bg-paper-pure border border-rule p-6">
                <div className="flex items-center gap-2 text-xs font-mono text-lapis mb-3">
                  <Utensils className="w-4 h-4" />
                  <span>Eng ko‘p yeyilgan taomlar</span>
                </div>
                <div className="space-y-4">
                  {research.data.foods.map((food, idx) => (
                    <div key={`${food.name}-${idx}`} className="border-t border-rule/70 pt-3 first:border-t-0 first:pt-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-serif text-lg font-bold text-ink">{food.name}</p>
                        <span className="text-[11px] font-mono text-ink-soft shrink-0">{food.origin}</span>
                      </div>
                      <p className="text-sm text-ink-muted leading-relaxed mt-0.5">{food.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Winter Snow */}
              <div className="bg-paper-pure border border-rule p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-lapis mb-3">
                    <Snowflake className="w-4 h-4" />
                    <span>Qishda yog‘gan qor va ob-havo</span>
                  </div>
                  <p className="text-sm text-ink leading-relaxed mb-4">
                    {research.data.winterSnow.summary}
                  </p>
                  <div className="space-y-3 text-sm border-t border-rule pt-4">
                    <div>
                      <p className="text-[11px] font-mono text-ink-soft">O‘zbekiston qishi</p>
                      <p className="text-ink-muted">{research.data.winterSnow.uzbekistanSnow}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-mono text-ink-soft">Dunyo qishki rekordi</p>
                      <p className="text-ink-muted">{research.data.winterSnow.worldRecord}</p>
                    </div>
                  </div>
                </div>

                {research.data.winterSnow.avgTemp && (
                  <p className="mt-5 pt-3 border-t border-rule text-xs font-mono text-lapis tabular-nums">
                    O‘rtacha qishki harorat: {research.data.winterSnow.avgTemp}
                  </p>
                )}
              </div>
            </div>

            {/* Fruits Strip */}
            {research.data.fruits.length > 0 && (
              <div className="border-t border-b border-rule py-6">
                <p className="text-xs font-mono text-ink-soft mb-4">
                  {UZBEK_MONTHS_GENITIVE[birthDate.month - 1]} oyida mashhur va pishgan mevalar
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {research.data.fruits.map((fruit, idx) => (
                    <div key={`${fruit.name}-${idx}`} className="flex items-start gap-3">
                      <span
                        className="w-4 h-4 mt-1 shrink-0 border border-ink/20"
                        style={{ backgroundColor: fruit.color }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-serif text-base font-bold text-ink">{fruit.name}</p>
                        <p className="text-[11px] font-mono text-ink-soft">
                          {fruit.region}
                          {fruit.variety ? ` · ${fruit.variety}` : ''}
                        </p>
                        <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                          {fruit.seasonNote}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verified Date Highlights & Citations */}
            {(research.data.dateHighlights.length > 0 || research.sources.length > 0) && (
              <div className="bg-paper-alt border border-rule p-6">
                {research.data.dateHighlights.length > 0 && (
                  <div className="mb-5">
                    <p className="text-xs font-mono text-lapis mb-3">
                      Aynan {dateText} sanasiga oid qo‘shimcha topilmalar
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {research.data.dateHighlights.map((h, i) => (
                        <div key={`${h.title}-${i}`} className="bg-paper-pure border border-rule p-4">
                          <p className="text-[11px] font-mono text-ink-soft mb-1">
                            {h.date} · {h.region}
                          </p>
                          <p className="font-serif text-base font-bold text-ink mb-1">{h.title}</p>
                          <p className="text-xs text-ink-muted leading-relaxed">{h.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {research.sources.length > 0 && (
                  <div className="pt-4 border-t border-rule">
                    <p className="text-[11px] font-mono text-ink-soft mb-2">
                      Tekshirilgan manbalar:
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {research.sources.map((src, i) => (
                        <a
                          key={`${src.url}-${i}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-lapis hover:underline"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="border border-rule bg-paper-alt p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-serif text-lg font-bold text-ink">
                Qushlar, eng ko‘p yeyilgan taomlar va qishki qor ma’lumotlari
              </p>
              <p className="text-sm text-ink-muted mt-1">
                Ushbu bo‘limni haqiqiy manbalardan to‘ldirish uchun yuqoridagi tugmani bosing (~1 daqiqa ichida to‘liq yig‘iladi, ungacha rasm chizish, kofe va o‘yincha tayyor).
              </p>
            </div>
            <button
              type="button"
              onClick={onTriggerResearch}
              disabled={isResearching}
              className="px-5 py-2.5 text-xs font-medium text-paper-pure bg-lapis hover:bg-lapis-hover whitespace-nowrap shrink-0 cursor-pointer no-print"
            >
              Boshlash (~1 daqiqa)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
