'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest, ApiError } from '../../lib/api';
import { getSession } from '../../lib/auth';

interface Organization {
  id: string;
  legalName: string;
  registrationNumber: string;
  region: string;
  city: string;
  verificationState: string;
  createdAt: string;
}

/**
 * The verification queue (FM-02, FR-018 to FR-022). Lists pending applications and lets an
 * administrator approve, reject or return one for documents. Client-side fetching only, as the
 * panel is a static export; the session token authorises each call.
 */
export default function VerificationQueuePage() {
  const router = useRouter();
  const [queue, setQueue] = useState<Organization[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const token = (): string => getSession()?.accessToken ?? '';

  const load = useCallback(async () => {
    try {
      setQueue(await apiRequest<Organization[]>('/admin/organizations', { token: token() }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load the queue.');
    }
  }, []);

  useEffect(() => {
    if (!getSession()) {
      router.replace('/login');
      return;
    }
    void load();
  }, [router, load]);

  const act = async (id: string, path: string, body: unknown) => {
    setBusyId(id);
    setError(null);
    try {
      await apiRequest(`/admin/organizations/${id}/${path}`, {
        method: 'POST',
        body,
        token: token(),
      });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'The action failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (!queue) return <main className="p-6 text-sm">{error ?? 'Loading…'}</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 text-2xl font-semibold">Verification queue</h1>
      <p className="mb-6 text-sm text-slate-500">Pending applications awaiting a decision.</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {queue.length === 0 && <p className="text-sm text-slate-500">The queue is empty.</p>}

      <ul className="space-y-4">
        {queue.map((org) => (
          <li key={org.id} className="rounded border border-slate-200 p-4">
            <div className="font-medium">{org.legalName}</div>
            <div className="text-sm text-slate-500">
              {org.registrationNumber} · {org.city}, {org.region}
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={busyId === org.id}
                onClick={() => act(org.id, 'approve', {})}
                className="rounded bg-green-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busyId === org.id}
                onClick={() =>
                  act(org.id, 'request-documents', {
                    note: 'Please re-upload a legible certificate.',
                  })
                }
                className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium disabled:opacity-60"
              >
                Request documents
              </button>
              <button
                type="button"
                disabled={busyId === org.id}
                onClick={() =>
                  act(org.id, 'reject', {
                    reason: 'Documents could not be verified against the register.',
                  })
                }
                className="rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 disabled:opacity-60"
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
