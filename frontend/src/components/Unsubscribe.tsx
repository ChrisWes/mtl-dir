import { useState } from 'react';
import mtlLogo from '../assets/mtl-light.webp';

// Opened from the unsubscribe link in newsletter emails: #/unsubscribe/<token>.
// Works without signing in; the token in the link is the permission.
export default function Unsubscribe({ token }: { token: string }) {
  const [state, setState] = useState<'ask' | 'busy' | 'unsubscribed' | 'resubscribed' | 'error'>('ask');
  const [message, setMessage] = useState('');

  const send = async (action: 'unsubscribe' | 'resubscribe') => {
    setState('busy');
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action }),
      });
      const d = await res.json() as { subscribed?: boolean; error?: string };
      if (!res.ok) throw new Error(d.error ?? 'Something went wrong.');
      setState(d.subscribed ? 'resubscribed' : 'unsubscribed');
    } catch (e) {
      setMessage((e as Error).message);
      setState('error');
    }
  };

  const button = 'py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-full';

  return (
    <div className="min-h-screen bg-[#eef7f4] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-lg shadow-slate-900/5 flex flex-col items-center text-center gap-5">
        <img src={mtlLogo} alt="Midlands Tech Leaders" className="w-20 h-20 rounded-full" />

        {(state === 'ask' || state === 'busy') && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">Unsubscribe from the newsletter?</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              You'll stop getting the Midlands Tech Leaders member newsletter. You'll still get emails about your membership.
            </p>
            <button disabled={state === 'busy'} onClick={() => send('unsubscribe')} className={`w-full ${button}`}>
              Unsubscribe
            </button>
          </>
        )}

        {state === 'unsubscribed' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">You've unsubscribed</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              We won't send you the newsletter any more. You can turn it back on in Edit profile on the member directory.
            </p>
            <button onClick={() => send('resubscribe')} className="text-sm text-violet-400 hover:underline">
              Unsubscribed by mistake? Subscribe again
            </button>
          </>
        )}

        {state === 'resubscribed' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">You're subscribed again</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">You'll keep getting the member newsletter.</p>
          </>
        )}

        {state === 'error' && (
          <>
            <h1 className="font-display text-2xl font-bold text-zinc-100">That didn't work</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {message} You can turn the newsletter off in Edit profile on the member directory.
            </p>
          </>
        )}

        <a href="/" className="text-sm text-violet-400 hover:underline">Go to the member directory</a>
      </div>
    </div>
  );
}
