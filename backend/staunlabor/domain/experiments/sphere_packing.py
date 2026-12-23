"""Balls that order themselves (the page ``packing``): a tray of equal balls that is shaken
and comes to rest, and the patches, cracks and gaps it is left with.

**The tray.** :data:`BALLS` equal balls in one layer between two panes, seen as discs, in a
tray :data:`WIDE` ball widths wide that is tipped, so that they fall towards its lower edge.
Lengths are in ball widths. The balls are hard and equal; nothing pulls them together.

**The shaking** (:meth:`Tray.sweep`) is Metropolis and others' rule of 1953 ("Equation of
State Calculations by Fast Computing Machines", J. Chem. Phys. 21: 1087), which they made
for hard discs in a plane: each ball in turn tries a small random step. Where another ball
or the edge is in the way it stays; a step down or level is taken; a step up by ``h`` is
taken with the chance ``exp(−h/A)``. ``A`` is the shaking's **strength**: a lone ball would
be ``A`` above the floor on average (:func:`mean_height`). The step is ``BIGGEST·u²`` long at
most, ``u`` drawn evenly, so that tight heaps still find steps small enough.

**An attempt** (:func:`plan`, :func:`attempt`): :data:`HARD_SWEEPS` rounds at full strength,
then the strength falls evenly to naught over the fade, then :data:`REST_SWEEPS` rounds at
naught. ``ATTEMPTS`` keeps the shares of balls with six neighbours after twenty attempts at
each of five fades, all from this engine (the tests run some of them again).

**What is read off** (:func:`look`): a ball's **neighbours**, those nearer than :data:`NEAR`
widths, centre to centre (between touching, 1, and a square's diagonal, 1.414); the
**direction** of the rows about it, from ``ψ = (1/n)·Σ exp(6iθ)`` (Hexatic phase, Wikipedia:
"the bond to the nearest neighbours in sixfolded space"), 0 to 60°; the **grains**, balls
with six neighbours joined where their directions differ by less than 10°; and the **share
covered** in a window inside the heap. Balls at the edge and on top cannot have six
neighbours and are left out of the count.

**In space** (:func:`closest_share`, :func:`density_g_cm3`): four balls to a cube of side
``2√2·r`` fill ``π/(3√2)``; four atoms to a cube of the measured side give copper's and
gold's density.

**What it leaves out.** The balls' flight, rolling, friction and knocks: the rule deals in
places, not in speeds, and its seconds are the picture's. For discs that lose no energy it
gives the same states as following every knock (Engel and others 2013), and shaken steel
balls order as such discs do (Reis, Ingale and Shattuck 2006, on a level plate). A real tray
that is tipped may differ, and atoms attract each other and are not hard.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The tray's inside and the balls in it, in ball widths.
WIDE = 20.0
HIGH = 14.0
BALLS = 195
MOST_OUT = 20
#: The longest step a ball tries.
BIGGEST = 0.5
#: Rounds a second of the picture; an attempt's rounds at full strength and at rest.
SWEEPS_PER_S = 3000
HARD_SWEEPS = 3000
REST_SWEEPS = 1500
#: The strength's and the fade's bounds, ball widths and seconds of the picture.
LEAST_STRENGTH = 0.1
MOST_STRENGTH = 4.0
MOST_FADE_S = 10.0
MOST_SEED = 2**31 - 1
#: Nearer than this, centre to centre, two balls are neighbours.
NEAR = 1.35
#: Two neighbours' rows run alike where the cosine of six times their angle is over this: 10°.
ALIKE = 0.5
LEAST_GRAIN = 5
#: The window the covered share is measured in, and its scan lines a ball width.
WINDOW = (1.0, 1.0, 19.0, 8.0)
LINES = 50
#: Two rows lie so far apart when each ball lies in the hollow between two.
ROW = math.sqrt(3) / 2

#: Grid cells of side 1/√2: no two balls' centres share one.
_CELL = 1 / math.sqrt(2)
_ACROSS = math.ceil(WIDE / _CELL) + 4
_UP = math.ceil(HIGH / _CELL) + 4
_MASK = 0xFFFFFFFF
_STEP32 = 0x6D2B79F5

#: The strength of the attempts kept in :data:`ATTEMPTS`; attempt ``k`` has the seed ``k + 1``.
ATTEMPTS_STRENGTH = 2.0
#: By the fade in seconds: the balls with six neighbours, per cent of those inside, twenty attempts each.
ATTEMPTS: dict[int, tuple[int, ...]] = {
    0: (49, 29, 39, 46, 44, 35, 38, 31, 35, 36, 36, 40, 39, 30, 44, 31, 34, 41, 43, 49),
    1: (78, 67, 48, 78, 43, 64, 52, 57, 57, 59, 76, 68, 60, 70, 54, 60, 44, 73, 59, 54),
    2: (59, 66, 75, 71, 79, 80, 88, 85, 52, 60, 81, 76, 72, 63, 74, 64, 82, 67, 74, 66),
    4: (76, 83, 83, 80, 73, 84, 85, 82, 74, 84, 79, 83, 71, 82, 54, 76, 64, 82, 87, 86),
    8: (84, 84, 84, 79, 86, 69, 78, 83, 87, 93, 79, 84, 90, 80, 84, 89, 90, 88, 78, 92),
}

#: The page's start: the tray after a stop without a fade.
START_STRENGTH = 2.0
START_FADE_S = 0.0
START_SEED = 15

Place = tuple[float, float]


@dataclass(frozen=True)
class Shake:
    """How the tray is shaken: the strength in ball widths, the fade in seconds of the
    picture, and the draw's seed."""

    strength: float = START_STRENGTH
    fade_s: float = START_FADE_S
    seed: int = START_SEED

    def __post_init__(self) -> None:
        _strength(self.strength)
        if not (math.isfinite(self.fade_s) and 0 <= self.fade_s <= MOST_FADE_S):
            raise ValueError(f"the shaking fades over naught to {MOST_FADE_S:g} s")
        _seed(self.seed)


