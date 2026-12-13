import { renderPlainTextEmail } from '@/lib/utils/premium-email';
import { isMailHubConfigured } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import emailRoutingService from '@/services/emailRoutingService';

export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const body = await request.json();
    const { to, subject, message } = body;

    if (!to || !subject || !message) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: to, subject, message' },
        { status: 400 }
      );
    }

    console.log('🧪 Testing SMTP with:', { to, subject, message: message.substring(0, 50) + '...' });

    const testDetails = `Time: ${new Date().toLocaleString()}
To: ${to}
Subject: ${subject}

Message:
${message}`;
    const result = await emailRoutingService.sendEmail('systemAlerts', {
      to,
      from: process.env.SMTP_USER || 'test@blizflow.online',
      subject: `[SMTP TEST] ${subject}`,
      html: renderPlainTextEmail("SMTP Test Email", testDetails),
      text: testDetails,
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'SMTP test email sent successfully!',
        messageId: result.messageId
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

  } catch (error: any) {
    console.error('SMTP test error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'SMTP test failed' },
      { status: 500 }
    );
  }
}
