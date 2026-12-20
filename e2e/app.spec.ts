import { expect, test as base, type Page } from "@playwright/test";

const KEY = "studyapp:data:v1";

// Cualquier error de la página hace fallar la prueba, aunque no se vea.
const test = base.extend<{ page: Page }>({
  page: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await provide(page);
    expect(errors).toEqual([]);
  },
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name }).last();
const stored = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), KEY);

async function start(page: Page) {
  await page.goto("/");
  await page.getByLabel("Tu nombre").fill("Laura");
  await page.getByLabel("Nombre de la materia").fill("Física");
  await button(page, "Empezar").click();
  await expect(page.getByText("¡Hola, Laura!")).toBeVisible();
}

async function addTask(page: Page, title: string) {
  await button(page, "Nueva tarea").click();
  await page.getByLabel("Nombre de la tarea").fill(title);
  await button(page, "Crear tarea").click();
  await expect(button(page, "Crear tarea")).toHaveCount(0);
}

test("la bienvenida y las tareas se conservan al recargar", async ({
  page,
}) => {
  await start(page);
  await addTask(page, "Parcial de ondas");
  await page.reload();
  await expect(page.getByText("¡Hola, Laura!")).toBeVisible();
  await expect(page.getByText("Parcial de ondas").first()).toBeVisible();
});

test("editar, buscar y eliminar una tarea", async ({ page }) => {
  await start(page);
  await page.getByRole("tab", { name: "Tareas" }).click();
  await addTask(page, "Taller 1");
  await button(page, "Taller 1 Física").click();
  await button(page, "Editar").click();
  await page.getByLabel("Nombre de la tarea").fill("Taller 2");
  await button(page, "Guardar cambios").click();

  await page.getByLabel("Buscar tareas").fill("no existe");
  await expect(page.getByText("Ninguna tarea coincide")).toBeVisible();
  await page.getByLabel("Buscar tareas").fill("FISICA");
  await button(page, "Taller 2 Física").click();

  page.on("dialog", (d) => d.accept());
  await button(page, "Eliminar").click();
  await expect(page.getByText("Todavía no tienes tareas")).toBeVisible();
  expect((await stored(page)).tasks).toEqual([]);
});

test("una fecha imposible no se puede guardar", async ({ page }) => {
  await start(page);
  await button(page, "Nueva tarea").click();
  await page.getByLabel("Nombre de la tarea").fill("Parcial");
  await page.getByLabel("Fecha de entrega").fill("31/02/2026");
  await expect(page.getByText("Escribe una fecha válida")).toBeVisible();
  await expect(button(page, "Crear tarea")).toBeDisabled();
});

test("las notas dicen cuánto falta para aprobar", async ({ page }) => {
  await start(page);
  await page.getByRole("tab", { name: "Materias" }).click();
  await button(page, "Física").click();
  await page.getByText("+ Agregar nota").click();
  await page.getByLabel("Nombre de la nota").fill("Primer parcial");
  await page.getByLabel("Nota obtenida").fill("2,5");
  await page.getByLabel("Porcentaje").fill("40");
  await button(page, "Agregar nota").click();
  await expect(page.getByText("Necesitas promediar 3,34")).toBeVisible();
});

test("el tema elegido se conserva", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await start(page);
  await button(page, "Usar tema claro").click();
  await expect(button(page, "Usar tema oscuro")).toBeVisible();
  await page.reload();
  await expect(button(page, "Usar tema oscuro")).toBeVisible();
});

test("una copia recupera todo después de borrar", async ({ page }) => {
  await start(page);
  await addTask(page, "Parcial de ondas");
  const before = await stored(page);
  await button(page, "Ajustes").click();
  const download = page.waitForEvent("download");
  await button(page, "Guardar una copia").click();
  const file = await (await download).path();

  page.on("dialog", (d) => d.accept());
  await button(page, "Borrar todos los datos").click();
  await expect(page.getByText("Organiza tu semestre")).toBeVisible();

  const chooser = page.waitForEvent("filechooser");
  await button(page, "Restaurar una copia").click();
  await (await chooser).setFiles(file);
  await expect(page.getByText("¡Hola, Laura!")).toBeVisible();
  await expect.poll(() => stored(page)).toEqual(before);
});

test("un dato dañado no impide abrir la app", async ({ page }) => {
  await start(page);
  await addTask(page, "Tarea sana");
  const data = await stored(page);
  data.tasks.push({ id: "x", title: "Sin materia" });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
    KEY,
    JSON.stringify(data),
  ] as const);
  await page.reload();
  await expect(page.getByText("Se apartaron datos dañados")).toBeVisible();
  await expect(page.getByText("Tarea sana").first()).toBeVisible();

  await page.evaluate((k) => localStorage.setItem(k, "{roto"), KEY);
  await page.reload();
  await expect(page.getByText("No se pudieron leer tus datos")).toBeVisible();
});
