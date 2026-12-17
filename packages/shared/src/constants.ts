/**
 * System-wide constants shared by the API, the admin panel and the mobile app.
 * Keep this file free of any runtime dependency.
 */

/** Current REST API version. Mirrors the global prefix `api/v1` on the server. */
export const API_VERSION = 'v1' as const;

/** Locales the platform supports. Amharic (Ethiopia) and English (Ethiopia). */
export const SUPPORTED_LOCALES = ['am-ET', 'en-ET'] as const;

/** Default locale for new accounts and anonymous visitors. */
export const DEFAULT_LOCALE = 'am-ET' as const;

/** ISO 4217 currency code. The platform never holds funds; amounts are recorded in ETB. */
export const CURRENCY = 'ETB' as const;

/** A locale string the platform understands. */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
