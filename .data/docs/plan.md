# plan.md

## Soccer Match Simulation --- Implementation Plan

## Project goal

Build a client-side browser soccer simulation with a permanent top-down
view. Two national teams---Argentina and Spain---play a short match
controlled entirely by algorithms. The MVP focuses on coherent match
mechanics and lifecycle rather than realistic professional-level
tactics.

## MVP decisions

-   Teams: Argentina and Spain.
-   Initial formations: Argentina 4-3-3; Spain 4-2-3-1.
-   Players: 11 per team, based on real international players.
-   Player strength: one approximate gameplay rating from 1--100.
-   Match length: 30 seconds per half, configurable.
-   Real-time simulation; speed controls are deferred.
-   No extra time or penalty shootout.
-   Argentina takes the first-half kickoff; Spain takes the second-half
    kickoff. After a goal, the conceding team restarts from the centre.
-   When the ball leaves the pitch outside the goal mouth, stop it at
    the nearest boundary point and give possession to the nearest
    player from either team; do not implement throw-ins, corners or goal
    kicks.
-   Manual pauses and brief goal-reset pauses stop match time.
-   Shots travel visibly in 2D. A shot is on target if its path crosses
    the goal line between the posts before a save; save chance depends
    on goalkeeper rating and proximity. Ball height and crossbar
    physics are out of scope.
-   Track team-level match statistics only. Possession is based on
    controlled-ball time, excludes loose-ball time, and displays 0% for
    each team until possession begins. Do not track assists or
    player-level statistics.
-   The camera follows the ball and dynamically zooms based on player
    and label density; the pitch may be cropped.
-   Client-side only; no backend or network dependency at runtime.
-   React + TypeScript + Vite; Canvas 2D for the field and moving
    entities; Tailwind CSS for application UI.
-   Randomness is seeded where practical so a match can be reproduced
    during debugging.

## Phase 0 --- Project foundation

### Work

-   Create a Vite React TypeScript project.
-   Configure Tailwind CSS using the current Vite-compatible setup.
-   Add linting and formatting.
-   Add Vitest and React Testing Library.
-   Define the core game types and coordinate system.
-   Add a simple application shell and README instructions.

### Acceptance criteria

-   The app starts locally with documented commands.
-   TypeScript checks and tests run successfully.
-   No backend is required.

## Phase 1 --- Field and rendering

### Work

-   Draw a top-down pitch inspired by the supplied reference image.
-   Draw boundary, halfway line, centre circle, penalty areas, goal
    areas, penalty spots, goals and corner arcs.
-   Use a fixed logical pitch coordinate system and scale it to the
    canvas.
-   Draw 22 player dots, player names and a round white ball.
-   Use distinct team colors and a contrasting goalkeeper color.
-   Implement canvas resize handling and device-pixel-ratio scaling.

### Acceptance criteria

-   The full field is visible and proportioned consistently at default
    zoom across viewport sizes; the camera may crop it while following
    play.
-   Exactly 11 players per team are rendered.
-   Names remain legible at normal zoom; an overlap strategy is
    documented and implemented.
-   Canvas drawing does not depend on React re-rendering every frame.

## Phase 2 --- Teams, roster and formations

### Work

-   Add local roster data for Argentina and Spain.
-   Include player ID, name, position, rating, team, and formation slot.
-   Add initial formations: Argentina 4-3-3 and Spain 4-2-3-1.
-   Show both lineups before kickoff.
-   Assign Argentina the first-half kickoff and Spain the second-half
    kickoff.

### Acceptance criteria

-   Each team has 11 unique players, including a goalkeeper.
-   Lineup display matches the players placed on the field.
-   Formation positions are mirrored appropriately when teams switch
    ends.

## Phase 3 --- Simulation loop and movement

### Work

-   Implement a fixed-step simulation update independent of render frame
    rate.
-   Implement the browser animation loop for rendering.
-   Add player position, velocity, movement speed and
    acceleration/turning limits.
-   Add basic role-based positioning: goalkeeper, defenders, midfielders
    and forwards.
-   Add team shape and ball-relative movement.
-   Add ball physics with position, velocity and friction. If the ball
    leaves the pitch outside the goal mouth, stop it at the nearest
    boundary point and give possession to the nearest player from either
    team.

### Acceptance criteria

-   Simulation behavior is not materially dependent on display refresh
    rate.
-   Players remain within legal pitch bounds; an out-of-play ball is
    stopped at the boundary and returned to the nearest player.
-   Players do not all chase the ball; role and team shape influence
    movement.

## Phase 4 --- Possession and ball control

### Work

-   Implement ball states: loose, controlled, passing, shot, goal, and
    out of play.
-   Implement player proximity and control attempts.
-   Implement possession ownership and possession changes.
-   Implement ball capture with rating-based success and contextual
    modifiers.
-   Add a brief control/cooldown period to avoid instant repeated
    possession flips.

### Acceptance criteria

-   A player can acquire, retain and lose the ball.
-   Possession is always assigned to a valid player or the ball is
    loose.
