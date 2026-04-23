'use client';

import { db } from '@/firebase';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';

export interface InvoiceSuggestion {
  field: string;
  value: any;
  confidence: number;
  reason: string;
}

export interface InvoiceGenerationData {
  clientId?: string;
  clientName?: string;
  clientEmail?: string;
  items?: Array<{
    description: string;
    quantity?: number;
    price?: number;
    total?: number;
  }>;
  dueDate?: string;
  issueDate?: string;
  notes?: string;
  terms?: string;
  taxRate?: number;
  discount?: number;
}

class AIInvoiceGeneratorService {
  /**
   * Auto-fill invoice fields using AI
   */
  async autoFillInvoice(
    userId: string,
    partialData: Partial<InvoiceGenerationData>
  ): Promise<InvoiceSuggestion[]> {
    const suggestions: InvoiceSuggestion[] = [];

    try {
      // Get user's historical data
      const historicalData = await this.getHistoricalData(userId);

      // Suggest client information
      if (partialData.clientId) {
        const clientSuggestions = await this.suggestClientInfo(userId, partialData.clientId);
        suggestions.push(...clientSuggestions);
      }

      // Suggest items based on client history
      if (partialData.clientId) {
        const itemSuggestions = await this.suggestItems(userId, partialData.clientId, historicalData);
        suggestions.push(...itemSuggestions);
      }

      // Suggest due date
      const dueDateSuggestion = this.suggestDueDate(historicalData);
      if (dueDateSuggestion) {
        suggestions.push(dueDateSuggestion);
      }

      // Suggest terms
      const termsSuggestion = this.suggestTerms(historicalData, partialData.clientId);
      if (termsSuggestion) {
        suggestions.push(termsSuggestion);
      }

      // Suggest tax rate
      const taxSuggestion = this.suggestTaxRate(historicalData);
      if (taxSuggestion) {
        suggestions.push(taxSuggestion);
      }

      // Suggest notes
      if (partialData.items && partialData.items.length > 0) {
        const notesSuggestion = this.suggestNotes(partialData.items);
        if (notesSuggestion) {
          suggestions.push(notesSuggestion);
        }
      }

      return suggestions.sort((a, b) => b.confidence - a.confidence);
    } catch (error) {
      console.error('Error auto-filling invoice:', error);
      return suggestions;
    }
  }

  /**
   * Get historical invoice data
   */
  private async getHistoricalData(userId: string): Promise<any> {
    try {
      const invoicesRef = collection(db, `users/${userId}/invoices`);
      const snapshot = await getDocs(query(invoicesRef));
      
      const invoices: any[] = [];
      snapshot.forEach((doc) => {
        invoices.push({ id: doc.id, ...doc.data() });
      });

      return {
        invoices: invoices.slice(0, 50), // Last 50 invoices
        totalInvoices: invoices.length,
        averageAmount: invoices.reduce((sum, inv) => sum + (inv.total || 0), 0) / invoices.length || 0,
        commonTerms: this.getMostCommon(invoices, 'terms'),
        commonDueDays: this.calculateAverageDueDays(invoices),
        commonTaxRate: this.getMostCommon(invoices, 'taxRate'),
      };
    } catch (error) {
      console.error('Error getting historical data:', error);
      return { invoices: [], totalInvoices: 0 };
    }
  }

