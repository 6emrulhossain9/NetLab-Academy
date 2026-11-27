import { CORE_MODULES } from './curriculumCore';
import { ADVANCED_MODULES } from './curriculumAdvanced';
import { CurriculumModule, Lesson } from './types';

export const CURRICULUM_MODULES: CurriculumModule[] = [
  ...CORE_MODULES,
  ...ADVANCED_MODULES,
];

export const ALL_LESSONS: Lesson[] = CURRICULUM_MODULES.flatMap((m) => m.lessons);

export function findLessonById(lessonId: string): {
  module: CurriculumModule;
  lesson: Lesson;
  lessonIndexInModule: number;
  flatIndex: number;
} {
  let flatIndex = 0;
  for (const mod of CURRICULUM_MODULES) {
    for (let i = 0; i < mod.lessons.length; i++) {
      if (mod.lessons[i].id === lessonId) {
        return {
          module: mod,
          lesson: mod.lessons[i],
          lessonIndexInModule: i,
          flatIndex,
        };
      }
      flatIndex++;
    }
  }
  return {
    module: CURRICULUM_MODULES[0],
    lesson: CURRICULUM_MODULES[0].lessons[0],
    lessonIndexInModule: 0,
    flatIndex: 0,
  };
}

export function getNextLesson(currentLessonId: string): Lesson | null {
  const idx = ALL_LESSONS.findIndex((l) => l.id === currentLessonId);
  if (idx === -1 || idx >= ALL_LESSONS.length - 1) return null;
  return ALL_LESSONS[idx + 1];
}
