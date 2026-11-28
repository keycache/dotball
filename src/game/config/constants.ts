/** Central, tunable simulation constants. Distances are pitch units (1 unit = 10 cm). */
export const SIM = {
  /** Fixed simulation step in seconds. */
  stepSeconds: 1 / 60,
  /** Largest real frame time fed to the loop; avoids a catch-up spiral after a hidden tab. */
  maxFrameSeconds: 0.25,
  /** AI decisions per second (movement still runs every step). */
  decisionsPerSecond: 8,

  playerMaxSpeed: 80,
  goalkeeperMaxSpeed: 60,
  /** Rating 1..100 scales top speed between 1 - ratingSpeedSpread and 1 + ratingSpeedSpread. */
  ratingSpeedSpread: 0.1,
  playerAcceleration: 220,
  /** Radians per second. */
  playerTurnRate: 8,
  /** Distance over which a player slows down when arriving at a target. */
  arriveRadius: 30,
  separationRadius: 22,
  separationStrength: 120,

  /** Fraction of the ball's offset from the pitch centre that a team's shape shifts by. */
  shapeShiftX: { GK: 0, DEF: 0.3, MID: 0.4, FWD: 0.45 },
  /** Fraction of the ball's lateral offset from the slot that a player drifts by. */
  shapeShiftY: { GK: 0.12, DEF: 0.2, MID: 0.3, FWD: 0.25 },
  goalkeeperMaxDepth: 90,
  goalkeeperLateralRange: 60,

  ballFriction: 1.2,
  ballStopSpeed: 5,
  ballKickSpeed: 450,
  /** Owner holds the ball at this distance in front of them once close enough. */
  ballCarryDistance: 6,
  ballPickupRadius: 10,
} as const
