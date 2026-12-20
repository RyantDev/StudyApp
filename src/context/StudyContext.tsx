// context/StudyContext.tsx
//
// Estado compartido de toda la app. Se lee del dispositivo al abrir y se
// guarda solo cada vez que algo cambia.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import { buildReminders } from "@/lib/reminders";
import * as ops from "@/lib/studyData";
import { EMPTY_DATA, type StudyData, type TaskInput } from "@/lib/studyData";
import { MOCK_TASKS } from "@/mock/tasksData";
import { syncReminders, syncTimerNotification } from "@/services/notifications";
import {
  discardDamagedCopy,
  loadStudyData,
  saveStudyData,
} from "@/services/storage";
import type { ClassSession, Grade, Settings, Subject } from "@/types/home";

function createActions(update: (fn: (d: StudyData) => StudyData) => void) {
  return {
    addTask: (input: TaskInput) => update((d) => ops.addTask(d, input)),
    updateTask: (id: string, input: TaskInput) =>
      update((d) => ops.updateTask(d, id, input)),
    deleteTask: (id: string) => update((d) => ops.deleteTask(d, id)),
    cycleTaskStatus: (id: string) => update((d) => ops.cycleTaskStatus(d, id)),

    addSubject: (name: string, color: string) =>
      update((d) => ops.addSubject(d, name, color)),
    updateSubject: (id: string, name: string, color: string) =>
      update((d) => ops.updateSubject(d, id, name, color)),
    /** Elimina la materia con sus tareas, clases y notas. */
    deleteSubject: (id: string) => update((d) => ops.deleteSubject(d, id)),

    saveClass: (item: ClassSession) => update((d) => ops.saveClass(d, item)),
    deleteClass: (id: string) => update((d) => ops.deleteClass(d, id)),
    saveGrade: (item: Grade) => update((d) => ops.saveGrade(d, item)),
    deleteGrade: (id: string) => update((d) => ops.deleteGrade(d, id)),

    startTimer: (minutes: number, subjectId: string | null) =>
      update((d) => ops.startTimer(d, minutes, subjectId, Date.now())),
    pauseTimer: () => update((d) => ops.pauseTimer(d, Date.now())),
    resumeTimer: () => update((d) => ops.resumeTimer(d, Date.now())),
    cancelTimer: () => update(ops.cancelTimer),

    updateSettings: (patch: Partial<Settings>) =>
      update((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
    /** Termina la bienvenida con las materias elegidas. */
    finishOnboarding: (
      name: string,
      subjects: Omit<Subject, "id">[],
      remindersEnabled: boolean,
    ) =>
      update((d) => ({
        ...subjects.reduce((acc, s) => ops.addSubject(acc, s.name, s.color), d),
        settings: { ...d.settings, name, remindersEnabled, onboarded: true },
      })),
    /** Carga tareas de ejemplo para conocer la app. */
    startWithSamples: (name: string) =>
      update((d) => ({
        ...d,
        tasks: MOCK_TASKS,
        subjects: Array.from(
          new Map(MOCK_TASKS.map((t) => [t.subject.id, t.subject])).values(),
        ),
        settings: { ...d.settings, name, onboarded: true },
      })),
  };
}

interface StudyContextValue
  extends StudyData, ReturnType<typeof createActions> {
  loading: boolean;
  /** No se pudo leer lo guardado. Mientras tanto no se escribe nada. */
  error: boolean;
  /** El último guardado falló. */
  saveFailed: boolean;
  reload: () => void;
  /** Borra todo y vuelve a la bienvenida. */
  resetAll: () => void;
  /** Reemplaza todo por el contenido de una copia. */
  restore: (data: StudyData) => void;
  /** Se apartaron datos dañados al abrir; el original sigue guardado. */
  hasDamagedCopy: boolean;
  discardDamaged: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudyData>(EMPTY_DATA);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [saveFailed, setSaveFailed] = useState(false);
  const [hasDamagedCopy, setHasDamagedCopy] = useState(false);
  const lastSaved = useRef<StudyData | null>(null);

  const read = useCallback(async () => {
    try {
      const loaded = await loadStudyData();
      lastSaved.current = loaded.data;
      setData(loaded.data);
      setHasDamagedCopy(loaded.hasDamagedCopy);
      setStatus("ready");
    } catch (e) {
      console.warn("[StudyProvider] no se pudo leer lo guardado:", e);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    read();
  }, [read]);

  const ready = status === "ready";

  // Guardar cada cambio. Si la lectura falló no se escribe, para no
  // reemplazar datos que todavía podrían recuperarse.
  useEffect(() => {
    if (!ready || lastSaved.current === data) return;
    lastSaved.current = data;
    saveStudyData(data).then(
      () => setSaveFailed(false),
      (e) => {
        console.warn("[StudyProvider] no se pudo guardar:", e);
        setSaveFailed(true);
      },
    );
  }, [data, ready]);

  // Recordatorios: se reprograman al cambiar las tareas o los ajustes.
  const { tasks } = data;
  const { remindersEnabled, reminderHour } = data.settings;
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const reminders = remindersEnabled
        ? buildReminders(tasks, reminderHour, new Date())
        : [];
      syncReminders(reminders).catch((e) =>
        console.warn("[StudyProvider] recordatorios:", e),
      );
    }, 500);
    return () => clearTimeout(id);
  }, [ready, tasks, remindersEnabled, reminderHour]);

  // Temporizador: termina aunque se cambie de pantalla o se cierre la app.
  const endsAt = data.timer?.endsAt ?? null;
  useEffect(() => {
    if (!ready) return;
    syncTimerNotification(endsAt).catch((e) =>
      console.warn("[StudyProvider] aviso del temporizador:", e),
    );
    if (endsAt === null) return;
    const finish = () => setData((d) => ops.finishTimerIfDue(d, Date.now()));
    const id = setTimeout(finish, Math.max(0, endsAt - Date.now()) + 50);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") finish();
    });
    return () => {
      clearTimeout(id);
      sub.remove();
    };
  }, [ready, endsAt]);

  const actions = useMemo(() => createActions(setData), []);

  const discardDamaged = useCallback(() => {
    setHasDamagedCopy(false);
    discardDamagedCopy().catch((e) =>
      console.warn("[StudyProvider] no se pudo quitar lo apartado:", e),
    );
  }, []);

  const value = useMemo(
    () => ({
      ...data,
      ...actions,
      loading: status === "loading",
      error: status === "error",
      saveFailed,
      reload: () => {
        setStatus("loading");
        read();
      },
      resetAll: () => {
        setData(EMPTY_DATA);
        setStatus("ready");
        discardDamaged();
      },
      restore: (restored: StudyData) => {
        setData((d) => ({
          ...restored,
          settings: {
            ...restored.settings,
            // El permiso de avisos es de este dispositivo, no de la copia.
            remindersEnabled: d.settings.remindersEnabled,
          },
        }));
        setStatus("ready");
      },
      hasDamagedCopy,
      discardDamaged,
    }),
    [data, actions, status, saveFailed, read, hasDamagedCopy, discardDamaged],
  );

  return (
    <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
  );
}

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy debe usarse dentro de <StudyProvider>");
  return ctx;
}
