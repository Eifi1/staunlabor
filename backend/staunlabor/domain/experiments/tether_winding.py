"""The cord that winds up (the page ``tetherball``): when a shorter cord makes the ball at its end faster, and when not.

Two balls circle on level ground without friction, on cords equally long at every moment. One cord runs down through a
tube in the middle and is pulled in from below; the other winds round a pole. The pair is Kleppner and Kolenkow's
(*An Introduction to Mechanics*, "Mass m is attached to a post of radius R by a string", read as a Physics Forums thread
quotes it): the tube keeps the ball's angular momentum, the pole its energy.

**Round the pole.** The cord touches the pole, of radius ``a``, where it leaves it and runs straight to the ball, so the
ball turns about that point and moves at right angles to its cord at every moment: its path is the circle's involute.
A force at right angles to the way does no work ("This force does zero work because it is perpendicular to the velocity
of the ball", Wikipedia, "Work (physics)"), so the speed stays ``v₀``. The cord does not pull towards the pole's middle
but past it by ``a``, a torque ``T·a`` that takes angular momentum from the ball: ``L = m·v₀·ℓ`` falls as the cord does.
Turned by an angle ``φ``, the pole has taken up ``a·φ`` of cord, and as ``dφ/dt = v₀/ℓ`` the cord is left with
``ℓ² = ℓ₀² − 2·a·v₀·t`` (:func:`cord_at`; derived).

**Through the tube.** The hand pulls so that the cord is as long as the one round the pole at every moment, which is the
page's own choice: only then is the pull's direction all that differs. The pull aims at the middle, so
``L = m·v·ℓ`` stays and ``v = v₀·ℓ₀/ℓ``. The path slants inwards by the constant part ``a/ℓ₀`` of its way round, a
logarithmic spiral (derived), and along that slant the hand does the work ``½·m·v₀²·((ℓ₀/ℓ)² − 1)``.

**The speed is the one round the middle**: that inward motion, ``a/ℓ₀`` of it (2 % at the page's start, a tenth at the
sliders' worst end), would add ``(a/ℓ₀)²`` to energy and pull, 0.04 % and at most 1 %, and is left out of both. The hand's
work is therefore that from one circle to the next, the pulling-in started and stopped.

**What it leaves out**: gravity (a real tetherball's cord slopes, its ball changes height and with it its speed), the
air, friction, the cord's mass and thickness (it adds nothing to the pole) and stretch, the ball's size and spin, and a
pole that gives.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The two ways to shorten a cord: pulled in through a tube, wound round a pole.
WAYS = ("tube", "pole")
#: What a setup may be: the ball, kg; the cord and the pole's radius, m; the speed, m/s; the cord left at the end.
MASS_KG = (0.05, 1.0)
CORD_M = (1.0, 3.0)
POLE_M = (0.02, 0.1)
SPEED_M_S = (2.0, 6.0)
LEFT = (0.3, 0.9)


@dataclass(frozen=True)
class Setup:
    #: m: a volleyball's 260 to 280 g.
    mass_kg: float = 0.27
    #: ℓ₀: the cord at the start, some 8 feet.
    cord_m: float = 2.5
    #: a: the pole's radius (assumed).
    pole_m: float = 0.05
    #: v₀: the speed at the start (assumed).
    speed_m_s: float = 5.0
    #: The part of the cord left when the run ends.
    left: float = 0.5

    def __post_init__(self) -> None:
        _between(self.mass_kg, MASS_KG, "the ball weighs 0.05 to 1 kg")
        _between(self.cord_m, CORD_M, "the cord is 1 to 3 m long")
        _between(self.pole_m, POLE_M, "the pole's radius is 2 to 10 cm")
        _between(self.speed_m_s, SPEED_M_S, "the ball starts with 2 to 6 m/s")
        _between(self.left, LEFT, "0.3 to 0.9 of the cord is left at the end")


@dataclass(frozen=True)
class Place:
    """Where a ball is, seen from above, m from the middle; which way it moves, a unit vector; where its cord ends."""

    x: float
    y: float
    along_x: float
    along_y: float
    foot_x: float
    foot_y: float


@dataclass(frozen=True)
class Ball:
    speed_m_s: float
    #: Turns a second, about the middle (tube) or the point where the cord leaves the pole.
    turns_s: float
    #: How often the cord has gone round so far.
    turns: float
    #: L, kg·m²/s; ½·m·v², J; the cord's pull, N.
    momentum: float
    energy_j: float
    pull_n: float


@dataclass(frozen=True)
class TetherballFigures:
    tube: Ball
    pole: Ball
    #: What the hand has done on the cord through the tube, J.
    work_j: float
    #: The pull past the pole's middle, N·m.
    torque_n_m: float
    #: When the cord is as short as the run lets it get, s.
    end_s: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _cord(setup: Setup, cord_m: float) -> None:
    if not (math.isfinite(cord_m) and 0 < cord_m <= setup.cord_m):
        raise ValueError("the cord left is more than naught and at most the whole")


def end_s(setup: Setup) -> float:
    """``(ℓ₀² − ℓ²)/(2·a·v₀)``: how long the pole takes to leave ``left`` of the cord."""
    return setup.cord_m**2 * (1 - setup.left**2) / (2 * setup.pole_m * setup.speed_m_s)


def cord_at(setup: Setup, seconds: float) -> float:
    """``ℓ = √(ℓ₀² − 2·a·v₀·t)``: the cord left on both sides, held at the run's end."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    if seconds >= end_s(setup):
        return setup.cord_m * setup.left
    return math.sqrt(setup.cord_m**2 - 2 * setup.pole_m * setup.speed_m_s * seconds)


