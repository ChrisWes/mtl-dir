import { useState, useRef, useEffect } from 'react';
import type { CandidateDetails, Member } from '../types';
import { WORK_TYPES, WORK_ARRANGEMENTS, NOTICE_PERIODS } from '../types';

interface Props {
  user: Member;
  sessionToken: string;
  onSave: (updated: Member) => void;
  onClose: () => void;
}

// Candidate details as edited in the form: money and locations as typed text
interface CandidateForm {
  roles_sought: string;
  work_types: string[];
  work_arrangements: string[];
  work_locations: string;
  notice_period: string;
  salary_min: string;
  salary_max: string;
  day_rate_min: string;
  day_rate_max: string;
  outside_ir35_only: boolean;
  recruiter_visibility: 'anonymous' | 'named';
}

const emptyCandidate: CandidateForm = {
  roles_sought: '', work_types: [], work_arrangements: [], work_locations: '', notice_period: '',
  salary_min: '', salary_max: '', day_rate_min: '', day_rate_max: '', outside_ir35_only: false, recruiter_visibility: 'anonymous',
};

const money = (n: number | null) => (n === null ? '' : String(n));

function toCandidateForm(c: CandidateDetails): CandidateForm {
  return {
    roles_sought: c.roles_sought ?? '',
    work_types: c.work_types,
    work_arrangements: c.work_arrangements,
    work_locations: c.work_locations.join(', '),
    notice_period: c.notice_period ?? '',
    salary_min: money(c.salary_min),
    salary_max: money(c.salary_max),
    day_rate_min: money(c.day_rate_min),
    day_rate_max: money(c.day_rate_max),
    outside_ir35_only: c.outside_ir35_only,
    recruiter_visibility: c.recruiter_visibility,
  };
}

const extractLinkedInHandle = (url: string | null): string => {
  if (!url) return '';
  const m = url.match(/linkedin\.com\/in\/([^/?#\s]+)/i);
  return m ? m[1].replace(/\/$/, '') : '';
};

function resizeToSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      // Centre-crop to square
      const shorter = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - shorter) / 2;
      const sy = (img.naturalHeight - shorter) / 2;
      ctx.drawImage(img, sx, sy, shorter, shorter, 0, 0, size, size);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Could not load image')); };
    img.src = objectUrl;
  });
}

