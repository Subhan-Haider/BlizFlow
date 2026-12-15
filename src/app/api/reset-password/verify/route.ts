import { NextResponse } from 'next/server';

// Older clients must request a new Firebase link instead of reporting a false success.
export async function POST() {
  return NextResponse.json({ error: 'This reset link has expired. Request a new link.' }, { status: 410 });
}
