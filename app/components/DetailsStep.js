import styles from "../page.module.css";
import Field from "./Field";
import ThemePreview, { THEMES } from "./ThemePreview";

const GRADES = ["Kindergarten", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];

export default function DetailsStep({ details, update, file, onFile, fileKey, options, problem, onSubmit, onReturn }) {
  const isModule = details.mode === "module";
  const long = isModule && !file && details.paste.trim().length > options.maxModuleChars;
  const set = (key) => (value) => update({ [key]: value });

  function onTabKey(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const mode = isModule ? "topic" : "module";
    update({ mode });
    document.getElementById(`tab-${mode}`).focus();
  }

  return (
    <>
      <h2 tabIndex={-1}>Tell us about the lesson</h2>
      <p className={`${styles.hint} ${styles.field}`}>You can read and change everything before the file is made.</p>

      <div className={styles.tabs} role="tablist" aria-label="Where the lesson comes from" onKeyDown={onTabKey}>
        {[["topic", "From a topic"], ["module", "From my module"]].map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            role="tab"
            id={`tab-${mode}`}
            aria-controls="details-form"
            aria-selected={details.mode === mode}
            tabIndex={details.mode === mode ? 0 : -1}
            onClick={() => update({ mode })}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        id="details-form"
        role="tabpanel"
        aria-labelledby={`tab-${details.mode}`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className={styles.card}>
          <div className={styles.two}>
            <Field id="subject" label="Subject" value={details.subject} onChange={set("subject")} problem={problem} maxLength={200} required />
            <Field id="grade" label="Grade level" value={details.gradeLevel} onChange={set("gradeLevel")} problem={problem} required>
              <option value="">Choose grade</option>
              {GRADES.map((grade) => <option key={grade}>{grade}</option>)}
            </Field>
          </div>
          <Field id="topic" label="Topic" value={details.topic} onChange={set("topic")} problem={problem} maxLength={200} required />
          <Field
            id="competency"
            label="Learning competency (optional)"
            value={details.competency}
            onChange={set("competency")}
            rows={2}
            maxLength={500}
            placeholder="Paste it from your curriculum guide"
            hint="Copied as you typed it. The AI will not make up a competency code."
          />

          <div hidden={!isModule}>
            <div className={styles.field}>
              <label htmlFor="file">Module file (.docx, .pdf or .txt)</label>
              <input
                key={fileKey}
                id="file"
                type="file"
                accept=".docx,.pdf,.txt"
                aria-describedby="file-hint"
                aria-invalid={problem?.id === "file" || undefined}
                onChange={(e) => onFile(e.target.files?.[0] || null)}
              />
              <p className={styles.hint} id="file-hint">
                {file
                  ? `Chosen: ${file.name}. The file is used instead of pasted text.`
                  : details.fileName
                    ? `Please choose your file again: ${details.fileName}`
                    : "Up to 4 MB."}
              </p>
              {problem?.id === "file" && <p className={styles.fieldError} role="alert">{problem.message}</p>}
            </div>
            <Field
              id="paste"
              label="Or paste the module text"
              value={details.paste}
              onChange={set("paste")}
              problem={problem}
              rows={6}
              hint={`${details.paste.length.toLocaleString("en-PH")} characters`}
            />
            {long && (
              <div className={styles.warn} role="status">
                This module is long. Only about the first {options.maxModuleChars.toLocaleString("en-PH")} characters will be used. To cover the rest, make a second lesson.
              </div>
            )}
          </div>

          <div className={styles.two}>
            <Field id="days" label="Number of days" value={details.totalDays} onChange={set("totalDays")}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 1 ? "1 day" : `${n} days`}</option>)}
            </Field>
            <Field id="hours" label="Hours per day" value={details.hoursPerDay} onChange={set("hoursPerDay")}>
              <option value="1">1 hour</option>
              <option value="2">2 hours</option>
            </Field>
          </div>
        </div>

        <div className={styles.card}>
          <fieldset>
            <legend>Slide theme</legend>
            <div className={styles.themes}>
              {Object.entries(THEMES).map(([key, theme]) => (
                <label key={key} className={styles.themeChoice}>
                  <ThemePreview theme={key} kind="cover" header={details.header} topic={details.topic} decorative />
                  <span className={styles.themeName}>
                    <input type="radio" name="theme" value={key} checked={details.theme === key} onChange={() => update({ theme: key })} />
                    {theme.name}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className={`${styles.hint} ${styles.spaced}`}>Sample slides in this theme: cover, lesson, quiz.</p>
          <div className={styles.minis}>
            {["cover", "lesson", "quiz"].map((kind) => (
              <ThemePreview key={kind} theme={details.theme} kind={kind} header={details.header} topic={details.topic} />
            ))}
          </div>
        </div>

        <div className={styles.card}>
          {options.images && (
            <label className={styles.check}>
              <input type="checkbox" checked={details.pictures} onChange={(e) => update({ pictures: e.target.checked })} />
              Add AI pictures
            </label>
          )}
          <label className={styles.check}>
            <input type="checkbox" checked={details.header} onChange={(e) => update({ header: e.target.checked })} />
            Show school header and logos on the cover
          </label>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.primary}>Write my lesson</button>
          {onReturn && <button type="button" className={styles.btn} onClick={onReturn}>Back to my lesson</button>}
        </div>
      </form>
    </>
  );
}
