import { useEffect, useState } from 'react';
import { Coffee, Gamepad2, CheckCircle2, AlertCircle, X, ArrowRight } from 'lucide-react';
import { UZBEK_MONTHS_GENITIVE, type BirthDate } from '../data';

interface ResearchLoadingModalProps {
  open: boolean;
  birthDate: BirthDate;
  status: 'loading' | 'done' | 'error';
  errorMessage?: string | null;
  sourceCount?: number;
  onClose: () => void;
  onRetry?: () => void;
}

const PROGRESS_STEPS = [
  'Tug‘ilgan sanangiz bo‘yicha arxiv so‘rovi yuborilmoqda',
  'Tarixiy voqealar va gazeta manbalari tekshirilmoqda',
  'O‘sha yilgi mashhur qushlar, taomlar va qishki qor izlanmoqda',
  'Dunyo xaritasi va mavsumiy mevalar boyitilmoqda',
  'Natijalar solnomaga tartiblab joylanmoqda',
];

function CoffeeCupVisual({ sips, onSip }: { sips: number; onSip: () => void }) {
  const fillLevel = Math.max(0.18, 1 - (sips % 5) * 0.18);
  return (
    <div className="flex flex-col items-center text-center py-4">
      <button
        type="button"
        onClick={onSip}
        className="group relative cursor-pointer focus:outline-none"
        aria-label="Kofedan bir qultum ichish"
      >
        <svg width="160" height="146" viewBox="0 0 160 146" className="mx-auto">
          {/* Rising steam paths */}
          <path
            d="M58 44 Q52 30 60 18 Q66 8 58 2"
            fill="none"
            stroke="#C9B282"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="animate-pulse"
          />
          <path
            d="M78 40 Q84 26 76 14 Q70 6 78 0"
            fill="none"
            stroke="#1B3B6F"
            strokeOpacity="0.45"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="animate-pulse"
          />
          <path
            d="M98 44 Q92 30 100 18 Q106 8 98 2"
            fill="none"
            stroke="#C9B282"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="animate-pulse"
          />
          {/* Saucer */}
          <ellipse cx="78" cy="126" rx="56" ry="10" fill="#E6E1D6" stroke="#CFC9BC" strokeWidth="1.5" />
          {/* Cup handle */}
          <path
            d="M118 68 C142 68 142 104 114 104"
            fill="none"
            stroke="#1B3B6F"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M118 68 C134 68 134 104 114 104"
            fill="none"
            stroke="#F9F8F4"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Cup body */}
          <path
            d="M36 56 L120 56 L112 114 Q109 124 78 124 Q47 124 44 114 Z"
            fill="#F9F8F4"
            stroke="#1A1918"
            strokeWidth="2"
          />
          {/* Liquid fill */}
          <ellipse
            cx="78"
            cy={56 + (1 - fillLevel) * 14}
            rx={38 - (1 - fillLevel) * 4}
            ry="7"
            fill="#5C3A21"
          />
          <text
            x="78"
            y="95"
            textAnchor="middle"
            fill="#1B3B6F"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
          >
            {sips % 5 === 4 ? 'YANA!' : 'KOFE'}
          </text>
        </svg>
      </button>

      <p className="mt-2 font-serif text-lg font-semibold text-ink">
        Keling, ungacha bir chashka kofe ichib turamiz
      </p>
      <p className="mt-1 text-sm text-ink-muted max-w-sm">
        Haqiqiy manbalardan ma’lumot yig‘ish odatda 1–2 daqiqa oladi. Chashkaga bosib bir qultum ichishingiz mumkin.
      </p>
      <p className="mt-2 text-xs font-mono text-lapis tabular-nums">
        Ichilgan qultumlar: {sips} · Tayyorlangan chashka: {Math.floor(sips / 5) + 1}
      </p>
    </div>
  );
}

interface StarTarget {
  id: number;
  x: number;
  y: number;
  kind: 'star' | 'coffee';
}

