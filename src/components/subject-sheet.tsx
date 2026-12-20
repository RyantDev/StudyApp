import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

import { Button, Field, Label } from "@/components/ui/kit";
import { Sheet } from "@/components/ui/sheet";
import { nextSubjectColor, SUBJECT_COLORS } from "@/constants/subjects";
import { useStudy } from "@/context/StudyContext";
import { useTheme } from "@/hooks/use-theme";
import type { Subject } from "@/types/home";

interface FormProps {
  /** Materia a editar; sin ella se crea una nueva. */
  subject?: Subject;
  onClose: () => void;
  onDelete?: () => void;
}

export function SubjectSheet({
  visible,
  ...form
}: FormProps & { visible: boolean }) {
  return (
    <Sheet
      visible={visible}
      title={form.subject ? "Editar materia" : "Nueva materia"}
      onClose={form.onClose}
    >
      {visible && <SubjectForm {...form} />}
    </Sheet>
  );
}

function SubjectForm({ subject, onClose, onDelete }: FormProps) {
  const { c } = useTheme();
  const { subjects, addSubject, updateSubject } = useStudy();
  const [name, setName] = useState(subject?.name ?? "");
  const [color, setColor] = useState(
    subject?.color ?? nextSubjectColor(subjects.length),
  );

  return (
    <>
      <Label>Nombre</Label>
      <Field
        value={name}
        onChangeText={setName}
        placeholder="Ej.: Cálculo diferencial"
        accessibilityLabel="Nombre de la materia"
      />
      <Label>Color</Label>
      <View style={styles.palette}>
        {SUBJECT_COLORS.map((option, i) => (
          <TouchableOpacity
            key={option}
            onPress={() => setColor(option)}
            accessibilityRole="radio"
            accessibilityLabel={`Color ${i + 1}`}
            accessibilityState={{ checked: option === color }}
            style={[
              styles.color,
              { backgroundColor: option },
              option === color && { borderWidth: 3, borderColor: c.text },
            ]}
          />
        ))}
      </View>
      <View style={{ height: 8 }} />
      <Button
        label={subject ? "Guardar cambios" : "Crear materia"}
        disabled={!name.trim()}
        onPress={() => {
          if (subject) updateSubject(subject.id, name.trim(), color);
          else addSubject(name.trim(), color);
          onClose();
        }}
      />
      {onDelete && (
        <Button
          label="Eliminar materia"
          icon="delete-outline"
          kind="danger"
          onPress={onDelete}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  palette: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  color: { width: 42, height: 42, borderRadius: 21 },
});
