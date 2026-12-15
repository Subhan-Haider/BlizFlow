import { auth } from '@/firebase';
import { uploadInvoiceLogo } from './uploadInvoiceLogo';

const originalFetch = globalThis.fetch;
const getIdToken = jest.fn();
const logo = new File(['logo'], 'company.png', { type: 'image/png' });
const request = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  Object.assign(auth, { currentUser: { getIdToken }, authStateReady: jest.fn() });
  globalThis.fetch = request;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  Object.assign(auth, { currentUser: null });
});

test('retries a rejected session once and uploads the same file to server storage', async () => {
  getIdToken.mockResolvedValueOnce('old').mockResolvedValueOnce('fresh');
  request.mockResolvedValueOnce({ status: 401 }).mockResolvedValueOnce({
    status: 200, ok: true, json: async () => ({ url: '/api/storage/invoice-logos/sample' }),
  });
  await expect(uploadInvoiceLogo(logo)).resolves.toBe('/api/storage/invoice-logos/sample');
  expect(getIdToken.mock.calls).toEqual([[false], [true]]);
  expect(request).toHaveBeenLastCalledWith('/api/storage/invoice-logos', expect.objectContaining({
    body: logo, headers: expect.objectContaining({ Authorization: 'Bearer fresh' }),
  }));
});

test('does not upload when signed out', async () => {
  Object.assign(auth, { currentUser: null });
  await expect(uploadInvoiceLogo(logo)).rejects.toThrow('Sign in');
  expect(request).not.toHaveBeenCalled();
});

test('preserves server storage errors without retrying', async () => {
  getIdToken.mockResolvedValue('token');
  request.mockResolvedValue({ status: 500, ok: false, json: async () => ({ error: 'Storage unavailable' }) });
  await expect(uploadInvoiceLogo(logo)).rejects.toThrow('Storage unavailable');
  expect(request).toHaveBeenCalledTimes(1);
});
