import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  exchangeRate: number; // Rate relative to base currency (USD)
}

export interface TaxRate {
  id: string;
  name: string;
  rate: number;
  type: 'percentage' | 'fixed';
  applicableTo: 'all' | 'products' | 'services';
  country?: string;
  state?: string;
}

class CurrencyTaxService {
  private baseCurrency = 'USD';

  /**
   * Get supported currencies
   */
  getSupportedCurrencies(): Currency[] {
    return [
      { code: 'USD', name: 'US Dollar', symbol: '$', exchangeRate: 1 },
      { code: 'EUR', name: 'Euro', symbol: '€', exchangeRate: 0.85 },
      { code: 'GBP', name: 'British Pound', symbol: '£', exchangeRate: 0.73 },
      { code: 'JPY', name: 'Japanese Yen', symbol: '¥', exchangeRate: 110 },
      { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', exchangeRate: 1.25 },
      { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', exchangeRate: 1.35 },
      { code: 'INR', name: 'Indian Rupee', symbol: '₹', exchangeRate: 75 },
      { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', exchangeRate: 6.5 },
      { code: 'MXN', name: 'Mexican Peso', symbol: '$', exchangeRate: 20 },
      { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', exchangeRate: 5.2 },
    ];
  }

  /**
   * Convert amount from one currency to another
   */
  convertCurrency(amount: number, fromCurrency: string, toCurrency: string): number {
    const currencies = this.getSupportedCurrencies();
    const from = currencies.find(c => c.code === fromCurrency) || currencies[0];
    const to = currencies.find(c => c.code === toCurrency) || currencies[0];

    // Convert to base currency first, then to target currency
    const baseAmount = amount / from.exchangeRate;
    return baseAmount * to.exchangeRate;
  }

  /**
   * Format currency amount
   */
  formatCurrency(amount: number, currencyCode: string): string {
    const currencies = this.getSupportedCurrencies();
    const currency = currencies.find(c => c.code === currencyCode) || currencies[0];
    
    return `${currency.symbol}${amount.toFixed(2)}`;
  }

  /**
   * Get user's preferred currency
   */
  async getUserCurrency(userId: string): Promise<string> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        return userDoc.data().preferredCurrency || 'USD';
      }
      return 'USD';
    } catch (error) {
      console.error('Error getting user currency:', error);
      return 'USD';
    }
  }

  /**
   * Set user's preferred currency
   */
  async setUserCurrency(userId: string, currencyCode: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId), {
        preferredCurrency: currencyCode,
        updatedAt: new Date(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error setting user currency:', error);
      return { success: false, error: error.message || 'Failed to set currency' };
    }
  }

  /**
   * Get tax rates for a user
   */
  async getTaxRates(userId: string): Promise<TaxRate[]> {
    try {
      const settingsDoc = await getDoc(doc(db, 'users', userId, 'settings', 'tax'));
      if (settingsDoc.exists()) {
        return settingsDoc.data().taxRates || [];
      }
      return [];
    } catch (error) {
      console.error('Error getting tax rates:', error);
      return [];
    }
  }

  /**
   * Save tax rates for a user
   */
  async saveTaxRates(userId: string, taxRates: TaxRate[]): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(doc(db, 'users', userId, 'settings', 'tax'), {
        taxRates,
        updatedAt: new Date(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error saving tax rates:', error);
      return { success: false, error: error.message || 'Failed to save tax rates' };
    }
  }

  /**
   * Calculate tax for an amount
   */
  calculateTax(amount: number, taxRate: TaxRate): number {
    if (taxRate.type === 'percentage') {
      return amount * (taxRate.rate / 100);
    } else {
      return taxRate.rate;
    }
  }

  /**
   * Get applicable tax rates for a location
   */
  async getApplicableTaxRates(userId: string, country?: string, state?: string): Promise<TaxRate[]> {
    const allRates = await this.getTaxRates(userId);
    
    return allRates.filter(rate => {
      if (rate.applicableTo === 'all') return true;
      if (country && rate.country && rate.country !== country) return false;
      if (state && rate.state && rate.state !== state) return false;
      return true;
    });
  }
}

export default new CurrencyTaxService();

