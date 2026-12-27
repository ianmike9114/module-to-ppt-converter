# Spec: DepEd PPT Generator upgrade

Read with `docs/brief.md` and `docs/prototype/index.html` (look, flow and slide layouts; exact inches are in its `build()` function). Stack stays Next.js, plain JavaScript, CSS modules and `node --test`. No new npm packages without the owner's OK.

## Shared data contract
`moduleData` keeps the shape in `lib/schema.js`, with these changes:
- `meta`: `{ subject, gradeLevel, topic, competency, totalDays, hoursPerDay }`. `gradeLevel` is a full label such as `"Grade 8"` or `"Kindergarten"`. `competency` is the teacher's exact text or `""`.
- `days[].teacherNotes`: string, 2 to 4 sentences the teacher can say or do. Missing or empty is allowed.
- `days.length` is 1 to 5.

### API
| Route | Request | Success | Notes |
|---|---|---|---|
| `GET /api/options` | none | `{ images: boolean, maxModuleChars: number }` | `images` is true only if `GEMINI_API_KEY` and `GEMINI_IMAGE_MODEL` are both set |
| `POST /api/generate-module` | existing fields plus `competency` (max 500 chars); `totalDays` whole number 1 to 5 | `{ data, model, fallback, truncated }` | `truncated` is true if module text was cut |
| `POST /api/generate-images` | `{ days: [{ day, imagePrompt }] }` | `{ images: (image or null)[], errors: [{ day, reason }] }` | `reason`: `disabled`, `quota`, `failed` |
| `POST /api/build-pptx` | `{ moduleData, images, theme, schoolHeader }` | the .pptx file | `theme`: `araw`, `pisara`, `dagat`; unknown gives 400. Invalid lesson data gives 400 with a plain message |

Server errors shown to users are plain sentences. Raw provider errors go to the server log only.

## T1. Server and AI (`lib/config.js`, `groq.js`, `gemini.js`, `schema.js`, `extractText.js`, `rateLimit.js`, routes `generate-module`, `generate-images`, `parse-module`, `options`)
- Gemini: call the REST API with `fetch` and drop `@google/generative-ai`. Key goes in the `x-goog-api-key` header, never in the URL. 25 s timeout per image. Without `GEMINI_IMAGE_MODEL`, no call is made (current image models may cost money).
- Rate limit for `generate-images`: 50 per 10 minutes, because the page asks for one picture at a time.
- Groq: total time budget of 50 s, so the 60 s route always answers with a clear message. Prompt gains competency (use word for word, never invent a code) and `teacherNotes`. Prompt plus `max_tokens` must still fit 8,000 tokens in the worst case.
- Quiz answers: shuffle choices in code so the correct letter is not always the same, and keep `correctIndex` right.
- Schema: check that every text field the slides use really is a non-empty string; export a validator that `build-pptx` also uses.
- PDF: keep `pdf-parse` (fixed: it misread small files held in shared memory), with a plain message for scanned or damaged files.

**Done when:** new and old tests pass with no network; a mocked quota error gives `reason: "quota"`; a mocked slow provider ends inside the time budget.

## T2. Slides (`lib/pptxTemplate.js`, `lib/pptx/*`, `lib/logos.js`, route `build-pptx`, `scripts/test-pptx.js`)
- `buildLessonPptx(moduleData, { images, theme, schoolHeader })`.
- Order: cover, week overview, then per day: day opener with objectives, content, activity, one slide per quiz question. At the end: answer key, then references if any.
- Text sizes: titles 32 pt or more, body 24 pt or more, references 18 pt or more. No shrink-to-fit.
- Overflow: estimate lines, continue on another slide titled "(continued)", split very long paragraphs at sentence ends. No text is ever dropped.
- Quiz slides never show the answer, in text, colour or alt text. The answer is in that slide's speaker notes and in the answer key.
- Speaker notes on every slide.
- School header on the cover when `schoolHeader` is true: DepEd seal and SDO Pangasinan II on the left, Anonang NHS on the right, whole and undistorted. Line 1 `Anonang National High School`, line 2 `Anonang, San Fabian, Pangasinan`.
- Pictures keep their proportions. Without a picture, text uses the full width.
- Every word is real, editable text.

**Done when:** tests unzip the file and prove font sizes, no lost text, no answers on quiz slides, notes present and all three themes build; slides exported from PowerPoint show no cut or overlapping text.

## T3. Screens (`app/page.js`, `app/page.module.css`, `app/globals.css`, `app/layout.js`, `app/login/page.js`, `app/components/*`, `lib/client/*`)
- Port the prototype: Details, Review, Done, plus login, progress and errors. Leave out the prototype-only switcher and the "Sample content" tag.
- Review edits every section, objective, activity step, question, choice and correct answer. Going back to Details keeps what was typed. Asking for a new lesson over edited text needs a confirmation.
- Pictures: hidden if `/api/options` says `images: false`. Asked for one at a time, resized in the browser to at most 1024 px JPEG, and stopped after a `quota` or `disabled` reason. The Done screen names the days without pictures.
- Show a clear notice when `truncated` is true.
- An expired sign-in (401) sends the teacher to login without silently losing the lesson: keep a draft in `sessionStorage`.
- Canva panel keeps working and is hidden when Canva is not set up.

**Done when:** pure helpers have tests, lint and build pass, and the flow works at 1280 px and 375 px.

## T4. Join, review and docs
Full tests, build, `slop-critic`, `app-auditor` quick run, README and `.env.example` updates, `docs/handoff.md`.
