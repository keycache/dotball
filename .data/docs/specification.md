# specification.md

## 1. Purpose and scope

Implement a small, extensible, entirely client-side soccer match
simulation. The MVP is intended to demonstrate coherent soccer mechanics
and a complete match lifecycle, not to reproduce professional football
rules in full.

The application runs in a browser and requires no server at runtime.

## 2. Product requirements

### 2.1 Match configuration

-   Teams: Argentina and Spain for the initial MVP.
-   Argentina formation: 4-3-3.
-   Spain formation: 4-2-3-1.
-   Half duration: configurable, default 30 seconds.
-   Real-time play.
-   No extra time or penalty shootout.
-   Start, pause and restart controls.
-   Show lineups before kickoff.

### 2.2 Visual requirements

-   Always top-down.
-   Recreate a full soccer pitch based on the user-provided reference
    image.
-   11 colored player dots per team.
-   A round white soccer ball with dark markings or a subtle outline for
    contrast.
-   Player names displayed near dots.
-   Smooth camera framing around the ball with bounded dynamic zoom:
    zoom in when nearby player/name density makes labels difficult to
    read, and zoom back out when play spreads. The pitch may be cropped
    while following play.
-   Live scoreboard and countdown timer.
-   Half-time and full-time presentation.
-   End-of-match summary.

### 2.3 Simulation requirements

-   Algorithmically controlled players.
-   Each player has one rating, 1--100, approximating relative gameplay
    strength.
-   Rating influences passing, shooting, tackling, interception, ball
    control and saves.
-   Passing uses visible ball travel.
-   Opponents can intercept passes.
-   Goals are detected by ball crossing the goal line inside the goal
    mouth.
-   Score and statistics update from match events.
-   Teams switch sides at half-time.

## 3. Technology and architecture

### 3.1 Stack

-   React for application UI.
-   TypeScript for typed game logic.
-   Vite for development and build.
-   Canvas 2D for pitch and moving entities.
-   Tailwind CSS for layout and UI styling.
-   Vitest for unit and integration tests.
-   React Testing Library for UI tests.

Avoid adding a physics or game-engine dependency for the MVP unless a
concrete implementation need emerges. Use a small custom simulation with
explicit rules.

### 3.2 Architectural boundary

The simulation engine must not import React, DOM components, Tailwind or
Canvas APIs.

The engine owns authoritative match state and emits/records events. The
renderer reads a snapshot of that state and draws it. UI components send
commands to the engine.

Recommended modules:

``` text
src/
  app/
    App.tsx
    MatchScreen.tsx
  components/
    SoccerField.tsx
    Scoreboard.tsx
    MatchTimer.tsx
    TeamLineup.tsx
    MatchSummary.tsx
    MatchControls.tsx
  game/
    engine/
      GameLoop.ts
      MatchEngine.ts
      MatchClock.ts
    entities/
      Player.ts
      Ball.ts
      Team.ts
    systems/
      MovementSystem.ts
      PositioningSystem.ts
      PossessionSystem.ts
      PassingSystem.ts
      ShootingSystem.ts
      DefendingSystem.ts
      StatisticsSystem.ts
    ai/
      PlayerDecision.ts
      TacticalPositioning.ts
    rendering/
      FieldRenderer.ts
      PlayerRenderer.ts
      BallRenderer.ts
      Camera.ts
    models/
      MatchState.ts
      MatchEvents.ts
      MatchConfig.ts
  data/
    teams/
      argentina.json
      spain.json
    formations/
  styles/
```

## 4. Coordinate system and pitch

### 4.1 Logical coordinates

Use a fixed pitch coordinate system, independent of screen size:

-   `FIELD_LENGTH = 1050`
-   `FIELD_WIDTH = 680`
-   x increases from left goal to right goal.
-   y increases from top touchline to bottom touchline.
-   All simulation positions use logical pitch units.

These dimensions are convenient simulation units and need not represent
exact metres.

### 4.2 Pitch geometry

Field geometry should be defined once in a typed configuration and
shared by renderer and rules:

-   Boundary rectangle.
-   Halfway line.
-   Centre spot and centre circle.
-   Penalty areas and goal areas at both ends.
-   Penalty spots and penalty arcs.
-   Corner arcs.
-   Goal mouth and goal depth.

Use proportions consistent with the supplied reference image. Goals sit
centered on the short ends. Goal detection uses the defined goal-mouth
interval.

### 4.3 Canvas sizing

-   Canvas scales the logical field to the available container.
-   Preserve aspect ratio.
-   Use `ResizeObserver` or equivalent to react to container changes.
-   Account for device pixel ratio for crisp lines.
-   Draw in logical coordinates after applying the camera transform.

## 5. Data model

Use stable string IDs for teams and players.

