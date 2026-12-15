import type { NextRequest } from 'next/server';
import { getAuth } from 'firebase-admin/auth';

import { verifySignedInRequest } from './verify-request';

jest.mock('@/lib/firebase-admin', () => ({ adminAuth: null }));
jest.mock('firebase-admin/app', () => ({ getApps: () => [], initializeApp: jest.fn() }));
jest.mock('firebase-admin/auth', () => ({ getAuth: jest.fn() }));

const request = { headers: { get: () => 'Bearer signed-token' } } as unknown as NextRequest;
const originalProject = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

afterEach(() => {
  if (originalProject === undefined) delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  else process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = originalProject;
  jest.clearAllMocks();
});

test('verifies the token without service credentials and rejects invalid tokens', async () => {
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
  const verifyIdToken = jest.fn().mockResolvedValueOnce({ uid: 'user' })
    .mockRejectedValueOnce({ code: 'auth/id-token-expired' });
  (getAuth as jest.Mock).mockReturnValue({ verifyIdToken });
  expect(await verifySignedInRequest(request)).toBe(true);
  expect(verifyIdToken).toHaveBeenCalledWith('signed-token');
  expect(await verifySignedInRequest(request)).toBe(false);
});

test('a revoked token cannot fall back to project-only verification', async () => {
  const verifyIdToken = jest.fn().mockRejectedValue({ code: 'auth/id-token-revoked' });
  const firebase = jest.requireMock('@/lib/firebase-admin');
  firebase.adminAuth = { verifyIdToken };
  try {
    expect(await verifySignedInRequest(request)).toBe(false);
    expect(verifyIdToken).toHaveBeenCalledWith('signed-token', true);
    expect(getAuth).not.toHaveBeenCalled();
  } finally {
    firebase.adminAuth = null;
  }
});
