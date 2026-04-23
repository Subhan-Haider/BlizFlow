import orderService from '../orderService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  collection: jest.fn(),
  addDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  getDocs: jest.fn(),
  Timestamp: {
    now: jest.fn(() => new Date()),
  },
}))

describe('OrderService', () => {
  describe('createOrder', () => {
    beforeEach(() => {
      jest.clearAllMocks()
    })

    it('should calculate totals correctly', async () => {
      const { getDoc, addDoc } = require('firebase/firestore')
      
      getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({ email: 'customer@test.com', name: 'Test Customer' }),
      })
      
      addDoc.mockResolvedValue({ id: 'order-123' })

      const items = [
        { itemId: '1', name: 'Item 1', price: 10, quantity: 2, total: 20 },
        { itemId: '2', name: 'Item 2', price: 15, quantity: 1, total: 15 },
      ]

      const result = await orderService.createOrder(
        'customer-123',
        'owner-123',
        items
      )

      expect(result.success).toBe(true)
      expect(result.orderId).toBe('order-123')
      
      // Verify order was created with correct totals
      const orderData = addDoc.mock.calls[0][1]
      expect(orderData.subtotal).toBe(35) // 20 + 15
      expect(orderData.tax).toBe(3.5) // 10% of 35
      expect(orderData.total).toBe(38.5) // 35 + 3.5
    })

    it('should return error if customer not found', async () => {
      const { getDoc } = require('firebase/firestore')
      
      getDoc.mockResolvedValue({
        exists: () => false,
      })

      const result = await orderService.createOrder(
        'invalid-customer',
        'owner-123',
        []
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain('Customer not found')
    })

    it('should generate unique order number', async () => {
      const { getDoc, addDoc } = require('firebase/firestore')
      
      getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({ email: 'customer@test.com', name: 'Test Customer' }),
      })
      
      addDoc.mockResolvedValue({ id: 'order-123' })

      const result = await orderService.createOrder(
        'customer-123',
        'owner-123',
        [{ itemId: '1', name: 'Item', price: 10, quantity: 1, total: 10 }]
      )

      expect(result.success).toBe(true)
      
      const orderData = addDoc.mock.calls[0][1]
      expect(orderData.orderNumber).toMatch(/^ORD-\d+-[A-Z0-9]+$/)
    })
  })
})

