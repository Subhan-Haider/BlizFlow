// HuggingFace API Service for AI models

// For client-side code, we need NEXT_PUBLIC_ prefix
// Fallback to direct key for development (not recommended for production)
const HF_API_KEY = 
  process.env.NEXT_PUBLIC_HF_API_KEY || 
  process.env.HF_API_KEY ||
  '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'; // Fallback for development

export interface HuggingFaceResponse {
  generated_text?: string;
  [key: string]: any;
}

export async function callHuggingFaceModel(
  model: string,
  inputs: string,
  parameters?: Record<string, any>
): Promise<string> {
  if (!HF_API_KEY) {
    throw new Error('HuggingFace API key is not configured');
  }

  try {
    const response = await fetch(
      `https://api-inference.huggingface.co/models/${model}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${HF_API_KEY}`,
        },
        body: JSON.stringify({
          inputs,
          parameters: parameters || {},
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`HuggingFace API error: ${error}`);
    }

    const data: HuggingFaceResponse | HuggingFaceResponse[] = await response.json();
    
    // Handle array response
    if (Array.isArray(data)) {
      return data[0]?.generated_text || '';
    }
    
    return data.generated_text || '';
  } catch (error) {
    console.error('HuggingFace API error:', error);
    throw error;
  }
}

// Text summarization with fallback
export async function summarizeText(text: string): Promise<string> {
  try {
    return await callHuggingFaceModel('facebook/bart-large-cnn', text);
  } catch (error: any) {
    console.warn('[Text Summarizer] HuggingFace API failed, using fallback:', error.message);
    
    // Use built-in summarizer as fallback
    if (typeof window !== 'undefined') {
      try {
        const textSummarizer = (await import('@/lib/utils/textSummarizer')).default;
        const summary = textSummarizer.summarize(text, { maxSentences: 3, maxWords: 100 });
        
        if (summary) {
          return `${summary}\n\n*This summary was generated using our built-in summarizer. AI service is currently unavailable.*`;
        }
      } catch (fallbackError) {
        console.error('[Text Summarizer] Fallback also failed:', fallbackError);
      }
    }
    
    // If fallback fails, throw original error
    throw error;
  }
}

// Sentiment analysis with fallback
export async function analyzeSentiment(text: string): Promise<string> {
  try {
    return await callHuggingFaceModel('cardiffnlp/twitter-roberta-base-sentiment-latest', text);
  } catch (error: any) {
    console.warn('[Sentiment Analysis] HuggingFace API failed, using fallback:', error.message);
    
    // Use simple sentiment analysis as fallback
    if (typeof window !== 'undefined') {
      try {
        const sentiment = analyzeSentimentFallback(text);
        return `${sentiment}\n\n*This analysis was generated using our built-in sentiment analyzer. AI service is currently unavailable.*`;
      } catch (fallbackError) {
        console.error('[Sentiment Analysis] Fallback also failed:', fallbackError);
      }
    }
    
    throw error;
  }
}

// Simple sentiment analysis fallback (exported for use in module)
export function analyzeSentimentFallback(text: string): string {
  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'happy', 'pleased', 'satisfied', 'positive', 'best', 'perfect', 'awesome', 'brilliant'];
  const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'hate', 'angry', 'disappointed', 'frustrated', 'negative', 'worst', 'poor', 'sad', 'unhappy', 'disgusting', 'annoying'];
  
  const lowerText = text.toLowerCase();
  let positiveCount = 0;
  let negativeCount = 0;
  
  positiveWords.forEach(word => {
    if (lowerText.includes(word)) positiveCount++;
  });
  
  negativeWords.forEach(word => {
    if (lowerText.includes(word)) negativeCount++;
  });
  
  if (positiveCount > negativeCount) {
    return `Sentiment: Positive (${positiveCount} positive indicators found)\nConfidence: ${Math.min(90, 50 + (positiveCount * 10))}%`;
  } else if (negativeCount > positiveCount) {
    return `Sentiment: Negative (${negativeCount} negative indicators found)\nConfidence: ${Math.min(90, 50 + (negativeCount * 10))}%`;
  } else {
    return `Sentiment: Neutral\nConfidence: 60%`;
  }
}

// Text classification
export async function classifyText(text: string, model: string = 'distilbert-base-uncased-finetuned-sst-2-english'): Promise<string> {
  return callHuggingFaceModel(model, text);
}

