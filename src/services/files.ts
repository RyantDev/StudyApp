// services/files.ts — guardar y abrir archivos de texto en el teléfono.
// La versión para navegador está en files.web.ts.

import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/** Abre el menú de compartir para elegir dónde guardar el archivo. */
export async function saveTextFile(name: string, content: string) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Este dispositivo no permite compartir archivos.");
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle: "Guardar copia de StudyApp",
  });
}

/** Contenido del archivo elegido, o null si se cancela. */
export async function pickTextFile(maxBytes: number): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Algunos gestores no reconocen .json como tal: se valida al leerlo.
    type: "*/*",
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  try {
    if (file.size > maxBytes) throw new Error("El archivo es demasiado grande.");
    return await file.text();
  } finally {
    file.delete();
  }
}
