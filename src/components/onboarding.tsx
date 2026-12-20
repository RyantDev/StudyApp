// Bienvenida: nombre, materias y recordatorios. Se muestra una sola vez.
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ImportButton } from "@/components/backup-actions";
import { Button, Field, Label } from "@/components/ui/kit";
import { nextSubjectColor } from "@/constants/subjects";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import {
  NOTIFICATIONS_SUPPORTED,
  requestNotificationPermission,
} from "@/services/notifications";

export function Onboarding() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { finishOnboarding, startWithSamples } = useStudy();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [reminders, setReminders] = useState(false);
  const [denied, setDenied] = useState(false);

  const pending = subject.trim();

  function addSubject() {
    if (!pending) return;
    if (!subjects.includes(pending)) setSubjects([...subjects, pending]);
    setSubject("");
  }

  async function toggleReminders(on: boolean) {
    if (!on) return setReminders(false);
    const granted = await requestNotificationPermission().catch(() => false);
    setReminders(granted);
    setDenied(!granted);
  }

  function finish() {
    // Incluye la materia escrita aunque no se haya pulsado "Agregar".
    const all =
      pending && !subjects.includes(pending)
        ? [...subjects, pending]
        : subjects;
    finishOnboarding(
      name.trim(),
      all.map((x, i) => ({ name: x, color: nextSubjectColor(i) })),
      reminders,
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "web" ? undefined : "padding"}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={{ fontSize: 44 }}>📚</Text>
          <Text style={s.title}>Organiza tu semestre</Text>
          <Text style={s.lead}>
            Entregas, horario y notas en un solo lugar. Todo se guarda en este
            dispositivo.
          </Text>

          <Label>¿Cómo te llamas?</Label>
          <Field
            value={name}
            onChangeText={setName}
            placeholder="Tu nombre"
            accessibilityLabel="Tu nombre"
            autoCapitalize="words"
          />

          <Label>¿Qué materias estás viendo?</Label>
          <View style={s.row}>
            <Field
              style={{ flex: 1 }}
              value={subject}
              onChangeText={setSubject}
              placeholder="Ej.: Cálculo diferencial"
              accessibilityLabel="Nombre de la materia"
              onSubmitEditing={addSubject}
              submitBehavior="submit"
            />
            <View style={{ marginTop: -12 }}>
              <Button
                label="Agregar"
                kind="soft"
                disabled={!pending}
                onPress={addSubject}
              />
            </View>
          </View>
          <View style={s.chips}>
            {subjects.map((x, i) => (
              <TouchableOpacity
                key={x}
                style={s.chip}
                onPress={() => setSubjects(subjects.filter((y) => y !== x))}
                accessibilityRole="button"
                accessibilityLabel={`Quitar ${x}`}
              >
                <View
                  style={[s.dot, { backgroundColor: nextSubjectColor(i) }]}
                />
                <Text style={s.chipText}>{x}</Text>
                <MaterialIcons name="close" size={16} color={c.muted} />
              </TouchableOpacity>
            ))}
          </View>

          {NOTIFICATIONS_SUPPORTED && (
            <View style={s.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.switchTitle}>Avisarme de las entregas</Text>
                <Text style={s.switchDetail}>
                  {denied
                    ? "El permiso está desactivado. Puedes activarlo en los ajustes del teléfono."
                    : "El día antes y el mismo día, a las 18:00."}
                </Text>
              </View>
              <Switch
                value={reminders}
                onValueChange={toggleReminders}
                trackColor={{ true: c.primary, false: c.border }}
                thumbColor="#fff"
                accessibilityLabel="Avisarme de las entregas"
              />
            </View>
          )}

          <View style={{ height: 20 }} />
          <Button label="Empezar" onPress={finish} disabled={!name.trim()} />
          <Button
            label="Probar con datos de ejemplo"
            kind="soft"
            onPress={() => startWithSamples(name.trim())}
          />
          <ImportButton />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    scroll: {
      padding: 24,
      paddingTop: 40,
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
    },
    title: { fontSize: 30, fontWeight: "800", color: c.text, marginTop: 12 },
    lead: {
      fontSize: 15,
      lineHeight: 22,
      color: c.textSoft,
      marginTop: 8,
      marginBottom: 12,
    },
    row: { flexDirection: "row", gap: 10, alignItems: "center" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
    chipText: { fontSize: 13, fontWeight: "600", color: c.text },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      marginTop: 20,
    },
    switchTitle: { fontSize: 15, fontWeight: "600", color: c.text },
    switchDetail: { fontSize: 13, color: c.muted, marginTop: 2 },
  });
