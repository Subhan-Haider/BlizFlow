import { NextRequest, NextResponse } from 'next/server';
import bulkEmailService from '@/services/bulkEmailService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

