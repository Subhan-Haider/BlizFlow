import partialPaymentService from '../partialPaymentService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  Timestamp: {
    now: jest.fn(() => new Date()),
  },
}))

describe('PartialPaymentService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('createPaymentPlan', () => {
    it('should create payment plan successfully', async () => {
      const { addDoc } = require('firebase/firestore')
      addDoc.mockResolvedValueOnce({ id: 'plan-123' })

      const result = await partialPaymentService.createPaymentPlan(
        'user-123',
        'invoice-456',
        1000,
        'USD'
      )

      expect(result.success).toBe(true)
      expect(result.planId).toBe('plan-123')
    })

    it('should initialize plan with correct amounts', async () => {
      const { addDoc } = require('firebase/firestore')
      addDoc.mockResolvedValueOnce({ id: 'plan-123' })

      await partialPaymentService.createPaymentPlan(
        'user-123',
        'invoice-456',
        1000,
        'USD'
      )

      const planData = addDoc.mock.calls[0][1]
      expect(planData.totalAmount).toBe(1000)
      expect(planData.paidAmount).toBe(0)
      expect(planData.remainingAmount).toBe(1000)
      expect(planData.status).toBe('active')
    })
  })

  describe('addPartialPayment', () => {
    it('should add partial payment successfully', async () => {
      const { getDocs, getDoc, addDoc, updateDoc } = require('firebase/firestore')
      
      // Mock existing plan
      getDocs.mockResolvedValueOnce({
        empty: false,
        docs: [{
          id: 'plan-123',
          data: () => ({
            invoiceId: 'invoice-456',
            userId: 'user-123',
            totalAmount: 1000,
            paidAmount: 0,
            remainingAmount: 1000,
            currency: 'USD',
            installments: [],
            status: 'active',
          }),
        }],
      })

      getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ total: 1000 }),
      })

      addDoc.mockResolvedValueOnce({ id: 'payment-789' })
      updateDoc.mockResolvedValueOnce(undefined)

      const result = await partialPaymentService.addPartialPayment(
        'user-123',
        'invoice-456',
        500,
        'payment-method-123'
      )

      expect(result.success).toBe(true)
      expect(result.paymentId).toBe('payment-789')
    })

    it('should reject payment exceeding remaining amount', async () => {
      const { getDocs } = require('firebase/firestore')
      
      getDocs.mockResolvedValueOnce({
        empty: false,
        docs: [{
          id: 'plan-123',
          data: () => ({
            invoiceId: 'invoice-456',
            userId: 'user-123',
            totalAmount: 1000,
            paidAmount: 0,
            remainingAmount: 500, // Only 500 remaining
            currency: 'USD',
            installments: [],
            status: 'active',
          }),
        }],
      })

      const result = await partialPaymentService.addPartialPayment(
        'user-123',
        'invoice-456',
        600, // Trying to pay 600 when only 500 remaining
        'payment-method-123'
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain('exceeds remaining balance')
    })

    it('should create plan if none exists', async () => {
      const { getDocs, getDoc, addDoc, updateDoc } = require('firebase/firestore')
      
      // No existing plan
      getDocs.mockResolvedValueOnce({ empty: true })
      
      // Invoice exists
      getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ total: 1000 }),
      })

      // Create plan
      addDoc.mockResolvedValueOnce({ id: 'plan-123' })
      
      // Create payment
      addDoc.mockResolvedValueOnce({ id: 'payment-789' })
      updateDoc.mockResolvedValueOnce(undefined)

      const result = await partialPaymentService.addPartialPayment(
        'user-123',
        'invoice-456',
        500,
        'payment-method-123'
      )

      expect(result.success).toBe(true)
    })
  })
})

