import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiError } from '../src/api/client';
import { fetchNeeds, NeedWithProgress } from '../src/api/discovery';
import { useT } from '../src/i18n/locale';
import { NeedCard } from '../src/ui/need-card';
import { ErrorText, PrimaryButton } from '../src/ui/components';

/**
 * Discovery home (revised Chapter 3, FR-034 to FR-039). A guest — no account required (FR-001) —
 * browses the open needs of verified organizations, searches them by free text (FR-035), and
 * reads the confirmed progress of each (FR-039). Every string is resolved through the resource
 * layer in the active language (I-12).
 */
export default function Discover() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [needs, setNeeds] = useState<NeedWithProgress[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (q: string) => {
      setLoading(true);
      setError(null);
      try {
        setNeeds(await fetchNeeds({ q: q.trim() || undefined, pageSize: 50 }));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t.genericError);
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    void load('');
  }, [load]);

  return (
    <View style={styles.screen}>
      <Text style={styles.heading}>{t.discoverTitle}</Text>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder={t.searchPlaceholder}
        placeholderTextColor="#94a3b8"
        onSubmitEditing={() => void load(query)}
        returnKeyType="search"
      />

      {loading ? (
        <ActivityIndicator style={styles.spinner} color="#15803d" />
      ) : error ? (
        <View style={styles.center}>
          <ErrorText message={error} />
          <PrimaryButton label={t.retry} onPress={() => void load(query)} />
        </View>
      ) : (
        <FlatList
          data={needs}
          keyExtractor={(item) => item.need.id}
          renderItem={({ item }) => <NeedCard item={item} />}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: '#f8fafc' },
  heading: { fontSize: 18, fontWeight: '600', color: '#0f172a' },
  search: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#ffffff',
  },
  spinner: { marginTop: 32 },
  center: { alignItems: 'center', gap: 8, marginTop: 24 },
  list: { paddingBottom: 24 },
  separator: { height: 12 },
});
