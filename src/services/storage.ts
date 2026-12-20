// services/storage.ts — guardado en el dispositivo.

import AsyncStorage from "@react-native-async-storage/async-storage";

import { repairStudyData } from "@/lib/repair";
import { EMPTY_DATA, type StudyData } from "@/lib/studyData";

const KEY = "studyapp:data:v1";
/** Original completo de la última vez que hubo que apartar algo dañado. */
const DAMAGED_KEY = "studyapp:data:damaged";

export interface LoadedData {
  data: StudyData;
  /** Hay un original apartado que el usuario todavía puede guardar. */
  hasDamagedCopy: boolean;
}

export async function loadStudyData(): Promise<LoadedData> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw === null) return { data: EMPTY_DATA, hasDamagedCopy: false };
  const { data, dropped } = repairStudyData(JSON.parse(raw));
  if (dropped > 0) {
    // Primero se aparta el original; solo entonces se guarda lo reparado.
    await AsyncStorage.setItem(DAMAGED_KEY, raw);
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  }
  return {
    data,
    hasDamagedCopy: (await AsyncStorage.getItem(DAMAGED_KEY)) !== null,
  };
}

/** Texto tal como está guardado, para rescatarlo aunque no se entienda. */
export function readRawData(
  which: "saved" | "damaged",
): Promise<string | null> {
  return AsyncStorage.getItem(which === "saved" ? KEY : DAMAGED_KEY);
}

export function discardDamagedCopy(): Promise<void> {
  return AsyncStorage.removeItem(DAMAGED_KEY);
}

// Las escrituras van en fila: la última en pedirse es la última en guardarse.
let queue: Promise<void> = Promise.resolve();

export function saveStudyData(data: StudyData): Promise<void> {
  const write = queue.then(() =>
    AsyncStorage.setItem(KEY, JSON.stringify(data)),
  );
  queue = write.catch(() => undefined);
  return write;
}
