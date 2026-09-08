import { useState, useRef, useEffect } from 'react'
import proofImage from '/proof-error-workflow.png'
import { submitOrHandOff, fetchOrNull } from './leadFallback'

/* ===========================================================================
   REPLACE THIS with your n8n Production webhook URL before deploying.
   Production URL, not Test — Test URLs accept one request and only while the
   editor is listening. Your instance must be publicly reachable over HTTPS and
   must return CORS headers. See README.md §3.
   =========================================================================== */
/* Live n8n on the Hetzner box. Verified end to end 4 Aug 2026:
   200 + {"ok":true}, execution success, row written to the leads table.
   The local instance at localhost:5678 has an identical webhook path —
   don't confuse the two when testing. */
const WEBHOOK_URL = 'https://n8n.automationarchitecthq.com/webhook/lead-capture'

/* Where the audit request goes. A Calendly/Cal.com link, a Tally form, or a
   mailto: — anything works. mailto: is fine to launch with; you can swap it for
   a booking link once requests start arriving. */
/* Cloudflare Email Routing forwards this to workflowcapitalhq@gmail.com.
   Subaddressing is on, so audit+lp@ tags enquiries from the landing page —
   use audit+c1@ in the video description to tell the two sources apart. */
const AUDIT_LINK =
  'mailto:audit+lp@automationarchitecthq.com?subject=Free%20n8n%20audit'

/* Remaining free audit spots — served live from n8n so the number can be
   changed without a code deploy.

   To update it: n8n → AUDIT SPOTS workflow → Respond to Webhook node →
   change the number in the response body → Publish. Takes 30 seconds.

   Set it to 0 and the offer block switches itself to the paid tier.
   MONETIZATION-OFFERS.md §6b — three free audits first, then $97–197. */
const SPOTS_URL = 'https://n8n.automationarchitecthq.com/webhook/audit-spots'

/* --------------------------------------------------------------------------
   Scroll reveal. Elements start slightly low and faded, settle when they enter
   the viewport. Disabled entirely under prefers-reduced-motion — the hook
   returns visible immediately rather than animating faster.
-------------------------------------------------------------------------- */
function useReveal() {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setShown(true)
      return
    }
    const el = ref.current
    if (!el) return

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.unobserve(entry.target)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return [ref, shown]
}

function Reveal({ children, delay = 0, className = '' }) {
  const [ref, shown] = useReveal()
  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`transition-all duration-700 ease-out ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  )
}

/* --------------------------------------------------------------------------
   Pieces
-------------------------------------------------------------------------- */

function Eyebrow({ children }) {
  return (
    <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-cx-accent sm:text-[14px]">
      {children}
    </p>
  )
}

function SectionHead({ index, children }) {
  return (
    <div className="flex items-baseline gap-5">
      <span
        aria-hidden="true"
        className="font-display text-[14px] font-extrabold tracking-[0.16em] text-cx-accent"
      >
        {index}
      </span>
      <h2 className="text-[clamp(26px,4.4vw,40px)] leading-[1.12]">{children}</h2>
    </div>
  )
}

function AccentBar({ className = '' }) {
  return <div className={`cx-gradient h-[3px] w-20 rounded-full ${className}`} />
}

/* 19px / 700 is deliberate. White on the orange end of the gradient measures
   3.10:1, which clears WCAG's 3:1 bar for large text but not 4.5:1 for normal
   text. Bumping the size and weight puts it in the large-text category
   legitimately instead of ignoring the number. README.md §6. */
function PrimaryButton({ children, type = 'button', onClick, disabled, className = '' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`cx-gradient inline-flex items-center justify-center rounded-lg px-8 py-4
                  text-[19px] font-bold whitespace-nowrap text-cx-text
                  transition duration-200 hover:brightness-110
                  active:brightness-95 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  )
}

function CheckGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-[3px] h-5 w-5 shrink-0 text-cx-accent"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10.5 8 14.5 16 5.5" />
    </svg>
  )
}

function DashGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-[3px] h-5 w-5 shrink-0 text-cx-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path d="M5 10h10" />
    </svg>
  )
}

/* --------------------------------------------------------------------------
   Email capture
-------------------------------------------------------------------------- */

function EmailForm({ compact = false }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  // Set when the webhook cannot be reached. This page's whole argument is that
  // silent failures cost you money — so it must not fail silently itself.
  const [handOff, setHandOff] = useState(null)

  const valid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!valid(email)) {
      setError('That email address does not look right.')
      return
    }

    setStatus('sending')
    const address = email.trim().toLowerCase()
    const result = await submitOrHandOff({
      url: WEBHOOK_URL,
      payload: {
        email: address,
        source: 'landing-page',
        submittedAt: new Date().toISOString(),
      },
      subject: 'Send me the pack',
      opener:
        'Hi — I asked for the pack on your site but the form could not reach ' +
        'your server. Sending it this way instead.',
      fields: [['Email', address]],
    })

    if (result.ok) {
      setStatus('done')
    } else {
      setStatus('handoff')
      setHandOff(result)
    }
  }

  if (status === 'done') return <PostSignupOffer />

  if (status === 'handoff' && handOff) {
    return (
      <div className="w-full rounded-lg border border-cx-accent bg-cx-surface p-6 text-left">
        <p className="text-[17px] font-semibold text-cx-text">
          The form could not reach our server.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-cx-muted">
          Given what this page is about, we are not going to pretend otherwise.
          Your address is already in the message below — one click and it
          reaches us anyway.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a
            href={handOff.mailto}
            className="rounded-lg bg-cx-accent px-6 py-3.5 text-center text-[16px] font-bold text-white transition hover:opacity-90"
          >
            Send it by email
          </a>
          <a
            href={handOff.wa}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-white/12 bg-cx-surface px-6 py-3.5 text-center text-[16px] font-semibold text-cx-text transition hover:border-white/25"
          >
            Or on WhatsApp
          </a>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <label htmlFor={compact ? 'email-sticky' : 'email'} className="sr-only">
        Your email address
      </label>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={compact ? 'email-sticky' : 'email'}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@agency.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? 'email-error' : undefined}
          disabled={status === 'sending'}
          className="w-full flex-1 rounded-lg border border-white/12 bg-cx-surface px-5 py-4
                     text-[17px] text-cx-text transition-colors placeholder:text-cx-muted
                     hover:border-white/20 focus:border-cx-accent focus:outline-none
                     disabled:opacity-60"
        />
        <PrimaryButton type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send Me The Pack'}
        </PrimaryButton>
      </div>

      {error && (
        <p id="email-error" role="alert" className="mt-3 text-[14px] font-semibold text-cx-accent">
          {error}
        </p>
      )}

      {!compact && (
        <p className="mt-4 text-[14px] text-cx-muted">
          No spam. Unsubscribe in one click.
        </p>
      )}
    </form>
  )
}

/* --------------------------------------------------------------------------
   Shown only after the email is captured. Placing the offer here costs zero
   opt-in rate — the conversion is already banked — and it's the warmest moment
   on the page, because they just raised their hand.

   Pricing from MONETIZATION-OFFERS.md §6b. Nothing here claims completed client
   work, because there isn't any yet. The free audit is what manufactures the
   proof that justifies charging later.
-------------------------------------------------------------------------- */

