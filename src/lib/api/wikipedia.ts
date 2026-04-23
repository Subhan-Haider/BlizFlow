// Wikipedia API Service for information lookup

const WIKIPEDIA_API_URL = process.env.WIKIPEDIA_API_URL || 'https://en.wikipedia.org/w/api.php';

export interface WikipediaResult {
  title: string;
  extract: string;
  url: string;
}

export async function searchWikipedia(query: string, limit: number = 1): Promise<WikipediaResult[]> {
  try {
    // First, search for pages
    const searchResponse = await fetch(
      `${WIKIPEDIA_API_URL}?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*&srlimit=${limit}`
    );

    if (!searchResponse.ok) {
      throw new Error('Wikipedia search API error');
    }

    const searchData = await searchResponse.json();
    const pageIds = searchData.query?.search?.map((item: any) => item.pageid) || [];

    if (pageIds.length === 0) {
      return [];
    }

    // Get page content
    const contentResponse = await fetch(
      `${WIKIPEDIA_API_URL}?action=query&pageids=${pageIds.join('|')}&prop=extracts|info&inprop=url&format=json&origin=*&exintro=1&explaintext=1`
    );

    if (!contentResponse.ok) {
      throw new Error('Wikipedia content API error');
    }

    const contentData = await contentResponse.json();
    const pages = contentData.query?.pages || {};

    return Object.values(pages).map((page: any) => ({
      title: page.title,
      extract: page.extract || '',
      url: page.fullurl || '',
    }));
  } catch (error) {
    console.error('Wikipedia API error:', error);
    return [];
  }
}

// Get summary for a topic
export async function getWikipediaSummary(topic: string): Promise<string | null> {
  const results = await searchWikipedia(topic, 1);
  return results[0]?.extract || null;
}

