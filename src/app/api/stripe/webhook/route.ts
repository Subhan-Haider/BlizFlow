import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getStripeServer } from '@/lib/stripe/stripe-server';
import { db } from '@/firebase';
import { doc, updateDoc, getDoc, Timestamp } from 'firebase/firestore';
import Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
    try {
        const stripe = getStripeServer();
        if (!stripe) {
            return NextResponse.json(
                { error: 'Stripe is not configured. Please add STRIPE_SECRET_KEY to environment variables.' },
                { status: 500 }
            );
        }

        const body = await req.text();
        const headersList = await headers();
        const signature = headersList.get('stripe-signature');

        if (!signature) {
            return NextResponse.json(
                { error: 'No signature provided' },
                { status: 400 }
            );
        }

        let event: Stripe.Event;

        try {
            event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
        } catch (err: any) {
            console.error('Webhook signature verification failed:', err.message);
            return NextResponse.json(
                { error: `Webhook Error: ${err.message}` },
                { status: 400 }
            );
        }

        // Handle the event
        switch (event.type) {
            case 'payment_intent.succeeded':
                const paymentIntent = event.data.object as Stripe.PaymentIntent;
                await handlePaymentSuccess(paymentIntent);
                break;

            case 'payment_intent.payment_failed':
                const failedPayment = event.data.object as Stripe.PaymentIntent;
                await handlePaymentFailure(failedPayment);
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        return NextResponse.json({ received: true });
    } catch (error: any) {
        console.error('Webhook error:', error);
        return NextResponse.json(
            { error: error.message || 'Webhook handler failed' },
            { status: 500 }
        );
    }
}

async function handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {
    try {
        const orderId = paymentIntent.metadata.orderId;
        const invoiceId = paymentIntent.metadata.invoiceId;
        const amount = (paymentIntent.amount / 100).toFixed(2); // Convert cents to dollars

        if (orderId) {
            // Get order data before updating
            const orderDoc = await getDoc(doc(db, 'orders', orderId));
            const orderData = orderDoc.exists() ? orderDoc.data() : null;

            // Update order status
            await updateDoc(doc(db, 'orders', orderId), {
                status: 'confirmed',
                paymentStatus: 'paid',
                paymentIntentId: paymentIntent.id,
                paidAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            });

            // Send notifications
            if (orderData) {
                try {
                    const pushNotificationService = (await import('@/services/pushNotificationService')).default;
                    
                    // Notify owner
                    if (orderData.ownerId) {
                        await pushNotificationService.sendNotification({
                            userId: orderData.ownerId,
                            title: '💰 Payment Received',
                            body: `Payment of $${amount} received for order ${orderData.orderNumber || orderId}`,
                            icon: '/icons/icon-192x192.png',
                            url: `/business?tab=orders`,
                            tag: 'payment_received',
                            type: 'payment',
                            requireInteraction: false,
                        });
                    }

                    // Notify customer
                    if (orderData.customerId) {
                        await pushNotificationService.sendNotification({
                            userId: orderData.customerId,
                            title: '✅ Payment Confirmed',
                            body: `Your payment of $${amount} for order ${orderData.orderNumber || orderId} has been confirmed`,
                            icon: '/icons/icon-192x192.png',
                            url: `/store/${orderData.ownerId}/order/${orderId}`,
                            tag: 'payment_confirmed',
                            type: 'payment',
                            requireInteraction: false,
                        });
                    }
                } catch (notificationError) {
                    console.error('Failed to send payment notifications:', notificationError);
                }
            }
        }

        if (invoiceId) {
            // Get invoice data before updating
            const invoiceDoc = await getDoc(doc(db, 'invoices', invoiceId));
            const invoiceData = invoiceDoc.exists() ? invoiceDoc.data() : null;

            // Update invoice status
            await updateDoc(doc(db, 'invoices', invoiceId), {
                status: 'paid',
                paymentIntentId: paymentIntent.id,
                paidAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            });

            // Send notifications
            if (invoiceData) {
                try {
                    const pushNotificationService = (await import('@/services/pushNotificationService')).default;
                    
                    // Notify owner
                    if (invoiceData.ownerId || invoiceData.userId) {
                        const ownerId = invoiceData.ownerId || invoiceData.userId;
                        await pushNotificationService.sendNotification({
                            userId: ownerId,
                            title: '💰 Invoice Paid',
                            body: `Invoice ${invoiceData.invoiceNumber || invoiceId} has been paid - $${amount}`,
                            icon: '/icons/icon-192x192.png',
                            url: `/invoices/${invoiceId}`,
                            tag: 'invoice_paid',
                            type: 'invoice',
                            requireInteraction: false,
                        });
                    }
                } catch (notificationError) {
                    console.error('Failed to send invoice payment notifications:', notificationError);
                }
            }
        }

        console.log('Payment succeeded for order:', orderId);
    } catch (error) {
        console.error('Error updating order/invoice after payment:', error);
    }
}

