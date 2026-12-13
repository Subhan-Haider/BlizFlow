import { isMailHubConfigured } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import bulkEmailService from '@/services/bulkEmailService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const { id: campaignId } = await params;

    if (!campaignId) {
      return NextResponse.json(
        { success: false, error: 'Campaign ID is required' },
        { status: 400 }
      );
    }

    const result = await bulkEmailService.startCampaign(campaignId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error starting campaign:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to start campaign' },
      { status: 500 }
    );
  }
}

