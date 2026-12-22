import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LocaleProvider } from '../src/i18n/locale';
import { SessionProvider } from '../src/auth/session';

/**
 * App shell. Provides the locale (Amharic by default, invariant I-12) and the session to every
 * screen, and hosts the router stack.
 */
export default function RootLayout() {
  return (
    <LocaleProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </SessionProvider>
    </LocaleProvider>
  );
}
