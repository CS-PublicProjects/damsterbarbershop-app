import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import * as Device from 'expo-device';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApi } from '../api/ApiProvider';
import { useAuth } from '../auth/AuthProvider';
import { nextRouteAfterLogin } from '../auth/onboarding';
import { isOnboarded } from '../auth/sessionStore';
import { env } from '../config/env';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { KeyboardForm } from '../ui/KeyboardForm';
import { Screen } from '../ui/Screen';
import { TextField } from '../ui/TextField';

const RESEND_SECONDS = 60;

export default function CodeScreen() {
  const api = useApi();
  const router = useRouter();
  const { signIn } = useAuth();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const email = (Array.isArray(params.email) ? params.email[0] : params.email) ?? '';

  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  // Voorkomt dat auto-verzenden en de knop dezelfde code twee keer sturen.
  const inFlight = useRef(false);
  const done = useRef(false);

  const counting = seconds > 0;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [counting]);

  async function verify(value: string) {
    if (inFlight.current || done.current || value.length !== 6) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const { token, customer } = await api.verifyCode(email, value, Device.modelName ?? undefined);
      await signIn(token, customer);
      done.current = true;
      router.replace(nextRouteAfterLogin(await isOnboarded()));
    } catch (e) {
      setError(e);
      setCode('');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function onChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6) void verify(digits);
  }

  async function resend() {
    if (counting || resending) return;
    setResending(true);
    setError(null);
    try {
      await api.requestCode(email);
      setSeconds(RESEND_SECONDS);
    } catch (e) {
      setError(e);
    } finally {
      setResending(false);
    }
  }

  return (
    <KeyboardForm>
      <Screen title="Code invoeren">
        <Text
          style={styles.text}
        >{`We hebben een code van 6 cijfers gestuurd naar ${email}. De code is 10 minuten geldig.`}</Text>
        <TextField
          label="Code"
          value={code}
          onChangeText={onChange}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={6}
          testID="code-input"
          autoFocus
        />
        {env.demo && !env.hideDemoHint ? <Text style={styles.text}>Demo: gebruik code 123456</Text> : null}
        <ErrorText error={error} />
        <Button title="Inloggen" onPress={() => void verify(code)} loading={busy} disabled={code.length !== 6} />
        <Text style={styles.muted}>Geen mail? Kijk in je spam of vraag een nieuwe code aan.</Text>
        <Button
          variant="lijn"
          title={counting ? `Nieuwe code sturen (${seconds})` : 'Nieuwe code sturen'}
          onPress={() => void resend()}
          disabled={counting}
          loading={resending}
        />
      </Screen>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.tekst, fontFamily: fonts.tekst, fontSize: 16, lineHeight: 24 },
  muted: { color: colors.gedempt, fontFamily: fonts.tekst, fontSize: 15, lineHeight: 22 },
});
