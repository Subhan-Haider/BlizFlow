import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

/**
 * Public API route to submit a survey response
 * Handles validation and increments response count securely on the server
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { surveyId, answers, respondentEmail, respondentName } = body;

        if (!surveyId || !answers) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields: surveyId, answers' },
                { status: 400 }
            );
        }

        if (!adminDb) {
            console.error('Firebase Admin DB not initialized');
            return NextResponse.json(
                { success: false, error: 'Internal server error: Database not available' },
                { status: 500 }
            );
        }

        // 1. Get the survey to verify it's active and check settings
        const surveyRef = adminDb.collection('surveys').doc(surveyId);
        const surveyDoc = await surveyRef.get();

        if (!surveyDoc.exists) {
            return NextResponse.json(
                { success: false, error: 'Survey not found' },
                { status: 404 }
            );
        }

        const survey = surveyDoc.data();
        if (!survey || survey.status !== 'active') {
            return NextResponse.json(
                { success: false, error: 'Survey is not active or no longer accepting responses' },
                { status: 400 }
            );
        }

        // 2. Check for duplicate responses if enabled
        if (survey.settings?.oneResponsePerEmail && respondentEmail) {
            const existingQuery = await adminDb.collection('surveyResponses')
                .where('surveyId', '==', surveyId)
                .where('respondentEmail', '==', respondentEmail)
                .limit(1)
                .get();

            if (!existingQuery.empty) {
                return NextResponse.json(
                    { success: false, error: 'You have already submitted a response to this survey' },
                    { status: 400 }
                );
            }
        }

        // 3. Prepare response data
        const responseData = {
            surveyId,
            userId: survey.userId, // The owner ID
            answers,
            respondentEmail: respondentEmail || null,
            respondentName: respondentName || null,
            submittedAt: Timestamp.now(),
            userAgent: request.headers.get('user-agent') || null,
            ipAddress: request.headers.get('x-forwarded-for') || null,
        };

        // 4. Record the response
        const responseRef = await adminDb.collection('surveyResponses').add(responseData);

        // 5. Increment the survey response count
        await surveyRef.update({
            responses: FieldValue.increment(1),
            updatedAt: Timestamp.now(),
        });

        return NextResponse.json({
            success: true,
            id: responseRef.id,
            message: 'Response submitted successfully',
        });

    } catch (error: any) {
        console.error('Error in survey submit API route:', error);
        return NextResponse.json(
            { success: false, error: error.message || 'Failed to submit response' },
            { status: 500 }
        );
    }
}
