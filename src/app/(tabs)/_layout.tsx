import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { Onboarding } from "@/components/onboarding";
import type { IconName } from "@/components/ui/kit";
import { useStudy } from "@/context/StudyContext";
import { useTheme } from "@/hooks/use-theme";

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "index", title: "Inicio", icon: "home" },
  { name: "tareas", title: "Tareas", icon: "check-box" },
  { name: "calendario", title: "Calendario", icon: "calendar-today" },
  { name: "materias", title: "Materias", icon: "menu-book" },
  { name: "progreso", title: "Progreso", icon: "bar-chart" },
];

export default function TabLayout() {
  const { c } = useTheme();
  const { settings } = useStudy();

  if (!settings.onboarded) return <Onboarding />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primaryText,
        tabBarInactiveTintColor: c.muted,
        headerShown: false,
        tabBarButton: HapticTab,
        sceneStyle: { backgroundColor: c.bg },
        // Sin altura ni posición fijas: React Navigation suma el margen de la
        // barra de navegación del sistema (gestos o botones de Android, o el
        // indicador de inicio de iOS), así la barra nunca queda debajo.
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: c.border,
        },
        // El icono por defecto (28) recorta la etiqueta.
        tabBarIconStyle: { height: 24 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name={icon} size={24} color={color} />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
