import { DOMAIN_CONFIG } from '@/config/domain';
import { emailStyles, escapeEmailText, renderPremiumEmail } from '@/lib/utils/premium-email';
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

        const supportLink = type === 'admin' ? `${DOMAIN_CONFIG.BASE_URL}/admin/support` : `${DOMAIN_CONFIG.BASE_URL}/help-center`;

        const result = await sendGridService.sendEmail({
            to: recipients,
            from: 'BlizFlow <noreply@blizflow.online>',
            subject,
            html: renderPremiumEmail(`
                <h2 style="${emailStyles.heading}">${type === "admin" ? "Support Attention Required" : "Support Message Received"}</h2>
                <p><strong>${escapeEmailText(senderName)}</strong> sent a new message:</p>
                <div style="${emailStyles.panel}">${escapeEmailText(messagePreview)}</div>
                <p><a href="${escapeEmailText(supportLink)}" style="${emailStyles.button}">View Conversation</a></p>
                <p style="${emailStyles.footer}">This is an automated notification from BlizFlow Support System.</p>
              `)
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
