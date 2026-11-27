export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type StepTag =
  | 'PROBLEM'
  | 'CONCEPT'
  | 'PROTOCOL'
  | 'TECHNIQUE'
  | 'SECURITY'
  | 'LAB'
  | 'RECAP';

export type IsoNodeKind =
  | 'laptop'
  | 'switch'
  | 'router'
  | 'server'
  | 'dns'
  | 'firewall'
  | 'cloud'
  | 'database'
  | 'attacker'
  | 'wifi'
  | 'container';

export interface IsoNode {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  kind: IsoNodeKind;
  /** Normalized SVG coordinates in 0..800 x 0..420 isometric viewport */
  x: number;
  y: number;
  highlight?: 'green' | 'violet' | 'coral' | 'amber' | 'blue' | 'none';
  dimmed?: boolean;
}

export interface IsoLink {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  color?: 'default' | 'green' | 'coral' | 'violet' | 'blue' | 'amber';
}

export interface IsoPacketFlow {
  from: string;
  to: string;
  label: string;
  kind: 'request' | 'response' | 'handshake' | 'broadcast' | 'alert';
  delaySec?: number;
}

export interface MetricBox {
  label: string;
  value: string;
  tone?: 'default' | 'green' | 'coral' | 'amber' | 'violet';
}

export interface PacketInspectField {
  layer: string;
  name: string;
  value: string;
  notes: string;
}

export interface LessonStep {
  id: string;
  shortTitle: string;
  tag: StepTag;
  heading: string;
  paragraphs: string[];
  keyIdea?: string;
  whatChanged?: string[];
  misconception?: string;
  metrics: MetricBox[];
  stageMode?: 'isometric' | 'osi-stack' | 'switch-sim';
  nodes?: IsoNode[];
  links?: IsoLink[];
  flows?: IsoPacketFlow[];
  legend?: { label: string; kind: IsoPacketFlow['kind'] }[];
  inspectPacket?: PacketInspectField[];
  activeOsiLayer?: number; // 1..7 for OSI interactive highlights
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  subtitle: string;
  durationMin: number;
  difficulty: DifficultyLevel;
  prerequisites: string[];
  objectives: string[];
  realWorldApplication: string;
  references: string[];
  steps: LessonStep[];
  quiz: QuizQuestion[];
}

export interface CurriculumModule {
  id: string;
  number: string; // "00" .. "10"
  title: string;
  folderColor: string;
  lessons: Lesson[];
}

export interface LearnerProgress {
  completedLessons: string[];
  completedSteps: Record<string, number[]>;
  quizScores: Record<string, { score: number; total: number; attempts: number }>;
  bookmarks: string[];
  notes: Record<string, string>;
  solvedScenarios: string[];
  lastVisited: { lessonId: string; stepIndex: number };
  history: { lessonId: string; visitedAt: number }[];
}
