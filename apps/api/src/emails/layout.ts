/**
 * One HTML shell for every email. Tables and inline styles, because email
 * clients ignore most modern CSS. Colours come from the brand guidelines.
 */

export const brand = {
  ink: '#15162E',
  paper: '#F6F2EA',
  marigold: '#F2B53C',
  marigoldDeep: '#E0A020',
  slate: '#6D6A72',
};

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function layout({ preview, body }: { preview: string; body: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Dhondo</title>
</head>
<body style="margin:0;padding:0;background:${brand.paper};font-family:Geist,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:${brand.ink};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preview)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${brand.paper};">
  <tr><td align="center" style="padding:40px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
      <tr><td style="padding:0 0 24px 0;">
        <span style="font-size:24px;font-weight:600;letter-spacing:-0.03em;color:${brand.ink};">dhondo<span style="color:${brand.marigoldDeep};">.</span></span>
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:16px;padding:32px;font-size:15px;line-height:1.55;">
        ${body}
      </td></tr>
      <tr><td style="padding:24px 4px 0 4px;font-size:12px;line-height:1.55;color:${brand.slate};">
        Dhondo by Webrizen AI Labs. Trusted local help, found quickly.<br>
        You got this email because someone used this address on Dhondo. If it wasn't you, you can ignore it.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
