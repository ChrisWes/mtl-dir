import { DIRECTORY_URL, useFeed, type GovernanceMember, type PublicMember } from './feeds';

// Light, friendly alternative design, served at /light/.

const PEOPLE = ['🧑‍💻', '👩‍💼', '👨‍💻', '👩‍💻', '🧑‍💼', '👨‍💼'];
const TINTS = ['bg-tint-peach', 'bg-tint-sky', 'bg-tint-mint', 'bg-tint-lilac', 'bg-tint-rose', 'bg-tint-ice'];
const LINKEDIN_GROUP_URL = 'https://www.linkedin.com/groups/8686135/';

const container = 'mx-auto max-w-[1200px] px-6';
const label = 'm-0 text-[15px] font-semibold text-indigo';
const h2 = 'm-0 font-display text-[44px] leading-[1.1] font-bold text-heading max-sm:text-4xl';
const h3 = 'm-0 font-display text-2xl font-bold';
const bodyText = 'm-0 text-base leading-[1.6] text-body';
const pill = 'rounded-full font-semibold no-underline transition-colors';
const primaryBtn = `${pill} bg-teal px-7 py-4 text-[17px] text-white hover:bg-teal-dark hover:text-white`;

export default function LightApp() {
  const members = useFeed<PublicMember>('/api/public/members?limit=6', 'members');
  const team = useFeed<GovernanceMember>('/api/public/governance', 'team');
  const showMembers = !!members && members.length > 0;
  const showTeam = !!team && team.length > 0;

  return (
    <div className="min-h-screen bg-white text-ink">
      <Header showMembers={showMembers} showTeam={showTeam} />
      <main>
        <Hero />
        <WhatWeDo />
        <WhoCanJoin />
        {showMembers && <Members members={members} />}
        {showTeam && <Governance team={team} />}
        <StayConnected />
        <DirectoryBand />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="px-3 py-3 text-[15px] font-medium text-body no-underline hover:text-heading">
      {children}
    </a>
  );
}

