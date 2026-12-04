import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env';

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let transporter: Transporter | undefined;

function smtp(): Transporter {
  const e = env();
  transporter ??= nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    // 465 is TLS from the first byte; 587 upgrades with STARTTLS.
    secure: e.SMTP_PORT === 465,
    requireTLS: e.SMTP_PORT !== 465,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASS },
  });
  return transporter;
}

export async function sendEmail(email: Email): Promise<void> {
  if (env().EMAIL_MODE === 'log') {
    console.info(`\n[email] to ${email.to}\n[email] subject: ${email.subject}\n${email.text}\n`);
    return;
  }
  await smtp().sendMail({ from: env().EMAIL_FROM, ...email });
}
