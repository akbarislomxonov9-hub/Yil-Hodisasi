interface FooterProps {
  onJumpYear: (year: number) => void;
}

const DECADE_JUMPS = [
  { label: '1950-yillar', year: 1958 },
  { label: '1960-yillar', year: 1969 },
  { label: '1970-yillar', year: 1977 },
  { label: '1980-yillar', year: 1985 },
  { label: '1990-yillar', year: 1991 },
  { label: '2000-yillar', year: 2002 },
  { label: '2010-yillar', year: 2016 },
  { label: '2020-yillar', year: 2024 },
];

export function Footer({ onJumpYear }: FooterProps) {
  return (
    <footer className="py-12 bg-paper text-ink-muted">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 mb-8 border-b border-rule">
          <div>
            <p className="font-serif text-xl font-bold text-ink">Vaqt Solnomasi</p>
            <p className="mt-1 text-sm text-ink-soft max-w-md">
              1950–2026-yillar oralig‘idagi tarixiy xronika, madaniyat, matbuot, tungi osmon va
              kundalik hayot arxivi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono no-print">
            {DECADE_JUMPS.map((item) => (
              <button
                key={item.year}
                type="button"
                onClick={() => onJumpYear(item.year)}
                className="text-ink-muted hover:text-lapis transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-soft">
          <p>© 2026 Vaqt Solnomasi. Barcha ma’lumotlar ma’rifiy va tarixiy-tanishtiruv maqsadida jamlangan.</p>
          <p className="font-mono tabular-nums">1950 — 2026 · 77 yillik arxiv</p>
        </div>
      </div>
    </footer>
  );
}
