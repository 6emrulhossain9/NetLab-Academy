import React from 'react';
import {
  BookOpen,
  Cpu,
  Wrench,
  Target,
  Search,
  Moon,
  Sun,
  Menu,
  Sparkles,
} from 'lucide-react';

export type WorkspaceMode = 'learn' | 'practice' | 'lab' | 'toolkit';

interface TopBarProps {
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onToggleTutor: () => void;
  tutorOpen: boolean;
  onToggleMobileMenu: () => void;
  onGoHome: () => void;
}

const NAV_ITEMS: { id: WorkspaceMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: Target },
  { id: 'lab', label: 'Net Lab', icon: Cpu },
  { id: 'toolkit', label: 'Toolkit', icon: Wrench },
];

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onModeChange,
  theme,
  onToggleTheme,
  onOpenSearch,
  onToggleTutor,
  tutorOpen,
  onToggleMobileMenu,
  onGoHome,
}) => {
  return (
    <header className="nl-topbar sticky top-0 z-30 flex h-[56px] w-full shrink-0 items-center justify-between gap-3 px-3 sm:px-5">
      {/* Left: Mobile Menu + Brand + Nav Tabs */}
      <div className="flex items-center gap-3 sm:gap-5 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Toggle curriculum sidebar"
          className="nl-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-lg lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          aria-label="NetLab Academy — home"
          className="flex shrink-0 items-center gap-2.5 text-left cursor-pointer group"
        >
          {/* Custom tactile node-link isometric brand icon */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="9" y="2.5" width="10" height="7" rx="2" fill="var(--green)" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x="2.5" y="18.5" width="9" height="7" rx="2" fill="var(--amber)" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x="16.5" y="18.5" width="9" height="7" rx="2" fill="var(--violet)" stroke="var(--ink)" strokeWidth="1.6" />
            <path d="M14 9.5V14M14 14H7V18.5M14 14H21V18.5" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="flex items-center text-[15px] font-extrabold tracking-tight text-[var(--ink)] whitespace-nowrap">
            NetLab&nbsp;
            <span
              className="rounded px-1 py-0.5 leading-none"
              style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
            >
              Academy
            </span>
          </span>
        </button>

        {/* Primary Mode Navigation (4 real workspaces) */}
        <nav aria-label="Primary workspaces" className="hidden md:flex items-center gap-1.5 ml-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={
                  active
                    ? 'nl-btn-pop flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer'
                    : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink-2)] hover:bg-[var(--card)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
                }
                style={
                  active
                    ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                    : undefined
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Search + AI Instructor + Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search lessons and protocols"
          className="nl-btn-ghost flex h-9 items-center gap-2 rounded-lg px-2.5 sm:px-3 text-[12px] text-[var(--muted)] cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden xl:inline whitespace-nowrap">Search lessons &amp; protocols…</span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleTutor}
          aria-pressed={tutorOpen}
          aria-label="Open AI Networking Instructor"
          className={
            tutorOpen
              ? 'nl-btn-pop-sm flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-bold whitespace-nowrap cursor-pointer'
              : 'nl-btn-ghost flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap cursor-pointer'
          }
          style={
            tutorOpen
              ? { backgroundColor: 'var(--violet)', color: 'var(--violet-ink)' }
              : undefined
          }
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">AI Tutor</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          className="nl-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-lg cursor-pointer"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
