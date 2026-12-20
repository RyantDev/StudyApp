import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DateField } from "@/components/date-field";
import {
  Button,
  Field,
  Label,
  priorityStyle,
  Segmented,
  STATUS_LABEL,
  SubjectChips,
} from "@/components/ui/kit";
import { nextSubjectColor } from "@/constants/subjects";
import { useStudy } from "@/context/StudyContext";
import { useTheme } from "@/hooks/use-theme";
import { parseDueDate, toLocalISODate } from "@/lib/dates";
import type { TaskInput } from "@/lib/studyData";
import type { Priority, Task, TaskStatus } from "@/types/home";

const STATUSES: TaskStatus[] = ["pendiente", "en_proceso", "completada"];
const PRIORITIES: Priority[] = ["alta", "media", "baja"];

export function TaskForm({
  task,
  defaults,
  onDone,
}: {
  /** Tarea a editar; sin ella se crea una nueva. */
  task?: Task;
  defaults?: { subjectId?: string; dueDate?: string };
  onDone: () => void;
}) {
  const { c } = useTheme();
  const { subjects, addTask, updateTask, addSubject } = useStudy();
  const [initialDate] = useState(() =>
    task
      ? toLocalISODate(parseDueDate(task.dueDate))
      : (defaults?.dueDate ?? toLocalISODate(new Date())),
  );

  const [title, setTitle] = useState(task?.title ?? "");
  const [subjectId, setSubjectId] = useState<string | null>(
    task?.subject.id ?? defaults?.subjectId ?? null,
  );
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "media");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "pendiente");
  const [dueDate, setDueDate] = useState<string | null>(initialDate);
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [newSubject, setNewSubject] = useState("");

  // Sin elección queda la primera; también la que se acaba de crear aquí.
  const subject = subjects.find((x) => x.id === subjectId) ?? subjects[0];
  const canSave = !!title.trim() && !!subject && !!dueDate;

  function submit() {
    if (!title.trim() || !subject || !dueDate) return;
    const input: TaskInput = {
      title: title.trim(),
      subjectId: subject.id,
      priority,
      status,
      dueDate,
      notes: notes.trim(),
    };
    if (task) updateTask(task.id, input);
    else addTask(input);
    onDone();
  }

  return (
    <>
      <Label>Nombre</Label>
      <Field
        value={title}
        onChangeText={setTitle}
        placeholder="Ej.: Parcial de Cálculo"
        accessibilityLabel="Nombre de la tarea"
      />

      <Label>Materia</Label>
      {subjects.length > 0 ? (
        <SubjectChips
          subjects={subjects}
          value={subject?.id ?? null}
          onChange={setSubjectId}
        />
      ) : (
        <View style={styles.row}>
          <Field
            style={{ flex: 1 }}
            value={newSubject}
            onChangeText={setNewSubject}
            placeholder="Crea tu primera materia"
            accessibilityLabel="Nombre de la materia"
          />
          <View style={styles.add}>
            <Button
              label="Agregar"
              kind="soft"
              disabled={!newSubject.trim()}
              onPress={() => addSubject(newSubject.trim(), nextSubjectColor(0))}
            />
          </View>
        </View>
      )}

      <Label>Fecha de entrega</Label>
      <DateField initial={initialDate} onChange={setDueDate} />

      <Label>Prioridad</Label>
      <Segmented
        value={priority}
        onChange={setPriority}
        options={PRIORITIES.map((key) => ({ key, ...priorityStyle(c, key) }))}
      />

      <Label>Estado</Label>
      <Segmented
        value={status}
        onChange={setStatus}
        options={STATUSES.map((key) => ({ key, label: STATUS_LABEL[key] }))}
      />

      <Label>Notas</Label>
      <Field
        value={notes}
        onChangeText={setNotes}
        placeholder="Temas, enlaces, materiales…"
        accessibilityLabel="Notas"
        multiline
        textAlignVertical="top"
        style={{ minHeight: 84 }}
      />

      <View style={{ height: 8 }} />
      <Button
        label={task ? "Guardar cambios" : "Crear tarea"}
        disabled={!canSave}
        onPress={submit}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
  add: { marginTop: -12 },
});
