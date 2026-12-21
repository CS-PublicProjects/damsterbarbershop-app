import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius } from '../theme/tokens';

type Props = { label: string; selected?: boolean; onPress: () => void; testID?: string };

export function Chip({ label, selected = false, onPress, testID }: Props) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.lijn,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.licht, borderColor: colors.licht },
  label: { color: colors.zacht, fontFamily: fonts.tekst, fontSize: 15 },
  labelSelected: { color: colors.zwart, fontFamily: fonts.tekstVet },
});
