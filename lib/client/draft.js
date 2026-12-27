// Keeps what the teacher typed in this browser tab, so an expired sign-in or a
// reload does not lose it. Pictures and the finished file are not stored.

export const DRAFT_KEY = 'ppt-draft';
const VERSION = 1;

export function defaultDetails() {
  return {
    mode: 'topic',
    subject: '',
    gradeLevel: '',
    topic: '',
    competency: '',
    paste: '',
    fileName: '',
    totalDays: '5',
    hoursPerDay: '1',
    theme: 'araw',
    pictures: true,
    header: true,
  };
}

export function clearDraft(storage) {
  try {
    storage.removeItem(DRAFT_KEY);
  } catch {
    // Storage can be blocked by the browser; the app still works without it.
  }
}

export function saveDraft(storage, { details, lesson = null, form = null, truncated = false, edited = false, screen = 'details' }) {
  const defaults = defaultDetails();
  if (!form && Object.keys(defaults).every((key) => details[key] === defaults[key])) {
    clearDraft(storage);
    return;
  }
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify({ v: VERSION, details, lesson, form, truncated, edited, screen }));
  } catch {
    // Full or blocked storage: nothing to do.
  }
}

export function loadDraft(storage) {
  try {
    const draft = JSON.parse(storage.getItem(DRAFT_KEY));
    if (draft?.v !== VERSION || !draft.details) return null;
    const complete = Boolean(draft.lesson && Array.isArray(draft.form?.days));
    return {
      details: { ...defaultDetails(), ...draft.details },
      lesson: complete ? draft.lesson : null,
      form: complete ? draft.form : null,
      truncated: Boolean(draft.truncated),
      edited: complete && Boolean(draft.edited),
      screen: complete && draft.screen === 'review' ? 'review' : 'details',
    };
  } catch {
    return null;
  }
}
