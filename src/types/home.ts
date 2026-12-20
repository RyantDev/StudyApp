// types/home.ts

export type Priority   = "alta" | "media" | "baja";
export type TaskStatus = "pendiente" | "en_proceso" | "completada";

export interface Subject {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  subject: Subject;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;   // ISO 8601
  notes?: string;
}

export interface SubjectProgress {
  subjectId: string;
  name: string;
  color: string;
  progressPct: number;
}

export interface UserProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  semester: string;
  university: string;
}

export interface HomeStats {
  totalSubjects: number;
  pendingTasks: number;
  completedTasks: number;
  weeklyProgressPct: number;
}

export interface HomeData {
  user: UserProfile;
  stats: HomeStats;
  urgentTask: Task | null;
  upcomingTasks: Task[];
  subjectProgress: SubjectProgress[];
}

/** Clase semanal. day: 0 = lunes … 6 = domingo. Horas en "HH:MM" (24 h). */
export interface ClassSession {
  id: string;
  subjectId: string;
  day: number;
  start: string;
  end: string;
  room: string;
}

export interface Grade {
  id: string;
  subjectId: string;
  name: string;
  score: number;
  weight: number; // porcentaje de la nota final (1–100)
}

/** Sesión de estudio terminada con el temporizador. */
export interface StudySession {
  id: string;
  subjectId: string | null;
  minutes: number;
  date: string; // "AAAA-MM-DD"
}

/** Temporizador en curso: endsAt si corre, remainingMs si está en pausa. */
export interface ActiveTimer {
  subjectId: string | null;
  minutes: number;
  endsAt: number | null;
  remainingMs: number;
}

export type ThemePreference = "system" | "light" | "dark";

export interface Settings {
  name: string;
  onboarded: boolean;
  theme: ThemePreference;
  remindersEnabled: boolean;
  reminderHour: number; // 0–23
  gradeMax: number;
  gradePass: number;
}
