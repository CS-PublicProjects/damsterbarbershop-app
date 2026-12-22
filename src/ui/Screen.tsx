import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme/tokens';

type Props = {
  title?: string;
  /** Tekst van de terugknop boven de titel (gepushte schermen); zonder: geen terugknop. */
  back?: string;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  children?: ReactNode;
};

function BackLink({ label }: { label: string }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Terug naar ${label}`}
      hitSlop={8}
      onPress={() => router.back()}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={20} color={colors.licht} />
      <Text style={styles.backText}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ title, back, scroll = true, refreshing, onRefresh, children }: Props) {
  const backLink = back ? <BackLink label={back} /> : null;
  const header = title ? (
    <Text accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
  ) : null;
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          testID="screen-scroll"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.licht} />
            ) : undefined
          }
        >
          {backLink}
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={styles.content}>
          {backLink}
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.zwart },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' },
  backText: { color: colors.licht, fontFamily: fonts.tekst, fontSize: 17 },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 32, lineHeight: 38 },
});
