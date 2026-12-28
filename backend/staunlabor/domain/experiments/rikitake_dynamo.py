"""North was once in the south (the page ``polereversal``): the sea floor that kept the earth's reversals, and a machine that reverses by itself.

**The sea floor.** At a ridge two plates part, new rock wells up between them and keeps the direction the field has as it cools. The ages of the
reversals are the 2020 estimates in Wikipedia's "Geomagnetic reversal" (``BASES_MA``), of the last ``SPAN_MYR`` million years. Both sides drift
evenly, each at half the spreading rate, so rock found ``d`` from the ridge is ``d / (rate / 2)`` old.

**The machine.** Rikitake's two discs (Proc. Camb. Phil. Soc. 54, 89, 1958), as Danca and Codreanu write them (arXiv:1102.2164): two alike discs
turn, each in the field of the other's current, both driven by the same torque. In reduced units, the resistance set to 1::

    x' = y·z − x,   y' = x·(z − p) − y,   z' = 1 − x·y

``x`` and ``y`` are the currents, ``z`` is the first disc's speed, ``p`` how much slower the second one turns, which never changes. Change the signs
of both currents and the equations stay the same: nothing in the machine prefers a direction. Solved with the classical Runge-Kutta method.

Left out: how long a reversal takes (thousands of years; the page's compass flips at once) and how weak the field is meanwhile, the short
excursions, ridges that spread unevenly or lopsidedly, the blur of real magnetic stripes; of the machine, its bearings' friction. The machine is no
model of the earth's core, and its time units are not years.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How long ago each stretch of one polarity began, in million years, from today's back; the first and every second one after it point north.
BASES_MA = (
    *(0.773, 1.008, 1.076, 1.189, 1.221, 1.775, 1.934, 2.120, 2.155, 2.610, 3.032, 3.116),
    *(3.207, 3.330, 3.596, 4.187, 4.300, 4.493, 4.631, 4.799, 4.896, 4.997, 5.235, 6.023),
)
#: How far back the page goes, million years: into the last stretch of the list.
SPAN_MYR = 6.0
#: The spreading rate, both sides together, mm a year; how far out the ship goes, km; by how much the second disc is slower.
RATE_MM = (10.0, 150.0)
SHIP_KM = (0.0, 450.0)
APART = (0.0, 8.0)

#: The machine's course: how long, in how fine steps, and every how many steps it is kept.
DURATION = 100.0
STEP = 0.005
KEEP = 10
#: Both currents and the first disc's speed at the start, and how much more current the second run starts with.
START = 1.0
NUDGE = 0.001
#: Two reversals further apart than this are not the same one.
APART_BY = 0.5


@dataclass(frozen=True)
class Setup:
    """How fast the ridge spreads, mm a year; how far from it the ship lies, km; and by how much the second disc turns more slowly."""

    rate_mm: float = 25.0
    ship_km: float = 30.0
    apart: float = 3.75

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("rate_mm", self.rate_mm, RATE_MM),
            ("ship_km", self.ship_km, SHIP_KM),
            ("apart", self.apart, APART),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Stripe:
    """Floor of one polarity, on one side: how far from the ridge it begins and ends, km, and whether it was made under today's polarity."""

    near_km: float
    far_km: float
    north: bool


@dataclass(frozen=True)
class Course:
    """The machine's run, kept every ``STEP * KEEP``: both currents and the first disc's speed; and when the first current changed its sign."""

    first: list[float]
    second: list[float]
    speed: list[float]
    flips: list[float]


@dataclass(frozen=True)
class Story:
    """What a run and its nudged twin come to: the reversals, the shortest and the longest time between two of them (naught if there are not
    two), when the twins' reversals part (naught: not in this run), and the current at which the machine could stand still."""

    flips: int
    shortest: float
    longest: float
    parted: float
    balance: float


def north(age_ma: float) -> bool:
    """Whether the compass pointed north so many million years ago."""
    if not 0 <= age_ma <= SPAN_MYR:
        raise ValueError(f"age_ma must be 0 to {SPAN_MYR:g}")
    return sum(base <= age_ma for base in BASES_MA) % 2 == 0


def turns(age_ma: float) -> int:
    """How often the compass had turned round by then, counted from the page's start."""
    return sum(age_ma < base < SPAN_MYR for base in BASES_MA)


def floor_age(s: Setup) -> float:
    """How old the floor under the ship is, million years: a millimetre a year is a kilometre in a million."""
    return s.ship_km / (s.rate_mm / 2)


def stripes(s: Setup, age_ma: float = 0.0) -> list[Stripe]:
    """The floor of one side as it lay so many million years ago, from the ridge outwards."""
    out: list[Stripe] = []
    began = age_ma
    for k, base in enumerate(BASES_MA):
        until = min(base, SPAN_MYR)
        if until <= began:
            continue
        out.append(Stripe((began - age_ma) * s.rate_mm / 2, (until - age_ma) * s.rate_mm / 2, k % 2 == 0))
        began = until
    return out


def _slope(x: float, y: float, z: float, p: float) -> tuple[float, float, float]:
    return y * z - x, x * (z - p) - y, 1 - x * y


def _course(p: float, x: float, y: float, z: float) -> Course:
    out = Course([x], [y], [z], [])
    h = STEP
    for k in range(1, round(DURATION / h) + 1):
        a = _slope(x, y, z, p)
        b = _slope(x + h / 2 * a[0], y + h / 2 * a[1], z + h / 2 * a[2], p)
        c = _slope(x + h / 2 * b[0], y + h / 2 * b[1], z + h / 2 * b[2], p)
        d = _slope(x + h * c[0], y + h * c[1], z + h * c[2], p)
        before = x
        x += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        y += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
        z += h / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
        if (before > 0) != (x > 0):
            out.flips.append((k - 1 + before / (before - x)) * h)
        if k % KEEP == 0:
            out.first.append(x)
            out.second.append(y)
            out.speed.append(z)
    return out


def course(s: Setup, nudged: bool = False) -> Course:
    """The machine from its start on; nudged, with a thousandth more current in the first disc."""
    return _course(s.apart, START + (NUDGE if nudged else 0.0), START, START)


def _parted(one: list[float], other: list[float]) -> float:
    """When the first reversal comes that the two runs do not share; one at the very end may lie just outside the other run and does not count."""
    for k in range(max(len(one), len(other))):
        pair = [flips[k] for flips in (one, other) if k < len(flips)]
        if len(pair) == 2 and abs(pair[0] - pair[1]) <= APART_BY:
            continue
        return min(pair) if min(pair) < DURATION - APART_BY else 0.0
    return 0.0


def story(s: Setup, run: Course, twin: Course) -> Story:
    """What the page's tiles and sentences say of a run and its nudged twin."""
    gaps = [after - before for before, after in zip(run.flips, run.flips[1:], strict=False)]
    balance = math.sqrt((s.apart + math.sqrt(s.apart * s.apart + 4)) / 2)
    return Story(
        len(run.flips), min(gaps, default=0.0), max(gaps, default=0.0), _parted(run.flips, twin.flips), balance
    )
