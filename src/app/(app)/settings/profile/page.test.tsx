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

test('loads previous profile fields and merges edits without overwriting other account data', async () => {
  (getDoc as jest.Mock).mockResolvedValue({ data: () => ({
    phone: '555', company: 'Studio', address: 'Main Street', bio: 'Hello',
  }) });
  render(<ProfilePage />);
  expect(await screen.findByDisplayValue('Studio')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Bio'), { target: { value: 'Updated' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  await waitFor(() => expect(setDoc).toHaveBeenCalledWith('profile', expect.objectContaining({
    phone: '555', company: 'Studio', address: 'Main Street', bio: 'Updated',
  }), { merge: true }));
});
