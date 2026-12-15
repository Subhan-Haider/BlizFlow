import { fireEvent, render, screen } from '@testing-library/react';
import { getDoc, setDoc } from 'firebase/firestore';
import { FirstInvoiceGuide } from './FirstInvoiceGuide';
import { ProductPreview } from './ProductPreview';

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => 'company'),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

test('saves the business before offering client setup', async () => {
  (getDoc as jest.Mock).mockResolvedValue({ data: () => undefined });
  render(<FirstInvoiceGuide uid="owner" hasClient={false} />);
  fireEvent.change(await screen.findByLabelText('Business name'), { target: { value: ' Studio ' } });
  fireEvent.change(screen.getByLabelText(/Business email/), { target: { value: 'studio@example.org' } });
  fireEvent.click(screen.getByText('Save business and continue'));
  expect((await screen.findByRole('link')).getAttribute('href')).toBe('/clients?setup=first');
  expect(setDoc).toHaveBeenCalledWith('company', expect.objectContaining({
    companyName: 'Studio', companyEmail: 'studio@example.org',
  }), { merge: true });
});

test('resumes with the saved client after hiding the guide', async () => {
  (getDoc as jest.Mock).mockResolvedValue({ data: () => ({ companyName: 'Studio' }) });
  const guide = <FirstInvoiceGuide uid="owner" hasClient clientId="A+B" />;
  const { unmount } = render(guide);
  fireEvent.click(await screen.findByText('Hide guide'));
  unmount();
  render(guide);
  fireEvent.click(await screen.findByText('Resume setup'));
  expect(screen.getByRole('link').getAttribute('href')).toBe('/invoices/new?setup=first&client=A%2BB');
});

test('opens on the dashboard and switches between product screenshots', () => {
  render(<ProductPreview />);
  for (const name of ['Dashboard', 'Invoice', 'Point of sale']) {
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByRole('button', { name: 'Enlarge ' + name + ' screenshot' })).toBeTruthy();
  }
});
