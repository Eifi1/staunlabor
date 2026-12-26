"""The wave in the stadium: people who rise when enough of those near them stand (the page ``stadiumwave``).

A crowd as an **excitable medium**, after I. Farkas, D. Helbing and T. Vicsek (*Nature* 419, 131, 2002; arXiv
cond-mat/0210073) and I. J. Farkas and T. Vicsek ("Initiating a Mexican wave", arXiv physics/0601181, 2006), whose
rule goes back to Greenberg and Hastings (1978). Each spectator is in one of three states: sitting and ready, up, or
sitting down and resting. Nobody leaves the seat; what runs is the rising.

**The rule** (:func:`advance`). Time goes in steps of 0.1 s, all seats at once. Someone who is ready rises if the
weighted share of standing people among those near by is more than a threshold ``C``; they are up a reaction time
later, stay up for 1 s, then rest, and only then are ready again. A neighbour ``r`` seats off, up to 9, counts
``e^(−r/3)·((1 − δ) + δ·cos φ)``, ``φ`` the angle from the favoured side; with ``δ = s/2`` a neighbour straight on
the other side counts ``1 − s`` of one on the favoured side. The weights of all seats in reach add up to 1. These
are the 2006 paper's equations (3) and (6), its ``R = 3``, ``C = 0.23``, 0.1 s a step, 10 steps up, 20 resting, one
step of delay. A step passes between the decision and the first step of the delay, so the reaction takes 0.2 s.

**A straight front** (:func:`reach`, derived). Ahead of a straight front of standing people a seat ``k`` columns on
feels the share ``S(k)`` of all weights that lies ``k`` or more columns to one side. The front takes in as many
columns at once as have ``S(k) > C``, and needs one reaction time for it: ``v = k/τ``. So the model's speed comes in
whole numbers of seats a reaction, a trait of the steps and not of crowds. Where ``C`` lies just under an ``S(k)``
the front, which is never quite straight, runs a little slower than that.

**The ring.** 400 seats round, the paper's number, by 20 rows; the paper has 80 rows and calls 60 to 100 usual. One
tier of 20 keeps every seat visible.

**What is the page's own.** The paper lets a ready person rise with probability 0.9 a step and spreads the start
over a second; here everyone rises for sure and the group stands up at once, so a run is the same every time. The
paper picks one direction by a second, long-range term (people look whether the wave comes towards them); here a
one-sided attention does it, much stronger (``s = 0.9``) than any the paper tried (up to about ``2·δ = 0.5``). It
is chosen because it gives the measured 20 seats a second and one wave.

**What it leaves out.** Chance and differences between people, the looking ahead, gaps, stairs and obstacles, tiers,
the effort: nobody gets bored, so a wave once round goes on for ever.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The ring: seats round it and rows, and the group's row; it stands half-way along the seats' count.
SEATS = 400
ROWS = 20
MIDDLE = 10
#: One step, s, and how many steps someone stays up.
STEP_S = 0.1
UP_STEPS = 10
#: The weights: their length and their end, in seats; kept as whole millionths, so that sums are exact.
LENGTH_SEATS = 3.0
CUT_SEATS = 9
UNIT = 1_000_000
#: The seats measured on videos (Farkas, Helbing, Vicsek 2002): 12 m/s are 20 seats a second.
SEAT_M = 0.6

#: What the page lets one set: the lowest and the highest.
BOUNDS: dict[str, tuple[float, float]] = {
    "group": (1, 80),
    "threshold_pct": (10, 45),
    "side_pct": (-100, 100),
    "reaction_s": (0.1, 0.6),
    "rest_s": (0, 30),
}

#: A trial for the smallest group: a wave has caught on this many seats away; the ring is cut to this many seats.
CAUGHT_SEATS = 45
TRIAL_SEATS = 120
TRIAL_STEPS = 1000


@dataclass(frozen=True)
class Setup:
    #: How many stand up at once to start it.
    group: int = 30
    #: C: the share of the people near by that has to stand, percent.
    threshold_pct: float = 23.0
    #: s: how much less a neighbour on the other side counts, percent; above naught the right-hand neighbour counts
    #: more and the wave runs clockwise seen from above, below naught the left-hand one.
    side_pct: float = 90.0
    #: τ: from the decision to standing, s, in whole steps.
    reaction_s: float = 0.2
    #: How long one rests after sitting down, s, in whole steps.
    rest_s: float = 2.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if isinstance(value, bool) or not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is between {low} and {high}")
        if self.group != math.floor(self.group):
            raise ValueError("a group is a whole number of people")


def _steps(seconds: float) -> int:
    return math.floor(seconds / STEP_S + 0.5)


@dataclass(frozen=True)
class Crowd:
    """A setup made ready to run: who counts how much for whom."""

    setup: Setup
    seats: int
    #: ``(dx, dy, weight)``: how much someone standing counts for the seat ``dx`` clockwise and ``dy`` rows up.
    weights: list[tuple[int, int, int]]
    #: For every row the sum of the weights of the seats that exist, times ``C`` in percent.
    needs: list[float]
    #: The steps of waiting before one stands, and of the whole round until one is ready again.
    wait: int
    round: int


def crowd(setup: Setup, seats: int = SEATS) -> Crowd:
    """Everyone's weights and thresholds, in whole numbers."""
    delta = abs(setup.side_pct) / 200
    sign = -1 if setup.side_pct < 0 else 1
    weights = []
    for dx in range(-CUT_SEATS, CUT_SEATS + 1):
        for dy in range(-CUT_SEATS, CUT_SEATS + 1):
            square = dx * dx + dy * dy
            if not 0 < square <= CUT_SEATS * CUT_SEATS:
                continue
            r = math.sqrt(square)
            weight = math.exp(-r / LENGTH_SEATS) * (1 - delta + delta * sign * dx / r)
            weights.append((dx, dy, math.floor(UNIT * weight + 0.5)))
    needs = [setup.threshold_pct * sum(w for _, dy, w in weights if 0 <= row - dy < ROWS) for row in range(ROWS)]
    wait = _steps(setup.reaction_s) - 1
    return Crowd(setup, seats, weights, needs, wait, wait + UP_STEPS + _steps(setup.rest_s))


