/**
 * The bilingual resource layer (invariant I-12, §3.7). Every user-facing string the app shows
 * resolves through here, in Amharic and in English; no screen hard-codes a string. Amharic
 * (`am-ET`) is the default, so a new string must carry an Amharic value, not only an English one.
 *
 * A string is referenced by its key through the `useT` hook; a key with an interpolation uses a
 * function so the resolved value is still one place, in both languages.
 */
export type LocaleCode = 'am-ET' | 'en';

/** The two locales the app offers, in the order a chooser presents them (Amharic first). */
export const LOCALES: LocaleCode[] = ['am-ET', 'en'];

export const DEFAULT_LOCALE: LocaleCode = 'am-ET';

/** The resources for one locale. Interpolated strings are functions of their arguments. */
interface Resources {
  appName: string;
  // Navigation / tabs
  tabDiscover: string;
  tabFollowing: string;
  tabFeed: string;
  tabProfile: string;
  // Discovery
  discoverTitle: string;
  searchPlaceholder: string;
  needType: string;
  needTypeMoney: string;
  needTypeGoods: string;
  needTypeBoth: string;
  verifiedUntil: (date: string) => string;
  target: string;
  confirmed: string;
  remaining: string;
  closes: (date: string) => string;
  noClosingDate: string;
  // Following
  follow: string;
  following: string;
  unfollow: string;
  followingTitle: string;
  followingEmpty: string;
  followOrganizations: string;
  followCauses: string;
  // Feed
  feedTitle: string;
  feedEmpty: string;
  feedNeed: string;
  feedOpportunity: string;
  feedImpactReport: string;
  // Common
  loading: string;
  retry: string;
  genericError: string;
  signInRequired: string;
  signIn: string;
}

const en: Resources = {
  appName: 'Charity Connect',
  tabDiscover: 'Discover',
  tabFollowing: 'Following',
  tabFeed: 'Feed',
  tabProfile: 'Profile',
  discoverTitle: 'Verified organizations and open needs',
  searchPlaceholder: 'Search organizations and needs',
  needType: 'Need type',
  needTypeMoney: 'Money',
  needTypeGoods: 'Goods',
  needTypeBoth: 'Money and goods',
  verifiedUntil: (date) => `Verified until ${date}`,
  target: 'Target',
  confirmed: 'Confirmed',
  remaining: 'Still needed',
  closes: (date) => `Closes ${date}`,
  noClosingDate: 'No closing date',
  follow: 'Follow',
  following: 'Following',
  unfollow: 'Unfollow',
  followingTitle: 'What you follow',
  followingEmpty: 'You are not following anything yet.',
  followOrganizations: 'Organizations',
  followCauses: 'Causes',
  feedTitle: 'Your feed',
  feedEmpty: 'Follow an organization or a cause to build your feed.',
  feedNeed: 'New need',
  feedOpportunity: 'Volunteer opportunity',
  feedImpactReport: 'Impact report',
  loading: 'Loading…',
  retry: 'Try again',
  genericError: 'Something went wrong.',
  signInRequired: 'Sign in to see this.',
  signIn: 'Sign in',
};

const am: Resources = {
  appName: 'ቻሪቲ ኮኔክት',
  tabDiscover: 'አስስ',
  tabFollowing: 'የምከተላቸው',
  tabFeed: 'ዜና',
  tabProfile: 'መገለጫ',
  discoverTitle: 'የተረጋገጡ ድርጅቶች እና ክፍት ፍላጎቶች',
  searchPlaceholder: 'ድርጅቶችን እና ፍላጎቶችን ይፈልጉ',
  needType: 'የፍላጎት ዓይነት',
  needTypeMoney: 'ገንዘብ',
  needTypeGoods: 'ቁሳቁስ',
  needTypeBoth: 'ገንዘብ እና ቁሳቁስ',
  verifiedUntil: (date) => `እስከ ${date} ድረስ የተረጋገጠ`,
  target: 'ዒላማ',
  confirmed: 'የተረጋገጠ',
  remaining: 'የሚቀረው',
  closes: (date) => `${date} ይዘጋል`,
  noClosingDate: 'የመዝጊያ ቀን የለም',
  follow: 'ተከተል',
  following: 'እየተከተሉ ነው',
  unfollow: 'መከተል አቁም',
  followingTitle: 'የሚከተሏቸው',
  followingEmpty: 'እስካሁን ምንም እየተከተሉ አይደለም።',
  followOrganizations: 'ድርጅቶች',
  followCauses: 'ዓላማዎች',
  feedTitle: 'የእርስዎ ዜና',
  feedEmpty: 'ዜናዎን ለመገንባት ድርጅት ወይም ዓላማ ይከተሉ።',
  feedNeed: 'አዲስ ፍላጎት',
  feedOpportunity: 'የበጎ ፈቃድ ዕድል',
  feedImpactReport: 'የውጤት ሪፖርት',
  loading: 'በመጫን ላይ…',
  retry: 'እንደገና ይሞክሩ',
  genericError: 'የሆነ ችግር ተፈጥሯል።',
  signInRequired: 'ይህንን ለማየት ይግቡ።',
  signIn: 'ግባ',
};

/** The resource table, keyed by locale. */
export const RESOURCES: Record<LocaleCode, Resources> = { 'am-ET': am, en };

export type { Resources };
