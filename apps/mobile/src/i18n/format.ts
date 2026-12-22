import { LocaleCode } from './strings';

/**
 * Formats an ISO date string for display. The Gregorian date is shown for now; Ethiopian-calendar
 * conversion (§3.7) is a flagged follow-up, kept behind this one function so a later change
 * touches nothing else. Returns an empty string for a missing or unparseable date.
 */
export function formatDate(iso: string | null | undefined, _locale: LocaleCode): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Formats a decimal-string amount with its currency, e.g. "50000 ETB". */
export function formatAmount(amount: string | null | undefined, currency = 'ETB'): string {
  if (amount === null || amount === undefined || amount === '') return '';
  return `${amount} ${currency}`;
}
