// Tipos, lint y pruebas a la vez. Si todo va bien muestra una línea por
// revisión; si algo falla, solo lo necesario para corregirlo.
import { spawn } from "node:child_process";

const MAX_LINES = 60;
const CHECKS = {
  tipos: ["node_modules/typescript/bin/tsc", "--noEmit", "--pretty", "false"],
  lint: ["node_modules/eslint/bin/eslint.js", ".", "--max-warnings", "0"],
  pruebas: ["node_modules/jest/bin/jest.js", "--ci", "--silent"],
};

function run([name, args]) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("error", (e) => resolve({ name, ok: false, output: String(e) }));
    child.on("close", (code) => resolve({ name, ok: code === 0, output }));
  });
}

const results = await Promise.all(Object.entries(CHECKS).map(run));

for (const { name, ok, output } of results) {
  console.log(`${ok ? "OK   " : "FALLA"} ${name}`);
  if (ok) continue;
  const lines = output
    .split(/\r?\n/)
    // Lo que pasó y las rutas internas de las librerías no ayudan.
    .filter((x) => x.trim() && !/^PASS |^\s+at .*node_modules/.test(x));
  console.log(lines.slice(0, MAX_LINES).join("\n"));
  if (lines.length > MAX_LINES) {
    console.log(`… ${lines.length - MAX_LINES} líneas más`);
  }
}

process.exitCode = results.every((r) => r.ok) ? 0 : 1;
