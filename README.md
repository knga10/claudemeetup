# Claude Community — Speaker Interest Form

Speaker expression-of-interest form for Claude Community meetups. Submissions land in Airtable. Credentials are stored as Vercel environment variables — never in the frontend or the repo.

## Stack

| Layer | Service |
|---|---|
| Frontend | Plain HTML/CSS/JS (`/public/index.html`) |
| API proxy | Vercel serverless function (`/api/submit.js`) |
| Database | Airtable (free tier) |
| Hosting | Vercel (free tier, auto-deploys from GitHub) |

---

## 1. Airtable setup

1. Create a new **Base** (e.g. "Claude Community")
2. Create a **Table** named exactly: `Speaker Submissions`
3. Add these fields:

| Field name | Airtable type |
|---|---|
| Full Name | Single line text |
| Email | Email |
| LinkedIn | URL |
| Website | URL |
| Industry | Single line text |
| Claude Tools | Single line text |
| Talk Title | Single line text |
| Topic | Single line text |
| Abstract | Long text |
| Presentation Length | Single line text |
| Previous Talk Link | URL |
| Preferred Dates | Long text |
| Submitted At | Date (enable "include time") |

4. **Base ID** → open your base in Airtable → URL: `airtable.com/appXXXXXX/...` → copy the `appXXX...` part
5. **Personal Access Token** → airtable.com → avatar → Developer hub → Personal access tokens → Create → scope: `data.records:write` → restrict to your base only

---

## 2. Deploy to Vercel

### Connect GitHub → Vercel (first time)
1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → Add New Project → import your GitHub repo
3. Vercel auto-detects `vercel.json` — just click **Deploy**

### Add environment variables
Vercel dashboard → your project → **Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `AIRTABLE_PAT` | Your Personal Access Token (`patXXX...`) |
| `AIRTABLE_BASE_ID` | Your Base ID (`appXXX...`) |
| `AIRTABLE_TABLE_NAME` | `Speaker Submissions` |

Set all three for **Production**. Then: Deployments → ⋯ → **Redeploy**.

Every push to `main` auto-deploys after that.

---

## 3. Confirmation email automation

In your Airtable base → **Automations** → Create automation:

- **Trigger:** When a record is created (table: `Speaker Submissions`)
- **Action:** Send an email
  - **To:** `{Email}`
  - **Subject:** `Thanks for your interest in speaking at Claude Community 🎙️`
  - **Body:**

```
Hi {Full Name},

Thank you for your submission. We will be in touch soon about your talk, "{Talk Title}".

In the meantime, join our community and Discord to get the latest updates about what is happening with Claude in Australia:

🌐 https://claudecommunity.com.au
💬 https://discord.gg/G9frgeGyG

The Claude Community team
```

> Free plan: 100 automation runs/month — plenty for a meetup.

---

## 4. Local development

```bash
# Copy env template and fill in your real values
cp .env.example .env.local

# Run locally (Vercel CLI handles /api routes)
npx vercel dev
# → http://localhost:3000
```

---

## Project structure

```
├── api/
│   └── submit.js        # Serverless proxy — Airtable credentials live here (server-side only)
├── public/
│   └── index.html       # The form — no credentials, posts to /api/submit
├── .env.example         # Credential template — safe to commit
├── .gitignore           # Ignores .env.local
├── package.json
├── vercel.json          # Routing: /api/* → serverless, /* → /public
└── README.md
```

## Making updates

- **Form changes** → edit `public/index.html` → push to `main`
- **Add/remove fields** → update `api/submit.js` + the Airtable table
- **Add editors** → share the Airtable base directly (no repo access needed)
