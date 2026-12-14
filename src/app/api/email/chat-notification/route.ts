import { DOMAIN_CONFIG } from '@/config/domain';
import { emailStyles, escapeEmailText, renderPremiumEmail } from '@/lib/utils/premium-email';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuthToken } from '@/lib/api-auth';
import { allowPublicMailRequest, sendMailHubEmail } from '@/lib/mailhub';

export async function POST(req: NextRequest) {
    try {
        // Check if Firebase Admin is initialized
        if (!adminDb) {
            return NextResponse.json(
                { success: false, error: 'Server configuration error' },
                { status: 500 }
            );
        }

        const requesterId = await verifyAuthToken(req);
        if (!requesterId) {
            return NextResponse.json({ error: 'Sign in to send a notification' }, { status: 401 });
        }

        const { toUserId, senderName, messagePreview, type = 'user' } = await req.json();
        if (typeof messagePreview !== 'string' || !messagePreview.trim() ||
            typeof senderName !== 'string' || !senderName.trim() || !['user', 'admin'].includes(type)) {
            return NextResponse.json({ error: 'Invalid notification details' }, { status: 400 });
        }

        if (type === 'user') {
            const requester = (await adminDb.collection('users').doc(requesterId).get()).data();
            if (requester?.isSuperAdmin !== true && requester?.role !== 'super_admin') {
                return NextResponse.json({ error: 'Super admin access required' }, { status: 403 });
            }
        }
        if (!allowPublicMailRequest('chat-notification', requesterId)) {
            return NextResponse.json({ error: 'Too many email requests. Try again later.' }, { status: 429 });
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

        } else {
            // Fetch Specific User
            if (typeof toUserId !== 'string' || !toUserId.trim() || toUserId.includes('/')) {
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
            return NextResponse.json({ success: false, error: 'No recipients found' }, { status: 404 });
        }

        const subject = type === 'admin'
            ? `🚨 New Support Request from ${senderName}`
            : `💬 Update on your support chat with ${senderName}`;

        const supportLink = type === 'admin' ? `${DOMAIN_CONFIG.BASE_URL}/admin/support` : `${DOMAIN_CONFIG.BASE_URL}/help-center`;

        await sendMailHubEmail({
            to: recipients,
            subject,
            html: renderPremiumEmail(`
                <h2 style="${emailStyles.heading}">${type === "admin" ? "Support Attention Required" : "Support Message Received"}</h2>
                <p><strong>${escapeEmailText(senderName)}</strong> sent a new message:</p>
                <div style="${emailStyles.panel}">${escapeEmailText(messagePreview)}</div>
                <p><a href="${escapeEmailText(supportLink)}" style="${emailStyles.button}">View Conversation</a></p>
                <p style="${emailStyles.footer}">This is an automated notification from BlizFlow Support System.</p>
              `)
        });

        return NextResponse.json({ success: true, count: recipients.length });
    } catch (error) {
        console.error('Notification error:', error);
        return NextResponse.json({ error: 'Could not send support notification' }, { status: 502 });
    }
}
