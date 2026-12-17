'use client';

import { useEffect, useState } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

type State =
  { kind: 'loading' } | { kind: 'ok'; body: unknown } | { kind: 'error'; message: string };

/**
 * Calls the API health endpoint from the browser, proving the static client can
 * reach the server. All fetching is client-side (this is a static export).
 */
export default function HealthPage() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!API_BASE_URL) {
      setState({ kind: 'error', message: 'NEXT_PUBLIC_API_BASE_URL is not set.' });
      return;
    }

    fetch(`${API_BASE_URL}/health`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`API responded ${res.status}`);
        return res.json();
      })
      .then((body) => setState({ kind: 'ok', body }))
      .catch((error: unknown) =>
        setState({
          kind: 'error',
          message: error instanceof Error ? error.message : 'Unknown error',
        }),
      );
  }, []);

  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <h1 className="mb-4 text-xl font-semibold">API health</h1>
      <p className="mb-4 text-sm text-slate-500">
        Target: <code>{API_BASE_URL || '(unset)'}/health</code>
      </p>

      {state.kind === 'loading' && <p>Checking…</p>}
      {state.kind === 'error' && <p className="text-red-600">Error: {state.message}</p>}
      {state.kind === 'ok' && (
        <pre className="overflow-auto rounded bg-slate-900 p-4 text-xs text-slate-100">
          {JSON.stringify(state.body, null, 2)}
        </pre>
      )}
    </main>
  );
}