### 5.1 Player

``` ts
type PlayerPosition =
  | "GK" | "CB" | "LB" | "RB"
  | "DM" | "CM" | "AM"
  | "LW" | "RW" | "ST";

interface PlayerDefinition {
  id: string;
  name: string;
  position: PlayerPosition;
  rating: number; // 1..100, approximate gameplay rating
  formationSlot: { x: number; y: number }; // normalized 0..1
}
```

Player runtime state is separate from static definition:

``` ts
interface PlayerState {
  playerId: string;
  teamId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  stamina: number; // optional runtime placeholder; not a player attribute in MVP
  action: PlayerAction;
  cooldownSeconds: number;
}
```

The MVP may omit stamina calculations; keep the runtime model easy to
extend.

### 5.2 Team

``` ts
interface TeamDefinition {
  id: string;
  country: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  formationId: string;
  players: PlayerDefinition[]; // exactly 11
}
```

### 5.3 Formation

Formation data stores normalized positions relative to the team's
defending/attacking direction. Mirror x-coordinates when a team changes
sides. Ensure formation includes one goalkeeper and ten outfield slots.

### 5.4 Ball

``` ts
type BallMode =
  | "LOOSE"
  | "CONTROLLED"
  | "PASSING"
  | "SHOT"
  | "GOAL"
  | "OUT_OF_PLAY";

interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: BallMode;
  ownerPlayerId?: string;
  lastTouchPlayerId?: string;
  lastTouchTeamId?: string;
  targetX?: number;
  targetY?: number;
}
```

### 5.5 Match state

``` ts
type MatchPhase =
  | "PRE_MATCH"
  | "FIRST_HALF"
  | "HALF_TIME"
  | "SECOND_HALF"
  | "FULL_TIME";

interface MatchState {
  phase: MatchPhase;
  isPaused: boolean;
  elapsedSeconds: number;
  halfDurationSeconds: number;
  score: Record<string, number>;
  teams: TeamDefinition[];
  players: PlayerState[];
  ball: BallState;
  possessionTeamId?: string;
  eventLog: MatchEvent[];
}
```

State changes should occur through engine commands and systems, not
direct UI mutation.

## 6. Simulation timing

### 6.1 Fixed timestep

Use a fixed simulation timestep, e.g. `1 / 60` second. Rendering uses
`requestAnimationFrame`.

The game loop accumulates real elapsed time and runs zero or more fixed
updates per frame. Clamp unusually large frame deltas to avoid a runaway
catch-up loop after a tab becomes inactive.

The match clock advances by simulation time only while the match is in
an active half. Half-time and full-time stop the clock.

### 6.2 Randomness

Use a small injectable random-number generator. Allow a seed in
development/tests so a match can be reproduced. Do not use unseeded
random calls scattered across systems.

## 7. Player AI and movement

### 7.1 Decision cadence

Player decisions need not run every rendered frame. Evaluate decisions
at a modest fixed interval (e.g. 5--10 times per second), while movement
updates every simulation step.

### 7.2 Player actions

``` ts
type PlayerAction =
  | "POSITION"
  | "CHASE"
  | "CONTROL"
  | "PASS"
  | "SHOOT"
  | "TACKLE"
  | "INTERCEPT"
  | "SUPPORT";
```

### 7.3 Team behavior

-   Do not make all 11 players chase the ball.
-   Assign a small number of nearby players to press or contest the
    ball.
-   Teammates move into support/pass lanes.
-   Defenders maintain a goal-side shape.
-   Goalkeeper remains near the goal and reacts to shots or close
    threats.
-   Players return toward formation slots when the ball is far from
    their tactical zone.
-   Respect pitch boundaries and avoid overlapping players where
    practical.

### 7.4 Movement

Use a simple steering model: - Desired target position. - Maximum
speed. - Acceleration or velocity smoothing. - Turning/facing
direction. - Separation force to reduce player overlap.

Movement constants should be centralized and tunable.

## 8. Rating and action probabilities

A rating is a broad gameplay-strength estimate, not an official
real-world statistic.

Convert rating into a bounded skill factor. Each action probability
combines: - Player rating. - Situation modifiers. - Random variation.

Example conceptual formula:

``` text
chance = clamp(
  baseChance
  + ratingFactor
  + contextualModifiers
  + randomNoise,
  minimumChance,
  maximumChance
)
```

Keep probability functions in a dedicated module and unit-test their
bounds and monotonic behavior.

Examples of contextual modifiers: - Pass: distance, pressure, passing
lane obstruction. - Shot: distance, angle, pressure, goalkeeper
position. - Tackle: distance, approach angle, ball control state. -
Interception: distance to pass path, reaction timing. - Ball control:
incoming ball speed and nearby pressure. - Save: shot speed, target
location and goalkeeper rating.

