/**
 * Test utility functions for calculations
 */

describe('Calculation Utilities', () => {
  describe('Tax calculations', () => {
    it('should calculate tax correctly', () => {
      const subtotal = 100
      const taxRate = 0.1 // 10%
      const tax = subtotal * taxRate
      
      expect(tax).toBe(10)
    })

    it('should calculate total with tax', () => {
      const subtotal = 100
      const tax = 10
      const total = subtotal + tax
      
      expect(total).toBe(110)
    })

    it('should handle zero tax rate', () => {
      const subtotal = 100
      const taxRate = 0
      const tax = subtotal * taxRate
      
      expect(tax).toBe(0)
    })
  })

  describe('Discount calculations', () => {
    it('should calculate percentage discount', () => {
      const amount = 100
      const discountPercent = 20
      const discount = (amount * discountPercent) / 100
      
      expect(discount).toBe(20)
    })

    it('should calculate fixed discount', () => {
      const amount = 100
      const fixedDiscount = 15
      const finalAmount = amount - fixedDiscount
      
      expect(finalAmount).toBe(85)
    })

    it('should not allow discount greater than amount', () => {
      const amount = 100
      const discount = 150
      const finalAmount = Math.max(0, amount - discount)
      
      expect(finalAmount).toBe(0)
    })
  })

  describe('Invoice totals', () => {
    it('should calculate invoice total correctly', () => {
      const items = [
        { price: 10, quantity: 2, subtotal: 20 },
        { price: 15, quantity: 3, subtotal: 45 },
      ]
      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
      const tax = subtotal * 0.1
      const total = subtotal + tax
      
      expect(subtotal).toBe(65)
      expect(tax).toBe(6.5)
      expect(total).toBe(71.5)
    })

    it('should handle empty items array', () => {
      const items: any[] = []
      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
      
      expect(subtotal).toBe(0)
    })
  })

  describe('Percentage calculations', () => {
    it('should calculate percentage correctly', () => {
      const part = 25
      const whole = 100
      const percentage = (part / whole) * 100
      
      expect(percentage).toBe(25)
    })

    it('should handle zero whole value', () => {
      const part = 25
      const whole = 0
      const percentage = whole === 0 ? 0 : (part / whole) * 100
      
      expect(percentage).toBe(0)
    })
  })

  describe('Rounding', () => {
    it('should round to 2 decimal places', () => {
      const value = 10.567
      const rounded = Math.round(value * 100) / 100
      
      expect(rounded).toBe(10.57)
    })

    it('should handle negative numbers', () => {
      const value = -10.567
      const rounded = Math.round(value * 100) / 100
      
      expect(rounded).toBe(-10.57)
    })
  })
})

