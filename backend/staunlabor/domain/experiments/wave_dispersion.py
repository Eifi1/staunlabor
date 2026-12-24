"""Long waves come first (the page ``swell``): of a storm far out at sea the long
swell reaches the beach days before the short, and how fast the waves grow shorter
tells how far off the storm was, and when.

**The waves** (:func:`length_m`, :func:`crest_ms`, :func:`group_ms`). Where the sea
is deeper than half a wavelength, ``ω² = g·k`` (Wikipedia, "Dispersion (water
waves)"): a crest runs at ``c = g·T/(2π)``, a set of waves and its energy at half
of that, ``c_g = g·T/(4π)``. So "the low frequencies are associated with the largest
group velocity and accordingly are the first to arrive at distant stations" (W. H.
Munk, G. R. Miller, F. E. Snodgrass, N. F. Barber, "Directional recording of swell
from distant storms", 1963, abstract).

**The storm** (:func:`arrival_d`, :func:`period_at`). It is one point, and it lets
waves of every period from ``SHORTEST_S`` to the reader's longest go at one moment.
Waves of the period ``T`` have come ``X = g·T·t/(4π)`` after the time ``t``; turned
round, the period at the beach is ``T = 4π·X/(g·t)``, and the waves a minute rise on
a straight line that starts at naught on the day of the storm.

**Back to the storm** (:func:`reckon`). Two periods read at the beach, each to a
tenth of a second, and the time between them give the line, and the line the
distance and the day ("the time rate of increase in the frequency of peaks
determines the distance and time of origin", ibid.). Both readings' rounding is
carried into the least and the most distance.

**A set close up** (:func:`level`). Two waves of slightly different length on top
of each other, the simplest set there is; exact for ``ω² = g·k``, no approximation.
At a fixed place ``n`` waves pass between two lulls, in a picture of the sea about
half as many stand there; every crest is born at the back and dies at the front.

**What it leaves out.** A real storm is hundreds of kilometres wide, lasts for days
and moves, so waves of one period come over many hours; the shortest and the longest
wave are chosen by the page, not by the wind. Heights are not told: waves spread over
the ocean and fade on the way, the short ones sooner. No currents, no islands, no
round earth, no local wind sea; and none of the last stretch, where the water is
shallower than half a wavelength and the waves slow down and break.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Gravity, m/s².
G = 9.81
DAY_S = 86_400.0
#: The shortest swell the page's storm sends, s. The page's own choice.
SHORTEST_S = 8.0
#: A period is read at the beach to one part of a second in so many.
TENTHS = 10

LEAST_KM = 500.0
MOST_KM = 15_000.0
MOST_DAYS = 60.0
LEAST_LONGEST_S = 12.0
MOST_LONGEST_S = 22.0
LEAST_GAP_H = 6.0
MOST_GAP_H = 96.0
LEAST_SET = 5.0
MOST_SET = 20.0

#: What stands at the beach: nothing yet, one reading, two, or the last swell gone by.
Stage = Literal["calm", "first", "both", "over"]


@dataclass(frozen=True)
class Setup:
    """A storm, the moment looked at, and the set looked at close up."""

    #: X: from the storm to the beach, km.
    distance_km: float = 5000.0
    #: t: days since the storm.
    days: float = 6.0
    #: The longest swell the storm sends, s from crest to crest.
    longest_s: float = 20.0
    #: Δt: how long before now the first reading was taken, hours.
    gap_h: float = 24.0
    #: T: the period of the set close up, s.
    period_s: float = 14.0
    #: n: how many of its waves pass the buoy between two lulls.
    set_waves: float = 12.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.distance_km) and LEAST_KM <= self.distance_km <= MOST_KM):
            raise ValueError(f"the storm is {LEAST_KM:g} to {MOST_KM:g} km away")
        if not (math.isfinite(self.days) and 0 <= self.days <= MOST_DAYS):
            raise ValueError(f"the days since the storm are naught to {MOST_DAYS:g}")
        if not (math.isfinite(self.longest_s) and LEAST_LONGEST_S <= self.longest_s <= MOST_LONGEST_S):
            raise ValueError(f"the longest swell has {LEAST_LONGEST_S:g} to {MOST_LONGEST_S:g} s")
        if not (math.isfinite(self.gap_h) and LEAST_GAP_H <= self.gap_h <= MOST_GAP_H):
            raise ValueError(f"the readings are {LEAST_GAP_H:g} to {MOST_GAP_H:g} hours apart")
        if not (math.isfinite(self.period_s) and SHORTEST_S <= self.period_s <= MOST_LONGEST_S):
            raise ValueError(f"a set's waves have {SHORTEST_S:g} to {MOST_LONGEST_S:g} s")
        if not (math.isfinite(self.set_waves) and LEAST_SET <= self.set_waves <= MOST_SET):
            raise ValueError(f"a set has {LEAST_SET:g} to {MOST_SET:g} waves")


def length_m(period_s: float) -> float:
    """``λ = g·T²/(2π)``: from crest to crest, m."""
    return G * period_s * period_s / (2 * math.pi)


def crest_ms(period_s: float) -> float:
    """``c = g·T/(2π)``: how fast a crest runs, m/s."""
    return G * period_s / (2 * math.pi)


def group_ms(period_s: float) -> float:
    """``c_g = g·T/(4π)``: how fast a set of waves and its energy get on, m/s."""
    return G * period_s / (4 * math.pi)


def arrival_d(distance_km: float, period_s: float) -> float:
    """``t = 4π·X/(g·T)``: when swell of one period comes, days after the storm."""
    return 1000 * distance_km / group_ms(period_s) / DAY_S


def period_at(distance_km: float, days: float) -> float:
    """``T = 4π·X/(g·t)``: which period comes ``days`` after the storm, s."""
    return 4 * math.pi * 1000 * distance_km / (G * days * DAY_S)


def read(period_s: float) -> float:
    """A period as a watch gives it, to a tenth of a second."""
    return math.floor(period_s * TENTHS + 0.5) / TENTHS


def storm_km(rise: float, gap_h: float) -> float:
    """``X = g·Δt/(4π·Δf)`` from how much the frequency rose, 1/s, in ``gap_h`` hours, km."""
    return G * 3600 * gap_h / (4 * math.pi * rise) / 1000


@dataclass(frozen=True)
class Reckoned:
    """What two readings at the beach say of the storm."""

    #: The two periods as read, s.
    early_s: float
    late_s: float
    #: The distance, and the least and the most the readings' rounding allows; None: no bound, km.
    km: float | None
    least_km: float
    most_km: float | None
    #: How many days before the later reading the storm was.
    days: float | None


def reckon(early_s: float, late_s: float, gap_h: float) -> Reckoned:
    """The storm's distance and day from two periods, read ``gap_h`` hours apart."""
    early, late, half = read(early_s), read(late_s), 0.5 / TENTHS
    apart = round((early - late) * TENTHS)
    rise = 1 / late - 1 / early
    return Reckoned(
        early_s=early,
        late_s=late,
        # Read alike, the two show no rise and so no distance.
        km=storm_km(rise, gap_h) if apart >= 1 else None,
        least_km=storm_km(1 / (late - half) - 1 / (early + half), gap_h),
        # A tenth apart, both can come from one period: the storm could be any distance off.
        most_km=storm_km(1 / (late + half) - 1 / (early - half), gap_h) if apart >= 2 else None,
        days=gap_h / 24 / late / rise if apart >= 1 else None,
    )