def _strength(strength: float) -> None:
    if not (math.isfinite(strength) and LEAST_STRENGTH <= strength <= MOST_STRENGTH):
        raise ValueError(f"the strength is {LEAST_STRENGTH:g} to {MOST_STRENGTH:g} ball widths")


def _seed(seed: int) -> None:
    if not (isinstance(seed, int) and 0 <= seed <= MOST_SEED):
        raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP32) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _cell(x: float, y: float) -> int:
    return (int(y / _CELL) + 2) * _ACROSS + int(x / _CELL) + 2


#: The cells round a cell in which a ball could be nearer than a ball width, the nearest
#: first, since most steps that are refused are refused there. The corners are too far.
_ROUND = tuple(
    up * _ACROSS + side
    for up, side in sorted(
        ((up, side) for up in range(-2, 3) for side in range(-2, 3) if up * up + side * side < 8),
        key=lambda c: c[0] ** 2 + c[1] ** 2,
    )
)


class Tray:
    """The balls' places and the draw that shakes them; the one thing here that changes."""

    def __init__(self, places: list[Place], seed: int) -> None:
        _seed(seed)
        self.x = [x for x, _ in places]
        self.y = [y for _, y in places]
        self._next = _draws(seed).__next__
        self._grid = [-1] * (_ACROSS * _UP)
        for i, (x, y) in enumerate(places):
            if not (0.5 <= x <= WIDE - 0.5 and 0.5 <= y <= HIGH - 0.5):
                raise ValueError("a ball lies outside the tray")
            if self._grid[_cell(x, y)] >= 0:
                raise ValueError("two balls lie in one place")
            self._grid[_cell(x, y)] = i

    def sweep(self, strength: float) -> None:
        """One round: every ball in turn tries one step."""
        draw, grid, xs, ys = self._next, self._grid, self.x, self.y
        for i in range(len(xs)):
            u = draw()
            longest = BIGGEST * u * u
            x = xs[i] + longest * (2 * draw() - 1)
            up = longest * (2 * draw() - 1)
            y = ys[i] + up
            chance = draw()
            if not (0.5 <= x <= WIDE - 0.5 and 0.5 <= y <= HIGH - 0.5):
                continue
            if up > 0 and (strength <= 0 or chance >= math.exp(-up / strength)):
                continue
            cell = _cell(x, y)
            if self._blocked(i, x, y, cell):
                continue
            grid[_cell(xs[i], ys[i])] = -1
            grid[cell] = i
            xs[i], ys[i] = x, y

    def _blocked(self, i: int, x: float, y: float, cell: int) -> bool:
        grid, xs, ys = self._grid, self.x, self.y
        for step in _ROUND:
            j = grid[cell + step]
            if j >= 0 and j != i:
                dx, dy = xs[j] - x, ys[j] - y
                if dx * dx + dy * dy < 1:
                    return True
        return False

    def places(self) -> list[Place]:
        return list(zip(self.x, self.y, strict=True))


