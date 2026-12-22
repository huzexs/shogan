import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  onReserveClick: () => void;
}

const NAV_LINKS = [
  { label: 'Menu', href: '#menu' },
  { label: 'Reservations', href: '#reservations' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Visit', href: '#visit' },
];

export function Navbar({ onReserveClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-obsidian/92 backdrop-blur-md border-b hairline">
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <a
          href="#top"
          className="font-display text-2xl md:text-[26px] font-medium tracking-[0.06em] text-ivory hover:text-bronze transition-colors whitespace-nowrap shrink-0"
        >
          Shogan
        </a>

        {/* Zone 2: 4 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[13px] font-medium tracking-[0.02em] text-stone"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-ivory transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-bronze"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReserveClick}
            className="hidden md:inline-flex items-center justify-center px-5 py-2.5 bg-bronze text-obsidian text-[13px] font-semibold tracking-[0.01em] hover:bg-bronze-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze"
          >
            Reserve Table
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-ivory border hairline hover:border-bronze transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-smoked border-t hairline px-6 py-5 space-y-4">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-base text-ivory/90 hover:text-bronze py-1.5 border-b hairline last:border-b-0 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onReserveClick();
            }}
            className="w-full py-3 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors cursor-pointer"
          >
            Reserve Table
          </button>
        </div>
      )}
    </header>
  );
}
