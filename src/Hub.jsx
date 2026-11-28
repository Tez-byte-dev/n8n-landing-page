import { useEffect, useState } from 'react'
import { WHATSAPP, CONTACT_EMAIL, waLink } from './leadFallback'
import SideMenu from './SideMenu.jsx'

/* ===========================================================================
   automationarchitecthq.com — the studio hub (new look, Nov 2026).
   Services first. Website packages live behind one button.
   Every landing page we make links back here as "We can do this for you".
   =========================================================================== */

const KENYA_URL = 'https://kenya.automationarchitecthq.com'
const HIRE_URL = 'https://hire.automationarchitecthq.com'
/* Replace with the Skool invite link once the community is created. */
const COMMUNITY_URL = ''

const PIPELINE = ['Research', 'Script', 'Voice', 'Edit', 'Shorts', 'Posted']

const CONTENT_SERVICES = [
  ['Done-for-you faceless channel', 'We research, script, voice, edit and post your channel every week, then cut the Shorts.', 'From $750/month'],
  ['Video production', 'One-off explainers, news and animated videos with real images, subtitles and sound design.', 'From $500 for a 60-second video'],
  ['Shorts and repurposing', 'One long video becomes Shorts, TikToks, Facebook posts and an X thread, every week.', 'From $300/month (20 clips)'],
  ['AI spokesperson', 'Your photo and your own voice become a presenter for ads, updates and courses.', 'From $150 per video'],
]
const BUSINESS_SERVICES = [
  ['AI automations', 'Workflows and chatbots that answer enquiries, follow up and keep records for you, around the clock.', 'From $300 per workflow, plus $100/month care plan'],
  ['Private command-centre app', 'One owner-only app for your numbers, tasks and team, on your phone.', 'From $1,500'],
  ['Landing page and email funnel', 'A free-guide page, sign-up form, weekly newsletter and affiliate links, set up and running.', 'From $450'],
  ['Research and strategy', 'Competitor breakdowns, niche picks and a content plan you can act on this month.', 'Channel audit from $99, strategy plan from $300'],
]
const OWN_CHANNELS = [
  ['TEZ AI Pulse', 'Weekly AI news for your job, with a hype-or-reality verdict on every story.'],
  ['Explained With Cartoons', 'Pip the cloth merchant explains money history, starting with tulip mania.'],
  ['The Lantern Keeper', 'Calm, hour-long history for falling asleep, starting with a day in ancient Rome.'],
]

