import styles from "../page.module.css";

// Small HTML pictures of the slide themes. Positions are inches on a 13.333 x 7.5
// slide and sizes are points, matching the prototype. No logos are drawn here.
export const THEMES = {
  araw: { name: "Araw", bg: "FFF9EC", title: "7A3200", body: "2B2118", accent: "A84B05", soft: "FFE9A8", tf: "Calibri", bf: "Calibri" },
  pisara: { name: "Pisara", bg: "143D33", title: "FFE08A", body: "F5F7F0", accent: "FFB169", soft: "1F5246", tf: "Trebuchet MS", bf: "Trebuchet MS" },
  dagat: { name: "Dagat", bg: "FFFFFF", title: "FFFFFF", body: "12272E", accent: "075E6B", soft: "E2F2F1", tf: "Georgia", bf: "Calibri" },
};

const R = (x, y, w, h, fill, o = {}) => ({ x, y, w, h, fill, ...o });
const T = (x, y, w, h, text, size, color, o = {}) => ({ x, y, w, h, text, size, color, ...o });

const header = (x, w) => [
  R(x, 0.3, w, 1.2, "FFFFFF"),
  T(x, 0.36, w, 0.55, "Anonang National High School", 26, "1A1A1A", { bold: 1, align: "center", valign: "middle" }),
  T(x, 0.9, w, 0.5, "Anonang, San Fabian, Pangasinan", 22, "1A1A1A", { align: "center", valign: "middle" }),
];

const INFO = ["Subject  |  Grade level", "Days and hours"];
const LESSON = "• The first idea of the lesson.\n\n• The second idea, in plain words.\n\n• An example learners know.";
const QUESTION = "A sample question for your learners?";
const CHOICES = ["First choice", "Second choice", "Third choice", "Fourth choice"];
const HEADING = "Lesson heading";
const QUIZ = "Check your understanding: 1 of 3";

