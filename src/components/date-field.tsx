// Fecha escrita a mano (DD/MM/AAAA) o elegida en el calendario del teléfono.
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";

import { ErrorText, Field } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStyles, useTheme } from "@/hooks/use-theme";
import {
  formatDisplayDate,
  parseDisplayDate,
  parseDueDate,
  toLocalISODate,
} from "@/lib/dates";

// El selector nativo existe en Android e iOS, no en la versión web.
const HAS_NATIVE_PICKER = Platform.OS !== "web";

export function DateField({
  initial,
  onChange,
}: {
  initial: string; // "AAAA-MM-DD"
  /** Recibe null mientras lo escrito no sea una fecha válida. */
  onChange: (iso: string | null) => void;
}) {
  const s = useStyles(makeStyles);
  const { c, dark } = useTheme();
  const [text, setText] = useState(() => formatDisplayDate(initial));
  const [open, setOpen] = useState(false);
  const iso = parseDisplayDate(text);

  function picked(event: DateTimePickerEvent, date?: Date) {
    // En Android el selector es un diálogo que se cierra solo.
    if (Platform.OS === "android") setOpen(false);
    if (event.type === "set" && date) {
      const value = toLocalISODate(date);
      setText(formatDisplayDate(value));
      onChange(value);
    }
  }

  return (
    <>
      <View style={s.row}>
        <Field
          style={{ flex: 1 }}
          value={text}
          invalid={iso === null}
          onChangeText={(value) => {
            setText(value);
            onChange(parseDisplayDate(value));
          }}
          keyboardType={
            Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"
          }
          maxLength={10}
          placeholder="DD/MM/AAAA"
          accessibilityLabel="Fecha de entrega"
        />
        {HAS_NATIVE_PICKER && (
          <TouchableOpacity
            style={s.icon}
            onPress={() => setOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel="Elegir fecha en el calendario"
          >
            <MaterialIcons
              name="calendar-today"
              size={20}
              color={c.primaryText}
            />
          </TouchableOpacity>
        )}
      </View>
      {iso === null && (
        <ErrorText>Escribe una fecha válida en formato DD/MM/AAAA.</ErrorText>
      )}
      {HAS_NATIVE_PICKER && open && (
        <DateTimePicker
          value={parseDueDate(iso ?? initial)}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          themeVariant={dark ? "dark" : "light"}
          onChange={picked}
        />
      )}
    </>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    row: { flexDirection: "row", gap: 10, alignItems: "center" },
    icon: {
      width: 50,
      height: 50,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.field,
      alignItems: "center",
      justifyContent: "center",
    },
  });
