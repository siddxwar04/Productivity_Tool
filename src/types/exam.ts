export type ExamType = 'endterm' | 'midterm' | 'quiz' | 'custom';

export interface Exam {
  id: string;
  title: string;
  subject: string;
  type: ExamType;
  date: string;
  color: string;
  notificationsEnabled: boolean;
  createdAt: string;
}

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  endterm: 'End term',
  midterm: 'Mid term',
  quiz: 'Quiz',
  custom: 'Exam',
};

export const getDaysLeft = (examDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate);
  exam.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round(
    (exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  ));
};
