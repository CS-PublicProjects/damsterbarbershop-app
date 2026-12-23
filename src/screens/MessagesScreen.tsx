import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useMessages } from '../api/hooks';
import { formatDayDate } from '../lib/format';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ErrorText } from '../ui/ErrorText';
import { BACK_TO_CARD, Screen } from '../ui/Screen';

export default function MessagesScreen() {
  const router = useRouter();
  const messages = useMessages();

  return (
    <Screen
      title="Berichten"
      back={BACK_TO_CARD}
      refreshing={messages.isRefetching}
      onRefresh={() => {
        void messages.refetch();
      }}
    >
      {messages.error ? <ErrorText error={messages.error} /> : null}
      {messages.data?.length === 0 ? <Text style={styles.text}>Nog geen berichten.</Text> : null}
      {messages.data?.map((m) => (
        <Card key={m.id} style={styles.card}>
          <Text testID="message-title" style={styles.title}>
            {m.title}
          </Text>
          <Text style={styles.date}>{formatDayDate(m.sent_at)}</Text>
          <Text style={styles.text}>{m.body}</Text>
          {m.kind === 'OFFER' ? <Button title="Boeken" onPress={() => router.push('/boeken')} /> : null}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8 },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 22 },
  date: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 14 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 22 },
});
