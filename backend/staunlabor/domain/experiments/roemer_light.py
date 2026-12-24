"""The moon that comes late (the page ``romer``): the eclipses of Jupiter's moon Io, seen
later the further away the earth is, and the speed of light that Ole Rømer's method gives.

Once a round Io goes through Jupiter's shadow. That is a clock which anyone with a telescope
can read, and it runs late while the earth moves away from Jupiter: the light has further to
come. Rømer added the lateness up over many eclipses and concluded in 1676 that light takes
about 22 minutes across the earth's orbit (Wikipedia, "Rømer's determination of the speed of
light"; L. Bobis and J. Lequeux, *J. Astron. Hist. Herit.* 11 (2008) 97).

**The clock** (:func:`interval_days`). Io goes round in 42.459 hours (Wikipedia, "Io (moon)"),
but the shadow it meets turns with Jupiter about the sun, once in 4332.59 days: from eclipse
to eclipse ``1/T = 1/T_Io − 1/T_J``, 42.4763 hours, a minute more than a round.

**The way** (:func:`extra_way_m`). Earth and Jupiter on circles in one plane, seen turning with
Jupiter: the earth is back between sun and Jupiter after the synodic 398.88 days, so on day ``d``
the angle at the sun is ``φ = 2π·d/398.88`` and the distance ``D² = R² + a² − 2·R·a·cos φ``. The
timetable begins at opposition, when the earth is nearest, ``a − R``; the extra way is ``D − (a − R)``
and at most ``2R``, the diameter of the earth's orbit.

**The lateness** (:func:`late_s`) is the extra way over the speed of light. A reader's timetable
allows for light that takes ``minutes`` across the diameter; what is left over, ``miss``, is his
error, and ``2R`` over his minutes the speed of light he has measured.

**What can be seen** (:func:`visible`). Eclipses can be watched for about four months before and
about four after an opposition; around the conjunction Jupiter stands too close to the sun.

**What it leaves out.** That both orbits are ellipses, and Jupiter's speed with them; that Io,
pulled by Europa and Ganymede, does not keep quite even time; that sundial days are uneven; night
and clouds; that before an opposition one sees Io vanish and after it Io come back (the page
counts either against its own timetable); that Io's edge takes minutes to fade; how far the earth
moves while the light is on its way. Rømer had to reckon with most of these, the page has not.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The astronomical unit and the speed of light, both exact by definition.
AU_M = 149_597_870_700.0
LIGHT_M_S = 299_792_458.0
#: Jupiter's mean distance from the sun and its year (Wikipedia, "Jupiter").
JUPITER_M = 778.479e9
JUPITER_DAYS = 4332.59
#: From one opposition of Jupiter to the next (the same).
SYNODIC_DAYS = 398.88
#: Io's round, hours (Wikipedia, "Io (moon)").
IO_H = 42.459
#: How long before and after an opposition the eclipses can be watched: "about four months".
VISIBLE_DAYS = 120.0
#: Rømer's time for the diameter of the earth's orbit, and the most a reader can allow.
ROEMER_MINUTES = 22.0
MOST_MINUTES = 30.0


@dataclass(frozen=True)
class Setup:
    """The day after the opposition, and the minutes the timetable allows light for the
    diameter of the earth's orbit; naught is light that takes no time."""

    day: float = 0.0
    minutes: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.day) and 0 <= self.day <= SYNODIC_DAYS):
            raise ValueError(f"the day is 0 to {SYNODIC_DAYS:g}, from one opposition to the next")
        if not (math.isfinite(self.minutes) and 0 <= self.minutes <= MOST_MINUTES):
            raise ValueError(f"the timetable allows light 0 to {MOST_MINUTES:g} minutes")


def interval_days() -> float:
    """``1/T = 1/T_Io − 1/T_J``: from one of Io's eclipses to the next, days."""
    return 1 / (24 / IO_H - 1 / JUPITER_DAYS)


def extra_way_m(day: float) -> float:
    """``D − (a − R)``: how much further than at opposition the light has to come. Written as
    ``4·R·a·sin²(φ/2)/(D + a − R)``, the same without the difference of two nearly equal ways."""
    nearest = JUPITER_M - AU_M
    more = 4 * AU_M * JUPITER_M * math.sin(math.pi * day / SYNODIC_DAYS) ** 2
    return more / (math.sqrt(nearest * nearest + more) + nearest)


def late_s(day: float) -> float:
    """``(D − (a − R))/c``: how much later than by an even timetable an eclipse is seen."""
    return extra_way_m(day) / LIGHT_M_S


def allowed_s(day: float, minutes: float) -> float:
    """What a timetable allows on ``day`` if light takes ``minutes`` for the diameter ``2R``."""
    return 60 * minutes * extra_way_m(day) / (2 * AU_M)


def visible(day: float) -> bool:
    """Whether Jupiter stands far enough from the sun for its moons to be watched."""
    return day <= VISIBLE_DAYS or day >= SYNODIC_DAYS - VISIBLE_DAYS


@dataclass(frozen=True)
class RoemerFigures:
    #: How many of Io's eclipses there have been since the opposition.
    eclipses: int
    #: From one eclipse to the next: as it is at Jupiter, and as seen on this day.
    interval_h: float
    seen_h: float
    #: By how much the next eclipse is later still (earlier, if negative).
    gain_s: float
    extra_way_m: float
    late_s: float
    #: What the reader's timetable allows, and how much too late the eclipse comes by it.
    allowed_s: float
    miss_s: float
    #: The same on the last day of the four months, where it is largest among those seen.
    worst_s: float
    visible: bool
    #: What light takes across the earth's orbit, and the speed the reader's minutes give.
    crossing_s: float
    speed_m_s: float | None


def figures(setup: Setup) -> RoemerFigures:
    """The page's numbers for ``setup``."""
    day, minutes = setup.day, setup.minutes
    interval, late, allowed = interval_days(), late_s(day), allowed_s(day, minutes)
    gain = late_s(day + interval) - late
    return RoemerFigures(
        eclipses=math.floor(day / interval),
        interval_h=24 * interval,
        seen_h=24 * interval + gain / 3600,
        gain_s=gain,
        extra_way_m=extra_way_m(day),
        late_s=late,
        allowed_s=allowed,
        miss_s=late - allowed,
        worst_s=late_s(VISIBLE_DAYS) - allowed_s(VISIBLE_DAYS, minutes),
        visible=visible(day),
        crossing_s=2 * AU_M / LIGHT_M_S,
        speed_m_s=2 * AU_M / (60 * minutes) if minutes > 0 else None,
    )
