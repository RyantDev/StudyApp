# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Pruebas

```bash
npm run check   # tipos, lint y pruebas; solo muestra los errores
npm run e2e     # recorridos en el navegador
```

En Windows, los recorridos usan Microsoft Edge. En otros sistemas, instala antes el navegador con `npx playwright install chromium`. GitHub ejecuta ambas en cada pull request.

## Estructura del proyecto

```
StudyApp/
├── assets/          Imágenes e íconos de la app
├── scripts/         Utilidades de desarrollo
├── src/
│   ├── app/         Pantallas y navegación (Expo Router)
│   │   └── (tabs)/  Inicio, Tareas, Calendario, Materias, Progreso
│   ├── components/  Componentes reutilizables
│   ├── constants/   Colores y fuentes
│   ├── context/     Estado compartido (tareas y materias)
│   ├── hooks/       Hooks reutilizables
│   ├── lib/         Funciones de fechas y estadísticas
│   ├── mock/        Datos de prueba
│   ├── services/    Acceso a datos (API o datos de prueba)
│   └── types/       Tipos de TypeScript
├── app.json         Configuración de Expo
└── package.json     Dependencias y comandos
```

Las importaciones usan `@/` para `src/` y `@/assets/` para `assets/`.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
