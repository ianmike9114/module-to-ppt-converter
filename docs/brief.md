# Brief: DepEd PPT Generator upgrade (December 2026)

## Who uses it
Teachers who need a week of lesson slides from a topic or from a module they already have. They use a school laptop or a phone, and project the slides in a classroom.

## Problems found in the current app
1. Slide text is 10 to 14 pt, too small to read from the back of a classroom. Long text can run off the slide.
2. The correct answer is marked on the quiz slide that learners see.
3. The teacher cannot check or correct the AI's text before the file downloads.
4. The PDF reader fails on small files held in shared memory, so its test fails.
5. The image step uses an old preview model. When images fail, the teacher is not told. Five full-size images can also pass Vercel's 4.5 MB limit.
6. A long module is cut at 6,000 characters without telling the teacher.
7. Typing "Grade 11" prints "Grade Grade 11" on the cover.
8. `npm audit` reports 2 critical and 12 high-severity packages.
9. The password and rate-limit work was never committed.

## Must have
- Slide body text at 24 pt or bigger (18 pt for references). Long text continues on another slide and nothing is dropped.
- Quiz slides without answers, and a separate answer key at the end.
- Speaker notes with a short teacher script.
- Three slide themes.
- A review step: read and edit the lesson, including the correct answers, then build the file.
- School header with the three official logos on the cover, on by default, can be turned off.
- Optional learning competency field. The AI never makes up a competency code.
- 1 to 5 days.
- Clear messages when images fail or a module was shortened.
- Reliable PDF, Word and text reading.
- Password, rate limits and size limits kept from the unfinished work.
- "Open in Canva" keeps working.

## Not in this upgrade
Accounts per teacher, saved decks, a database, learner data, paid services.

## Done when
- All tests, lint and the production build pass.
- `npm audit` has no critical or high item that can be reached in this app; any left over is explained.
- A 5-day sample deck opens in PowerPoint with no cut or overlapping text and no body text under 24 pt.
- The main flow works in a browser at desktop and phone width.
