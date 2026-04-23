/**
 * Test string utility functions
 */

describe('String Utilities', () => {
  describe('String manipulation', () => {
    it('should capitalize first letter', () => {
      const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)
      expect(capitalize('hello')).toBe('Hello')
      expect(capitalize('HELLO')).toBe('HELLO')
      expect(capitalize('')).toBe('')
    })

    it('should truncate strings', () => {
      const truncate = (str: string, length: number) => 
        str.length > length ? str.slice(0, length) + '...' : str
      
      expect(truncate('Hello World', 5)).toBe('Hello...')
      expect(truncate('Hi', 5)).toBe('Hi')
    })

    it('should remove whitespace', () => {
      expect('  hello  world  '.trim()).toBe('hello  world')
      expect('  hello  world  '.replace(/\s+/g, ' ').trim()).toBe('hello world')
    })

    it('should convert to slug', () => {
      const toSlug = (str: string) => 
        str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      
      expect(toSlug('Hello World!')).toBe('hello-world')
      expect(toSlug('Test 123')).toBe('test-123')
    })
  })

  describe('String validation', () => {
    it('should check if string is empty', () => {
      expect(''.length === 0).toBe(true)
      expect('   '.trim().length === 0).toBe(true)
      expect('hello'.length === 0).toBe(false)
    })

    it('should check string length', () => {
      expect('hello'.length).toBe(5)
      expect('hello'.length >= 5).toBe(true)
      expect('hello'.length <= 10).toBe(true)
    })

    it('should check if string contains substring', () => {
      expect('hello world'.includes('world')).toBe(true)
      expect('hello world'.includes('test')).toBe(false)
    })
  })

  describe('String formatting', () => {
    it('should format currency strings', () => {
      const formatCurrency = (amount: number) => 
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
      
      expect(formatCurrency(1000)).toContain('1,000')
      expect(formatCurrency(29.99)).toContain('29.99')
    })

    it('should format phone numbers', () => {
      const formatPhone = (phone: string) => {
        const cleaned = phone.replace(/\D/g, '')
        if (cleaned.length === 10) {
          return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
        }
        return phone
      }
      
      expect(formatPhone('1234567890')).toBe('(123) 456-7890')
    })

    it('should pad strings', () => {
      expect('5'.padStart(3, '0')).toBe('005')
      expect('5'.padEnd(3, '0')).toBe('500')
    })
  })
})