def _pair(s: Setup) -> tuple[float, float, float, float]:
    """The set's two waves as their mean and half their difference: ``ω``, ``δω``
    (1/s), ``k``, ``δk`` (1/m), both waves on ``ω² = g·k``."""
    omega = 2 * math.pi / s.period_s
    d_omega = omega / (2 * s.set_waves)
    long, short = (omega - d_omega) ** 2 / G, (omega + d_omega) ** 2 / G
    return omega, d_omega, (short + long) / 2, (short - long) / 2


def level(s: Setup, x_m: float, seconds: float) -> tuple[float, float]:
    """The water ``x_m`` along the way after ``seconds``, −1 to 1, and the set's
    outline there: ``cos(δk·x − δω·t)·cos(k·x − ω·t)`` and the first of the two."""
    omega, d_omega, k, d_k = _pair(s)
    outline = math.cos(d_k * x_m - d_omega * seconds)
    return outline * math.cos(k * x_m - omega * seconds), abs(outline)


def marked(s: Setup, seconds: float) -> tuple[float, float]:
    """How far the crest and the middle of the set that were together at the start have run, m."""
    omega, d_omega, k, d_k = _pair(s)
    return omega / k * seconds, d_omega / d_k * seconds


@dataclass(frozen=True)
class SwellFigures:
    #: When the longest and the shortest swell reach the beach, days after the storm.
    first_d: float
    last_d: float
    stage: Stage
    #: How far the longest and the shortest swell have come, km.
    front_km: float
    rear_km: float
    #: What reaches the beach now: seconds from crest to crest, and waves a minute.
    now_s: float | None
    a_minute: float | None
    #: The storm from the two readings, once there are two.
    reckoned: Reckoned | None
    #: The set close up: its waves' length, a crest's speed, the set's speed.
    length_m: float
    crest_ms: float
    set_ms: float
    #: From lull to lull, m, how many waves stand there, and how long it takes to pass, s.
    set_m: float
    waves_seen: float
    set_s: float
    #: How long a crest takes from the back of a set to its front, s.
    crest_life_s: float


def figures(s: Setup) -> SwellFigures:
    """The page's numbers for one setup."""
    first, last = arrival_d(s.distance_km, s.longest_s), arrival_d(s.distance_km, SHORTEST_S)
    before = s.days - s.gap_h / 24
    stage: Stage = "both"
    if s.days < first:
        stage = "calm"
    elif s.days > last:
        stage = "over"
    elif before < first:
        stage = "first"
    here = stage in ("first", "both")
    now = period_at(s.distance_km, s.days) if here else None
    omega, d_omega, k, d_k = _pair(s)
    set_m, set_ms = math.pi / d_k, d_omega / d_k
    return SwellFigures(
        first_d=first,
        last_d=last,
        stage=stage,
        front_km=group_ms(s.longest_s) * s.days * DAY_S / 1000,
        rear_km=group_ms(SHORTEST_S) * s.days * DAY_S / 1000,
        now_s=now,
        a_minute=60 / now if now else None,
        reckoned=reckon(period_at(s.distance_km, before), now, s.gap_h) if now and stage == "both" else None,
        length_m=length_m(s.period_s),
        crest_ms=crest_ms(s.period_s),
        set_ms=set_ms,
        set_m=set_m,
        waves_seen=set_m * k / (2 * math.pi),
        set_s=math.pi / d_omega,
        crest_life_s=set_m / (omega / k - set_ms),
    )
