"""The clock in the head runs late (the page ``jetlag``): how many days an inner clock takes to catch up after a flight east and
after the same flight west, and which way round it goes.

**The model** is one hand on a dial of 24 hours, a phase. Left alone the inner clock takes ``τ`` hours for a day, so against the
place's day it falls behind by ``δ = 24·(1 − 24/τ)`` hours a day. Light and habits pull it towards the place's time, hardest at
six hours off, by ``P`` hours a day. With ``x`` the hours it is behind:

    dx/dt = δ − P·sin(2πx/24)

At home it stands still at ``x* = (24/2π)·arcsin(δ/P)`` behind. A flight east adds the time zones to ``x``, one west takes them
away. The clock then goes back to ``x*``, or, past the turn at ``12 − x*``, the other way round to ``x* + 24``.

**Its numbers** are those of Zhixin Lu, Kevin Klein-Cardeña, Steven Lee, Thomas Antonsen, Michelle Girvan and Edward Ott
("Resynchronization of circadian oscillators and the east-west asymmetry of jet-lag", Chaos 26, 094811, 2016): ``τ`` 24.5 h and a
drive ``F = 3.5·3.8·10⁻³`` rad/h, which is 1.22 hours a day. They follow many coupled cells by a complex number ``z``; the
equation here is theirs with every cell in step (``|z| = 1``), Adler's equation. They chose their numbers so that the model
resembles what travellers report; ``τ`` is from a study that estimated 24.5 h. Another measurement gives 24.18 h (Czeisler and
others 1999); with 24.2 h they found no set of numbers that fitted, and write that, if it holds, their model may be too simple.

**How it is worked out.** With ``θ = 2πx/24`` the number ``w = sin((θ − θ*)/2)/cos((θ + θ*)/2)`` shrinks as
``e^(−t·P·cos θ*)`` (``P`` in radians): a closed form, no time steps. It runs through infinity at the turn, so its sign says
which way round. "Adjusted" is this page's choice: within :data:`NEAR_H` of the habit at home.

**What it leaves out.** When and how bright the light is, sleep, the hours aboard, that the cells fall out of step for a while,
that a real clock can be put back further than forward by the same light, and how people differ. It needs ``P > |δ|``: with a
weaker pull the clock never keeps to the day, which is not shown. Principles, no advice on health.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

DAY_H = 24.0
#: Within so many hours of the habit at home the clock counts as adjusted.
NEAR_H = 1.0
#: The bounds: the inner day, h; the hardest pull, h a day; the time zones crossed.
PERIOD_H = (23.6, 24.9)
PULL_H = (1.0, 3.0)
ZONES = (0, 12)
#: Radians an hour of the dial.
_TURN = 2 * math.pi / DAY_H
#: So near the turn the clock stands still between the two ways.
_ON_THE_TURN = 1e-12


@dataclass(frozen=True)
class Clock:
    """An inner clock and a flight; as the page starts, the paper's clock and six time zones."""

    #: τ: how long its day is when nothing sets it, h.
    period_h: float = 24.5
    #: P: how far the day pulls it at most, h a day.
    pull_h: float = 1.22
    #: How many time zones are crossed, east or west.
    zones: int = 6

    def __post_init__(self) -> None:
        if not (math.isfinite(self.period_h) and PERIOD_H[0] <= self.period_h <= PERIOD_H[1]):
            raise ValueError("the inner day has 23.6 to 24.9 hours")
        if not (math.isfinite(self.pull_h) and PULL_H[0] <= self.pull_h <= PULL_H[1]):
            raise ValueError("the day pulls by 1 to 3 hours a day")
        if self.zones not in range(ZONES[0], ZONES[1] + 1):
            raise ValueError("a flight crosses 0 to 12 whole time zones")


def drift_h(clock: Clock) -> float:
    """``δ``: how far the clock falls behind in a day if nothing sets it, h; below naught it runs ahead."""
    return DAY_H * (1 - DAY_H / clock.period_h)


def _habit(clock: Clock) -> float:
    """``θ*``: how far behind the day the clock stands at home, rad."""
    return math.asin(drift_h(clock) / clock.pull_h)


def _measure(habit: float, off_h: float) -> float | None:
    """``w`` for a clock ``off_h`` hours behind its habit; ``None`` on the turn, where it is infinite."""
    half = off_h * _TURN / 2
    below = math.cos(half + habit)
    return None if abs(below) < _ON_THE_TURN else math.sin(half) / below


def _pace(clock: Clock) -> float:
    """How fast ``w`` shrinks, 1/day."""
    return clock.pull_h * _TURN * math.cos(_habit(clock))


def off_h(clock: Clock, zones: float, days: float) -> float:
    """How many hours the clock is behind its habit ``days`` after a flight over ``zones``, east positive. A clock that goes the
    long way round ends a whole day off, at 24 or −24, which is the same hour."""
    habit = _habit(clock)
    start = _measure(habit, zones)
    if start is None:
        return float(zones)

    def place(w: float) -> float:
        return 2 * math.atan2(w * math.cos(habit), 1 + w * math.sin(habit)) / _TURN

    return zones + place(start * math.exp(-_pace(clock) * days)) - place(start)


def days_needed(clock: Clock, zones: float) -> float | None:
    """The days until the clock is within :data:`NEAR_H` of its habit after ``zones``, east positive; ``None`` on the turn."""
    if abs(zones) <= NEAR_H:
        return 0.0
    habit = _habit(clock)
    start = _measure(habit, zones)
    if start is None:
        return None
    end = _measure(habit, math.copysign(NEAR_H, start))
    return None if end is None else math.log(start / end) / _pace(clock)


def catching_h(clock: Clock, behind_h: float) -> float:
    """How fast the clock catches up when it is ``behind_h`` hours behind its habit, h a day; below naught it falls back."""
    return clock.pull_h * math.sin(behind_h * _TURN + _habit(clock)) - drift_h(clock)


@dataclass(frozen=True)
class ClockFigures:
    #: δ, h a day, and x*, h.
    drift_h: float
    habit_h: float
    #: From so many time zones on the clock goes the long way round, and on flights which way: east, west or both.
    turn_h: float
    turn_way: str
    #: The fastest it can be put forward and back, h a day.
    forward_h: float
    back_h: float
    #: The days until it is adjusted; ``None`` if it stands on the turn.
    east_days: float | None
    west_days: float | None
    #: Whether it goes the long way round.
    east_long: bool
    west_long: bool


def _long_way(clock: Clock, zones: int) -> bool:
    start = _measure(_habit(clock), zones)
    return start is not None and start * zones < 0


def figures(clock: Clock) -> ClockFigures:
    """The page's numbers."""
    drift = drift_h(clock)
    habit = _habit(clock) / _TURN
    return ClockFigures(
        drift_h=drift,
        habit_h=habit,
        turn_h=DAY_H / 2 - 2 * abs(habit),
        turn_way="east" if drift > 0 else "west" if drift < 0 else "both",
        forward_h=catching_h(clock, DAY_H / 4 - habit),
        back_h=-catching_h(clock, -DAY_H / 4 - habit),
        east_days=days_needed(clock, clock.zones),
        west_days=days_needed(clock, -clock.zones),
        east_long=_long_way(clock, clock.zones),
        west_long=_long_way(clock, -clock.zones),
    )
