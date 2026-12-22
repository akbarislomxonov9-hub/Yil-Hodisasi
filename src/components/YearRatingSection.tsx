import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import type { YearRatingSummary } from '../data/liveTypes';

interface YearRatingSectionProps {
  year: number;
}

const VOTED_KEY_PREFIX = 'vaqt_solnomasi_voted_';

export function YearRatingSection({ year }: YearRatingSectionProps) {
  const [summary, setSummary] = useState<YearRatingSummary | null>(null);
  const [hovered, setHovered] = useState<number>(0);
  const [userVote, setUserVote] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setMessage(null);
    setHovered(0);
    try {
      const saved = window.localStorage.getItem(`${VOTED_KEY_PREFIX}${year}`);
      setUserVote(saved ? Number(saved) : null);
    } catch {
      setUserVote(null);
    }

    fetch(`/api/ratings/${year}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: YearRatingSummary | null) => {
        if (active && data) setSummary(data);
      })
      .catch(() => {
        // leave null silently
      });

    return () => {
      active = false;
    };
  }, [year]);

  const handleVote = async (star: number) => {
    if (submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/ratings/${year}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: star }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setMessage(err?.error || 'Bahoni saqlab bo‘lmadi.');
        return;
      }
      const data = (await res.json()) as YearRatingSummary;
      setSummary(data);
      setUserVote(star);
      try {
        window.localStorage.setItem(`${VOTED_KEY_PREFIX}${year}`, String(star));
      } catch {
        // ignore
      }
      setMessage(`Rahmat! Siz ${year}-yilga ${star} ta yulduz berdingiz.`);
    } catch {
      setMessage('Serverga ulanib bo‘lmadi.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeStar = hovered || userVote || 0;
  const maxBucket = summary ? Math.max(1, ...summary.distribution) : 1;

  return (
    <section
      aria-label="Yilga yulduz berish"
      className="py-12 lg:py-16 bg-paper-alt border-b border-rule no-print"
    >
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-paper-pure border-2 border-ink p-6 sm:p-10 text-center">
          <p className="text-xs font-mono text-lapis mb-2">
            Jamoa bahosi · {year}-yil
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mb-2">
            Shu yilga necha yulduz berasiz?
          </h2>
          <p className="text-sm text-ink-muted max-w-lg mx-auto mb-6">
            Sizning ovozingiz {year}-yil uchun berilgan umumiy yulduzlar soniga qo‘shiladi va barcha foydalanuvchilarga ko‘rinib turadi.
          </p>

          <div
            className="inline-flex items-center gap-2 sm:gap-3 mb-4"
            onMouseLeave={() => setHovered(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= activeStar;
              return (
                <button
                  key={star}
                  type="button"
                  disabled={submitting}
                  onMouseEnter={() => setHovered(star)}
                  onClick={() => handleVote(star)}
                  aria-label={`${star} yulduz berish`}
                  className="p-1.5 transition-transform hover:scale-110 disabled:opacity-60 cursor-pointer"
                >
                  <Star
                    className={`w-9 h-9 sm:w-10 sm:h-10 transition-colors ${
                      filled
                        ? 'fill-[#C99B32] text-[#C99B32]'
                        : 'text-rule-strong hover:text-[#C99B32]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {message && (
            <p className="text-xs font-mono text-lapis mb-4" role="status">
              {message}
            </p>
          )}

          {summary && (
            <div className="mt-6 pt-6 border-t border-rule grid grid-cols-1 md:grid-cols-12 gap-6 items-center text-left">
              <div className="md:col-span-5 text-center md:text-left md:border-r md:border-rule md:pr-6">
                <p className="text-xs font-mono text-ink-soft mb-1">{year}-yil natijasi</p>
                <div className="flex items-baseline justify-center md:justify-start gap-2">
                  <span className="font-serif text-4xl font-bold text-ink tabular-nums">
                    {summary.count > 0 ? summary.average.toFixed(1) : '0.0'}
                  </span>
                  <span className="text-sm font-mono text-ink-soft">/ 5.0</span>
                </div>
                <p className="text-xs font-mono text-ink-muted tabular-nums mt-1">
                  Ushbu yilga berilgan yulduzlar soni: {summary.count} ta ovoz
                </p>
                <p className="text-xs font-mono text-lapis tabular-nums mt-1.5">
                  Sayt bo‘yicha jami: {summary.overallCount} ta ovoz (o‘rtacha{' '}
                  {summary.overallCount > 0 ? summary.overallAverage.toFixed(1) : '0.0'} ★)
                </p>
              </div>

              <div className="md:col-span-7 space-y-1.5">
                {[5, 4, 3, 2, 1].map((starLevel) => {
                  const cnt = summary.distribution[starLevel - 1] ?? 0;
                  const pct = Math.round((cnt / maxBucket) * 100);
                  return (
                    <div key={starLevel} className="flex items-center gap-3 text-xs font-mono tabular-nums">
                      <span className="w-8 text-ink-muted shrink-0">{starLevel} ★</span>
                      <div className="flex-1 h-2 bg-paper-alt border border-rule/70 overflow-hidden">
                        <div
                          className="h-full bg-[#C99B32] transition-all duration-300"
                          style={{ width: `${cnt > 0 ? pct : 0}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-ink-soft shrink-0">{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
