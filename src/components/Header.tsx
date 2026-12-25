import type { ActiveTab } from '../types/peopleLens.ts';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  activeTab: ActiveTab;
  archiveCount: number;
  journalCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onNewAnalysis: () => void;
}

export function Header({
  activeTab,
  archiveCount,
  journalCount,
  onSelectTab,
  onNewAnalysis,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'analisi', label: 'Analisi' },
    { id: 'archivio', label: `Collaboratori (${archiveCount})` },
    { id: 'diario', label: `Diario (${journalCount})` },
    { id: 'principi', label: 'Principi' },
  ];

  const handleNavigate = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-black/10">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        <button
          type="button"
          onClick={() => handleNavigate('analisi')}
          className="font-[var(--font-display)] text-[17px] font-bold tracking-[-0.03em] text-black whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black rounded-sm"
        >
          PeopleWork
        </button>

        <nav aria-label="Navigazione principale" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavigate(item.id)}
                className={`relative h-16 inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black ${
                  isActive ? 'text-black font-semibold' : 'text-neutral-500 hover:text-black'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-black"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNewAnalysis();
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Nuova analisi
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Chiudi menu' : 'Apri menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-black hover:bg-neutral-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="md:hidden bg-white border-t border-black/10 px-4 py-3 space-y-1"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavigate(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg tabular-nums transition-colors ${
                  isActive
                    ? 'bg-neutral-100 text-black font-semibold'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-black'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNewAnalysis();
              }}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors"
            >
              Nuova analisi
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
