import { generateInvoiceNumber } from '../invoiceNumberService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  getDocs: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
}))

describe('InvoiceNumberService', () => {
  describe('generateInvoiceNumber', () => {
    it('should generate invoice number with random format', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValue({ empty: true })

      const result = await generateInvoiceNumber('user-123', { format: 'random', prefix: 'INV', padding: 6 })
      
      expect(result).toMatch(/^INV-\d{6}$/)
    })

    it('should generate invoice number with default config', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValue({ empty: true })

      const result = await generateInvoiceNumber('user-123')
      
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
    })
  })

  describe('generateInvoiceNumber', () => {
    beforeEach(() => {
      jest.clearAllMocks()
    })

    it('should generate invoice number with default config', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValue({ empty: true })

      const result = await generateInvoiceNumber('user-123')
      
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
    })

    it('should use custom prefix when provided', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValue({ empty: true })

      const result = await generateInvoiceNumber('user-123', { prefix: 'BIZ' })
      
      expect(result).toMatch(/^BIZ-/)
    })

    it('should handle errors gracefully', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockRejectedValue(new Error('Firebase error'))

      const result = await generateInvoiceNumber('user-123')
      
      // Should return fallback number
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
    })
  })
})

