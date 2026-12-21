import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors } from '../theme/tokens';

const SIZE = 36;
const R = 17;

const POINTS = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 90);
  return `${(SIZE / 2 + R * Math.cos(a)).toFixed(1)},${(SIZE / 2 + R * Math.sin(a)).toFixed(1)}`;
}).join(' ');

/** Een rij zeshoeken: `stamps` gevuld, de rest leeg. */
export function StampRow({ stamps, required }: { stamps: number; required: number }) {
  return (
    <View accessible accessibilityLabel={`${stamps} van ${required} stempels`} style={styles.row}>
      {Array.from({ length: required }, (_, i) => {
        const filled = i < stamps;
        return (
          <Svg
            key={i}
            testID={filled ? 'stamp-filled' : 'stamp-empty'}
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
          >
            <Polygon
              points={POINTS}
              fill={filled ? colors.licht : 'none'}
              stroke={filled ? colors.licht : colors.gedempt}
              strokeWidth={1.5}
            />
          </Svg>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' } });
