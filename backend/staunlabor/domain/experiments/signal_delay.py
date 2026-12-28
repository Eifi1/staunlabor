"""Steering eight minutes late (the page ``delayedrover``): somebody on the Earth drives a rover on Mars by hand, sees the rock on the screen
and presses stop. The picture is as old as light's way is long, and the stop needs the same time again.

**The delay** (:func:`one_way_s`) is the distance over the speed of light, ``τ = d/c``. Mars's distance on a day is that of
:mod:`retrograde_loop` (JPL's "Approximate Positions of the Planets"), so a change there unchecks this exhibit too; the Moon stands at the
half-axis of its orbit.

**Driving on sight** (:func:`outcome`, :func:`drive`). The rover drives evenly from the start. A rock stands :data:`AHEAD_M` beyond what its
camera makes out there. The picture that shows the rock arrives ``τ`` after it was taken, the stop ``τ`` after it was sent: from the picture
to the halt the rover has come ``s = v·2τ``, however quick the hand is. It stops in time only if ``s`` is no longer than the camera sees,
``v ≤ R/(2τ)``.

**Three ways to drive** (:func:`ways`), as mean speeds. On sight, but slowly enough: the lesser of ``v`` and ``R/(2τ)``. Stop and look, the
"move and wait" of W. R. Ferrell's operators (1965; J. H. Black's thesis, MIT 1970, confirms that the time grows evenly with the
number of waits): drive as far as the last picture shows, ``R/v``, then wait ``2τ``. By itself: the rover looks where it goes, and the delay
does not count; Perseverance made 79.7 m/h on average in its rapid traverse of 2022, at a top speed of 4.2 cm/s (A. Rankin and others, IEEE
Aerospace 2023), and the page takes that share, 53 %, for every top speed.

**Assumed**: how far the camera makes out a rock (15 m), and that the rock stands in the rover's way.

**What it leaves out.** That the line to Mars is not open all the time and that a rover mostly stops to talk; that in fact a day's drive is
planned and sent at once; the time a person needs to look and to decide; braking, which at a few centimetres a second is none; the way
over satellites and the time the electronics take; how far Mars moves while the signal is on its way, less than a tenth of a second of
light.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, get_args

from staunlabor.domain.experiments.retrograde_loop import sight

Place = Literal["mars", "moon"]
PLACES: tuple[Place, ...] = get_args(Place)

#: The speed of light, km/s, and an astronomical unit, km: both exact.
LIGHT_KM_S = 299_792.458
AU_KM = 149_597_870.7
#: The Moon's mean distance, the half-axis of its orbit, km.
MOON_KM = 384_399.0

#: From 1 January 2026 to 1 January 2036, in days from noon of 1 January 2000.
DAYS = (9497, 13149)
SPEED_CM_S = (0.1, 10.0)
SIGHT_M = (5.0, 50.0)

#: The rock stands this far beyond the camera's sight at the start, m.
AHEAD_M = 5.0
#: Perseverance's top speed, cm/s, its mean when it drove by itself, m/h, and the share the one is of the other.
TOP_CM_S = 4.2
RAPID_M_H = 79.7
M_H_PER_CM_S = 36.0
AUTO_SHARE = RAPID_M_H / (TOP_CM_S * M_H_PER_CM_S)
#: The part of the greatest speed that still stops in time which leaves a hand time to press.
EASE = 0.8
#: The page shows a drive in about this many seconds, at a pace of whole tens.
SHOWN_S = 20.0


@dataclass(frozen=True)
class Setup:
    """Where the rover drives; the day, counted from noon of 1 January 2000 (it only counts on Mars); the rover's speed, cm/s; how far
    ahead its camera makes out a rock, m."""

    place: Place = "mars"
    day: int = 9856
    speed_cm_s: float = TOP_CM_S
    sight_m: float = 15.0

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError(f"the rover drives on one of {', '.join(PLACES)}")
        for name, value, (least, most) in (
            ("the day", self.day, DAYS),
            ("the speed, cm/s,", self.speed_cm_s, SPEED_CM_S),
            ("the sight, m,", self.sight_m, SIGHT_M),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Ways:
    """Mean speeds, m/h: on sight but slowly enough, stop and look, and by itself."""

    creep_m_h: float
    stopgo_m_h: float
    auto_m_h: float


@dataclass(frozen=True)
class DelayFigures:
    """What the distance does to the driver on the Earth."""

    distance_mkm: float
    one_way_s: float
    round_trip_s: float
    #: Where the rock stands, from the start, and when a rover nobody stops runs into it.
    rock_m: float
    hit_s: float
    #: When the rock appears on the screen.
    seen_s: float
    #: How far the rover is ahead of its picture, and how far it drives from the picture to the halt.
    behind_m: float
    blind_m: float
    #: The greatest speed at which a stop at first sight comes in time, and one that leaves a hand time.
    limit_cm_s: float
    easy_cm_s: float
    #: How many seconds pass in one of the page's.
    pace: float
    ways: Ways


@dataclass(frozen=True)
class Outcome:
    """How a drive ends: when and where the rover stands, whether at the rock, and when the picture of it arrives."""

    halt_s: float
    halt_m: float
    hit: bool
    end_s: float


@dataclass(frozen=True)
class Drive:
    """One moment: how far the rover has come, how far it has come on the screen, whether the rock is on the screen, and what share of its way
    the stop has behind it, none before it is sent."""

    rover_m: float
    screen_m: float
    rock_seen: bool
    command: float | None


def one_way_s(place: Place, day: float) -> float:
    """How long light takes from the Earth to the rover."""
    km = MOON_KM if place == "moon" else sight("mars", day).au * AU_KM
    return km / LIGHT_KM_S


def ways(one_way: float, speed_cm_s: float, sight_m: float) -> Ways:
    """The three ways to drive, at a delay of ``one_way`` seconds each way."""
    speed = speed_cm_s / 100
    wait = 2 * one_way
    creep = speed if speed * wait <= sight_m else sight_m / wait
    stopgo = sight_m / (sight_m / speed + wait)
    return Ways(3600 * creep, 3600 * stopgo, AUTO_SHARE * M_H_PER_CM_S * speed_cm_s)


def figures(setup: Setup) -> DelayFigures:
    one_way = one_way_s(setup.place, setup.day)
    speed = setup.speed_cm_s / 100
    rock = AHEAD_M + setup.sight_m
    limit = 100 * setup.sight_m / (2 * one_way)
    easy = math.floor(10 * EASE * limit) / 10
    return DelayFigures(
        distance_mkm=one_way * LIGHT_KM_S / 1e6,
        one_way_s=one_way,
        round_trip_s=2 * one_way,
        rock_m=rock,
        hit_s=rock / speed,
        seen_s=AHEAD_M / speed + one_way,
        behind_m=speed * one_way,
        blind_m=speed * 2 * one_way,
        limit_cm_s=limit,
        easy_cm_s=min(SPEED_CM_S[1], max(SPEED_CM_S[0], easy)),
        pace=10.0 * max(1, math.ceil((rock / speed + one_way) / (10 * SHOWN_S))),
        ways=ways(one_way, setup.speed_cm_s, setup.sight_m),
    )


def outcome(setup: Setup, stop_s: float | None) -> Outcome:
    """How the drive ends if stop is pressed at ``stop_s``, or never."""
    if stop_s is not None and not stop_s >= 0:
        raise ValueError("stop is pressed at the start or later")
    f = figures(setup)
    arrives = math.inf if stop_s is None else stop_s + f.one_way_s
    hit = arrives >= f.hit_s
    halt = f.hit_s if hit else arrives
    return Outcome(halt, f.rock_m if hit else halt * setup.speed_cm_s / 100, hit, halt + f.one_way_s)


def drive(setup: Setup, t_s: float, stop_s: float | None) -> Drive:
    """The rover and its picture ``t_s`` seconds after the start."""
    if not t_s >= 0:
        raise ValueError("the time must be naught or more")
    f = figures(setup)
    end = outcome(setup, stop_s)

    def way(t: float) -> float:
        return end.halt_m if t >= end.halt_s else max(0.0, t) * setup.speed_cm_s / 100

    sent = stop_s is not None and t_s >= stop_s
    return Drive(
        rover_m=way(t_s),
        screen_m=way(t_s - f.one_way_s),
        rock_seen=t_s >= f.seen_s and end.halt_s >= f.seen_s - f.one_way_s,
        command=min(1.0, (t_s - stop_s) / f.one_way_s) if sent and stop_s is not None else None,
    )
