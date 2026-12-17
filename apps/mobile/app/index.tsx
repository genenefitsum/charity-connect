import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';

const API_BASE_URL = (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ?? '';

type State =
  { kind: 'loading' } | { kind: 'ok'; body: string } | { kind: 'error'; message: string };

/**
 * Single placeholder screen. Calls the API health endpoint and renders the result,
 * proving the client-to-server path works on day one.
 */
export default function Index() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!API_BASE_URL) {
      setState({ kind: 'error', message: 'EXPO_PUBLIC_API_BASE_URL is not set.' });
      return;
    }

    fetch(`${API_BASE_URL}/health`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`API responded ${res.status}`);
        return res.json();
      })
      .then((body) => setState({ kind: 'ok', body: JSON.stringify(body, null, 2) }))
      .catch((error: unknown) =>
        setState({
          kind: 'error',
          message: error instanceof Error ? error.message : 'Unknown error',
        }),
      );
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Charity Connect</Text>
      <Text style={styles.subtitle}>API health check</Text>
      <Text style={styles.target}>{API_BASE_URL || '(unset)'}/health</Text>

      {state.kind === 'loading' && <ActivityIndicator />}
      {state.kind === 'error' && <Text style={styles.error}>Error: {state.message}</Text>}
      {state.kind === 'ok' && (
        <View style={styles.payload}>
          <Text style={styles.payloadText}>{state.body}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 24, fontWeight: '600' },
  subtitle: { fontSize: 16, color: '#475569' },
  target: { fontSize: 12, color: '#94a3b8', marginBottom: 12 },
  error: { color: '#dc2626' },
  payload: { backgroundColor: '#0f172a', borderRadius: 8, padding: 16 },
  payloadText: { color: '#e2e8f0', fontFamily: 'monospace', fontSize: 12 },
});