def turned(setup: Setup, way: str, cord_m: float) -> float:
    """How far the cord has turned, radians: ``(ℓ₀ − ℓ)/a`` round the pole; on the tube's spiral ``(ℓ₀/a)·ln(ℓ₀/ℓ)``."""
    if way not in WAYS:
        raise ValueError(f"a cord is shortened one of {', '.join(WAYS)}")
    _cord(setup, cord_m)
    if way == "pole":
        return (setup.cord_m - cord_m) / setup.pole_m
    return setup.cord_m / setup.pole_m * math.log(setup.cord_m / cord_m)


def place(setup: Setup, way: str, cord_m: float) -> Place:
    """The ball with ``cord_m`` left, both cords pointing to the right at the start and turning to the left."""
    angle = turned(setup, way, cord_m)
    out_x, out_y = math.cos(angle), math.sin(angle)
    # Round the pole the cord leaves its rim a quarter turn behind its own direction, and the ball moves across the cord.
    foot = setup.pole_m if way == "pole" else 0.0
    slant = 0.0 if way == "pole" else setup.pole_m / setup.cord_m
    long = math.hypot(1.0, slant)
    return Place(
        x=foot * out_y + cord_m * out_x,
        y=-foot * out_x + cord_m * out_y,
        along_x=(-out_y - slant * out_x) / long,
        along_y=(out_x - slant * out_y) / long,
        foot_x=foot * out_y,
        foot_y=-foot * out_x,
    )


def ball(setup: Setup, way: str, cord_m: float) -> Ball:
    """The ball with ``cord_m`` left: its speed kept (pole) or grown as ``ℓ₀/ℓ`` (tube), and what follows from it."""
    turns = turned(setup, way, cord_m) / (2 * math.pi)
    speed = setup.speed_m_s if way == "pole" else setup.speed_m_s * setup.cord_m / cord_m
    return Ball(
        speed_m_s=speed,
        turns_s=speed / (2 * math.pi * cord_m),
        turns=turns,
        momentum=setup.mass_kg * speed * cord_m,
        energy_j=setup.mass_kg * speed**2 / 2,
        pull_n=setup.mass_kg * speed**2 / cord_m,
    )


def figures(setup: Setup, cord_m: float) -> TetherballFigures:
    """The page's numbers with ``cord_m`` of either cord left."""
    tube, pole = ball(setup, "tube", cord_m), ball(setup, "pole", cord_m)
    return TetherballFigures(
        tube=tube,
        pole=pole,
        work_j=tube.energy_j - setup.mass_kg * setup.speed_m_s**2 / 2,
        torque_n_m=pole.pull_n * setup.pole_m,
        end_s=end_s(setup),
    )
