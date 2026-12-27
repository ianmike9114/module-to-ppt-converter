# Audit report: DepEd PPT Generator

## Latest: 2026-12-27 · quick (widened) · about 60 minutes

Branch `feat/upgrade-2026-12`, starting at the last commit plus the four uncommitted files below. Production build (`next build`, `next start`) on 127.0.0.1:3100, with a fake Groq server and, for picture runs, a fake Gemini. No real AI, Google, Canva or live-site calls. Claude in Chrome was not connected, so the walk used headless Chrome on a throwaway profile, driven by scripts with real mouse and key events. One role only (a teacher with the shared password), plus a signed-out stranger.

| Check | Result | Proof |
|---|---|---|
| Tests | pass | `npm test`: 114 pass, 0 fail |
| Lint | pass | `npm run lint`: 0 errors, 3 warnings (`window.location.assign`) |
| Build | pass | `next build` compiled after the fixes |
| npm audit | pass | 0 vulnerabilities |
| Secrets | pass | No key patterns or `.env` files in git history (only `.env.example`); none in `.next/static` |
| API without sign-in | pass | 12 routes answered 401; a forged cookie and a proxy-bypass header also 401 |
| Wrong, blank, right password | pass | Message, field check, sign-in; cookie is HttpOnly, Secure, Lax |
| Sign-in limit | pass | 11th try answered 429 with a wait time |
| Empty and spaces-only fields | pass | Each named and focused |
| Topic flow, 1 and 5 days | pass | Written, reviewed, built, downloaded |
| Module flow, .docx .pdf .txt | pass | Module text reached the fake AI |
| Long module notice | pass | Shown on Details (paste) and on Review |
| Edits and changed correct answer | pass | Downloaded file opened in Python: edits, answer key, notes, no answer on 15 quiz slides, smallest text 24 pt |
| Edit on day 5, below the first screen | pass | Day 5 answer changed; notes show the new one |
| Bad and oversized uploads | pass | Damaged, scanned, wrong type, empty, over 4 MB: plain messages |
| Groq 429, 500, broken JSON, slow | pass | Plain messages; slow one ended at 50.3 s; no raw provider text on screen; Try again recovers |
| Double click, fast and 400 ms apart | pass | One request each for Write, Make and Try again |
| Back, reload, browser Back and Forward | pass | Details, edits and chosen answers kept |
| Expired sign-in | pass | Login notice, draft kept after signing in |
| Server unreachable | pass | Offline message, retry worked |
| Sign out | pass | Draft cleared, `/` goes to login |
| Three themes, header on and off | pass | Backgrounds and logo count checked in the files |
| Pictures: success, quota, failure | pass | Fake Gemini; Done screen names the days without pictures |
| PowerPoint rendering | pass, one note | Sample and long decks exported from PowerPoint; no text outside its box except the Dagat case under Open |
| 375 px and 1280 px, light and dark | pass | No sideways scroll, no control under 40 px high |
| Keyboard only | pass | Sign-in to Done; focus moves to each new heading |
| Console | pass | No script errors; only the expected 4xx and 5xx lines |
| Open in Canva | not run | No Canva credentials; only the hidden and not-configured states |
| Live Groq and Gemini | not run | Blank local key, by instruction |
| Real phone, Safari, Vercel deployment | not run | Local only |

### Lessons
| Lesson | Result | Proof |
|---|---|---|
| 1 | pass | Chosen answers compared with notes and answer key in the file |
| 3 | pass | Failed write and build show the reason and keep the work |
| 5 | pass | After sign-out the draft is gone |
| 13 | pass | Sign-in removed just before Make: draft kept |
| 14 | pass, Canva not run | Brief must-haves seen on screen or in the file |
| 16 | pass | Offline, 429 and too-long errors cleared once the cause was removed |
| 17 | pass | Day 5 edit above |
| 19 | pass | 400 ms double presses above |

Not fitting or not for this mode: 2, 6, 7, 8, 9, 10, 11, 12, 15, 18, 20, 21, 22, 23.

## Fixed this run: 2
- A very long lesson could tie up the server (a 200,000 character box ran for minutes). Lessons over 60,000 characters are now refused in plain words. `lib/pptx/request.js`; test "build request: a lesson too long to lay out in time is refused in plain words".
- `.txt` modules saved as ANSI or Unicode lost the ñ or became unreadable. `lib/extractText.js`; test "reads .txt saved by Windows as ANSI or Unicode, keeping the ñ".

## Needs the owner's OK
None.

## Open
- Low: just under the new limit, one unbroken 55,000 character word still takes about 24 s to build (ordinary prose about 7 s). The build route allows 30 s.
- Low: on the Dagat theme, a heading of very wide letters (tried with 120 capital H's) runs past its band. Ordinary all-caps headings up to 95 characters fit.
- Low: the sign-in limit (10 per 15 minutes per IP) also counts successful sign-ins, so co-teachers on one school connection share it. The README says so.

## Improvements (ranked, suggestions only)
1. Show how long the sign-in wait is for co-teachers, or count only wrong passwords (small; see Open).
2. Offer a short teacher script per content and quiz slide, since a day's script repeats on its content slides (medium).

## Suggested lessons
- Time the export or build with one box holding the largest text the size limit allows.
- Upload a text file saved as ANSI and as Unicode with ñ in it.

Verdict: ready to merge. Before going live, make one real lesson with the live AI.

## Older runs
- none
