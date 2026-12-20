// lib/backup.ts — formato del archivo de copia de seguridad.

import { toLocalISODate } from "@/lib/dates";
import { repairStudyData, type RepairResult } from "@/lib/repair";
import type { StudyData } from "@/lib/studyData";

const APP = "studyapp";
const VERSION = 1;

/** Más que suficiente para años de uso; evita abrir archivos enormes. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export function backupFileName(now: Date): string {
  return `StudyApp-copia-${toLocalISODate(now)}.json`;
}

/** El temporizador en curso no se copia: no tendría sentido al restaurar. */
export function serializeBackup(data: StudyData, now: Date): string {
  return JSON.stringify(
    {
      app: APP,
      version: VERSION,
      createdAt: now.toISOString(),
      data: { ...data, timer: null },
    },
    null,
    2,
  );
}

/** Lee un archivo de copia. El mensaje del error se puede mostrar tal cual. */
export function parseBackup(raw: string): RepairResult {
  let file: unknown;
  try {
    file = JSON.parse(raw);
  } catch {
    throw new Error("El archivo está dañado o no es una copia de StudyApp.");
  }
  const { app, version, data } = (file ?? {}) as Record<string, unknown>;
  if (app !== APP || typeof data !== "object" || data === null) {
    throw new Error("Este archivo no es una copia de StudyApp.");
  }
  if (typeof version !== "number" || version > VERSION) {
    throw new Error(
      "La copia es de una versión más nueva. Actualiza StudyApp para abrirla.",
    );
  }
  const result = repairStudyData(data);
  // Quien restaura una copia ya pasó por la bienvenida.
  result.data.settings.onboarded = true;
  result.data.timer = null;
  return result;
}
