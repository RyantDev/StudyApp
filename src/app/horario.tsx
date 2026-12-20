import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ClassRow } from "@/components/class-row";
import {
  Button,
  Empty,
  ErrorText,
  Fab,
  Field,
  Label,
  SubjectChips,
} from "@/components/ui/kit";
import { Sheet } from "@/components/ui/sheet";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useStyles } from "@/hooks/use-theme";
import { confirmDelete } from "@/lib/confirm";
import {
  classesForDay,
  findOverlap,
  parseTime,
  weekdayIndex,
  WEEKDAYS,
} from "@/lib/schedule";
import { newId } from "@/lib/studyData";
import type { ClassSession } from "@/types/home";

export default function HorarioScreen() {
  const s = useStyles(makeStyles);
  const { classes, subjects } = useStudy();
  const [day, setDay] = useState(() => weekdayIndex(new Date()));
  const [editing, setEditing] = useState<ClassSession | "new" | null>(null);
  const list = classesForDay(classes, day);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.days}>
        {WEEKDAYS.map((name, i) => (
          <TouchableOpacity
            key={name}
            onPress={() => setDay(i)}
            accessibilityRole="tab"
            accessibilityLabel={name}
            accessibilityState={{ selected: i === day }}
            style={[s.day, i === day && s.dayOn]}
          >
            <Text style={[s.dayText, i === day && s.dayTextOn]}>
              {name.slice(0, 2)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>{WEEKDAYS[day]}</Text>
        {list.length === 0 ? (
          <Empty
            emoji="🗓️"
            title="Sin clases este día"
            detail={
              subjects.length === 0
                ? "Crea primero una materia en la pestaña Materias."
                : "Agrega una con el botón +."
            }
          />
        ) : (
          list.map((item) => (
            <ClassRow
              key={item.id}
              item={item}
              onPress={() => setEditing(item)}
            />
          ))
        )}
      </ScrollView>

      {subjects.length > 0 && (
        <Fab label="Agregar clase" onPress={() => setEditing("new")} />
      )}

      <Sheet
        visible={editing !== null}
        title={editing === "new" ? "Nueva clase" : "Editar clase"}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <ClassForm
            item={editing === "new" ? undefined : editing}
            day={day}
            onDone={(savedDay) => {
              if (savedDay !== undefined) setDay(savedDay);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
    </View>
  );
}

function ClassForm({
  item,
  day: initialDay,
  onDone,
}: {
  item?: ClassSession;
  day: number;
  onDone: (day?: number) => void;
}) {
  const s = useStyles(makeStyles);
  const { classes, subjects, saveClass, deleteClass } = useStudy();
  const [id] = useState(() => item?.id ?? newId("cls"));
  const [subjectId, setSubjectId] = useState(
    item?.subjectId ?? subjects[0].id,
  );
  const [day, setDay] = useState(item?.day ?? initialDay);
  const [start, setStart] = useState(item?.start ?? "07:00");
  const [end, setEnd] = useState(item?.end ?? "09:00");
  const [room, setRoom] = useState(item?.room ?? "");

  const from = parseTime(start);
  const to = parseTime(end);
  const wrongOrder = from !== null && to !== null && from >= to;
  const draft =
    from && to && !wrongOrder
      ? { id, subjectId, day, start: from, end: to, room: room.trim() }
      : null;
  const overlap = draft && findOverlap(classes, draft);
  const overlapName =
    overlap && subjects.find((x) => x.id === overlap.subjectId)?.name;

  return (
    <>
      <Label>Materia</Label>
      <SubjectChips
        subjects={subjects}
        value={subjectId}
        onChange={(value) => value && setSubjectId(value)}
      />

      <Label>Día</Label>
      <View style={s.formDays}>
        {WEEKDAYS.map((name, i) => (
          <TouchableOpacity
            key={name}
            onPress={() => setDay(i)}
            accessibilityRole="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: i === day }}
            style={[s.day, i === day && s.dayOn]}
          >
            <Text style={[s.dayText, i === day && s.dayTextOn]}>
              {name.slice(0, 2)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.times}>
        <View style={{ flex: 1 }}>
          <Label>Empieza</Label>
          <Field
            value={start}
            invalid={from === null || wrongOrder}
            onChangeText={setStart}
            placeholder="07:00"
            maxLength={5}
            accessibilityLabel="Hora de inicio"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Termina</Label>
          <Field
            value={end}
            invalid={to === null || wrongOrder}
            onChangeText={setEnd}
            placeholder="09:00"
            maxLength={5}
            accessibilityLabel="Hora de fin"
          />
        </View>
      </View>
      {(from === null || to === null) && (
        <ErrorText>Usa el formato de 24 horas, por ejemplo 14:30.</ErrorText>
      )}
      {wrongOrder && (
        <ErrorText>La clase debe terminar después de empezar.</ErrorText>
      )}
      {overlap && (
        <ErrorText>
          Se cruza con {overlapName} ({overlap.start}–{overlap.end}). Puedes
          guardarla igual.
        </ErrorText>
      )}

      <Label>Salón (opcional)</Label>
      <Field
        value={room}
        onChangeText={setRoom}
        placeholder="Ej.: Bloque B, 204"
        accessibilityLabel="Salón"
      />

      <View style={{ height: 8 }} />
      <Button
        label={item ? "Guardar cambios" : "Agregar clase"}
        disabled={!draft}
        onPress={() => {
          if (!draft) return;
          saveClass(draft);
          onDone(day);
        }}
      />
      {item && (
        <Button
          label="Eliminar clase"
          icon="delete-outline"
          kind="danger"
          onPress={() =>
            confirmDelete(
              "¿Eliminar esta clase?",
              `${WEEKDAYS[item.day]}, ${item.start}–${item.end}.`,
              () => {
                deleteClass(item.id);
                onDone();
              },
            )
          }
        />
      )}
    </>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    days: { flexDirection: "row", gap: 6, padding: 16, paddingBottom: 8 },
    formDays: { flexDirection: "row", gap: 6 },
    day: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 11,
      borderRadius: 12,
      backgroundColor: c.track,
    },
    dayOn: { backgroundColor: c.primary },
    dayText: { fontSize: 13, fontWeight: "600", color: c.textSoft },
    dayTextOn: { color: "#fff" },
    scroll: { padding: 16, paddingBottom: 100, gap: 10 },
    title: { fontSize: 20, fontWeight: "700", color: c.text, marginBottom: 4 },
    times: { flexDirection: "row", gap: 12 },
  });
