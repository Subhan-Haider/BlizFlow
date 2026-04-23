// DuckDuckGo API Service for instant answers

const DUCKDUCKGO_API_URL = process.env.DUCKDUCKGO_API_URL || 'https://api.duckduckgo.com/';

export interface DuckDuckGoResult {
  AbstractText?: string;
  AbstractURL?: string;
  Heading?: string;
  Answer?: string;
  AnswerType?: string;
  Definition?: string;
  DefinitionURL?: string;
}

export async function searchDuckDuckGo(query: string): Promise<DuckDuckGoResult | null> {
  try {
    // DuckDuckGo Instant Answer API
    const response = await fetch(
      `${DUCKDUCKGO_API_URL}?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
    );

    if (!response.ok) {
      throw new Error('DuckDuckGo API error');
    }

    const data = await response.json();
    return data as DuckDuckGoResult;
  } catch (error) {
    console.error('DuckDuckGo API error:', error);
    return null;
  }
}

// Get instant answer for a query
export async function getInstantAnswer(query: string): Promise<string | null> {
  const result = await searchDuckDuckGo(query);
  
  if (result?.Answer) {
    return result.Answer;
  }
  
  if (result?.AbstractText) {
    return result.AbstractText;
  }
  
  if (result?.Definition) {
    return result.Definition;
  }
  
  return null;
}

