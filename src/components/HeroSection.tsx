import { useState, useEffect, type FormEvent, type RefObject } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Printer, Share2, Check } from 'lucide-react';
import {
  AVAILABLE_YEARS,
  FEATURED_YEARS,
  HERO_IMAGE,
  MAX_YEAR,
  MIN_YEAR,
  UZBEK_MONTHS,
  UZBEK_MONTHS_GENITIVE,
  getDaysInMonth,
  type BirthDate,
  type YearChronicle,
} from '../data';
import { formatUzNumber, type PersonalStats } from '../utils/astronomy';
import { ArchiveImage } from './ArchiveImage';

interface HeroSectionProps {
  birthDate: BirthDate;
  chronicle: YearChronicle;
  stats: PersonalStats;
  onChangeDate: (next: BirthDate) => void;
  onStartResearch: (next: BirthDate) => void;
  onOpenSlides: () => void;
  yearInputRef: RefObject<HTMLSelectElement | null>;
}

export function HeroSection({
  birthDate,
  chronicle,
  stats,
  onChangeDate,
  onStartResearch,
  onOpenSlides,
  yearInputRef,
}: HeroSectionProps) {
  const [draftDay, setDraftDay] = useState(birthDate.day);
  const [draftMonth, setDraftMonth] = useState(birthDate.month);
  const [draftYear, setDraftYear] = useState(birthDate.year);
  const [clampedNotice, setClampedNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraftDay(birthDate.day);
    setDraftMonth(birthDate.month);
    setDraftYear(birthDate.year);
  }, [birthDate]);

  const maxDay = getDaysInMonth(draftYear, draftMonth);
  const safeDraftDay = Math.min(draftDay, maxDay);

  const applyDraftDate = (nextDay: number, nextMonth: number, nextYear: number) => {
    const nextMaxDay = getDaysInMonth(nextYear, nextMonth);
    const clamped = Math.min(nextDay, nextMaxDay);
    setDraftDay(clamped);
    setDraftMonth(nextMonth);
    setDraftYear(nextYear);
    if (nextDay > nextMaxDay) {
      setClampedNotice(
        `${UZBEK_MONTHS[nextMonth - 1]} oyida ${nextMaxDay} kun bor — ${nextMaxDay}-sana tanlandi.`
      );
    } else {
      setClampedNotice(null);
    }
    onChangeDate({ day: clamped, month: nextMonth, year: nextYear });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextDate = {
      day: safeDraftDay,
      month: draftMonth,
      year: draftYear,
    };
    onChangeDate(nextDate);
    onStartResearch(nextDate);
  };

  const handleQuickYear = (year: number) => {
    applyDraftDate(draftDay, draftMonth, year);
  };

  const handleStepYear = (delta: number) => {
    const nextYear = Math.max(MIN_YEAR, Math.min(MAX_YEAR, birthDate.year + delta));
    if (nextYear !== birthDate.year) {
      handleQuickYear(nextYear);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const formattedDate = `${birthDate.year}-yil, ${birthDate.day}-${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]}`;

  return (
    <section id="top" className="pt-8 pb-12 lg:pt-12 lg:pb-16 border-b border-rule">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-8 border-b border-rule text-xs text-ink-soft">
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
            <span>Arxiv nashri</span>
            <span aria-hidden="true">·</span>
            <span>{MIN_YEAR}–{MAX_YEAR}</span>
            <span aria-hidden="true">·</span>
            <span className="text-ink font-medium">{formattedDate}</span>
          </div>

          <div className="flex items-center gap-4 no-print">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStepYear(-1)}
                disabled={birthDate.year <= MIN_YEAR}
                className="inline-flex items-center justify-center w-8 h-8 border border-rule text-ink hover:bg-paper-alt disabled:opacity-40 transition-colors cursor-pointer"
                aria-label="Oldingi yil"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs tabular-nums px-2 text-ink">
                {birthDate.year}
              </span>
              <button
                type="button"
                onClick={() => handleStepYear(1)}
                disabled={birthDate.year >= MAX_YEAR}
                className="inline-flex items-center justify-center w-8 h-8 border border-rule text-ink hover:bg-paper-alt disabled:opacity-40 transition-colors cursor-pointer"
                aria-label="Keyingi yil"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-lapis" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Havola nusxalandi' : 'Ulashish'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Chop etish</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono text-lapis mb-3 tabular-nums">
                {chronicle.year}-yil · {chronicle.eraTag}
              </p>
              <h1 className="font-serif text-[clamp(2.2rem,4vw,3.6rem)] font-bold leading-[1.08] tracking-tight text-ink mb-4">
                Siz tug‘ilgan kunda dunyo qanday yashagan edi?
              </h1>
              <p className="text-base text-ink-muted leading-relaxed max-w-2xl mb-8">
                Tug‘ilgan sanangizni kiriting va o‘sha yilning muhim hodisalari, gazeta sarlavhalari,
                mashhur qo‘shiqlari, kino va seriallari, mashhur o‘yinlari, tungi osmon xaritasi, o‘rtacha oylik maosh,
                qonunlar hamda moda trendlarini bir sahifada o‘qing.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-paper-pure border border-rule p-5 sm:p-6 no-print"
              aria-label="Tug‘ilgan sanani kiritish"
            >
              <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-3">
                <div>
                  <label htmlFor="birth-day" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Kun (1–31)
                  </label>
                  <select
                    id="birth-day"
                    value={draftDay}
                    onChange={(e) => applyDraftDate(Number(e.target.value), draftMonth, draftYear)}
                    className="w-full h-11 px-3 bg-paper border border-rule text-sm font-mono tabular-nums text-ink focus:border-lapis"
                  >
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="birth-month" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Oy
                  </label>
                  <select
                    id="birth-month"
                    value={draftMonth}
                    onChange={(e) => applyDraftDate(draftDay, Number(e.target.value), draftYear)}
                    className="w-full h-11 px-3 bg-paper border border-rule text-sm text-ink focus:border-lapis"
                  >
                    {UZBEK_MONTHS.map((name, idx) => (
                      <option key={name} value={idx + 1}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="birth-year" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Yil
                  </label>
                  <select
                    ref={yearInputRef}
                    id="birth-year"
                    value={draftYear}
                    onChange={(e) => applyDraftDate(draftDay, draftMonth, Number(e.target.value))}
                    className="w-full h-11 px-3 bg-paper border border-rule text-sm font-mono tabular-nums text-ink focus:border-lapis"
                  >
                    {AVAILABLE_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {clampedNotice && (
                <p className="mb-3 text-xs text-crimson font-mono">
                  {clampedNotice}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Boshlash (~10 soniya)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenSlides}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium border border-rule bg-paper text-ink hover:bg-paper-alt transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Video slayd ko‘rish</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                  <span className="text-ink-soft">Tez tanlash:</span>
                  {FEATURED_YEARS.slice(0, 6).map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => handleQuickYear(y)}
                      className={`font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        birthDate.year === y
                          ? 'text-lapis font-semibold underline underline-offset-4'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-soft">
                “Boshlash” bosilsa qushlar, eng ko‘p yeyilgan taomlar, qishki qor va mavsumiy mevalar haqiqiy manbalardan ~10 soniya ichida to‘liq yig‘iladi (ungacha rasm chizish, kofe va o‘yincha tayyor).
              </p>
            </form>
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 min-h-[280px] lg:min-h-0 border border-rule bg-paper-alt">
              <ArchiveImage
                src={HERO_IMAGE}
                alt="Tarixiy gazetalar, vinil plastinka, eski fotoapparat va solnoma kitobi joylashgan arxiv stoli"
                fallbackTitle="Vaqt Solnomasi arxivi"
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
            </div>
            <p className="mt-2 text-xs font-serif italic text-ink-soft">
              1-rasm — {chronicle.year}-yilgi nashr: {chronicle.headline}
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-rule grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
          <div className="lg:pr-6 lg:border-r lg:border-rule">
            <p className="text-xs text-ink-soft mb-1">Yosh va o‘tgan kunlar</p>
            <p className="font-serif text-lg sm:text-xl font-semibold text-ink tabular-nums">
              {stats.isFuture
                ? 'Kelgusi sana'
                : stats.totalDays === 0
                  ? 'Bugun tug‘ilgan'
                  : `${stats.ageYears} yosh, ${stats.ageMonths} oy, ${stats.ageDays} kun`}
            </p>
            <p className="text-xs font-mono text-ink-muted tabular-nums mt-0.5">
              {stats.isFuture
                ? `Bu sanagacha ${formatUzNumber(stats.daysUntilBirth)} kun qoldi`
                : `${formatUzNumber(stats.totalDays)} kun · ${formatUzNumber(stats.totalWeeks)} hafta · ${formatUzNumber(stats.totalHours)} soat`}
            </p>
          </div>

          <div className="lg:px-6 lg:border-r lg:border-rule">
            <p className="text-xs text-ink-soft mb-1">Tug‘ilgan hafta kuni</p>
            <p className="font-serif text-xl sm:text-2xl font-semibold text-ink">
              {stats.weekday}
            </p>
            <p className="text-xs font-mono text-ink-muted tabular-nums mt-0.5">
              {stats.isBirthdayToday
                ? 'Bugun tug‘ilgan kuningiz!'
                : stats.isFuture
                  ? `${stats.referenceDateLabel} dan keyin`
                  : `Keyingi tug‘ilgan kungacha ${formatUzNumber(stats.nextBirthdayDays)} kun (${stats.nextAge} yosh)`}
            </p>
          </div>

          <div className="lg:px-6 lg:border-r lg:border-rule">
            <p className="text-xs text-ink-soft mb-1">Burj va muchal yili</p>
            <p className="font-serif text-xl sm:text-2xl font-semibold text-ink">
              {stats.muchal}
            </p>
            <p className="text-xs text-ink-muted mt-0.5">
              {stats.zodiac}
            </p>
          </div>

          <div className="lg:pl-6">
            <p className="text-xs text-ink-soft mb-1">{chronicle.year}-yilda Yer aholisi</p>
            <p className="font-serif text-xl sm:text-2xl font-semibold text-ink tabular-nums">
              {chronicle.population}
            </p>
            <p className="text-xs font-mono text-ink-muted tabular-nums mt-0.5">
              O‘rtacha oylik: {chronicle.economy.uzSalary}
            </p>
          </div>
        </div>
        <p className="mt-3 text-[11px] font-mono text-ink-soft text-right tabular-nums">
          Hisob sanasi: {stats.referenceDateLabel} (Toshkent vaqti)
          {!stats.isFuture && ` · ~${formatUzNumber(stats.heartbeatsMillions)} mln yurak urishi`}
        </p>
      </div>
    </section>
  );
}
