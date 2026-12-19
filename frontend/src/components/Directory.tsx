import { useState, useEffect, useCallback } from 'react';
import type { DirectoryMember, Member } from '../types';
import { ADMIN_EMAIL } from '../types';
import mtlLogo from '../assets/mtl-light.webp';
import Footer from './Footer';
import MemberCard from './MemberCard';
import MemberProfile from './MemberProfile';
import EditProfile from './EditProfile';
import AdminView from './AdminView';

// Each screen has its own address (#/member/12, #/admin) so the browser's
// Back and Forward buttons move between screens instead of leaving the site.
type Route = { view: 'members' | 'admin' | 'profile'; memberId: number | null };

function parseHash(hash: string): Route {
  if (hash === '#/admin') return { view: 'admin', memberId: null };
  const m = /^#\/member\/(\d+)$/.exec(hash);
  if (m) return { view: 'profile', memberId: Number(m[1]) };
  return { view: 'members', memberId: null };
}

// History entries we created carry this marker, so "back to the list" can use
// the browser's own Back when there is one of ours to return to.
type NavState = { mtl: true; edit?: boolean } | null;
const navState = () => window.history.state as NavState;
const listUrl = () => window.location.pathname + window.location.search;

interface Props {
  sessionToken: string;
  currentUser: Member;
  onUserUpdate: (user: Member) => void;
  onSignOut: () => void;
}