function Header({ showMembers, showTeam }: { showMembers: boolean; showTeam: boolean }) {
  return (
    <header className="border-b border-line bg-white">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-4`}>
        <a href="#top" className="flex items-center gap-3 text-ink no-underline hover:text-ink">
          <img src="/mtl.png" alt="" width={44} height={44} className="size-11 rounded-xl" />
          <span className="font-display text-[19px] font-bold">Midlands Tech Leaders</span>
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
          <NavLink href="#about">What we do</NavLink>
          <NavLink href="#join">Who can join</NavLink>
          {showMembers && <NavLink href="#members">Members</NavLink>}
          {showTeam && <NavLink href="#governance">Governance</NavLink>}
          <NavLink href="#contact">Contact</NavLink>
          <a href={DIRECTORY_URL} className={`${pill} ml-2 bg-teal px-5 py-3 text-[15px] text-white hover:bg-teal-dark hover:text-white`}>
            Member sign-in
          </a>
        </nav>
      </div>
    </header>
  );
}

function Bubble({ emoji, className }: { emoji: string; className: string }) {
  return (
    <span aria-hidden="true" className={`absolute flex items-center justify-center rounded-full shadow-[0_8px_24px_rgba(18,32,44,0.10)] ${className}`}>
      {emoji}
    </span>
  );
}

function Hero() {
  return (
    <section id="top" className="bg-mint">
      <div className={`${container} flex flex-wrap items-center gap-14 pt-22 pb-24`}>
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-[#CFE6DE] bg-white px-3.5 py-2 text-sm font-semibold text-teal">
            👋 Hello from the Midlands tech community
          </span>
          <h1 className="m-0 font-display text-[clamp(44px,6vw,76px)] leading-[1.02] font-extrabold tracking-[-0.02em] text-heading">
            The people leading tech across the Midlands.
          </h1>
          <p className="m-0 max-w-[560px] text-xl leading-[1.6] text-body">
            A community of people running technology in organisations of all kinds, coming together for mutual support and knowledge sharing.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href="#contact" className={primaryBtn}>Get in touch</a>
            <a href="#join" className={`${pill} border border-[#CFD8E3] bg-white px-7 py-[15px] text-[17px] text-ink hover:border-teal hover:text-ink`}>
              Who can join?
            </a>
          </div>
        </div>
        <div className="flex flex-[1_1_360px] justify-center">
          <div className="relative size-[380px] max-w-full max-sm:size-[300px]">
            <div className="absolute inset-[30px] rounded-full bg-white shadow-[0_20px_60px_rgba(18,32,44,0.10)]" />
            <img
              src="/mtl.png"
              alt="Midlands Tech Leaders emblem"
              width={200}
              height={200}
              className="absolute top-1/2 left-1/2 size-[200px] -translate-x-1/2 -translate-y-1/2 rounded-[32px] max-sm:size-[160px]"
            />
            <Bubble emoji="👩‍💻" className="top-10 left-1.5 size-[72px] bg-tint-peach text-4xl" />
            <Bubble emoji="🧑‍💼" className="top-[18px] right-0 size-16 bg-tint-sky text-[32px]" />
            <Bubble emoji="👨‍💻" className="right-2.5 bottom-[50px] size-[76px] bg-tint-mint text-[38px]" />
            <Bubble emoji="🧑‍🔧" className="bottom-4 left-[30px] size-[60px] bg-tint-lilac text-[30px]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="flex max-w-[720px] flex-col gap-3">
      <p className={label}>{eyebrow}</p>
      <h2 className={h2}>{title}</h2>
      {intro && <p className="m-0 text-lg leading-[1.6] text-body">{intro}</p>}
    </div>
  );
}

function EmojiTile({ emoji }: { emoji: string }) {
  return (
    <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-[18px] bg-white text-[28px]">
      {emoji}
    </span>
  );
}

const offers = [
  { emoji: '🍻', title: 'Meet', bg: 'bg-card-peach', body: 'We run social events throughout the year where members can meet and discuss the issues of the day' },
  { emoji: '💬', title: 'Share', bg: 'bg-card-sky', body: 'Tech vendor recommendations, implementation advice, hiring and management tips' },
  { emoji: '🔎', title: 'Find each other', bg: 'bg-card-mint', body: 'Members keep a profile in our private directory, so you can see who works where, what they know and who to ask.' },
];

function WhatWeDo() {
  return (
    <section id="about" className={`${container} flex flex-col gap-11 py-22`}>
      <SectionHead eyebrow="What we do" title="Convening and supporting tech leadership in the midlands" />
      <div className="flex flex-wrap gap-5">
        {offers.map((o) => (
          <div key={o.title} className={`flex flex-[1_1_280px] flex-col gap-3 rounded-3xl p-8 ${o.bg}`}>
            <EmojiTile emoji={o.emoji} />
            <h3 className={h3}>{o.title}</h3>
            <p className={bodyText}>{o.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Point({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className={`flex size-[26px] flex-none items-center justify-center rounded-full text-sm font-bold ${ok ? 'bg-tint-mint text-teal' : 'bg-tint-rose text-[#B42318]'}`}
      >
        {ok ? '✓' : '✕'}
      </span>
      <span>{children}</span>
    </li>
  );
}

function WhoCanJoin() {
  return (
    <section id="join" className="bg-wash">
      <div className={`${container} flex flex-col gap-11 py-22`}>
        <SectionHead eyebrow="Who can join" title="A safe space for people doing the work" />
        <div className="flex flex-wrap gap-5">
          <div className="flex flex-[1_1_420px] flex-col gap-4 rounded-3xl border border-line bg-white p-8">
            <h3 className={h3}>Practitioners only</h3>
            <p className={bodyText}>
              MTL is for people who lead and run technology. It is a place to talk openly about the problems you are facing, without being sold to.
            </p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-base leading-[1.5]">
              <Point ok>Individual consultants belong here and are welcome.</Point>
              <Point ok>Share experience, ask for advice and recommend what has worked for you.</Point>
              <Point ok={false}>No sales people, and no selling or pitching to members.</Point>
            </ul>
          </div>
          <div className="flex flex-[1_1_420px] flex-col gap-4 rounded-3xl border border-line bg-white p-8">
            <h3 className={h3}>Where is the Midlands?</h3>
            <p className="m-0 font-display text-[28px] leading-[1.25] font-bold text-teal">
              If you think you're in the Midlands, you can join.
            </p>
            <p className={bodyText}>
              We are happy to welcome people from Oxfordshire, East Anglia, Wales and beyond. If you're not served by the London and South communities, or by the northern ones in Liverpool, Leeds and Manchester, you're welcome here.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Members({ members }: { members: PublicMember[] }) {
  return (
    <section id="members" className={`${container} flex flex-col gap-10 py-22`}>
      <SectionHead eyebrow="Meet the members" title="Recently joined" />
      <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
        {members.map((m, i) => (
          <li key={i} className="flex min-w-0 flex-[1_1_340px] items-center gap-4 rounded-[20px] border border-line bg-white px-5 py-[18px] shadow-[0_2px_10px_rgba(18,32,44,0.04)]">
            <span aria-hidden="true" className={`flex size-14 flex-none items-center justify-center rounded-full text-[28px] leading-none ${TINTS[i % TINTS.length]}`}>
              {PEOPLE[i % PEOPLE.length]}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[17px] font-semibold">{m.role}</span>
              {m.location && <span className="text-[15px] text-muted">📍 {m.location}</span>}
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
    <section id="governance" className="bg-wash">
      <div className={`${container} flex flex-col gap-10 py-22`}>
        <SectionHead eyebrow="Governance" title="The team behind MTL" intro="Our community is managed by a team of volunteers" />
        <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
          {team.map((g, i) => (
            <li key={g.name} className="flex min-w-0 flex-[1_1_240px] flex-col items-center gap-3.5 rounded-3xl border border-line bg-white p-7 text-center">
              <span aria-hidden="true" className={`flex size-[72px] items-center justify-center rounded-full font-display text-2xl font-bold text-heading ${TINTS[i % TINTS.length]}`}>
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

function StayConnected() {
  return (
    <section id="connect" className={`${container} flex flex-col gap-10 pt-22`}>
      <SectionHead eyebrow="Stay connected" title="Two ways to keep in touch" />
      <div className="flex flex-wrap gap-5">
        <div className="flex flex-[1_1_420px] flex-col gap-3 rounded-3xl bg-card-mint p-8">
          <EmojiTile emoji="📱" />
          <h3 className={h3}>WhatsApp community</h3>
          <span className="self-start rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-teal">Members only</span>
          <p className={bodyText}>Every member is entitled to join our WhatsApp community.</p>
        </div>
        <div className="flex flex-[1_1_420px] flex-col gap-3 rounded-3xl bg-card-sky p-8">
          <EmojiTile emoji="🤝" />
          <h3 className={h3}>LinkedIn group</h3>
          <span className="self-start rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-indigo-dark">Open to all</span>
          <p className={bodyText}>
            Our LinkedIn group has a much wider membership. Anyone with an interest in the Midlands tech community can join, including suppliers and other commercial organisations.
          </p>
          <a
            href={LINKEDIN_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 self-start py-2 text-[17px] font-semibold text-indigo-dark hover:text-heading"
          >
            Join the LinkedIn group ↗
          </a>
        </div>
      </div>
    </section>
  );
}

function DirectoryBand() {
  return (
    <section className={`${container} py-22`}>
      <div className="flex flex-wrap items-center justify-between gap-7 rounded-[28px] bg-navy px-12 py-13 text-white max-sm:px-7">
        <div className="flex flex-[999_1_420px] flex-col gap-2.5">
          <h2 className="m-0 font-display text-4xl leading-[1.15] font-bold">Already a member?</h2>
          <p className="m-0 text-lg leading-[1.55] text-[#C8D2DE]">
            Sign in with Google to see every profile, update your own and find the right person to talk to.
          </p>
        </div>
        <a href={DIRECTORY_URL} className={`${pill} flex-none bg-white px-7 py-4 text-[17px] text-navy hover:bg-tint-mint hover:text-navy`}>
          Open the directory
        </a>
      </div>
    </section>
  );
}

function ContactCard({ name, email, tint }: { name: string; email: string; tint: string }) {
  return (
    <a href={`mailto:${email}`} className="flex items-center gap-4 rounded-[20px] border border-[#D5E8E1] bg-white px-[22px] py-[18px] no-underline hover:border-teal">
      <span aria-hidden="true" className={`flex size-11 flex-none items-center justify-center rounded-full text-[22px] ${tint}`}>✉️</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-muted">{name}</span>
        <span className="text-[17px] font-semibold [overflow-wrap:anywhere] text-teal">{email}</span>
      </span>
    </a>
  );
}

function Contact() {
  return (
    <section id="contact" className="bg-mint">
      <div className={`${container} flex flex-wrap gap-12 py-22`}>
        <div className="flex-[999_1_420px]">
          <SectionHead eyebrow="Contact" title="Want to join, or just say hello?" intro="MTL is run by Chris and Martin. Drop either of us a line." />
        </div>
        <div className="flex flex-[1_1_340px] flex-col justify-center gap-3">
          <ContactCard name="Chris" email="chris@midlandstechleaders.co.uk" tint="bg-tint-peach" />
          <ContactCard name="Martin" email="martin@midlandstechleaders.co.uk" tint="bg-tint-sky" />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className={`${container} flex flex-wrap justify-between gap-3 py-7 text-sm text-muted`}>
        <span>© {new Date().getFullYear()} Midlands Tech Leaders</span>
        <a href={DIRECTORY_URL} className="text-muted hover:text-heading">Member directory</a>
        <p className="m-0 w-full text-[13px] text-muted">This web page last updated on {__LAST_UPDATED__}</p>
      </div>
    </footer>
  );
}