-   Ball and player positions remain synchronized while controlled.

## Phase 5 --- Passing and interception

### Work

-   Select pass candidates based on teammate position, forward progress,
    space and pressure.
-   Pass the ball along a visible trajectory rather than teleporting it.
-   Apply success probability based on passer rating, pass distance,
    pressure and randomness.
-   Allow opponents to intercept passes based on position, rating and
    timing.
-   Track pass attempts, completed passes and interceptions.

### Acceptance criteria

-   Players with possession can pass to teammates.
-   Passes can succeed, fail or be intercepted.
-   Pass statistics reconcile with match events.

## Phase 6 --- Shooting and goal detection

### Work

-   Add shooting decisions based on distance, angle, pressure and
    available teammates.
-   Apply rating-based shot accuracy and goalkeeper response.
-   Move the ball toward the target with a visible trajectory.
-   Count a shot as on target when its path crosses the goal line
    between the posts before a save; do not model ball height or a
    crossbar.
-   Give the goalkeeper a save chance based on rating and proximity to
    the shot path or target.
-   Record the scorer and goal time; do not calculate assists.
-   Pause briefly without advancing match time, reset play at the
    centre, and give the conceding team the kickoff.

### Acceptance criteria

-   Goals are only counted inside the goal mouth.
-   Shots can miss, be saved or score.
-   Shots on target and saves follow the defined 2D path and goalkeeper
    rules.
-   Score updates exactly once per goal.
-   Match continues after a goal.

## Phase 7 --- Match clock and lifecycle

### Work

-   Add configurable seconds per half, default 30.
-   Add match phases: pre-match, first half, half-time, second half,
    full-time.
-   Stop play at half-time, show half-time score/stats, switch attacking
    directions and resume.
-   Argentina takes the first-half kickoff; Spain takes the second-half
    kickoff.
-   End at full-time; no extra time or penalties.
-   Add start, pause and restart controls.
-   Manual pauses and brief goal-reset pauses do not advance match time.

### Acceptance criteria

-   Timer counts down using simulation time, not render-frame count.
-   Timer stops during manual pauses and goal-reset pauses.
-   Half-time occurs once and sides switch once.
-   Full-time occurs once and match is not restarted automatically.
-   A draw is reported as a draw.

## Phase 8 --- Statistics and final summary

### Work

Track team-level statistics: goals and scorers, possession time, shots,
shots on target, pass attempts and completions, tackles attempted and
successful, interceptions, and saves. Do not track assists,
player-level statistics, or corners.

Show: - Live score and timer - Half-time score and statistics -
Full-time result: winner, loser or draw - Team statistics comparison -
Goal events and scorer names

### Acceptance criteria

-   Statistics are derived from recorded events or simulation counters.
-   Possession uses controlled-ball time and excludes loose-ball time.
    Show 0% for each team until possession begins; afterward percentages
    total 100% (allowing rounding).
-   Final summary remains visible after full-time.

## Phase 9 --- Camera and readability

### Work

-   Keep the view top-down.
-   Add camera framing that follows the ball smoothly.
-   Zoom in when many players cluster around the ball or name labels
    overlap excessively.
-   Zoom back out when play spreads.
-   Keep the ball and nearby players visible; the pitch may be cropped.
-   Use name-label collision/priority rules; prioritize nearby players
    and the ball carrier.

### Acceptance criteria

-   Camera never rotates or changes to a side view.
-   Zoom is smooth and bounded.
-   Names remain usable without creating an unreadable wall of labels.
-   Camera zoom responds to player/label density and remains bounded.

## Phase 10 --- Polish, balancing and regression

### Work

-   Add configurable match duration in the setup screen.
-   Tune movement, passing, tackling and shooting probabilities.
-   Add deterministic test seeds.
-   Test goal, half-time, side-switch and full-time edge cases.
-   Add a concise match event log.
-   Document how to add a country, roster, formation and new player
    attribute.

### Acceptance criteria

-   A complete match can run from kickoff to full-time without manual
    intervention.
-   No invalid state, duplicate goal or timer drift is observed in test
    scenarios.
-   New teams can be added by data files without changing simulation
    systems.

## Deferred features

-   More national teams and random country selection.
-   Player-specific attributes (pace, passing, shooting, defending,
    stamina).
-   Substitutions, injuries, cards and fouls.
-   Offside and advanced rules.
-   Extra time and penalty shootouts.
-   Tactical presets and formation changes.
-   Replay, commentary, speed controls and detailed analytics.
-   Online multiplayer, server persistence and external live data.

## Suggested test strategy

-   Unit tests for geometry, goal detection, probabilities, state
    transitions and statistics.
-   Integration tests for pass → interception, shot → save/goal, goal →
    conceding-team kickoff, out-of-play restart, pause → frozen clock,
    half-time → side switch, and full-time → summary.
-   UI tests for setup, lineup, timer, scoreboard and summary.
-   Manual browser test at multiple viewport sizes and refresh rates.
