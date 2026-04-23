import { NextRequest, NextResponse } from 'next/server';
import emailRoutingService from '@/services/emailRoutingService';

export async function GET(request: NextRequest) {
    try {
        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS;
        const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
        const smtpPort = process.env.SMTP_PORT || '587';
        const smtpFrom = process.env.SMTP_FROM || 'noreply@blizflow.online';

        const status = {
            smtpUser: smtpUser ? 'Set (starts with ' + smtpUser.substring(0, 3) + '...)' : 'Missing',
            smtpPass: smtpPass ? 'Set (length: ' + smtpPass.length + ')' : 'Missing',
            smtpHost,
            smtpPort,
            smtpFrom,
            nodeVersion: process.version,
        };

        return NextResponse.json({
            success: true,
            status
        });
    } catch (error: any) {
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 });
    }
}
