import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDoc, setDoc } from 'firebase/firestore';
import { redirect } from 'next/navigation';
import LegacyProfile from '../../profile/page';
import LegacyPermissions from '../../profile/permissions/page';
import ProfilePage from './page';

const mockUser = {
  uid: 'sample', displayName: 'Avery', email: 'avery@example.org',
  emailVerified: true, metadata: { creationTime: '2024-06-01' },
};
jest.mock('next/navigation', () => ({ redirect: jest.fn(), useRouter: () => mockRouter }));
const mockRouter = { push: jest.fn() };
jest.mock('@/firebase/auth/use-user', () => ({ useUser: () => ({ user: mockUser, loading: false }) }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(() => 'profile'), getDoc: jest.fn(), setDoc: jest.fn() }));
jest.mock('firebase/auth', () => ({ updateProfile: jest.fn() }));
jest.mock('@/services/accountDeletionService', () => ({ getAccountDeletionStatus: async () => null }));

test.each([LegacyProfile, LegacyPermissions])('redirects old account pages to settings', page => {
  page();
  expect(redirect).toHaveBeenCalledWith('/settings/profile');
});

test('saves a name change without editing removed profile fields', async () => {
  (getDoc as jest.Mock).mockResolvedValue({ data: () => ({ company: 'Studio' }) });
  render(<ProfilePage />);
  const name = await screen.findByDisplayValue('Avery');
  expect(screen.queryByLabelText(/^(Phone number|Company|Address|Bio)$/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  fireEvent.change(name, { target: { value: 'Alex' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(setDoc).toHaveBeenCalledWith('profile', expect.objectContaining({
    name: 'Alex',
  }), { merge: true }));
  for (const key of ['phone', 'company', 'address', 'bio']) {
    expect((setDoc as jest.Mock).mock.calls[0][1]).not.toHaveProperty(key);
  }
});
