import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  BarChart2,
  ListChecks,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  BookMarked,
  StickyNote,
  HelpCircle,
} from 'lucide-react';
import { CurriculumModule, LearnerProgress, Lesson, StepTag } from '../data/types';
import { getNextLesson } from '../data/curriculum';
import { IsometricStage } from './IsometricStage';

interface LearnWorkspaceProps {
  module: CurriculumModule;
  lesson: Lesson;
  lessonIndexInModule: number;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onSelectLesson: (lessonId: string) => void;
  progress: LearnerProgress;
  onMarkComplete: (lessonId: string) => void;
  onRecordQuizScore: (lessonId: string, score: number, total: number) => void;
  onToggleBookmark: (lessonId: string) => void;
  onSaveNote: (lessonId: string, text: string) => void;
  onAskTutorAboutStep: (prompt: string) => void;
}

const TAG_STYLES: Record<StepTag, { bg: string; fg: string; border: string }> = {
  PROBLEM: { bg: 'var(--coral)', fg: 'var(--coral-ink)', border: 'var(--coral-line)' },
  SECURITY: { bg: 'var(--coral)', fg: 'var(--coral-ink)', border: 'var(--coral-line)' },
  CONCEPT: { bg: 'var(--blue)', fg: 'var(--blue-ink)', border: 'var(--blue-line)' },
  PROTOCOL: { bg: 'var(--violet)', fg: 'var(--violet-ink)', border: 'var(--violet-tile-line)' },
  TECHNIQUE: { bg: 'var(--green)', fg: 'var(--green-ink)', border: 'var(--green-tile-line)' },
  LAB: { bg: 'var(--amber)', fg: 'var(--amber-ink)', border: 'var(--amber-line)' },
  RECAP: { bg: 'var(--green)', fg: 'var(--green-ink)', border: 'var(--green-tile-line)' },
};

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="nl-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[var(--ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const LearnWorkspace: React.FC<LearnWorkspaceProps> = ({
  module,
  lesson,
  lessonIndexInModule,
  stepIndex,
  onStepChange,
  onSelectLesson,
  progress,
  onMarkComplete,
  onRecordQuizScore,
  onToggleBookmark,
  onSaveNote,
  onAskTutorAboutStep,
}) => {
  const safeIndex = Math.min(Math.max(0, stepIndex), lesson.steps.length - 1);
  const step = lesson.steps[safeIndex];
  const nextStep = lesson.steps[safeIndex + 1];
  const nextLesson = getNextLesson(lesson.id);

  const [paused, setPaused] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [railTab, setRailTab] = useState<'guide' | 'quiz' | 'notes'>('guide');

  // Inline Lesson Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Reset quiz & rail tab on lesson switch
  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setRailTab('guide');
    setPaused(false);
  }, [lesson.id]);

  // Keyboard shortcuts matching reference: ← → step, R replay, Space pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight') {
        if (safeIndex < lesson.steps.length - 1) {
          e.preventDefault();
          onStepChange(safeIndex + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        if (safeIndex > 0) {
          e.preventDefault();
          onStepChange(safeIndex - 1);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setReplayNonce((n) => n + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, lesson.steps.length, onStepChange]);

  const visitedSteps = progress.completedSteps[lesson.id] ?? [];
  const isBookmarked = progress.bookmarks.includes(lesson.id);
  const isCompleted = progress.completedLessons.includes(lesson.id);
  const existingScore = progress.quizScores[lesson.id];
  const noteValue = progress.notes[lesson.id] ?? '';

  const tagStyle = TAG_STYLES[step.tag];

  const handleNextClick = () => {
    if (nextStep) {
      onStepChange(safeIndex + 1);
    } else {
      onMarkComplete(lesson.id);
      if (nextLesson) {
        onSelectLesson(nextLesson.id);
      } else {
        setRailTab('quiz');
      }
    }
  };

  const handleSubmitQuiz = () => {
    let correct = 0;
    for (const q of lesson.quiz) {
      if (quizAnswers[q.id] === q.correctIndex) correct++;
    }
    setQuizSubmitted(true);
    onRecordQuizScore(lesson.id, correct, lesson.quiz.length);
  };

  return (
    <div className="flex flex-1 min-w-0 flex-col xl:flex-row gap-3 p-2.5 sm:p-3 lg:h-full lg:overflow-hidden">
      {/* Center Main Sheet (Matches designed-to-scale.vercel.app) */}
      <section
        aria-label="Interactive lesson stage"
        className="nl-sheet flex flex-1 min-w-0 flex-col p-3.5 sm:p-4 lg:overflow-hidden"
      >
        {/* Lesson Header */}
        <div className="shrink-0 mb-3">
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
            <span>
              {module.number}. {module.title} / Lesson {lessonIndexInModule + 1} of{' '}
              {module.lessons.length}
            </span>
            <div className="flex items-center gap-2">
              {isCompleted && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--green-ink)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Completed
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleBookmark(lesson.id)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
                aria-pressed={isBookmarked}
                className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current text-[var(--ink)]' : ''}`} />
                <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[var(--ink)] leading-tight">
              {lesson.title}
            </h1>

            {/* Compact Metadata Pills Matching Reference */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-full border border-[var(--ink)] px-2.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: 'var(--amber)', color: 'var(--amber-ink)' }}
              >
                <Clock className="h-3 w-3" />
                {lesson.durationMin} min
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-[var(--ink)] px-2.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
              >
                <BarChart2 className="h-3 w-3" />
                {lesson.difficulty}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-[var(--ink)] px-2.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: 'var(--violet)', color: 'var(--violet-ink)' }}
              >
                <ListChecks className="h-3 w-3" />
                {lesson.steps.length} steps
              </span>
            </div>
          </div>

          <p className="mt-1 text-[12.5px] text-[var(--muted)]">{lesson.subtitle}</p>
        </div>

        {/* Interactive Isometric Diagram Stage */}
        <IsometricStage
          step={step}
          paused={paused}
          onTogglePause={() => setPaused((p) => !p)}
          replayNonce={replayNonce}
          onReplay={() => setReplayNonce((n) => n + 1)}
          speed={speed}
          onCycleSpeed={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 0.5 : 1))}
        />

        {/* Horizontal Lesson Step Timeline (Matches Reference Bottom Bar) */}
        <div className="nl-card mt-3 shrink-0 px-3.5 py-2.5">
          <div className="mb-2 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
            <span>In This Lesson</span>
            <span>
              Step {safeIndex + 1} of {lesson.steps.length}
            </span>
          </div>

          <ol className="flex items-start justify-between gap-1 overflow-x-auto pb-0.5">
            {lesson.steps.map((st, idx) => {
              const isCurrent = idx === safeIndex;
              const isVisited = visitedSteps.includes(idx);
              return (
                <li key={st.id} className="relative flex flex-1 min-w-[72px] flex-col items-center">
                  {/* Connecting line */}
                  {idx < lesson.steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[13px] left-[50%] right-[-50%] h-[1.5px]"
                      style={{
                        backgroundColor: idx < safeIndex ? 'var(--green-3)' : 'var(--line-strong)',
                      }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onStepChange(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="relative z-10 flex flex-col items-center gap-1 group cursor-pointer"
                  >
                    <span
                      className={
                        isCurrent
                          ? 'nl-btn-pop-sm flex h-[26px] w-[26px] items-center justify-center rounded-full text-[11px] font-extrabold'
                          : 'flex h-[26px] w-[26px] items-center justify-center rounded-full border text-[11px] font-bold transition-colors'
                      }
                      style={
                        isCurrent
                          ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                          : isVisited
                            ? {
                                backgroundColor: 'var(--green-tile)',
                                borderColor: 'var(--green-3)',
                                color: 'var(--green-ink)',
                              }
                            : {
                                backgroundColor: 'var(--surface-elevated)',
                                borderColor: 'var(--line-strong)',
                                color: 'var(--muted)',
                              }
                      }
                    >
                      {idx + 1}
                    </span>
                    <span
                      className={`text-[10.5px] text-center leading-tight whitespace-nowrap ${
                        isCurrent
                          ? 'font-bold text-[var(--ink)]'
                          : 'font-medium text-[var(--muted)] group-hover:text-[var(--ink)]'
                      }`}
                    >
                      {st.shortTitle}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Right Rail: Step Guide Card + You'll Learn Card (Matches Reference) */}
      <aside className="flex w-full xl:w-[368px] shrink-0 flex-col gap-3 lg:h-full lg:overflow-hidden">
        {/* Main Guide / Quiz / Notes Card */}
        <div className="nl-card flex flex-1 min-h-0 flex-col p-4 overflow-hidden">
          {/* Top Row: Step Counter + Semantic Tag + Sub-tabs */}
          <div className="flex items-center justify-between gap-1.5 pb-2.5 border-b border-[var(--line-soft)] shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] whitespace-nowrap">
                Step {safeIndex + 1}/{lesson.steps.length}
              </span>
              <span
                className="rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider whitespace-nowrap"
                style={{
                  backgroundColor: tagStyle.bg,
                  color: tagStyle.fg,
                  borderColor: 'var(--ink)',
                }}
              >
                {step.tag}
              </span>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-[var(--paper)] p-0.5 border border-[var(--line)] shrink-0">
              <button
                type="button"
                onClick={() => setRailTab('guide')}
                aria-label="Step guide"
                className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                  railTab === 'guide'
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Guide
              </button>
              <button
                type="button"
                onClick={() => setRailTab('quiz')}
                aria-label="Knowledge check quiz"
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                  railTab === 'quiz'
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <HelpCircle className="h-3 w-3" />
                Quiz
              </button>
              <button
                type="button"
                onClick={() => setRailTab('notes')}
                aria-label="Personal notes"
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                  railTab === 'notes'
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <StickyNote className="h-3 w-3" />
                Notes
              </button>
            </div>
          </div>

          {/* Scrollable Card Content */}
          <div className="nl-scroll flex-1 overflow-y-auto pt-3 pb-4 pr-1 space-y-3">
            {railTab === 'guide' && (
              <>
                <h2 className="text-[17px] font-extrabold leading-snug text-[var(--ink)]">
                  {step.heading}
                </h2>

                <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[var(--ink-2)]">
                  {step.paragraphs.map((p, idx) => (
                    <p key={idx}>{renderFormattedText(p)}</p>
                  ))}
                </div>

                {/* KEY IDEA Lavender Box (Signature Reference Element) */}
                {step.keyIdea && (
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: 'var(--violet-tile)',
                      borderColor: 'var(--violet-tile-line)',
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--ink)] bg-[var(--surface-elevated)]"
                        style={{ color: 'var(--violet-ink)' }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div
                          className="text-[10.5px] font-extrabold uppercase tracking-wider"
                          style={{ color: 'var(--violet-ink)' }}
                        >
                          Key Idea
                        </div>
                        <p className="mt-1 text-[12px] leading-relaxed text-[var(--ink)]">
                          {step.keyIdea}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* WHAT CHANGED Diff List (Reference Element) */}
                {step.whatChanged && step.whatChanged.length > 0 && (
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: 'var(--green-tile)',
                      borderColor: 'var(--green-tile-line)',
                    }}
                  >
                    <div
                      className="text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
                      style={{ color: 'var(--green-ink)' }}
                    >
                      What Changed
                    </div>
                    <ul className="space-y-1 text-[12px] text-[var(--ink)]">
                      {step.whatChanged.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-extrabold text-[var(--green-ink)]">+</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* COMMON MISCONCEPTION Callout */}
                {step.misconception && (
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: 'var(--amber)',
                      borderColor: 'var(--amber-line)',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--amber-ink)' }}
                      />
                      <div>
                        <div
                          className="text-[10.5px] font-extrabold uppercase tracking-wider"
                          style={{ color: 'var(--amber-ink)' }}
                        >
                          Common Misconception
                        </div>
                        <p className="mt-1 text-[12px] leading-relaxed text-[var(--ink)]">
                          {step.misconception}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Real-world note on final step */}
                {safeIndex === lesson.steps.length - 1 && (
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 space-y-2">
                    <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      Real-World Production Context
                    </div>
                    <p className="text-[12px] text-[var(--ink-2)]">{lesson.realWorldApplication}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setRailTab('quiz')}
                        className="nl-btn-pop-sm rounded-lg px-3 py-1 text-[11.5px] font-bold cursor-pointer"
                        style={{ backgroundColor: 'var(--violet)', color: 'var(--violet-ink)' }}
                      >
                        Take Lesson Quiz ({lesson.quiz.length} Qs)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutorAboutStep(
                            `Explain "${step.heading}" in "${lesson.title}" with a concrete packet example.`
                          )
                        }
                        className="text-[11px] font-bold underline text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        Ask AI Tutor →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {railTab === 'quiz' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold text-[var(--ink)]">
                    Knowledge Check
                  </h2>
                  {existingScore && (
                    <span className="text-[11px] font-bold text-[var(--green-ink)]">
                      Best: {existingScore.score}/{existingScore.total}
                    </span>
                  )}
                </div>

                {lesson.quiz.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 space-y-2"
                    >
                      <p className="text-[12px] font-bold text-[var(--ink)]">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isCorrectOpt = optIdx === q.correctIndex;
                          let bg = 'var(--paper)';
                          let border = 'var(--line)';
                          if (quizSubmitted) {
                            if (isCorrectOpt) {
                              bg = 'var(--green)';
                              border = 'var(--ink)';
                            } else if (isSelected && !isCorrectOpt) {
                              bg = 'var(--coral)';
                              border = 'var(--ink)';
                            }
                          } else if (isSelected) {
                            bg = 'var(--violet)';
                            border = 'var(--ink)';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11.5px] transition-colors cursor-pointer disabled:cursor-default"
                              style={{ backgroundColor: bg, borderColor: border, color: 'var(--ink)' }}
                            >
                              <span className="font-bold shrink-0">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
                        <p className="rounded-lg bg-[var(--paper)] p-2 text-[11.5px] text-[var(--ink-2)] border border-[var(--line)]">
                          <strong>Why:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}

                <div className="flex items-center gap-2 pt-1">
                  {!quizSubmitted ? (
                    <button
                      type="button"
                      disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                      onClick={handleSubmitQuiz}
                      className="nl-btn-pop w-full rounded-lg py-2 text-[12px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                    >
                      Check Answers
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="nl-btn-ghost w-full rounded-lg py-2 text-[12px] font-bold cursor-pointer"
                    >
                      Retry Quiz
                    </button>
                  )}
                </div>
              </div>
            )}

            {railTab === 'notes' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold text-[var(--ink)]">
                    Personal Lesson Notes
                  </h2>
                  <span className="text-[10.5px] text-[var(--muted)]">Auto-saved locally</span>
                </div>
                <textarea
                  value={noteValue}
                  onChange={(e) => onSaveNote(lesson.id, e.target.value)}
                  placeholder="Jot down CIDR reminders, RFC references, or interview takeaways for this lesson…"
                  rows={8}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-3 text-[12px] text-[var(--ink)] placeholder:text-[var(--muted-2)] resize-none"
                />
                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-2.5 text-[11px] text-[var(--muted)] space-y-1">
                  <div className="font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <BookMarked className="h-3.5 w-3.5" />
                    Standards &amp; References
                  </div>
                  <p>{lesson.references.join(' · ')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Step Navigation Footer (Matches Reference) */}
          <div className="shrink-0 pt-3 border-t border-[var(--line-soft)] space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => onStepChange(safeIndex - 1)}
                className="nl-btn-ghost flex h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[12px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleNextClick}
                className="nl-btn-pop flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-extrabold cursor-pointer truncate"
                style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
              >
                <span className="truncate">
                  {nextStep
                    ? `Next: ${nextStep.shortTitle}`
                    : nextLesson
                      ? `Complete & Next Lesson`
                      : `Finish & Take Quiz`}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
            <div className="text-center text-[10.5px] text-[var(--muted)]">
              <kbd className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1">←</kbd>{' '}
              <kbd className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1">→</kbd>{' '}
              step ·{' '}
              <kbd className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1">R</kbd>{' '}
              replay ·{' '}
              <kbd className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1">Space</kbd>{' '}
              pause
            </div>
          </div>
        </div>

        {/* Bottom Card: YOU'LL LEARN (Exact Reference Counterpart) */}
        <div className="nl-card shrink-0 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
              You&apos;ll Learn
            </span>
            <span className="text-[10.5px] text-[var(--muted)]">
              {lesson.references[0]}
            </span>
          </div>
          <ul className="space-y-1.5">
            {lesson.objectives.map((obj, idx) => {
              const checked =
                isCompleted || (safeIndex >= Math.floor(((idx + 1) / lesson.objectives.length) * lesson.steps.length) - 1 && safeIndex > 0);
              return (
                <li key={idx} className="flex items-start gap-2 text-[11.5px] text-[var(--ink-2)]">
                  <span
                    className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border"
                    style={{
                      borderColor: checked ? 'var(--green-3)' : 'var(--line-strong)',
                      backgroundColor: checked ? 'var(--green)' : 'var(--surface-elevated)',
                      color: 'var(--green-ink)',
                    }}
                  >
                    {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <span className="leading-snug">{obj}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
};
