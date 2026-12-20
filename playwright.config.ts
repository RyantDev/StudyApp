import { defineConfig } from "@playwright/test";

const PORT = 8090;

// Recorridos sobre la versión web ya compilada, en tamaño de teléfono.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["dot"]] : "dot",
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 375, height: 812 },
    locale: "es-CO",
    timezoneId: "America/Bogota",
    screenshot: "only-on-failure",
    // En Windows se usa el Edge ya instalado, sin descargar otro navegador.
    channel: process.platform === "win32" ? "msedge" : undefined,
  },
  webServer: {
    command: `npx expo export --platform web --output-dir web-build && npx expo serve web-build --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
