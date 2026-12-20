// services/notifications.ts
//
// Avisos locales (no necesitan servidor). Solo existen en Android e iOS; el
// módulo se carga al usarlo para no afectar a la versión web.

import { LogBox, Platform } from "react-native";

import type { Reminder } from "@/lib/reminders";

const CHANNEL = "entregas";
const TIMER_ID = "timer";

export const NOTIFICATIONS_SUPPORTED = Platform.OS !== "web";

// Expo Go avisa de que no admite notificaciones remotas; aquí solo hay locales.
LogBox.ignoreLogs([
  "expo-notifications: Android Push notifications",
  "`expo-notifications` functionality is not fully supported in Expo Go",
]);

async function load() {
  const N = await import("expo-notifications");
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  return N;
}

/** Pide permiso si hace falta. Devuelve si se pueden mostrar avisos. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!NOTIFICATIONS_SUPPORTED) return false;
  const N = await load();
  if (Platform.OS === "android") {
    // Android 13+ solo muestra la pregunta si ya existe un canal.
    await N.setNotificationChannelAsync(CHANNEL, {
      name: "Entregas y estudio",
      importance: N.AndroidImportance.HIGH,
    });
  }
  const current = await N.getPermissionsAsync();
  if (current.granted) return true;
  return (await N.requestPermissionsAsync()).granted;
}

async function schedule(
  N: Awaited<ReturnType<typeof load>>,
  { id, title, body, date }: Reminder,
) {
  await N.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: true },
    trigger: {
      type: N.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL,
    },
  });
}

/** Deja programados exactamente estos recordatorios de tareas. */
async function replaceReminders(reminders: Reminder[]) {
  const N = await load();
  const scheduled = await N.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    if (item.identifier.startsWith("task:")) {
      await N.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  for (const reminder of reminders) await schedule(N, reminder);
}

let queue: Promise<void> = Promise.resolve();

export function syncReminders(reminders: Reminder[]): Promise<void> {
  if (!NOTIFICATIONS_SUPPORTED) return Promise.resolve();
  const run = queue.then(() => replaceReminders(reminders));
  queue = run.catch(() => undefined);
  return run;
}

/** Aviso al terminar el temporizador; null lo cancela. */
export async function syncTimerNotification(endsAt: number | null) {
  if (!NOTIFICATIONS_SUPPORTED) return;
  const N = await load();
  await N.cancelScheduledNotificationAsync(TIMER_ID);
  if (endsAt === null || endsAt <= Date.now()) return;
  if (!(await N.getPermissionsAsync()).granted) return;
  await schedule(N, {
    id: TIMER_ID,
    title: "¡Sesión terminada!",
    body: "Buen trabajo. Tómate un descanso.",
    date: new Date(endsAt),
  });
}
