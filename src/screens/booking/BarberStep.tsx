import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { InfoEmployee } from '../../api/types';
import { colors, fonts } from '../../theme/tokens';
import { Card } from '../../ui/Card';

export function employeeName(e: InfoEmployee): string {
  return `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim();
}

function Avatar({ employee }: { employee: InfoEmployee }) {
  if (employee.avatar && employee.avatar_type) {
    return (
      <Image
        testID={`avatar-${employee.id}`}
        accessibilityIgnoresInvertColors
        source={{
          uri: `data:${employee.avatar_type};base64,${employee.avatar}`,
        }}
        style={styles.avatar}
      />
    );
  }
  return (
    <View testID={`avatar-icon-${employee.id}`}>
      <Ionicons name="person-circle-outline" size={48} color={colors.gedempt} />
    </View>
  );
}

type Props = {
  employees: InfoEmployee[];
  /** `undefined`: nog niet gekozen; `null`: geen voorkeur. */
  selected: number | null | undefined;
  onSelect: (employeeId: number | null) => void;
};

export function BarberStep({ employees, selected, onSelect }: Props) {
  return (
    <View style={styles.list}>
      {employees.map((e) => (
        <Pressable
          key={e.id}
          accessibilityRole="button"
          accessibilityLabel={employeeName(e)}
          accessibilityState={{ selected: selected === e.id }}
          onPress={() => onSelect(e.id ?? null)}
        >
          <Card style={[styles.card, selected === e.id && styles.selected]}>
            <Avatar employee={e} />
            <Text style={styles.name}>{employeeName(e)}</Text>
          </Card>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Geen voorkeur"
        accessibilityState={{ selected: selected === null }}
        onPress={() => onSelect(null)}
      >
        <Card style={[styles.card, selected === null && styles.selected]}>
          <Ionicons name="people-outline" size={48} color={colors.gedempt} />
          <View>
            <Text style={styles.name}>Geen voorkeur</Text>
            <Text style={styles.caption}>Alle beschikbare tijden</Text>
          </View>
        </Card>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  selected: {
    borderColor: colors.licht,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  name: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 18 },
  caption: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 14 },
});
