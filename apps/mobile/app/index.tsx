import { Redirect } from 'expo-router';
import { useSession } from '../src/auth/session';

/**
 * Entry gate. Sends a signed-in donor to their profile and everyone else to sign-in. Guest
 * browsing (FR-001) attaches to the discovery feed in a later phase; for now the app opens on
 * the account flow.
 */
export default function Index() {
  const { user } = useSession();
  return <Redirect href={user ? '/profile' : '/sign-in'} />;
}
