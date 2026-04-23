import { NextRequest, NextResponse } from 'next/server';

// Dynamically import nodemailer to handle cases where it's not installed
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  // nodemailer not installed - will use fallback
  nodemailer = null;
}

export async function POST(request: NextRequest) {
  let email: string = '';
  let otp: string = '';
  try {
    const body = await request.json();
    email = body.email || '';
    otp = body.otp || '';

    if (!email || !otp) {
      return NextResponse.json(
        { error: 'Email and OTP are required' },
        { status: 400 }
      );
    }

    // Check if nodemailer is installed
    if (!nodemailer) {
      console.warn('Nodemailer not installed. OTP will be logged to console.');
      console.log(`🔑 OTP for ${email}: ${otp}`);
      return NextResponse.json({
        success: false,
        message: 'Nodemailer not installed. Please run: npm install nodemailer @types/nodemailer',
        error: 'NODEMAILER_NOT_INSTALLED',
        // Always return OTP in response so user can see it on the page
        otp: otp,
      });
    }

    // Get SMTP configuration from environment variables
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER || 'pcsome6@gmail.com';
    const smtpPass = process.env.SMTP_PASS || '';
    const smtpSecure = process.env.SMTP_SECURE === 'true'; // For SSL/TLS (port 465)
    const smtpRequireTLS = process.env.SMTP_REQUIRE_TLS !== 'false'; // STARTTLS for port 587

    // If no SMTP password configured, log OTP for development
    if (!smtpPass) {
      console.warn('SMTP not configured. OTP will be logged to console.');
      console.log(`🔑 OTP for ${email}: ${otp}`);
      return NextResponse.json({
        success: false,
        message: 'SMTP not configured. Please add SMTP_PASS to .env.local file. See SMTP_SETUP.md for instructions.',
        error: 'SMTP_NOT_CONFIGURED',
        // Always return OTP in response so user can see it on the page
        otp: otp,
      });
    }

    // Create transporter with STARTTLS support
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure || smtpPort === 465, // true for SSL (port 465), false for STARTTLS (port 587)
      requireTLS: smtpRequireTLS && smtpPort === 587, // Enable STARTTLS for port 587
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      tls: {
        // Do not fail on invalid certificates
        rejectUnauthorized: false,
      },
    });

    // Verify SMTP connection (optional, but helpful for debugging)
    try {
      await transporter.verify();
    } catch (verifyError: any) {
      console.error('SMTP verification failed:', verifyError);
      return NextResponse.json(
        {
          success: false,
          error: 'SMTP connection failed. Please check your email settings.',
          message: verifyError.message || 'Could not connect to email server.',
        },
        { status: 500 }
      );
    }

    // Email content
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 30px;
              margin: 20px 0;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              text-align: center;
              letter-spacing: 8px;
              color: #3b82f6;
              background-color: #eff6ff;
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              font-size: 12px;
              color: #6b7280;
              text-align: center;
            }
            .warning {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 12px;
              margin: 20px 0;
              border-radius: 4px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Email Verification</h1>
            </div>
            
            <p>Hello,</p>
            
            <p>You've requested a verification code to verify your email address.</p>
            
            <p>Your verification code is:</p>
            
            <div class="otp-code">${otp}</div>
            
            <div class="warning">
              <strong>⚠️ Security Notice:</strong>
              <ul>
                <li>This code will expire in 10 minutes</li>
                <li>Never share this code with anyone</li>
                <li>If you didn't request this code, please ignore this email</li>
              </ul>
            </div>
            
            <p>Enter this code in the app to complete your verification.</p>
            
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} BlizFlow. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
Email Verification

You've requested a verification code to verify your email address.

Your verification code is: ${otp}

This code will expire in 10 minutes.
Never share this code with anyone.

Enter this code in the app to complete your verification.

If you didn't request this code, please ignore this email.

---
This is an automated message. Please do not reply to this email.
© ${new Date().getFullYear()} BlizFlow. All rights reserved.
    `;

    // Send email
    const mailOptions = {
      from: `"BlizFlow" <${smtpUser}>`,
      to: email,
      subject: 'Your Verification Code',
      html: htmlContent,
      text: textContent,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('OTP email sent successfully:', info.messageId);
    console.log('Email sent to:', email);

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      messageId: info.messageId,
    });
  } catch (error: any) {
    console.error('Error sending OTP:', error);
    const errorEmail = email || 'unknown';
    const errorOtp = otp || 'unknown';
    console.log(`🔑 OTP for ${errorEmail} (email failed): ${errorOtp}`);

    let errorMessage = 'Failed to send OTP';
    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Please check your SMTP credentials.';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Could not connect to email server. Please check SMTP settings.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    // Return OTP in response so user can see it on the page if email fails
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        code: error.code,
        otp: errorOtp, // Always return OTP so user can see it
        message: 'Email sending failed. OTP is shown below.',
      },
      { status: 500 }
    );
  }
}

