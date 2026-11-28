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
  /** Pace 1..100 scales top speed between 1 - paceSpeedSpread and 1 + paceSpeedSpread. */
  paceSpeedSpread: 0.12,
  /** Shot power 1..100 scales pass and shot speed by up to this fraction either way. */
  powerSpeedSpread: 0.15,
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
  /** Extra forward shift of the team shape while the team has the ball (support runs). */
  attackingShapeShiftX: 0.25,
  goalkeeperMaxDepth: 90,
  goalkeeperLateralRange: 60,

  ballFriction: 1.2,
  ballStopSpeed: 5,
  ballKickSpeed: 450,
  /** Owner holds the ball at this distance in front of them once close enough. */
  ballCarryDistance: 6,
  ballPickupRadius: 10,
} as const

export const TRANSITION = {
  /** How long after possession changes team the transition attributes apply. */
  windowSeconds: 3,
  /** Attribute 1..100 scales speed between 1 - spread and 1 + spread (centred on 60). */
  speedSpread: 0.15,
}

export const POSSESSION = {
  /** Loose ball can be contested by players within this distance. */
  controlRadius: 12,
  /** A defender can tackle when this close to the ball carrier's ball. */
  tackleRadius: 14,
  /** Opponents within this distance count as pressure. */
  pressureRadius: 45,
  /** Nobody can win the ball for this long after a possession change. */
  possessionLockSeconds: 0.8,
  failedControlCooldownSeconds: 0.3,
  tackleCooldownSeconds: 1.2,
  /** Share of successful tackles that knock the ball loose instead of winning it cleanly. */
  knockLooseShare: 0.3,
  knockLooseSpeed: 90,
  dribbleSpeedScale: 0.75,
} as const

export const PASSING = {
  minDistance: 80,
  maxDistance: 420,
  /** Owner must hold the ball this long before deciding to pass (unless pressured). */
  minHoldSeconds: 0.8,
  /** Chance per AI decision to pass once the hold time has elapsed. */
  passChancePerDecision: 0.5,
  /** A pass that lands loose stays "in progress" this long so the receiver can still take it. */
  looseGraceSeconds: 1,
  minScore: -0.35,
  speed: 300,
  /** Inaccurate passes miss the intended spot by this many units (min..max). */
  missDistance: [50, 140],
  /** Passer cannot touch the ball again for this long. */
  passerCooldownSeconds: 0.6,
  failedReceiveCooldownSeconds: 0.25,
  /** Opponents this close to the owner count as pressure. */
  pressureRadius: 50,
  /** Lane is considered risky when an opponent is within this of the pass line. */
  laneRadius: 40,
  /** Opponents this close to the passer are pressing, not blocking the lane. */
  laneIgnoreNearPasser: 35,
} as const

export const MATCH = {
  /** Length of each half in simulation seconds. */
  halfDurationSeconds: 30,
  /** Length of each extra-time half in simulation seconds. */
  extraTimeHalfSeconds: 30,
} as const

export const PENALTIES = {
  /** Kicks per team before sudden death. */
  kicksPerTeam: 5,
  /** Kicker, ball and keeper settle before the kick. */
  setupSeconds: 1.2,
  /** The outcome stays on screen this long before the next kick. */
  resultSeconds: 1.8,
  /** The keeper's dive takes at least this long, even for a fast kick. */
  minDiveSeconds: 0.45,
  /** Aim error (units) is baseSigma + (100 - accuracy) * sigmaPerAccuracyPoint. */
  baseSigma: 2,
  sigmaPerAccuracyPoint: 0.4,
  /** Kickers aim this share of the half goal-mouth width off centre. */
  cornerShare: 0.7,
  /** Chance a keeper dives to the left, right (equal) or stays central. */
  centreDiveChance: 0.1,
  /** Save chance when the keeper guesses the right side, before keeper and power adjustments. */
  guessedSideSaveChance: 0.42,
  wrongSideSaveChance: 0.05,
} as const

export const SHOOTING = {
  /** Maximum distance from goal-mouth centre at which a player considers shooting. */
  maxRange: 520,
  /** Minimum shot score to shoot; it must also beat the best available pass. */
  minScore: 0.1,
  /** Chance per AI decision to take the shot once it is preferable. */
  shootChancePerDecision: 0.8,
  speed: 520,
  shooterCooldownSeconds: 0.6,
  /** The keeper attempts a save when the ball first comes this close. */
  saveReach: 40,
  /** Share of saves the keeper holds; the rest are parried back into play. */
  saveHoldShare: 0.6,
  parrySpeed: 140,
  /** Play freezes (match time stopped) this long after a goal before the centre restart. */
  goalPauseSeconds: 2,
} as const
