"""The pop in the ear (the page ``earpop``): the air shut in behind the eardrum while a cable car goes up a mountain and down again.

**The air outside** (:func:`outside_hpa`). The barometric formula of the U.S. Standard Atmosphere (1976) for its lowest layer, as
Wikipedia's "Barometric formula" gives it. The car climbs and sinks at one steady speed.

**The middle ear** (:func:`moment`). A small room of air behind the eardrum, joined to the throat by the Eustachian tube, which is
shut most of the time. As long as it is, the room keeps the pressure it had. On the way up the air outside gets thinner; once the
room holds ``opening_hpa`` more than the outside, the tube is pushed open, air leaves until ``CLOSING_HPA`` is left, and it shuts
again: the pop. So the pops lie evenly in pressure, ``opening_hpa - CLOSING_HPA`` apart, and any number of them is reckoned at once,
no step taken. On the way down the room holds less than the outside, and that difference does not open the tube: "during descent, the
pilot must periodically open the eustachian tube" (FAA, Aeronautical Information Manual, 8-1-2). Swallowing opens it either way; here
it evens the pressures out entirely.

**The numbers.** The opening pressure: 2.60, 2.72 and 2.63 kPa on average in three sessions with 20 healthy people in a pressure
chamber, each with a standard deviation of some 0.9 kPa (Peters et al. 2023, Table 1); the page takes 26 hPa. The closing pressure:
9.1 hPa, with a deviation of 7.7, in 39 people whose tubes opened at 30.2 on average (Meyer et al. 2013; its abstract was read). The
eardrum: 58.84 mm², with a deviation of 22 (Beger et al. 2021, ten adults; its abstract was read).

**What it leaves out.** The eardrum bulges and so makes a little room for the air; gas passes slowly through the lining of the middle
ear; a tube opens only in part at times, and at another pressure each time; on a fast way down the difference can grow until it holds
the tube shut. How much duller things sound is not reckoned.
"""

from __future__ import annotations

import math
from collections.abc import Iterable
from dataclasses import dataclass

#: The standard atmosphere's lowest layer: hPa and K at the sea, K a metre, and its power.
SEA_HPA, SEA_K, LAPSE_K_M = 1013.25, 288.15, 0.0065
POWER = 9.80665 * 28.9644 / (8314.32 * LAPSE_K_M)
G0 = 9.80665

#: What is left of the difference as the tube shuts again, hPa, and the eardrum, m².
CLOSING_HPA = 9.1
DRUM_M2 = 58.84e-6

#: What the sliders reach: the valley and the climb, m, the minutes each way, the opening pressure, hPa.
VALLEY_M = (0.0, 3000.0)
RISE_M = (50.0, 2500.0)
MINUTES = (1.0, 60.0)
OPENING_HPA = (12.0, 60.0)
SWALLOW = ("never", "minute")


@dataclass(frozen=True)
class Ride:
    #: The old Säntis cable car (until 2026), rounded: from 1350 m up by 1120 m in ten minutes, and down again at once.
    valley_m: float = 1350.0
    rise_m: float = 1120.0
    minutes: float = 10.0
    #: How much more the middle ear has to hold for the tube to open by itself.
    opening_hpa: float = 26.0
    #: Whether the passenger swallows at every full minute.
    swallow: str = "never"

    def __post_init__(self) -> None:
        if not VALLEY_M[0] <= self.valley_m <= VALLEY_M[1]:
            raise ValueError("the valley lies 0 to 3000 m up")
        if not RISE_M[0] <= self.rise_m <= RISE_M[1]:
            raise ValueError("the climb is 50 to 2500 m")
        if not MINUTES[0] <= self.minutes <= MINUTES[1]:
            raise ValueError("one way takes 1 to 60 minutes")
        if not OPENING_HPA[0] <= self.opening_hpa <= OPENING_HPA[1]:
            raise ValueError("the tube opens at 12 to 60 hPa")
        if self.swallow not in SWALLOW:
            raise ValueError("the passenger swallows never or every minute")


