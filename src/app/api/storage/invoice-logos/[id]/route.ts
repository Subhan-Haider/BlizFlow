import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { invoiceLogoDirectory } from '../storage';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) {
    return new Response(null, { status: 404 });
  }

  try {
    const logo = await readFile(join(invoiceLogoDirectory(), id + '.webp'));
    return new Response(new Uint8Array(logo), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    return new Response(null, { status: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 500 });
  }
}
