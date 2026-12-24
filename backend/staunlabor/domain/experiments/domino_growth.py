"""The small stone that topples the big one: a row of dominoes, each larger than the last.

Whitehead's demonstration (*Am. J. Phys.* 51, 182, 1983, read in Futility Closet's account of it): a
knock with a wisp of cotton on a stone under 10 mm high ends, thirteen stones on, with one 64 times
as tall. The University of Toronto's demonstration has thirteen stones from 0.32 to 42 inches, every
one 1.5 times the last. The model is J. M. J. van Leeuwen's, "Domino Magnification"
(arXiv:1301.0615, 2013), the frictionless row of "The Domino Effect" (arXiv:physics/0401018, 2004)
with stones that grow.

**A stone** (:func:`tip_j`, :func:`store_j`). ``h`` high, ``d·h`` thick, half as wide as high. Its
middle has to rise over its lower edge, ``m·g·h/2·(√(1 + d²) − 1)``, before it falls; lying flat it
has given ``m·g·h/2·(1 − d)``. Both grow with ``r⁴`` from stone to stone.

**The row** (:func:`train`). A stone that has hit the next one leans on it to the end, without
friction: its tilt follows from the next stone's, ``sin(θᵢ₊₁ − θᵢ) = r·((s + d)·cos θᵢ − d)`` (his
equation 28; the head of the row is 0, ``s`` the gap as a share of the *larger* stone's height), so
the whole row moves with one angle, the head's. A stone too short to go on leaning lies where its
edge slides off the foot of the next (his equation 42). Between two hits energy is kept:
``H(θ) + J(θ)·τ²·ω²`` stays the same, ``τ² = (h² + (d·h)²)/(3·g·h)`` (his equations 19 to 21).

**The hit** (:func:`stages`). Wholly inelastic; the impulses run back through the leaning row, and
``J(0)·ω(0) = (J(0) − 1)·ω₁(θc)`` (his equation 22). The head hits when ``sin θc = r·s``; a gap wider
than the falling stone is high, ``r·s > 1``, and it falls short.

**The largest factor** (:func:`most_factor`). A row that is long repeats itself from stone to stone;
the largest ``r`` is the one with which the speed after a hit just carries the row over its hump. His
equation (24) for that speed needs the fuel ``P = H(0) − H(θc)``. He then puts ``1 − cos θf − d·sin θf``
for it, the whole fall of one full-sized stone. That holds for equal stones; with ``r > 1`` what the
stones behind still give is ``r⁴`` times less a stone, and this module takes the sum itself. With his fuel
his figure 3 (read off: 1.85 at best) comes out again to 0.02; with the sum the best is 1.81 for his stones.

**The exhibit's row** (:class:`Row`). Toronto's: thirteen stones, 8 mm to 1.04 m, each 1.5 times the
last and an eighth as thick as high; the gap 0.35 of the next stone's height (Toronto's is a third).
The wood's density, 700 kg/m³, is assumed; no angle, time or limit depends on it.

**What it leaves out.** Friction between the stones, which slows the row and costs it energy; the
sliding of a stone on the floor and of one that is hit low; the bounce; the air; the bending and
breaking of large stones; the width, along which nothing happens.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Standard gravity, m/s²; the wood's density, kg/m³ (assumed); a stone's width in heights.
G = 9.80665
DENSITY_KG_M3 = 700.0
WIDTH = 0.5
#: What a row may be: the factor from stone to stone, the gap in heights of the larger stone, the
#: thickness in heights, the first stone's height in m, the stones, the knock in units of what the first needs.
FACTOR = (1.0, 2.2)
GAP = (0.05, 0.95)
THICKNESS = (0.05, 0.25)
FIRST_M = (0.004, 0.05)
STONES = (2, 25)
KNOCK = (0.5, 20.0)
#: Steps of a stage's time integral and of the search for its hump.
STEPS = 200
#: Stones behind the head in the long row of :func:`most_factor`, its search's halvings and steps to the hump.
TAIL = 24
HALVINGS = 30
HUMP_STEPS = 40
#: A row this close to its hump gets over it: a knock of just what the first stone needs is no rounding's toss-up.
HAIR = 1e-12

Outcome = Literal["all", "stops", "short"]


@dataclass(frozen=True)
class Row:
    """A row of stones and the knock on the first."""

    factor: float = 1.5
    gap: float = 0.35
    thickness: float = 0.125
    first_m: float = 0.008
    stones: int = 13
    knock: float = 1.5

    def __post_init__(self) -> None:
        _within(self.factor, FACTOR, "a stone is 1 to 2.2 times the last")
        _within(self.gap, GAP, "the gap is 0.05 to 0.95 of the next stone's height")
        _within(self.thickness, THICKNESS, "a stone is 0.05 to 0.25 of its height thick")
        _within(self.first_m, FIRST_M, "the first stone is 4 to 50 mm high")
        _within(self.knock, KNOCK, "the knock is 0.5 to 20 times what the first stone needs")
        if isinstance(self.stones, bool) or not isinstance(self.stones, int):
            raise ValueError("a row is 2 to 25 whole stones")
        _within(self.stones, STONES, "a row is 2 to 25 whole stones")


@dataclass(frozen=True)
class Train:
    """The leaning row at one tilt of its head, in the head's units: height ``H``, inertia ``J``, and
    every stone's tilt, the head's first."""

    height: float
    inertia: float
    tilts: tuple[float, ...]


@dataclass(frozen=True)
class Stage:
    """The time in which stone ``head`` leads: the energy it starts with (in ``m·g·h/2`` of the head),
    the tilt it reaches, whether it falls back from there, and how long it leads."""

    head: int
    energy: float
    end_rad: float
    stops: bool
    seconds: float


@dataclass(frozen=True)
class DominoFigures:
    """What the page shows of a row."""

    outcome: Outcome
    #: Stones lying at the end.
    fell: int
    seconds: float
    last_m: float
    last_kg: float
    #: The knock, and what the last stone gives when it falls flat.
    knock_j: float
    last_j: float
    #: The one over the other: how many times over the row pays back.
    gain: float
    #: What a stone gives over what it takes to tip it.
    pays: float
    #: The largest factor of a long row with this gap and thickness.
    limit: float
    #: How fast the row runs over the last gap, and in ``√(g·h)`` of the stone before it; none if it never does.
    speed_m_s: float | None
    speed_share: float | None
    #: The share of the motion that the last hit left; none without a hit.
    kept: float | None


def _within(value: float, ends: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and ends[0] <= value <= ends[1]):
        raise ValueError(message)


def _stone(row: Row, n: int) -> None:
    if not 0 <= n < row.stones:
        raise ValueError("no such stone in the row")


def height_m(row: Row, n: int) -> float:
    """Stone ``n``'s height, the first being 0."""
    _stone(row, n)
    return row.first_m * row.factor**n


