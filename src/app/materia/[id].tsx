import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SubjectSheet } from "@/components/subject-sheet";
import { TaskCard } from "@/components/task-card";
import {
  Button,
  Empty,
  ErrorText,
  Field,
  Label,
  ProgressBar,
} from "@/components/ui/kit";
import { Sheet } from "@/components/ui/sheet";
import type { Theme } from "@/constants/theme";
import { useStudy } from "@/context/StudyContext";
import { useTaskSheet } from "@/context/TaskSheetContext";
import { useStyles, useTheme } from "@/hooks/use-theme";
import { confirmDelete } from "@/lib/confirm";
import { formatScore, gradeSummary, parseNumber } from "@/lib/grades";
import { sortTasks } from "@/lib/stats";
import { newId } from "@/lib/studyData";
import type { Grade } from "@/types/home";

export default function MateriaScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { subjects, tasks, classes, grades, settings, loading, deleteSubject } =
    useStudy();
  const { newTask } = useTaskSheet();
  const [editing, setEditing] = useState(false);
  const [grade, setGrade] = useState<Grade | "new" | null>(null);

  const subject = subjects.find((x) => x.id === id);
  if (!subject) {
    return (
      <View style={s.missing}>
        {!loading && <Empty emoji="🔎" title="Esta materia ya no existe" />}
      </View>
    );
  }

  const ownTasks = sortTasks(tasks.filter((t) => t.subject.id === id));
  const ownGrades = grades.filter((g) => g.subjectId === id);
  const ownClasses = classes.filter((x) => x.subjectId === id);
  const summary = gradeSummary(ownGrades, settings.gradePass);

  function remove() {
    const parts = [
      [ownTasks.length, "tarea", "tareas"],
      [ownClasses.length, "clase", "clases"],
      [ownGrades.length, "nota", "notas"],
    ]
      .filter(([n]) => Number(n) > 0)
      .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
    confirmDelete(
      `¿Eliminar "${subject?.name}"?`,
      parts.length > 0
        ? `También se eliminará: ${parts.join(", ")}.`
        : "No tiene tareas, clases ni notas.",
      () => {
        setEditing(false);
        deleteSubject(id);
        router.dismissTo("/materias");
      },
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: subject.name,
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setEditing(true)}
              hitSlop={12}
              style={{ paddingHorizontal: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Editar materia"
            >
              <MaterialIcons name="edit" size={22} color={c.primaryText} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.box}>
          <View style={s.between}>
            <View>
              <Text style={s.muted}>Promedio actual</Text>
              <Text style={s.average}>
                {summary.average === null ? "—" : formatScore(summary.average)}
                <Text style={s.scale}> / {settings.gradeMax}</Text>
              </Text>
            </View>
            <Text style={s.muted}>
              {formatScore(summary.weight)} % calificado
            </Text>
          </View>
          <ProgressBar pct={summary.weight} color={subject.color} />
          <Text style={s.needed}>
            {neededText(summary, settings.gradePass, settings.gradeMax)}
          </Text>
        </View>

        <View style={s.between}>
          <Text style={s.heading}>Notas</Text>
          <TextAction label="+ Agregar nota" onPress={() => setGrade("new")} />
        </View>
        {ownGrades.length === 0 ? (
          <Text style={s.muted}>Todavía no has registrado notas.</Text>
        ) : (
          ownGrades.map((g) => (
            <TouchableOpacity
              key={g.id}
              style={s.grade}
              onPress={() => setGrade(g)}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <Text style={s.gradeName}>{g.name}</Text>
                <Text style={s.muted}>Vale {formatScore(g.weight)} %</Text>
              </View>
              <Text
                style={[
                  s.score,
                  { color: g.score >= settings.gradePass ? c.ok : c.danger },
                ]}
              >
                {formatScore(g.score)}
              </Text>
            </TouchableOpacity>
          ))
        )}

        <View style={[s.between, { marginTop: 16 }]}>
          <Text style={s.heading}>Tareas</Text>
          <TextAction
            label="+ Agregar tarea"
            onPress={() => newTask({ subjectId: id })}
          />
        </View>
        {ownTasks.length === 0 ? (
          <Text style={s.muted}>No hay tareas de esta materia.</Text>
        ) : (
          ownTasks.map((t) => <TaskCard key={t.id} task={t} />)
        )}
      </ScrollView>

      <SubjectSheet
        visible={editing}
        subject={subject}
        onClose={() => setEditing(false)}
        onDelete={remove}
      />
      <Sheet
        visible={grade !== null}
        title={grade === "new" ? "Nueva nota" : "Editar nota"}
        onClose={() => setGrade(null)}
      >
        {grade !== null && (
          <GradeForm
            grade={grade === "new" ? undefined : grade}
            subjectId={id}
            others={ownGrades.filter(
              (g) => grade === "new" || g.id !== grade.id,
            )}
            onDone={() => setGrade(null)}
          />
        )}
      </Sheet>
    </>
  );
}

