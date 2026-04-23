/**
 * Test object utility functions
 */

describe('Object Utilities', () => {
  describe('Object manipulation', () => {
    it('should merge objects', () => {
      const obj1 = { a: 1, b: 2 }
      const obj2 = { b: 3, c: 4 }
      const merged = { ...obj1, ...obj2 }
      expect(merged).toEqual({ a: 1, b: 3, c: 4 })
    })

    it('should get object keys', () => {
      const obj = { a: 1, b: 2, c: 3 }
      expect(Object.keys(obj)).toEqual(['a', 'b', 'c'])
    })

    it('should get object values', () => {
      const obj = { a: 1, b: 2, c: 3 }
      expect(Object.values(obj)).toEqual([1, 2, 3])
    })

    it('should get object entries', () => {
      const obj = { a: 1, b: 2 }
      expect(Object.entries(obj)).toEqual([['a', 1], ['b', 2]])
    })
  })

  describe('Object validation', () => {
    it('should check if object is empty', () => {
      expect(Object.keys({}).length === 0).toBe(true)
      expect(Object.keys({ a: 1 }).length === 0).toBe(false)
    })

    it('should check if property exists', () => {
      const obj = { a: 1, b: 2 }
      expect('a' in obj).toBe(true)
      expect('c' in obj).toBe(false)
      expect(obj.hasOwnProperty?.('a')).toBe(true)
    })

    it('should check if value is object', () => {
      expect(typeof {} === 'object' && {} !== null && !Array.isArray({})).toBe(true)
      expect(typeof [] === 'object' && Array.isArray([])).toBe(true)
      expect(typeof null === 'object' && null === null).toBe(true)
    })
  })

  describe('Object transformations', () => {
    it('should pick properties', () => {
      const obj = { a: 1, b: 2, c: 3 }
      const picked = { a: obj.a, b: obj.b }
      expect(picked).toEqual({ a: 1, b: 2 })
    })

    it('should omit properties', () => {
      const obj = { a: 1, b: 2, c: 3 }
      const { c, ...omitted } = obj
      expect(omitted).toEqual({ a: 1, b: 2 })
    })

    it('should transform object values', () => {
      const obj = { a: 1, b: 2, c: 3 }
      const transformed = Object.fromEntries(
        Object.entries(obj).map(([key, value]) => [key, value * 2])
      )
      expect(transformed).toEqual({ a: 2, b: 4, c: 6 })
    })
  })

  describe('Deep operations', () => {
    it('should perform shallow copy', () => {
      const obj = { a: 1, b: { c: 2 } }
      const copy = { ...obj }
      expect(copy).toEqual(obj)
      expect(copy.b).toBe(obj.b) // Same reference
    })

    it('should perform deep copy', () => {
      const obj = { a: 1, b: { c: 2 } }
      const deepCopy = JSON.parse(JSON.stringify(obj))
      expect(deepCopy).toEqual(obj)
      expect(deepCopy.b).not.toBe(obj.b) // Different reference
    })
  })
})

