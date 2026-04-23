// OpenRouter API Service for AI features

// For client-side code, we need NEXT_PUBLIC_ prefix
// Fallback to direct key for development (not recommended for production)
const OPENROUTER_API_KEY = 
  process.env.NEXT_PUBLIC_OPENROUTER_API_KEY || 
  process.env.OPENROUTER_API_KEY ||
  '6780cf415ddd0cd68dcdfde884088da86ed422c2192a8e8552925913bf98c109'; // Fallback for development

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenRouterResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
}

export async function callOpenRouter(
  messages: OpenRouterMessage[],
  model: string = 'google/gemini-2.0-flash-lite-preview-02-05:free',
  preset?: string
): Promise<string> {
  try {
    // Call our Next.js API route instead of OpenRouter directly
    // This is more secure and handles authentication server-side
    const requestBody: any = {
      messages,
    };

    // Use preset if provided, otherwise use model
    if (preset) {
      requestBody.preset = preset;
    } else {
      requestBody.model = model;
    }

    const response = await fetch('/api/ai/openrouter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      let errorData: any;
      let errorMessage = `API error (${response.status})`;
      
      try {
        errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        // If response is not JSON, try to get text
        try {
          const errorText = await response.text();
          errorMessage = errorText || errorMessage;
        } catch {
          // Use default error message
        }
      }
      
      // Only throw OPENROUTER_AUTH_FAILED for actual authentication errors
      if (response.status === 401 || 
          response.status === 403 ||
          errorMessage.toLowerCase().includes('unauthorized') ||
          errorMessage.toLowerCase().includes('forbidden') ||
          errorMessage.toLowerCase().includes('invalid api key') ||
          errorMessage.toLowerCase().includes('authentication failed') ||
          errorMessage.toLowerCase().includes('auth') && errorMessage.toLowerCase().includes('failed')) {
        throw new Error('OPENROUTER_AUTH_FAILED');
      }
      
      // For other errors, throw the actual error message
      throw new Error(errorMessage || `OpenRouter API error (${response.status})`);
    }

    const data = await response.json();
    return data.content || 'No response';
  } catch (error: any) {
    // Check if it's already an OPENROUTER_AUTH_FAILED error
    if (error.message === 'OPENROUTER_AUTH_FAILED') {
      throw error;
    }
    
    // Check if it's a network error
    if (error.message?.includes('fetch') || error.message?.includes('network') || error.message?.includes('Failed to fetch')) {
      throw new Error('Network error: Could not connect to OpenRouter API. Please check your internet connection.');
    }
    
    // Check if it's an authentication error
    if (error.message?.includes('401') || 
        error.message?.includes('403') ||
        error.message?.toLowerCase().includes('unauthorized') ||
        error.message?.toLowerCase().includes('forbidden') ||
        error.message?.toLowerCase().includes('invalid api key') ||
        error.message?.toLowerCase().includes('authentication failed')) {
      throw new Error('OPENROUTER_AUTH_FAILED');
    }
    
    // For other errors, throw the actual error message
    throw error;
  }
}

// Helper function for business-related AI queries with fallback
export async function getAIInsight(query: string, preset?: string): Promise<string> {
  const messages: OpenRouterMessage[] = [
    {
      role: 'system',
      content: 'You are a helpful business assistant for BlizFlow, a business management application. Provide concise, actionable insights.',
    },
    {
      role: 'user',
      content: query,
    },
  ];

  try {
    // If preset is provided, use it; otherwise the API route will get it from Firestore
    return await callOpenRouter(messages, 'google/gemini-2.0-flash-lite-preview-02-05:free', preset);
  } catch (error: any) {
    // Just throw the error, we don't want complex local fallbacks anymore
    throw error;
  }
}

