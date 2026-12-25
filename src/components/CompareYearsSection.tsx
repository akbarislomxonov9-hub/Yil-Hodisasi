import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { AVAILABLE_YEARS, getYearChronicle, type YearChronicle } from '../data';

interface CompareYearsSectionProps {
  primary: YearChronicle;
}

export function CompareYearsSection({ primary }: CompareYearsSectionProps) {
  const defaultSecond = primary.year >= 2000 ? primary.year - 25 : Math.min(2026, primary.year + 25);
  const [compareYear, setCompareYear] = useState<number>(defaultSecond);

  const secondary = useMemo(() => getYearChronicle(compareYear), [compareYear]);
  const diff = Math.abs(primary.year - secondary.year);

  const rows = [
    {
      label: 'Asosiy sarlavha',
      a: primary.headline,
      b: secondary.headline,
    },
    {
      label: 'Yer aholisi',
      a: primary.population,
      b: secondary.population,
    },
    {
      label: 'O‘rtacha oylik (O‘zbekiston)',
      a: primary.economy.uzSalary,
      b: secondary.economy.uzSalary,
    },
    {
      label: '1 AQSh dollari kursi',
      a: primary.economy.usdRate,
      b: secondary.economy.usdRate,
    },
    {
      label: 'Bosh qo‘shiq (Jahon)',
      a: `${primary.songs[0].title} — ${primary.songs[0].artist}`,
      b: `${secondary.songs[0].title} — ${secondary.songs[0].artist}`,
    },
    {
      label: 'O‘zbek qo‘shig‘i',
      a: `${primary.songs[2]?.title ?? primary.songs[0].title}`,
      b: `${secondary.songs[2]?.title ?? secondary.songs[0].title}`,
    },
    {
      label: 'Mashhur film',
      a: primary.screen[0].title,
      b: secondary.screen[0].title,
    },
    {
      label: 'O‘zbek kinosi / seriali',
      a: primary.screen[2]?.title ?? primary.screen[0].title,
      b: secondary.screen[2]?.title ?? secondary.screen[0].title,
    },
    {
      label: 'Moda xususiyati',
      a: primary.fashion.clothing[0],
      b: secondary.fashion.clothing[0],
    },
  ];

  return (
    <section
      id="solishtirish"
      className="py-16 lg:py-20 bg-paper-alt/50 border-b border-rule no-print scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-mono text-ink-soft mb-2">06 · Qiyosiy jadval</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Ikki davrni yonma-yon solishtiring
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-2xl">
              O‘zingizning tug‘ilgan yilingizni ota-onangiz, do‘stingiz yoki bugungi kun bilan
              qiyoslab ko‘ring. Oradagi farq: <span className="font-mono text-ink font-medium tabular-nums">{diff} yil</span>.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-sm font-semibold text-lapis tabular-nums">
              {primary.year}
            </span>
            <ArrowLeftRight className="w-4 h-4 text-ink-soft" aria-hidden="true" />
            <label htmlFor="compare-year" className="sr-only">
              Solishtirish uchun yil
            </label>
            <select
              id="compare-year"
              value={compareYear}
              onChange={(e) => setCompareYear(Number(e.target.value))}
              className="h-10 px-3 bg-paper-pure border border-rule text-sm font-mono tabular-nums text-ink focus:border-lapis"
            >
              {AVAILABLE_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}-yil
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-paper-pure border border-rule overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-rule-strong text-xs font-mono text-ink-soft">
                <th className="py-4 px-5 font-medium w-[28%]">Ko‘rsatkich</th>
                <th className="py-4 px-5 font-semibold text-lapis w-[36%] tabular-nums">
                  {primary.year}-yil (siz tanlagan)
                </th>
                <th className="py-4 px-5 font-semibold text-ink w-[36%] tabular-nums">
                  {secondary.year}-yil
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-paper/60 transition-colors">
                  <td className="py-3.5 px-5 text-ink-soft font-medium">{row.label}</td>
                  <td className="py-3.5 px-5 text-ink font-medium tabular-nums">{row.a}</td>
                  <td className="py-3.5 px-5 text-ink-muted tabular-nums">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
