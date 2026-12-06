// Small helpers shared by all pages.
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const dayKey = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const timeOf = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const fullTime = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

async function api(path, opts = {}) {
  const res = await fetch('/api/' + path, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'content-type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

function icsFile({ title, start, duration, link, desc }) {
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const s = new Date(start);
  const e = new Date(s.getTime() + duration * 60000);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//uHacks//Mentorship//EN', 'BEGIN:VEVENT',
    'UID:' + f(s) + '-' + Math.random().toString(36).slice(2) + '@uhacks.ca', 'DTSTAMP:' + f(new Date()),
    'DTSTART:' + f(s), 'DTEND:' + f(e), 'SUMMARY:' + title, 'DESCRIPTION:' + desc.replace(/\n/g, '\\n'),
    'LOCATION:' + link, 'END:VEVENT', 'END:VCALENDAR'];
  return new Blob([lines.join('\r\n')], { type: 'text/calendar' });
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}
const LOGO = 'data:image/png;base64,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';
const HEAD = `<div class="top"><a href="/"><img src="${LOGO}" alt="uHacks"></a><a href="https://uhacks.ca">uhacks.ca</a></div>`;
