import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NeedType } from '@charity-connect/shared';
import { NeedWithProgress } from '../api/discovery';
import { useLocale } from '../i18n/locale';
import { formatAmount, formatDate } from '../i18n/format';

/** The verified-date line (FR-038): a checkable date, never a badge alone. */
function VerificationLine({ until }: { until: string | null }): ReactNode {
  const { locale, t } = useLocale();
  if (!until) return null;
  return <Text style={styles.verified}>{t.verifiedUntil(formatDate(until, locale))}</Text>;
}

/**
 * One open need in the discovery list (FR-034, FR-038, FR-039). Shows the organization with the
 * date to which its verification runs, the cause category in the active language, the need type,
 * and the confirmed progress with the amount still sought. Every string resolves through the
 * resource layer (I-12); the card holds no hard-coded text.
 */
export function NeedCard({ item }: { item: NeedWithProgress }): ReactNode {
  const { locale, t } = useLocale();
  const { need, confirmedAmount, targetAmount, remainingAmount } = item;

  const categoryName = locale === 'am-ET' ? need.category.nameAm : need.category.nameEn;
  const needTypeLabel: Record<NeedType, string> = {
    [NeedType.MONEY]: t.needTypeMoney,
    [NeedType.GOODS]: t.needTypeGoods,
    [NeedType.BOTH]: t.needTypeBoth,
  };

  return (
    <View style={styles.card}>
      <Text style={styles.category}>{categoryName}</Text>
      <Text style={styles.title}>{need.title}</Text>
      <Text style={styles.org}>
        {need.organization.legalName}
        {need.organization.city ? ` · ${need.organization.city}` : ''}
      </Text>
      <VerificationLine until={need.organization.verifiedUntil} />

      <View style={styles.row}>
        <Text style={styles.needType}>{needTypeLabel[need.needType]}</Text>
        <Text style={styles.closes}>
          {need.deadline ? t.closes(formatDate(need.deadline, locale)) : t.noClosingDate}
        </Text>
      </View>

      {targetAmount ? (
        <View style={styles.progressBlock}>
          <Text style={styles.progressLine}>
            {t.confirmed}: {formatAmount(confirmedAmount)} / {t.target}:{' '}
            {formatAmount(targetAmount)}
          </Text>
          {remainingAmount ? (
            <Text style={styles.remaining}>
              {t.remaining}: {formatAmount(remainingAmount)}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    gap: 4,
    backgroundColor: '#ffffff',
  },
  category: { fontSize: 12, fontWeight: '600', color: '#15803d', textTransform: 'uppercase' },
  title: { fontSize: 17, fontWeight: '600', color: '#0f172a' },
  org: { fontSize: 14, color: '#475569' },
  verified: { fontSize: 13, color: '#0369a1' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  needType: { fontSize: 13, color: '#334155', fontWeight: '500' },
  closes: { fontSize: 13, color: '#64748b' },
  progressBlock: { marginTop: 6, gap: 2 },
  progressLine: { fontSize: 13, color: '#0f172a' },
  remaining: { fontSize: 13, color: '#b45309', fontWeight: '500' },
});
