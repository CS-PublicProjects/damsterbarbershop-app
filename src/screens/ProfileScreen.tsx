import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMe, useUpdateMe } from '../api/hooks';
import { fieldErrors } from '../lib/fieldErrors';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { KeyboardForm } from '../ui/KeyboardForm';
import { BACK_TO_CARD, Screen } from '../ui/Screen';
import { TextField } from '../ui/TextField';

export default function ProfileScreen() {
  const me = useMe();
  const update = useUpdateMe();
  const [editedName, setEditedName] = useState<string | null>(null);
  const [editedPhone, setEditedPhone] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const data = me.data;
  const name = editedName ?? data?.name ?? '';
  const phone = editedPhone ?? data?.phone_number ?? '';
  // Zonder geladen gegevens zouden we standaardvoorkeuren kunnen overschrijven: dan geen Opslaan.
  const canSave = !!data && !!name.trim() && !!phone.trim() && !update.isPending;
  const errors = fieldErrors(update.error);

  async function save() {
    if (!canSave || !data) return;
    setSaved(false);
    try {
      await update.mutateAsync({
        name: name.trim(),
        phone_number: phone.trim(),
        notifications: data.notifications,
      });
      setEditedName(null);
      setEditedPhone(null);
      setSaved(true);
    } catch {
      // De fout staat in update.error en wordt getoond.
    }
  }

  return (
    <KeyboardForm>
      <Screen title="Profiel" back={BACK_TO_CARD}>
        <View testID="form-error-wrap">
          {errors.form ? (
            <View testID="form-error">
              <ErrorText error={errors.form} />
            </View>
          ) : null}
          {me.isError && !data ? <ErrorText error={me.error} /> : null}
        </View>
        <TextField
          label="Naam"
          fieldId="name"
          value={name}
          onChangeText={(t) => {
            setSaved(false);
            setEditedName(t);
          }}
          autoComplete="name"
          textContentType="name"
          error={errors.name}
        />
        <TextField
          label="Telefoonnummer"
          fieldId="phone_number"
          value={phone}
          onChangeText={(t) => {
            setSaved(false);
            setEditedPhone(t);
          }}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          error={errors.phone}
        />
        <View style={styles.group}>
          <Text style={styles.label}>E-mailadres</Text>
          <Text style={styles.email}>{data?.email ?? ''}</Text>
          <Text style={styles.hint}>Je e-mailadres wijzigen kan via de zaak.</Text>
        </View>
        <Button title="Opslaan" onPress={() => void save()} disabled={!canSave} loading={update.isPending} />
        {saved ? (
          <Text accessibilityRole="alert" style={styles.saved}>
            Opgeslagen
          </Text>
        ) : null}
      </Screen>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 15 },
  email: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 17 },
  hint: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 21 },
  saved: { color: colors.zacht, fontFamily: fonts.tekstVet, fontSize: 16, textAlign: 'center' },
});