function PostSignupOffer() {
  /* null = not loaded yet or unreachable. We deliberately do NOT fall back to
     a hardcoded number: claiming "3 spots" when the real answer might be 0 is
     the kind of small untruth this whole page is positioned against. If we
     can't confirm the count, we show the offer without one. */
  const [spots, setSpots] = useState(null)

  useEffect(() => {
    let cancelled = false
    // Gives up after a few seconds rather than hanging. Silent to the visitor,
    // loud in the console. An unreachable count shouldn't break the page — but
    // it shouldn't vanish either.
    fetchOrNull(SPOTS_URL).then((d) => {
      if (cancelled) return
      if (d && typeof d.spots === 'number') setSpots(d.spots)
      else console.error('Could not fetch audit spots from', SPOTS_URL)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const spotsLeft = spots === null || spots > 0

  return (
    <div role="status" className="text-left">
      <div className="flex items-center gap-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-6 w-6 shrink-0 text-cx-accent"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 10.5 8 14.5 16 5.5" />
        </svg>
        <p className="text-[22px] font-semibold text-cx-text">Check your inbox.</p>
      </div>

      <p className="mt-3 text-[15px] text-cx-muted">
        The pack is on its way. If it hasn’t arrived in two minutes, check spam —
        and tell me, because that means my own alerting has a hole in it.
      </p>

      <div className="mt-10 rounded-xl border border-white/10 bg-cx-surface p-7 sm:p-8">
        {spotsLeft ? (
          <>
            <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-cx-accent">
              {spots === null
                ? 'Free'
                : spots === 1
                  ? '1 spot left · free'
                  : `${spots} spots left · free`}
            </span>

            <h3 className="mt-4 font-display text-[24px] font-extrabold tracking-[-0.03em] text-cx-text">
              Want me to look at yours?
            </h3>

            <p className="mt-4 text-[17px] leading-relaxed text-cx-muted">
              I’ll go through your n8n instance and tell you exactly where it can
              fail without telling you — the workflows with no error handler, the
              nodes with retries off, the steps that would double-charge on a
              re-run.
            </p>

            <p className="mt-4 text-[17px] leading-relaxed text-cx-muted">
              You get a written report. I get permission to publish the findings
              anonymised, so other people can learn from them.
            </p>

            <p className="mt-4 text-[17px] font-semibold text-cx-text">
              That’s the whole deal. No call, no pitch.
            </p>

            <a
              href={AUDIT_LINK}
              className="cx-gradient mt-7 inline-flex items-center justify-center rounded-lg
                         px-8 py-4 text-[19px] font-bold text-cx-text transition
                         duration-200 hover:brightness-110"
            >
              Claim an audit spot
            </a>
          </>
        ) : (
          <>
            <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-cx-accent">
              Work with me
            </span>
            <h3 className="mt-4 font-display text-[24px] font-extrabold tracking-[-0.03em] text-cx-text">
              Automation audit — $97
            </h3>
            <p className="mt-4 text-[17px] leading-relaxed text-cx-muted">
              A written report on every silent failure point in your n8n
              instance, with the fix for each one.
            </p>
            <a
              href={AUDIT_LINK}
              className="cx-gradient mt-7 inline-flex items-center justify-center rounded-lg
                         px-8 py-4 text-[19px] font-bold text-cx-text transition
                         duration-200 hover:brightness-110"
            >
              Book an audit
            </a>
          </>
        )}

        <div className="mt-8 border-t border-white/8 pt-6">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-cx-muted">
            After that
          </p>
          <p className="mt-3 text-[16px] leading-relaxed text-cx-muted">
            If the audit turns up something worth fixing, I build it —{' '}
            <span className="font-semibold text-cx-text">
              fixed scope, fixed price, $500–1,500
            </span>{' '}
            for one defined workflow. Ongoing monitoring from{' '}
            <span className="font-semibold text-cx-text">$150/month</span> if you
            want someone watching it.
          </p>
          <p className="mt-3 text-[16px] leading-relaxed text-cx-muted">
            No retainer required, and no obligation from the audit.
          </p>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Click-to-play YouTube embed. The iframe is NOT loaded until the user clicks
   — a cold YouTube embed pulls roughly a megabyte of script and sets cookies on
   every page load, which costs you both speed and a consent problem. The
   thumbnail is a single image until someone actually wants the video.
-------------------------------------------------------------------------- */

const VIDEO_ID = 'ex356ENgQh0'

function VideoEmbed() {
  const [playing, setPlaying] = useState(false)

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-cx-border">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
          title="Your n8n Workflows Are Failing Silently Right Now"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label="Play: Your n8n Workflows Are Failing Silently Right Now"
      className="group relative block aspect-video w-full overflow-hidden rounded-xl
                 border border-cx-border bg-cx-surface"
    >
      <img
        src={`https://i.ytimg.com/vi/${VIDEO_ID}/maxresdefault.jpg`}
        alt=""
        width="1280"
        height="720"
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-500
                   group-hover:scale-[1.02]"
      />

      <span className="absolute inset-0 bg-cx-bg/35 transition-colors duration-300 group-hover:bg-cx-bg/20" />

      <span
        className="cx-gradient absolute left-1/2 top-1/2 flex h-[72px] w-[72px]
                   -translate-x-1/2 -translate-y-1/2 items-center justify-center
                   rounded-full transition-transform duration-300 group-hover:scale-110"
      >
        <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 fill-cx-text" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>

      <span
        className="absolute bottom-4 right-4 rounded-md bg-cx-bg/85 px-2.5 py-1
                   text-[13px] font-semibold text-cx-text"
      >
        10:58
      </span>
    </button>
  )
}

/* --------------------------------------------------------------------------
   Sticky bar. Appears once the hero has scrolled away, hides again at the
   footer form so there aren't two live inputs competing.
-------------------------------------------------------------------------- */

function StickyBar({ onCta }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const atEnd =
        window.innerHeight + y >= document.body.scrollHeight - 700
      setVisible(y > 700 && !atEnd)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-cx-border
                  bg-cx-bg/92 backdrop-blur-md transition-transform duration-300
                  ${visible ? 'translate-y-0' : 'translate-y-full'}`}
    >
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-6 px-6 py-4 sm:px-8">
        <p className="hidden text-[15px] text-cx-muted sm:block">
          The error-handling stack, free.
        </p>
        <PrimaryButton onClick={onCta} className="w-full sm:w-auto">
          Send Me The Pack
        </PrimaryButton>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Content
-------------------------------------------------------------------------- */

const PACK = [
  {
    n: '01',
    title: 'The Error Workflow',
    body: 'An importable n8n workflow that catches failures across every other workflow in your instance. Set it once.',
  },
  {
    n: '02',
    title: 'Retry & Idempotency Patterns',
    body: 'So a re-run doesn’t double-charge, double-send, or duplicate the record. With the exact node configuration.',
  },
  {
    n: '03',
    title: 'Alerting That Actually Fires',
    body: 'Slack and email notifications the moment something breaks, with the failed payload attached so you can debug without guessing.',
  },
  {
    n: '04',
    title: 'The Pre-Flight Checklist',
    body: 'Twelve checks to run before any workflow touches a client account. Printable, one page.',
  },
]

export default function App() {
  const ctaRef = useRef(null)

  const scrollToCta = () => {
    ctaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    ctaRef.current?.querySelector('input')?.focus({ preventScroll: true })
  }

  return (
    <div className="relative min-h-screen bg-cx-bg">
      <div className="cx-grid pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="cx-vignette pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <main className="relative z-10 mx-auto w-full max-w-[1100px] px-6 sm:px-8">
        {/* ---------------- HERO ---------------- */}
        <section className="pt-20 pb-24 sm:pt-32 sm:pb-32">
          <Reveal>
            <Eyebrow>Free — for agencies running n8n</Eyebrow>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mt-6 max-w-[940px] text-[clamp(34px,6.6vw,60px)] leading-[1.06]">
              Your n8n Workflows Are{' '}
              <span className="cx-gradient-text">Failing Silently</span>. Right
              Now.
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-7 max-w-[620px] text-[clamp(16px,2.2vw,20px)] leading-relaxed text-cx-muted">
              Every automation you’ve shipped for a client is one unhandled
              error away from breaking without telling you. This is the
              error-handling stack I use in production — the templates, the
              retry patterns, and the checklist.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-10">
              <PrimaryButton onClick={scrollToCta}>Send Me The Pack</PrimaryButton>
              <p className="mt-4 text-[14px] text-cx-muted">
                No spam. Unsubscribe in one click.
              </p>
            </div>
          </Reveal>
        </section>

        {/* ---------------- PROBLEM ---------------- */}
        <section className="pb-24 sm:pb-32">
          <Reveal>
            <AccentBar className="mb-8" />
            <SectionHead index="01">The failure nobody designs for</SectionHead>
          </Reveal>

          <div className="mt-8 max-w-[680px] space-y-6 text-[clamp(16px,2vw,18px)] leading-relaxed text-cx-muted">
            <Reveal delay={60}>
              <p>
                A node times out at 2am. The workflow stops. No alert fires,
                because nobody configured one. The client finds out before you
                do.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <p>
                Or worse — it half-runs. The invoice sends twice. The record
                duplicates. The webhook retries and charges the card again.
              </p>
            </Reveal>
            <Reveal delay={180}>
              <p className="border-l-2 border-cx-accent pl-6 text-cx-text">
                Building the happy path is the easy 20%. Everything after that
                is what separates an automation that survives client work from
                one that quietly loses you the account.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ---------------- WHAT'S INSIDE ---------------- */}
        <section className="pb-24 sm:pb-32">
          <Reveal>
            <AccentBar className="mb-8" />
            <SectionHead index="02">What’s in the pack</SectionHead>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {PACK.map((item, i) => (
              <Reveal key={item.n} delay={i * 70}>
                <div
                  className="group h-full rounded-xl border border-white/8 bg-cx-surface p-7 sm:p-8
                             transition-colors duration-300 hover:border-white/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display text-[14px] font-extrabold tracking-[0.16em] text-cx-accent">
                      {item.n}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-white/8 transition-colors duration-300 group-hover:bg-cx-accent/40"
                    />
                  </div>

                  <h3 className="mt-5 text-[20px] font-semibold text-cx-text">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[clamp(16px,2vw,18px)] leading-relaxed text-cx-muted">
                    {item.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------------- PROOF ---------------- */}
        <section className="pb-24 sm:pb-32">
          <Reveal>
            <AccentBar className="mb-8" />
            <SectionHead index="03">Watch it break</SectionHead>
            <p className="mt-6 max-w-[680px] text-[clamp(16px,2vw,18px)] leading-relaxed text-cx-muted">
              Eleven minutes. I break four workflows on purpose and build the
              handler that catches them. The pack is everything in this video,
              written down.
            </p>
          </Reveal>

          <Reveal delay={80} className="mt-10">
            <VideoEmbed />
          </Reveal>

          <Reveal delay={140} className="mt-6">
            <div className="overflow-hidden rounded-xl border border-cx-border bg-white/4">
              <img
                src={proofImage}
                alt="The ERROR HANDLER workflow open in n8n: an Error Trigger node connected to a Gmail Send a message node."
                width="1360"
                height="408"
                loading="lazy"
                decoding="async"
                className="w-full"
              />
              <div className="px-6 py-6 sm:px-8">
                <p className="text-[clamp(15px,2vw,17px)] text-cx-text">
                  The finished handler, running in my own instance. Not a
                  diagram — the actual canvas.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ---------------- WHO IT'S FOR ---------------- */}
        <section className="pb-24 sm:pb-32">
          <Reveal>
            <AccentBar className="mb-8" />
            <SectionHead index="04">Who this is for</SectionHead>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
            <Reveal delay={60}>
              <h3 className="text-[14px] font-semibold uppercase tracking-[0.16em] text-cx-text">
                This is for you if:
              </h3>
              <ul className="mt-6 space-y-4 text-[clamp(16px,2vw,18px)] leading-relaxed text-cx-text">
                {[
                  'You run client automations on n8n',
                  'You’ve had something break and found out late',
                  'You want the patterns, not another tool recommendation',
                ].map((line) => (
                  <li key={line} className="flex gap-3">
                    <CheckGlyph />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={140}>
              <h3 className="text-[14px] font-semibold uppercase tracking-[0.16em] text-cx-muted">
                It’s not for you if:
              </h3>
              <ul className="mt-6 space-y-4 text-[clamp(16px,2vw,18px)] leading-relaxed text-cx-muted">
                {[
                  'You’re looking for a no-code shortcut',
                  'You’ve never built a workflow before',
                ].map((line) => (
                  <li key={line} className="flex gap-3">
                    <DashGlyph />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ---------------- FINAL CTA ---------------- */}
        <section
          ref={ctaRef}
          className="flex flex-col items-center pb-32 text-center sm:pb-44"
        >
          <Reveal>
            <div className="flex flex-col items-center">
              <AccentBar className="mb-8" />
              <h2 className="text-[clamp(26px,4.4vw,40px)]">Get the pack</h2>
              <p className="mt-5 max-w-[520px] text-[clamp(16px,2vw,18px)] text-cx-muted">
                One email. The pack lands in your inbox immediately.
              </p>
            </div>
          </Reveal>

          <Reveal delay={100} className="mt-10 w-full max-w-[560px]">
            <EmailForm />
          </Reveal>
        </section>
      </main>

      {/* ---------------- IDENTITY ----------------
         Added 16 Aug 2026, after Google Safe Browsing flagged this domain for
         "deceptive pages" with no sample URL given.

         The page asked strangers for an email address and never said who was
         asking. That is the shape of a phishing page whatever the intent, and
         it is the cheapest signal to fix: a real name, a real place, two ways
         to reach a human, and a plain statement of what happens to the address.

         The last line is deliberate. If someone lands on a page on this domain
         that does ask for a password or a card, they should already know it
         isn't us. */}
      <footer className="border-t border-cx-border px-6 pb-24 pt-16 sm:pb-16">
        <div className="mx-auto max-w-[900px]">
          <AccentBar className="mb-8" />

          <div className="grid gap-10 sm:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-[17px] font-bold text-cx-text">
                The Automation Architect
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-cx-muted">
                Run by John, an automation engineer based in Nyeri, Kenya. I build
                and self-host n8n systems for agencies and businesses, and I have
                been doing it under this name since 2025.
              </p>

              <p className="mt-6 text-[15px] leading-relaxed text-cx-muted">
                Give me your email and you get the error-handling pack, plus the
                occasional note when I publish something. Nothing else. I do not
                sell or share the address, and every email has a one-click
                unsubscribe.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cx-muted">
                Contact a human
              </p>
              <ul className="mt-4 grid gap-3 text-[15px]">
                <li>
                  <a
                    className="text-cx-text underline decoration-cx-accent/50 underline-offset-4 hover:text-cx-accent"
                    href="mailto:hello@automationarchitecthq.com"
                  >
                    hello@automationarchitecthq.com
                  </a>
                </li>
                <li>
                  <a
                    className="text-cx-text underline decoration-cx-accent/50 underline-offset-4 hover:text-cx-accent"
                    href="https://wa.me/254717252826"
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp +254 717 252 826
                  </a>
                </li>
                <li>
                  <a
                    className="text-cx-text underline decoration-cx-accent/50 underline-offset-4 hover:text-cx-accent"
                    href="https://hire.automationarchitecthq.com"
                  >
                    hire.automationarchitecthq.com
                  </a>
                </li>
                <li>
                  <a
                    className="text-cx-text underline decoration-cx-accent/50 underline-offset-4 hover:text-cx-accent"
                    href="https://kenya.automationarchitecthq.com"
                  >
                    kenya.automationarchitecthq.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <p className="mt-12 border-t border-cx-border pt-6 text-[13px] leading-relaxed text-cx-muted">
            This site asks for one thing: an email address. It will never ask you
            for a password, a card number or a payment, and it has nothing to
            download or install. If a page claiming to be us asks for any of
            those, it is not us — tell me at the address above.
          </p>

          <p className="mt-4 text-[13px] text-cx-muted">
            © {new Date().getFullYear()} The Automation Architect · Nyeri, Kenya
          </p>
        </div>
      </footer>

      <StickyBar onCta={scrollToCta} />
    </div>
  )
}
