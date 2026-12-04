import { APP_INFO, type AppId } from '@dhondo/shared';
import type { Email } from '../lib/mailer';
import { brand, escapeHtml, layout } from './layout';

export function signInCodeEmail(to: string, code: string, app: AppId, minutes: number): Email {
  const appLabel = APP_INFO[app].label;
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;

  const body = `
    <p style="margin:0 0 8px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;">Your sign-in code</p>
    <p style="margin:0 0 24px 0;color:${brand.slate};">Enter this code in ${escapeHtml(appLabel)} to sign in.</p>
    <p style="margin:0 0 24px 0;padding:18px 0;border-radius:12px;background:${brand.paper};border:1px solid ${brand.marigold};text-align:center;font-size:32px;font-weight:600;letter-spacing:0.18em;font-family:'Geist Mono',ui-monospace,Menlo,Consolas,monospace;">${spaced}</p>
    <p style="margin:0 0 8px 0;">It works for ${minutes} minutes, and only once. No cap.</p>
    <p style="margin:0;color:${brand.slate};">We will never ask you for this code on a call or on WhatsApp. Don't share it with anyone.</p>`;

  return {
    to,
    subject: `${code} is your ${appLabel} code`,
    html: layout({ preview: `Your sign-in code is ${spaced}`, body }),
    text: [
      `Your ${appLabel} sign-in code: ${code}`,
      '',
      `It works for ${minutes} minutes, and only once.`,
      `We will never ask you for this code. Don't share it with anyone.`,
      '',
      `If you didn't ask for it, ignore this email.`,
    ].join('\n'),
  };
}
