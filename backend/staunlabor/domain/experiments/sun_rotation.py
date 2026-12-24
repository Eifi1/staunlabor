"""The sun that laps itself: spots carried round by a sun that turns fastest at its equator.

The page is ``sunspots``. Two spots start in the middle of the sun's disc, one on the equator, one at the reader's
latitude. Day by day they wander to the edge, round the back and in again, and the higher one falls behind.

**The turning** (:func:`star_rate`). ``ω = A − B·sin²φ``, degrees a day against the stars. ``A`` and ``B`` are R. Howard,
P. I. Gilman and P. A. Gilman's (*Astrophysical Journal* 283 (1984) 373) for all spots on Mount Wilson's plates,
14.522 ± 0.004 and 2.840 ± 0.043, as E. J. Lößnitz and others list them (*Astronomy & Astrophysics* 703 (2025) A187,
arXiv:2508.08196, table A.1). That paper says where such a law holds: on the belt where there are spots, not nearer the
poles. The page's slider ends at 40°; the engine goes to :data:`HIGHEST_DEG`, because H. W. Babcock carried the same
kind of law to 55° to say how far the sun winds up a line on it, and one check does so after him.

**From the earth** (:func:`seen_rate`). The earth goes round the sun the same way as the sun turns, so a spot needs longer
to come back into the middle for us than against the stars: the earth's mean rate goes off.

**On the disc** (:func:`place`). The sun as a ball seen from far away with its axis upright: a spot stands
``cos φ·sin λ`` to the side and ``sin φ`` up, in radii, so equal turns make ever shorter steps towards the edge.

**What it leaves out.** The axis' tilt (7.25° against the earth's orbit), which bends the spots' ways over the disc
for most of the year. The earth's uneven speed. That spots drift of their own, that old ones turn a little slower than young
ones, and that they fade after days to months: the page's two last as long as the reader likes. The inside of the sun, which
turns otherwise, and why the equator is the fastest.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The spots' law, degrees a day against the stars: at the equator, and what a latitude's squared sine takes off.
EQUATOR_DEG = 14.522
SLOWER_DEG = 2.840
#: The earth's way round the sun, days, against the stars.
YEAR_DAYS = 365.256
#: The highest latitude the engine takes, degrees, and the last day it counts.
HIGHEST_DEG = 60.0
LAST_DAY = 600.0
#: The page's start: a little more than one round of the equator's spot.
START_DAY = 27.0


@dataclass(frozen=True)
class Watch:
    #: φ: how far from the equator the second spot stands, degrees; north or south is the same.
    latitude_deg: float = 30.0
    #: Days since both spots stood in the middle.
    day: float = START_DAY
    #: "earth": seen from the moving earth; "stars": from a place that stands still among the stars.
    seen_from: str = "earth"

    def __post_init__(self) -> None:
        _latitude(self.latitude_deg)
        _day(self.day)
        if self.seen_from not in ("earth", "stars"):
            raise ValueError("the sun is seen from the earth or from the stars")


def _latitude(latitude_deg: float) -> None:
    if not (math.isfinite(latitude_deg) and 0 <= latitude_deg <= HIGHEST_DEG):
        raise ValueError(f"a spot stands 0 to {HIGHEST_DEG:g} degrees from the equator")


def _day(day: float) -> None:
    if not (math.isfinite(day) and 0 <= day <= LAST_DAY):
        raise ValueError(f"the page counts 0 to {LAST_DAY:g} days")


def gained(latitude_deg: float) -> float:
    """``B·sin²φ``: how many degrees the equator gains on this latitude in a day, seen from anywhere."""
    _latitude(latitude_deg)
    return SLOWER_DEG * math.sin(math.radians(latitude_deg)) ** 2


def star_rate(latitude_deg: float) -> float:
    """``ω = A − B·sin²φ``: degrees a day against the stars."""
    return EQUATOR_DEG - gained(latitude_deg)


def seen_rate(star_deg: float) -> float:
    """``ω − 360°/year``: a rate against the stars as the moving earth sees it."""
    return star_deg - 360 / YEAR_DAYS


def rate(latitude_deg: float, seen_from: str) -> float:
    """How many degrees a day a spot turns for the one who looks."""
    star = star_rate(latitude_deg)
    return seen_rate(star) if seen_from == "earth" else star


def place(latitude_deg: float, turned_deg: float) -> tuple[float, float, float]:
    """Where a spot stands that has turned so far from the middle, in the sun's radii: to the right, up, and towards
    the one who looks; the last is negative while it is behind."""
    up, round_ = math.radians(latitude_deg), math.radians(turned_deg)
    return (math.cos(up) * math.sin(round_), math.sin(up), math.cos(up) * math.cos(round_))


@dataclass(frozen=True)
class SunspotsFigures:
    #: One round of the equator's spot and of the other, days, for the one who looks.
    equator_days: float
    spot_days: float
    #: The other's rate, degrees a day.
    spot_rate: float
    #: How far the other is behind now, degrees: in all, its whole laps, and the rest.
    lag_deg: float
    laps: int
    rest_deg: float
    #: After how many days the equator's spot has gained a whole lap; None beside it on the equator.
    lap_days: float | None
    #: The day the equator's spot is next in the middle; None after the last one counted.
    next_day: float | None


def figures(w: Watch) -> SunspotsFigures:
    """The page's numbers for ``w``."""
    first, other = rate(0.0, w.seen_from), rate(w.latitude_deg, w.seen_from)
    apart = gained(w.latitude_deg)
    lag = apart * w.day
    laps = math.floor(lag / 360)
    equator_days = 360 / first
    # A day that is a whole round by a hair less counts as that round.
    upcoming = (math.floor(w.day / equator_days + 1e-9) + 1) * equator_days
    return SunspotsFigures(
        equator_days=equator_days,
        spot_days=360 / other,
        spot_rate=other,
        lag_deg=lag,
        laps=laps,
        rest_deg=lag - 360 * laps,
        lap_days=360 / apart if apart > 0 else None,
        next_day=upcoming if upcoming <= LAST_DAY else None,
    )
