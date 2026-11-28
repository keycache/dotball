import { useEffect, useState } from 'react'

interface HalfTimeCountdownProps {
  seconds?: number
  /** Called once when the countdown reaches zero or Skip is pressed. */
  onDone: () => void
}

/** Overlay shown on the pitch at half-time; mounting starts the countdown. */
export default function HalfTimeCountdown({ seconds = 5, onDone }: HalfTimeCountdownProps) {
  const [remainingMs, setRemainingMs] = useState(seconds * 1000)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => setRemainingMs((ms) => Math.max(0, ms - 100)), 100)
    return () => clearInterval(id)
  }, [paused])

  useEffect(() => {
    if (remainingMs <= 0) onDone()
    // onDone is intentionally excluded: it is called once when the countdown completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs])

  const buttonClass = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/70 text-white"
      role="timer"
      aria-label="Second half countdown"
    >
      <p className="text-sm text-slate-300">Second half starts in</p>
      <p className="text-5xl font-bold tabular-nums">{Math.ceil(remainingMs / 1000)}</p>
      <div className="flex gap-2">
        <button type="button" className={buttonClass} onClick={() => setPaused((p) => !p)}>
          {paused ? 'Resume countdown' : 'Pause countdown'}
        </button>
        <button type="button" className={buttonClass} onClick={onDone}>
          Skip
        </button>
      </div>
    </div>
  )
}
