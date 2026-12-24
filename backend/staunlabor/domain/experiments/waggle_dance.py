"""The dance that shows the way (the page ``waggle``): what a honey bee's waggle run says
of the flowers, on a comb in the dark at Winterthur, from March to October.

**The direction** (K. von Frisch, Nobel lecture, 1973). On the upright comb straight up
stands for the sun. Flowers at the compass bearing ``b`` lie at the angle ``b − A`` from
the sun's azimuth ``A``, and the bee runs at the same angle from straight up, to the right
if they lie to the right of the sun (:func:`dance_deg`). The sun is the sundial's
(:func:`~staunlabor.domain.experiments.analemmatic_sundial.reading`), not written again.

**The distance** is the time she waggles in one straight run (:func:`run_s`): two straight
lines that meet near 1 km, fitted by P. L. Kohl and B. Rutschmann (PeerJ 9, e11187, 2021,
Table 2) to 56 dances of Carniolan bees for feeders at 0.1 to 1.7 km; they carry the second
line on beyond that themselves, to compare it with von Frisch's 4.5 km. The way back to the
start of the run (:func:`back_s`) is their straight line; it says little of the distance.

**How exact.** Dances for one place differ. In direction this module scatters them by
``1/√κ`` = 11.6° with ``κ`` = 24.5, the von Mises concentration that the group of
M. J. Couvillon takes for a decoded dance; in time by a straight line through Kohl and
Rutschmann's two standard deviations, 0.10 s at 100 m and 0.19 s at 1.7 km (the line is
this module's own). One standard deviation to either side of each makes the patch the page
draws; :func:`miss` says whether a guess lies in it.

**The trick.** The sun moves and the flowers do not, so the dance for them turns the other
way (:func:`turn_deg`), fast at noon and slowly in the morning.

**What it leaves out.** That the bee does not measure metres but what passes her eyes in
flight, so that woods, meadows and other races of bees give other times; that at certain
angles dances point aside by some degrees, regularly; the round dance for flowers near the
hive; wind, hills and detours; the scent the dancer carries, by which the others find the
flowers in the end; how lively she dances, which tells how good they are; and what the
followers remember of the country themselves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.analemmatic_sundial import Dial, Moment
from staunlabor.domain.experiments.analemmatic_sundial import reading as sun_reading

#: The year whose sun is taken; from year to year it changes by less than a degree.
YEAR = 2026
#: 1 March and 31 October of that year.
FIRST_DAY = 60
LAST_DAY = 304
#: The clock's hours one can set: summer time from the end of March on.
FIRST_CLOCK_H = 5.0
LAST_CLOCK_H = 22.0
#: Kohl and Rutschmann's nearest feeder, and von Frisch's furthest.
LEAST_M = 100.0
MOST_M = 4500.0

#: The seconds of a waggle run over the kilometres, Table 2, "segmented".
BREAK_KM = 1.0328
NEAR_S, NEAR_S_KM = 0.2917, 1.4282
FAR_S, FAR_S_KM = 1.0767, 0.6683
#: The seconds of the way back, Table 2, "linear".
BACK_S, BACK_S_KM = 1.3712, 0.5238

#: The concentration of the directions of dances for one place.
KAPPA = 24.5
#: Their standard deviation, for so narrow a spread ``1/√κ``.
SPREAD_DEG = math.degrees(1 / math.sqrt(KAPPA))
#: The standard deviations of the run at the nearest and at Kohl and Rutschmann's furthest feeder.
NEAR_SD_S, FAR_SD_S = 0.10, 0.19
NEAR_SD_KM, FAR_SD_KM = 0.1, 1.7

#: The trick's chart has a point every so many hours.
COURSE_STEP_H = 0.25

_WINTERTHUR = Dial()


@dataclass(frozen=True)
class Flowers:
    """Where the flowers are, seen from the hive, and when a bee dances for them."""

    distance_m: float = 1000.0
    #: The compass bearing: 0 north, 90 east.
    bearing_deg: float = 165.0
    #: The day of the year; 172 is 21 June.
    day: int = 172
    #: The clock in Winterthur, summer time in summer.
    clock_h: float = 11.0

    def __post_init__(self) -> None:
        _place(self.distance_m, self.bearing_deg)
        _time(self.day, self.clock_h)


@dataclass(frozen=True)
class DanceFigures:
    """What the page says of a dance."""

    azimuth_deg: float
    altitude_deg: float
    #: The run's angle from straight up, −180 to 180, positive to the right.
    dance_deg: float
    run_s: float
    back_s: float
    #: The run's standard deviation from dance to dance.
    run_sd_s: float
    #: The near and the far edge of the patch most dances point into.
    from_m: float
    to_m: float
    #: How far beside the flowers the patch reaches.
    aside_m: float
    #: How far the dance turns within the next hour, positive to the right.
    turn_deg: float
    #: How far beside the flowers this hour's angle leads in an hour.
    stale_m: float


@dataclass(frozen=True)
class Miss:
    """How far a guess lies from the flowers."""

    #: The guess's direction less the flowers', −180 to 180.
    aside_deg: float
    #: Its distance less theirs.
    beyond_m: float
    apart_m: float
    #: Whether it lies in the patch most dances point into.
    inside: bool


def _place(distance_m: float, bearing_deg: float) -> None:
    if not LEAST_M <= distance_m <= MOST_M:
        raise ValueError(f"the flowers are {LEAST_M:g} to {MOST_M:g} m from the hive")
    if not 0 <= bearing_deg <= 360:
        raise ValueError("a bearing is 0 to 360 degrees")


def _time(day: int, clock_h: float) -> None:
    if day != int(day) or not FIRST_DAY <= day <= LAST_DAY:
        raise ValueError(f"the day is a whole one from {FIRST_DAY} to {LAST_DAY}")
    if not FIRST_CLOCK_H <= clock_h <= LAST_CLOCK_H:
        raise ValueError(f"the clock shows {FIRST_CLOCK_H:g} to {LAST_CLOCK_H:g} h")


def half_turn(deg: float) -> float:
    """An angle in degrees brought to more than −180 and at most 180."""
    rest = math.fmod(deg, 360.0)
    if rest > 180:
        return rest - 360
    return rest + 360 if rest <= -180 else rest


@lru_cache(maxsize=4096)
def sun_at(day: int, clock_h: float) -> tuple[float, float]:
    """The sun's azimuth and altitude over Winterthur, degrees."""
    at = sun_reading(_WINTERTHUR, Moment(YEAR, day, clock_h))
    return at.azimuth_deg, at.altitude_deg


