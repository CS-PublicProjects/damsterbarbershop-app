import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useApi } from '../api/ApiProvider';
import { useMe } from '../api/hooks';
import { qk } from '../api/queryKeys';
import { setOnboarded } from '../auth/sessionStore';
import { usePush } from '../push/PushProvider';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { Screen } from '../ui/Screen';

const PROMOTIONS_LABEL = 'Ook aanbiedingen en winacties ontvangen (hooguit één per dag)';

export default function NotificationsPermissionScreen() {
  const api = useApi();
  const push = usePush();
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useMe();
  const [promotions, setPromotions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function enable() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const permission = await push.requestPermission();
      const granted = permission === 'granted';
      if (granted) await push.register(api);
      if (granted && promotions) {
        const customer = me.data ?? (await api.getMe());
        const updated = await api.updateMe({
          name: customer.name ?? '',
          phone_number: customer.phone_number ?? '',
          notifications: { ...customer.notifications, promotions: true },
        });
        queryClient.setQueryData(qk.me, updated);
      }
      await setOnboarded(true);
      router.replace('/');
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function skip() {
    await setOnboarded(true);
    router.replace('/');
  }

  return (
    <Screen title="Meldingen">
      <Text style={styles.text}>
        We sturen je een herinnering voor je afspraak, en een bericht als de kapper uitloopt.
      </Text>
      <View style={styles.row}>
        <Text style={[styles.text, styles.rowText]}>{PROMOTIONS_LABEL}</Text>
        <Switch
          accessibilityLabel={PROMOTIONS_LABEL}
          value={promotions}
          onValueChange={setPromotions}
          trackColor={{ false: colors.lijn, true: colors.gloed }}
          thumbColor={colors.licht}
        />
      </View>
      <ErrorText error={error} />
      <Button title="Meldingen aanzetten" onPress={() => void enable()} loading={busy} />
      <Button variant="tekst" title="Niet nu" onPress={() => void skip()} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  rowText: { flex: 1 },
});
