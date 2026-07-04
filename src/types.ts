export interface Lecture {
  id: string;
  subject: string;
  chapter: string;
  lectureNumber: number;
  title: string;
  estimatedHours: number;
  difficulty: string; // Easy, Medium, Hard
  status: 'not_started' | 'in_progress' | 'completed';
  lectureDone: boolean;
  notesDone: boolean;
  homeworkDone: boolean;
  dppDone: boolean;
  revisionLevel: number;
  lastRevision: string | null;
  nextRevision: string | null;
  priority: number;
  
  // Extended fields for JEE Operating System
  duration: number;
  estimatedCompletionHours: number;
  lectureCompleted: boolean;
  notesCompleted: boolean;
  homeworkCompleted: boolean;
  dppCompleted: boolean;
  completionDate: string | null;
  healthScore: number;
  mistakeCount: number;
  confidenceScore: number;
  userNotes: string;
}

export interface DailyLog {
  date: string;
  availableHours: number;
  planGenerated: boolean;
  planItemsJson: string; // JSON string of PlannedItem[]
  completedItemsJson: string; // JSON string of string[] (item IDs)
  hoursStudied: number;
  skipped: boolean;
}

export interface PlannedItem {
  id: string;
  type: 'revision' | 'lecture_package' | 'practice' | 'formula';
  lectureId?: string;
  subject: string;
  chapter: string;
  title: string;
  duration: number;
  revisionLevel?: number;
  lectureDone?: boolean;
  notesDone?: boolean;
  homeworkDone?: boolean;
  dppDone?: boolean;
}

export interface Settings {
  id: string;
  defaultLectureDuration: number;
  revisionIntervals: string;
  dailyTargetHours: number;
  countdownDate: string;
  streakCount: number;
  lastActiveDate: string;
  energyDeepWorkHours?: string;
  healthWeightRetention?: number;
  healthWeightConfidence?: number;
  healthWeightMistakes?: number;
  subjectDurationsJson?: string;
}

export interface Test {
  id: string;
  title: string;
  date: string;
  syllabus: string;
  duration: number;
  completed: boolean;
  score: number | null;
}

export interface PracticeSession {
  id: string;
  date: string;
  subject: string;
  chapter: string;
  questionsCount: number;
  durationMinutes: number;
  notes: string;
}
