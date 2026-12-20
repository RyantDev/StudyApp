import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Appearance,
  Platform,
  StyleSheet,
  View,
} from "react-native";

import { CrashScreen } from "@/components/crash-screen";
import { ImportButton, RescueButton } from "@/components/backup-actions";
import { Button, Empty } from "@/components/ui/kit";
import { StudyProvider, useStudy } from "@/context/StudyContext";
import { TaskSheetProvider } from "@/context/TaskSheetContext";
import { useTheme } from "@/hooks/use-theme";
import { confirmDelete } from "@/lib/confirm";

// Al abrir un enlace directo a otra pantalla, "atrás" lleva a las pestañas.
export const unstable_settings = { initialRouteName: "(tabs)" };

/** Expo Router la muestra si alguna pantalla falla. */
export { CrashScreen as ErrorBoundary };

export default function RootLayout() {
  return (
    <StudyProvider>
      <TaskSheetProvider>
        <Navigation />
      </TaskSheetProvider>
    </StudyProvider>
  );
}

function Navigation() {
  const { c, dark } = useTheme();
  const { loading, error, reload, resetAll, settings } = useStudy();

  // Sin esto el sistema sigue creyendo que la app usa el tema del teléfono, y
  // los diálogos, el calendario y el teclado no siguen al elegido en Ajustes.
  const { theme } = settings;
  useEffect(() => {
    if (Platform.OS === "web" || loading) return;
    Appearance.setColorScheme(theme === "system" ? null : theme);
  }, [theme, loading]);

  // Ninguna pantalla se monta sin datos: así los formularios abren con lo guardado.
  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Empty
          emoji="⚠️"
          title="No se pudieron leer tus datos"
          detail="Siguen guardados en el dispositivo. Guarda los originales antes de empezar de cero."
        />
        <Button label="Reintentar" onPress={reload} />
        <ImportButton />
        <RescueButton which="saved" />
        <Button
          label="Empezar de cero"
          kind="danger"
          onPress={() =>
            confirmDelete(
              "¿Empezar de cero?",
              "Se borrarán tus tareas, materias y notas guardadas.",
              resetAll,
            )
          }
        />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.primaryText,
          headerTitleStyle: { color: c.text, fontWeight: "700" },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false, title: "Inicio" }}
        />
        {/* Hasta terminar la bienvenida, todo lleva a las pestañas. */}
        <Stack.Protected guard={settings.onboarded}>
          <Stack.Screen name="materia/[id]" options={{ title: "Materia" }} />
          <Stack.Screen name="horario" options={{ title: "Horario" }} />
          <Stack.Screen
            name="temporizador"
            options={{ title: "Temporizador de estudio" }}
          />
          <Stack.Screen name="ajustes" options={{ title: "Ajustes" }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24 },
});
