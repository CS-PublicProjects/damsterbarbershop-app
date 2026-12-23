import { StyleSheet, Text } from 'react-native';
import { ApiError, GENERIC_DETAIL } from '../api/errors';
import { colors, fonts } from '../theme/tokens';

export function ErrorText({ error }: { error?: unknown }) {
  if (error == null) return null;
  const message = error instanceof ApiError ? error.detail : GENERIC_DETAIL;
  return (
    <Text accessibilityRole="alert" style={styles.text}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.fout, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 21 },
});
