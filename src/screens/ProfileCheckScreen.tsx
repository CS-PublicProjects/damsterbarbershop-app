import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useMe, useUpdateMe } from '../api/hooks';
import { fieldErrors } from '../lib/fieldErrors';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { KeyboardForm } from '../ui/KeyboardForm';
import { Screen } from '../ui/Screen';
import { TextField } from '../ui/TextField';
import { View } from 'react-native';

const DEFAULT_PREFS = { reminder: true, loyalty: true, promotions: false };

export default function ProfileCheckScreen() {
  const router = useRouter();
  const me = useMe();
  const update = useUpdateMe();
  const [editedName, setEditedName] = useState<string | null>(null);
  const [editedPhone, setEditedPhone] = useState<string | null>(null);

  const name = editedName ?? me.data?.name ?? '';
  const phone = editedPhone ?? me.data?.phone_number ?? '';
  const canSave = !!name.trim() && !!phone.trim() && !update.isPending;

  const errors = fieldErrors(update.error);

  async function save() {
    if (!canSave) return;
    try {
      await update.mutateAsync({
        name: name.trim(),
        phone_number: phone.trim(),
        notifications: me.data?.notifications ?? DEFAULT_PREFS,
      });
      router.replace('/meldingen-toestaan');
    } catch {
      // De fout staat in update.error en wordt hieronder getoond.
    }
  }

  return (
    <KeyboardForm>
      <Screen title="Klopt dit?">
        <View testID="form-error-wrap">
          {errors.form ? <View testID="form-error"><ErrorText error={errors.form} /></View> : null}
        </View>
        <TextField
          label="Naam"
          fieldId="name"
          value={name}
          onChangeText={setEditedName}
          autoComplete="name"
          textContentType="name"
          error={errors.name}
        />
        <TextField
          label="Telefoonnummer"
          fieldId="phone_number"
          value={phone}
          onChangeText={setEditedPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          error={errors.phone}
        />
        <Button title="Opslaan" onPress={() => void save()} disabled={!canSave} loading={update.isPending} />
      </Screen>
    </KeyboardForm>
  );
}
