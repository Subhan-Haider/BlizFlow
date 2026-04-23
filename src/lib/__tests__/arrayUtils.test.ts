/**
 * Test array utility functions
 */

describe('Array Utilities', () => {
  describe('Array manipulation', () => {
    it('should filter arrays', () => {
      const numbers = [1, 2, 3, 4, 5]
      const evens = numbers.filter(n => n % 2 === 0)
      expect(evens).toEqual([2, 4])
    })

    it('should map arrays', () => {
      const numbers = [1, 2, 3]
      const doubled = numbers.map(n => n * 2)
      expect(doubled).toEqual([2, 4, 6])
    })

    it('should reduce arrays', () => {
      const numbers = [1, 2, 3, 4]
      const sum = numbers.reduce((acc, n) => acc + n, 0)
      expect(sum).toBe(10)
    })

    it('should find items in arrays', () => {
      const items = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }]
      const found = items.find(item => item.id === 2)
      expect(found?.name).toBe('B')
    })
  })

  describe('Array validation', () => {
    it('should check if array is empty', () => {
      expect([].length === 0).toBe(true)
      expect([1, 2, 3].length === 0).toBe(false)
    })

    it('should check array length', () => {
      expect([1, 2, 3].length).toBe(3)
      expect([1, 2, 3].length > 0).toBe(true)
    })

    it('should check if array includes item', () => {
      expect([1, 2, 3].includes(2)).toBe(true)
      expect([1, 2, 3].includes(4)).toBe(false)
    })
  })

  describe('Array operations', () => {
    it('should remove duplicates', () => {
      const numbers = [1, 2, 2, 3, 3, 3]
      const unique = [...new Set(numbers)]
      expect(unique).toEqual([1, 2, 3])
    })

    it('should sort arrays', () => {
      const numbers = [3, 1, 4, 2]
      const sorted = [...numbers].sort((a, b) => a - b)
      expect(sorted).toEqual([1, 2, 3, 4])
    })

    it('should reverse arrays', () => {
      const numbers = [1, 2, 3]
      const reversed = [...numbers].reverse()
      expect(reversed).toEqual([3, 2, 1])
    })

    it('should slice arrays', () => {
      const numbers = [1, 2, 3, 4, 5]
      expect(numbers.slice(0, 3)).toEqual([1, 2, 3])
      expect(numbers.slice(2)).toEqual([3, 4, 5])
    })

    it('should concatenate arrays', () => {
      const arr1 = [1, 2]
      const arr2 = [3, 4]
      expect([...arr1, ...arr2]).toEqual([1, 2, 3, 4])
    })
  })

  describe('Array transformations', () => {
    it('should flatten arrays', () => {
      const nested = [[1, 2], [3, 4]]
      const flattened = nested.flat()
      expect(flattened).toEqual([1, 2, 3, 4])
    })

    it('should group items', () => {
      const items = [
        { type: 'A', value: 1 },
        { type: 'B', value: 2 },
        { type: 'A', value: 3 },
      ]
      const grouped = items.reduce((acc, item) => {
        if (!acc[item.type]) acc[item.type] = []
        acc[item.type].push(item)
        return acc
      }, {} as Record<string, typeof items>)
      
      expect(grouped.A).toHaveLength(2)
      expect(grouped.B).toHaveLength(1)
    })
  })
})