function build(theme, kind, hasHeader, topic) {
  const o = [];
  if (theme === "araw") {
    o.push(R(0, 0, 0.35, 7.5, "accent"));
    if (kind === "cover") {
      if (hasHeader) o.push(...header(0.8, 11.9));
      o.push(
        R(0.9, hasHeader ? 2.3 : 1.5, 1.6, 0.12, "accent"),
        T(0.9, hasHeader ? 2.6 : 1.9, 7.8, 2.6, topic, 48, "title", { bold: 1 }),
        R(9.3, 2.1, 3.4, 4.6, "soft", { round: 1 }),
        T(9.5, 2.3, 3, 4.2, INFO.join("\n").replace("  |  ", "\n"), 26, "body", { align: "center", valign: "middle" }),
      );
    } else {
      o.push(T(0.9, 0.4, 11.8, 0.8, kind === "lesson" ? HEADING : QUIZ, 36, "title", { bold: 1 }), R(0.9, 1.3, 1.6, 0.1, "accent"));
      if (kind === "lesson") {
        o.push(T(0.9, 1.8, 7.6, 5, LESSON, 26, "body"), R(9, 1.8, 3.7, 4.9, "soft", { round: 1 }), T(9.2, 3.6, 3.3, 1.3, "Picture", 20, "body", { align: "center", valign: "middle" }));
      } else {
        o.push(T(0.9, 1.6, 11.8, 0.9, QUESTION, 28, "body", { bold: 1 }));
        CHOICES.forEach((c, i) => {
          const y = 2.7 + i * 1.07;
          o.push(R(0.9, y, 11.8, 0.9, "soft", { round: 1 }), R(1.05, y + 0.1, 0.7, 0.7, "accent"), T(1.05, y + 0.1, 0.7, 0.7, "ABCD"[i], 24, "bg", { bold: 1, align: "center", valign: "middle" }), T(2, y, 10.4, 0.9, c, 26, "body", { valign: "middle" }));
        });
      }
    }
  } else if (theme === "pisara") {
    o.push(R(0.2, 0.2, 12.93, 7.1, null, { line: "accent" }));
    if (kind === "cover") {
      if (hasHeader) o.push(...header(0.8, 11.73));
      o.push(T(1, hasHeader ? 2 : 1.3, 11.33, 2.6, topic, 54, "title", { bold: 1, align: "center", valign: "middle" }), R(5.17, 4.85, 3, 0.08, "accent"), T(1, 5.2, 11.33, 1.4, INFO.join("\n"), 26, "body", { align: "center" }));
    } else {
      o.push(T(0.8, 0.45, 11.73, 0.9, kind === "lesson" ? HEADING : QUIZ, 36, "title", { bold: 1, align: "center" }), R(5.17, 1.45, 3, 0.08, "accent"));
      if (kind === "lesson") {
        o.push(R(0.8, 1.85, 11.73, 5, "soft", { round: 1 }), T(1.1, 2.1, 7.3, 4.6, LESSON, 26, "body"), R(8.8, 2.15, 3.4, 4.4, null, { line: "accent" }), T(8.8, 3.7, 3.4, 1.3, "Picture", 20, "body", { align: "center", valign: "middle" }));
      } else {
        o.push(T(1, 1.75, 11.33, 1.1, QUESTION, 28, "body", { bold: 1, align: "center", valign: "middle" }));
        CHOICES.forEach((c, i) => {
          const x = 0.8 + (i % 2) * 5.98;
          const y = 3.15 + Math.floor(i / 2) * 1.95;
          o.push(R(x, y, 5.75, 1.7, "soft", { round: 1 }), T(x + 0.2, y, 0.8, 1.7, "ABCD"[i], 36, "accent", { bold: 1, valign: "middle" }), T(x + 1.1, y, 4.5, 1.7, c, 28, "body", { valign: "middle" }));
        });
      }
    }
  } else if (kind === "cover") {
    if (hasHeader) o.push(...header(0.3, 12.73));
    o.push(R(0, hasHeader ? 1.85 : 0, 13.333, hasHeader ? 4.25 : 6.1, "accent"), T(0.9, hasHeader ? 2.2 : 1, 11.5, 3.4, topic, 54, "title", { valign: "middle" }), R(0, 6.1, 13.333, 1.4, "soft"), T(0.9, 6.1, 11.5, 1.4, INFO.join("  |  "), 24, "body", { valign: "middle" }));
  } else if (kind === "lesson") {
    o.push(R(0, 0, 13.333, 1.55, "accent"), T(0.7, 0.25, 11.9, 1.05, HEADING, 36, "title", { valign: "middle" }), T(0.7, 2, 7.7, 4.9, LESSON, 26, "body"), R(8.9, 1.55, 4.433, 5.95, "soft"), T(9.2, 3.9, 3.8, 1.3, "Picture", 20, "body", { align: "center", valign: "middle" }));
  } else {
    o.push(R(0, 0, 5.2, 7.5, "accent"), T(0.5, 0.5, 4.2, 0.9, QUIZ, 24, "title"), T(0.5, 1.8, 4.2, 4.9, QUESTION, 34, "title", { valign: "middle" }));
    CHOICES.forEach((c, i) => {
      const y = 0.7 + i * 1.58;
      o.push(R(5.7, y, 7.1, 1.3, "soft"), R(5.7, y, 0.12, 1.3, "accent"), T(6.05, y, 0.8, 1.3, "ABCD"[i], 32, "accent", { bold: 1, valign: "middle" }), T(7, y, 5.6, 1.3, c, 28, "body", { valign: "middle" }));
    });
  }
  return o;
}

export default function ThemePreview({ theme, kind, header: hasHeader, topic, decorative }) {
  const t = THEMES[theme] || THEMES.araw;
  const color = (value) => `#${t[value] || value}`;
  const shapes = build(theme, kind, hasHeader, topic.trim() || "Your topic");

  return (
    <span
      className={styles.slide}
      style={{ background: color("bg") }}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": `${t.name} theme, ${kind} slide` })}
    >
      {shapes.map((s, i) => {
        const place = { left: `${(s.x / 13.333) * 100}%`, top: `${(s.y / 7.5) * 100}%`, width: `${(s.w / 13.333) * 100}%`, height: `${(s.h / 7.5) * 100}%` };
        if (!s.text) {
          return (
            <span
              key={i}
              style={{ ...place, background: s.fill ? color(s.fill) : undefined, border: s.line ? `.3cqw solid ${color(s.line)}` : undefined, borderRadius: s.round ? "1cqw" : undefined }}
            />
          );
        }
        return (
          <span
            key={i}
            className={styles.slideText}
            style={{
              ...place,
              color: color(s.color),
              fontSize: `${s.size / 9.6}cqw`,
              fontWeight: s.bold ? 700 : 400,
              textAlign: s.align || "left",
              justifyContent: s.valign === "middle" ? "center" : "flex-start",
              fontFamily: `"${s.color === "title" ? t.tf : t.bf}", sans-serif`,
            }}
          >
            {s.text}
          </span>
        );
      })}
    </span>
  );
}
