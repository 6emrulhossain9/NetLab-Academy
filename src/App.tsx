import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar, WorkspaceMode } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { LearnWorkspace } from './components/LearnWorkspace';
import { PracticeWorkspace } from './components/PracticeWorkspace';
import { NetLabWorkspace } from './components/NetLabWorkspace';
import { ToolkitWorkspace } from './components/ToolkitWorkspace';
import { SearchModal } from './components/SearchModal';
import { AiTutorDrawer, TutorContext } from './components/AiTutorDrawer';
import { ALL_LESSONS, findLessonById } from './data/curriculum';
import { useProgress } from './store/useProgress';
import {
  NetworkTopology,
  PRESET_TOPOLOGIES,
  cloneTopology,
} from './engine/networkSim';

const THEME_STORAGE_KEY = 'netlab_academy_theme_v1';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'light';
}

function parseHashRoute(): { lessonId?: string; stepIndex?: number; mode?: WorkspaceMode } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return {};
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 'practice' || parts[0] === 'lab' || parts[0] === 'toolkit') {
    return { mode: parts[0] };
  }
  const lessonId = parts[0];
  const exists = ALL_LESSONS.some((l) => l.id === lessonId);
  if (!exists) return {};
  const parsedStep = parts[1] ? parseInt(parts[1], 10) : 1;
  return {
    mode: 'learn',
    lessonId,
    stepIndex: Number.isFinite(parsedStep) && parsedStep >= 1 ? parsedStep - 1 : 0,
  };
}

