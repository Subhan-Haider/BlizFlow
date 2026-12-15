import { auth } from '@/firebase';

export async function uploadInvoiceLogo(file: File): Promise<string> {
  if (!auth.currentUser) await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to upload a logo.');

  const upload = async (forceRefresh: boolean) => {
    const token = await user.getIdToken(forceRefresh);
    if (!token || auth.currentUser !== user) {
      throw new Error('Your session changed. Please select the logo again.');
    }
    return fetch('/api/storage/invoice-logos', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' },
      body: file,
    });
  };

  let response = await upload(false);
  if (response.status === 401) response = await upload(true);
  if (response.status === 401) {
    throw new Error('Your session could not be verified. Sign out and sign back in to upload a logo.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.url !== 'string') {
    throw new Error(data?.error || 'Could not upload the logo to server storage.');
  }
  return data.url;
}
