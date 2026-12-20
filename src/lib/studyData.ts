// lib/studyData.ts
//
// Todo lo que la app guarda y las operaciones para cambiarlo. Son funciones
// puras (reciben los datos y devuelven otros nuevos) para poder probarlas.

import { toLocalISODate } from "@/lib/dates";
import type {
  ActiveTimer,
  ClassSession,
  Grade,
  Priority,
  Settings,
  StudySession,
  Subject,
  Task,
  TaskStatus,
} from "@/types/home";

export interface StudyData {
  tasks: Task[];
  subjects: Subject[];
  classes: ClassSession[];
  grades: Grade[];
  sessions: StudySession[];
  timer: ActiveTimer | null;
  settings: Settings;
}

export interface TaskInput {
  title: string;
  subjectId: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string; // "AAAA-MM-DD"
  notes: string;
}

export const EMPTY_DATA: StudyData = {
  tasks: [],
  subjects: [],
  classes: [],
  grades: [],
  sessions: [],
  timer: null,
  settings: {
    name: "",
    onboarded: false,
    theme: "system",
    remindersEnabled: false,
    reminderHour: 18,
    gradeMax: 5,
    gradePass: 3,
  },
};

const STATUS_ORDER: TaskStatus[] = ["pendiente", "en_proceso", "completada"];

let counter = 0;
/** Id único aunque se creen varios elementos en el mismo milisegundo. */
export function newId(prefix: string): string {
  counter += 1;
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}${counter}${random}`;
}

// ── Tareas ─────────────────────────────────────────────
export function addTask(data: StudyData, input: TaskInput): StudyData {
  const subject = data.subjects.find((s) => s.id === input.subjectId);
  if (!subject) return data;
  const { subjectId: _ignored, ...fields } = input;
  const task: Task = { id: newId("tsk"), ...fields, subject };
  return { ...data, tasks: [task, ...data.tasks] };
}

export function updateTask(
  data: StudyData,
  id: string,
  input: TaskInput,
): StudyData {
  const subject = data.subjects.find((s) => s.id === input.subjectId);
  if (!subject) return data;
  const { subjectId: _ignored, ...fields } = input;
  return {
    ...data,
    tasks: data.tasks.map((t) =>
      t.id === id ? { ...t, ...fields, subject } : t,
    ),
  };
}

export function deleteTask(data: StudyData, id: string): StudyData {
  return { ...data, tasks: data.tasks.filter((t) => t.id !== id) };
}

export function cycleTaskStatus(data: StudyData, id: string): StudyData {
  return {
    ...data,
    tasks: data.tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            status: STATUS_ORDER[(STATUS_ORDER.indexOf(t.status) + 1) % 3],
          }
        : t,
    ),
  };
}

// ── Materias ───────────────────────────────────────────
export function addSubject(
  data: StudyData,
  name: string,
  color: string,
): StudyData {
  return {
    ...data,
    subjects: [...data.subjects, { id: newId("sub"), name, color }],
  };
}

export function updateSubject(
  data: StudyData,
  id: string,
  name: string,
  color: string,
): StudyData {
  const updated: Subject = { id, name, color };
  return {
    ...data,
    subjects: data.subjects.map((s) => (s.id === id ? updated : s)),
    // La materia va incrustada en cada tarea: hay que actualizarla también.
    tasks: data.tasks.map((t) =>
      t.subject.id === id ? { ...t, subject: updated } : t,
    ),
  };
}

/** Elimina la materia con sus tareas, clases y notas. */
export function deleteSubject(data: StudyData, id: string): StudyData {
  return {
    ...data,
    subjects: data.subjects.filter((s) => s.id !== id),
    tasks: data.tasks.filter((t) => t.subject.id !== id),
    classes: data.classes.filter((c) => c.subjectId !== id),
    grades: data.grades.filter((g) => g.subjectId !== id),
    // El tiempo ya estudiado se conserva, sin materia.
    sessions: data.sessions.map((x) =>
      x.subjectId === id ? { ...x, subjectId: null } : x,
    ),
    timer:
      data.timer?.subjectId === id
        ? { ...data.timer, subjectId: null }
        : data.timer,
  };
}

// ── Clases y notas (crear o reemplazar por id) ─────────
function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

export function saveClass(data: StudyData, item: ClassSession): StudyData {
  return { ...data, classes: upsert(data.classes, item) };
}

export function deleteClass(data: StudyData, id: string): StudyData {
  return { ...data, classes: data.classes.filter((c) => c.id !== id) };
}

export function saveGrade(data: StudyData, item: Grade): StudyData {
  return { ...data, grades: upsert(data.grades, item) };
}

export function deleteGrade(data: StudyData, id: string): StudyData {
  return { ...data, grades: data.grades.filter((g) => g.id !== id) };
}

// ── Temporizador ───────────────────────────────────────
export function startTimer(
  data: StudyData,
  minutes: number,
  subjectId: string | null,
  now: number,
): StudyData {
  const remainingMs = minutes * 60_000;
  return {
    ...data,
    timer: { subjectId, minutes, remainingMs, endsAt: now + remainingMs },
  };
}

export function pauseTimer(data: StudyData, now: number): StudyData {
  if (!data.timer?.endsAt) return data;
  const remainingMs = Math.max(0, data.timer.endsAt - now);
  return { ...data, timer: { ...data.timer, remainingMs, endsAt: null } };
}

export function resumeTimer(data: StudyData, now: number): StudyData {
  if (!data.timer || data.timer.endsAt) return data;
  return {
    ...data,
    timer: { ...data.timer, endsAt: now + data.timer.remainingMs },
  };
}

export function cancelTimer(data: StudyData): StudyData {
  return { ...data, timer: null };
}

/** Si el temporizador ya llegó a cero, registra la sesión una sola vez. */
export function finishTimerIfDue(data: StudyData, now: number): StudyData {
  const timer = data.timer;
  if (!timer?.endsAt || timer.endsAt > now) return data;
  const session: StudySession = {
    id: newId("ses"),
    subjectId: timer.subjectId,
    minutes: timer.minutes,
    date: toLocalISODate(new Date(timer.endsAt)),
  };
  return { ...data, timer: null, sessions: [...data.sessions, session] };
}