export default function App() {
  const {
    progress,
    quizAverage,
    recordVisit,
    markLessonComplete,
    recordQuizScore,
    toggleBookmark,
    saveNote,
    markScenarioSolved,
    resetProgress,
  } = useProgress();

  const initialRoute = useMemo(() => parseHashRoute(), []);

  const [mode, setMode] = useState<WorkspaceMode>(initialRoute.mode ?? 'learn');
  const [activeLessonId, setActiveLessonId] = useState<string>(
    initialRoute.lessonId ?? progress.lastVisited.lessonId ?? ALL_LESSONS[0].id
  );
  const [stepIndex, setStepIndex] = useState<number>(() => {
    const lessonId = initialRoute.lessonId ?? progress.lastVisited.lessonId ?? ALL_LESSONS[0].id;
    const { lesson } = findLessonById(lessonId);
    const desired =
      initialRoute.stepIndex !== undefined
        ? initialRoute.stepIndex
        : progress.lastVisited.lessonId === lessonId
          ? progress.lastVisited.stepIndex
          : 0;
    return Math.max(0, Math.min(lesson.steps.length - 1, desired));
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [queuedTutorPrompt, setQueuedTutorPrompt] = useState<string | null>(null);
  const [labTopology, setLabTopology] = useState<NetworkTopology>(() =>
    cloneTopology(PRESET_TOPOLOGIES[0])
  );

  const { module: activeModule, lesson: activeLesson, lessonIndexInModule } = useMemo(
    () => findLessonById(activeLessonId),
    [activeLessonId]
  );

  const safeStepIndex = Math.max(0, Math.min(activeLesson.steps.length - 1, stepIndex));
  const currentStep = activeLesson.steps[safeStepIndex];

  // Sync theme to document root & localStorage
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restriction
    }
  }, [theme]);

  // Record visit in LMS progress when active lesson/step changes
  useEffect(() => {
    if (mode === 'learn') {
      recordVisit(activeLesson.id, safeStepIndex);
    }
  }, [mode, activeLesson.id, safeStepIndex, recordVisit]);

  // Keep URL hash synchronized cleanly
  useEffect(() => {
    const nextHash =
      mode === 'learn'
        ? `#/${activeLesson.id}/${safeStepIndex + 1}`
        : `#/${mode}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [mode, activeLesson.id, safeStepIndex]);

  // Global keyboard shortcuts: Ctrl/Cmd+K for search, Escape to close overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (tutorOpen) setTutorOpen(false);
        else if (mobileSidebarOpen) setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, tutorOpen, mobileSidebarOpen]);

  const handleSelectLesson = useCallback((lessonId: string) => {
    setActiveLessonId(lessonId);
    setStepIndex(0);
    setMode('learn');
    setMobileSidebarOpen(false);
  }, []);

  const handleStepChange = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(activeLesson.steps.length - 1, nextIdx));
      setStepIndex(clamped);
    },
    [activeLesson.steps.length]
  );

  const handleGoHome = useCallback(() => {
    setMode('learn');
    setActiveLessonId(ALL_LESSONS[0].id);
    setStepIndex(0);
  }, []);

  const handleAskTutor = useCallback((prompt: string) => {
    setQueuedTutorPrompt(prompt);
    setTutorOpen(true);
  }, []);

  const tutorContext: TutorContext = useMemo(() => {
    const deviceSummary = labTopology.devices
      .map((d) => `${d.name}(${d.kind}${d.ip ? ` ${d.ip}/${d.cidr ?? 24}` : ''})`)
      .join(', ');
    const downLinks = labTopology.links.filter((l) => !l.up).length;
    return {
      mode,
      moduleTitle: `${activeModule.number}. ${activeModule.title}`,
      lessonTitle: activeLesson.title,
      stepTitle: currentStep.heading,
      difficulty: activeLesson.difficulty,
      completedCount: progress.completedLessons.length,
      totalLessons: ALL_LESSONS.length,
      quizAverage,
      topologySummary: `${labTopology.name}: ${labTopology.devices.length} devices [${deviceSummary}], ${labTopology.links.length} links (${downLinks} down)`,
    };
  }, [
    mode,
    activeModule.number,
    activeModule.title,
    activeLesson.title,
    activeLesson.difficulty,
    currentStep.heading,
    progress.completedLessons.length,
    quizAverage,
    labTopology,
  ]);

  return (
    <div className="flex min-h-dvh lg:h-dvh w-full flex-col bg-[var(--paper)] text-[var(--ink)] lg:overflow-hidden">
      <TopBar
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setMobileSidebarOpen(false);
        }}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleTutor={() => setTutorOpen((prev) => !prev)}
        tutorOpen={tutorOpen}
        onToggleMobileMenu={() => setMobileSidebarOpen((prev) => !prev)}
        onGoHome={handleGoHome}
      />

      <div className="flex flex-1 min-h-0 w-full">
        {/* Persistent desktop sidebar in Learn mode; mobile slide-over drawer works in all modes */}
        {mode === 'learn' ? (
          <Sidebar
            activeLessonId={activeLesson.id}
            onSelectLesson={handleSelectLesson}
            progress={progress}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            mode={mode}
            onModeChange={setMode}
          />
        ) : (
          mobileSidebarOpen && (
            <Sidebar
              activeLessonId={activeLesson.id}
              onSelectLesson={handleSelectLesson}
              progress={progress}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
              mode={mode}
              onModeChange={setMode}
            />
          )
        )}

        <main className="flex-1 min-w-0 min-h-0 flex flex-col">
          {mode === 'learn' && (
            <LearnWorkspace
              module={activeModule}
              lesson={activeLesson}
              lessonIndexInModule={lessonIndexInModule}
              stepIndex={safeStepIndex}
              onStepChange={handleStepChange}
              onSelectLesson={handleSelectLesson}
              progress={progress}
              onMarkComplete={markLessonComplete}
              onRecordQuizScore={recordQuizScore}
              onToggleBookmark={toggleBookmark}
              onSaveNote={saveNote}
              onAskTutorAboutStep={handleAskTutor}
            />
          )}

          {mode === 'practice' && (
            <PracticeWorkspace
              progress={progress}
              quizAverage={quizAverage}
              onSelectLesson={handleSelectLesson}
              onMarkScenarioSolved={markScenarioSolved}
              onResetProgress={resetProgress}
            />
          )}

          {mode === 'lab' && (
            <NetLabWorkspace
              topology={labTopology}
              onTopologyChange={setLabTopology}
              onAskTutor={handleAskTutor}
            />
          )}

          {mode === 'toolkit' && <ToolkitWorkspace />}
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectLesson={handleSelectLesson}
        onJumpToWorkspace={(targetMode) => setMode(targetMode)}
      />

      <AiTutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        context={tutorContext}
        queuedPrompt={queuedTutorPrompt}
        onClearQueuedPrompt={() => setQueuedTutorPrompt(null)}
      />
    </div>
  );
}
