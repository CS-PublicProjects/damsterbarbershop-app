import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PricedLine } from '../../lib/offers';
import { formatDayDate, formatTime } from '../../lib/format';
import { colors, fonts } from '../../theme/tokens';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { ErrorText } from '../../ui/ErrorText';
import { Price } from '../../ui/Price';
import { TextField } from '../../ui/TextField';

type Props = {
  employeeName: string;
  date: string;
  time: string;
  lines: PricedLine[];
  names: string[];
  customerName: string;
  email: string;
  phone: string | null;
  error?: unknown;
  onName: (name: string) => void;
  onAddPhone: () => void;
};

export function ReviewStep(p: Props) {
  const [other, setOther] = useState(false);
  const total = p.lines.reduce((sum, l) => sum + l.priceInCents, 0);
  const regular = p.lines.reduce((sum, l) => sum + (l.regularPriceInCents ?? l.priceInCents), 0);
  return (
    <View style={styles.root}>
      <Card style={styles.card}>
        <Text style={styles.strong}>{p.employeeName}</Text>
        <Text style={styles.text}>
          {formatDayDate(p.date)}, {formatTime(p.time)}
        </Text>
        {p.lines.map((l) => (
          <View key={l.taskId} style={styles.line}>
            <Text style={styles.lineName}>{l.name}</Text>
            <Price cents={l.priceInCents} regularCents={l.regularPriceInCents} />
          </View>
        ))}
        <View style={styles.line}>
          <Text style={styles.strong}>Totaal</Text>
          <Price cents={total} regularCents={regular > total ? regular : null} />
        </View>
      </Card>

      <Text style={styles.heading}>Voor wie?</Text>
      <View style={styles.names}>
        {p.names.map((n) => (
          <Chip
            key={n}
            label={n}
            selected={!other && p.customerName === n}
            onPress={() => {
              setOther(false);
              p.onName(n);
            }}
          />
        ))}
        <Chip
          label="Iemand anders"
          selected={other}
          onPress={() => {
            setOther(true);
            p.onName('');
          }}
        />
      </View>
      {other ? <TextField label="Naam" value={p.customerName} onChangeText={p.onName} autoCapitalize="words" /> : null}

      {p.phone ? (
        <Text style={styles.text}>
          We gebruiken {p.email} en {p.phone} uit je profiel.
        </Text>
      ) : (
        <View style={styles.missing}>
          <Text style={styles.strong}>Vul eerst je telefoonnummer in</Text>
          <Button variant="lijn" title="Telefoonnummer toevoegen" onPress={p.onAddPhone} />
        </View>
      )}
      <ErrorText error={p.error} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  card: { gap: 8 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  lineName: {
    flex: 1,
    color: colors.zacht,
    fontFamily: fonts.tekst,
    fontSize: 16,
  },
  heading: { color: colors.licht, fontFamily: fonts.kop, fontSize: 24 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  text: {
    color: colors.tekst,
    fontFamily: fonts.tekst,
    fontSize: 16,
    lineHeight: 22,
  },
  strong: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 17 },
  missing: { gap: 12 },
});
