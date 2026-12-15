import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { verifySignedInRequest } from '@/lib/verify-request';
import { invoiceLogoDirectory, MAX_INVOICE_LOGO_BYTES } from './storage';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const authorized = await verifySignedInRequest(request);
  if (authorized === null) {
    return NextResponse.json({ error: 'Logo upload authentication is unavailable.' }, { status: 503 });
  }
  if (!authorized) {
    return NextResponse.json({ error: 'Sign in to upload a logo.' }, { status: 401 });
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return NextResponse.json({ error: 'Select a logo to upload.' }, { status: 400 });
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_INVOICE_LOGO_BYTES) {
        await reader.cancel();
        return NextResponse.json({ error: 'Choose an image under 10 MB.' }, { status: 413 });
      }
      chunks.push(value);
    }
  } catch {
    return NextResponse.json({ error: 'Could not read the upload.' }, { status: 400 });
  }

  let logo: Buffer;
  try {
    const image = sharp(Buffer.concat(chunks), { limitInputPixels: 20_000_000 });
    const { format } = await image.metadata();
    if (!format || !['png', 'jpeg', 'webp', 'gif'].includes(format)) {
      return NextResponse.json({ error: 'Choose a PNG, JPEG, WebP, or GIF image.' }, { status: 415 });
    }
    logo = await image.rotate().resize(400, 200, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer();
  } catch {
    return NextResponse.json({ error: 'The logo could not be read as a supported image.' }, { status: 415 });
  }

  try {
    const id = randomUUID();
    const directory = invoiceLogoDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, id + '.webp'), logo, { flag: 'wx' });
    return NextResponse.json({ url: '/api/storage/invoice-logos/' + id });
  } catch {
    return NextResponse.json({ error: 'Could not save the logo to server storage.' }, { status: 500 });
  }
}
