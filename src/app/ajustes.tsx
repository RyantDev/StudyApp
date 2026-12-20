import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { ExportButton, ImportButton } from "@/components/backup-actions";
import {
  Button,
  ErrorText,
  Field,
  Label,
  Segmented,
} from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { confirmDelete } from "@/lib/confirm";
import { formatScore, parseNumber } from "@/lib/grades";
import {
  NOTIFICATIONS_SUPPORTED,
  requestNotificationPermission,
} from "@/services/notifications";
import type { ThemePreference } from "@/types/home";

const THEMES: { key: ThemePreference; label: string }[] = [
  { key: "system", label: "Automático" },
  { key: "light", label: "Claro" },
  { key: "dark", label: "Oscuro" },
];
const HOURS = [7, 12, 18, 21];
const SCALES = [5, 10, 20, 100];

export default function AjustesScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { settings, grades, updateSettings, resetAll } = useStudy();
  const [name, setName] = useState(settings.name);
  const [pass, setPass] = useState(formatScore(settings.gradePass));
  const [denied, setDenied] = useState(false);

  const passValue = parseNumber(pass);
  const passInvalid =
    passValue === null || passValue <= 0 || passValue > settings.gradeMax;

  async function toggleReminders(on: boolean) {
    if (!on) return updateSettings({ remindersEnabled: false });
    const granted = await requestNotificationPermission().catch(() => false);
    setDenied(!granted);
    updateSettings({ remindersEnabled: granted });
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "web" ? undefined : "padding"}
      keyboardVerticalOffset={96}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Label>Tu nombre</Label>
        <Field
          value={name}
          onChangeText={(value) => {
            setName(value);
            updateSettings({ name: value.trim() });
          }}
          placeholder="Tu nombre"
          accessibilityLabel="Tu nombre"
        />

        <Label>Apariencia</Label>
        <Segmented
          options={THEMES}
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
        />

        <Label>Recordatorios de entregas</Label>
        {NOTIFICATIONS_SUPPORTED ? (
          <>
            <View style={s.switchRow}>
              <Text style={s.switchText}>
                Avisar el día antes y el mismo día
              </Text>
              <Switch
                value={settings.remindersEnabled}
                onValueChange={toggleReminders}
                trackColor={{ true: c.primary, false: c.border }}
                thumbColor="#fff"
                accessibilityLabel="Recordatorios de entregas"
              />
            </View>
            {denied && (
              <ErrorText>
                El permiso de notificaciones está desactivado. Actívalo en los
                ajustes del teléfono y vuelve a intentarlo.
              </ErrorText>
            )}
            {settings.remindersEnabled && (
              <View style={{ marginTop: 12 }}>
                <Segmented
                  options={HOURS.map((h) => ({ key: h, label: `${h}:00` }))}
                  value={settings.reminderHour}
                  onChange={(reminderHour) => updateSettings({ reminderHour })}
                />
              </View>
            )}
          </>
        ) : (
          <Text style={s.note}>
            Los recordatorios funcionan en la app del teléfono.
          </Text>
        )}

        <Label>Escala de notas (nota máxima)</Label>
        {grades.length === 0 ? (
          <Segmented
            options={SCALES.map((n) => ({ key: n, label: String(n) }))}
            value={settings.gradeMax}
            onChange={(gradeMax) => {
              const gradePass = gradeMax * 0.6;
              setPass(formatScore(gradePass));
              updateSettings({ gradeMax, gradePass });
            }}
          />
        ) : (
          <Text style={s.note}>
            Usas la escala de 0 a {settings.gradeMax}. Para cambiarla, elimina
            primero las notas registradas.
          </Text>
        )}

        <Label>Nota para aprobar</Label>
        <Field
          value={pass}
          invalid={passInvalid}
          onChangeText={(value) => {
            setPass(value);
            const n = parseNumber(value);
            if (n !== null && n > 0 && n <= settings.gradeMax) {
              updateSettings({ gradePass: n });
            }
          }}
          keyboardType="decimal-pad"
          accessibilityLabel="Nota para aprobar"
        />
        {passInvalid && (
          <ErrorText>
            Escribe un número mayor que 0 y hasta {settings.gradeMax}.
          </ErrorText>
        )}

        <Label>Copia de seguridad</Label>
        <Text style={s.note}>
          Guarda un archivo con tus materias, tareas, horario, notas y tiempo de
          estudio. Déjalo fuera del teléfono, por ejemplo en Drive: si lo
          pierdes o reinstalas la app, podrás recuperarlo todo.
        </Text>
        <ExportButton />
        <ImportButton
          onRestored={({ settings: restored }) => {
            setName(restored.name);
            setPass(formatScore(restored.gradePass));
          }}
        />

        <View style={{ height: 28 }} />
        <Button
          label="Borrar todos los datos"
          icon="delete-outline"
          kind="danger"
          onPress={() =>
            confirmDelete(
              "¿Borrar todos los datos?",
              "Se eliminarán tus tareas, materias, horario, notas y tiempo de estudio. No se puede deshacer.",
              resetAll,
            )
          }
        />
        <Text style={s.privacy}>
          Tus datos se guardan solo en este dispositivo.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    scroll: {
      padding: 20,
      paddingTop: 4,
      paddingBottom: 48,
      width: "100%",
      maxWidth: 640,
      alignSelf: "center",
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    switchText: { flex: 1, fontSize: 15, color: c.text },
    note: { fontSize: 14, lineHeight: 20, color: c.textSoft },
    privacy: {
      fontSize: 13,
      color: c.muted,
      textAlign: "center",
      marginTop: 16,
    },
  });
