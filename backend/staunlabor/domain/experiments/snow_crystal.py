"""Six arms from one grain of ice (the page ``snowflake``): a flake grown cell by cell on a
grid of hexagons, water vapour wandering between the cells until it meets ice.

**The model** is Reiter's (C. A. Reiter, "A local cellular model for snow crystal growth",
Chaos, Solitons & Fractals 23, 2005: 1111; read in his own preprint). Every cell holds an
amount of water; one or more is ice. A cell that is ice, or touches ice, is *receptive*: it
keeps its water. In every step

* the water of the cells that are not receptive spreads: each cell gets half of what it had
  itself and a twelfth of what each of its six neighbours had, receptive ones counted as naught;
* every receptive cell gets a fixed amount ``γ`` more, "the idea that some water may be
  available from outside the plane of growth".

It begins with one cell of ice in air that holds ``β`` in every cell, and the air stays at ``β``
from a fixed (Euclidean) distance on. That is all: two numbers.

**What the grid gives and what it does not.** The six directions are put in: the cells are
hexagons, as the water molecules of ice stand in a hexagonal lattice. That the arms are alike
follows from the same start, the same rule and the same air on all six sides; nothing passes
from arm to arm to make them so. That there are *arms*, and not a hexagon that grows, comes out
of the spreading: a corner reaches into air that is richer (:func:`uptake`). The model has no
temperature, no third dimension and none of the physics of how vapour turns into ice; Libbrecht
(*Snow Crystals*, arXiv:1910.06389) says that this rule "had little basis in solidification
physics".

**This module's own:** the air may start uneven, each cell off by a drawn share (``uneven_pct``),
as Reiter's random clusters of ice at the start do in another way; the size of the grid; and the
arithmetic. Water is counted in whole units of 2⁻⁴⁰, and a spreading cell rounds down. So the sums
do not depend on their order: turned by 60° the flake is the same to the last cell, which rounded
sums in floating point would not guarantee, and the browser grows the same flake.

**Left out:** everything above, wind and fall, melting and sublimation, flakes that stick
together, and how large a cell or how long a step is.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: One cell of ice in the units water is counted in.
ONE = 2**40
#: The grid: free cells up to this distance from the middle, in cells; the flake is done at REACH.
RADIUS = 60
REACH = 48
#: The most the page lets the air hold and the plane be given a step.
MOST_VAPOUR = 0.8
MOST_ADDED = 0.1
MOST_UNEVEN_PCT = 50
#: What the page lets the plane be given a step: little, some, much.
GIVEN = (0.0005, 0.01, 0.05)
#: The page's draw: the year of the first snow crystal made in a laboratory.
EXHIBIT_SEED = 1936

#: What the page tells of real snow, from its sources: the share of flakes with the ideal shape
#: (less than, in per cent; Bohannon, by Wikipedia's "Snowflake"), how large fern-like stars get on
#: rare occasions (over, in mm) and near which temperature they form (Libbrecht).
IDEAL_PCT = 0.1
LARGEST_MM = 10
FERN_C = -15

#: The plate of :func:`uptake`: its corner stands so many cells from the middle, and the air is full
#: from this distance on.
PLATE = 8
PLATE_AIR = 40
_SWEEPS = 400
_PULL = 1.9

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
_OUTSIDE, _AIR, _RIM, _ICE = 0, 1, 2, 3
#: The six neighbours, each 60° on from the one before, as steps along the two axes of the grid.
_SIX = ((1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1))


@dataclass(frozen=True)
class Air:
    """What the visitor sets: ``β``, the water in every cell of the air; ``γ``, what each cell at
    the ice is given a step; and by how many per cent the air's cells differ at the start."""

    vapour: float = 0.4
    added: float = GIVEN[0]
    uneven_pct: int = 0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.vapour) and 0 <= self.vapour <= MOST_VAPOUR):
            raise ValueError(f"the air holds 0 to {MOST_VAPOUR:g} of a cell of ice")
        _added(self.added)
        if self.uneven_pct != int(self.uneven_pct) or not 0 <= self.uneven_pct <= MOST_UNEVEN_PCT:
            raise ValueError(f"the air is uneven by 0 to {MOST_UNEVEN_PCT} whole per cent")


def _added(added: float) -> int:
    if not (math.isfinite(added) and 0 <= added <= MOST_ADDED):
        raise ValueError(f"a step adds 0 to {MOST_ADDED:g} of a cell of ice")
    return math.floor(added * ONE + 0.5)


