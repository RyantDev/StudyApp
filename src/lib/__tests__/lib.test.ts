import {
  daysUntil,
  dueDateLabel,
  monthGrid,
  parseDisplayDate,
  taskDueLabel,
  toLocalISODate,
} from "@/lib/dates";
import { gradeSummary, parseNumber } from "@/lib/grades";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { buildReminders } from "@/lib/reminders";
import { repairStudyData } from "@/lib/repair";
import { classesForDay, findOverlap, parseTime } from "@/lib/schedule";
import {
  formatMinutes,
  overallStats,
  searchTasks,
  sortTasks,
  urgentTask,
  weeklyMinutes,
} from "@/lib/stats";
import * as ops from "@/lib/studyData";
import { MOCK_TASKS } from "@/mock/tasksData";
import type { ClassSession, Task } from "@/types/home";

const subject = { id: "s1", name: "Cálculo", color: "#7C3AED" };
const inDays = (n: number) => {
  const d = new Date();
  return toLocalISODate(
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n),
  );
};
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  subject,
  priority: "media",
  status: "pendiente",
  dueDate: inDays(5),
  ...extra,
});
const base: ops.StudyData = { ...ops.EMPTY_DATA, subjects: [subject] };
const input: ops.TaskInput = {
  title: "Parcial",
  subjectId: "s1",
  priority: "alta",
  status: "pendiente",
  dueDate: "2026-12-20",
  notes: "",
};

describe("fechas", () => {
  test("una fecha sola cuenta en hora local, no en UTC", () => {
    const now = new Date(2026, 11, 19, 23, 30);
    expect(daysUntil("2026-12-19", now)).toBe(0);
    expect(daysUntil("2026-12-20", now)).toBe(1);
  });
  test("rechaza fechas que no existen", () => {
    expect(parseDisplayDate("31/02/2026")).toBeNull();
    expect(parseDisplayDate("29/02/2028")).toBe("2028-02-29");
    expect(parseDisplayDate("1/2")).toBeNull();
  });
  test("una tarea terminada no figura como atrasada", () => {
    expect(dueDateLabel(inDays(-3))).toBe("3d atrasada");
    expect(taskDueLabel({ dueDate: inDays(-3), status: "completada" })).toBe(
      "Hecha",
    );
  });
  test("el mes se divide en semanas completas de lunes a domingo", () => {
    const grid = monthGrid(new Date(2026, 11, 1));
    expect(grid.every((row) => row.length === 7)).toBe(true);
    expect(toLocalISODate(grid[0][0])).toBe("2026-11-30");
    expect(toLocalISODate(grid.at(-1)!.at(-1)!)).toBe("2027-01-03");
  });
});

describe("tareas", () => {
  test("crear, editar, cambiar estado y eliminar", () => {
    let data = ops.addTask(base, input);
    const { id } = data.tasks[0];
    data = ops.updateTask(data, id, { ...input, title: "Final" });
    expect(data.tasks[0]).toMatchObject({ id, title: "Final", subject });
    data = ops.cycleTaskStatus(data, id);
    expect(data.tasks[0].status).toBe("en_proceso");
    expect(ops.deleteTask(data, id).tasks).toHaveLength(0);
  });
  test("no se crea una tarea con una materia inexistente", () => {
    expect(ops.addTask(base, { ...input, subjectId: "x" })).toBe(base);
  });
  test("ordena por fecha y deja las terminadas al final", () => {
    const list = [
      task("hecha", { status: "completada", dueDate: inDays(-9) }),
      task("lejos", { dueDate: inDays(8) }),
      task("cerca", { dueDate: inDays(1) }),
    ];
    expect(sortTasks(list).map((t) => t.id)).toEqual([
      "cerca",
      "lejos",
      "hecha",
    ]);
    expect(urgentTask(list)?.id).toBe("cerca");
    expect(overallStats(list)).toMatchObject({ notDone: 2, completedPct: 33 });
  });
  test("busca sin distinguir tildes ni mayúsculas", () => {
    expect(searchTasks([task("a")], "CALCULO")).toHaveLength(1);
    expect(searchTasks([task("a")], "química")).toHaveLength(0);
  });
});

