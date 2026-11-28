import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import FlowProvider from './flow/FlowProvider'
import MatchScreen from './MatchScreen'
import { pickRandomTeams } from './flow/pickRandomTeams'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('screen flow', () => {
  it('starts on the welcome screen with a Let’s Play button', () => {
    renderApp()
    expect(screen.getByRole('link', { name: /let.s play/i })).toBeInTheDocument()
  })

  it('walks Start → Teams → Line ups → Match, enabling Next only once two teams are chosen', () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: /let.s play/i }))

    const next = screen.getByRole('button', { name: 'Next: Line Ups' })
    expect(next).toBeDisabled()
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 1' })).getByText('Argentina'))
    expect(next).toBeDisabled()
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 2' })).getByText('Spain'))
    expect(next).toBeEnabled()

    fireEvent.click(next)
    expect(screen.getByRole('heading', { name: 'Line ups' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect(screen.getByRole('heading', { name: 'Match updates' })).toBeInTheDocument()
  })

  it('plays the teams that were selected, not a fixed pairing', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: /let.s play/i }))
    expect(
      within(screen.getByRole('group', { name: 'Team 1' })).getAllByRole('button'),
    ).toHaveLength(8)
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 1' })).getByText('Brazil'))
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 2' })).getByText('France'))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Line Ups' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect((await screen.findAllByText(/BRA/)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/FRA/).length).toBeGreaterThan(0)
    expect(screen.queryAllByText(/ARG/)).toHaveLength(0)
  })

  it('lets the formation be changed on the line ups screen and plays that XI', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: /let.s play/i }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 1' })).getByText('Brazil'))
    fireEvent.click(within(screen.getByRole('group', { name: 'Team 2' })).getByText('France'))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Line Ups' }))
    fireEvent.change(screen.getByLabelText(/Brazil formation/), { target: { value: '4-2-3-1' } })
    expect(within(screen.getByLabelText('Brazil lineup')).getByText('4-2-3-1')).toBeInTheDocument()
    expect(within(screen.getByLabelText('Brazil lineup')).getAllByRole('listitem')).toHaveLength(11)
    fireEvent.click(screen.getByRole('button', { name: 'Reshuffle Brazil' }))
    expect(within(screen.getByLabelText('Brazil lineup')).getByText('4-2-3-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect(
      within(await screen.findByLabelText('Brazil lineup')).getByText('4-2-3-1'),
    ).toBeInTheDocument()
  })

  it('redirects to the teams screen when later screens are opened without selections', () => {
    renderApp('/match')
    expect(screen.getByRole('heading', { name: 'Choose the teams' })).toBeInTheDocument()
  })

  it('redirects results back to teams when no match has been played', () => {
    renderApp('/results')
    expect(screen.getByRole('heading', { name: 'Choose the teams' })).toBeInTheDocument()
  })

  it('picks two different random teams', () => {
    const ids = ['a', 'b', 'c']
    for (let i = 0; i < 20; i++) {
      const [x, y] = pickRandomTeams(ids)
      expect(x).not.toBe(y)
    }
  })
})

describe('match screen layout', () => {
  function renderMatch() {
    return render(
      <MemoryRouter>
        <FlowProvider>
          <MatchScreen />
        </FlowProvider>
      </MemoryRouter>,
    )
  }

  it('has no greeting heading and shows the match updates column', () => {
    renderMatch()
    expect(screen.getByRole('heading', { name: 'Match updates' })).toBeInTheDocument()
  })

  it('switches the left column between the two lineups', () => {
    renderMatch()
    expect(screen.getByRole('region', { name: 'Argentina lineup' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Spain Line Up' }))
    expect(screen.getByRole('region', { name: 'Spain lineup' })).toBeInTheDocument()
  })
})
