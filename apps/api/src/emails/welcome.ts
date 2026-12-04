import { APP_INFO, type AppId } from '@dhondo/shared';
import type { Email } from '../lib/mailer';
import { brand, escapeHtml, layout } from './layout';

const copy: Record<AppId, { title: string; lines: string[] }> = {
  web: {
    title: 'Welcome to Dhondo',
    lines: [
      'Plumbers, electricians, house help, repairs: find trusted people near you, with clear prices.',
      'Your account is ready. Sign in any time with just your email.',
    ],
  },
  captain: {
    title: 'Welcome aboard, Captain',
    lines: [
      'Thanks for joining Dhondo as a Captain. Dhondo is free for Captains: no commission on what you earn.',
      'Next, our team will check your details. We will email you when your profile is live.',
    ],
  },
  admin: {
    title: 'Welcome to the squad',
    lines: ['You now have access to the Dhondo admin panel. Handle it with care.'],
  },
};

export function welcomeEmail(to: string, app: AppId, appUrl: string): Email {
  const { title, lines } = copy[app];
  const body = `
    <p style="margin:0 0 16px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;">${escapeHtml(title)}</p>
    ${lines.map((l) => `<p style="margin:0 0 16px 0;">${escapeHtml(l)}</p>`).join('')}
    <p style="margin:8px 0 0 0;">
      <a href="${escapeHtml(appUrl)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:${brand.ink};color:${brand.paper};text-decoration:none;font-weight:600;">Open ${escapeHtml(APP_INFO[app].label)}</a>
    </p>`;

  return {
    to,
    subject: title,
    html: layout({ preview: lines[0] ?? title, body }),
    text: [title, '', ...lines, '', appUrl].join('\n'),
  };
}
