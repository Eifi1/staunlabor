"""The pendulum that always takes the same time (the page ``cycloidpendulum``): two equal pendulums on strings, one
let go far out and one close in, hung freely or between two curved cheeks.

**Why cheeks.** A pendulum on a free string takes longer for a wide swing (Wikipedia, "Pendulum (mechanics)", the exact
period by the elliptic integral). Huygens let the string lie against a curved plate on either side, so that it gets
shorter as it swings out. If the plates are cycloids whose rolling circle is half the string across, the bob runs on a
cycloid too and every swing takes the same time (*Horologium oscillatorium*, 1673; Wikipedia, "Cycloid", §Cycloidal
pendulum).

**One family** (derived here). The plates are cycloids from a circle of radius ``r = k·L/4``; ``k = 0`` is no plate at
all, ``k = 1`` Huygens' size. Where the free string stands at ``θ`` from the plumb line,

    free length      ρ = L·(1 − k·(1 − cos θ))
    way along the path  s = L·((1 − k)·θ + k·sin θ)
    motion           s'' = −g·sin θ

``k = 1`` gives ``s = L·sin θ`` and ``s'' = −(g/L)·s``: the pull back grows exactly with the way, a harmonic
oscillation, ``sin θ = sin θ₀·cos(√(g/L)·t)``. ``k = 0`` is the ordinary pendulum.

**Solved.** The period from the energy, one smooth integral after ``sin(θ/2) = sin(θ₀/2)·sin u`` (:func:`period_s`), by
the midpoint rule, which on a whole period of a smooth function settles to the last places at once. The place at a
moment (:func:`angle_deg`): the time folded into the first quarter of a swing, then classical Runge–Kutta.

**A clock** set right for the smallest swing is off by ``86 400·(T₀/T − 1)`` seconds a day (:class:`Swing`).

**Left out:** air, friction and the drive; the string's weight, thickness, stiffness and stretch; the bob's size, which
turns with the string and so spoils the exactness a little; how well a string lies on its plate.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

DAY_S = 86_400.0
#: The strings, m; the cheeks' size, 1 being Huygens'; the two swings, degrees each side.
LENGTH_M = (0.25, 2.0)
CHEEKS = (0.0, 1.3)
WIDE_DEG = (4.0, 70.0)
NARROW_DEG = (1.0, 20.0)
#: How much smaller a swing is taken to have become for :attr:`Swing.sag_s_day`: by a tenth.
SAG = 0.9
#: The integral's places, and the steps to a place within a quarter of a swing.
PLACES = 64
STEPS = 200
#: Periods that differ by less than this share are one and the same: only rounding parts them.
SAME = 1e-12


@dataclass(frozen=True)
class Setup:
    #: L: both strings, from the point they hang from to the bob's middle (assumed: a beat of about a second).
    length_m: float = 1.0
    #: k: the cheeks' size, 0 none, 1 Huygens'.
    cheeks: float = 0.0
    #: θ₀ of the wide swing: half the 100° of the clocks before the anchor escapement (Wikipedia, "Pendulum").
    wide_deg: float = 50.0
    #: θ₀ of the narrow swing (assumed).
    narrow_deg: float = 10.0

    def __post_init__(self) -> None:
        _between(self.length_m, LENGTH_M, "the strings are 0.25 to 2 m long")
        _between(self.cheeks, CHEEKS, "the cheeks are 0 to 1.3 times Huygens' size")
        _between(self.wide_deg, WIDE_DEG, "the wide swing is 4 to 70 degrees each side")
        _between(self.narrow_deg, NARROW_DEG, "the narrow swing is 1 to 20 degrees each side")
        if self.narrow_deg > self.wide_deg:
            raise ValueError("the narrow swing is not wider than the wide one")


@dataclass(frozen=True)
class Place:
    """The string at an angle, m from the point it hangs from, ``x`` to the side and ``y`` down: where it leaves the
    cheek, and the bob."""

    touch_x: float
    touch_y: float
    bob_x: float
    bob_y: float


@dataclass(frozen=True)
class Swing:
    period_s: float
    #: What a clock set right for the smallest swing gains a day (loses below naught).
    rate_s_day: float
    #: How much faster it goes a day once the swing has become a tenth smaller.
    sag_s_day: float
    #: The string still free at the turning point, and how far to the side it leaves the cheek there.
    free_m: float
    touch_x_m: float


@dataclass(frozen=True)
class CycloidpendulumFigures:
    wide: Swing
    narrow: Swing
    #: How many swings the wide pendulum is behind the narrow one (ahead below naught).
    behind: float
    #: When the two swing against each other for the first time; None if they never part.
    opposed_s: float | None


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _start(start_deg: float) -> None:
    if not (math.isfinite(start_deg) and 0 < start_deg <= WIDE_DEG[1]):
        raise ValueError("a swing is more than naught and at most 70 degrees each side")


def place(setup: Setup, angle_deg: float) -> Place:
    """The string ``angle_deg`` from the plumb line: the cheek ``r·(2θ − sin 2θ), r·(1 − cos 2θ)``, then straight on."""
    theta = math.radians(angle_deg)
    side, out = math.copysign(1.0, theta), abs(theta)
    r = setup.cheeks * setup.length_m / 4
    free = setup.length_m * (1 - setup.cheeks * (1 - math.cos(out)))
    x, y = r * (2 * out - math.sin(2 * out)), r * (1 - math.cos(2 * out))
    return Place(
        touch_x=side * x,
        touch_y=y,
        bob_x=side * (x + free * math.sin(out)),
        bob_y=y + free * math.cos(out),
    )


def period_s(setup: Setup, start_deg: float) -> float:
    """The time of one whole swing, out and back, let go at ``start_deg``."""
    _start(start_deg)
    k, half = setup.cheeks, math.sin(math.radians(start_deg) / 2)
    turn = 1 - 2 * half * half
    total = 0.0
    for i in range(PLACES):
        at = half * math.sin((i + 0.5) * math.pi / (2 * PLACES))
        cos = 1 - 2 * at * at
        total += (1 - k * (1 - cos)) / math.sqrt((1 - at * at) * (1 - k + k * (cos + turn) / 2))
    return 2 * math.pi * math.sqrt(setup.length_m / G) * total / PLACES


def rate_s_day(setup: Setup, start_deg: float) -> float:
    """``86 400·(T₀/T − 1)``: what a clock set right for the smallest swing gains a day at this one."""
    ratio = 2 * math.pi * math.sqrt(setup.length_m / G) / period_s(setup, start_deg)
    return 0.0 if abs(ratio - 1) < SAME else DAY_S * (ratio - 1)


def angle_deg(setup: Setup, start_deg: float, seconds: float) -> float:
    """Where the free string stands ``seconds`` after it was let go at rest at ``start_deg``."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    period = period_s(setup, start_deg)
    # The second half of a swing is the first one run back, the second quarter the first one on the other side.
    into = math.fmod(seconds, period)
    into = min(into, period - into)
    side = 1.0 if into <= period / 4 else -1.0
    into = min(into, period / 2 - into)
    k, pull = setup.cheeks, G / setup.length_m

    def slope(_t: float, s: tuple[float, ...]) -> tuple[float, ...]:
        # ρ·θ'' = −(g/L)·sin θ − ρ'·θ'², with ρ' = −k·sin θ, lengths in L.
        sin = math.sin(s[0])
        return s[1], sin * (k * s[1] * s[1] - pull) / (1 - k * (1 - math.cos(s[0])))

    state: tuple[float, ...] = (math.radians(start_deg), 0.0)
    for _ in range(STEPS):
        state = rk4(slope, 0.0, state, into / STEPS)
    return side * math.degrees(state[0])


def _swing(setup: Setup, start_deg: float) -> Swing:
    rate = rate_s_day(setup, start_deg)
    return Swing(
        period_s=period_s(setup, start_deg),
        rate_s_day=rate,
        sag_s_day=rate_s_day(setup, SAG * start_deg) - rate,
        free_m=setup.length_m * (1 - setup.cheeks * (1 - math.cos(math.radians(start_deg)))),
        touch_x_m=place(setup, start_deg).touch_x,
    )


def figures(setup: Setup, seconds: float) -> CycloidpendulumFigures:
    """The page's numbers, ``seconds`` after both pendulums were let go together."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    wide, narrow = _swing(setup, setup.wide_deg), _swing(setup, setup.narrow_deg)
    each_s = 1 / narrow.period_s - 1 / wide.period_s
    apart = abs(wide.period_s / narrow.period_s - 1) >= SAME
    return CycloidpendulumFigures(
        wide=wide,
        narrow=narrow,
        behind=seconds * each_s if apart else 0.0,
        opposed_s=0.5 / abs(each_s) if apart else None,
    )
