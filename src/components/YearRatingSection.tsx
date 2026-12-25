import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send, Shuffle, Sparkles, Star, Users } from 'lucide-react';
import {
  QUICK_REVIEWS,
  type CommunityPublicSnapshot,
  type UserPublicProfile,
} from '../data/communityTypes';
import type { YearRatingSummary } from '../data/liveTypes';
import { submitCommunityReview } from '../utils/communityClient';

interface SampleReviewItem {
  id: string;
  tag: string;
  topic: string;
  rating: number;
  text: string;
}

const FEATURE_SAMPLE_REVIEWS: SampleReviewItem[] = [
  {
    id: 'sr-age',
    tag: 'Yosh kalkulyatori',
    topic: 'Aniq kun va soat hisobi',
    rating: 5,
    text: 'Tug‘ilgan sanamni kiritishim bilan necha yil, oy, kun, hafta va soat yashaganim hamda keyingi tug‘ilgan kunimga necha kun qolgani aniq chiqdi. Boshqa saytlardagi xatolar bu yerda yo‘q.',
  },
  {
    id: 'sr-passport',
    tag: 'Yil pasporti',
    topic: '1800–2026 to‘liq baza',
    rating: 5,
    text: 'Har bir yil uchun 16 ta ko‘rsatkich alohida yig‘ilgani zo‘r: asr, kabisa yili, muchal, dunyo aholisi, Buxoro amiri, AQSh prezidenti, shaxmat chempioni, Nobel va Oskar bir joyda turibdi.',
  },
  {
    id: 'sr-music',
    tag: 'Musiqa va plastinka',
    topic: 'Haqiqiy audio namuna',
    rating: 5,
    text: 'Aylanadigan plastinka va igna juda chiroyli chiqqan! Tugmani bossangiz internetdan haqiqiy qo‘shiq namunasi va muqovasi darhol yangraydi, hatto 1800-yillardagi klassika ham bor.',
  },
  {
    id: 'sr-games',
    tag: 'Davr o‘yinlari',
    topic: 'Jonli ko‘rinish va o‘ynash',
    rating: 5,
    text: 'O‘sha yilda qaysi o‘yin mashhur bo‘lganini surat va tavsifi bilan jonli ko‘rsatadi, Internet Archive hamda YouTube havolalari ham shu yerning o‘zida. Snake va 2048 ni o‘ynab ham ko‘rdim.',
  },
  {
    id: 'sr-weather',
    tag: 'Dunyo xaritasi',
    topic: 'Qishki qor va ob-havo',
    rating: 5,
    text: '“Boshlash” tugmasi ~10 soniyada Toshkent qishida yog‘gan qor, tug‘ilgan kundagi harorat, mavsumiy mevalar, qushlar va mashhur taomlarni yig‘ib berdi. Kutish paytida rasm chizish taxtasi ham bor!',
  },
  {
    id: 'sr-export',
    tag: 'Yuklab olish',
    topic: 'PDF, CSV, PNG, Slayd, MP4',
    rating: 5,
    text: 'Solnomani PDF albom, CSV jadval, PNG plakat, oflayn HTML slayd to‘plami va hatto musiqali MP4 video qilib yuklab olish mumkin ekan. Do‘stlarim bilan ulashish uchun juda qulay.',
  },
  {
    id: 'sr-newspaper',
    tag: 'Gazeta va kino',
    topic: 'Retro sahifa va filmlar',
    rating: 4,
    text: 'Tug‘ilgan kunimdagi gazeta sahifasi haqiqiy arxiv nusxasidek chiqqan. Shu yilning eng mashhur filmlari, seriallari va o‘zbek kinosi ham alohida saralab berilgan.',
  },
  {
    id: 'sr-compare',
    tag: 'Taqqoslash',
    topic: 'Ikki yilni solishtirish',
    rating: 5,
    text: 'O‘zimning tug‘ilgan yilimni otamning yili bilan solishtirib ko‘rdim: narxlar, o‘rtacha oylik maosh, dunyo aholisi va moda o‘rtasidagi farq juda qiziqarli ekan.',
  },
  {
    id: 'sr-stars',
    tag: 'Osmon va yulduzlar',
    topic: 'Real suratlar va osmon',
    rating: 4,
    text: 'Tug‘ilgan kechadagi yulduzlar xaritasi va o‘sha yilda mashhur bo‘lgan insonlarning haqiqiy Vikipediya suratlari solnomaga o‘zgacha ruh beribdi.',
  },
];

