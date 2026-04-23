import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import sendGridService from '@/services/sendGridService';

export async function POST(req: NextRequest) {
    try {
        // Check if Firebase Admin is initialized
        if (!adminDb) {
            return NextResponse.json(
                { success: false, error: 'Server configuration error' },
                { status: 500 }
            );
        }

        const { toUserId, senderName, messagePreview, type = 'user' } = await req.json();

        if (!messagePreview || !senderName) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        const apiKey = process.env.SENDGRID_API_KEY;
        if (apiKey) {
            sendGridService.initialize(apiKey);
        } else {
            console.warn("SENDGRID_API_KEY not found. Mocking email send.");
            return NextResponse.json({ success: true, mocked: true });
        }

        let recipients: string[] = [];

        if (type === 'admin') {
            // Fetch all Super Admins
            const adminsSnapshot = await adminDb.collection('users')
                .where('role', '==', 'super_admin')
                .get();

            recipients = adminsSnapshot.docs
                .map(doc => doc.data().email)
                .filter(email => !!email);

            // Fallback to default admin list if none found in DB
            if (recipients.length === 0) {
                recipients = ['setupg98@gmail.com', 'info@santabox.shop'];
            }
        } else {
            // Fetch Specific User
            if (!toUserId) {
                return NextResponse.json({ error: 'toUserId required for user notification' }, { status: 400 });
            }
            const userDoc = await adminDb.collection('users').doc(toUserId).get();
            if (userDoc.exists && userDoc.data()?.email) {
                recipients = [userDoc.data()?.email];
            } else {
                return NextResponse.json({ error: 'User email not found' }, { status: 404 });
            }
        }

        if (recipients.length === 0) {
            return NextResponse.json({ success: false, message: 'No recipients found' });
        }

        const subject = type === 'admin'
            ? `🚨 New Support Request from ${senderName}`
            : `💬 Update on your support chat with ${senderName}`;

        const supportLink = type === 'admin' ? 'https://blizflow.online/admin/support' : 'https://blizflow.online/help-center';

        const result = await sendGridService.sendEmail({
            to: recipients,
            from: 'BlizFlow <noreply@blizflow.online>',
            subject,
            html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; line-height: 1.6;">
                <h2 style="color: #0070f3;">${type === 'admin' ? 'Support Attention Required' : 'Support Message Received'}</h2>
                <p><strong>${senderName}</strong> sent a new message:</p>
                <div style="background: #f4f7f6; padding: 20px; border-radius: 8px; border-left: 4px solid #0070f3; margin: 20px 0;">
                    <em>"${messagePreview}"</em>
                </div>
                <p style="margin-top: 30px;">
                    <a href="${supportLink}" style="background: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                        View Conversation
                    </a>
                </p>
                <p style="margin-top: 40px; font-size: 12px; color: #888; border-top: 1px solid #eee; padding-top: 20px;">
                    This is an automated notification from BlizFlow Support System.
                </p>
            </div>
            `
        });

        if (result.success) {
            return NextResponse.json({ success: true, count: recipients.length });
        } else {
            return NextResponse.json({ error: result.error }, { status: 500 });
        }

    } catch (error: any) {
        console.error('Notification error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
