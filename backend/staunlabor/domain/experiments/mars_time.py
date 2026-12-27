"""A day 40 minutes longer (the page ``marsday``): what time it is on Mars, and where on the office's clock a rover team's shift falls.

**The clock.** A sol, Mars's day from noon to noon, is divided into 24 hours of 60 minutes as ours is, so every Martian hour, minute
and second is 2.75 % longer. Its sols are counted by the Mars Sol Date (:func:`_msd`), from NASA's Mars24 (Allison and McEwen 2000, as the
Goddard Institute's "Algorithm and Worked Examples" gives it, equation C-2):
``MSD = (JD_TT − 2451549.5)/1.0274912517 + 44796.0 − 0.0009626``, its fraction the mean time at the prime meridian; a place ``Λ`` degrees
east is ``Λ/360`` of a sol ahead (C-3). Terrestrial Time runs 32.184 s and the leap seconds ahead of UTC (:data:`LEAPS`). Each lander has a
clock of its own (:class:`Lander`): the mean time of the longitude it was meant for, its sols counted from the landing's, sol 0.

**The shift** (:func:`figures`). The team of Curiosity comes in at the same hour of the rover's clock every sol. On the office's clock that is
``S − D = 39 min 35 s`` later each time, and round once after ``D/(S − D) = 36.4`` sols or ``S/(S − D) = 37.4`` days: one sol fewer than days.

**Chosen**: a shift of 8 Martian hours from 16:00, near what K. Herkenhoff of the team wrote on sol 26 (it "always starts in the afternoon at
Gale" and two shifts share the night); "night" is 22 to 6 o'clock in the office; the office keeps one time zone, for Pasadena UTC − 7,
which held until 4 November 2012, after the page's last sol.

**What it leaves out.** The true Sun: on Mars it runs up to 51 minutes behind and 40 minutes before this even clock. That the rover drives (246 m
to the east are one second at Gale). That real shifts followed the orbiters that relay the data, up to a couple of hours to and fro. The
signal's way. Leap seconds not yet decided.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

DAY_S = 86_400.0
#: A sol in days of 86 400 s, and Mars24's epoch, count and correction.
SOL_D = 1.0274912517
EPOCH_JD = 2_451_549.5
EPOCH_SOLS = 44_796.0
EPOCH_SHIFT = 0.0009626
#: The Julian date of 1970-01-01, 0 h UTC.
UNIX_JD = 2_440_587.5
#: TT − UTC, s, from each moment on (Unix time): 32.184 s and the leap seconds, the last at the end of 2016.
LEAPS = (
    (915_148_800.0, 64.184),
    (1_136_073_600.0, 65.184),
    (1_230_768_000.0, 66.184),
    (1_341_100_800.0, 67.184),
    (1_435_708_800.0, 68.184),
    (1_483_228_800.0, 69.184),
)
#: 2100-01-01: later the clock is not asked for.
LAST_UNIX = 4_102_444_800.0

#: The page's sols, the shift's longest, the office's night, and the inner clock's day (Barger et al. 2012: "24.2 h on average").
FIRST_SOL, LAST_SOL = 1, 80
LONGEST_H = 12.0
NIGHT_FROM_H, NIGHT_TO_H = 22.0, 6.0
BODY_DAY_H = 24.2


@dataclass(frozen=True)
class Lander:
    """A lander's clock: the longitude it keeps, degrees east, and the Mars Sol Date there of its sol 0."""

    east_deg: float
    sol0: float


#: The clocks the page shows: the prime meridian's, its sols the Mars Sol Date, and the two rovers'.
LANDERS = {
    "prime": Lander(0.0, 0.0),
    "curiosity": Lander(137.42, 49_269.0),
    "perseverance": Lander(77.43, 52_304.0),
}


@dataclass(frozen=True)
class Setup:
    #: The sol of Curiosity's mission.
    sol: int = 26
    #: When the shift begins on the rover's clock, and how long it lasts, Martian hours.
    shift_h: float = 16.0
    length_h: float = 8.0
    #: The office's clock ahead of UTC, hours.
    zone_h: float = -7.0

    def __post_init__(self) -> None:
        if isinstance(self.sol, bool) or not isinstance(self.sol, int) or not FIRST_SOL <= self.sol <= LAST_SOL:
            raise ValueError(f"the page has the whole sols {FIRST_SOL} to {LAST_SOL}")
        if not (math.isfinite(self.shift_h) and 0 <= self.shift_h <= 24):
            raise ValueError("the shift begins between 0 and 24 o'clock")
        if not (math.isfinite(self.length_h) and 1 <= self.length_h <= LONGEST_H):
            raise ValueError(f"a shift lasts 1 to {LONGEST_H:g} hours")
        if not (math.isfinite(self.zone_h) and -12 <= self.zone_h <= 14):
            raise ValueError("a clock on Earth is 12 hours behind UTC to 14 ahead")


