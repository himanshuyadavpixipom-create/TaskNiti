import nodemailer from 'nodemailer';

export function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

interface Message {
  to: string;
  subject: string;
  heading: string;
  body: string;
  action?: { label: string; url: string };
}

function render({ heading, body, action }: Message) {
  const button = action
    ? `<p><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#C9F136;color:#123738;padding:12px 20px;border-radius:8px;font-weight:700;text-decoration:none">${escapeHtml(action.label)}</a></p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto"><div style="background:#123738;color:#fff;padding:16px 20px;font-weight:700">TaskNiti</div><div style="padding:20px;color:#123738"><h1 style="font-size:20px">${escapeHtml(heading)}</h1><p>${escapeHtml(body)}</p>${button}</div></div>`;
}

/** Mailpit in development; Resend or Gmail SMTP in production. */
export async function sendMail(message: Message) {
  const gmailUser = process.env.GMAIL_SMTP_USER?.trim();
  const gmailPassword = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, '');
  const from = process.env.EMAIL_FROM || (gmailUser ? `TaskNiti <${gmailUser}>` : 'TaskNiti <hello@example.com>');
  const html = render(message);
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: message.to, subject: message.subject, html }),
    });
    if (!res.ok) throw new Error(`Email failed with status ${res.status}`);
    return;
  }
  if (gmailUser || gmailPassword) {
    if (!gmailUser || !gmailPassword) throw new Error('Gmail SMTP credentials are incomplete.');
    await nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPassword },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    }).sendMail({ from, to: message.to, subject: message.subject, html });
    return;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Configure Resend or Gmail SMTP to send email.');
  try {
    await nodemailer.createTransport({ host: 'localhost', port: 1025 }).sendMail({ from, to: message.to, subject: message.subject, html });
  } catch {
    console.warn(`Mailpit is not running. Email to ${message.to}: ${message.subject}`, message.action?.url ?? '');
  }
}
