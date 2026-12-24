"""Fireflies that agree without a leader: a meadow of identical flashers, each with a clock of its own, that move
their clocks on a little whenever they see a flash.

The model is Mirollo and Strogatz's (SIAM J. Appl. Math. 50, 1645, 1990, read in full), built on Peskin's of the
heart's pacemaker. A firefly's readiness ``x`` climbs from 0 to 1 in one round and she flashes at 1. It climbs along
their "solvable example" (their eq. 2.15), ``x = ln(1 + (e^b - 1) p)/b`` over the share ``p`` of the round that is
over: steep at first, then flatter, the more so the larger the bend ``b``; at ``b = 0`` it is a straight line. A flash
lifts the readiness of everyone who sees it by a fixed amount, or to 1 if that is less. Whoever is lifted to 1 flashes
in the same instant and lifts others in turn (the paper's "chain reaction", its simulation leaves it out).

Here, not in the paper: the push is given for everything a firefly sees taken together and divided by how many she
sees, so that a crowd of a thousand and one of ten compare; and she may see only as far as a chosen reach, which the
paper only discusses. A firefly takes no notice of flashes in the instant of her own.

Time is counted in rounds of a firefly left alone. Nothing is stepped: between two flashes all clocks go on alike, so
the engine jumps from flash to flash.

Left out: that no two real fireflies keep quite the same time, the delay between seeing and flashing, those species
that a flash sets back instead of on, the pauses of species that flash in bursts, flight, and that ten flashes at once
hardly count for ten (the paper names these).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace

#: The page's round, s: three times as long as that of the Thai trees Smith described, "about three times in two
#: seconds" (quoted by Mirollo and Strogatz), so that the whole meadow never flashes faster than every two seconds.
ROUND_S = 2.0

MOST_FIREFLIES = 1000
MOST_PUSH = 0.5
MOST_BEND = 5.0
LEAST_REACH_PCT = 2.0
#: A reach of 100 % is the meadow's diagonal: everyone sees everyone.
ALL_PCT = 100.0
#: The meadow is twice as wide as it is deep.
MEADOW = (2.0, 1.0)
#: Roberts' two-dimensional steps, the powers of the plastic number: they spread any number of fireflies evenly.
STEPS = (0.7548776662466927, 0.5698402909980532)
#: How many rounds of flashes a run remembers, for the chart.
REMEMBERED = 12
#: A clock this close to the end of its round has reached it: the sum of the waits is rounded.
CLOSE = 1e-12
#: Early in a round and halfway through it: the two clocks whose pushes the page compares.
EARLY, LATE = 0.1, 0.5
#: Stands for "has not flashed yet".
NEVER = -1000.0
EXHIBIT_SEED = 4
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Swarm:
    """The fireflies: how many, the push of everything one sees together, the bend of the rise, how far one sees."""

    count: int = 1000
    push: float = 0.15
    bend: float = 3.0
    reach_pct: float = ALL_PCT

    def __post_init__(self) -> None:
        if not (isinstance(self.count, int) and 2 <= self.count <= MOST_FIREFLIES):
            raise ValueError(f"the meadow holds 2 to {MOST_FIREFLIES} fireflies")
        if not 0 <= self.push <= MOST_PUSH:
            raise ValueError("the push is naught to half the way to the flash")
        if not 0 <= self.bend <= MOST_BEND:
            raise ValueError("the bend is naught to 5")
        if not LEAST_REACH_PCT <= self.reach_pct <= ALL_PCT:
            raise ValueError("a firefly sees 2 to 100 per cent of the way across the meadow")


@dataclass(frozen=True)
class Run:
    """A meadow at one moment: the time in rounds, each clock and its last flash, the flashes of the last rounds as
    (time, how many at once), when all first flashed as one, and with two fireflies the second's clock right after the
    first's last flash."""

    time: float
    clocks: tuple[float, ...]
    lit: tuple[float, ...]
    flashes: tuple[tuple[float, int], ...]
    together_at: float | None
    second: float | None


@dataclass(frozen=True)
class FireflyFigures:
    """The page's numbers: the largest share that flashed at once in the last round and the separate flashes in it,
    how long it took until all flashed as one (s), into how many parts out of each other's sight the meadow falls, and
    for two fireflies the gap from which neither catches up and the growth of the distance from it in one round; and
    how far one flash of all she sees moves the clock of a firefly early in her round and of one halfway."""

    largest: float
    flashes: int
    together_s: float | None
    islands: int
    standoff: float
    growth: float
    early: float
    late: float


Sights = tuple[tuple[int, ...], ...] | None


def pushed(clock: float, push: float, bend: float) -> float:
    """The clock after a push of the readiness: the paper's ``g(f(p) + e)``, which for its eq. (2.15) is a stretch and a
    shift, and for a straight rise the shift alone."""
    if bend == 0:
        return min(1.0, clock + push)
    return min(1.0, math.exp(bend * push) * clock + math.expm1(bend * push) / math.expm1(bend))


def meadow(count: int) -> tuple[tuple[float, float], ...]:
    """Where the fireflies sit, spread evenly; the first in the middle."""
    return tuple((MEADOW[0] * ((0.5 + k * STEPS[0]) % 1), MEADOW[1] * ((0.5 + k * STEPS[1]) % 1)) for k in range(count))


