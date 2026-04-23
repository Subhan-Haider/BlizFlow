import { NextResponse } from 'next/server';

// This requires Firebase Admin SDK
// For now, we'll provide instructions

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email') || 'info@santabox.shop';

  return NextResponse.json({
    success: false,
    message: 'Please create super admin manually',
    instructions: [
      'Option 1: Sign up with super admin email',
      '1. Go to /sign-up',
      `2. Email: ${email}`,
      '3. Password: Syed@2023',
      '4. After signup, the account will be auto-promoted',
      '',
      'Option 2: Use Firebase Console',
      '1. Go to Firebase Console → Authentication',
      '2. Add user manually',
      `3. Email: ${email}`,
      '4. Password: Syed@2023',
      '5. Then sign in with these credentials',
    ],
  });
}
