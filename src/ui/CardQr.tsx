import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type Props = { payload: string; size?: number };

const QUIET_ZONE = 16;

/** Zwarte modules op wit met een witte rand, zodat de scanner aan de balie de code goed leest. */
export function CardQr({ payload, size = 220 }: Props) {
  return (
    <View accessible accessibilityLabel="QR-code voor inchecken" style={styles.box}>
      <QRCode value={payload} size={size} ecl="M" color="#000000" backgroundColor="#ffffff" />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'center', backgroundColor: '#ffffff', padding: QUIET_ZONE },
});
