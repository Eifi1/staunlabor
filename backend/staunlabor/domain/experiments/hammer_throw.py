"""The thrower who leans back (the page ``hammerthrow``): a hammer ball on its wire and the thrower turn about their common
centre of mass, faster with every turn, until the thrower lets go.

**The model.** Two bodies on one rigid line, both circling at the rate ``ω`` in a level plane. The wire's pull keeps the
ball on its circle, ``F = m·v²/r``, and pulls the thrower towards the ball as hard. It is the centripetal force of the thrower's
own, small circle on the other side: ``F = M·ω²·b``, so ``b = m·r/M``, whatever the speed. That is the lean the page is
about. S. M. Brice's thesis (James Cook University, 2014, §2.4.2, after Dapena 1986) says it of measured throws: the
force "does not cause the thrower to translate forwards but rather provides a centripetal acceleration that keeps the thrower
rotating in a roughly circular path about the centre of mass of the hammer-thrower system".

**Standing instead.** Pulled as hard without turning, a thrower would have to hold with weight alone. Moments about the feet,
the pull at the height of the centre of mass: ``tan α = F/(M·g)``, and the shoes would have to grip with ``F/(M·g)`` times the
weight. Nobody stands so; the angle is the page's comparison.

**The turns.** The ball comes out of the first swings at :data:`WINDS_MS` (assumed) and is drawn along its path by a force
that stays the same, so ``v²`` grows by the same amount in every turn: ``v² = v₀² + (v₁² − v₀²)·s/S``. The time follows from
the constant acceleration.

**The flight.** Let go at the height ``h``, without air: ``L = v²·cos φ·(sin φ + √(sin² φ + 2gh/v²))/g`` (Castaldi and others
2022, eq. 1).

**The numbers.** The hammer, 7.26 kg for men and 4 kg for women, is the rules' whole mass, taken as if all in the ball. The
ball's circle of 1.7 m is assumed: Huang and others (2024, table 4) measured 1.71 to 1.80 m, on 26 women, from the ball to the
middle of the shoulders, and the shoulders are a little behind the axis. With it the pulls of Brice's five men and five women
(2399 and 1376 N) come out within 1 %. The thrower's 110 kg is assumed, near the men's 106 kg there.

**What it leaves out.** The plane's tilt and the ball's weight in it; with them the speed rises and falls in
every turn. What the feet push sideways, small beside the pull (the thesis, §2.4.3), and the walk across the ring. Where on
the body the pull acts: with it goes how far hips and shoulders are really set back, so :data:`CENTRE_UP_M`, a
height that is assumed, only serves to turn ``b`` into an angle for the drawing. The air: some 3 % of a throw of 75 m
(Castaldi and others).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

Hammer = Literal["men", "women"]

#: The hammer's mass by the rules, kg.
HAMMER_KG: dict[str, float] = {"men": 7.26, "women": 4.0}
#: The ball's speed as the turns begin, m/s: assumed.
WINDS_MS = 14.0
#: The height the ball is let go at, m: about the shoulders', as in the thesis' table 2.2.
RELEASE_UP_M = 1.7
#: The height of the thrower's centre of mass, m: assumed, for the drawn angle only.
CENTRE_UP_M = 1.0


@dataclass(frozen=True)
class Throw:
    hammer: Hammer = "men"
    #: M: the thrower.
    thrower_kg: float = 110.0
    #: r: from the common axis to the ball.
    radius_m: float = 1.7
    #: v₁: the ball's speed as it is let go.
    release_ms: float = 28.0
    turns: int = 4
    #: φ: over the horizontal.
    angle_deg: float = 42.0

    def __post_init__(self) -> None:
        if self.hammer not in HAMMER_KG:
            raise ValueError("the hammer is the men's or the women's")
        if not (math.isfinite(self.thrower_kg) and 40 <= self.thrower_kg <= 200):
            raise ValueError("the thrower weighs 40 to 200 kg")
        if not (math.isfinite(self.radius_m) and 1 <= self.radius_m <= 2.5):
            raise ValueError("the ball's circle is 1 to 2.5 m in radius")
        if not (math.isfinite(self.release_ms) and WINDS_MS < self.release_ms <= 40):
            raise ValueError(f"the ball is let go faster than {WINDS_MS:g} and at most at 40 m/s")
        if self.turns not in (3, 4, 5):
            raise ValueError("a throw has three, four or five turns")
        if not (math.isfinite(self.angle_deg) and 0 <= self.angle_deg <= 80):
            raise ValueError("the ball is let go 0 to 80 degrees up")


@dataclass(frozen=True)
class HammerFigures:
    #: v, and ω as turns a second.
    speed_ms: float
    turns_s: float
    #: F, and over the thrower's weight.
    pull_n: float
    weights: float
    #: b, how fast the thrower's centre of mass circles, and the lean b makes on the drawing.
    back_m: float
    centre_ms: float
    lean_deg: float
    #: α: the lean that would hold the pull standing still.
    stand_deg: float
    #: How long the turns have taken, and all of them.
    time_s: float
    total_s: float
    #: L, let go at v₁, without air.
    range_m: float


def _path_m(throw: Throw, turned: float) -> float:
    return 2 * math.pi * throw.radius_m * turned


def speed_ms(throw: Throw, turned: float) -> float:
    """``v`` after ``turned`` turns: the same force all along the path, so ``v²`` grows evenly."""
    if not (math.isfinite(turned) and 0 <= turned <= throw.turns):
        raise ValueError("the thrower turns from the start to the release")
    return math.sqrt(WINDS_MS**2 + (throw.release_ms**2 - WINDS_MS**2) * turned / throw.turns)


def time_s(throw: Throw, turned: float) -> float:
    """The path over the mean of the first and the last speed: the acceleration is constant."""
    return 2 * _path_m(throw, turned) / (WINDS_MS + speed_ms(throw, turned))


def range_m(throw: Throw) -> float:
    """``L``: how far the ball flies from :data:`RELEASE_UP_M` to the ground, without air."""
    v, up = throw.release_ms, math.radians(throw.angle_deg)
    rise = math.sin(up) + math.sqrt(math.sin(up) ** 2 + 2 * G * RELEASE_UP_M / v**2)
    return v**2 * math.cos(up) * rise / G


def figures(throw: Throw, turned: float) -> HammerFigures:
    """The page's numbers for ``throw`` after ``turned`` turns."""
    m, v = HAMMER_KG[throw.hammer], speed_ms(throw, turned)
    omega = v / throw.radius_m
    pull = m * v**2 / throw.radius_m
    weights = pull / (throw.thrower_kg * G)
    back = m * throw.radius_m / throw.thrower_kg
    return HammerFigures(
        speed_ms=v,
        turns_s=omega / (2 * math.pi),
        pull_n=pull,
        weights=weights,
        back_m=back,
        centre_ms=omega * back,
        lean_deg=math.degrees(math.asin(back / CENTRE_UP_M)),
        stand_deg=math.degrees(math.atan(weights)),
        time_s=time_s(throw, turned),
        total_s=time_s(throw, float(throw.turns)),
        range_m=range_m(throw),
    )
