import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { nativeApplicationVersion } from 'expo-application';
import { useDeleteAccount, useLoyalty } from '../api/hooks';
import { useAuth } from '../auth/AuthProvider';
import { useCardQr } from '../lib/useCardQr';
import { colors, fonts } from '../theme/tokens';
import { CardQr } from '../ui/CardQr';
import { confirm } from '../ui/confirm';
import { ErrorText } from '../ui/ErrorText';
import { Screen } from '../ui/Screen';
import { StampRow } from '../ui/StampRow';

const PRIVACY_URL = 'https://damsterbarbershop.nl/privacy';

function Row({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={styles.rowText}>{title}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

export default function CardScreen() {
  const router = useRouter();
  const loyalty = useLoyalty();
  const payload = useCardQr();
  const l = loyalty.data;
  const { signOut, signOutLocal } = useAuth();
  const deleteAccount = useDeleteAccount();
  const [accountError, setAccountError] = useState<unknown>(null);

  async function logOut() {
    setAccountError(null);
    const ok = await confirm({
      title: 'Uitloggen?',
      message: 'Je kunt altijd weer inloggen met je e-mailadres.',
      confirmText: 'Uitloggen',
      cancelText: 'Annuleren',
    });
    if (!ok) return;
    await signOut();
    router.replace('/welkom');
  }

  async function removeAccount() {
    setAccountError(null);
    const ok = await confirm({
      title: 'Account verwijderen?',
      message:
        'Je account, je stempelkaart met alle stempels en je meldingsinstellingen worden gewist. Je afspraken blijven bij de zaak bekend, net als bij boeken via de site.',
      confirmText: 'Verwijderen',
      cancelText: 'Annuleren',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAccount.mutateAsync();
    } catch (e) {
      setAccountError(e);
      return;
    }
    try {
      await signOutLocal();
    } finally {
      router.replace({ pathname: '/welkom', params: { verwijderd: '1' } });
    }
  }

  return (
    <Screen
      title="Kaart & meer"
      refreshing={loyalty.isRefetching}
      onRefresh={() => {
        void loyalty.refetch();
      }}
    >
      <View style={styles.qr}>
        {payload ? <CardQr payload={payload} size={240} /> : null}
        {payload && l?.enabled === false ? (
          <Text style={styles.text}>Laat deze code zien aan de balie</Text>
        ) : null}
        {!payload && loyalty.isError ? <ErrorText error={loyalty.error} /> : null}
      </View>

      {l?.enabled ? (
        <View style={styles.stamps}>
          <Text style={styles.count}>
            {l.stamps} / {l.stamps_required}
          </Text>
          <StampRow stamps={l.stamps} required={l.stamps_required} />
          <Text style={styles.text}>
            {l.full
              ? `Je kaart is vol! Laat hem bij je volgende bezoek scannen voor een ${l.reward_text}.`
              : `Nog ${l.stamps_required - l.stamps} ${l.stamps_required - l.stamps === 1 ? 'stempel' : 'stempels'} tot een ${l.reward_text}.`}
          </Text>
        </View>
      ) : null}

      <View style={styles.rows}>
        <Row title="Berichten" onPress={() => router.push('/kaart/berichten')} />
        <Row title="Profiel" onPress={() => router.push('/kaart/profiel')} />
        <Row title="Meldingen" onPress={() => router.push('/kaart/meldingen')} />
        <Row title="Privacyverklaring" onPress={() => void Linking.openURL(PRIVACY_URL)} />
        <Row title="Uitloggen" onPress={() => void logOut()} />
        <Row title="Account verwijderen" onPress={() => void removeAccount()} />
      </View>
      <ErrorText error={accountError} />

      <Text style={styles.version}>Versie {nativeApplicationVersion}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  qr: { alignItems: 'center', gap: 12 },
  stamps: { alignItems: 'center', gap: 12 },
  count: { color: colors.licht, fontFamily: fonts.kop, fontSize: 36 },
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  rows: { borderTopWidth: 1, borderTopColor: colors.lijn },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.lijn,
  },
  rowText: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 17 },
  chevron: { color: colors.gedempt, fontSize: 22 },
  version: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 14, textAlign: 'center' },
});
