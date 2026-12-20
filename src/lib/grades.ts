// lib/grades.ts — promedio ponderado y nota necesaria para aprobar.

import type { Grade } from "@/types/home";

export interface GradeSummary {
  /** Promedio de lo calificado hasta ahora; null si no hay notas. */
  average: number | null;
  /** Porcentaje de la materia ya calificado. */
  weight: number;
  /** Nota promedio que hace falta en lo que queda; null si no queda nada. */
  needed: number | null;
}

export function gradeSummary(grades: Grade[], pass: number): GradeSummary {
  const weight = grades.reduce((sum, g) => sum + g.weight, 0);
  const points = grades.reduce((sum, g) => sum + g.score * g.weight, 0);
  const left = 100 - weight;
  return {
    average: weight > 0 ? points / weight : null,
    weight,
    needed: left > 0 ? Math.max(0, (pass * 100 - points) / left) : null,
  };
}

/** Acepta coma o punto decimal. Devuelve null si no es un número válido. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

export function formatScore(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", ",");
}
