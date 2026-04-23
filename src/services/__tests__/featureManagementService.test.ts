import featureManagementService from '../featureManagementService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
}))

describe('FeatureManagementService', () => {
  describe('getAllAvailableFeatures', () => {
    it('should return array of features', () => {
      const features = featureManagementService.getAllAvailableFeatures()
      
      expect(Array.isArray(features)).toBe(true)
      expect(features.length).toBeGreaterThan(0)
    })

    it('should have required properties for each feature', () => {
      const features = featureManagementService.getAllAvailableFeatures()
      
      features.forEach(feature => {
        expect(feature).toHaveProperty('id')
        expect(feature).toHaveProperty('name')
        expect(feature).toHaveProperty('description')
        expect(feature).toHaveProperty('category')
        expect(feature).toHaveProperty('locked')
        expect(feature).toHaveProperty('enabled')
      })
    })

    it('should include core features', () => {
      const features = featureManagementService.getAllAvailableFeatures()
      const featureIds = features.map(f => f.id)
      
      expect(featureIds).toContain('invoices')
      expect(featureIds).toContain('clients')
    })
  })

  describe('getDefaultFeaturesForPlan', () => {
    it('should return features for free plan', () => {
      const features = featureManagementService.getDefaultFeaturesForPlan('free')
      
      expect(Array.isArray(features)).toBe(true)
    })

    it('should return features for premium plan', () => {
      const features = featureManagementService.getDefaultFeaturesForPlan('premium')
      
      expect(Array.isArray(features)).toBe(true)
      expect(features.length).toBeGreaterThanOrEqual(
        featureManagementService.getDefaultFeaturesForPlan('free').length
      )
    })
  })
})

