import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import superAdminService from '@/services/superAdminService';

export async function GET(request: NextRequest) {
    try {
        // Get user ID from authorization header
        const authHeader = request.headers.get('authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const token = authHeader.substring(7);

        // Verify the token and get user ID
        const { auth } = await import('firebase-admin');
        const decodedToken = await auth().verifyIdToken(token);
        const userId = decodedToken.uid;

        // Check if user is super admin
        const isAdmin = await superAdminService.isSuperAdmin(userId);
        if (!isAdmin) {
            return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
        }

        if (!adminDb) {
            throw new Error('Firebase Admin SDK not initialized');
        }

        // Fetch all users with credits
        const usersSnapshot = await adminDb.collection('users').get();

        const users = usersSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                userId: doc.id,
                email: data.email || 'No email',
                credits: data.credits || 0,
                currentPlan: data.currentPlan || 'free'
            };
        });

        // Sort by credits descending
        users.sort((a, b) => b.credits - a.credits);

        return NextResponse.json({ users });
    } catch (error: any) {
        console.error('Error fetching users:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch users' },
            { status: 500 }
        );
    }
}
