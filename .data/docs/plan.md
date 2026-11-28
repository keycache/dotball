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

## Phase 11 --- Multi-screen flow decisions

Decisions (confirmed): pure simulation, the user picks both teams; about
8 national teams with 18--23 player squads in hand-written JSON; five
hand-written attributes per player; formation chosen per team with
random auto-fill and a Reshuffle button; react-router with URLs; a skip
and pause control on the second-half countdown and the end-of-match
hold; results actions are "Play again" (same teams) and "New match".

Flow: Start → Team selection → Line ups → Match → Results.

-   Routes: `/`, `/teams`, `/lineups`, `/match`, `/results`.
-   GitHub Pages cannot serve deep links, so use `HashRouter` (no
    `404.html` fallback needed). Vite base stays `/dotball/`.
-   Selection state (teams, formations, chosen XI) lives in a small
    context/store; direct navigation to a later route without the
    required state redirects to the nearest valid earlier screen.
-   Back buttons on Teams and Line ups only; no back during a match.

## Phase 12 --- Squad and attribute data

### Work

-   Replace the single `rating` with five attributes (1--100):
    `attack` (in possession), `defend` (out of possession),
    `transitionToAttack`, `transitionToDefense`, `ballControl`.
-   Extend the team JSON schema and loader validation; keep the loader
    rejecting missing or out-of-range values.
-   Add about 6 more national teams (8 total) with 18--23 player
    squads, each player tagged with a position group
    (GK/DEF/MID/FWD) and a specific position. Ratings are approximate
    gameplay values, not official data.
-   Hand-write all five attributes for every player (Argentina and
    Spain included).
-   Keep an `overall` helper (position-weighted mean) only for display
    and for any legacy caller.

### Acceptance criteria

-   Every squad has at least 2 GKs and enough players per group to fill
    every formation offered.
-   Loader tests cover missing, out-of-range and duplicate-id data.
-   Adding a country is still data-only.

## Phase 13 --- Start and team selection screens

### Work

-   Start screen: short game description and a large centred
    "Let's Play" button to `/teams`.
-   Team selection: grid of all teams (flag/colour chip, name) to pick
    team 1 and team 2, plus a "Random teams" button. The same team
    cannot be picked twice.
-   "Next: Line Ups" is disabled until two different teams are chosen.
-   Mobile friendly (single column, large tap targets).

### Acceptance criteria

-   Random selection always yields two different teams.
-   Button enablement and navigation are covered by UI tests.

## Phase 14 --- Line up selection

### Work

-   Per team: choose a formation from those in `src/data/formations`.
-   After a formation is chosen, auto-select the XI randomly from the
    squad by each slot's position group (one GK, rest by slot); a
    "Reshuffle" button redraws. Selection is seeded so tests are
    deterministic.
-   Show the pitch-style or list view of both XIs with their five
    attributes (compact) and each team's average per attribute.
-   "Next: Start Game" is enabled only when both XIs are complete.
-   Pass the chosen XIs and formations into the `Simulation` instead of
    the fixed `TEAMS` roster.

### Acceptance criteria

-   The XI always matches the formation's slots; no player is used
    twice; substitutes stay on the bench (unused).
-   Reshuffle changes the XI without changing the formation.

## Phase 15 --- Attribute-driven match mechanics

### Work

-   In possession: `attack` and `ballControl` drive pass and shot
    quality, dribble hold and loss-of-ball resistance.
-   Out of possession: `defend` drives tackle, interception and
    marking quality.
-   `transitionToAttack` / `transitionToDefense`: scale how fast and how
    far a player moves, and how quickly they react, for a short window
    (about 3 s) after possession changes team.
-   `ballControl` also drives first-touch success on loose-ball
    contests.
-   When several players converge on the ball, resolve the contest
    using the attacker's `attack` + `ballControl` against nearby
    defenders' `defend`, with the existing probability helpers updated
    to take attributes instead of a single rating.
-   Goalkeepers use `defend` for saves.
-   Re-tune probabilities so matches stay at about 1--3 goals per
    60 s match across random team pairings.

### Acceptance criteria

-   Seeded tests show a stronger side (higher attributes) wins more
    often over many matches, without making results deterministic.
-   Existing regression and determinism tests still pass with the new
    inputs.

## Phase 16 --- Single-column match screen

### Work

-   One column, same layout on desktop and mobile:
    1.  Row 1: Restart, Pause, Camera zoom.
    2.  Row 2: time controls (half length, start; clock and score).
    3.  Row 3: the pitch.
    4.  Row 4: two tabs, "Match Updates" and "Stats".
-   Remove the line-up column from the match screen.
-   Keep the layout stable between pre-match, live and full-time (no
    shifts).
