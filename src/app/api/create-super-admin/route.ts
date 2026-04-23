import { NextResponse } from 'next/server';
import DOMAIN_CONFIG from '@/config/domain';

const SUPER_ADMIN_EMAIL = 'info@santabox.shop';
const SUPER_ADMIN_PASSWORD = 'Syed@2023';

export async function POST() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
    // This is a client-side approach - we'll use a simpler method
    return NextResponse.json({
      success: false,
      message: 'Please use the web interface to create super admin',
      instructions: [
        `1. Go to ${baseUrl}/sign-up`,
        '2. Create account with email: info@santabox.shop',
        '3. Password: Syed@2023',
        `4. Then visit: ${baseUrl}/api/promote-super-admin`,
      ],
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

