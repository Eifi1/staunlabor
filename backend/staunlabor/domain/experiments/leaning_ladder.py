"""The leaning ladder (the page ``ladder``): how much friction its feet need while someone climbs it, and at which
height they slip away.

**Sources.** OpenStax, University Physics Volume 1, example 12.5 (the balance of a ladder at a slippery wall); A. Pawl,
"The Ladder Problem", MIT RELATE wiki (the wall with friction as well); the lecture demonstration "Big Slipping Ladder"
of Simon Fraser University (someone climbs a ladder on the verge of slipping).

**The balance** (:func:`load_share`, :func:`needed`). A straight uniform ladder of mass ``M`` leans at ``α`` from the
floor, a climber of mass ``m`` stands on it at the share ``x`` of its length. The floor carries all the weight, the wall
only pushes. About the feet the wall's push ``P`` balances the weights: ``P·sin α = g·(m·x + M/2)·cos α``; the friction
at the feet must hold ``P``. Over the weight on the feet that is ``s/tan α`` with ``s = (m·x + M/2)/(m + M)``, the
place of all the weight on the ladder as a share of its length: the ladder's length and ``g`` cancel.

**A rough wall** carries some of the weight. How much is not settled by the balance alone (four unknown forces, three
equations); the ladder can stand if there is any division that both frictions allow, and the last one is that with the
wall at its limit ``μw`` (as the MIT example assumes): the feet then need ``s/(tan α + μw·(1 − s))``, derived here.

**Left out**: the jolts of climbing, a climber leaning out or back from the rungs, the ladder bending, uneven ground,
slipping sideways, tipping backwards from the wall, someone holding the foot; and how the ladder slides once it goes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Standard gravity, m/s².
G0 = 9.80665
#: The ladder's length, m: no friction depends on it, only the heights and distances shown.
LENGTH_M = 5.0
#: The bounds: the angle from the floor in degrees, the two coefficients of friction, the two masses in kg.
ANGLE_DEG = (45.0, 80.0)
FRICTION = (0.05, 1.0)
WALL_FRICTION = (0.0, 1.2)
CLIMBER_KG = (0.0, 150.0)
LADDER_KG = (5.0, 50.0)


@dataclass(frozen=True)
class Setup:
    #: From the floor.
    angle_deg: float = 65.0
    #: The greatest friction at the feet, over the weight on them: assumed, no particular floor.
    friction: float = 0.3
    #: The same at the wall; 0 is a smooth wall.
    wall_friction: float = 0.0
    #: 0 is the ladder alone.
    climber_kg: float = 75.0
    ladder_kg: float = 15.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.angle_deg, ANGLE_DEG, "the angle is 45 to 80 degrees"),
            (self.friction, FRICTION, "the friction at the feet is 0.05 to 1"),
            (self.wall_friction, WALL_FRICTION, "the friction at the wall is 0 to 1.2"),
            (self.climber_kg, CLIMBER_KG, "the climber is 0 to 150 kg"),
            (self.ladder_kg, LADDER_KG, "the ladder is 5 to 50 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Figures:
    """What the page says of a ladder with its climber at one place."""

    #: The friction the feet need now, and the empty ladder's.
    needed: float
    empty: float
    holds: bool
    #: The share of the ladder up to which the climber gets; None if it slips under a climber on its feet.
    furthest: float | None
    #: How steep: so many up for one out.
    steepness: float
    #: The flattest angle at which the ladder holds a climber at its top.
    top_deg: float
    #: The wall's push, N; at a rough wall the least with which the ladder can stand.
    push_n: float


def steepness(s: Setup) -> float:
    """``tan α``: how far up the ladder reaches for one out."""
    return math.tan(math.radians(s.angle_deg))


def load_share(s: Setup, place: float) -> float:
    """``s = (m·x + M/2)/(m + M)``: where all the weight acts, as a share of the length, the climber at ``place``."""
    if not (math.isfinite(place) and 0 <= place <= 1):
        raise ValueError("the climber stands between 0 and 1 of the length")
    return (s.climber_kg * place + s.ladder_kg / 2) / (s.climber_kg + s.ladder_kg)


def needed(s: Setup, place: float) -> float:
    """``s/(tan α + μw·(1 − s))``: the least coefficient of friction at the feet with which the ladder can stand."""
    share = load_share(s, place)
    return share / (steepness(s) + s.wall_friction * (1 - share))


def furthest(s: Setup) -> float | None:
    """The place at which the feet need all the friction there is: ``s* = μ·(tan α + μw)/(1 + μ·μw)``, solved for ``x``;
    1 if the ladder holds to its top, None if it does not hold even a climber on its feet."""
    if needed(s, 1) <= s.friction:
        return 1.0
    if needed(s, 0) > s.friction or s.climber_kg == 0:
        return None
    most = s.friction * (steepness(s) + s.wall_friction) / (1 + s.friction * s.wall_friction)
    return (most * (s.climber_kg + s.ladder_kg) - s.ladder_kg / 2) / s.climber_kg


def top_angle(s: Setup) -> float:
    """The flattest angle, in degrees, that holds a climber at the top: ``tan α = s/μ − μw·(1 − s)`` at ``x = 1``."""
    share = load_share(s, 1)
    return math.degrees(math.atan(max(0.0, share / s.friction - s.wall_friction * (1 - share))))


def push(s: Setup, place: float) -> float:
    """``P = s·(m + M)·g/(tan α + μw)``: the wall's push, N."""
    weight = (s.climber_kg + s.ladder_kg) * G0
    return load_share(s, place) * weight / (steepness(s) + s.wall_friction)


def figures(s: Setup, place: float) -> Figures:
    need = needed(s, place)
    return Figures(
        needed=need,
        empty=needed(replace(s, climber_kg=0.0), 0),
        holds=need <= s.friction,
        furthest=furthest(s),
        steepness=steepness(s),
        top_deg=top_angle(s),
        push_n=push(s, place),
    )
