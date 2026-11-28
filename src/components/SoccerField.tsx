import { useEffect, useRef } from 'react'
import { FollowCamera } from '../game/rendering/FollowCamera'
import { renderFrame } from '../game/rendering/renderFrame'
import type { RenderSnapshot } from '../game/rendering/renderSnapshot'

interface SoccerFieldProps {
  /** Called every animation frame; React does not re-render to update the canvas. */
  getSnapshot: () => RenderSnapshot
  /** Dynamic zoom follows the ball; when false the whole pitch stays in view. */
  zoomEnabled?: boolean
}

export default function SoccerField({ getSnapshot, zoomEnabled = true }: SoccerFieldProps) {
  const zoomEnabledRef = useRef(zoomEnabled)
  useEffect(() => {
    zoomEnabledRef.current = zoomEnabled
  }, [zoomEnabled])
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const getSnapshotRef = useRef(getSnapshot)

  useEffect(() => {
    getSnapshotRef.current = getSnapshot
  }, [getSnapshot])

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!container || !canvas || !ctx) return

    let width = 0
    let height = 0
    let dpr = 1

    const resize = () => {
      const rect = container.getBoundingClientRect()
      width = rect.width
      height = rect.height
      dpr = window.devicePixelRatio || 1
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    // Moving the window between displays changes the pixel ratio without resizing the container.
    window.addEventListener('resize', resize)

    let frame = 0
    const camera = new FollowCamera()
    let lastTime = performance.now()
    const loop = (now: number) => {
      // Clamped so a hidden tab does not make the camera jump.
      const dt = Math.min(0.1, (now - lastTime) / 1000)
      lastTime = now
      const snapshot = getSnapshotRef.current()
      camera.zoomEnabled = zoomEnabledRef.current
      const transform = camera.update(dt, width, height, snapshot.ball, snapshot.players)
      renderFrame(ctx, { width, height, devicePixelRatio: dpr }, snapshot, transform)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        aria-label="Soccer pitch"
        className="absolute inset-0 h-full w-full"
      />
    </div>
  )
}
