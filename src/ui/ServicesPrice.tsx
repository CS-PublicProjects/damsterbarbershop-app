import { StyleSheet, Text } from 'react-native';
import type { AppAppointment } from '../api/types';
import { colors, fonts } from '../theme/tokens';
import { Price } from './Price';

/** De diensten van een afspraak als één regel, met de prijs en eventueel de normale prijs. */
export function ServicesPrice({ appointment: a }: { appointment: AppAppointment }) {
  const regular = a.services.reduce((sum, s) => sum + (s.regular_price_in_cents ?? s.price_in_cents), 0);
  return (
    <>
      <Text style={styles.strong}>{a.services.map((s) => s.name).join(' + ')}</Text>
      <Price cents={a.total_price_in_cents} regularCents={regular > a.total_price_in_cents ? regular : null} />
    </>
  );
}

const styles = StyleSheet.create({
  strong: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 16, lineHeight: 22 },
});
