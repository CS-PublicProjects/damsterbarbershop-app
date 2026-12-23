import { Linking, StyleSheet, Text, View } from 'react-native';
import { storeUrl } from '../lib/version';
import { Button } from '../ui/Button';
import { HexLight } from '../ui/HexLight';
import { Screen } from '../ui/Screen';
import { colors, fonts } from '../theme/tokens';

export function UpdateRequiredScreen({ platform }: { platform: 'ios' | 'android' }) {
  const winkel = platform === 'android' ? 'Google Play' : 'de App Store';
  return (
    <Screen scroll={false}>
      <HexLight style={styles.hex} />
      <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.title}>
          Nieuwe versie nodig
        </Text>
        <Text style={styles.text}>{`Deze versie van de app werkt niet meer. Werk de app bij via ${winkel}.`}</Text>
        <Button title="Bijwerken" onPress={() => void Linking.openURL(storeUrl(platform))} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hex: { top: 0, right: 0 },
  body: { marginTop: 160, gap: 16 },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 32, lineHeight: 38 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 24 },
});
