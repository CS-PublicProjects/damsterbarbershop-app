import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ApiError } from '../api/errors';
import { useAppointments, useLoyalty, useOffers } from '../api/hooks';
import type { AppAppointment, AppAppointmentsResponse } from '../api/types';
import { amsterdamToday, now } from '../lib/clock';
import { formatDayDate, formatTime } from '../lib/format';
import { loadQr } from '../lib/qrCache';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CardQr } from '../ui/CardQr';
import { ErrorText } from '../ui/ErrorText';
import { Price } from '../ui/Price';
import { Screen } from '../ui/Screen';

const OFFLINE_TEXT = 'Geen verbinding. Je code werkt ook zonder internet.';

const byTime = (a: AppAppointment, b: AppAppointment) => a.time.localeCompare(b.time);

export function todaysAppointments(r: AppAppointmentsResponse, today: string): AppAppointment[] {
  return r.upcoming.filter((a) => a.time.slice(0, 10) === today).sort(byTime);
}

export function nextAppointment(r: AppAppointmentsResponse, today: string): AppAppointment | null {
  return r.upcoming.filter((a) => a.time.slice(0, 10) > today).sort(byTime)[0] ?? null;
}

const isNetwork = (e: unknown) => e instanceof ApiError && e.code === 'network';

function AppointmentCard({ appointment: a }: { appointment: AppAppointment }) {
  const regular = a.services.reduce((sum, s) => sum + (s.regular_price_in_cents ?? s.price_in_cents), 0);
  return (
    <Card style={styles.card}>
      <Text style={styles.time}>{formatTime(a.time)}</Text>
      <Text style={styles.text}>bij {a.employee.name}</Text>
      <Text style={styles.strong}>{a.services.map((s) => s.name).join(' + ')}</Text>
      <Price cents={a.total_price_in_cents} regularCents={regular > a.total_price_in_cents ? regular : null} />
      <Text style={styles.text}>Voor {a.customer_name}</Text>
      {a.expected_time ? <Text style={styles.strong}>Kom om {formatTime(a.expected_time)}</Text> : null}
      {a.checked_in ? <Text style={styles.strong}>Ingecheckt</Text> : null}
    </Card>
  );
}

export default function TodayScreen() {
  const router = useRouter();
  const appointments = useAppointments();
  const loyalty = useLoyalty();
  const offers = useOffers();
  const [cachedQr, setCachedQr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void loadQr().then((qr) => alive && setCachedQr(qr));
    return () => {
      alive = false;
    };
  }, []);

  const refreshing = appointments.isRefetching || loyalty.isRefetching || offers.isRefetching;
  const refresh = () => {
    void appointments.refetch();
    void loyalty.refetch();
    void offers.refetch();
  };

  const payload = loyalty.data?.qr_payload ?? cachedQr;
  const offline = isNetwork(appointments.error) || isNetwork(loyalty.error);
  const today = amsterdamToday(now());
  const data = appointments.data;
  const todays = data ? todaysAppointments(data, today) : [];
  const next = data ? nextAppointment(data, today) : null;
  const loyaltyData = loyalty.data;

  return (
    <Screen title="Vandaag" refreshing={refreshing} onRefresh={refresh}>
      {offline ? <Text style={styles.text}>{OFFLINE_TEXT}</Text> : null}
      {appointments.error && !isNetwork(appointments.error) ? <ErrorText error={appointments.error} /> : null}

      {todays.map((a) => (
        <AppointmentCard key={a.id} appointment={a} />
      ))}

      {data && todays.length === 0 ? (
        <>
          {next ? (
            <Card style={styles.card}>
              <Text style={styles.label}>Volgende afspraak</Text>
              <Text style={styles.strong}>
                {formatDayDate(next.time)}, {formatTime(next.time)}
              </Text>
              <Text style={styles.text}>bij {next.employee.name}</Text>
            </Card>
          ) : (
            <Card style={styles.card}>
              <Text style={styles.text}>Je hebt geen afspraak gepland.</Text>
              <Button title="Afspraak maken" onPress={() => router.push('/boeken')} />
            </Card>
          )}
        </>
      ) : null}

      {payload ? (
        <View style={styles.qr}>
          <CardQr payload={payload} />
          <Text style={styles.text}>Laat deze code zien aan de balie</Text>
        </View>
      ) : null}

      {data && todays.length === 0 && loyaltyData?.enabled ? (
        <Card style={styles.card}>
          <Text style={styles.label}>Stempelkaart</Text>
          <Text style={styles.stamps}>
            {loyaltyData.stamps} / {loyaltyData.stamps_required}
          </Text>
        </Card>
      ) : null}

      {data && todays.length === 0 && offers.data && offers.data.length > 0 ? (
        <View style={styles.offers}>
          <Text style={styles.label}>Aanbiedingen</Text>
          {offers.data.map((o) => (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              onPress={() => router.push('/boeken')}
            >
              <Card style={styles.card}>
                <Text style={styles.strong}>{o.title}</Text>
                <Text style={styles.text}>{o.body}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  time: { color: colors.licht, fontFamily: fonts.kop, fontSize: 48, lineHeight: 54 },
  label: { color: colors.licht, fontFamily: fonts.kop, fontSize: 22 },
  stamps: { color: colors.licht, fontFamily: fonts.kop, fontSize: 36 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 22 },
  strong: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 16, lineHeight: 22 },
  qr: { alignItems: 'center', gap: 12 },
  offers: { gap: 8 },
});