@dataclass(frozen=True)
class Run:
    """The crowd at one step."""

    step: int
    #: Every seat, row by row: 0 ready, then the steps since the decision.
    state: list[int]
    #: The weights of the standing people near every seat, summed.
    pull: list[int]
    #: Who is not ready, as places in ``state``.
    busy: list[int]
    #: Who is up now.
    up: int
    #: When someone in the middle row stood up: ``(step, seat)``.
    rises: list[tuple[int, int]]
    #: The furthest anyone has stood up from the group's middle, seats round the ring.
    spread: int


def _count(c: Crowd, pull: list[int], place: int, sign: int) -> None:
    """Someone at ``place`` stands up (1) or sits down (−1): all near by feel it."""
    row, seat = divmod(place, c.seats)
    for dx, dy, weight in c.weights:
        if 0 <= row + dy < ROWS:
            pull[(row + dy) * c.seats + (seat + dx) % c.seats] += sign * weight


def _settle(c: Crowd, step: int, before: Run | None, state: list[int], pull: list[int], busy: list[int]) -> Run:
    """The run after the states have changed: whose standing begins or ends now, and what follows from it."""
    rises = list(before.rises) if before else []
    spread = before.spread if before else 0
    up = before.up if before else 0
    centre = c.seats // 2
    for place in busy:
        if state[place] == c.wait + 1:
            _count(c, pull, place, 1)
            up += 1
            row, seat = divmod(place, c.seats)
            spread = max(spread, abs(seat - centre))
            if row == MIDDLE:
                rises.append((step, seat))
        elif state[place] == (c.wait + UP_STEPS + 1) % (c.round + 1):
            _count(c, pull, place, -1)
            up -= 1
    return Run(step, state, pull, [place for place in busy if state[place] > 0], up, rises, spread)


