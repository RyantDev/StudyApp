import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles } from "@/hooks/use-theme";
import type { ClassSession } from "@/types/home";

export function ClassRow({
  item,
  onPress,
}: {
  item: ClassSession;
  onPress: () => void;
}) {
  const s = useStyles(makeStyles);
  const subject = useStudy().subjects.find((x) => x.id === item.subjectId);
  if (!subject) return null;
  return (
    <TouchableOpacity
      style={s.row}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      <View>
        <Text style={s.start}>{item.start}</Text>
        <Text style={s.end}>{item.end}</Text>
      </View>
      <View style={[s.line, { backgroundColor: subject.color }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.name}>{subject.name}</Text>
        {!!item.room && <Text style={s.room}>{item.room}</Text>}
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    start: {
      fontSize: 15,
      fontWeight: "700",
      color: c.text,
      fontVariant: ["tabular-nums"],
    },
    end: { fontSize: 13, color: c.muted, fontVariant: ["tabular-nums"] },
    line: { width: 4, alignSelf: "stretch", borderRadius: 2 },
    name: { fontSize: 15, fontWeight: "600", color: c.text },
    room: { fontSize: 13, color: c.muted, marginTop: 2 },
  });
