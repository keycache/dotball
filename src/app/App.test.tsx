import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useEffect } from 'react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import FullTimeHold from '../components/FullTimeHold'
import { ALL_TEAMS } from '../data/loadTeams'
import { createRandom } from '../game/engine/random'
import { Simulation } from '../game/engine/Simulation'
import ResultsScreen from './screens/ResultsScreen'
import { useFlow } from './flow/useFlow'
import HalfTimeCountdown from '../components/HalfTimeCountdown'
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
  it('starts on the welcome screen with a Quick match button', () => {
    renderApp()
    expect(screen.getByRole('link', { name: 'Quick match' })).toBeInTheDocument()
  })

  it('walks Start → Teams → Line ups → Match, enabling Next only once two teams are chosen', () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: 'Quick match' }))

    const next = screen.getByRole('button', { name: 'Next: Line Ups' })
    expect(next).toBeDisabled()
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('Argentina'))
    expect(next).toBeDisabled()
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('Spain'))
    expect(next).toBeEnabled()

    fireEvent.click(next)
    expect(screen.getByRole('heading', { name: 'Line ups' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect(screen.getByRole('heading', { name: 'Match updates' })).toBeInTheDocument()
  })

  it('plays the teams that were selected, not a fixed pairing', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: 'Quick match' }))
    expect(
      within(screen.getByRole('group', { name: 'Teams' })).getAllByRole('button'),
    ).toHaveLength(16)
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('Brazil'))
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('France'))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Line Ups' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect((await screen.findAllByText(/BRA/)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/FRA/).length).toBeGreaterThan(0)
    expect(screen.queryAllByText(/ARG/)).toHaveLength(0)
  })

  it('keeps at most two teams selected: a third pick replaces the second, a repeat click clears', () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: 'Quick match' }))
    const teams = within(screen.getByRole('group', { name: 'Teams' }))
    fireEvent.click(teams.getByText('Brazil'))
    fireEvent.click(teams.getByText('France'))
    fireEvent.click(teams.getByText('Spain'))
    expect(teams.getByRole('button', { name: /Brazil/ })).toHaveAttribute('aria-pressed', 'true')
    expect(teams.getByRole('button', { name: /France/ })).toHaveAttribute('aria-pressed', 'false')
    expect(teams.getByRole('button', { name: /Spain/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(teams.getByText('Brazil'))
    expect(screen.getByRole('button', { name: 'Next: Line Ups' })).toBeDisabled()
  })

  it('lets the formation be changed on the line ups screen and plays that XI', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('link', { name: 'Quick match' }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('Brazil'))
    fireEvent.click(within(screen.getByRole('group', { name: 'Teams' })).getByText('France'))
    fireEvent.click(screen.getByRole('button', { name: 'Next: Line Ups' }))
    fireEvent.change(screen.getByLabelText(/Brazil formation/), { target: { value: '4-2-3-1' } })
    expect(within(screen.getByLabelText('Brazil lineup')).getByText('4-2-3-1')).toBeInTheDocument()
    expect(within(screen.getByLabelText('Brazil lineup')).getAllByRole('listitem')).toHaveLength(11)
    fireEvent.click(screen.getByRole('button', { name: 'Reshuffle Brazil' }))
    expect(within(screen.getByLabelText('Brazil lineup')).getByText('4-2-3-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: Start Game' }))
    expect((await screen.findAllByText(/BRA/)).length).toBeGreaterThan(0)
    expect(screen.queryAllByText(/ARG/)).toHaveLength(0)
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

  it('has no greeting heading and shows Match Updates and Stats tabs in one column', () => {
    renderMatch()
    expect(screen.getByRole('heading', { name: 'Match updates' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /lineup/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Stats' }))
    expect(screen.getByRole('tab', { name: 'Stats' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Match Updates' }))
    expect(screen.getByRole('list', { name: 'Match log' })).toBeInTheDocument()
  })

  it('shows Match Updates and Stats side by side, without tabs, on a desktop-width screen', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderMatch()
      expect(screen.queryByRole('tab')).not.toBeInTheDocument()
      expect(screen.getByRole('list', { name: 'Match log' })).toBeInTheDocument()
      expect(screen.getByText('No statistics yet')).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('combines start, pause and resume in one button and offers the same skip buttons', async () => {
    renderMatch()
    const start = screen.getByRole('button', { name: 'Start match' })
    expect(start).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Skip to end of half' })).toBeDisabled()
    expect(screen.queryByLabelText('Half length')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Restart' })).not.toBeInTheDocument()
    fireEvent.click(start)
    const pause = await screen.findByRole('button', { name: 'Pause' })
    expect(screen.getByRole('button', { name: 'Skip to full time' })).toBeEnabled()
    fireEvent.click(pause)
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
  })
})

describe('half-time countdown', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('counts down, can be paused, and starts the second half when it finishes', () => {
    const onDone = vi.fn()
    render(<HalfTimeCountdown onDone={onDone} />)
    expect(screen.getByRole('timer')).toHaveTextContent('5')
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('timer')).toHaveTextContent('3')

    fireEvent.click(screen.getByRole('button', { name: 'Pause countdown' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(screen.getByRole('timer')).toHaveTextContent('3')
    expect(onDone).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Resume countdown' }))
    act(() => vi.advanceTimersByTime(3000))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('skips straight to the second half', () => {
    const onDone = vi.fn()
    render(<HalfTimeCountdown onDone={onDone} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('full-time hold', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('waits 5 seconds, freezes while paused, and calls done only once', () => {
    const onDone = vi.fn()
    render(<FullTimeHold onDone={onDone} />)
    act(() => vi.advanceTimersByTime(2000))
    fireEvent.click(screen.getByRole('button', { name: 'Pause hold' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Resume hold' }))
    act(() => vi.advanceTimersByTime(3000))
    fireEvent.click(screen.getByRole('button', { name: 'Skip to results' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('results screen', () => {
  function Seed() {
    const flow = useFlow()
    useEffect(() => {
      const sim = new Simulation([ALL_TEAMS[0], ALL_TEAMS[1]], 1, createRandom(3), {
        halfDurationSeconds: 30,
      })
      for (let i = 0; i < 60 * 40; i++) sim.step()
      flow.finishMatch({
        teams: [ALL_TEAMS[0], ALL_TEAMS[1]],
        events: [...sim.events],
        stats: sim.teamStats(),
        possessionBuckets: sim.possessionBuckets,
      })
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return flow.matchResult ? <ResultsScreen /> : null
  }

  it('shows the score, extra statistics and both actions', async () => {
    render(
      <MemoryRouter>
        <FlowProvider>
          <Seed />
        </FlowProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByLabelText('Final score')).toBeInTheDocument()
    expect(screen.getByLabelText('Shot map')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Possession timeline' }))
    expect(screen.getByLabelText('Possession timeline')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Players' }))
    expect(screen.getByRole('table', { name: 'Player statistics' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Ratings vs performance' }))
    expect(screen.getByRole('table', { name: 'Ratings versus performance' })).toBeInTheDocument()
    expect(screen.getByText(/Player of the match/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New match' })).toBeInTheDocument()
  })
})
