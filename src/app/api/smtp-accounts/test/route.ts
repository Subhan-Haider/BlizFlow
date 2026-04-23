import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthToken } from '@/lib/api-auth';
import { adminDb } from '@/lib/firebase-admin';

// Helper function to check if user is super admin
async function isSuperAdmin(userId: string): Promise<boolean> {
  try {
    if (!adminDb) return false;

    const userDoc = await adminDb.collection('users').doc(userId).get();

    if (!userDoc.exists) return false;

    const userData = userDoc.data();
    return userData?.isSuperAdmin === true || userData?.role === 'super_admin';
  } catch (error) {
    console.error('Error checking super admin status:', error);
    return false;
  }
}

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

// POST - Test SMTP account connection
export async function POST(request: NextRequest) {
  try {
    // Verify authentication and super admin status
    const userId = await verifyAuthToken(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const isAdmin = await isSuperAdmin(userId);
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Super admin access required' },
        { status: 403 }
      );
    }

    if (!nodemailer) {
      return NextResponse.json(
        { success: false, error: 'nodemailer not installed. Run: npm install nodemailer' },
        { status: 500 }
      );
    }

    const account = await request.json();
    const { host, port, username, password, secure, requireTLS } = account;

    if (!host || !port || !username || !password) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: secure || false,
      requireTLS: requireTLS !== false,
      auth: {
        user: username,
        pass: password,
      },
    });

    // Test connection
    await transporter.verify();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('SMTP test error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to SMTP server' },
      { status: 500 }
    );
  }
}
