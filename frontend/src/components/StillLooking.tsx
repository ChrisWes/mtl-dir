import { useState } from 'react';
import mtlLogo from '../assets/mtl-light.webp';

// Opened from the 80-day reminder email: #/still-looking/<token>.
// Works without signing in; the token in the link is the permission.
export default function StillLooking({ token }: { token: string }) {
  const [state, setState] = useState<'ask' | 'busy' | 'kept' | 'stopped' | 'error'>('ask');
  const [message, setMessage] = useState('');

  const answer = async (action: 'keep' | 'stop') => {
    setState('busy');
    try {
      const res = await fetch('/api/candidate/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action }),
      });
      const d = await res.json() as { listed?: boolean; listed_until?: string; error?: string };
      if (!res.ok) throw new Error(d.error ?? 'Something went wrong');
      if (d.listed && d.listed_until) {
        setMessage(new Date(d.listed_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
        setState('kept');
      } else {
        setState('stopped');
      }
    } catch (e) {
      setMessage((e as Error).message);
      setState('error');
    }
  };

  return (
    <div className="min-h-screen bg-[#eef7f4] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-lg shadow-slate-900/5 flex flex-col items-center text-center gap-5">
        <img src={mtlLogo} alt="Midlands Tech Leaders" className="w-20 h-20 rounded-full" />

        {(state === 'ask' || state === 'busy') && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">Still open to new roles?</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Confirm and recruiters will keep seeing your listing for another 90 days.
            </p>
            <div className="w-full flex flex-col gap-3">
              <button disabled={state === 'busy'} onClick={() => answer('keep')}
                className="py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-full">
                Yes, keep me listed
              </button>
              <button disabled={state === 'busy'} onClick={() => answer('stop')}
                className="py-3 text-sm font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 rounded-full">
                No, I'm not looking any more
              </button>
            </div>
          </>
        )}

        {state === 'kept' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">Thanks, you're still listed</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">Recruiters will see your listing until {message}. We'll remind you before then.</p>
          </>
        )}

        {state === 'stopped' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">Done, you're no longer listed</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Recruiters can't see you any more. Your details are saved, so you can switch "Open to new roles" back on in Edit profile whenever you like.
            </p>
          </>
        )}

        {state === 'error' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">That didn't work</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {message} You can still change "Open to new roles" in Edit profile on the member directory.
            </p>
          </>
        )}

        <a href="/" className="text-sm text-violet-400 hover:underline">Go to the member directory</a>
      </div>
    </div>
  );
}
