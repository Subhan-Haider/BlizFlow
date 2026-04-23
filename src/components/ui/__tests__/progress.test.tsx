import { render, screen } from '@testing-library/react'
import { Progress } from '../progress'

describe('Progress component', () => {
  it('should render progress bar', () => {
    render(<Progress value={50} />)
    const progress = screen.getByRole('progressbar')
    expect(progress).toBeInTheDocument()
  })

  it('should render with value prop', () => {
    const { container } = render(<Progress value={75} />)
    const progress = screen.getByRole('progressbar')
    expect(progress).toBeInTheDocument()
    // Progress value is used in style transform, verify component renders
    const indicator = container.querySelector('[style*="translateX"]')
    expect(indicator).toBeInTheDocument()
  })

  it('should handle value of 0', () => {
    render(<Progress value={0} />)
    const progress = screen.getByRole('progressbar')
    expect(progress).toBeInTheDocument()
  })

  it('should handle value of 100', () => {
    render(<Progress value={100} />)
    const progress = screen.getByRole('progressbar')
    expect(progress).toBeInTheDocument()
  })

  it('should handle undefined value', () => {
    render(<Progress value={undefined} />)
    const progress = screen.getByRole('progressbar')
    expect(progress).toBeInTheDocument()
  })
})

