import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Offer } from '../../api/types';
import { offerHint } from '../../lib/offers';
import type { ServiceGroup } from '../../lib/services';
import { colors, fonts } from '../../theme/tokens';
import { Card } from '../../ui/Card';
import { Price } from '../../ui/Price';

type Props = {
  groups: ServiceGroup[];
  selected: number[];
  employeeId: number | null;
  offers: Offer[];
  now: string;
  onToggle: (taskId: number) => void;
};

export function ServiceStep({ groups, selected, employeeId, offers, now, onToggle }: Props) {
  return (
    <View style={styles.groups}>
      {groups.map((g) => (
        <View key={g.id} style={styles.group}>
          <Text style={styles.groupName}>{g.name}</Text>
          {g.services.map((s) => {
            const on = selected.includes(s.id);
            const hint = offerHint(s.id, employeeId, offers, now, s.priceInCents);
            return (
              <Pressable
                key={s.id}
                testID={`service-${s.id}`}
                accessibilityRole="button"
                accessibilityLabel={s.name}
                accessibilityHint={hint ?? undefined}
                accessibilityState={{ selected: on }}
                onPress={() => onToggle(s.id)}
              >
                <Card style={[styles.card, on && styles.selected]}>
                  <View style={styles.main}>
                    <Text style={styles.name}>{s.name}</Text>
                    <Text style={styles.caption}>{s.durationMinutes} min</Text>
                    {hint ? <Text style={styles.hint}>{hint}</Text> : null}
                  </View>
                  <Price cents={s.priceInCents} />
                  <Ionicons
                    name={on ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={on ? colors.licht : colors.gedempt}
                  />
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 20 },
  group: { gap: 10 },
  groupName: {
    color: colors.gedempt,
    fontFamily: fonts.tekstVet,
    fontSize: 14,
    textTransform: 'uppercase',
  },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  selected: {
    borderColor: colors.licht,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  main: { flex: 1, gap: 2 },
  name: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 17 },
  caption: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 14 },
  hint: { color: colors.gloed, fontFamily: fonts.tekst, fontSize: 14 },
});
