'use client';

import { db } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';

export interface EmailTemplate {
  type: 'marketing' | 'transactional' | 'notification' | 'follow-up' | 'promotional';
  subject: string;
  body: string;
  tone: 'professional' | 'friendly' | 'formal' | 'casual' | 'persuasive';
  variables?: Record<string, string>;
}

export interface EmailGenerationRequest {
  type: EmailTemplate['type'];
  purpose: string;
  recipientName?: string;
  recipientEmail?: string;
  tone?: EmailTemplate['tone'];
  keyPoints?: string[];
  customInstructions?: string;
  variables?: Record<string, string>;
}

class AIEmailGeneratorService {
  /**
   * Generate email using AI
   */
  async generateEmail(request: EmailGenerationRequest): Promise<EmailTemplate> {
    try {
      // Try to use OpenRouter API if available
      const apiKey = await this.getOpenRouterKey();
      
      if (apiKey) {
        return await this.generateWithOpenRouter(request, apiKey);
      }

      // Fallback to template-based generation
      return this.generateFromTemplate(request);
    } catch (error: any) {
      console.error('Error generating email:', error);
      // Fallback to template-based generation
      return this.generateFromTemplate(request);
    }
  }

  /**
   * Generate email using OpenRouter API
   */
  private async generateWithOpenRouter(
    request: EmailGenerationRequest,
    apiKey: string
  ): Promise<EmailTemplate> {
    const prompt = this.buildPrompt(request);
    
    try {
      // Get app URL for HTTP-Referer header
      const appUrl = typeof window !== 'undefined' 
        ? window.location.origin 
        : process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online';

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': appUrl,
          'X-Title': 'BlizFlow',
        },
        body: JSON.stringify({
          model: 'openai/gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a professional email writing assistant. Generate professional, clear, and effective emails.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error('OpenRouter API request failed');
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content || '';
      
      // Parse the response to extract subject and body
      const { subject, body } = this.parseEmailResponse(content);
      
      return {
        type: request.type,
        subject,
        body,
        tone: request.tone || 'professional',
        variables: request.variables,
      };
    } catch (error) {
      console.error('OpenRouter API error:', error);
      // Fallback to template-based generation instead of throwing
      console.warn('Falling back to template-based generation');
      return this.generateFromTemplate(request);
    }
  }

  /**
   * Build prompt for AI generation
   */
  private buildPrompt(request: EmailGenerationRequest): string {
    const tone = request.tone || 'professional';
    const recipient = request.recipientName || 'valued customer';
    
    let prompt = `Generate a ${tone} ${request.type} email with the following requirements:\n\n`;
    prompt += `Purpose: ${request.purpose}\n`;
    prompt += `Recipient: ${recipient}\n`;
    
    if (request.keyPoints && request.keyPoints.length > 0) {
      prompt += `Key points to include:\n${request.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n`;
    }
    
    if (request.customInstructions) {
      prompt += `Additional instructions: ${request.customInstructions}\n`;
    }
    
    prompt += `\nPlease provide:\n1. A compelling subject line\n2. A well-structured email body\n\n`;
    prompt += `Format your response as:\nSUBJECT: [subject line]\nBODY:\n[email body]`;
    
    return prompt;
  }

  /**
   * Parse AI response to extract subject and body
   */
  private parseEmailResponse(content: string): { subject: string; body: string } {
    const subjectMatch = content.match(/SUBJECT:\s*(.+)/i);
    const bodyMatch = content.match(/BODY:\s*([\s\S]+)/i);
    
    let subject = 'Email Subject';
    let body = content;
    
    if (subjectMatch) {
      subject = subjectMatch[1].trim();
    }
    
    if (bodyMatch) {
      body = bodyMatch[1].trim();
    } else if (subjectMatch) {
      // If body not found but subject is, remove subject line from body
      body = content.replace(/SUBJECT:.*/i, '').trim();
    }
    
    return { subject, body };
  }

  /**
   * Generate email from templates (fallback)
   */
  private generateFromTemplate(request: EmailGenerationRequest): EmailTemplate {
    const templates = this.getEmailTemplates();
    const template = templates[request.type] || templates.marketing;
    
    let subject = template.subject;
    let body = template.body;
    
    // Replace variables
    const variables = {
      recipientName: request.recipientName || 'Valued Customer',
      recipientEmail: request.recipientEmail || '',
      ...request.variables,
    };
    
    Object.entries(variables).forEach(([key, value]) => {
      subject = subject.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
      body = body.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });
    
    // Add key points if provided
    if (request.keyPoints && request.keyPoints.length > 0) {
      const pointsList = request.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n');
      body = body.replace('{{keyPoints}}', pointsList);
    }
    
    return {
      type: request.type,
      subject,
      body,
      tone: request.tone || 'professional',
      variables,
    };
  }

  /**
   * Get email templates
   */
  private getEmailTemplates(): Record<string, EmailTemplate> {
    return {
      marketing: {
        type: 'marketing',
        subject: 'Special Offer Just for You, {{recipientName}}!',
        body: `Dear {{recipientName}},

We're excited to share a special offer with you!

{{keyPoints}}

Don't miss out on this opportunity. Act now and take advantage of this exclusive deal.

Best regards,
The Team`,
        tone: 'professional',
      },
      transactional: {
        type: 'transactional',
        subject: 'Your Order Confirmation - {{orderNumber}}',
        body: `Hello {{recipientName}},

Thank you for your order! We've received your order and it's being processed.

Order Details:
{{keyPoints}}

We'll send you another email once your order ships.

Thank you for your business!

Best regards,
Customer Service`,
        tone: 'professional',
      },
      notification: {
        type: 'notification',
        subject: 'Important Update: {{title}}',
        body: `Hello {{recipientName}},

We wanted to inform you about an important update:

{{keyPoints}}

If you have any questions, please don't hesitate to contact us.

Best regards,
The Team`,
        tone: 'professional',
      },
      'follow-up': {
        type: 'follow-up',
        subject: 'Following Up on Our Conversation',
        body: `Hello {{recipientName}},

I wanted to follow up on our recent conversation.

{{keyPoints}}

I look forward to hearing from you soon.

Best regards,
{{senderName}}`,
        tone: 'friendly',
      },
      promotional: {
        type: 'promotional',
        subject: '🎉 Exclusive Promotion: {{promoName}}',
        body: `Hi {{recipientName}},

We have an exciting promotion just for you!

{{keyPoints}}

This offer is limited, so don't wait!

Best regards,
The Marketing Team`,
        tone: 'persuasive',
      },
    };
  }

  /**
   * Get OpenRouter API key from Firestore
   */
  private async getOpenRouterKey(): Promise<string | null> {
    try {
      const apiSettingsDoc = await getDoc(doc(db, 'systemSettings', 'api'));
      if (apiSettingsDoc.exists()) {
        const data = apiSettingsDoc.data();
        return data.openRouterApiKey || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY || null;
      }
      return process.env.NEXT_PUBLIC_OPENROUTER_API_KEY || null;
    } catch (error) {
      console.error('Error getting OpenRouter key:', error);
      return process.env.NEXT_PUBLIC_OPENROUTER_API_KEY || null;
    }
  }

  /**
   * Generate multiple email variations
   */
  async generateVariations(
    request: EmailGenerationRequest,
    count: number = 3
  ): Promise<EmailTemplate[]> {
    const variations: EmailTemplate[] = [];
    
    for (let i = 0; i < count; i++) {
      const variation = await this.generateEmail({
        ...request,
        tone: this.getVariationTone(request.tone || 'professional', i),
      });
      variations.push(variation);
    }
    
    return variations;
  }

  /**
   * Get variation tone
   */
  private getVariationTone(baseTone: string, index: number): EmailTemplate['tone'] {
    const tones: EmailTemplate['tone'][] = ['professional', 'friendly', 'formal', 'casual', 'persuasive'];
    const baseIndex = tones.indexOf(baseTone as EmailTemplate['tone']);
    const variationIndex = (baseIndex + index) % tones.length;
    return tones[variationIndex];
  }

  /**
   * Improve existing email
   */
  async improveEmail(email: { subject: string; body: string }, improvements: string[]): Promise<EmailTemplate> {
    const request: EmailGenerationRequest = {
      type: 'marketing',
      purpose: `Improve this email: ${email.subject}`,
      customInstructions: `Original email:\nSubject: ${email.subject}\nBody: ${email.body}\n\nImprovements needed: ${improvements.join(', ')}`,
      tone: 'professional',
    };
    
    return await this.generateEmail(request);
  }
}

export default new AIEmailGeneratorService();

