import promoCodeService from '../promoCodeService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  doc: jest.fn(),
  updateDoc: jest.fn(),
  increment: jest.fn((value) => value),
  Timestamp: {
    now: jest.fn(() => new Date()),
  },
}))

describe('PromoCodeService', () => {
  describe('validatePromoCode', () => {
    beforeEach(() => {
      jest.clearAllMocks()
    })

    it('should reject empty promo code', async () => {
      const result = await promoCodeService.validatePromoCode('', 100)
      
      expect(result.valid).toBe(false)
      expect(result.error).toContain('enter a promo code')
    })

    it('should reject invalid promo code', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValue({ empty: true })

      const result = await promoCodeService.validatePromoCode('INVALID', 100)
      
      expect(result.valid).toBe(false)
      expect(result.error).toContain('Invalid promo code')
    })

    it('should validate percentage discount', async () => {
      const { getDocs } = require('firebase/firestore')
      const mockPromoCode = {
        id: 'promo-1',
        code: 'SAVE20',
        discountType: 'percentage',
        discountValue: 20,
        validFrom: { toDate: () => new Date(Date.now() - 86400000) },
        validUntil: { toDate: () => new Date(Date.now() + 86400000) },
        usedCount: 0,
        isActive: true,
        applicableTo: 'all',
      }

      getDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'promo-1', data: () => mockPromoCode }],
      })

      const result = await promoCodeService.validatePromoCode('SAVE20', 100)
      
      expect(result.valid).toBe(true)
      expect(result.discount).toBe(20) // 20% of 100
    })

    it('should validate fixed discount', async () => {
      const { getDocs } = require('firebase/firestore')
      const mockPromoCode = {
        id: 'promo-2',
        code: 'FIXED10',
        discountType: 'fixed',
        discountValue: 10,
        validFrom: { toDate: () => new Date(Date.now() - 86400000) },
        validUntil: { toDate: () => new Date(Date.now() + 86400000) },
        usedCount: 0,
        isActive: true,
        applicableTo: 'all',
      }

      getDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'promo-2', data: () => mockPromoCode }],
      })

      const result = await promoCodeService.validatePromoCode('FIXED10', 100)
      
      expect(result.valid).toBe(true)
      expect(result.discount).toBe(10) // Fixed $10
    })

    it('should check minimum purchase requirement', async () => {
      const { getDocs } = require('firebase/firestore')
      const mockPromoCode = {
        id: 'promo-3',
        code: 'MIN50',
        discountType: 'percentage',
        discountValue: 10,
        minPurchase: 50,
        validFrom: { toDate: () => new Date(Date.now() - 86400000) },
        validUntil: { toDate: () => new Date(Date.now() + 86400000) },
        usedCount: 0,
        isActive: true,
        applicableTo: 'all',
      }

      getDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'promo-3', data: () => mockPromoCode }],
      })

      // Amount below minimum
      const result1 = await promoCodeService.validatePromoCode('MIN50', 30)
      expect(result1.valid).toBe(false)
      expect(result1.error?.toLowerCase()).toContain('minimum')

      // Amount meets minimum
      const result2 = await promoCodeService.validatePromoCode('MIN50', 100)
      expect(result2.valid).toBe(true)
    })

    it('should check usage limit', async () => {
      const { getDocs } = require('firebase/firestore')
      const mockPromoCode = {
        id: 'promo-4',
        code: 'LIMITED',
        discountType: 'percentage',
        discountValue: 10,
        usageLimit: 5,
        usedCount: 5, // Already used up
        validFrom: { toDate: () => new Date(Date.now() - 86400000) },
        validUntil: { toDate: () => new Date(Date.now() + 86400000) },
        isActive: true,
        applicableTo: 'all',
      }

      getDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'promo-4', data: () => mockPromoCode }],
      })

      const result = await promoCodeService.validatePromoCode('LIMITED', 100)
      
      expect(result.valid).toBe(false)
      expect(result.error).toContain('usage limit')
    })
  })
})

