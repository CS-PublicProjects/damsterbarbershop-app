import { StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { HexLight } from '../ui/HexLight';
import { Screen } from '../ui/Screen';

export default function WelcomeScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const { verwijderd } = useLocalSearchParams<{ verwijderd?: string }>();
  if (status === 'signedIn') return <Redirect href="/" />;
  return (
    <Screen scroll={false}>
      <HexLight style={styles.hex} />
      <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.title}>
          Damster Barbershop
        </Text>
        <Text style={styles.text}>
          Boek je afspraak, spaar stempels en krijg aanbiedingen die alleen in de app staan.
        </Text>
        {verwijderd === '1' ? <Text style={styles.notice}>Je account is verwijderd.</Text> : null}
        <Button title="Inloggen met e-mail" onPress={() => router.push('/inloggen')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hex: { top: 0, right: 0 },
  body: { marginTop: 180, gap: 16 },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 40, lineHeight: 46 },
  notice: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 17, lineHeight: 25 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 17, lineHeight: 25 },
});
