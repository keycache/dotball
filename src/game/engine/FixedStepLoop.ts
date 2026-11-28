import { SIM } from '../config/constants'

/** Runs fixed-size updates from variable real frame times, independent of display refresh rate. */
export class FixedStepLoop {
  private accumulator = 0

  constructor(
    private readonly stepSeconds: number = SIM.stepSeconds,
    private readonly maxFrameSeconds: number = SIM.maxFrameSeconds,
  ) {}

  /** Returns the number of fixed steps that were executed. */
  advance(frameSeconds: number, update: (stepSeconds: number) => void): number {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), this.maxFrameSeconds)
    let steps = 0
    while (this.accumulator >= this.stepSeconds) {
      update(this.stepSeconds)
      this.accumulator -= this.stepSeconds
      steps++
    }
    return steps
  }
}
