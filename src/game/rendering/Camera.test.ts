import { PITCH } from '../models/pitch'
import { fitPitchToViewport } from './Camera'

describe('fitPitchToViewport', () => {
  it.each([
    [1200, 800],
    [400, 900],
    [1920, 400],
  ])('keeps the whole pitch inside a %ix%i viewport with aspect ratio preserved', (w, h) => {
    const t = fitPitchToViewport(w, h)
    expect(t.offsetX).toBeGreaterThanOrEqual(0)
    expect(t.offsetY).toBeGreaterThanOrEqual(0)
    expect(t.offsetX + PITCH.length * t.scale).toBeLessThanOrEqual(w + 1e-6)
    expect(t.offsetY + PITCH.width * t.scale).toBeLessThanOrEqual(h + 1e-6)
    // Centred
    expect(t.offsetX).toBeCloseTo(w - (t.offsetX + PITCH.length * t.scale))
    expect(t.offsetY).toBeCloseTo(h - (t.offsetY + PITCH.width * t.scale))
  })

  it('handles an empty viewport', () => {
    expect(fitPitchToViewport(0, 0).scale).toBe(0)
  })
})