def mass_kg(row: Row, n: int) -> float:
    """Stone ``n``'s mass."""
    return DENSITY_KG_M3 * WIDTH * row.thickness * height_m(row, n) ** 3


def tip_share(thickness: float) -> float:
    """What it takes to stand a stone on its edge, in ``m·g·h/2``."""
    return math.sqrt(1 + thickness * thickness) - 1


def tip_j(row: Row, n: int) -> float:
    """The energy that stands stone ``n`` on its edge."""
    return mass_kg(row, n) * G * height_m(row, n) / 2 * tip_share(row.thickness)


def store_j(row: Row, n: int) -> float:
    """The energy stone ``n`` gives, from standing to lying flat."""
    return mass_kg(row, n) * G * height_m(row, n) / 2 * (1 - row.thickness)


def train(factor: float, gap: float, thickness: float, behind: int, tilt: float) -> Train:
    """The head at ``tilt`` and ``behind`` stones leaning on it, one on the other."""
    pitch = gap + thickness
    lean = 1 / factor
    a, w = tilt, 1.0
    height = math.cos(a) + thickness * math.sin(a)
    inertia = 1.0
    tilts = [a]
    weight = 1.0
    for _ in range(behind):
        weight /= factor**4
        if w > 0:
            x = factor * (pitch * math.cos(a) - thickness)
            y = lean * math.sqrt(max(0.0, 1 - x * x))
            arm = y - pitch * math.sin(a)
            if arm > 0:
                a += math.asin(x)
                w *= arm / y
            else:
                a = math.asin(min(1.0, (lean * lean + pitch * pitch - thickness * thickness) / (2 * lean * pitch)))
                w = 0.0
        height += weight * (math.cos(a) + thickness * math.sin(a))
        inertia += weight * lean ** len(tilts) * w * w
        tilts.append(a)
    return Train(height, inertia, tuple(tilts))


