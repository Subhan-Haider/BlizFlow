/**
 * Text Summarization Utility
 * Provides automatic text summarization when AI is unavailable
 */

interface SummarizationOptions {
  maxSentences?: number;
  maxWords?: number;
  preserveStructure?: boolean;
}

class TextSummarizer {
  /**
   * Summarize text using extractive summarization
   */
  summarize(text: string, options: SummarizationOptions = {}): string {
    if (!text || text.trim().length === 0) {
      return '';
    }

    const {
      maxSentences = 3,
      maxWords = 100,
      preserveStructure = false,
    } = options;

    // Split into sentences
    const sentences = this.splitIntoSentences(text);
    
    if (sentences.length <= maxSentences) {
      return text;
    }

    // Score sentences based on importance
    const scoredSentences = sentences.map((sentence, index) => {
      const score = this.scoreSentence(sentence, sentences, index);
      return { sentence, score, index };
    });

    // Sort by score and take top sentences
    scoredSentences.sort((a, b) => b.score - a.score);
    
    // Select top sentences, maintaining original order
    const selectedIndices = scoredSentences
      .slice(0, maxSentences)
      .map(s => s.index)
      .sort((a, b) => a - b);

    const summary = selectedIndices
      .map(idx => sentences[idx])
      .join(' ');

    // Trim to max words if needed
    if (maxWords) {
      const words = summary.split(/\s+/);
      if (words.length > maxWords) {
        return words.slice(0, maxWords).join(' ') + '...';
      }
    }

    return summary;
  }

  /**
   * Extract key points from text
   */
  extractKeyPoints(text: string, maxPoints: number = 5): string[] {
    if (!text) return [];

    const sentences = this.splitIntoSentences(text);
    const keyPoints: string[] = [];

    // Look for numbered/bulleted lists
    const listPattern = /(?:^|\n)[\s]*[•\-\*\+\d+\.\)]\s*(.+)/gm;
    const listMatches = [...text.matchAll(listPattern)];
    
    if (listMatches.length > 0) {
      return listMatches
        .slice(0, maxPoints)
        .map(m => m[1].trim())
        .filter(p => p.length > 10);
    }

    // Extract important sentences
    const scoredSentences = sentences.map((sentence, index) => {
      const score = this.scoreSentence(sentence, sentences, index);
      return { sentence: sentence.trim(), score };
    });

    scoredSentences.sort((a, b) => b.score - a.score);

    return scoredSentences
      .slice(0, maxPoints)
      .map(s => s.sentence)
      .filter(s => s.length > 20);
  }

  /**
   * Split text into sentences
   */
  private splitIntoSentences(text: string): string[] {
    // Remove extra whitespace
    text = text.replace(/\s+/g, ' ').trim();
    
    // Split by sentence endings
    const sentences = text.split(/(?<=[.!?])\s+/);
    
    return sentences
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  /**
   * Score a sentence for importance
   */
  private scoreSentence(
    sentence: string,
    allSentences: string[],
    index: number
  ): number {
    let score = 0;
    const lowerSentence = sentence.toLowerCase();
    const words = lowerSentence.split(/\s+/).filter(w => w.length > 2);

    // Position scoring (first and last sentences are often important)
    if (index === 0) score += 5;
    if (index === allSentences.length - 1) score += 3;
    if (index < 3) score += 2;

    // Length scoring (medium length sentences are often better)
    const wordCount = words.length;
    if (wordCount >= 10 && wordCount <= 25) score += 3;
    if (wordCount < 5) score -= 2; // Too short
    if (wordCount > 40) score -= 1; // Too long

    // Keyword scoring (important business/finance keywords)
    const importantKeywords = [
      'important', 'essential', 'critical', 'key', 'main', 'primary',
      'revenue', 'profit', 'cost', 'expense', 'invoice', 'payment',
      'client', 'customer', 'business', 'strategy', 'improve', 'increase',
      'reduce', 'optimize', 'efficient', 'effective', 'best practice',
      'solution', 'recommend', 'suggest', 'should', 'must', 'need'
    ];

    importantKeywords.forEach(keyword => {
      if (lowerSentence.includes(keyword)) {
        score += 2;
      }
    });

    // Question words (questions are often important)
    if (/^(how|what|why|when|where|who|which)/.test(lowerSentence)) {
      score += 3;
    }

    // Numbered lists or steps
    if (/^\d+[\.\)]/.test(sentence.trim())) {
      score += 2;
    }

    // Contains numbers (often indicates specific data)
    if (/\d+/.test(sentence)) {
      score += 1;
    }

    // Word frequency (sentences with common words across document are important)
    const commonWords = this.findCommonWords(allSentences);
    const sentenceCommonWords = words.filter(w => commonWords.includes(w)).length;
    score += sentenceCommonWords * 0.5;

    return score;
  }

  /**
   * Find common words across all sentences
   */
  private findCommonWords(sentences: string[]): string[] {
    const wordCounts: Record<string, number> = {};
    
    sentences.forEach(sentence => {
      const words = sentence.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      words.forEach(word => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      });
    });

    // Return words that appear in at least 30% of sentences
    const threshold = Math.ceil(sentences.length * 0.3);
    return Object.entries(wordCounts)
      .filter(([_, count]) => count >= threshold)
      .map(([word, _]) => word);
  }

  /**
   * Create a summary with bullet points
   */
  summarizeAsBullets(text: string, maxPoints: number = 5): string {
    const keyPoints = this.extractKeyPoints(text, maxPoints);
    
    if (keyPoints.length === 0) {
      // Fallback to sentence-based summary
      const summary = this.summarize(text, { maxSentences: maxPoints });
      const sentences = this.splitIntoSentences(summary);
      return sentences.map((s, i) => `${i + 1}. ${s}`).join('\n');
    }

    return keyPoints.map((point, i) => `${i + 1}. ${point}`).join('\n');
  }

  /**
   * Summarize business metrics/data
   */
  summarizeBusinessData(data: {
    revenue?: number;
    expenses?: number;
    profit?: number;
    invoices?: number;
    clients?: number;
    [key: string]: any;
  }): string {
    const points: string[] = [];

    if (data.revenue !== undefined) {
      points.push(`Total Revenue: $${data.revenue.toLocaleString()}`);
    }
    if (data.expenses !== undefined) {
      points.push(`Total Expenses: $${data.expenses.toLocaleString()}`);
    }
    if (data.profit !== undefined) {
      points.push(`Net Profit: $${data.profit.toLocaleString()}`);
    }
    if (data.invoices !== undefined) {
      points.push(`Total Invoices: ${data.invoices}`);
    }
    if (data.clients !== undefined) {
      points.push(`Active Clients: ${data.clients}`);
    }

    if (data.revenue && data.expenses) {
      const margin = ((data.revenue - data.expenses) / data.revenue * 100).toFixed(1);
      points.push(`Profit Margin: ${margin}%`);
    }

    return points.join('\n');
  }
}

export default new TextSummarizer();