function Pipeline() {
  // One orchestrated moment: the nodes light up in order once, on load.
  const [lit, setLit] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setLit(PIPELINE.length); return }
    const t = setInterval(() => setLit((n) => (n >= PIPELINE.length ? n : n + 1)), 380)
    return () => clearInterval(t)
  }, [])
  return (
    <figure className="mt-12" aria-label="Our production line: research, script, voice, edit, Shorts, posted">
      <ol className="flex flex-wrap items-center gap-y-3">
        {PIPELINE.map((step, i) => (
          <li key={step} className="flex items-center">
            <span
              className={`rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors duration-500 ${
                i < lit ? 'border-cx-accent bg-cx-accent text-cx-bg' : 'border-aa-line text-cx-muted'
              }`}
            >
              {step}
            </span>
            {i < PIPELINE.length - 1 && (
              <span aria-hidden="true" className={`mx-2 h-[2px] w-6 transition-colors duration-500 sm:w-10 ${i < lit - 1 ? 'bg-cx-accent' : 'bg-aa-line'}`} />
            )}
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-[15px] text-cx-muted">
        The same line runs our own three YouTube channels. We run it for you.
      </figcaption>
    </figure>
  )
}

function ServiceList({ title, intro, items }) {
  return (
    <div>
      <h3 className="font-display text-[24px] font-extrabold [font-stretch:110%]">{title}</h3>
      <p className="mt-2 max-w-[46ch] text-[16px] text-cx-muted">{intro}</p>
      <ul className="mt-6 divide-y divide-cx-border border-y border-cx-border">
        {items.map(([name, line, price]) => (
          <li key={name} className="grid gap-1 py-5 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-6">
            <span className="text-[17px] font-semibold text-cx-text">{name}</span>
            <span className="text-[16px] leading-relaxed text-cx-muted">
              {line}
              <span className="mt-2 block font-semibold text-cx-text">{price}</span>
              <a
                href={waLink(`Hi, I'd like a quote for: ${name}. My business/channel is: `)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block w-fit font-semibold text-cx-accent hover:underline"
              >
                Ask for a quote
              </a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function WebsiteDrawer() {
  const [open, setOpen] = useState(false)
  return (
    <section className="py-16" aria-labelledby="websites-h">
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-cx-border bg-cx-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 id="websites-h" className="text-[22px] sm:text-[26px]">Need a website?</h2>
          <p className="mt-1 text-[16px] text-cx-muted">Fixed-price sites on your own domain, with the enquiry system built in.</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="website-options"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-cx-accent px-6 py-3 text-[16px] font-semibold text-cx-accent transition hover:bg-cx-accent hover:text-cx-bg"
        >
          {open ? 'Hide website packages' : 'See website packages'}
        </button>
      </div>
      {open && (
        <div id="website-options" className="mt-4 grid gap-4 sm:grid-cols-2">
          <a href={KENYA_URL} className="group rounded-2xl border border-cx-border p-6 transition hover:border-cx-accent">
            <span className="text-[19px] font-semibold text-cx-text">Kenya: schools, clinics and shops</span>
            <span className="mt-2 block text-[16px] text-cx-muted">Priced in KSh, 50% to start, 50% when it works. Built in Nyeri.</span>
            <span className="mt-4 block font-semibold text-cx-accent group-hover:underline">Open the Kenya packages</span>
          </a>
          <a href={HIRE_URL} className="group rounded-2xl border border-cx-border p-6 transition hover:border-cx-accent">
            <span className="text-[19px] font-semibold text-cx-text">International businesses</span>
            <span className="mt-2 block text-[16px] text-cx-muted">Priced in USD, for teams in the UK, Europe and the US.</span>
            <span className="mt-4 block font-semibold text-cx-accent group-hover:underline">Open the international packages</span>
          </a>
        </div>
      )}
    </section>
  )
}

export default function Hub() {
  const auditMsg = 'Hi, I found Automation Architect and would like a free audit. My business is: '
  return (
    <div className="relative min-h-screen bg-cx-bg">
      <div className="cx-grid pointer-events-none fixed inset-0 z-0 opacity-60" aria-hidden="true" />
      <SideMenu here={[["Services","#services"],["Our channels","#work"],["Community","#community-h"],["Contact","#contact"]]} />
      <header className="relative z-10 mx-auto flex max-w-[1100px] items-center justify-between px-6 py-6 sm:px-8">
        <a href="/" className="font-display text-[18px] font-extrabold [font-stretch:120%]">Automation Architect</a>

      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1100px] px-6 sm:px-8">
        <section className="pb-20 pt-10 sm:pb-28 sm:pt-16">
          <h1 className="max-w-[17ch] text-[clamp(38px,7vw,74px)] leading-[1.02]">
            We build the systems that make your content and run your business.
          </h1>
          <p className="mt-6 max-w-[58ch] text-[18px] leading-relaxed text-cx-muted">
            AI video production, faceless channels and automations for creators and small businesses.
            A small studio in Nyeri, Kenya, working with clients in Kenya, the UK, Europe and the US.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={waLink(auditMsg)} target="_blank" rel="noreferrer" className="cx-gradient rounded-lg px-7 py-4 text-center text-[17px] font-bold">
              Get a free audit on WhatsApp
            </a>
            <a href="#services" className="rounded-lg border border-cx-border px-7 py-4 text-center text-[17px] font-semibold text-cx-text hover:border-cx-muted">
              See what we do
            </a>
          </div>
          <Pipeline />
        </section>

        <section id="services" className="scroll-mt-6 pb-20 sm:pb-28" aria-labelledby="services-h">
          <h2 id="services-h" className="text-[clamp(28px,4.4vw,44px)]">What we can do for you</h2>
          <div className="mt-10 grid gap-14 lg:grid-cols-2 lg:gap-12">
            <ServiceList title="Content" intro="Everything it takes to publish every week, without filming yourself." items={CONTENT_SERVICES} />
            <ServiceList title="Business systems" intro="The work that happens after someone says they are interested." items={BUSINESS_SERVICES} />
          </div>
          <p className="mt-8 text-[16px] text-cx-muted">Every project starts with a free audit: we look at what you have and tell you what we would build first.</p>
        </section>

        <section id="work" className="scroll-mt-6 pb-20 sm:pb-28" aria-labelledby="work-h">
          <h2 id="work-h" className="text-[clamp(28px,4.4vw,44px)]">We run our own channels on it first</h2>
          <p className="mt-3 max-w-[60ch] text-[17px] text-cx-muted">
            Before we sell a service, we use it ourselves. These channels launch in December 2026.
          </p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-3">
            {OWN_CHANNELS.map(([name, line]) => (
              <div key={name} className="border-t-2 border-cx-accent pt-4">
                <dt className="text-[18px] font-semibold">{name}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-cx-muted">{line}</dd>
              </div>
            ))}
          </dl>
        </section>

        <WebsiteDrawer />

        <section className="pb-20 sm:pb-28" aria-labelledby="community-h">
          <h2 id="community-h" className="text-[clamp(26px,3.6vw,36px)]">Learn it with us</h2>
          <p className="mt-3 max-w-[60ch] text-[17px] text-cx-muted">
            A community where we teach faceless channels, AI tools and automations: lessons, templates and weekly questions.
          </p>
          {COMMUNITY_URL ? (
            <a href={COMMUNITY_URL} className="mt-6 inline-block rounded-lg border border-cx-accent px-6 py-3 font-semibold text-cx-accent hover:bg-cx-accent hover:text-cx-bg">Join the community</a>
          ) : (
            <a href={waLink('Hi, please add me to the Automation Architect community waiting list.')} target="_blank" rel="noreferrer" className="mt-6 inline-block rounded-lg border border-cx-accent px-6 py-3 font-semibold text-cx-accent hover:bg-cx-accent hover:text-cx-bg">Join the waiting list</a>
          )}
        </section>

        <section id="contact" className="scroll-mt-6 border-t border-cx-border pb-24 pt-14" aria-labelledby="contact-h">
          <h2 id="contact-h" className="text-[clamp(26px,3.6vw,36px)]">Tell us what you are working on</h2>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href={waLink(auditMsg)} target="_blank" rel="noreferrer" className="cx-gradient rounded-lg px-7 py-4 text-center text-[17px] font-bold">WhatsApp +{WHATSAPP}</a>
            <a href={`mailto:${CONTACT_EMAIL}?subject=Free%20audit`} className="rounded-lg border border-cx-border px-7 py-4 text-center text-[17px] font-semibold hover:border-cx-muted">{CONTACT_EMAIL}</a>
          </div>
        </section>
      </main>
      <footer className="relative z-10 mx-auto max-w-[1100px] px-6 pb-10 text-[14px] text-cx-muted sm:px-8">
        Automation Architect, Nyeri, Kenya
      </footer>
    </div>
  )
}
