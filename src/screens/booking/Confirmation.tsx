import { StyleSheet, Text, View } from 'react-native';
import type { AppAppointment } from '../../api/types';
import { formatDayDate, formatTime } from '../../lib/format';
import { colors, fonts } from '../../theme/tokens';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Price } from '../../ui/Price';

type Props = { appointment: AppAppointment; onDone: () => void };

export function Confirmation({ appointment: a, onDone }: Props) {
  const regular = a.services.reduce((sum, s) => sum + (s.regular_price_in_cents ?? s.price_in_cents), 0);
  return (
    <View style={styles.root}>
      <Text accessibilityRole="header" style={styles.title}>
        Boeking bevestigd!
      </Text>
      <Text style={styles.text}>Je krijgt ook een bevestiging per mail.</Text>
      <Card style={styles.card}>
        <Text style={styles.strong}>{a.employee.name}</Text>
        <Text style={styles.text}>{formatDayDate(a.time)}</Text>
        <Text style={styles.strong}>{formatTime(a.time)}</Text>
        <Price cents={a.total_price_in_cents} regularCents={regular > a.total_price_in_cents ? regular : null} />
      </Card>
      <Button title="Naar Vandaag" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  title: {
    color: colors.licht,
    fontFamily: fonts.kop,
    fontSize: 32,
    lineHeight: 38,
  },
  card: { gap: 6 },
  text: {
    color: colors.tekst,
    fontFamily: fonts.tekst,
    fontSize: 16,
    lineHeight: 22,
  },
  strong: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 17 },
});