function MiniCatchGame({ year }: { year: number }) {
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [target, setTarget] = useState<StarTarget>({ id: 1, x: 48, y: 45, kind: 'star' });
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const moveTimer = window.setInterval(() => {
      setTarget((prev) => ({
        id: prev.id + 1,
        x: 12 + Math.random() * 76,
        y: 16 + Math.random() * 68,
        kind: Math.random() > 0.35 ? 'star' : 'coffee',
      }));
    }, 1500);
    return () => window.clearInterval(moveTimer);
  }, []);

  const handleCatch = () => {
    const pts = target.kind === 'star' ? 10 : 5;
    setScore((prev) => {
      const next = prev + pts;
      if (next > best) setBest(next);
      return next;
    });
    setStreak((s) => s + 1);
    setTarget((prev) => ({
      id: prev.id + 1,
      x: 12 + Math.random() * 76,
      y: 16 + Math.random() * 68,
      kind: Math.random() > 0.35 ? 'star' : 'coffee',
    }));
  };

  return (
    <div className="py-2">
      <div className="flex items-center justify-between text-xs font-mono text-ink-muted mb-2 tabular-nums">
        <span>Yulduz tutish o‘yini ({year})</span>
        <span>
          Ball: <strong className="text-ink">{score}</strong> · Rekord: {best} · Seriya: {streak}
        </span>
      </div>
      <div className="relative w-full h-48 bg-sky-deep border border-rule-strong overflow-hidden select-none">
        {/* Background static stars */}
        <div className="absolute inset-0 opacity-30 pointer-events-none">
          <div className="w-1 h-1 bg-sky-gold absolute top-6 left-10" />
          <div className="w-1 h-1 bg-sky-ink absolute top-14 right-14" />
          <div className="w-1 h-1 bg-sky-ink absolute bottom-10 left-24" />
          <div className="w-1 h-1 bg-sky-gold absolute bottom-8 right-24" />
        </div>

        <button
          key={target.id}
          type="button"
          onClick={handleCatch}
          style={{ left: `${target.x}%`, top: `${target.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-sky-gold text-sky-deep font-serif font-bold text-lg flex items-center justify-center shadow-sm hover:scale-110 transition-transform cursor-pointer"
          aria-label="Nishonni tutish"
        >
          {target.kind === 'star' ? '★' : '☕'}
        </button>

        <p className="absolute bottom-2 left-3 text-[11px] font-mono text-sky-ink/70 pointer-events-none">
          Oltin yulduzga (+10) yoki kofega (+5) tez bosing
        </p>
      </div>
    </div>
  );
}

export function ResearchLoadingModal({
  open,
  birthDate,
  status,
  errorMessage,
  sourceCount = 0,
  onClose,
  onRetry,
}: ResearchLoadingModalProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [tab, setTab] = useState<'coffee' | 'game'>('coffee');
  const [sips, setSips] = useState(0);

  useEffect(() => {
    if (!open || status !== 'loading') {
      if (!open) setElapsedSec(0);
      return;
    }
    setElapsedSec(0);
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [open, status]);

  if (!open) return null;

  const dateText = `${birthDate.year}-yil, ${birthDate.day}-${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]}`;
  const stepIndex = Math.min(PROGRESS_STEPS.length - 1, Math.floor(elapsedSec / 6));
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progressPct =
    status === 'done' ? 100 : status === 'error' ? 100 : Math.min(94, Math.round((elapsedSec / 75) * 100 + 8));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="research-modal-title"
    >
      <div className="w-full max-w-xl bg-paper border-2 border-ink shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule bg-paper-pure">
          <div>
            <p className="text-[11px] font-mono text-lapis">
              Manbalardan yig‘ish · {dateText}
            </p>
            <h2 id="research-modal-title" className="font-serif text-xl font-bold text-ink">
              {status === 'loading'
                ? 'Ma’lumotlar yig‘ilmoqda (1–2 daqiqa)'
                : status === 'done'
                  ? 'Solnoma yangi manbalar bilan boyitildi'
                  : 'Tashqi manbaga ulanib bo‘lmadi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center border border-rule text-ink-muted hover:text-ink hover:bg-paper-alt cursor-pointer"
            aria-label="Oynani yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {status === 'loading' && (
            <>
              <p className="text-sm text-ink-muted leading-relaxed mb-4">
                Tug‘ilgan kuningiz haqidagi hodisalar, qushlar, eng ko‘p yeyilgan taomlar, qishda yog‘gan qor va mavsumiy mevalar haqiqiy manbalardan yig‘ilmoqda. Jarayon taxminan <strong>1–2 daqiqa</strong> vaqt oladi.
              </p>

              <div className="mb-4">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-ink-soft mb-1.5">
                  <span>{PROGRESS_STEPS[stepIndex]}</span>
                  <span>{timeStr}</span>
                </div>
                <div className="w-full h-2 bg-paper-alt border border-rule overflow-hidden">
                  <div
                    className="h-full bg-lapis transition-all duration-700"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 bg-paper-alt border border-rule mb-4">
                <button
                  type="button"
                  onClick={() => setTab('coffee')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'coffee' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Kofe tanaffusi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('game')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'game' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>O‘yincha o‘ynash</span>
                </button>
              </div>

              <div className="border border-rule bg-paper-pure px-4 py-3">
                {tab === 'coffee' ? (
                  <CoffeeCupVisual sips={sips} onSip={() => setSips((n) => n + 1)} />
                ) : (
                  <MiniCatchGame year={birthDate.year} />
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  Fonda davom ettirish
                </button>
              </div>
            </>
          )}

          {status === 'done' && (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-lapis mx-auto mb-3" />
              <h3 className="font-serif text-2xl font-bold text-ink mb-2">
                Barcha ma’lumotlar tayyor
              </h3>
              <p className="text-sm text-ink-muted max-w-md mx-auto mb-6">
                {dateText} uchun qushlar, mashhur taomlar, qishki qor, dunyo xaritasi va mavsumiy mevalar {sourceCount > 0 ? `${sourceCount} ta tasdiqlangan manba` : 'qidiruv natijalari'} asosida qo‘shildi.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover cursor-pointer"
              >
                <span>Natijalarni ko‘rish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-4">
              <AlertCircle className="w-12 h-12 text-crimson mx-auto mb-3" />
              <h3 className="font-serif text-2xl font-bold text-ink mb-2">
                Ma’lumot yig‘ib bo‘lmadi
              </h3>
              <p className="text-sm text-ink-muted max-w-md mx-auto mb-6">
                {errorMessage || 'Tashqi manbaga ulanishda xatolik yuz berdi. Mahalliy arxiv bilan davom etishingiz mumkin.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-5 py-2.5 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover cursor-pointer"
                  >
                    Qayta urinish
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-sm font-medium border border-rule text-ink hover:bg-paper-alt cursor-pointer"
                >
                  Arxivni ko‘rish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