export default function EditProfile({ user, sessionToken, onSave, onClose }: Props) {
  const initials = (user.name ?? user.email)
    .split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const [form, setForm] = useState({
    name: user.name ?? '',
    bio: user.bio ?? '',
    location: user.location ?? '',
    company: user.company ?? '',
    role: user.role ?? '',
    ask_me_about: user.ask_me_about ?? [],
    employment_status: user.employment_status ?? '',
    contact_email: user.contact_email ?? '',
    secondary_email: user.secondary_email ?? '',
    linkedin_handle: extractLinkedInHandle(user.linkedin_url),
    avatar_url: user.avatar_url ?? null as string | null,
    high_contrast: !!user.high_contrast,
    open_to_roles: !!user.open_to_roles,
    newsletter: user.newsletter === undefined ? true : !!user.newsletter,
  });
  const [candidate, setCandidate] = useState<CandidateForm>(emptyCandidate);
  const [candidateLoaded, setCandidateLoaded] = useState(false);
  const setC = (patch: Partial<CandidateForm>) => setCandidate((c) => ({ ...c, ...patch }));
  const toggleIn = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  // The candidate details aren't part of the signed-in user record, so load them here
  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile', { headers: { Authorization: `Bearer ${sessionToken}` } })
      .then((r) => r.json())
      .then((data: { candidate?: CandidateDetails }) => {
        if (!cancelled && data.candidate) setCandidate(toCandidateForm(data.candidate));
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setCandidateLoaded(true); });
    return () => { cancelled = true; };
  }, [sessionToken]);
  const [tagInput, setTagInput] = useState('');
  const [avatarProcessing, setAvatarProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const tagRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/,+$/, '').trim();
    if (!tag || tag.length > 60) return;
    if (form.ask_me_about.includes(tag)) return;
    if (form.ask_me_about.length >= 20) return;
    setForm((f) => ({ ...f, ask_me_about: [...f.ask_me_about, tag] }));
    setTagInput('');
  };

  const removeTag = (tag: string) =>
    setForm((f) => ({ ...f, ask_me_about: f.ask_me_about.filter((t) => t !== tag) }));

  const handleTagKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && tagInput === '' && form.ask_me_about.length > 0) {
      removeTag(form.ask_me_about[form.ask_me_about.length - 1]);
    }
  };

  const handleHCToggle = (checked: boolean) => {
    setForm((f) => ({ ...f, high_contrast: checked }));
    if (checked) {
      document.documentElement.classList.add('hc');
    } else {
      document.documentElement.classList.remove('hc');
    }
  };

  const handleClose = () => {
    // Revert live HC preview to the saved state
    if (user.high_contrast) {
      document.documentElement.classList.add('hc');
    } else {
      document.documentElement.classList.remove('hc');
    }
    onClose();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }
    setAvatarProcessing(true);
    setError('');
    try {
      const dataUrl = await resizeToSquare(file);
      setForm((f) => ({ ...f, avatar_url: dataUrl }));
    } catch {
      setError('Could not process the image — please try another file');
    } finally {
      setAvatarProcessing(false);
      // Reset input so the same file can be re-selected if needed
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employment_status) {
      setError('Please select an employment status.');
      return;
    }

    setSaving(true);
    setError('');

    const finalTags = tagInput.trim()
      ? [...new Set([...form.ask_me_about, tagInput.trim().replace(/,+$/, '').trim()])]
      : form.ask_me_about;

    const handle = form.linkedin_handle.trim().replace(/^\/+|\/+$/g, '');
    const linkedin_url = handle ? `https://linkedin.com/in/${handle}` : null;

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          ...form,
          linkedin_url,
          ask_me_about: finalTags,
          // Only send candidate details once loaded, so a failed load can't wipe them
          ...(candidateLoaded && {
            candidate: {
              ...candidate,
              work_locations: candidate.work_locations.split(',').map((x) => x.trim()).filter(Boolean),
            },
          }),
        }),
      });
      const data = await res.json() as { user?: Member; error?: string };
      if (!res.ok || !data.user) throw new Error(data.error ?? 'Save failed');
      onSave(data.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm px-0 sm:px-4">
      <div className="w-full sm:max-w-lg bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-2xl shadow-slate-900/10 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
          <h2 className="font-display text-base font-bold text-zinc-100 tracking-wide">Edit Profile</h2>
          <button onClick={handleClose} className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form id="edit-profile-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-5 flex flex-col gap-4">

          {/* Avatar upload */}
          <div className="flex flex-col items-center gap-2 pb-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={avatarProcessing}
              className="relative group focus:outline-none"
              aria-label="Change profile photo"
            >
              <div className="w-20 h-20 rounded-full overflow-hidden ring-2 ring-zinc-700 group-hover:ring-violet-500 transition-colors">
                {avatarProcessing ? (
                  <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : form.avatar_url ? (
                  <img src={form.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-violet-500/20 text-violet-400 flex items-center justify-center text-xl font-bold">
                    {initials}
                  </div>
                )}
              </div>
              {/* Hover overlay */}
              <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
              </div>
            </button>
            <p className="text-xs text-zinc-600">Click to change photo</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="sr-only"
            />
          </div>

          <Field label="Name">
            <input className="dkinput" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your full name" />
          </Field>

          <Field label="Bio">
            <textarea
              className="dkinput resize-none"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="A short intro about you (max 500 chars)"
              maxLength={500}
            />
            <span className="text-xs text-zinc-600 text-right">{form.bio.length}/500</span>
          </Field>

          <Field label="Role">
            <input className="dkinput" value={form.role} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="e.g. Head of IT" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Company">
              <input className="dkinput" value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} placeholder="Acme Inc." />
            </Field>
            <Field label="Location">
              <input className="dkinput" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="City, Country" />
            </Field>
          </div>

          {/* Ask me about tags */}
          <Field label="Ask me about">
            <div
              className="flex flex-wrap gap-2 min-h-[42px] p-2 bg-zinc-800 border border-zinc-700 rounded-xl cursor-text focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 transition-colors"
              onClick={() => tagRef.current?.focus()}
            >
              {form.ask_me_about.map((tag) => (
                <span key={tag} className="flex items-center gap-1 bg-zinc-700 text-zinc-200 text-xs rounded-lg pl-2.5 pr-1.5 py-1">
                  {tag}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeTag(tag); }}
                    className="text-zinc-500 hover:text-zinc-200 transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ))}
              <input
                ref={tagRef}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKey}
                onBlur={() => addTag(tagInput)}
                placeholder={form.ask_me_about.length === 0 ? 'e.g. AI strategy, team scaling… press Enter to add' : ''}
                className="flex-1 min-w-[120px] bg-transparent text-xs text-zinc-200 placeholder-zinc-600 outline-none py-0.5"
              />
            </div>
            <p className="text-xs text-zinc-600">Press Enter or comma to add a tag · max 20</p>
          </Field>

          <Field label="Employment Status (mandatory)">
            <select
              className="dkinput"
              value={form.employment_status}
              onChange={(e) => {
                const employment_status = e.target.value;
                // Choosing "Open to Work" switches on "Open to new roles"
                setForm((f) => ({ ...f, employment_status, open_to_roles: employment_status === 'Open to Work' ? true : f.open_to_roles }));
              }}
              required
              style={{ appearance: 'auto' }}
            >
              <option value="">Select status…</option>
              <option>Employed</option>
              <option>Self-Employed</option>
              <option>Open to Work</option>
              <option>Resting</option>
            </select>
          </Field>

          {/* Open to new roles */}
          <div className="rounded-xl border border-zinc-700/60 bg-zinc-800/40 px-4 py-3 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-zinc-200">Open to new roles</p>
                <p className="text-xs text-zinc-500 mt-0.5">Show your status to other members and recruitment partners. Additional info is all optional but the more you enter, the less you'll hear about irrelevant roles.</p>
              </div>
              <Switch
                checked={form.open_to_roles}
                label="Open to new roles"
                onChange={(v) => setForm((f) => ({ ...f, open_to_roles: v }))}
              />
            </div>

            {form.open_to_roles && (
              <>
                <p className="text-xs text-zinc-500 -mt-1">
                  Please change this status if your situation changes, it will automatically expire after 90 days anyway, but you will get an email reminder before that happens.
                </p>
                <Field label="Roles you're looking for">
                  <input className="dkinput" value={candidate.roles_sought} maxLength={200} onChange={(e) => setC({ roles_sought: e.target.value })} placeholder="e.g. CTO, Head of IT" />
                </Field>

                <Field label="Type of work">
                  <Chips options={WORK_TYPES} selected={candidate.work_types} onToggle={(x) => setC({ work_types: toggleIn(candidate.work_types, x) })} />
                </Field>

                <Field label="Working">
                  <Chips options={WORK_ARRANGEMENTS} selected={candidate.work_arrangements} onToggle={(x) => setC({ work_arrangements: toggleIn(candidate.work_arrangements, x) })} />
                </Field>

                <Field label="Locations you'd work in">
                  <input className="dkinput" value={candidate.work_locations} onChange={(e) => setC({ work_locations: e.target.value })} placeholder="e.g. Birmingham, Nottingham, Leicester" />
                  <p className="text-xs text-zinc-600">Separate places with commas</p>
                </Field>

                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 flex flex-col gap-4">
                  <p className="text-xs text-sky-900">
                    <strong>For recruiters only.</strong> Other members never see your notice period or pay. Recruiters are vetted and approved individually, and only see you while "Open to new roles" is on.
                  </p>

                  <Field label="Notice period">
                    <select className="dkinput" value={candidate.notice_period} onChange={(e) => setC({ notice_period: e.target.value })} style={{ appearance: 'auto' }}>
                      <option value="">Not saying</option>
                      {NOTICE_PERIODS.map((n) => <option key={n}>{n}</option>)}
                    </select>
                  </Field>

                  <Field label="Salary sought (£ a year)">
                    <Range min={candidate.salary_min} max={candidate.salary_max} onMin={(v) => setC({ salary_min: v })} onMax={(v) => setC({ salary_max: v })} placeholders={['e.g. 90000', 'e.g. 120000']} />
                  </Field>

                  <Field label="Day rate sought (£ a day, assume inside IR35)">
                    <Range min={candidate.day_rate_min} max={candidate.day_rate_max} onMin={(v) => setC({ day_rate_min: v })} onMax={(v) => setC({ day_rate_max: v })} placeholders={['e.g. 650', 'e.g. 900']} />
                    <label className="flex items-start gap-2 mt-2.5 text-sm text-zinc-300 cursor-pointer">
                      <input type="checkbox" checked={candidate.outside_ir35_only} onChange={(e) => setC({ outside_ir35_only: e.target.checked })} className="mt-0.5 w-4 h-4 accent-violet-500" />
                      <span>Do not consider me for contract roles inside IR35</span>
                    </label>
                  </Field>

                  <Field label="What recruiters can see">
                    <div className="flex flex-col gap-2 text-sm text-zinc-300">
                      <label className="flex items-start gap-2">
                        <input type="radio" name="recruiter_visibility" className="mt-1 accent-violet-500" checked={candidate.recruiter_visibility === 'anonymous'} onChange={() => setC({ recruiter_visibility: 'anonymous' })} />
                        <span>Anonymous: the details above, without my name, current role, employer, home location or contact details. Recruiters can ask for an introduction, which comes to me by email.</span>
                      </label>
                      <label className="flex items-start gap-2">
                        <input type="radio" name="recruiter_visibility" className="mt-1 accent-violet-500" checked={candidate.recruiter_visibility === 'named'} onChange={() => setC({ recruiter_visibility: 'named' })} />
                        <span>Named: also show my name, current role, employer, location, LinkedIn and contact email.</span>
                      </label>
                    </div>
                  </Field>
                </div>
              </>
            )}
          </div>

          <Field label="Contact Email">
            <input className="dkinput" type="email" value={form.contact_email} onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))} placeholder="you@company.com" />
          </Field>

          <Field label="Secondary Email">
            <input className="dkinput" type="email" value={form.secondary_email} onChange={(e) => setForm((f) => ({ ...f, secondary_email: e.target.value }))} placeholder="you@personal.com" />
          </Field>

          <Field label="LinkedIn">
            <div className="flex rounded-xl overflow-hidden border border-zinc-700 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 transition-colors">
              <span className="flex items-center px-3 bg-zinc-800/80 text-zinc-500 text-xs border-r border-zinc-700 whitespace-nowrap select-none shrink-0">
                linkedin.com/in/
              </span>
              <input
                value={form.linkedin_handle}
                onChange={(e) => setForm((f) => ({ ...f, linkedin_handle: e.target.value }))}
                placeholder="your-name"
                className="flex-1 bg-zinc-800 text-zinc-100 placeholder-zinc-600 text-sm px-3 py-2.5 outline-none min-w-0"
              />
            </div>
          </Field>

          {/* Member newsletter */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-700/60 bg-zinc-800/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-zinc-200">Member newsletter</p>
              <p className="text-xs text-zinc-500 mt-0.5">Get the Midlands Tech Leaders newsletter by email</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.newsletter}
              aria-label="Member newsletter"
              onClick={() => setForm((f) => ({ ...f, newsletter: !f.newsletter }))}
              className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-zinc-900 shrink-0 ${
                form.newsletter ? 'bg-violet-600' : 'bg-zinc-700'
              }`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                form.newsletter ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Display preference */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-700/60 bg-zinc-800/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-zinc-200">High contrast</p>
              <p className="text-xs text-zinc-500 mt-0.5">Increases text and border visibility</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.high_contrast}
              onClick={() => handleHCToggle(!form.high_contrast)}
              className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-zinc-900 shrink-0 ${
                form.high_contrast ? 'bg-violet-600' : 'bg-zinc-700'
              }`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                form.high_contrast ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}
        </form>

        <div className="px-5 py-4 border-t border-zinc-800 shrink-0 flex gap-3">
          <button type="button" onClick={handleClose} className="flex-1 py-2.5 text-sm font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors">
            Cancel
          </button>
          <button
            type="submit"
            form="edit-profile-form"
            disabled={saving || avatarProcessing || !form.name.trim() || !form.employment_status}
            className="flex-1 py-2.5 text-sm font-medium text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-xl transition-colors"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      <style>{`
        .dkinput {
          width: 100%;
          padding: 9px 13px;
          font-size: 0.875rem;
          background: #ffffff;
          border: 1px solid var(--color-zinc-700);
          border-radius: 0.75rem;
          color: var(--color-zinc-100);
          outline: none;
          transition: border-color 0.15s;
          box-sizing: border-box;
        }
        .dkinput::placeholder { color: #8a94a3; }
        .dkinput:focus {
          border-color: #0b6e5b;
          box-shadow: 0 0 0 3px rgba(11,110,91,0.15);
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-zinc-500 uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}

function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 shrink-0 ${
        checked ? 'bg-violet-600' : 'bg-zinc-700'
      }`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function Chips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (x: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(o)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
              on ? 'bg-violet-500/15 border-violet-500/40 text-violet-400' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {on ? '✓ ' : ''}{o}
          </button>
        );
      })}
    </div>
  );
}

function Range({ min, max, onMin, onMax, placeholders }: {
  min: string; max: string; onMin: (v: string) => void; onMax: (v: string) => void; placeholders: [string, string];
}) {
  const clean = (v: string) => v.replace(/[^0-9]/g, '');
  return (
    <div className="flex items-center gap-2">
      <input className="dkinput" inputMode="numeric" aria-label="From" value={min} onChange={(e) => onMin(clean(e.target.value))} placeholder={placeholders[0]} />
      <span className="text-zinc-500 text-sm">to</span>
      <input className="dkinput" inputMode="numeric" aria-label="To" value={max} onChange={(e) => onMax(clean(e.target.value))} placeholder={placeholders[1]} />
    </div>
  );
}
