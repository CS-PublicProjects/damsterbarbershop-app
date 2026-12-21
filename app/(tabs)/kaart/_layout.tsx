import { Stack } from 'expo-router';
import { colors, fonts } from '../../../src/theme/tokens';

export default function KaartLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.zwart },
        headerTintColor: colors.licht,
        headerTitleStyle: { fontFamily: fonts.kop, fontSize: 24 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.zwart },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Kaart & meer' }} />
      <Stack.Screen name="berichten" options={{ title: 'Berichten' }} />
      <Stack.Screen name="profiel" options={{ title: 'Profiel' }} />
      <Stack.Screen name="meldingen" options={{ title: 'Meldingen' }} />
    </Stack>
  );
}
