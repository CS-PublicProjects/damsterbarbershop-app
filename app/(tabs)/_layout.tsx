import type { ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { colors, fonts } from '../../src/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

function TabIcon({ name, color, size }: { name: IconName; color: string; size: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

const icon = (name: IconName) => {
  const render = ({ color, size }: { color: ColorValue; size: number }) => (
    <TabIcon name={name} color={typeof color === 'string' ? color : colors.licht} size={size} />
  );
  return render;
};

export default function TabsLayout() {
  const { status } = useAuth();
  if (status === 'signedOut') return <Redirect href="/welkom" />;
  if (status === 'loading') return null;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.licht,
        tabBarInactiveTintColor: colors.gedempt,
        tabBarStyle: { backgroundColor: colors.zwart, borderTopColor: colors.lijn },
        tabBarLabelStyle: { fontFamily: fonts.tekstVet },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Vandaag', tabBarButtonTestID: 'tab-index', tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="boeken" options={{ title: 'Boeken', tabBarButtonTestID: 'tab-boeken', tabBarIcon: icon('cut-outline') }} />
      <Tabs.Screen name="afspraken" options={{ title: 'Afspraken', tabBarButtonTestID: 'tab-afspraken', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="kaart" options={{ title: 'Kaart & meer', tabBarButtonTestID: 'tab-kaart', tabBarIcon: icon('qr-code-outline') }} />
    </Tabs>
  );
}
