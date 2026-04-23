import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { subscriptionId, action, newPlanId } = await request.json();

    if (!subscriptionId || !action) {
      return NextResponse.json(
        { error: 'Subscription ID and action are required' },
        { status: 400 }
      );
    }

    // Get subscription from Firestore
    const subscriptionDoc = await getDoc(doc(db, 'subscriptions', subscriptionId));
    
    if (!subscriptionDoc.exists()) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      );
    }

    const subscription = subscriptionDoc.data();

    if (action === 'cancel') {
      await updateDoc(doc(db, 'subscriptions', subscriptionId), {
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
        cancelledBy: 'admin',
      });
    } else if (action === 'upgrade' || action === 'downgrade') {
      if (!newPlanId) {
        return NextResponse.json(
          { error: 'New plan ID is required for upgrade/downgrade' },
          { status: 400 }
        );
      }

      // Get new plan details
      const planDoc = await getDoc(doc(db, 'subscriptionPlans', newPlanId));
      if (!planDoc.exists()) {
        return NextResponse.json(
          { error: 'Plan not found' },
          { status: 404 }
        );
      }

      const newPlan = planDoc.data();

      await updateDoc(doc(db, 'subscriptions', subscriptionId), {
        planId: newPlanId,
        planName: newPlan.name,
        price: newPlan.price,
        updatedAt: new Date().toISOString(),
        updatedBy: 'admin',
      });
    }

    return NextResponse.json({
      success: true,
      message: `Subscription ${action} successful`,
    });
  } catch (error: any) {
    console.error('Subscription action error:', error);
    return NextResponse.json(
      { error: 'Failed to process subscription action', details: error.message },
      { status: 500 }
    );
  }
}

