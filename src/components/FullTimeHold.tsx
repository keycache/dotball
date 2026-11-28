import { useCountdown } from './useCountdown'

interface FullTimeHoldProps {
  seconds?: number
  /** Called once when the hold ends or is skipped. */
  onDone: () => void
}

/** Shown at full-time: holds the match screen (and confetti) before moving on to the results. */
export default function FullTimeHold({ seconds = 5, onDone }: FullTimeHoldProps) {
  const { secondsLeft, paused, togglePause, skip } = useCountdown(seconds, onDone)
  const buttonClass = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <div
      className="flex items-center gap-2 text-sm text-slate-300"
      role="timer"
      aria-label="Results countdown"
    >
      <span>Results in {secondsLeft}</span>
      <button type="button" className={buttonClass} onClick={togglePause}>
        {paused ? 'Resume' : 'Pause'} hold
      </button>
      <button type="button" className={buttonClass} onClick={skip}>
        Skip to results
      </button>
    </div>
  )
}
