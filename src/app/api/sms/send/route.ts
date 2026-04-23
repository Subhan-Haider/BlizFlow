import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

/**
 * API Route to send SMS messages
 * Supports Twilio, AWS SNS, or other SMS providers
 */
export async function POST(request: NextRequest) {
  try {
    const { to, message } = await request.json();

    if (!to || !message) {
      return NextResponse.json(
        { success: false, message: 'Phone number and message are required' },
        { status: 400 }
      );
    }

    // Get SMS settings from Firestore
    let smsConfig: any = null;
    try {
      const apiSettingsRef = doc(db, 'systemSettings', 'api');
      const apiSettingsDoc = await getDoc(apiSettingsRef);
      
      if (apiSettingsDoc.exists()) {
        const apiSettings = apiSettingsDoc.data();
        smsConfig = {
          provider: apiSettings.smsProvider || 'twilio',
          twilioAccountSid: apiSettings.twilioAccountSid,
          twilioAuthToken: apiSettings.twilioAuthToken,
          twilioPhoneNumber: apiSettings.twilioPhoneNumber,
          awsAccessKeyId: apiSettings.awsAccessKeyId,
          awsSecretAccessKey: apiSettings.awsSecretAccessKey,
          awsRegion: apiSettings.awsRegion,
        };
      }
    } catch (error) {
      console.warn('Could not load SMS settings from Firestore:', error);
    }

    // Fallback to environment variables
    if (!smsConfig?.twilioAccountSid && !smsConfig?.awsAccessKeyId) {
      smsConfig = {
        provider: process.env.SMS_PROVIDER || 'twilio',
        twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
        twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
        twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER,
        awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
        awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        awsRegion: process.env.AWS_REGION,
      };
    }

    let smsSent = false;

    // Try Twilio first (optional dependency)
    if (smsConfig.provider === 'twilio' && smsConfig.twilioAccountSid && smsConfig.twilioAuthToken) {
      try {
        // Dynamic require to avoid build-time errors if twilio is not installed
        let twilio: any;
        try {
          twilio = require('twilio');
        } catch (e) {
          console.warn('Twilio package not installed');
          throw new Error('Twilio package not installed');
        }
        const client = twilio(smsConfig.twilioAccountSid, smsConfig.twilioAuthToken);
        
        const result = await client.messages.create({
          body: message,
          from: smsConfig.twilioPhoneNumber || process.env.TWILIO_PHONE_NUMBER,
          to: to,
        });

        if (result.sid) {
          smsSent = true;
        }
      } catch (twilioError: any) {
        console.warn('Twilio failed:', twilioError.message || twilioError);
      }
    }

    // Try AWS SNS (optional dependency)
    if (!smsSent && smsConfig.provider === 'aws' && smsConfig.awsAccessKeyId && smsConfig.awsSecretAccessKey) {
      try {
        // Dynamic require to avoid build-time errors if aws-sdk is not installed
        let AWS: any;
        try {
          AWS = require('aws-sdk');
        } catch (e) {
          console.warn('AWS SDK package not installed');
          throw new Error('AWS SDK package not installed');
        }
        const sns = new AWS.SNS({
          accessKeyId: smsConfig.awsAccessKeyId,
          secretAccessKey: smsConfig.awsSecretAccessKey,
          region: smsConfig.awsRegion || 'us-east-1',
        });

        const result = await sns.publish({
          Message: message,
          PhoneNumber: to,
        }).promise();

        if (result.MessageId) {
          smsSent = true;
        }
      } catch (awsError: any) {
        console.warn('AWS SNS failed:', awsError.message || awsError);
      }
    }

    if (!smsSent) {
      return NextResponse.json(
        { success: false, message: 'SMS service not configured. Please configure Twilio or AWS SNS in Admin > API Settings.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'SMS sent successfully',
    });
  } catch (error: any) {
    console.error('Error in SMS send route:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to send SMS' },
      { status: 500 }
    );
  }
}

