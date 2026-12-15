import type { NextRequest } from 'next/server';
import { verifySignedInRequest } from '@/lib/verify-request';
import emailRoutingService from '@/services/emailRoutingService';
import { POST } from './route';

jest.mock('next/server', () => ({
  NextResponse: { json: (body: unknown, options?: ResponseInit) => ({ body, status: options?.status ?? 200 }) },
}));
jest.mock('@/lib/mailhub', () => ({ shouldUseMailHub: () => true }));
jest.mock('@/lib/verify-request', () => ({ verifySignedInRequest: jest.fn() }));
jest.mock('@/services/emailRoutingService', () => ({
  sendEmail: jest.fn().mockResolvedValue({ success: true, messageId: 'test' }),
}));

test.each([
  [true, 200],
  [false, 401],
  [null, 503],
] as const)('invoice notification with authentication result %s returns %i', async (authorized, status) => {
  jest.clearAllMocks();
  jest.mocked(verifySignedInRequest).mockResolvedValueOnce(authorized);
  const request = {
    json: async () => ({ purpose: 'notifications', to: 'client@example.com', subject: 'Invoice', html: '<p>Invoice</p>' }),
  } as unknown as NextRequest;
  expect((await POST(request)).status).toBe(status);
  expect(emailRoutingService.sendEmail).toHaveBeenCalledTimes(authorized ? 1 : 0);
});
