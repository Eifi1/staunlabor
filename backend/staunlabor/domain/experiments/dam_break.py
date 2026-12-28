"""The wall that is suddenly gone: water behind a dam that vanishes at once, how fast it comes and what happens in the lake meanwhile.

A lake ``h₀`` deep stands behind a wall; the ground in front is level and dry. At ``t = 0`` the wall is gone. Everything is reckoned for a
metre of the wall's width, in the shallow-water equations: the water's pressure is that of water at rest, its speed the same from the ground
to the surface.

**Without friction** (:func:`depth_at`, :func:`speed_at`). A. Ritter's solution of 1892, as R. F. Dressler gives it (*J. Res. Natl. Bur.
Stand.* 49, 217, 1952) and the Coastal Wiki ("Dam break flow", equations 1 to 3): with ``c = √(g·h₀)`` a dip runs back into the lake at ``c``,
the front runs forward at ``2c``, and between them ``h = h₀/9·(2 − x/(c·t))²`` and ``u = ⅔·(c + x/t)``. Both depend on ``x/t`` only, so where
the wall stood, at ``x = 0``, they stay what they are from the first moment on: ``4/9·h₀`` deep, ``⅔·c`` fast, ``8/27·h₀·c`` a second.

**With friction** (:func:`tip_speed`). H. Chanson's model (*J. Hydraul. Res.* 47, 41, 2009) as the Coastal Wiki's appendix derives it,
equations A1 to A7: friction counts in the thin tip only. There the water has one speed ``v·c``, the ground's drag ``c_D·u²/h`` balances the
slope of the surface, so the tip is a parabola lying on its side, ``h = √(2·c_D·u²·(x_s − x)/g)``, and it holds as much water as Ritter's
sharp tip beyond the same place. With ``T = t·√(g/h₀)`` that gives ``(2 − v)³ = 24·c_D·v²·T``, solved by bisection. Put into the source's
``x_s`` it leaves ``x_s = (½ + ¾·v)·c·t`` (derived), whose rate of change is the front's own speed (:func:`front_speed`, derived); the source says
itself that this is not the same as the water's speed in the tip. The model holds while the tip has not grown back to the wall:
``c_D·T ≤ 2/9`` (derived from ``x₁ = (3v/2 − 1)·c·t ≥ 0``); within the bounds here it never does.

**Chosen, not measured:** the lake of 20 m and its drag of 0.005, in the middle of the source's usual 0.002 to 0.01; the pole at 150 m. A run ends
when Ritter's front would be 400 m away.

**What it leaves out.** The first moments, when the water falls more than it flows (shallow water has no falling); a wall that breaks slowly or
only in part; a valley, its slope, bends and width; a wet river bed, on which a step of water forms; earth, trees and houses carried along;
the lake's far shore, which would send the dip back.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81
#: The bounds: the lake's depth, m, the ground's drag coefficient, and how far below the wall the pole stands, m.
DEPTH_M = (10.0, 50.0)
DRAG = (0.0, 0.01)
PLACE_M = (20.0, 200.0)
#: A run ends when the front without friction would be so far from the wall, m.
FIELD_M = 400.0
#: The halvings of a bisection between 0 and 2: down to the last bit.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    #: h₀: the water's depth behind the wall.
    depth_m: float = 20.0
    #: c_D: the ground's drag; naught is Ritter's water.
    drag: float = 0.005
    #: Where the measuring pole stands, from the wall.
    place_m: float = 150.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("depth_m", self.depth_m, DEPTH_M),
            ("drag", self.drag, DRAG),
            ("place_m", self.place_m, PLACE_M),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} must be {least:g} to {most:g}")


def wave_m_s(s: Setup) -> float:
    """``c = √(g·h₀)``: a small wave's speed on the still lake, and the dip's."""
    return math.sqrt(G * s.depth_m)


def end_s(s: Setup) -> float:
    """When Ritter's front is :data:`FIELD_M` away: the run's end."""
    return FIELD_M / (2 * wave_m_s(s))


def _time(s: Setup, t: float) -> None:
    if not (math.isfinite(t) and 0 <= t <= end_s(s) * (1 + 1e-12)):
        raise ValueError("t must be a time from the break to the run's end")


def _halved(short: float, power: int) -> float:
    """The ``v`` between 0 and 2 with ``(2 − v)³·(½ + ¾·v)^power = short·v²``; the left side falls, the right one grows."""
    low, high = 0.0, 2.0
    for _ in range(HALVINGS):
        v = (low + high) / 2
        if (2 - v) ** 3 * (0.5 + 0.75 * v) ** power > short * v * v:
            low = v
        else:
            high = v
    return (low + high) / 2


def tip_speed(s: Setup, t: float) -> float:
    """``v`` of ``(2 − v)³ = 24·c_D·v²·T``: the water's speed in the tip, in units of ``c``; 2 without friction."""
    return 2.0 if s.drag == 0 or t == 0 else _halved(24 * s.drag * t * math.sqrt(G / s.depth_m), 0)