async function handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
    try {
        const orderId = paymentIntent.metadata.orderId;
        const invoiceId = paymentIntent.metadata.invoiceId;
        const amount = (paymentIntent.amount / 100).toFixed(2);

        if (orderId) {
            const orderDoc = await getDoc(doc(db, 'orders', orderId));
            const orderData = orderDoc.exists() ? orderDoc.data() : null;

            await updateDoc(doc(db, 'orders', orderId), {
                paymentStatus: 'failed',
                paymentError: paymentIntent.last_payment_error?.message || 'Payment failed',
                updatedAt: Timestamp.now(),
            });

            // Send notifications
            if (orderData) {
                try {
                    const pushNotificationService = (await import('@/services/pushNotificationService')).default;
                    
                    // Notify owner
                    if (orderData.ownerId) {
                        await pushNotificationService.sendNotification({
                            userId: orderData.ownerId,
                            title: '❌ Payment Failed',
                            body: `Payment of $${amount} failed for order ${orderData.orderNumber || orderId}`,
                            icon: '/icons/icon-192x192.png',
                            url: `/business?tab=orders`,
                            tag: 'payment_failed',
                            type: 'payment',
                            requireInteraction: true,
                        });
                    }

                    // Notify customer
                    if (orderData.customerId) {
                        await pushNotificationService.sendNotification({
                            userId: orderData.customerId,
                            title: '⚠️ Payment Failed',
                            body: `Payment of $${amount} for order ${orderData.orderNumber || orderId} failed. Please try again.`,
                            icon: '/icons/icon-192x192.png',
                            url: `/store/${orderData.ownerId}/order/${orderId}`,
                            tag: 'payment_failed',
                            type: 'payment',
                            requireInteraction: true,
                        });
                    }
                } catch (notificationError) {
                    console.error('Failed to send payment failure notifications:', notificationError);
                }
            }
        }

        if (invoiceId) {
            const invoiceDoc = await getDoc(doc(db, 'invoices', invoiceId));
            const invoiceData = invoiceDoc.exists() ? invoiceDoc.data() : null;

            await updateDoc(doc(db, 'invoices', invoiceId), {
                paymentStatus: 'failed',
                paymentError: paymentIntent.last_payment_error?.message || 'Payment failed',
                updatedAt: Timestamp.now(),
            });

            // Send notifications
            if (invoiceData) {
                try {
                    const pushNotificationService = (await import('@/services/pushNotificationService')).default;
                    
                    // Notify owner
                    if (invoiceData.ownerId || invoiceData.userId) {
                        const ownerId = invoiceData.ownerId || invoiceData.userId;
                        await pushNotificationService.sendNotification({
                            userId: ownerId,
                            title: '❌ Invoice Payment Failed',
                            body: `Payment of $${amount} failed for invoice ${invoiceData.invoiceNumber || invoiceId}`,
                            icon: '/icons/icon-192x192.png',
                            url: `/invoices/${invoiceId}`,
                            tag: 'invoice_payment_failed',
                            type: 'payment',
                            requireInteraction: true,
                        });
                    }
                } catch (notificationError) {
                    console.error('Failed to send invoice payment failure notifications:', notificationError);
                }
            }
        }

        console.log('Payment failed for order:', orderId);
    } catch (error) {
        console.error('Error updating order after payment failure:', error);
    }
}
