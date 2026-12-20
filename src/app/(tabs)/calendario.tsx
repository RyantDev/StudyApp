import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ClassRow } from "@/components/class-row";
import { TaskCard } from "@/components/task-card";
import { Button, Empty } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useTaskSheet } from "@/context/TaskSheetContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { monthGrid, parseDueDate, toLocalISODate } from "@/lib/dates";
import { classesForDay, weekdayIndex, WEEKDAYS } from "@/lib/schedule";
import type { Task } from "@/types/home";
import { useRouter } from "expo-router";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export default function CalendarioScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const router = useRouter();
  const { tasks, classes } = useStudy();
  const { newTask } = useTaskSheet();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState<string | null>(null);

  const today = toLocalISODate(new Date());
  const monthKey = toLocalISODate(month).slice(0, 7);

  const byDay = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = toLocalISODate(parseDueDate(task.dueDate));
    byDay.set(key, [...(byDay.get(key) ?? []), task]);
  }

  const shown = selected
    ? (byDay.get(selected) ?? [])
    : [...byDay.entries()]
        .filter(([key]) => key.startsWith(monthKey))
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([, list]) => list);
  const dayClasses = selected
    ? classesForDay(classes, weekdayIndex(parseDueDate(selected)))
    : [];

  function changeMonth(delta: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
    setSelected(null);
  }

  function selectDay(day: Date) {
    const key = toLocalISODate(day);
    if (key === selected) return setSelected(null);
    setSelected(key);
    // Un día gris pertenece al mes anterior o siguiente: se va a ese mes.
    setMonth(new Date(day.getFullYear(), day.getMonth(), 1));
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>Calendario</Text>

        <View style={s.monthHeader}>
          <TouchableOpacity
            onPress={() => changeMonth(-1)}
            style={s.nav}
            accessibilityRole="button"
            accessibilityLabel="Mes anterior"
          >
            <MaterialIcons
              name="chevron-left"
              size={22}
              color={c.primaryText}
            />
          </TouchableOpacity>
          <Text style={s.month}>
            {capitalize(
              month.toLocaleDateString("es-CO", {
                month: "long",
                year: "numeric",
              }),
            )}
          </Text>
          <TouchableOpacity
            onPress={() => changeMonth(1)}
            style={s.nav}
            accessibilityRole="button"
            accessibilityLabel="Mes siguiente"
          >
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={c.primaryText}
            />
          </TouchableOpacity>
        </View>

        <View style={s.box}>
          <View style={s.week}>
            {WEEKDAYS.map((name) => (
              <Text key={name} style={s.weekday}>
                {name.slice(0, 2)}
              </Text>
            ))}
          </View>
          {monthGrid(month).map((row) => (
            <View key={toLocalISODate(row[0])} style={s.week}>
              {row.map((day) => {
                const key = toLocalISODate(day);
                return (
                  <DayCell
                    key={key}
                    day={day}
                    tasks={byDay.get(key) ?? []}
                    isToday={key === today}
                    isSelected={key === selected}
                    isOutside={!key.startsWith(monthKey)}
                    onPress={() => selectDay(day)}
                  />
                );
              })}
            </View>
          ))}
        </View>

        <View style={s.listHeader}>
          <Text style={s.section}>
            {selected
              ? capitalize(
                  parseDueDate(selected).toLocaleDateString("es-CO", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }),
                )
              : "Este mes"}
          </Text>
          {selected && (
            <TouchableOpacity
              onPress={() => setSelected(null)}
              hitSlop={12}
              accessibilityRole="button"
            >
              <Text style={s.link}>Ver el mes</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ gap: 10 }}>
          {dayClasses.map((item) => (
            <ClassRow
              key={item.id}
              item={item}
              onPress={() => router.push("/horario")}
            />
          ))}
          {shown.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
          {shown.length === 0 && (
            <Empty
              emoji="📭"
              title={selected ? "Sin entregas este día" : "Sin entregas este mes"}
            />
          )}
          <Button
            label={selected ? "Agregar tarea este día" : "Nueva tarea"}
            icon="add"
            kind="soft"
            onPress={() => newTask(selected ? { dueDate: selected } : undefined)}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DayCell({
  day,
  tasks,
  isToday,
  isSelected,
  isOutside,
  onPress,
}: {
  day: Date;
  tasks: Task[];
  isToday: boolean;
  isSelected: boolean;
  isOutside: boolean;
  onPress: () => void;
}) {
  const s = useStyles(makeStyles);
  const colors = [...new Set(tasks.map((t) => t.subject.color))].slice(0, 3);
  const urgent = tasks.some(
    (t) => t.priority === "alta" && t.status !== "completada",
  );
  const label = day.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={
        tasks.length > 0
          ? `${label}, ${tasks.length} ${tasks.length === 1 ? "entrega" : "entregas"}`
          : label
      }
      accessibilityState={{ selected: isSelected }}
      style={[s.day, isSelected && s.daySelected]}
    >
      <Text
        style={[
          s.dayText,
          isOutside && s.dayOutside,
          isToday && s.dayToday,
          isSelected && s.dayTextSelected,
        ]}
      >
        {day.getDate()}
      </Text>
      {urgent && !isSelected && <View style={s.urgent} />}
      <View style={s.dots}>
        {colors.map((color) => (
          <View
            key={color}
            style={[
              s.dot,
              { backgroundColor: isSelected ? "#fff" : color },
            ]}
          />
        ))}
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    scroll: {
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: 32,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
    },
    title: {
      fontSize: 28,
      fontWeight: "700",
      color: c.text,
      marginBottom: 18,
    },
    monthHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
    },
    month: { fontSize: 17, fontWeight: "700", color: c.text },
    nav: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    box: {
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: 8,
      marginBottom: 24,
    },
    week: { flexDirection: "row" },
    weekday: {
      flex: 1,
      textAlign: "center",
      fontSize: 12,
      fontWeight: "600",
      color: c.muted,
      paddingVertical: 6,
    },
    day: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 8,
      minHeight: 48,
      borderRadius: 14,
    },
    daySelected: { backgroundColor: c.primary },
    dayText: { fontSize: 14, fontWeight: "500", color: c.text },
    dayOutside: { color: c.muted, opacity: 0.6 },
    dayToday: { color: c.primaryText, fontWeight: "800" },
    dayTextSelected: { color: "#fff", fontWeight: "700", opacity: 1 },
    urgent: {
      position: "absolute",
      top: 5,
      right: 8,
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: c.danger,
    },
    dots: { flexDirection: "row", gap: 3, marginTop: 4, height: 5 },
    dot: { width: 5, height: 5, borderRadius: 3 },
    listHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    section: { fontSize: 18, fontWeight: "700", color: c.text },
    link: { fontSize: 14, fontWeight: "600", color: c.primaryText },
  });
