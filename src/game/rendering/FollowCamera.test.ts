import { PITCH } from '../models/pitch'
import { VIEW_PADDING } from './Camera'
import { clampCentre, FOLLOW_CAMERA, FollowCamera, zoomForCrowding } from './FollowCamera'

const VIEW_W = 1000
const VIEW_H = 600

function crowd(x: number, y: number, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    x: x + (i % 4) * 5,
    y: y + Math.floor(i / 4) * 5,
  }))
}

function settle(
  camera: FollowCamera,
  ball: { x: number; y: number },
  players: { x: number; y: number }[],
) {
  let transform = camera.update(0.016, VIEW_W, VIEW_H, ball, players)
  for (let i = 0; i < 600; i++) transform = camera.update(0.016, VIEW_W, VIEW_H, ball, players)
  return transform
}

describe('zoomForCrowding', () => {
  it('stays within the zoom bounds and grows with crowding', () => {
    expect(zoomForCrowding(0)).toBe(FOLLOW_CAMERA.minZoom)
    expect(zoomForCrowding(100)).toBe(FOLLOW_CAMERA.maxZoom)
    expect(zoomForCrowding(5)).toBeGreaterThan(zoomForCrowding(3))
  })
})

describe('FollowCamera', () => {
  it('zooms in on a crowd and back out when play spreads, within bounds', () => {
    const camera = new FollowCamera()
    const ball = { x: 500, y: 340 }
    settle(camera, ball, crowd(500, 340, 10))
    expect(camera.currentZoom).toBeCloseTo(FOLLOW_CAMERA.maxZoom, 1)
    settle(camera, ball, crowd(100, 100, 10))
    expect(camera.currentZoom).toBeCloseTo(FOLLOW_CAMERA.minZoom, 1)
  })

  it('moves smoothly instead of snapping to the ball', () => {
    const camera = new FollowCamera()
    const before = camera.update(0.016, VIEW_W, VIEW_H, { x: 525, y: 340 }, [])
    const after = camera.update(0.016, VIEW_W, VIEW_H, { x: 900, y: 340 }, [])
    expect(Math.abs(after.offsetX - before.offsetX)).toBeLessThan(40)
  })

  it('keeps the ball visible and never leaves the pitch padding', () => {
    const camera = new FollowCamera()
    const ball = { x: 1040, y: 10 }
    const t = settle(camera, ball, crowd(1040, 10, 10))
    const screenX = t.offsetX + ball.x * t.scale
    const screenY = t.offsetY + ball.y * t.scale
    expect(screenX).toBeGreaterThan(0)
    expect(screenX).toBeLessThan(VIEW_W)
    expect(screenY).toBeGreaterThan(0)
    expect(screenY).toBeLessThan(VIEW_H)
    expect(t.offsetX + (PITCH.length + VIEW_PADDING) * t.scale).toBeGreaterThanOrEqual(
      VIEW_W - 1e-6,
    )
    expect(t.offsetY + -VIEW_PADDING * t.scale).toBeLessThanOrEqual(1e-6)
  })

  it('stays on the whole pitch when zoom is disabled', () => {
    const camera = new FollowCamera()
    camera.zoomEnabled = false
    settle(camera, { x: 500, y: 340 }, crowd(500, 340, 10))
    expect(camera.currentZoom).toBe(FOLLOW_CAMERA.minZoom)
  })

  it('handles an empty viewport', () => {
    expect(new FollowCamera().update(0.016, 0, 0, { x: 0, y: 0 }, []).scale).toBe(0)
  })
})

describe('clampCentre', () => {
  it('centres an axis whose whole length fits the view', () => {
    expect(clampCentre(0, 5000, 1000)).toBe(500)
  })
})
