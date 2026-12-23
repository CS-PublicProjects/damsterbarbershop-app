import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme/tokens';

type Props = ViewProps & { style?: StyleProp<ViewStyle> };

export function Card({ style, ...rest }: Props) {
  return <View {...rest} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.lijn,
    borderRadius: radius,
    backgroundColor: colors.zwart,
    padding: 16,
  },
});
