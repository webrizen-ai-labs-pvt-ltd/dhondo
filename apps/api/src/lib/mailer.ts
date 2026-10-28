import nodemailer from 'nodemailer';
import type { Env } from '../config/env.ts';

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Anything that can send an email. Tests use an in-memory version instead of SMTP. */
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export function createSmtpMailer(env: Env): Mailer {
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER && { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }),
  });

  return {
    async send(mail) {
      await transporter.sendMail({ from: env.MAIL_FROM, ...mail });
    },
  };
}
