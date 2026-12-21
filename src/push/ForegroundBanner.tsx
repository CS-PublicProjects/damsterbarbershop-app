import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../theme/tokens';
import type { PushMessage } from './push';

type Props = { message: PushMessage | null; onPress(): void };

/** Eigen melding bovenin beeld als de app open is; het systeem toont dan niets. */
export function ForegroundBanner({ message, onPress }: Props) {
  if (!message) return null;
  return (
    <SafeAreaView edges={['top']} style={styles.wrap} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[message.title, message.body].filter(Boolean).join('. ')}
        onPress={onPress}
        style={styles.card}
      >
        <View>
          {message.title ? <Text style={styles.title}>{message.title}</Text> : null}
          {message.body ? <Text style={styles.body}>{message.body}</Text> : null}
        </View>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 8 },
  card: {
    borderWidth: 1,
    borderColor: colors.lijn,
    borderRadius: radius,
    backgroundColor: colors.zwart,
    padding: 16,
    gap: 4,
  },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 20, lineHeight: 24 },
  body: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 21 },
});
