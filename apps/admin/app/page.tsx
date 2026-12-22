'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSession, signOut } from '../lib/auth';

/**
 * Root route. A signed-in administrator sees a minimal landing; anyone else is sent to the
 * login screen. Implemented client-side (no server redirect or middleware) so the app remains
 * a pure static export served by Apache. The verification queue and governance tools attach
 * here in P3.
 */
export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    const session = getSession();
    if (!session) {
      router.replace('/login');
      return;
    }
    setName(session.user.displayName);
  }, [router]);

  if (!name) return null;

  const onSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Charity Connect</h1>
        <p className="text-sm text-slate-500">Administration panel</p>
      </header>
      <p className="text-sm">
        Signed in as <span className="font-medium">{name}</span>.
      </p>
      <nav className="text-sm">
        <a href="/organizations/" className="font-medium text-slate-900 underline">
          Verification queue →
        </a>
      </nav>
      <button
        type="button"
        onClick={onSignOut}
        className="w-fit rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white"
      >
        Sign out
      </button>
    </main>
  );
}
