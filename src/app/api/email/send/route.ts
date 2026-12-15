import { shouldUseMailHub } from '@/lib/mailhub';
import { verifySignedInRequest } from '@/lib/verify-request';
import { NextRequest, NextResponse } from 'next/server';
import emailRoutingService from '@/services/emailRoutingService';

/**
 * Generic email sending API route
 * Used by client-side services that need to send emails
 */
export async function POST(request: NextRequest) {
  try {
    if (shouldUseMailHub()) {
      const authorized = await verifySignedInRequest(request);
      if (authorized === null) {
        return NextResponse.json({ error: 'Email authentication is unavailable.' }, { status: 503 });
      }
      if (!authorized) {
        return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
      }
    }
    const body = await request.json();
    const { purpose, to, from, subject, html, text, attachments } = body;

    // Validate required fields
    if (!purpose || !to || !subject || !html) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: purpose, to, subject, html' },
        { status: 400 }
      );
    }

    // Send email via emailRoutingService (server-side)
    const result = await emailRoutingService.sendEmail(purpose, {
      to,
      from: from || process.env.SMTP_USER || 'noreply@blizflow.online',
      subject,
      html,
      text,
      attachments,
    });

    if (result.success) {
      // If email was skipped because SMTP isn't configured, return 200 with a skipped flag
      // so the client doesn't treat it as an error and crash unrelated operations.
      if (result.messageId === 'skipped-no-smtp') {
        return NextResponse.json({
          success: true,
          skipped: true,
          message: 'Email skipped - SMTP not configured. Add SMTP credentials in Admin Panel or .env.local.',
        });
      }

      return NextResponse.json({
        success: true,
        messageId: result.messageId,
        message: 'Email sent successfully',
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to send email' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error in email send API route:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send email' },
      { status: 500 }
    );
  }
}

