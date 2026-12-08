import { useCallback, useEffect, useState } from 'react';
import { LearnerProgress } from '../data/types';
import { ALL_LESSONS } from '../data/curriculum';

const STORAGE_KEY = 'netlab_academy_progress_v1';

const DEFAULT_PROGRESS: LearnerProgress = {
  completedLessons: [],
  completedSteps: {},
  quizScores: {},
  bookmarks: [],
  notes: {},
  solvedScenarios: [],
  lastVisited: {
    lessonId: ALL_LESSONS[0].id,
    stepIndex: 0,
  },
  history: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function loadProgress(): LearnerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return DEFAULT_PROGRESS;

    const lastVisited =
      isRecord(parsed.lastVisited) &&
      typeof parsed.lastVisited.lessonId === 'string' &&
      typeof parsed.lastVisited.stepIndex === 'number' &&
      Number.isFinite(parsed.lastVisited.stepIndex)
        ? {
            lessonId: parsed.lastVisited.lessonId,
            stepIndex: Math.max(0, Math.floor(parsed.lastVisited.stepIndex)),
          }
        : DEFAULT_PROGRESS.lastVisited;

    return {
      completedLessons: Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons.filter((id): id is string => typeof id === 'string')
        : [],
      completedSteps: isRecord(parsed.completedSteps)
        ? (parsed.completedSteps as LearnerProgress['completedSteps'])
        : {},
      quizScores: isRecord(parsed.quizScores)
        ? (parsed.quizScores as LearnerProgress['quizScores'])
        : {},
      bookmarks: Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks.filter((id): id is string => typeof id === 'string')
        : [],
      notes: isRecord(parsed.notes) ? (parsed.notes as LearnerProgress['notes']) : {},
      solvedScenarios: Array.isArray(parsed.solvedScenarios)
        ? parsed.solvedScenarios.filter((id): id is string => typeof id === 'string')
        : [],
      lastVisited,
      history: Array.isArray(parsed.history)
        ? parsed.history.filter(
            (item): item is { lessonId: string; visitedAt: number } =>
              isRecord(item) &&
              typeof item.lessonId === 'string' &&
              typeof item.visitedAt === 'number'
          )
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<LearnerProgress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues in restricted iframes
    }
  }, [progress]);

  const recordVisit = useCallback((lessonId: string, stepIndex: number) => {
    setProgress((prev) => {
      const existingSteps = prev.completedSteps[lessonId] ?? [];
      const nextSteps = existingSteps.includes(stepIndex)
        ? existingSteps
        : [...existingSteps, stepIndex];
      const filteredHistory = prev.history.filter((h) => h.lessonId !== lessonId);
      return {
        ...prev,
        completedSteps: {
          ...prev.completedSteps,
          [lessonId]: nextSteps,
        },
        lastVisited: { lessonId, stepIndex },
        history: [{ lessonId, visitedAt: Date.now() }, ...filteredHistory].slice(0, 15),
      };
    });
  }, []);

  const markLessonComplete = useCallback((lessonId: string) => {
    setProgress((prev) => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      return {
        ...prev,
        completedLessons: [...prev.completedLessons, lessonId],
      };
    });
  }, []);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      return {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((id) => id !== lessonId)
          : [...prev.completedLessons, lessonId],
      };
    });
  }, []);

  const recordQuizScore = useCallback((lessonId: string, score: number, total: number) => {
    setProgress((prev) => {
      const existing = prev.quizScores[lessonId];
      const bestScore = existing ? Math.max(existing.score, score) : score;
      const completedLessons =
        score >= Math.ceil(total * 0.5) && !prev.completedLessons.includes(lessonId)
          ? [...prev.completedLessons, lessonId]
          : prev.completedLessons;
      return {
        ...prev,
        completedLessons,
        quizScores: {
          ...prev.quizScores,
          [lessonId]: {
            score: bestScore,
            total,
            attempts: (existing?.attempts ?? 0) + 1,
          },
        },
      };
    });
  }, []);

  const toggleBookmark = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(lessonId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== lessonId)
          : [...prev.bookmarks, lessonId],
      };
    });
  }, []);

  const saveNote = useCallback((lessonId: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [lessonId]: text,
      },
    }));
  }, []);

  const markScenarioSolved = useCallback((scenarioId: string) => {
    setProgress((prev) => {
      if (prev.solvedScenarios.includes(scenarioId)) return prev;
      return {
        ...prev,
        solvedScenarios: [...prev.solvedScenarios, scenarioId],
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  const quizValues = Object.values(progress.quizScores);
  const quizAverage =
    quizValues.length > 0
      ? Math.round(
          (quizValues.reduce((acc, q) => acc + q.score / Math.max(1, q.total), 0) /
            quizValues.length) *
            100
        )
      : null;

  return {
    progress,
    quizAverage,
    recordVisit,
    markLessonComplete,
    toggleLessonComplete,
    recordQuizScore,
    toggleBookmark,
    saveNote,
    markScenarioSolved,
    resetProgress,
  };
}
