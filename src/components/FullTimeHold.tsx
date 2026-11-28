import { useCountdown } from './useCountdown'

interface FullTimeHoldProps {
  seconds?: number
  /** Where the hold leads, e.g. "results" or "tournament". */
  destination?: string
  /** Called once when the hold ends or is skipped. */
  onDone: () => void
}

/** Shown at full-time: holds the match screen (and confetti) before moving on. */
export default function FullTimeHold({
  seconds = 5,
  destination = 'results',
  onDone,
}: FullTimeHoldProps) {
  const { secondsLeft, paused, togglePause, skip } = useCountdown(seconds, onDone)
  const buttonClass = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <div
      className="flex items-center gap-2 text-sm text-slate-300"
      role="timer"
      aria-label="Results countdown"
    >
      <span>
        {destination.charAt(0).toUpperCase() + destination.slice(1)} in {secondsLeft}
      </span>
      <button type="button" className={buttonClass} onClick={togglePause}>
        {paused ? 'Resume' : 'Pause'} hold
      </button>
      <button type="button" className={buttonClass} onClick={skip}>
        Skip to {destination}
      </button>
    </div>
  )
}