function neededText(
  { average, weight, needed }: ReturnType<typeof gradeSummary>,
  pass: number,
  max: number,
): string {
  if (average === null) {
    return `Registra tus notas y verás cuánto necesitas para aprobar con ${formatScore(pass)}.`;
  }
  if (needed === null) {
    return average >= pass
      ? "Materia aprobada. ¡Felicitaciones!"
      : "Con todo calificado, no alcanza para aprobar.";
  }
  const left = formatScore(100 - weight);
  if (needed === 0) return "Ya tienes los puntos para aprobar.";
  if (needed > max) {
    return `Con el ${left} % que falta ya no alcanza para aprobar.`;
  }
  // Hacia arriba: con la nota mostrada siempre debe alcanzar.
  const shown = Math.ceil(needed * 100 - 1e-6) / 100;
  return `Necesitas promediar ${formatScore(shown)} en el ${left} % que falta para aprobar.`;
}

function TextAction({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const s = useStyles(makeStyles);
  return (
    <TouchableOpacity onPress={onPress} hitSlop={10} accessibilityRole="button">
      <Text style={s.action}>{label}</Text>
    </TouchableOpacity>
  );
}

function GradeForm({
  grade,
  subjectId,
  others,
  onDone,
}: {
  grade?: Grade;
  subjectId: string;
  others: Grade[];
  onDone: () => void;
}) {
  const { saveGrade, deleteGrade, settings } = useStudy();
  const free = 100 - others.reduce((sum, g) => sum + g.weight, 0);
  const [id] = useState(() => grade?.id ?? newId("grd"));
  const [name, setName] = useState(grade?.name ?? "");
  const [score, setScore] = useState(grade ? formatScore(grade.score) : "");
  const [weight, setWeight] = useState(grade ? formatScore(grade.weight) : "");

  const scoreValue = parseNumber(score);
  const weightValue = parseNumber(weight);
  const scoreOk = scoreValue !== null && scoreValue <= settings.gradeMax;
  const weightOk =
    weightValue !== null && weightValue > 0 && weightValue <= free;

  return (
    <>
      <Label>Nombre</Label>
      <Field
        value={name}
        onChangeText={setName}
        placeholder="Ej.: Primer parcial"
        accessibilityLabel="Nombre de la nota"
      />
      <Label>Nota (de 0 a {settings.gradeMax})</Label>
      <Field
        value={score}
        invalid={!!score && !scoreOk}
        onChangeText={setScore}
        keyboardType="decimal-pad"
        placeholder={formatScore(settings.gradeMax * 0.8)}
        accessibilityLabel="Nota obtenida"
      />
      {!!score && !scoreOk && (
        <ErrorText>Escribe un número entre 0 y {settings.gradeMax}.</ErrorText>
      )}
      <Label>Porcentaje de la nota final</Label>
      <Field
        value={weight}
        invalid={!!weight && !weightOk}
        onChangeText={setWeight}
        keyboardType="decimal-pad"
        placeholder="25"
        accessibilityLabel="Porcentaje"
      />
      {free <= 0 ? (
        <ErrorText>Las notas registradas ya suman 100 %.</ErrorText>
      ) : (
        !!weight &&
        !weightOk && (
          <ErrorText>
            Escribe un porcentaje mayor que 0 y hasta {formatScore(free)} (lo
            que queda libre).
          </ErrorText>
        )
      )}

      <View style={{ height: 8 }} />
      <Button
        label={grade ? "Guardar cambios" : "Agregar nota"}
        disabled={!name.trim() || !scoreOk || !weightOk}
        onPress={() => {
          if (scoreValue === null || weightValue === null) return;
          saveGrade({
            id,
            subjectId,
            name: name.trim(),
            score: scoreValue,
            weight: weightValue,
          });
          onDone();
        }}
      />
      {grade && (
        <Button
          label="Eliminar nota"
          icon="delete-outline"
          kind="danger"
          onPress={() =>
            confirmDelete(
              `¿Eliminar "${grade.name}"?`,
              "No se puede deshacer.",
              () => {
                deleteGrade(grade.id);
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
    missing: { flex: 1, justifyContent: "center" },
    scroll: {
      padding: 16,
      paddingBottom: 48,
      gap: 10,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
    },
    box: {
      gap: 12,
      padding: 18,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      marginBottom: 12,
    },
    between: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    average: { fontSize: 34, fontWeight: "800", color: c.text },
    scale: { fontSize: 16, fontWeight: "500", color: c.muted },
    muted: { fontSize: 13, color: c.muted },
    needed: { fontSize: 14, lineHeight: 20, color: c.textSoft },
    heading: { fontSize: 18, fontWeight: "700", color: c.text },
    action: { fontSize: 14, fontWeight: "700", color: c.primaryText },
    grade: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    gradeName: { fontSize: 15, fontWeight: "600", color: c.text },
    score: { fontSize: 20, fontWeight: "800" },
  });
