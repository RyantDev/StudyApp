import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SubjectSheet } from "@/components/subject-sheet";
import { Empty, Fab, ProgressCircle } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { formatScore, gradeSummary } from "@/lib/grades";
import { statsBySubject } from "@/lib/stats";

export default function MateriasScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const router = useRouter();
  const { tasks, subjects, grades, settings } = useStudy();
  const [creating, setCreating] = useState(false);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>Materias</Text>

        {subjects.length === 0 && (
          <Empty
            emoji="📚"
            title="Todavía no tienes materias"
            detail="Agrega la primera con el botón + para registrar tareas, clases y notas."
          />
        )}

        {statsBySubject(tasks, subjects).map(
          ({ subject, total, notDone, pct }) => {
            const { average } = gradeSummary(
              grades.filter((g) => g.subjectId === subject.id),
              settings.gradePass,
            );
            return (
              <TouchableOpacity
                key={subject.id}
                activeOpacity={0.8}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/materia/[id]",
                    params: { id: subject.id },
                  })
                }
                style={[s.card, { borderLeftColor: subject.color }]}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.name}>{subject.name}</Text>
                  <Text style={s.detail}>
                    {total} tarea{total !== 1 ? "s" : ""} · {notDone} por
                    terminar
                  </Text>
                  {average !== null && (
                    <Text style={s.detail}>
                      Promedio: {formatScore(average)}
                    </Text>
                  )}
                </View>
                <ProgressCircle
                  pct={pct}
                  size={58}
                  stroke={6}
                  color={subject.color}
                  trackColor={c.track}
                >
                  <Text style={s.pct}>{pct}%</Text>
                </ProgressCircle>
              </TouchableOpacity>
            );
          },
        )}
      </ScrollView>

      <Fab label="Nueva materia" onPress={() => setCreating(true)} />
      <SubjectSheet visible={creating} onClose={() => setCreating(false)} />
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    scroll: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 96 },
    title: {
      fontSize: 28,
      fontWeight: "700",
      color: c.text,
      marginBottom: 18,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 18,
      marginBottom: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 5,
      backgroundColor: c.surface,
    },
    name: { fontSize: 17, fontWeight: "700", color: c.text },
    detail: { fontSize: 13, color: c.muted },
    pct: { fontSize: 13, fontWeight: "700", color: c.text },
  });
