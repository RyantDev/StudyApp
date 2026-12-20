/** Colores disponibles para las materias. */
export const SUBJECT_COLORS = [
  "#7C3AED",
  "#10B981",
  "#F59E0B",
  "#3B82F6",
  "#EC4899",
  "#EF4444",
  "#14B8A6",
  "#F97316",
];

/** Color sugerido para la materia número `index`. */
export function nextSubjectColor(index: number): string {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}
