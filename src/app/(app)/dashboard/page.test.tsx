import { render, screen } from '@testing-library/react';
import DashboardPage from './page';

jest.mock('@/firebase/auth/use-user', () => ({ useUser: () => ({ user: { uid: 'owner' } }) }));
jest.mock('@/firebase/auth/workspace-account', () => ({ useWorkspaceAccount: () => ({ role: 'customer', storeId: 'shop', loading: false }) }));
jest.mock('@/firebase/firestore/use-collection', () => ({ useCollection: () => ({ data: [] }) }));
jest.mock('@/components/dashboard/simple-chart', () => ({ SimpleChart: () => null }));
jest.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => path,
  onSnapshot: (path: string, _options: unknown, next: Function) => {
    const invoices = path === 'users/owner/invoices';
    const docs = Array.from({ length: invoices ? 23 : 61 }, (_, i) => ({
      id: String(i),
      data: () => invoices ? {
        clientId: '60', clientName: 'Customer ' + i,
        ...(i > 0 && { createdAt: { toMillis: () => Date.UTC(2020, 0, 1 + i) } }),
        issueDate: '2020-01-01T00:00:00Z',
        status: i === 1 ? 'sent' : i === 2 ? 'overdue' : 'paid',
        total: i === 1 ? 37 : 10,
      } : { email: i + '@example.com' },
    }));
    next({ docs, metadata: { fromCache: true } });
    next({ docChanges: () => [], metadata: { fromCache: false } });
    return () => {};
  },
}));

it('counts every record while displaying only the 20 most recent invoices', () => {
  render(<DashboardPage />);
  expect(screen.queryByText(/Showing cached data/)).toBeNull();
  expect(screen.getByText('23')).toBeInTheDocument();
  expect(screen.getByText('61')).toBeInTheDocument();
  expect(screen.getByText('$37.00')).toBeInTheDocument();
  expect(screen.getByText('$210.00')).toBeInTheDocument();
  expect(screen.getByText('$10.00 overdue')).toBeInTheDocument();
  expect(screen.getAllByText('60@example.com')).toHaveLength(20);
  expect(screen.getByText('Customer 22')).toBeInTheDocument();
  expect(screen.queryByText('Customer 1')).toBeNull();
});
