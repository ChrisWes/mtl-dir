import type { DirectoryMember } from '../types';
import { nameLines } from '../names';

interface Props {
  member: DirectoryMember;
  onBack: () => void;
}

export default function MemberProfile({ member, onBack }: Props) {
  const tags = member.ask_me_about ?? [];
  const candidate = member.open_to_roles ? member.candidate : null;
  const initials = (member.name ?? 'Member')
    .split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  return (
    <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-4">
      {/* Back */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-violet-400 self-start transition-colors -ml-1"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back to directory
      </button>

      {/* Profile card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl shadow-slate-900/10">
        <div className="px-6 pt-6 pb-6">
          {/* Avatar */}
          <div className="mb-5">
            {member.avatar_url ? (
              <img src={member.avatar_url} alt="" className="w-20 h-20 rounded-2xl object-cover ring-2 ring-zinc-700 shadow-lg" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-violet-500/20 text-violet-400 flex items-center justify-center text-2xl font-bold ring-2 ring-zinc-700 shadow-lg">
                {initials}
              </div>
            )}
          </div>

          {/* Name */}
          <h1 className="font-display text-3xl leading-tight font-bold text-zinc-100">
            {nameLines(member.name ?? 'Member').map((line, i) => (
              <span key={i} className="block">{line}</span>
            ))}
          </h1>

          {/* Role */}
          {member.role && (
            <p className="mt-1 text-base text-zinc-300">{member.role}</p>
          )}

          {/* Employment status badge */}
          {member.employment_status && (
            <span className={`inline-flex items-center mt-2 text-xs font-semibold px-2.5 py-1 rounded-lg ${
              member.employment_status === 'Open to Work'
                ? 'bg-emerald-500/15 text-emerald-400'
                : member.employment_status === 'Resting'
                ? 'bg-zinc-700/60 text-zinc-400'
                : 'bg-violet-500/15 text-violet-400'
            }`}>
              {member.employment_status}
            </span>
          )}

          {member.open_to_roles && (
            <span className="inline-flex items-center mt-2 ml-2 text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300">
              Open to new roles
            </span>
          )}

          {/* Key facts */}
          <div className="mt-4 flex flex-col gap-2.5">
            {member.company && (
              <Fact icon={<BuildingIcon />} value={member.company} />
            )}
            {member.location && (
              <Fact icon={<PinIcon />} value={member.location} />
            )}
            {member.contact_email && (
              <a href={`mailto:${member.contact_email}`} className="flex items-center gap-3 group">
                <span className="text-zinc-600 group-hover:text-violet-400 transition-colors shrink-0"><MailIcon /></span>
                <span className="text-sm text-zinc-400 group-hover:text-violet-300 transition-colors">{member.contact_email}</span>
              </a>
            )}
            {member.secondary_email && (
              <a href={`mailto:${member.secondary_email}`} className="flex items-center gap-3 group">
                <span className="text-zinc-600 group-hover:text-violet-400 transition-colors shrink-0"><MailIcon /></span>
                <span className="text-sm text-zinc-400 group-hover:text-violet-300 transition-colors">{member.secondary_email}</span>
              </a>
            )}
            {member.linkedin_url && (
              <a
                href={member.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 group"
              >
                <span className="text-zinc-600 group-hover:text-violet-400 transition-colors shrink-0"><LinkedInIcon /></span>
                <span className="text-sm text-zinc-400 group-hover:text-violet-300 transition-colors">LinkedIn profile</span>
                <svg className="w-3.5 h-3.5 text-zinc-700 group-hover:text-violet-400 transition-colors ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                </svg>
              </a>
            )}
          </div>

          {/* Open to new roles: what other members may see (never pay or notice period) */}
          {candidate && (candidate.roles_sought || candidate.work_types.length > 0 || candidate.work_arrangements.length > 0 || candidate.work_locations.length > 0) && (
            <div className="mt-5 pt-5 border-t border-zinc-800">
              <p className="font-display text-xs font-bold text-violet-400 uppercase tracking-widest mb-2.5">Open to new roles</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                {candidate.roles_sought && <CandidateFact label="Looking for" value={candidate.roles_sought} />}
                {candidate.work_types.length > 0 && <CandidateFact label="Type of work" value={candidate.work_types.join(', ')} />}
                {candidate.work_arrangements.length > 0 && <CandidateFact label="Working" value={candidate.work_arrangements.join(', ')} />}
                {candidate.work_locations.length > 0 && <CandidateFact label="Locations" value={candidate.work_locations.join(', ')} />}
              </dl>
            </div>
          )}

          {/* Ask me about */}
          {tags.length > 0 && (
            <div className="mt-5 pt-5 border-t border-zinc-800">
              <p className="font-display text-xs font-bold text-violet-400 uppercase tracking-widest mb-2.5">Ask me about</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className="bg-zinc-800 text-zinc-300 text-xs rounded-lg px-2.5 py-1">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Bio */}
          {member.bio && (
            <p className={`text-sm text-zinc-400 leading-relaxed ${tags.length > 0 ? 'mt-4' : 'mt-5 pt-5 border-t border-zinc-800'}`}>
              {member.bio}
            </p>
          )}

          {/* Last updated */}
          {member.updated_at && (
            <p className="mt-4 text-xs text-zinc-700">
              Last updated {new Date(member.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          )}
        </div>
      </div>

      {/* Bottom back link */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-violet-400 self-start transition-colors -ml-1 pb-2"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back to directory
      </button>
    </div>
  );
}

function Fact({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-zinc-600 shrink-0">{icon}</span>
      <span className="text-sm text-zinc-400">{value}</span>
    </div>
  );
}

function BuildingIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function CandidateFact({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-zinc-300">{value}</dd>
    </>
  );
}
