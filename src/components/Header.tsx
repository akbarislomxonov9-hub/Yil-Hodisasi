import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onSelectYearClick: () => void;
}

const NAV_LINKS = [
  { href: '#hodisalar', label: 'Hodisalar' },
  { href: '#gazeta', label: 'Gazeta' },
  { href: '#madaniyat', label: 'Musiqa va kino' },
  { href: '#yulduzlar', label: 'Yulduzlar' },
  { href: '#hayot', label: 'Hayot va moda' },
];

export function Header({ onSelectYearClick }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-serif text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          Vaqt Solnomasi
        </a>

        <nav
          aria-label="Asosiy bo‘limlar"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-ink underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onSelectYearClick();
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yilni tanlash
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-ink border border-rule hover:bg-paper-alt transition-colors cursor-pointer"
            aria-label={menuOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-rule bg-paper px-4 py-4">
          <nav className="flex flex-col gap-3 text-sm font-medium text-ink-muted">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-1.5 hover:text-ink border-b border-rule/60 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onSelectYearClick();
              }}
              className="mt-2 w-full px-4 py-2.5 text-sm font-medium text-paper-pure bg-lapis hover:bg-lapis-hover transition-colors cursor-pointer"
            >
              Yilni tanlash
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
