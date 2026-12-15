import { POST } from '../reset-password/route';
import { adminAuth } from '@/lib/firebase-admin';
import { allowPublicMailRequest, sendMailHubEmail, shouldUseMailHub } from '@/lib/mailhub';
import { sendPasswordResetEmail } from 'firebase/auth';
import type { NextRequest } from 'next/server';

jest.mock('next/server', () => ({
  NextResponse: { json: (data: object, init?: ResponseInit) => ({ status: init?.status ?? 200, json: async () => data }) },
}));
jest.mock('@/lib/firebase-admin', () => ({ adminAuth: { generatePasswordResetLink: jest.fn() } }));
jest.mock('@/lib/mailhub', () => ({
  allowPublicMailRequest: jest.fn(), sendMailHubEmail: jest.fn(), shouldUseMailHub: jest.fn(),
}));
jest.mock('firebase/auth', () => ({ sendPasswordResetEmail: jest.fn() }));
jest.mock('@/config/domain', () => ({ BASE_URL: 'https://example.test' }));

const generate = adminAuth!.generatePasswordResetLink as jest.Mock;
const request = () => POST({ json: async () => ({ email: 'member@example.test' }) } as NextRequest);

beforeEach(() => {
  jest.resetAllMocks();
  (allowPublicMailRequest as jest.Mock).mockReturnValue(true);
  (shouldUseMailHub as jest.Mock).mockReturnValue(true);
  generate.mockResolvedValue('https://auth.example.test/?mode=resetPassword&oobCode=sample');
});

it('emails the Firebase code using the configured site', async () => {
  expect((await request()).status).toBe(200);
  const message = (sendMailHubEmail as jest.Mock).mock.calls[0][0];
  expect(message.to).toBe('member@example.test');
  for (const body of [message.text, message.html]) {
    expect(body).toContain('https://example.test/reset-password?oobCode=sample');
  }
});

it('uses the same response for an unknown email', async () => {
  generate.mockRejectedValue({ code: 'auth/user-not-found' });
  expect(await (await request()).json()).toEqual({ success: true });
  expect(sendMailHubEmail).not.toHaveBeenCalled();
});

it('does not report a delivery failure as a successful request', async () => {
  (sendMailHubEmail as jest.Mock).mockRejectedValue(new Error('offline'));
  expect((await request()).status).toBe(503);
});

it('rate limits before generating a code', async () => {
  (allowPublicMailRequest as jest.Mock).mockReturnValue(false);
  expect((await request()).status).toBe(429);
  expect(generate).not.toHaveBeenCalled();
});

it('uses Firebase delivery without a custom mail service', async () => {
  const previous = process.env.SMTP_PASS;
  delete process.env.SMTP_PASS;
  try {
    (shouldUseMailHub as jest.Mock).mockReturnValue(false);
    expect((await request()).status).toBe(200);
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    expect(sendMailHubEmail).not.toHaveBeenCalled();
  } finally {
    if (previous !== undefined) process.env.SMTP_PASS = previous;
  }
});
