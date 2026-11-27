import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FileText,
  Check,
  Bookmark,
  X,
} from 'lucide-react';
import { CURRICULUM_MODULES, ALL_LESSONS } from '../data/curriculum';
import { LearnerProgress } from '../data/types';
import { WorkspaceMode } from './TopBar';

interface SidebarProps {
  activeLessonId: string;
  onSelectLesson: (lessonId: string) => void;
  progress: LearnerProgress;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeLessonId,
  onSelectLesson,
  progress,
  mobileOpen,
  onCloseMobile,
  mode,
  onModeChange,
}) => {
  const activeModuleId =
    CURRICULUM_MODULES.find((m) => m.lessons.some((l) => l.id === activeLessonId))?.id ??
    CURRICULUM_MODULES[0].id;

  const [openModules, setOpenModules] = useState<Record<string, boolean>>({
    [activeModuleId]: true,
  });
  const [progressExpanded, setProgressExpanded] = useState(false);

  useEffect(() => {
    setOpenModules((prev) => (prev[activeModuleId] ? prev : { ...prev, [activeModuleId]: true }));
  }, [activeModuleId]);

  const toggleModule = (modId: string) => {
    setOpenModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const totalLessons = ALL_LESSONS.length;
  const completedTotal = progress.completedLessons.length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-hidden px-3.5 pt-4 pb-3">
      {/* Mobile-only workspace switcher */}
      <div className="mb-3 flex flex-wrap gap-1.5 md:hidden">
        {(['learn', 'practice', 'lab', 'toolkit'] as WorkspaceMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              onModeChange(m);
              onCloseMobile();
            }}
            className={
              mode === m
                ? 'nl-btn-pop-sm rounded-md px-2.5 py-1 text-[11px] font-bold capitalize cursor-pointer'
                : 'nl-btn-ghost rounded-md px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer'
            }
            style={
              mode === m ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' } : undefined
            }
          >
            {m === 'lab' ? 'Net Lab' : m}
          </button>
        ))}
      </div>

      {/* Course Header */}
      <div className="mb-2.5 flex items-center justify-between px-1.5">
        <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--ink)]">
          <Folder className="h-3.5 w-3.5 fill-current" />
          <span>Course</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--muted)]">{totalLessons} lessons</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--ink)] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Module Tree */}
      <nav aria-label="Course curriculum" className="nl-scroll flex-1 overflow-y-auto pr-1 space-y-1">
        {CURRICULUM_MODULES.map((mod) => {
          const isOpen = Boolean(openModules[mod.id] || mod.id === activeModuleId && openModules[mod.id] !== false);
          const doneInMod = mod.lessons.filter((l) =>
            progress.completedLessons.includes(l.id)
          ).length;

          return (
            <div key={mod.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleModule(mod.id)}
                className="flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-[12px] font-semibold text-[var(--ink-2)] hover:bg-[var(--card)] hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                )}
                <Folder
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: mod.folderColor, fill: mod.folderColor }}
                />
                <span className="truncate flex-1">
                  {mod.number}. {mod.title}
                </span>
                <span className="text-[11px] font-normal text-[var(--muted)] shrink-0">
                  {doneInMod}/{mod.lessons.length}
                </span>
              </button>

              {isOpen && (
                <ul className="ml-3.5 mt-0.5 mb-2 border-l border-[var(--line)] pl-2.5 space-y-1">
                  {mod.lessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId && mode === 'learn';
                    const isDone = progress.completedLessons.includes(lesson.id);
                    const isBookmarked = progress.bookmarks.includes(lesson.id);

                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile();
                          }}
                          className={
                            isActive
                              ? 'nl-btn-pop-sm flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-bold cursor-pointer'
                              : 'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-[var(--ink-2)] hover:bg-[var(--card)] hover:text-[var(--ink)] transition-colors cursor-pointer'
                          }
                          style={
                            isActive
                              ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                              : undefined
                          }
                        >
                          {isDone ? (
                            <span
                              className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: isActive ? 'var(--green-ink)' : 'var(--green-3)',
                                color: '#fff',
                              }}
                            >
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          ) : (
                            <FileText className="h-3.5 w-3.5 shrink-0 opacity-65" />
                          )}
                          <span className="truncate flex-1">{lesson.title}</span>
                          {isBookmarked && (
                            <Bookmark className="h-3 w-3 shrink-0 fill-current opacity-70" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Card (Matches Reference) */}
      <div className="mt-3 pt-2 border-t border-[var(--line)]">
        <div className="nl-card overflow-hidden">
          <button
            type="button"
            aria-expanded={progressExpanded}
            onClick={() => setProgressExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2.5 text-[11px] font-bold tracking-wider uppercase text-[var(--ink)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
          >
            <span>Progress</span>
            <span className="flex items-center gap-1.5 font-semibold text-[var(--muted)]">
              <span>
                {completedTotal} / {totalLessons}
              </span>
              {progressExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {/* Compact progress bar */}
          <div className="px-3 pb-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round((completedTotal / Math.max(1, totalLessons)) * 100)}%`,
                  backgroundColor: 'var(--green-3)',
                }}
              />
            </div>
          </div>

          {progressExpanded && (
            <ul className="nl-scroll max-h-44 overflow-y-auto border-t border-[var(--line)] px-3 py-2 space-y-1.5">
              {CURRICULUM_MODULES.map((mod) => {
                const done = mod.lessons.filter((l) =>
                  progress.completedLessons.includes(l.id)
                ).length;
                return (
                  <li
                    key={mod.id}
                    className="flex items-center justify-between text-[11px] text-[var(--ink-2)]"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: mod.folderColor }}
                      />
                      <span className="truncate">{mod.title}</span>
                    </span>
                    <span className="text-[var(--muted)] shrink-0">
                      {done}/{mod.lessons.length}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside
        aria-label="Course navigation"
        className="hidden lg:block w-[252px] shrink-0 h-full overflow-hidden"
      >
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/45 cursor-default"
          />
          <aside
            aria-label="Mobile course navigation"
            className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-[var(--line-strong)] bg-[var(--paper)] shadow-2xl"
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
