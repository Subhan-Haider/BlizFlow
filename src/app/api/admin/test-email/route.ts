import { renderPlainTextEmail } from '@/lib/utils/premium-email';
import { isMailHubConfigured, sendMailHubEmail } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const smtpConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'pcsome6@gmail.com',
    pass: process.env.SMTP_PASS || '',
  },
};

export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const { to, subject, body } = await request.json();

    if (!to || !subject || !body) {
      return NextResponse.json(
        { error: 'To, subject, and body are required' },
        { status: 400 }
      );
    }



    // Send email
    const mailOptions = {
      from: process.env.SMTP_USER || 'info@santabox.shop',
      to,
      subject,
      text: body,
      html: renderPlainTextEmail(subject, body),
    };

    if (isMailHubConfigured()) {
      await sendMailHubEmail(mailOptions);
    } else {
      await nodemailer.createTransport(smtpConfig).sendMail(mailOptions);
    }

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully',
    });
  } catch (error: any) {
    console.error('Email sending error:', error);
    return NextResponse.json(
      { error: 'Failed to send test email', details: error.message },
      { status: 500 }
    );
  }
}