def dance_deg(bearing_deg: float, azimuth_deg: float) -> float:
    """The waggle run's angle from straight up: the flowers' from the sun."""
    return half_turn(bearing_deg - azimuth_deg)


def run_s(distance_m: float) -> float:
    """The seconds of one waggle run for flowers so far away."""
    km = distance_m / 1000
    return NEAR_S + NEAR_S_KM * km if km <= BREAK_KM else FAR_S + FAR_S_KM * km


def distance_of_m(seconds: float) -> float:
    """The distance a waggle run of so many seconds tells: :func:`run_s` turned round,
    and naught for a run shorter than any."""
    if seconds <= run_s(1000 * BREAK_KM):
        return max(0.0, 1000 * (seconds - NEAR_S) / NEAR_S_KM)
    return 1000 * (seconds - FAR_S) / FAR_S_KM


def back_s(distance_m: float) -> float:
    """The seconds of the way back to where the run began."""
    return BACK_S + BACK_S_KM * distance_m / 1000


def run_sd_s(distance_m: float) -> float:
    """The run's standard deviation from dance to dance, on a line through the two measured."""
    slope = (FAR_SD_S - NEAR_SD_S) / (FAR_SD_KM - NEAR_SD_KM)
    return NEAR_SD_S + slope * (distance_m / 1000 - NEAR_SD_KM)


def apart_m(distance_m: float, turned_deg: float) -> float:
    """How far apart two places lie at one distance and ``turned_deg`` from each other."""
    return 2 * distance_m * math.sin(math.radians(abs(turned_deg)) / 2)


def turn_deg(day: int, clock_h: float) -> float:
    """How far a dance for the same flowers turns within the hour from ``clock_h`` on: as
    far as the sun moves, the other way."""
    return -half_turn(sun_at(day, clock_h + 1)[0] - sun_at(day, clock_h)[0])


def course(day: int) -> tuple[tuple[float, float], ...]:
    """The day's hours and how far the dance turns to the left in the hour round each, as long as
    the sun is up at both its ends."""
    _time(day, FIRST_CLOCK_H)
    steps = int((LAST_CLOCK_H - FIRST_CLOCK_H) / COURSE_STEP_H)
    starts = [FIRST_CLOCK_H + i * COURSE_STEP_H for i in range(steps + 1)]
    up = [h for h in starts if sun_at(day, h)[1] > 0 and sun_at(day, h + 1)[1] > 0]
    return tuple((h + 0.5, -turn_deg(day, h)) for h in up)


def figures(flowers: Flowers) -> DanceFigures:
    """The sun and the dance for ``flowers``, and how exactly it tells their place."""
    azimuth, altitude = sun_at(flowers.day, flowers.clock_h)
    run, sd = run_s(flowers.distance_m), run_sd_s(flowers.distance_m)
    turn = turn_deg(flowers.day, flowers.clock_h)
    return DanceFigures(
        azimuth_deg=azimuth,
        altitude_deg=altitude,
        dance_deg=dance_deg(flowers.bearing_deg, azimuth),
        run_s=run,
        back_s=back_s(flowers.distance_m),
        run_sd_s=sd,
        from_m=distance_of_m(run - sd),
        to_m=distance_of_m(run + sd),
        aside_m=apart_m(flowers.distance_m, SPREAD_DEG),
        turn_deg=turn,
        stale_m=apart_m(flowers.distance_m, turn),
    )


def miss(flowers: Flowers, distance_m: float, bearing_deg: float) -> Miss:
    """How far the guess at ``distance_m`` and ``bearing_deg`` lies from the flowers."""
    _place(distance_m, bearing_deg)
    aside = half_turn(bearing_deg - flowers.bearing_deg)
    d = flowers.distance_m
    apart = math.sqrt((distance_m - d) ** 2 + 4 * distance_m * d * math.sin(math.radians(aside) / 2) ** 2)
    in_time = abs(run_s(distance_m) - run_s(d)) <= run_sd_s(d)
    return Miss(aside, distance_m - d, apart, in_time and abs(aside) <= SPREAD_DEG)
