'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Root route redirects to the login screen.
 *
 * Implemented client-side (not via a server redirect or middleware) so the app
 * remains a pure static export served by Apache.
 */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return null;
}
