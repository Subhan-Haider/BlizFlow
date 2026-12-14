import { DOMAIN_CONFIG } from '@/config/domain';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuthToken } from '@/lib/api-auth';

export async function POST(request: NextRequest) {
  try {
    if (!adminDb) return NextResponse.json({ error: 'Admin services unavailable' }, { status: 503 });
    const userId = await verifyAuthToken(request);
    if (!userId) return NextResponse.json({ error: 'Sign in to test integrations' }, { status: 401 });
    const user = (await adminDb.collection('users').doc(userId).get()).data();
    if (user?.isSuperAdmin !== true && user?.role !== 'super_admin') {
      return NextResponse.json({ error: 'Super admin access required' }, { status: 403 });
    }
    const api = request.nextUrl.searchParams.get('api');
    const apiSettings = await request.json();

    if (!api) {
      return NextResponse.json(
        { success: false, error: 'API name is required' },
        { status: 400 }
      );
    }

    // Test different APIs
    switch (api) {
      case 'openrouter':
        // Get API key and preset from client first (might be newly entered)
        let openRouterApiKey = apiSettings.openRouterApiKey || '';
        let openRouterPreset = apiSettings.openRouterPreset || '@preset/free-ai-router';

        // Check if client key is valid (not masked and has correct format)
        const clientKeyValid = openRouterApiKey &&
          openRouterApiKey !== '••••••••' &&
          openRouterApiKey.trim() !== '' &&
          (openRouterApiKey.startsWith('sk-') || openRouterApiKey.startsWith('sk-or-'));

        // If client key is not valid, try to fetch from Firestore using Admin SDK
        if (!clientKeyValid) {
          try {
            // Use centralized Admin SDK
            if (adminDb) {
              const apiSettingsDoc = await adminDb.collection('systemSettings').doc('api').get();

              if (apiSettingsDoc.exists) {
                const data = apiSettingsDoc.data();
                // Get API key from Firestore
                if (data?.openRouterApiKey && data.openRouterApiKey !== '••••••••' && data.openRouterApiKey.trim() !== '') {
                  openRouterApiKey = data.openRouterApiKey;
                  console.log('Using OpenRouter API key from Firestore (length:', openRouterApiKey.length, ')');
                }
                // Get preset from Firestore if available
                if (data?.openRouterPreset && data.openRouterPreset.trim() !== '') {
                  openRouterPreset = data.openRouterPreset;
                } else {
                  openRouterPreset = '@preset/free-ai-router';
                }
              }
            }
          } catch (error: any) {
            // If Admin SDK fails, log but continue - we'll use client key or fail gracefully
            if (error.message && !error.message.includes('not a function')) {
              console.warn('Could not fetch API key from Firestore using Admin SDK:', error.message);
            }
          }
        } else {
          // Client key is valid, use it
          console.log('Using OpenRouter API key from client request (length:', openRouterApiKey.length, ')');
        }

        return await testOpenRouter(openRouterApiKey, openRouterPreset);

      case 'stripe':
        return await testStripe(apiSettings.stripeSecretKey);

      case 'paypal':
        return await testPayPal(apiSettings.paypalClientId, apiSettings.paypalSecret);

      case 'google':
        return await testGoogle(apiSettings.googleApiKey);

      case 'smtp':
        return await testSMTP(apiSettings);

      case 'sendgrid':
        return await testSendGrid(apiSettings.sendGridApiKey);

      case 'mailgun':
        return await testMailgun(apiSettings.mailgunApiKey, apiSettings.mailgunDomain);

      case 'awsses':
        return await testAWSSES(apiSettings.awsSesAccessKey, apiSettings.awsSesSecretKey, apiSettings.awsSesRegion);

      case 'resend':
        return await testResend(apiSettings.resendApiKey);

      case 'postmark':
        return await testPostmark(apiSettings.postmarkApiKey);

      default:
        return NextResponse.json(
          { success: false, error: 'Unknown API' },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error('Error testing API:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to test API' },
      { status: 500 }
    );
  }
}

async function testOpenRouter(apiKey: string, preset?: string) {
  // Check if key is missing or masked
  if (!apiKey || apiKey.trim() === '' || apiKey === '••••••••') {
    console.error('OpenRouter API key is missing or masked. Key value:', apiKey ? 'present but invalid' : 'missing');
    return NextResponse.json(
      { success: false, error: 'OpenRouter API key is not configured. Please save your API key in Admin > API Settings and try again.' },
      { status: 400 }
    );
  }

  // Validate key format (should start with sk- or sk-or-)
  if (!apiKey.startsWith('sk-') && !apiKey.startsWith('sk-or-')) {
    console.error('OpenRouter API key has invalid format.');
    return NextResponse.json(
      { success: false, error: 'OpenRouter API key format is invalid. Key should start with "sk-" or "sk-or-".' },
      { status: 400 }
    );
  }

  // Trim whitespace
  apiKey = apiKey.trim();

  try {
    // Build request body - use preset if provided, otherwise use model
    // IMPORTANT: Never include both preset and model, and never include a models array
    const requestBody: any = {
      messages: [
        { role: 'user', content: 'Say "test" if you can read this.' }
      ],
      max_tokens: 10,
    };

    // Use preset if provided and valid, otherwise use default model
    // Only include ONE of these, never both
    let usePreset = false;
    if (preset && preset.trim() !== '' && preset.trim() !== '@preset/') {
      const presetValue = preset.trim();
      // Ensure preset has @preset/ prefix if it doesn't already
      const formattedPreset = presetValue.startsWith('@preset/') ? presetValue : `@preset/${presetValue}`;
      requestBody.preset = formattedPreset;
      // Explicitly do NOT include model when using preset
      delete requestBody.model;
      usePreset = true;
    } else {
      requestBody.model = 'openai/gpt-3.5-turbo';
      // Explicitly do NOT include preset when using model
      delete requestBody.preset;
    }

    // Ensure we never send a models array
    delete requestBody.models;

    // Get app URL for HTTP-Referer header
    const appUrl = DOMAIN_CONFIG.BASE_URL;

    // First, test with a simple chat completion (more realistic test)
    let testResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': appUrl,
        'X-Title': 'BlizFlow',
      },
      body: JSON.stringify(requestBody),
    });

    // Handle response - check if preset failed and fallback to model
    let responseData: any = null;
    let errorData: any = null;

    if (!testResponse.ok) {
      // Read error data once
      try {
        errorData = await testResponse.json();
      } catch {
        try {
          const errorText = await testResponse.text();
          errorData = { error: errorText };
        } catch {
          errorData = { error: `Status ${testResponse.status}` };
        }
      }

      // If preset failed, fall back to using a model instead
      if (usePreset) {
        const errorMessage = String(errorData?.error?.message || errorData?.error || '').toLowerCase();
        const shouldFallback = errorMessage.includes('preset') && (errorMessage.includes('not found') || errorMessage.includes('not available'));

        if (shouldFallback) {
          console.warn('Preset not found, falling back to model:', errorData);
          // Retry with model instead of preset
          const fallbackRequestBody = {
            messages: [
              { role: 'user', content: 'Say "test" if you can read this.' }
            ],
            max_tokens: 10,
            model: 'openai/gpt-3.5-turbo',
          };

          testResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`,
              'HTTP-Referer': appUrl,
              'X-Title': 'BlizFlow',
            },
            body: JSON.stringify(fallbackRequestBody),
          });

          // Reset error data for the new response
          errorData = null;
        }
      }
    }

    if (testResponse.ok) {
      try {
        responseData = await testResponse.json();
        const responseText = responseData.choices?.[0]?.message?.content || '';

        return NextResponse.json({
          success: true,
          message: `OpenRouter API is working! Response: "${responseText.trim()}"`
        });
      } catch (error) {
        return NextResponse.json(
          { success: false, error: 'Failed to parse API response' },
          { status: 500 }
        );
      }
    } else {
      // Use the error data we already read, or read it now if we didn't before
      if (!errorData) {
        try {
          errorData = await testResponse.json();
        } catch {
          try {
            const errorText = await testResponse.text();
            errorData = { error: errorText };
          } catch {
            errorData = { error: `Status ${testResponse.status}` };
          }
        }
      }

      // Try to get detailed error message
      let errorMessage = `API returned status ${testResponse.status}`;
      if (errorData?.error?.message) {
        errorMessage = errorData.error.message;
      } else if (errorData?.error) {
        errorMessage = typeof errorData.error === 'string' ? errorData.error : JSON.stringify(errorData.error);
      }

      // Provide specific error messages
      if (testResponse.status === 401 || testResponse.status === 403) {
        return NextResponse.json(
          {
            success: false,
            error: `Authentication failed: ${errorMessage}. Please check your API key at https://openrouter.ai/keys`
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: testResponse.status }
      );
    }
  } catch (error: any) {
    // Network or other errors
    if (error.message?.includes('fetch')) {
      return NextResponse.json(
        { success: false, error: 'Network error: Could not connect to OpenRouter API. Please check your internet connection.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to OpenRouter API' },
      { status: 500 }
    );
  }
}

