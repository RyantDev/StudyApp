// lib/dates.ts
//
// Utilidades de fecha compartidas.
//
// Las fechas de entrega pueden venir como fecha sola ("2026-12-19") o como
// ISO completo ("2026-12-19T15:00:00.000Z"). `new Date("2026-12-19")` las
// interpreta como medianoche UTC, que en Colombia (UTC-5) cae el día
// anterior; por eso las fechas solas se leen aquí en hora local.

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Convierte una fecha de entrega a Date en hora local. */
export function parseDueDate(value: string): Date {
  const m = DATE_ONLY.exec(value);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(value);
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Días entre hoy y la fecha de entrega (negativo si ya pasó). */
export function daysUntil(value: string, now: Date = new Date()): number {
  const due = startOfDay(parseDueDate(value)).getTime();
  const today = startOfDay(now).getTime();
  return Math.round((due - today) / MS_PER_DAY);
}

/** Date → "AAAA-MM-DD" usando la fecha local (no UTC). */
export function toLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "AAAA-MM-DD" (o ISO completo) → "DD/MM/AAAA". */
export function formatDisplayDate(value: string): string {
  const d = parseDueDate(value);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/**
 * "DD/MM/AAAA" (con o sin barras) → "AAAA-MM-DD".
 * Devuelve null si no tiene 8 dígitos o si la fecha no existe (31/02).
 */
export function parseDisplayDate(text: string): string | null {
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 8) return null;
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return toLocalISODate(date);
}

/** Etiqueta corta de vencimiento: "Hoy", "Mañana", "En 4 días", "2d atrasada". */
export function dueDateLabel(value: string): string {
  const d = daysUntil(value);
  if (d < 0) return `${Math.abs(d)}d atrasada`;
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  return `En ${d} días`;
}

type DueTask = { dueDate: string; status: string };

/** Como dueDateLabel, pero una tarea terminada nunca figura como atrasada. */
export function taskDueLabel(task: DueTask): string {
  return task.status === "completada" ? "Hecha" : dueDateLabel(task.dueDate);
}

/** Días que cuentan como urgentes: "late" (hoy o antes), "soon" (≤ 3 días). */
export function taskUrgency(task: DueTask): "done" | "late" | "soon" | "later" {
  if (task.status === "completada") return "done";
  const d = daysUntil(task.dueDate);
  if (d <= 0) return "late";
  return d <= 3 ? "soon" : "later";
}

/** Semanas (lunes a domingo) que cubren el mes, con días vecinos. */
export function monthGrid(month: Date): Date[][] {
  const year = month.getFullYear();
  const m = month.getMonth();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  const days = new Date(year, m + 1, 0).getDate();
  const weeks = Math.ceil((offset + days) / 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from(
      { length: 7 },
      (_, d) => new Date(year, m, w * 7 + d - offset + 1),
    ),
  );
}
