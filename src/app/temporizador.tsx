import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  Button,
  Label,
  ProgressCircle,
  Segmented,
  SubjectChips,
} from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { formatMinutes, weeklyMinutes } from "@/lib/stats";

const DURATIONS = [15, 25, 45, 60];

export default function TemporizadorScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const {
    timer,
    subjects,
    sessions,
    startTimer,
    pauseTimer,
    resumeTimer,
    cancelTimer,
  } = useStudy();
  const [minutes, setMinutes] = useState(25);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Sesiones que había al abrir: si hay más, una terminó estando aquí.
  const [initialCount] = useState(sessions.length);

  const endsAt = timer?.endsAt ?? null;
  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const totalMs = (timer?.minutes ?? minutes) * 60_000;
  const leftMs = timer
    ? Math.min(
        totalMs,
        Math.max(0, timer.endsAt ? timer.endsAt - now : timer.remainingMs),
      )
    : totalMs;
  const seconds = Math.ceil(leftMs / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const subject = subjects.find((x) => x.id === timer?.subjectId);
  const justFinished = !timer && sessions.length > initialCount;

  return (
    <ScrollView contentContainerStyle={s.scroll}>
      <View style={s.circle}>
        <ProgressCircle
          pct={timer ? (1 - leftMs / totalMs) * 100 : 0}
          size={230}
          stroke={14}
          color={c.primary}
          trackColor={c.track}
        >
          <Text style={s.clock}>{clock}</Text>
          <Text style={s.state}>
            {!timer
              ? "Listo para empezar"
              : timer.endsAt
                ? (subject?.name ?? "Estudiando")
                : "En pausa"}
          </Text>
        </ProgressCircle>
      </View>

      {justFinished && (
        <Text style={s.done}>
          ¡Sesión terminada! Se sumaron {sessions[sessions.length - 1].minutes}{" "}
          minutos.
        </Text>
      )}

      {timer ? (
        <>
          <Button
            label={timer.endsAt ? "Pausar" : "Continuar"}
            icon={timer.endsAt ? "pause" : "play-arrow"}
            onPress={timer.endsAt ? pauseTimer : resumeTimer}
          />
          <Button label="Cancelar sesión" kind="soft" onPress={cancelTimer} />
          <Text style={s.note}>
            Puedes salir de esta pantalla: el tiempo sigue corriendo.
          </Text>
        </>
      ) : (
        <>
          <Label>Duración en minutos</Label>
          <Segmented
            options={DURATIONS.map((n) => ({ key: n, label: String(n) }))}
            value={minutes}
            onChange={setMinutes}
          />
          <Label>Materia</Label>
          <SubjectChips
            subjects={subjects}
            value={subjectId}
            onChange={setSubjectId}
            noneLabel="General"
          />
          <View style={{ height: 12 }} />
          <Button
            label="Empezar"
            icon="play-arrow"
            onPress={() => {
              setNow(Date.now());
              startTimer(minutes, subjectId);
            }}
          />
        </>
      )}

      <View style={s.week}>
        <Text style={s.weekValue}>
          {formatMinutes(weeklyMinutes(sessions))}
        </Text>
        <Text style={s.weekLabel}>estudiados en los últimos 7 días</Text>
      </View>
    </ScrollView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    scroll: {
      padding: 20,
      paddingBottom: 48,
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
    },
    circle: { alignItems: "center", marginVertical: 16 },
    clock: {
      fontSize: 52,
      fontWeight: "800",
      color: c.text,
      fontVariant: ["tabular-nums"],
    },
    state: {
      fontSize: 14,
      color: c.muted,
      maxWidth: 170,
      textAlign: "center",
    },
    done: {
      fontSize: 15,
      fontWeight: "600",
      color: c.ok,
      textAlign: "center",
      marginBottom: 4,
    },
    note: {
      fontSize: 13,
      color: c.muted,
      textAlign: "center",
      marginTop: 14,
    },
    week: {
      alignItems: "center",
      marginTop: 28,
      padding: 18,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    weekValue: { fontSize: 26, fontWeight: "800", color: c.primaryText },
    weekLabel: { fontSize: 13, color: c.muted, marginTop: 2 },
  });
