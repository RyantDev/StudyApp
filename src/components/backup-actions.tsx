// Botones de copia de seguridad, compartidos por Ajustes, la bienvenida y la
// pantalla de error.
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { Button, ErrorText } from "@/components/ui/kit";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles } from "@/hooks/use-theme";
import {
  backupFileName,
  MAX_BACKUP_BYTES,
  parseBackup,
  serializeBackup,
} from "@/lib/backup";
import { confirmAction } from "@/lib/confirm";
import type { StudyData } from "@/lib/studyData";
import { pickTextFile, saveTextFile } from "@/services/files";
import { readRawData } from "@/services/storage";

type Message = { text: string; failed: boolean } | null;

function useFileAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  /** Ejecuta `work`; si devuelve texto, se muestra como resultado. */
  async function run(work: () => Promise<string | void>) {
    setBusy(true);
    setMessage(null);
    try {
      const text = await work();
      if (text) setMessage({ text, failed: false });
    } catch (e) {
      const text = e instanceof Error ? e.message : "No se pudo completar.";
      setMessage({ text, failed: true });
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, run };
}

function Result({ message }: { message: Message }) {
  const s = useStyles(makeStyles);
  if (!message) return null;
  if (message.failed) return <ErrorText>{message.text}</ErrorText>;
  return <Text style={s.ok}>{message.text}</Text>;
}

export function ExportButton() {
  const { busy, message, run } = useFileAction();
  const { tasks, subjects, classes, grades, sessions, settings } = useStudy();
  return (
    <>
      <Button
        label="Guardar una copia"
        icon="file-download"
        kind="soft"
        disabled={busy}
        onPress={() =>
          run(() => {
            const now = new Date();
            const data = { tasks, subjects, classes, grades, sessions };
            return saveTextFile(
              backupFileName(now),
              serializeBackup({ ...data, settings, timer: null }, now),
            );
          })
        }
      />
      <Result message={message} />
    </>
  );
}

export function ImportButton({
  onRestored,
}: {
  onRestored?: (data: StudyData) => void;
}) {
  const { busy, message, run } = useFileAction();
  const { tasks, subjects, error, restore } = useStudy();

  async function pick(): Promise<string | void> {
    const raw = await pickTextFile(MAX_BACKUP_BYTES);
    if (raw === null) return;
    const { data, dropped } = parseBackup(raw);
    const replaces = error || tasks.length > 0 || subjects.length > 0;
    const accepted = await confirmAction(
      "¿Restaurar esta copia?",
      `Contiene ${count(data.subjects.length, "materia")} y ${count(data.tasks.length, "tarea")}.` +
        (dropped > 0
          ? ` ${count(dropped, "elemento")} de la copia no se puede leer.`
          : "") +
        (replaces ? " Reemplazará todo lo que tienes ahora." : ""),
      "Restaurar",
    );
    if (!accepted) return;
    restore(data);
    onRestored?.(data);
    return "Copia restaurada.";
  }

  return (
    <>
      <Button
        label="Restaurar una copia"
        icon="restore"
        kind="soft"
        disabled={busy}
        onPress={() => run(pick)}
      />
      <Result message={message} />
    </>
  );
}

/** Guarda el texto original tal como estaba, aunque la app no lo entienda. */
export function RescueButton({ which }: { which: "saved" | "damaged" }) {
  const { busy, message, run } = useFileAction();
  return (
    <>
      <Button
        label="Guardar los datos originales"
        icon="file-download"
        kind="soft"
        disabled={busy}
        onPress={() =>
          run(async () => {
            const raw = await readRawData(which);
            if (raw === null) throw new Error("No hay datos guardados.");
            await saveTextFile("StudyApp-datos-originales.json", raw);
          })
        }
      />
      <Result message={message} />
    </>
  );
}

function count(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    ok: { color: c.ok, fontSize: 13, marginTop: 6 },
  });
