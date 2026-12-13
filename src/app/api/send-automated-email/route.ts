import { isMailHubConfigured } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import emailAutomationService from '@/services/emailAutomationService';
import emailRoutingService from '@/services/emailRoutingService';

export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const body = await request.json();
    const { trigger, recipientEmail, variables = {} } = body;

    if (!trigger || !recipientEmail) {
      return NextResponse.json(
        { success: false, error: 'Trigger and recipient email are required' },
        { status: 400 }
      );
    }

    // Trigger the email automation
    const result = await emailAutomationService.triggerEmail(
      trigger as any,
      recipientEmail,
      variables
    );

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to send email' },
        { status: 400 }
      );
    }

    // Get the queued email and send it immediately
    // The email routing service will handle the actual sending
    const queueResult = await emailAutomationService.queueEmail({
      to: recipientEmail,
      subject: variables.subject || 'Email from BlizFlow',
      html: variables.html || '<p>Hello from BlizFlow</p>',
      text: variables.text || 'Hello from BlizFlow',
      trigger: trigger as any,
      scheduledFor: new Date(),
    });

    // Determine email purpose for routing based on trigger
    const getEmailPurpose = (trigger: string): string => {
      // Marketing & Promotions
      if (trigger === 'marketing_email' || trigger === 'newsletter' || trigger === 'review_request') return 'marketing';
      if (trigger === 'promo_code_created' || trigger === 'promo_code_used') return 'promoCodes';

      // Subscriptions
      if (trigger.includes('subscription') || trigger === 'trial_ending' || trigger === 'renewal_reminder' || trigger === 'expiration_warning') return 'subscriptionEmails';

      // Invoices & Payments
      if (trigger.includes('invoice') || trigger.includes('payment') || trigger === 'refund_issued') return 'invoiceSending';

      // Orders
      if (trigger.includes('order') || trigger === 'abandoned_cart') return 'notifications';

      // Support
      if (trigger.includes('support') || trigger.includes('ticket')) return 'notifications';

      // Security & Account
      if (trigger === 'password_reset' || trigger === 'otp_verification') return 'passwordReset';
      if (trigger === 'security_alert' || trigger === 'account_suspended' || trigger === 'account_reactivated') return 'systemAlerts';

      // Admin & Staff
      if (trigger === 'admin_created' || trigger === 'staff_invitation') return 'adminInvitation';

      // Alerts & Notifications
      if (trigger === 'low_stock_alert' || trigger === 'maintenance_notification' || trigger === 'contract_expiring') return 'systemAlerts';

      // Default
      return 'notifications';
    };

    const emailPurpose = getEmailPurpose(trigger);

    const sendResult = await emailRoutingService.sendEmail(
      emailPurpose as any,
      {
        to: recipientEmail,
        from: variables.from || process.env.SMTP_USER || 'noreply@blizflow.online',
        subject: variables.subject || 'Email from BlizFlow',
        html: variables.html || '<p>Hello from BlizFlow</p>',
        text: variables.text || 'Hello from BlizFlow',
      }
    );

    return NextResponse.json({
      success: sendResult.success,
      messageId: sendResult.messageId,
      error: sendResult.error,
    });
  } catch (error: any) {
    console.error('Error sending automated email:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send email' },
      { status: 500 }
    );
  }
}

