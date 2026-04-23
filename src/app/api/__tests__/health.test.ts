// Mock Next.js server modules before importing
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data) => ({
      json: jest.fn(() => Promise.resolve(data)),
      status: 200,
    })),
  },
}))

import { GET } from '../health/route'

describe('Health API Route', () => {
  it('should return health status', async () => {
    const response = await GET()
    const data = await response.json()
    
    expect(response.status).toBe(200)
    expect(data).toHaveProperty('status')
    expect(data.status).toBe('ok')
  })

  it('should include timestamp', async () => {
    const response = await GET()
    const data = await response.json()
    
    expect(data).toHaveProperty('timestamp')
    expect(typeof data.timestamp).toBe('string')
  })

  it('should include version', async () => {
    const response = await GET()
    const data = await response.json()
    
    expect(data).toHaveProperty('version')
    expect(typeof data.version).toBe('string')
  })
})

