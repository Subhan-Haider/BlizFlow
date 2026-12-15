import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setPersistence, verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { getDocFromServer } from 'firebase/firestore';
import { auth } from '@/firebase';
import { emailRequest } from '@/lib/email-request';
import { readRememberMePreference, saveRememberMePreference, applyRememberMePreference } from './remember-me';
import { needsTwoFactor } from './two-factor';
import ResetPasswordPage from '@/app/(auth)/reset-password/page';
import VerifyOtpPage from '@/app/(auth)/verify-otp/page';

const mockRouter = { replace: jest.fn() };
const mockParams = new URLSearchParams('oobCode=sample&redirect=/clients');
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter, useSearchParams: () => mockParams }));
jest.mock('@/firebase/auth/use-user', () => ({ useUser: () => ({ user: { uid: 'example' }, loading: false }) }));
jest.mock('@/lib/email-request', () => ({ emailRequest: jest.fn() }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), getDocFromServer: jest.fn() }));
jest.mock('firebase/auth', () => ({
  setPersistence: jest.fn(), indexedDBLocalPersistence: 'indexed', browserLocalPersistence: 'local',
  browserSessionPersistence: 'session', verifyPasswordResetCode: jest.fn(), confirmPasswordReset: jest.fn(),
}));

beforeEach(() => {
  jest.resetAllMocks();
  Object.assign(auth, { currentUser: { uid: 'example' } });
});

it('remembers both login preferences and selects the matching storage', async () => {
  for (const remember of [false, true]) {
    saveRememberMePreference(remember);
    expect(readRememberMePreference()).toBe(remember);
    await applyRememberMePreference(auth, remember);
    expect(setPersistence).toHaveBeenLastCalledWith(auth, remember ? 'indexed' : 'session');
  }
});

it('falls back to local persistence when IndexedDB fails', async () => {
  (setPersistence as jest.Mock).mockRejectedValueOnce(new Error('Unavailable'));
  await applyRememberMePreference(auth, true);
  expect(setPersistence).toHaveBeenLastCalledWith(auth, 'local');
});

function reply(data: object, ok = true) {
  (emailRequest as jest.Mock).mockResolvedValueOnce({ ok, json: async () => data });
}

it('requires a challenge until the session is verified and propagates service errors', async () => {
  (getDocFromServer as jest.Mock).mockResolvedValue({ exists: () => true, data: () => ({ enabled: true }) });
  reply({ verified: false });
  reply({ verified: true });
  reply({ error: 'Unavailable' }, false);
  await expect(needsTwoFactor('example')).resolves.toBe(true);
  await expect(needsTwoFactor('example')).resolves.toBe(false);
  await expect(needsTwoFactor('example')).rejects.toThrow('Unavailable');
});

it.each(['app', 'email'])('checks %s codes and redirects only after verification', async method => {
  reply({ verified: false, method });
  if (method === 'email') reply({ success: true });
  reply({ error: 'Incorrect code' }, false);
  reply({ verified: true });
  render(<VerifyOtpPage />);
  const input = await screen.findByLabelText('Verification code');
  if (method === 'email') await screen.findByText(/We sent a new verification code/);
  fireEvent.change(input, { target: { value: '123456' } });
  fireEvent.click(screen.getByText('Verify and continue'));
  await screen.findByText('Incorrect code');
  expect(mockRouter.replace).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: '654321' } });
  fireEvent.click(screen.getByText('Verify and continue'));
  await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/clients'));
  const actions = (emailRequest as jest.Mock).mock.calls.map(([, init]) => JSON.parse(init.body).action);
  expect(actions).toEqual(method === 'email' ? ['status','send','verify','verify'] : ['status','verify','verify']);
});

it('rejects expired links', async () => {
  (verifyPasswordResetCode as jest.Mock).mockRejectedValue({ code: 'auth/expired-action-code' });
  render(<ResetPasswordPage />);
  await screen.findByText('Request a new link');
  expect(confirmPasswordReset).not.toHaveBeenCalled();
});

it('only redirects on a confirmed password update', async () => {
  (verifyPasswordResetCode as jest.Mock).mockResolvedValue('test@example.com');
  (confirmPasswordReset as jest.Mock).mockRejectedValueOnce({ code: 'auth/weak-password' }).mockResolvedValueOnce(undefined);
  render(<ResetPasswordPage />);
  fireEvent.change(await screen.findByLabelText('New password'), { target: { value: 'sample123' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'different' } });
  fireEvent.click(screen.getByText('Update password'));
  expect(confirmPasswordReset).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'sample123' } });
  fireEvent.click(screen.getByText('Update password'));
  await screen.findByText('Choose a stronger password.');
  expect(mockRouter.replace).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Update password'));
  await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/sign-in'));
  expect(confirmPasswordReset).toHaveBeenCalledWith(auth, 'sample', 'sample123');
});

it('uses authenticated status when Firestore reads fail and rejects unknown status', async () => {
  (getDocFromServer as jest.Mock).mockRejectedValue(new Error('Unavailable'));
  reply({ required: false, verified: true });
  reply({ required: true, verified: false });
  reply({});
  reply({ error: 'Unavailable' }, false);
  await expect(needsTwoFactor('example')).resolves.toBe(false);
  await expect(needsTwoFactor('example')).resolves.toBe(true);
  await expect(needsTwoFactor('example')).rejects.toThrow('Invalid two-factor status');
  await expect(needsTwoFactor('example')).rejects.toThrow('Unavailable');
});

it('does not accept another account’s verification', async () => {
  (getDocFromServer as jest.Mock).mockRejectedValue(new Error('Unavailable'));
  await expect(needsTwoFactor('other')).rejects.toMatchObject({ status: 401 });
  expect(emailRequest).not.toHaveBeenCalled();
});

it('does not require Admin credentials for a confirmed disabled factor', async () => {
  (getDocFromServer as jest.Mock).mockResolvedValue({ exists: () => true, data: () => ({ enabled: false }) });
  await expect(needsTwoFactor('example')).resolves.toBe(false);
  expect(emailRequest).not.toHaveBeenCalled();
});
