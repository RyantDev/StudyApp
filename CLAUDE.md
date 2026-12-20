# StudyApp

App de estudio (tareas, materias, horario, notas, temporizador) con Expo 54, Expo Router y TypeScript estricto. Funciona en Android, iOS y web. Sin servidor: todo se guarda en el dispositivo.

Responde en español y de forma breve. Los textos de la app y los comentarios del código también van en español.

## Comandos

- `npm run check`: tipos, lint y pruebas a la vez; solo muestra los errores. Úsalo tras cambiar código, en lugar de los tres por separado.
- `npm run e2e`: recorridos en el navegador (Playwright, 1 min). Úsalo al cambiar pantallas o guardado, antes que repetirlos a mano con capturas.
- Una sola prueba: `npm test -- -t "nombre"`
- Web para ver el diseño: servidor `studyapp-web` de `.claude/launch.json` (puerto 8082).
- No ejecutes `npm run reset-project`: es de la plantilla y aparta o borra código.

## Cómo fluyen los datos

pantalla → `useStudy()` (`src/context/StudyContext.tsx`) → función pura de `src/lib/studyData.ts` → guardado automático en `src/services/storage.ts`

- Para una acción nueva: función pura en `studyData.ts` + entrada en `createActions` + prueba en `src/lib/__tests__/lib.test.ts`.
- Pruebas: cálculos en `src/lib/__tests__/`, comportamiento del teléfono (avisos, diálogos, tema) en `src/__tests__/` y recorridos en `e2e/`.
- Las pantallas no usan AsyncStorage directamente.
- Al cambiar la forma de `StudyData` o de `src/types/home.ts`, actualiza también `src/lib/repair.ts`, que valida lo guardado y las copias importadas. Los datos de versiones anteriores deben seguir abriendo.
- Si falla la lectura, no se escribe nada: no rompas esa protección, evita perder datos.

## Dónde está cada cosa

- `src/app/`: pantallas. Las pestañas están en `(tabs)/`.
- `src/components/ui/kit.tsx` y `sheet.tsx`: botones, campos, chips, paneles. Reutilízalos antes de crear otros.
- `src/context/TaskSheetContext.tsx`: panel para crear y editar tareas, compartido por las pantallas.
- `src/lib/`: lógica sin interfaz (fechas, notas, horario, estadísticas, copias).
- `src/services/`: dispositivo (guardado, archivos, notificaciones).

## Convenciones

- Importa con `@/` (`src/`) y `@/assets/`.
- Colores: `useTheme()` o `useStyles()` de `@/hooks/use-theme`, para que funcionen el tema claro y el oscuro.
- Fechas: usa `src/lib/dates.ts`, no `new Date("AAAA-MM-DD")`, que cambia de día según la zona horaria.
- Confirmaciones: `src/lib/confirm.ts`, que cubre web y teléfono.
- Diferencias por plataforma: archivos `.web.ts` / `.ios.tsx`; cambia todas las variantes.
- Dependencias de Expo o nativas: `npx expo install`, no `npm install`.

## No pierdas tiempo leyendo

- `package-lock.json`, `dist/`, `web-build/`, `node_modules/`.
- Restos de plantilla o sin uso: `explore.tsx`, `modal.tsx`, `hello-wave.tsx`, `homeService.ts`, `tasksService.ts`, `homeData.ts`.
- `docs/AUDITORIA.md`: problemas e ideas pendientes; léelo solo si la tarea lo pide. Parte ya está resuelta, así que compruébalo en el código.
