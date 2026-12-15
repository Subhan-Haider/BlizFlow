import { act, fireEvent, render, screen } from '@testing-library/react';
import { getDocs } from 'firebase/firestore';
import { GlobalSearch } from './GlobalSearch';

jest.mock('firebase/firestore', () => ({
  collection: (_db: unknown, _users: string, workspace: string, name: string) => [workspace, name],
  query: (ref: unknown) => ref,
  limit: jest.fn(),
  getDocs: jest.fn(async ([workspace, name]) => ({
    docs: name === 'clients' ? [{ id: '1', data: () => ({ name: 'Sample ' + workspace }) }] : [],
  })),
}));

async function search(value: string) {
  fireEvent.change(screen.getByLabelText('Search workspace'), { target: { value } });
  await act(async () => { jest.advanceTimersByTime(200); });
}

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => { jest.useRealTimers(); });

it('reuses a batch while typing, then refreshes after 15 seconds', async () => {
  render(<GlobalSearch workspaceId="one" />);
  await search('sa');
  await search('sam');
  await search('sample');
  expect(screen.getByText('Sample one')).toBeInTheDocument();
  expect(getDocs).toHaveBeenCalledTimes(5);
  jest.advanceTimersByTime(15000);
  await search('sample o');
  expect(getDocs).toHaveBeenCalledTimes(10);
});

it('isolates workspaces and clears cached results on close', async () => {
  const view = render(<GlobalSearch workspaceId="one" />);
  await search('sam');
  view.rerender(<GlobalSearch workspaceId="two" />);
  await search('samp');
  expect(screen.queryByText('Sample one')).toBeNull();
  expect(screen.getByText('Sample two')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Clear search'));
  await search('sam');
  expect(getDocs).toHaveBeenCalledTimes(15);
});

it('shows one settings destination for general and profile searches', async () => {
  render(<GlobalSearch workspaceId="one" />);
  await search('settings');
  expect(screen.getAllByText('Profile')).toHaveLength(1);
  expect(screen.queryByText('Security')).toBeNull();
  await search('profile settings');
  expect(screen.getAllByText('Profile')).toHaveLength(1);
  await search('security settings');
  expect(screen.getByText('Security')).toBeInTheDocument();
});
