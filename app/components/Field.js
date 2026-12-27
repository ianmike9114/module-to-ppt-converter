import styles from "../page.module.css";

// A labelled box that shows its own "fill this in" message.
export default function Field({ id, label, ariaLabel, value, onChange, problem, rows, hint, children, ...rest }) {
  const invalid = problem?.id === id && !String(value ?? "").trim();
  const Box = children ? "select" : rows ? "textarea" : "input";
  const describedBy = [hint && `${id}-hint`, invalid && `${id}-problem`].filter(Boolean).join(" ");

  return (
    <div className={styles.field}>
      {label && <label htmlFor={id}>{label}</label>}
      <Box
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy || undefined}
        {...(Box === "textarea" ? { rows } : {})}
        {...(Box === "input" ? { type: "text" } : {})}
        {...rest}
      >
        {children}
      </Box>
      {hint && <p className={styles.hint} id={`${id}-hint`}>{hint}</p>}
      {invalid && <p className={styles.fieldError} id={`${id}-problem`} role="alert">{problem.message}</p>}
    </div>
  );
}
