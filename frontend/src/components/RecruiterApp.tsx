import { useCallback, useEffect, useMemo, useState } from 'react';
import mtlLogo from '../assets/mtl-light.webp';
import { NOTICE_PERIODS, WORK_ARRANGEMENTS, WORK_TYPES } from '../types';
import GoogleButton from './GoogleButton';

// Recruiter access, at mtl.yaxy.uk/#/recruiters. A separate system from the
// member directory: its own accounts, sessions and stored token.

const TOKEN_KEY = 'mtl_recruiter_session';

interface Recruiter {
  id: number;
  email: string;
  name: string | null;
  avatar_url: string | null;
  agency: string | null;
  linkedin_url: string | null;
  status: 'pending' | 'approved' | 'revoked';
  terms_accepted: boolean;
  access_until: string | null;
  has_access: boolean;
}

interface Candidate {
  ref: string;
  named: boolean;
  roles_sought: string | null;
  work_types: string[];
  work_arrangements: string[];
  work_locations: string[];
  notice_period: string | null;
  salary_min: number | null;
  salary_max: number | null;
  day_rate_min: number | null;
  day_rate_max: number | null;
  outside_ir35_only: boolean;
  updated_at: string | null;
  name: string | null;
  current_role: string | null;
  company: string | null;
  location: string | null;
  linkedin_url: string | null;
  contact_email: string | null;
  introduction_requested: boolean;
}

export const RECRUITER_TERMS = [
  'Midlands Tech Leaders is a community of practitioners. Members who are open to new roles have chosen to share their details with vetted recruiters, and that trust is what makes this list worth having.',
  'Please contact candidates only through "Request an introduction". There are lots of ways to find out who they are but it helps us to judge the value of this service to you and our members if you play fair!',
  'Use the list only to put candidates forward for real roles. Do not copy, export, share or resell it, or add candidates to mailing lists.',
  'Describe the role honestly in your introduction requests. Candidates decide whether to reply.',
  'Access is for you personally and runs until the date shown. Midlands Tech Leaders can suspend or end access at any time.',
];

const INSIDE_IR35 = 'Will work inside IR35';

const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });

