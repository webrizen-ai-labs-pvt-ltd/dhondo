// Brand colours from brand/assets/README.md
const INK = '#15162E';
const MARIGOLD = '#F2B53C';
const PAPER = '#F6F2EA';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Wraps email content in the Dhondo frame. Uses tables and inline styles only, because many
 * email apps (Gmail, Outlook) ignore modern CSS.
 */
export function layout(bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${PAPER};font-family:Arial,'Noto Sans Devanagari',sans-serif;color:${INK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:${INK};padding:20px 24px;">
          <span style="color:#ffffff;font-size:22px;font-weight:bold;">Dhondo</span>
          <span style="color:${MARIGOLD};font-size:22px;font-weight:bold;">.</span>
          <span style="color:#ffffff;font-size:16px;margin-left:8px;">ढूंढो</span>
        </td></tr>
        <tr><td style="padding:24px;font-size:15px;line-height:1.6;">${bodyHtml}</td></tr>
        <tr><td style="padding:16px 24px;font-size:12px;color:#6b6b7b;border-top:1px solid #eee;">
          Dhondo by Webrizen AI Labs Pvt Ltd
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export const brand = { INK, MARIGOLD, PAPER };
