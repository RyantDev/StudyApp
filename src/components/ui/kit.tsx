// Piezas pequeñas que comparten todas las pantallas.
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps, ReactNode } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

import type { Theme } from "@/constants/theme";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { taskUrgency } from "@/lib/dates";
import type { Priority, Subject, Task, TaskStatus } from "@/types/home";

export type IconName = ComponentProps<typeof MaterialIcons>["name"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pendiente: "Pendiente",
  en_proceso: "En proceso",
  completada: "Completada",
};

export function priorityStyle(c: Theme, priority: Priority) {
  return {
    alta: { label: "Alta", color: c.danger, bg: c.dangerSoft },
    media: { label: "Media", color: c.warn, bg: c.warnSoft },
    baja: { label: "Baja", color: c.ok, bg: c.okSoft },
  }[priority];
}

export function dueColor(c: Theme, task: Task): string {
  return { done: c.ok, late: c.danger, soon: c.warn, later: c.primaryText }[
    taskUrgency(task)
  ];
}

export function Badge({
  label,
  color,
  bg,
}: {
  label: string;
  color: string;
  bg: string;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Nombre de la materia con un punto de su color; el texto usa el del tema. */
export function SubjectBadge({ subject }: { subject: Subject }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.badge, { backgroundColor: subject.color + "26" }]}>
      <View style={[s.dot, { backgroundColor: subject.color }]} />
      <Text style={[s.badgeText, s.subjectText]} numberOfLines={1}>
        {subject.name}
      </Text>
    </View>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { c } = useTheme();
  return <Badge {...priorityStyle(c, priority)} />;
}

export function ProgressBar({ pct, color }: { pct: number; color: string }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.track}>
      <View
        style={[
          s.fill,
          { width: `${Math.min(100, pct)}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

export function ProgressCircle({
  pct,
  size,
  stroke,
  color,
  trackColor,
  children,
}: {
  pct: number;
  size: number;
  stroke: number;
  color: string;
  trackColor: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const shown = (Math.min(100, Math.max(0, pct)) / 100) * length;
  const ring = { cx: size / 2, cy: size / 2, r, strokeWidth: stroke };
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle {...ring} stroke={trackColor} fill="none" />
        {shown > 0 && (
          <Circle
            {...ring}
            stroke={color}
            fill="none"
            strokeDasharray={[shown, length]}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  const s = useStyles(makeStyles);
  return <Text style={s.label}>{children}</Text>;
}

export function Field({
  invalid,
  style,
  ...props
}: TextInputProps & { invalid?: boolean }) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  return (
    <TextInput
      placeholderTextColor={c.muted}
      style={[s.field, invalid && { borderColor: c.danger }, style]}
      {...props}
    />
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const s = useStyles(makeStyles);
  return <Text style={s.error}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  kind = "primary",
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "soft" | "danger";
  disabled?: boolean;
  icon?: IconName;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const look = {
    primary: { bg: c.primary, color: "#fff" },
    soft: { bg: c.primarySoft, color: c.primaryText },
    danger: { bg: c.dangerSoft, color: c.danger },
  }[kind];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[s.button, { backgroundColor: look.bg }, disabled && s.disabled]}
    >
      {icon && <MaterialIcons name={icon} size={20} color={look.color} />}
      <Text style={[s.buttonText, { color: look.color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Opciones excluyentes en fila. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; color?: string; bg?: string }[];
  value: T;
  onChange: (key: T) => void;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  return (
    <View style={s.segRow}>
      {options.map((o) => {
        const on = o.key === value;
        const color = o.color ?? c.primaryText;
        return (
          <TouchableOpacity
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[
              s.seg,
              on && {
                backgroundColor: o.bg ?? c.primarySoft,
                borderColor: color,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[s.segText, on && { color, fontWeight: "700" }]}
            >
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Chips para elegir una materia. */
export function SubjectChips({
  subjects,
  value,
  onChange,
  noneLabel,
}: {
  subjects: Subject[];
  value: string | null;
  onChange: (id: string | null) => void;
  /** Si se indica, agrega una opción sin materia. */
  noneLabel?: string;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const items = [
    ...(noneLabel ? [{ id: null, name: noneLabel, color: c.muted }] : []),
    ...subjects,
  ];
  return (
    <View style={s.chips}>
      {items.map((item) => {
        const on = item.id === value;
        return (
          <TouchableOpacity
            key={item.id ?? "none"}
            onPress={() => onChange(item.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[
              s.chip,
              on && {
                borderColor: item.color,
                backgroundColor: item.color + "26",
              },
            ]}
          >
            <View style={[s.dot, { backgroundColor: item.color }]} />
            <Text style={[s.chipText, on && s.chipTextOn]}>{item.name}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Empty({
  emoji,
  title,
  detail,
}: {
  emoji: string;
  title: string;
  detail?: string;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.empty}>
      <Text style={{ fontSize: 36 }}>{emoji}</Text>
      <Text style={s.emptyTitle}>{title}</Text>
      {!!detail && <Text style={s.emptyDetail}>{detail}</Text>}
    </View>
  );
}

export function Fab({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const s = useStyles(makeStyles);
  return (
    <TouchableOpacity
      style={s.fab}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialIcons name="add" size={28} color="#fff" />
    </TouchableOpacity>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      maxWidth: "100%",
      borderRadius: 20,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
    badgeText: { flexShrink: 1, fontSize: 11, fontWeight: "600" },
    subjectText: { color: c.text },

    track: {
      height: 8,
      borderRadius: 8,
      backgroundColor: c.track,
      overflow: "hidden",
    },
    fill: { height: "100%", borderRadius: 8 },

    label: {
      fontSize: 13,
      fontWeight: "700",
      color: c.muted,
      marginTop: 16,
      marginBottom: 8,
    },
    field: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 13,
      fontSize: 15,
      color: c.text,
      backgroundColor: c.field,
    },
    error: { color: c.danger, fontSize: 12, marginTop: 6 },

    button: {
      flexDirection: "row",
      gap: 8,
      borderRadius: 16,
      paddingVertical: 15,
      paddingHorizontal: 16,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 12,
    },
    buttonText: { fontSize: 15, fontWeight: "700" },
    disabled: { opacity: 0.45 },

    segRow: { flexDirection: "row", gap: 8 },
    seg: {
      flex: 1,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingVertical: 12,
      paddingHorizontal: 4,
      alignItems: "center",
      backgroundColor: c.surface,
    },
    segText: { fontSize: 13, fontWeight: "500", color: c.textSoft },

    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    chipText: { fontSize: 13, fontWeight: "500", color: c.textSoft },
    chipTextOn: { color: c.text, fontWeight: "700" },

    empty: { alignItems: "center", paddingVertical: 32, gap: 8 },
    emptyTitle: { fontSize: 15, fontWeight: "600", color: c.textSoft },
    emptyDetail: {
      fontSize: 13,
      color: c.muted,
      textAlign: "center",
      maxWidth: 280,
    },

    fab: {
      position: "absolute",
      bottom: 24,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.primary,
      alignItems: "center",
      justifyContent: "center",
      elevation: 8,
      shadowColor: c.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 10,
    },
  });
