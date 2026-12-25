import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  Coffee,
  Gamepad2,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  RotateCcw,
  Trash2,
  Download,
} from 'lucide-react';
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
  'Tug‘ilgan sanangiz bo‘yicha arxiv ochilmoqda',
  'Open-Meteo dan o‘sha qishda yog‘gan qor o‘lchanmoqda',
  'Vikipediya tarixiy voqealari va O‘zbekiston sahifalari izlanmoqda',
  'Qushlar, taomlar, dunyo xaritasi va mevalar yig‘ilmoqda',
  'Natijalar solnomaga chiroyli tartibda joylanmoqda',
];

const DRAW_COLORS = [
  { hex: '#1A1918', label: 'Siyoh qora' },
  { hex: '#1B3B6F', label: 'Lapis ko‘k' },
  { hex: '#9E3A2F', label: 'Qizil' },
  { hex: '#C99B32', label: 'Oltin' },
  { hex: '#2E6A4E', label: 'Yashil' },
  { hex: '#5B3E6E', label: 'Binafsha' },
  { hex: '#F9F8F4', label: 'O‘chirg‘ich' },
];

function AstrolabeTimeSpinner({ year }: { year: number }) {
  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center" aria-hidden="true">
      {/* Subtle golden outer halo pulse */}
      <span className="absolute inset-0 rounded-full border border-sky-gold/55 animate-ring-pulse" />

      {/* Outer rotating ring */}
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 w-full h-full animate-spin"
        style={{ animationDuration: '14s' }}
      >
        <circle
          cx="40"
          cy="40"
          r="35"
          fill="none"
          stroke="#C9B282"
          strokeWidth="1.5"
          strokeDasharray="4 5"
        />
        <circle cx="40" cy="5" r="3" fill="#1B3B6F" />
        <circle cx="75" cy="40" r="2.2" fill="#9E3A2F" />
      </svg>

      {/* Inner counter-rotating compass ring */}
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] animate-spin"
        style={{ animationDuration: '7s', animationDirection: 'reverse' }}
      >
        <circle
          cx="40"
          cy="40"
          r="28"
          fill="none"
          stroke="#1B3B6F"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="10 6"
        />
        <polygon points="40,10 43,16 37,16" fill="#C9B282" />
      </svg>

      {/* Center year medallion */}
      <div className="w-10 h-10 rounded-full bg-sky-deep text-sky-gold font-mono text-[10px] font-semibold flex items-center justify-center border border-sky-gold/60 shadow-sm tabular-nums">
        {year}
      </div>
    </div>
  );
}

function CoffeeCupVisual({ sips, onSip }: { sips: number; onSip: () => void }) {
  const fillLevel = Math.max(0.18, 1 - (sips % 5) * 0.18);
  return (
    <div className="flex flex-col items-center text-center py-3">
      <button
        type="button"
        onClick={onSip}
        className="group relative cursor-pointer focus:outline-none"
        aria-label="Kofedan bir qultum ichish"
      >
        <svg width="152" height="136" viewBox="0 0 160 146" className="mx-auto">
          <path
            d="M58 44 Q52 30 60 18 Q66 8 58 2"
            fill="none"
            stroke="#C9B282"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="animate-steam-1"
          />
          <path
            d="M78 40 Q84 26 76 14 Q70 6 78 0"
            fill="none"
            stroke="#1B3B6F"
            strokeOpacity="0.55"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="animate-steam-2"
          />
          <path
            d="M98 44 Q92 30 100 18 Q106 8 98 2"
            fill="none"
            stroke="#C9B282"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="animate-steam-3"
          />
          <ellipse cx="78" cy="126" rx="56" ry="10" fill="#E6E1D6" stroke="#CFC9BC" strokeWidth="1.5" />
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
          <path
            d="M36 56 L120 56 L112 114 Q109 124 78 124 Q47 124 44 114 Z"
            fill="#F9F8F4"
            stroke="#1A1918"
            strokeWidth="2"
          />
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

      <p className="mt-1 font-serif text-lg font-semibold text-ink">
        Keling, ungacha bir chashka kofe ichib turamiz
      </p>
      <p className="mt-1 text-xs text-ink-muted max-w-sm">
        Chashkaga bosib bir qultum iching — ma’lumotlar orqa fonda tezkor yig‘ilmoqda.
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
    <div className="py-1">
      <div className="flex items-center justify-between text-xs font-mono text-ink-muted mb-2 tabular-nums">
        <span>Yulduz tutish ({year})</span>
        <span>
          Ball: <strong className="text-ink">{score}</strong> · Rekord: {best} · Seriya: {streak}
        </span>
      </div>
      <div className="relative w-full h-48 bg-sky-deep border border-rule-strong overflow-hidden select-none">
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
          Oltin yulduz (+10) yoki kofe (+5) ga tez bosing
        </p>
      </div>
    </div>
  );
}

