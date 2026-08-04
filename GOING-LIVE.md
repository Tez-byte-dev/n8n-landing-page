# Going Live — tunnel, deploy, and the order to do it in

Your n8n runs on `localhost:5678`. Vercel's servers cannot reach that. This is
the gap between "works on my machine" and "works for viewers".

---

## 1. What's already built

Checked and published in your n8n on 3 August:

```
Webhook (POST /lead-capture)
   └─> Respond to Webhook      { "ok": true } + 3 CORS headers
        └─> Insert row          → leads data table
             └─> Send a message → Gmail, delivers the pack
```

**Error Workflow** is set to `ERROR HANDLER`, so if the Gmail send fails you get
an alert instead of a silently lost lead.

**Data table `leads`** — columns `email`, `source`, plus automatic `createdAt`.

**Response comes before the work.** The Respond node fires immediately, so the
form says "Check your inbox" in milliseconds rather than waiting on Gmail.

---

## 2. Test it locally first — before any tunnel

```
cd /d "D:\LEARN V1\n8n-landing-page"
npm run dev
```

Submit the form at `http://localhost:5173`. Then check:

- [ ] Form shows the success state and the audit offer
- [ ] **n8n → Executions** shows a run
- [ ] **Data tables → leads** has a row
- [ ] The email arrived

**Fix anything broken here.** Debugging through a tunnel is much harder.

---

## 3. Cloudflare Quick Tunnel — free, no account

### Install

Download `cloudflared-windows-amd64.exe` from Cloudflare's GitHub releases,
rename it `cloudflared.exe`, put it somewhere like `C:\tools\`.

### Run it

```
C:\tools\cloudflared.exe tunnel --url http://localhost:5678
```

It prints something like:

```
https://random-words-here.trycloudflare.com
```

That's your public n8n. Your webhook becomes:

```
https://random-words-here.trycloudflare.com/webhook/lead-capture
```

Put that in `src/App.jsx` line 14.

### The three things that will catch you out

**The URL changes every single time you restart.** Close the terminal, reboot,
lose your connection — new URL. Your deployed page keeps pointing at the dead one
and **every signup fails.** Cloudflare's own docs say don't use quick tunnels for
production.

**The terminal has to stay open.** Close that window and the tunnel dies.

**It's capped at 200 concurrent requests.** Fine for you. Worth knowing.

### So what is it actually good for

Proving the whole chain works end to end, and filming it. Not for the live page
behind a published video.

---

## 4. Deploy the landing page to Vercel

The page itself is fine on Vercel forever — free, permanent, fast. Only the
webhook has the localhost problem.

```
del "D:\LEARN V1\n8n-landing-page\package-lock.json"
cd /d "D:\LEARN V1\n8n-landing-page"
npm install
git init
git add .
git commit -m "n8n error-handling pack landing page"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/n8n-landing-page.git
git push -u origin main
```

Then **vercel.com** → sign in with GitHub → **Add New → Project** → import →
every default → **Deploy**.

> ⚠ **Delete the lock file first.** The one in the repo came from an interrupted
> install and is missing `resolved` URLs on 121 of 151 entries. Vercel runs
> `npm ci` and will fail on it.

**Then tighten CORS.** Open the Respond to Webhook node and change
`Access-Control-Allow-Origin` from `*` to your actual Vercel domain. Right now
any site on the internet can post to your webhook.

---

## 5. The honest recommendation

**Don't put a Quick Tunnel URL behind a published video.**

The failure mode is exactly what your video is about: the tunnel dies overnight,
the form breaks, and **nothing tells you.** People opt in, see an error, and
leave. You find out from a comment a week later — if at all.

### Three ways to get a stable URL

| Option | Cost | Effort |
| :--- | :--- | :--- |
| **Domain + named tunnel** | ~$10/yr | 30 min once, then permanent |
| **n8n Cloud** | Paid tier | Zero — public URL out of the box |
| **VPS** (Hetzner, DigitalOcean) | ~$5/mo | An afternoon |

**A domain is the one I'd pick.** You need one for the channel brand anyway, the
named tunnel is free on top of it, and it makes the landing page look like a
business rather than a test.

### If you launch before you have one

Use the Quick Tunnel, but **check the form every morning.** Set a phone reminder.
Two weeks of that will convince you to buy the domain.

---

## 6. Named tunnel — when you have a domain

Add the domain to Cloudflare (free plan), then:

```
cloudflared tunnel login
cloudflared tunnel create n8n
cloudflared tunnel route dns n8n n8n.yourdomain.com
cloudflared tunnel run n8n
```

Your webhook becomes `https://n8n.yourdomain.com/webhook/lead-capture` and it
never changes again.

**Then install it as a Windows service** so it survives reboots:

```
cloudflared service install
```

That last command is the difference between a tunnel and infrastructure.

---

## 7. Still to do

- [ ] Publish the four pack documents as Google Docs
- [ ] Replace `REPLACE_ME_DOC_1_URL` … `_4_URL` in the Gmail node
- [ ] Replace `AUDIT_LINK` in `src/App.jsx` — still `you@youragency.com`
- [ ] Test the full chain locally
- [ ] Narrow CORS after deploying
- [ ] Break something on purpose and confirm `ERROR HANDLER` emails you

> That last one is not optional. Your lead capture now depends on the error
> workflow catching failures — and per document 03, an untested net is not a net.