-   Second half: replace the manual button with an automatic 5 s
    countdown overlay, with Skip and Pause buttons; the clock stays
    frozen during the countdown.

### Acceptance criteria

-   Layout is verified at desktop and phone widths.
-   Pausing the countdown holds it; Skip starts the second half
    immediately.

## Phase 17 --- End of match and results screen

### Work

-   At full-time, stay on the match screen for 5 s. Confetti plays when
    a team wins; nothing extra on a draw.
-   Pause and Skip buttons for the hold. Pausing freezes the timer but
    confetti keeps animating. Then navigate to `/results`.
-   Results screen: final score, winner banner, the same team stats as
    the Stats tab, plus extras:
    -   top scorer(s) and player of the match,
    -   pass accuracy per team,
    -   shot map (shot origins and outcomes on a mini pitch),
    -   possession timeline (by minute or 5 s bucket),
    -   per-player table (goals, shots, passes, tackles),
    -   ratings versus performance (each player's attribute average
        against a performance score derived from events).
-   Actions: "Play again" (same teams and line ups, new seed) and
    "New match" (back to the start screen).
-   This relaxes the earlier "team-level statistics only" decision:
    player-level stats are now derived from the event log.

### Acceptance criteria

-   Every extra stat is computed from events and has unit tests.
-   Direct navigation to `/results` without a finished match redirects
    away.

## Tournament mode (Phases 18--25)

### Decisions

-   Entry: the start screen has two buttons, "Quick match" (existing
    flow) and "Tournament".
-   16 teams, 4 groups of 4, single round robin (6 matches per group,
    24 group matches). Knockouts start at the quarter-final: QF 4,
    SF 2, Final 1 = 7 knockout matches (no third-place match), 31
    matches in total.
-   Teams: 16 hand-written squads (8 new, same quality as the existing
    8), 18--23 players each.
-   Draw: the 4 strongest teams (average overall rating of the default
    XI) go one per group (seeded pots); the other 12 are drawn randomly
    into the groups. The user can see the draw before starting.
-   Group ranking: points (3/1/0), goal difference, goals for, then
    random. The top two of each group advance. Quarter-finals: 1A v 2B,
    1C v 2D, 1B v 2A, 1D v 2C. Semi-finals pair the winners of adjacent
    quarter-finals in bracket order.
-   Knockout draws: extra time of two 30 s halves (no golden goal), then
    a penalty shootout (5 kicks each, early finish when decided, then
    sudden death).
-   The user watches every match, with an option to auto-simulate a
    match (or the rest of a round) for a quick result.
-   Line ups: best XI and the team's default formation are picked
    automatically for each match.
-   Match length: half length is chosen once at tournament start
    (default 90 s) and applies to every match.
-   Confetti escalates by stage: match win < quarter-final < semi-final
    < final (and the champion screen).
-   One tournament hub page with tabs: Groups, Fixtures/Results,
    Bracket. A History page lists past tournaments.
-   Persistence: `localStorage` as JSON, versioned key. Only completed
    matches are saved; reloading mid-match returns to the hub and the
    match restarts from kickoff. Full event logs of every match are kept
    in a compact encoding. The most recent 5 tournaments are kept; the
    oldest is dropped only after a warning. "Restart tournament" clears
    the active tournament; past tournaments stay until explicitly
    cleared.
-   Three new player attributes: `accuracy` (ball placement for passes
    and penalties), `pace` (running speed, used for ball chase) and
    `shotPower` (pass and shot speed, penalties). They are hand-written
    for all 16 teams, in addition to the existing five.

## Phase 18 --- New attributes and 16 squads

### Work

-   Add `accuracy`, `pace`, `shotPower` to `PlayerAttributes` and
    `ATTRIBUTE_KEYS`; update validation (integers 1--100), the overall
    rating weights and the JSON loader.
-   Hand-write the three values for every player of the existing 8
    squads; hand-write 8 new squads (new `src/data/teams/*.json`) with
    all eight attributes.
-   `ALL_TEAMS` has 16 entries; validation still checks squad size,
    positions and formation feasibility.
-   Show the new attributes on the line-up screen (compact) and in the
    results tables.
-   Wire the attributes into the engine: `pace` replaces the rating as
    the top-speed driver and drives ball chase; `accuracy` reduces pass
    and shot aim error; `shotPower` sets pass/shot speed (and range).
-   Re-tune so matches stay at about 1--3 goals per 60 s match.

### Acceptance criteria

-   Loader tests cover the new fields and all 16 teams.
-   Faster players cover more ground; accurate players have lower aim
    error (seeded statistical tests).

## Phase 19 --- Extra time and penalty shootout engine

### Work

