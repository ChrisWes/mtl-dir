import { useCallback, useEffect, useState } from 'react';

// Admin: recruiter accounts, kept apart from the member list above it.

interface AdminRecruiter {
  id: number;
  email: string;
  name: string | null;
  agency: string | null;
  linkedin_url: string | null;
  status: 'pending' | 'approved' | 'revoked';
  terms_accepted_at: string | null;
  access_until: string | null;
  created_at: string;
  introductions: number;
}

const ukDate = (s: string | null) =>
  s ? new Date(s.replace(' ', 'T') + (s.endsWith('Z') ? '' : 'Z')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export default function RecruiterAdmin({ sessionToken }: { sessionToken: string }) {
  const [recruiters, setRecruiters] = useState<AdminRecruiter[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const headers = { Authorization: `Bearer ${sessionToken}`, 'Content-Type': 'application/json' };

  const load = useCallback(() => {
    fetch('/api/admin/recruiters', { headers: { Authorization: `Bearer ${sessionToken}` } })
      .then(async (r) => {
        const d = await r.json() as { recruiters?: AdminRecruiter[]; error?: string };
        if (!r.ok || !d.recruiters) throw new Error(d.error ?? 'Could not load recruiters');
        setRecruiters(d.recruiters);
      })
      .catch((e) => setError((e as Error).message));
  }, [sessionToken]);

  useEffect(load, [load]);

  const act = async (id: number, method: 'PATCH' | 'DELETE', body: Record<string, unknown>) => {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch('/api/admin/recruiters', { method, headers, body: JSON.stringify({ id, ...body }) });
      const d = await res.json() as { error?: string };
      if (!res.ok) throw new Error(d.error ?? 'Action failed');
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
      setConfirmDelete(null);
    }
  };

  return (
    <section className="flex flex-col gap-3 pt-6 mt-2 border-t border-zinc-800">
      <div>
        <h2 className="font-display text-xl font-bold text-zinc-100">Recruiters</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Separate from membership. Sign-up page: <span className="font-mono">mtl.yaxy.uk/#/recruiters</span>. Approval gives 12 months' access.
        </p>
      </div>

      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}

      {recruiters === null && !error ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : recruiters?.length === 0 ? (
        <p className="text-sm text-zinc-500">No recruiters have signed up yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {recruiters?.map((r) => {
            const awaitingTerms = !r.terms_accepted_at;
            const label = awaitingTerms ? 'Started sign-up' : r.status === 'approved' ? `Approved until ${ukDate(r.access_until)}` : r.status === 'revoked' ? 'Revoked' : 'Waiting for approval';
            const tone = r.status === 'approved' ? 'bg-emerald-500/15 text-emerald-400' : r.status === 'revoked' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/15 text-amber-300';
            return (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-100 truncate">
                    {r.name ?? r.email}{r.agency ? <span className="text-zinc-500 font-normal">, {r.agency}</span> : null}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">
                    {r.email} · signed up {ukDate(r.created_at)} · {r.introductions} introduction{r.introductions === 1 ? '' : 's'}
                    {r.linkedin_url && <> · <a href={r.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">LinkedIn</a></>}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${tone}`}>{label}</span>
                <div className="flex gap-2">
                  {!awaitingTerms && r.status !== 'approved' && (
                    <button disabled={busyId === r.id} onClick={() => act(r.id, 'PATCH', { action: 'approve' })}
                      className="text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 px-3 py-1.5 rounded-full">
                      Approve
                    </button>
                  )}
                  {r.status === 'approved' && (
                    <button disabled={busyId === r.id} onClick={() => act(r.id, 'PATCH', { action: 'approve' })}
                      title="Extend access to 12 months from today"
                      className="text-xs font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 px-3 py-1.5 rounded-full">
                      Renew 12 months
                    </button>
                  )}
                  {r.status === 'approved' && (
                    <button disabled={busyId === r.id} onClick={() => act(r.id, 'PATCH', { action: 'revoke' })}
                      className="text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 px-3 py-1.5 rounded-full">
                      Revoke
                    </button>
                  )}
                  {confirmDelete === r.id ? (
                    <>
                      <button disabled={busyId === r.id} onClick={() => act(r.id, 'DELETE', {})}
                        className="text-xs font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 px-3 py-1.5 rounded-full">
                        Delete for good
                      </button>
                      <button onClick={() => setConfirmDelete(null)} className="text-xs text-zinc-500 px-2">Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmDelete(r.id)} className="text-xs text-zinc-500 hover:text-red-400 px-2">Delete</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
