import { NextRequest, NextResponse } from 'next/server';
import bulkEmailService from '@/services/bulkEmailService';
import { Timestamp } from 'firebase/firestore';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, subject, html, text, scheduledFor, emailPurpose, variables, createdBy } = body;

    if (!to || !subject || !html) {
      return NextResponse.json(
        { success: false, error: 'To, subject, and HTML are required' },
        { status: 400 }
      );
    }

    if (!scheduledFor) {
      return NextResponse.json(
        { success: false, error: 'Scheduled date/time is required' },
        { status: 400 }
      );
    }

    const scheduledDate = scheduledFor instanceof Date 
      ? Timestamp.fromDate(scheduledFor)
      : Timestamp.fromDate(new Date(scheduledFor));

    const result = await bulkEmailService.scheduleEmail({
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
      scheduledFor: scheduledDate,
      emailPurpose: emailPurpose || 'notifications',
      variables: variables || {},
      createdBy: createdBy || 'system',
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error scheduling email:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to schedule email' },
      { status: 500 }
    );
  }
}

