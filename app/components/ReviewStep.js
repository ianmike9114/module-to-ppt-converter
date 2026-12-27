import styles from "../page.module.css";
import Field from "./Field";

export default function ReviewStep({ form, change, problem, openDays, toggleDay, truncated, maxModuleChars, onBack, onSubmit }) {
  // Each helper copies only the part that changed.
  const setTop = (key) => (value) => change((f) => ({ ...f, [key]: value }));
  const setDay = (d, patch) => change((f) => ({ ...f, days: f.days.map((day, i) => (i === d ? { ...day, ...patch(day) } : day)) }));
  const setSection = (d, s, patch) => setDay(d, (day) => ({ sections: day.sections.map((x, i) => (i === s ? { ...x, ...patch } : x)) }));
  const setQuestion = (d, q, patch) => setDay(d, (day) => ({ questions: day.questions.map((x, i) => (i === q ? { ...x, ...patch(x) } : x)) }));

  return (
    <>
      <h2 tabIndex={-1}>Check your lesson</h2>
      <p className={`${styles.hint} ${styles.field}`}>Open each day. Change anything you like.</p>
      <div className={styles.warn}>AI can be wrong. Check facts, spelling and the correct quiz answers before you teach this.</div>
      {truncated && (
        <div className={styles.warn} role="status">
          Your module was shortened to the first {maxModuleChars.toLocaleString("en-PH")} characters. Check that nothing important is missing.
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className={styles.card}>
          <Field id="expectations" label="Goals for the week (one per line)" value={form.expectations} onChange={setTop("expectations")} problem={problem} rows={3} required />
        </div>

        {form.days.map((day, d) => {
          const p = `d${d}`;
          const field = (name, label, key, rows) => (
            <Field id={`${p}-${name}`} label={label} value={day[key]} onChange={(value) => setDay(d, () => ({ [key]: value }))} problem={problem} rows={rows} required />
          );
          return (
            <details key={d} className={styles.day} open={openDays.has(d)} onToggle={(e) => toggleDay(d, e.currentTarget.open)}>
              <summary>Day {d + 1}: {day.title}</summary>
              <div className={styles.dayBody}>
                {field("title", "Title", "title")}
                {field("objectives", "Objectives (one per line)", "objectives", 3)}
                {day.sections.map((section, s) => (
                  <div key={s}>
                    <Field id={`${p}-s${s}-heading`} label={day.sections.length > 1 ? `Lesson heading ${s + 1}` : "Lesson heading"} value={section.heading} onChange={(heading) => setSection(d, s, { heading })} problem={problem} required />
                    <Field id={`${p}-s${s}-paragraphs`} label={day.sections.length > 1 ? `Content ${s + 1} (one paragraph per line)` : "Content (one paragraph per line)"} value={section.paragraphs} onChange={(paragraphs) => setSection(d, s, { paragraphs })} problem={problem} rows={5} required />
                  </div>
                ))}
                {field("activityTitle", "Activity name", "activityTitle")}
                {field("instructions", "Activity instructions", "instructions", 2)}
                {field("tasks", "Activity steps (one per line)", "tasks", 3)}

                <h3>Quiz</h3>
                <p className={`${styles.hint} ${styles.field}`}>Pick the circle beside the correct answer.</p>
                {day.questions.map((q, j) => (
                  <fieldset key={j} className={styles.quiz}>
                    <legend>Question {j + 1}</legend>
                    <Field id={`${p}-q${j}`} ariaLabel={`Day ${d + 1} question ${j + 1}`} value={q.question} onChange={(question) => setQuestion(d, j, () => ({ question }))} problem={problem} rows={2} required />
                    {q.choices.map((choice, c) => (
                      <div key={c} className={styles.choice}>
                        <label className={styles.pick}>
                          <input type="radio" name={`${p}-r${j}`} checked={q.correctIndex === c} onChange={() => setQuestion(d, j, () => ({ correctIndex: c }))} aria-label={`Choice ${"ABCD"[c]} is correct`} />
                          {"ABCD"[c]}
                        </label>
                        <Field id={`${p}-q${j}-c${c}`} ariaLabel={`Day ${d + 1} question ${j + 1} choice ${"ABCD"[c]}`} value={choice} onChange={(value) => setQuestion(d, j, (x) => ({ choices: x.choices.map((old, i) => (i === c ? value : old)) }))} problem={problem} required />
                      </div>
                    ))}
                  </fieldset>
                ))}

                <Field id={`${p}-teacherNotes`} label="Teacher script for the speaker notes (optional)" value={day.teacherNotes} onChange={(teacherNotes) => setDay(d, () => ({ teacherNotes }))} rows={3} />
              </div>
            </details>
          );
        })}

        <div className={styles.card}>
          <Field id="books" label="Book references (one per line, optional)" value={form.books} onChange={setTop("books")} rows={2} />
          <Field id="onlineSources" label="Online references (one per line, optional)" value={form.onlineSources} onChange={setTop("onlineSources")} rows={2} />
        </div>

        {problem && <p className={`${styles.fieldError} ${styles.field}`}>{problem.message}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={onBack}>Back</button>
          <button type="submit" className={styles.primary}>Make my PowerPoint</button>
        </div>
      </form>
    </>
  );
}
