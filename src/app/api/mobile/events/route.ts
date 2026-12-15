import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuthToken } from '@/lib/api-auth';
import { POST as verifySession } from '@/app/api/auth/two-factor/route';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const db = adminDb;
  const uid = await verifyAuthToken(request);
  if (!uid || !db) return new Response(null, { status: 401 });

  const verification = await verifySession(new NextRequest(request.url, {
    method: 'POST',
    headers: {
      authorization: request.headers.get('authorization') || '',
      cookie: request.headers.get('cookie') || '',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ action: 'status' }),
  }));
  if (!verification.ok || !(await verification.json()).verified) {
    return new Response(null, { status: 403 });
  }

  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const cleanup: Array<() => void> = [];
      const send = (message: string) => {
        if (!closed) controller.enqueue(encoder.encode(message + '\n\n'));
      };
      stop = () => {
        if (closed) return;
        closed = true;
        cleanup.forEach(dispose => dispose());
        request.signal.removeEventListener('abort', stop);
        try { controller.close(); } catch { /* Client already disconnected. */ }
      };
      if (request.signal.aborted) return stop();
      request.signal.addEventListener('abort', stop);
      const heartbeat = setInterval(() => send(': connected'), 20000);
      const expiry = setTimeout(stop, 240000);
      cleanup.push(() => clearInterval(heartbeat), () => clearTimeout(expiry));
      const queries = [
        db.collection('orders').where('ownerId', '==', uid).limit(100),
        db.collection('users').doc(uid).collection('invoices').orderBy('createdAt', 'desc').limit(50),
      ];
      for (const query of queries) {
        let initial = true;
        cleanup.push(query.onSnapshot(snapshot => {
          if (!initial && snapshot.docChanges().length) send('data: refresh');
          initial = false;
        }, stop));
      }
      send(': ready');
    },
    cancel() { stop(); },
  });
  return new Response(stream, { headers: {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
  } });
}
