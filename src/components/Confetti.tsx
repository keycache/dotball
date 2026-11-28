import { useState } from 'react'

const COLOURS = ['#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#f87171', '#a78bfa']
const PIECE_COUNT = 90

interface Piece {
  left: number
  delay: number
  duration: number
  size: number
  colour: string
  drift: number
}

function createPieces(): Piece[] {
  return Array.from({ length: PIECE_COUNT }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    duration: 2.5 + Math.random() * 2.5,
    size: 6 + Math.random() * 6,
    colour: COLOURS[i % COLOURS.length],
    drift: (Math.random() - 0.5) * 200,
  }))
}

/** Full-screen, click-through confetti burst that falls once and then disappears. */
export default function Confetti() {
  const [pieces] = useState(createPieces)
  return (
    <div
      aria-hidden="true"
      data-testid="confetti"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <style>{`@keyframes confetti-fall {
        from { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 1; }
        to { transform: translate3d(var(--drift), 110vh, 0) rotate(720deg); opacity: 0.9; }
      }`}</style>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block rounded-sm"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 1.6,
              backgroundColor: p.colour,
              '--drift': `${p.drift}px`,
              animation: `confetti-fall ${p.duration}s ${p.delay}s linear forwards`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
