# n8n Landing Page — The Automation Architect

Single-page lead capture for the C1 error-handling pack. Vite + React 19 +
Tailwind CSS v4, built to the Chronixel system in `../STYLE_SPEC.md` so the page
and the videos read as one object.

**Verified:** `vite build` passes — 29 modules, 14.6 kB CSS, 203 kB JS
(63.7 kB gzipped). All Chronixel tokens confirmed present in the compiled CSS.

---

## 1. Run it

### Delete `package-lock.json` first — this one matters

```
del "D:\LEARN V1\n8n-landing-page\package-lock.json"
```

**Why:** the lock file currently in the repo was written by an install that ran
from cache and got interrupted. **121 of its 151 entries have no `resolved` URL
and no `integrity` hash** — the `react` entry is just `{version, license,
engines}`.

That will install fine locally and then **fail on Vercel**, which runs `npm ci`
against the lock file on every deploy. Delete it, and a normal online
`npm install` regenerates a complete one.

**Do not commit the broken lock file to GitHub.**

### Then

```bash
cd "D:\LEARN V1\n8n-landing-page"
npm install
npm run dev
```

Open **http://localhost:5173**.

> ⚠ **If the build crashes with a bus error**, it's the same D:-drive issue we
> hit with Remotion. Copy the folder to `C:\dev\n8n-landing-page` and run it
> there. Node's file mapping is unreliable on that drive — it's a known symptom,
> not a code problem.

---

## 2. Set the webhook — do this before deploying

Open **`src/App.jsx`**. Line 8:

```js
const WEBHOOK_URL = 'REPLACE_WITH_YOUR_N8N_WEBHOOK_URL'
```

Replace it with your n8n **Production** webhook URL.

The form POSTs this JSON:

```json
{
  "email": "someone@agency.com",
  "source": "landing-page",
  "submittedAt": "2026-08-02T14:22:10.415Z"
}
```

Until you set it, the form shows an inline error rather than failing silently —
which would be a poor look on this particular page.

---

## 2b. Status — what's already built in n8n

Checked your local instance on 3 August. The workflow **`n8n LANDING PAGE`**
exists and is **Published**.

| Node | Setting | Value |
| :--- | :--- | :--- |
| **Webhook** | Method | `POST` |
| | Path | `lead-capture` |
| | Auth | None |
| | Respond | Using 'Respond to Webhook' node |
| **Respond to Webhook** | Respond With | `JSON` |
| | Body | `{ "ok": true }` |
| | Header 1 | `Access-Control-Allow-Origin: *` |
| | Header 2 | `Access-Control-Allow-Headers: Content-Type` |
| | Header 3 | `Access-Control-Allow-Methods: POST, OPTIONS` |

Production URL: **`http://localhost:5678/webhook/lead-capture`** — already in
`src/App.jsx` line 14.

> **The Respond node was missing.** The Webhook was set to *Using 'Respond to
> Webhook' node* but no such node existed, so n8n was showing an orange warning
> and the request would never have been answered — the form would have hung and
> then timed out. Added and published.

> ⚠ **`Allow-Origin: *` is deliberately permissive** so local testing just
> works. Before you deploy, narrow it to your actual domain — otherwise any site
> on the internet can post to your webhook and fill your list with junk.

### Still to build

The workflow currently **captures the email and does nothing with it.** You need
to add, after the Webhook node:

1. **Store it** — Google Sheets, Airtable, or a data table
2. **Send the pack** — a Gmail node with the four document links
3. **Set this workflow's Error Workflow** to `ERROR HANDLER`, which you already
   have. Your lead capture should not fail silently either.

---

## 3. Three things that will break the webhook

These are the actual failure modes, in the order you'll hit them.

### 3.1 — Test URL instead of Production URL

n8n gives you two. The **Test** URL only accepts one request, and only while
you're watching the editor with *Listen for test event* active. It will work
once during testing and then appear broken forever.

**Use the Production URL.** The workflow must also be **Active**.

### 3.2 — localhost is not reachable from Vercel

If n8n runs on your own machine, `http://localhost:5678/...` works in local dev
and **fails the moment you deploy** — Vercel's servers can't reach your laptop.

Options:

| Route | Notes |
| :--- | :--- |
| **n8n Cloud** | Simplest. Public HTTPS URL out of the box |
| **Tunnel** (ngrok, Cloudflare Tunnel) | Fine for testing. The URL changes on restart unless you pay |
| **Self-host on a VPS** | Permanent. More setup |

### 3.3 — CORS

The browser blocks the POST unless n8n returns CORS headers. In your **Webhook**
node → **Respond** → *Using Respond to Webhook node*, then add a **Respond to
Webhook** node with these response headers:

```
Access-Control-Allow-Origin: https://your-domain.vercel.app
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

Use your real deployed domain, not `*`. If it fails, open DevTools → Console —
a CORS failure says so explicitly.

> **Test the whole path before you publish the video.** A broken form on the
> page the video points at is worse than no page.

---

## 4. Deploy

```bash
cd "D:\LEARN V1\n8n-landing-page"
git init
git add .
git commit -m "n8n error-handling pack landing page"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/n8n-landing-page.git
git push -u origin main
```

Then **vercel.com** → sign in with GitHub → **Add New → Project** → import the
repo → leave every default (`Framework Preset: Vite`) → **Deploy**.

Live in about a minute at `n8n-landing-page.vercel.app`.

---

## 4b. The offer — shown after signup only

Three constants at the top of `src/App.jsx` control it.

```js
const AUDIT_LINK = 'mailto:you@youragency.com?subject=Free%20n8n%20audit'
const FREE_AUDIT_SPOTS = 3
```

**`AUDIT_LINK`** — where the button goes. A `mailto:` is fine to launch with;
swap in Calendly or Cal.com once requests start arriving. **Replace the
placeholder address.**

**`FREE_AUDIT_SPOTS`** — set it to `0` and the block automatically switches from
the free audit to the paid **$97** tier. No code change, just the number.

### Why it's below the fold, not on the page

`MONETIZATION-OFFERS.md` §5.1 says one page, one offer, one action — every extra
choice costs conversion. §5.2 says nothing that leads away.

Putting the offer **after** the email is captured respects both. The opt-in rate
is untouched because the conversion is already banked, and it's the warmest
moment on the page: they just raised their hand.

### Why free audits first

`MONETIZATION-OFFERS.md` §6b: **no paid client work has shipped yet.** Three free
audits, traded for permission to publish anonymised findings, manufacture the
proof that justifies charging $297–497 later.

Asking strangers for $97 from a channel with four videos and no testimonials is
a much harder sell than asking them to accept something free.

The build tier (**$500–1,500 fixed scope**) and monitoring (**$150/mo**) are
mentioned underneath as the natural next step — stated, not pitched.

> **Nothing on the page claims client history.** I checked. When your first
> audits are done, that's when testimonials go in — not before. This audience
> is calibrated to detect exactly that kind of inflation.

---

## 5. Three things to replace before it's real

**The proof screenshot.** `src/App.jsx`, the PROOF section — a dashed
placeholder box. Drop in an actual screenshot of your error workflow canvas.

> The entire page argues the artifact is real. A diagram there would undercut
> it, and this audience notices. `../CHANNELS.md` §1.3.

**The audit email address.** `AUDIT_LINK` in `src/App.jsx` still says
`you@youragency.com`. The button does nothing useful until you change it.

**The OG image.** Already built — `public/og.png`, 1200×630, made from the real
workflow screenshot. Nothing to do unless you want to redesign it.

**The proof image.** Also already built — `public/proof-error-workflow.png`,
cropped from `12-gmail-node.mp4`. Browser chrome was removed deliberately: it
was showing your instance subdomain and workflow ID.

---

## 6. Contrast audit — measured, not assumed

Every text pair, computed against WCAG 2.1:

| Element | Ratio | Needs | |
| :--- | ---: | ---: | :--- |
| Muted body `#94A3B8` on bg | **7.47** | 4.5 | ✅ AAA |
| Headings `#F8FAFC` on bg | **18.30** | 3.0 | ✅ |
| Eyebrow / errors `#FF512F` on bg | **5.90** | 4.5 | ✅ |
| Card body on `#111827` | **6.92** | 4.5 | ✅ |
| Card numerals on `#111827` | **5.47** | 4.5 | ✅ |
| **Button text on `#FF512F`** | **3.10** | 3.0 | ⚠️ see below |
| Button text on `#DD2476` | **4.37** | 3.0 | ✅ |

### The one compromise, stated plainly

**White on the orange end of your accent gradient is 3.10:1.** That clears
WCAG's 3:1 bar for *large* text but not the 4.5:1 bar for normal text.

The spec in `../LANDING-PAGE-PROMPT.md` asked for 18px weight 600 **and** 4.5:1.
Those two requirements are incompatible with the locked gradient — 18px/600
isn't large text under WCAG (that needs 18.66px bold or 24px regular).

**What I did:** set the button to **19px weight 700**, which qualifies as large
text legitimately. It clears the bar rather than ignoring it.

**What I did not do:** change your gradient. `#FF512F → #DD2476` is locked in
`../STYLE_SPEC.md` and used across every video. Changing it here for one button
would break the continuity the page exists to preserve.

**If you want true 4.5:1** on the button, darken the gradient start to around
`#D93A1A`. That reaches 4.5:1 with white — but you'd need to change it in
`STYLE_SPEC.md` and `remotion-video/src/chronixel/theme.ts` too, and re-render.
**I would not do this for one button.**

---

## 7. What's in here

```
index.html          Fonts, OG tags, meta
vite.config.js      React + Tailwind v4 plugins
src/index.css       Chronixel tokens (@theme), grid, vignette, gradients
src/App.jsx         The whole page. One file
src/main.jsx        Mount
```

**Accessibility:** one `<h1>`, section landmarks, labelled input,
`role="alert"` on errors, `role="status"` on success, `#FF512F` focus rings,
`prefers-reduced-motion` respected, `scrollbar-gutter: stable` so nothing shifts
when the form resolves.

**No nav bar, no footer, no outbound links.** One call to action, two triggers —
the hero button scrolls to the form and moves focus into it.