export default function RecruiterApp() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [recruiter, setRecruiter] = useState<Recruiter | null>(null);
  const [loading, setLoading] = useState(!!token);
  const [signInError, setSignInError] = useState('');

  const signOut = useCallback(() => {
    if (token) fetch('/api/recruiter/session', { method: 'DELETE', headers: authHeaders(token) }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    window.google?.accounts.id.disableAutoSelect();
    setToken(null);
    setRecruiter(null);
  }, [token]);

  // Resume a saved session
  useEffect(() => {
    if (!token || recruiter) return;
    fetch('/api/recruiter/me', { headers: authHeaders(token) })
      .then((r) => r.json())
      .then((d: { recruiter?: Recruiter }) => {
        if (d.recruiter) setRecruiter(d.recruiter);
        else { localStorage.removeItem(TOKEN_KEY); setToken(null); }
      })
      .catch(() => { localStorage.removeItem(TOKEN_KEY); setToken(null); })
      .finally(() => setLoading(false));
  }, [token, recruiter]);

  const signedIn = useCallback((sessionToken: string, r: Recruiter) => {
    localStorage.setItem(TOKEN_KEY, sessionToken);
    setToken(sessionToken);
    setRecruiter(r);
  }, []);

  const handleCredential = useCallback(async (credential: string) => {
    setSignInError('');
    setLoading(true);
    try {
      const res = await fetch('/api/recruiter/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const d = await res.json() as { sessionToken?: string; recruiter?: Recruiter; error?: string };
      if (!res.ok || !d.sessionToken || !d.recruiter) throw new Error(d.error ?? 'Sign-in failed');
      signedIn(d.sessionToken, d.recruiter);
    } catch (e) {
      setSignInError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [signedIn]);

  if (loading) {
    return (
      <Shell>
        <div className="flex justify-center py-24">
          <div className="w-8 h-8 border-[3px] border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Shell>
    );
  }

  if (!token || !recruiter) return <SignIn onCredential={handleCredential} onSignedIn={signedIn} error={signInError} />;

  if (!recruiter.terms_accepted) {
    return <Details recruiter={recruiter} token={token} onSaved={setRecruiter} onSignOut={signOut} />;
  }

  if (!recruiter.has_access) return <NoAccess recruiter={recruiter} onSignOut={signOut} />;

  return <Candidates recruiter={recruiter} token={token} onSignOut={signOut} />;
}

// ── Layout pieces ─────────────────────────────────────────────────────────────

function Shell({ children, recruiter, onSignOut }: { children: React.ReactNode; recruiter?: Recruiter; onSignOut?: () => void }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <header className="bg-zinc-900 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <img src={mtlLogo} alt="" className="w-9 h-9 rounded-full" />
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-zinc-100 leading-tight">Midlands Tech Leaders</p>
            <p className="text-xs text-zinc-500">Recruiter access</p>
          </div>
          {recruiter && onSignOut && (
            <>
              <span className="hidden sm:block text-sm text-zinc-400 truncate max-w-[220px]">
                {recruiter.name}{recruiter.agency ? `, ${recruiter.agency}` : ''}
              </span>
              <button onClick={onSignOut} className="text-sm text-zinc-500 hover:text-zinc-200 px-2.5 py-1.5 rounded-lg hover:bg-zinc-800">
                Sign out
              </button>
            </>
          )}
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="text-xs text-zinc-600 text-center py-6 px-4">
        Recruiter access is provided by Midlands Tech Leaders. Questions: chris@midlandstechleaders.co.uk
      </footer>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-lg shadow-slate-900/5">{children}</div>;
}

function ErrorBox({ message }: { message: string }) {
  return message ? <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{message}</p> : null;
}

// ── Sign in ──────────────────────────────────────────────────────────────────

function SignIn({ onCredential, onSignedIn, error }: {
  onCredential: (c: string) => void; onSignedIn: (token: string, r: Recruiter) => void; error: string;
}) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState('');

  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await res.json() as { ok?: boolean; sessionToken?: string; recruiter?: Recruiter; error?: string };
    if (!res.ok) throw new Error(d.error ?? 'Something went wrong');
    return d;
  };

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setCodeError('');
    try {
      await post('/api/recruiter/code/request', { email });
      setCodeSent(true);
      setCode('');
    } catch (err) {
      setCodeError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setCodeError('');
    try {
      const d = await post('/api/recruiter/code/verify', { email, code });
      if (d.sessionToken && d.recruiter) onSignedIn(d.sessionToken, d.recruiter);
    } catch (err) {
      setCodeError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full px-3 py-2.5 text-sm bg-white border border-zinc-700 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20';
  const button = 'w-full py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-full';

  return (
    <Shell>
      <div className="max-w-md mx-auto px-4 py-12 flex flex-col gap-6">
        <Card>
          <div className="flex flex-col items-center text-center gap-5">
            <img src={mtlLogo} alt="Midlands Tech Leaders" className="w-24 h-24 rounded-full" />
            <div>
              <h1 className="font-display text-2xl font-bold text-zinc-100">Recruiter access</h1>
              <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                Many of our members are ready to talk about new roles or are between jobs. Sign up here to view
                and search that list and ask for introductions. Your account will need to be approved by our
                admins - we'll get onto it asap.
              </p>
            </div>

            {!codeSent ? (
              <form onSubmit={sendCode} className="w-full flex flex-col gap-3 text-left">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-zinc-500 uppercase tracking-widest">Work email</span>
                  <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@agency.co.uk" className={input} />
                </label>
                <button type="submit" disabled={busy || !email.trim()} className={button}>
                  {busy ? 'Sending…' : 'Email me a sign-in code'}
                </button>
              </form>
            ) : (
              <form onSubmit={verify} className="w-full flex flex-col gap-3 text-left">
                <p className="text-sm text-zinc-400 text-center">
                  We've sent a 6-digit code to <strong className="text-zinc-200">{email.trim()}</strong>. Please use it within 15 minutes.
                </p>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-zinc-500 uppercase tracking-widest">Sign-in code</span>
                  <input
                    inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus
                    value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
                    placeholder="123456" className={`${input} text-center text-lg tracking-[0.4em] font-mono`}
                  />
                </label>
                <button type="submit" disabled={busy || code.replace(/\s/g, '').length !== 6} className={button}>
                  {busy ? 'Checking…' : 'Sign in'}
                </button>
                <div className="flex justify-between text-xs">
                  <button type="button" onClick={() => { setCodeSent(false); setCodeError(''); }} className="text-zinc-500 hover:text-zinc-200">Use a different email</button>
                  <button type="button" disabled={busy} onClick={() => sendCode()} className="text-violet-400 hover:underline">Send a new code</button>
                </div>
              </form>
            )}

            <ErrorBox message={codeError} />

            <div className="w-full flex items-center gap-3 text-xs text-zinc-500">
              <span className="flex-1 h-px bg-zinc-800" />or<span className="flex-1 h-px bg-zinc-800" />
            </div>
            <GoogleButton onCredential={onCredential} />
            <ErrorBox message={error} />
            <p className="text-xs text-zinc-500 leading-relaxed">
              Once signed in, you stay signed in on this browser for 28 days, so you won't need a new code each visit.
              Please use your work email. Members of Midlands Tech Leaders can't use their member account here.
            </p>
          </div>
        </Card>
      </div>
    </Shell>
  );
}

// ── Details and terms ───────────────────────────────────────────────────────

function Details({ recruiter, token, onSaved, onSignOut }: {
  recruiter: Recruiter; token: string; onSaved: (r: Recruiter) => void; onSignOut: () => void;
}) {
  const [name, setName] = useState(recruiter.name ?? '');
  const [agency, setAgency] = useState(recruiter.agency ?? '');
  const [linkedin, setLinkedin] = useState(recruiter.linkedin_url ?? '');
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/recruiter/me', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({ name, agency, linkedin_url: linkedin.trim(), accept_terms: agreed }),
      });
      const d = await res.json() as { recruiter?: Recruiter; error?: string };
      if (!res.ok || !d.recruiter) throw new Error(d.error ?? 'Could not save');
      onSaved(d.recruiter);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Shell recruiter={recruiter} onSignOut={onSignOut}>
      <form onSubmit={submit} className="max-w-xl mx-auto px-4 py-10 flex flex-col gap-6">
        <Card>
          <h1 className="font-display text-2xl font-bold text-zinc-100">About you</h1>
          <p className="text-sm text-zinc-400 mt-1">We pass your name, business and LinkedIn profile to our members when you ask for an intro.</p>
          <div className="mt-6 flex flex-col gap-4">
            <TextField label="Your name" value={name} onChange={setName} required />
            <TextField label="Agency or company" value={agency} onChange={setAgency} required />
            <TextField label="LinkedIn profile (optional)" value={linkedin} onChange={setLinkedin} placeholder="https://www.linkedin.com/in/your-name" />
            <p className="text-xs text-zinc-500">Signed in as {recruiter.email}</p>
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-xl font-bold text-zinc-100">Recruiter terms</h2>
          <ul className="mt-4 flex flex-col gap-3 list-disc pl-5 text-sm text-zinc-400 leading-relaxed">
            {RECRUITER_TERMS.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <label className="mt-6 flex items-start gap-3 text-sm text-zinc-300 cursor-pointer">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 w-4 h-4 accent-violet-500" />
            <span>I agree to the recruiter terms</span>
          </label>
        </Card>

        <ErrorBox message={error} />
        <button
          type="submit"
          disabled={saving || !agreed || !name.trim() || !agency.trim()}
          className="py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-full"
        >
          {saving ? 'Sending…' : 'Request recruiter access'}
        </button>
      </form>
    </Shell>
  );
}

function TextField({ label, value, onChange, required, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-zinc-500 uppercase tracking-widest">{label}</span>
      <input
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 text-sm bg-white border border-zinc-700 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
      />
    </label>
  );
}

// ── Pending, revoked or expired ─────────────────────────────────────────────

function NoAccess({ recruiter, onSignOut }: { recruiter: Recruiter; onSignOut: () => void }) {
  const expired = recruiter.status === 'approved';
  const [title, body] =
    recruiter.status === 'pending'
      ? ['Thanks, your request is with us', "We review every recruiter personally and will email you when your access is approved."]
      : expired
      ? ['Your access has ended', 'Your recruiter access has reached its end date. Email chris@midlandstechleaders.co.uk if you would like to renew it.']
      : ['Recruiter access is not available', 'Your recruiter access is not active. Email chris@midlandstechleaders.co.uk if you think this is a mistake.'];
  return (
    <Shell recruiter={recruiter} onSignOut={onSignOut}>
      <div className="max-w-md mx-auto px-4 py-12">
        <Card>
          <h1 className="font-display text-2xl font-bold text-zinc-100">{title}</h1>
          <p className="text-sm text-zinc-400 mt-3 leading-relaxed">{body}</p>
        </Card>
      </div>
    </Shell>
  );
}

// ── Candidates ───────────────────────────────────────────────────────────────

const money = (n: number) => `£${n.toLocaleString('en-GB')}`;
function range(min: number | null, max: number | null, suffix: string): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return min === max ? `${money(min)}${suffix}` : `${money(min)} to ${money(max)}${suffix}`;
  return min !== null ? `From ${money(min)}${suffix}` : `Up to ${money(max!)}${suffix}`;
}

