import { auth } from '@/firebase';

export async function emailRequest(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await auth?.currentUser?.getIdToken();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  return fetch(path, { ...init, headers });
}
