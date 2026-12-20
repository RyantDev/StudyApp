// Última red: se muestra si una pantalla falla. Puede aparecer fuera de los
// proveedores, así que no usa el tema ni los datos de la app.
import type { ErrorBoundaryProps } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Palette } from "@/constants/theme";
import { saveTextFile } from "@/services/files";
import { readRawData } from "@/services/storage";

const c = Palette.light;

export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  const [message, setMessage] = useState("");

  async function rescue() {
    try {
      const raw = await readRawData("saved");
      if (raw === null) return setMessage("No hay datos guardados.");
      await saveTextFile("StudyApp-datos-originales.json", raw);
    } catch {
      setMessage("No se pudieron guardar los datos.");
    }
  }

  return (
    <View style={s.root}>
      <Text style={s.title}>Algo salió mal</Text>
      <Text style={s.text}>
        Tus datos siguen guardados en el dispositivo. Vuelve a intentarlo y, si
        se repite, guarda una copia de ellos.
      </Text>
      <TouchableOpacity
        style={s.button}
        onPress={retry}
        accessibilityRole="button"
      >
        <Text style={s.buttonText}>Reintentar</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[s.button, s.soft]}
        onPress={rescue}
        accessibilityRole="button"
      >
        <Text style={[s.buttonText, s.softText]}>Guardar mis datos</Text>
      </TouchableOpacity>
      {!!message && <Text style={s.text}>{message}</Text>}
      <Text style={s.detail}>Detalle: {error.message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: c.bg,
  },
  title: { fontSize: 24, fontWeight: "800", color: c.text },
  text: { fontSize: 15, lineHeight: 22, color: c.textSoft },
  button: {
    alignItems: "center",
    padding: 15,
    borderRadius: 16,
    backgroundColor: c.primary,
  },
  buttonText: { fontSize: 15, fontWeight: "700", color: "#fff" },
  soft: { backgroundColor: c.primarySoft },
  softText: { color: c.primaryText },
  detail: { fontSize: 12, color: c.muted },
});