function MiniDrawingPad({ year }: { year: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [color, setColor] = useState(DRAW_COLORS[1].hex);
  const [brushSize, setBrushSize] = useState(4);
  const [strokeCount, setStrokeCount] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#F9F8F4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle sketchbook grid lines
    ctx.strokeStyle = 'rgba(27, 59, 111, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 28; x < canvas.width; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 28; y < canvas.height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
  }, []);

  const getPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPos(e);
    lastPointRef.current = pt;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handleMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPos(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPointRef.current = pt;
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      historyRef.current = [...historyRef.current.slice(-14), ctx.getImageData(0, 0, canvas.width, canvas.height)];
      setStrokeCount((c) => c + 1);
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    if (prev) ctx.putImageData(prev, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#F9F8F4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
    setStrokeCount(0);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaqt-solnomasi-rasm-${year}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Rang tanlash">
          {DRAW_COLORS.map((swatch) => (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => setColor(swatch.hex)}
              title={swatch.label}
              aria-label={swatch.label}
              style={{ backgroundColor: swatch.hex }}
              className={`w-6 h-6 border cursor-pointer transition-transform ${
                color === swatch.hex
                  ? 'border-ink scale-110 ring-2 ring-lapis/40'
                  : 'border-rule-strong hover:scale-105'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {[2, 5, 10].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setBrushSize(sz)}
              className={`w-7 h-7 inline-flex items-center justify-center border cursor-pointer ${
                brushSize === sz ? 'border-lapis bg-lapis/10' : 'border-rule bg-paper'
              }`}
              title={`Chiziq qalinligi: ${sz}px`}
              aria-label={`Qalinlik ${sz}`}
            >
              <span
                className="rounded-full bg-ink block"
                style={{ width: `${Math.min(12, sz + 2)}px`, height: `${Math.min(12, sz + 2)}px` }}
              />
            </button>
          ))}

          <button
            type="button"
            onClick={handleUndo}
            className="w-7 h-7 inline-flex items-center justify-center border border-rule bg-paper text-ink-muted hover:text-ink cursor-pointer"
            title="Ortga qaytarish"
            aria-label="Ortga qaytarish"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="w-7 h-7 inline-flex items-center justify-center border border-rule bg-paper text-ink-muted hover:text-crimson cursor-pointer"
            title="Tozalash"
            aria-label="Tozalash"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-7 px-2 inline-flex items-center gap-1 border border-rule bg-paper text-[11px] font-medium text-lapis hover:bg-paper-alt cursor-pointer"
            title="Rasmni saqlash"
          >
            <Download className="w-3 h-3" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={210}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
        className="w-full h-[185px] sm:h-[205px] block border border-rule-strong bg-paper cursor-crosshair touch-none"
        aria-label="Kutish paytida rasm chizish taxtasi"
      />
      <p className="text-[11px] font-mono text-ink-soft flex items-center justify-between">
        <span>Sichqoncha yoki barmoq bilan chizing — saqlab qo‘yishingiz ham mumkin</span>
        <span className="tabular-nums">Chiziqlar: {strokeCount}</span>
      </p>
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
  const [tab, setTab] = useState<'draw' | 'coffee' | 'game'>('draw');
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
  const stepIndex = Math.min(PROGRESS_STEPS.length - 1, Math.floor(elapsedSec / 2));
  const targetSec = 10;
  const remainingSec = Math.max(0, targetSec - elapsedSec);
  const remMins = Math.floor(remainingSec / 60);
  const remSecs = remainingSec % 60;
  const timeStr = `${String(remMins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
  const progressPct =
    status === 'done'
      ? 100
      : status === 'error'
        ? 100
        : Math.min(96, Math.round((elapsedSec / targetSec) * 88 + 8));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 backdrop-blur-xs p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="research-modal-title"
    >
      <div className="w-full max-w-2xl bg-paper border-2 border-ink shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-rule bg-paper-pure">
          <div className="flex items-center gap-4 min-w-0">
            {status === 'loading' && <AstrolabeTimeSpinner year={birthDate.year} />}
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-lapis">
                Manbalardan yig‘ish · {dateText}
              </p>
              <h2 id="research-modal-title" className="font-serif text-lg sm:text-xl font-bold text-ink truncate">
                {status === 'loading'
                  ? '~10 soniya ichida to‘liq yig‘ilmoqda...'
                  : status === 'done'
                    ? 'Solnoma yangi manbalar bilan boyitildi'
                    : 'Tashqi manbaga ulanib bo‘lmadi'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 shrink-0 inline-flex items-center justify-center border border-rule text-ink-muted hover:text-ink hover:bg-paper-alt cursor-pointer"
            aria-label="Oynani yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {status === 'loading' && (
            <>
              <div className="mb-4">
                <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-ink-soft mb-1.5">
                  <span className="truncate">{PROGRESS_STEPS[stepIndex]}</span>
                  <span className="shrink-0 text-lapis font-semibold">
                    {remainingSec > 0 ? `Qoldi: ${timeStr}` : 'Yakunlanmoqda...'}
                  </span>
                </div>
                <div className="relative w-full h-2.5 bg-paper-alt border border-rule overflow-hidden">
                  <div
                    className="relative h-full bg-gradient-to-r from-lapis via-[#2E5B9A] to-[#C99B32] transition-all duration-700 overflow-hidden"
                    style={{ width: `${progressPct}%` }}
                  >
                    <span
                      className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shimmer"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 bg-paper-alt border border-rule mb-4">
                <button
                  type="button"
                  onClick={() => setTab('draw')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'draw' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Rasm chizish</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('coffee')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'coffee' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Kofe tanaffusi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('game')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'game' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>O‘yincha</span>
                </button>
              </div>

              <div className="border border-rule bg-paper-pure px-4 py-3">
                {tab === 'draw' ? (
                  <MiniDrawingPad year={birthDate.year} />
                ) : tab === 'coffee' ? (
                  <CoffeeCupVisual sips={sips} onSip={() => setSips((n) => n + 1)} />
                ) : (
                  <MiniCatchGame year={birthDate.year} />
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-ink-soft">
                  Ungacha rasm chizing, kofe iching yoki yulduz tuting
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="font-medium text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer shrink-0"
                >
                  Fonda davom ettirish
                </button>
              </div>
            </>
          )}

          {status === 'done' && (
            <div className="text-center py-4">
              <div className="relative w-14 h-14 mx-auto mb-3 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-lapis/35 animate-ring-pulse" aria-hidden="true" />
                <CheckCircle2 className="w-12 h-12 text-lapis animate-pop-in" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-ink mb-2">
                Barcha ma’lumotlar tayyor
              </h3>
              <p className="text-sm text-ink-muted max-w-md mx-auto mb-6">
                {dateText} uchun qushlar, mashhur taomlar, qishki qor, dunyo xaritasi va mavsumiy mevalar {sourceCount > 0 ? `${sourceCount} ta tasdiqlangan manba` : 'qidiruv natijalari'} asosida yangilandi.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors cursor-pointer"
              >
                <span>Yopish</span>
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
