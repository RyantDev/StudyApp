import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useIsFocused } from "@react-navigation/native";
import { useRouter, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RescueButton } from "@/components/backup-actions";
import { ClassRow } from "@/components/class-row";
import ParallaxScrollView from "@/components/parallax-scroll-view";
import { TaskCard } from "@/components/task-card";
import { Button, Empty, ProgressBar, type IconName } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useTaskSheet } from "@/context/TaskSheetContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { dueDateLabel } from "@/lib/dates";
import { classesForDay, weekdayIndex } from "@/lib/schedule";
import {
  overallStats,
  statsBySubject,
  upcomingTasks,
  urgentTask,
} from "@/lib/stats";

const TOOLS: { label: string; icon: IconName; href: Href }[] = [
  { label: "Horario", icon: "schedule", href: "/horario" },
  { label: "Temporizador", icon: "timer", href: "/temporizador" },
];

export default function HomeScreen() {
  const s = useStyles(makeStyles);
  const { c, dark } = useTheme();
  const router = useRouter();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const {
    tasks,
    subjects,
    classes,
    settings,
    saveFailed,
    updateSettings,
    hasDamagedCopy,
    discardDamaged,
  } = useStudy();
  const { newTask, openTask } = useTaskSheet();

  const stats = overallStats(tasks);
  const upcoming = upcomingTasks(tasks).slice(0, 4);
  const urgent = urgentTask(tasks);
  const today = new Date();
  const todayClasses = classesForDay(classes, weekdayIndex(today));
  const dateText = today.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const firstName = settings.name.split(" ")[0] || "estudiante";

  return (
    <ParallaxScrollView
      headerColor={c.header}
      backgroundColor={c.bg}
      headerImage={
        <>
          <TouchableOpacity
            onPress={() => updateSettings({ theme: dark ? "light" : "dark" })}
            style={[s.settings, { top: insets.top + 10, right: 66 }]}
            hitSlop={5}
            accessibilityRole="button"
            accessibilityLabel={dark ? "Usar tema claro" : "Usar tema oscuro"}
          >
            <MaterialIcons
              name={dark ? "light-mode" : "dark-mode"}
              size={22}
              color="#fff"
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/ajustes")}
            style={[s.settings, { top: insets.top + 10 }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Ajustes"
          >
            <MaterialIcons name="settings" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={s.headerContent}>
            <Text style={s.headerDate}>
              {dateText.charAt(0).toUpperCase() + dateText.slice(1)}
            </Text>
            <Text style={s.headerTitle} numberOfLines={1}>
              ¡Hola, {firstName}! 👋
            </Text>
            <Text style={s.headerSub}>
              {stats.notDone} tarea{stats.notDone !== 1 ? "s" : ""} por terminar
            </Text>
            <View style={s.headerBox}>
              <View style={s.between}>
                <Text style={s.headerLabel}>Progreso general</Text>
                <Text style={s.headerPct}>{stats.completedPct}%</Text>
              </View>
              <View style={s.headerTrack}>
                <View
                  style={[s.headerFill, { width: `${stats.completedPct}%` }]}
                />
              </View>
              <View style={s.between}>
                <Text style={s.headerSmall}>{stats.completed} completadas</Text>
                <Text style={s.headerSmall}>{stats.notDone} por terminar</Text>
              </View>
            </View>
          </View>
        </>
      }
    >
      {focused && <StatusBar style="light" />}

      {saveFailed && (
        <View style={s.alert}>
          <Text style={s.alertTitle}>No se pudo guardar el último cambio</Text>
          <Text style={s.alertText}>
            Revisa que el dispositivo tenga espacio libre. Se volverá a intentar
            con el próximo cambio.
          </Text>
        </View>
      )}

      {hasDamagedCopy && (
        <View style={s.alert}>
          <Text style={s.alertTitle}>Se apartaron datos dañados</Text>
          <Text style={s.alertText}>
            Algún elemento no se podía leer y se quitó para que la app siga
            funcionando. Puedes guardar los datos originales por si lo
            necesitas.
          </Text>
          <RescueButton which="damaged" />
          <Button label="Entendido" kind="danger" onPress={discardDamaged} />
        </View>
      )}

      {urgent && (
        <TouchableOpacity
          style={s.alert}
          onPress={() => openTask(urgent.id)}
          accessibilityRole="button"
        >
          <Text style={s.alertText}>
            🔥 {urgentText(dueDateLabel(urgent.dueDate))}
          </Text>
          <Text style={s.alertTitle}>{urgent.title}</Text>
          <Text style={s.alertText}>{urgent.subject.name}</Text>
        </TouchableOpacity>
      )}

      {todayClasses.length > 0 && (
        <Section title="Clases de hoy">
          {todayClasses.map((item) => (
            <ClassRow
              key={item.id}
              item={item}
              onPress={() => router.push("/horario")}
            />
          ))}
        </Section>
      )}

      <Section
        title="Próximas entregas"
        action={
          <TouchableOpacity
            onPress={() => router.navigate("/tareas")}
            hitSlop={12}
            accessibilityRole="link"
          >
            <Text style={s.link}>Ver todas →</Text>
          </TouchableOpacity>
        }
      >
        {upcoming.length === 0 ? (
          <Empty
            emoji="🎉"
            title="No tienes entregas pendientes"
            detail="Cuando agregues una tarea aparecerá aquí."
          />
        ) : (
          upcoming.map((task) => <TaskCard key={task.id} task={task} />)
        )}
        <Button label="Nueva tarea" icon="add" onPress={() => newTask()} />
      </Section>

      <View style={s.tools}>
        {TOOLS.map((tool) => (
          <TouchableOpacity
            key={tool.label}
            style={s.tool}
            onPress={() => router.push(tool.href)}
            accessibilityRole="button"
          >
            <MaterialIcons name={tool.icon} size={24} color={c.primaryText} />
            <Text style={s.toolText}>{tool.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {subjects.length > 0 && (
        <Section title="Progreso por materia">
          {statsBySubject(tasks, subjects).map(({ subject, pct }) => (
            <View key={subject.id} style={{ gap: 6 }}>
              <View style={s.between}>
                <Text style={s.subject} numberOfLines={1}>
                  {subject.name}
                </Text>
                <Text style={s.subject}>{pct}%</Text>
              </View>
              <ProgressBar pct={pct} color={subject.color} />
            </View>
          ))}
        </Section>
      )}
    </ParallaxScrollView>
  );
}

/** "Hoy" → "Vence hoy"; "2d atrasada" → "Entrega atrasada 2 días". */
function urgentText(label: string): string {
  const late = /^(\d+)d atrasada$/.exec(label);
  if (!late) return `Vence ${label.toLowerCase()}`;
  return `Entrega atrasada ${late[1]} día${late[1] === "1" ? "" : "s"}`;
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.section}>
      <View style={s.between}>
        <Text style={s.sectionTitle}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    settings: {
      position: "absolute",
      right: 16,
      zIndex: 1,
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.15)",
    },
    headerContent: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      padding: 20,
      paddingBottom: 24,
    },
    headerDate: {
      fontSize: 13,
      fontWeight: "500",
      color: "rgba(255,255,255,0.8)",
      marginBottom: 4,
    },
    headerTitle: {
      fontSize: 26,
      fontWeight: "700",
      color: "#fff",
      marginBottom: 4,
      marginRight: 44,
    },
    headerSub: {
      fontSize: 14,
      color: "rgba(255,255,255,0.85)",
      marginBottom: 16,
    },
    headerBox: {
      backgroundColor: "rgba(255,255,255,0.15)",
      borderRadius: 16,
      padding: 14,
      gap: 8,
    },
    headerLabel: { fontSize: 13, fontWeight: "500", color: "#fff" },
    headerPct: { fontSize: 15, fontWeight: "700", color: "#fff" },
    headerTrack: {
      height: 7,
      borderRadius: 7,
      backgroundColor: "rgba(255,255,255,0.25)",
      overflow: "hidden",
    },
    headerFill: { height: "100%", borderRadius: 7, backgroundColor: "#C4B5FD" },
    headerSmall: { fontSize: 12, color: "rgba(255,255,255,0.85)" },

    between: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    alert: {
      gap: 3,
      padding: 16,
      borderRadius: 16,
      backgroundColor: c.dangerSoft,
    },
    alertTitle: { fontSize: 15, fontWeight: "700", color: c.danger },
    alertText: { fontSize: 13, color: c.danger },

    section: { gap: 10 },
    sectionTitle: { fontSize: 19, fontWeight: "700", color: c.text },
    link: { fontSize: 14, fontWeight: "600", color: c.primaryText },
    subject: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: "600",
      color: c.text,
    },

    tools: { flexDirection: "row", gap: 10 },
    tool: {
      flex: 1,
      gap: 8,
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    toolText: { fontSize: 15, fontWeight: "600", color: c.text },
  });
