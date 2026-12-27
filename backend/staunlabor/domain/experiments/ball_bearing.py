"""Rolling, not sliding (the page ``ballbearing``): what the balls between two rings do while one of the rings turns, which of
them carry the load, and how long a heavy wheel would coast on them.

**The bearing** is the common 6205 as the Bearing Data Center of Case Western Reserve University lists it: a bore of 25 mm, nine
balls of 0.3126 inches on a circle of 1.537 inches. The circle stays; the balls' size and number can be changed.

**The turning** (:func:`cage_ratio`, :func:`ball_ratio`): the balls roll on both rings without slipping. At the ring that stands a
ball's surface stands too, at the other it goes as fast as the ring, so its middle goes at half that speed, on a wider circle.
B. J. Hamrock and W. J. Anderson, *Rolling-Element Bearings* (NASA RP-1105, 1983), equations 31, 32 and 36, for a contact angle of
naught: with the inner ring turning the balls and their cage make ``½·(1 − d/D)`` turns for each of its turns, with the outer ring
turning ``½·(1 + d/D)``.

**The load** (:func:`ball_loads`): without any play between rings and balls, a ball at the angle ψ from the load's direction carries
``cos^{3/2} ψ`` of what the one in that direction does, and those beyond 90° carry nothing (R. Stribeck, 1901, as
F. B. Oswald, E. V. Zaretsky and J. V. Poplawski give it, NASA/TM-2012-217115, equations 3 to 8). They reckon with one ball exactly
in the load's direction; here the same rule is used while the balls go round, and the little push sideways it then leaves is not balanced.

**The coasting** (:func:`coast_s`): a disc 40 cm across carried by this one bearing, slowed by a moment of friction ``µ·F·r`` that does
not depend on the speed. ``µ`` is A. Palmgren's 0.0015 for a deep-groove ball bearing, "a rough but useful guide" referred to the bore
(Hamrock and Anderson, section 9.2, who add that it can vary by a factor of five with the lubrication), against 0.03 and 0.3 for
steel sliding on steel, oiled and dry (OpenStax, *College Physics 2e*, table 5.1). The mass cancels.

**What it leaves out**: air, seals and churned grease, which stop a real wheel sooner; the slip and the spinning of the balls on the
grooves; play, and the balls' centrifugal force; a sleeve bearing whose shaft floats on a film of oil, which rubs far less than the
0.03; and that so many balls could hardly be put between the rings of a real one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

INCH_MM = 25.4
#: The circle the balls' middles run on, and the radius of the shaft in the bore, mm.
PITCH_MM = 1.537 * INCH_MM
SHAFT_MM = 12.5
#: The coasting disc's radius, m; the earth's pull, m/s².
WHEEL_M = 0.2
GRAVITY_M_S2 = 9.81
#: Coefficients of friction at the shaft's surface: on balls, steel on oiled steel, steel on dry steel.
ROLLING = 0.0015
OILED = 0.03
DRY = 0.3
#: A ball under this share of the load carries none (the cosine of 90° is not quite naught in floats).
LEAST_SHARE = 1e-9
#: The bounds: the balls' diameter, mm; how many; the disc's mass, kg; the turns a minute.
BALL_MM = (3.0, 12.0)
BALLS = (5, 16)
MASS_KG = (50.0, 200.0)
TURNS_MIN = (30.0, 600.0)

#: Which ring turns: the inner one with the shaft, or the outer one with a hub round an axle that stands.
Driven = Literal["inner", "outer"]


def most_balls(ball_mm: float) -> int:
    """How many balls of a size find room on the circle, side by side, and at most the slider's sixteen."""
    return min(BALLS[1], math.floor(math.pi / math.asin(ball_mm / PITCH_MM)))


