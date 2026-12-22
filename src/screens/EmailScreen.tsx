import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useApi } from '../api/ApiProvider';
import { useAuth } from '../auth/AuthProvider';
import { suggestEmail } from '../lib/emailSuggestion';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { KeyboardForm } from '../ui/KeyboardForm';
import { Screen } from '../ui/Screen';
import { TextField } from '../ui/TextField';

export default function EmailScreen() {
  const api = useApi();
  const router = useRouter();
  const { status } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (status === 'signedIn') return <Redirect href="/" />;

  const trimmed = email.trim();
  const suggestion = trimmed ? suggestEmail(trimmed) : null;

  async function submit() {
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.requestCode(trimmed);
      router.push({ pathname: '/inloggen/code', params: { email: trimmed } });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardForm>
      <Screen title="Inloggen">
        <TextField
          label="E-mailadres"
          testID="email-input"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => void submit()}
        />
        {suggestion ? (
          <Text accessibilityRole="button" style={styles.suggestion} onPress={() => setEmail(suggestion)}>
            {`Bedoel je ${suggestion}?`}
          </Text>
        ) : null}
        <Text style={styles.text}>We sturen je een code van 6 cijfers. Een wachtwoord is niet nodig.</Text>
        <ErrorText error={error} />
        <Button title="Stuur code" onPress={() => void submit()} loading={busy} disabled={!trimmed} />
      </Screen>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 24 },
  suggestion: { color: colors.licht, fontFamily: fonts.tekstVet, fontSize: 16, textDecorationLine: 'underline' },
});