describe("materias", () => {
  test("renombrar actualiza también sus tareas", () => {
    const data = ops.updateSubject(
      ops.addTask(base, input),
      "s1",
      "Álgebra",
      "#000000",
    );
    expect(data.tasks[0].subject.name).toBe("Álgebra");
  });
  test("eliminar borra lo suyo y conserva el tiempo estudiado", () => {
    let data = ops.addTask(base, input);
    data = ops.saveGrade(data, {
      id: "g",
      subjectId: "s1",
      name: "P1",
      score: 4,
      weight: 30,
    });
    data = ops.finishTimerIfDue(ops.startTimer(data, 25, "s1", 0), 25 * 60_000);
    data = ops.deleteSubject(data, "s1");
    expect(data).toMatchObject({ tasks: [], grades: [], subjects: [] });
    expect(data.sessions).toMatchObject([{ subjectId: null, minutes: 25 }]);
  });
});

describe("notas", () => {
  const g = (score: number, weight: number) => ({
    id: `${score}`,
    subjectId: "s1",
    name: "n",
    score,
    weight,
  });
  test("promedio ponderado y nota necesaria", () => {
    const r = gradeSummary([g(4, 30), g(2, 30)], 3);
    expect(r.average).toBeCloseTo(3);
    expect(r.needed).toBeCloseTo(3);
    expect(gradeSummary([], 3)).toEqual({
      average: null,
      weight: 0,
      needed: 3,
    });
    expect(gradeSummary([g(5, 100)], 3).needed).toBeNull();
  });
  test("acepta coma decimal", () => {
    expect(parseNumber("4,5")).toBe(4.5);
    expect(parseNumber("-1")).toBeNull();
    expect(parseNumber("4,5,1")).toBeNull();
  });
});

describe("horario", () => {
  const cls = (id: string, start: string, end: string): ClassSession => ({
    id,
    subjectId: "s1",
    day: 0,
    start,
    end,
    room: "",
  });
  test("valida horas, ordena y detecta cruces", () => {
    expect(parseTime("7:30")).toBe("07:30");
    expect(parseTime("24:00")).toBeNull();
    const list = [cls("b", "10:00", "12:00"), cls("a", "07:00", "09:00")];
    expect(classesForDay(list, 0).map((x) => x.id)).toEqual(["a", "b"]);
    expect(findOverlap(list, cls("c", "08:00", "10:00"))?.id).toBe("a");
    expect(findOverlap(list, cls("c", "09:00", "10:00"))).toBeNull();
  });
});

describe("recordatorios", () => {
  const now = new Date(2026, 11, 19, 12);
  const due = (id: string, dueDate: string, extra = {}) =>
    task(id, { dueDate, ...extra });
  test("avisa el día antes y el mismo día, solo en el futuro", () => {
    const list = buildReminders(
      [
        due("hoy", "2026-12-19"),
        due("luego", "2026-12-25"),
        due("pasada", "2026-12-10"),
        due("hecha", "2026-12-25", { status: "completada" }),
      ],
      18,
      now,
    );
    expect(list.map((r) => r.id)).toEqual([
      "task:hoy:2026-12-19",
      "task:luego:2026-12-24",
      "task:luego:2026-12-25",
    ]);
  });
  test("no supera el límite de iOS", () => {
    const many = Array.from({ length: 50 }, (_, i) =>
      due(`t${i}`, "2026-12-25"),
    );
    expect(buildReminders(many, 18, now)).toHaveLength(60);
  });
});

