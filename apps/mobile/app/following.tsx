import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { FollowSubjectType } from '@charity-connect/shared';
import { ApiError } from '../src/api/client';
import { ApiFollow, fetchFollowing, unfollow } from '../src/api/following';
import { useSession } from '../src/auth/session';
import { useT } from '../src/i18n/locale';
import { ErrorText, PrimaryButton, styles as uiStyles } from '../src/ui/components';

/**
 * What a donor follows (FR-041, FR-042) and the means to cease following (FR-043). A visitor with
 * no account is asked to sign in. Subjects are shown by their kind; a later enrichment resolves
 * the organization and category names for display.
 */
export default function Following() {
  const t = useT();
  const { accessToken } = useSession();
  const [follows, setFollows] = useState<ApiFollow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setFollows(await fetchFollowing(accessToken));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.genericError);
    } finally {
      setLoading(false);
    }
  }, [accessToken, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const onUnfollow = useCallback(
    async (f: ApiFollow) => {
      if (!accessToken) return;
      try {
        await unfollow(accessToken, f.subjectType, f.subjectId);
        setFollows((current) => current.filter((row) => row.id !== f.id));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t.genericError);
      }
    },
    [accessToken, t],
  );

  if (!accessToken) {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>{t.signInRequired}</Text>
        <Link href="/sign-in" style={uiStyles.link}>
          {t.signIn}
        </Link>
      </View>
    );
  }

  const kindLabel = (type: FollowSubjectType) =>
    type === FollowSubjectType.ORGANIZATION ? t.followOrganizations : t.followCauses;

  return (
    <View style={styles.screen}>
      <Text style={styles.heading}>{t.followingTitle}</Text>
      {loading ? (
        <ActivityIndicator style={styles.spinner} color="#15803d" />
      ) : error ? (
        <View style={styles.center}>
          <ErrorText message={error} />
          <PrimaryButton label={t.retry} onPress={() => void load()} />
        </View>
      ) : follows.length === 0 ? (
        <Text style={styles.prompt}>{t.followingEmpty}</Text>
      ) : (
        <FlatList
          data={follows}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Text style={styles.kind}>{kindLabel(item.subjectType)}</Text>
              <Pressable onPress={() => void onUnfollow(item)}>
                <Text style={styles.unfollow}>{t.unfollow}</Text>
              </Pressable>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: '#f8fafc' },
  heading: { fontSize: 18, fontWeight: '600', color: '#0f172a' },
  spinner: { marginTop: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  prompt: { fontSize: 15, color: '#475569', textAlign: 'center' },
  list: { paddingBottom: 24 },
  separator: { height: 10 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#ffffff',
  },
  kind: { fontSize: 15, fontWeight: '500', color: '#0f172a' },
  unfollow: { fontSize: 14, color: '#dc2626', fontWeight: '600' },
});