interface YearRatingSectionProps {
  year: number;
  currentUser: UserPublicProfile | null;
  community: CommunityPublicSnapshot | null;
  onCommunityUpdated: () => void;
}

const VOTED_KEY_PREFIX = 'vaqt_solnomasi_voted_';
const LOCAL_STORE_KEY = 'vaqt_solnomasi_ratings_local';

function readLocalRatings(): Record<string, [number, number, number, number, number]> {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, [number, number, number, number, number]>) : {};
  } catch {
    return {};
  }
}

function summarizeLocal(
  year: number,
  store: Record<string, [number, number, number, number, number]>
): YearRatingSummary {
  const bucket = store[String(year)] ?? [0, 0, 0, 0, 0];
  let count = 0;
  let weighted = 0;
  for (let i = 0; i < 5; i += 1) {
    count += bucket[i];
    weighted += bucket[i] * (i + 1);
  }
  let overallCount = 0;
  let overallWeighted = 0;
  for (const c of Object.values(store)) {
    for (let i = 0; i < 5; i += 1) {
      overallCount += c[i];
      overallWeighted += c[i] * (i + 1);
    }
  }
  return {
    year,
    average: count > 0 ? Number((weighted / count).toFixed(2)) : 0,
    count,
    distribution: bucket,
    overallAverage: overallCount > 0 ? Number((overallWeighted / overallCount).toFixed(2)) : 0,
    overallCount,
  };
}