function Candidates({ recruiter, token, onSignOut }: { recruiter: Recruiter; token: string; onSignOut: () => void }) {
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [error, setError] = useState('');
  const [types, setTypes] = useState<string[]>([]);
  const [arrangements, setArrangements] = useState<string[]>([]);
  const [place, setPlace] = useState('');
  const [maxNotice, setMaxNotice] = useState('');
  const [salaryBudget, setSalaryBudget] = useState('');
  const [dayRateBudget, setDayRateBudget] = useState('');
  const [insideIr35, setInsideIr35] = useState(false);
  const [introFor, setIntroFor] = useState<Candidate | null>(null);

  const load = useCallback(() => {
    fetch('/api/recruiter/candidates', { headers: authHeaders(token) })
      .then(async (r) => {
        const d = await r.json() as { candidates?: Candidate[]; error?: string };
        if (!r.ok || !d.candidates) throw new Error(d.error ?? 'Could not load candidates');
        setCandidates(d.candidates);
      })
      .catch((e) => setError((e as Error).message));
  }, [token]);

  useEffect(load, [load]);

  const shown = useMemo(() => {
    if (!candidates) return [];
    const noticeLimit = maxNotice ? NOTICE_PERIODS.indexOf(maxNotice) : -1;
    const salary = Number(salaryBudget) || null;
    const dayRate = Number(dayRateBudget) || null;
    const q = place.trim().toLowerCase();
    return candidates.filter((c) =>
      (types.length === 0 || c.work_types.some((t) => types.includes(t))) &&
      (arrangements.length === 0 || c.work_arrangements.some((a) => arrangements.includes(a))) &&
      (!q || c.work_locations.some((l) => l.toLowerCase().includes(q)) || !!c.location?.toLowerCase().includes(q)) &&
      (noticeLimit < 0 || !c.notice_period || NOTICE_PERIODS.indexOf(c.notice_period) <= noticeLimit) &&
      (salary === null || c.salary_min === null || c.salary_min <= salary) &&
      (dayRate === null || c.day_rate_min === null || c.day_rate_min <= dayRate) &&
      (!insideIr35 || !c.outside_ir35_only),
    );
  }, [candidates, types, arrangements, place, maxNotice, salaryBudget, dayRateBudget, insideIr35]);

  const toggle = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const accessUntil = recruiter.access_until
    ? new Date(recruiter.access_until.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <Shell recruiter={recruiter} onSignOut={onSignOut}>
      <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col gap-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-zinc-100">Candidates</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Members who are open to new roles. Most profiles are anonymous: ask for an introduction and the member decides whether to reply.
            {accessUntil && ` Your access runs until ${accessUntil}.`}
          </p>
        </div>

        {/* Filters */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-4">
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <FilterChips label="Type of work" options={WORK_TYPES} selected={types} onToggle={(x) => setTypes(toggle(types, x))} />
            <FilterChips label="Working" options={WORK_ARRANGEMENTS} selected={arrangements} onToggle={(x) => setArrangements(toggle(arrangements, x))} />
            {/* Hides candidates who only want contracts outside IR35 */}
            <FilterChips label="IR35" options={[INSIDE_IR35]} selected={insideIr35 ? [INSIDE_IR35] : []} onToggle={() => setInsideIr35(!insideIr35)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <FilterInput label="Location" value={place} onChange={setPlace} placeholder="e.g. Birmingham" />
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-500">Notice at most</span>
              <select value={maxNotice} onChange={(e) => setMaxNotice(e.target.value)} className="px-3 py-2 text-sm bg-white border border-zinc-700 rounded-xl text-zinc-200">
                <option value="">Any</option>
                {NOTICE_PERIODS.map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <FilterInput label="Salary budget (£ a year)" value={salaryBudget} onChange={(v) => setSalaryBudget(v.replace(/\D/g, ''))} placeholder="e.g. 110000" />
            <FilterInput label="Day rate budget (£, inside IR35)" value={dayRateBudget} onChange={(v) => setDayRateBudget(v.replace(/\D/g, ''))} placeholder="e.g. 800" />
          </div>
        </div>

        <ErrorBox message={error} />

        {candidates === null && !error ? (
          <div className="flex justify-center py-16">
            <div className="w-7 h-7 border-[3px] border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : candidates && (
          <>
            <p className="text-xs text-zinc-500">
              {shown.length} of {candidates.length} candidate{candidates.length === 1 ? '' : 's'}
            </p>
            {shown.length === 0 ? (
              <p className="text-center py-12 text-sm text-zinc-500">
                {candidates.length === 0 ? 'No members are open to new roles at the moment.' : 'No candidates match these filters.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {shown.map((c) => <CandidateCard key={c.ref} c={c} onIntro={() => setIntroFor(c)} />)}
              </div>
            )}
          </>
        )}
      </div>

      {introFor && (
        <IntroDialog
          candidate={introFor}
          token={token}
          onClose={() => setIntroFor(null)}
          onSent={() => {
            setCandidates((list) => list?.map((c) => (c.ref === introFor.ref ? { ...c, introduction_requested: true } : c)) ?? null);
            setIntroFor(null);
          }}
        />
      )}
    </Shell>
  );
}

function FilterChips({ label, options, selected, onToggle }: { label: string; options: string[]; selected: string[]; onToggle: (x: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-zinc-500">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = selected.includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onToggle(o)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border ${on ? 'bg-violet-500/15 border-violet-500/40 text-violet-400' : 'bg-white border-zinc-700 text-zinc-400 hover:text-zinc-200'}`}>
              {on ? '✓ ' : ''}{o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FilterInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="px-3 py-2 text-sm bg-white border border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-violet-500" />
    </label>
  );
}

function CandidateCard({ c, onIntro }: { c: Candidate; onIntro: () => void }) {
  const facts: [string, string | null][] = [
    ['Type of work', c.work_types.join(', ') || null],
    ['Working', c.work_arrangements.join(', ') || null],
    ['Locations', c.work_locations.join(', ') || null],
    ['Notice', c.notice_period],
    ['Salary', range(c.salary_min, c.salary_max, ' a year')],
    ['Day rate', range(c.day_rate_min, c.day_rate_max, ' a day (inside IR35)')],
    ['IR35', c.outside_ir35_only ? 'Outside IR35 contracts only' : null],
  ];
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-3">
      <div>
        {c.named ? (
          <>
            <p className="font-display text-xl font-bold text-zinc-100">{c.name}</p>
            {(c.current_role || c.company) && (
              <p className="text-sm text-zinc-400">{[c.current_role, c.company].filter(Boolean).join(', ')}</p>
            )}
            {c.location && <p className="text-xs text-zinc-500 mt-0.5">{c.location}</p>}
          </>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Anonymous candidate · {c.ref}</p>
            <p className="font-display text-xl font-bold text-zinc-100 mt-1">{c.roles_sought ?? 'Open to new roles'}</p>
          </>
        )}
        {c.named && c.roles_sought && <p className="text-sm text-zinc-300 mt-2"><span className="text-zinc-500">Looking for:</span> {c.roles_sought}</p>}
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {facts.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-zinc-500">{k}</dt>
            <dd className="text-zinc-300">{v}</dd>
          </div>
        ))}
      </dl>

      {c.named && (c.linkedin_url || c.contact_email) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {c.linkedin_url && <a href={c.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">LinkedIn ↗</a>}
          {c.contact_email && <a href={`mailto:${c.contact_email}`} className="text-violet-400 hover:underline">{c.contact_email}</a>}
        </div>
      )}

      <div className="pt-1 mt-auto">
        {c.introduction_requested ? (
          <p className="text-sm text-emerald-400 font-medium">✓ Introduction requested</p>
        ) : (
          <button onClick={onIntro} className="text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-full">
            Request an introduction
          </button>
        )}
      </div>
    </div>
  );
}

function IntroDialog({ candidate, token, onClose, onSent }: { candidate: Candidate; token: string; onClose: () => void; onSent: () => void }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/recruiter/introductions', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ ref: candidate.ref, message }),
      });
      const d = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(d.error ?? 'Could not send');
      onSent();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl shadow-slate-900/10" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="intro-title">
        <h2 id="intro-title" className="font-display text-xl font-bold text-zinc-100">Request an introduction</h2>
        <p className="text-sm text-zinc-400">
          We'll email {candidate.named ? candidate.name : 'this candidate'} your note with your name, agency and LinkedIn.
          If they're interested, they reply to you directly.
        </p>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={7}
          maxLength={2000}
          placeholder="The role, the organisation (or sector), location, and why you think they'd be a good fit."
          className="w-full px-3 py-2.5 text-sm bg-white border border-zinc-700 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
        <p className="text-xs text-zinc-500 -mt-2">{message.trim().length < 30 ? 'At least 30 characters' : `${message.length} / 2,000`}</p>
        <ErrorBox message={error} />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-full">Cancel</button>
          <button onClick={send} disabled={sending || message.trim().length < 30} className="flex-1 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-full">
            {sending ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </div>
    </div>
  );
}
