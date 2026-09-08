/* ---------------------------------------------------------------------------
   leadFallback.js — a form that cannot lose an enquiry.

   WHY THIS EXISTS
   Every form on these three sites posted to an n8n webhook and nowhere else.
   When that server went dark, submissions failed silently: the visitor typed
   everything, pressed send, and the lead evaporated. The site kept looking
   healthy while quietly dropping business.

   THE RULE NOW
   The webhook is still tried first, so the moment n8n is reachable again this
   goes back to working exactly as before with no code change. But a failure is
   no longer the end of the road — it hands the visitor a WhatsApp message with
   everything they typed already written into it. Nothing to retype, no server
   involved.

   ON POPUP BLOCKERS
   We deliberately do NOT call window.open() after the await. Browsers consume
   the user-activation during the fetch, so the popup gets blocked and the lead
   is lost a second time. Instead this returns a wa.me URL for the caller to
   render as a real link the visitor taps. A tap always works.
--------------------------------------------------------------------------- */

export const WHATSAPP = '254717252826'
export const CONTACT_EMAIL = 'hello@automationarchitecthq.com'

/** Milliseconds before we stop waiting on the webhook. A visitor on Kenyan
 *  mobile data will not sit through more than this. */
const TIMEOUT_MS = 6000

export const waLink = (msg) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`

export const mailtoLink = (subject, body) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}` +
  `&body=${encodeURIComponent(body)}`

/**
 * Turn whatever the visitor typed into a message a human can read.
 * Blank fields are dropped rather than printed as empty labels.
 */
export function composeMessage(fields, opener) {
  const lines = [opener, '']
  for (const [label, value] of fields) {
    const v = String(value ?? '').trim()
    if (!v) continue
    lines.push(v.includes('\n') ? `${label}:\n${v}` : `${label}: ${v}`)
  }
  return lines.join('\n').trim()
}

/**
 * POST to the webhook, but never depend on it.
 *
 * Returns { ok: true, via: 'webhook' }                     — it went through
 *      or { ok: false, via: 'whatsapp', wa, mailto, text } — hand off to the
 *                                                            visitor to tap
 */
export async function submitOrHandOff({
  url,
  payload,
  fields,
  opener,
  subject = 'Enquiry from your website',
}) {
  const text = composeMessage(fields, opener)
  const handOff = {
    ok: false,
    via: 'whatsapp',
    text,
    wa: waLink(text),
    mailto: mailtoLink(subject, text),
  }

  // No URL configured at all — go straight to the handoff rather than
  // pretending to try.
  if (!url || url.includes('REPLACE_WITH')) return handOff

  // A localhost webhook on a deployed site is a deploy mistake, not an outage.
  if (url.includes('localhost') && window.location.hostname !== 'localhost') {
    console.error(
      'Webhook still points at localhost on a deployed site:', url,
    )
    return handOff
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`webhook returned ${res.status}`)
    return { ok: true, via: 'webhook' }
  } catch (err) {
    // Logged, not swallowed. These sites argue against hiding failures.
    console.error('Webhook unreachable, handing off to WhatsApp:', err)
    return handOff
  } finally {
    clearTimeout(timer)
  }
}

/**
 * For read-only widgets (availability strips, remaining-spots counters).
 * Returns null instead of hanging when the server is unreachable, so the
 * widget simply does not render. Never assert a number we could not confirm.
 */
export async function fetchOrNull(url, timeoutMs = 4000) {
  if (!url) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    return res.ok ? await res.json() : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
