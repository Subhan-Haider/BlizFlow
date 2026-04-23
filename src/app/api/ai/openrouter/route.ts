import { NextRequest, NextResponse } from 'next/server';
import aiApiFailoverService from '@/services/aiApiFailoverService';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    const { messages, preset } = await request.json();

    // List of reliable free models for OpenRouter automatic fallback
    const fallbackModels = [
      'openrouter/free'
    ];

    // Get API key from environment (server-side, no NEXT_PUBLIC_ needed)
    // Supports both old format and new sk-or-v1 format
    // Also check Firestore for API settings
    let apiKey =
      process.env.OPENROUTER_API_KEY ||
      process.env.NEXT_PUBLIC_OPENROUTER_API_KEY ||
      process.env.OPENROUTER_KEY ||
      process.env.OPENROUTER_SK_KEY;

    // Try to get from failover service first (multiple keys support)
    let presetFromFirestore: string | undefined;
    let usedApiKeyId: string | undefined;
    let firestoreKeyLoaded = false;

    try {
      // Use centralized Admin SDK
      if (adminDb) {
        try {
          const apiSettingsDoc = await adminDb.collection('systemSettings').doc('api').get();

          if (apiSettingsDoc.exists) {
            const apiSettings = apiSettingsDoc.data();
            // Get preset from Firestore
            if (apiSettings?.openRouterPreset && apiSettings.openRouterPreset.trim() !== '') {
              presetFromFirestore = apiSettings.openRouterPreset;
            } else {
              // Default preset if not set
              presetFromFirestore = undefined;
            }

            // Get API key from Firestore (this is the primary source)
            if (apiSettings?.openRouterApiKey && apiSettings.openRouterApiKey !== '••••••••' && apiSettings.openRouterApiKey.trim() !== '') {
              apiKey = apiSettings.openRouterApiKey;
              firestoreKeyLoaded = true;
              console.log('✓ Using OpenRouter API key from Firestore (length:', apiKey?.length, ')');
            }
          }
        } catch (firestoreError: any) {
          console.warn('Error reading from Firestore:', firestoreError.message || firestoreError);
        }
      } else {
        console.warn('Firebase Admin not initialized, will use environment variables or failover service');
      }

      // Try to get best API key from failover service (for multiple keys support)
      // Only if we didn't get a key from Firestore
      if (!firestoreKeyLoaded) {
        try {
          const bestKey = await aiApiFailoverService.getBestApiKey('openrouter');
          if (bestKey && bestKey.apiKey && bestKey.apiKey !== '••••••••' && bestKey.apiKey.trim() !== '') {
            apiKey = bestKey.apiKey;
            usedApiKeyId = bestKey.id;
            firestoreKeyLoaded = true;
            console.log('✓ Using OpenRouter API key from failover service');
          }
        } catch (failoverError: any) {
          // If failover fails (e.g., permission denied), fall back to env vars
          if (failoverError.code !== 'permission-denied' && failoverError.code !== 'permissions-denied') {
            console.warn('Failover service error:', failoverError.message || failoverError);
          }
        }
      }
    } catch (error: any) {
      // Log error but don't fail - we'll use environment variables as fallback
      if (error.message && !error.message.includes('not a function')) {
        console.warn('Could not load OpenRouter settings from Firestore:', error.message || error);
      }
    }

    // Log which source we're using
    if (!firestoreKeyLoaded) {
      if (apiKey && apiKey !== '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') {
        console.log('✓ Using OpenRouter API key from environment variables');
      } else {
        console.log('⚠ No OpenRouter API key found in environment variables');
      }
    }

    // Validate API key format
    const isValidKey = apiKey &&
      apiKey.trim() !== '' &&
      apiKey !== '••••••••' &&
      (apiKey.startsWith('sk-') || apiKey.startsWith('sk-or-'));

    if (!isValidKey) {
      console.error('OpenRouter API key is missing or invalid:', {
        hasKey: !!apiKey,
        keyLength: apiKey?.length || 0,
        keyPrefix: apiKey?.substring(0, 10) || 'none',
        isMasked: apiKey === '••••••••',
        envVarsChecked: ['OPENROUTER_API_KEY', 'NEXT_PUBLIC_OPENROUTER_API_KEY', 'OPENROUTER_KEY', 'OPENROUTER_SK_KEY']
      });
      return NextResponse.json(
        {
          error: 'OpenRouter API key is not configured. Please set one of these environment variables: OPENROUTER_API_KEY, NEXT_PUBLIC_OPENROUTER_API_KEY, OPENROUTER_KEY, or OPENROUTER_SK_KEY. Get a key from https://openrouter.ai/keys',
          details: 'AI features will use fallback responses until an API key is configured.'
        },
        { status: 500 }
      );
    }

    // Log for debugging (remove in production)
    // Build request body - support both model and preset
    // IMPORTANT: Never include both preset and model, and never include a models array
    const requestBody: any = {
      messages,
    };

    // Use preset if provided (from request or Firestore), otherwise use model
    const finalPreset = preset || presetFromFirestore;

    console.log('Calling OpenRouter API:', {
      keyPrefix: apiKey?.substring(0, 15) + '...',
      keyLength: apiKey?.length,
      usingPreset: !!finalPreset,
      preset: finalPreset,
      models: fallbackModels
    });
    if (finalPreset && finalPreset.trim() !== '' && finalPreset.trim() !== '@preset/') {
      requestBody.preset = finalPreset.trim();
      // Explicitly do NOT include models when using preset
    } else {
      requestBody.models = fallbackModels;
      // Explicitly do NOT include preset when using models
    }

    // Get the app URL from environment or request headers
    // First, try environment variable
    let appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      // Try to get from request headers
      const origin = request.headers.get('origin');
      const host = request.headers.get('host');

      if (origin) {
        appUrl = origin;
      } else if (host) {
        // Determine protocol (https for production, http for localhost)
        const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https';
        appUrl = `${protocol}://${host}`;
      } else {
        // Default fallback to blizflow.online
        appUrl = 'https://blizflow.online';
      }
    }

    let response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey?.trim()}`,
        'HTTP-Referer': appUrl,
        'X-Title': 'BlizFlow',
      },
      body: JSON.stringify(requestBody),
    });

    // If preset fails, try with model as fallback
    if (!response.ok && finalPreset) {
      const errorText = await response.text();
      let shouldRetry = false;

      try {
        const errorJson = JSON.parse(errorText);
        const errorMsg = errorJson.error?.message || '';
        // If preset is invalid or not found, retry with model
        if (errorMsg.toLowerCase().includes('preset') ||
          errorMsg.toLowerCase().includes('not found') ||
          response.status === 400) {
          shouldRetry = true;
        }
      } catch {
        // If we can't parse, check status code
        if (response.status === 400) {
          shouldRetry = true;
        }
      }

      if (shouldRetry) {
        console.log('Preset failed, retrying with fallback models array');
        // Retry with models array instead of preset
        const retryRequestBody = {
          messages,
          models: fallbackModels,
        };

        // Use the same appUrl we determined earlier
        response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey?.trim()}`,
            'HTTP-Referer': appUrl,
            'X-Title': 'BlizFlow',
          },
          body: JSON.stringify(retryRequestBody),
        });

        if (response.ok) {
          const retryData = await response.json();
          const content = retryData.choices[0]?.message?.content || 'No response';
          return NextResponse.json({ content });
        }
        // If retry also fails, continue with original error handling
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `OpenRouter API error (${response.status})`;

      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = errorJson.error.message;
        } else if (errorJson.error) {
          errorMessage = typeof errorJson.error === 'string' ? errorJson.error : JSON.stringify(errorJson.error);
        }
      } catch {
        errorMessage = errorText || errorMessage;
      }

      console.error('OpenRouter API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorMessage,
        usingPreset: !!finalPreset,
        preset: finalPreset,
        apiKeyPrefix: apiKey?.substring(0, 15) + '...'
      });

      // Provide helpful error message for authentication errors
      if (response.status === 401 ||
        response.status === 403 ||
        errorMessage.toLowerCase().includes('unauthorized') ||
        errorMessage.toLowerCase().includes('forbidden') ||
        errorMessage.toLowerCase().includes('invalid api key') ||
        errorMessage.toLowerCase().includes('authentication failed') ||
        errorMessage.toLowerCase().includes('cookie') && errorMessage.toLowerCase().includes('auth')) {
        errorMessage = 'OpenRouter API authentication failed. The API key may be invalid or expired. Please check your API key in Admin > API Settings or verify your OpenRouter account.';
      }

      // Record failed usage
      if (usedApiKeyId) {
        await aiApiFailoverService.recordUsage(usedApiKeyId, false, errorMessage);
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      );
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || 'No response';

    // Record successful usage
    if (usedApiKeyId) {
      await aiApiFailoverService.recordUsage(usedApiKeyId, true);
    }

    return NextResponse.json({ content });
  } catch (error: any) {
    console.error('OpenRouter API route error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process request' },
      { status: 500 }
    );
  }
}
