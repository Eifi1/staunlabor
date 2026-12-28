"""The wagon on the hump (the page ``shunting``): a goods wagon rolls off a small hill in a marshalling yard, a brake in the track lets it
go at a chosen speed, and it runs on until its buffers meet a standing wagon. How fast it may be let go, and what the buffers get.

**The run.** Down ``HUMP_M`` of height and along the level track the wagon loses a fixed share ``w`` of its weight as rolling resistance,
so its energy per kilogram falls evenly with the way: ``v² = v₀² + 2·g·(h − w·s)``. Martin Kache's lecture notes and solved exercises
(TU Dresden, "Fahrdynamik") have the hump as potential energy turned to motion, and the resistance as a number of the weight. The brake
slows evenly over its length. To touch at ``c`` the wagon must leave it at ``√(c² + 2·g·w·d)`` (derived, the same law read backwards);
the yard-control patents US 3946973 and DE 102005012814 describe the task and give the 1.5 m/s that must not be exceeded.

**The touch.** Momentum is kept: ``u = m₁·c/(m₁ + m₂)``. While the buffers are pressed deepest both wagons go at ``u``, and what is missing
from the motion then, ``½·m₁·m₂/(m₁ + m₂)·c²``, is in the buffers (English Wikipedia, "Inelastic collision"). That holds whether they
spring back afterwards or not; the page goes on as if they did not. Buffers of category A take at least 30 kJ each (an OTIF paper of 2019
after EN 15551), and four of them meet.

**Left out:** the push over the top, points and bends, wind, the wheels' spin (Kache's exercise: 2 % slower), the sloping tracks of real
yards, the forces and the time of the touch, the springing back, couplings, and the row of further wagons behind the standing one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: The hump, m, its slope as a share, and the way from the top to the brake's end, m, the last piece of it the brake.
HUMP_M = 2.0
SLOPE = 0.04
BRAKE_END_M = 100.0
BRAKE_M = 20.0
#: The speed at which wagons may touch, m/s.
TARGET_M_S = 1.5
#: What four buffers of category A take at the least, kJ.
SURE_KJ = 120.0
#: How long the page's film goes on after the touch, or after the wagon has stopped short, s.
AFTER_S = 30.0


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The rolling and the standing wagon, tonnes.
    wagon_t: float = 80.0
    standing_t: float = 80.0
    #: The speed at which the brake lets the wagon go, m/s.
    release_m_s: float = 4.0
    #: From the brake's end to the standing wagon's buffers, m.
    distance_m: float = 300.0
    #: The rolling resistance in thousandths of the weight.
    resistance_permille: float = 1.0

    def __post_init__(self) -> None:
        _within("wagon_t", self.wagon_t, 22, 90)
        _within("standing_t", self.standing_t, 22, 90)
        _within("release_m_s", self.release_m_s, 1, 5.5)
        _within("distance_m", self.distance_m, 50, 400)
        _within("resistance_permille", self.resistance_permille, 0.5, 3.5)


@dataclass(frozen=True)
class Figures:
    #: The speed at which the wagon comes to the brake, m/s.
    entry_m_s: float
    #: The speed at which it touches the standing one, m/s, naught if it stops short; how far it rolls from the brake, m.
    touch_m_s: float
    rolls_m: float
    #: The speed of both while the buffers are pressed deepest, m/s, and the energy in the buffers then, kJ.
    together_m_s: float
    buffers_kj: float
    #: The touch at which the buffers would get ``SURE_KJ``, m/s.
    most_m_s: float
    #: The speed at which the brake must let the wagon go for a touch at ``TARGET_M_S``, m/s.
    right_m_s: float
    #: Where the hump's energy goes, kJ: all of it, to the rolling, into the brake, and what is still motion after the touch.
    hump_kj: float
    rolling_kj: float
    brake_kj: float
    motion_kj: float
    #: When it touches or stops short, and when the page's film ends, s.
    touch_s: float
    end_s: float


@dataclass(frozen=True)
class Moment:
    """The yard ``t_s`` after the wagon has gone over the top."""

    #: Where it is: "slope", "level", "brake", "track", "together" or "short".
    part: str
    #: The rolling wagon's way from the top, m, and its speed, m/s.
    way_m: float
    speed_m_s: float
    #: How far the standing wagon has been pushed on, m; its speed is the other's while they are together.
    pushed_m: float


def _pieces(s: Setup) -> list[tuple[str, float, float, float]]:
    """The run before the touch: each piece's name, its length, m, and the speeds at its start and end, m/s."""
    loss = 2 * G * s.resistance_permille / 1000
    slope = HUMP_M / SLOPE
    foot = math.sqrt(2 * G * HUMP_M - loss * slope)
    level = BRAKE_END_M - BRAKE_M - slope
    entry = math.sqrt(foot**2 - loss * level)
    rolls = min(s.distance_m, s.release_m_s**2 / loss)
    touch = math.sqrt(max(0.0, s.release_m_s**2 - loss * s.distance_m))
    return [
        ("slope", slope, 0.0, foot),
        ("level", level, foot, entry),
        ("brake", BRAKE_M, entry, s.release_m_s),
        ("track", rolls, s.release_m_s, touch),
    ]


def figures(s: Setup) -> Figures:
    """The page's numbers of ``s``."""
    pieces = _pieces(s)
    entry = pieces[2][2]
    _, rolls, _, touch = pieces[3]
    both = s.wagon_t + s.standing_t
    reduced = s.wagon_t * s.standing_t / both
    together = s.wagon_t * touch / both
    rolling = s.wagon_t * G * s.resistance_permille / 1000
    # A piece at an even pull takes its length over its mean speed.
    touch_s = sum(2 * length / (start + end) for _, length, start, end in pieces)
    hump = s.wagon_t * G * HUMP_M
    return Figures(
        entry_m_s=entry,
        touch_m_s=touch,
        rolls_m=rolls,
        together_m_s=together,
        buffers_kj=reduced * touch**2 / 2,
        most_m_s=math.sqrt(2 * SURE_KJ / reduced),
        right_m_s=math.sqrt(TARGET_M_S**2 + 2 * G * s.resistance_permille / 1000 * s.distance_m),
        hump_kj=hump,
        rolling_kj=rolling * (BRAKE_END_M + rolls),
        brake_kj=hump - rolling * BRAKE_END_M - s.wagon_t * s.release_m_s**2 / 2,
        motion_kj=both * together**2 / 2,
        touch_s=touch_s,
        end_s=touch_s + AFTER_S,
    )


def at(s: Setup, t_s: float) -> Moment:
    """The moment ``t_s`` after the top; before it the wagon stands there."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    left, way = max(0.0, t_s), 0.0
    for part, length, start, end in _pieces(s):
        lasts = 2 * length / (start + end)
        if left < lasts:
            pull = (end - start) / lasts
            return Moment(part, way + start * left + pull * left**2 / 2, start + pull * left, 0.0)
        left -= lasts
        way += length
    together = figures(s).together_m_s
    if together == 0:
        return Moment("short", way, 0.0, 0.0)
    pull = G * s.resistance_permille / 1000
    left = min(left, together / pull)
    pushed = together * left - pull * left**2 / 2
    return Moment("together", way + pushed, together - pull * left, pushed)
