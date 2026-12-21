import { StyleSheet, Text, View } from 'react-native';
import { formatPrice } from '../lib/format';
import { colors, fonts } from '../theme/tokens';

type Props = { cents: number; regularCents?: number | null };

export function Price({ cents, regularCents }: Props) {
  const showRegular = regularCents != null && regularCents !== cents;
  return (
    <View style={styles.row}>
      <Text style={styles.price}>{formatPrice(cents)}</Text>
      {showRegular ? (
        <Text style={styles.regular} accessibilityLabel={`was ${formatPrice(regularCents)}`}>
          {formatPrice(regularCents)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  price: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 16 },
  regular: {
    color: colors.gedempt,
    fontFamily: fonts.tekst,
    fontSize: 14,
    textDecorationLine: 'line-through',
  },
});
