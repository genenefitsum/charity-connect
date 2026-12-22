import { Redirect } from 'expo-router';

/**
 * Entry gate. The app opens on discovery for everyone, signed in or not: a guest browses verified
 * organizations and open needs without an account (FR-001), and sign-in is demanded only at an
 * action that requires one. The account screens remain reachable from within discovery.
 */
export default function Index() {
  return <Redirect href="/discover" />;
}
