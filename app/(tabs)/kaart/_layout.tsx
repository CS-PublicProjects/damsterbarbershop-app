import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/tokens';

// Geen native kop: titel en terugknop staan in het scherm zelf, zoals bij de andere tabs.
export default function KaartLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.zwart } }} />;
}