describe("temporizador", () => {
  test("pausar y continuar conserva lo que falta", () => {
    let data = ops.startTimer(base, 25, null, 0);
    data = ops.pauseTimer(data, 10 * 60_000);
    expect(data.timer).toMatchObject({ endsAt: null, remainingMs: 900_000 });
    data = ops.resumeTimer(data, 60 * 60_000);
    expect(data.timer?.endsAt).toBe(75 * 60_000);
  });
  test("registra la sesión una sola vez", () => {
    const running = ops.startTimer(base, 25, "s1", 0);
    expect(ops.finishTimerIfDue(running, 1000)).toBe(running);
    const done = ops.finishTimerIfDue(running, 25 * 60_000);
    expect(done.sessions).toHaveLength(1);
    expect(ops.finishTimerIfDue(done, 99 * 60_000)).toBe(done);
  });
  test("suma los últimos 7 días", () => {
    const x = (n: number) => ({
      id: `${n}`,
      subjectId: null,
      minutes: 45,
      date: inDays(-n),
    });
    expect(weeklyMinutes([x(0), x(6), x(7)])).toBe(90);
    expect(formatMinutes(90)).toBe("1 h 30 min");
    expect(formatMinutes(0)).toBe("0 min");
  });
});

describe("datos guardados", () => {
  const full = (): ops.StudyData => {
    let data = ops.addTask(base, input);
    data = ops.saveGrade(data, {
      id: "g",
      subjectId: "s1",
      name: "P1",
      score: 4.5,
      weight: 30,
    });
    data = ops.saveClass(data, {
      id: "c",
      subjectId: "s1",
      day: 0,
      start: "07:00",
      end: "09:00",
      room: "B1",
    });
    return ops.finishTimerIfDue(ops.startTimer(data, 25, "s1", 0), 1e12);
  };
  const reread = (data: unknown) =>
    repairStudyData(JSON.parse(JSON.stringify(data)));

  test("lo correcto se lee igual que se guardó", () => {
    const data = ops.startTimer(full(), 25, "s1", 1e12);
    expect(reread(data)).toEqual({ data, dropped: 0 });
  });
  test("los datos de ejemplo se leen completos", () => {
    const data = { ...base, tasks: MOCK_TASKS, subjects: [] };
    const result = reread(data);
    expect(result.dropped).toBe(0);
    expect(result.data.tasks).toHaveLength(MOCK_TASKS.length);
    // Las materias que faltaban se recuperan de las tareas.
    expect(result.data.subjects).toHaveLength(4);
  });
  test("aparta solo lo dañado y conserva el resto", () => {
    const data = full();
    const { data: ok, dropped } = reread({
      ...data,
      tasks: [
        ...data.tasks,
        { id: "x", title: "Sin materia", dueDate: "2026-12-20" },
        { ...data.tasks[0], id: "y", dueDate: "no es fecha" },
        data.tasks[0], // repetida
        null,
      ],
      grades: [...data.grades, { id: "h", subjectId: "s1", score: "5" }],
      classes: 7,
    });
    expect(dropped).toBe(6);
    expect(ok.tasks).toEqual(data.tasks);
    expect(ok.grades).toEqual(data.grades);
    expect(ok.classes).toEqual([]);
    expect(ok.sessions).toEqual(data.sessions);
  });
  test("completa ajustes que falten o no sean válidos", () => {
    const { settings } = reread({
      settings: { name: "Ana", theme: "rosa", gradeMax: 10, gradePass: 50 },
    }).data;
    expect(settings).toMatchObject({
      name: "Ana",
      theme: "system",
      gradeMax: 10,
      gradePass: 6,
    });
  });
  test("una copia se restaura completa", () => {
    const data = full();
    const { data: restored, dropped } = parseBackup(
      serializeBackup(data, new Date()),
    );
    expect(dropped).toBe(0);
    expect(restored).toEqual({
      ...data,
      settings: { ...data.settings, onboarded: true },
    });
  });
  test("rechaza archivos que no son una copia", () => {
    expect(() => parseBackup("{roto")).toThrow("dañado");
    expect(() => parseBackup("null")).toThrow("no es una copia");
    expect(() => parseBackup('{"tasks":[]}')).toThrow("no es una copia");
    expect(() =>
      parseBackup('{"app":"studyapp","version":2,"data":{}}'),
    ).toThrow("más nueva");
  });
});
