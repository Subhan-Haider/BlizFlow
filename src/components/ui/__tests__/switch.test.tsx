import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from '../switch'

describe('Switch component', () => {
  it('should render switch', () => {
    render(<Switch />)
    const switchElement = screen.getByRole('checkbox')
    expect(switchElement).toBeInTheDocument()
  })

  it('should be checked when checked prop is true', () => {
    render(<Switch checked />)
    const switchElement = screen.getByRole('checkbox')
    expect(switchElement).toBeChecked()
  })

  it('should handle onChange events', async () => {
    const user = userEvent.setup()
    const handleChange = jest.fn()
    render(<Switch onChange={handleChange} />)
    
    const switchElement = screen.getByRole('checkbox')
    await user.click(switchElement)
    
    expect(handleChange).toHaveBeenCalled()
  })

  it('should be disabled when disabled prop is true', () => {
    render(<Switch disabled />)
    const switchElement = screen.getByRole('checkbox')
    expect(switchElement).toBeDisabled()
  })
})

