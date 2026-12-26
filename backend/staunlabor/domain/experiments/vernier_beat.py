"""Two indicators that fall in step and out again (the page ``blinkers``), and the slide of a caliper that does the same.

Two cars wait at a light, their indicators flashing, each at its own steady period ``a`` and ``b``; neither knows of the other.
From flash to flash the quicker one gains ``|b − a|``. Once it has gained a whole round, the two are together again, after

    T = 1/|1/a − 1/b| = a·b/|b − a|,

the beat of two tones (Wikipedia, "Beat (acoustics)": "f_beat = f1 − f2") and the synodic period of two planets (Wikipedia,
"Orbital period": "1/T_syn = 1/T1 − 1/T2"). In that time the first flashes ``b/|b − a|`` times, the second ``a/|b − a|`` times,
which is one less or one more: the periods 0.72 s and 0.80 s stand as 9 to 10, so ten flashes of the one meet nine of the other.

That is a vernier laid out in time. On a caliper's slide ten marks cover nine millimetres (Wikipedia, "Vernier scale"), so each
mark is a tenth short, and the one that meets a mark of the rule tells the tenths (:func:`vernier`).

**The rates**: UN Regulation No. 48, 6.5.9: "flashing 90 ± 30 times per minute", so a period of 0.5 to 1 s. **Assumed**: a lamp
is lit for the first half of its round, and both have been flashing since long before the clock starts.

Left out: that a real flasher's period wanders a little (with it the meetings come unevenly), and how a filament glows up and dies
away. How well an eye tells "together" from "nearly together" is not modelled: the drawing says how far apart they are.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A flash's period, s: 120 to 60 a minute; how much later the second's round begins, s; the clock, s.
PERIOD_S = (0.5, 1.0)
LATE_S = (0.0, 1.0)
CLOCK_S = (0.0, 60.0)
#: The part of its round a lamp is lit (assumed).
LIT = 0.5
#: A place on the caliper, mm, and one mark of its slide: ten of them on nine millimetres.
LENGTH_MM = (0.0, 3.0)
SLIDE_MM = 0.9
#: What a rounded product may miss a whole number by.
_NEAR = 1e-9


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(value) and bounds[0] <= value <= bounds[1]


@dataclass(frozen=True)
class Pair:
    """The page's start: the first and the second indicator's period, and how much later the second's round begins."""

    first_s: float = 0.72
    second_s: float = 0.8
    late_s: float = 0.0

    def __post_init__(self) -> None:
        if not (_within(self.first_s, PERIOD_S) and _within(self.second_s, PERIOD_S)):
            raise ValueError("an indicator flashes every 0.5 to 1 s")
        if not _within(self.late_s, LATE_S):
            raise ValueError("the second begins 0 to 1 s later")


@dataclass(frozen=True)
class BlinkersFigures:
    #: Flashes a minute.
    first_per_min: float
    second_per_min: float
    #: What the quicker one gains with each flash, ms.
    gain_ms: float
    #: From one meeting to the next, and the flashes of each in that time; none if both are equally quick.
    meet_s: float | None
    first_flashes: float | None
    second_flashes: float | None
    #: The moments on the clock at which they are exactly in step.
    meetings_s: tuple[float, ...]


def _meetings(pair: Pair) -> tuple[float, ...]:
    """Where the first's lead ``late/b + (1/a − 1/b)·t`` is a whole number of rounds."""
    gain = 1 / pair.first_s - 1 / pair.second_s
    if gain == 0:
        return ()
    lead = pair.late_s / pair.second_s
    way = 1 if gain > 0 else -1
    rounds = way * math.ceil(way * lead - _NEAR)
    found: list[float] = []
    while (at := max(0.0, (rounds - lead) / gain)) <= CLOCK_S[1] + _NEAR:
        found.append(at)
        rounds += way
    return tuple(found)


def figures(pair: Pair) -> BlinkersFigures:
    """The page's numbers for ``pair``."""
    a, b = pair.first_s, pair.second_s
    apart = abs(b - a)
    return BlinkersFigures(
        first_per_min=60 / a,
        second_per_min=60 / b,
        gain_ms=1000 * apart,
        meet_s=a * b / apart if apart else None,
        first_flashes=b / apart if apart else None,
        second_flashes=a / apart if apart else None,
        meetings_s=_meetings(pair),
    )


@dataclass(frozen=True)
class Moment:
    first_lit: bool
    second_lit: bool
    #: How far apart the two are, in rounds: 0 in step, 0.5 by turns; and whether it is growing.
    apart: float
    parting: bool


def _lit(rounds: float) -> bool:
    turned = rounds + _NEAR
    return turned - math.floor(turned) < LIT


def moment(pair: Pair, at_s: float) -> Moment:
    """The two lamps ``at_s`` on the clock."""
    if not _within(at_s, CLOCK_S):
        raise ValueError("the clock runs from 0 to 60 s")
    first, second = at_s / pair.first_s, (at_s - pair.late_s) / pair.second_s
    lead = first - second + _NEAR
    lead = max(0.0, lead - math.floor(lead) - _NEAR)
    ahead = lead < 0.5
    return Moment(
        first_lit=_lit(first),
        second_lit=_lit(second),
        apart=min(lead, 1 - lead),
        parting=ahead if pair.first_s <= pair.second_s else not ahead,
    )


@dataclass(frozen=True)
class Reading:
    """A caliper's: the mark of the slide that meets a mark of the rule best, by how much it misses it, and what is read."""

    mark: int
    miss_mm: float
    read_mm: float


def vernier(length_mm: float) -> Reading:
    """The slide's nought stands at ``length_mm`` on the rule; its mark ``n`` stands ``n`` tenths short of a whole millimetre
    further on, so mark ``n`` meets the rule when the length is ``n`` tenths over a whole one."""
    if not _within(length_mm, LENGTH_MM):
        raise ValueError("the caliper is open 0 to 3 mm")
    whole = math.floor(length_mm + _NEAR)
    mark = math.floor((length_mm - whole) / (1 - SLIDE_MM) + 0.5 + _NEAR)
    place = length_mm + mark * SLIDE_MM
    return Reading(mark, abs(place - math.floor(place + 0.5)), whole + mark / 10)
