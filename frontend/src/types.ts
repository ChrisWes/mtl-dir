export interface Member {
  id: number;
  email: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  role: string | null;
  tech_stack: string[];
  ask_me_about: string[];
  contact_email: string | null;
  secondary_email: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  avatar_url: string | null;
  consent_given: boolean;
  high_contrast: boolean;
  open_to_roles: boolean;
  newsletter: boolean;
  employment_status: string | null;
  status: 'pending' | 'approved';
  updated_at: string | null;
  // Worked out by the server: whether this member sees other members' details
  full_access: boolean;
}

// "Open to new roles" details, as the member sees their own (includes pay)
export interface CandidateDetails {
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
  recruiter_visibility: 'anonymous' | 'named';
  confirmed_at: string | null;
}

// What other members may see of someone's candidate details (no pay or notice)
export type MemberCandidate = Pick<CandidateDetails, 'roles_sought' | 'work_types' | 'work_arrangements' | 'work_locations'>;

export const WORK_TYPES = ['Permanent', 'Interim', 'Fractional', 'Contract'];
export const WORK_ARRANGEMENTS = ['Remote', 'Hybrid', 'On-site'];
export const NOTICE_PERIODS = ['Immediately', '1 month', '3 months', '6 months+'];

// Another member as returned by /api/members. Members with an incomplete
// profile only receive id, name and photo, so the rest is optional.
export interface DirectoryMember {
  id: number;
  name: string | null;
  avatar_url: string | null;
  bio?: string | null;
  location?: string | null;
  company?: string | null;
  role?: string | null;
  tech_stack?: string[];
  ask_me_about?: string[];
  contact_email?: string | null;
  secondary_email?: string | null;
  linkedin_url?: string | null;
  employment_status?: string | null;
  open_to_roles?: boolean;
  candidate?: MemberCandidate | null;
  updated_at?: string | null;
}

export interface AuthState {
  phase: 'idle' | 'loading' | 'consent' | 'pending' | 'approved';
  sessionToken: string | null;
  user: Member | null;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
          prompt: () => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

export const ADMIN_EMAIL = 'chris.weston@gmail.com';

// The admin sees the admin-only flags that members' own records leave out
export interface AdminUser extends Member {
  created_at: string;
  access_restricted: boolean;
  is_governance: boolean;
}