@dataclass(frozen=True)
class Bearing:
    driven: Driven = "inner"
    ball_mm: float = 7.94
    balls: int = 9
    mass_kg: float = 100.0
    turns_min: float = 300.0

    def __post_init__(self) -> None:
        if self.driven not in ("inner", "outer"):
            raise ValueError("either the inner or the outer ring turns")
        bounds = (
            (self.ball_mm, BALL_MM, "a ball is 3 to 12 mm across"),
            (self.balls, BALLS, "there are 5 to 16 balls"),
            (self.mass_kg, MASS_KG, "the wheel weighs 50 to 200 kg"),
            (self.turns_min, TURNS_MIN, "the ring turns 30 to 600 times a minute"),
        )
        for value, (low, high), message in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)
        if self.balls != math.floor(self.balls):
            raise ValueError("the balls are a whole number")
        if self.balls > most_balls(self.ball_mm):
            raise ValueError("so many balls of this size do not fit on the circle")


@dataclass(frozen=True)
class BearingFigures:
    #: Turns of the cage with its balls, and of a ball about itself against the cage, for each turn of the ring that turns.
    cage_ratio: float
    ball_ratio: float
    cage_min: float
    ball_min: float
    #: How many balls a second roll over a spot of the ring that stands.
    passes_hz: float
    weight_n: float
    #: What the ball in the load's direction carries, and how many carry anything while one is there.
    heaviest_n: float
    carrying: int
    #: The friction's moment on balls, N·m, and how long the disc coasts on balls, on oiled and on dry steel, s.
    moment_nm: float
    rolling_s: float
    oiled_s: float
    dry_s: float


def cage_ratio(bearing: Bearing) -> float:
    """Turns of the cage for one turn of the driven ring."""
    share = bearing.ball_mm / PITCH_MM
    return (1 - share) / 2 if bearing.driven == "inner" else (1 + share) / 2


def ball_ratio(bearing: Bearing) -> float:
    """Turns of a ball about itself, seen from the cage, for one turn of the driven ring; the same whichever it is."""
    share = bearing.ball_mm / PITCH_MM
    return (1 - share**2) / (2 * share)


def ball_loads(bearing: Bearing, turned_deg: float) -> list[float]:
    """What each ball carries, N, with the first one ``turned_deg`` past the load's direction."""
    shares = []
    for k in range(bearing.balls):
        cosine = math.cos(math.radians(turned_deg + 360 * k / bearing.balls))
        shares.append(cosine**1.5 if cosine > LEAST_SHARE else 0.0)
    # Each share times its cosine is its part along the load: together they hold the weight.
    along = sum(s ** (5 / 3) for s in shares)
    weight = bearing.mass_kg * GRAVITY_M_S2
    return [weight * s / along for s in shares]


def friction_nm(bearing: Bearing, coefficient: float) -> float:
    """The moment that brakes the wheel: the friction at the shaft's surface times its radius."""
    return coefficient * bearing.mass_kg * GRAVITY_M_S2 * SHAFT_MM / 1000


def coast_s(bearing: Bearing, coefficient: float) -> float:
    """How long the disc turns until the moment has used up its angular momentum."""
    inertia = bearing.mass_kg * WHEEL_M**2 / 2
    return inertia * 2 * math.pi * bearing.turns_min / 60 / friction_nm(bearing, coefficient)


def figures(bearing: Bearing) -> BearingFigures:
    """The page's numbers for one bearing."""
    cage, ball = cage_ratio(bearing), ball_ratio(bearing)
    loads = ball_loads(bearing, 0.0)
    return BearingFigures(
        cage_ratio=cage,
        ball_ratio=ball,
        cage_min=cage * bearing.turns_min,
        ball_min=ball * bearing.turns_min,
        passes_hz=bearing.balls * cage * bearing.turns_min / 60,
        weight_n=bearing.mass_kg * GRAVITY_M_S2,
        heaviest_n=loads[0],
        carrying=sum(1 for load in loads if load > 0),
        moment_nm=friction_nm(bearing, ROLLING),
        rolling_s=coast_s(bearing, ROLLING),
        oiled_s=coast_s(bearing, OILED),
        dry_s=coast_s(bearing, DRY),
    )
