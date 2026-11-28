import { useEffect, useRef, useState } from 'react'

/** Counts down in 100 ms ticks, can be paused, and calls onDone exactly once at zero or on skip. */
export function useCountdown(seconds: number, onDone: () => void) {
  const [remainingMs, setRemainingMs] = useState(seconds * 1000)
  const [paused, setPaused] = useState(false)
  const doneRef = useRef(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    onDoneRef.current()
  }

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => setRemainingMs((ms) => Math.max(0, ms - 100)), 100)
    return () => clearInterval(id)
  }, [paused])

  useEffect(() => {
    if (remainingMs <= 0) finish()
    // finish only touches refs, so it is stable in effect terms.
  }, [remainingMs])

  return {
    secondsLeft: Math.ceil(remainingMs / 1000),
    paused,
    togglePause: () => setPaused((p) => !p),
    skip: finish,
  }
}
