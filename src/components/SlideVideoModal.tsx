import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Download,
  Loader2,
  Image as ImageIcon,
  Presentation,
} from 'lucide-react';
import { eraAudio } from '../utils/eraAudio';
import {
  buildSlidesForChronicle,
  downloadSlidePng,
  downloadSlidesHtml,
  drawSlideToCanvas,
  loadImageSafe,
  type ExportContext,
} from '../utils/exportBundle';

interface SlideVideoModalProps {
  open: boolean;
  onClose: () => void;
  context: ExportContext;
  onExportMp4: () => void;
  isExportingMp4: boolean;
  mp4Progress: number;
  mp4ProgressText: string;
}

const SLIDE_DURATION_MS = 4500;

export function SlideVideoModal({
  open,
  onClose,
  context,
  onExportMp4,
  isExportingMp4,
  mp4Progress,
  mp4ProgressText,
}: SlideVideoModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [savingSlide, setSavingSlide] = useState(false);
  const photosRef = useRef<Record<string, HTMLImageElement | null>>({});

  const slides = useMemo(() => buildSlidesForChronicle(context), [context]);
  const safeIdx = Math.min(slideIdx, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIdx];

  // Preload celebrity photos referenced by slides
  useEffect(() => {
    if (!open) return;
    let active = true;
    for (const s of slides) {
      if (s.photoUrl && !(s.id in photosRef.current)) {
        void loadImageSafe(s.photoUrl).then((img) => {
          if (active) photosRef.current[s.id] = img;
        });
      }
    }
    return () => {
      active = false;
    };
  }, [open, slides]);

  // Reset on open
  useEffect(() => {
    if (open) {
      setSlideIdx(0);
      setProgress(0);
      setPlaying(true);
    } else {
      eraAudio.stop();
    }
  }, [open]);

  // Play synchronized era music while modal is open & playing & unmuted
  useEffect(() => {
    if (!open || !playing || muted) {
      eraAudio.stop();
      return;
    }
    eraAudio.start(
      context.chronicle.decade.chords,
      context.chronicle.decade.tempoMs,
      context.chronicle.decade.decade
    );
    return () => {
      eraAudio.stop();
    };
  }, [open, playing, muted, context.chronicle.decade]);

  // Animation loop advancing slide & drawing live Canvas
  useEffect(() => {
    if (!open || !currentSlide) return;
    let rafId = 0;
    let lastTs = performance.now();
    let localProgress = progress;

    const renderFrame = (p: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext('2d');
      if (!c) return;
      drawSlideToCanvas(c, currentSlide, canvas.width, canvas.height, p, photosRef.current[currentSlide.id]);
    };

    renderFrame(localProgress);

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      if (playing) {
        localProgress += dt / SLIDE_DURATION_MS;
        if (localProgress >= 1) {
          localProgress = 0;
          setProgress(0);
          setSlideIdx((prev) => (prev + 1) % slides.length);
          return;
        }
        setProgress(localProgress);
      }
      renderFrame(localProgress);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, currentSlide, playing, slides.length]);

  if (!open || !currentSlide) return null;

  const handleSelectSlide = (idx: number) => {
    setProgress(0);
    setSlideIdx((idx + slides.length) % slides.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B101B]/95 p-3 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Video slayd namoyishi"
    >
      <div className="w-full max-w-5xl flex flex-col gap-3">
        {/* Top bar */}
        <div className="flex items-center justify-between text-sky-ink px-1">
          <div>
            <p className="text-[11px] font-mono text-sky-gold">
              Video slayd · {context.chronicle.year}-yil ({safeIdx + 1}/{slides.length})
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-bold">
              {currentSlide.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSavingSlide(true);
                void downloadSlidePng(
                  currentSlide,
                  context.chronicle.year,
                  safeIdx,
                  photosRef.current[currentSlide.id]
                ).finally(() => setSavingSlide(false));
              }}
              disabled={savingSlide}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-sky-ink/30 text-sky-ink hover:bg-sky-surface disabled:opacity-60 cursor-pointer"
              title="Hozirgi slaydni PNG rasm sifatida yuklab olish"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{savingSlide ? 'Saqlanmoqda...' : 'Slayd PNG'}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSlidesHtml(context)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-sky-ink/30 text-sky-ink hover:bg-sky-surface cursor-pointer"
              title="Barcha slaydlarni oflayn HTML fayl qilib yuklab olish"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Barcha slaydlar</span>
            </button>
            <button
              type="button"
              onClick={onExportMp4}
              disabled={isExportingMp4}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-sky-gold text-sky-deep hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {isExportingMp4 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExportingMp4 ? `MP4: ${mp4Progress}%` : 'MP4 yuklab olish'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/30 text-sky-ink hover:bg-sky-surface cursor-pointer"
              aria-label="Video slaydni yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Live Canvas Player */}
        <div className="relative w-full aspect-video bg-ink border border-sky-gold/40 shadow-2xl overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full block"
          />
          {isExportingMp4 && (
            <div className="absolute inset-x-0 bottom-0 bg-ink/85 text-sky-ink px-4 py-2.5 flex items-center justify-between gap-4 text-xs font-mono">
              <span>{mp4ProgressText}</span>
              <div className="w-48 h-2 bg-sky-surface overflow-hidden">
                <div
                  className="h-full bg-sky-gold transition-all"
                  style={{ width: `${mp4Progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Transport controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-sky-ink px-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectSlide(safeIdx - 1)}
              className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/25 hover:bg-sky-surface cursor-pointer"
              aria-label="Oldingi slayd"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-2 h-9 px-4 bg-lapis text-paper-pure text-xs font-medium hover:bg-lapis-hover cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Pauza' : 'Davom etish'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectSlide(safeIdx + 1)}
              className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/25 hover:bg-sky-surface cursor-pointer"
              aria-label="Keyingi slayd"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/25 hover:bg-sky-surface cursor-pointer"
              aria-label={muted ? 'Musiqani yoqish' : 'Musiqani o‘chirish'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSlide(i)}
                className={`h-2 transition-all cursor-pointer ${
                  i === safeIdx ? 'w-8 bg-sky-gold' : 'w-2.5 bg-sky-ink/30 hover:bg-sky-ink/60'
                }`}
                aria-label={`${i + 1}-slayd: ${s.title}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