async function testStripe(secretKey: string) {
  if (!secretKey) {
    return NextResponse.json(
      { success: false, error: 'Stripe secret key is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch('https://api.stripe.com/v1/charges', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
      },
    });

    // Even if no charges exist, a 200 or 401 response tells us if the key is valid
    if (response.ok) {
      return NextResponse.json({ success: true, message: 'Stripe API key is valid' });
    } else if (response.status === 401) {
      return NextResponse.json(
        { success: false, error: 'Invalid API key' },
        { status: 401 }
      );
    } else {
      return NextResponse.json(
        { success: false, error: `API returned status ${response.status}` },
        { status: response.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to Stripe' },
      { status: 500 }
    );
  }
}

async function testGoogle(apiKey: string) {
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'Google API key is required' },
      { status: 400 }
    );
  }

  try {
    // Test with a simple Google API endpoint
    const response = await fetch(`https://www.googleapis.com/drive/v3/about?fields=user&key=${apiKey}`);

    if (response.ok) {
      return NextResponse.json({ success: true, message: 'Google API key is valid' });
    } else {
      return NextResponse.json(
        { success: false, error: `API returned status ${response.status}` },
        { status: response.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to Google API' },
      { status: 500 }
    );
  }
}

async function testSMTP(settings: any) {
  if (!settings.smtpHost || !settings.smtpUser || !settings.smtpPass) {
    return NextResponse.json(
      { success: false, error: 'SMTP host, user, and password are required' },
      { status: 400 }
    );
  }

  try {
    const nodemailer = require('nodemailer');

    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort || 587,
      secure: settings.smtpSecure || false,
      requireTLS: settings.smtpRequireTLS !== false,
      auth: {
        user: settings.smtpUser,
        pass: settings.smtpPass,
      },
    });

    await transporter.verify();

    return NextResponse.json({ success: true, message: 'SMTP connection successful' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'SMTP connection failed' },
      { status: 500 }
    );
  }
}

