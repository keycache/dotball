import { formatPlayerLabel } from './playerLabel'

describe('formatPlayerLabel', () => {
  it('formats as "{last-name}. {first initial}"', () => {
    expect(formatPlayerLabel('Lionel', 'Messi')).toBe('Messi. L')
  })

  it('keeps multi-word last names and upper-cases the initial', () => {
    expect(formatPlayerLabel('rodrigo', 'De Paul')).toBe('De Paul. R')
  })
})