  /**
   * Suggest client information
   */
  private async suggestClientInfo(
    userId: string,
    clientId: string
  ): Promise<InvoiceSuggestion[]> {
    const suggestions: InvoiceSuggestion[] = [];

    try {
      const clientDoc = await getDoc(doc(db, `users/${userId}/clients`, clientId));
      if (clientDoc.exists()) {
        const client = clientDoc.data();
        
        suggestions.push({
          field: 'clientName',
          value: client.name || client.email?.split('@')[0] || '',
          confidence: 1.0,
          reason: 'Client name from database',
        });

        suggestions.push({
          field: 'clientEmail',
          value: client.email || '',
          confidence: 1.0,
          reason: 'Client email from database',
        });

        // Get client's previous invoices
        const invoicesRef = collection(db, `users/${userId}/invoices`);
        const clientInvoicesQuery = query(invoicesRef, where('clientId', '==', clientId));
        const clientInvoicesSnapshot = await getDocs(clientInvoicesQuery);
        
        const clientInvoices: any[] = [];
        clientInvoicesSnapshot.forEach((doc) => {
          clientInvoices.push(doc.data());
        });

        if (clientInvoices.length > 0) {
          // Suggest common items for this client
          const commonItems = this.getCommonItemsForClient(clientInvoices);
          if (commonItems.length > 0) {
            suggestions.push({
              field: 'items',
              value: commonItems,
              confidence: 0.8,
              reason: `Based on ${clientInvoices.length} previous invoices for this client`,
            });
          }

          // Suggest terms based on client history
          const commonTerms = this.getMostCommon(clientInvoices, 'terms');
          if (commonTerms) {
            suggestions.push({
              field: 'terms',
              value: commonTerms,
              confidence: 0.7,
              reason: 'Common terms used for this client',
            });
          }
        }
      }
    } catch (error) {
      console.error('Error suggesting client info:', error);
    }

    return suggestions;
  }

  /**
   * Suggest items based on history
   */
  private async suggestItems(
    userId: string,
    clientId: string,
    historicalData: any
  ): Promise<InvoiceSuggestion[]> {
    const suggestions: InvoiceSuggestion[] = [];

    try {
      // Get client's previous invoices
      const invoicesRef = collection(db, `users/${userId}/invoices`);
      const clientInvoicesQuery = query(invoicesRef, where('clientId', '==', clientId));
      const clientInvoicesSnapshot = await getDocs(clientInvoicesQuery);
      
      const clientInvoices: any[] = [];
      clientInvoicesSnapshot.forEach((doc) => {
        clientInvoices.push(doc.data());
      });

      if (clientInvoices.length > 0) {
        const commonItems = this.getCommonItemsForClient(clientInvoices);
        if (commonItems.length > 0) {
          suggestions.push({
            field: 'items',
            value: commonItems,
            confidence: 0.85,
            reason: `Based on ${clientInvoices.length} previous invoices`,
          });
        }
      } else if (historicalData.invoices && historicalData.invoices.length > 0) {
        // Use general history if no client-specific history
        const generalItems = this.getCommonItems(historicalData.invoices);
        if (generalItems.length > 0) {
          suggestions.push({
            field: 'items',
            value: generalItems,
            confidence: 0.6,
            reason: 'Based on your invoice history',
          });
        }
      }
    } catch (error) {
      console.error('Error suggesting items:', error);
    }

    return suggestions;
  }

  /**
   * Get common items for a client
   */
  private getCommonItemsForClient(invoices: any[]): any[] {
    const itemMap = new Map<string, { count: number; total: number; avgPrice: number }>();
    
    invoices.forEach((invoice) => {
      if (invoice.items && Array.isArray(invoice.items)) {
        invoice.items.forEach((item: any) => {
          const key = item.description?.toLowerCase() || '';
          if (key) {
            const existing = itemMap.get(key) || { count: 0, total: 0, avgPrice: 0 };
            existing.count += 1;
            existing.total += item.total || item.price || 0;
            existing.avgPrice = existing.total / existing.count;
            itemMap.set(key, existing);
          }
        });
      }
    });

    // Get top 3 most common items
    const sortedItems = Array.from(itemMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3);

    return sortedItems.map(([description, data]) => ({
      description: description.charAt(0).toUpperCase() + description.slice(1),
      quantity: 1,
      price: data.avgPrice,
      total: data.avgPrice,
    }));
  }

  /**
   * Get common items from all invoices
   */
  private getCommonItems(invoices: any[]): any[] {
    return this.getCommonItemsForClient(invoices);
  }

  /**
   * Suggest due date
   */
  private suggestDueDate(historicalData: any): InvoiceSuggestion | null {
    if (!historicalData.commonDueDays) return null;

    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + historicalData.commonDueDays);

