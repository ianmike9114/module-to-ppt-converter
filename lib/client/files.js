export function fileName(topic) {
  const slug = String(topic ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
  return `${slug || 'lesson-deck'}.pptx`;
}

// The link is removed only later: revoking at once can cancel the download on some phones.
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function dayNames(days) {
  const names = days.map((day) => `Day ${day}`);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function pictureNotice(missing, stopReason) {
  if (!missing.length) return '';
  const why = {
    quota: ' The picture limit was reached.',
    disabled: ' Pictures are turned off on the server.',
  }[stopReason] || '';
  return `Pictures for ${dayNames(missing)} could not be made.${why} Those slides have text only. The rest of your file is complete.`;
}