def outside_hpa(height_m: float) -> float:
    """``p = p₀·(1 − L·h/T₀)^(g·M/(R·L))``: the air's pressure at a height."""
    return SEA_HPA * (1 - LAPSE_K_M * height_m / SEA_K) ** POWER


def _height_m(hpa: float) -> float:
    """The height with that pressure: the same formula turned round."""
    return SEA_K / LAPSE_K_M * (1 - (hpa / SEA_HPA) ** (1 / POWER))


def _place_m(ride: Ride, minute: float) -> float:
    """The car's height: up for ``ride.minutes``, then down as long."""
    return ride.valley_m + ride.rise_m * (1 - abs(minute / ride.minutes - 1))


def _air_hpa(ride: Ride, minute: float) -> float:
    return outside_hpa(_place_m(ride, minute))


def _push_n(difference_hpa: float) -> float:
    """``F = Δp·A``: the push of a difference in pressure on the eardrum."""
    return 100 * abs(difference_hpa) * DRUM_M2


def _pops(ride: Ride, held_hpa: float, since: float, until: float) -> int:
    """How often the tube opens by itself between two moments without a swallow: the thinnest air on the way decides."""
    thinnest = _air_hpa(ride, min(max(ride.minutes, since), until))
    over = held_hpa - ride.opening_hpa - thinnest
    return 0 if over < 0 else math.floor(over / (ride.opening_hpa - CLOSING_HPA)) + 1


def _own_swallows(ride: Ride, minute: float) -> list[float]:
    return [float(k) for k in range(1, math.floor(minute) + 1)] if ride.swallow == "minute" else []


@dataclass(frozen=True)
class Moment:
    height_m: float
    #: The air outside and in the middle ear, and how much more the ear holds.
    outside_hpa: float
    held_hpa: float
    difference_hpa: float
    #: The mass whose weight pushes as hard on the eardrum, g.
    grams: float
    #: How often the tube has opened by itself, and whether it has since the last swallow.
    pops: int
    popped: bool


def moment(ride: Ride, minute: float, swallows: Iterable[float] = ()) -> Moment:
    """The ear ``minute`` minutes after leaving the valley; ``swallows`` are the moments the passenger swallowed besides."""
    if not 0 <= minute <= 2 * ride.minutes:
        raise ValueError("the ride is there and back, no longer")
    held, since, pops = _air_hpa(ride, 0.0), 0.0, 0
    for stop in sorted({*_own_swallows(ride, minute), *(s for s in swallows if 0 <= s <= minute)}):
        pops += _pops(ride, held, since, stop)
        held, since = _air_hpa(ride, stop), stop
    last = _pops(ride, held, since, minute)
    held -= last * (ride.opening_hpa - CLOSING_HPA)
    outside = _air_hpa(ride, minute)
    grams = 1000 * _push_n(held - outside) / G0
    return Moment(_place_m(ride, minute), outside, held, held - outside, grams, pops + last, last > 0)


@dataclass(frozen=True)
class EarpopFigures:
    #: The air in the valley and at the top.
    valley_hpa: float
    top_hpa: float
    #: How far up the first pop comes, ``None`` without one, and how many there are.
    first_m: float | None
    pops: int
    #: By how much the ear falls short of the outside at worst, naught if it never does.
    short_hpa: float
    #: The push on the eardrum as the tube opens, N.
    push_n: float


def figures(ride: Ride) -> EarpopFigures:
    """The page's numbers for one ride there and back."""
    end = 2 * ride.minutes
    held, since, pops, short = _air_hpa(ride, 0.0), 0.0, 0, 0.0
    first: float | None = None
    for stop in [*(s for s in _own_swallows(ride, end) if s < end), end]:
        found = _pops(ride, held, since, stop)
        if found and first is None:
            first = _height_m(held - ride.opening_hpa) - ride.valley_m
        pops += found
        short = max(short, _air_hpa(ride, stop) - (held - found * (ride.opening_hpa - CLOSING_HPA)))
        held, since = _air_hpa(ride, stop), stop
    top = _air_hpa(ride, ride.minutes)
    return EarpopFigures(_air_hpa(ride, 0.0), top, first, pops, short, _push_n(ride.opening_hpa))
