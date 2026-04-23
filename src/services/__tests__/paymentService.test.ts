import paymentService from '../paymentService'

// Mock fetch
global.fetch = jest.fn()

describe('PaymentService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockClear()
  })

  describe('createPaymentIntent', () => {
    it('should create payment intent successfully', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          clientSecret: 'pi_test_secret',
          paymentIntentId: 'pi_test_123',
        }),
      })

      const result = await paymentService.createPaymentIntent(
        'user-123',
        'basic',
        'monthly',
        29.99
      )

      expect(result.success).toBe(true)
      expect(result.clientSecret).toBe('pi_test_secret')
      expect(result.paymentIntentId).toBe('pi_test_123')
    })

    it('should convert amount to cents', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ clientSecret: 'test', paymentIntentId: 'test' }),
      })

      await paymentService.createPaymentIntent('user-123', 'basic', 'monthly', 29.99)

      const callBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)
      expect(callBody.amount).toBe(2999) // 29.99 * 100
    })

    it('should handle API errors', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Payment failed' }),
      })

      const result = await paymentService.createPaymentIntent(
        'user-123',
        'basic',
        'monthly',
        29.99
      )

      expect(result.success).toBe(false)
      expect(result.error).toBe('Payment failed')
    })

    it('should handle network errors', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      const result = await paymentService.createPaymentIntent(
        'user-123',
        'basic',
        'monthly',
        29.99
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain('Network error')
    })
  })

  describe('createCheckoutSession', () => {
    it('should create checkout session successfully', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'cs_test_123',
          url: 'https://checkout.stripe.com/test',
        }),
      })

      const result = await paymentService.createCheckoutSession(
        'user-123',
        'basic',
        'monthly',
        7
      )

      expect(result.success).toBe(true)
      expect(result.sessionId).toBe('cs_test_123')
      expect(result.url).toBe('https://checkout.stripe.com/test')
    })

    it('should handle checkout errors', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Checkout failed' }),
      })

      const result = await paymentService.createCheckoutSession(
        'user-123',
        'basic',
        'monthly'
      )

      expect(result.success).toBe(false)
      expect(result.error).toBe('Checkout failed')
    })
  })
})

