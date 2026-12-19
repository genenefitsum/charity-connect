import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { ApiError, apiRequest } from '../src/api/client';
import { ErrorText, Field, PrimaryButton, styles } from '../src/ui/components';

/** Registration screen (FR-002): name, number, optional email and a pass phrase. */
export default function Register() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await apiRequest<{ userId: string }>('/auth/register', {
        method: 'POST',
        body: {
          displayName: displayName.trim(),
          phoneNumber: phoneNumber.trim(),
          email: email.trim() === '' ? undefined : email.trim(),
          password,
        },
      });
      // A code has been sent; move on to confirm the number (FR-005).
      router.push({ pathname: '/verify-code', params: { phoneNumber: phoneNumber.trim() } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.subtitle}>We will send a code to confirm your number</Text>

      <Field
        label="Full name"
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="sentences"
      />
      <Field
        label="Telephone number"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        placeholder="+2519..."
        keyboardType="phone-pad"
      />
      <Field
        label="Email (optional)"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <Field label="Pass phrase" value={password} onChangeText={setPassword} secureTextEntry />

      <ErrorText message={error} />
      <PrimaryButton label="Register" onPress={onSubmit} busy={busy} />

      <Link href="/sign-in" style={styles.link}>
        I already have an account
      </Link>
    </ScrollView>
  );
}
