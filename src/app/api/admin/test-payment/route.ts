import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { amount, currency, description } = await request.json();

    if (!amount || !currency) {
      return NextResponse.json(
        { error: 'Amount and currency are required' },
        { status: 400 }
      );
    }

    // Simulate payment processing
    // In production, this would call Stripe/PayPal APIs
    const testPayment = {
      id: `test_${Date.now()}`,
      amount,
      currency,
      description,
      status: 'succeeded',
      provider: 'test',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      payment: testPayment,
      message: 'Test payment processed successfully (sandbox mode)',
    });
  } catch (error: any) {
    console.error('Test payment error:', error);
    return NextResponse.json(
      { error: 'Failed to process test payment', details: error.message },
      { status: 500 }
    );
  }
}

