import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius } from '../theme/tokens';

type Props = Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  label: string;
  /** Foutmelding onder het veld. */
  error?: string | null;
  fieldId?: string;
};

export function TextField({ label, error, fieldId, ...input }: Props) {
  return (
    <View testID={fieldId ? `field-${fieldId}` : undefined} style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.gedempt}
        selectionColor={colors.licht}
        style={[styles.input, !!error && styles.inputError]}
        {...input}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 15 },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.lijn,
    borderRadius: radius,
    color: colors.licht,
    fontFamily: fonts.tekst,
    fontSize: 17,
  },
  inputError: { borderColor: colors.fout },
  error: { color: colors.fout, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 21 },
});
