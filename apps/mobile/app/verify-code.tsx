import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiError, apiRequest } from '../src/api/client';
import { ErrorText, Field, PrimaryButton, styles } from '../src/ui/components';

/** Enter-code screen (FR-005): confirm ownership of the number with the one-time code. */
export default function VerifyCode() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phoneNumber?: string }>();
  const phoneNumber = params.phoneNumber ?? '';
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await apiRequest<{ verified: true }>('/auth/verify-code', {
        method: 'POST',
        body: { phoneNumber, code: code.trim() },
      });
      router.replace('/sign-in');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Confirm your number</Text>
      <Text style={styles.subtitle}>Enter the code sent to {phoneNumber}</Text>

      <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" />

      <ErrorText message={error} />
      <PrimaryButton label="Confirm" onPress={onSubmit} busy={busy} disabled={phoneNumber === ''} />
    </ScrollView>
  );
}