async function testSendGrid(apiKey: string) {
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'SendGrid API key is required' },
      { status: 400 }
    );
  }

  // Trim whitespace
  apiKey = apiKey.trim();

  // Check if key is masked (user hasn't re-entered it)
  if (apiKey === '••••••••' || apiKey === '') {
    return NextResponse.json(
      { success: false, error: 'Please enter your SendGrid API key to test. The saved key is masked for security.' },
      { status: 400 }
    );
  }

  try {
    // Validate API key format
    if (!apiKey.startsWith('SG.')) {
      return NextResponse.json(
        { success: false, error: 'Invalid SendGrid API key format. Should start with SG.' },
        { status: 400 }
      );
    }

    if (apiKey.length < 20) {
      return NextResponse.json(
        { success: false, error: 'Invalid SendGrid API key format. Key is too short.' },
        { status: 400 }
      );
    }

    // Actually test the API key by making a real API call
    try {
      const response = await fetch('https://api.sendgrid.com/v3/user/profile', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        return NextResponse.json({
          success: true,
          message: `SendGrid API is working! Connected as ${data.email || 'user'}`
        });
      } else if (response.status === 401 || response.status === 403) {
        return NextResponse.json(
          { success: false, error: 'Invalid SendGrid API key. Please check your key and try again.' },
          { status: 401 }
        );
      } else {
        const errorData = await response.json().catch(() => ({}));
        return NextResponse.json(
          { success: false, error: `SendGrid API returned status ${response.status}: ${errorData.errors?.[0]?.message || 'Unknown error'}` },
          { status: response.status }
        );
      }
    } catch (fetchError: any) {
      // If fetch fails, at least validate the format
      return NextResponse.json({
        success: true,
        message: 'SendGrid API key format is valid (could not verify with API - check your connection)'
      });
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to validate SendGrid API key' },
      { status: 500 }
    );
  }
}

