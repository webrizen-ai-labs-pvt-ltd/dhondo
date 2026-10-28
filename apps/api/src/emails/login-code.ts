import { brand, layout, type RenderedEmail } from './layout.ts';

export function loginCodeEmail({
  code,
  expiresInMinutes,
}: {
  code: string;
  expiresInMinutes: number;
}): RenderedEmail {
  const html = layout(`
    <p style="margin:0 0 8px;">Your Dhondo login code is:</p>
    <p style="margin:0 0 16px;">आपका Dhondo लॉगिन कोड है:</p>
    <p style="margin:0 0 20px;font-size:32px;font-weight:bold;letter-spacing:8px;color:${brand.INK};background:${brand.PAPER};border-left:4px solid ${brand.MARIGOLD};padding:12px 16px;">${code}</p>
    <p style="margin:0 0 4px;">It expires in ${expiresInMinutes} minutes. Never share this code with anyone, including Dhondo staff or Captains.</p>
    <p style="margin:0 0 16px;">यह कोड ${expiresInMinutes} मिनट में समाप्त हो जाएगा। यह कोड किसी के साथ साझा न करें, Dhondo स्टाफ या Captain के साथ भी नहीं।</p>
    <p style="margin:0;font-size:13px;color:#6b6b7b;">Didn't ask for this? You can ignore this email. / अगर आपने यह नहीं माँगा, तो इस ईमेल को अनदेखा करें।</p>
  `);

  const text = [
    `Your Dhondo login code is: ${code}`,
    `आपका Dhondo लॉगिन कोड है: ${code}`,
    '',
    `It expires in ${expiresInMinutes} minutes. Never share this code with anyone.`,
    `यह कोड ${expiresInMinutes} मिनट में समाप्त हो जाएगा। यह कोड किसी के साथ साझा न करें।`,
  ].join('\n');

  return { subject: `${code} is your Dhondo login code`, html, text };
}