def sights(swarm: Swarm) -> Sights:
    """For each firefly those she sees; None where everyone sees everyone."""
    if swarm.reach_pct == ALL_PCT:
        return None
    reach = swarm.reach_pct / 100 * math.hypot(*MEADOW)
    places = meadow(swarm.count)
    return tuple(
        tuple(j for j, (u, v) in enumerate(places) if j != i and (u - x) ** 2 + (v - y) ** 2 <= reach * reach)
        for i, (x, y) in enumerate(places)
    )


def islands(seen: Sights) -> int:
    """Into how many parts the meadow falls that see nothing of one another."""
    if seen is None:
        return 1
    left = set(range(len(seen)))
    parts = 0
    while left:
        parts += 1
        todo = [left.pop()]
        while todo:
            fresh = left.intersection(seen[todo.pop()])
            left -= fresh
            todo.extend(fresh)
    return parts


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def begin(swarm: Swarm, seed: int = EXHIBIT_SEED) -> Run:
    """Every clock at a moment of its own, drawn evenly over the round."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    clocks = tuple(draw() for _ in range(swarm.count))
    return Run(0.0, clocks, (NEVER,) * swarm.count, (), None, None)


def _pushes(front: list[int], fired: list[bool], swarm: Swarm, seen: Sights) -> list[tuple[int, float]]:
    """Whom the flashes of ``front`` push, and how hard: those they see who have not flashed in this instant."""
    if seen is None:
        push = swarm.push * len(front) / (swarm.count - 1)
        return [(i, push) for i in range(swarm.count) if not fired[i]]
    hits: dict[int, int] = {}
    for i in front:
        for j in seen[i]:
            if not fired[j]:
                hits[j] = hits.get(j, 0) + 1
    return [(j, swarm.push * hits[j] / len(seen[j])) for j in sorted(hits)]


def _flash(clocks: list[float], swarm: Swarm, seen: Sights) -> list[bool]:
    """All that flash in this instant, one setting off the other; ``clocks`` is changed in place."""
    fired = [clock >= 1 - CLOSE for clock in clocks]
    front = [i for i, now in enumerate(fired) if now]
    while front:
        following = []
        for i, push in _pushes(front, fired, swarm, seen):
            clocks[i] = pushed(clocks[i], push, swarm.bend)
            if clocks[i] >= 1 - CLOSE:
                following.append(i)
        for i in following:
            fired[i] = True
        front = following
    for i, now in enumerate(fired):
        if now:
            clocks[i] = 0.0
    return fired


def advance(run: Run, swarm: Swarm, seen: Sights, rounds: float) -> Run:
    """The meadow ``rounds`` later, from flash to flash."""
    if not (math.isfinite(rounds) and rounds >= 0):
        raise ValueError("time goes forwards")
    if len(run.clocks) != swarm.count:
        raise ValueError("another meadow's run")
    end = run.time + rounds
    clocks, lit, flashes = list(run.clocks), list(run.lit), list(run.flashes)
    time, together_at, second = run.time, run.together_at, run.second
    while True:
        wait = 1 - max(clocks)
        if time + wait > end:
            break
        time += wait
        clocks = [clock + wait for clock in clocks]
        fired = _flash(clocks, swarm, seen)
        lit = [time if now else before for now, before in zip(fired, lit, strict=True)]
        flashes.append((time, sum(fired)))
        if together_at is None and all(fired):
            together_at = time
        if swarm.count == 2 and fired[0]:
            second = clocks[1]
    clocks = [clock + end - time for clock in clocks]
    recent = tuple(flash for flash in flashes if flash[0] > end - REMEMBERED)
    return replace(
        run, time=end, clocks=tuple(clocks), lit=tuple(lit), flashes=recent, together_at=together_at, second=second
    )


def standoff(push: float, bend: float) -> float:
    """Of two fireflies, the second's clock right after the first's flash that comes back unchanged: the fixed point
    of ``h(p) = stretch·(1 - p) + shift``."""
    if bend == 0:
        return (1 + push) / 2
    stretch = math.exp(bend * push)
    return (stretch + math.expm1(bend * push) / math.expm1(bend)) / (1 + stretch)


def duel(second: float, swarm: Swarm, rounds: int) -> list[float]:
    """Two fireflies: the second's clock right after each flash of the first, until they flash as one (at 0 when the
    first is caught up by the second's flash, at 1 when the second is by the first's)."""
    clocks = [second]
    for _ in range(rounds):
        first = pushed(1 - clocks[-1], swarm.push, swarm.bend)
        if first >= 1 - CLOSE:
            return [*clocks, 0.0]
        clocks.append(pushed(1 - first, swarm.push, swarm.bend))
        if clocks[-1] >= 1 - CLOSE:
            return [*clocks[:-1], 1.0]
    return clocks


def figures(run: Run, swarm: Swarm, parts: int) -> FireflyFigures:
    """The page's numbers for this moment; ``parts`` is :func:`islands`, which only the reach changes."""
    last = [many for time, many in run.flashes if time > run.time - 1]
    return FireflyFigures(
        largest=max(last, default=0) / swarm.count,
        flashes=len(last),
        together_s=None if run.together_at is None else run.together_at * ROUND_S,
        islands=parts,
        standoff=standoff(swarm.push, swarm.bend),
        growth=math.exp(2 * swarm.push * swarm.bend),
        early=pushed(EARLY, swarm.push, swarm.bend) - EARLY,
        late=pushed(LATE, swarm.push, swarm.bend) - LATE,
    )
