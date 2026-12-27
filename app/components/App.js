"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../page.module.css";
import Header from "./Header";
import DetailsStep from "./DetailsStep";
import ReviewStep from "./ReviewStep";
import DoneStep from "./DoneStep";
import { clearDraft, defaultDetails, loadDraft, saveDraft } from "@/lib/client/draft";
import { downloadBlob, fileName, pictureNotice } from "@/lib/client/files";
import { RequestError, createGuard, readJson, send } from "@/lib/client/http";
import { findDetailsProblem, findProblem, fromForm, toForm } from "@/lib/client/lesson";
import { makePictures } from "@/lib/client/pictures";

// Vercel refuses uploads over 4.5 MB.
const MAX_FILE_BYTES = 4.4 * 1000 * 1000;
const MAX_TEXT_CHARS = 100000;
const STEPS = ["1. Details", "2. Review", "3. Done"];

const sessionStore = () => {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
};

const post = (url, body, signal) =>
  send(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

const goLogin = () => window.location.assign("/login?expired=1");

async function readModule(details, file, signal) {
  if (!file) return details.paste.trim().slice(0, MAX_TEXT_CHARS);
  const data = new FormData();
  data.append("file", file);
  const { extractedText } = await readJson(await send("/api/parse-module", { method: "POST", body: data, signal }));
  if (!extractedText?.trim()) throw new RequestError("No text was found in that file. Paste the module text instead.", 400);
  return extractedText;
}

export default function App() {
  const [draft] = useState(() => loadDraft(sessionStore()));
  const [details, setDetails] = useState(() => draft?.details || defaultDetails());
  const [lesson, setLesson] = useState(draft?.lesson || null);
  const [form, setForm] = useState(draft?.form || null);
  const [truncated, setTruncated] = useState(draft?.truncated || false);
  const [edited, setEdited] = useState(draft?.edited || false);
  const [screen, setScreen] = useState(draft?.screen || "details");
  const [job, setJob] = useState(draft?.screen === "review" ? "build" : "write");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [problem, setProblem] = useState(null);
  const [openDays, setOpenDays] = useState(() => new Set([0]));
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [deck, setDeck] = useState(null);
  const [options, setOptions] = useState({ images: false, maxModuleChars: 6000 });
  const [canva, setCanva] = useState({ enabled: false, connected: false });
  const [restored, setRestored] = useState(Boolean(draft));

  const [guard] = useState(createGuard);
  const controller = useRef(null);
  const pictureCache = useRef(new Map());
  const main = useRef(null);
  const shownScreen = useRef(screen);
  const leaving = useRef(false);

  useEffect(() => {
    send("/api/options")
      .then(readJson)
      .then((o) => setOptions((old) => ({ images: Boolean(o.images), maxModuleChars: o.maxModuleChars || old.maxModuleChars })))
      .catch((err) => err.name === "AuthError" && goLogin());
    send("/api/canva/status").then(readJson).then(setCanva).catch(() => {});
  }, []);

  const building = job === "build" && (screen === "busy" || screen === "error");
  const draftScreen = screen === "review" || screen === "done" || building ? "review" : "details";

  useEffect(() => {
    if (!leaving.current) saveDraft(sessionStore(), { details, lesson, form, truncated, edited, screen: draftScreen });
  }, [details, lesson, form, truncated, edited, draftScreen]);

  // A new step puts the keyboard and screen reader on its heading.
  useEffect(() => {
    if (shownScreen.current === screen) return;
    shownScreen.current = screen;
    window.scrollTo(0, 0);
    main.current?.querySelector("section:not([hidden]) h2")?.focus({ preventScroll: true });
  }, [screen]);

  useEffect(() => {
    if (problem) document.getElementById(problem.id)?.focus();
  }, [problem]);

  function go(next) {
    setProblem(null);
    setRestored(false);
    setScreen(next);
  }

  // Runs one server job. A second click while it runs does nothing.
  const run = (kind, task) => guard(async () => {
    const abort = new AbortController();
    controller.current = abort;
    setJob(kind);
    setProgress("");
    setError("");
    go("busy");
    try {
      await task(abort.signal);
    } catch (err) {
      if (abort.signal.aborted) return;
      if (err.name === "AuthError") {
        goLogin();
        return;
      }
      setError(err.name === "RequestError" ? err.message : "Something went wrong. Please try again.");
      go("error");
    }
  });

  function writeLesson() {
    let found = findDetailsProblem(details, Boolean(file));
    if (!found && details.mode === "module" && file && file.size > MAX_FILE_BYTES) {
      found = { id: "file", message: "That file is over 4 MB. Choose a smaller file or paste the text." };
    }
    setProblem(found);
    if (found) return;
    if (form && edited && !window.confirm("Write a new lesson? The changes you made to the current lesson will be replaced.")) return;

    run("write", async (signal) => {
      const request = {
        subject: details.subject.trim(),
        gradeLevel: details.gradeLevel,
        topic: details.topic.trim(),
        competency: details.competency.trim(),
        totalDays: Number(details.totalDays),
        hoursPerDay: Number(details.hoursPerDay),
      };
      const existingContent = details.mode === "module" ? await readModule(details, file, signal) : "";
      const answer = await readJson(
        await post("/api/generate-module", { ...request, existingContent: existingContent || undefined }, signal),
      );
      signal.throwIfAborted();
      if (!answer.data?.days?.length) throw new RequestError("The lesson came back incomplete. Please try again.", 502);
      const data = { ...answer.data, meta: { ...request, ...answer.data.meta } };
      setLesson(data);
      setForm(toForm(data));
      setTruncated(Boolean(answer.truncated));
      setEdited(false);
      setOpenDays(new Set([0]));
      go("review");
    });
  }

  function makeFile() {
    const found = findProblem(form);
    if (found) {
      if (found.day !== null) setOpenDays((open) => new Set(open).add(found.day));
      setProblem(found);
      return;
    }

    run("build", async (signal) => {
      const moduleData = fromForm(form, lesson);
      let pictures = { images: [], missing: [], stopReason: null };
      if (details.pictures && options.images) {
        pictures = await makePictures({
          days: moduleData.days.map(({ day, imagePrompt }) => ({ day, imagePrompt })),
          request: async (day, s) => readJson(await post("/api/generate-images", { days: [day] }, s)),
          cache: pictureCache.current,
          onProgress: (n, total) => setProgress(`Making picture ${n} of ${total}...`),
          signal,
        });
      }
      signal.throwIfAborted();
      setProgress("Building the slides...");
      const res = await post(
        "/api/build-pptx",
        { moduleData, images: pictures.images, theme: details.theme, schoolHeader: details.header },
        signal,
      );
      const blob = await res.blob().catch(() => {
        throw new RequestError("The file did not arrive. Check your connection, then try again.", 0);
      });
      signal.throwIfAborted();
      const title = moduleData.meta?.topic || "Lesson deck";
      const name = fileName(title);
      downloadBlob(blob, name);
      setDeck({ blob, name, title, notice: pictureNotice(pictures.missing, pictures.stopReason) });
      go("done");
    });
  }

  function cancel() {
    controller.current?.abort();
    go(job === "write" ? "details" : "review");
  }

  function changeForm(updater) {
    setForm(updater);
    setEdited(true);
  }

  function toggleDay(day, open) {
    setOpenDays((old) => {
      if (old.has(day) === open) return old;
      const next = new Set(old);
      if (open) next.add(day);
      else next.delete(day);
      return next;
    });
  }

  function makeAnother() {
    clearDraft(sessionStore());
    pictureCache.current.clear();
    setDetails(defaultDetails());
    setLesson(null);
    setForm(null);
    setTruncated(false);
    setEdited(false);
    setDeck(null);
    setFile(null);
    setFileKey((k) => k + 1);
    go("details");
  }

  async function signOut() {
    leaving.current = true;
    controller.current?.abort();
    clearDraft(sessionStore());
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/login");
  }

  const step = screen === "done" ? 2 : screen === "review" || building ? 1 : 0;
  const busyTitle = job === "write" ? "Writing your lesson..." : "Making your PowerPoint...";
  const busyText = progress || (job === "write" ? "This can take a minute. Keep this page open." : "Keep this page open.");

  return (
    <div className={styles.wrap}>
      <Header onSignOut={signOut} />
      <ol className={styles.steps} aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className={i < step ? styles.stepDone : undefined} aria-current={i === step ? "step" : undefined}>
            {label}
          </li>
        ))}
      </ol>
      <p className={styles.srOnly} aria-live="polite">{screen === "busy" ? `${busyTitle} ${busyText}` : ""}</p>

      <main ref={main}>
        {restored && <p className={`${styles.hint} ${styles.field}`} role="status">We kept what you typed.</p>}

        <section hidden={screen !== "details"}>
          <DetailsStep
            details={details}
            update={(patch) => setDetails((d) => ({ ...d, ...patch }))}
            file={file}
            onFile={(chosen) => {
              setFile(chosen);
              setDetails((d) => ({ ...d, fileName: chosen?.name || "" }));
              setProblem(null);
            }}
            fileKey={fileKey}
            options={options}
            problem={screen === "details" ? problem : null}
            onSubmit={writeLesson}
            onReturn={form ? () => go("review") : null}
          />
        </section>

        {form && (
          <section hidden={screen !== "review"}>
            <ReviewStep
              form={form}
              change={changeForm}
              problem={screen === "review" ? problem : null}
              openDays={openDays}
              toggleDay={toggleDay}
              truncated={truncated}
              maxModuleChars={options.maxModuleChars}
              onBack={() => go("details")}
              onSubmit={makeFile}
            />
          </section>
        )}

        {screen === "busy" && (
          <section>
            <div className={styles.card}>
              <div className={styles.spinner} aria-hidden="true" />
              <h2 tabIndex={-1}>{busyTitle}</h2>
              <p className={styles.hint}>{busyText}</p>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.btn} onClick={cancel}>Cancel</button>
            </div>
          </section>
        )}

        {screen === "error" && (
          <section>
            <div className={styles.err} role="alert">
              <h2 tabIndex={-1}>{job === "write" ? "We could not write the lesson" : "We could not make the file"}</h2>
              <p>{error}</p>
              <p>{job === "write" ? "Your details are still here." : "Your edits are still here."}</p>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={job === "write" ? writeLesson : makeFile}>Try again</button>
              <button type="button" className={styles.btn} onClick={() => go(job === "write" ? "details" : "review")}>
                {job === "write" ? "Back to details" : "Back to review"}
              </button>
            </div>
          </section>
        )}

        {screen === "done" && deck && (
          <section>
            <DoneStep deck={deck} canva={canva} setCanva={setCanva} onAnother={makeAnother} onAuthError={goLogin} />
          </section>
        )}
      </main>
    </div>
  );
}
