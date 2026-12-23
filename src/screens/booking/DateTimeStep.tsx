import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Offer } from '../../api/types';
import { formatDateChip, formatTime } from '../../lib/format';
import { slotHasOffer } from '../../lib/offers';
import { colors, fonts } from '../../theme/tokens';
import { Chip } from '../../ui/Chip';
import { ErrorText } from '../../ui/ErrorText';

type Props = {
  dates: string[] | undefined;
  datesError?: unknown;
  slots: string[] | undefined;
  date: string | null;
  time: string | null;
  taskIds: number[];
  employeeId: number | null;
  offers: Offer[];
  now: string;
  /** Bijvoorbeeld de melding dat de gekozen tijd net vergeven is. */
  error?: unknown;
  onDate: (date: string) => void;
  onTime: (time: string) => void;
};

export function DateTimeStep(p: Props) {
  const slots = p.slots ? [...p.slots].sort() : undefined;
  return (
    <View style={styles.root}>
      <ErrorText error={p.error} />
      {p.dates && p.dates.length === 0 ? (
        <Text style={styles.text}>Geen beschikbare dagen. Kies een andere kapper of dienst.</Text>
      ) : null}
      <ErrorText error={p.datesError} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
        {(p.dates ?? []).map((d) => (
          <Chip key={d} label={formatDateChip(d)} selected={p.date === d} onPress={() => p.onDate(d)} />
        ))}
      </ScrollView>
      {p.date && slots && slots.length === 0 ? (
        <Text style={styles.text}>Geen tijden meer vrij op deze dag.</Text>
      ) : null}
      <View style={styles.slots}>
        {(slots ?? []).map((slot) => {
          const offer = slotHasOffer(p.taskIds, p.employeeId, `${p.date}T${slot}`, p.offers, p.now);
          return (
            <View key={slot} testID={`slot-${slot}`} style={styles.slot}>
              <Chip label={formatTime(slot)} selected={p.time === slot} onPress={() => p.onTime(slot)} />
              {offer ? <Text style={styles.offer}>Aanbieding</Text> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  dates: { gap: 8 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { alignItems: 'center', gap: 2 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16 },
  offer: { color: colors.gloed, fontFamily: fonts.tekstVet, fontSize: 12 },
});
