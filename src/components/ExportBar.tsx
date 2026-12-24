import { useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Braces,
  Music,
  Film,
  Loader2,
  Presentation,
} from 'lucide-react';
import {
  downloadChronicleCsv,
  downloadChronicleJson,
  downloadChroniclePdf,
  downloadEraMusicWav,
  downloadPosterPng,
  downloadSlidesHtml,
  type ExportContext,
} from '../utils/exportBundle';

interface ExportBarProps {
  context: ExportContext;
  onOpenSlides: () => void;
  onExportMp4: () => void;
  isExportingMp4: boolean;
  mp4ProgressText?: string;
}

export function ExportBar({
  context,
  onOpenSlides,
  onExportMp4,
  isExportingMp4,
  mp4ProgressText,
}: ExportBarProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const runAction = async (key: string, fn: () => Promise<void> | void, successMsg: string) => {
    setBusyKey(key);
    setFeedback(null);
    try {
      await fn();
      setFeedback(successMsg);
      window.setTimeout(() => setFeedback(null), 3500);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Yuklab olishda xatolik yuz berdi.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section
      aria-label="Hodisamni yuklash va video slayd"
      className="py-8 bg-paper-alt border-b border-rule no-print"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-mono text-lapis mb-1">Hodisamni yuklash · {context.chronicle.year}-yil</p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink">
              Solnomani fayl, musiqa va video slayd ko‘rinishida saqlang
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSlides}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Slayd / Video ko‘rish</span>
            </button>

            <button
              type="button"
              onClick={onExportMp4}
              disabled={isExportingMp4}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-sky-ink bg-sky-deep hover:bg-sky-surface disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingMp4 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExportingMp4 ? mp4ProgressText || 'Tayyorlanmoqda...' : 'MP4 yuklab olish'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('slides', () => downloadSlidesHtml(context), 'Slayd to‘plami (HTML) yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-lapis/40 bg-paper-pure text-lapis hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Slayd yuklash</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('pdf', () => downloadChroniclePdf(context), 'PDF fayl yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('png', () => downloadPosterPng(context), 'PNG rasm yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'png' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>PNG</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('csv', () => downloadChronicleCsv(context), 'CSV jadval yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('json', () => downloadChronicleJson(context), 'JSON fayl yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Braces className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('wav', () => downloadEraMusicWav(context.chronicle), 'Davr musiqasi (WAV) yuklab olindi.')
              }
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-rule bg-paper-pure text-ink hover:bg-paper transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'wav' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Music className="w-3.5 h-3.5" />}
              <span>Musiqa (WAV)</span>
            </button>
          </div>
        </div>

        {feedback && (
          <p className="mt-3 text-xs font-mono text-lapis" role="status">
            {feedback}
          </p>
        )}
      </div>
    </section>
  );
}