def _tt_minus_utc_s(unix_s: float) -> float:
    return next(lead for since, lead in reversed(LEAPS) if unix_s >= since)


def _msd(unix_s: float) -> float:
    """The Mars Sol Date at a moment of Unix time (Mars24, C-2)."""
    if not (math.isfinite(unix_s) and LEAPS[0][0] <= unix_s <= LAST_UNIX):
        raise ValueError("the clock is asked for from 1999 to 2099")
    tt_d = unix_s / DAY_S + _tt_minus_utc_s(unix_s) / DAY_S
    return (tt_d + (UNIX_JD - EPOCH_JD)) / SOL_D + EPOCH_SOLS - EPOCH_SHIFT


@dataclass(frozen=True)
class MarsClock:
    #: The sol of the mission, and the hour on the lander's clock, 0 to 24.
    sol: int
    hour: float


def lander_clock(unix_s: float, lander: Lander) -> MarsClock:
    """What the clock of ``lander`` shows at a moment on Earth."""
    since = _msd(unix_s) + lander.east_deg / 360 - lander.sol0
    sol = math.floor(since)
    return MarsClock(sol=sol, hour=24 * (since - sol))


def _start_unix(setup: Setup) -> float:
    """The moment Curiosity's clock shows the shift's hour on ``setup.sol``: C-2 turned round. Leap seconds as on the page's sols."""
    lander = LANDERS["curiosity"]
    msd = lander.sol0 + setup.sol + setup.shift_h / 24 - lander.east_deg / 360
    tt_d = (msd - EPOCH_SOLS + EPOCH_SHIFT) * SOL_D - (UNIX_JD - EPOCH_JD)
    return tt_d * DAY_S - LEAPS[3][1]


def _night_h(start_h: float, length_h: float) -> float:
    """How much of a shift from ``start_h`` on, ``length_h`` long, lies between 22 and 6 o'clock."""
    nights = ((NIGHT_FROM_H - 24, NIGHT_TO_H), (NIGHT_FROM_H, NIGHT_TO_H + 24), (NIGHT_FROM_H + 24, NIGHT_TO_H + 48))
    return math.fsum(max(0.0, min(start_h + length_h, b) - max(start_h, a)) for a, b in nights)


@dataclass(frozen=True)
class MarsdayFigures:
    #: The day the shift begins, counted from 1970-01-01 on the office's calendar.
    day: int
    #: When it begins and ends on the office's clock, 0 to 24, its length in our hours, and how much of it is night.
    start_h: float
    end_h: float
    length_h: float
    night_h: float
    #: The office's clock less the rover's as the shift begins, −12 to 12 h.
    gap_h: float
    #: How far the shift has moved since the same hour of sol 0, h, and the days since then.
    moved_h: float
    days: float
    #: How much later a sol, min; round the clock once, in sols and in days.
    drift_min: float
    turn_sols: float
    turn_days: float
    #: A Martian hour in minutes of ours, and how much later a sol is than the inner clock's day, min.
    hour_min: float
    body_min: float


def figures(setup: Setup) -> MarsdayFigures:
    """The page's numbers for one sol of the team's."""
    local = _start_unix(setup) / DAY_S + setup.zone_h / 24
    day = math.floor(local)
    start = 24 * (local - day)
    length = setup.length_h * SOL_D
    drift = SOL_D - 1
    return MarsdayFigures(
        day=day,
        start_h=start,
        end_h=(start + length) % 24,
        length_h=length,
        night_h=_night_h(start, length),
        gap_h=(start - setup.shift_h + 36) % 24 - 12,
        moved_h=24 * drift * setup.sol,
        days=SOL_D * setup.sol,
        drift_min=1440 * drift,
        turn_sols=1 / drift,
        turn_days=SOL_D / drift,
        hour_min=60 * SOL_D,
        body_min=60 * (24 * SOL_D - BODY_DAY_H),
    )
