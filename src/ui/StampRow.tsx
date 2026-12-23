import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors } from '../theme/tokens';

const MAX_SIZE = 36;
const GAP = 6;

// Zeshoek in een viewBox van 36: de grootte schaalt mee met de beschikbare breedte.
const VIEW = 36;
const R = 17;
const POINTS = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 90);
  return `${(VIEW / 2 + R * Math.cos(a)).toFixed(1)},${(VIEW / 2 + R * Math.sin(a)).toFixed(1)}`;
}).join(' ');

/** Een rij zeshoeken: `stamps` gevuld, de rest leeg. */
export function StampRow({ stamps, required }: { stamps: number; required: number }) {
  const [width, setWidth] = useState(0);
  // Alle stempels op een rij: kleiner maken als de breedte te krap is.
  const size = width > 0 ? Math.min(MAX_SIZE, Math.floor((width - GAP * (required - 1)) / required)) : MAX_SIZE;
  return (
    <View
      accessible
      accessibilityLabel={`${stamps} van ${required} stempels`}
      style={styles.row}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {Array.from({ length: required }, (_, i) => {
        const filled = i < stamps;
        return (
          <Svg
            key={i}
            testID={filled ? 'stamp-filled' : 'stamp-empty'}
            width={size}
            height={size}
            viewBox={`0 0 ${VIEW} ${VIEW}`}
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

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'nowrap', gap: GAP, justifyContent: 'center' } });
