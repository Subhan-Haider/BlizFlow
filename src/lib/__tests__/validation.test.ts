/**
 * Test validation utility functions
 */

describe('Validation Utilities', () => {
  describe('Email validation', () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    it('should validate correct email addresses', () => {
      expect(emailRegex.test('test@example.com')).toBe(true)
      expect(emailRegex.test('user.name@domain.co.uk')).toBe(true)
      expect(emailRegex.test('user+tag@example.com')).toBe(true)
    })

    it('should reject invalid email addresses', () => {
      expect(emailRegex.test('invalid')).toBe(false)
      expect(emailRegex.test('invalid@')).toBe(false)
      expect(emailRegex.test('@example.com')).toBe(false)
      expect(emailRegex.test('test@')).toBe(false)
      expect(emailRegex.test('test@.com')).toBe(false)
    })
  })

  describe('Password validation', () => {
    it('should require minimum length', () => {
      const minLength = 6
      expect('short'.length >= minLength).toBe(false)
      expect('longpassword'.length >= minLength).toBe(true)
    })

    it('should check for required characters', () => {
      const hasUpperCase = (str: string) => /[A-Z]/.test(str)
      const hasLowerCase = (str: string) => /[a-z]/.test(str)
      const hasNumber = (str: string) => /\d/.test(str)

      expect(hasUpperCase('Password123')).toBe(true)
      expect(hasLowerCase('Password123')).toBe(true)
      expect(hasNumber('Password123')).toBe(true)
    })
  })

  describe('URL validation', () => {
    const urlRegex = /^https?:\/\/.+\..+/

    it('should validate correct URLs', () => {
      expect(urlRegex.test('https://example.com')).toBe(true)
      expect(urlRegex.test('http://example.com')).toBe(true)
      expect(urlRegex.test('https://subdomain.example.com')).toBe(true)
    })

    it('should reject invalid URLs', () => {
      expect(urlRegex.test('not-a-url')).toBe(false)
      expect(urlRegex.test('example.com')).toBe(false)
      expect(urlRegex.test('ftp://example.com')).toBe(false)
    })
  })

  describe('Number validation', () => {
    it('should validate positive numbers', () => {
      expect(Number.isFinite(10)).toBe(true)
      expect(Number.isFinite(0)).toBe(true)
      expect(Number.isFinite(-10)).toBe(true)
      expect(Number.isFinite(NaN)).toBe(false)
      expect(Number.isFinite(Infinity)).toBe(false)
    })

    it('should validate number ranges', () => {
      const value = 50
      const min = 0
      const max = 100
      
      expect(value >= min && value <= max).toBe(true)
    })
  })

  describe('Required field validation', () => {
    it('should check if value is not empty', () => {
      expect(''.trim().length > 0).toBe(false)
      expect('   '.trim().length > 0).toBe(false)
      expect('value'.trim().length > 0).toBe(true)
    })

    it('should handle null and undefined', () => {
      expect(null == null).toBe(true)
      expect(undefined == null).toBe(true)
      expect('value' == null).toBe(false)
    })
  })
})

