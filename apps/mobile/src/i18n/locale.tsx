import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LOCALE, LocaleCode, RESOURCES, type Resources } from './strings';

interface LocaleContextValue {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  /** The resolved resource table for the active locale. */
  t: Resources;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Provides the active locale to the whole app and the resolved resource table with it. Amharic
 * is the default (invariant I-12). When an account is signed in its stored language preference
 * (FR-006, FR-177) is applied through `setLocale`; until then the default stands. Held in memory
 * for now; persistence across restarts is a later addition, like the session.
 */
export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  initialLocale?: LocaleCode;
}): ReactNode {
  const [locale, setLocale] = useState<LocaleCode>(initialLocale);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, t: RESOURCES[locale] }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Read the active locale and its setter from any screen. */
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within a LocaleProvider.');
  return ctx;
}

/** Shortcut for the resolved resource table of the active locale: `const t = useT();`. */
export function useT(): Resources {
  return useLocale().t;
}
