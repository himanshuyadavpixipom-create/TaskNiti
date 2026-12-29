import { afterEach, expect, it, vi } from 'vitest';
import { escapeHtml, sendMail } from './mail';
import nodemailer from 'nodemailer';

vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn() } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('escapes user text', () => {
  expect(escapeHtml(`<b onclick="x">'&`)).toBe('&lt;b onclick=&quot;x&quot;&gt;&#39;&amp;');
});

const message = { to: 'recipient@example.test', subject: 'Test', heading: 'Test', body: 'Test' };

it('uses Gmail SMTP with TLS and waits for delivery', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  vi.stubEnv('GMAIL_SMTP_USER', 'sender@example.test');
  vi.stubEnv('GMAIL_SMTP_APP_PASSWORD', 'abcd efgh ijkl mnop');
  vi.stubEnv('EMAIL_FROM', '');
  const send = vi.fn().mockResolvedValue({});
  vi.mocked(nodemailer.createTransport).mockReturnValue({ sendMail: send } as unknown as ReturnType<typeof nodemailer.createTransport>);
  await sendMail(message);
  expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: 'sender@example.test', pass: 'abcdefghijklmnop' },
  }));
  expect(send).toHaveBeenCalledWith(expect.objectContaining({
    from: 'TaskNiti <sender@example.test>', to: message.to, subject: message.subject,
  }));
});

it('rejects incomplete Gmail SMTP configuration', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  vi.stubEnv('GMAIL_SMTP_USER', 'sender@example.test');
  vi.stubEnv('GMAIL_SMTP_APP_PASSWORD', '');
  await expect(sendMail(message)).rejects.toThrow('Gmail SMTP credentials are incomplete.');
});
