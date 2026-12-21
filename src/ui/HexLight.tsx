import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors } from '../theme/tokens';

// Zeshoeken (vlak, punt omhoog) op een hexagonaal raster, als lichtmotief van de site.
const R = 40;
const W = Math.sqrt(3) * R;

function hex(cx: number, cy: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + R * Math.cos(a)).toFixed(1)},${(cy + R * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

const CELLS: [number, number][] = [
  [W * 0.5, 50],
  [W * 1.5, 50],
  [W, 50 + R * 1.5],
  [W * 2, 50 + R * 1.5],
  [W * 1.5, 50 + R * 3],
];

export function HexLight({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Svg
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      width={W * 2.5}
      height={50 + R * 4}
      viewBox={`0 0 ${W * 2.5} ${50 + R * 4}`}
      style={[styles.svg, style]}
    >
      {CELLS.map(([cx, cy], i) => (
        <Polygon
          key={i}
          points={hex(cx, cy)}
          fill="none"
          stroke={colors.gloed}
          strokeOpacity={i === 2 ? 0.28 : 0.12}
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({ svg: { position: 'absolute' } });