def _train(row: Row, head: int, tilt: float) -> Train:
    return train(row.factor, row.gap, row.thickness, head, tilt)


def beat_s(row: Row, n: int) -> float:
    """Stone ``n``'s own time ``τ``, s."""
    return math.sqrt(height_m(row, n) * (1 + row.thickness * row.thickness) / (3 * G))


def _turning_rad(row: Row, head: int, energy: float, end: float) -> float | None:
    """The tilt at which the row stands still and falls back; none if it gets over its hump."""
    low = 0.0
    for k in range(1, STEPS + 1):
        tilt = end * k / STEPS
        if _train(row, head, tilt).height > energy + HAIR:
            high = tilt
            for _ in range(60):
                middle = (low + high) / 2
                if _train(row, head, middle).height > energy + HAIR:
                    high = middle
                else:
                    low = middle
            return low
        low = tilt
    return None


def _tilt_at(stage: Stage, share: float) -> float:
    """The stage's grid: even in tilt, but crowded where the row comes to a stand."""
    return stage.end_rad * (1 - (1 - share) ** 2) if stage.stops else stage.end_rad * share


def _cells(row: Row, stage: Stage) -> list[float]:
    """The time over every cell of the grid, s, by the midpoint rule."""
    beat = beat_s(row, stage.head)
    cells = []
    for k in range(STEPS):
        middle = _train(row, stage.head, _tilt_at(stage, (k + 0.5) / STEPS))
        rate = math.sqrt(max(1e-12, (stage.energy - middle.height) / middle.inertia))
        cells.append(beat * (_tilt_at(stage, (k + 1) / STEPS) - _tilt_at(stage, k / STEPS)) / rate)
    return cells


def stages(row: Row) -> tuple[Stage, ...]:
    """The row's run, one stage for every stone that comes to lead."""
    out: list[Stage] = []
    after = row.knock * tip_share(row.thickness)
    reach = row.factor * row.gap
    for head in range(row.stones):
        start = _train(row, head, 0.0)
        energy = start.height + after
        hits = head < row.stones - 1 and reach <= 1
        end = math.asin(reach) if hits else math.pi / 2
        turn = _turning_rad(row, head, energy, end)
        stage = Stage(head, energy, end if turn is None else turn, turn is not None, 0.0)
        seconds = sum(_cells(row, stage)) * (2 if stage.stops else 1)
        out.append(Stage(head, energy, stage.end_rad, stage.stops, seconds))
        if stage.stops or not hits:
            break
        # J(0)·ω(0) = (J(0) − 1)·ω₁(θc): of the motion energy the hit leaves (J(0) − 1)/J(0).
        moving = (energy - _train(row, head, end).height) / row.factor**4
        inertia = _train(row, head + 1, 0.0).inertia
        after = moving * (inertia - 1) / inertia
    return tuple(out)


