import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url, secret } = await request.json();

    if (!url) {
      return NextResponse.json(
        { success: false, message: 'Webhook URL is required' },
        { status: 400 }
      );
    }

    // Test webhook by sending a test payload
    const testPayload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: {
        message: 'This is a test webhook',
      },
    };

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (secret) {
      headers['X-Webhook-Secret'] = secret;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(testPayload),
    });

    if (response.ok) {
      return NextResponse.json({
        success: true,
        message: 'Webhook test successful',
        status: response.status,
      });
    } else {
      return NextResponse.json({
        success: false,
        message: `Webhook test failed with status ${response.status}`,
        status: response.status,
      }, { status: response.status });
    }
  } catch (error: any) {
    console.error('Webhook test error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to test webhook' },
      { status: 500 }
    );
  }
}

