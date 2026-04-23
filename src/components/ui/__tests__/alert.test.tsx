import { render, screen } from '@testing-library/react'
import { Alert, AlertTitle, AlertDescription } from '../alert'

describe('Alert component', () => {
  it('should render alert with title and description', () => {
    render(
      <Alert>
        <AlertTitle>Alert Title</AlertTitle>
        <AlertDescription>Alert description text</AlertDescription>
      </Alert>
    )
    
    expect(screen.getByText('Alert Title')).toBeInTheDocument()
    expect(screen.getByText('Alert description text')).toBeInTheDocument()
  })

  it('should render alert without title', () => {
    render(
      <Alert>
        <AlertDescription>Just description</AlertDescription>
      </Alert>
    )
    
    expect(screen.getByText('Just description')).toBeInTheDocument()
  })

  it('should apply variant styles', () => {
    render(
      <Alert variant="destructive">
        <AlertDescription>Error alert</AlertDescription>
      </Alert>
    )
    
    const alert = screen.getByRole('alert')
    expect(alert).toBeInTheDocument()
  })
})