export function YearRatingSection({
  year,
  currentUser,
  community,
  onCommunityUpdated,
}: YearRatingSectionProps) {
  const [summary, setSummary] = useState<YearRatingSummary | null>(null);
  const [hovered, setHovered] = useState<number>(0);
  const [userVote, setUserVote] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Review composer shown immediately after giving stars
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const [customReview, setCustomReview] = useState('');
  const [reviewSending, setReviewSending] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [sampleSeed, setSampleSeed] = useState(0);

  const visibleSamples = useMemo(() => {
    const start = (sampleSeed * 3) % FEATURE_SAMPLE_REVIEWS.length;
    const rotated = [
      ...FEATURE_SAMPLE_REVIEWS.slice(start),
      ...FEATURE_SAMPLE_REVIEWS.slice(0, start),
    ];
    return rotated.slice(0, 6);
  }, [sampleSeed]);

  useEffect(() => {
    let active = true;
    setMessage(null);
    setHovered(0);
    setShowReviewPrompt(false);
    setReviewNotice(null);
    try {
      const saved = window.localStorage.getItem(`${VOTED_KEY_PREFIX}${year}`);
      setUserVote(saved ? Number(saved) : null);
    } catch {
      setUserVote(null);
    }

    fetch(`/api/ratings/${year}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: YearRatingSummary | null) => {
        if (!active) return;
        if (data && data.count > 0) {
          setSummary(data);
        } else {
          setSummary(summarizeLocal(year, readLocalRatings()));
        }
      })
      .catch(() => {
        if (active) setSummary(summarizeLocal(year, readLocalRatings()));
      });

    return () => {
      active = false;
    };
  }, [year]);

  const handleVote = async (star: number) => {
    if (submitting) return;
    setSubmitting(true);
    setMessage(null);
    setReviewNotice(null);

    const localStore = readLocalRatings();
    if (!localStore[String(year)]) localStore[String(year)] = [0, 0, 0, 0, 0];
    localStore[String(year)][star - 1] += 1;
    try {
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(localStore));
      window.localStorage.setItem(`${VOTED_KEY_PREFIX}${year}`, String(star));
    } catch {
      // ignore
    }
    setUserVote(star);
    setShowReviewPrompt(true);

    try {
      const res = await fetch(`/api/ratings/${year}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: star }),
      });
      if (res.ok) {
        const data = (await res.json()) as YearRatingSummary;
        setSummary(
          data.count >= localStore[String(year)].reduce((a, b) => a + b, 0)
            ? data
            : summarizeLocal(year, localStore)
        );
      } else {
        setSummary(summarizeLocal(year, localStore));
      }
    } catch {
      setSummary(summarizeLocal(year, localStore));
    } finally {
      setMessage(`Rahmat! Siz ${year}-yilga ${star} ta yulduz berdingiz. Endi sharh yuboring!`);
      setSubmitting(false);
    }
  };

  const handleSendReview = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (clean.length < 3 || reviewSending) return;
    setReviewSending(true);
    setReviewNotice(null);
    try {
      await submitCommunityReview({
        year,
        rating: userVote ?? 5,
        text: clean,
        username: currentUser?.username,
      });
      setCustomReview('');
      setShowReviewPrompt(false);
      setReviewNotice('Sharhingiz darhol yuborildi va saytda ko‘rinmoqda!');
      onCommunityUpdated();
    } catch (err) {
      setReviewNotice(err instanceof Error ? err.message : 'Sharh yuborib bo‘lmadi.');
    } finally {
      setReviewSending(false);
    }
  };

  const activeStar = hovered || userVote || 0;
  const maxBucket = summary ? Math.max(1, ...summary.distribution) : 1;
  const publicReviews = community?.reviews ?? [];
  const visibleUserCount = community?.settings.showUserCountOnSite ? community.userCount : null;
  const visibleLeaderboard =
    community?.settings.showLeaderboardOnSite ? community.leaderboard : [];

  return (
    <section
      id="baholash"
      aria-label="Yilga yulduz berish va sharhlar"
      className="py-12 lg:py-16 bg-paper-alt border-b border-rule no-print scroll-mt-16"
    >
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-paper-pure border-2 border-ink p-6 sm:p-10 text-center">
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono text-lapis mb-2">
            <span>Jamoa bahosi · {year}-yil</span>
            {visibleUserCount !== null && (
              <span className="inline-flex items-center gap-1 border border-lapis/30 bg-paper-alt px-2 py-0.5 text-ink">
                <Users className="w-3 h-3 text-lapis" />
                <span>{visibleUserCount} ta ro‘yxatdan o‘tgan</span>
              </span>
            )}
          </div>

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
                  onClick={() => void handleVote(star)}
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
            <p className="text-xs font-mono text-lapis mb-3" role="status">
              {message}
            </p>
          )}
          {reviewNotice && (
            <p className="text-xs font-mono text-ink bg-paper-alt border border-lapis/40 inline-block px-3 py-1.5 mb-3" role="status">
              {reviewNotice}
            </p>
          )}

          {/* Review Composer with 3 one-click ready-made reviews */}
          {showReviewPrompt && (
            <div className="mt-4 text-left bg-paper-alt border border-rule-strong p-5 max-w-2xl mx-auto">
              <div className="flex items-center gap-2 text-sm font-serif font-bold text-ink mb-2">
                <MessageSquare className="w-4 h-4 text-lapis" />
                <span>Sharh yuboring (1 bosishda yoki o‘zingiz yozing)</span>
              </div>

              <p className="text-xs font-mono text-ink-soft mb-2.5">
                3 ta tayyor sharh — birini bossangiz darhol yuboriladi:
              </p>

              <div className="grid grid-cols-1 gap-2 mb-4">
                {QUICK_REVIEWS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={reviewSending}
                    onClick={() => void handleSendReview(preset)}
                    className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm bg-paper-pure border border-rule hover:border-lapis hover:text-lapis flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span>“{preset}”</span>
                    <Send className="w-3.5 h-3.5 shrink-0 text-lapis" />
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customReview}
                  onChange={(e) => setCustomReview(e.target.value)}
                  maxLength={280}
                  placeholder="Yoki o‘zingizning sharhingizni yozing..."
                  className="flex-1 h-10 px-3 bg-paper-pure border border-rule text-sm text-ink focus:border-lapis focus:outline-none"
                />
                <button
                  type="button"
                  disabled={reviewSending || customReview.trim().length < 3}
                  onClick={() => void handleSendReview(customReview)}
                  className="h-10 px-4 inline-flex items-center justify-center gap-1.5 bg-lapis text-paper-pure text-xs font-medium hover:bg-lapis-hover disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Yuborish</span>
                </button>
              </div>
            </div>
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

        {/* Public Leaderboard (shown ONLY when admin enables "Saytda ko‘rsatish") */}
        {visibleLeaderboard.length > 0 && (
          <div className="bg-paper-pure border border-rule p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="font-serif text-xl font-bold text-ink flex items-center gap-2">
                <Users className="w-5 h-5 text-lapis" />
                <span>Ro‘yxatdan o‘tganlar va yig‘ilgan yulduzlar</span>
              </h3>
              <span className="text-xs font-mono text-ink-soft">
                {visibleLeaderboard.length} nafar ishtirokchi
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="border border-rule bg-paper px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-mono text-ink-soft tabular-nums w-5">
                      #{idx + 1}
                    </span>
                    <span className="font-medium text-ink truncate">{entry.username}</span>
                  </div>
                  <span className="font-mono text-[#9A7418] font-semibold tabular-nums shrink-0">
                    {entry.starsGiven} ★
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Real Reviews visible to all users */}
        {publicReviews.length > 0 && (
          <div className="bg-paper-pure border border-rule p-5 sm:p-6">
            <h3 className="font-serif text-xl font-bold text-ink mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-lapis" />
              <span>Foydalanuvchilar sharhlari ({publicReviews.length})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {publicReviews.slice(0, 8).map((rev) => (
                <article key={rev.id} className="border border-rule bg-paper p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono mb-1.5">
                    <span className="font-semibold text-ink">{rev.username}</span>
                    <span className="text-[#C99B32]">
                      {'★'.repeat(rev.rating)} · {rev.year}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted leading-relaxed">{rev.text}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Clearly-labeled illustrative feature reviews explaining the whole site */}
        <div className="bg-paper-pure border border-rule p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <p className="text-[11px] font-mono text-lapis inline-flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Namuna fikrlar · Sayt imkoniyatlari haqida</span>
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-ink">
                Har bir bo‘lim bo‘yicha baho va tushuntirishlar
              </h3>
              <p className="text-xs text-ink-soft mt-1">
                Bu kartochkalar namunaviy fikrlardir (haqiqiy ovozlar yuqoridagi reytingga yoziladi). Yoqsa, tugmani bosib o‘z nomingizdan sharh qoldiring.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSampleSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-rule bg-paper text-ink hover:border-lapis hover:text-lapis transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Boshqa fikrlarni ko‘rish</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleSamples.map((item) => (
              <article
                key={item.id}
                className="border border-rule bg-paper p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-2">
                    <span className="text-lapis font-semibold">{item.tag}</span>
                    <span className="text-[#C99B32] tracking-tight" aria-label={`${item.rating} yulduz`}>
                      {'★'.repeat(item.rating)}
                      {'☆'.repeat(5 - item.rating)}
                    </span>
                  </div>
                  <p className="font-serif text-base font-bold text-ink mb-1.5">
                    {item.topic}
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    “{item.text}”
                  </p>
                </div>

                <div className="pt-2.5 border-t border-rule flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-ink-soft">Namuna fikr</span>
                  <button
                    type="button"
                    disabled={reviewSending}
                    onClick={() => void handleSendReview(item.text)}
                    className="inline-flex items-center gap-1 text-lapis hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>Shu fikrni yuborish</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
