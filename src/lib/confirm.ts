// lib/confirm.ts
//
// Preguntas de confirmación. Alert.alert no hace nada en la versión web, así
// que allí se usa el diálogo del navegador.

import { Alert, Platform } from "react-native";

export function confirmDelete(
  title: string,
  detail: string,
  onConfirm: () => void,
) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${detail}`)) onConfirm();
    return;
  }
  Alert.alert(title, detail, [
    { text: "Cancelar", style: "cancel" },
    { text: "Eliminar", style: "destructive", onPress: onConfirm },
  ]);
}

/** Como confirmDelete, pero para acciones que no borran. */
export function confirmAction(
  title: string,
  detail: string,
  accept: string,
): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`${title}\n\n${detail}`));
  }
  return new Promise((resolve) =>
    Alert.alert(
      title,
      detail,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: accept, onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) },
    ),
  );
}
