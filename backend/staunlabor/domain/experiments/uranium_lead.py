"""A clock made of two clocks: uranium turning into lead twice over in one zircon crystal.

A zircon takes up uranium as it grows and hardly any lead, so the lead found in it later has
come from the uranium. There are two kinds of that, uranium-238 which ends as lead-206 and
uranium-235 which ends as lead-207, each at its own pace: two clocks started by the same
crystal. While nothing is lost they tell the same age. If lead has leaked out, they disagree,
and the disagreement tells of the loss.

**Two clocks** (:func:`grown`, :func:`clock_myr`). ``Pb/U = e^(λt) − 1`` for either pair, and
solved for the age ``t = ln(1 + Pb/U)/λ`` (Wikipedia, "Uranium-lead dating"). The decay
constants are Jaffey and others' of 1971, as the U.S. Geological Survey uses them.

**Lost lead** (:func:`ratios`). The model has one sudden loss: at one moment a share of all the
lead leaves, both kinds alike, and before and after it nothing does. Grains that lost
different shares then lie on a straight line through two points of the curve of agreeing
ages: the age of the crystal and the time since the loss (:func:`crossings`).

**The two leads alone** (:func:`lead_age_myr`). ``(²⁰⁷Pb/²⁰⁶Pb) = (e^(λ₅t) − 1)/(e^(λ₈t) − 1)/k``
with ``k`` uranium-238 atoms to one of uranium-235 today. A loss today leaves this ratio as it was.
With the slope of a line through meteorites in the ratio's place the same formula is
C. C. Patterson's of 1956 for the age of the earth (:func:`meteorite_age_myr`).

**Measured crystals** (:data:`SAMPLES`): the core of a zircon from the Jack Hills in Western
Australia, three spots (Valley and others 2015), and four portions of the College Hill
Granite Gneiss in Vermont (Aleinikoff and others 2011, USGS). The line is a plain least-squares one; the
geologists weigh every point by its error.

What it leaves out: lead that was there from the beginning, uranium gained or lost, slow or
repeated loss, new growth around an old core, the elements between uranium and lead, and
every error of measurement.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The decay constants of uranium-238 and uranium-235, in 10⁻⁶ a year, and 238 to 235 today.
RATE_238 = 1.55125e-4
RATE_235 = 9.8485e-4
TODAY = 137.88
#: Patterson's of 1956, in the same order.
PATTERSON = (1.537e-4, 9.72e-4, 137.8)
#: His five meteorites: lead-206 and lead-207, each to one lead-204.
METEORITES = (
    (50.28, 34.86),
    (19.27, 15.95),
    (19.48, 15.76),
    (9.55, 10.38),
    (9.46, 10.34),
)
#: Measured crystals: lead-207 to uranium-235 and lead-206 to uranium-238, spot by spot.
SAMPLES = {
    "jackhills": ((74.56638, 0.982581), (72.23412, 0.963222), (73.69274, 0.976284)),
    "vermont": ((2.271, 0.2014), (1.941, 0.1712), (2.280, 0.2017), (2.313, 0.2051)),
}
#: The sample whose points lie far enough apart for a line.
LINED = "vermont"
#: The other grains of the visitor's rock: the share of its lead each has lost.
GRAINS = (0.1, 0.3, 0.5, 0.7, 0.9)
#: The youngest and the oldest crystal taken, 10⁶ years; the oldest is as old as Patterson's meteorites.
YOUNGEST_MYR = 100.0
OLDEST_MYR = 4550.0
#: How far ages are searched for, into the future and the past, 10⁶ years.
SEARCHED_MYR = (-1000.0, 6000.0)


@dataclass(frozen=True)
class Setup:
    #: How long ago the crystal grew and the lead was lost, 10⁶ years.
    age_myr: float = 3000.0
    loss_myr: float = 1000.0
    #: The share of its lead it lost then, 0 to 1.
    lost: float = 0.5
    #: How long before today it is looked at, 10⁶ years.
    now_myr: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.age_myr) and YOUNGEST_MYR <= self.age_myr <= OLDEST_MYR):
            raise ValueError(f"the crystal is {YOUNGEST_MYR:g} to {OLDEST_MYR:g} million years old")
        if not (0 <= self.loss_myr <= self.age_myr and 0 <= self.now_myr <= self.age_myr):
            raise ValueError("the loss and the look fall between the crystal's birth and today")
        if not 0 <= self.lost <= 1:
            raise ValueError("a share of 0 to 1 of the lead is lost")


@dataclass(frozen=True)
class ZirconFigures:
    #: Lead-207 to uranium-235 and lead-206 to uranium-238, atom for atom.
    ratio_235: float
    ratio_238: float
    #: What each clock says, and what the two leads alone say, 10⁶ years.
    age_235_myr: float
    age_238_myr: float
    age_lead_myr: float
    #: The share of either uranium still there.
    left_235: float
    left_238: float
    #: Where the line through the grains crosses the curve of agreeing ages, 10⁶ years.
    older_myr: float | None
    younger_myr: float | None


def grown(rate: float, myr: float) -> float:
    """``e^(λt) − 1``: atoms of lead for each atom of uranium left, if none is lost."""
    return math.expm1(rate * myr)


def clock_myr(rate: float, ratio: float) -> float:
    """``ln(1 + Pb/U)/λ``: the age one clock says."""
    return math.log1p(ratio) / rate


def _halved(inside: float, outside: float, holds: Sequence[float]) -> float:
    """Where the curve's height over the line ``(slope, start)`` falls to nought, from ``inside``, where it is above."""
    for _ in range(70):
        middle = (inside + outside) / 2
        if _above(middle, holds) > 0:
            inside = middle
        else:
            outside = middle
    # A line through the corner crosses there, not a rounding error beside it.
    return 0.0 if abs(inside) < 1e-6 else inside