    return {
      field: 'dueDate',
      value: dueDate.toISOString().split('T')[0],
      confidence: 0.7,
      reason: `Based on your average payment terms of ${historicalData.commonDueDays} days`,
    };
  }

  /**
   * Suggest terms
   */
  private suggestTerms(historicalData: any, clientId?: string): InvoiceSuggestion | null {
    if (historicalData.commonTerms) {
      return {
        field: 'terms',
        value: historicalData.commonTerms,
        confidence: 0.8,
        reason: 'Your most commonly used payment terms',
      };
    }
    return null;
  }

  /**
   * Suggest tax rate
   */
  private suggestTaxRate(historicalData: any): InvoiceSuggestion | null {
    if (historicalData.commonTaxRate) {
      return {
        field: 'taxRate',
        value: historicalData.commonTaxRate,
        confidence: 0.9,
        reason: 'Your standard tax rate',
      };
    }
    return null;
  }

  /**
   * Suggest notes
   */
  private suggestNotes(items: any[]): InvoiceSuggestion | null {
    if (items.length === 0) return null;

    const note = `Thank you for your business. This invoice includes ${items.length} item${items.length > 1 ? 's' : ''}.`;

    return {
      field: 'notes',
      value: note,
      confidence: 0.5,
      reason: 'Generated based on invoice items',
    };
  }

  /**
   * Get most common value from array
   */
  private getMostCommon(array: any[], field: string): any {
    const valueMap = new Map<any, number>();
    
    array.forEach((item) => {
      const value = item[field];
      if (value !== undefined && value !== null && value !== '') {
        valueMap.set(value, (valueMap.get(value) || 0) + 1);
      }
    });

    if (valueMap.size === 0) return null;

    let maxCount = 0;
    let mostCommon: any = null;

    valueMap.forEach((count, value) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = value;
      }
    });

    return mostCommon;
  }

  /**
   * Calculate average due days
   */
  private calculateAverageDueDays(invoices: any[]): number {
    const dueDays: number[] = [];

    invoices.forEach((invoice) => {
      if (invoice.issueDate && invoice.dueDate) {
        const issue = new Date(invoice.issueDate);
        const due = new Date(invoice.dueDate);
        const days = Math.round((due.getTime() - issue.getTime()) / (1000 * 60 * 60 * 24));
        if (days > 0 && days < 365) {
          dueDays.push(days);
        }
      }
    });

    if (dueDays.length === 0) return 30; // Default to 30 days

    const sum = dueDays.reduce((a, b) => a + b, 0);
    return Math.round(sum / dueDays.length);
  }

  /**
   * Generate complete invoice from description
   */
  async generateFromDescription(
    userId: string,
    description: string
  ): Promise<Partial<InvoiceGenerationData>> {
    // Extract information from description using pattern matching
    const data: Partial<InvoiceGenerationData> = {};

    // Extract client name
    const clientMatch = description.match(/(?:client|customer|for)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i);
    if (clientMatch) {
      data.clientName = clientMatch[1];
    }

    // Extract items
    const itemMatches = description.match(/(\d+)\s*(?:x|×)?\s*([^$]+?)\s*(?:at|@)?\s*\$?(\d+(?:\.\d+)?)/gi);
    if (itemMatches) {
      data.items = itemMatches.map((match) => {
        const parts = match.match(/(\d+)\s*(?:x|×)?\s*(.+?)\s*(?:at|@)?\s*\$?(\d+(?:\.\d+)?)/i);
        if (parts) {
          const quantity = parseInt(parts[1]) || 1;
          const description = parts[2].trim();
          const price = parseFloat(parts[3]);
          return {
            description,
            quantity,
            price,
            total: quantity * price,
          };
        }
        return null;
      }).filter(Boolean) as any[];
    }

    // Extract due date
    const dateMatch = description.match(/(?:due|by)\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
    if (dateMatch) {
      data.dueDate = dateMatch[1];
    }

    return data;
  }
}

export default new AIInvoiceGeneratorService();

