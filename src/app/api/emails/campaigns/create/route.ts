import { NextRequest, NextResponse } from 'next/server';
import bulkEmailService from '@/services/bulkEmailService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, subject, html, text, recipientList, recipientGroups, scheduledFor, emailPurpose, variables, createdBy } = body;

    if (!name || !subject || !html) {
      return NextResponse.json(
        { success: false, error: 'Name, subject, and HTML are required' },
        { status: 400 }
      );
    }

    if (!recipientList || !Array.isArray(recipientList) || recipientList.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Recipient list is required' },
        { status: 400 }
      );
    }

    const result = await bulkEmailService.createCampaign({
      name,
      subject,
      html,
      text,
      recipientList,
      recipientGroups: recipientGroups || [],
      status: scheduledFor ? 'scheduled' : 'draft',
      scheduledFor: scheduledFor ? (scheduledFor instanceof Date ? scheduledFor : new Date(scheduledFor)) : undefined,
      totalRecipients: recipientList.length,
      emailPurpose: emailPurpose || 'marketing',
      variables: variables || {},
      createdBy: createdBy || 'system',
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error creating campaign:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create campaign' },
      { status: 500 }
    );
  }
}

