// lib/repair.ts
//
// Revisa uno por uno los datos que llegan de fuera (lo guardado o una copia).
// Lo que está bien se conserva y lo dañado se aparta, para que un solo
// elemento roto no impida abrir la app.

import { parseDueDate } from "@/lib/dates";
import { parseTime } from "@/lib/schedule";
import { EMPTY_DATA, type StudyData } from "@/lib/studyData";
import type {
  ActiveTimer,
  ClassSession,
  Grade,
  Settings,
  StudySession,
  Subject,
  Task,
} from "@/types/home";

export interface RepairResult {
  data: StudyData;
  /** Elementos que no se pudieron aprovechar. */
  dropped: number;
}

type Raw = Record<string, unknown>;

const FALLBACK_COLOR = "#7C3AED";

const isObject = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const inRange = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && v >= min && v <= max;
const oneOf = <T,>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;
const isDate = (v: unknown): v is string =>
  typeof v === "string" && !Number.isNaN(parseDueDate(v).getTime());

function readSubject(v: unknown): Subject | null {
  if (!isObject(v) || !text(v.id) || !text(v.name)) return null;
  const color = text(v.color);
  return {
    id: text(v.id),
    name: text(v.name),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : FALLBACK_COLOR,
  };
}

function readSettings(v: unknown): Settings {
  const d = EMPTY_DATA.settings;
  if (!isObject(v)) return d;
  const gradeMax = inRange(v.gradeMax, 1, 1000) ? v.gradeMax : d.gradeMax;
  return {
    name: text(v.name),
    onboarded: v.onboarded === true,
    theme: oneOf(v.theme, ["system", "light", "dark"] as const, d.theme),
    remindersEnabled: v.remindersEnabled === true,
    reminderHour:
      inRange(v.reminderHour, 0, 23) && Number.isInteger(v.reminderHour)
        ? v.reminderHour
        : d.reminderHour,
    gradeMax,
    gradePass:
      inRange(v.gradePass, 0, gradeMax) && v.gradePass > 0
        ? v.gradePass
        : gradeMax * 0.6,
  };
}

function readTimer(v: unknown): ActiveTimer | null {
  if (!isObject(v) || !inRange(v.minutes, 1, 1440)) return null;
  const total = v.minutes * 60_000;
  if (!inRange(v.remainingMs, 0, total)) return null;
  const endsAt = v.endsAt ?? null;
  if (endsAt !== null && !inRange(endsAt, 0, 8.64e15)) return null;
  return {
    subjectId: text(v.subjectId) || null,
    minutes: v.minutes,
    remainingMs: v.remainingMs,
    endsAt,
  };
}

/** Falla solo si `value` no es un objeto: ahí no hay nada que aprovechar. */
export function repairStudyData(value: unknown): RepairResult {
  if (!isObject(value)) throw new Error("Formato de datos no reconocido");
  let dropped = 0;

  function readList<T extends { id: string }>(
    raw: unknown,
    read: (item: unknown) => T | null,
  ): T[] {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) {
      dropped += 1;
      return [];
    }
    const seen = new Set<string>();
    const result: T[] = [];
    for (const entry of raw) {
      const item = read(entry);
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      } else {
        dropped += 1;
      }
    }
    return result;
  }

  const subjects = readList(value.subjects, readSubject);
  const byId = new Map(subjects.map((s) => [s.id, s]));

  const tasks = readList<Task>(value.tasks, (v) => {
    if (!isObject(v) || !text(v.id) || !text(v.title) || !isDate(v.dueDate)) {
      return null;
    }
    const own = readSubject(v.subject);
    const id = isObject(v.subject) ? text(v.subject.id) : "";
    let subject = byId.get(id);
    if (!subject && own) {
      // La tarea conserva su materia aunque falte en la lista: se recupera.
      subject = own;
      byId.set(own.id, own);
      subjects.push(own);
    }
    if (!subject) return null;
    return {
      id: text(v.id),
      title: text(v.title),
      subject,
      priority: oneOf(v.priority, ["alta", "media", "baja"] as const, "media"),
      status: oneOf(
        v.status,
        ["pendiente", "en_proceso", "completada"] as const,
        "pendiente",
      ),
      dueDate: v.dueDate,
      notes: text(v.notes),
    };
  });

  const classes = readList<ClassSession>(value.classes, (v) => {
    if (!isObject(v) || !text(v.id) || !byId.has(text(v.subjectId))) {
      return null;
    }
    const start = parseTime(text(v.start));
    const end = parseTime(text(v.end));
    const validDay = inRange(v.day, 0, 6) && Number.isInteger(v.day);
    if (!validDay || !start || !end || start >= end) return null;
    return {
      id: text(v.id),
      subjectId: text(v.subjectId),
      day: v.day as number,
      start,
      end,
      room: text(v.room),
    };
  });

  const grades = readList<Grade>(value.grades, (v) => {
    if (
      !isObject(v) ||
      !text(v.id) ||
      !text(v.name) ||
      !byId.has(text(v.subjectId)) ||
      !inRange(v.score, 0, 1000) ||
      !inRange(v.weight, 0, 100)
    ) {
      return null;
    }
    return {
      id: text(v.id),
      subjectId: text(v.subjectId),
      name: text(v.name),
      score: v.score,
      weight: v.weight,
    };
  });

  const sessions = readList<StudySession>(value.sessions, (v) => {
    if (
      !isObject(v) ||
      !text(v.id) ||
      !inRange(v.minutes, 1, 1440) ||
      !isDate(v.date)
    ) {
      return null;
    }
    const subjectId = text(v.subjectId);
    return {
      id: text(v.id),
      subjectId: byId.has(subjectId) ? subjectId : null,
      minutes: v.minutes,
      date: v.date,
    };
  });

  return {
    data: {
      tasks,
      subjects,
      classes,
      grades,
      sessions,
      timer: readTimer(value.timer),
      settings: readSettings(value.settings),
    },
    dropped,
  };
}