def in_squares() -> list[Place]:
    """The balls laid out in squares, each on top of the one below."""
    across = int(WIDE)
    return [(0.5 + k % across, 0.5 + k // across) for k in range(BALLS)]


def in_rows() -> list[Place]:
    """The balls laid out in rows, each ball in the hollow between two below: 20 and 19 by turns."""
    out: list[Place] = []
    row = 0
    while len(out) < BALLS:
        first, many = (1.0, int(WIDE) - 1) if row % 2 else (0.5, int(WIDE))
        out += [(first + k, 0.5 + row * ROW) for k in range(min(many, BALLS - len(out)))]
        row += 1
    return out


def without(places: list[Place], ball: int) -> list[Place]:
    """The places with one ball taken out, at most :data:`MOST_OUT` in all."""
    if not 0 <= ball < len(places):
        raise ValueError("there is no such ball in the tray")
    if len(places) <= BALLS - MOST_OUT:
        raise ValueError(f"at most {MOST_OUT} balls are taken out")
    return places[:ball] + places[ball + 1 :]


def fade_sweeps(shake: Shake) -> int:
    return round(shake.fade_s * SWEEPS_PER_S)


def plan(shake: Shake) -> int:
    """An attempt's rounds: full strength, fade, rest."""
    return HARD_SWEEPS + fade_sweeps(shake) + REST_SWEEPS


def strength_at(shake: Shake, sweep: int) -> float:
    """The strength in an attempt's round ``sweep``, counted from 0."""
    faded = sweep + 1 - HARD_SWEEPS
    if faded <= 0:
        return shake.strength
    fade = fade_sweeps(shake)
    return shake.strength * (1 - faded / fade) if faded < fade else 0.0


def attempt(shake: Shake, places: list[Place] | None = None) -> list[Place]:
    """The balls after a whole attempt, from ``places`` or, if none are given, from squares."""
    tray = Tray(in_squares() if places is None else places, shake.seed)
    for sweep in range(plan(shake)):
        tray.sweep(strength_at(shake, sweep))
    return tray.places()


@dataclass(frozen=True)
class Look:
    """What is read off a tray, ball by ball and as a whole."""

    #: Each ball's neighbours, whether it lies inside the heap, and its rows' direction,
    #: degrees from 0 to 60 (naught without a neighbour).
    neighbours: list[int]
    inside: list[bool]
    direction: list[float]
    #: The balls inside, and those of them with six neighbours, with their share.
    inner: int
    with_six: int
    six_share: float
    #: The share of the window the balls cover.
    covered: float
    #: The grains of :data:`LEAST_GRAIN` balls or more, the largest first.
    grains: list[int]


def _pairs(places: list[Place]) -> list[list[int]]:
    near: list[list[int]] = [[] for _ in places]
    for i, (x, y) in enumerate(places):
        for j in range(i + 1, len(places)):
            dx, dy = places[j][0] - x, places[j][1] - y
            if dx * dx + dy * dy < NEAR * NEAR:
                near[i].append(j)
                near[j].append(i)
    return near


def _order(places: list[Place], near: list[list[int]]) -> list[tuple[float, float]]:
    """``ψ`` of every ball, its real and its imaginary part."""
    out = []
    for (x, y), others in zip(places, near, strict=True):
        re = im = 0.0
        for j in others:
            angle = 6 * math.atan2(places[j][1] - y, places[j][0] - x)
            re += math.cos(angle)
            im += math.sin(angle)
        out.append((re / len(others), im / len(others)) if others else (0.0, 0.0))
    return out


def _inside(places: list[Place]) -> list[bool]:
    """A ball inside has room for six: a ball width from the edges, and one lies above it."""
    return [1 < x < WIDE - 1 and y > 1 and any(abs(a - x) < 0.75 and b - y > 0.5 for a, b in places) for x, y in places]


def _grains(near: list[list[int]], order: list[tuple[float, float]]) -> list[int]:
    six = [len(others) == 6 for others in near]
    seen = [False] * len(near)
    sizes = []
    for start in range(len(near)):
        if seen[start] or not six[start]:
            continue
        seen[start] = True
        grain = [start]
        for i in grain:  # grows while it is read
            for j in near[i]:
                (a, b), (c, d) = order[i], order[j]
                if six[j] and not seen[j] and a * c + b * d > ALIKE * math.hypot(a, b) * math.hypot(c, d):
                    seen[j] = True
                    grain.append(j)
        if len(grain) >= LEAST_GRAIN:
            sizes.append(len(grain))
    return sorted(sizes, reverse=True)


def covered(places: list[Place]) -> float:
    """The share of :data:`WINDOW` under the balls, from the chords its lines cut."""
    left, low, right, high = WINDOW
    lines = round((high - low) * LINES)
    total = 0.0
    for x, y in places:
        first = max(0, math.ceil((y - 0.5 - low) * LINES - 0.5))
        last = min(lines - 1, math.floor((y + 0.5 - low) * LINES - 0.5))
        for line in range(first, last + 1):
            off = low + (line + 0.5) / LINES - y
            half = math.sqrt(max(0.0, 0.25 - off * off))
            total += max(0.0, min(right, x + half) - max(left, x - half))
    return total / (lines * (right - left))


def _turned(re: float, im: float) -> float:
    """The rows' direction in degrees, 0 to 60, to a millionth, so that rows laid level are at
    naught and not at 60 less a rounding; naught too where the neighbours show no direction,
    as in squares."""
    if math.hypot(re, im) < 1e-9:
        return 0.0
    return (math.floor(math.degrees(math.atan2(im, re)) / 6 * 1e6 + 0.5) / 1e6) % 60


def look(places: list[Place]) -> Look:
    near = _pairs(places)
    order = _order(places, near)
    inside = _inside(places)
    inner = sum(inside)
    with_six = sum(1 for others, i in zip(near, inside, strict=True) if i and len(others) == 6)
    return Look(
        neighbours=[len(others) for others in near],
        inside=inside,
        direction=[_turned(a, b) for a, b in order],
        inner=inner,
        with_six=with_six,
        six_share=with_six / inner if inner else 0.0,
        covered=covered(places),
        grains=_grains(near, order),
    )


def mean_height(strength: float, sweeps: int, seed: int) -> float:
    """How high a lone ball is above the floor on average, over ``sweeps`` rounds."""
    _strength(strength)
    if not 1 <= sweeps <= 1_000_000:
        raise ValueError("the ball is watched for 1 to 1000000 rounds")
    tray = Tray([(WIDE / 2, 0.5)], seed)
    total = 0.0
    for _ in range(sweeps):
        tray.sweep(strength)
        total += tray.y[0] - 0.5
    return total / sweeps


def closest_share() -> float:
    """Four balls of radius ``r`` to a cube of side ``2√2·r``: the closest packing in space."""
    r = 1.0
    return 4 * (4 / 3 * math.pi * r**3) / (2 * math.sqrt(2) * r) ** 3


#: An atomic mass unit, grams (1/N_A), and the metals: the cube's side in pm at 20 °C, the
#: atom's mass in units, and the density measured, g/cm³.
UNIT_G = 1 / 6.02214076e23
METALS: dict[str, tuple[float, float, float]] = {
    "copper": (361.50, 63.546, 8.96),
    "gold": (407.86, 196.966570, 19.32),
}


def density_g_cm3(metal: str) -> float:
    """``ρ = 4·m/a³``: four atoms to a cube of side ``a``."""
    if metal not in METALS:
        raise ValueError(f"the metals are {', '.join(METALS)}")
    side_pm, mass_u, _ = METALS[metal]
    return 4 * mass_u * UNIT_G / (side_pm * 1e-10) ** 3
