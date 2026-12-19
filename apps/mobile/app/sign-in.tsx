import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { ApiError } from '../src/api/client';
import { useSession } from '../src/auth/session';
import { ErrorText, Field, PrimaryButton, styles } from '../src/ui/components';

/** Sign-in screen (FR-006): telephone number and pass phrase. */
export default function SignIn() {
  const router = useRouter();
  const { login } = useSession();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await login(phoneNumber.trim(), password);
      router.replace('/profile');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Charity Connect</Text>
      <Text style={styles.subtitle}>Sign in to your account</Text>

      <Field
        label="Telephone number"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        placeholder="+2519..."
        keyboardType="phone-pad"
      />
      <Field label="Pass phrase" value={password} onChangeText={setPassword} secureTextEntry />

      <ErrorText message={error} />
      <PrimaryButton label="Sign in" onPress={onSubmit} busy={busy} />

      <Link href="/register" style={styles.link}>
        Create a donor account
      </Link>
    </ScrollView>
  );
}
