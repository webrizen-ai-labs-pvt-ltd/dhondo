import type { Email } from '../lib/mailer';
import { sendEmail } from '../lib/mailer';
import { brand, escapeHtml, layout } from './layout';

/**
 * One plain template for every "something happened" email: a title, a few
 * lines, an optional quoted note (e.g. from our team) and one button.
 */
export function noticeEmail(input: {
  to: string;
  title: string;
  lines: string[];
  note?: string | null;
  noteLabel?: string;
  cta: { label: string; url: string };
}): Email {
  const { to, title, lines, note, noteLabel, cta } = input;
  const noteHtml = note
    ? `<div style="margin:0 0 16px 0;padding:14px 16px;border-radius:12px;background:#EBEFFA;">
        ${noteLabel ? `<p style="margin:0 0 6px 0;font-size:12px;color:${brand.slate};">${escapeHtml(noteLabel)}</p>` : ''}
        <p style="margin:0;white-space:pre-line;">${escapeHtml(note)}</p>
      </div>`
    : '';
  const body = `
    <p style="margin:0 0 16px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;">${escapeHtml(title)}</p>
    ${lines.map((l) => `<p style="margin:0 0 16px 0;">${escapeHtml(l)}</p>`).join('')}
    ${noteHtml}
    <p style="margin:8px 0 0 0;">
      <a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:${brand.ink};color:${brand.paper};text-decoration:none;font-weight:600;">${escapeHtml(cta.label)}</a>
    </p>`;
  return {
    to,
    subject: title,
    html: layout({ preview: lines[0] ?? title, body }),
    text: [title, '', ...lines, ...(note ? ['', `${noteLabel ?? 'Note'}:`, note] : []), '', `${cta.label}: ${cta.url}`].join('\n'),
  };
}

/** Sends in the background: a slow or failing mail server never blocks or breaks the action. */
export function notify(email: Email) {
  sendEmail(email).catch((error) => console.error('[api] notification email failed', email.subject, error));
}
