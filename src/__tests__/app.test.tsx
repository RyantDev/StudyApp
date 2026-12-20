// Comportamiento propio del teléfono, que los recorridos web no cubren:
// permiso y programación de avisos, diálogos nativos y tema del sistema.
import {
  act,
  configure,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import { renderRouter } from "expo-router/testing-library";
import { Alert, Appearance } from "react-native";

import { toLocalISODate } from "@/lib/dates";
import { addSubject, addTask, EMPTY_DATA } from "@/lib/studyData";
import { loadStudyData, saveStudyData } from "@/services/storage";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  scheduleNotificationAsync: jest.fn(async () => "id"),
}));

const N = jest.mocked(Notifications);

// La primera prueba compila toda la app si no hay caché.
jest.setTimeout(90_000);
configure({ asyncUtilTimeout: 5000 });

/** Abre la app con una tarea para dentro de 5 días. */
async function openWithTask(settings = {}) {
  let data = addSubject(EMPTY_DATA, "Física", "#7C3AED");
  const due = new Date();
  due.setDate(due.getDate() + 5);
  data = addTask(data, {
    title: "Parcial",
    subjectId: data.subjects[0].id,
    priority: "alta",
    status: "pendiente",
    dueDate: toLocalISODate(due),
    notes: "",
  });
  await saveStudyData({
    ...data,
    settings: {
      ...data.settings,
      name: "Laura",
      onboarded: true,
      ...settings,
    },
  });
  renderRouter("./src/app");
  await screen.findByText(/¡Hola, Laura!/);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await saveStudyData(EMPTY_DATA);
});

test("si se niega el permiso, los avisos quedan apagados y se explica", async () => {
  N.requestPermissionsAsync.mockResolvedValueOnce({ granted: false } as never);
  renderRouter("./src/app");
  const toggle = await screen.findByLabelText("Avisarme de las entregas");
  fireEvent(toggle, "valueChange", true);
  await screen.findByText(/El permiso está desactivado/);
  expect(N.requestPermissionsAsync).toHaveBeenCalled();
  expect(toggle.props.value).toBe(false);
});

test("con avisos activos se programan el día antes y el mismo día", async () => {
  await openWithTask({ remindersEnabled: true });
  await waitFor(() =>
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(2),
  );
  const titles = N.scheduleNotificationAsync.mock.calls.map(
    ([request]) => request.content.title,
  );
  expect(titles).toEqual(["Entrega mañana", "Entrega hoy"]);
});

test("el tema elegido se comunica al teléfono", async () => {
  const set = jest.spyOn(Appearance, "setColorScheme").mockReturnValue();
  await openWithTask({ theme: "dark" });
  await waitFor(() => expect(set).toHaveBeenLastCalledWith("dark"));
  fireEvent.press(screen.getByLabelText("Usar tema claro"));
  await waitFor(() => expect(set).toHaveBeenLastCalledWith("light"));
});

test("eliminar pide confirmación y solo borra al aceptar", async () => {
  const alert = jest.spyOn(Alert, "alert").mockReturnValue();
  await openWithTask();
  fireEvent.press(screen.getAllByText("Parcial")[0]);
  fireEvent.press(await screen.findByText("Eliminar"));
  expect((await loadStudyData()).data.tasks).toHaveLength(1);

  const buttons = alert.mock.calls[0][2] ?? [];
  act(() => buttons.find((b) => b.text === "Eliminar")?.onPress?.());
  await waitFor(async () =>
    expect((await loadStudyData()).data.tasks).toHaveLength(0),
  );
});
