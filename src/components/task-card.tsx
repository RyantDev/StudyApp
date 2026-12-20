import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import {
  dueColor,
  PriorityBadge,
  STATUS_LABEL,
  SubjectBadge,
} from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useTaskSheet } from "@/context/TaskSheetContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { taskDueLabel } from "@/lib/dates";
import type { Task } from "@/types/home";

/** Tarjeta de tarea: el círculo cambia el estado y el resto abre el detalle. */
export function TaskCard({ task }: { task: Task }) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { cycleTaskStatus } = useStudy();
  const { openTask } = useTaskSheet();
  const done = task.status === "completada";
  const { color } = task.subject;

  return (
    <View style={[s.card, { borderLeftColor: color }]}>
      <TouchableOpacity
        style={s.body}
        activeOpacity={0.7}
        onPress={() => openTask(task.id)}
        accessibilityRole="button"
      >
        <Text style={[s.title, done && s.strike]} numberOfLines={2}>
          {task.title}
        </Text>
        <View style={s.pills}>
          <SubjectBadge subject={task.subject} />
          <PriorityBadge priority={task.priority} />
        </View>
        {!!task.notes && (
          <Text style={s.notes} numberOfLines={1}>
            {task.notes}
          </Text>
        )}
      </TouchableOpacity>

      <View style={s.right}>
        <TouchableOpacity
          onPress={() => cycleTaskStatus(task.id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Cambiar estado de ${task.title}. Ahora: ${STATUS_LABEL[task.status]}`}
          style={[
            s.toggle,
            { borderColor: color },
            done && { backgroundColor: color },
          ]}
        >
          {done && <MaterialIcons name="check" size={16} color="#fff" />}
          {task.status === "en_proceso" && (
            <View style={[s.half, { backgroundColor: color }]} />
          )}
        </TouchableOpacity>
        <Text style={[s.due, { color: dueColor(c, task) }]}>
          {taskDueLabel(task)}
        </Text>
      </View>
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      gap: 10,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 4,
      backgroundColor: c.surface,
    },
    body: { flex: 1, minWidth: 0, gap: 6 },
    title: { fontSize: 15, fontWeight: "600", color: c.text },
    strike: { textDecorationLine: "line-through", color: c.muted },
    pills: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    notes: { fontSize: 12, color: c.muted },
    right: {
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 8,
      minWidth: 60,
    },
    toggle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center",
    },
    half: { width: 12, height: 12, borderRadius: 6 },
    due: { fontSize: 12, fontWeight: "700" },
  });
