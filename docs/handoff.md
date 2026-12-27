# Handoff: DepEd PPT Generator

Branch `feat/upgrade-2026-12` (local, not pushed). Read `docs/brief.md` and `docs/spec.md` first.

## Approved decisions
Owner approved the upgrade and audit on 2026-12-27. Choices made for the owner:
- Same website and stack; no new packages. `unpdf` was the best PDF alternative, but a one-line fix made it unnecessary.
- `@google/generative-ai` removed; Gemini is called directly.
- AI pictures are off until `GEMINI_IMAGE_MODEL` is set, because current models may cost money.
- Unfinished work from `claude/api-access-protection` was copied here. The original worktree is untouched.
- One quiz question per slide, answers only in speaker notes and the answer key.
- School header on the cover is on by default and can be turned off.
- Presenton and PPTAgent (GitHub) were used for ideas only. No code was copied.

## Tickets
| Ticket | Status |
|---|---|
| T1 server and AI | done |
| T2 slides | done |
| T3 screens | done |
| T4 review, audit, docs | done; see `docs/audit-report.md`. The reviewer's findings were fixed after the audit, with tests |

## Before going live (owner)
1. Set `APP_PASSWORD` (12+ characters) in Vercel. Without it nobody can sign in.
2. Approve the push and deploy.
3. Make one real 5-day lesson: live Groq writing was not tested, because the local key is blank.

## Known small limits
- One unbroken word of about 55,000 characters takes about 24 s to build.
- A Dagat heading of 120 capital letters runs past its band.
- Not tested: live Groq and Gemini, Open in Canva, a real phone, the Vercel deployment, a projector.
