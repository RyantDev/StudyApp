import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TaskCard } from "@/components/task-card";
import { Empty, Fab } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useTaskSheet } from "@/context/TaskSheetContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { searchTasks, sortTasks } from "@/lib/stats";
import type { TaskStatus } from "@/types/home";

const STATUS_FILTERS: { id: TaskStatus | null; label: string }[] = [
  { id: null, label: "Todas" },
  { id: "pendiente", label: "Pendientes" },
  { id: "en_proceso", label: "En proceso" },
  { id: "completada", label: "Completadas" },
];

export default function TareasScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { tasks, subjects } = useStudy();
  const { newTask } = useTaskSheet();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [chosenSubject, setSubject] = useState<string | null>(null);

  // Si la materia del filtro se elimina, se vuelve a mostrar todo.
  const subjectId = subjects.some((x) => x.id === chosenSubject)
    ? chosenSubject
    : null;
  const filtered = searchTasks(sortTasks(tasks), query).filter(
    (t) =>
      (!status || t.status === status) &&
      (!subjectId || t.subject.id === subjectId),
  );

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <Text style={s.title}>Mis tareas</Text>

      <View style={s.search}>
        <MaterialIcons name="search" size={20} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar tareas"
          placeholderTextColor={c.muted}
          style={s.searchInput}
          returnKeyType="search"
          accessibilityLabel="Buscar tareas"
        />
        {!!query && (
          <TouchableOpacity
            onPress={() => setQuery("")}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Borrar búsqueda"
          >
            <MaterialIcons name="close" size={18} color={c.muted} />
          </TouchableOpacity>
        )}
      </View>

      <FilterRow>
        {STATUS_FILTERS.map((f) => (
          <FilterChip
            key={f.label}
            label={f.label}
            on={status === f.id}
            onPress={() => setStatus(f.id)}
          />
        ))}
      </FilterRow>
      {subjects.length > 1 && (
        <FilterRow>
          <FilterChip
            label="Todas las materias"
            on={subjectId === null}
            onPress={() => setSubject(null)}
          />
          {subjects.map((x) => (
            <FilterChip
              key={x.id}
              label={x.name}
              dot={x.color}
              on={subjectId === x.id}
              onPress={() => setSubject(x.id)}
            />
          ))}
        </FilterRow>
      )}

      <FlatList
        data={filtered}
        style={{ flex: 1 }}
        keyExtractor={(t) => t.id}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <TaskCard task={item} />}
        ListEmptyComponent={
          tasks.length === 0 ? (
            <Empty
              emoji="📝"
              title="Todavía no tienes tareas"
              detail="Agrega la primera con el botón +."
            />
          ) : (
            <Empty
              emoji="🔎"
              title="Ninguna tarea coincide"
              detail="Prueba con otra búsqueda o quita los filtros."
            />
          )
        }
      />

      <Fab
        label="Nueva tarea"
        onPress={() => newTask(subjectId ? { subjectId } : undefined)}
      />
    </SafeAreaView>
  );
}

function FilterRow({ children }: { children: React.ReactNode }) {
  const s = useStyles(makeStyles);
  return (
    <ScrollView
      horizontal
      style={s.noGrow}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.filters}
    >
      {children}
    </ScrollView>
  );
}

function FilterChip({
  label,
  on,
  dot,
  onPress,
}: {
  label: string;
  on: boolean;
  dot?: string;
  onPress: () => void;
}) {
  const s = useStyles(makeStyles);
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[s.chip, on && s.chipOn]}
    >
      {dot && <View style={[s.dot, { backgroundColor: dot }]} />}
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg, gap: 10 },
    title: {
      fontSize: 28,
      fontWeight: "700",
      color: c.text,
      paddingHorizontal: 18,
      paddingTop: 12,
    },
    search: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginHorizontal: 18,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    searchInput: { flex: 1, paddingVertical: 11, fontSize: 15, color: c.text },
    // Las filas de filtros no deben estirarse dentro del contenedor flex: 1.
    noGrow: { flexGrow: 0, flexShrink: 0 },
    filters: { gap: 8, paddingHorizontal: 18 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    chipOn: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: "500", color: c.textSoft },
    chipTextOn: { color: "#fff", fontWeight: "700" },
    dot: { width: 8, height: 8, borderRadius: 4 },
    list: {
      paddingHorizontal: 16,
      paddingTop: 4,
      gap: 10,
      paddingBottom: 96, // para que el botón + no tape la última tarea
    },
  });
