// lib/reminders.ts — qué avisos tocan, a partir de las tareas sin terminar.

import { parseDueDate, toLocalISODate } from "@/lib/dates";
import type { Task } from "@/types/home";

export interface Reminder {
  id: string;
  title: string;
  body: string;
  date: Date;
}

// iOS solo conserva los 64 avisos más próximos; se deja margen.
const MAX_REMINDERS = 60;

/** Un aviso el día antes y otro el mismo día, a la hora elegida. */
export function buildReminders(
  tasks: Task[],
  hour: number,
  now: Date,
): Reminder[] {
  const reminders: Reminder[] = [];
  for (const task of tasks) {
    if (task.status === "completada") continue;
    const due = parseDueDate(task.dueDate);
    for (const daysBefore of [1, 0]) {
      const date = new Date(
        due.getFullYear(),
        due.getMonth(),
        due.getDate() - daysBefore,
        hour,
      );
      if (date <= now) continue;
      reminders.push({
        id: `task:${task.id}:${toLocalISODate(date)}`,
        title: daysBefore === 1 ? "Entrega mañana" : "Entrega hoy",
        body: `${task.title} · ${task.subject.name}`,
        date,
      });
    }
  }
  return reminders
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_REMINDERS);
}
