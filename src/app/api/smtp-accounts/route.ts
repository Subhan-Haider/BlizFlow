import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuthToken } from '@/lib/api-auth';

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

interface SMTPAccount {
  id?: string;
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean;
  requireTLS: boolean;
  enabled: boolean;
  dailyLimit: number;
  currentCount: number;
  lastResetDate: string;
  priority: number;
}

// GET - Get all SMTP accounts
export async function GET(request: NextRequest) {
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

    if (!adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const snapshot = await adminDb.collection('smtpAccounts').get();
    const accounts = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({ success: true, accounts });
  } catch (error: any) {
    console.error('Error getting SMTP accounts:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// POST - Create new SMTP account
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

    if (!adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const account = await request.json();
    const { name, host, port, username, password, secure, requireTLS, enabled, dailyLimit, priority } = account;

    if (!name || !host || !port || !username || !password) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    const accountData = {
      name,
      host,
      port: Number(port),
      username,
      password,
      secure: secure || false,
      requireTLS: requireTLS !== false,
      enabled: enabled !== false,
      dailyLimit: Number(dailyLimit) || 500,
      priority: Number(priority) || 1,
      currentCount: 0,
      lastResetDate: today,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const newDocRef = adminDb.collection('smtpAccounts').doc();
    await newDocRef.set(accountData);

    return NextResponse.json({
      success: true,
      accountId: newDocRef.id,
    });
  } catch (error: any) {
    console.error('Error creating SMTP account:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// PUT - Update SMTP account
export async function PUT(request: NextRequest) {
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

    if (!adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const { id, ...updates } = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Account ID is required' },
        { status: 400 }
      );
    }

    const accountRef = adminDb.collection('smtpAccounts').doc(id);
    await accountRef.update({
      ...updates,
      updatedAt: new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating SMTP account:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Delete SMTP account
export async function DELETE(request: NextRequest) {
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

    if (!adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Account ID is required' },
        { status: 400 }
      );
    }

    await adminDb.collection('smtpAccounts').doc(id).delete();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting SMTP account:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