def _above(myr: float, line: Sequence[float]) -> float:
    slope, start = line
    return grown(RATE_238, myr) - start - slope * grown(RATE_235, myr)


def lead_age_myr(ratio: float, rate_238: float = RATE_238, rate_235: float = RATE_235, today: float = TODAY) -> float:
    """The age at which lead-207 to lead-206 is ``ratio``: it only grows with the age, so halving finds it."""
    young, old = 0.0, SEARCHED_MYR[1]
    for _ in range(70):
        middle = (young + old) / 2
        if grown(rate_235, middle) < ratio * today * grown(rate_238, middle):
            young = middle
        else:
            old = middle
    return young


def fitted(points: Sequence[tuple[float, float]]) -> tuple[float, float]:
    """The least-squares line through ``points``: its slope and its height at nought."""
    along = sum(x for x, _ in points) / len(points)
    up = sum(y for _, y in points) / len(points)
    slope = sum((x - along) * (y - up) for x, y in points) / sum((x - along) ** 2 for x, _ in points)
    return slope, up - slope * along


def crossings(points: Sequence[tuple[float, float]]) -> tuple[float, float] | None:
    """The two ages at which the grains' line meets the curve, the older first; none if it misses it."""
    line = fitted(points)
    if line[0] <= 0:
        return None
    # Between its two crossings the curve stands above the line, highest where both are equally steep.
    top = math.log(RATE_238 / (line[0] * RATE_235)) / (RATE_235 - RATE_238)
    future, past = SEARCHED_MYR
    if not (future < top < past and _above(top, line) > 0 > max(_above(future, line), _above(past, line))):
        return None
    return _halved(top, past, line), _halved(top, future, line)


def ratios(s: Setup, lost: float) -> tuple[float, float]:
    """Lead to uranium in a grain that lost this share: 207 to 235 and 206 to 238."""
    whole = s.age_myr - s.now_myr
    if s.now_myr > s.loss_myr:
        return grown(RATE_235, whole), grown(RATE_238, whole)
    since = s.loss_myr - s.now_myr

    def after(rate: float) -> float:
        return (1 - lost) * (grown(rate, whole) - grown(rate, since)) + grown(rate, since)

    return after(RATE_235), after(RATE_238)


def _read(point: tuple[float, float], myr: float | None, ends: tuple[float, float] | None) -> ZirconFigures:
    """Both clocks at ``point``; the uranium left after ``myr``, or after the age the two leads say."""
    ratio_235, ratio_238 = point
    lead = lead_age_myr(ratio_235 / ratio_238 / TODAY) if ratio_238 > 0 else 0.0
    passed = lead if myr is None else myr
    return ZirconFigures(
        ratio_235=ratio_235,
        ratio_238=ratio_238,
        age_235_myr=clock_myr(RATE_235, ratio_235),
        age_238_myr=clock_myr(RATE_238, ratio_238),
        age_lead_myr=lead,
        left_235=math.exp(-RATE_235 * passed),
        left_238=math.exp(-RATE_238 * passed),
        older_myr=ends[0] if ends else None,
        younger_myr=ends[1] if ends else None,
    )


def figures(s: Setup) -> ZirconFigures:
    """The visitor's crystal, and the line through the grains of its rock once they have lost lead."""
    # Lost at birth there was no lead to lose: the grains are one point, and no line.
    parted = s.now_myr <= s.loss_myr < s.age_myr
    ends = crossings([ratios(s, lost) for lost in GRAINS]) if parted else None
    return _read(ratios(s, s.lost), s.age_myr - s.now_myr, ends)


def sample(name: str, spot: int) -> ZirconFigures:
    """One spot of a measured crystal, and the line through all of them where they lie apart."""
    points = SAMPLES.get(name)
    if points is None or not 0 <= spot < len(points):
        raise ValueError(f"a measured spot of one of {', '.join(SAMPLES)}")
    return _read(points[spot], None, crossings(points) if name == LINED else None)


def mean_lead_age_myr(name: str) -> float:
    """What the two leads say on average over a sample's spots."""
    points = SAMPLES[name]
    return sum(sample(name, spot).age_lead_myr for spot in range(len(points))) / len(points)


def meteorite_age_myr() -> float:
    """Patterson's reckoning: his meteorites' line, its slope as the ratio of the two leads, his constants."""
    slope, _ = fitted(METEORITES)
    return lead_age_myr(slope, *PATTERSON)
