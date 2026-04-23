import currencyTaxService from '../currencyTaxService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
}))

describe('CurrencyTaxService', () => {
  describe('getSupportedCurrencies', () => {
    it('should return array of currencies', () => {
      const currencies = currencyTaxService.getSupportedCurrencies()
      
      expect(Array.isArray(currencies)).toBe(true)
      expect(currencies.length).toBeGreaterThan(0)
    })

    it('should include USD as base currency', () => {
      const currencies = currencyTaxService.getSupportedCurrencies()
      const usd = currencies.find(c => c.code === 'USD')
      
      expect(usd).toBeDefined()
      expect(usd?.exchangeRate).toBe(1)
    })

    it('should have required properties for each currency', () => {
      const currencies = currencyTaxService.getSupportedCurrencies()
      
      currencies.forEach(currency => {
        expect(currency).toHaveProperty('code')
        expect(currency).toHaveProperty('name')
        expect(currency).toHaveProperty('symbol')
        expect(currency).toHaveProperty('exchangeRate')
        expect(typeof currency.exchangeRate).toBe('number')
      })
    })
  })

  describe('convertCurrency', () => {
    it('should convert USD to EUR', () => {
      const result = currencyTaxService.convertCurrency(100, 'USD', 'EUR')
      
      expect(typeof result).toBe('number')
      expect(result).toBeGreaterThan(0)
    })

    it('should return same amount when converting to same currency', () => {
      const result = currencyTaxService.convertCurrency(100, 'USD', 'USD')
      
      expect(result).toBe(100)
    })

    it('should handle invalid currency codes', () => {
      const result = currencyTaxService.convertCurrency(100, 'INVALID', 'USD')
      
      // Should fallback to base currency
      expect(typeof result).toBe('number')
    })
  })

  describe('formatCurrency', () => {
    it('should format USD correctly', () => {
      const result = currencyTaxService.formatCurrency(100.50, 'USD')
      
      expect(result).toContain('$')
      expect(result).toContain('100.50')
    })

    it('should format EUR correctly', () => {
      const result = currencyTaxService.formatCurrency(100.50, 'EUR')
      
      expect(result).toContain('€')
      expect(result).toContain('100.50')
    })

    it('should format to 2 decimal places', () => {
      const result = currencyTaxService.formatCurrency(100, 'USD')
      
      expect(result).toMatch(/\d+\.\d{2}$/)
    })

    it('should handle invalid currency code', () => {
      const result = currencyTaxService.formatCurrency(100, 'INVALID')
      
      // Should fallback to USD
      expect(result).toContain('$')
    })
  })
})

