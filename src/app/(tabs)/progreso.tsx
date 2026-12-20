import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Empty,
  PriorityBadge,
  ProgressBar,
  ProgressCircle,
} from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import {
  formatMinutes,
  overallStats,
  statsBySubject,
  weeklyMinutes,
} from "@/lib/stats";
import type { Priority } from "@/types/home";

const PRIORITIES: Priority[] = ["alta", "media", "baja"];

export default function ProgresoScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { tasks, subjects, sessions } = useStudy();
  const stats = overallStats(tasks);

  const cards = [
    {
      label: "Completadas",
      value: stats.completed,
      bg: c.okSoft,
      color: c.ok,
    },
    {
      label: "En proceso",
      value: stats.inProgress,
      bg: c.warnSoft,
      color: c.warn,
    },
    {
      label: "Pendientes",
      value: stats.pending,
      bg: c.dangerSoft,
      color: c.danger,
    },
    {
      label: "Estudio, 7 días",
      value: formatMinutes(weeklyMinutes(sessions)),
      bg: c.primarySoft,
      color: c.primaryText,
    },
  ];

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>Mi progreso</Text>

        <View style={s.hero}>
          <ProgressCircle
            pct={stats.completedPct}
            size={150}
            stroke={12}
            color="#fff"
            trackColor="rgba(255,255,255,0.25)"
          >
            <Text style={s.heroPct}>{stats.completedPct}%</Text>
          </ProgressCircle>
          <Text style={s.heroText}>
            {stats.completed} de {stats.total} tareas completadas
          </Text>
        </View>

        <View style={s.grid}>
          {cards.map((card) => (
            <View
              key={card.label}
              style={[s.stat, { backgroundColor: card.bg }]}
            >
              <Text style={[s.statValue, { color: card.color }]}>
                {card.value}
              </Text>
              <Text style={[s.statLabel, { color: card.color }]}>
                {card.label}
              </Text>
            </View>
          ))}
        </View>

        <Text style={s.section}>Por materia</Text>
        {subjects.length === 0 ? (
          <Empty emoji="📊" title="Agrega materias y tareas para ver tu avance" />
        ) : (
          <View style={s.list}>
            {statsBySubject(tasks, subjects).map(
              ({ subject, pct, completed, total }) => (
                <View key={subject.id} style={{ gap: 6 }}>
                  <View style={s.between}>
                    <Text style={s.name}>{subject.name}</Text>
                    <Text style={s.name}>{pct}%</Text>
                  </View>
                  <ProgressBar pct={pct} color={subject.color} />
                  <Text style={s.small}>
                    {completed} de {total} tareas
                  </Text>
                </View>
              ),
            )}
          </View>
        )}

        <Text style={s.section}>Por prioridad</Text>
        <View style={s.list}>
          {PRIORITIES.map((priority) => {
            const group = overallStats(
              tasks.filter((t) => t.priority === priority),
            );
            return (
              <View key={priority} style={s.priority}>
                <View style={{ width: 62, alignItems: "flex-start" }}>
                  <PriorityBadge priority={priority} />
                </View>
                <View style={{ flex: 1 }}>
                  <ProgressBar pct={group.completedPct} color={c.primary} />
                </View>
                <Text style={s.small}>
                  {group.completed} de {group.total}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    scroll: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 32 },
    title: {
      fontSize: 28,
      fontWeight: "700",
      color: c.text,
      marginBottom: 18,
    },
    hero: {
      alignItems: "center",
      gap: 16,
      paddingVertical: 28,
      borderRadius: 24,
      backgroundColor: c.primary,
      marginBottom: 14,
    },
    heroPct: { fontSize: 34, fontWeight: "800", color: "#fff" },
    heroText: { fontSize: 15, fontWeight: "500", color: "#fff" },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      marginBottom: 28,
    },
    stat: {
      flexGrow: 1,
      flexBasis: "45%",
      gap: 4,
      padding: 18,
      borderRadius: 20,
    },
    statValue: { fontSize: 30, fontWeight: "800" },
    statLabel: { fontSize: 14, fontWeight: "600" },
    section: {
      fontSize: 19,
      fontWeight: "700",
      color: c.text,
      marginBottom: 14,
    },
    list: { gap: 18, marginBottom: 28 },
    between: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 12,
    },
    name: { flexShrink: 1, fontSize: 15, fontWeight: "600", color: c.text },
    small: { fontSize: 13, color: c.muted },
    priority: { flexDirection: "row", alignItems: "center", gap: 10 },
  });
