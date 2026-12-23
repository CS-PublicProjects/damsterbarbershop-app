import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { AppState, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { useApi } from '../api/ApiProvider';
import { useMe, useUpdateMe } from '../api/hooks';
import type { NotificationPrefs } from '../api/types';
import { usePush } from '../push/PushProvider';
import type { PushPermission } from '../push/push';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { BACK_TO_CARD, Screen } from '../ui/Screen';

type Flag = keyof NotificationPrefs;

const SWITCHES: { flag: Flag; label: string }[] = [
  { flag: 'reminder', label: 'Herinnering voor je afspraak' },
  { flag: 'loyalty', label: 'Stempels en volle kaart' },
  { flag: 'promotions', label: 'Aanbiedingen en berichten (hooguit één per dag)' },
];

export default function NotificationSettingsScreen() {
  const api = useApi();
  const push = usePush();
  const router = useRouter();
  const me = useMe();
  const update = useUpdateMe();
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [optimistic, setOptimistic] = useState<NotificationPrefs | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [asking, setAsking] = useState(false);

  const refreshPermission = useCallback(() => {
    push.getPermission().then(setPermission, () => setPermission(null));
  }, [push]);

  useEffect(() => {
    refreshPermission();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refreshPermission();
    });
    return () => sub.remove();
  }, [refreshPermission]);

  const data = me.data;
  const prefs = optimistic ?? data?.notifications;
  // Zonder naam en telefoonnummer zou een wijziging lege waarden sturen: eerst het profiel aanvullen.
  const profileIncomplete = !!data && (!data.name?.trim() || !data.phone_number?.trim());
  // Eén opslag tegelijk, zodat antwoorden niet door elkaar lopen.
  const locked = !data || profileIncomplete || update.isPending;

  async function toggle(flag: Flag, value: boolean) {
    if (!data || !data.name || !data.phone_number || update.isPending) return;
    const next = { ...(optimistic ?? data.notifications), [flag]: value };
    setError(null);
    setOptimistic(next);
    try {
      await update.mutateAsync({
        name: data.name,
        phone_number: data.phone_number,
        notifications: next,
      });
    } catch (e) {
      setError(e);
    } finally {
      setOptimistic(null);
    }
  }

  async function enable() {
    if (asking) return;
    setAsking(true);
    setError(null);
    try {
      const result = await push.requestPermission();
      setPermission(result);
      if (result === 'granted') await push.register(api);
    } catch (e) {
      setError(e);
    } finally {
      setAsking(false);
    }
  }

  return (
    <Screen title="Meldingen" back={BACK_TO_CARD}>
      {permission === 'denied' ? (
        <View style={styles.group}>
          <Text style={styles.text}>Meldingen staan uit op je telefoon.</Text>
          <Button variant="lijn" title="Open instellingen" onPress={() => void Linking.openSettings()} />
        </View>
      ) : null}
      {permission === 'undetermined' ? (
        <Button title="Meldingen aanzetten" onPress={() => void enable()} loading={asking} />
      ) : null}
      {me.isError && !data ? <ErrorText error={me.error} /> : null}
      {profileIncomplete ? (
        <View style={styles.group}>
          <Text style={styles.text}>Vul eerst je naam en telefoonnummer in.</Text>
          <Button variant="lijn" title="Naar profiel" onPress={() => router.push('/kaart/profiel')} />
        </View>
      ) : null}
      <View style={styles.group}>
        {SWITCHES.map(({ flag, label }) => (
          <View key={flag} style={styles.row}>
            <Text style={[styles.text, styles.rowText]}>{label}</Text>
            <Switch
              accessibilityLabel={label}
              value={prefs?.[flag] ?? false}
              disabled={locked}
              onValueChange={(v) => void toggle(flag, v)}
              trackColor={{ false: colors.lijn, true: colors.gloed }}
              thumbColor={colors.licht}
            />
          </View>
        ))}
      </View>
      <ErrorText error={error} />
      <Text style={styles.hint}>
        {"Bevestigingen, 'ik loop uit' en annuleringen door de zaak krijg je altijd."}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  rowText: { flex: 1 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 24 },
  hint: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 21 },
});