def group_places(c: Crowd) -> list[int]:
    """The group's seats: the nearest to the middle row's middle seat, among equals the one the wave leaves first."""
    sign = -1 if c.setup.side_pct < 0 else 1
    near = sorted(
        (dx * dx + dy * dy, dx, dy)
        for dx in range(-CUT_SEATS, CUT_SEATS + 1)
        for dy in range(-CUT_SEATS, CUT_SEATS + 1)
    )
    return [(MIDDLE + dy) * c.seats + c.seats // 2 + sign * dx for _, dx, dy in near[: int(c.setup.group)]]


def begin(c: Crowd) -> Run:
    """The moment the group stands up; everyone else sits and is ready."""
    size = ROWS * c.seats
    state = [0] * size
    busy = group_places(c)
    for place in busy:
        state[place] = c.wait + 1
    return _settle(c, 0, None, state, [0] * size, busy)


def advance(c: Crowd, run: Run) -> Run:
    """One step of 0.1 s, all seats at once, from what everyone saw at the step before."""
    state = list(run.state)
    rising = [
        place
        for place, (own, pull) in enumerate(zip(run.state, run.pull, strict=True))
        if own == 0 and pull and 100 * pull > c.needs[place // c.seats]
    ]
    for place in run.busy:
        state[place] = 0 if state[place] >= c.round else state[place] + 1
    for place in rising:
        state[place] = 1
    return _settle(c, run.step + 1, run, state, list(run.pull), run.busy + rising)


def over(c: Crowd, run: Run) -> bool:
    """Whether nobody is up or about to rise: then nobody will be again."""
    return run.up == 0 and all(run.state[place] > c.wait for place in run.busy)


def share(c: Crowd, k: int, way: int) -> float:
    """``S(k)``: the share of all weights that lies ``k`` or more columns away on the side a front comes from, when
    it runs ``way`` (1 clockwise, −1 the other way)."""
    total = sum(w for _, _, w in c.weights)
    return sum(w for dx, _, w in c.weights if way * dx >= k) / total


def reach(c: Crowd, way: int) -> int:
    """How many columns a straight front running ``way`` takes in at once; naught where it cannot run."""
    k = 0
    while k < CUT_SEATS and 100 * share(c, k + 1, way) > c.setup.threshold_pct:
        k += 1
    return k


def _catches(setup: Setup, group: int) -> bool:
    c = crowd(Setup(group, setup.threshold_pct, setup.side_pct, setup.reaction_s, setup.rest_s), TRIAL_SEATS)
    run = begin(c)
    while run.spread < CAUGHT_SEATS and run.step < TRIAL_STEPS and not over(c, run):
        run = advance(c, run)
    return run.spread >= CAUGHT_SEATS


def smallest_group(setup: Setup) -> int | None:
    """The fewest people whose standing up catches on, by halving; ``None`` where the largest group does not."""
    low, high = 0, int(BOUNDS["group"][1])
    if not _catches(setup, high):
        return None
    while high - low > 1:
        half = (low + high) // 2
        if _catches(setup, half):
            high = half
        else:
            low = half
    return high


@dataclass(frozen=True)
class WaveFigures:
    #: How many columns a straight front takes in at once, clockwise and the other way.
    reach_cw: int
    reach_ccw: int
    #: The faster front's speed, seats a second and m/s; naught where none runs.
    seats_s: float
    speed_m_s: float
    #: How many seats wide the standing band is.
    width_seats: float
    #: How long that front needs once round, s; None where none runs.
    lap_s: float | None
    #: From one's decision to being ready again, s.
    round_s: float
    #: The fewest people who start it.
    smallest: int | None


def figures(setup: Setup) -> WaveFigures:
    """The page's numbers for ``setup``."""
    c = crowd(setup)
    cw, ccw = reach(c, 1), reach(c, -1)
    tau = (c.wait + 1) * STEP_S
    seats_s = max(cw, ccw) / tau
    return WaveFigures(
        reach_cw=cw,
        reach_ccw=ccw,
        seats_s=seats_s,
        speed_m_s=seats_s * SEAT_M,
        width_seats=seats_s * UP_STEPS * STEP_S,
        lap_s=SEATS / seats_s if seats_s > 0 else None,
        round_s=(c.round + 1) * STEP_S,
        smallest=smallest_group(setup),
    )
