import { useRef, useState } from 'react';
import { Linking, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppointments, useCancelAppointment, useConfig } from '../api/hooks';
import type { AppAppointment, CancelledAppointment } from '../api/types';
import { formatDayDate, formatTime } from '../lib/format';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { confirm } from '../ui/confirm';
import { ErrorText } from '../ui/ErrorText';
import { Price } from '../ui/Price';

const NO_LONGER = 'Annuleren kan niet meer in de app. Bel de zaak';

type Item =
  | { kind: 'upcoming'; appointment: AppAppointment }
  | { kind: 'past'; appointment: AppAppointment }
  | { kind: 'cancelled'; cancelled: CancelledAppointment };

type Section = { key: string; title: string; data: Item[] };

const when = (local: string) => `${formatDayDate(local)}, ${formatTime(local)}`;

function Details({ a }: { a: AppAppointment }) {
  const regular = a.services.reduce((sum, s) => sum + (s.regular_price_in_cents ?? s.price_in_cents), 0);
  return (
    <>
      <Text style={styles.strong}>{when(a.time)}</Text>
      <Text style={styles.text}>bij {a.employee.name}</Text>
      <Text style={styles.strong}>{a.services.map((s) => s.name).join(' + ')}</Text>
      <Price cents={a.total_price_in_cents} regularCents={regular > a.total_price_in_cents ? regular : null} />
    </>
  );
}

export default function AppointmentsScreen() {
  const router = useRouter();
  const appointments = useAppointments();
  const config = useConfig();
  const cancel = useCancelAppointment();
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [failed, setFailed] = useState<{ id: number; error: unknown } | null>(null);
  const busy = useRef(false);
  const phone = config.data?.shop_phone;

  const onCancel = async (a: AppAppointment) => {
    if (busy.current) return;
    busy.current = true;
    setCancelling(a.id);
    try {
      const ok = await confirm({
        title: 'Afspraak annuleren?',
        message: `${formatDayDate(a.time)} om ${formatTime(a.time)} bij ${a.employee.name}.`,
        confirmText: 'Ja, annuleren',
        cancelText: 'Nee',
        destructive: true,
      });
      if (!ok) return;
      setFailed(null);
      await cancel.mutateAsync(a.id);
    } catch (error) {
      setFailed({ id: a.id, error });
      await appointments.refetch();
    } finally {
      busy.current = false;
      setCancelling(null);
    }
  };

  const data = appointments.data;
  const all: Section[] = data
    ? [
        { key: 'upcoming', title: 'Komend', data: data.upcoming.map((appointment) => ({ kind: 'upcoming', appointment })) },
        { key: 'past', title: 'Eerder', data: data.past.map((appointment) => ({ kind: 'past', appointment })) },
        { key: 'cancelled', title: 'Geannuleerd', data: data.cancelled.map((cancelled) => ({ kind: 'cancelled', cancelled })) },
      ]
    : [];
  const sections = all.filter((s) => s.data.length > 0);

  const renderItem = ({ item }: { item: Item }) => {
    if (item.kind === 'cancelled') {
      const c = item.cancelled;
      return (
        <Card style={styles.card}>
          <Text style={styles.strong}>{when(c.time)}</Text>
          <Text style={styles.text}>bij {c.employee_name}</Text>
          <Text style={styles.strong}>{c.services}</Text>
          <Text style={styles.text}>{c.by_customer ? 'Geannuleerd door jou' : 'Geannuleerd door de zaak'}</Text>
        </Card>
      );
    }
    const a = item.appointment;
    return (
      <Card style={styles.card}>
        <Details a={a} />
        {item.kind === 'upcoming' && a.can_cancel ? (
          <>
            <Text style={styles.text}>
              Annuleren kan tot {formatDayDate(a.cancel_deadline)} {formatTime(a.cancel_deadline)}
            </Text>
            <Button
              variant="lijn"
              title="Annuleren"
              loading={cancelling === a.id}
              disabled={cancelling !== null}
              onPress={() => void onCancel(a)}
            />
          </>
        ) : null}
        {item.kind === 'upcoming' && !a.can_cancel ? (
          <>
            <Text style={styles.text}>{NO_LONGER}</Text>
            {phone ? (
              <Button variant="lijn" title="Bel de zaak" onPress={() => void Linking.openURL(`tel:${phone}`)} />
            ) : null}
          </>
        ) : null}
        {failed?.id === a.id ? <ErrorText error={failed.error} /> : null}
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => (item.kind === 'cancelled' ? `c${item.cancelled.appointment_id}` : `a${item.appointment.id}`)}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        refreshControl={
          <RefreshControl
            refreshing={appointments.isRefetching}
            onRefresh={() => void appointments.refetch()}
            tintColor={colors.licht}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              Afspraken
            </Text>
            {appointments.error ? <ErrorText error={appointments.error} /> : null}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Card style={styles.card}>
              <Text style={styles.text}>Je hebt nog geen afspraken.</Text>
              <Button title="Afspraak maken" onPress={() => router.push('/boeken')} />
            </Card>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.zwart },
  content: { padding: 16, paddingBottom: 32 },
  header: { gap: 16, marginBottom: 8 },
  title: { color: colors.licht, fontFamily: fonts.kop, fontSize: 32, lineHeight: 38 },
  section: { color: colors.licht, fontFamily: fonts.kop, fontSize: 22, marginTop: 16, marginBottom: 8 },
  gap: { height: 12 },
  card: { gap: 6 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 22 },
  strong: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 16, lineHeight: 22 },
});
