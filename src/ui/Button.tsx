import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '../theme/tokens';

type Props = {
  variant?: 'licht' | 'lijn' | 'tekst';
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ variant = 'licht', title, onPress, disabled, loading, testID, style }: Props) {
  const inactive = !!disabled || !!loading;
  const textColor = variant === 'licht' ? colors.zwart : colors.licht;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'licht' && styles.licht,
        variant === 'lijn' && styles.lijn,
        variant === 'tekst' && styles.tekst,
        inactive && styles.inactive,
        pressed && !inactive && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator testID="button-spinner" color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: radius,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  licht: {
    backgroundColor: colors.licht,
    ...Platform.select({
      ios: { shadowColor: colors.gloed, shadowRadius: 14, shadowOpacity: 0.28, shadowOffset: { width: 0, height: 0 } },
      default: {},
    }),
  },
  lijn: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  tekst: { backgroundColor: 'transparent' },
  inactive: { opacity: 0.6 },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.tekstVet, fontSize: 16 },
});
