import 'server-only';
import { renderPlainTextEmail } from '@/lib/utils/premium-email';

export interface MailHubAttachment {
  filename: string;
  content: string;
  contentType: string;
}

interface MailHubEmail {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  attachments?: MailHubAttachment[];
}

export function shouldUseMailHub(): boolean {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.MAILHUB_API_KEY?.trim());
}

export async function sendMailHubEmail({ to, subject, html, text, attachments }: MailHubEmail): Promise<{ messageId?: string }> {
  const apiKey = process.env.MAILHUB_API_KEY?.trim();
  if (!apiKey) throw new Error('MailHub is not configured');

  const recipients = [...new Set((Array.isArray(to) ? to : to.split(',')).map(address => address.trim()))];
  if (!recipients.length || recipients.length > 50 ||
      recipients.some(address => !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address))) {
    throw new Error('Invalid email recipients');
  }
  if (!subject?.trim() || /[\r\n]/.test(subject) || (!html && !text)) {
    throw new Error('Email subject and content are required');
  }

  const content = html || renderPlainTextEmail(subject, text || '');
  let messageId: string | undefined;
  for (const recipient of recipients) {
    let response: Response;
    try {
      response = await fetch('https://mail.subhanh.com/api/v1/emails/send', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: recipient, subject, html: content, attachments }),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('Could not reach MailHub');
    }
    if (!response.ok) throw new Error('MailHub rejected the email (HTTP ' + response.status + ')');

    const result = await response.json().catch(() => null);
    if (!result || result.success === false || result.smtpAccepted === false ||
        (result.success !== true && !result.messageId && !result.id)) throw new Error('MailHub rejected the email');
    if (typeof result?.messageId === 'string') messageId = result.messageId;
  }
  return { messageId };
}

const mailRequests = new Map<string, { count: number; expiresAt: number }>();

export function allowPublicMailRequest(flow: string, email: string): boolean {
  const now = Date.now();
  const key = flow + ':' + email.trim().toLowerCase();
  const current = mailRequests.get(key);
  if (current && current.expiresAt > now) {
    if (current.count >= 5) return false;
    current.count++;
    return true;
  }

  if (mailRequests.size >= 2000) {
    for (const [address, window] of mailRequests) {
      if (window.expiresAt <= now) mailRequests.delete(address);
    }
    if (mailRequests.size >= 2000) return false;
  }
  mailRequests.set(key, { count: 1, expiresAt: now + 10 * 60 * 1000 });
  return true;
}
