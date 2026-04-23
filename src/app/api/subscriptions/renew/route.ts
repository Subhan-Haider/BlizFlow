import { NextRequest, NextResponse } from 'next/server';
import subscriptionRenewalService from '@/services/subscriptionRenewalService';

/**
 * API endpoint to process subscription renewals
 * This should be called by a cron job (e.g., Vercel Cron, Cloud Functions, etc.)
 * 
 * Example cron schedule: Run daily at 2 AM
 * 0 2 * * * (cron expression)
 */
export async function POST(request: NextRequest) {
  try {
    // Optional: Add authentication/authorization check
    // Only allow from trusted sources (cron jobs, admin, etc.)
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET || 'your-secret-key';

    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Process all renewals
    const result = await subscriptionRenewalService.processRenewals();

    return NextResponse.json({
      success: result.success,
      processed: result.processed,
      failed: result.failed,
      errors: result.errors,
      message: `Processed ${result.processed} renewals, ${result.failed} failed`,
    });
  } catch (error: any) {
    console.error('Error processing renewals:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Failed to process renewals' 
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for manual testing (remove in production or add auth)
 */
export async function GET(request: NextRequest) {
  try {
    // Optional: Add authentication check
    const result = await subscriptionRenewalService.processRenewals();

    return NextResponse.json({
      success: result.success,
      processed: result.processed,
      failed: result.failed,
      errors: result.errors,
      message: `Processed ${result.processed} renewals, ${result.failed} failed`,
    });
  } catch (error: any) {
    console.error('Error processing renewals:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Failed to process renewals' 
      },
      { status: 500 }
    );
  }
}

