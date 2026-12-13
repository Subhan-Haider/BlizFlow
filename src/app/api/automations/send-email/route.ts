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
    const { userId, to, subject, body: emailBody, source } = body;

    if (!to || !subject || !emailBody) {
      return NextResponse.json(
        { error: 'Missing required fields: to, subject, body' },
        { status: 400 }
      );
    }

    // Send email using email routing service
    // emailRoutingService.sendEmail expects: (purpose: EmailPurpose, options: EmailOptions)
    // Use 'notifications' as the purpose for automation emails
    const result = await emailRoutingService.sendEmail(
      'notifications' as any, // Use notifications purpose for automation emails
      {
        to,
        from: process.env.SMTP_USER || 'noreply@blizflow.online',
        subject,
        html: emailBody,
        text: emailBody.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      }
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send email' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, messageId: result.messageId });
  } catch (error: any) {
    console.error('Error sending automation email:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send email' },
      { status: 500 }
    );
  }
}

