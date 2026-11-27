import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, BookOpen, Radio, Wrench } from 'lucide-react';
import { CURRICULUM_MODULES } from '../data/curriculum';
import { PROTOCOL_CATALOG } from '../data/protocolsAndPackets';
import { WorkspaceMode } from './TopBar';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectLesson: (lessonId: string) => void;
  onJumpToWorkspace: (mode: WorkspaceMode) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onSelectLesson,
  onJumpToWorkspace,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lessons = CURRICULUM_MODULES.flatMap((m) =>
      m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        subtitle: l.subtitle,
        moduleLabel: `${m.number}. ${m.title}`,
        difficulty: l.difficulty,
      }))
    ).filter(
      (l) =>
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q) ||
        l.moduleLabel.toLowerCase().includes(q)
    );

    const protocols = PROTOCOL_CATALOG.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.ports.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
    );

    return { lessons: lessons.slice(0, 8), protocols: protocols.slice(0, 5) };
  }, [query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search lessons and networking protocols"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16"
      onClick={onClose}
    >
      <div
        className="nl-sheet w-full max-w-[640px] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--line)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, protocols (TCP, BGP, VLAN, CIDR, OSPF, DNS)…"
            className="w-full bg-transparent text-[13px] font-medium text-[var(--ink)] placeholder:text-[var(--muted-2)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="nl-scroll max-h-[420px] overflow-y-auto p-3 space-y-4">
          {results.lessons.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                Curriculum Lessons ({results.lessons.length})
              </div>
              <div className="space-y-1">
                {results.lessons.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      onSelectLesson(l.id);
                      onClose();
                    }}
                    className="flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--card)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-[var(--ink)] truncate">
                          {l.title}
                        </div>
                        <div className="text-[11px] text-[var(--muted)] truncate">
                          {l.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10.5px] text-[var(--muted)]">
                      {l.moduleLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.protocols.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                Protocol Reference ({results.protocols.length})
              </div>
              <div className="space-y-1">
                {results.protocols.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onJumpToWorkspace('toolkit');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--card)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Radio className="h-3.5 w-3.5 shrink-0 text-[var(--violet-ink)]" />
                      <div className="min-w-0">
                        <span className="text-[12.5px] font-bold text-[var(--ink)]">
                          {p.name}
                        </span>{' '}
                        <span className="text-[11px] text-[var(--muted)]">
                          — {p.fullName}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10.5px] font-semibold text-[var(--muted)]">
                      {p.ports !== 'N/A' ? `Port ${p.ports}` : p.layer}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.lessons.length === 0 && results.protocols.length === 0 && (
            <div className="py-8 text-center text-[12px] text-[var(--muted)]">
              No lessons or protocols matched &ldquo;{query}&rdquo;. Try searching for TCP, CIDR, VLAN, BGP, or DNS.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-2.5 px-2 text-[11px] text-[var(--muted)]">
            <Wrench className="h-3.5 w-3.5" />
            <span>Quick jump:</span>
            <button
              type="button"
              onClick={() => {
                onJumpToWorkspace('toolkit');
                onClose();
              }}
              className="underline font-bold text-[var(--ink)] cursor-pointer"
            >
              Subnet Calculator
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                onJumpToWorkspace('lab');
                onClose();
              }}
              className="underline font-bold text-[var(--ink)] cursor-pointer"
            >
              Network Playground &amp; Terminal
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                onJumpToWorkspace('practice');
                onClose();
              }}
              className="underline font-bold text-[var(--ink)] cursor-pointer"
            >
              Troubleshooting Cases
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
