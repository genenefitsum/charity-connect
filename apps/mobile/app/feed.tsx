import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { ApiError } from '../src/api/client';
import { fetchFeed, FeedItem } from '../src/api/following';
import { useSession } from '../src/auth/session';
import { useLocale, useT } from '../src/i18n/locale';
import { formatDate } from '../src/i18n/format';
import { NeedCard } from '../src/ui/need-card';
import { ErrorText, PrimaryButton, styles as uiStyles } from '../src/ui/components';

/** Renders one feed entry by its kind (FR-040). */
function FeedRow({ item }: { item: FeedItem }): React.ReactNode {
  const t = useT();
  const { locale } = useLocale();

  if (item.type === 'NEED' && item.need) {
    return (
      <View>
        <Text style={styles.kind}>{t.feedNeed}</Text>
        <NeedCard item={item.need} />
      </View>
    );
  }
  if (item.type === 'OPPORTUNITY' && item.opportunity) {
    return (
      <View style={styles.card}>
        <Text style={styles.kind}>{t.feedOpportunity}</Text>
        <Text style={styles.title}>{item.opportunity.title}</Text>
        <Text style={styles.meta}>{item.opportunity.location}</Text>
      </View>
    );
  }
  if (item.type === 'IMPACT_REPORT' && item.impactReport) {
    return (
      <View style={styles.card}>
        <Text style={styles.kind}>{t.feedImpactReport}</Text>
        <Text style={styles.title}>{item.impactReport.organization.legalName}</Text>
        <Text style={styles.meta}>{formatDate(item.impactReport.publishedAt, locale)}</Text>
        <Text style={styles.body}>{item.impactReport.body}</Text>
      </View>
    );
  }
  return null;
}

/**
 * The signed-in donor's personalised feed (FR-040): the new needs, opportunities and impact
 * reports of the organizations and causes they follow. A visitor with no account is asked to
 * sign in; a donor who follows nothing is told how to build the feed.
 */
export default function Feed() {
  const t = useT();
  const { accessToken } = useSession();
  const [items, setItems] = useState<FeedItem[]>([]);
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
      setItems(await fetchFeed(accessToken));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.genericError);
    } finally {
      setLoading(false);
    }
  }, [accessToken, t]);

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <View style={styles.screen}>
      <Text style={styles.heading}>{t.feedTitle}</Text>
      {loading ? (
        <ActivityIndicator style={styles.spinner} color="#15803d" />
      ) : error ? (
        <View style={styles.center}>
          <ErrorText message={error} />
          <PrimaryButton label={t.retry} onPress={() => void load()} />
        </View>
      ) : items.length === 0 ? (
        <Text style={styles.prompt}>{t.feedEmpty}</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, index) => `${item.type}-${index}`}
          renderItem={({ item }) => <FeedRow item={item} />}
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
  separator: { height: 12 },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    gap: 4,
    backgroundColor: '#ffffff',
  },
  kind: { fontSize: 12, fontWeight: '600', color: '#15803d', textTransform: 'uppercase' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  meta: { fontSize: 13, color: '#64748b' },
  body: { fontSize: 14, color: '#334155', marginTop: 4 },
});
