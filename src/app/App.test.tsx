import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the landing greeting', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Hello Dotball' })).toBeInTheDocument()
  })
})
