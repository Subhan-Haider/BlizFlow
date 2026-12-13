import { auth } from '@/firebase';

export async function uploadInvoiceLogo(file: File): Promise<string> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Sign in to upload a logo.');

  const response = await fetch('/api/storage/invoice-logos', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' },
    body: file,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.url !== 'string') {
    throw new Error(data?.error || 'Could not upload the logo to server storage.');
  }
  return data.url;
}
