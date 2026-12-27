# DepEd PPT Generator

Turns a learning module (`.docx`, `.pdf`, `.txt` or pasted text) or just a topic into a 1 to 5 day PowerPoint lesson. Groq writes the lesson, the teacher checks and edits it, and `pptxgenjs` builds editable slides in one of three themes (Araw, Pisara, Dagat) with speaker notes and an answer key at the end. The finished deck can also open in Canva.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev
```

Open **http://127.0.0.1:3000** (use `127.0.0.1`, not `localhost`, so the Canva sign-in redirect matches).

| Env var | Required | Where to get it |
|---|---|---|
| `APP_PASSWORD` | yes | make up a passphrase of 12+ characters, see "Access and limits" |
| `GROQ_API_KEY` | yes | console.groq.com |
| `GEMINI_API_KEY` | no (needed for AI pictures) | aistudio.google.com |
| `GEMINI_IMAGE_MODEL` | no (pictures stay off without it) | see "AI pictures" |
| `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET` | no (enables "Open in Canva") | Canva developer portal, see below |
| `CANVA_REDIRECT_URI` | with Canva | `http://127.0.0.1:3000/api/canva/callback` locally |
| `CANVA_SESSION_SECRET` | with Canva | any random 32+ character string |

All keys are server-side only. People using the hosted app never need their own keys.

## Access and limits

The app spends the owner's Groq and Gemini quota, so nothing but the login page works without the shared password. Everyone types it once per device; the sign-in lasts 30 days.

**Set it up on Vercel, before deploying this code:**

1. Vercel dashboard → this project → **Settings → Environment Variables**.
2. Add `APP_PASSWORD` with a passphrase of 12 or more characters, for the Production environment.
3. Deploy, then share the password with co-teachers privately.

Without a valid `APP_PASSWORD` nobody can get in: the API answers 503, and signing in shows "no access password set up yet".

**If the password leaks:** change `APP_PASSWORD` and redeploy. That signs everyone out on all devices. "Sign out" only affects the browser it is clicked in.

| Limit (per IP address) | Value |
|---|---|
| `generate-module` | 10 requests per 10 minutes |
| `generate-images` | 50 per 10 minutes (one request per picture) |
| `canva/import` | 10 per 10 minutes |
| `parse-module`, `build-pptx` | 30 per 10 minutes |
| Login attempts | 10 per 15 minutes |
| Other API routes | 300 per 10 minutes |
| Upload, deck and Canva request size | 4.5 MB (Vercel's own cap) |
| `generate-module` request size | 1 MB; subject, grade, topic 200 characters each |
| `generate-images` request size | 256 KB; at most 5 days |

Co-teachers on one school connection share an IP address, so they share these limits. Edit them in `lib/rateLimit.js` and `lib/body.js`.

These rate limits are kept in server memory, so they reset whenever Vercel starts a fresh instance. They catch runaway use by signed-in people; the password is the real protection.

**Optional, free, stronger limit:** the Vercel Hobby plan includes one Firewall rate-limit rule, which survives restarts. Dashboard → project → **Firewall → Configure → New Rule**: if Request Path starts with `/api/`, then Rate Limit, Fixed Window, 60 seconds, 100 requests, key IP, default 429. Then **Review Changes → Publish**.

## AI pictures

Off by default. The old model was shut down by Google, and Google's price page lists current image models as paid. To turn pictures on, check the price of a current image model at https://ai.google.dev/gemini-api/docs/pricing, then set `GEMINI_IMAGE_MODEL` to its id. If billing is on for that key, every picture costs money.

## "Open in Canva" setup

1. Go to [canva.com/developers](https://www.canva.com/developers/integrations/connect-api) → **Create an integration** → choose **Public** (the type can't be changed later).
2. **Scopes:** enable `design:content:write`.
3. **Authentication → Redirect URLs:** add `http://127.0.0.1:3000/api/canva/callback` and `https://<your-app>.vercel.app/api/canva/callback`.
4. Copy the Client ID and generate a Client secret into `.env.local` (and Vercel env vars for production).
5. Until Canva reviews and approves the integration, only your own Canva account can connect. Submit it for review in the portal when you want co-teachers to use the button. Everyone else always sees manual "upload the .pptx to Canva" instructions.

## Scripts

- `npm run dev`: dev server
- `npm test`: unit tests for access, limits and helpers (`node:test`, no network)
- `npm run build` / `npm start`: production build
- `node scripts/test-pptx.js`: writes sample decks to `scripts/`

## Deploy

Vercel Hobby tier. `vercel.json` raises `maxDuration` for the AI routes and the Canva import route.
