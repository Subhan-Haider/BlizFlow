import { render } from '@testing-library/react';
import { onSnapshot } from 'firebase/firestore';
import AppearanceSync from './AppearanceSync';

let mockUid: string | undefined = 'example';
let mockGlobal: (settings: unknown) => void;
const mockStopGlobal = jest.fn();
jest.mock('@/firebase/auth/use-user', () => ({ useUser: () => ({ user: { uid: mockUid } }) }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), onSnapshot: jest.fn() }));
jest.mock('@/services/globalSettingsService', () => ({
  getCurrentSettings: () => ({}),
  subscribe: (callback: typeof mockGlobal) => {
    mockGlobal = callback;
    return mockStopGlobal;
  },
}));

test('reuses theme preferences across system changes and clears them on sign-out', () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = jest.fn().mockReturnValue(media);
  const stop = jest.fn();
  (onSnapshot as jest.Mock).mockReturnValue(stop);
  const view = render(<AppearanceSync />);
  const receive = (onSnapshot as jest.Mock).mock.calls[0][1];
  receive({ data: () => ({ theme: 'system', fontSize: 'large' }) });
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  const root = document.documentElement;
  expect(root).toHaveClass('dark', 'font-size-large');
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  mockGlobal({ appearance: { allowUserOverride: false, defaultTheme: 'light' } });
  expect(root).not.toHaveClass('dark');
  mockGlobal({ appearance: {} });
  expect(root).toHaveClass('dark');
  mockUid = undefined;
  view.rerender(<AppearanceSync />);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  expect(root).not.toHaveClass('dark');
  view.unmount();
  expect(mockStopGlobal).toHaveBeenCalledTimes(2);
});