def leading(run: tuple[Stage, ...], t: float) -> tuple[int, float]:
    """Which stage it is ``t`` seconds after the knock, and how long already; the last one's end from there on."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a moment is naught or more seconds after the knock")
    left = t
    for k, stage in enumerate(run):
        if left < stage.seconds:
            return k, left
        left -= stage.seconds
    return len(run) - 1, run[-1].seconds


def tilts(row: Row, run: tuple[Stage, ...], t: float) -> tuple[float, ...]:
    """Every stone's tilt ``t`` seconds after the knock, the first stone's first."""
    k, left = leading(run, t)
    stage = run[k]
    if stage.stops and left > stage.seconds / 2:
        left = stage.seconds - left
    tilt = 0.0 if left <= 0 else stage.end_rad
    if left > 0:
        for i, cell in enumerate(_cells(row, stage)):
            if left < cell:
                near, far = _tilt_at(stage, i / STEPS), _tilt_at(stage, (i + 1) / STEPS)
                tilt = near + (far - near) * left / cell
                break
            left -= cell
    leaning = _train(row, stage.head, tilt).tilts
    return tuple(reversed(leaning)) + (0.0,) * (row.stones - 1 - stage.head)


def _carries(factor: float, gap: float, thickness: float) -> bool:
    """Whether a long row, the same from stone to stone, gets over its hump."""
    reach = factor * gap
    start = train(factor, gap, thickness, TAIL, 0.0)
    fuel = start.height - train(factor, gap, thickness, TAIL, math.asin(min(1.0, reach))).height
    if fuel <= 0:
        return False
    j = start.inertia
    moving = fuel * (j - 1) / (factor**4 * j - j + 1)
    top = min(math.atan(thickness), math.asin(min(1.0, reach)))
    hump = max(train(factor, gap, thickness, TAIL, top * k / HUMP_STEPS).height for k in range(HUMP_STEPS + 1))
    return moving >= hump - start.height


def most_factor(gap: float, thickness: float) -> float:
    """The largest factor with which a long row keeps falling: by its hump, or ``1/gap``, where a stone
    no longer reaches the next. Equal stones always go on within the bounds: they stop below a gap of
    ``2d³/(1 − d²)`` (*The Domino Effect*, equation 79), 0.033 for the thickest."""
    _within(gap, GAP, "the gap is 0.05 to 0.95 of the next stone's height")
    _within(thickness, THICKNESS, "a stone is 0.05 to 0.25 of its height thick")
    low, high = 1.0, min(1 / gap, 4.0)
    if _carries(high, gap, thickness):
        return high
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _carries(middle, gap, thickness):
            low = middle
        else:
            high = middle
    return low


def figures(row: Row) -> DominoFigures:
    """The row's end, its energies, its speed over the last gap and the largest factor."""
    run = stages(row)
    end = run[-1]
    fell = end.head if end.stops else end.head + 1
    outcome: Outcome = "stops" if end.stops else "all" if fell == row.stones else "short"
    last = row.stones - 1
    knock = row.knock * tip_j(row, 0)
    share = speed = None
    if len(run) == row.stones:
        before = height_m(row, last - 1)
        speed = (row.thickness * before + row.gap * height_m(row, last)) / run[last - 1].seconds
        share = speed / math.sqrt(G * before)
    kept = None
    if len(run) > 1:
        inertia = _train(row, end.head, 0.0).inertia
        kept = (inertia - 1) / inertia
    return DominoFigures(
        outcome=outcome,
        fell=fell,
        seconds=sum(s.seconds for s in run),
        last_m=height_m(row, last),
        last_kg=mass_kg(row, last),
        knock_j=knock,
        last_j=store_j(row, last),
        gain=store_j(row, last) / knock,
        pays=(1 - row.thickness) / tip_share(row.thickness),
        limit=most_factor(row.gap, row.thickness),
        speed_m_s=speed,
        speed_share=share,
        kept=kept,
    )
