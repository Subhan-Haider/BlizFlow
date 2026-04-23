import subscriptionService, { SUBSCRIPTION_PLANS, SubscriptionPlan } from '../subscriptionService'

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
  getDoc: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  setDoc: jest.fn(),
  doc: jest.fn(),
  serverTimestamp: jest.fn(() => new Date()),
  Timestamp: {
    now: jest.fn(() => new Date()),
  },
}))

// Mock hasActiveSubscription
jest.spyOn(subscriptionService, 'hasActiveSubscription').mockResolvedValue(false)

describe('SubscriptionService', () => {
  describe('SUBSCRIPTION_PLANS', () => {
    it('should have all required plans', () => {
      expect(SUBSCRIPTION_PLANS.free).toBeDefined()
      expect(SUBSCRIPTION_PLANS.basic).toBeDefined()
      expect(SUBSCRIPTION_PLANS.standard).toBeDefined()
      expect(SUBSCRIPTION_PLANS.premium).toBeDefined()
    })

    it('should have correct pricing structure', () => {
      expect(SUBSCRIPTION_PLANS.free.monthlyPrice).toBe(0)
      expect(SUBSCRIPTION_PLANS.free.yearlyPrice).toBe(0)
      expect(SUBSCRIPTION_PLANS.basic.monthlyPrice).toBeGreaterThan(0)
      expect(SUBSCRIPTION_PLANS.basic.yearlyPrice).toBeGreaterThan(0)
    })

    it('should have features for each plan', () => {
      Object.values(SUBSCRIPTION_PLANS).forEach(plan => {
        expect(plan.features).toBeInstanceOf(Array)
        expect(plan.features.length).toBeGreaterThan(0)
      })
    })

    it('should have increasing prices for higher tiers', () => {
      expect(SUBSCRIPTION_PLANS.basic.monthlyPrice).toBeLessThan(SUBSCRIPTION_PLANS.standard.monthlyPrice)
      expect(SUBSCRIPTION_PLANS.standard.monthlyPrice).toBeLessThan(SUBSCRIPTION_PLANS.premium.monthlyPrice)
    })
  })

  describe('getSubscriptionStatus', () => {
    it('should return free plan when no subscription exists', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValueOnce({ empty: true })

      const status = await subscriptionService.getSubscriptionStatus('user-123')
      
      expect(status.hasSubscription).toBe(false)
      expect(status.plan).toBe('free')
    })
  })
})