@dataclass(frozen=True)
class Look:
    """What is told of a flake: the steps, its cells of ice, how far ice reaches along each of the
    six arms and in each of the six hollows between them (in cells), and the share of the ice, in per
    cent, that stands again at all five other places when the flake is turned by 60°."""

    steps: int
    ice: int
    arms: tuple[int, ...]
    hollows: tuple[float, ...]
    alike_pct: float


class Crystal:
    """A flake and its air. Cells are numbered ``row·width + column`` on a rhombus of two axes 60°
    apart, the first ice in the middle."""

    def __init__(self, air: Air, seed: int, radius: int = RADIUS) -> None:
        if not 0 <= seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")
        if isinstance(radius, bool) or not isinstance(radius, int) or not 3 <= radius <= RADIUS:
            raise ValueError(f"the grid reaches 3 to {RADIUS} cells")
        self.radius = radius
        # On axes 60° apart a circle reaches 2/√3 of its radius along each: 7/6 is a little more.
        self.half = half = radius * 7 // 6 + 2
        self.width = w = 2 * half + 1
        self.middle = half * w + half
        self.reach = radius * REACH // RADIUS
        self.steps = 0
        self.ice = 0
        self.furthest = 0
        self.state = seed
        self.given = _added(air.added)
        #: No water in the air: nothing spreads.
        self.dry = air.vapour == 0
        self.neighbours = tuple(q + r * w for q, r in _SIX)
        full = math.floor(air.vapour * ONE + 0.5)
        #: The water that wanders, and what each receptive cell keeps.
        self.vapour = [full] * (w * w)
        self.kept = [0] * (w * w)
        self.kind = [_OUTSIDE] * (w * w)
        self.rim: list[int] = []
        self.spans: list[tuple[int, int]] = []
        share = full // 2**20
        for r in range(1 - half, half):
            inside = [q for q in range(1 - half, half) if q * q + q * r + r * r < radius * radius]
            if not inside:
                continue
            first = self.at(inside[0], r)
            self.spans.append((first, first + len(inside)))
            for i in range(first, first + len(inside)):
                self.kind[i] = _AIR
                if air.uneven_pct:
                    self.vapour[i] += share * (2 * (self._draw() >> 12) - 2**20) * int(air.uneven_pct) // 100
        self.kept[self.middle] = ONE
        self._freeze(self.middle)

    def _draw(self) -> int:
        """Mulberry32's next 32 bits."""
        s = self.state = (self.state + _STEP) & _MASK
        t = ((s ^ (s >> 15)) * (s | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return (t ^ (t >> 14)) & _MASK

    def at(self, q: int, r: int) -> int:
        """The number of the cell ``q`` along the first axis and ``r`` along the second from the middle."""
        return self.middle + q + r * self.width

    def place(self, i: int) -> tuple[int, int]:
        """The reverse of :meth:`at`."""
        return i % self.width - self.half, i // self.width - self.half

    def _freeze(self, i: int) -> None:
        """Cell ``i`` is ice from now on, and the air's cells about it receive."""
        kind, vapour = self.kind, self.vapour
        kind[i] = _ICE
        vapour[i] = 0
        self.ice += 1
        q, r = self.place(i)
        self.furthest = max(self.furthest, abs(q), abs(r), abs(q + r))
        for o in self.neighbours:
            j = i + o
            if kind[j] == _AIR:
                kind[j] = _RIM
                self.kept[j] = vapour[j]
                vapour[j] = 0
                self.rim.append(j)

    def add(self, added: float) -> None:
        """Another ``γ`` from the next step on."""
        self.given = _added(added)

    def water(self, q: int, r: int) -> float:
        """What a cell that is not ice holds, as a share of a cell of ice."""
        i = self.at(q, r)
        return (self.kept[i] if self.kind[i] == _RIM else self.vapour[i]) / ONE

    @property
    def done(self) -> bool:
        """Whether the flake has come near the edge of the air."""
        return self.furthest >= self.reach

    def step(self) -> bool:
        """One step: the vapour spreads, the rim receives, what is full freezes. False once the flake is done."""
        if self.done:
            return False
        if not self.dry:
            self._spread()
        self.steps += 1
        rim, spread = self.rim, self.vapour
        full: list[int] = []
        self.rim = []
        for i in rim:
            self.kept[i] += self.given + spread[i]
            spread[i] = 0
            (full if self.kept[i] >= ONE else self.rim).append(i)
        for i in full:
            self._freeze(i)
        return True

    def _spread(self) -> None:
        """Every cell keeps half of its vapour and gets a twelfth of each neighbour's; ice takes none."""
        v, w = self.vapour, self.width
        spread = v[:]
        for a, b in self.spans:
            spread[a:b] = [
                (6 * own + n1 + n2 + n3 + n4 + n5 + n6) // 12
                for own, n1, n2, n3, n4, n5, n6 in zip(
                    v[a:b],
                    v[a + 1 : b + 1],
                    v[a - 1 : b - 1],
                    v[a + w : b + w],
                    v[a - w : b - w],
                    v[a + w - 1 : b + w - 1],
                    v[a - w + 1 : b - w + 1],
                    strict=True,
                )
            ]
        for i, kind in enumerate(self.kind):
            if kind == _ICE:
                spread[i] = 0
        self.vapour = spread

    def grow(self, steps: int) -> None:
        """So many steps, or as many as there is room for."""
        if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= 1_000_000:
            raise ValueError("naught to a million steps at a time")
        for _ in range(steps):
            if not self.step():
                return

    def _out(self, q: int, r: int) -> int:
        """How many times ``(q, r)`` out from the middle the last ice on that line stands."""
        far = 0
        for n in range(1, self.furthest // max(abs(q), abs(r), abs(q + r)) + 1):
            far = n if self.kind[self.at(n * q, n * r)] == _ICE else far
        return far

    def look(self) -> Look:
        turned = 0
        for i, kind in enumerate(self.kind):
            if kind != _ICE:
                continue
            q, r = self.place(i)
            same = 0
            for _ in range(6):
                q, r = -r, q + r
                same += self.kind[self.at(q, r)] == _ICE
            turned += same == 6
        between = [(a[0] + b[0], a[1] + b[1]) for a, b in zip(_SIX, _SIX[1:] + _SIX[:1], strict=True)]
        return Look(
            steps=self.steps,
            ice=self.ice,
            arms=tuple(self._out(q, r) for q, r in _SIX),
            # From one cell of such a line to the next it is √3 cells.
            hollows=tuple(math.sqrt(3) * self._out(q, r) for q, r in between),
            alike_pct=100 * turned / self.ice,
        )


def uptake(side: int = PLATE) -> tuple[float, ...]:
    """What the cells along one side of a hexagonal plate of ice are given a step, from corner to
    corner, once the vapour about the plate no longer changes, as shares of what the air far off
    holds. ``side`` is how far the plate's corner stands from its middle.

    The vapour then is in every cell the mean of its six neighbours', naught at the plate's rim
    and full at ``PLATE_AIR`` cells; solved by over-relaxation. A cell of the rim is given a
    twelfth of what each neighbour holds."""
    if isinstance(side, bool) or not isinstance(side, int) or not 1 <= side <= PLATE_AIR // 2:
        raise ValueError(f"the plate reaches 1 to {PLATE_AIR // 2} cells")
    half = PLATE_AIR * 7 // 6 + 2
    w = 2 * half + 1
    middle = half * (w + 1)
    u = [1.0] * (w * w)
    free: list[int] = []
    for r in range(1 - half, half):
        for q in range(1 - half, half):
            i = middle + q + r * w
            if max(abs(q), abs(r), abs(q + r)) <= side + 1:
                u[i] = 0.0
            elif q * q + q * r + r * r < PLATE_AIR * PLATE_AIR:
                free.append(i)

    def about(i: int) -> float:
        return u[i + 1] + u[i - 1] + u[i + w] + u[i - w] + u[i + w - 1] + u[i - w + 1]

    _relax(u, free, about)
    n = side + 1
    # From the corner (n, 0) to the corner (0, n).
    return tuple(about(middle + (n - k) + k * w) / 12 for k in range(n + 1))


def _relax(u: list[float], free: list[int], about: Callable[[int], float]) -> None:
    """Sweeps the cells until none moves by more than rounding, or gives up."""
    for _ in range(_SWEEPS):
        most = 0.0
        for i in free:
            change = about(i) / 6 - u[i]
            u[i] += _PULL * change
            most = max(most, abs(change))
        if most < 1e-13:
            return
    raise ValueError("the vapour does not settle")
