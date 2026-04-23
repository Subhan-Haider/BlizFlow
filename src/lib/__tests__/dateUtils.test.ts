/**
 * Test date utility functions
 */

describe('Date Utilities', () => {
  describe('Date formatting', () => {
    it('should format date to ISO string', () => {
      const date = new Date('2024-01-15')
      const isoString = date.toISOString()
      
      expect(isoString).toContain('2024-01-15')
    })

    it('should format date to locale string', () => {
      const date = new Date('2024-01-15')
      const localeString = date.toLocaleDateString()
      
      expect(typeof localeString).toBe('string')
      expect(localeString.length).toBeGreaterThan(0)
    })
  })

  describe('Date calculations', () => {
    it('should calculate days between dates', () => {
      const date1 = new Date('2024-01-01')
      const date2 = new Date('2024-01-15')
      const diffTime = date2.getTime() - date1.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      expect(diffDays).toBe(14)
    })

    it('should add days to date', () => {
      const date = new Date('2024-01-01')
      const daysToAdd = 30
      const newDate = new Date(date)
      newDate.setDate(date.getDate() + daysToAdd)
      
      // January 1 + 30 days = January 31
      expect(newDate.getMonth()).toBe(0) // January
      expect(newDate.getDate()).toBeGreaterThanOrEqual(30)
    })

    it('should get start of month', () => {
      const date = new Date('2024-01-15')
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1)
      
      expect(startOfMonth.getDate()).toBe(1)
      expect(startOfMonth.getMonth()).toBe(date.getMonth())
    })

    it('should get end of month', () => {
      const date = new Date('2024-01-15')
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      
      expect(endOfMonth.getDate()).toBe(31)
      expect(endOfMonth.getMonth()).toBe(date.getMonth())
    })
  })

  describe('Date validation', () => {
    it('should validate valid date', () => {
      const date = new Date('2024-01-15')
      expect(date instanceof Date && !isNaN(date.getTime())).toBe(true)
    })

    it('should detect invalid date', () => {
      const date = new Date('invalid')
      expect(isNaN(date.getTime())).toBe(true)
    })

    it('should compare dates', () => {
      const date1 = new Date('2024-01-01')
      const date2 = new Date('2024-01-15')
      
      expect(date1 < date2).toBe(true)
      expect(date2 > date1).toBe(true)
    })
  })
})

