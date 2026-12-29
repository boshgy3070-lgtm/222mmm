export type ClassName = '2م/أ' | '2م/ب' | '2م/ج';

export const CLASS_OPTIONS: readonly ClassName[] = ['2م/أ', '2م/ب', '2م/ج'] as const;

export type EntryType = 'student' | 'group';

export type UnitId = 'video' | 'infographic' | 'python';

export const POINTS_PER_QUESTION = 10;
export const TOTAL_QUESTIONS = 152;
export const TOTAL_STAGES = 13;
export const MAX_TOTAL_POINTS = TOTAL_QUESTIONS * POINTS_PER_QUESTION;

export const UNIT_TOTALS: Record<UnitId, { questions: number; stages: number }> = {
  video: { questions: 41, stages: 3 },
  infographic: { questions: 39, stages: 2 },
  python: { questions: 72, stages: 8 },
};

export interface Question {
  id: string;
  number: number;
  unitId: UnitId;
  stageId: string;
  text: string;
  options: string[];
  correctIndex: number;
  kind: 'tf' | 'mcq';
}

export interface Stage {
  id: string;
  unitId: UnitId;
  lessonNumber: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  questions: Question[];
}

export interface Unit {
  id: UnitId;
  title: string;
  termLabel: string;
  unitLabel: string;
  description: string;
  accentHex: string;
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  imageUrl: string;
  stages: Stage[];
}

export interface StudentRecord {
  studentId: string;
  name: string;
  normalizedName: string;
  className: ClassName;
  entryType: EntryType;
  answeredCount: number;
  correctCount: number;
  points: number;
  completedStagesCount: number;
  videoAnswered: number;
  videoCorrect: number;
  videoCompleted: boolean;
  infographicAnswered: number;
  infographicCorrect: number;
  infographicCompleted: boolean;
  pythonAnswered: number;
  pythonCorrect: number;
  pythonCompleted: boolean;
  allCompleted: boolean;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface StageAnswerRecord {
  stageId: string;
  studentId: string;
  unitId: UnitId;
  lessonNumber: number;
  lessonTitle: string;
  totalQuestions: number;
  correctCount: number;
  points: number;
  responses: Record<string, number>;
  submittedAt: string;
}

export type AppView =
  | 'home'
  | 'map'
  | 'quiz'
  | 'leaderboard'
  | 'certificate'
  | 'teacher';

export interface ActiveStudentSession {
  studentId: string;
  name: string;
  className: ClassName;
  entryType: EntryType;
}

export interface TeacherSession {
  name: string;
  selectedClass: 'all' | ClassName;
}

export function getAchievementRank(points: number, maxPoints = MAX_TOTAL_POINTS): {
  title: string;
  description: string;
  percent: number;
} {
  const percent = maxPoints > 0 ? Math.round((points / maxPoints) * 100) : 0;
  if (percent >= 90) {
    return {
      title: 'متميزة المهارات الرقمية',
      description: 'إتقان استثنائي لجميع وحدات المنهج',
      percent,
    };
  }
  if (percent >= 75) {
    return {
      title: 'مبدعة رقمية متقدمة',
      description: 'أداء رائع وفهم راسخ للمفاهيم الرقمية',
      percent,
    };
  }
  if (percent >= 50) {
    return {
      title: 'مثابرة ومجتهدة',
      description: 'إنجاز طيب وتقدم مستمر في جميع المراحل',
      percent,
    };
  }
  return {
    title: 'منطلقة في رحلة التعلم',
    description: 'أتممت الرحلة بنجاح وبداية موفقة نحو التميز',
    percent,
  };
}

export function normalizeArabicName(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export function buildSafeStudentId(name: string, className: ClassName): string {
  const classCode = className === '2م/أ' ? '2a' : className === '2م/ب' ? '2b' : '2c';
  const normalized = normalizeArabicName(name);
  let hash = 5381;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = ((hash << 5) + hash + normalized.charCodeAt(i)) >>> 0;
  }
  const suffix = Math.random().toString(36).slice(2, 6);
  return `stu_${classCode}_${hash.toString(36)}_${suffix}`;
}