async function testMailgun(apiKey: string, domain: string) {
  if (!apiKey || !domain) {
    return NextResponse.json(
      { success: false, error: 'Mailgun API key and domain are required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(`https://api.mailgun.net/v3/${domain}`, {
      headers: {
        'Authorization': `Basic ${Buffer.from(`api:${apiKey}`).toString('base64')}`,
      },
    });

    if (response.ok || response.status === 401) {
      // 401 means invalid credentials, but we connected
      if (response.ok) {
        return NextResponse.json({ success: true, message: 'Mailgun API key is valid' });
      } else {
        return NextResponse.json(
          { success: false, error: 'Invalid API key or domain' },
          { status: 401 }
        );
      }
    } else {
      return NextResponse.json(
        { success: false, error: `API returned status ${response.status}` },
        { status: response.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to Mailgun' },
      { status: 500 }
    );
  }
}

async function testAWSSES(accessKey: string, secretKey: string, region: string) {
  if (!accessKey || !secretKey) {
    return NextResponse.json(
      { success: false, error: 'AWS Access Key and Secret Key are required' },
      { status: 400 }
    );
  }

  try {
    // Validate AWS key format (Access Keys start with AKIA)
    if (accessKey.startsWith('AKIA') && accessKey.length === 20 && secretKey.length >= 40) {
      return NextResponse.json({
        success: true,
        message: 'AWS SES credentials format is valid'
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid AWS credentials format' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to validate AWS SES credentials' },
      { status: 500 }
    );
  }
}

async function testResend(apiKey: string) {
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'Resend API key is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch('https://api.resend.com/domains', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.ok || response.status === 401) {
      if (response.ok) {
        return NextResponse.json({ success: true, message: 'Resend API key is valid' });
      } else {
        return NextResponse.json(
          { success: false, error: 'Invalid API key' },
          { status: 401 }
        );
      }
    } else {
      return NextResponse.json(
        { success: false, error: `API returned status ${response.status}` },
        { status: response.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to Resend' },
      { status: 500 }
    );
  }
}

async function testPostmark(apiKey: string) {
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'Postmark API key is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch('https://api.postmarkapp.com/servers', {
      headers: {
        'X-Postmark-Server-Token': apiKey,
      },
    });

    if (response.ok || response.status === 401) {
      if (response.ok) {
        return NextResponse.json({ success: true, message: 'Postmark API key is valid' });
      } else {
        return NextResponse.json(
          { success: false, error: 'Invalid API key' },
          { status: 401 }
        );
      }
    } else {
      return NextResponse.json(
        { success: false, error: `API returned status ${response.status}` },
        { status: response.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to Postmark' },
      { status: 500 }
    );
  }
}

async function testPayPal(clientId: string, secret: string) {
  if (!clientId || !secret) {
    return NextResponse.json(
      { success: false, error: 'PayPal Client ID and Secret are required' },
      { status: 400 }
    );
  }

  try {
    // Get access token (Oauth2)
    const response = await fetch('https://api-m.sandbox.paypal.com/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (response.ok) {
      return NextResponse.json({ success: true, message: 'PayPal credentials are valid (Sandbox)' });
    } else {
      // Try production URL if sandbox failed
      const prodResponse = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });

      if (prodResponse.ok) {
        return NextResponse.json({ success: true, message: 'PayPal credentials are valid (Production)' });
      } else {
        return NextResponse.json(
          { success: false, error: 'Invalid PayPal credentials' },
          { status: 401 }
        );
      }
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to connect to PayPal' },
      { status: 500 }
    );
  }
}
