import { DIRECTORY_URL, useFeed, type GovernanceMember, type PublicMember } from './feeds';

const PEOPLE = ['🧑‍💻', '👩‍💼', '👨‍💻', '👩‍💻', '🧑‍💼', '👨‍💼'];

const eyebrow = 'm-0 text-sm font-semibold uppercase tracking-[0.14em]';
const container = 'mx-auto max-w-[1200px] px-6';
const pill = 'rounded-full font-semibold no-underline transition-colors';

export default function App() {
  const members = useFeed<PublicMember>('/api/public/members?limit=6', 'members');
  const team = useFeed<GovernanceMember>('/api/public/governance', 'team');
  const showMembers = !!members && members.length > 0;
  const showTeam = !!team && team.length > 0;

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Header showMembers={showMembers} showTeam={showTeam} />
      <main>
        <Hero />
        <WhatWeDo />
        {showMembers && <Members members={members} />}
        {showTeam && <Governance team={team} />}
        <DirectoryBand />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="px-3.5 py-3 text-[15px] text-soft no-underline hover:text-ink">
      {children}
    </a>
  );
}

function Header({ showMembers, showTeam }: { showMembers: boolean; showTeam: boolean }) {
  return (
    <header className="border-b border-line">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-5`}>
        <a href="#top" className="flex items-center gap-3 text-ink no-underline">
          <img src="/mtl.png" alt="" width={44} height={44} className="size-11 rounded-[10px]" />
          <span className="font-display text-lg font-bold tracking-[0.01em]">Midlands Tech Leaders</span>
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-2">
          <NavLink href="#about">What we do</NavLink>
          {showMembers && <NavLink href="#members">Members</NavLink>}
          {showTeam && <NavLink href="#governance">Governance</NavLink>}
          <NavLink href="#contact">Contact</NavLink>
          <a href={DIRECTORY_URL} className={`${pill} ml-2 bg-copper px-5 py-3 text-[15px] text-copper-ink hover:bg-copper-light`}>
            Member sign-in
          </a>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className={`${container} flex flex-wrap items-center gap-14 pt-24 pb-26`}>
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-7">
        <p className={`${eyebrow} text-copper`}>Midlands Tech Leaders</p>
        <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-[1.02] font-extrabold tracking-[-0.02em]">
          The people leading tech across the Midlands.
        </h1>
        <p className="m-0 max-w-[560px] text-xl leading-[1.55] text-soft">
          A community of people running technology in organisations of all kinds, coming together for mutual support and knowledge sharing.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a href="#contact" className={`${pill} bg-copper px-7 py-4 text-[17px] text-copper-ink hover:bg-copper-light`}>
            Get in touch
          </a>
        </div>
      </div>
      <div className="flex flex-[1_1_340px] justify-center">
        <img
          src="/mtl.png"
          alt="Midlands Tech Leaders emblem"
          width={420}
          height={420}
          className="aspect-square w-full max-w-[420px] rounded-[28px] shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
        />
      </div>
    </section>
  );
}

const iconProps = {
  'aria-hidden': true,
  width: 32,
  height: 32,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: '#E3A77A',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const offers = [
  {
    title: 'Meet',
    body: 'We run social events throughout the year where members can meet and discuss the issues of the day',
    icon: (
      <svg {...iconProps}>
        <circle cx="9" cy="8" r="3.2" />
        <circle cx="17" cy="9.5" r="2.4" />
        <path d="M3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5" />
        <path d="M15.5 14.3c2.6-.4 4.7 1.2 5.5 4.2" />
      </svg>
    ),
  },
  {
    title: 'Share',
    body: 'Tech vendor recommendations, implementation advice, hiring and management tips',
    icon: (
      <svg {...iconProps}>
        <path d="M4 6h16v10H9l-5 4z" />
        <path d="M8 10h8M8 13h5" />
      </svg>
    ),
  },
  {
    title: 'Find each other',
    body: 'Members keep a profile in our private directory, so you can see who works where, what they know and who to ask.',
    icon: (
      <svg {...iconProps}>
        <circle cx="11" cy="11" r="6" />
        <path d="M20 20l-4.5-4.5" />
      </svg>
    ),
  },
];

function WhatWeDo() {
  return (
    <section id="about" className="border-y border-line bg-band">
      <div className={`${container} flex flex-col gap-12 py-22`}>
        <div className="flex max-w-[720px] flex-col gap-4">
          <p className={`${eyebrow} text-steel`}>What we do</p>
          <h2 className="m-0 font-display text-[44px] leading-[1.1] font-bold">
            Convening and supporting tech leadership in the midlands
          </h2>
        </div>
        <div className="flex flex-wrap gap-5">
          {offers.map((o) => (
            <div key={o.title} className="flex flex-[1_1_280px] flex-col gap-3.5 rounded-[20px] border border-edge bg-card p-8">
              {o.icon}
              <h3 className="m-0 font-display text-[22px] font-bold">{o.title}</h3>
              <p className="m-0 text-base leading-[1.6] text-[#B8B4AD]">{o.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Members({ members }: { members: PublicMember[] }) {
  return (
    <section id="members" className={`${container} flex flex-col gap-10 py-22`}>
      <div className="flex flex-col gap-4">
        <p className={`${eyebrow} text-steel`}>Meet the members</p>
        <h2 className="m-0 font-display text-[44px] leading-[1.1] font-bold">Recently joined</h2>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
        {members.map((m, i) => (
          <li key={i} className="flex min-w-0 flex-[1_1_340px] items-center gap-4 rounded-2xl border border-edge bg-band p-5">
            <span aria-hidden="true" className="flex size-13 flex-none items-center justify-center rounded-full bg-copper-wash text-[28px] leading-none">
              {PEOPLE[i % PEOPLE.length]}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[17px] font-semibold">{m.role}</span>
              {m.location && (
                <span className="flex items-center gap-1.5 text-[15px] text-muted">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  {m.location}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

function Governance({ team }: { team: GovernanceMember[] }) {
  return (
    <section id="governance" className="border-y border-line bg-band">
      <div className={`${container} flex flex-col gap-10 py-22`}>
        <div className="flex max-w-[720px] flex-col gap-4">
          <p className={`${eyebrow} text-steel`}>Governance</p>
          <h2 className="m-0 font-display text-[44px] leading-[1.1] font-bold">The team behind MTL</h2>
          <p className="m-0 text-lg leading-[1.55] text-soft">Our community is managed by a team of volunteers</p>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
          {team.map((g) => (
            <li key={g.name} className="flex min-w-0 flex-[1_1_240px] flex-col items-start gap-4 rounded-[20px] border border-edge bg-card p-7">
              <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-copper-wash font-display text-[22px] font-bold text-copper-light">
                {initials(g.name)}
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-display text-xl font-bold">{g.name}</span>
                {g.role && <span className="text-[15px] text-muted">{g.role}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function DirectoryBand() {
  return (
    <section className={`${container} py-22`}>
      <div className="flex flex-wrap items-center justify-between gap-7 rounded-[28px] border border-[#3B2C20] bg-[#1C1712] px-12 py-14 max-sm:px-7">
        <div className="flex flex-[999_1_420px] flex-col gap-3">
          <h2 className="m-0 font-display text-4xl leading-[1.15] font-bold">Already a member?</h2>
          <p className="m-0 text-lg leading-[1.55] text-soft">
            Sign in with Google to see every profile, update your own and find the right person to talk to.
          </p>
        </div>
        <a href={DIRECTORY_URL} className={`${pill} flex-none bg-copper px-7 py-4 text-[17px] text-copper-ink hover:bg-copper-light`}>
          Open the directory
        </a>
      </div>
    </section>
  );
}

function ContactCard({ name, email }: { name: string; email: string }) {
  return (
    <a href={`mailto:${email}`} className="flex flex-col gap-1 rounded-2xl border border-edge bg-card px-6 py-5 no-underline hover:border-[#3B2C20]">
      <span className="text-sm text-muted">{name}</span>
      <span className="text-lg font-semibold break-all text-copper-light">{email}</span>
    </a>
  );
}

function Contact() {
  return (
    <section id="contact" className="border-t border-line bg-band">
      <div className={`${container} flex flex-wrap gap-12 py-22`}>
        <div className="flex flex-[999_1_420px] flex-col gap-4">
          <p className={`${eyebrow} text-steel`}>Contact</p>
          <h2 className="m-0 font-display text-[44px] leading-[1.1] font-bold">Want to join, or just say hello?</h2>
          <p className="m-0 text-lg leading-[1.55] text-soft">MTL is run by Chris and Martin. Drop either of us a line.</p>
        </div>
        <div className="flex flex-[1_1_340px] flex-col justify-center gap-3">
          <ContactCard name="Chris" email="chris@midlandstechleaders.co.uk" />
          <ContactCard name="Martin" email="martin@midlandstechleaders.co.uk" />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className={`${container} flex flex-wrap justify-between gap-3 py-7 text-sm text-faint`}>
        <span>© {new Date().getFullYear()} Midlands Tech Leaders</span>
        <a href={DIRECTORY_URL} className="text-faint hover:text-ink">Member directory</a>
      </div>
    </footer>
  );
}
