import { fireEvent, render, screen } from '@testing-library/react'
import App from './App'

describe('App layout', () => {
  it('has no greeting heading and shows the match updates column', () => {
    render(<App />)
    expect(screen.queryByText('Hello Dotball')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Match updates' })).toBeInTheDocument()
  })

  it('switches the left column between the two lineups and the stats', () => {
    render(<App />)
    expect(screen.getByRole('region', { name: 'Argentina lineup' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Spain Line Up' }))
    expect(screen.getByRole('region', { name: 'Spain lineup' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Argentina lineup' })).not.toBeInTheDocument()

    expect(screen.queryByRole('tab', { name: 'Stats' })).not.toBeInTheDocument()
  })
})
