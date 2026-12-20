// lib/schedule.ts — horario semanal de clases.

import type { ClassSession } from "@/types/home";

export const WEEKDAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

/** 0 = lunes … 6 = domingo. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** "7:30", "0730" o "07:30" → "07:30"; null si la hora no existe. */
export function parseTime(text: string): string | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

export function classesForDay(
  classes: ClassSession[],
  day: number,
): ClassSession[] {
  return classes
    .filter((c) => c.day === day)
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Otra clase del mismo día que se cruza con esta, o null. */
export function findOverlap(
  classes: ClassSession[],
  item: ClassSession,
): ClassSession | null {
  return (
    classes.find(
      (c) =>
        c.id !== item.id &&
        c.day === item.day &&
        c.start < item.end &&
        item.start < c.end,
    ) ?? null
  );
}