-   Match phases: add `EXTRA_TIME_1`, `EXTRA_TIME_2`, `EXTRA_TIME_BREAK`
    and `PENALTIES`. Extra time is two 30 s halves with a side switch
    and no golden goal. Used only when a flag says the match needs a
    winner.
-   Shootout: 5 kicks each, alternating, ending early once one team
    cannot be caught; then sudden death rounds. A kick is placed by
    `accuracy` and speed from `shotPower`; the keeper dives using
    `defend` and chance. Events (`PENALTY_TAKEN`, `PENALTY_SCORED`,
    `PENALTY_SAVED`, `PENALTY_MISSED`) feed the statistics.
-   Shootout is played on the pitch: kicker, ball and the keeper's dive
    are visible; the score shows the shootout tally.
-   Regular-time score and the shootout score are kept separately; the
    winner is known after the shootout.

### Acceptance criteria

-   Seeded tests: tied after 2 halves goes to extra time, tied after
    extra time goes to a shootout, and the shootout always produces a
    winner.
-   Early-finish and sudden-death rules are unit tested.

## Phase 20 --- Tournament domain model

### Work

-   Pure TypeScript module (no React): tournament state with groups,
    fixtures, results, knockout bracket and champion.
-   Draw (seeded pots by average XI rating, rest random, injectable
    random), round-robin schedule, group table with the tie-breaks,
    qualifiers, bracket creation and advancement.
-   A match result record: score, extra-time and shootout outcomes,
    winner, and the event log.
-   Auto-simulate helper that runs a match headlessly and returns the
    same result record.

### Acceptance criteria

-   Unit tests for the draw (one top seed per group), schedule
    (6 matches per group), tie-break order, bracket pairing and
    advancement through to a champion.

## Phase 21 --- Persistence and history

### Work

-   `localStorage` store with a versioned key, JSON serialisation and a
    compact event encoding; migration guard for unknown versions.
-   Active tournament is saved after every completed match and the
    app restores it on load.
-   History: when a tournament ends it is stored as a completed
    tournament. Keep the latest 5; show a warning before the oldest
    is dropped. Explicit "Clear history" removes the completed ones.
-   "Restart tournament" clears the active tournament only.
-   Handles storage errors (quota, disabled storage) with a visible
    message and an in-memory fallback.

### Acceptance criteria

-   Round-trip tests (save then load equals original), the 5-tournament
    cap, restart and clear behaviour, and corrupt-data handling.

## Phase 22 --- Tournament start and hub

### Work

-   Start screen: "Quick match" and "Tournament" buttons. Routes for
    `/tournament`, `/tournament/new`, `/tournament/history`.
-   New tournament screen: choose half length (default 90 s), see the
    drawn groups, "Redraw" and "Start tournament". If a saved active
    tournament exists, offer "Continue" and "Restart".
-   Hub page with tabs: Groups (tables), Fixtures/Results (all matches
    with scores, "Play next match", "Auto-simulate this match",
    "Auto-simulate round"), Bracket (quarter-finals to final).
-   Route guards for tournament pages.

### Acceptance criteria

-   The hub renders from saved state after a refresh and shows the next
    fixture clearly.

## Phase 23 --- Tournament match page

### Work

-   Reuse the single-column match screen. Show the stage ("Group B,
    Matchday 2", "Quarter-final") and, for knockouts, the bracket
    position on the match page.
-   Knockout draws go to extra time (with its own countdown) and then
    the on-pitch penalty shootout, with the shootout score shown.
-   Auto-pick the best XI per position group for the team's default
    formation; no line-up screens.
-   At full-time the result is saved, then the user returns to the hub
    (hold, Skip and Pause as for quick matches).

### Acceptance criteria

-   A completed match is saved exactly once; leaving a match mid-way
    saves nothing.

## Phase 24 --- Tournament celebrations and champion

### Work

-   Confetti intensity by stage: match win, quarter-final, semi-final,
    final; the champion screen has the grandest version (more pieces,
    more colours, repeated bursts, longer duration).
-   Champion screen with the final result, bracket summary and
    tournament top scorers.

### Acceptance criteria

-   Confetti props map stage to intensity and are unit tested.

## Phase 25 --- History page and tournament polish

### Work

-   History page lists completed tournaments (date, champion, final);
    opening one shows the same Groups, Fixtures/Results and Bracket
    tabs read-only, and any match opens its results screen from the
    saved event log.
-   "Clear history" with confirmation; storage usage indicator and
    near-limit warning.
-   Mobile layout check and regression run of the full flow.

### Acceptance criteria

-   Past tournaments remain until explicitly cleared; refresh keeps
    them.

## Deferred features

-   Player-specific stamina.
-   Substitutions, injuries, cards and fouls.
-   Offside and advanced rules.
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
