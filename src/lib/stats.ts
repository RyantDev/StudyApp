// lib/stats.ts
//
// Estadísticas calculadas siempre a partir de las mismas tareas, para que
// Inicio, Materias y Progreso muestren las mismas cifras.

import { daysUntil, parseDueDate } from "@/lib/dates";
import type { StudySession, Subject, Task } from "@/types/home";

export interface OverallStats {
  total: number;
  completed: number;
  inProgress: number;
  pending: number; // estado "pendiente"
  notDone: number; // pendiente + en proceso
  highPriority: number;
  completedPct: number;
}

export interface SubjectStats {
  subject: Subject;
  total: number;
  completed: number;
  notDone: number;
  pct: number;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function overallStats(tasks: Task[]): OverallStats {
  const completed = tasks.filter((t) => t.status === "completada").length;
  const inProgress = tasks.filter((t) => t.status === "en_proceso").length;
  const pending = tasks.filter((t) => t.status === "pendiente").length;
  const highPriority = tasks.filter((t) => t.priority === "alta").length;
  return {
    total: tasks.length,
    completed,
    inProgress,
    pending,
    notDone: inProgress + pending,
    highPriority,
    completedPct: pct(completed, tasks.length),
  };
}

export function statsBySubject(
  tasks: Task[],
  subjects: Subject[],
): SubjectStats[] {
  return subjects.map((subject) => {
    const own = tasks.filter((t) => t.subject.id === subject.id);
    const completed = own.filter((t) => t.status === "completada").length;
    return {
      subject,
      total: own.length,
      completed,
      notDone: own.length - completed,
      pct: pct(completed, own.length),
    };
  });
}

/** Tareas sin terminar, de la que vence antes a la que vence después. */
export function upcomingTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.status !== "completada")
    .sort(
      (a, b) =>
        parseDueDate(a.dueDate).getTime() - parseDueDate(b.dueDate).getTime(),
    );
}

/** La tarea sin terminar más próxima si vence mañana o antes; si no, null. */
export function urgentTask(tasks: Task[]): Task | null {
  const next = upcomingTasks(tasks)[0];
  return next && daysUntil(next.dueDate) <= 1 ? next : null;
}

/** Tareas por hacer primero (la más próxima arriba) y terminadas al final. */
export function sortTasks(tasks: Task[]): Task[] {
  const done = tasks
    .filter((t) => t.status === "completada")
    .sort(
      (a, b) =>
        parseDueDate(b.dueDate).getTime() - parseDueDate(a.dueDate).getTime(),
    );
  return [...upcomingTasks(tasks), ...done];
}

/** Busca en título, notas y materia, sin distinguir tildes ni mayúsculas. */
export function searchTasks(tasks: Task[], query: string): Task[] {
  const q = normalize(query);
  if (!q) return tasks;
  return tasks.filter((t) =>
    normalize(`${t.title} ${t.notes ?? ""} ${t.subject.name}`).includes(q),
  );
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Minutos estudiados en los últimos 7 días, contando hoy. */
export function weeklyMinutes(sessions: StudySession[], now = new Date()) {
  return sessions
    .filter((x) => {
      const ago = -daysUntil(x.date, now);
      return ago >= 0 && ago < 7;
    })
    .reduce((sum, x) => sum + x.minutes, 0);
}

/** 90 → "1 h 30 min". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