def front_speed(v: float) -> float:
    """``d(x_s)/dt`` in units of ``c``: ``(3v² + 4v + 4)/(2·(v + 4))``, from ``x_s = (½ + ¾v)·c·t`` and the equation for ``v``."""
    return (3 * v * v + 4 * v + 4) / (2 * (v + 4))


def arrival_s(s: Setup) -> float:
    """When the front is at the pole: ``v`` from ``(2 − v)³·(½ + ¾v) = 24·c_D·v²·x/h₀``, then ``t = x/((½ + ¾v)·c)``."""
    v = 2.0 if s.drag == 0 else _halved(24 * s.drag * s.place_m / s.depth_m, 1)
    return s.place_m / ((0.5 + 0.75 * v) * wave_m_s(s))


def depth_at(s: Setup, x: float, t: float) -> float:
    """The water's depth ``x`` m from where the wall stood, ``t`` s after it went: the lake, Ritter's curve, the blunt tip, dry ground."""
    _time(s, t)
    c = wave_m_s(s)
    if x <= -c * t:
        return s.depth_m
    v = tip_speed(s, t)
    if x <= (1.5 * v - 1) * c * t:
        return s.depth_m / 9 * (2 - x / (c * t)) ** 2
    ahead = (0.5 + 0.75 * v) * c * t - x
    return math.sqrt(2 * s.drag * v * v * s.depth_m * ahead) if ahead > 0 else 0.0


def speed_at(s: Setup, x: float, t: float) -> float:
    """The water's speed there: naught in the lake, ``⅔·(c + x/t)`` behind the tip, one speed within it; naught where it is dry."""
    _time(s, t)
    c = wave_m_s(s)
    v = tip_speed(s, t)
    if x <= -c * t or x > (0.5 + 0.75 * v) * c * t:
        return 0.0
    return min(2 / 3 * (c + x / t), v * c)


@dataclass(frozen=True)
class Moment:
    """The water ``t`` seconds after the break."""

    #: The front, Ritter's front, where the tip begins, and the dip in the lake (behind the wall, so below naught), m from the wall.
    front_m: float
    ideal_front_m: float
    join_m: float
    dip_m: float
    #: The front's own speed.
    front_m_s: float
    #: The water at the pole.
    place_depth_m: float
    place_m_s: float


def moment(s: Setup, t: float) -> Moment:
    _time(s, t)
    c = wave_m_s(s)
    v = tip_speed(s, t)
    return Moment(
        front_m=(0.5 + 0.75 * v) * c * t,
        ideal_front_m=2 * c * t,
        join_m=(1.5 * v - 1) * c * t,
        dip_m=-c * t,
        front_m_s=front_speed(v) * c,
        place_depth_m=depth_at(s, s.place_m, t),
        place_m_s=speed_at(s, s.place_m, t),
    )


@dataclass(frozen=True)
class DamFigures:
    #: c: the dip's speed; 2c: the front's without friction.
    wave_m_s: float
    ideal_front_m_s: float
    #: Where the wall stood, from the first moment on: the depth, the speed, the water a second for each metre of width.
    wall_depth_m: float
    wall_m_s: float
    flow_m2_s: float
    #: When the water is at the pole, with the ground's drag and without.
    arrival_s: float
    ideal_arrival_s: float
    end_s: float


def figures(s: Setup) -> DamFigures:
    """The page's numbers that do not change with time."""
    c = wave_m_s(s)
    return DamFigures(
        wave_m_s=c,
        ideal_front_m_s=2 * c,
        wall_depth_m=4 / 9 * s.depth_m,
        wall_m_s=2 / 3 * c,
        flow_m2_s=8 / 27 * s.depth_m * c,
        arrival_s=arrival_s(s),
        ideal_arrival_s=s.place_m / (2 * c),
        end_s=end_s(s),
    )
