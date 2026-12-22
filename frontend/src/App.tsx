import { useEffect, useReducer, useCallback, useState } from 'react';
import type { AuthState, Member } from './types';
import LoginPage from './components/LoginPage';
import ConsentPage from './components/ConsentPage';
import PendingPage from './components/PendingPage';
import Directory from './components/Directory';
import RecruiterApp from './components/RecruiterApp';
import StillLooking from './components/StillLooking';
import Unsubscribe from './components/Unsubscribe';

const isRecruiterHash = () => window.location.hash.startsWith('#/recruiters');
// The link in the 80-day "still open to new roles?" reminder email
const stillLookingHash = () => window.location.hash.match(/^#\/still-looking\/([0-9a-f]{48})$/)?.[1] ?? null;

// The personal unsubscribe link in newsletter emails
const unsubscribeHash = () => window.location.hash.match(/^#\/unsubscribe\/([0-9a-f]{48})$/)?.[1] ?? null;

const SESSION_KEY = 'tld_session';

type Action =
  | { type: 'SET_LOADING' }
  | { type: 'SET_AUTH'; user: Member; sessionToken: string }
  | { type: 'CONSENT_GIVEN' }
  | { type: 'SET_IDLE' }
  | { type: 'UPDATE_USER'; user: Member };

function resolvePhase(user: Member): AuthState['phase'] {
  if (!user.consent_given) return 'consent';
  return user.status;
}

function reducer(state: AuthState, action: Action): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, phase: 'loading' };
    case 'SET_AUTH':
      return { phase: resolvePhase(action.user), sessionToken: action.sessionToken, user: action.user };
    case 'CONSENT_GIVEN':
      return { ...state, phase: state.user!.status };
    case 'UPDATE_USER':
      return { ...state, user: action.user, phase: resolvePhase(action.user) };
    case 'SET_IDLE':
      return { phase: 'idle', sessionToken: null, user: null };
  }
}

// Recruiters use a separate app at #/recruiters with its own accounts and sessions
export default function App() {
  const [recruiterMode, setRecruiterMode] = useState(isRecruiterHash);
  const [stillLookingToken, setStillLookingToken] = useState(stillLookingHash);
  const [unsubscribeToken, setUnsubscribeToken] = useState(unsubscribeHash);
  useEffect(() => {
    const onHash = () => {
      setRecruiterMode(isRecruiterHash());
      setStillLookingToken(stillLookingHash());
      setUnsubscribeToken(unsubscribeHash());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  if (unsubscribeToken) return <Unsubscribe token={unsubscribeToken} />;
  if (stillLookingToken) return <StillLooking token={stillLookingToken} />;
  return recruiterMode ? <RecruiterApp /> : <MemberApp />;
}

function MemberApp() {
  const [signInError, setSignInError] = useState('');
  const [state, dispatch] = useReducer(reducer, {
    phase: 'idle',
    sessionToken: null,
    user: null,
  });

  // Apply high-contrast class whenever the user preference changes
  useEffect(() => {
    if (state.user?.high_contrast) {
      document.documentElement.classList.add('hc');
    } else {
      document.documentElement.classList.remove('hc');
    }
  }, [state.user?.high_contrast]);

  const handleSignIn = useCallback(async (credential: string) => {
    dispatch({ type: 'SET_LOADING' });
    setSignInError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json() as { sessionToken?: string; user?: Member; error?: string };
      if (!res.ok || !data.sessionToken || !data.user) throw new Error(data.error ?? 'Auth failed');
      localStorage.setItem(SESSION_KEY, data.sessionToken);
      dispatch({ type: 'SET_AUTH', user: data.user, sessionToken: data.sessionToken });
    } catch (e) {
      setSignInError((e as Error).message === 'Auth failed' ? '' : (e as Error).message);
      dispatch({ type: 'SET_IDLE' });
    }
  }, []);

  const handleSignOut = useCallback(() => {
    const token = localStorage.getItem(SESSION_KEY);
    if (token) {
      fetch('/api/session', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem(SESSION_KEY);
    window.google?.accounts.id.disableAutoSelect();
    dispatch({ type: 'SET_IDLE' });
  }, []);

  // Resume session on mount
  useEffect(() => {
    const token = localStorage.getItem(SESSION_KEY);
    if (!token) return;
    dispatch({ type: 'SET_LOADING' });
    fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data: { user?: Member }) => {
        if (data.user) {
          dispatch({ type: 'SET_AUTH', user: data.user, sessionToken: token });
        } else {
          localStorage.removeItem(SESSION_KEY);
          dispatch({ type: 'SET_IDLE' });
        }
      })
      .catch(() => {
        localStorage.removeItem(SESSION_KEY);
        dispatch({ type: 'SET_IDLE' });
      });
  }, []);

  if (state.phase === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-[3px] border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (state.phase === 'idle') return <LoginPage onCredential={handleSignIn} error={signInError} />;

  if (state.phase === 'consent') {
    return (
      <ConsentPage
        user={state.user!}
        sessionToken={state.sessionToken!}
        onConsent={() => dispatch({ type: 'CONSENT_GIVEN' })}
        onSignOut={handleSignOut}
      />
    );
  }

  if (state.phase === 'pending') {
    return <PendingPage onSignOut={handleSignOut} user={state.user!} />;
  }

  return (
    <Directory
      sessionToken={state.sessionToken!}
      currentUser={state.user!}
      onUserUpdate={(user) => dispatch({ type: 'UPDATE_USER', user })}
      onSignOut={handleSignOut}
    />
  );
}
