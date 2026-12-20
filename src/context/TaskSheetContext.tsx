// context/TaskSheetContext.tsx
//
// Panel de tareas único para toda la app: detalle, edición y creación. Así
// cualquier pantalla puede abrir una tarea sin repetir el panel.

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, Text, View } from "react-native";

import { TaskForm } from "@/components/task-form";
import {
  Badge,
  Button,
  dueColor,
  PriorityBadge,
  STATUS_LABEL,
  SubjectBadge,
} from "@/components/ui/kit";
import { Sheet } from "@/components/ui/sheet";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { confirmDelete } from "@/lib/confirm";
import { formatDisplayDate, taskDueLabel } from "@/lib/dates";
import type { Task } from "@/types/home";

interface Defaults {
  subjectId?: string;
  dueDate?: string;
}

interface TaskSheetValue {
  openTask: (id: string) => void;
  newTask: (defaults?: Defaults) => void;
}

type SheetView =
  | { mode: "detail" | "edit"; id: string }
  | { mode: "new"; defaults?: Defaults };

const TaskSheetContext = createContext<TaskSheetValue | null>(null);

const NEXT_ACTION = {
  pendiente: "Marcar en proceso",
  en_proceso: "Marcar como completada",
  completada: "Volver a pendiente",
};

export function TaskSheetProvider({ children }: { children: ReactNode }) {
  const { tasks } = useStudy();
  const [view, setView] = useState<SheetView | null>(null);

  const value = useMemo(
    () => ({
      openTask: (id: string) => setView({ mode: "detail", id }),
      newTask: (defaults?: Defaults) => setView({ mode: "new", defaults }),
    }),
    [],
  );

  const close = () => setView(null);
  const task =
    view && view.mode !== "new"
      ? tasks.find((t) => t.id === view.id)
      : undefined;
  const title = !view
    ? ""
    : view.mode === "new"
      ? "Nueva tarea"
      : view.mode === "edit"
        ? "Editar tarea"
        : (task?.title ?? "");

  return (
    <TaskSheetContext.Provider value={value}>
      {children}
      <Sheet
        visible={view?.mode === "new" || !!task}
        title={title}
        onClose={close}
      >
        {view?.mode === "new" && (
          <TaskForm defaults={view.defaults} onDone={close} />
        )}
        {view?.mode === "edit" && task && (
          <TaskForm task={task} onDone={close} />
        )}
        {view?.mode === "detail" && task && (
          <TaskDetail
            task={task}
            onEdit={() => setView({ mode: "edit", id: task.id })}
            onClose={close}
          />
        )}
      </Sheet>
    </TaskSheetContext.Provider>
  );
}

function TaskDetail({
  task,
  onEdit,
  onClose,
}: {
  task: Task;
  onEdit: () => void;
  onClose: () => void;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { cycleTaskStatus, deleteTask } = useStudy();

  return (
    <>
      <View style={s.pills}>
        <SubjectBadge subject={task.subject} />
        <PriorityBadge priority={task.priority} />
        <Badge
          label={STATUS_LABEL[task.status]}
          color={c.textSoft}
          bg={c.track}
        />
      </View>
      <Text style={s.due}>
        Entrega: {formatDisplayDate(task.dueDate)} ·{" "}
        <Text style={{ color: dueColor(c, task), fontWeight: "700" }}>
          {taskDueLabel(task)}
        </Text>
      </Text>
      {!!task.notes && <Text style={s.notes}>{task.notes}</Text>}

      <View style={{ height: 8 }} />
      <Button
        label={NEXT_ACTION[task.status]}
        onPress={() => {
          cycleTaskStatus(task.id);
          onClose();
        }}
      />
      <Button label="Editar" icon="edit" kind="soft" onPress={onEdit} />
      <Button
        label="Eliminar"
        icon="delete-outline"
        kind="danger"
        onPress={() =>
          confirmDelete(
            `¿Eliminar "${task.title}"?`,
            "No se puede deshacer.",
            () => {
              deleteTask(task.id);
              onClose();
            },
          )
        }
      />
    </>
  );
}

export function useTaskSheet(): TaskSheetValue {
  const ctx = useContext(TaskSheetContext);
  if (!ctx) {
    throw new Error("useTaskSheet debe usarse dentro de <TaskSheetProvider>");
  }
  return ctx;
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    due: { fontSize: 14, color: c.textSoft, marginTop: 14 },
    notes: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textSoft,
      backgroundColor: c.field,
      borderRadius: 12,
      padding: 12,
      marginTop: 14,
    },
  });
