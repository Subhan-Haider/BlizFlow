import { NextRequest, NextResponse } from 'next/server';
import emailRoutingService from '@/services/emailRoutingService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, subject, message } = body;

    if (!to || !subject || !message) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: to, subject, message' },
        { status: 400 }
      );
    }

    console.log('🧪 Testing SMTP with:', { to, subject, message: message.substring(0, 50) + '...' });

    const result = await emailRoutingService.sendEmail('systemAlerts', {
      to,
      from: process.env.SMTP_USER || 'test@blizflow.online',
      subject: `[SMTP TEST] ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">SMTP Test Email</h2>
          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>Test Details:</h3>
            <ul>
              <li><strong>Time:</strong> ${new Date().toLocaleString()}</li>
              <li><strong>To:</strong> ${to}</li>
              <li><strong>Subject:</strong> ${subject}</li>
            </ul>
          </div>
          <div style="background: #ecfdf5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
            <h3 style="color: #059669; margin-top: 0;">Message:</h3>
            <p style="margin-bottom: 0;">${message.replace(/\n/g, '<br>')}</p>
          </div>
          <p style="color: #6b7280; font-size: 14px;">
            This is a test email from BizFlow SMTP configuration.
          </p>
        </div>
      `,
      text: `SMTP Test\n\nTime: ${new Date().toLocaleString()}\nTo: ${to}\nSubject: ${subject}\n\nMessage:\n${message}`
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
