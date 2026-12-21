import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme/tokens';

type Props = {
  title?: string;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  children?: ReactNode;
};

export function Screen({ title, scroll = true, refreshing, onRefresh, children }: Props) {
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
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={styles.content}>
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
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 32, lineHeight: 38 },
});