export default function Directory({ sessionToken, currentUser, onUserUpdate, onSignOut }: Props) {
  const isAdmin = currentUser.email === ADMIN_EMAIL;
  const hasFullAccess = !currentUser.access_restricted && !!(currentUser.company && currentUser.location);
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [clickedMember, setClickedMember] = useState<DirectoryMember | null>(null);
  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [showEdit, setShowEdit] = useState(() => !!navState()?.edit);

  useEffect(() => {
    const onPop = () => {
      setRoute(parseHash(window.location.hash));
      setShowEdit(!!navState()?.edit);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((hash: string) => {
    if (hash === window.location.hash) return;
    window.history.pushState({ mtl: true } satisfies NavState, '', hash || listUrl());
    setRoute(parseHash(hash));
    window.scrollTo(0, 0);
  }, []);

  const backToList = useCallback(() => {
    if (navState()?.mtl) {
      window.history.back();
    } else {
      // Opened straight from a link: there is no list entry behind us to go back to
      window.history.replaceState(null, '', listUrl());
      setRoute({ view: 'members', memberId: null });
    }
  }, []);

  const openEdit = useCallback(() => {
    window.history.pushState({ mtl: true, edit: true } satisfies NavState, '', window.location.href);
    setShowEdit(true);
  }, []);

  const closeEdit = useCallback(() => {
    if (navState()?.edit) window.history.back();
    else setShowEdit(false);
  }, []);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);

      const res = await fetch(`/api/members?${params}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json() as { members?: DirectoryMember[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Failed to load');
      setMembers(data.members ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sessionToken, search]);

  useEffect(() => {
    const t = setTimeout(fetchMembers, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchMembers, search]);

  const shown = onlyOpen ? members.filter((m) => m.open_to_roles) : members;

  const selectedMember = route.memberId === null
    ? null
    : members.find((m) => m.id === route.memberId) ?? (clickedMember?.id === route.memberId ? clickedMember : null);
  const view: Route['view'] =
    route.view === 'admin' && isAdmin ? 'admin'
    : route.view === 'profile' && hasFullAccess && selectedMember ? 'profile'
    : 'members';

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="bg-zinc-950/90 border-b border-zinc-800/80 sticky top-0 z-40 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <img src={mtlLogo} alt="Midlands Tech Leaders" className="w-9 h-9 shrink-0" />

          {/* Nav tabs */}
          <div className="flex items-center gap-1 flex-1">
            <button
              onClick={() => navigate('')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                view === 'members'
                  ? 'bg-zinc-800 text-zinc-100 font-medium'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
              }`}
            >
              Directory
            </button>
            {isAdmin && (
              <button
                onClick={() => navigate('#/admin')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  view === 'admin'
                    ? 'bg-zinc-800 text-zinc-100 font-medium'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                }`}
              >
                Admin
              </button>
            )}
          </div>

          <button
            onClick={openEdit}
            className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            {currentUser.avatar_url ? (
              <img src={currentUser.avatar_url} alt="" className="w-6 h-6 rounded-full ring-1 ring-zinc-700" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-400 text-xs font-semibold flex items-center justify-center">
                {(currentUser.name ?? currentUser.email)[0].toUpperCase()}
              </div>
            )}
            <span className="hidden sm:block max-w-[120px] truncate">{currentUser.name ?? 'Profile'}</span>
          </button>

          <button
            onClick={onSignOut}
            className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-colors"
            title="Sign out"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
          </button>
        </div>
      </header>

      {view === 'admin' && <AdminView sessionToken={sessionToken} onBack={backToList} />}

      {view === 'profile' && selectedMember && (
        <MemberProfile member={selectedMember} onBack={backToList} />
      )}

      <main className={`max-w-5xl mx-auto px-4 py-6 flex flex-col gap-5 ${view !== 'members' ? 'hidden' : ''}`}>
        {/* Search bar */}
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z" />
          </svg>
          <input
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-600 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-colors"
            placeholder="Search members…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-300 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Title */}
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-100 ">Midlands Tech Leaders</h1>
          <p className="text-xs text-zinc-500 mt-1 tracking-wide">
            {loading ? 'Loading…' : `${shown.length} member${shown.length !== 1 ? 's' : ''}${onlyOpen ? ' open to new roles' : ' · approved'}`}
          </p>
          {hasFullAccess && (
            <button
              type="button"
              aria-pressed={onlyOpen}
              onClick={() => setOnlyOpen((v) => !v)}
              className={`mt-3 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                onlyOpen
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {onlyOpen ? '✓ ' : ''}Open to new roles
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">{error}</div>
        )}

        {/* Restricted view: banner + name-only list */}
        {!hasFullAccess && (
          <>
            <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
              <svg className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-amber-300">Please complete your profile to see the full directory</p>
                <p className="text-xs text-amber-400/70 mt-0.5">Add your company and location to unlock member details.</p>
              </div>
              <button
                onClick={openEdit}
                className="shrink-0 text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-2 transition-colors"
              >
                Edit profile →
              </button>
            </div>
            {!loading && (
              <div className="flex flex-col gap-2">
                {members.map((m) => {
                  const initials = (m.name ?? 'Member').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
                  return (
                    <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 flex items-center gap-3">
                      {m.avatar_url ? (
                        <img src={m.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-zinc-700" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-violet-500/15 text-violet-400 flex items-center justify-center text-xs font-semibold shrink-0">
                          {initials}
                        </div>
                      )}
                      <span className="text-sm text-zinc-300">{m.name ?? 'Member'}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Full access: card grid */}
        {hasFullAccess && !loading && shown.length === 0 && !error && (
          <div className="text-center py-20 text-zinc-700">
            <svg className="w-10 h-10 mx-auto mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 16.318A4.486 4.486 0 0012.016 15a4.486 4.486 0 00-3.198 1.318M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
            </svg>
            <p className="text-sm">No members found</p>
          </div>
        )}
        {hasFullAccess && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shown.map((m) => (
              <MemberCard key={m.id} member={m} onClick={() => { setClickedMember(m); navigate(`#/member/${m.id}`); }} />
            ))}
          </div>
        )}
      </main>

      <Footer />

      {showEdit && (
        <EditProfile
          user={currentUser}
          sessionToken={sessionToken}
          onSave={(updated) => { onUserUpdate(updated); closeEdit(); }}
          onClose={closeEdit}
        />
      )}
    </div>
  );
}