A higher rating should improve expected outcomes without guaranteeing
success.

## 9. Possession and passing

### 9.1 Ball capture

A player may attempt control when the ball is within a configurable
control radius. Control should depend on rating and context. Add a short
possession-change cooldown to prevent rapid ping-pong ownership.

### 9.2 Controlled ball

When a player owns the ball, render it offset slightly in front of the
player's facing direction. The ball follows the owner while controlled.

### 9.3 Pass selection

Score eligible teammates using: - Distance. - Forward progress. - Open
space. - Opponent proximity. - Pass-lane risk. - Role preference.

Do not pass to the player who currently owns the ball. Avoid extreme
passes in the MVP.

### 9.4 Pass travel

On pass: - Set ball mode to `PASSING`. - Set velocity toward target. -
Record passer and intended receiver. - Allow opponent interception along
the travel path. - On reaching receiver, attempt control. - If no
receiver controls it, transition to loose ball.

Record pass attempt at launch and completion only when a teammate
controls the ball.

## 10. Defending and tackling

-   Select nearby opponents as pressing/tackling candidates.
-   A tackle attempt requires proximity and a reasonable approach.
-   Use rating, relative movement and pressure to determine success.
-   Successful tackle transfers possession or knocks the ball loose.
-   Failed tackle may leave the defender temporarily out of position.
-   Interception is evaluated against the ball's pass trajectory, not
    only its destination.

Track attempts and successes separately.

## 11. Shooting and goals

### 11.1 Shot decision

A player may shoot when: - In a reasonable distance/angle range. - Not
under overwhelming pressure. - Shooting is preferable to a pass based on
a simple decision score.

### 11.2 Shot resolution

-   Choose a target within the goal mouth.
-   Add rating-based aim error and random variation.
-   Ball travels visibly along a two-dimensional path; ball height and
    crossbar physics are out of scope.
-   A shot is on target when its path would cross the goal line between
    the posts before a save.
-   The goalkeeper attempts a save on an on-target shot. Save chance is
    based on goalkeeper rating and proximity to the shot path or target.

### 11.3 Goal detection

A goal is valid only if:

-   The ball crosses the goal line.
-   Its y-coordinate is within the goal-mouth posts.
-   The goal has not already been recorded for this shot.

On goal:

-   Emit one goal event and increment the correct team's score exactly
    once.
-   Record the scorer and goal time; assists are out of scope.
-   Pause briefly for the goal reset without advancing match time, then
    reset players and ball to the centre.
-   Give the conceding team the kickoff.
-   Resume the current half unless the half has ended.

No offside rule is required for MVP.

## 12. Match lifecycle

Transitions:

``` text
PRE_MATCH
  -> FIRST_HALF
  -> HALF_TIME
  -> SECOND_HALF
  -> FULL_TIME
```

-   Kickoff begins the first half.
-   Argentina takes the first-half kickoff; Spain takes the second-half
    kickoff.
-   When elapsed time reaches configured half duration, enter half-time.
-   Half-time displays score and statistics.
-   Swap attacking directions and mirror formation positions.
-   Reset kickoff positions and begin the second half.
-   After a goal, the conceding team takes the kickoff from the centre.
-   If the ball leaves the pitch outside the goal mouth, stop it at the
    nearest point on the boundary and give possession to the nearest
    player from either team. Do not implement throw-ins, corners or goal
    kicks.
-   Manual pause stops simulation and match time. The brief goal reset
    also does not advance match time.
-   At the end of the second half, enter full-time.
-   Full-time freezes simulation and shows the summary.
-   If scores are equal, show a draw.
-   No extra time or penalties.

Make transitions idempotent so the same boundary condition cannot
trigger twice.

## 13. Statistics

Maintain a statistics accumulator updated from match events and/or
explicit counters.

Required MVP team statistics:

-   Goals.
-   Possession time by team.
-   Shots and shots on target.
-   Pass attempts and completed passes.
-   Tackles attempted and successful.
-   Interceptions.
-   Goalkeeper saves.

Do not calculate or display corners, fouls, player-level statistics or
assists in the MVP.

Possession is measured by simulation time while a team controls the
ball; loose-ball time is excluded. Normalize controlled possession
between the teams so displayed percentages sum to 100% once possession
has occurred. Before either team has controlled the ball, display 0% for
each team.

## 14. Camera and labels

-   Camera remains top-down and does not rotate.
-   Use a smooth camera target near the ball, with look-ahead based on
    ball velocity if useful.
-   Use bounded zoom levels.
-   Increase zoom when the ball vicinity contains many players or label
    overlap exceeds a threshold.
-   Decrease zoom when play spreads.
-   Keep the ball and nearby players within the visible area; the pitch
    may be cropped.
