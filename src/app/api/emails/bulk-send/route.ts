import { shouldUseMailHub } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import bulkEmailService from '@/services/bulkEmailService';

export async function POST(request: NextRequest) {
  try {
    if (shouldUseMailHub() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const body = await request.json();
    const { recipients, subject, html, text, emailPurpose, variables, from, attachments } = body;
    if (shouldUseMailHub() && attachments?.length) {
      return NextResponse.json({ success: false, error: 'MailHub email does not support file attachments in BlizFlow.' }, { status: 422 });
    }

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Recipients array is required' },
        { status: 400 }
      );
    }

    if (!subject || !html) {
      return NextResponse.json(
        { success: false, error: 'Subject and HTML content are required' },
        { status: 400 }
      );
    }

    // Get from email - use provided email, or get from API settings, or use default
    let fromEmail = from;
    if (!fromEmail && !shouldUseMailHub()) {
      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const { db } = await import('@/firebase');
        const apiSettingsRef = doc(db, 'systemSettings', 'api');
        const apiSettingsDoc = await getDoc(apiSettingsRef);

        if (apiSettingsDoc.exists()) {
          const apiSettings = apiSettingsDoc.data();
          fromEmail = apiSettings.smtpUser || process.env.SMTP_USER || 'noreply@blizflow.online';
        } else {
          fromEmail = process.env.SMTP_USER || 'noreply@blizflow.online';
        }
      } catch (error) {
        console.warn('Could not load API settings, using default from email:', error);
        fromEmail = process.env.SMTP_USER || 'noreply@blizflow.online';
      }
    }

    const result = await bulkEmailService.sendBulkEmails(
      recipients,
      subject,
      html,
      text,
      emailPurpose || 'marketing',
      variables,
      fromEmail, // Pass from email to service
      attachments
    );

    if (result.success && result.sent === 0 && result.failed > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: result.errors?.[0]?.split(': ').slice(1).join(': ') || 'Failed to send email.'
        },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error sending bulk emails:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send bulk emails' },
      { status: 500 }
    );
  }
}

