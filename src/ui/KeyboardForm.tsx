import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { colors } from '../theme/tokens';

/** Schuift het formulier omhoog zodat het toetsenbord de knop niet bedekt. */
export function KeyboardForm({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.zwart } });