-   Draw player names with a readable font, outline/shadow and priority
    rules.
-   Prioritize ball carrier, nearby players and players involved in the
    current action.
-   When names still collide, use small offsets or selectively hide
    distant labels rather than making all text tiny.

## 15. UI

### Pre-match

-   Team names and colors.
-   Formation names.
-   Lineup for each team, player name, position and rating.
-   Start match button.
-   Half duration setting.

### In-match

-   Scoreboard.
-   Countdown timer and half indicator.
-   Canvas pitch.
-   Pause/restart controls.
-   Current match event ticker is optional.

### Half-time

-   Score.
-   Basic stats.
-   Continue button.

### Full-time

-   Result: winner/loser or draw.
-   Final score.
-   Team stats comparison.
-   Scorers and goal times.
-   Restart/new match action.

Use Tailwind for layout and standard UI. Use CSS variables for team
colors. Canvas owns field/player/ball drawing.

## 16. Team data and attribution

-   Store roster data locally as JSON.
-   Include real international players, but ratings are approximate
    gameplay values selected for this toy simulation.
-   Do not imply ratings are official FIFA/EA ratings or live
    statistical measurements.
-   Keep player data separate from engine code.
-   Each roster must contain 11 unique player IDs and valid formation
    slots.
-   Include a data source/notes field in roster documentation if the
    project later publishes or distributes player data.

## 17. Testing

### Unit tests

-   Pitch geometry and coordinate mirroring.
-   Goal-line and goal-mouth detection.
-   Rating probability bounds and monotonicity.
-   Pass target scoring.
-   Ball state transitions.
-   Match clock and phase transitions.
-   Statistics aggregation.

### Integration tests

-   Player acquires ball.
-   Player passes and teammate receives.
-   Opponent intercepts pass.
-   Shot is saved.
-   Shot scores and score updates once.
-   Goal restart occurs.
-   Half-time switches sides once.
-   Full-time freezes the match and produces a summary.

### UI tests

-   Lineup displays 11 players per team.
-   Start transitions to match.
-   Timer and score are visible.
-   Half-time screen appears.
-   Full-time summary displays winner or draw.

### Manual checks

-   Browser resize.
-   Different display pixel ratios.
-   Tab background/foreground behavior.
-   Long names and clustered player labels.
-   Complete match with several deterministic seeds.

## 18. Extension rules

To keep the project extensible: - Add new teams through data files. -
Add new formations through formation data. - Add player attributes by
extending player definitions and isolated action probability
functions. - Add new game rules as systems or event handlers. - Keep
renderer independent from match rules. - Keep all tunable values in a
central configuration. - Prefer explicit state transitions and event
records over scattered side effects. - Avoid coupling UI state to
mutable engine internals.

## 19. MVP definition of done

The MVP is complete when: 1. Argentina and Spain lineups are displayed.
2. A full match can run automatically from kickoff to full-time. 3.
Players move with role-aware behavior. 4. Possession, passing,
interception, tackling and shooting work at a basic level. 5. Goals are
detected correctly and score updates once. 6. Timer, half-time, side
switching and full-time work correctly. 7. Live score and final summary
are visible. 8. Basic match statistics are recorded. 9. The application
runs entirely in the browser. 10. The codebase supports adding teams,
formations and more player attributes without rewriting the engine.

## 20. Tournament mode

Tournament mode is specified in `plan.md` (Phases 18--25). Summary of
the rules:

-   16 teams, 4 groups of 4, single round robin; top two advance to
    the quarter-finals (1A v 2B, 1C v 2D, 1B v 2A, 1D v 2C), then
    semi-finals and the final. No third-place match.
-   Draw: the four strongest teams (average overall rating of the
    default XI) are placed one per group; the rest are random.
-   Group ranking: points (3/1/0), goal difference, goals for, then
    random.
-   Knockout draw: extra time of two 30 s halves (no golden goal), then
    a penalty shootout: 5 kicks each with early finish, then sudden
    death. Shootout is played on the pitch.
-   Half length is chosen once per tournament (default 90 s). The user
    watches every match and may auto-simulate a match or a round.
-   Line ups are automatic (best XI, default formation).
-   Player attributes become eight: attack, defend, transition to
    attack, transition to defense, ball control, accuracy, pace and
    shot power.
-   Persistence: `localStorage` JSON. Completed matches only. Event
    logs are stored compactly. The latest 5 tournaments are kept; the
    active tournament can be restarted; history stays until the user
    clears it.
-   Pages: tournament hub (Groups, Fixtures/Results, Bracket), match
    page showing stage and bracket position, champion screen and a
    history page.
-   Confetti grows with the stage: match win, quarter-final,
    semi-final, final, champion.
