import { useMemo } from "react";

import { Palette, type Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useColorScheme } from "@/hooks/use-color-scheme";

/** Tema activo: el elegido en Ajustes o, si es "system", el del teléfono. */
export function useTheme(): { c: Theme; dark: boolean } {
  const system = useColorScheme();
  const { theme } = useStudy().settings;
  const dark = theme === "system" ? system === "dark" : theme === "dark";
  return { c: dark ? Palette.dark : Palette.light, dark };
}

/** Estilos que dependen del tema. Define `make` fuera del componente. */
export function useStyles<T>(make: (c: Theme) => T): T {
  const { c } = useTheme();
  return useMemo(() => make(c), [make, c]);
}
